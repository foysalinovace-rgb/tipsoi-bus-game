// Render buffers are dense. Simulation slots remain stable for traffic AI and collisions.
const trafficFrustum = new THREE.Frustum();
const trafficProjection = new THREE.Matrix4();
const trafficBounds = new THREE.Sphere();
const trafficViewPoint = new THREE.Vector3();
const renderTrafficStats = {active:0, submitted:0, distant:0, oldTriangles:0, submittedTriangles:0};

function rememberTrafficColor(mesh, slot, color) {
  const data = mesh.userData;
  if (!data.slotColors) data.slotColors = mesh.instanceColor.array.slice();
  color.toArray(data.slotColors, slot * 3);
}

function packTraffic(view, shadows, shadowFrustum) {
  view.updateMatrixWorld();
  trafficFrustum.setFromProjectionMatrix(trafficProjection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse));
  trafficViewPoint.setFromMatrixPosition(view.matrixWorld);
  const main = view === camera;
  const pixelsPerUnit = view.projectionMatrix.elements[5] * (main ? renderer.domElement.height : 270) / 2;
  let active = 0, submitted = 0, distant = 0, oldTriangles = 0, submittedTriangles = 0;
  for (const type of Object.values(TRAFFIC_DEFS)) {
    if (!type.ims) continue;
    type.drawCount = 0;
    if (type.lod?.mesh) type.lod.mesh.count = 0;
    for (const mesh of type.ims) {
      if (!mesh.userData.slotColors && mesh.instanceColor) mesh.userData.slotColors = mesh.instanceColor.array.slice();
      if (!mesh.userData.instanceReady) {
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        mesh.userData.instanceReady = true;
      }
    }
  }
  for (const vehicle of TR.list) {
    if (!vehicle.active) continue;
    active++;
    const type = vehicle.T;
    trafficBounds.center.set(vehicle.x, vehicle.y, vehicle.z);
    let useDistant = false;
    if (type.lod) {
      const distance = trafficViewPoint.distanceTo(trafficBounds.center);
      const cutoff = main && vehicle.distantDetail ? 42 : 34;
      // Switch only when the whole vehicle occupies a small screen area and
      // its measured vertex deviation is below a quarter pixel.
      useDistant = distance > 100 && distance > pixelsPerUnit * Math.max(type.len/cutoff,type.lod.error/.25);
      if (main) vehicle.distantDetail = useDistant;
    }
    if (!type.ims) {
      if (type.lod && vehicle.mesh?.visible) {
        vehicle.mesh.children[0].geometry = useDistant ? type.lod.far : type.lod.near;
        if (useDistant) distant++;
      }
      continue;
    }
    // Rounded-up vehicle bounds include mirrors, roofs and the full lean range.
    trafficBounds.radius = type.renderRadius ??= Math.hypot(type.len / 2 + 1, type.wid / 2 + 1, 5);
    // Retain off-camera casters during a shadow pass.
    if (!trafficFrustum.intersectsSphere(trafficBounds) && (!shadows || (shadowFrustum && !trafficShadowVisible(vehicle,shadowFrustum)))) continue;
    const farMesh = useDistant && type.lod.mesh;
    const index = farMesh ? farMesh.count++ : type.drawCount++;
    submitted++;
    _gbE.set(0, vehicle.yawVis ?? vehicle.yaw, vehicle.roll || 0);
    _q.setFromEuler(_gbE);
    _s.set(1, 1, 1);
    _m.compose(trafficBounds.center, _q, _s);
    if (farMesh) {
      distant++;
      writeTrafficInstance(farMesh,type.ims[0].userData.slotColors,index,vehicle.slot);
      continue;
    }
    for (const mesh of type.ims) writeTrafficInstance(mesh,mesh.userData.slotColors,index,vehicle.slot);
  }
  for (const type of Object.values(TRAFFIC_DEFS)) {
    if (!type.ims) continue;
    for (const mesh of type.ims) {
      mesh.count = type.drawCount;
      const triangles = uploadTrafficBatch(mesh);
      oldTriangles += triangles * type.n;
      submittedTriangles += triangles * mesh.count;
    }
    if (type.lod?.mesh) submittedTriangles += uploadTrafficBatch(type.lod.mesh) * type.lod.mesh.count;
  }
  if (main) Object.assign(renderTrafficStats, {active, submitted, distant, oldTriangles, submittedTriangles});
}

function writeTrafficInstance(mesh, colors, index, slot) {
  mesh.setMatrixAt(index, _m);
  if (!mesh.instanceColor) return;
  const from = slot * 3, to = index * 3;
  for (let channel = 0; channel < 3; channel++) mesh.instanceColor.array[to + channel] = colors[from + channel];
}

function uploadTrafficBatch(mesh) {
  const geometry = mesh.geometry;
  const triangles = (geometry.index?.count ?? geometry.attributes.position.count) / 3;
  if (!mesh.count) return triangles;
  mesh.instanceMatrix.updateRange.offset = 0;
  mesh.instanceMatrix.updateRange.count = mesh.count * 16;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) {
    mesh.instanceColor.updateRange.offset = 0;
    mesh.instanceColor.updateRange.count = mesh.count * 3;
    mesh.instanceColor.needsUpdate = true;
  }
  return triangles;
}

