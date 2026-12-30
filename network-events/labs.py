"""Run the three local network experiments. No cloud account is used."""

import json, ipaddress as ip, subprocess, threading, http.client
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import yaml

ROOT = Path(__file__).resolve().parent


def save(name, data):
    (ROOT / "evidence" / name).write_text(json.dumps(data, indent=2) + "\n")


def cable():
    office = []
    for state in ["original", "rejected", "approved"]:
        path = ROOT / "inputs" / f"{state}.yaml"
        data = yaml.safe_load(path.read_text())
        link = next(x for x in data["cables"] if x["id"] == "C17")
        if state == "original":
            ref = data
            result = {"status": "baseline"}
        else:
            assert ref["devices"] == data["devices"]
            assert [x for x in ref["cables"] if x["id"] != "C17"] == [
                x for x in data["cables"] if x["id"] != "C17"
            ]
            p = subprocess.run(
                [
                    "isotopo",
                    "network",
                    "verify",
                    ROOT / "inputs/original.yaml",
                    path,
                    "C17",
                    "access_a:A08",
                    "access_b:B08",
                ],
                capture_output=True,
                text=True,
            )
            assert (p.returncode == 0) == (state == "approved"), p
            result = (
                json.loads(p.stdout)
                if p.returncode == 0
                else {"status": "reject", "reason": (p.stderr or p.stdout).strip()}
            )
            assert (
                state == "approved"
                or "C17" in result["reason"]
                or "B08" in result["reason"]
            ), result
        trace = json.loads(
            subprocess.check_output(["isotopo", "network", "trace", path, "C17"])
        )
        assert trace == [dict(cable="C17", **{"from": link["a"], "to": link["b"]})]
        schedule = subprocess.check_output(["isotopo", "network", "schedule", path])
        (ROOT / "evidence" / f"{state}.csv").write_bytes(schedule.replace(b"\r\n",b"\n"))
        office.append(dict(state=state, cable=link, verification=result, trace=trace))
    save("wire.json", office)


def request(port):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=2)
    try:
        conn.request("GET", "/check")
        r = conn.getresponse()
        assert r.status == 200
        return r.read().decode()
    finally:
        conn.close()


def wan():
    live = []

    def serve(reply, port=0):
        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_GET(self):
                value = reply().encode()
                self.send_response(200)
                self.end_headers()
                self.wfile.write(value)

        s = ThreadingHTTPServer(("127.0.0.1", port), Handler)
        threading.Thread(
            target=s.serve_forever, kwargs={"poll_interval": 0.03}, daemon=True
        ).start()
        live.append(s)
        return s

    def stop(s):
        s.shutdown()
        s.server_close()
        live.remove(s)

    try:
        dst = serve(lambda: "200 OK")
        upstream = serve(lambda: request(dst.server_port))

        def pipe(name):
            return lambda: name + " / " + request(upstream.server_port)

        a = serve(pipe("Fiber"))
        b = serve(pipe("LTE"))
        preferred = a.server_port

        def select():
            for port in [preferred, b.server_port]:
                try:
                    return request(port)
                except ConnectionRefusedError:
                    continue
            raise RuntimeError("All upstreams failed")

        router = serve(select)
        samples = []
        for phase in ["healthy", "outage", "recovery"]:
            if phase == "outage":
                stop(a)
            if phase == "recovery":
                a = serve(pipe("Fiber"), preferred)
            responses = [request(router.server_port) for _ in range(3)]
            expected = "LTE" if phase == "outage" else "Fiber"
            assert responses == [expected + " / 200 OK"] * 3
            samples.append(dict(state=phase, path=expected, replies=responses))
        save("wan.json", samples)
    finally:
        for s in live[:]:
            stop(s)


def route():
    config = json.loads((ROOT / "inputs/routes.json").read_text())
    results = []
    for step in config["steps"]:
        active = [r for r in config["routes"] if r["tunnel"] in step["up"]]
        paths = {}
        for host in config["targets"]:
            candidates = [
                r for r in active if ip.ip_address(host) in ip.ip_network(r["prefix"])
            ]
            best = max(
                candidates,
                key=lambda r: ip.ip_network(r["prefix"]).prefixlen,
                default=None,
            )
            paths[host] = best
            assert (best and best["tunnel"]) == step["expect"][host]
        results.append(dict(state=step["state"], paths=paths))
    save("vpn.json", results)


if __name__ == "__main__":
    cable()
    wan()
    route()
