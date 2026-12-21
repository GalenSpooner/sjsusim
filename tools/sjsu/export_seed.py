#!/usr/bin/env python3
"""One-off migration: writes data/source/sjsu-seed.json from the map chunks currently in public/data.

The original OSM extract (../sjsu-sim/public/data/sjsu-map.json) is not in this repository, so the
current chunks (buildings, roads, areas, trees, props and places) are saved as an in-repo seed.
tools/sjsu/build_world.py rebuilds public/data from that seed. Run this only to re-seed.

The seed keeps map data (OpenStreetMap, ODbL), no imagery or heights.
"""
from __future__ import annotations

import json
import os

from common import DATA, SRC


def main() -> None:
    world = json.loads((DATA / "world.json").read_text())
    reg = {r["i"]: r for r in json.loads((DATA / "registry.json").read_text())}
    buildings: dict[int, dict] = {}
    roads: dict[tuple, dict] = {}
    areas: dict[tuple, dict] = {}
    trees: dict[tuple, list] = {}
    props: dict[tuple, list] = {}
    cdir = DATA / "c"
    for fn in sorted(os.listdir(cdir)):
        d = json.loads((cdir / fn).read_text())
        for b in d.get("b", []):
            if b["i"] not in buildings:
                k = reg.get(b["i"], {}).get("kind", "yes")
                buildings[b["i"]] = {**b, "k": k}
        for r in d.get("r", []):
            roads.setdefault((r["k"], r.get("c", ""), r["w"], tuple(r["p"])), r)
        for a in d.get("a", []):
            areas.setdefault((a["k"], tuple(a["p"])), a)
        t = d.get("t", [])
        for i in range(0, len(t), 5):
            trees[(t[i], t[i + 1])] = t[i:i + 5]
        for p in d.get("p", []):
            props[(p[0], p[1], p[2])] = p
    seed = {
        "source": "OpenStreetMap contributors, ODbL. Extracted for the SJSU campus and downtown San Jose and imported from the original sjsu-sim map file.",
        "meta": {k: world[k] for k in ("origin", "x0", "z0", "w", "h", "cell", "hmin", "hs", "lake", "chunk", "play", "campus", "outer")},
        "places": world["places"],
        "buildings": sorted(buildings.values(), key=lambda b: b["i"]),
        "roads": list(roads.values()),
        "areas": list(areas.values()),
        "trees": list(trees.values()),
        "props": list(props.values()),
    }
    SRC.mkdir(parents=True, exist_ok=True)
    out = SRC / "sjsu-seed.json"
    out.write_text(json.dumps(seed, separators=(",", ":"), ensure_ascii=False))
    print(f"seed: {len(buildings)} buildings, {len(roads)} roads, {len(areas)} areas, {len(trees)} trees, {len(props)} props, {len(seed['places'])} places -> {out.relative_to(SRC.parents[1])} ({out.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
