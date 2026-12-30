"""Build editable iso-topology projects and export both native projections."""

import json, sys, subprocess, tempfile
from pathlib import Path
from xml.etree import ElementTree as ET
from collections import Counter, defaultdict
import yaml

ROOT = Path(__file__).resolve().parent


def load(p):
    return json.loads(p.read_text())


def dump(p, obj):
    p.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")


def blend(a, b, t):
    return "#" + "".join(
        "%02x" % round(int(a[i : i + 2], 16) * (1 - t) + int(b[i : i + 2], 16) * t)
        for i in (1, 3, 5)
    )


colors = {
    "ink": "22304B 0B1323 121C32 101927 F5FBFF",
    "blue": "3566EC 1039AA 174DC9 113DAB FFFFFF",
    "ice": "C6DDFF 6889CC 97B7F7 3B62A6 102F67",
    "chalk": "FAFDFF C7D4E3 E1E9F5 889BAB 1F304B",
    "gold": "FFBC48 CE611C EE8A28 A1500A 532507",
    "cable": "FF6837 E73710 F84C1B B8370D 2D1605",
    "neon": "8BFFCE 0B765A 10AA80 93FFDD 062E27",
    "glacier": "213454 0A1834 112648 7BB8FE E4F3FF",
    "muted": "202A42 101827 15213B 637392 A4B4D2",
    "down": "552034 251128 401932 FF7180 FFACB1",
    "backup": "FFDC76 96621C DA9723 FAD681 32210C",
    "iris": "BBACFF 624DD1 8573EC CABFFF 1F124C",
    "purple": "8151E7 422292 6031CB 54299E FFFFFF",
    "cloud": "F8F5FF CABBFF E4DDFF A594D4 462D87",
    "aws": "FFAB37 DA5717 F38123 C55B0E 321907",
    "aqua": "007F8B 034858 04626B 045263 FFFFFF",
    "paper": "FFFEFB DFDACB F1EDE3 292422 211F24",
    "pink": "FF9FBE E96A96 F07FA3 292422 301827",
    "lime": "CCF47B 88AC48 AAD951 292422 26360E",
    "lav": "C2ABFF 9068E3 A185E6 292422 291950",
    "yolk": "FFE05A E6A125 FBC633 292422 332304",
}
bg = {"wire": "#F0F4F9", "wan": "#090F20", "vpn": "#FCFAFF", "catalog": "#FFFAEE"}


def buildpart(style, id, name, x, y, tint, icon, shape="rectangle", h=30):
    top, left, right, stroke, fg = ["#" + v for v in colors[tint].split()]
    palette = dict(top=top, left=left, right=right)
    if style == "catalog" and tint != "ink":
        fg = "#211F24"
    s = dict(
        palette=palette,
        stroke=dict(color=stroke, width=2.2 if style == "catalog" else 1.35),
        text=dict(
            family="Source Sans Pro",
            color=fg,
            size=34 if style == "wire" else 30,
            weight="600",
            orient="iso",
        ),
    )
    fx = {}
    w, d = 178, 125
    if shape == "cylinder":
        shape = "rectangle" if style == "wire" else "hexagon"
    if shape == "hexagon":
        shape = "hexprism"
        w = d = 202 if style == "catalog" else 174
    if style == "vpn" and id == "tgw":
        w = d = 190
        s["text"]["size"] = 29
    if style == "wan" and tint not in ["muted", "glacier"]:
        fx["backglow"] = dict(radius=19, color=stroke, opacity=0.26)
    if style == "catalog":
        fx["dropShadow"] = dict(dx=3, dy=6, blur=0, color="#282329")
    if style not in ("catalog", "vpn"):
        s["faces"] = {
            "top": dict(
                fill=dict(
                    kind="linearGradient",
                    projected=True,
                    angle=43,
                    stops=[
                        dict(
                            offset=0,
                            color=blend(
                                top, "#FFFFFF", 0.2 if style != "wan" else 0.12
                            ),
                        ),
                        dict(offset=0.65, color=top),
                        dict(offset=1, color=blend(top, right, 0.26)),
                    ],
                )
            )
        }
    if style == "wire" and shape == "rectangle":
        stops = []

        def band(f, t, color):
            stops.extend(
                [
                    dict(offset=round(f, 5), color=color),
                    dict(offset=round(t - 0.0002, 5), color=color),
                ]
            )

        band(0, 0.05, left)
        for z in range(10):
            tick = 0.05 + z * 0.072
            band(tick, tick + 0.046, "#172336")
            band(tick + 0.046, tick + 0.072, left)
        band(0.77, 0.81, "#0A2035")
        band(0.81, 0.84, "#52F3A2")
        band(0.84, 0.87, "#0A2035")
        band(0.87, 0.90, "#FFA13E")
        band(0.90, 0.94, "#0A2035")
        band(0.94, 1, left)
        stops[-1]["offset"] = 1
        s["faces"]["left"] = dict(
            fill=dict(kind="linearGradient", projected=True, angle=0, stops=stops)
        )
    if fx:
        s["effects"] = fx
    if style == "wire":
        h = 36
    elif style == "wan":
        h = 44
    elif style == "vpn":
        h = 31
    return dict(
        id=id,
        label=name,
        geom=dict(w=w, d=d, h=h),
        offset=dict(
            wx=round(x * 304 + (178 - w) / 2), wy=round(y * 260 + (125 - d) / 2), wz=0
        ),
        shape=shape,
        style=s,
        icon="iso://glyph/" + icon + "/" + fg[1:],
    )


