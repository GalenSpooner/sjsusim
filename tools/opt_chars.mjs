// Adds a far LOD, simplifies and compresses character GLBs.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplifyPrimitive,weld,prune,dedup,meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const D=process.env.CH;let tot=0;
for(const f of fs.readdirSync(D).filter(f=>f.startsWith('out_'))){
  const doc=await io.read(`${D}/${f}`);await doc.transform(weld());const R=doc.getRoot(),n0=R.listNodes().filter(n=>n.getMesh());const sk=R.listSkins()[0],scene=R.listScenes()[0];const log=[];
  for(const n of n0){const m=n.getMesh(),p=m.listPrimitives()[0],t=p.getIndices().getCount()/3,hair=m.getName()==='hair';
    const mk=(tri,err)=>{const q=p.clone();if(t>tri)simplifyPrimitive(q,{simplifier:MeshoptSimplifier,ratio:tri/t,error:err});return q};
    const hi={body:4200,hair:4200,shoes:900,eyes:200,brow:120}[m.getName()]??3600,lo={body:700,hair:700,shoes:160,eyes:0,brow:0}[m.getName()]??900;
    if(lo){const q=mk(lo,.08);const m2=doc.createMesh(m.getName()+'_lod').addPrimitive(q);scene.addChild(doc.createNode(m.getName()+'_lod').setMesh(m2).setSkin(sk))}
    const q=mk(hi,.004);m.removePrimitive(p);m.addPrimitive(q);log.push(m.getName()+':'+t+'>'+q.getIndices().getCount()/3)}
  await doc.transform(prune({keepAttributes:true}),dedup(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  const b=await io.writeBinary(doc);tot+=b.length;fs.writeFileSync('public/assets/chars/'+f.slice(4),b);if(/_0\.|h_short01|long01/.test(f))console.log(f,b.length>>10,'KB',log.join(' '));
}
console.log('total MB',tot/1e6);
