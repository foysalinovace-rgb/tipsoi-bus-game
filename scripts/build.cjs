const fs = require('fs');
let html = fs.readFileSync('src/reference.html', 'utf8');
html = html.replaceAll('build version 2026.1.02', 'build version 2026.11.1 · Development By FA Polok');
html = html.replace(/<img id="ldLogo"[^>]*>/, '<img id="ldLogo" src="assets/tipsoi-white.png" alt="Tipsoi Driver">');
html = html.replaceAll('Ostad Driver', 'Tipsoi Driver').replaceAll('BLUE LINE', 'TIPSOI').replaceAll('Blue Line', 'Tipsoi Express').replaceAll('ব্লু লাইন কোচ', 'টিপসই এক্সপ্রেস');
html = html.replaceAll('ostad.', 'tipsoi.').replaceAll('OSTAD_CONFIG', 'TIPSOI_CONFIG').replaceAll('OSTAD_LD', 'TIPSOI_LD');
html = html.replace('"api":"/api"', '"api":""');
html = html.replaceAll('teleport(dhaka.x + 900, dhaka.z + 1400, [ctg.x, ctg.z])', 'startOnMymensinghHighway()');
html = html.replace('vendor/three-r128.min.js', 'assets/three.min.js').replace('fonts/fonts.css', 'assets/fonts.css');
html = html.replace('<link rel="icon" href="favicon.png">', '<link rel="icon" href="assets/tipsoi-white.png">').replace('content="og.png"', 'content="assets/fastface-8.png"');
html = html.replaceAll('https://www.facebook.com/ostaddriver/', 'https://www.facebook.com/tipsoibangladesh/');
html = html.replaceAll('href="help.html#lag"', 'href="help.html"');
html = html.replace('renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))', 'renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))');
html = html.replace('buildScene(tex); buildCar(); buildLabels();', 'buildScene(tex); applyTipsoiQuality(); buildCar(); buildLabels();');
html = html.replace("let on = true; try { on = localStorage.getItem('tipsoi.mirrors') !== '0';", "let on = false; try { on = localStorage.getItem('tipsoi.mirrors') === '1';");
html = html.replace("traffic: 10, vol: 8", "traffic: 1, vol: 8");
const savedOptionsLoad = "try { Object.assign(OPTS, JSON.parse(localStorage.getItem('tipsoi.opts') || '{}')); } catch (_) { }";
html = html.replace(savedOptionsLoad, savedOptionsLoad + "\ntry { if (localStorage.getItem('tipsoi.lowTrafficDefault.v1') !== '1') { OPTS.traffic = 1; localStorage.setItem('tipsoi.lowTrafficDefault.v1', '1'); } } catch (_) { OPTS.traffic = 1; }");
html = html.replace(/<div class="set"><label for="optTraffic">[\s\S]*?<\/small><\/div>/, '<div class="set"><label for="optTraffic">Traffic <output id="optTrafficV">High</output></label><select id="optTraffic"><option value="5">High — বর্তমান গাড়ির পরিমাণ</option><option value="2">Medium — কম গাড়ি</option><option value="1">Low — খুব কম গাড়ি</option></select></div>');
html = html.replace('GAME_CONFIG.trafficDensity = OPTS.traffic / 10;', 'OPTS.traffic = trafficPresetValue(OPTS.traffic); GAME_CONFIG.trafficDensity = OPTS.traffic / 10; syncTrafficPreset();');
html = html.replace("$('optTrafficV').textContent = OPTS.traffic", "$('optTrafficV').textContent = trafficPresetLabel(OPTS.traffic)");
html = html.replace("[['optTraffic', 'traffic'], ['optVol', 'vol']", "[['optVol', 'vol']");
html = html.replace('TR.list.forEach(v => trySpawn(v, true));', 'TR.list.forEach(v => { if (hash2(v.seed, 991) < GAME_CONFIG.trafficDensity) trySpawn(v, true); });');
html = html.replaceAll("'#1554b8'", "'#1678b9'").replaceAll("'#1f5fbf'", "'#1678b9'");
html = html.replace("g.fillText('TIPSOI', U(6.0), V(.95));", "g.fillText('TIPSOI', U(6.0), V(.95)); if (TIPSOI_ASSETS[0]) g.drawImage(TIPSOI_ASSETS[0], U(4.4)-70, V(.85)-26, 52, 72);");
// A third of bazaar signs become actual product advertisements.
html = html.replace("const TEA_SIGNS =", "SHOP_SIGNS.forEach((s,i)=>{ if(i%3===0) SHOP_SIGNS[i]=[['টিপসই FastFace 8','AI Face Recognition'],['টিপসই 5 Pro FP','Face + Fingerprint'],['টিপসই Go Lite','Portable Attendance']][(i/3)%3|0]; });\nconst TEA_SIGNS =");
html = html.replace("g.fillStyle = S.fg; fitText(g, main, 228, 46);", "if(k%3===0 && TIPSOI_ASSETS[(k/3)%3|0]) { g.fillStyle='#e7f5ff';g.fillRect(x,y,256,128);g.drawImage(TIPSOI_ASSETS[(k/3)%3|0],x+8,y+10,90,108);g.fillStyle='#086ca9';g.font='800 25px sans-serif';g.fillText('tipsoi',x+174,y+34);g.font='600 16px sans-serif';g.fillText(['FastFace 8','5 Pro FP','Go Lite'][(k/3)%3|0],x+174,y+65);g.font='600 14px sans-serif';g.fillText('tipsoi.pro',x+174,y+94);return; }\n    g.fillStyle = S.fg; fitText(g, main, 228, 46);");
html = html.replace('async function boot(', 'async function boot('); // Preserve the original boot signature.
html = html.replace("await msg(12,", "await loadTipsoiAssets();\n  await msg(12,");
html = html.replace('buildLabels();\n', 'buildLabels(); buildTipsoiBoards();\n');
html = html.replace('updateLamps();\n', 'updateLamps(); updateTipsoiBoards(dt);\n');
html = html.replace('<div id="ctrls">', '<div id="ctrls"><button id="bProducts" title="Tipsoi products (P)"><span class="lbl">Devices</span><kbd>P</kbd></button><button id="bQuality" title="Change graphics quality"><span class="lbl" id="qualityLbl">High graphics</span></button>');
html = html.replace('<div id="ctrls">', '<div id="gameActions"><button id="restartGame" type="button" title="Return to the starting point">↻ Restart</button><button id="gameMenuToggle" type="button" aria-haspopup="dialog" aria-controls="gameMenu" aria-expanded="false">☰ <span>মেনু</span></button></div><div id="ctrls">');
html = html.replace('স্টিয়ারিং এখন আপনার হাতে', 'টিপসই-এর সাথে বাংলাদেশ ঘুরুন');
html = html.replace('<img id="logo" alt="Tipsoi Driver">', '<div class="edition-label">THE OPEN ROAD COLLECTION / 01</div><img id="logo" alt="Tipsoi Driver"><div class="driver-word">DRIVER<span>এক দেশ। অসংখ্য পথ।</span></div>');
html = html.replace('স্টিয়ারিং এখন আপনার হাতে', 'আপনার যাত্রা, আপনার নিয়ম।');
html = html.replace('<div id="counterHead">টিকিট কাউন্টার<span>Pick your ride</span></div>', '<div id="counterHead"><span>01 / YOUR GARAGE</span>যাত্রার সঙ্গী বেছে নিন</div>');
html = html.replace('<div id="goRow">', '<div class="graphics-row"><label for="graphicsQuality">Graphics quality</label><select id="graphicsQuality"><option value="high">High · shadows + sharp detail</option><option value="balanced">Balanced · smoother performance</option></select></div><div id="goRow">');
html = html.replace(/<nav id="signBar"[\s\S]*?<\/nav>/, '<nav id="signBar" aria-label="Game menu"><span>TIPSOI DRIVER <i>Explore Bangladesh</i></span><button type="button" id="howBtn">কীভাবে খেলবেন <small>↗</small></button></nav>');
const brandingJS = fs.readFileSync('src/branding.js', 'utf8');
const sceneryJS = fs.readFileSync('src/scenery.js', 'utf8');
const ruralJS = fs.readFileSync('src/rural.js', 'utf8');
const dhakaJS = fs.readFileSync('src/dhaka.js', 'utf8').replace('__DHAKA_LAYOUT__', fs.readFileSync('src/dhaka-layout.json','utf8').trim());
const roadsideJS = fs.readFileSync('src/roadside.js','utf8');
const marketsJS = fs.readFileSync('src/markets.js','utf8');
const metroJS = fs.readFileSync('src/metro.js','utf8');
const auditJS = fs.readFileSync('src/audit.js','utf8');
const runtimeJS = fs.readFileSync('src/runtime.js','utf8');
const performanceJS = fs.readFileSync('src/performance.js','utf8');
const vehicleShadowsJS = fs.readFileSync('src/vehicle-shadows.js','utf8');
const playerDriverJS = fs.readFileSync('src/player-driver.js','utf8');
const trafficDesignJS = fs.readFileSync('src/traffic-designs.js','utf8');
const bydCarJS = fs.readFileSync('src/byd-car.js','utf8');
html = html.replace('const BD_RINGS =', bydCarJS+'\nconst BD_RINGS =');
html = html.replace('<script src="assets/three.min.js"></script>', '<script src="assets/three.min.js"></script>\n<script src="assets/traffic/GLTFLoader.js"></script>');
html = html.replace('const BD_RINGS =', trafficDesignJS+'\nconst BD_RINGS =');
html = html.replace("signAtlas();   // shop and station signs", "signAtlas(); await loadTrafficDesigns(); configureBydCar();   // shop and station signs");
html = html.replace('const BD_RINGS =', [brandingJS, sceneryJS, ruralJS, dhakaJS, roadsideJS, marketsJS, metroJS, auditJS, performanceJS, vehicleShadowsJS, playerDriverJS, runtimeJS, 'const BD_RINGS ='].join('\n'));
html = html.replace('buildScene(tex); applyTipsoiQuality();', 'buildScene(tex); upgradeTipsoiScenery(); applyTipsoiQuality();');
html = html.replace('const trunkG = new THREE.CylinderGeometry(.16, .26, 1, 6); trunkG.translate(0, .5, 0);', 'const trunkG = tipsoiTrunkGeometry();');
html = html.replace("trunkG, new THREE.MeshLambertMaterial({ color: '#ffffff' })", 'trunkG, tipsoiBarkMaterial()');
html = html.replace("new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' })", 'tipsoiCanopyGeometry(), tipsoiLeafMaterial()');
html = html.replace("mergeGeoms(fronds), new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide })", 'tipsoiPalmGeometry(), tipsoiPalmMaterial()');
html = html.replace("bldIM = new THREE.InstancedMesh(bg, new THREE.MeshLambertMaterial({ color: '#ffffff' }), MAX_BLD);", 'bg.groups.forEach(g => { g.materialIndex = g.materialIndex === 2 || g.materialIndex === 3 ? 1 : 0; }); bldIM = new THREE.InstancedMesh(bg, tipsoiBuildingMaterial(), MAX_BLD);');
html = html.replace(/const BLD_COLS = \[[^\]]+\];/, "const BLD_COLS = ['#ddd8ce','#c8c7bd','#c9bfb3','#c1cdcd','#b6bdb0','#d4cbb8','#b5b0aa','#c4c1bb'];");
html = html.replace('function plant(sp, x, z, rnd, y) {', 'function plant(sp, x, z, rnd, y) { if (tipsoiBillboardClearance(x, z, 22)) return;');
html = html.replace('function putTrunkLean(x, y, z, dx, dz, lean, sx, h, col) {', 'function putTrunkLean(x, y, z, dx, dz, lean, sx, h, col) { if (tipsoiBillboardClearance(x, z, 22)) return false;');
html = html.replace('function putTrunk(x, y, z, sx, h, col) {', 'function putTrunk(x, y, z, sx, h, col) { if (tipsoiBillboardClearance(x, z, 22)) return false;');
html = html.replace('function putCanopy(x, y, z, sx, sy, sz, rot, hh, ss, ll) {', 'function putCanopy(x, y, z, sx, sy, sz, rot, hh, ss, ll) { if (tipsoiBillboardClearance(x, z, 22)) return;');
html = html.replace('const bAng = Math.round(hash3(i, j, k + 401)', 'if (tipsoiBillboardClearance(x, z, Math.hypot(w, d) / 2 + 22)) continue; const bAng = Math.round(hash3(i, j, k + 401)');
const sceneryUpload = '[trunkIM, roundIM, palmIM, bldIM, banIM, bamIM, poleIM, wireIM, hutIM, bolIM, grassIM].forEach(o => { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; });';
html = html.replace(sceneryUpload, sceneryUpload + '\n  syncTipsoiArchitecture();');
html = html.replace('upgradeTipsoiScenery(); applyTipsoiQuality();', 'upgradeTipsoiScenery(); upgradeTipsoiRural(); applyTipsoiQuality();');
html = html.replace(/    \/\/ city buildings\n[\s\S]*?    \/\/ village clumps:/, '    // Buildings and approaches are planned before vegetation.\n    // village clumps:');
html = html.replace(/    if \(sun_ < \.3 && hill < \.5 && city < \.3\) \{[\s\S]*?\n    \}\n    \/\/ a village at/, '    // Rural homes are included in the access-road plan.\n    // a village at');
html = html.replace(/  function okLand[^\n]+\n/, match => match + '  planTipsoiBuildings(cx, cz, okLand);\n');
html = html.replace('  syncTipsoiArchitecture();', '  syncTipsoiArchitecture(); buildTipsoiAccessGeometry(); rebuildTipsoiFarms();');
html = html.replaceAll('if (tipsoiBillboardClearance(x, z, 22))', 'if (tipsoiBillboardClearance(x, z, 22) || ruralVegetationBlocked(x, z, 10))');
html = html.replace("          putInst(bolIM, 'nbol'", "          if (accessRoadAt(bx, bz, 1)) continue;\n          putInst(bolIM, 'nbol'");
html = html.replace("        putInst(poleIM, 'npole'", "        if (accessRoadAt(ax, az, 1) || accessRoadAt(bx_, bz_, 1)) continue;\n        putInst(poleIM, 'npole'");
html = html.replace('return Math.max(surfaceY0(x, z, n), apronY(x, z));', 'const access = accessRoadAt(x, z); return Math.max(surfaceY0(x, z, n), apronY(x, z), access ? access.y : -Infinity);');
html = html.replace('const onRoad = nr.d < nr.hw + 1.5 || !!ra0;', 'const access = accessRoadAt(st.x, st.z); const onRoad = nr.d < nr.hw + 1.5 || !!ra0 || !!access;');
html = html.replace('const mud = !ra0 && onRoad && RD[nr.ri].narrow;', 'const mud = !access && !ra0 && onRoad && nr.ri >= 0 && RD[nr.ri].narrow;');
html = html.replace('st.road = onRoad && nr.d < nr.hw + 1.5 ? RD[nr.ri] : null;', 'st.road = onRoad && nr.d < nr.hw + 1.5 ? RD[nr.ri] : access ? access.road : null;');
html = html.replace('updateLamps(); updateTipsoiBoards(dt);', 'updateLamps(); updateTipsoiBoards(dt); updateTipsoiFarming(!paused || attract ? dt : 0);');
// Confine the reference city layout and its scenery to Dhaka. National routes
// and the existing vehicle roster stay in place; new city roads add no actors.
function dhakaPatch(from,to){if(!html.includes(from))throw new Error('Missing Dhaka build hook: '+from.slice(0,85));html=html.replace(from,to);}
dhakaPatch('function nearestRoad(x, z, rad = 1) {', 'function nearestRoadExact(x, z, rad = 1) {');
dhakaPatch('  let best = { d: 1e9, ri: -1, s: 0, t: 0, y: 0, hw: ROAD_W / 2 };', '  const best = { d: 1e9, ri: -1, s: 0, t: 0, y: 0, hw: ROAD_W / 2 };\n  let bestSquared = 1e18;');
dhakaPatch(`      const px = ax + vx * t, pz = az + vz * t, d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { d, ri: b[q], s, t, y: r.ys[s] + (r.ys[s + 1] - r.ys[s]) * t, hw: r.hw };`, `      const dx = x - (ax + vx * t), dz = z - (az + vz * t), distanceSquared = dx * dx + dz * dz;
      if (distanceSquared < bestSquared) {
        bestSquared = distanceSquared;
        best.ri = b[q]; best.s = s; best.t = t;
        best.y = r.ys[s] + (r.ys[s + 1] - r.ys[s]) * t; best.hw = r.hw;
      }`);
