const DRIVER_SEATS = {
  bus:{x:-.6, y:1.57, z:4.40, scale:1, ankleY:1.07, pedalZ:5.03, shirt:'#799dca'},
  byd:{x:.4125, y:.53, z:-.12, scale:.84, ankleY:.36, pedalZ:.74, shirt:'#527e91'},
  sport:{x:-.36, y:.40, z:-.43, scale:.79, ankleY:.23, pedalZ:.52, shirt:'#527e91'},
  cng:{x:0, y:.95, z:-.13, scale:.84, ankleY:.46, pedalZ:.43, shirt:'#ac8260'}
};
const DRIVER_CACHE = new Map();
const DRIVER_SKIN = '#a97655';
const DRIVER_PANTS = '#313b4a';
const driverLimbGeometry = new THREE.CylinderGeometry(1,.88,1,8);
const driverHandGeometry = new THREE.SphereGeometry(1,8,5);
const driverLimbMaterial = new THREE.MeshLambertMaterial();
const driverHandMaterial = new THREE.MeshLambertMaterial({color:DRIVER_SKIN});
const driverBodyMaterial = new THREE.MeshLambertMaterial({vertexColors:true});
const driverPose = {
  matrix:new THREE.Matrix4(), hand:new THREE.Vector3(), elbow:new THREE.Vector3(),
  direction:new THREE.Vector3(), up:new THREE.Vector3(0,1,0),
  scale:new THREE.Vector3(), rotation:new THREE.Quaternion(), color:new THREE.Color()
};

function driverModel(kind) {
  const cached=DRIVER_CACHE.get(kind);
  if (cached) return cached;
  const seat=DRIVER_SEATS[kind];
  const shapes=legGeo(), body=legBucket(), head=legBucket();
  const {x,y,z,scale:s}=seat;
  const identity=new THREE.Matrix4();
  legPut(body,shapes.torso,seat.shirt,legM(x,y,z,.05,0,0,s,s,s));
  legPut(body,shapes.neck,DRIVER_SKIN,legM(x,y+.545*s,z+.028,0,0,0,s,s,s));
  const headY=y+.677*s, headZ=z+.035;
  legPut(head,shapes.head,DRIVER_SKIN,legM(x,headY,headZ,0,0,0,s,s,s));
  legPut(head,shapes.hair,'#201b19',legM(x,headY+.013*s,headZ-.012,0,0,0,s,s,s));
  legPut(head,shapes.head,DRIVER_SKIN,legM(x,headY-.004,headZ+.094*s,0,0,0,.19*s,.23*s,.27*s));
  for (const side of [-1,1]) {
    legPut(head,shapes.head,DRIVER_SKIN,legM(x+side*.096*s,headY-.008,headZ,0,0,0,.22*s,.33*s,.27*s));
    legPut(head,shapes.head,'#2a2320',legM(x+side*.039*s,headY+.019*s,headZ+.091*s,0,0,0,.086*s,.069*s,.06*s));
    const xx=x+side*.102*s;
    const knee=[xx,y+.035,z+(kind==='byd'?.56:.37)];
    const ankle=[xx,seat.ankleY,seat.pedalZ];
    legLimb(body,identity,[xx,y+.018,z],knee,.079*s,.063*s,DRIVER_PANTS);
    legLimb(body,identity,knee,ankle,.056*s,.04*s,DRIVER_PANTS);
    legLimb(body,identity,ankle,[xx,seat.ankleY-.024,seat.pedalZ+.1],.039*s,.034*s,'#252321');
  }
  const model={body:legMesh(body,driverBodyMaterial),head:legMesh(head,driverBodyMaterial)};
  DRIVER_CACHE.set(kind,model);
  return model;
}

