const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../dist/assets/three.min.js');
const base=path.join(__dirname,'../dist/assets/byd'),bytes=fs.readFileSync(path.join(base,'shemul-byd.glb')),info=JSON.parse(fs.readFileSync(path.join(base,'model-info.json'),'utf8'));
assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
assert.equal(info.name,'Shemul vai BYD');
assert.equal(json.meshes.reduce((n,m)=>n+m.primitives.reduce((s,p)=>s+json.accessors[p.indices].count/3,0),0),info.triangles,'Original model triangles were lost');
assert.equal(info.triangles,info.outputTriangles);assert.equal(json.images.length,15);
assert(json.images.every(i=>i.bufferView!==undefined),'Model needs external textures');
assert.equal(json.nodes.filter(n=>n.name.startsWith('BYD_WHEEL_')).length,4);
assert(json.nodes.find(n=>n.name==='BYD_STEERING')?.children.length>=4,'Steering must have its original wheel, trim and controls');
assert(info.wheels.every(w=>Math.abs(w.center[1]-w.radius)<.00001),'Tyres are not on the ground');
assert(info.dimensions[2]>4.7&&info.dimensions[2]<4.9,'Incorrect model scale');
const source=fs.readFileSync(path.join(__dirname,'../src/byd-car.js'),'utf8'),context=vm.createContext({THREE,assert,console});vm.runInContext(source,context);
vm.runInContext(`
const drawCalls=[],ctx={fillRect(){},fillText(value){drawCalls.push(value);}};
const car=new THREE.Group(),carParts={wheels:[],front:[]},document={getElementById:()=>({dataset:{}}),createElement:()=>({getContext:()=>ctx})},template=new THREE.Group();
const steering=new THREE.Group();steering.name='BYD_STEERING';template.add(steering);
const shell=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());shell.name='mk_body';template.add(shell);
for(const [i,name] of ['BYD_WHEEL_FL','BYD_WHEEL_FR','BYD_WHEEL_RL','BYD_WHEEL_RR'].entries()){const group=new THREE.Group();group.name=name;group.position.set(i%2?.84:-.84,.343,i<2?1.394:-1.352);group.add(new THREE.Mesh(new THREE.BoxGeometry(.2,.6,.6),new THREE.MeshBasicMaterial()));template.add(group);}
BYD_CAR.template=template;const root=makeBydCar(carParts);car.add(root);car.updateMatrixWorld(true);
assert.equal(carParts.wheels.length,4);assert.equal(carParts.front.length,2);assert(carParts.byd);assert.equal(carParts.cockpit.kind,'byd');
const before=carParts.wheels.map(w=>w.getWorldPosition(new THREE.Vector3()).clone());
const SUSP={car:{rc:.4}},vehKey='car',SUS={},st={h:0,speed:0};
`,context);
const reference=fs.readFileSync(path.join(__dirname,'../src/reference.html'),'utf8');vm.runInContext(reference.slice(reference.indexOf('function attachSuspension()'),reference.indexOf('function toggleKneel()')),context);
vm.runInContext(`
attachSuspension();car.updateMatrixWorld(true);carParts.wheels.forEach((wheel,i)=>assert(wheel.getWorldPosition(new THREE.Vector3()).distanceTo(before[i])<.000001,'Suspension moved a wheel'));
carParts.front.forEach(p=>p.rotation.y=.3);carParts.wheels.forEach(w=>w.rotation.x+=1);assert.equal(carParts.front[0].rotation.y,.3);assert.equal(template.getObjectByName('BYD_WHEEL_FL').rotation.x,0,'Driving changed the cached model');
const input={up:false};function cockpitActive(){return true;}
st.steer=.25;st.speed=20;updateBydCockpit(carParts.cockpit);
assert(carParts.cockpit.steering.quaternion.angleTo(new THREE.Quaternion())>.9,'Steering wheel did not turn');
assert(drawCalls.includes(72)&&drawCalls.includes('Android Player'),'Dashboard did not render speed and media controls');
assert.equal(carParts.mirrorGlass.length,2);assert(carParts.cockpit.mirrorC.isMesh);
const VEHICLES={car:{}},LAMP_DEF={car:{}},MIRROR_POINTS={},DUR={bus:.45,car:1,cng:1.35};configureBydCar();assert.equal(VEHICLES.car.label,'Shemul vai BYD');assert(VEHICLES.car.len>4.7);assert(Math.abs(VEHICLES.car.wheelbase-2.746)<.001);
assert(VEHICLES.car.brake>15.2&&VEHICLES.car.handbrake>6,'BYD braking did not improve');
assert(DUR.car>0&&DUR.car<1,'BYD should take less damage per impact');
carParts.dentable=[];
assert.equal(carParts.bydBody.geometry,shell.geometry,'Selecting the BYD copied the body geometry');
prepareBydDent(carParts);const dentGeometry=carParts.bydBody.geometry;
assert.notEqual(dentGeometry,shell.geometry,'Dent changed shared geometry');
prepareBydDent(carParts);assert.equal(carParts.bydBody.geometry,dentGeometry,'Repeated collision copied the body again');
assert.equal(carParts.dentable.length,1);
`,context);

// Run the suspension and damage setup from the generated page so broken build hooks cannot pass.
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const suspensionSource=html.slice(html.indexOf('function updateSuspension(dt)'),html.indexOf('// ---------- roundabouts'));
const integrator=html.slice(html.indexOf('function stepPlayerSuspension('),html.indexOf('const BD_RINGS =',html.indexOf('function stepPlayerSuspension(')));
const simulation=vm.createContext({assert});
vm.runInContext(integrator+suspensionSource+`
const SUSP={car:{f:3.4,zeta:.8,kRoll:.0012,kPitch:.0016,fP:3.6,zetaP:.85,rc:.3,maxRoll:.018,sport:true}};
const SUS={roll:0,rv:0,pitch:0,pv:0,heave:0,hv:0,prevH:0,prevV:0,aLat:0,aLon:0,kneel:0,hissCool:0,peak:0};
const carParts={body:{rotation:{set(x,y,z){assert(Math.abs(x)<.1&&Math.abs(z)<.1,'Body rotated out of view');}},position:{}}};
const vehKey='car',st={speed:0,h:0,onRoad:true};
for(let i=0;i<1800;i++){
  st.speed=30*Math.min(1,i/30);st.h=Math.sin(i*.03);st.onRoad=i%20<10;
  updateSuspension(i<600?.05:[.008,.017,.033,.05][i%4]);
  assert(Math.abs(carParts.body.position.y-.3)<.08,'Body moved off the car on a slow frame');
}
`,simulation);
console.log('BYD checks passed: model and cockpit, shared geometry until impact, and stable body through 1,800 slow and mixed-length frames.');
