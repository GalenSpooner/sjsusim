"""Turns the public classroom listing into public/data/rooms.json: building -> [room number, seats, seating, name].
Seating: f fixed rows, t tablet chairs, s seminar table, m movable tables and chairs. Chalk boards get a trailing k.
Usage: python -I tools/make_rooms.py <cache>"""
import sys, re, glob, json, os
R = json.load(open('public/data/registry.json', encoding='utf8')); ref = {b['ref']: b['i'] for b in R if b.get('ref')}; al = {'CSE2': 'Bill & Melinda Gates Center', 'SWS': 'Social Work Speech and Hearing Sciences Building', 'PCAR': 'Paccar Hall', 'IEB': 'Interdisciplinary Engineering Building', 'SIG': 'Sieg Building', 'OUG': 'Odegaard Undergraduate Library', 'PAA': 'Physics/Astronomy Auditorium', 'PAB': 'Physics / Astronomy Building', 'ECE': 'Electrical and Computer Engineering Building', 'NAN': 'NanoES Building', 'HRC': 'Hans Rosling Center', 'WFS': 'Winkenwerder Hall', 'FTR': 'Fisheries Research and Teaching', 'FSH': 'Aquatic & Fishery Sciences', 'EXED': 'Bank of America Executive Education Center'}
nm = {b['name']: b['i'] for b in R}; O = {}; miss = set()
for f in sorted(glob.glob(sys.argv[1] + '/rooms/*_*.html')):
    c, no = os.path.basename(f)[:-5].split('_', 1); h = open(f, encoding='utf8', errors='ignore').read(); h = h[h.find('id="main_content"'):h.find('id="sidebar"')]; t = re.sub(r'<[^>]+>', '|', re.sub(r'<script.*?</script>', '', h, flags=re.S))
    i = nm.get(al.get(c, ''), ref.get(c)); t1 = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S); alt = re.search(r'\(([^)]+)\)', t1.group(1)) if t1 else None
    if i is None: miss.add(c); continue
    seats = [(int(a), k) for a, k in re.findall(r'(\d+) Chairs - ([^|]+)', t) if 'Instructor' not in k]; n = sum(a for a, _ in seats)
    if not n: continue
    k = ' '.join(x for _, x in seats); kind = 'f' if 'Fixed' in k or 'Rows Fixed' in t else 's' if 'Seminar Table' in t else 't' if 'Tablet' in k else 'm'
    O.setdefault(i, []).append([no, n, kind + ('k' if 'Board - Chalk' in t else ''), alt.group(1) if alt else ''])
json.dump(O, open('public/data/rooms.json', 'w', encoding='utf8'), separators=(',', ':')); print(len(O), 'buildings', sum(map(len, O.values())), 'rooms', sum(r[1] for v in O.values() for r in v), 'seats; unmatched', miss)