function installPlayerDriver(parts) {
  const cockpit=parts.cockpit;
  const kind=parts.byd?'byd':vehKey==='car'?'sport':vehKey;
  const model=driverModel(kind), seat=DRIVER_SEATS[kind];
  const root=new THREE.Group();root.name='Seated driver';
  const body=model.body.clone(),head=model.head.clone();
  const arms=new THREE.InstancedMesh(driverLimbGeometry,driverLimbMaterial,4);
  const hands=new THREE.InstancedMesh(driverHandGeometry,driverHandMaterial,2);
  for (const batch of [arms,hands]) {
    batch.frustumCulled=false;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  for (let i=0;i<4;i++) arms.setColorAt(i,driverPose.color.set(i%2===0?seat.shirt:DRIVER_SKIN));
  root.add(body,head,arms,hands);
  // The visible steering assemblies are shared between cabin and exterior views.
  const steeringAssembly=kind==='byd'?null:kind==='cng'?cockpit.col:cockpit.wheel;
  if (steeringAssembly) {
    const shared = cockpit.seat ? [steeringAssembly,cockpit.seat] : [steeringAssembly];
    parts.inner.add(...shared);
    (parts.people ||= []).push(...shared);
  }
  const wheel=cockpit.steering || cockpit.bar || cockpit.wheelSpin;
  const radius=kind==='bus'?.26:kind==='byd'?.148:.18;
  const grips=[-1,1].map(side=>kind==='cng'?new THREE.Vector3(side*.44,.04,-.13):new THREE.Vector3(side*radius*.92,radius*(kind==='bus'?-.39:.39),0));
  const shoulders=[-1,1].map(side=>new THREE.Vector3(seat.x+side*.158*seat.scale,seat.y+.465*seat.scale,seat.z+.025));
  parts.driver={root,head,arms,hands,wheel,grips,shoulders,kind,lastSteer:NaN};
  (parts.people ||= []).push(root);
  parts.inner.add(root);
  posePlayerDriver(parts,false);
}

function driverLimb(arms, index, from, to, radius) {
  const {direction,up,matrix,scale,rotation}=driverPose;
  direction.subVectors(to,from);
  const length=direction.length();
  rotation.setFromUnitVectors(up,direction.normalize());
  matrix.compose(direction.addVectors(from,to).multiplyScalar(.5),rotation,scale.set(radius,length,radius));
  arms.setMatrixAt(index,matrix);
}

function posePlayerDriver(parts, inside) {
  const driver=parts?.driver;
  if (!driver) return;
  driver.head.visible=!inside;
  const {arms,hands,grips,shoulders,wheel,kind}=driver;
  if (!wheel || Math.abs((st.steer||0)-driver.lastSteer)<.002) return;
  driver.lastSteer=st.steer||0;
  const cockpit=parts.cockpit;
  if (kind==='cng') wheel.rotation.y=(st.steer||0)*1.05;
  else if (kind==='bus') wheel.rotation.z=(st.steer||0)*7.5;
  else if (kind==='sport') wheel.rotation.z=-(st.steer||0)*4.2;
  else wheel.quaternion.setFromAxisAngle(cockpit.axis,(st.steer||0)*4.2);
  const {hand,elbow,matrix,rotation,scale}=driverPose;
  const s=DRIVER_SEATS[kind].scale;
  for (let i=0;i<2;i++) {
    hand.copy(grips[i]);
    for (let node=wheel;node && node!==parts.inner;node=node.parent) {
      node.updateMatrix(); hand.applyMatrix4(node.matrix);
    }
    elbow.copy(shoulders[i]).lerp(hand,.46);
    elbow.y-=.115*s;
    elbow.x+=(i===0?-.045:.045)*s;
    driverLimb(arms,i*2,shoulders[i],elbow,.052*s);
    driverLimb(arms,i*2+1,elbow,hand,.036*s);
    matrix.compose(hand,rotation,scale.set(.039*s,.049*s,.038*s));
    hands.setMatrixAt(i,matrix);
  }
  arms.instanceMatrix.needsUpdate=true;
  hands.instanceMatrix.needsUpdate=true;
}

// The exterior coach used a solid extruded body with a painted driver. Open
// real cabin glazing on the player coach while retaining its livery and trim.
function openCoachDriverWindows(body, windscreen, sideWindow) {
  body.material=body.material.clone();
  body.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vCoachPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoachPoint=position;');
    shader.fragmentShader='varying vec3 vCoachPoint;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      bool frontGlass=vCoachPoint.z>5.62 && abs(vCoachPoint.x)<1.13 && vCoachPoint.y>1.42 && vCoachPoint.y<2.88;
      bool sideGlass=vCoachPoint.x< -1.12 && vCoachPoint.z>4.07 && vCoachPoint.z<5.31 && vCoachPoint.y>1.91 && vCoachPoint.y<2.88;
      if(frontGlass || sideGlass) discard;`);
  };
  body.material.customProgramCacheKey=()=> 'player-coach-cabin-openings';
  const glass=(mesh,area)=>{
    const source=mesh.material.map;
    const canvas=document.createElement('canvas');
    canvas.width=source.image.width; canvas.height=source.image.height;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(source.image,0,0);
    ctx.clearRect(...area);
    ctx.fillStyle='rgba(32,51,65,.24)'; ctx.fillRect(...area);
    const texture=new THREE.CanvasTexture(canvas); texture.anisotropy=source.anisotropy; texture.encoding=source.encoding;
    mesh.material=mesh.material.clone(); mesh.material.map=texture;
    mesh.material.transparent=true; mesh.material.depthWrite=false;
  };
  glass(windscreen,[10,80,492,329]);
  const image=sideWindow.material.map.image;
  glass(sideWindow,[image.width*9.87/11.2,image.height*.158,image.width*1.24/11.2,image.height*.319]);
}

function tintSportDriverWindows(glasshouse) {
  const material=glasshouse.material.clone();
  material.transparent=true;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vSportPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSportPoint=position;');
    shader.fragmentShader='varying vec3 vSportPoint;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      bool windscreen=vSportPoint.z>.46 && abs(vSportPoint.x)<.66;
      bool sideWindow=abs(vSportPoint.x)>.67 && vSportPoint.z>-.60 && vSportPoint.z<.52 && vSportPoint.y<1.10;
      if ((windscreen || sideWindow) && vSportPoint.y>.84) diffuseColor.a*=.21;`);
  };
  material.customProgramCacheKey=()=> 'sport-driver-windows';
  glasshouse.material=material;
}