function renderGameView(view) {
  const main=view===camera;
  if (!main) renderer.shadowMap.needsUpdate=false;
  packTraffic(view, renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate, main ? vehicleShadows.frustum : null);
  const head=carParts.driver?.head;
  const visible=head?.visible;
  if (head && !main) head.visible=true;
  try { renderer.render(scene, view); }
  finally { if (head) head.visible=visible; }
}

function disposePreviousPlayer(previous) {
  if (!previous) return;
  const resources = {geometries:new Set(), materials:new Set(), textures:new Set()};
  const collect = (object, retain) => {
    if (object.geometry) retain(resources.geometries,object.geometry);
    if (!object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      retain(resources.materials,material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) retain(resources.textures,value);
      }
    }
  };
  previous.traverse(object=>collect(object,(set,value)=>set.add(value)));
  const keep = object=>collect(object,(set,value)=>set.delete(value));
  // Traffic and the next player model may use the same cached resources.
  scene.traverse(keep);
  BYD_CAR.template?.traverse(keep);
  for (const model of DRIVER_CACHE.values()) {
    keep(model.body); keep(model.head);
  }
  resources.geometries.delete(driverLimbGeometry);
  resources.geometries.delete(driverHandGeometry);
  resources.materials.delete(driverLimbMaterial);
  resources.materials.delete(driverHandMaterial);
  for (const target of MIR.rt || []) resources.textures.delete(target.texture);
  for (const entries of Object.values(resources)) for (const resource of entries) resource.dispose();
}

// The surrounding 160 m cells overlap heavily on normal driving transitions.
// Cache exact road queries only during scenery generation, with bounded memory.
const streamRoadCache = new Map();
const streamRoadStats = {hits:0, misses:0};
let buildingStream = false;
function nearestRoad(x, z, radius = 1) {
  if (!buildingStream) return nearestRoadExact(x, z, radius);
  const key = `${x},${z},${radius}`;
  const cached = streamRoadCache.get(key);
  if (cached) {
    streamRoadStats.hits++;
    return {...cached};
  }
  streamRoadStats.misses++;
  const result = nearestRoadExact(x, z, radius);
  if (streamRoadCache.size >= 24000) {
    let remaining = 2000;
    for (const oldest of streamRoadCache.keys()) {
      streamRoadCache.delete(oldest);
      if (--remaining === 0) break;
    }
  }
  streamRoadCache.set(key, {...result});
  return result;
}

const devPerfEnabled = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) && new URLSearchParams(location.search).has('perf');
let performancePanel;
function updatePerformancePanel(metrics) {
  if (!devPerfEnabled) return;
  const canvas = document.getElementById('gl');
  const designs = Object.values(JSON.parse(canvas.dataset.trafficDesigns || '{}'));
  const navigation = performance.getEntriesByType('navigation')[0];
  const assets = `${designs.filter(asset => asset.loaded).length}/${Object.keys(TRAFFIC_DESIGNS).length} traffic models, BYD ${canvas.dataset.bydModel || 'on demand'}`;
  const megabytes = bytes => `${(bytes / 1048576).toFixed(1)} MiB`;
  const memory = performance.memory ? megabytes(performance.memory.usedJSHeapSize) : 'Unavailable';
  const detail = {
    ...metrics, ...renderTrafficStats,
    geometries:renderer.info.memory.geometries, textures:renderer.info.memory.textures,
    programs:renderer.info.programs.length, heapBytes:performance.memory?.usedJSHeapSize ?? null,
    assetStatus:assets, lodStatus:canvas.dataset.trafficLods || 'waiting', streamHits:streamRoadStats.hits, streamMisses:streamRoadStats.misses,
    streamEntries:streamRoadCache.size, readyMs:GAME_PERF.readyMs ?? null,
    pageBytes:navigation?.transferSize ?? null
  };
  canvas.dataset.devPerformance = JSON.stringify(detail);
  if (!performancePanel) {
    performancePanel = document.createElement('pre');
    performancePanel.id = 'gamePerformance';
    performancePanel.setAttribute('aria-label','Game performance');
    document.body.append(performancePanel);
  }
  performancePanel.textContent = [
    `FPS ${metrics.currentFPS ?? '—'}  |  Average ${metrics.fps ?? '—'}`,
    `Frame ${metrics.frameP50} ms median / ${metrics.frameP95} ms p95`,
    `CPU ${metrics.cpuP50} ms median  |  Stream ${metrics.populateLast} ms`,
    `Draws ${metrics.draws}  |  Triangles ${metrics.triangles.toLocaleString()}`,
    `Traffic ${detail.active} active / ${detail.submitted} instanced / ${detail.distant} distant LOD`,
    `3D assets ${assets}`,
    `Distant detail ${detail.lodStatus}`,
    `GPU resources ${detail.geometries} meshes / ${detail.textures} textures / ${detail.programs} programs`,
    `JS heap ${memory}  |  Road cache ${detail.streamEntries} entries`
  ].join('\n');
}
