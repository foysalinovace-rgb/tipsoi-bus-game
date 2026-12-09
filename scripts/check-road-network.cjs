const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('dist/index.html','utf8');
const THREE = require('../dist/assets/three.min.js');
const context = vm.createContext({assert,console,THREE});
const run = code => vm.runInContext(code,context);
const section = (start,end) => {
  const i=html.indexOf(start), j=html.indexOf(end,i+start.length);
  assert(i>=0&&j>i,`Missing game code ${start}`);
  return html.slice(i,j);
};
run(`function cityByName(name){return CITY.find(c=>c.en===name)}
  function heightAt(x,z){return Math.max(0,1.2+1.1*Math.sin(x/260)*Math.cos(z/140));}
  function mudH(){return -.04;}
  const raAt=()=>null;`);
run(section('function ruralSegmentDistance','function ruralGround'));
run(section('const DHAKA_LAYOUT=','// Place the entire fixture'));
run(section('const BD_RINGS','// ---------- grids built at load ----------'));
run(section('function combine(parts)','function buildRivers()'));
run(`
const n8=RD.filter(r=>r.expressway), [mawa,padma,bhanga]=n8;
assert.equal(n8.length,3);
for (const r of RD) {
  r.wet=new Uint8Array(r.N);
  for (let i=0;i<r.N;i++) r.ys[i]=heightAt(r.xs[i],r.zs[i])+.32;
}
for(let i=0;i<padma.N;i++){
  const deck=Math.min(4.5,padma.cum[i]*.044,(padma.len-padma.cum[i])*.044);
  padma.br[i]=deck;padma.wet[i]=deck===4.5;padma.ys[i]+=deck;
}
gradeRoadNetwork();
indexRoadSurfaces();

const rank=new Map(RD.map((r,i)=>[r,i])), parents=RD.map((_,i)=>i);
function root(i){return parents[i]===i?i:root(parents[i]);}
const merge=(a,b)=>{parents[root(rank.get(a))]=root(rank.get(b));};
for (const j of ROAD_SURFACES.junctions) merge(j.a,j.b);
const ends=new Map();
for (const r of RD) for (const i of [0,r.N-1]) {
  const key=r.xs[i]+','+r.zs[i];
  if(ends.has(key))merge(r,ends.get(key));
  ends.set(key,r);
}
const detached=RD.filter((r,i)=>root(i)!==root(0)).map(r=>r.name);
assert.deepEqual(detached,[],'Disconnected roads: '+detached.join(', '));

const sections=ROAD_SURFACES.strips;
const ENV={},scene=new THREE.Scene();
const roadTexture=()=>null,sceneryTexture=()=>null;
buildPavedRoadNetwork();
assert.equal(scene.children.length,3,'Expected national, city and expressway mesh batches');
assert(scene.children.every(mesh=>mesh.geometry.index.count>0));
for (const s of sections) {
  const {road:r,i}=s, label=r.name+' #'+i;
  assert(s.triangles.every(tri=>pavingArea(tri)>1e-5),'Folded or degenerate surface at '+label);
  assert(s.poly.every(p=>Object.values(p).every(Number.isFinite)),'Invalid road vertex at '+label);
  const grade=Math.abs(r.ys[i+1]-r.ys[i])/(r.cum[i+1]-r.cum[i]);
  assert(grade<=(r.expressway?.056:.116),'Excessive grade on '+label);
  for (const t of [.2,.5,.8]) {
    const x=r.xs[i]+(r.xs[i+1]-r.xs[i])*t,z=r.zs[i]+(r.zs[i+1]-r.zs[i])*t;
    const hit=drivingRoadAt(x,z);
    assert(hit,'Missing driving surface at '+label);
    assert(hit.y>=heightAt(x,z)-.025,'Buried driving surface at '+label);
  }
}
for(const [a,b] of [[mawa,padma],[padma,bhanga]]){
  assert.equal(a.xs.at(-1),b.xs[0]);assert.equal(a.zs.at(-1),b.zs[0]);
  assert(Math.abs(a.ys.at(-1)-b.ys[0])<.025,'Step at Padma approach');
  assert.equal(a.w,b.w);assert.equal(a.w,20);
}
assert(padma.br.some(h=>h>4.4),'Protected bridge deck missing');

let sidewalks=0;
for (const r of DHAKA.roads.filter(r=>r.axis==='avenue'||r.axis==='street')) for(let i=0;i<r.N-1;i++) {
  const x=(r.xs[i]+r.xs[i+1])/2,z=(r.zs[i]+r.zs[i+1])/2,d=r.cum[i+1]-r.cum[i],horizontal=r.axis==='street';
  for(const side of [-1,1]){
    const cx=x+r.tz[i]*side*(r.hw+2.035),cz=z-r.tx[i]*side*(r.hw+2.035);
    const pieces=clipDhakaPaving(cx,cz,horizontal?d:4,horizontal?4:d,1);
    for(const poly of pieces)for(const candidate of roadCandidates(roadBounds(poly))){
      let overlap=poly;
      for(let k=0;k<4&&overlap.length>=3;k++)overlap=splitRoadPolygon(overlap,candidate.poly[k],candidate.poly[(k+1)%4]).inside;
      assert(overlap.length<3||pavingArea(overlap)<.0001,'Sidewalk intersects a driving lane');
    }
    sidewalks++;
  }
}
console.log('Road network checks passed for '+RD.length+' roads, '+sections.length+' segments, '+ROAD_SURFACES.junctions.length+' crossing contacts and '+sidewalks+' Dhaka sidewalk candidates.');
`);