def project(style, parts, edges):
    pts = {
        p["id"]: (
            p["offset"]["wx"] + p["geom"]["w"] / 2,
            p["offset"]["wy"] + p["geom"]["d"] / 2,
        )
        for p in parts
    }
    cons = []
    for e in edges:
        a, b = e["from"], e["to"]
        u, v = pts[a]
        x, y = pts[b]
        if "ports" in e:
            l, r = e["ports"]
        elif abs(u - x) < 1:
            l, r = ("front", "back") if y > v else ("back", "front")
        elif abs(v - y) < 1:
            l, r = ("right", "left") if x > u else ("left", "right")
        else:
            l, r = "", ""
        k = {
            "from": a + (".port-" + l if l else ""),
            "to": b + (".port-" + r if r else ""),
            "arrow": "none" if style == "wire" else "triangle",
            "routing": "orthogonal2",
            "stroke": dict(color=e["color"], width=e.get("width", 3.6)),
        }
        if e.get("dash"):
            k["stroke"]["dash"] = "8 7"
        if e.get("label"):
            k.update(
                label=e["label"],
                labelFontSize=24,
                labelFontWeight="700",
                labelFontFamily="Source Sans Pro",
                labelColor=e.get("ink", e["color"]),
                labelBg=e.get("bg", bg[style]),
            )
        cons.append(k)
    src = dict(
        canvas=dict(background=bg[style], padding=28, aspectRatio=-1, iconMode="face"),
        theme=dict(
            text=dict(family="Source Sans Pro", size=29, weight="600", color="#173855")
        ),
        nodes=dict(scene=dict(shape="composite", parts=parts, connectors=cons)),
    )
    return dict(
        version=1,
        format="json",
        source=json.dumps(src, ensure_ascii=False, indent=2),
        layout_state=dict(version=1, positions={}),
    )


