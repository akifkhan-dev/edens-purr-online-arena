import {aid,disasters} from './district-rules.js';
import {room} from './crossing-world.js';
import {buddy} from './creatures.js';
import {label} from './willow-art.js';
import {batch} from './world-models.js';
import {block} from './trail-rides.js';
import {events,posts,response,interval,schedule,rescue,has,pieces,rooms} from './trail-rules.js';
import {dist} from './island-rules.js';

function grove(T,r,biome){
 const tree=['oak-tree','glowing-mushroom-cluster','cherry-blossom-tree','palm-tree','snowy-pine-tree','ruin-archway'][biome];
 for(let i=0;i<32;i++){
   const a=2.4*i,d=23+i%7;
   const species=i%3===0?tree:biome===4?'snowy-pine-tree':i%3===1?'pine-tree':'maple-tree';
   r.put(species,d*Math.sin(a),d*Math.cos(a),6+i%7);
   if(i%2===0)r.put(biome===4?'small-rock-set':'fern',18*Math.sin(a),18*Math.cos(a),1+i%3);
 }
 batch(T,r.floor);
}

export function emergency(c,group,restore=false){
 const {T}=c,slot=group?.slot??schedule(c.now()).slot,index=slot%(restore?5:6),tasks=restore?aid:response;
 const r=room(c,(restore?disasters:events)[index],'Answer the three calls in order · Meet at the supply tent',index===3?3:0,0xb1c4dc);
 grove(T,r,index===3?3:0);
 let step=group?.step||0,count=0,waiting=false,paid=(restore?c.s().city.fix:c.s().incident)>=slot;
 const socket=c.socket(),remaining=()=>Math.ceil(((slot+1)*interval-c.now())/1000);
 function update(data){
   if(data.key!==group.key)return;
   if(data.actor===socket.id)count++;
   step=data.step;c.audio.playCollect(step);
 }
 if(group)socket.on('outing:helped',update);
 r.stop=()=>socket?.off('outing:helped',update);
 const main=r.put((restore?['mountain-peak','iceberg','roman-ruins','shipwreck','boulder-rock-set']:['oak-tree','covered-bridge','hot-air-balloon','pirate-sloop','timber-frame-house','steam-train'])[index],0,-16,[15,11,15]);
 const friend=r.person(1,-12,0xf9b366);
 const flood=!restore&&index===4?block(T,r.floor,0,.1,-12,24,.15,10,0x40bbd9):null;
 r.put('dome-tent',0,18,4);
 const active=()=>!paid&&remaining()>0;
 for(const [i,[x,z]] of posts.entries()){
   const [verb,id]=tasks[index][i];
   const item=r.put(id,x,z-2.4,[3,2.6,3]);if(item)item.userData.passable=true;
   r.action(x,z,()=>verb+' · '+remaining()+'s',verb,async()=>{
     if(waiting||!active())return;
     if(!group){step++;count++;c.audio.playCollect(step);return;}
     waiting=true;
     try{
       const data=await socket.timeout(4000).emitWithAck('outing:help',{step:i});
       if(data.error)c.announce(data.error);else step=data.step;
     }catch{c.announce('Connection lost · Rejoin the rescue');}
     finally{waiting=false;}
   },()=>active()&&step===i,3.8);
 }
 r.action(0,14,'Finish the relief delivery','Deliver aid',()=>{
   const draft=structuredClone(c.s());
   let reward;
   if(restore){
     if(draft.city.fix>=slot||schedule(c.now()).slot!==slot)return;
     draft.city.fix=slot;draft.city.restored|=1<<index;reward=70;
   }else reward=rescue(draft,slot,c.now());
   if(!reward||paid)return;
   const pts=reward+count*10;
   if(c.write(s=>Object.assign(s,draft),pts)){
     paid=true;c.outcome(true,'Relief delivered · +'+pts+' pts');c.learn(2);
   }
 },()=>active()&&step===3);
 r.tip=()=>paid?'Thank you, rescuer!':remaining()<=0?'Call ended · Check Island trails':(step<3?tasks[index][step][0]:'Return to camp')+' · '+remaining()+'s';
 r.move=(t,dt)=>{
   if(restore&&main){main.position.y=-step*2;main.visible=step<3;}
   if(main&&!restore){
     if(index===2)main.position.y=step===3?0:6+Math.sin(t);
     if(index===1)main.rotation.z=(3-step)*.14;
     if(index===3&&step===3)main.position.x+=dt*6;
   }
   if(flood)flood.position.y=.13-step*.048;
   if(index===0)friend.position.y=Math.max(0,6-step*3);
   if(step===3){friend.position.x=Math.sin(t)*2;friend.position.z=Math.min(12,friend.position.z+dt*4);}
 };
 return r;
}

