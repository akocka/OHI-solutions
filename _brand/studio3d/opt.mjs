import { NodeIO } from '@gltf-transform/core';import { ALL_EXTENSIONS } from '@gltf-transform/extensions';import { dedup, prune, weld, simplify, quantize, textureCompress, resample } from '@gltf-transform/functions';import { MeshoptSimplifier } from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const L={canapea:['SheenWoodLeatherSofa',.35],velur:['GlamVelvetSofa',.6,'navy'],scaun:['SheenChair',.6],lampa:['LightsPunctualLamp',.5],puf:['SpecularSilkPouf',.6],planta:['DiffuseTransmissionPlant',.6],flori:['GlassVaseFlowers',.8,'vase'],ceasca:['DiffuseTransmissionTeacup',.6],pantof:['MaterialsVariantsShoe',.6],masina:['CarConcept',.35]};
for(const [k,[f,r,x]] of Object.entries(L)){const d=await io.read('glb/'+f+'.glb');const root=d.getRoot();
 if(x==='navy'){const m=root.listMaterials().find(m=>/navy/.test(m.getName()));root.listMeshes().forEach(q=>q.listPrimitives().forEach(p=>{if(/fabric/.test(p.getMaterial()?.getName()||''))p.setMaterial(m)}))}
 if(x==='vase'){root.listNodes().forEach(n=>{const w=n.getWorldTranslation();if(n.getMesh())console.log(n.getName(),w.map(v=>v.toFixed(3)),n.getMesh().listPrimitives().map(p=>p.getMaterial()?.getName()))})}
 for(const e of root.listExtensionsUsed())if(/variants|lights_punctual/i.test(e.extensionName))e.dispose();
 root.listAnimations().forEach(a=>a.dispose());
 if(x==='vase')root.listNodes().filter(n=>n.getMesh()&&n.getWorldTranslation()[0]<.05).forEach(n=>n.dispose());
 await d.transform(dedup(),prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:r,error:.0008}),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:78}),prune(),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12}));
 const out='/home/claude/ohi-solutions/w/m/'+k+'.glb';await io.write(out,d);console.log(k,(fs.statSync(out).size/1e6).toFixed(2)+'MB',root.listExtensionsRequired().map(e=>e.extensionName).join())}
