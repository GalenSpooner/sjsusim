#!/usr/bin/env python3
"""Builds the height grids from the USGS 3DEP downloads in data/source/dem/.

Writes public/data/terrain.bin (play box, 2 m cells, 1401 x 1101), public/data/outer.bin
(the area around it, 10 m cells, 1001 x 1001), updates hmin/hs in public/data/world.json and
lifts every building in public/data/c/*.json to the real ground height under it.

Encoding (see server/grid.js and Terrain.at in src/world/types.ts): plain little-endian uint16 rows,
height = hmin + value * hs. The vite build packs the grids afterwards; both readers take either form.
"""
from __future__ import annotations

import json
import os
import struct
from array import array

from common import DATA, DEM, HMIN, HS, INNER, OUTER, dem_sample, read_tiff_f32

MAXV = 65535


def encode(d: list[float], hmin: float, hs: float) -> array:
    a = array("H")
    top = hmin + MAXV * hs
    clamp_hi = 0
    for v in d:
        if v != v:
            v = hmin
        if v > top:
            clamp_hi += 1
            v = top
        q = int(round((v - hmin) / hs))
        a.append(0 if q < 0 else MAXV if q > MAXV else q)
    if clamp_hi:
        print(f"  warning: {clamp_hi} values clamped at {top:.1f} m")
    return a


def write_u16(path, a: array) -> None:
    if os.sys.byteorder != "little":
        a = array("H", a)
        a.byteswap()
    path.write_bytes(a.tobytes())


def main() -> None:
    meta = json.loads((DATA / "world.json").read_text())
    inner = read_tiff_f32(DEM / "inner.tif")
    outer = read_tiff_f32(DEM / "outer.tif")
    iw, ih, idata = inner
    ow, oh, odata = outer
    assert (iw, ih) == (INNER["w"], INNER["h"]), (iw, ih)
    assert (ow, oh) == (OUTER["w"], OUTER["h"]), (ow, oh)

    gi = encode(idata, HMIN, HS)
    go = encode(odata, HMIN, HS)
    write_u16(DATA / "terrain.bin", gi)
    write_u16(DATA / "outer.bin", go)

    meta["hmin"] = HMIN
    meta["hs"] = HS
    meta["outer"]["hmin"] = HMIN
    meta["outer"]["hs"] = HS
    (DATA / "world.json").write_text(json.dumps(meta, separators=(",", ":"), ensure_ascii=False))

    def stats(d):
        g = [v for v in d if v == v]
        return min(g), sum(g) / len(g), max(g)

    print("terrain.bin: %d x %d, height %.1f .. %.1f m, mean %.1f m" % (iw, ih, *[stats(idata)[i] for i in (0, 2, 1)]))
    print("outer.bin:   %d x %d, height %.1f .. %.1f m, mean %.1f m" % (ow, oh, *[stats(odata)[i] for i in (0, 2, 1)]))

    # Lift buildings to the real ground under them.
    cdir = DATA / "c"
    n = moved = 0
    hrange = [1e9, -1e9]
    for fn in sorted(os.listdir(cdir)):
        p = cdir / fn
        d = json.loads(p.read_text())
        changed = False
        for b in d.get("b", []):
            poly = b["p"]
            cx = sum(poly[0::2]) / (len(poly) // 2)
            cz = sum(poly[1::2]) / (len(poly) // 2)
            h = dem_sample(inner, INNER["x0"], INNER["z0"], INNER["w"] * INNER["cell"], INNER["h"] * INNER["cell"], cx, cz)
            h = round(max(HMIN, min(240.0, h)) * 20) / 20  # 5 cm steps
            hrange[0] = min(hrange[0], h)
            hrange[1] = max(hrange[1], h)
            n += 1
            if abs(b["g"] - h) > 0.01 or abs(b["gm"] - h) > 0.01:
                moved += 1
                b["g"] = h
                b["gm"] = h
                changed = True
        if changed:
            p.write_text(json.dumps(d, separators=(",", ":"), ensure_ascii=False))
    print(f"buildings: {n} lifted to ground heights {hrange[0]:.2f} .. {hrange[1]:.2f} m ({moved} changed)")


if __name__ == "__main__":
    main()
