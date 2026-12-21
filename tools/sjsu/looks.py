"""San Jose building looks: real wall styles, colours, roofs and corrected heights.

Applied by build_world.py to every building before the chunks are written. The seed only holds
OpenStreetMap footprints, floor guesses and one default brick look for most buildings, which made
1,348 of 1,952 buildings the same brown box with a flat roof. This module gives:

  * real looks for the SJSU campus buildings and a few landmarks (CAMPUS, SPECIAL),
  * a varied San Jose palette for houses, shops, offices and towers (everything else),
  * hipped tile roofs and gabled shingle roofs where the footprint is close to a rectangle.

All numbers are in the game frame (x east, z south, metres). Roof format: see Roof in
src/world/types.ts and the 'g' branch in src/world/gen.worker.ts.
"""
from __future__ import annotations

import math

# ---------- palettes (San Jose: warm stucco, tan and brick, grey concrete, blue-grey glass) ----------
STUCCO = ['#d9c7a3', '#cdb892', '#e3d4b4', '#c2a27a', '#b98f6b', '#d8cbb8', '#e8e0cf', '#c9b79c',
          '#bfa887', '#d1b38e', '#a98f74', '#e0cdb1', '#cbb59a', '#d6c2a0', '#cfc0a8', '#c4ad8d']
COMMERCIAL = ['#d9c7a3', '#e3d4b4', '#c9b79c', '#b98f6b', '#d8cbb8', '#e8e0cf', '#cfc0a8', '#bfa887',
              '#c2a27a', '#d6c2a0', '#ad9c83', '#d1b38e', '#b9a488', '#ece4d4']
BRICK = ['#a4533c', '#9c5a3f', '#a86a52', '#8f5138', '#b06a4f', '#8a4b39', '#a35a41', '#965440',
         '#b3765c', '#84493a']
CONCRETE = ['#c9c2b2', '#bdb5a4', '#d2ccbd', '#b3ada0', '#c4bfb3', '#a8a399', '#d6d0c2', '#cfc8b8',
            '#bab3a5', '#c7bda9', '#ddd6c7', '#b6ad9c']
OFFICE = ['#b9afa2', '#c6b8a3', '#b49c86', '#a8a29a', '#cdbfa8', '#c1b5a0', '#9fa3a3', '#b79e88',
          '#d0c5b4', '#a6957f', '#c9b9a2', '#b8b2a8']
GLASS = ['#4b6274', '#405667', '#566d7d', '#3a4c5a', '#627888', '#4f6577', '#46606f', '#6d7f8b',
         '#3f5868', '#587083']
RES_ROOF = ['#5a4f48', '#6b5f57', '#4f4642', '#7a6c60', '#635549', '#57524f', '#6e6258']
FLAT_ROOF = ['#6e6a63', '#7a766e', '#8a857c', '#5f5c57', '#9a958b', '#75716a', '#84807a', '#67645f']
TILE = ['#9c4b30', '#a8563a', '#8a4129', '#b0603f', '#9a4a31', '#a05036']
METAL = ['#9aa1a8', '#8d949b', '#a6acb1', '#7f868d']
GARAGE = ['#aaa69d', '#a09c94', '#b3afa5', '#98958d']

