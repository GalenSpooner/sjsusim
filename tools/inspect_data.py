import json,struct,sys
sys.stdout.reconfigure(encoding='utf8')
r=json.load(open('public/data/registry.json',encoding='utf8'))
print('; '.join(f"{e['name']}#{e['i']}" for e in sorted(r,key=lambda e:-e['area']) if e['named'])[:7800])
w=json.load(open('public/data/world.json',encoding='utf8'))
print('PLACES','; '.join(f"{p['n']}({p['x']:.0f},{p['z']:.0f})" for p in w['places'])[:6500])
b=open('public/assets/chars/anims.bin','rb').read(); n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); print([ (c['n'],round(c['d'],1)) for c in h['clips']])
c=json.load(open('public/assets/chars/chars.json',encoding='utf8')); print({k:[o['name'] for o in v] for k,v in c['shapes'].items()}); print({k:[o['name'] for o in v] for k,v in c['hair'].items()})
print(w['play'],w['x0'],w['z0'],w['w'],w['h'],w['cell'],w['lake'])
