"""Wait for Parcel Desk's business response and dependency map to agree."""

import argparse
import http.client
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from adapter import load
from topology import project_graph


def check(state, port):
    expected = project_graph(load(str(ROOT / "snapshots" / f"{state}.json")))
    code = "QK-104 | 740 g | 395 cents | DESK-QK104"
    if state == "changed":
        code += "-5"
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
        try:
            conn.request("GET", "/parcels/QK-104")
            response = conn.getresponse()
            body = response.read(256).decode(errors="replace").strip()
            if response.status == 200 and body == code:
                graph = project_graph(load(f"http://127.0.0.1:{port}/q/arch"))
                if graph == expected:
                    print(f"{body} · {len(graph['nodes'])} components, {len(graph['edges'])} relations")
                    return
                detail = "The dependency map still differs from the expected snapshot."
            else:
                detail = f"HTTP {response.status}, expected {code!r}"
        except (OSError, http.client.HTTPException, ValueError) as exc:
            detail = str(exc)
        finally:
            conn.close()
        time.sleep(0.5)
    sys.exit(f"Did not observe {state} on port {port}. {detail}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("state", choices=("before", "changed"))
    args = parser.parse_args()
    check(args.state, int(os.environ.get("PORT", "18088")))