def net(style, i):
    parts = []
    edges = []

    def n(*p):
        parts.append(buildpart(style, *p))

    def link(a, b, c, **kw):
        edges.append({"from": a, "to": b, "color": c, **kw})

    state = load(ROOT / "evidence" / f"{style}.json")[i]
    if style == "wire":
        inv = yaml.safe_load((ROOT / "inputs" / (state["state"] + ".yaml")).read_text())
        n("gateway", "Gateway", 0, 0, "ink", "globe", "rectangle", 44)
        n("access_a", "Access A", 1.50, 0, "blue", "graph")
        n("access_b", "Access B", 0, 1.715, "blue", "graph")
        n("patch_a", "Panel A", 2.49, 0, "ice", "layers", "rectangle", 21)
        n("patch_b", "Panel B", 0, 2.8, "ice", "layers", "rectangle", 21)
        n("build01", "Build 01", 2.49, 2.8, "chalk", "cpu")
        n("build02", "Build 02", 1.50, 1.715, "cable", "terminal", "rectangle", 42)
        n("nas", "NAS", 3.30, 3.63, "ink", "database", "cylinder", 54)
        n("backup", "Backup", -1, 1.715, "chalk", "database", "cylinder", 36)
        ports = {
            "C03": ("right-28", "left-28"),
            "C07": ("right-73", "left-73"),
            "C04": ("front-28", "back-28"),
            "C08": ("front-73", "back-73"),
            "C09": ("right", "back"),
            "C10": ("front", "left"),
        }
        for c in inv["cables"]:
            a, b = c["a"].split(":")[0], c["b"].split(":")[0]
            k = c["id"]
            data = dict(ports=ports[k]) if k in ports else {}
            if k == "C17":
                link(
                    a,
                    b,
                    ["#EA5623", "#DB1744", "#00845F"][i],
                    label="C17 · " + c["a"].split(":")[1],
                    width=6.2,
                    flow=True,
                    key=k,
                )
            else:
                link(
                    a,
                    b,
                    "#456BAE" if k not in ["C07", "C08", "C09", "C10"] else "#728AA9",
                    key=k,
                    **data,
                )
        assert {p["id"] for p in parts} == {dev["id"] for dev in inv["devices"]}
    elif style == "wan":
        outage = state["path"] == "LTE"
        n("client", "Client", 0, 2, "glacier", "browser")
        n("edge", "Edge", 1, 2, "iris", "shield", "hexagon", 46)
        n(
            "fiber",
            "Fiber down" if outage else "Fiber",
            1,
            1,
            "down" if outage else "neon",
            "bolt",
            "rectangle",
            38,
        )
        n(
            "lte",
            "LTE active" if outage else "LTE",
            2,
            2,
            "backup" if outage else "muted",
            "mobile",
            "rectangle",
            38,
        )
        n("pop", "PoP", 2, 1, "glacier", "globe", "cylinder", 52)
        n("origin", "Origin", 3, 1, "glacier", "terminal", "rectangle", 42)
        a, b = ("#FF6F89", "#FFD663") if outage else ("#64F4C6", "#657794")
        link("client", "edge", "#ACBFFF", flow=True)
        link(
            "edge",
            "fiber",
            a,
            flow=not outage,
            dash=outage,
        )
        link("fiber", "pop", a, flow=not outage, dash=outage)
        link(
            "edge",
            "lte",
            b,
            flow=outage,
            dash=not outage,
        )
        link("lte", "pop", b, flow=outage, dash=not outage)
        link("pop", "origin", "#ACBFFF", flow=True)
    else:
        winner = state["paths"]["10.42.8.21"]
        up = winner and winner["tunnel"]
        n("branch", "Office", 0, 2, "ink", "warehouse", "rectangle", 42)
        n("cgw", "VPN edge", 0, 1, "ink", "lock", "rectangle", 26)
        n(
            "a",
            "VPN A · /24",
            0,
            0,
            "purple" if up == "A" else "chalk",
            "key",
            "rectangle",
            25,
        )
        n(
            "b",
            "VPN B · /16",
            1,
            1,
            "purple" if up == "B" else "chalk",
            "key",
            "rectangle",
            25,
        )
        n("tgw", "Transit GW", 1, 0, "purple", "graph", "hexagon", 38)
        n("vpc", "App VPC", 2, 0, "cloud", "cloud", "rectangle", 28)
        n("app", "EC2", 2, -1, "aws", "cpu", "rectangle", 48)
        n("logs", "Audit VPC", 1, -1, "aqua", "layers", "rectangle", 26)
        link("branch", "cgw", "#3B4C64", flow=True)
        for name in ["a", "b"]:
            on = up == name.upper()
            c = "#7231CC" if on else "#A599BD" if name == "b" and up else "#B97686"
            link("cgw", name, c, dash=not on, flow=on)
            link(name, "tgw", c, dash=not on, flow=on)
        link("tgw", "vpc", "#7639C4" if up else "#AD9FBD", flow=bool(up))
        link("vpc", "app", "#C45E11" if up else "#AD9FBD", flow=bool(up))
        link("tgw", "logs", "#1A8387", dash=True)
    return parts, edges


def ranks(g):
    # Longest dependency level. Start a new component at a stable pivot for cycles.
    incoming = {p["id"]: set() for p in g["nodes"]}
    for edge in g["edges"]:
        incoming[edge["to"]].add(edge["from"])
    columns = defaultdict(list)
    levels = {}
    while incoming:
        ready = [k for k, v in incoming.items() if v <= levels.keys()]
        if not ready:
            ready = [min(incoming, key=lambda k: (len(incoming[k] - levels.keys()), k))]
        for k in ready:
            level = max(
                (levels[v] + 1 for v in incoming.pop(k) if v in levels), default=0
            )
            levels[k] = level
            columns[level].append(k)
    return {
        k: (i, j - (len(col) - 1) / 2)
        for i, col in columns.items()
        for j, k in enumerate(col)
    }