export function studioVisit(c,h,index,party){
 const {T}=c,roof=index===3;
 const r=room(c,rooms[index]+(party?' · House party':''),party?'Gather around the piano and dance together':'Design your rooms in Island trails',2,roof?0xffc986:0xffe4cf);
 r.spawn={x:0,z:8};
 if(roof)r.floor.children[0].position.y=-7.9;
 const wall=[0x457c73,0xc68892,0x34385b,0xffdd9f][h.wall],wood=[0xd79458,0x74c5ba,0xe9d1b9,0x81544a][h.floor];
 for(let j=0;j<20;j++){
   const tile=block(T,r.floor,0,.05,j-9.5,24,.12,.985,wood);
   if(j%2)tile.material.color.multiplyScalar(.91);
 }
 for(const side of [-1,1]){
   block(T,r.floor,12*side,roof?.55:2.7,0,.36,roof?1:5.5,20,wall);
   if(!roof)for(let z=-8;z<10;z+=4)r.put('round-window',11.74*side,z,2,-side*Math.PI/2,2);
 }
 block(T,r.floor,0,roof?.55:2.7,-10,24,roof?1:5.5,.35,wall);
 if(!roof){
   for(let i=-11;i<=11;i++)block(T,r.floor,i,2.75,-9.79,.045,5.45,.02,0xffe8bc);
   for(const x of [-7,0,7])r.put('bay-window',x,-9.6,2.5,0,1.7);
 }else{
   r.put("pergola",0,-6,[10,6,6]);r.put("garden-lantern",-6,-4,2);r.put("garden-lantern",6,-4,2);
   for(let j=0;j<18;j++)r.put(j%2?'clock-tower':'timber-frame-house',25*Math.sin(j*2.4),25*Math.cos(j*2.4),10+j%9,0,-8);
   for(const x of [-10,10])for(const z of [-8,-3,2,7])r.put('flower-planter',x,z,1.5);
 }
 const fish=[];
 for(const [area,id,x,z,turn] of h.items){
   if(area!==index)continue;
   const model=r.put(pieces[id],x,z,[4.1,id===6?1.85:3.7,3.6],turn*Math.PI/4,.12);
   if(model)model.userData.passable=true;
   if(id===5){const f=r.put('clownfish',x,z,.34,0,1.26);if(f)fish.push([f,x,z,turn*Math.PI/4]);}
 }
 let dance=-10;
 if(party){
   for(let j=-5;j<=5;j++)r.put('star-lantern',j*2,-8,1.1,0,5+.45*Math.cos(j));
   r.put('upright-piano',6,7,2.8,Math.PI);
   const socket=c.socket();
   const play=key=>{
     if(key!==party.key)return;
     dance=c.now();for(let i=0;i<6;i++)c.audio.chirp([392,494,587,659,587,494][i],494,.33,.05,i*.22);
     c.cat.showEmote('♪');
   };
   socket.on('outing:chord',play);r.stop=()=>socket.off('outing:chord',play);
   r.action(3,6,'House concert','Play a tune',()=>socket.emit('outing:music'));
 }
 r.surface=()=>.12;
 r.move=t=>{
   const p=c.cat.position;p.x=Math.max(-11.2,Math.min(11.2,p.x));p.z=Math.max(-9.3,Math.min(9.3,p.z));
   for(const [f,x,z,a] of fish){
     const u=Math.sin(t*1.7);f.position.set(x+Math.cos(a)*u,1.24+.18*Math.sin(t),z-Math.sin(a)*u);
     f.rotation.y=a+Math.sign(Math.cos(t*1.7))*1.57;
   }
 };
 r.after=()=>{if(c.now()-dance<3000)c.cat.visualGroup.rotation.z=.2*Math.sin(c.now()*.014);};
 return r;
}