# id: (style, wall colour, roof colour, roof kind, floors, height in m, roof rise in m)
# Rooftypes: flat, tile (hipped tile roof), gable (gabled shingle roof). None keeps the seed value.
CAMPUS = {
    10002: ('concrete', '#d3cbb9', '#77726a', 'flat', 3, None, None),           # Art Building
    10003: ('brickold', '#c9a26b', '#9c4b30', 'flat', 4, None, None),           # Tower Hall (model replaces it)
    10004: ('brickold', '#b06a4f', '#9c4b30', 'tile', 3, None, None),           # Dwight Bentel Hall
    10005: ('brickold', '#a9603f', '#8f4229', 'tile', 3, None, None),           # Central Classroom Building
    10006: ('precast', '#cbc3b0', '#76716a', 'flat', 5, None, None),            # MacQuarrie Hall
    10007: ('darkglass', '#3d515d', '#6e6b64', 'flat', 4, None, None),          # Boccardo Business Center (model)
    10008: ('industrial', '#a6a7a2', '#6c6c68', 'flat', None, None, None),      # San Jose Cogeneration
    10009: ('brickmod', '#9c5a3f', '#828990', 'flat', 4, None, None),           # Event Center (model)
    10010: ('panel', '#c8c2b3', '#6f6b64', 'flat', 4, 16.0, None),              # Student Health Center
    10011: ('concrete', '#d0c7b2', '#7a756c', 'flat', 2, None, None),           # Music Building
    10013: ('brickmod', '#b68367', '#5d646b', 'flat', None, None, None),        # Campus Village C
    10014: ('brickmod', '#bf8e70', '#5d646b', 'flat', None, None, None),        # Campus Village A
    10015: ('brickmod', '#c69b7d', '#5d646b', 'flat', None, None, None),        # Campus Village B
    10016: ('concrete', '#d6cbb4', '#77726a', 'flat', 1, None, None),           # Dining Commons
    10017: ('panel', '#cdbfa6', '#6d6962', 'flat', 12, 36.9, None),             # Joe West Hall
    10018: ('garage', '#a9a59c', '#666765', 'flat', None, None, None),          # South Parking Garage
    10019: ('precast', '#d2cbba', '#78736b', 'flat', 8, 25.5, None),            # Duncan Hall
    10020: ('garage', '#a6a39b', '#666765', 'flat', None, None, None),          # SJSU West Garage
    10021: ('brickold', '#a35a41', '#8a4129', 'flat', 4, None, None),           # Washington Square Hall (model)
    10022: ('precast', '#d0c8b6', '#76716a', 'flat', None, None, None),         # Dudley Moorhead Hall
    10023: ('concrete', '#d5ccb8', '#7c776e', 'flat', 2, None, None),           # Administration Building
    10024: ('concrete', '#d8d1c2', '#7b766d', 'flat', 2, None, None),           # Hugh Gillis Hall
    10025: ('darkglass', '#4b6274', '#6e6b64', 'flat', 8, 31.9, None),          # MLK Library (model)
    10026: ('concrete', '#cfc7b5', '#76716a', 'flat', None, None, None),        # Faculty Offices
    10027: ('panel', '#c6c0b2', '#6f6c66', 'flat', 3, 16.0, None),              # Diaz Compean Student Union (model)
    10028: ('darkglass', '#3d515d', '#6e6b64', 'flat', 9, None, None),          # Business Tower (model)
    10029: ('concrete', '#c8bfae', '#76716a', 'flat', None, None, None),        # University Technology Services
    10030: ('brickold', '#b07855', '#9c4b30', 'tile', 1, 6.2, 2.6),             # Spartan Memorial (model)
    10036: ('panel', '#1f5fa6', '#c9c7c1', 'flat', 4, 19.0, None),              # Hammer Theatre Center (model)
    10996: ('precast', '#c9c1b1', '#76716a', 'flat', 5, None, None),            # Robert D. Clark Hall
    11000: ('panel', '#d3cdbf', '#7a766e', 'flat', 3, 14.0, None),              # Student Wellness Center
    11026: ('precast', '#d6cfbf', '#7d786f', 'flat', 2, 12.0, None),            # Science Building
    11055: ('panel', '#c9b69c', '#67635d', 'flat', None, None, None),           # Campus Village 2
    11093: ('precast', '#ccc5b4', '#8a9197', 'flat', 2, 11.5, None),            # Yoshihiro Uchida Hall
    11940: ('ribbonc', '#cbc8c0', '#dcdcd8', 'flat', 8, None, None),            # Interdisciplinary Science Building
    11941: ('ribbonc', '#d6d2c8', '#9aa1a8', 'flat', 3, 15.0, None),            # Spartan Rec and Aquatic Center
    10687: ('house', '#d1b38e', '#5a4f48', 'gable', 3, None, None),             # Sigma Chi
    10688: ('house', '#d9c7a3', '#6b5f57', 'gable', 2, None, None),             # Sigma Alpha Epsilon
    10689: ('house', '#cbb59a', '#4f4642', 'gable', 3, None, None),             # Chi Pi Sigma
    10867: ('house', '#d1b38e', '#5a4f48', 'gable', 2, 6.5, None),              # Associated Students House
    # Buildings added from the 2026 OSM extract (multi-part relations and new footprints).
    20076: ('garage', '#a9a59c', '#666765', 'flat', 4, 12.0, None),             # North Parking Garage
    20093: ('stone', '#d0c7b4', '#74706a', 'flat', 4, 14.9, None),              # Alfred E. Alquist Building
    20134: ('panel', '#c9b69c', '#67635d', 'flat', 7, 24.5, None),              # Colonnade
    20334: ('panel', '#cdbfa6', '#6d6962', 'flat', 6, 21.0, None),              # 101 San Fernando
    22264: ('brickold', '#b06a4f', '#8c4129', 'tile', 4, 15.64, None),          # Sweeney Hall
    22311: ('precast', '#cfc6b4', '#76716a', 'flat', 3, 12.6, None),            # Charles W. Davidson College of Engineering
    22312: ('panel', '#c9b69c', '#67635d', 'flat', 5, 17.8, None),              # Paseo Villas
    22314: ('precast', '#d2c9b6', '#76716a', 'flat', 2, 9.47, None),            # Spartan Complex
    22316: ('brickmod', '#b3765c', '#6f6b64', 'flat', 3, 10.57, None),          # Washburn Hall
    22356: ('panel', '#c6b8a3', '#6c6963', 'flat', 6, 21.0, None),              # Paseo Plaza
    22355: ('panel', '#cdbfa6', '#6d6962', 'flat', 3, 11.64, None),             # University Place
    20096: ('house', '#d9c7a3', '#5a4f48', 'flat', 3, 7.02, None),              # The Sands
}
# Other places people know (not SJSU).
SPECIAL = {
    10290: ('brickold', '#a35a41', '#9c4b30', 'tile', 2, None, 4.0),            # Saint Paul's United Methodist Church
    10162: ('stone', '#c9bfa8', '#6f6b64', 'flat', None, None, None),           # Anglo-California National Bank
    10286: ('darkglass', '#4d6373', '#6b6c6a', 'flat', None, None, None),       # City Hall Tower
    10080: ('store', '#d9c7a3', '#6b625b', 'flat', 2, None, None),              # San Pedro Square Market Hall
    10304: ('store', '#e3d4b4', '#6e6a63', 'flat', 1, None, None),              # 7-Eleven
    10065: ('panel', '#c6b8a3', '#6c6963', 'flat', None, None, None),           # Spartan Village on the Paseo
}


