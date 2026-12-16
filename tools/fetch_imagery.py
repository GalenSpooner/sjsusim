"""USGS National Map 'Imagery Only' tiles (public domain) resampled to the 1 m UTM grid. Used for roof colours and vegetation hints only."""
import requests,json,math,numpy as np,cv2
from pyproj import Transformer
s=requests.Session();s.headers['User-Agent']='uw-sim-data-fetch/0.1';Z=16
e=json.load(open('extent.json'));x0,y0,x1,y1=e['x0'],e['y0'],e['x1'],e['y1']
t=Transformer.from_crs(32610,3857,always_xy=True);R=20037508.342789244;P=2*R/(256*2**Z)
gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y1,y0,-1)-.5)
X,Y=t.transform(gx,gy);px=(X+R)/P;py=(R-Y)/P
a,b,c,d=int(px.min()//256),int(px.max()//256),int(py.min()//256),int(py.max()//256)
m=np.zeros(((d-c+1)*256,(b-a+1)*256,3),np.uint8);bad=0
for ty in range(c,d+1):
    for tx in range(a,b+1):
        for _ in range(4):
            r=s.get(f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{Z}/{ty}/{tx}',timeout=40)
            if r.ok: break
        im=cv2.imdecode(np.frombuffer(r.content,np.uint8),1) if r.ok else None
        if im is None: bad+=1;continue
        m[(ty-c)*256:(ty-c+1)*256,(tx-a)*256:(tx-a+1)*256]=im
o=cv2.remap(m,(px-a*256-.5).astype(np.float32),(py-c*256-.5).astype(np.float32),cv2.INTER_LINEAR)
cv2.imwrite('aerial.jpg',o,[1,88]);cv2.imwrite('n2.jpg',o[::2,::2]);print(o.shape,'bad',bad)