export function camp(c,biome,group){
 const {T,cat}=c,r=room(c,'Lantern camp','Pitch a tent, light a fire and stay until dawn',biome,0x251f50);
 grove(T,r,biome);
 const tent=r.put('dome-tent',-6,-4,4.1),fire=r.put('campfire',0,0,1.75);
 const plate=r.put('fish-plate',2,0,1);
 const light=new T.PointLight(0xff963d,0,17);r.floor.add(light);light.position.set(0,2,0);
 r.put('moss-log-bench',5,2,1.3,Math.PI/2);
 const pet=c.explore.state.life?.active;
 if(pet>=0){const m=buddy(T,pet);r.floor.add(m);m.position.set(-3,0,1);}
 if(c.s().hatch&&c.s().hatch<=c.now())r.put('snowy-owl',5,2,1.4,0,1.35);
 const start=group?.start??c.now(),night=Math.floor(start/720000),surprise=night%3;
 const visitor=r.put(['fox','deer','rabbit'][surprise],13,-8,2);
 const gift=r.item(['feather-collectible','leaf','gem'][surprise],6,-6,1.45);
 let stage=group?.step??0,since=group?.since??0,rest=0;
 const socket=c.socket();
 function progress(data){
   if(group&&data.key!==group.key||stage>=4||data.step<=stage)return;
   stage=data.step;since=data.since;
   if(stage===2)c.audio.chirp(130,310,.55,.045);
   if(stage===4)cat.showEmote('♡');
 }
 async function help(){
   if(!group)return progress({step:stage+1,since:c.now()});
   try{
     const result=await socket.timeout(4000).emitWithAck('outing:camp',{step:stage});
     if(result.error)c.announce(result.error);
   }catch{c.announce('Connection lost · Rejoin the camp.');}
 }
 if(group)socket.on('outing:fire',progress);
 r.stop=()=>{socket?.off('outing:fire',progress);document.body.classList.remove('camp-night');};
 const at=(i)=>()=>stage===i;
 r.action(-6,0,'A clearing beneath the stars','Pitch tent',help,at(0));
 r.action(0,3,'Gather dry wood','Light fire',help,at(1));
 r.action(0,3,'Dinner by the fireside','Roast fish',help,at(2));
 r.action(0,3,()=>c.now()-since<2400?'Almost ready…':'Golden and crisp','Share supper',()=>{
   if(c.now()-since>=2400)help();else c.announce('Let it roast a little longer.');
 },at(3));
 r.action(-6,0,'Watch the sky change','Sleep until dawn',()=>{stage=5;r.seated=true;document.body.classList.add('camp-night');rest=0;c.clear();},at(4));
 r.action(6,-6,'A visitor left a gift','Discover',()=>{
   const fresh=c.s().night<night,points=fresh?50:0;
   if(c.write(s=>{if(fresh){s.nights++;s.night=night;}s.visitor|=1<<surprise;},points)){
     stage=7;c.announce(['Fox feather','Deer charm','Rabbit crystal'][surprise]+(fresh?' · +50 pts':' · Already rewarded this night'));
   }
 },at(6));
 const stars=[];
 for(let i=0;i<90;i++){
   const point=new T.Mesh(new T.SphereGeometry(i%9?.056:.115,5,4),new T.MeshBasicMaterial({color:0xffefa9}));
   point.position.set(Math.sin(i*67)*29,5+(i*31)%22,-18-(i%16));stars.push(point);r.floor.add(point);
 }
 const streak=block(T,r.floor,0,12,-24,4,.08,.08,0xfff6dc);streak.rotation.z=-.4;
 const sparks=Array.from({length:16},(_,i)=>{
   const spark=block(T,r.floor,0,0,0,.045,.11,.045,0xffc265);
   spark.material.emissive.setHex(0xff792b);return spark;
 });
 const nightSky=new T.Color(0x251f50),dawn=new T.Color(0xffc89e);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 r.move=(t,dt)=>{
   if(stage===5){rest+=dt;cat.velocity.set(0,0,0);if(rest>=8){stage=6;r.seated=false;document.body.classList.remove('camp-night');}}
   sparks.forEach((g,i)=>{
     const f=(t*.56+i/16)%1;g.visible=stage>=2&&!reduced;
     g.position.set(.76*Math.sin(i+t)+f*.45,1+f*3,.67*Math.cos(i));g.scale.setScalar(1-f);
   });
   const blend=Math.min(1,Math.max(0,(rest-3)/5));
   r.scene.background.copy(nightSky).lerp(dawn,blend);r.scene.fog.color.copy(r.scene.background);
   for(const obj of stars)obj.visible=blend<.6;
   if(tent)tent.visible=stage>0;if(fire)fire.visible=stage>1;if(plate)plate.visible=stage===3;
   light.intensity=stage>=2?2.8+.22*Math.sin(t*14):0;
   const a=((c.now()-start)%4700)/4700;streak.visible=blend<.6&&!reduced;streak.position.set(-23+55*a,24-a*21,-24);
   if(visitor){visitor.visible=stage>=5;visitor.position.x=14-rest;}
   if(gift)gift.visible=stage===6;
 };
 r.camera=cam=>{
   if(stage!==5)return false;
   const a=reduced?0:.35*Math.sin(rest*.52);
   cam.position.set(19*Math.sin(a),4.4,19*Math.cos(a));cam.lookAt(-2,5.6,-7);return true;
 };
 Object.defineProperty(r,'guided',{get:()=>stage===5});
 r.tip=()=>stage===5?'A shooting star crosses the ridge…':stage===7?'Morning at camp':stage===6?'Follow the visitor':'Camp · '+(stage+1)+'/5';
 return r;
}