def catalog(g):
    parts = []
    edges = []
    showcase = {
        "OrderService": (0, 1, "ink", "browser"),
        "OrderCreated": (1, 1, "yolk", "bolt"),
        "InventoryService": (1, 2, "paper", "warehouse"),
        "NotifyService": (1, 0, "paper", "bell"),
        "FraudService": (2, 1, "pink", "shield"),
        "FraudCleared": (3, 1, "lime", "key"),
        "PaymentService": (3, 0, "lav", "layers"),
    }
    names = {p["id"]: p["resource"] for p in g["nodes"]}
    custom = (
        set(names.values())
        in (set(showcase), set(showcase) - {"FraudService", "FraudCleared"})
        and len(set(names.values())) == len(names)
        and all(
            (p["kind"] == "event")
            == (p["resource"] in ("OrderCreated", "FraudCleared"))
            for p in g["nodes"]
        )
    )
    federation = (
        set(names.values())
        == {"payment-service", "fulfilment-service", "payment-captured"}
        and len(names) == 4
        and {(p["resource"], p["version"]) for p in g["nodes"] if p["kind"] == "event"}
        == {("payment-captured", "1.0.0"), ("payment-captured", "2.0.0")}
    )
    layout = ranks(g)
    counts = Counter(names.values())
    for p in g["nodes"]:
        event = p["kind"] == "event"
        name = p["resource"]
        x, y, t, ico = (
            showcase[name]
            if custom
            else (
                *layout[p["id"]],
                "yolk" if event else "lav",
                "bolt" if event else "gear",
            )
        )
        title = p["name"]
        if counts[name] > 1:
            title += " v" + p["version"]
        if federation:
            if event:
                plus = p["version"] == "2.0.0"
                title = "Captured v" + p["version"].split(".")[0]
                x, y, t, ico = (
                    (1, 1, "yolk", "bolt") if plus else (1, 0, "pink", "bolt")
                )
            elif name == "payment-service":
                x, y, t, ico = 0, 1, "ink", "layers"
            else:
                x, y, t, ico = 2, 0, "lav", "warehouse"
        parts.append(
            buildpart(
                "catalog",
                p["id"],
                title,
                x,
                y,
                t,
                ico,
                "rectangle" if not event else "hexagon",
            )
        )
    for e in g["edges"]:
        a, b = names[e["from"]], names[e["to"]]
        flow = not custom or b not in ["NotifyService", "InventoryService"]
        data = (
            {"ports": ("right", "front")}
            if custom and a == "OrderCreated" and b == "PaymentService"
            else {}
        )
        edges.append(
            {
                **e,
                **data,
                "color": "#48308C" if flow else "#504C4C",
                "flow": flow,
                "width": 4.4 if flow else 3,
            }
        )
    return parts, edges


def write(style, p, edges, folder):
    folder.mkdir(exist_ok=True, parents=True)
    file = folder / "diagram.isotopo.json"
    dump(file, project(style, p, edges))

    def call(*args):
        r = subprocess.run(["isotopo", *args], capture_output=True, text=True)
        if r.returncode:
            raise ValueError((r.stderr + r.stdout)[:950])

    call("validate", file)
    meta = dict(
        nodes=[dict(id=a["id"], label=a["label"]) for a in p],
        edges=edges,
        background=bg[style],
    )
    for v in ["iso", "top"]:
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / v
            call("render", "--projection", v, "--report", file, target)
            raw = (target / "topology.svg").read_bytes()
            root = ET.fromstring(raw)
            actual = [
                (int(x.get("data-connector")), x.get("data-from"), x.get("data-to"))
                for x in root.findall(".//*[@data-connector]")
            ]
            assert sorted(actual) == [
                (idx, e["from"], e["to"]) for idx, e in enumerate(edges)
            ], actual
            assert sorted(
                x.get("data-part-id") for x in root.findall(".//*[@data-part-id]")
            ) == sorted(n["id"] for n in p)
            (folder / f"{v}.svg").write_bytes(raw)
            report = load(target / "report.json")
            meta[v] = report.get("defects") or []
            if meta[v]:
                print(folder.name, v, len(meta[v]), str(meta[v][0])[:310])
    dump(folder / "map.json", meta)


if __name__ == "__main__":
    if sys.argv[1] == "catalog":
        d = Path(sys.argv[2])
        write("catalog", *catalog(load(d / "graph.json")), d)
    else:
        for s in ["wire", "wan", "vpn"]:
            for j in range(3):
                write(s, *net(s, j), ROOT / "maps" / f"{s}{j}")