dhakaPatch('  return best;\n}\n\n// ---------- build step 1:', '  best.d = Math.sqrt(bestSquared);\n  return best;\n}\n\n// ---------- build step 1:');
dhakaPatch("if (im.userData.role === 'body') im.setColorAt(v.slot, _c.set(c1)); if (im.userData.role === 'accent') im.setColorAt(v.slot, _c.set(c2)); if (im.instanceColor) im.instanceColor.needsUpdate = true;", "if (im.userData.role === 'body') rememberTrafficColor(im, v.slot, _c.set(c1)); if (im.userData.role === 'accent') rememberTrafficColor(im, v.slot, _c.set(c2));");
dhakaPatch('if (!v.active) { if (v.T.ims) { _m.makeScale(0, 0, 0); v.T.ims.forEach(im => im.setMatrixAt(v.slot, _m)); } continue; }', 'if (!v.active) continue;');
dhakaPatch(`    _gbE.set(0, v.yawVis, v.roll); _q.setFromEuler(_gbE); _p.set(v.x, v.y, v.z); _s.set(1, 1, 1); _m.compose(_p, _q, _s);
    v.T.ims.forEach(im => im.setMatrixAt(v.slot, _m));
  }
  Object.values(TRAFFIC_DEFS).forEach(T => T.ims && T.ims.forEach(im => im.instanceMatrix.needsUpdate = true));`, '  }');
