#!/usr/bin/env python3
"""Convert the SJSU/downtown OSM extract into UW Simulator's runtime data."""
from __future__ import annotations

import json
import math
import shutil
import struct
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent / "sjsu-sim" / "public" / "data" / "sjsu-map.json"
OUT = ROOT / "public" / "data"
DX, DZ = -100.0, 228.0
GROUND = 25.0
CHUNK = 128
X0, Z0, X1, Z1 = -1500, -900, 1300, 1300
CELL = 2


def load() -> dict:
    return json.loads(SOURCE.read_text())


def flat(points: list[list[float]]) -> list[float]:
    q = [[round(p[0] + DX, 2), round(p[1] + DZ, 2)] for p in points]
    if len(q) > 2 and q[0] == q[-1]:
        q.pop()
    out: list[float] = []
    for x, z in q:
        if not out or x != out[-2] or z != out[-1]:
            out.extend((x, z))
    return out


def bounds(p: list[float]) -> tuple[float, float, float, float]:
    return min(p[0::2]), min(p[1::2]), max(p[0::2]), max(p[1::2])


def centroid(p: list[float]) -> tuple[float, float]:
    return sum(p[0::2]) / (len(p) // 2), sum(p[1::2]) / (len(p) // 2)


def area(p: list[float]) -> float:
    a = 0.0
    n = len(p) // 2
    for i in range(n):
        j = (i - 1) % n
        a += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]
    return abs(a) / 2


def chunks_for(p: list[float]):
    ax, az, bx, bz = bounds(p)
    for cx in range(math.floor(ax / CHUNK), math.floor(bx / CHUNK) + 1):
        for cz in range(math.floor(az / CHUNK), math.floor(bz / CHUNK) + 1):
            yield cx, cz


def building_look(kind: str, name: str) -> tuple[str, str, str]:
    text = (name or "").lower()
    if "tower hall" in text or kind in {"church", "cathedral", "chapel"}:
        return "brickold", "#a66b50", "#5a4d48"
    if any(n in text for n in ("interdisciplinary science", "business tower", "boccardo business", "martin luther king")):
        return "darkglass", "#52636c", "#343c42"
    if "student union" in text:
        return "panel", "#c2aa84", "#70675d"
    if "art building" in text:
        return "concrete", "#d2c7b4", "#77716a"
    if kind in {"commercial", "retail", "hotel", "motel", "cinema"}:
        return "store", "#b58b6e", "#6b625b"
    if kind in {"apartments", "dormitory", "residential"}:
        return "panel", "#b9afa2", "#716c66"
    if kind in {"house", "detached"}:
        return "house", "#b8aa98", "#655e58"
    if kind in {"garage", "garages", "parking"}:
        return "garage", "#aaa9a4", "#666765"
    if kind in {"industrial", "shed", "construction", "tent"}:
        return "industrial", "#a39d91", "#555653"
    if kind in {"university", "college", "school", "civic", "public", "government"}:
        return "concrete", "#b7aa96", "#67635d"
    return "brickmod", "#a9795f", "#5f5852"


def road_type(kind: str) -> tuple[str, str]:
    if kind in {"primary", "primary_link"}:
        return "A", "pri"
    if kind in {"secondary", "secondary_link"}:
        return "A", "sec"
    if kind == "tertiary":
        return "A", "ter"
    if kind == "residential":
        return "A", "res"
    if kind == "service":
        return "A", "ser"
    if kind == "cycleway":
        return "B", "cyc"
    if kind == "steps":
        return "B", "ste"
    if kind == "pedestrian":
        return "B", "ped"
    return "B", "foo"


def length(p: list[float]) -> float:
    return sum(math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) for i in range(0, len(p) - 2, 2))


def graph(rows: list[dict], include) -> dict:
    nodes: list[float] = []
    ids: dict[tuple[float, float], int] = {}
    edges: list[dict] = []

    def node(x: float, z: float) -> int:
        key = (round(x, 1), round(z, 1))
        if key not in ids:
            ids[key] = len(nodes) // 2
            nodes.extend(key)
        return ids[key]

    for r in rows:
        if not include(r):
            continue
        p = r["p"]
        if len(p) < 4:
            continue
        a, b = node(p[0], p[1]), node(p[-2], p[-1])
        edges.append({"a": a, "b": b, "p": p, "l": round(length(p), 2), "w": r["w"], "c": r["c"]})
    return {"n": nodes, "e": edges}


