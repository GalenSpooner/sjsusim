"""Stream USGS 3DEP lidar (EPT, King County 2021) for the play area into 1 m rasters. Nothing raw is kept on disk."""
import requests,json,io,numpy as np,laspy,concurrent.futures as cf
from pyproj import Transformer
ex=json.load(open('extent.json'));x0,y0,x1,y1=ex['x0'],ex['y0'],ex['x1'],ex['y1']
B='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/WA_KingCo_1_2021/'
s=requests.Session();e=s.get(B+'ept.json').json()
b=e['bounds'];size=b[3]-b[0];span=e['span'];print('size',size,'span',span,e['srs'].get('horizontal'),e['dataType'])
t=Transformer.from_crs(32610,3857,always_xy=True);ti=Transformer.from_crs(3857,32610,always_xy=True)
cs=[t.transform(x,y) for x in(x0,x1) for y in(y0,y1)]
mx0,mx1=min(c[0] for c in cs),max(c[0] for c in cs);my0,my1=min(c[1] for c in cs),max(c[1] for c in cs)
D=0
while size/span/2**D>0.95: D+=1   # 3857 metres, about 0.64 m real
print('depth',D)
def hit(k):
    d,x,y,z=map(int,k.split('-'));w=size/2**d
    return b[0]+x*w<mx1 and b[0]+(x+1)*w>mx0 and b[1]+y*w<my1 and b[1]+(y+1)*w>my0
nodes={}
def walk(k):
    h=s.get(B+f'ept-hierarchy/{k}.json').json()
    sub=[]
    for n,c in h.items():
        if not hit(n) or int(n.split('-')[0])>D: continue
        if c==-1: sub.append(n)
        else: nodes[n]=c
    for n in sub: walk(n)
walk('0-0-0-0')
print('nodes',len(nodes),'points',sum(nodes.values()),flush=True)
W,H=x1-x0,y1-y0
dsm=np.full((H,W),-999,np.float32);bld=np.full((H,W),-999,np.float32);veg=np.full((H,W),-999,np.float32);nb=np.zeros((H,W),np.uint16)
hist=np.zeros(256,int)
def get(n):
    for _ in range(4):
        try: return laspy.read(io.BytesIO(s.get(B+f'ept-data/{n}.laz',timeout=120).content))
        except Exception as ex: err=ex
    print('fail',n,err);return None
with cf.ThreadPoolExecutor(12) as p:
    for i,l in enumerate(p.map(get,list(nodes))):
        if l is None: continue
        X,Y,Z,C=np.asarray(l.x),np.asarray(l.y),np.asarray(l.z),np.asarray(l.classification)
        m=(X>mx0)&(X<mx1)&(Y>my0)&(Y<my1)&(C!=7)&(C!=18);X,Y,Z,C=X[m],Y[m],Z[m],C[m]
        if not len(X): continue
        hist+=np.bincount(C,minlength=256)
        X,Y=ti.transform(X,Y);c=((X-x0)).astype(int);r=((y1-Y)).astype(int)
        m=(c>=0)&(c<W)&(r>=0)&(r<H);c,r,Z,C=c[m],r[m],Z[m].astype(np.float32),C[m]
        np.maximum.at(dsm,(r,c),Z)
        q=C==6;np.maximum.at(bld,(r[q],c[q]),Z[q]);np.add.at(nb,(r[q],c[q]),1)
        q=(C>=3)&(C<=5);np.maximum.at(veg,(r[q],c[q]),Z[q])
        if i%200==0: print(i,flush=True)
print({i:int(v) for i,v in enumerate(hist) if v})
np.savez_compressed('lidar.npz',dsm=dsm,bld=bld,veg=veg,nb=nb);print('coverage',(dsm>-900).mean())
