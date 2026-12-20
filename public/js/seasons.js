import {place,tokenModel} from './world-models.js';
import {dist,regions,WEATHER_MS} from './island-rules.js';
import {walkingAnimal} from './creatures.js';
export const treasure=slot=>({x:regions[slot%6].x-7,z:regions[slot%6].z+12});
export function seasonsInPlay({T,cat,world,explore,announce,show,audio,low,learn}){
 const p=cat.position,m=explore.state.mind;
 const bolt=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:12},(_,i)=>
  new T.Vector3(Math.sin(i*43)*2,43-i*3.5,Math.cos(i*4)))),new T.LineBasicMaterial({color:0xdfeaff,fog:false}));
 const light=new T.PointLight(0xbcdcff,0,95);
 const chest=tokenModel(T,world,'magic-chest-glowing',0,1,0,2.3,0xffd455);
 const glow=tokenModel(T,world,'quest-marker-diamond',0,4,0,1.4,0xffea68);
 world.add(bolt,light);
 const shelters=[[-52,-37],[34,29],[49,-81]].map(([x,z],i)=>{
   const roof=place(world,'gazebo',x,0,z,[9,7,9]);
   if(roof)roof.userData.passable=true;
   const a=place(world,['rabbit','fox','squirrel'][i],x+6,0,z+6,1.45);
   if(a)walkingAnimal(a);
   return {x,z,roof,a};
 });
 const points=new T.BufferGeometry(),data=new Float32Array((low?32:92)*3);
 points.setAttribute('position',new T.BufferAttribute(data,3));
 const lights=new T.Points(points,new T.PointsMaterial({color:0xffeb76,transparent:true,size:.21,depthWrite:false,blending:T.AdditiveBlending}));
 lights.frustumCulled=false;world.add(lights);
 const snow={value:0},tint={value:new T.Color()};
 // Own only the material variants. Geometry and model textures remain shared.
 const variants=new Map();
 world.traverse(node=>{
   if(!node.isMesh||!/(?:-tree|cottage-house|snowy-cabin|treehouse)(?: grove)?$/.test(node.parent.name)&&!/(?:-tree|cottage-house|snowy-cabin|treehouse) grove$/.test(node.name))return;
   const source=node.material;
   if(!source?.userData.worldShared)return;
   let mat=variants.get(source);
   if(!mat){
     mat=source.clone();mat.userData.worldShared=false;
     mat.customProgramCacheKey=()=> 'seasonal-canopy';
     mat.onBeforeCompile=shader=>{
       Object.assign(shader.uniforms,{canopySnow:snow,canopyTint:tint});
       shader.vertexShader='varying float skySide;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nskySide=normal.y;');
       shader.fragmentShader='varying float skySide; uniform float canopySnow; uniform vec3 canopyTint;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb*canopyTint,vec3(.74,.84,.95),canopySnow*smoothstep(.18,.76,skySide));');
     };
     variants.set(source,mat);
   }
   node.material=mat;
 });
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 let last=-1,local,spot;
 function tick(t,dt,s,indoors){
   local=s;snow.value=s.snow;tint.value.setHex([0xffe7f7,0xe7ffd2,0xffa961,0xc1d7ff][s.season]);
   const flash=s.storm&&!quiet.matches&&s.age%19000<310;
   bolt.visible=flash&&!indoors;
   light.intensity=bolt.visible?.69*(1-(s.age%19000)/310):0;
   if(flash){
     const event=Math.floor(explore.serverTime/19000);
     if(last!==event){
       last=event;
       bolt.position.set(p.x+Math.sin(event)*29,0,p.z-41);
       light.position.set(p.x,16,p.z-6);
       audio.chirp(96,28,1.8,indoors?.021:.064,.45);
       audio.chirp(57,32,1.4,indoors?.016:.043,.77);
     }
   }
   lights.visible=s.night&&!indoors&&!s.storm&&s.weather!=='Snow';
   if(lights.visible){
     const x=Math.floor(p.x/36),z=Math.floor(p.z/36);
     for(let i=0;i<data.length;i+=3){
       data[i]=x*36+18+Math.sin(i*3.7)*28+Math.sin(t+i)*1.7;
       data[i+1]=1.7+1.33*Math.sin(t*.7+i*17);
       data[i+2]=z*36+18+Math.cos(i*5.1)*28+Math.sin(t*.55+i);
     }
     lights.material.opacity=.68+.29*Math.sin(2*t);points.attributes.position.needsUpdate=true;
   }
   for(const {x,z,a,roof} of shelters){
     if(!a)continue;
     a.visible=dist(a.position,p)<56;if(roof)roof.visible=dist(p,{x,z})<64;
     const v=a.position,dx=x+(s.storm?0:7+2*Math.sin(t*.47+x))-v.x,dz=z+(s.storm?0:5+3*Math.cos(t*.36+z))-v.z;
     const d=Math.hypot(dx,dz),k=Math.min(1,dt*(s.storm?5:1.3)/Math.max(d,.01));
     v.x+=dx*k;v.z+=dz*k;v.y=s.storm?.04+.035*Math.sin(t*26):.04;
     if(d>.03)a.rotation.y=Math.atan2(dx,dz);
   }
   spot=treasure(s.slot);
   const open=s.weather==='Rainbow'&&m.cache!==s.slot;
   for(const obj of [chest,glow])if(obj){
     obj.visible=open;obj.position.set(spot.x,obj===glow?4.6+.26*Math.sin(3*t):1,spot.z);obj.rotation.y=t*.63;
   }
 }
 function prompt(){
   if(local.weather!=='Rainbow'||m.cache===local.slot||dist(p,spot)>3.5)return false;
   show('At the end of the rainbow','Open treasure',()=>{
     const old=m.cache;
     if(old===local.slot||Math.floor(explore.serverTime/WEATHER_MS)!==local.slot)return;
     m.cache=local.slot;
     if(!explore.commit(80)){m.cache=old;return announce('Check save storage');}
     learn(3);audio.playCollect(6);announce('Rainbow treasure · +80 house points');
   });
   return true;
 }
 return {tick,prompt};
}