html = html.replaceAll('renderer.render(scene, cam);','renderGameView(cam);');
dhakaPatch('  renderMirrors();\n  renderer.render(scene, camera);', '  renderGameView(camera);\n  captureMainRender();\n  renderMirrors();');
dhakaPatch('sun.shadow.bias = -0.0006;', 'sh.updateProjectionMatrix(); sun.shadow.bias = -.00022; sun.shadow.normalBias = .025;');
dhakaPatch('  attachSuspension();\n  CK.parts', '  attachSuspension();\n  installPlayerDriver(carParts);\n  CK.parts');
dhakaPatch('  updateCockpit(dt || .016);', '  updateCockpit(dt || .016);\n  posePlayerDriver(carParts, cockpitActive());');
dhakaPatch('  add(A.body, M.body);\n  const sideG', '  const coachBody = add(A.body, M.body);\n  const sideG');
dhakaPatch('ws.rotation.x = -Math.atan2(.3, 1.8);','ws.rotation.x = -Math.atan2(.3, 1.8);\n  if (parts) openCoachDriverWindows(coachBody, ws, r);');
dhakaPatch("  if (parts) parts.crackGlass = ['front', 'rear', 'left', 'right'].map(z => [gh, z, 'closed']);",
  "  if (parts) { tintSportDriverWindows(gh); parts.crackGlass = ['front', 'rear', 'left', 'right'].map(z => [gh, z, 'closed']); }");
