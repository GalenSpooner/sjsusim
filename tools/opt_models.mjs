// Simplify, resize and compress the Poly Haven models into small GLBs.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,weld,simplify,textureCompress,join,flatten,prune,meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const D=process.env.PH,meta={};
for(const n of fs.readdirSync(D)){
  const doc=await io.read(`${D}/${n}/m.gltf`);let t=0;
  const cnt=()=>doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).reduce((a,p)=>a+(p.getIndices()?.getCount()??0)/3,0);
  t=cnt();const tgt=/shrub|fern|grass|plant/.test(n)?2600:n==='covered_car'?4000:1500;
  for(const m of doc.getRoot().listMaterials())m.setNormalTexture(t>40000?null:m.getNormalTexture());
  await doc.transform(dedup(),flatten(),join({keepNamed:false}),weld());
  if(t>tgt)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:tgt/t,error:.02}));
  await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:76}),prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  fs.writeFileSync(`public/assets/models/${n}.glb`,await io.writeBinary(doc));meta[n]=[Math.round(t),Math.round(cnt()),Math.round(fs.statSync(`public/assets/models/${n}.glb`).size/1024)];
}
console.log(JSON.stringify(meta));
