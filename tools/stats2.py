import json,collections
d=json.load(open('osm_ways.json',encoding='utf8'))['elements']
for k in('highway','footway','surface','landuse','leisure','natural','amenity','barrier','man_made','railway','bridge','tunnel','waterway'):
    print(k,collections.Counter(e['tags'][k] for e in d if 'tags' in e and k in e['tags']).most_common(16))
print([ (e['type'],e['id'],e['tags'].get('name')) for e in d if e.get('tags',{}).get('amenity')=='university'])
print(sorted({e['tags']['name'] for e in d if 'name' in e.get('tags',{}) and ('leisure' in e['tags'] or e['tags'].get('area')=='yes' or e['tags'].get('highway')=='pedestrian' or e['type']=='relation')}))
b=json.load(open('osm_buildings.json',encoding='utf8'))['elements']
print(collections.Counter(e['tags'].get('operator') for e in b if 'tags' in e).most_common(8))
print(collections.Counter(e['tags'].get('building:material') for e in b if 'tags' in e).most_common(12),collections.Counter(e['tags'].get('building') for e in b if 'tags' in e).most_common(30))
n=json.load(open('osm_nodes.json',encoding='utf8'))['elements']
t=[e['tags'] for e in n if e['tags'].get('natural')=='tree'];print(collections.Counter(k for e in t for k in e).most_common(12),collections.Counter(e.get('genus') or e.get('species') or e.get('leaf_type') for e in t).most_common(20))
