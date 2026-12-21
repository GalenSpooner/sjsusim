"""Shared helpers for the SJSU world tools.

World frame: x is east, z is south, units are metres, heights are metres above sea level.
The game origin (0, 0) sits at a fixed offset from the lat/lon written in public/data/world.json.
The offset was measured from OSM place nodes against the building centroids in the map data.

Data sources (all public domain except OSM):
  - Elevation: U.S. Geological Survey 3DEP, https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer
  - Imagery: U.S. Geological Survey National Map imagery, https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer
  - Map data: OpenStreetMap contributors, ODbL (already converted into data/source/sjsu-seed.json)

Python needs: pillow and numpy  (pip install pillow numpy)
"""
from __future__ import annotations

import math
import struct
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "public" / "data"
SRC = ROOT / "data" / "source"
DEM = SRC / "dem"
IMG = SRC / "img"

# Frame. See the module docstring.
LAT0, LON0 = 37.3352, -121.8863
K = 111320.0                      # metres per degree of latitude
KX = K * math.cos(math.radians(LAT0))  # metres per degree of longitude
XOFF, ZOFF = -562.0, 226.0        # game (0, 0) = (LON0, LAT0) + this offset

# Inner and outer height grids. Values are stored as (height - HMIN) / HS in 16 bits.
HMIN, HS = 0.0, 1 / 300
INNER = {"x0": -1500, "z0": -900, "w": 1401, "h": 1101, "cell": 2}
OUTER = {"x0": -5000, "z0": -5000, "w": 1001, "h": 1001, "cell": 10}
FAR_BOX = 50000.0                 # half size of the far elevation fetch, in metres
FAR_N = 1001                      # far DEM size in pixels

# Ground photo tiles cut from USGS imagery. All are centred near the campus.
# a, b, c and d must be nested (see src/world/materials.ts). r is unused: the shader only
# shows it near its rectangle, and that rectangle is far outside the map.
PHOTO_SPECS = [
    {"n": "a", "x": -100.0, "z": 200.0, "s": 8000.0, "out": 4096, "zoom": 16},
    {"n": "b", "x": 0.0, "z": 0.0, "s": 25600.0, "out": 2048, "zoom": 14},
    {"n": "c", "x": 0.0, "z": 0.0, "s": 80000.0, "out": 2048, "zoom": 12},
    {"n": "d", "x": 0.0, "z": 0.0, "s": 260000.0, "out": 2048, "zoom": 10},
]
PHOTO_R = {"x": -90000.0, "z": -90000.0, "s": 1.0}
# Satellite picture for the side panel: campus and downtown.
AERIAL = {"x": -180.0, "z": 230.0, "w": 3300.0, "h": 2999.0, "out": (1425, 1295), "zoom": 16}

# Far relief: rings around the campus for the distant hills and a square grid over the city.
FAR_A = 720
FAR_RAD = [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 11000, 12000,
           13000, 14000, 15000, 16000, 18000, 20000, 22500, 25000, 27500, 30000, 33000,
           36000, 40000, 45000, 50000]
FAR_RN = {"x": 0.0, "z": 0.0, "n": 230, "s": 30000.0}

UA = "sjsu-sim-revamp/0.1 (SJSU Simulator world data build)"


def to_latlon(x: float, z: float) -> tuple[float, float]:
    """Game x, z (metres) to latitude, longitude (degrees)."""
    return LAT0 - (z - ZOFF) / K, LON0 + (x - XOFF) / KX


def to_game(lat: float, lon: float) -> tuple[float, float]:
    return (lon - LON0) * KX + XOFF, -(lat - LAT0) * K + ZOFF


def box_latlon(x0: float, z0: float, x1: float, z1: float) -> tuple[float, float, float, float]:
    """(lon0, lat0, lon1, lat1) for the game box x0, z0 (north-west) .. x1, z1 (south-east)."""
    lat1, lon0 = to_latlon(x0, z0)
    lat0, lon1 = to_latlon(x1, z1)
    return lon0, lat0, lon1, lat1


def http_get(url: str, timeout: float = 120.0, tries: int = 3) -> bytes:
    last: Exception | None = None
    for _ in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001 - try again on any network error
            last = e
    raise RuntimeError(f"Download failed: {url}: {last}")


