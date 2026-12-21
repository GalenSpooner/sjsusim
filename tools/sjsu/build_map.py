#!/usr/bin/env python3
"""Draws the two map pictures from the seed map data and the elevation grid.

  public/data/map.jpg       2240 x 1760 px, the play box (x -1500..1300, z -900..1300) at 0.8 px/m
  public/data/map_city.jpg  1000 x 1000 px, the outer box (x -5000..5010, z -5000..5010) with hillshade

The map UI (src/ui/map.ts) places labels, the player arrow and routes on top of these, so they hold
no text. Needs pillow and numpy. Run after build_world.py and build_terrain.py.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from common import DATA, DEM, OUTER, SRC, read_tiff_f32

SEED = json.loads((SRC / "sjsu-seed.json").read_text())
BOX = (-1500.0, -900.0, 1300.0, 1300.0)          # play box: x0, z0, x1, z1
PX = 0.8                                          # map.jpg pixels per metre
AREA_COL = {"G": (180, 207, 159), "T": (152, 196, 150), "S": (169, 200, 150)}
BCOL = {"brickold": (192, 122, 95), "brickmod": (201, 138, 109), "house": (217, 184, 154), "panel": (216, 198, 173),
        "garage": (196, 192, 184), "store": (217, 162, 129), "concrete": (207, 199, 183), "darkglass": (143, 160, 170),
        "industrial": (185, 179, 166), "sport": (190, 170, 150), "metal": (190, 195, 198)}
BG = (236, 231, 220)
LINE_CASE = (190, 182, 166)
PRI = {"pri": (246, 217, 143), "sec": (247, 228, 166), "ter": (248, 233, 178), "res": (252, 250, 245), "ser": (247, 244, 238)}
PATH = {"ped": (222, 209, 187), "cyc": (201, 220, 192), "ste": (205, 195, 178), "foo": (214, 202, 182)}
ROAD_ORDER = {"foo": 0, "ste": 0, "cyc": 0, "ped": 0, "ser": 1, "res": 2, "ter": 3, "sec": 4, "pri": 5}


def building_styles() -> dict[int, str]:
    """Building styles are assigned by build_world.py into the chunks; read them back by id."""
    styles: dict[int, str] = {}
    for f in (DATA / "c").glob("*.json"):
        try:
            d = json.loads(f.read_text())
        except Exception:
            continue
        for b in d.get("b", []):
            if b.get("s"):
                styles[b["i"]] = b["s"]
    return styles


STYLES = building_styles()


def draw_roads(d: ImageDraw.ImageDraw, box: tuple[float, float, float, float], k: float) -> None:
    bx0, bz0, bx1, bz1 = box
    X = lambda x: (x - bx0) * k  # noqa: E731
    Z = lambda z: (z - bz0) * k  # noqa: E731
    roads = sorted(SEED["roads"], key=lambda r: ROAD_ORDER.get(r["c"], 0))
    visible = []
    for r in roads:
        p = r["p"]
        if max(p[0::2]) < bx0 or min(p[0::2]) > bx1 or max(p[1::2]) < bz0 or min(p[1::2]) > bz1:
            continue
        pts = [(X(p[i]), Z(p[i + 1])) for i in range(0, len(p), 2)]
        visible.append((r, pts))
    # casings first so junctions stay clean
    if k > 0.2:
        for r, pts in visible:
            w = max(1.0, r["w"] * k)
            d.line(pts, fill=LINE_CASE, width=max(2, int(round(w + 2.0))), joint="curve")
    for r, pts in visible:
        w = max(1.0, r["w"] * k)
        c = PATH.get(r["c"], PRI.get(r["c"], PRI["res"])) if r["k"] == "B" else PRI.get(r["c"], PRI["res"])
        d.line(pts, fill=c, width=max(1, int(round(w if r["k"] == "B" else w + (1.2 if k > 0.2 else 0.4)))), joint="curve")


def draw_areas(d: ImageDraw.ImageDraw, box: tuple[float, float, float, float], k: float) -> None:
    bx0, bz0, bx1, bz1 = box
    for a in SEED["areas"]:
        p = a["p"]
        if max(p[0::2]) < bx0 or min(p[0::2]) > bx1 or max(p[1::2]) < bz0 or min(p[1::2]) > bz1:
            continue
        pts = [((p[i] - bx0) * k, (p[i + 1] - bz0) * k) for i in range(0, len(p), 2)]
        d.polygon(pts, fill=AREA_COL.get(a["k"], AREA_COL["G"]))


def draw_buildings(d: ImageDraw.ImageDraw, box: tuple[float, float, float, float], k: float) -> None:
    bx0, bz0, bx1, bz1 = box
    for b in SEED["buildings"]:
        p = b["p"]
        if max(p[0::2]) < bx0 or min(p[0::2]) > bx1 or max(p[1::2]) < bz0 or min(p[1::2]) > bz1:
            continue
        pts = [((p[i] - bx0) * k, (p[i + 1] - bz0) * k) for i in range(0, len(p), 2)]
        col = BCOL.get(STYLES.get(b["i"]) or b.get("s", ""), BCOL["brickmod"])
        d.polygon(pts, fill=col, outline=(126, 100, 84) if k > 0.2 else (150, 132, 120))


def main() -> None:
    x0, z0, x1, z1 = BOX
    W, H = int((x1 - x0) * PX), int((z1 - z0) * PX)
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    draw_areas(d, BOX, PX)
    draw_roads(d, BOX, PX)
    draw_buildings(d, BOX, PX)
    im.save(DATA / "map.jpg", quality=88, optimize=True)
    print(f"map.jpg: {W}x{H}, play box at {PX} px/m, {(DATA / 'map.jpg').stat().st_size / 1e6:.2f} MB")

    # City map: hillshade of the outer box from the 10 m elevation grid, then the same vectors.
    ow, oh, od = read_tiff_f32(DEM / "outer.tif")
    elev = np.array(od, dtype=np.float32).reshape(oh, ow)
    gy, gx = np.gradient(elev, OUTER["cell"])
    az, alt = math.radians(315), math.radians(45)
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    shade = np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect), 0, 1)
    # low valley in warm grey, foothills in soft green; multiply by the hillshade
    t = np.clip((elev - 20) / 120, 0, 1)[..., None]
    low = np.array([232, 227, 214], np.float32)
    high = np.array([196, 208, 174], np.float32)
    col = low * (1 - t) + high * t
    col = col * (0.72 + 0.34 * shade[..., None])
    base = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).resize((1000, 1000), Image.BILINEAR)
    d2 = ImageDraw.Draw(base)
    o = OUTER
    cbox = (o["x0"], o["z0"], o["x0"] + o["w"] * o["cell"], o["z0"] + o["h"] * o["cell"])
    ck = 1000 / (cbox[2] - cbox[0])
    # subtle play-box tint and boundary so the detailed area reads on the regional map
    d2.rectangle([(x0 - cbox[0]) * ck, (z0 - cbox[1]) * ck, (x1 - cbox[0]) * ck, (z1 - cbox[1]) * ck], outline=(170, 160, 140), width=1)
    draw_areas(d2, cbox, ck)
    draw_roads(d2, cbox, ck)
    draw_buildings(d2, cbox, ck)
    base.save(DATA / "map_city.jpg", quality=86, optimize=True)
    print(f"map_city.jpg: 1000x1000, outer box {cbox[2] - cbox[0]:.0f} m square, {(DATA / 'map_city.jpg').stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