def raw_grid(path: Path, w: int, h: int, value: int = 0):
    path.write_bytes(struct.pack("<H", value) * (w * h))


def make_map(data: dict, buildings: list[dict], roads: list[dict]):
    scale = 0.8
    width, height = int((X1 - X0) * scale), int((Z1 - Z0) * scale)
    im = Image.new("RGB", (width, height), "#d8d2c4")
    d = ImageDraw.Draw(im)
    xy = lambda p: [((p[i] - X0) * scale, (p[i + 1] - Z0) * scale) for i in range(0, len(p), 2)]
    area_colors = {"park": "#83a96e", "grass": "#94b77a", "garden": "#78a365", "pitch": "#6c9b67"}
    for a in data["areas"]:
        p = flat(a["p"])
        if len(p) >= 6:
            d.polygon(xy(p), fill=area_colors.get(a["k"], "#a9b889"))
    for r in roads:
        color = "#f1eee7" if r["k"] == "B" else "#777a7d"
        d.line(xy(r["p"]), fill=color, width=max(1, int(r["w"] * scale)), joint="curve")
    for b in buildings:
        d.polygon(xy(b["p"]), fill="#aa765e", outline="#765144", width=1)
    im.save(OUT / "map.jpg", quality=88, optimize=True)
    im.resize((1120, 880)).save(OUT / "map_city.jpg", quality=85, optimize=True)


