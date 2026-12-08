// Player car: the supplied FINAL_MDOEL_SEAL5.fbx, converted without removing triangles.
const BYD_CAR={template:null,reflection:null,wheelRadius:.3433253728,length:4.784808159,wheelbase:2.746141613};
const BYD_MEDIA = {audio:null, url:null, file:null};

function bydPanel(parent, width, height, position, tilt = 0, resolution = null) {
  const material = new THREE.MeshBasicMaterial({color: resolution ? '#ffffff' : '#6d7880', toneMapped:false});
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  panel.position.set(...position);
  panel.rotation.y = Math.PI;
  panel.rotateX(tilt);
  parent.add(panel);
  if (!resolution) return panel;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = resolution;
  material.map = new THREE.CanvasTexture(canvas);
  material.map.encoding = THREE.sRGBEncoding;
  return {panel, context:canvas.getContext('2d'), texture:material.map};
}

function buildBydCockpit(root) {
  const cockpit = {root:new THREE.Group(), kind:'byd', spec:{eye:[.36,1.19,.12], driverX:.36, pitch:-.08}};
  cockpit.steering = root.getObjectByName('BYD_STEERING');
  cockpit.axis = new THREE.Vector3(0,-.39,1).normalize();
  cockpit.speed = bydPanel(cockpit.root,.197,.080,[.408,1.031,.727],-.31,[400,162]);
  cockpit.media = bydPanel(cockpit.root,.342,.201,[0,1.046,.675],-.31,[608,356]);
  cockpit.mirrorHouse = new THREE.Group();
  cockpit.mirrorHouse.position.set(0,1.366,.482);
  cockpit.root.add(cockpit.mirrorHouse);
  cockpit.mirrorC = bydPanel(cockpit.mirrorHouse,.217,.055,[0,0,0]);
  cockpit.mirrorAspect = 4;
  cockpit.mirrorFov = 16;
  return cockpit;
}

function updateBydCockpit(cockpit) {
  if (cockpit.steering) cockpit.steering.quaternion.setFromAxisAngle(cockpit.axis,st.steer * 4.2);
  if (!cockpitActive()) return;
  const speed = Math.round(Math.abs(st.speed || 0) * 3.6);
  const gear = st.speed < -.2 ? 'R' : (speed || input.up ? 'D' : 'N');
  const speedKey = `${speed}/${gear}`;
  if (cockpit.speed.key !== speedKey) {
    const {context:g,texture} = cockpit.speed;
    g.fillStyle='#101926'; g.fillRect(0,0,400,162);
    g.fillStyle='#79e7d6'; g.font='bold 35px sans-serif'; g.fillText(gear,28,56);
    g.fillStyle='#ffffff'; g.font='bold 82px sans-serif'; g.textAlign='center'; g.fillText(speed,204,91);
    g.fillStyle='#bdd4e8'; g.font='25px sans-serif'; g.fillText('km/h',204,128); g.textAlign='left';
    texture.needsUpdate=true; cockpit.speed.key=speedKey;
  }
  const playing = BYD_MEDIA.audio && !BYD_MEDIA.audio.paused;
  const mediaKey = `${BYD_MEDIA.file || ''}/${playing}`;
  if (cockpit.media.key === mediaKey) return;
  const {context:g,texture} = cockpit.media;
  g.fillStyle='#141e30'; g.fillRect(0,0,608,356);
  g.fillStyle='#83e8d0'; g.font='bold 37px sans-serif'; g.fillText('Android Player',38,75);
  g.fillStyle='#ffffff'; g.font='30px sans-serif'; g.fillText(BYD_MEDIA.file || 'Choose music from this device',38,166,532);
  g.fillStyle='#304769'; g.fillRect(36,225,254,85); g.fillRect(318,225,254,85);
  g.fillStyle='#ffffff'; g.font='bold 31px sans-serif'; g.fillText('Open audio',74,278); g.fillText(playing?'Pause':'Play',400,278);
  texture.needsUpdate=true; cockpit.media.key=mediaKey;
}

