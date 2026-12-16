"""Download the chosen CC0 / CC-BY models (tools/models.json) into a cache folder. usage: fetch_models.py <cache dir>"""
import sys, json, os, urllib.request, concurrent.futures as cf
D = sys.argv[1]; os.makedirs(D + '/glb', exist_ok=True); L = json.load(open(os.path.join(os.path.dirname(__file__), 'models.json'), encoding='utf8'))
def g(m):
    f = f"{D}/glb/{m['id']}.glb"
    if not os.path.exists(f):
        try:
            b = urllib.request.urlopen(urllib.request.Request('https://huggingface.co/datasets/allenai/objaverse/resolve/main/' + m['path'], headers={'User-Agent': 'uw-sim-data-fetch/0.1'}), timeout=180).read()
            if b[:4] != b'glTF': return m['id'] + ' not a GLB'
            open(f, 'wb').write(b)
        except Exception as e: return f"{m['id']} {e}"
    return f"{m['id']} {os.path.getsize(f)//1024} KB"
with cf.ThreadPoolExecutor(5) as ex:
    for r in ex.map(g, L): print(r)
