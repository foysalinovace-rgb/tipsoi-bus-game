const ROAD_SURFACES = { grid:new Map(), walks:new Map(), strips:[], junctions:[], cell:48 };

function carriagewayHalfWidth(road, i) {
  return dhakaExitWidth(road,i)/2;
}

function roadSection(road,i) {
  const last=road.N-1, point=j=>[road.xs[j],road.zs[j]];
  const closed=i===0||i===last ? road.axis==='ring' : false;
  const a=point(i===0?(closed?last-1:0):i-1), b=point(i), c=point(i===last?(closed?1:last):i+1);
  const incoming=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const outgoing=Math.hypot(c[0]-b[0],c[1]-b[1]);
  const n0=incoming?[(a[1]-b[1])/incoming,(b[0]-a[0])/incoming]:[(b[1]-c[1])/outgoing,(c[0]-b[0])/outgoing];
  const n1=outgoing?[(b[1]-c[1])/outgoing,(c[0]-b[0])/outgoing]:n0;
  const divisor=Math.max(.95,1+n0[0]*n1[0]+n0[1]*n1[1]);
  const x=(n0[0]+n1[0])/divisor,z=(n0[1]+n1[1])/divisor;
  const w=carriagewayHalfWidth(road,i), y=road.ys[i];
  return [{x:b[0]+x*w,z:b[1]+z*w,y,u:0,v:road.cum[i]}, {x:b[0]-x*w,z:b[1]-z*w,y,u:1,v:road.cum[i]}];
}

function roadBounds(poly) {
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for (const p of poly) { minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z); }
  return {minX,maxX,minZ,maxZ};
}

function roadCells(bounds,visit) {
  const n=ROAD_SURFACES.cell;
  for (let x=Math.floor(bounds.minX/n);x<=Math.floor(bounds.maxX/n);x++)
    for (let z=Math.floor(bounds.minZ/n);z<=Math.floor(bounds.maxZ/n);z++) visit(`${x},${z}`);
}

function roadCandidates(bounds) {
  const found=new Set();
  roadCells(bounds,key=>{ for (const s of ROAD_SURFACES.grid.get(key)||[]) {
    if (s.minX<=bounds.maxX && s.maxX>=bounds.minX && s.minZ<=bounds.maxZ && s.maxZ>=bounds.minZ) found.add(s);
  } });
  return found;
}

function indexRoadSurfaces() {
  const {grid,strips}=ROAD_SURFACES;
  grid.clear();strips.length=0;
  for (const road of RD) {
    let start=roadSection(road,0);
    for (let i=0;i<road.N-1;i++) {
      const end=roadSection(road,i+1), poly=[start[0],end[0],end[1],start[1]];
      const s={i,road,poly,triangles:[[poly[0],poly[1],poly[3]],[poly[3],poly[1],poly[2]]],...roadBounds(poly)};
      strips.push(s);
      roadCells(s,key=>{ if (!grid.has(key)) grid.set(key,[]);grid.get(key).push(s); });
      start=end;
    }
  }
}

function roadEdge(a,b,x,z) { return (b.z-a.z)*(x-a.x)-(b.x-a.x)*(z-a.z); }

function roadTriangleY(tri,x,z) {
  const [a,b,c]=tri, area=roadEdge(a,b,c.x,c.z);
  if (area<=1e-7) return undefined;
  const wa=roadEdge(b,c,x,z)/area, wb=roadEdge(c,a,x,z)/area, wc=1-wa-wb;
  if (Math.min(wa,wb,wc)<-1e-5) return undefined;
  return a.y*wa+b.y*wb+c.y*wc;
}

function drivingRoadAt(x,z) {
  const n=ROAD_SURFACES.cell;
  const candidates=ROAD_SURFACES.grid.get(`${Math.floor(x/n)},${Math.floor(z/n)}`);
  if (!candidates) return null;
  let best=null;
  for (const s of candidates) {
    if (x<s.minX || x>s.maxX || z<s.minZ || z>s.maxZ) continue;
    for (const tri of s.deckTriangles || s.triangles) {
      let y=roadTriangleY(tri,x,z);
      if (y===undefined) continue;
      const {road:r,i}=s;
      if (r.narrow) {
        const p=ruralSegmentDistance(x,z,{x:r.xs[i],z:r.zs[i]},{x:r.xs[i+1],z:r.zs[i+1]});
        y+=mudH(r,r.cum[i]+(r.cum[i+1]-r.cum[i])*p.t,x,z,p.d);
      }
      if (!best || y>best.y) best={y,road:r,segment:i};
    }
  }
  return best;
}

