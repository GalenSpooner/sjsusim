#!/usr/bin/env python3
"""Downloads USGS National Map aerial imagery tiles (public domain) into data/source/img/.

Covers the four ground photo tiles (a, b, c, d) and the satellite side-panel picture (aerial).
Tiles are cached as data/source/img/{zoom}/{x}_{y}.jpg; run again to fill any gaps.
"""
from __future__ import annotations

import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

from common import AERIAL, IMG, PHOTO_SPECS, http_get, tile_range

SERVICE = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile"


def jobs() -> list[tuple[int, int, int]]:
    seen: set[tuple[int, int, int]] = set()
    out: list[tuple[int, int, int]] = []
    rects = [(s["x"], s["z"], s["s"], s["s"], s["zoom"]) for s in PHOTO_SPECS]
    rects.append((AERIAL["x"], AERIAL["z"], AERIAL["w"], AERIAL["h"], AERIAL["zoom"]))
    for cx, cz, w, h, zoom in rects:
        x0, y0, x1, y1 = tile_range(cx, cz, w, h, zoom)
        for tx in range(x0, x1 + 1):
            for ty in range(y0, y1 + 1):
                if (zoom, tx, ty) not in seen:
                    seen.add((zoom, tx, ty))
                    out.append((zoom, tx, ty))
    return out


def get(t: tuple[int, int, int]) -> int:
    zoom, tx, ty = t
    p = IMG / str(zoom) / f"{tx}_{ty}.jpg"
    if p.exists() and p.stat().st_size > 500:
        return 0
    data = http_get(f"{SERVICE}/{zoom}/{ty}/{tx}", timeout=40)
    if len(data) < 500:
        raise RuntimeError(f"empty tile {zoom}/{tx}/{ty}")
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(data)
    return 1


def main() -> None:
    js = jobs()
    got = failed = 0
    with ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(get, t): t for t in js}
        for i, f in enumerate(as_completed(futs), 1):
            try:
                got += f.result()
            except Exception as e:  # noqa: BLE001
                failed += 1
                print("tile failed", futs[f], e)
            if i % 100 == 0 or i == len(js):
                print(f"tiles {i}/{len(js)}, downloaded {got}, failed {failed}", flush=True)
    if failed:
        sys.exit(f"{failed} tiles failed; run again to retry")


if __name__ == "__main__":
    main()