def read_tiff_f32(path: Path) -> tuple[int, int, list[float]]:
    """Reads an uncompressed 32-bit float Greyscale TIFF, tiled or in strips. Returns width, height, rows from north to south."""
    b = Path(path).read_bytes()
    bo = "<" if b[:2] == b"II" else ">"
    if struct.unpack(bo + "H", b[2:4])[0] != 42:
        raise ValueError(f"{path}: not a TIFF")
    off = struct.unpack(bo + "I", b[4:8])[0]
    n = struct.unpack(bo + "H", b[off:off + 2])[0]
    T: dict[int, tuple] = {}
    sizes = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8}
    fmts = {1: "B", 3: "H", 4: "I", 11: "f", 12: "d"}
    for i in range(n):
        e = b[off + 2 + i * 12: off + 2 + (i + 1) * 12]
        tag, typ, cnt = struct.unpack(bo + "HHI", e[:8])
        sz = sizes.get(typ, 1) * cnt
        if sz <= 4:
            raw = e[8:8 + sz]
        else:
            vo = struct.unpack(bo + "I", e[8:12])[0]
            raw = b[vo:vo + sz]
        if typ in fmts and cnt <= 100_000_000 // sizes.get(typ, 1):
            T[tag] = struct.unpack(bo + str(cnt) + fmts[typ], raw[:sz])
        else:
            T[tag] = ()
    W, H = T[256][0], T[257][0]
    bps = T[258][0] if 258 in T else 32
    comp = T[259][0] if 259 in T else 1
    sf = T[339][0] if 339 in T else 1
    if comp != 1 or bps != 32 or sf != 3:
        raise ValueError(f"{path}: expected uncompressed 32-bit float samples, got compression {comp}, {bps} bits, format {sf}")
    out = [0.0] * (W * H)
    if 322 in T:  # tiled
        tw, th = T[322][0], T[323][0]
        offs, cnts = T[324], T[325]
        tiles_x = (W + tw - 1) // tw
        for ti, (o, c) in enumerate(zip(offs, cnts)):
            ty, tx = divmod(ti, tiles_x)
            if tx * tw >= W or ty * th >= H:
                continue
            # Empty tiles are written for places with no survey data (open water and the map edge).
            vals = struct.unpack(bo + str(tw * th) + "f", b[o:o + tw * th * 4]) if c >= tw * th * 4 else [float("nan")] * (tw * th)
            for yy in range(min(th, H - ty * th)):
                dst = (ty * th + yy) * W + tx * tw
                row = yy * tw
                for xx in range(min(tw, W - tx * tw)):
                    out[dst + xx] = vals[row + xx]
    else:  # strips, one row after the other
        offs, cnts = T[273], T[279]
        rows = T[278][0] if 278 in T else H
        y = 0
        for o, c in zip(offs, cnts):
            vals = struct.unpack(bo + str(rows * W) + "f", b[o:o + rows * W * 4])
            base = y * W
            n = min(len(vals), len(out) - base)
            out[base:base + n] = vals[:n]
            y += rows
    return W, H, out


def lon2tilex(lon: float, z: int) -> float:
    return (lon + 180.0) / 360.0 * (1 << z)


def lat2tiley(lat: float, z: int) -> float:
    r = math.radians(lat)
    return (1.0 - math.log(math.tan(r) + 1.0 / math.cos(r)) / math.pi) / 2.0 * (1 << z)


def tile_range(cx: float, cz: float, w: float, h: float, zoom: int) -> tuple[int, int, int, int]:
    """Tile numbers (x0, y0, x1, y1), inclusive, that cover a game rectangle (w east-west, h north-south)."""
    lon0, lat0, lon1, lat1 = box_latlon(cx - w / 2, cz - h / 2, cx + w / 2, cz + h / 2)
    return (int(lon2tilex(lon0, zoom)), int(lat2tiley(lat1, zoom)),
            int(lon2tilex(lon1, zoom)), int(lat2tiley(lat0, zoom)))


def dem_sample(grid: tuple[int, int, list[float]], x0: float, z0: float, span_x: float, span_z: float, x: float, z: float) -> float:
    """Bilinear sample of a north-up DEM that covers game [x0, x0+span_x] x [z0, z0+span_z]."""
    W, H, d = grid
    u = (x - x0) / span_x * W - 0.5
    v = (z - z0) / span_z * H - 0.5
    i = min(max(int(math.floor(u)), 0), W - 2)
    j = min(max(int(math.floor(v)), 0), H - 2)
    a = min(max(u - i, 0.0), 1.0)
    b = min(max(v - j, 0.0), 1.0)
    k = j * W + i
    return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + W] * (1 - a) + d[k + W + 1] * a) * b
