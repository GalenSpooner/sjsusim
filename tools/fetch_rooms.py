"""Reads UW's public general-assignment classroom listing: real room numbers, capacities and seating.
Usage: python -I tools/fetch_rooms.py <cache>"""
import sys, re, json, time, os, urllib.request
C = sys.argv[1] + '/rooms'; os.makedirs(C, exist_ok=True); U = 'https://www.washington.edu/classroom/'
def get(p):
    f = f"{C}/{p.replace('+', '_') or 'index'}.html"
    if not os.path.exists(f):
        open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(U + p, headers={'User-Agent': 'uw-sim-data-fetch/0.1'}), timeout=40).read()); time.sleep(.6)
    return open(f, encoding='utf8', errors='ignore').read()
B = re.findall(r'<a href="([A-Z0-9]{2,5})">([^<]+)</a>', get('')); print(len(B))
for c, n in B: get(c)
R = {}; cut = lambda h: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' | ', re.sub(r'<script.*?</script>', '', h[h.find('id="main_content"'):h.find('id="sidebar"')], flags=re.S)))
for c, n in B:
    for r in sorted(set(re.findall(r'href="(?:/classroom/)?(%s\+[A-Z]?\d+[A-Z]?)"' % c, get(c)))): R[r.replace('+', ' ')] = cut(get(r))
json.dump(R, open(sys.argv[1] + '/rooms.json', 'w', encoding='utf8'), ensure_ascii=False); print(len(R), 'rooms'); print(R['KNE 130'][:1800])
