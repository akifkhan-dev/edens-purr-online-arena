// All props share immutable geometry and materials, including across scene changes.
// Bake the source transforms once into a centred, ground-level local frame.
import {solidModel} from './scenery-physics.js';
import {MeshoptDecoder} from '../vendor/meshopt.js';
const models=new Map();
export const hasModel=id=>models.has(id);
export const modelPacks=['woodland','journeys','town','treasures','cottage'];
function unpack(T,node){
  const group=new T.Group(),bounds=new T.Box3();
  node.updateMatrixWorld(true);
  node.traverse(child=>{
    if(!child.isMesh)return;
    const geo=child.geometry.clone();
    // Three r128 reads normalized attributes as raw integers in CPU transforms.
    for(const k of ['position','normal']){
      const a=geo.attributes[k];
      if(!a?.normalized)continue;
      const f=new Float32Array(3*a.count);
      const max=a.array instanceof Int8Array?127:32767;
      for(let i=0;i<a.count;i++){
        f[i*3]=a.getX(i)/max;f[i*3+1]=a.getY(i)/max;f[i*3+2]=a.getZ(i)/max;
      }
      geo.setAttribute(k,new T.BufferAttribute(f,3));
    }
    geo.applyMatrix4(child.matrixWorld);
    geo.computeBoundingBox();bounds.union(geo.boundingBox);
    const mat=child.material.clone();
    if(mat.map)mat.map.encoding=T.LinearEncoding;
    mat.color.multiplyScalar(.63);
    mat.side=T.DoubleSide;
    mat.userData.worldShared=geo.userData.worldShared=true;
    const mesh=new T.Mesh(geo,mat);
    mesh.name=child.name;mesh.receiveShadow=true;
    group.add(mesh);
  });
  const mid=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  if(!size.y||!Number.isFinite(size.length()))throw Error('Invalid model '+node.name);
  for(const child of group.children){
    child.geometry.translate(-mid.x,-bounds.min.y,-mid.z);
    child.geometry.computeBoundingSphere();
  }
  group.name=node.userData.asset;
  group.userData.dim=[size.x,size.y,size.z];
  models.set(group.name,group);
}
export async function loadWorld(T,small=false){
  const load=async pack=>{
    try{
      const loader=new T.GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const {scene}=await loader.loadAsync(new URL('../models/'+pack+'.glb',import.meta.url).href);
      let start=performance.now();
      for(const node of scene.children){
        unpack(T,node);
        if(small && performance.now()-start>9){
          await new Promise(resolve=>setTimeout(resolve,0));
          start=performance.now();
        }
      }
      return scene.children.length;
    }catch(error){
      console.warn('Could not load '+pack+' scenery',error);
      return 0;
    }
  };
  if(!small)return Promise.all(modelPacks.map(load));
  // Keep peak memory down while GLTFLoader decodes images and expands geometry.
  const result=[];
  let next=0;
  async function worker(){
    while(next<modelPacks.length){
      const index=next++;
      result[index]=await load(modelPacks[index]);
    }
  }
  await Promise.all([worker(),worker()]);
  return result;
}
// A scalar sets height. An array specifies the maximum footprint and clearance.
// Always retain proportions, including when the same asset appears at two scales.
export function place(parent,id,x,y,z,fit,yaw=0){
  const source=models.get(id);
  if(!source)return null;
  const g=source.clone(),dim=source.userData.dim;
  const scale=Array.isArray(fit)?Math.min(...fit.map((n,i)=>n/dim[i])):fit/dim[1];
  g.scale.setScalar(scale);
  g.position.set(x,y,z);g.rotation.y=yaw;
  parent.add(g);
  return g;
}

// Batch stationary copies within each region. Moving props keep separate transforms.
export function batch(T,parent){
  const sets=new Map();
  for(const g of parent.children)if(models.has(g.name)){
    if(!sets.has(g.name))sets.set(g.name,[]);
    sets.get(g.name).push(g);
  }
  for(const copies of sets.values()){
    if(copies.length<3)continue;
    for(const part of copies[0].children){
      const mesh=new T.InstancedMesh(part.geometry,part.material,copies.length);
      mesh.name=copies[0].name+' grove';
      copies.forEach((g,i)=>{g.updateMatrix();mesh.setMatrixAt(i,g.matrix);});
      mesh.frustumCulled=false;mesh.receiveShadow=true;
      parent.add(mesh);
    }
    if(!copies[0].userData.passable&&solidModel(copies[0].name)){
      const list=parent.userData.solidCopies??=[];
      for(const g of copies)list.push({id:g.name,dim:g.userData.dim,transform:g.matrix.clone()});
    }
    parent.remove(...copies);
  }
}

