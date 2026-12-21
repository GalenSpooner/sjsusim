#!/usr/bin/env python3
"""Rebuilds the streamed map from data/source/sjsu-seed.json.

Writes public/data/c/*.json (437 chunks), public/data/registry.json, public/data/world.json,
public/data/nav.json and public/data/pois.json. The seed holds the OpenStreetMap extract for
San Jose State and downtown San Jose (ODbL); see tools/sjsu/export_seed.py.

After this, run build_terrain.py (heights and building bases), build_photos.py, build_far.py
and build_map.py. Old UW aliases (Kane Hall, Odegaard Library, ...) are gone: they were added by
the previous build script and are not part of the seed.
"""
from __future__ import annotations

import json
import math
import shutil
from collections import defaultdict
from pathlib import Path

from common import DATA, HMIN, HS, SRC
from looks import apply_looks

CHUNK = 128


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


def main() -> None:
    seed = json.loads((SRC / "sjsu-seed.json").read_text())
    meta = seed["meta"]
    X0, Z0, X1, Z1 = meta["x0"], meta["z0"], meta["x0"] + meta["w"] * meta["cell"], meta["z0"] + meta["h"] * meta["cell"]

    chunk_data: dict[tuple[int, int], dict[str, list]] = defaultdict(lambda: defaultdict(list))
    registry: list[dict] = []
    buildings = sorted(seed["buildings"], key=lambda b: b["i"])
    for b in buildings:
        kind = b.get("k", "yes")
        row = {k: b[k] for k in ("i", "p", "h", "g", "gm", "e", "tp", "r", "s", "c", "rc", "f") if k in b}
        if b.get("n"):
            row["n"] = b["n"]
        apply_looks(row)
        cx, cz = centroid(row["p"])
        chunk_data[(math.floor(cx / CHUNK), math.floor(cz / CHUNK))]["b"].append(row)
        name = row.get("n") or ""
        registry.append({"i": row["i"], "name": name or f"Building {row['i']}", "named": bool(name), "aliases": [],
                         "x": round(cx, 2), "z": round(cz, 2), "area": round(area(row["p"]), 1),
                         "height": round(row["e"], 1), "floors": row["f"], "kind": kind, "entrances": []})

    road_rows: list[dict] = []
    for src in seed["roads"]:
        r = {"k": src["k"], "c": src["c"], "w": src["w"], "p": src["p"]}
        road_rows.append(r)
        for key in chunks_for(r["p"]):
            chunk_data[key]["r"].append(r)

    for a in seed["areas"]:
        # The seed marks OSM grass, parks and lawns as 'G', but the ground shader draws 'G' as gravel
        # and 'T' as green turf. Send San Jose's lawns and parks through as turf so Tower Lawn is grass.
        if a["k"] == "G":
            a = {**a, "k": "T"}
        for key in chunks_for(a["p"]):
            chunk_data[key]["a"].append(a)

    for t in seed["trees"]:
        chunk_data[(math.floor(t[0] / CHUNK), math.floor(t[1] / CHUNK))]["t"].extend(t)
    for p in seed["props"]:
        chunk_data[(math.floor(p[1] / CHUNK), math.floor(p[2] / CHUNK))]["p"].append(p)

    OUT = DATA
    cdir = OUT / "c"
    if cdir.exists():
        shutil.rmtree(cdir)
    cdir.mkdir(parents=True)
    min_cx, max_cx = math.floor(X0 / CHUNK), math.floor((X1 - 1) / CHUNK)
    min_cz, max_cz = math.floor(Z0 / CHUNK), math.floor((Z1 - 1) / CHUNK)
    all_chunks = [(x, z) for x in range(min_cx, max_cx + 1) for z in range(min_cz, max_cz + 1)]
    for key in all_chunks:
        payload = dict(chunk_data.get(key, {}))
        (cdir / f"{key[0]}_{key[1]}.json").write_text(json.dumps(payload, separators=(",", ":")))

    outer = {**meta["outer"], "hmin": HMIN, "hs": HS}
    world = {"origin": meta["origin"], "x0": meta["x0"], "z0": meta["z0"], "w": meta["w"], "h": meta["h"], "cell": meta["cell"],
             "hmin": HMIN, "hs": HS, "lake": meta["lake"], "chunk": CHUNK, "chunks": all_chunks, "play": meta["play"],
             "campus": meta["campus"], "places": seed["places"], "outer": outer}
    (OUT / "world.json").write_text(json.dumps(world, separators=(",", ":"), ensure_ascii=False))
    (OUT / "registry.json").write_text(json.dumps(registry, separators=(",", ":"), ensure_ascii=False))
    (OUT / "pois.json").write_text("[]")
    ped = graph(road_rows, lambda r: r["k"] == "B" or r["c"] in {"res", "ter", "sec", "pri"})
    car = graph(road_rows, lambda r: r["k"] == "A")
    (OUT / "nav.json").write_text(json.dumps({"car": car, "ped": ped, "sig": []}, separators=(",", ":")))

    named = sum(1 for r in registry if r["named"])
    print(f"Built {len(buildings)} buildings ({named} named), {len(road_rows)} roads, {len(seed['areas'])} areas, "
          f"{len(seed['trees'])} trees, {len(seed['props'])} props, {len(all_chunks)} chunks")
    print("Next: python tools/sjsu/build_terrain.py, build_photos.py, build_far.py, build_map.py")


if __name__ == "__main__":
    main()