dhakaPatch('new THREE.Mesh(A.wheelG, M.black); piv.add(w);', 'new THREE.Mesh(A.wheelG, M.black); w.castShadow = !!parts; piv.add(w);');
dhakaPatch('  rb(.48, .11, .4, .045, seatM, 0, .9, -.12); rb(.48, .44, .09, .04, seatM, 0, 1.13, -.33, -.15);',
  '  P.seat = new THREE.Group(); root.add(P.seat);\n  rb(.48, .11, .4, .045, seatM, 0, .9, -.12, 0, 0, 0, P.seat);\n  rb(.48, .44, .09, .04, seatM, 0, 1.13, -.33, -.15, 0, 0, P.seat);');
dhakaPatch('  { const seatM = new THREE.MeshPhongMaterial({ color: \'#2b2e33\'',
  '  { const root = P.seat = new THREE.Group(); P.root.add(root);\n    const seatM = new THREE.MeshPhongMaterial({ color: \'#2b2e33\'');
dhakaPatch('window.__ready = true;', 'GAME_PERF.readyMs = Math.round(performance.now()); window.__ready = true; void loadTrafficLods();');
dhakaPatch("pickVeh = b.dataset.veh; document.querySelectorAll", "pickVeh = b.dataset.veh; if (pickVeh === 'car') void ensureBydCar(); document.querySelectorAll");
dhakaPatch("$('go').onclick = () => {", "$('go').onclick = async () => {");
dhakaPatch("  if (!started) {\n    recSession();", `  if (!started) {
    const selected = pickVeh;
    if (selected === 'car' && !BYD_CAR.template) {
      const button = $('go'); button.disabled = true;
      setGo('গাড়ি লোড হচ্ছে…', 'Loading Shemul vai BYD');
      const ready = await ensureBydCar();
      button.disabled = false; setGo('রাস্তায় নামুন', 'Start driving');
      if (!ready || selected !== pickVeh) return;
    }
    recSession();`);
