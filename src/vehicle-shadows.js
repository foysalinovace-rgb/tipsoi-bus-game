const vehicleShadows = {
  axis: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(),
  vertical: new THREE.Vector3(0, 1, 0), bounds: new THREE.Sphere(),
  probe: new THREE.OrthographicCamera(), matrix: new THREE.Matrix4(), frustum: new THREE.Frustum(), casters: [],
  player: new Float64Array(7), stamps: new WeakMap(), generation: 0, trafficCount: 0,
  lastAxis: new THREE.Vector3(), lastTarget: new THREE.Vector3(), targetDelta: new THREE.Vector3()
};

// Snap only the two axes perpendicular to the sun. The direction, reach and
// resolution of the original 2048 px PCF shadow remain intact.
function snapShadowOrigin(light, scratch = vehicleShadows) {
  const {axis,right,up,vertical} = scratch;
  const target = light.target.position;
  const camera = light.shadow.camera;
  axis.subVectors(light.position,target).normalize();
  right.crossVectors(vertical,axis);
  if (right.lengthSq() < 1e-8) right.set(1,0,0);
  else right.normalize();
  up.crossVectors(axis,right).normalize();
  const dx = (camera.right-camera.left)/light.shadow.mapSize.x;
  const dy = (camera.top-camera.bottom)/light.shadow.mapSize.y;
  const x = right.dot(target), y = up.dot(target);
  const shiftX = Math.round(x/dx)*dx-x, shiftY = Math.round(y/dy)*dy-y;
  target.addScaledVector(right,shiftX).addScaledVector(up,shiftY);
  light.position.addScaledVector(right,shiftX).addScaledVector(up,shiftY);
}

function casterMoved(pose, x, y, z, yaw, lean, radius, tolerance) {
  if (!pose) return true;
  const dx=x-pose[0], dy=y-pose[1], dz=z-pose[2];
  const delta=yaw-pose[3];
  return dx*dx+dy*dy+dz*dz >= tolerance*tolerance ||
    (Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))+Math.abs(lean-pose[4]))*radius >= tolerance;
}

function trafficShadowVisible(vehicle, frustum) {
  const bounds = vehicleShadows.bounds;
  bounds.center.set(vehicle.x,vehicle.y+1.5,vehicle.z);
  bounds.radius = vehicle.T.renderRadius ??= Math.hypot(vehicle.T.len/2+1,vehicle.T.wid/2+1,5);
  return frustum.intersectsSphere(bounds);
}

function updateVehicleShadowMap(now) {
  if (!renderer.shadowMap.enabled || !sun.castShadow) return false;
  const state=vehicleShadows;
  snapShadowOrigin(sun);
  // Never mutate the matrix of a cached shadow texture. Use a separate camera
  // to find casters and let Three update its matrix only when it draws the map.
  state.probe.projectionMatrix.copy(sun.shadow.camera.projectionMatrix);
  state.probe.position.copy(sun.position); state.probe.lookAt(sun.target.position); state.probe.updateMatrixWorld();
  const frustum=state.frustum.setFromProjectionMatrix(state.matrix.multiplyMatrices(state.probe.projectionMatrix,state.probe.matrixWorldInverse));
  const tolerance=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x*.24;
  const body=carParts.body;
  const heading=st.h, pitch=(st.pitch||0)+(body?.rotation.x||0), roll=(st.roll||0)+(body?.rotation.z||0);
  const y=st.y+(body?.position.y||0);
  const radius=VEHICLES[vehKey].len*.5, inside=cockpitActive();
  const targetDelta=state.targetDelta.subVectors(sun.target.position,state.lastTarget);
  const movedFrustum=FC.on && Math.max(Math.abs(targetDelta.dot(state.right)),Math.abs(targetDelta.dot(state.up)))>=tolerance;
  const movedPlayer=car.visible && (casterMoved(state.player,st.x,y,st.z,heading,roll,radius,tolerance) ||
    Math.abs(state.player[5]-pitch)*radius>=tolerance || Math.abs(state.player[6]-(st.steer||0))*.55>=tolerance);
  // Keep the existing cadence for other moving scenery, and render a new
  // map immediately when vehicle motion or a camera cut makes it stale.
  let dirty=(!paused || attract) && now-GAME_PERF.lastShadow>=50;
  dirty ||= GAME_PERF.lastShadow===-Infinity || state.car!==car || state.visible!==car.visible ||
    state.inside!==inside || state.freeCam!==FC.on || movedFrustum || movedPlayer ||
    state.axis.distanceToSquared(state.lastAxis)>1e-6;
  const casters=state.casters;
  casters.length=0;
  for (const vehicle of TR.list) {
    if (!vehicle.active || !trafficShadowVisible(vehicle,frustum)) continue;
    casters.push(vehicle);
    if (dirty) continue;
    const old=state.stamps.get(vehicle);
    dirty=!old || old[5]!==state.generation || casterMoved(old,vehicle.x,vehicle.y,vehicle.z,vehicle.yawVis??vehicle.yaw,vehicle.roll||0,vehicle.T.len*.5,tolerance);
  }
  if (!dirty && casters.length===state.trafficCount) return false;
  state.player[0]=st.x; state.player[1]=y; state.player[2]=st.z; state.player[3]=heading;
  state.player[4]=roll; state.player[5]=pitch; state.player[6]=st.steer||0;
  state.car=car; state.visible=car.visible; state.trafficCount=casters.length; state.generation++;
  state.inside=inside; state.freeCam=FC.on;
  state.lastTarget.copy(sun.target.position); state.lastAxis.copy(state.axis);
  for (const vehicle of casters) {
    let stamp=state.stamps.get(vehicle);
    if (!stamp) {stamp=new Float64Array(6);state.stamps.set(vehicle,stamp);}
    stamp[0]=vehicle.x; stamp[1]=vehicle.y; stamp[2]=vehicle.z;
    stamp[3]=vehicle.yawVis??vehicle.yaw; stamp[4]=vehicle.roll||0; stamp[5]=state.generation;
  }
  GAME_PERF.lastShadow=now;
  return true;
}