def main():
    data = load()
    chunk_data: dict[tuple[int, int], dict[str, list]] = defaultdict(lambda: defaultdict(list))
    registry: list[dict] = []
    buildings: list[dict] = []
    named_by_text: dict[str, dict] = {}

    for n, src in enumerate(data["buildings"]):
        p = flat(src["p"])
        if len(p) < 6 or area(p) < 3:
            continue
        name, kind = src.get("n") or "", src.get("k") or "yes"
        h = max(2.8, min(120.0, float(src.get("h") or 9)))
        if "tower hall" in name.lower():
            h = max(h, 18.0)
        style, color, roof = building_look(kind, name)
        bid = 10000 + n
        floors = max(1, round(h / (3.6 if style in {"store", "industrial"} else 3.2)))
        b = {"i": bid, "p": p, "g": GROUND, "gm": GROUND, "e": round(h, 2), "tp": round(h, 2),
             "r": {"t": "f", "u": []}, "s": style, "c": color, "rc": roof, "f": floors}
        if name:
            b["n"] = name
        buildings.append(b)
        cx, cz = centroid(p)
        chunk_data[(math.floor(cx / CHUNK), math.floor(cz / CHUNK))]["b"].append(b)
        entry = {"i": bid, "name": name or f"Building {bid}", "named": bool(name), "aliases": [], "x": round(cx, 2),
                 "z": round(cz, 2), "area": round(area(p), 1), "height": round(h, 1), "floors": floors,
                 "kind": kind, "entrances": []}
        registry.append(entry)
        if name:
            named_by_text[name.lower()] = entry

    road_rows: list[dict] = []
    for src in data["roads"]:
        p = flat(src["p"])
        if len(p) < 4:
            continue
        k, c = road_type(src["k"])
        r = {"k": k, "c": c, "w": round(max(1.2, float(src.get("w") or 2.2)), 2), "p": p}
        road_rows.append(r)
        for key in chunks_for(p):
            chunk_data[key]["r"].append(r)

    area_kind = {"park": "G", "grass": "G", "garden": "S", "pitch": "T"}
    for src in data["areas"]:
        p = flat(src["p"])
        if len(p) < 6:
            continue
        a = {"k": area_kind.get(src["k"], "G"), "p": p}
        for key in chunks_for(p):
            chunk_data[key]["a"].append(a)

    for x, z, h in data["trees"]:
        x, z = round(x + DX, 2), round(z + DZ, 2)
        chunk_data[(math.floor(x / CHUNK), math.floor(z / CHUNK))]["t"].extend((x, z, max(4, min(26, h)), 1, max(1.5, h * .18)))

    # A few useful ride/interaction props near Tower Lawn and the Student Union.
    props = [
        ("bikerack", -287, 248, 0.0), ("bikerack", -72, 92, 1.57),
        ("bench", -296, 264, 0.0), ("bench", -270, 270, 3.14),
        ("streetlamp", -300, 226, 0.0), ("streetlamp", -265, 245, 0.0),
    ]
    for prop in props:
        chunk_data[(math.floor(prop[1] / CHUNK), math.floor(prop[2] / CHUNK))]["p"].append(list(prop))

    places = [{"n": p["n"], "x": round(p["x"] + DX, 1), "z": round(p["z"] + DZ, 1)} for p in data["places"]]
    # Keep legacy mission characters distributed around real SJSU buildings without exposing Seattle names in map search.
    legacy = {
        "Kane Hall": "Tower Hall", "Odegaard Undergraduate Library": "Doctor Martin Luther King Junior Library",
        "Husky Union Building": "Diaz Compean Student Union", "Mary Gates Hall": "Duncan Hall",
        "Paccar Hall": "Boccardo Business Center", "Allen Library": "Doctor Martin Luther King Junior Library",
        "Communications Building": "Dwight Bentel Hall", "Gerberding Hall": "Administration Building",
    }
    for old, new in legacy.items():
        target = named_by_text.get(new.lower())
        if target:
            registry.append({**target, "i": target["i"] + 50000, "name": old, "named": False})

    OUT.mkdir(parents=True, exist_ok=True)
    cdir = OUT / "c"
    if cdir.exists():
        shutil.rmtree(cdir)
    cdir.mkdir()
    min_cx, max_cx = math.floor(X0 / CHUNK), math.floor((X1 - 1) / CHUNK)
    min_cz, max_cz = math.floor(Z0 / CHUNK), math.floor((Z1 - 1) / CHUNK)
    all_chunks = [(x, z) for x in range(min_cx, max_cx + 1) for z in range(min_cz, max_cz + 1)]
    for key in all_chunks:
        payload = dict(chunk_data.get(key, {}))
        (cdir / f"{key[0]}_{key[1]}.json").write_text(json.dumps(payload, separators=(",", ":")))

    world = {
        "origin": [-121.8863, 37.3352], "x0": X0, "z0": Z0, "w": (X1 - X0) // CELL + 1,
        "h": (Z1 - Z0) // CELL + 1, "cell": CELL, "hmin": GROUND, "hs": 1 / 300,
        "lake": -500, "chunk": CHUNK, "chunks": all_chunks,
        "play": [X0 + 30, Z0 + 30, X1 - 30, Z0 + 30, X1 - 30, Z1 - 30, X0 + 30, Z1 - 30],
        "campus": [[-520, 110, 320, 110, 320, 610, -520, 610]], "places": places,
        "outer": {"x0": -5000, "z0": -5000, "w": 1001, "h": 1001, "cell": 10, "hmin": GROUND, "hs": 1 / 300},
    }
    (OUT / "world.json").write_text(json.dumps(world, separators=(",", ":")))
    (OUT / "registry.json").write_text(json.dumps(registry, separators=(",", ":")))
    (OUT / "pois.json").write_text("[]")
    ped = graph(road_rows, lambda r: r["k"] == "B" or r["c"] in {"res", "ter", "sec", "pri"})
    car = graph(road_rows, lambda r: r["k"] == "A")
    (OUT / "nav.json").write_text(json.dumps({"car": car, "ped": ped, "sig": []}, separators=(",", ":")))
    (OUT / "nav_outer.json").write_text('{"n":[],"e":[]}')
    (OUT / "roads_wide.json").write_text('{"n":[],"e":[]}')
    raw_grid(OUT / "terrain.bin", world["w"], world["h"])
    raw_grid(OUT / "outer.bin", world["outer"]["w"], world["outer"]["h"])
    make_map(data, buildings, road_rows)
    print(f"Built {len(buildings)} buildings, {len(road_rows)} roads, {len(all_chunks)} chunks")


if __name__ == "__main__":
    main()