export function legends(c){
 const {T,cat}=c,unlocked=c.s().story===4;
 const r=room(c,unlocked?'Sanctuary of the First Paws':'Adam & Eve',unlocked?'Call both guardians at the crown':'Stay close to Adam · Catch Eve · Return the star key',0,0x665589);
 grove(T,r,0);
 const adam=r.person(-3,10,0x8f939f,{eye:0xf4ae44});
 const eve=r.person(12,0,0xffe4c9,{pattern:1,patch:0xe58935,eye:0x60a772});
 const key=r.item('key',0,0,1.2);
 const trail=[[-12,6],[-14,-8],[-5,-14],[4,-12]],escape=[[14,6],[5,16],[-12,9],[-12,-5],[9,-4]];
 const sign=(g,text)=>{const sprite=label(T,r.floor,text,3.6);g.add(sprite);sprite.position.set(0,2.6,0);};
 sign(adam,'Adam');sign(eve,'Eve');
 r.put('enchanted-glowing-tree',0,-21,15);r.put('ruin-archway',4,-15,7);
 const door=r.put('magic-portal',0,-10,6);
 const decoys=escape.map(([x,z])=>r.item('yarn-ball',x,z,1.2));
 let i=0,j=0,chase=0;
 const state=()=>c.s().story;
 if(state()>=2)adam.position.set(4,0,-12);
 if(state()===3)eve.position.set(6,0,-12);
 function advance(stage,text,amount=0){
   if(c.write(s=>s.story=stage,amount)){c.announce(text);c.learn(3);return true;}
 }
 function walk(g,[x,z],speed){
   const p=g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
   if(d<=.2)return true;
   g.rotation.y=Math.atan2(dx,dz);p.x+=dx*Math.min(1,speed/d);p.z+=dz*Math.min(1,speed/d);
   return false;
 }
 r.action(-3,10,'Adam · I hear the old city singing.','Follow Adam',()=>advance(1,'Adam · Stay near me. The roots remember us.'),()=>state()===0);
 r.action(4,-12,'The inscription names Adam and Eve, the first guardians.','Lift star key',()=>{
   if(advance(2,'Eve stole the key! Ignore the yarn and catch her.'))eve.position.set(9,0,-8);
 },()=>state()===1&&i===4);
 r.action(4,-12,'Adam · The seal needs all three underground shrines.','Restore key',()=>{
   if(c.s().stations!==7)return c.announce('Visit all three shrines on the Underbough railway.');
   if(advance(4,'Eve · We kept it safe for you. The sanctuary is yours! +150 pts',150))c.swap(legends(c));
 },()=>state()===3);
 if(unlocked){
   for(const k of [-1,1]){
     r.put('sky-island-waterfall',k*15,-10,14);r.put('cherry-blossom-tree',k*10,5,12);
     r.put('koi-fish-pond-small',k*10,-2,1);
   }
   r.put('garden-arbor',0,3,6);r.put('porch-swing',-7,9,4);r.put('crown',0,-4,1.5);
   r.action(0,-2,'The guardians remember you','Call both cats',()=>{chase=12;cat.showEmote('♡');});
 }
 const standard=r.prompt;
 r.prompt=()=>{
   if(state()===2){
     const close=dist(cat.position,eve.position)<3.6;
     c.show('Catch Eve · '+Math.ceil(dist(cat.position,eve.position))+' m',close?'Recover key':'',()=>{
       if(close&&advance(3,'Eve · You found me! Bring the three seals to Adam.'))eve.position.set(6,0,-12);
     });return;
   }
   standard();
 };
 r.tip=()=>state()===1&&i<4?'Follow Adam · '+Math.ceil(dist(cat.position,adam.position))+' m':state()===4?'Sanctuary · Call the guardians':state()===3?'Return to Adam':'Look for Adam';
 r.move=(t,dt)=>{
   if(door)door.visible=state()===4;
   if(state()===1&&i<4&&dist(adam.position,cat.position)<9&&walk(adam,trail[i],dt*4.8))i++;
   if(state()===2&&walk(eve,escape[j],dt*6.4)){j=(j+1)%escape.length;c.audio.playCollect(1);}
   if(key){key.visible=state()>=1&&state()<4;key.position.copy(state()===2?eve.position:state()===3?cat.position:adam.position);key.position.y+=3.2;}
   decoys.forEach((y,k)=>{if(y){y.visible=state()===2&&k!==j;y.position.y=1+Math.sin(t*4+k)*.55;}});
   if(chase>0){chase-=dt;for(const [g,k] of [[adam,-1],[eve,1]])walk(g,[cat.position.x+k*2,cat.position.z-1],dt*6);}
 };
 return r;
}
