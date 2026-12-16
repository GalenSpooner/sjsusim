import json,collections
d=json.load(open('osm_buildings.json',encoding='utf8'))['elements']
b=[e for e in d if 'tags' in e and ('building' in e['tags'] or 'building:part' in e['tags'])]
print(len(b),sum('building:part' in e['tags'] for e in b))
c=collections.Counter(k for e in b for k in e['tags']);print(c.most_common(45))
print('ht',sum('height' in e['tags'] for e in b),'lev',sum('building:levels' in e['tags'] for e in b))
uw=[e for e in b if 'name' in e['tags']];print(len(uw))
print('; '.join(sorted(e['tags']['name'] for e in uw)))
n=json.load(open('osm_nodes.json',encoding='utf8'))['elements']
c=collections.Counter((k,v) for e in n for k,v in e['tags'].items() if k in('amenity','shop','natural','highway','entrance','barrier','artwork_type','leisure'));print(c.most_common(70))
