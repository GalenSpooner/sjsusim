#!/usr/bin/env python3
"""Downloads San Jose elevation from USGS 3DEP (public domain) into data/source/dem/.

Three float32 GeoTIFFs, row 0 = north:
  inner.tif  the play box at 2 m (1401 x 1101), for terrain.bin
  outer.tif  the area around it at 10 m (1001 x 1001), for outer.bin
  far.tif    100 km around the campus (1001 x 1001), for the far hills in far.bin
Files that already exist are kept; pass --force to download again.
"""
from __future__ import annotations

import sys
import time
import urllib.parse

from common import DEM, FAR_BOX, FAR_N, INNER, OUTER, box_latlon, http_get, read_tiff_f32

SERVICE = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage"


def fetch(name: str, x0: float, z0: float, x1: float, z1: float, w: int, h: int, force: bool) -> None:
    path = DEM / f"{name}.tif"
    if path.exists() and path.stat().st_size > 1000 and not force:
        print(f"{name}: cached ({path.stat().st_size / 1e6:.1f} MB)")
        return
    lon0, lat0, lon1, lat1 = box_latlon(x0, z0, x1, z1)
    q = urllib.parse.urlencode({
        "bbox": f"{lon0:.6f},{lat0:.6f},{lon1:.6f},{lat1:.6f}", "bboxSR": "4326", "size": f"{w},{h}",
        "imageSR": "4326", "format": "tiff", "pixelType": "F32", "noDataInterpretation": "esriNoDataMatchAny",
        "interpolation": "RSP_BilinearInterpolation", "f": "image",
    })
    t = time.time()
    data = http_get(f"{SERVICE}?{q}", timeout=180)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    W, H, d = read_tiff_f32(path)
    good = [v for v in d if v == v and -100 < v < 4000]
    print(f"{name}: {len(data) / 1e6:.1f} MB in {time.time() - t:.0f} s, {W}x{H}, height {min(good):.1f}..{max(good):.1f} m")


def main() -> None:
    force = "--force" in sys.argv
    i, o = INNER, OUTER
    fetch("inner", i["x0"], i["z0"], i["x0"] + i["w"] * i["cell"], i["z0"] + i["h"] * i["cell"], i["w"], i["h"], force)
    fetch("outer", o["x0"], o["z0"], o["x0"] + o["w"] * o["cell"], o["z0"] + o["h"] * o["cell"], o["w"], o["h"], force)
    fetch("far", -FAR_BOX, -FAR_BOX, FAR_BOX, FAR_BOX, FAR_N, FAR_N, force)


if __name__ == "__main__":
    main()
