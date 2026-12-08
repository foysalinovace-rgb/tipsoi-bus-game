// Run with the path to meshoptimizer 0.22.0. The browser needs only the resulting indices.
const fs = require('node:fs');
const path = require('node:path');
const {MeshoptSimplifier} = require(path.resolve(process.argv[2]));
const directory = path.join(__dirname, '../dist/assets/traffic');

async function build() {
  await MeshoptSimplifier.ready;
  for (const file of fs.readdirSync(directory).filter(name => name.endsWith('.glb'))) {
    const glb = fs.readFileSync(path.join(directory,file));
    const jsonLength = glb.readUInt32LE(12);
    const model = JSON.parse(glb.subarray(20,20+jsonLength));
    const primitive = model.meshes[0].primitives[0];
    const position = model.accessors[primitive.attributes.POSITION];
    const faces = model.accessors[primitive.indices];
    const start = accessor => 28 + jsonLength + (model.bufferViews[accessor.bufferView].byteOffset || 0) + (accessor.byteOffset || 0);
    if (model.meshes.length !== 1 || model.meshes[0].primitives.length !== 1 || position.componentType !== 5126 || faces.componentType !== 5123 || model.bufferViews[position.bufferView].byteStride) throw Error(`Unexpected geometry in ${file}`);
    const vertices = Float32Array.from({length:position.count*3},(_,i)=>glb.readFloatLE(start(position)+i*4));
    const indices = Uint32Array.from({length:faces.count},(_,i)=>glb.readUInt16LE(start(faces)+i*2));
    const [simplified,error] = MeshoptSimplifier.simplify(indices,vertices,3,Math.floor(indices.length*.5/3)*3,.003);
    const result = Buffer.alloc(20+simplified.length*2);
    result.write('LOD1');
    result.writeUInt32LE(position.count,4);
    result.writeUInt32LE(faces.count,8);
    result.writeUInt32LE(simplified.length,12);
    result.writeFloatLE(Math.max(.0001,error),16);
    simplified.forEach((index,i)=>result.writeUInt16LE(index,20+i*2));
    fs.writeFileSync(path.join(directory,file.replace(/\.glb$/,'.lod.bin')),result);
    console.log(`${file}: ${faces.count/3} → ${simplified.length/3} triangles, error ${error.toFixed(5)}`);
  }
}
build().catch(error=>{console.error(error);process.exitCode=1;});
