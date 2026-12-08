const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../dist/assets/three.min.js');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html = read('dist/index.html');
assert.match(html, /sh\.updateProjectionMatrix\(\); sun\.shadow\.bias/);
assert.match(html, /shadowMap\.needsUpdate = updateVehicleShadowMap\(now\);\s*renderGameView\(camera\);\s*captureMainRender\(\);\s*renderMirrors\(\)/);

const sun = new THREE.DirectionalLight();
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:1,far:600});
sun.shadow.camera.updateProjectionMatrix();
const car = new THREE.Group();
const carParts = {body:new THREE.Group()};
const st = {x:101.7,y:3,z:210.6,h:0,steer:0};
const TR = {list:[]};
const FC = {on:false};
const context = vm.createContext({THREE,sun,car,carParts,st,TR,FC,paused:false,attract:false,inside:false,
  vehKey:'car', VEHICLES:{car:{len:4.8}}, GAME_PERF:{lastShadow:-Infinity},renderer:{shadowMap:{enabled:true}}});
const run = code => vm.runInContext(code,context);
run(read('src/vehicle-shadows.js') + '\nconst cockpitActive = () => inside;');
const direction = new THREE.Vector3(75,145,55);
function step(now) {
  sun.target.position.set(st.x,st.y,st.z);
  sun.position.copy(sun.target.position).add(direction);
  return run(`updateVehicleShadowMap(${now})`);
}
assert(step(0));
assert(sun.position.clone().sub(sun.target.position).distanceTo(direction)<1e-10);
const right = run('vehicleShadows.right');
const texel = 140/2048;
assert(Math.abs(right.dot(sun.target.position)/texel-Math.round(right.dot(sun.target.position)/texel))<1e-9);
assert(!step(8), 'Reuse the previous map for an unchanged pose');
st.z+=.005;
assert(!step(16), 'Sub-texel movement can reuse the map');
const cachedMatrix = sun.shadow.matrix.clone();
for (const [index,speed] of [4,30,100,80,44,12,2].entries()) {
  st.z+=speed/60;
  st.h+=.09;
  st.pitch=index<3?-.05:.045;
  st.roll=.025;
  assert(step(17+index*5),'Render the same vehicle pose on accelerating, braking and turning frames');
}
assert(sun.shadow.matrix.equals(cachedMatrix),'Three owns the matrix used by the previous texture');
assert(!run('casterMoved([0,0,0,Math.PI-.001,0],0,0,0,-Math.PI+.001,0,2,.02)'));
const npc={x:st.x,y:st.y,z:st.z+20,yawVis:0,T:{len:4,wid:1.8},active:true};
const distant={...npc,x:st.x+2000};
TR.list.push(npc,distant);
assert(step(49));
assert.equal(run('vehicleShadows.trafficCount'),1);
distant.x+=10;
assert(!step(53),'Distant traffic does not request a local shadow redraw');
npc.z+=1;
assert(step(56),'A moving traffic caster refreshes the shadow even if the player is idle');
npc.active=false;
assert(step(60),'A removed traffic caster clears its old shadow');
context.inside=true;
assert(step(64),'A cockpit cut refreshes the shadow');
context.paused=true;
assert(!step(200),'An unchanged paused scene can skip shadow redraws');

const geometry = html.slice(html.indexOf('function legBucket('),html.indexOf('// ---------- people, posed by joints'));
const limb = html.slice(html.indexOf('function legLimb('),html.indexOf('\nfunction ',html.indexOf('function legLimb(')+1));
run(`const LEG = {front:1.4,wheelR:.35};
  const rboxGeo = (w,h,d) => new THREE.BoxGeometry(w,h,d);
  const mirrorShellGeo = () => new THREE.BoxGeometry(.1,.1,.1);
  ${geometry}\n${limb}\n${read('src/player-driver.js')}`);

for (const kind of ['bus','byd','cng','sport']) {
  context.vehKey = kind==='byd'||kind==='sport'?'car':kind;
  const inner = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group();
  car.add(body); body.add(inner); inner.add(root);
  const seat = new THREE.Group(), assembly = new THREE.Group(), wheel = new THREE.Group();
  root.add(assembly,seat); assembly.add(wheel);
  assembly.position.set(.1,.6,.35);
  assembly.rotation.x=.4;
  const cockpit={root,seat,wheel:assembly,col:assembly,wheelSpin:wheel,bar:kind==='cng'?wheel:null};
  if(kind==='byd') Object.assign(cockpit,{steering:wheel,axis:new THREE.Vector3(0,-.39,1).normalize()});
  const parts = {inner,cockpit,byd:kind==='byd'};
  context.parts=parts;
  run('installPlayerDriver(parts)');
  const driver=parts.driver;
  const headMesh=driver.head;
  assert(headMesh.isMesh && headMesh.visible);
  assert.equal(driver.root.parent,inner);
  assert.equal(driver.root.children.length,4);
  for (const steer of [0,.85,-.85,0]) {
    st.steer=steer;
    run('posePlayerDriver(parts,true)');
    assert(!headMesh.visible);
    // Exercise the same hierarchy under translation, yaw, pitch and suspension roll.
    car.position.set(201,4,128);
    car.rotation.set(.05,1.3,.02);
    body.rotation.set(-.025,0,.04);
    car.updateMatrixWorld(true);
    for (let i=0;i<2;i++) {
      const matrix = new THREE.Matrix4();
      driver.hands.getMatrixAt(i,matrix);
      const actual = driver.hands.localToWorld(new THREE.Vector3().setFromMatrixPosition(matrix));
      const expected = wheel.localToWorld(driver.grips[i].clone());
      assert(actual.distanceTo(expected)<1e-6,`${kind} hand ${i} stays on the steering grip`);
    }
  }
  run('posePlayerDriver(parts,false)');
  assert(headMesh.visible);
  car.remove(body);
}
console.log('Vehicle visual checks passed: texel alignment, moving and idle casters, camera cuts, and seated driver grip alignment under vehicle and suspension motion.');
