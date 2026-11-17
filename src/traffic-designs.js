// Traffic artwork from https://ostaddriver.com/ (2026-11-17).
// Only NPC appearance is replaced. Pools, routes, physics and player models stay intact.
const TRAFFIC_DESIGNS = {
  sedan: {file:'volter_s100.glb',size:[1.72,1.4,4.4],paint:true,lamps:[[.5,.64],[.64,.8]]},
  micro: {file:'rivora_nexus.glb',size:[1.84,1.92,4.4],paint:true,lamps:[[.64,.86],[.62,1.02]]},
  suv: {file:'karvan_terrax300.glb',size:[1.84,1.85,4.7],paint:true,lamps:[[.76,.98],[.78,1.16]]},
  truck: {file:'raven_truck.glb',size:[2.4,3.104,5.9]},
  truckTarp: {file:'fudra_d420.glb',size:[2.4,2.8,6.4]},
  citybus: {file:'city_bus.glb',size:[2.36,3.1,9.4]},
  minibus: {file:'red_minibus.glb',size:[2.36,3,7.4]},
  coach: {file:'blue_line_coach.glb',size:[2.5,3.4,12]}
};
function trafficDesignParts(root,design){
  root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
  if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid traffic model bounds');
  const center=bounds.getCenter(new THREE.Vector3());
  const fit=new THREE.Matrix4().makeScale(design.size[0]/size.x,design.size[1]/size.y,design.size[2]/size.z);
  fit.multiply(new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
  const parts=[];
  root.traverse(object=>{
    if(!object.isMesh)return;
    const geometry=object.geometry.clone();geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(fit,object.matrixWorld));
    if(!geometry.attributes.normal)geometry.computeVertexNormals();
    if(design.paint){const p=geometry.attributes.position,n=geometry.attributes.normal,mask=new Float32Array(p.count);for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i),band=design.lamps[z>0?0:1];mask[i]=(y<.45||Math.abs(n.getZ(i))>.45&&Math.abs(z)>design.size[2]/2-.2&&y>band[0]&&y<band[1])?0:1;}geometry.setAttribute('aTrafficPaint',new THREE.BufferAttribute(mask,1));}
    const materialFor=original=>{
      const mat=new THREE.MeshLambertMaterial({map:original.map,color:original.color,side:original.side,transparent:original.transparent,opacity:original.opacity,alphaTest:original.alphaTest});
      // Tint only bright neutral paint; keep the original glass, lamps, tyres and trim.
      if(design.paint){mat.onBeforeCompile=shader=>{shader.vertexShader='attribute float aTrafficPaint;\nvarying float vTrafficPaint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTrafficPaint=aTrafficPaint;');shader.fragmentShader='varying float vTrafficPaint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`\n#ifdef USE_INSTANCING_COLOR\nfloat lum=dot(diffuseColor.rgb,vec3(.299,.587,.114));\nfloat neutral=1.0-smoothstep(.06,.12,abs(diffuseColor.r-diffuseColor.g));\nfloat paint=smoothstep(.45,.58,lum)*neutral*(1.0-smoothstep(.24,.34,diffuseColor.b-.5*(diffuseColor.r+diffuseColor.g)))*vTrafficPaint;\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vColor,paint);\n#endif`);};mat.customProgramCacheKey=()=> 'tipsoi-traffic-neutral-paint';}
      else {mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','');};mat.customProgramCacheKey=()=> 'tipsoi-traffic-original-livery';}
      return mat;
    };
    const material=Array.isArray(object.material)?object.material.map(materialFor):materialFor(object.material);
    parts.push({geometry,material});
  });
  if(!parts.length)throw Error('Empty traffic model');
  return parts;
}
function applyTrafficDesign(key,parts){
  const type=TRAFFIC_DEFS[key];
  if(type.ims){
    const previous=type.ims,body=previous.find(mesh=>mesh.userData.role==='body');
    const replacements=parts.map(part=>{
      const mesh=new THREE.InstancedMesh(part.geometry,part.material,type.n);
      mesh.userData.role='body';mesh.castShadow=true;mesh.frustumCulled=false;
      mesh.instanceMatrix.array.set(body.instanceMatrix.array);mesh.instanceMatrix.needsUpdate=true;
      for(let i=0;i<type.n;i++)mesh.setColorAt(i,body.instanceColor?new THREE.Color().fromArray(body.instanceColor.array,i*3):new THREE.Color('#ffffff'));
      scene.add(mesh);return mesh;
    });
    previous.forEach(mesh=>{scene.remove(mesh);mesh.geometry.dispose();});type.ims=replacements;
  }else{
    for(const vehicle of TR.list){
      if(vehicle.T!==type)continue;
      const old=vehicle.mesh,group=new THREE.Group();
      for(const part of parts){const mesh=new THREE.Mesh(part.geometry,part.material);mesh.castShadow=true;group.add(mesh);}
      group.position.copy(old.position);group.quaternion.copy(old.quaternion);group.visible=old.visible;
      scene.remove(old);scene.add(group);vehicle.mesh=group;
    }
  }
}
async function loadTrafficDesigns(){
  const status={};
  await Promise.all(Object.entries(TRAFFIC_DESIGNS).map(async([key,design])=>{
    try{
      const gltf=await new Promise((resolve,reject)=>new THREE.GLTFLoader().load('assets/traffic/'+design.file,resolve,undefined,reject));
      const parts=trafficDesignParts(gltf.scene,design);applyTrafficDesign(key,parts);
      status[key]={loaded:true,parts:parts.length,size:design.size};
    }catch(error){status[key]={loaded:false};console.warn('Traffic design unavailable:',key,error);}
  }));
  document.getElementById('gl').dataset.trafficDesigns=JSON.stringify(status);
}
