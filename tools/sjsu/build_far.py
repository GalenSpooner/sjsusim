#!/usr/bin/env python3
"""Builds the far layer (distant hills and the outer square) from the USGS 3DEP far DEM.

Reads data/source/dem/far.tif (100 km x 100 km around the campus, 100 m pixels) and writes:
  public/data/far.json        {A, rad, rn: {x, z, n, s}, roads: []}   (see src/world/far.ts, Relief in src/world/types.ts)
  public/data/far.bin         int16 heights * 8: rings (rad.length * A) then the rn square (n * n)
  public/data/farb.bin        empty: no distant building records (the detailed city carries the buildings)
  public/data/roads_wide.json {"n": [], "e": []}  no extra far roads
  public/data/nav_outer.json  {"n": [], "e": []}  no outer navigation graph

Relief heights are metres above sea level; missing survey pixels (open water to the south-west) are sea level.
"""
from __future__ import annotations

import json
import math
import struct
from array import array

from common import DATA, DEM, FAR_A, FAR_BOX, FAR_N, FAR_RAD, FAR_RN, dem_sample, read_tiff_f32


def main() -> None:
    W, H, d = read_tiff_f32(DEM / "far.tif")
    assert (W, H) == (FAR_N, FAR_N), (W, H)
    span = 2 * FAR_BOX
    x0 = z0 = -FAR_BOX

    def at(x: float, z: float) -> float:
        v = dem_sample((W, H, d), x0, z0, span, span, x, z)
        if v != v or v < -50 or v > 4000:
            return 0.0
        return max(0.0, v)

    vals: list[int] = []
    # rings: index i * A + k, angle k going clockwise from north (x = sin, z = cos) as far.ts and Relief.at expect
    for i, rad in enumerate(FAR_RAD):
        for k in range(FAR_A):
            if rad == 0:
                v = at(0.0, 0.0)
            else:
                th = k / FAR_A * 2 * math.pi
                v = at(math.sin(th) * rad, math.cos(th) * rad)
            vals.append(min(32767, int(round(v * 8))))
    # rn square: index N*A + j*n + i, i along x, j along z
    n, s, cx, cz = FAR_RN["n"], FAR_RN["s"], FAR_RN["x"], FAR_RN["z"]
    for j in range(n):
        z = cz + (j / (n - 1) - 0.5) * s  # same node positions far.ts draws and Relief.at samples
        for i in range(n):
            x = cx + (i / (n - 1) - 0.5) * s
            vals.append(min(32767, int(round(at(x, z) * 8))))

    a = array("h", vals)
    if __import__("sys").byteorder != "little":
        a.byteswap()
    (DATA / "far.bin").write_bytes(a.tobytes())
    (DATA / "far.json").write_text(json.dumps({"A": FAR_A, "rad": FAR_RAD, "rn": FAR_RN, "roads": []}, separators=(",", ":")))
    (DATA / "farb.bin").write_bytes(b"")
    (DATA / "roads_wide.json").write_text('{"n":[],"e":[]}')
    (DATA / "nav_outer.json").write_text('{"n":[],"e":[]}')

    h = [v / 8 for v in vals]
    rn = h[len(FAR_RAD) * FAR_A:]
    print(f"far.bin: {len(vals)} samples ({len(a.tobytes()) / 1024:.0f} KB), rings {len(FAR_RAD)} x {FAR_A}, square {n} x {n} at {s / 1000:.0f} km")
    print(f"  ring heights {min(h[:len(FAR_RAD) * FAR_A]):.0f} .. {max(h[:len(FAR_RAD) * FAR_A]):.0f} m, square heights {min(rn):.0f} .. {max(rn):.0f} m")
    # directions for a sanity check: highest point east (Mount Hamilton side) and west/south-west (Santa Cruz Mountains)
    for name, deg in (("north", 0), ("east", 90), ("south", 180), ("west", 270)):
        k = int(deg / 360 * FAR_A) % FAR_A
        peak = max(h[i * FAR_A + k] for i in range(1, len(FAR_RAD)))
        print(f"  highest point toward {name}: {peak:.0f} m")


if __name__ == "__main__":
    main()
