// Trims "Animated Dog, Shiba Inu" (quander, CC BY 4.0) for the game: short names, no textures, one mesh, smaller clips.
// usage: node tools/husk_mesh.mjs <dog.glb>   Output: public/assets/models/husk.glb. The coat comes from tools/husk_coat.py.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {simplifyPrimitive,weld,prune,dedup,resample,reorder} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(process.argv[2]),R=doc.getRoot();for(const m of R.listMaterials())m.dispose();for(const t of R.listTextures())t.dispose();
for(const n of R.listNodes())n.setName(n.getName().replace(/(_jnt)?\.\d+_(end_)?\d+$/,(_,j,e)=>e?'_end':''));for(const a of R.listAnimations())a.setName(a.getName().replace(/^0\|/,'').replace(/_0$/,''));
await doc.transform(weld());const M=R.listMeshes()[0],p=M.listPrimitives()[0],t=p.getIndices().getCount()/3,node=R.listNodes().find(n=>n.getMesh());
const lo=p.clone();simplifyPrimitive(lo,{simplifier:MeshoptSimplifier,ratio:7000/t,error:.02});simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:18000/t,error:.002});
node.setName('dog');const f=doc.createNode('fur').setMesh(doc.createMesh('fur').addPrimitive(lo)).setSkin(node.getSkin());(node.getParentNode()??R.listScenes()[0]).addChild(f);
await doc.transform(resample({tolerance:5e-4}),dedup(),prune({keepAttributes:true,keepLeaves:true}),reorder({encoder:MeshoptEncoder}));doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
const b=await io.writeBinary(doc);fs.writeFileSync('public/assets/models/husk.glb',b);console.log(t,p.getIndices().getCount()/3,lo.getIndices().getCount()/3,b.length>>10,'KB',R.listAnimations().map(a=>a.getName()).join());
