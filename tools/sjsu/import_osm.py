#!/usr/bin/env python3
"""Refreshes data/source/sjsu-seed.json from fresh OpenStreetMap building data.

Reads data/source/osm/ways.json and data/source/osm/rels.json (Overpass extracts, see the
comments at the top of those files) and:

  * moves the old seed into the true game frame. The old seed was exported with a small
    scale error in z (x 0.99993, z 1.00706) and a shift (about -1.77 m, -3.60 m). Fitting
    the old seed against fresh OSM footprints gives that affine; its mean error is 7 cm.
    Roads, areas, trees, props, places and the old buildings are all moved by it,
  * adds buildings missing from the old seed, including multi-part relations (Sweeney Hall,
    Davidson College of Engineering, Spartan Complex, Washburn Hall, ...),
  * replaces footprints with current OSM footprints where the same building is matched,
  * refreshes name, kind, height and floor count where OSM has them,
  * keeps the old building id when a building matches, so looks.py and the hand-built
    landmarks stay attached,
  * gives new buildings ids starting at 20000.

Inner rings (courtyards) are stored as `h` (a list of flat polygons), which the engine
already supports for walls, roofs and collision.

Run: python3 tools/sjsu/import_osm.py [--dry]
"""
from __future__ import annotations

import json
import math
import re
import shutil
import sys

from common import SRC, to_game

OSM = SRC / "osm"
SEED = SRC / "sjsu-seed.json"
NEW_ID = 20000
BLACKLIST = {11947}  # "Serpentine Pavilion": OSM says building=no, it is not a building

# old seed -> true frame (least squares fit on 269 named buildings, mean error 0.07 m / 0.02 m)
AX, BX, CX = 0.999928, 0.0000547, -1.7706
AZ, BZ, CZ = 0.0000061, 1.007058, -3.6044


def fix_xy(x: float, z: float) -> tuple[float, float]:
    return AX * x + BX * z + CX, AZ * x + BZ * z + CZ


def fix_flat(p: list[float]) -> list[float]:
    out: list[float] = []
    for i in range(0, len(p) - 1, 2):
        x, z = fix_xy(p[i], p[i + 1])
        out += [round(x, 1), round(z, 1)]
    return out


def r1(v: float) -> float:
    return round(v, 1)


def area(p: list[float]) -> float:
    a = 0.0
    n = len(p) // 2
    for i in range(n):
        j = (i - 1) % n
        a += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1]
    return abs(a) / 2


def centroid(p: list[float]) -> tuple[float, float]:
    n = len(p) // 2
    return sum(p[0::2]) / n, sum(p[1::2]) / n


def bbox(p: list[float]) -> tuple[float, float, float, float]:
    return min(p[0::2]), min(p[1::2]), max(p[0::2]), max(p[1::2])


def bbox_iou(a, b) -> float:
    ax0, az0, ax1, az1 = a
    bx0, bz0, bx1, bz1 = b
    ix = max(0.0, min(ax1, bx1) - max(ax0, bx0))
    iz = max(0.0, min(az1, bz1) - max(az0, bz0))
    inter = ix * iz
    ua = (ax1 - ax0) * (az1 - az0) + (bx1 - bx0) * (bz1 - bz0) - inter
    return inter / ua if ua > 0 else 0.0


def point_in_poly(x: float, z: float, p: list[float]) -> bool:
    c = False
    n = len(p) // 2
    for i in range(n):
        j = (i - 1) % n
        if ((p[i * 2 + 1] > z) != (p[j * 2 + 1] > z)) and x < (p[j * 2] - p[i * 2]) * (z - p[i * 2 + 1]) / (p[j * 2 + 1] - p[i * 2 + 1]) + p[i * 2]:
            c = not c
    return c


