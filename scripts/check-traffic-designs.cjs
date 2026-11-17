const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../dist/assets/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'../src/traffic-designs.js'),'utf8');
const context=vm.createContext({THREE,assert,console});vm.runInContext(source,context);
const designs=vm.runInContext('TRAFFIC_DESIGNS',context);
for(const [key,design] of Object.entries(designs)){
  const bytes=fs.readFileSync(path.join(__dirname,'../dist/assets/traffic',design.file));
  assert.equal(bytes.readUInt32LE(0),0x46546c67,key+' invalid GLB');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
  const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert(!json.extensionsRequired?.length,key+' needs an unsupported decoder');
  assert(json.images.every(image=>image.bufferView!==undefined),key+' has external textures');
  assert(json.buffers.every(buffer=>!buffer.uri),key+' has external buffers');
}
vm.runInContext(`
const scene=new THREE.Scene(),oldBody=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial(),2);
oldBody.userData.role='body';oldBody.setColorAt(0,new THREE.Color('#ff0000'));oldBody.setColorAt(1,new THREE.Color('#0000ff'));oldBody.setMatrixAt(1,new THREE.Matrix4().makeTranslation(4,0,8));scene.add(oldBody);
const TRAFFIC_DEFS={sedan:{n:2,ims:[oldBody]},citybus:{group:'citybus'}};
const oldBus=new THREE.Group(),untouched=new THREE.Group();oldBus.position.set(2,0,3);oldBus.visible=false;scene.add(oldBus,untouched);
const TR={list:[{T:TRAFFIC_DEFS.citybus,mesh:oldBus},{T:{group:'cng'},mesh:untouched}]};
const root=new THREE.Group(),model=new THREE.Mesh(new THREE.BoxGeometry(2,3,4),new THREE.MeshLambertMaterial());model.position.set(5,6,7);root.add(model);
const parts=trafficDesignParts(root,TRAFFIC_DESIGNS.sedan),bounds=new THREE.Box3().setFromBufferAttribute(parts[0].geometry.attributes.position),size=bounds.getSize(new THREE.Vector3());
assert(Math.abs(size.x-1.72)<.00001&&Math.abs(size.y-1.4)<.00001&&Math.abs(size.z-4.4)<.00001,'Model scale incorrect');assert(Math.abs(bounds.min.y)<.00001,'Floating model');
applyTrafficDesign('sedan',parts);const replaced=TRAFFIC_DEFS.sedan.ims[0];assert.equal(replaced.count,2);assert.deepEqual(replaced.instanceMatrix.array,oldBody.instanceMatrix.array);assert.deepEqual(replaced.instanceColor.array,oldBody.instanceColor.array);assert(!scene.children.includes(oldBody));
applyTrafficDesign('citybus',parts);assert.notEqual(TR.list[0].mesh,oldBus);assert(TR.list[0].mesh.position.equals(oldBus.position));assert.equal(TR.list[0].mesh.visible,false);assert.equal(TR.list[1].mesh,untouched,'Unrequested vehicle changed');
const originalShader={fragmentShader:'#include <color_fragment>'};trafficDesignParts(root,TRAFFIC_DESIGNS.truck)[0].material.onBeforeCompile(originalShader);assert(!originalShader.fragmentShader.includes('vColor'),'Truck artwork is tinted');
`,context);
console.log('Traffic design checks passed: 8 self-contained GLBs, fitted grounded geometry, preserved instance colours/transforms, unchanged unrelated vehicles and original truck artwork.');
