import {kitten} from './creatures.js';
import {place,batch} from './world-models.js';
import {dist} from './island-rules.js';
import {routine} from './horizon-rules.js';
import {zones} from './district-rules.js';
export function commonsLife(c){
 const {T,cat,world}=c,p=cat.position;
 const m=new T.Group();m.userData.passable=true;world.add(m);
 const put=(name,x,z,h,y=0,base=m)=>{
   const g=place(base,name,x,y,z,h);if(g)g.userData.passable=true;return g;
 };
 const flock=Array.from({length:5},(_,i)=>put('duck',0,0,i?.68:1.48));
 const squirrel=put('squirrel',-77,-40,1.2),nut=put('acorn',-71,-42,.53);
 const wings=Array.from({length:8},()=>put('butterfly',0,0,[.65,.3,.65]));
 const residents=[0xd48a55,0x78768e,0xf9dfcf].map(color=>{const g=kitten(T,color);m.add(g);return g;});
 const corners=[['cat-house',-19,18],['potting-bench',-24,6],['market-stall',-40,24],['porch-swing',-34,26]];
 for(const [name,x,z] of corners)put(name,x,z,3.5);
 const sites=zones.map(([x,z],i)=>put(['apple-tree','snowy-cabin','gazebo','lighthouse-small','crystal-cluster-magic'][i],x+5,z-3,6.5));
 const flowers=new T.Group(),winter=new T.Group();m.add(flowers,winter);
 for(let i=0;i<38;i++)put(i%2?'daisy-patch':'lavender-bush',55+Math.sin(i*5)*i*.24,-36+Math.cos(i*5)*i*.24,.87,0,flowers);
 batch(T,flowers);
 for(let i=-1;i<=1;i++)put(i?'candy-cane':'snowy-pine-tree',13+i*3,10,i?[2,2,2]:8,0,winter);
 for(let i=0;i<10;i++)put('star-lantern',13+Math.cos(i*2)*1.44,10+Math.sin(i*2)*1.44,.65,2+i*.39,winter);
 batch(T,winter);
 const leaves=new T.InstancedMesh(new T.OctahedronGeometry(.19),new T.MeshStandardMaterial({color:0xe98130}),65);
 leaves.frustumCulled=false;m.add(leaves);const d=new T.Object3D();
 let near;
 function tick(t,dt,sky){
   const winterTime=sky.season===3;
   flowers.visible=sky.season===0&&Math.hypot(p.x-55,p.z+36)<50;
   winter.visible=winterTime&&Math.hypot(p.x-13,p.z-10)<52;
   leaves.visible=sky.season===2&&!c.sheltered();
   if(leaves.visible){
     for(let i=0;i<65;i++){
       d.position.set(p.x+13*Math.sin(i*27)+Math.cos(t+i),(i*3.22+13-t*1.45%13)%13,p.z+12*Math.sin(i*11)+Math.sin(t+i));
       d.rotation.set(t,i*.5,t*1.8+i);d.scale.set(1,.17,.59);d.updateMatrix();leaves.setMatrixAt(i,d.matrix);
     }
     leaves.instanceMatrix.needsUpdate=true;
   }
   sites.forEach((g,i)=>{if(g)g.visible=!!(c.s().city.restored&1<<i)&&dist(g.position,p)<64;});
   near=null;
   const minute=(c.now()%720000)/500;
   residents.forEach((g,i)=>{
     const v=routine(minute,i),u=routine(minute+.12,i);
     g.position.set(v.x+i*.96,0,v.z+i*.54);
     const range=dist(p,g.position);
     g.visible=v.task!=='Sleeping'&&range<42;
     if(!g.visible)return;
     g.rotation.y=v.task==='On the way'?Math.atan2(u.x-v.x,u.z-v.z):Math.atan2(p.x-g.position.x,p.z-g.position.z);
     if(range<3.2&&(!near||near.range>range))near={range,name:['Poppy','Clover','Biscuit'][i],task:v.task};
   });
   flock.forEach((g,i)=>{
     if(!g)return;
     const a=t*.21-i*.18;
     g.position.set(83+11*Math.sin(a),winterTime?.2:.09+.06*Math.cos(t*3+i),45+7*Math.cos(a)+.49*(i%2));
     g.rotation.y=Math.atan2(11*Math.cos(a),-7*Math.sin(a));g.visible=!sky.storm&&dist(p,g.position)<45;
   });
   if(squirrel&&nut){
     const a=t%14,x=-81+10*Math.min(1,a/4,(14-a)/5),z=-42;
     squirrel.position.set(x,.1*Math.abs(Math.sin(7*t)),z);squirrel.rotation.y=a<9?1.57:-1.57;
     nut.position.set(a<6?-71:x-.42,a<6?.06:.56,z);
     squirrel.visible=nut.visible=!sky.night&&dist(p,squirrel.position)<35;
   }
   wings.forEach((g,i)=>{
     if(!g)return;
     const a=i*2.4+t*.74;
     g.position.set(55+Math.sin(a)*(i+1),1.5+Math.cos(2*a),-36+Math.cos(a)*(i+1));
     g.rotation.set(.14,a+1.57,.48*Math.sin(t*16+i));g.visible=!winterTime&&!sky.night&&!sky.storm&&dist(p,g.position)<38;
   });
 }
 return {tick,prompt(){
   if(!near||c.blocked())return false;
   const {name,task}=near;
   c.show(name+' · '+task,'Say hello',()=>{cat.showEmote('♡');c.announce(name+' · '+(task==='Shopping'?'They have fresh mint today!':'Meet me on the swing before sundown.'));});return true;
 }};
}
