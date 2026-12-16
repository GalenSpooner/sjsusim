"""Pavement textures under their own names, so wall textures cannot overwrite them."""
import requests,json,cv2,numpy as np
s=requests.Session();s.headers['User-Agent']='uw-sim-data-fetch/0.1'
im=lambda u:cv2.imdecode(np.frombuffer(s.get(u,timeout=120).content,np.uint8),1)
A=json.load(open('docs/assets.json',encoding='utf8'));A=A if isinstance(A,list) else A['assets'];have={a['use'] for a in A}
meta=s.get('https://api.polyhaven.com/assets?t=textures').json()
for k,i in (('g_concrete','concrete_pavement'),('g_brick','brick_pavement_02')):
    f=s.get('https://api.polyhaven.com/files/'+i).json();d=im(f['Diffuse']['1k']['jpg']['url']);n=im(f['nor_gl']['1k']['jpg']['url']);r=im((f.get('Rough') or f['rough'])['1k']['jpg']['url'])
    n=n.copy();n[:,:,0]=r[:,:,0];cv2.imwrite(f'public/assets/tex/{k}.webp',d,[cv2.IMWRITE_WEBP_QUALITY,80]);cv2.imwrite(f'public/assets/tex/{k}_n.webp',cv2.resize(n,(512,512),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84])
    if 'texture '+k not in have:A.append(dict(id=i,use='texture '+k,source=f'https://polyhaven.com/a/{i}',license='CC0 1.0',authors=list(meta[i].get('authors',{}))))
json.dump(A,open('docs/assets.json','w',encoding='utf8'),indent=1)
