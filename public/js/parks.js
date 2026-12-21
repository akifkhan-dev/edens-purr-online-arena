import {place} from './world-models.js';
import {kitten} from './creatures.js';
import {dist} from './island-rules.js';
import {citizens,rare,seasonAlert} from './district-rules.js';
import {studio} from './island-art.js';
import {room} from './crossing-world.js';

export function parks(c){
 const {T,world,cat,explore,now,show,announce}=c,p=cat.position;
 const life=()=>c.s().city,save=(change,pts=0)=>c.write(a=>change(a.city),pts);
 const put=(id,x,z,h,y=0)=>{const m=place(world,id,x,y,z,h);if(m)m.userData.passable=true;return m;};
 const nest=put('tree-stump',-64,-24,1.6),bird=put('bird',-64,-24,.9,1.75);
 const twigs=new T.InstancedMesh(new T.CylinderGeometry(.036,.043,.69,5),new T.MeshStandardMaterial({color:0x815339}),24);
 const twig=new T.Object3D();
 for(let i=0;i<24;i++){
   const a=i*2.4;twig.position.set(-64+.59*Math.cos(a),1.61+i*.009,-24+.59*Math.sin(a));
   twig.rotation.set(0,-a,0);twig.rotateX(1.57);twig.updateMatrix();twigs.setMatrixAt(i,twig.matrix);
 }
 twigs.frustumCulled=false;world.add(twigs);
 const eggs=[-1,0,1].map(i=>put('easter-egg',-64+i*.34,-24,.36,1.64));
 const bunny=put('rabbit',-69,-25,1.35),den=put('cave-entrance',-71,-25,2.5);
 const pond=put('koi-fish-pond-small',-40,32,[8,1.2,7]);
 const school=Array.from({length:6},()=>put('clownfish',78,47,.46,.19));
 const resident=kitten(T,0xe4af86);world.add(resident);resident.position.set(-5,0,5);
 const hazard=['mountain-peak','iceberg','roman-ruins','shipwreck','boulder-rock-set'].map(id=>put(id,0,0,[10,8,9]));
 const repaired=put('enchanted-glowing-tree',0,0,6);
 const phoenix=put('parrot',0,0,1.6),dragon=put('low-poly-dragon',0,0,2.1);
 const ghost=kitten(T,0xdbddff),fox=put('fox',0,0,1.7),rabbit=put('rabbit',0,0,1.35);
 const whale=new T.Group(),k=studio(T,whale);
 k.ball(0x5792af,0,.62,0,.9,.68,1.23);k.ball(0xc5eced,0,.42,.18,.87,.52,1.1);
 for(const i of [-1,1]){k.ball(0x2f2347,i*.45,.76,.96,.1,.1,.12);k.ball(0x5792af,i*.33,.81,-1.31,.58,.15,.42,i*.28);}
 k.finish();world.add(whale,ghost);
 const pets=[phoenix,dragon,ghost,fox,rabbit,whale];
 const destinations=[[-95,-30],[8,102],[-22,0],[-53,35]];
 const path=Array.from({length:7},()=>put('star-pickup',0,0,.55,.48));
 const chest=put('treasure-chest',-53,35,1.6),gate=put('ice-block',8,102,4),arch=put('magic-portal',-95,-30,5);
 const marks=new T.InstancedMesh(new T.CircleGeometry(.19,10),new T.MeshBasicMaterial({color:0x503227,transparent:true,opacity:.48}),32);
 const dummy=new T.Object3D();dummy.rotation.x=-Math.PI/2;marks.frustumCulled=false;marks.count=0;world.add(marks);
 let fear=0,last=-30,sticky=0,index=0,shake=0,wet=false,calm=0,lastStalk=0,at=0;
 const here={x:-69,z:-25},close=q=>dist(p,q)<3.2;
 function tick(t,dt,sky,moving){
   const s=life(),pet=s.pet,day=Math.floor(now()/86400000),night=Math.floor(now()/720000),a=seasonAlert(now());
   const [x,z]=a.site;
   for(const [i,g] of hazard.entries())if(g){
     g.visible=i===a.type&&s.fix!==a.slot&&Math.hypot(p.x-x,p.z-z)<68;
     if(g.visible)g.position.set(x,0,z);
   }
   if(repaired){repaired.visible=s.fix===a.slot;repaired.position.set(x,0,z);}
   resident.visible=s.met>0&&s.visit<night&&dist(p,resident.position)<18;
   const rainy=sky.weather==='Rain',hiding=sky.storm||sky.night||t<fear;
   if(bunny){
     if(!hiding&&dist(p,here)<4&&Math.hypot(cat.velocity.x,cat.velocity.z)>8&&s.trust<3){
       fear=t+8;save(v=>{v.scared++;v.trust=Math.max(0,v.trust-1);});
     }
     const u=Math.min(1,dt*4);bunny.position.x+=((hiding?-71:-68)-bunny.position.x)*u;
     bunny.position.y+=((hiding?-2:.08+.08*Math.sin(t*4))-bunny.position.y)*u;
     bunny.visible=bunny.position.y>-.9&&dist(p,here)<42;
   }
   const age=s.nest?Math.min(1,(now()-s.nest)/240000):0;
   twigs.count=s.nest?Math.min(24,Math.floor(age*120)):0;
   twigs.visible=twigs.count>0&&Math.hypot(p.x+64,p.z+24)<35;
   eggs.forEach((g,i)=>{if(g)g.visible=age>=(i+1)*.25;});
   if(bird){
     const flight=sky.storm?0:Math.min(1,Math.max(0,(8-dist(p,bird.position))*.1+(s.nest?0:.5)));
     const phase=t*.75;
     bird.position.set(-64+flight*6*Math.cos(phase),1.75+flight*3,-24+flight*6*Math.sin(phase));
     bird.rotation.y=-phase;
     const dx=bird.position.x-p.x,dz=bird.position.z-p.z;
     if(moving&&cat.instinct&&Math.hypot(dx,dz)<8&&dx*cat.velocity.x+dz*cat.velocity.z>0){
       cat.instinct[3]=Math.max(cat.instinct[3],.7);
       cat.headGroup.rotation.x=-.19;
     }
     if(moving&&dist(p,bird.position)<4&&t>lastStalk+9){
       lastStalk=t;cat.showEmote('!');cat.headGroup.rotation.x=-.3;
     }
   }
   school.forEach((g,i)=>{
     if(!g)return;
     const a=t*.27+i*.45+sky.hour*.4;
     if(pond&&sky.night&&i<4)g.position.set(-40+1.9*Math.sin(a),.65+.06*Math.cos(a*3),32+1.4*Math.cos(a));
     else g.position.set(83+12*Math.sin(a),.12+.12*Math.cos(3*a),45+10*Math.cos(a));
     g.rotation.y=a+Math.PI/2;g.visible=!sky.storm&&sky.season!==3&&dist(p,g.position)<34;
   });
   const puddle=rainy&&!c.sheltered();
   if(puddle)wet=true;
   if(wet&&!puddle&&!c.blocked()){wet=false;shake=.9;sticky=7;}
   if(shake>0){
     shake-=dt;cat.visualGroup.rotation.z+=.15*Math.sin(39*t);cat.headGroup.rotation.y+=.19*Math.sin(39*t+.9);
   }
   if(moving&&(puddle||sticky>0)&&t-last>.16){
     last=t;sticky--;dummy.position.set(p.x+.33*(index%2?1:-1),p.y+.044,p.z);
     dummy.updateMatrix();marks.setMatrixAt(index++%32,dummy.matrix);marks.count=Math.min(32,index);marks.instanceMatrix.needsUpdate=true;
   }
   if(!puddle&&t-last>12)marks.count=index=0;
   const next=Array.from(c.peers.values()).find(q=>q.course===-1&&dist(q,p)<4);
   calm=!moving&&next&&!c.blocked()?calm+dt:0;
   if(calm>5&&calm<13)cat.homePose=[0,1,0,calm-5];
   pets.forEach((g,i)=>{
     if(!g)return;
     g.visible=i===pet;if(!g.visible)return;
     const dx=p.x+2.55*Math.cos(cat.rotationY)-g.position.x,dz=p.z-2.55*Math.sin(cat.rotationY)-g.position.z;
     const k=Math.hypot(dx,dz)>10?1:1-Math.exp(-4*dt);
     g.position.x+=dx*k;g.position.z+=dz*k;g.position.y=p.y+([0,2,5].includes(i)?1.95+.25*Math.sin(2*t):.04);
     if(dx*dx+dz*dz>.15)g.rotation.y=Math.atan2(dx,dz);
   });
   if(pet===4&&p.y>1.4)cat.velocity.y=Math.max(-2.5,cat.velocity.y);
   const goal=destinations[pet];
   path.forEach((g,i)=>{
     if(!g)return;
     g.visible=!!goal&&pet!==2&&!(s.secret&(1<<pet));if(!g.visible)return;
     const dx=goal[0]-p.x,dz=goal[1]-p.z,f=Math.min(1,(i+1)*2/Math.max(1,Math.hypot(dx,dz)));
     g.position.set(p.x+dx*f,.5+.12*Math.sin(t*3+i),p.z+dz*f);
   });
   if(arch)arch.visible=pet===0;
   if(gate)gate.visible=!(s.secret&2);
   if(chest)chest.visible=pet===3&&!(s.secret&8);
 }
 function prompt(){
   if(c.blocked()||p.y>2.6)return false;
   const s=life(),pet=s.pet,night=Math.floor(now()/720000),a=seasonAlert(now());
   if(resident.visible&&close(resident.position)){
     const i=[0,1,2,3].filter(i=>s.met&1<<i);
     show(citizens[i[night%i.length]]+' stopped by with a gift','Welcome',()=>{
       if(save(v=>v.visit=night,12))announce('A welcome gift · +12 pts');
     });return true;
   }
   if(close(here)){
     show('A rabbit remembers your footsteps · '+s.trust+'/5','Offer carrots',()=>{
       if(save(v=>{v.trust=Math.min(5,v.trust+1);},-3)){fear=0;announce(life().trust>=3?'Golden fox unlocked!':'Rabbit trust +1');}
     });return true;
   }
   if(nest&&close(nest.position)){
     show('A nest in the fork of a stump',s.nest?'Watch eggs':'Bring twigs',()=>{
       if(!s.nest)save(v=>v.nest=now());else announce(Math.min(3,Math.floor((now()-s.nest)/60000))+' eggs in the nest');
     });return true;
   }
   if(s.fix!==a.slot&&Math.hypot(p.x-a.site[0],p.z-a.site[1])<7){
     show('A damaged landmark','Restore',c.restore);return true;
   }
   const g=destinations[pet];
   if(g&&pet!==2&&!(s.secret&1<<pet)&&Math.hypot(g[0]-p.x,g[1]-p.z)<4){
     show(rare[pet][0],['Reveal path','Melt gate','','Dig treasure'][pet],()=>{
       if(save(v=>v.secret|=1<<pet,60))announce('Hidden cache · +60 pts');
     });return true;
   }
   return false;
 }
 return {tick,prompt};
}