def _h(i: int, k: int = 0) -> float:
    x = (i * 374761393 + k * 668265263) & 0xFFFFFFFF
    x = ((x ^ (x >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((x ^ (x >> 16)) & 0xFFFFFFFF) / 4294967296.0


def _pick(pal, i, k=0):
    return pal[min(len(pal) - 1, int(_h(i, k) * len(pal)))]


def poly_area(p) -> float:
    n = len(p) // 2
    a = 0.0
    for i in range(n):
        j = (i + 1) % n
        a += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1]
    return abs(a) / 2


def hull(points):
    pts = sorted(set(points))
    if len(pts) <= 2:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lo = []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 1e-9:
            lo.pop()
        lo.append(p)
    up = []
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 1e-9:
            up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]


def rectangle(poly):
    """Smallest enclosing rectangle of the footprint: centre, long side L, short side W, angle of the long side, fill."""
    H = hull(list(zip(poly[0::2], poly[1::2])))
    best = None
    for i in range(len(H)):
        a, b = H[i], H[(i + 1) % len(H)]
        ex, ey = b[0] - a[0], b[1] - a[1]
        ln = math.hypot(ex, ey)
        if ln < 1e-6:
            continue
        ux, uy = ex / ln, ey / ln
        us = [(x - a[0]) * ux + (y - a[1]) * uy for x, y in H]
        vs = [-(x - a[0]) * uy + (y - a[1]) * ux for x, y in H]
        w, h = max(us) - min(us), max(vs) - min(vs)
        ar = w * h
        if best is None or ar < best[0]:
            um, vm = (min(us) + max(us)) / 2, (min(vs) + max(vs)) / 2
            cx, cz = a[0] + ux * um - uy * vm, a[1] + uy * um + ux * vm
            if w >= h:
                L, W, ang = w, h, math.atan2(uy, ux)
            else:
                L, W, ang = h, w, math.atan2(uy, ux) + math.pi / 2
            best = (ar, cx, cz, L, W, ang % math.pi)
    if not best or best[0] <= 0:
        return None
    ar, cx, cz, L, W, ang = best
    return dict(cx=cx, cz=cz, L=L, W=W, ang=ang, fill=poly_area(poly) / ar)


def _default_look(b: dict):
    """A varied San Jose look for buildings with no entry in the tables above."""
    i, f, e = b['i'], max(1, int(b.get('f', 1))), b.get('e', 8.0)
    s0 = b.get('s', 'brickmod')
    r = _h(i, 1)
    roof = 'flat'
    style, wall, rcol = s0, b.get('c', '#a9795f'), None
    if s0 == 'brickmod':
        if f >= 6:
            if f >= 12 and r < 0.4:
                style, wall = 'darkglass', _pick(GLASS, i, 2)
            elif r < 0.7:
                style, wall = 'panel', _pick(OFFICE, i, 2)
            elif r < 0.88:
                style, wall = 'precast', _pick(CONCRETE, i, 3)
            else:
                style, wall = 'concrete', _pick(CONCRETE, i, 3)
        elif f >= 3:
            if r < 0.42:
                style, wall = 'precast', _pick(CONCRETE, i, 3)
            elif r < 0.72:
                style, wall = 'brickmod', _pick(BRICK, i, 2)
            elif r < 0.88:
                style, wall = 'concrete', _pick(CONCRETE, i, 3)
            else:
                style, wall = 'store', _pick(COMMERCIAL, i, 2)
        else:
            if r < 0.5:
                style, wall = 'store', _pick(COMMERCIAL, i, 2)
            elif r < 0.74:
                style, wall = 'brickmod', _pick(BRICK, i, 2)
            elif r < 0.9:
                style, wall = 'house', _pick(STUCCO, i, 2)
            else:
                style, wall = 'concrete', _pick(CONCRETE, i, 3)
    elif s0 == 'house':
        wall = _pick(STUCCO, i, 2)
    elif s0 == 'store':
        wall = _pick(COMMERCIAL, i, 2)
    elif s0 in ('concrete', 'precast', 'ribbon', 'ribbonc'):
        wall = _pick(CONCRETE, i, 3)
        if f >= 8 and r < 0.35:
            style, wall, roof = 'panel', _pick(OFFICE, i, 2), 'flat'
    elif s0 in ('panel', 'darkglass', 'glass', 'fins'):
        wall = _pick(GLASS if (s0 == 'darkglass' or (s0 == 'panel' and f >= 8 and r < 0.5)) else OFFICE, i, 2)
    elif s0 in ('brickold', 'brick', 'stone'):
        wall = _pick(BRICK, i, 2)
        if f <= 3:
            roof = 'tile'
    elif s0 == 'garage':
        wall = _pick(GARAGE, i, 3)
    elif s0 in ('industrial', 'shed'):
        wall = _pick(METAL, i, 4)
    if s0 == 'house' and f <= 2:
        roof = 'gable'
    rcol = _pick(RES_ROOF if roof in ('gable', 'tile') else FLAT_ROOF, i, 5)
    if roof == 'tile' and f > 4:
        roof = 'flat'
    return style, wall, rcol, roof, None, None, None


def apply_looks(row: dict) -> None:
    """Sets style (s), wall colour (c), roof colour (rc), roof (r), floors (f) and height (e) on one building row."""
    i = row['i']
    spec = CAMPUS.get(i) or SPECIAL.get(i)
    if spec is None:
        spec = _default_look(row)
    style, wall, rcol, roofkind, floors, height, rise = spec
    row['s'] = style
    row['c'] = wall
    row['rc'] = rcol
    if floors:
        row['f'] = floors
    if height:
        row['e'] = round(height, 2)
    row['r'] = {'t': 'f', 'u': []}
    cur_e = row.get('e', 10.0)
    row['tp'] = round(cur_e, 2)
    if roofkind in ('tile', 'gable'):
        rect = rectangle(row['p'])
        need = 0.68 if roofkind == 'gable' else 0.76
        if rect and not row.get('h') and rect['fill'] >= need and 4.0 <= rect['W'] <= 80.0 and rect['L'] <= 170.0:
            if roofkind == 'tile':
                r_rise = rise if rise else max(2.0, min(7.0, rect['W'] * 0.3))
                hip = True
            else:
                r_rise = rise if rise else max(1.5, min(3.4, rect['W'] * 0.3))
                hip = False
            ridge = cur_e + r_rise   # the roof record wants the absolute ridge height above ground
            row['r'] = {'t': 'g', 'r': [[round(rect['cx'], 2), round(rect['cz'], 2), round(rect['L'], 2),
                                         round(rect['W'], 2), round(rect['ang'], 4), round(ridge, 2), hip]]}
            row['tp'] = round(ridge, 2)