function clickBydPlayer(event) {
  const cockpit = carParts.cockpit;
  if (!cockpitActive() || cockpit?.kind !== 'byd') return;
  const rect = event.currentTarget.getBoundingClientRect();
  const point = new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
  const ray = new THREE.Raycaster();
  ray.setFromCamera(point,camera);
  const hit = ray.intersectObject(cockpit.media.panel)[0];
  if (!hit || hit.uv.y < .13 || hit.uv.y > .37 || hit.uv.x < .06 || hit.uv.x > .94) return;
  if (hit.uv.x > .5 && BYD_MEDIA.audio) {
    if (BYD_MEDIA.audio.paused) BYD_MEDIA.audio.play().catch(()=>toast('Audio could not play',true));
    else BYD_MEDIA.audio.pause();
    return;
  }
  const picker = document.createElement('input');
  picker.type='file'; picker.accept='audio/*'; picker.setAttribute('aria-label','Choose audio for BYD');
  picker.addEventListener('change',()=>{
    const file=picker.files[0]; if (!file) return;
    BYD_MEDIA.audio?.pause(); if (BYD_MEDIA.url) URL.revokeObjectURL(BYD_MEDIA.url);
    BYD_MEDIA.url=URL.createObjectURL(file); BYD_MEDIA.file=file.name;
    BYD_MEDIA.audio=new Audio(BYD_MEDIA.url);
    BYD_MEDIA.audio.play().catch(()=>toast('Select Play to start audio'));
  },{once:true});
  picker.click();
}
function bydReflection(){
  if(BYD_CAR.reflection)return BYD_CAR.reflection;
  const faces=Array.from({length:6},(_,side)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gradient=g.createLinearGradient(0,0,0,64);gradient.addColorStop(0,side===3?'#6d735d':'#c6d9e5');gradient.addColorStop(.48,'#f7fafb');gradient.addColorStop(.55,'#8b9b9b');gradient.addColorStop(1,'#41493f');g.fillStyle=gradient;g.fillRect(0,0,64,64);return c;});
  const texture=new THREE.CubeTexture(faces);texture.encoding=THREE.sRGBEncoding;texture.needsUpdate=true;return BYD_CAR.reflection=texture;
}
async function loadBydCar(){
  const model=await new Promise((resolve,reject)=>new THREE.GLTFLoader().load('assets/byd/shemul-byd.glb',resolve,undefined,reject));
  BYD_CAR.template=model.scene;
  BYD_CAR.template.traverse(o=>{if(!o.isMesh)return;o.castShadow=!o.material.transparent;o.receiveShadow=true;for(const material of Array.isArray(o.material)?o.material:[o.material]){material.envMap=bydReflection();material.envMapIntensity=.65;}});
  const canvas=document.getElementById('gl');canvas.dataset.bydModel='ready';canvas.dataset.bydModelMeshes=(()=>{let n=0;BYD_CAR.template.traverse(o=>{if(o.isMesh)n++;});return n;})();
}
function makeBydCar(parts){
  if(!BYD_CAR.template)throw Error('BYD car model has not loaded');
  const root=BYD_CAR.template.clone(true);root.name='Shemul vai BYD';parts.byd=true;car.userData.byd=true;parts.ext=[];
  parts.bydBody = root.getObjectByName('mk_body');
  for(const name of ['BYD_WHEEL_FL','BYD_WHEEL_FR','BYD_WHEEL_RL','BYD_WHEEL_RR']){
    const wheel=root.getObjectByName(name);if(!wheel)throw Error('Missing BYD wheel: '+name);
    const pivot=new THREE.Group();pivot.position.copy(wheel.position);wheel.parent.add(pivot);pivot.add(wheel);wheel.position.set(0,0,0);parts.wheels.push(wheel);if(name.includes('_F'))parts.front.push(pivot);
  }
  // The original interior stays with the original shell in every camera mode.
  parts.cockpit=buildBydCockpit(root);
  parts.mirrorGlass=[1,-1].map(side=>{
    const mirror=bydPanel(root,.139,.101,[side*1.027,1.09,.628]);
    mirror.rotateY(-side*.16); mirror.userData.aspect=1.38; return mirror;
  });
  document.getElementById('gl').dataset.playerModel='Shemul vai BYD';
  return root;
}
function releaseBydCar(){
  if(!car?.userData.byd)return;
  // Damage owns cloned geometry; the template and wheels remain shared across swaps.
  for(const mesh of carParts.dentable||[])mesh.geometry.dispose();
  const cockpit=carParts.cockpit;
  for(const display of [cockpit.speed,cockpit.media])display?.texture.dispose();
  for(const panel of [cockpit.speed?.panel,cockpit.media?.panel,cockpit.mirrorC,...(carParts.mirrorGlass||[])]){
    if (!panel) continue;
    if (!(carParts.dentable||[]).includes(panel)) panel.geometry.dispose();
    panel.material.dispose();
  }
  BYD_MEDIA.audio?.pause();
}
function prepareBydDent(parts) {
  const body = parts.bydBody;
  if (!body?.isMesh || parts.dentable.length) return;
  const original = body.geometry;
  body.userData.orig = original.attributes.position.array;
  body.geometry = original.clone();
  parts.dentable.push(body);
}
function configureBydCar(){
  MIRROR_POINTS.car=[1.027,1.09,.61];
  Object.assign(VEHICLES.car,{
    label:'Shemul vai BYD',
    len:BYD_CAR.length,
    wheelbase:BYD_CAR.wheelbase,
    wheelR:BYD_CAR.wheelRadius,
    brake:21.5,
    handbrake:9,
    cam:[9,3.1,1.05],
    toast:'Shemul vai BYD · BYD Seal 5 DM-i'
  });
  // Collision damage is a fraction of the normal 100% condition bar.
  DUR.car = .55;
  Object.assign(LAMP_DEF.car,{head:[[.69,.92,2.18],[-.69,.92,2.18]],hs:[.001,.001],tail:[[.7,.93,-2.30],[-.7,.93,-2.30]],ts:[.001,.001],beam:[.93,2.2],ind:[[.84,.92,2.14,1],[-.84,.92,2.14,-1],[.85,.94,-2.25,1],[-.85,.94,-2.25,-1]]});
}