dhakaPatch("if (saved && isFinite(saved.x)) { vehKey = saved.veh || 'car'; buildCar();", "if (saved && isFinite(saved.x)) { vehKey = saved.veh || 'car'; if (vehKey === 'car') await ensureBydCar(); buildCar();");
dhakaPatch("function swapVehicle() { vehKey = VEH_ORDER[(VEH_ORDER.indexOf(vehKey) + 1) % VEH_ORDER.length]; buildCar(); toast(VEHICLES[vehKey].toast); }", `let swappingVehicle = false;
async function swapVehicle() {
  if (swappingVehicle) return;
  const next = VEH_ORDER[(VEH_ORDER.indexOf(vehKey) + 1) % VEH_ORDER.length];
  if (next === 'car' && !BYD_CAR.template) {
    swappingVehicle = true;
    toast('Loading Shemul vai BYD…');
    const ready = await ensureBydCar();
    swappingVehicle = false;
    if (!ready) return;
  }
  vehKey = next; buildCar(); toast(VEHICLES[vehKey].toast);
}`);
dhakaPatch('renderer.compile(scene, camera); tmp.forEach(o => scene.remove(o));', `try {
      if (!renderer.getContext().isContextLost()) renderer.compile(scene, camera);
    } catch (error) {
      if (!renderer.getContext().isContextLost()) throw error;
    } finally {
      tmp.forEach(o => scene.remove(o)); g.dispose();
    }`);
dhakaPatch('siteT = .25; const f = focusPoint(); let built = 0;', 'siteT = .25; const f = focusPoint(); let nearest = null, nearestDistance = 1700;');
dhakaPatch("if (!s.built && d < 1700 && built < 1) { if (s.kind === 'bazaar') startBazaar(s); else if (s.kind === 'workshop') buildWorkshop(s); else buildStation(s); built++; }", 'if (!s.built && d < nearestDistance) { nearest = s; nearestDistance = d; }');
dhakaPatch('  }\n  // refuelling: stop on a station apron', `    if (nearest) {
      if (nearest.kind === 'bazaar') startBazaar(nearest);
      else if (nearest.kind === 'workshop') buildWorkshop(nearest);
      else buildStation(nearest);
    }
  }
  // refuelling: stop on a station apron`);
// Replace only the drivable car; NPC traffic keeps its existing models.
dhakaPatch('Math.min(Math.abs(s), 6 * dt);', 'Math.min(Math.abs(s), (V.handbrake ?? 6) * dt);');
dhakaPatch('  if (car) scene.remove(car);', `  const previousCar = car;
  if (previousCar?.userData.byd) BYD_MEDIA.audio?.pause();
  if (previousCar) scene.remove(previousCar);`);
