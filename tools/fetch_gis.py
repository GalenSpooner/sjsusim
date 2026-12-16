import requests,json,os,time
from pyproj import Transformer
A='uw-sim-data-fetch/0.1';s=requests.Session();s.headers['User-Agent']=A
W,S,E,N=-122.3240,47.6465,-122.2865,47.6695
def jget(u,**p):
    for i in range(6):
        try:
            r=s.get(u,params=p,timeout=120)
            if r.ok and r.content: return r.json()
        except Exception as e: print('retry',e)
        time.sleep(3)
    raise SystemExit('fail '+u)
# Seattle building outlines 2023
if not os.path.exists('sea_outlines.geojson'):
    U='https://services.arcgis.com/ZOyb2t4B0UYuYNYH/arcgis/rest/services/Building_Outlines_2023/FeatureServer/0/query'
    fs=[]
    while True:
        j=jget(U,where='1=1',geometry=f'{W},{S},{E},{N}',geometryType='esriGeometryEnvelope',inSR=4326,outSR=4326,spatialRel='esriSpatialRelIntersects',outFields='OUTLINE_ID,PIN,COMMENT_',f='geojson',resultOffset=len(fs),resultRecordCount=2000,orderByFields='OBJECTID')
        fs+=j['features']
        if len(j['features'])<2000: break
    json.dump({'type':'FeatureCollection','features':fs},open('sea_outlines.geojson','w'));print('outlines',len(fs))
# 3DEP DTM, 2 m, EPSG:32610
t=Transformer.from_crs(4326,32610,always_xy=True)
xs,ys=zip(*[t.transform(x,y) for x in(W,E) for y in(S,N)])
x0,x1=int(min(xs))//10*10,int(max(xs))//10*10+10;y0,y1=int(min(ys))//10*10,int(max(ys))//10*10+10
print('utm',x0,y0,x1,y1)
if not os.path.exists('dtm.tif'):
    w,h=(x1-x0)//2,(y1-y0)//2
    j=jget('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage',bbox=f'{x0},{y0},{x1},{y1}',bboxSR=32610,imageSR=32610,size=f'{w},{h}',format='tiff',pixelType='F32',interpolation='RSP_BilinearInterpolation',f='json')
    print(j);open('dtm.tif','wb').write(s.get(j['href'],timeout=200).content)
json.dump({'x0':x0,'y0':y0,'x1':x1,'y1':y1},open('extent.json','w'))
import tifffile;a=tifffile.imread('dtm.tif');print(a.shape,a.min(),a.max())