function splitRoadPolygon(poly,a,b) {
  const inside=[],outside=[];
  let previous=poly.at(-1), d0=roadEdge(a,b,previous.x,previous.z);
  for (const p of poly) {
    const d=roadEdge(a,b,p.x,p.z);
    if ((d>1e-6)!==(d0>1e-6)) {
      const t=d0/(d0-d), cut={};
      for (const k of ['x','z','y','u','v']) cut[k]=previous[k]+(p[k]-previous[k])*t;
      inside.push(cut);outside.push(cut);
    }
    (d>1e-6?inside:outside).push(p);
    previous=p;d0=d;
  }
  return {inside,outside};
}

function subtractRoadPolygon(parts,clip) {
  const result=[];
  for (const part of parts) {
    if (clip.some((a,i)=>part.every(p=>roadEdge(a,clip[(i+1)%clip.length],p.x,p.z)<=1e-6))) {
      result.push(part);
      continue;
    }
    let remaining=part;
    for (let i=0;i<clip.length && remaining.length>=3;i++) {
      const {inside,outside}=splitRoadPolygon(remaining,clip[i],clip[(i+1)%clip.length]);
      if (outside.length>=3) result.push(outside);
      remaining=inside;
    }
  }
  return result;
}

function roadPolygonGeometry(polygons,uvAt) {
  const pos=[],uv=[],idx=[],vertices=new Map();
  for (const p of polygons) {
    const ids=p.map(v=>{
      const [u,t]=uvAt(v),key=[v.x,v.y,v.z,u,t].map(n=>Math.round(n*10000)).join(',');
      if(!vertices.has(key)){vertices.set(key,pos.length/3);pos.push(v.x,v.y,v.z);uv.push(u,t);}
      return vertices.get(key);
    });
    for (let i=1;i<p.length-1;i++) if (roadEdge(p[0],p[i],p[i+1].x,p[i+1].z)>1e-6) idx.push(ids[0],ids[i],ids[i+1]);
  }
  return {pos,uv,idx};
}

// Level roads where centerlines actually meet. Bridge/overpass crossings retain their separation.
function gradeRoadNetwork() {
  indexRoadSurfaces();
  const profiles=new Map(RD.map(r=>[r,Float32Array.from(r.ys)]));
  for (const r of RD) for (let i=0;i<r.N;i++) {
    const [a,b]=roadSection(r,i);
    if (r.wet[i]) continue;
    const h=Math.max(heightAt(a.x,a.z),heightAt(b.x,b.z),heightAt(r.xs[i],r.zs[i]));
    profiles.get(r)[i]=Math.max(r.ys[i],h+(r.narrow?.36:.19));
  }
  const rank=new Map(RD.map((r,i)=>[r,i]));
  const meets=ROAD_SURFACES.junctions;meets.length=0;
  const segments=ROAD_SURFACES.strips;
  for (const s of segments) {
    const {road:a,i}=s, ax=a.xs[i],az=a.zs[i],dx=a.xs[i+1]-ax,dz=a.zs[i+1]-az;
    for (const o of roadCandidates(s)) {
      const {road:b,i:j}=o;
      if (rank.get(b)<=rank.get(a)) continue;
      const bx=b.xs[j],bz=b.zs[j],ex=b.xs[j+1]-bx,ez=b.zs[j+1]-bz;
      const det=dx*ez-dz*ex;
      if (Math.abs(det)<1e-5) continue;
      const t=((bx-ax)*ez-(bz-az)*ex)/det, u=((bx-ax)*dz-(bz-az)*dx)/det;
      if (Math.min(t,u)<-.001 || Math.max(t,u)>1.001) continue;
      const pa=profiles.get(a),pb=profiles.get(b),ya=pa[i]+(pa[i+1]-pa[i])*t,yb=pb[j]+(pb[j+1]-pb[j])*u;
      if (Math.abs(ya-yb)>1 && (a.br[i]>.2||a.br[i+1]>.2||b.br[j]>.2||b.br[j+1]>.2)) continue;
      const y=Math.max(ya,yb), sa=a.cum[i]+(a.cum[i+1]-a.cum[i])*t,sb=b.cum[j]+(b.cum[j+1]-b.cum[j])*u;
      meets.push({a,b,sa,sb,x:ax+dx*t,z:az+dz*t});
      for (const [r,at,segment] of [[a,sa,i],[b,sb,j]]) {
        const out=profiles.get(r), width=Math.max(a.hw,b.hw)+3;
        for (let k=Math.max(0,segment-10);k<=Math.min(r.N-1,segment+11);k++) {
          if (r.br[k]>.2) continue;
          out[k]=Math.max(out[k],y-Math.max(0,Math.abs(r.cum[k]-at)-width)*.05);
        }
      }
    }
  }
  // The same end section is shared by the expressway, the Padma deck and its southern approach.
  const ends=new Map();
  for (const r of RD) for (const i of [0,r.N-1]) {
    const key=`${r.xs[i].toFixed(3)},${r.zs[i].toFixed(3)}`;
    if (!ends.has(key)) ends.set(key,[]);
    ends.get(key).push([r,i]);
  }
  for (const group of ends.values()) {
    if (group.length<2) continue;
    const y=Math.max(...group.map(([r,i])=>profiles.get(r)[i]));
    for (const [r,i] of group) profiles.get(r)[i]=y;
  }
  for (const [r,out] of profiles) {
    const maxGrade=r.expressway?.055:.115;
    for (let i=1;i<r.N;i++) out[i]=Math.max(out[i],out[i-1]-maxGrade*(r.cum[i]-r.cum[i-1]));
    for (let i=r.N-2;i>=0;i--) out[i]=Math.max(out[i],out[i+1]-maxGrade*(r.cum[i+1]-r.cum[i]));
    r.ys.set(out);
  }
}