// Let each tunnel world and the corresponding island region share landmarks.
// The largest silhouettes sit beyond the paths, checkpoints and spawn points.
export function landmarks(T,root,id,course){
  const put=(name,x,z,size,yaw=0,y=.05)=>place(root,name,x,y,z,size,yaw);
  const points=[
    [['deer',-9,-8,4.65,.3],['hedgehog',6,7,.83,-.42],['treehouse',-19,-20,13,.6],['fallen-log',12,-17,[6,2,3],.4],['snowy-owl',12,-17,1.65,.4,1.08],['moss-log-bench',-10,4,[4.4,2,2],.8]],
    [['mine-entrance-tunnel',-17,-16,8,.77],['mine-cart-loaded',-13,-11,2.2,.5],['glowing-mushroom-cluster',7,8,2],['glowing-mushroom-cluster',-6,5,1.7]],
    [['potting-bench',10,-12,3.7],['windmill',-11,-19,14,.3],['garden-shed',14,-18,6,-.32],['market-stall',18,9,4,-.74],['apple-tree',-18,12,8]],
    [['duck',-5,8,1.88,-.26],['fishing-hut',-16,15,6.4,.45],['fishing-boat-small',6,9,3.6,-.7],['lighthouse-small',19,-16,15,-.7],['willow-tree',-21,-6,10],['willow-tree',20,6,9],['wooden-fishing-pier',-13,10,[8,3,4],-.48,-1.9]],
    [['snowy-cabin',-11,-16,8,.54],['iceberg',15,7,5],['snowman',-8,9,3.4],['dome-tent',12,-10,4.5,-1.1],['campfire',8,-7,1.6],['ice-block',-15,4,3,.23],['ice-block',-12,4,1.7,-.15]],
    [['roman-ruins',-17,-16,[15,11,11],.63],['ruin-archway',15,15,8,-.54],['dead-tree',-19,14,9],['boulder-rock-set',19,-15,2.4]]
  ];
  for(const args of points[id])put(...args);
  if(id===4)for(let i=0;i<21;i++){
    const t=i*2.4,x=20*Math.sin(t),z=20*Math.cos(t);
    if(Math.abs(x)>7)put('snowy-pine-tree',x,z,6+i%6,t);
  }
  if(course)for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    put(['pine-tree','crystal-cluster','autumn-tree','cypress-tree','snowy-pine-tree','ruin-archway'][id],
       37*Math.sin(a),37*Math.cos(a),9+i%4,a);
  }
  batch(T,root);
}
export function skyline(T,parent,id,low){
  const g=new T.Group();parent.add(g);
  const rows=[
   ['cherry-blossom-tree','tea-house','maple-tree','gazebo'],
   ['skyscraper','art-deco-skyscraper','clock-tower','magic-portal'],
   ['castle','cypress-tree','fountain','village-gate'],
   ['palm-tree','lighthouse-small','pirate-sloop','fishing-hut'],
   ['ruin-archway','enchanted-glowing-tree','roman-ruins','crystal-cluster']
  ];
  for(let j=0;j<(low?16:32);j++){
    const a=j*Math.PI/(low?8:16),d=id===1?133:140;
    const size=[16,43,18,19,24][id]+4*Math.sin(j*8);
    place(g,rows[id][j%4],Math.sin(a)*d,-.38,Math.cos(a)*d,[low?32:25,size,19],a+Math.PI);
  }
  batch(T,g);
}
export function stage(T,parent){
  const g=new T.Group();parent.add(g);
  // A village green behind the wardrobe, clear of the centre turntable.
  for(let i=0;i<19;i++){
    const a=i*Math.PI*2/19,r=i%2?22:26;
    const name=['cherry-blossom-tree','birch-tree','acorn-cottage','maple-tree','teacup-fairy-house','pine-tree','tree-stump-house','fantasy-mushroom-house','snail-shell-cottage','mushroom-fairy-house','pinecone-tower'][i%11];
    place(g,name,r*Math.sin(a),-.19,r*Math.cos(a),[7.4,6.2+i%5,7.7],a+Math.PI);
    place(g,i%2?'bush':'toadstool-cluster',11*Math.sin(a),0,11*Math.cos(a),[4,1.36,3.2],a);
    place(g,i%2?'lavender-bush':'daisy-patch',13*Math.sin(a),.02,13*Math.cos(a),[4,1.36,3.2],a);
  }
  batch(T,g);
}

// Centre a collectible on its original animation/interaction pivot. Keep the
// outer scale free for animations and give tinted copies their own material.
export function tokenModel(T,parent,id,x,y,z,size,tint){
  if(!hasModel(id))return null;
  const pivot=new T.Group();
  const g=place(pivot,id,0,0,0,[size,size,size]);
  g.position.y=-g.userData.dim[1]*g.scale.y*.5;
  g.userData.passable=true;
  if(tint!==undefined)for(const part of g.children){
    const m=part.material=part.material.clone();
    m.userData.worldShared=false;
    m.color.lerp(new T.Color(tint),.48);
    m.emissive.setHex(tint);m.emissiveIntensity=.22;
  }
  pivot.position.set(x,y,z);
  parent.add(pivot);return pivot;
}