dhakaPatch("  document.getElementById('vehLbl').textContent = VEHICLES[vehKey].label;", "  disposePreviousPlayer(previousCar);\n  document.getElementById('vehLbl').textContent = VEHICLES[vehKey].label;");
dhakaPatch('  carParts.dentable = [];\n  (carParts.inner', '  carParts.dentable = [];\n  if (carParts.byd) return;\n  (carParts.inner');
dhakaPatch('  if (!carParts.dentable) return;\n  car.position', '  if (!carParts.dentable) return;\n  if (carParts.byd) prepareBydDent(carParts);\n  car.position');
dhakaPatch('    car.add(makeBagh(carParts));\n    carParts.cockpit = makeSportCockpit(); car.add(carParts.cockpit.root);',"    car.add(BYD_CAR.template ? makeBydCar(carParts) : makeBagh(carParts));\n    if(!carParts.cockpit)carParts.cockpit = makeSportCockpit(); car.add(carParts.cockpit.root);");
dhakaPatch('  if (!inside) return;\n  if (C.kind', "  if (C.kind === 'byd') { if (C.speed) updateBydCockpit(C); return; }\n  if (!inside) return;\n  if (C.kind");
dhakaPatch("  if (vehKey !== 'car') return;\n  const parent = carParts.inner || car;", "  if (vehKey !== 'car' || carParts.byd) return;\n  const parent = carParts.inner || car;");
dhakaPatch("const cpit = cockpitActive(); if ($('speedo')", "const cpit = cockpitActive() && (!carParts.byd || !!carParts.cockpit.speed); if ($('speedo')");
dhakaPatch('if (!L.drag) { L.idle', 'if (!L.drag && !carParts.byd) { L.idle');
dhakaPatch('const orbit = !FC.on && !cockpitActive() && st.cam < 2 && (e.button === 2 || e.pointerType', 'const orbit = !FC.on && !cockpitActive() && st.cam < 2 && (e.button === 2 || (carParts.byd && e.button === 0) || e.pointerType');
dhakaPatch('id: e.pointerId, orbit };', 'id: e.pointerId, orbit, startX: e.clientX, startY: e.clientY, moved: false };');
dhakaPatch('    if (drag.orbit) { ORB.yaw', '    if (Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5) drag.moved=true;\n    if (drag.orbit) { ORB.yaw');
dhakaPatch('else { CK.look.yaw = Math.max(-2.6', 'else if (carParts.byd) { CK.look.yaw = Math.atan2(Math.sin(CK.look.yaw-dx*.007),Math.cos(CK.look.yaw-dx*.007)); CK.look.pitch = Math.max(-1.1,Math.min(.85,CK.look.pitch-dy*.005)); }\n    else { CK.look.yaw = Math.max(-2.6');
dhakaPatch("cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);", "cv.addEventListener('pointerup', e=>{ if(drag && e.pointerId===drag.id && !drag.moved && e.button===0) clickBydPlayer(e); end(); }); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture',end);");
dhakaPatch('if (!ORB.drag) { ORB.idle', 'if (!ORB.drag && !carParts.byd) { ORB.idle');
html = html.replaceAll('বাঘ','Shemul vai BYD').replaceAll('Bagh hypercar','BYD Seal 5 DM-i').replaceAll('the Bagh','Shemul vai BYD');
html = html.replace("label: 'Bagh'", "label: 'Shemul vai BYD'").replace("toast: 'Bagh · 740 hp · 0–100 km/h 2.8 s · 355 km/h'", "toast: 'Shemul vai BYD · BYD Seal 5 DM-i'");
dhakaPatch('function populate(cx, cz, force) {','function populateWorld(cx, cz, force) {');
dhakaPatch('function frame(now) {\n  requestAnimationFrame(frame);', 'function frame(now) {\n  requestAnimationFrame(frame); runtimeFrameStart(now);');
dhakaPatch('  renderer.shadowMap.needsUpdate = true;', '  renderer.shadowMap.needsUpdate = updateVehicleShadowMap(now);');
dhakaPatch("  const w = 2 * Math.PI * P.f, wp = 2 * Math.PI * P.fP;\n", '');
dhakaPatch("  SUS.rv += (w * w * (tRoll - SUS.roll) - 2 * P.zeta * w * SUS.rv) * dt; SUS.roll += SUS.rv * dt;\n  SUS.pv += (wp * wp * (tPitch - SUS.pitch) - 2 * P.zetaP * wp * SUS.pv) * dt; SUS.pitch += SUS.pv * dt;\n", '');
dhakaPatch("  SUS.hv += (Math.random() - .5) * rough * dt * 9 - (w * w * SUS.heave + 2 * P.zeta * w * SUS.hv) * dt; SUS.heave += SUS.hv * dt;", '  stepPlayerSuspension(vehKey, SUS, P, tRoll, tPitch, rough, dt);');
dhakaPatch('  drawMirrorHud();\n}', '  drawMirrorHud(); runtimeFrameEnd(now);\n}');
dhakaPatch('renderer.shadowMap.autoUpdate = false;', 'renderer.shadowMap.autoUpdate = false; installRuntimeGuards();');
dhakaPatch('  trafficRefill();\n}', '  trafficRefill(); runtimeSceneChanged();\n}');
dhakaPatch('// ---------- grids built at load ----------','installDhakaRoads();\n\n// ---------- grids built at load ----------');
dhakaPatch('  findDeadEnds(); planSites();','  findDeadEnds(); DHAKA.planningSites=true; planSites(); DHAKA.planningSites=false; pruneDhakaSites();');
dhakaPatch('  planRoundabouts(); flattenRoundabouts(); planEnds();','  planRoundabouts(); pruneDhakaRoundabouts(); flattenRoundabouts(); planEnds();');
dhakaPatch("kind = 'wall') { const o =", "kind = 'wall') { if(DHAKA.planningSites && dhakaContains(x,z,25))return; const o =");
dhakaPatch('  mergeRoadHeights();','  prepareDhakaHeights();\n  mergeRoadHeights();');
dhakaPatch('function siteClear(r, a, b, maxCity, sides, lateral) {','function siteClear(r, a, b, maxCity, sides, lateral) { if (r.dhaka) return false;');
dhakaPatch('    const [x, z] = endPt(r, e);','    const [x, z] = endPt(r, e); if (r.dhaka) return;');
dhakaPatch('if (r.narrow) return; const [a, b] = roadTrim(ri)', 'if (r.narrow || r.dhaka) return; const [a, b] = roadTrim(ri)');
dhakaPatch('upgradeTipsoiRural(); applyTipsoiQuality();','upgradeTipsoiRural(); buildDhakaCity(); applyTipsoiQuality();');
dhakaPatch('function roadAllowed(T, r) {','function roadAllowed(T, r) { if (r.dhaka) return false;');
dhakaPatch('function ruralVegetationBlocked(x,z,padding=8){return ', 'function ruralVegetationBlocked(x,z,padding=8){return roadEntranceClearance(x,z,padding)||!!dhakaExitAt(x,z,padding)||dhakaContains(x,z,8)||');
html = html.replaceAll('const access = accessRoadAt(x, z);', 'const access = accessRoadAt(x, z) || dhakaExitAt(x, z);');
html = html.replaceAll('const access = accessRoadAt(st.x, st.z);', 'const access = accessRoadAt(st.x, st.z) || dhakaExitAt(st.x, st.z);');
dhakaPatch('accessRoadAt(x,z,5)||ruralBuildingAt', 'accessRoadAt(x,z,5)||dhakaExitAt(x,z,6)||ruralBuildingAt');
dhakaPatch('function reserveBuildingAccess(x,z,w,d,n){','function reserveBuildingAccess(x,z,w,d,n){ if(dhakaContains(x,z,20))return null;');
dhakaPatch('for(const p of candidates){if(TIPSOI_FARMS.plots.length>=24)', 'for(const p of candidates){if(dhakaContains(p.x,p.z,30))continue;if(TIPSOI_FARMS.plots.length>=24)');
dhakaPatch('if (accessRoadAt(bx, bz, 1)) continue;', 'if (dhakaContains(bx,bz,8) || accessRoadAt(bx, bz, 1)) continue;');
dhakaPatch('if (accessRoadAt(ax, az, 1) || accessRoadAt(bx_, bz_, 1)) continue;', 'if (dhakaContains(ax,az,8) || accessRoadAt(ax, az, 1) || accessRoadAt(bx_, bz_, 1)) continue;');
dhakaPatch('  buildJump(); bindBigMap();','  buildJump(); addDhakaJumpButtons(); bindBigMap();');
dhakaPatch('  if (opts.labels) {','  dhakaMap(ctx,k);\n  if (opts.labels) {');
dhakaPatch("  const rd = $('road');", "  if(dhakaContains(st.x,st.z)){ $('placeBn').textContent=dhakaNameAt(st.x,st.z); $('placeEn').textContent='Dhaka City · ঢাকা নগর'; }\n  const rd = $('road');");
// Move the shelter, its passengers and collider together; all road widths and
// intersecting carriageways participate in placement, including highway flares.
dhakaPatch('          const x = r.xs[j] + lx * 9.6, z = r.zs[j] + lz * 9.6;', "          const site = findRoadsideSite(r, ss, dir, 'stop'); if (!site) return; const {x,z} = site;");
dhakaPatch('ri, dir, s: ss, x, z, y: r.ys[j], yaw: Math.atan2(fx, fz)', 'ri, dir, s: site.s, x, z, y: r.ys[j], yaw: site.yaw, site');
dhakaPatch('          BUS_STOPS.push(stop); r.stops[dir].push(stop);', '          reserveRoadsideSite(site); ROADSIDE.stops.push(site); BUS_STOPS.push(stop); r.stops[dir].push(stop);');
dhakaPatch('b.y = surfaceY(b.x, b.z) + .32;', 'b.y = roadsideGroundY(b.x, b.z) + .32;');
dhakaPatch('  BUS_STOPS.forEach((b, k) => {\n    addStaticBox', "  const stopPads=new THREE.InstancedMesh(new THREE.BoxGeometry(3.2,1,6.6),new THREE.MeshLambertMaterial({color:'#b5b1a3'}),Math.max(1,BUS_STOPS.length)); stopPads.count=BUS_STOPS.length;\n  BUS_STOPS.forEach((b, k) => {\n    const padTop=b.y-.32,padH=Math.max(.14,padTop-heightAt(b.x,b.z)+.03); _q.setFromAxisAngle(_Y,b.yaw); _p.set(b.x,padTop-padH/2,b.z); _s.set(1,padH,1); _m.compose(_p,_q,_s); stopPads.setMatrixAt(k,_m);\n    addStaticBox");
dhakaPatch('[im, sign, pim].forEach(o =>', '[im, sign, pim, stopPads].forEach(o =>');
dhakaPatch('  const poles = new THREE.InstancedMesh(pg.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), N);', "  const poles = new THREE.InstancedMesh(pg.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), N);\n  const signalBases=new THREE.InstancedMesh(new THREE.BoxGeometry(.65,1,.65),new THREE.MeshLambertMaterial({color:'#a7a89d'}),N);");
dhakaPatch('    const px = P.x + lx * (r.hw + 1.1), pz = P.z + lz * (r.hw + 1.1), py = surfaceY(px, pz), yaw = Math.atan2(-fx, -fz);', `    const site = findRoadsideSite(r,a.s,a.dir,'signal');
    if(!site){ _m.makeScale(0,0,0); poles.setMatrixAt(k,_m); signalBases.setMatrixAt(k,_m); SIG.lamps.forEach(im=>im.setMatrixAt(k,_m)); }
    const px=site?site.x:0, pz=site?site.z:0, py=site?roadsideGroundY(px,pz):0, yaw=Math.atan2(-fx,-fz);`);
