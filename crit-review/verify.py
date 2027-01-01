"""Exercise two installed CLIs in isolated, temporary Crit workspaces (Linux/macOS)."""

from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
import json
import os
from pathlib import Path
import signal
import socket
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


HERE = Path(__file__).resolve().parent
FILE = "example.isotopo.yaml"


@contextmanager
def process(args, root, env):
    proc = subprocess.Popen(
        args, cwd=root, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
        start_new_session=True,
    )
    try:
        yield proc
    finally:
        if proc.poll() is None:
            os.killpg(proc.pid, signal.SIGTERM)
            try:
                proc.wait(timeout=3)
            except subprocess.TimeoutExpired:
                os.killpg(proc.pid, signal.SIGKILL)
                proc.wait()


def wait_ready(proc, port):
    for _ in range(100):
        if proc.poll() is not None:
            raise RuntimeError("Crit exited during startup")
        try:
            with urlopen(f"http://127.0.0.1:{port}/", timeout=.5):
                return
        except OSError:
            time.sleep(.1)
    raise RuntimeError("Crit did not start")


def post(url, edge, body):
    return request(url, {"edge": edge, "body": body})


def request(url, payload):
    headers = {"Origin": "http://" + urlsplit(url).netloc, "Content-Type": "application/json"}
    data = json.dumps(payload).encode()
    try:
        with urlopen(Request(url, data=data, headers=headers), timeout=18) as r:
            return r.status, r.read().decode()
    except HTTPError as error:
        return error.code, error.read().decode()


def exercise(crit, viewer, root, content, edge, start, end):
    home = root.parent / "home"
    home.mkdir()
    (home / "crit").symlink_to(crit)
    env = dict(HOME=str(home), PATH=f"{home}:/usr/bin:/bin",
               CRIT_NO_UPDATE_CHECK="1", CRIT_NO_INTEGRATION_CHECK="1")
    source = root / FILE
    source.write_bytes(content)

    def cli(*args):
        return subprocess.check_output([crit, *args], cwd=root, env=env, timeout=15)

    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    args = [crit, "--no-open", "--port", str(port), "--host", "127.0.0.1", FILE]
    with process(args, root, env) as server:
        wait_ready(server, port)
        session, = json.loads(cli("status", "--json"))["sessions"]
        with process([viewer, FILE], root, env) as review:
            line = review.stdout.readline()
            assert line.startswith("Open http://127.0.0.1:"), line
            url = line.split()[1]
            with urlopen(url, timeout=10) as r:
                assert b"Connection review" in r.read()
            fetch = {"action": "comments"}
            status, data = request(url, fetch)
            assert status == 200 and json.loads(data) == {"comments": [], "unmapped": 0}, data
            body = "Confirm port · 复核端口"
            with ThreadPoolExecutor(max_workers=2) as pool:
                answers = list(pool.map(lambda _: post(url, edge, body), range(2)))
            assert all(code in (200, 409) for code, _ in answers), answers
            assert sum(msg.startswith("Saved") for _, msg in answers) == 1, answers
            code, msg = post(url, edge, body)
            assert code == 200 and msg.startswith("Already"), msg
            assert content == source.read_bytes()
            source.write_bytes(b"\n" + content)
            status, error = post(url, edge, "Stale")
            assert status == 409 and "YAML changed" in error, error
            status, error = request(url, fetch)
            assert status == 409 and "YAML changed" in error and body not in error
            source.write_bytes(content)
            entry, = json.loads(cli("comments", "--session", session["id"], "--json"))
            quote = "\n".join(content.decode().splitlines()[start-1:end])
            assert entry["scope"] == "line" and entry["path"] == FILE
            assert (entry["start_line"], entry["end_line"]) == (start, end)
            assert msg.endswith(entry["id"]) and entry["body"] == body
            assert entry["quote"] == quote
            assert entry["anchor"].replace("\r\n", "\n").rstrip("\r") == quote
            # A comment written outside the viewer may cover only a label.
            line = start + 7 if edge == 8 else end
            cli("comment", f"{FILE}:{line}", "Check this label")
            ambiguous = b"label: C18" in content
            if ambiguous:
                cli("comment", f"{FILE}:{start}", "Repeated port")
            status, data = request(url, fetch)
            assert status == 200 and "Repeated port" not in data, data
            result = json.loads(data)
            assert result["unmapped"] == int(ambiguous), result
            assert len(result["comments"]) == 2, result
            assert {(n["edge"], n["start"], n["end"], n["body"]) for n in result["comments"]} == {
                (edge, start, end, body), (edge, line, line, "Check this label")
            }, result
            cli("stop", FILE)
            server.wait(timeout=8)
            status, error = post(url, edge, "No session")
            assert status == 409 and "session changed" in error, error
            status, error = request(url, fetch)
            assert status == 409 and "session changed" in error and body not in error
            assert content == source.read_bytes()


def main():
    if len(sys.argv) != 3 or not __debug__:
        sys.exit("python3 verify.py /path/to/crit /path/to/crit-review")
    crit, viewer = (Path(f).resolve(strict=True) for f in sys.argv[1:])
    office = (HERE / "office.isotopo.yaml").read_bytes().replace(b"\r\n", b"\n")
    service = (HERE / "service.isotopo.yaml").read_bytes()
    parallel = b"    - from: sw_b.port-right\n      to: build.port-left\n      label: C18\n"
    reverse = b"    - from: build.port-left\n      to: sw_b.port-right\n      label: C19\n"
    cases = [
        ("office", office, 8, 1093, 1105),
        ("CRLF", office.replace(b"\n", b"\r\n"), 8, 1093, 1105),
        ("service", service, 0, 59, 59),
        ("parallel", office + parallel, 9, 1106, 1108),
        ("reverse", office + reverse, 9, 1106, 1108),
        ("shifted", b"\n\n" + office.replace(b"B08", b"B14"), 8, 1095, 1107),
    ]
    for name, content, edge, start, end in cases:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "project"
            root.mkdir()
            exercise(crit, viewer, root, content, edge, start, end)
            print(f"{name} L{start}–{end} OK", flush=True)


if __name__ == "__main__":
    main()