function buildPavedRoadNetwork() {
  const batches=[[],[],[]];
  const priority=r=>r.expressway?3:r.dhaka?1:r.narrow?0:2;
  const order=new Map(RD.map((r,i)=>[r,i]));
  for (const s of ROAD_SURFACES.strips) {
    const r=s.road;
    if (r.narrow) continue;
    let parts=s.triangles;
    for (const o of roadCandidates(s)) {
      if (o.road===r || priority(o.road)<priority(r) || (priority(o.road)===priority(r)&&order.get(o.road)>order.get(r))) continue;
      const y=s.poly.reduce((sum,p)=>sum+p.y,0)/4, otherY=o.poly.reduce((sum,p)=>sum+p.y,0)/4;
      if (Math.abs(y-otherY)> .22) continue;
      parts=subtractRoadPolygon(parts,o.poly);
      if (!parts.length) break;
    }
    s.deckTriangles=[];
    for(const p of parts)for(let j=1;j<p.length-1;j++)if(roadEdge(p[0],p[j],p[j+1].x,p[j+1].z)>1e-6)s.deckTriangles.push([p[0],p[j],p[j+1]]);
    batches[r.dhaka?1:r.expressway?2:0].push(...parts);
  }
  ENV.roadMats=[];
  for (let i=0;i<batches.length;i++) {
    const items=batches[i];
    if (!items.length) continue;
    const part=roadPolygonGeometry(items,p=>i===1?[p.x*.36,p.z*.36]:[p.u,p.v/24]);
    const map=i===1?dhakaAsphalt():roadTexture(i===2);
    const material=new THREE.MeshLambertMaterial({map,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
    const mesh=new THREE.Mesh(combine([part]),material);
    mesh.receiveShadow=true;scene.add(mesh);ENV.roadMats.push(material);
  }
}

function clipDhakaPaving(x,z,w,d,y) {
  const poly=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>({x:x+u*w/2,z:z+v*d/2,y,u,v}));
  let parts=[poly];
  for (const s of roadCandidates(roadBounds(poly))) {
    parts=subtractRoadPolygon(parts,s.poly);
    if (!parts.length) break;
  }
  return parts;
}

function pavingArea(poly) {
  let area=0;
  for (let i=1;i<poly.length-1;i++) area+=roadEdge(poly[0],poly[i],poly[i+1].x,poly[i+1].z)/2;
  return area;
}

function indexDhakaWalks(polygons) {
  const grid=ROAD_SURFACES.walks;
  grid.clear();
  for(const p of polygons)for(let j=1;j<p.length-1;j++){
    const triangle=[p[0],p[j],p[j+1]];
    if(pavingArea(triangle)<=1e-6)continue;
    roadCells(roadBounds(triangle),key=>{
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(triangle);
    });
  }
}

function dhakaWalkHeight(x,z) {
  if(!dhakaContains(x,z))return -Infinity;
  const n=ROAD_SURFACES.cell;
  let y=-Infinity;
  for(const tri of ROAD_SURFACES.walks.get(`${Math.floor(x/n)},${Math.floor(z/n)}`)||[])y=Math.max(y,roadTriangleY(tri,x,z)??-Infinity);
  return y;
}

function roadsideCrossingNear(road,x,z,radius) {
  return ROAD_SURFACES.junctions.some(j=>{
    const other=j.a===road?j.b:j.b===road?j.a:null;
    return other&&Math.abs(x-j.x)<other.hw+radius&&Math.abs(z-j.z)<other.hw+radius;
  });
}

function dhakaRoadPaint(batch,road,x,z,w,d,color) {
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([sx,sz])=>{
    const px=x+sx*w/2,pz=z+sz*d/2,surface=drivingRoadAt(px,pz);
    return surface?.road===road?[px,surface.y+.018,pz]:null;
  });
  if(corners.every(Boolean))batch.quad(...corners,color);
}