dhakaPatch("    a.x = P.x; a.z = P.z; addStatic(px, pz, .2, 'pole');", "    a.x=P.x; a.z=P.z; if(site){ reserveRoadsideSite(site); ROADSIDE.signals.push(site); addStatic(px,pz,.2,'pole');");
dhakaPatch('    [4.5, 4.1, 3.7].forEach((y, i) =>', '    const baseH=Math.max(.16,py-heightAt(px,pz)+.06); _p.set(px,py+.03-baseH/2,pz); _s.set(1,baseH,1); _m.compose(_p,_q,_s); signalBases.setMatrixAt(k,_m); _s.set(1,1,1);\n    [4.5, 4.1, 3.7].forEach((y, i) =>');
dhakaPatch('    // stop line across the approaching half of the road', '    }\n    // stop line across the approaching half of the road');
dhakaPatch('SIG.ready = true;', 'SIG.ready = true; reportRoadsidePlacement();');
dhakaPatch('poles.castShadow = true; scene.add(poles);', 'poles.castShadow = true; signalBases.castShadow=signalBases.receiveShadow=true; scene.add(signalBases); scene.add(poles);');
dhakaPatch('n.d<n.hw+10||dhakaExitAt(x,z,11)', 'n.d<n.hw+10||roadsideReservedAt(x,z,11)||dhakaExitAt(x,z,11)');
dhakaPatch('if(roadEntranceClearance(x,z,crown))return false;', 'if(roadsideReservedAt(x,z,crown+2)||roadEntranceClearance(x,z,crown))return false;');
dhakaPatch('return roadEntranceClearance(x,z,padding)||', 'return roadsideReservedAt(x,z,padding)||roadEntranceClearance(x,z,padding)||');
dhakaPatch('if(dhakaContains(x,z,20))return null;', 'if(dhakaContains(x,z,20)||roadsideReservedAt(x,z,Math.hypot(w,d)/2+3))return null;');
dhakaPatch('ruralBuildingAt(px,pz,3.3)||siteBlocksPoint', 'ruralBuildingAt(px,pz,3.3)||roadsideReservedAt(px,pz,3.5)||siteBlocksPoint');
dhakaPatch('dhakaExitAt(x,z,6)||ruralBuildingAt', 'dhakaExitAt(x,z,6)||roadsideReservedAt(x,z,5)||ruralBuildingAt');
dhakaPatch('if(isWater(x,zz)||n.d<n.hw+1||dhakaExitAt(x,zz,1))continue;', 'if(roadsideReservedAt(x,zz,1)||isWater(x,zz)||n.d<n.hw+1||dhakaExitAt(x,zz,1))continue;');
dhakaPatch('_p.set(P.x + lx * r.hw / 2, P.y + .01, P.z + lz * r.hw / 2); _s.set(r.hw - .3, 1, 1);', 'const stopHw=(dhakaExitWidth(r,P.i)*(1-P.t)+dhakaExitWidth(r,P.i+1)*P.t)/2; _p.set(P.x + lx * stopHw / 2, P.y + .01, P.z + lz * stopHw / 2); _s.set(stopHw - .3, 1, 1);');
dhakaPatch('updateTipsoiFarming(!paused || attract ? dt : 0);', 'updateTipsoiFarming(!paused || attract ? dt : 0); updateFootpathMarkets(!paused || attract ? dt : 0);');
dhakaPatch('updateFootpathMarkets(!paused || attract ? dt : 0);', 'updateFootpathMarkets(!paused || attract ? dt : 0); updateDhakaMetro(!paused || attract ? dt : 0);');
dhakaPatch("flushBazaar(site); site.job = null; site.half = 2; site.obDone = true; return;", "flushBazaar(site); site.job = null; site.half = 2; site.obDone = true; registerBazaarMarkets(site); return;");
dhakaPatch('return roadsideReservedAt(x,z,padding)||', 'return marketReservedAt(x,z,padding)||roadsideReservedAt(x,z,padding)||');
dhakaPatch('if(dhakaContains(x,z,20)||roadsideReservedAt', 'if(marketReservedAt(x,z,Math.hypot(w,d)/2+3)||dhakaContains(x,z,20)||roadsideReservedAt');
dhakaPatch('ruralBuildingAt(px,pz,3.3)||roadsideReservedAt', 'marketReservedAt(px,pz,3.5)||ruralBuildingAt(px,pz,3.3)||roadsideReservedAt');
dhakaPatch('dhakaExitAt(x,z,6)||roadsideReservedAt(x,z,5)', 'dhakaExitAt(x,z,6)||marketReservedAt(x,z,5)||roadsideReservedAt(x,z,5)');
dhakaPatch('if(!dhakaTreeAllowed(x,zz,2.5))continue;trees.cyl', 'if(!dhakaTreeAllowed(x,zz,2.5))continue;DHAKA.treeSites.push({x,z:zz,r:2.5});trees.cyl');
dhakaPatch('trees.cyl(.15,3.2,x,yy+1.6,zz+6', 'DHAKA.treeSites.push({x,z:zz+6,r:2.2});trees.cyl(.15,3.2,x,yy+1.6,zz+6');
html = html.replace('</style>', fs.readFileSync('src/branding.css','utf8')+'\n</style>');
html += fs.readFileSync('src/products.html','utf8');
fs.writeFileSync('dist/index.html', html);
console.log('Tipsoi game created: '+Buffer.byteLength(html)+' bytes');