def stitch(geoms) -> list[list[tuple[float, float]]]:
    """Joins way geometries that share endpoints into closed rings."""
    segs = []
    for g in geoms:
        pts = [(round(p["lat"], 7), round(p["lon"], 7)) for p in g]
        if len(pts) >= 2:
            segs.append(pts)
    rings = []
    while segs:
        cur = segs.pop(0)
        changed = True
        while cur[0] != cur[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == cur[-1]:
                    cur = cur + s[1:]; segs.pop(i); changed = True; break
                if s[-1] == cur[-1]:
                    cur = cur + list(reversed(s))[1:]; segs.pop(i); changed = True; break
                if s[-1] == cur[0]:
                    cur = s + cur[1:]; segs.pop(i); changed = True; break
                if s[0] == cur[0]:
                    cur = list(reversed(s)) + cur[1:]; segs.pop(i); changed = True; break
        rings.append(cur)
    return rings


def flat_ring(ring: list[tuple[float, float]]) -> list[float]:
    pts = [to_game(lat, lon) for lat, lon in ring]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    return [r1(v) for p in pts for v in p]


def parse_num(v) -> float | None:
    if v is None:
        return None
    m = re.match(r"\s*(-?\d+(?:\.\d+)?)", str(v))
    if not m:
        return None
    try:
        return float(m.group(1))
    except ValueError:
        return None


def default_height(kind: str, ar: float) -> tuple[float, int]:
    k = (kind or "").lower()
    if k in ("no",):
        return 0.0, 0
    if k in ("house", "detached", "bungalow", "terrace", "semidetached_house", "hut", "kiosk"):
        return 5.0, 1
    if k in ("garage", "garages"):
        return (3.2, 1) if ar < 90 else (12.0, 4)
    if k in ("apartments", "residential", "dormitory"):
        return 10.5, 3
    if k in ("commercial", "retail", "office", "supermarket", "hotel", "motel"):
        return 8.0, 2
    if k in ("university", "school", "college", "civic", "public", "government", "hospital"):
        return 10.5, 3
    if k in ("church", "cathedral", "chapel", "mosque", "temple", "synagogue"):
        return 8.5, 1
    if k in ("industrial", "warehouse", "shed", "manufacture", "service"):
        return 6.0, 1
    if k in ("stadium", "sports_hall", "sports_centre"):
        return 12.0, 2
    if k in ("roof", "carport", "canopy"):
        return 4.0, 1
    return 6.5, 2


def load_osm() -> list[dict]:
    feats: list[dict] = []
    ways = json.loads((OSM / "ways.json").read_text())["elements"]
    for e in ways:
        tags = e.get("tags", {})
        if "building" not in tags or tags.get("building") == "no" or "geometry" not in e:
            continue
        p = flat_ring([(q["lat"], q["lon"]) for q in e["geometry"]])
        if len(p) >= 8 and area(p) >= 3.0:
            feats.append({"key": f"way/{e['id']}", "tags": tags, "p": p, "holes": []})
    for e in json.loads((OSM / "rels.json").read_text())["elements"]:
        tags = e.get("tags", {})
        if "building" not in tags or tags.get("building") == "no":
            continue
        outers = [m["geometry"] for m in e.get("members", []) if m["type"] == "way" and m.get("role", "outer") != "inner" and "geometry" in m]
        inners = [m["geometry"] for m in e.get("members", []) if m["type"] == "way" and m.get("role") == "inner" and "geometry" in m]
        outer_ps = [flat_ring(r) for r in stitch(outers)]
        outer_ps = [p for p in outer_ps if len(p) >= 8 and area(p) >= 3.0]
        if not outer_ps:
            continue
        holes: list[list[list[float]]] = [[] for _ in outer_ps]
        for ir in stitch(inners) if inners else []:
            ip = flat_ring(ir)
            if len(ip) < 8 or area(ip) < 0.5:
                continue
            for k, op in enumerate(outer_ps):
                if point_in_poly(ip[0], ip[1], op):
                    holes[k].append(ip)
                    break
        for k, op in enumerate(outer_ps):
            feats.append({"key": f"rel/{e['id']}" + (f"#{k}" if len(outer_ps) > 1 else ""), "tags": tags, "p": op, "holes": holes[k]})

    for f in feats:
        f["area"] = area(f["p"])
        f["c"] = centroid(f["p"])
        f["bb"] = bbox(f["p"])
        f["nd"] = len(f["tags"])
    kept: list[dict] = []
    dropped = 0
    for f in sorted(feats, key=lambda f: (-f["nd"], 0 if f["key"].startswith("way/") else 1)):
        dup = False
        for k in kept:
            if abs(k["area"] - f["area"]) / max(k["area"], f["area"]) > 0.08:
                continue
            if abs(k["c"][0] - f["c"][0]) > 6 or abs(k["c"][1] - f["c"][1]) > 6:
                continue
            if bbox_iou(k["bb"], f["bb"]) > 0.92:
                dup = True
                break
        if dup:
            dropped += 1
            continue
        kept.append(f)
    print(f"OSM building polygons: {len(feats)} parsed, {dropped} duplicates dropped, {len(kept)} kept")
    return kept


def move_old_seed(seed: dict) -> None:
    """Moves the old seed geometry into the true frame."""
    for b in seed["buildings"]:
        b["p"] = fix_flat(b["p"])
        if b.get("h"):
            b["h"] = [fix_flat(h) for h in b["h"]]
    for r in seed["roads"]:
        r["p"] = fix_flat(r["p"])
    for a in seed["areas"]:
        a["p"] = fix_flat(a["p"])
        if a.get("h"):
            a["h"] = [fix_flat(h) for h in a["h"]]
    for t in seed["trees"]:
        t[0], t[1] = [round(v, 1) for v in fix_xy(t[0], t[1])]
    for p in seed["props"]:
        p[1], p[2] = [round(v, 1) for v in fix_xy(p[1], p[2])]
    for pl in seed["places"]:
        pl["x"], pl["z"] = [round(v, 1) for v in fix_xy(pl["x"], pl["z"])]
    m = seed["meta"]
    for k in ("campus", "play"):
        if k in m and isinstance(m[k], list):
            m[k] = fix_flat(m[k])


def main() -> None:
    dry = "--dry" in sys.argv
    seed = json.loads(SEED.read_text())
    osm = load_osm()
    old_all = seed["buildings"]
    removed = [b for b in old_all if b["i"] in BLACKLIST]
    move_old_seed(seed)
    old = [b for b in old_all if b["i"] not in BLACKLIST]
    for b in old:
        b["_area"] = area(b["p"])
        b["_c"] = centroid(b["p"])
        b["_bb"] = bbox(b["p"])
    old_by_i = {b["i"]: b for b in old}
    matched_old: dict[int, int] = {}
    matched_osm: set[int] = set()
    name_fixes = shape_fixes = height_fixes = level_fixes = 0

    def norm(n: str) -> str:
        return re.sub(r"\s+", " ", n.strip().casefold())

    # 1. Match by exact (case-insensitive) name where the two are near each other.
    old_by_name: dict[str, list[dict]] = {}
    for b in old:
        if b.get("n"):
            old_by_name.setdefault(norm(b["n"]), []).append(b)
    name_pairs = []
    for oi, f in enumerate(osm):
        n = f["tags"].get("name")
        if not n:
            continue
        for b in old_by_name.get(norm(n), []):
            if b["i"] in matched_old:
                continue
            dist = math.hypot(b["_c"][0] - f["c"][0], b["_c"][1] - f["c"][1])
            ov = bbox_iou(b["_bb"], f["bb"])
            if dist < 35 or ov > 0.25:
                name_pairs.append((ov - dist * 0.05, oi, b["i"]))
    for _, oi, bi in sorted(name_pairs, reverse=True):
        if oi in matched_osm or bi in matched_old:
            continue
        matched_osm.add(oi); matched_old[bi] = oi

    # 2. Match the rest by footprint overlap (the frame fix makes old and new line up).
    rest_osm = [i for i in range(len(osm)) if i not in matched_osm]
    rest_old = [b for b in old if b["i"] not in matched_old]
    pairs = []
    for bi in rest_old:
        for oi in rest_osm:
            f = osm[oi]
            if abs(f["bb"][0] - bi["_bb"][0]) > 40 or abs(f["bb"][1] - bi["_bb"][1]) > 40:
                continue
            ov = bbox_iou(bi["_bb"], f["bb"])
            ratio = f["area"] / bi["_area"] if bi["_area"] else 0
            if ov >= 0.55 and 0.45 <= ratio <= 2.2:
                pairs.append((ov * min(ratio, 1 / ratio), oi, bi["i"]))
            elif math.hypot(f["c"][0] - bi["_c"][0], f["c"][1] - bi["_c"][1]) < 3.5 and 0.3 <= ratio <= 3.5:
                pairs.append((0.3, oi, bi["i"]))
    for _, oi, bi in sorted(pairs, reverse=True):
        if oi in matched_osm or bi in matched_old:
            continue
        matched_osm.add(oi); matched_old[bi] = oi

    # 3. Update matched old buildings.
    for bi, oi in matched_old.items():
        b = old_by_i[bi]
        f = osm[oi]
        tags = f["tags"]
        if abs(area(b["p"]) - f["area"]) > 1.0 or bbox_iou(b["_bb"], f["bb"]) < 0.985:
            shape_fixes += 1
        b["p"] = f["p"]
        b["_area"] = f["area"]
        if f["holes"]:
            b["h"] = f["holes"]
        else:
            b.pop("h", None)
        name = tags.get("name")
        if name and name.strip() != b.get("n"):
            if b.get("n"):
                name_fixes += 1
            b["n"] = name.strip()
        kind = tags.get("building")
        if kind and (kind != "yes" or not b.get("k") or b.get("k") == "yes"):
            b["k"] = kind
        elif not b.get("k"):
            b["k"] = kind or "yes"
        h = parse_num(tags.get("height"))
        if h is not None and 2.0 <= h <= 500.0:
            if abs(h - float(b.get("e", 0))) > 0.05:
                height_fixes += 1
            b["e"] = round(h, 2)
            b["tp"] = round(h, 2)
        lv = parse_num(tags.get("building:levels"))
        if lv is not None and 1 <= lv <= 120:
            lvf = max(1, int(round(lv)))
            if lvf != int(b.get("f", 0)):
                level_fixes += 1
            b["f"] = lvf

    # 4. Add unmatched OSM buildings as new entries.
    new_rows = []
    next_id = NEW_ID
    for oi, f in enumerate(osm):
        if oi in matched_osm:
            continue
        tags = f["tags"]
        kind = tags.get("building") or "yes"
        h = parse_num(tags.get("height"))
        lv = parse_num(tags.get("building:levels"))
        if h is not None and not (2.0 <= h <= 500.0):
            h = None
        if lv is not None and not (1 <= lv <= 120):
            lv = None
        if h is None:
            if lv is not None:
                h = lv * 3.5
            else:
                h, lv = default_height(kind, f["area"])
                h = float(h); lv = int(lv)
        floors = max(1, int(round(lv))) if lv is not None else max(1, int(round(h / 3.5)))
        row = {"i": next_id, "p": f["p"]}
        if f["holes"]:
            row["h"] = f["holes"]
        row.update({"g": 30.0, "gm": 30.0, "e": round(float(h), 2), "tp": round(float(h), 2), "f": floors, "k": kind})
        if tags.get("name"):
            row["n"] = tags["name"].strip()
        new_rows.append(row)
        next_id += 1

    buildings = old + new_rows
    buildings.sort(key=lambda b: b["i"])
    for b in buildings:
        for k in ("_area", "_c", "_bb"):
            b.pop(k, None)
    if not dry:
        seed["buildings"] = buildings
    named = sum(1 for b in buildings if b.get("n"))
    print(f"removed: {len(removed)} ({', '.join(str(b.get('n')) for b in removed)})")
    print(f"matched old: {len(matched_old)} / {len(old)}  (polygon shape updates {shape_fixes}, name updates {name_fixes}, height updates {height_fixes}, floor updates {level_fixes})")
    print(f"new buildings added: {len(new_rows)} (ids {NEW_ID}..{next_id - 1}); named new: {sum(1 for b in new_rows if b.get('n'))}")
    print(f"total buildings: {len(buildings)} ({named} named, {sum(1 for b in buildings if b.get('h'))} with courtyards), hole rings: {sum(len(b.get('h', [])) for b in buildings)}")
    unmatched_old = [b for b in old if b["i"] not in matched_old]
    print(f"old buildings with no OSM match left as-is: {len(unmatched_old)}")
    for b in unmatched_old[:15]:
        c = centroid(b["p"])
        print(f"  old id {b['i']} {str(b.get('n'))[:36]:36} at({c[0]:.0f},{c[1]:.0f}) area={area(b['p']):.0f}")
    want = ("Sweeney", "Engineering", "Spartan Complex", "Washburn", "North Parking", "101 San Fernando", "Paseo Villas", "Colonnade", "Alquist", "Associated Students House", "Campus Village", "Duncan Hall", "Diaz Compean", "Washington Square", "Boccardo", "Hammer", "Serpentine", "South Hall", "Interdisciplinary", "MacQuarrie", "Student Union", "Event Center", "Tower Hall")
    print("\nKey new buildings:")
    for b in new_rows:
        n = b.get("n") or ""
        if any(w.lower() in n.lower() for w in want):
            c = centroid(b["p"])
            print(f"  id {b['i']} {n[:46]:46} area={area(b['p']):6.0f} at({c[0]:6.0f},{c[1]:6.0f}) e={b['e']} f={b['f']} k={b['k']} holes={len(b.get('h', []))}")
    if dry:
        print("dry run: seed not written")
        return
    shutil.copy(SEED, "/tmp/sjsu-seed.before-import.json")
    SEED.write_text(json.dumps(seed, separators=(",", ":"), ensure_ascii=False))
    print(f"wrote {SEED} ({SEED.stat().st_size / 1e6:.2f} MB)")


if __name__ == "__main__":
    main()
