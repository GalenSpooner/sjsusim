"""Poly Haven CC0 textures and models. Writes docs/assets.json provenance."""
import requests,os,io,json,cv2,numpy as np,concurrent.futures as cf,sys
s=requests.Session();s.headers['User-Agent']='uw-sim-data-fetch/0.1'
names=requests.get('https://api.polyhaven.com/assets?t=textures',headers=s.headers).json()
G=dict(asphalt='clean_asphalt',concrete='concrete_pavement',brick='brick_pavement_02',grass='leafy_grass',gravel='gravel_floor',soil='forest_leaves_03',dirt='brown_mud_leaves_01',redsq='large_red_bricks')
Wl=dict(brick='red_brick_03',brickold='brick_wall_006',stone='large_sandstone_blocks_01',concrete='concrete_wall_006',stucco='beige_wall_001',siding='exterior_wall_cladding',metal='box_profile_metal_sheet',panel='concrete_tile_facade')
Rf=dict(shingle='roof_slates_02',gravelroof='gravel_concrete_03',woodfloor='laminate_floor_02',tilefloor='terrazzo_tiles',carpet='dirty_carpet',plaster='white_plaster_02',ceiling='ceiling_interior',planks='wood_planks_grey')
allT={**G,**Wl,**Rf};prov=[]
def im(u):return cv2.imdecode(np.frombuffer(s.get(u,timeout=120).content,np.uint8),1)
def tex(kv):
    k,i=kv
    if i not in names:
        c=[n for n in names if k[:5] in n or i.split('_')[0] in n][:14];print('MISSING',k,i,c);return
    f=s.get('https://api.polyhaven.com/files/'+i).json()
    d=im(f['Diffuse']['1k']['jpg']['url']);n=im(f['nor_gl']['1k']['jpg']['url']);r=f.get('Rough') or f.get('rough');r=im(r['1k']['jpg']['url']) if r else np.full_like(d,200)
    cv2.imwrite(f'public/assets/tex/{k}.webp',d,[cv2.IMWRITE_WEBP_QUALITY,80])
    nr=n.copy();nr[:,:,0]=r[:,:,0];cv2.imwrite(f'public/assets/tex/{k}_n.webp',cv2.resize(nr,(512,512),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84])
    return dict(id=i,use='texture '+k,source=f'https://polyhaven.com/a/{i}',license='CC0 1.0',authors=list(names[i].get('authors',{})))
PH=os.environ['PH']  # short path, Windows MAX_PATH
M='metal_office_desk SchoolChair_01 SchoolDesk_01 ArmChair_01 Sofa_01 sofa_02 modern_coffee_table_01 steel_frame_shelves_01 wooden_bookshelf_worn potted_plant_01 potted_plant_02 potted_plant_04 modern_arm_chair_01 dining_chair_02 WoodenTable_01 round_wooden_table_01 bar_chair_round_01 CashRegister_01 vintage_microwave classic_laptop wall_clock fire_hydrant metal_trash_can WetFloorSign_01 painted_wooden_bench industrial_microscope street_lamp_01 shrub_01 shrub_02 shrub_03 shrub_04 fern_02 rock_moss_set_01 covered_car book_encyclopedia_set_01 standing_chalkboard_01 drawer_cabinet boombox Ukulele_01 outdoor_table_chair_set_01 exterior_aircon_unit CoffeeCart_01 wooden_picnic_table grass_medium_01 modular_street_seating korean_fire_extinguisher_01 chess_set croissant carrot_cake electric_stove GothicBed_01 gaming_console marble_bust_01 medical_box lion_head dartboard rubber_duck_toy garden_gnome planter_box_01 cardboard_box_01 utility_box_01 bunsen_burner Television_01 chemistry_set security_camera_01 horse_statue_01'.split()
mn=requests.get('https://api.polyhaven.com/assets?t=models',headers=s.headers).json()
def model(i):
    if i not in mn:print('nomodel',i);return
    f=s.get('https://api.polyhaven.com/files/'+i).json();g=f['gltf']['1k']['gltf'];d=os.path.join(PH,i)
    if not os.path.exists(d+'/m.gltf'):
        tot=sum(v['size'] for v in g['include'].values())
        if tot>30e6:print('big',i,tot/1e6);return
        for p,v in g['include'].items():
            q=os.path.normpath(os.path.join(d,p));assert q.startswith(os.path.normpath(d));os.makedirs(os.path.dirname(q),exist_ok=True);open(q,'wb').write(s.get(v['url'],timeout=200).content)
        open(d+'/m.gltf','wb').write(s.get(g['url']).content)
    return dict(id=i,use='model',source=f'https://polyhaven.com/a/{i}',license='CC0 1.0',authors=list(mn[i].get('authors',{})))
with cf.ThreadPoolExecutor(8) as p:prov=[x for x in list(p.map(tex,allT.items()))+list(p.map(model,M)) if x]
json.dump(prov,open('docs/assets.json','w'),indent=1);print(len(prov))
