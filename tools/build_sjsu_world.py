#!/usr/bin/env python3
"""Backward-compatible entry point. The SJSU world build now lives in tools/sjsu/.

  python tools/sjsu/fetch_dem.py        USGS 3DEP elevation -> data/source/dem
  python tools/sjsu/fetch_imagery.py    USGS imagery tiles -> data/source/img
  python tools/sjsu/build_world.py      seed -> chunks, registry, world.json, nav.json
  python tools/sjsu/build_terrain.py    DEM -> terrain.bin, outer.bin, building bases
  python tools/sjsu/build_photos.py     imagery -> photo_*.jpg, photo.json, photo.gen.ts, aerial.jpg
  python tools/sjsu/build_far.py        far DEM -> far.json, far.bin
  python tools/sjsu/build_map.py        map.jpg, map_city.jpg
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "sjsu"))

from build_world import main  # noqa: E402

if __name__ == "__main__":
    main()