for(const name of ['COACH','BAGH','CNG_DIM','BYD_CAR'])run(html.match(new RegExp('const '+name+'\\s*=\\s*\\{[^\\n]+'))[0]);
run(section('const VEHICLES = {','const VEH_ORDER'));
run('const MIRROR_POINTS={},DUR={},LAMP_DEF={car:{}};'+html.match(/function configureBydCar\(\)\{[\s\S]*?\n\}/)[0]+'\nconfigureBydCar();');
run(section('function idxAt(r, s)','function buildRoadGraph()'));
run(section('function roadPoint(r, s)','const _fx ='));
run(section('function physics(dt)','const camPos ='));
run(section('function surfaceY(x, z, n)','function surfaceY0(x, z, n)'));
run(`
const st={},input={},carParts={wheels:[],front:[]},CK={doorAng:0},OPTS={collide:false};
const accessRoadAt=()=>null,apronY=()=>-Infinity,nearestRoad=()=>null,surfaceY0=heightAt;
const damageFactors=()=>({vmax:1,power:1,pull:0}),steerG=()=>0,brakeK=()=>1;
const maskAt=(x,z)=>z>mawa.zs.at(-1)-10 ? 80 : 160;
const toast=text=>assert.fail(text);
ENV.grip=1;
let vehKey;
function routePoint(distance){
  const p=distance<=mawa.len?roadPoint(mawa,distance):roadPoint(padma,distance-mawa.len);
  return {...p,x:p.x+p.tz*2.75,z:p.z-p.tx*2.75};
}
for(vehKey of ['bus','car','cng']){
  const begin=routePoint(8),end=mawa.len+75,dt=1/60;
  Object.assign(st,{x:begin.x,z:begin.z,y:surfaceY(begin.x,begin.z),h:Math.atan2(begin.tx,begin.tz),vx:0,vz:0,odo:0,speed:0,steer:0,pitch:0,roll:0});
  Object.assign(input,{up:0,down:0,left:0,right:0,hb:0});
  let station=8,frames=0,worstGap=0;
  for(;station<end&&frames<14400;frames++){
    let best=Infinity,nearest=station;
    for(let s=Math.max(0,station-2);s<station+5;s+=.5){const p=routePoint(s),d=Math.hypot(p.x-st.x,p.z-st.z);if(d<best){best=d;nearest=s;}}
    station=Math.max(station,nearest);
    const p=routePoint(station+16),heading=Math.atan2(p.x-st.x,p.z-st.z)-st.h;
    const command=Math.max(-1,Math.min(1,Math.sin(heading)*VEHICLES[vehKey].wheelbase*.5));
    input.left=Math.max(0,command);input.right=Math.max(0,-command);
    input.up=st.speed<15;input.down=st.speed>16;
    physics(dt);
    assert(st.onRoad&&drivingRoadAt(st.x,st.z),vehKey+' lost the N8 driving surface at '+station.toFixed(1));
    worstGap=Math.max(worstGap,Math.abs(st.y-surfaceY(st.x,st.z)));
  }
  assert(station>=end,vehKey+' could not reach the Padma Bridge');
  assert(worstGap<.22,vehKey+' encountered an abrupt height change');
  console.log(vehKey+' traversed '+Math.round(station)+' m to Padma Bridge using game physics.');
}
`);
