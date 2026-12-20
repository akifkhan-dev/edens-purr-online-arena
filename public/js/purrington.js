import {room} from './crossing-world.js';
import {label} from './willow-art.js';
import {block} from './trail-rides.js';
import {studioVisit} from './trail-stories.js';
import {citizens,visit,clinic} from './district-rules.js';
import {batch} from './world-models.js';
import {dist} from './island-rules.js';

export function purrington(c,spawn){
 const {T,cat,now,announce}=c,s=()=>c.s().city;
 const night=c.sky()?.night,r=room(c,'Purrington',night?'Midnight market · Look for the violet lamps':'Main Street · Subway at either end',5,night?0x182747:0x9cd2ed);
 r.r.id=clinic.course;r.private=false;r.shared=true;
 const box=(...args)=>block(T,r.floor,...args);
 const signs=[];
 const sign=(text,x,y,z,width=6)=>{const g=label(T,r.floor,text,width);g.position.set(x,y,z);signs.push([g,width]);return g;};
 const action=(x,z,title,name,run,active)=>r.action(x,z,title,name,run,active,3.5);
 const save=(fn,pts=0)=>c.write(a=>fn(a.city),pts);
 const player=cat.position;
 r.spawn=spawn||{x:0,z:10};
 box(0,0,0,12,.06,58,0x38455a);
 for(const k of [-1,1]){
   box(k*6,.08,0,.2,.16,56,0xffc459);
   for(let j=-21;j<=21;j+=7)r.put('lantern-post',k*6.5,j,4);
 }
 for(let i=-25;i<=25;i+=3)box(0,.045,i,.15,.018,1.55,0xffe4bb);
 for(let x=-5;x<6;x+=1.35)box(x,.05,0,.75,.03,3,0xfff1d3);
 const lots=[
   ['Moonrise flats','art-deco-skyscraper'],['Paw Mall','mansion'],['Cinema','tea-house'],['Rooftop café','bakery'],
   ['Arcade','ice-cream-parlor'],['City Hospital','stone-house'],['Vet clinic','cat-house'],['Seaview flats','skyscraper']
 ];
 const arcade=()=>c.swap(chase(c));
 function apartment(id){
   const i=id===0?0:1;
   if(!(s().flats&1<<i)){
     if(save(a=>a.flats|=1<<i,-140))announce('Keys collected · Furnish your flat in Cottage annex');
     return;
   }
   const h=c.s().house,which=i&&h.rooms&2?1:0;
   const apt=studioVisit(c,h,which,false);apt.r.name=lots[id][0];
   apt.action(0,7,'Lift','Street',()=>c.swap(purrington(c)));
   c.swap(apt);
 }
 const day=()=>Math.floor(now()/86400000);
 const needsHelp=()=>s().paid<day()&&s().quest<0;
 const open=[
   ()=>apartment(0),()=>c.borough.inventory(),()=>c.borough.screen(Math.floor(now()/60000)%2),
   ()=>c.swap(rooftop(c)),arcade,
   ()=>{if(s().quest===0&&save(a=>{a.quest=-1;a.paid=day();a.bonds[0]=Math.min(8,a.bonds[0]+2);},35))announce('Rumi’s medicine arrived · +35 pts');else announce('Rumi needs someone to pick up medicine. Look by the west crossing.');},
   ()=>{if(c.delivery())return c.deliver();if(s().trust>=5)return announce('Your rabbit is in excellent health.');if(save(a=>a.trust=Math.min(5,a.trust+1),-12))announce('Rabbit treated · Trust +1');},
   ()=>apartment(7)
 ];
 const verbs=['Enter','Browse shops','Watch film','Take lift','Laser chase','Deliver medicine','Treat rabbit · 12','Enter'];
 for(const [i,[title,model]] of lots.entries()){
   const side=i<4?-1:1,z=(i%4)*10-15;
   const g=r.put(model,side*17,z,[9,18,8.9],-side*Math.PI/2);
   if(g)g.userData.passable=true;
   r.floor.userData.barriers.push([side*17,z,7.8,8,0,10]);
   sign(title,side*12,4.4,z,6.8);
   action(i===6?clinic.x:side*10,i===6?clinic.z:z,title,()=>[0,7].includes(i)&&!(s().flats&(i?2:1))?'Buy · 140 pts':i===6&&c.delivery()?'Deliver crate':verbs[i],open[i]);
 }
 for(let i=0;i<20;i++){
   const a=i*Math.PI/10;r.put(i%2?'skyscraper':'art-deco-skyscraper',35*Math.cos(a),35*Math.sin(a),[11,15+i%5*5,10],-a);
 }
 const cars=[],lights=[];
 for(const side of [-1,1]){
   const car=r.put('go-kart',side*3,0,[3.4,2,4.2],side===1?Math.PI:0);if(car)cars.push({car,side,z:side*20});
   box(side*5.5,2,2*side,.18,4,.18,0x233047);
   lights.push(box(side*5.5,4,2*side,.7,1,.72,0xff493d));
   r.put('mine-entrance-tunnel',0,side*25,5,side===1?Math.PI:0);
   action(0,side*21,'Subway · '+(side===1?'South':'North'),'Ride across town',()=>{
     player.set(0,0,-side*17);cat.velocity.set(0,0,0);c.clear();announce('Next stop · '+(side===1?'North':'South')+' Station');
   });
 }
 const npcs=[];
 for(const [i,name] of citizens.entries()){
   const x=i<2?-9:9,z=i%2?10:-10;
   const npc=r.person(x,z,[0x9299ad,0xe7935a,0xede5c8,0x65576b][i]);
   npcs.push(npc);sign(name,x,3.8,z,3.8);
   action(x,z,()=>name+' · '+s().bonds[i]+'/8 ♥',()=>s().rivals&&i===1?'Make peace':i===0&&needsHelp()?'Help Rumi':'Chat',()=>{
     const repair=s().rivals&&i===1;
     const message=repair?'Maple · I’ll share the café with Rumi. Ghost cat unlocked!':i===0&&(needsHelp()||s().quest===0)?'Rumi · Take this parcel to City Hospital.':s().bonds[i]>=2?name+' · I left a surprise in PawMail.':name+' · See you at the crossing tomorrow!';
     if(save(a=>{
       visit(a,i,now());
       if(repair){a.rivals=0;a.reconciled=1;}
       if(i===0&&a.paid<day())a.quest=0;
     }))announce(s().rivals?'Rumi and Maple argued over the café. Talk to Maple to make peace.':message);
   });
 }
 r.put('market-stall',10,19,4);
 action(8,18,'Night market',night?'Browse':'Check hours',()=>night?c.market():announce('Return after dark for night trading.'));
 r.put('garden-arbor',-23,0,5,Math.PI/2);
 action(-22,0,'A narrow alley · Listen for a ghost','Enter secret room',()=>{
   if(s().pet!==2)return announce('Bring Ghost cat from Legendary companions.');
   const secret=room(c,'Whisper vault','Follow the lanterns',1,0x34224a);
   secret.put('magic-chest-glowing',0,-4,3);secret.action(0,-1,'Ghost cat found a cache','Open',()=>{
     if(s().secret&4)return announce('Already collected');
     if(save(a=>a.secret|=4,75))announce('+75 pts');
   });c.swap(secret);
 });
 batch(T,r.floor);
 r.move=(t,dt)=>{
   for(const [g,w] of signs){
     const d=dist(g.position,player),near=w<5?9:21;
     g.visible=d<near;
     if(g.visible){
       const size=Math.min(w,d*.34+1.5);
       g.scale.set(size,size*.22,1);
       g.material.opacity=Math.min(1,(near-d)/3);
     }
   }
   const red=t%11<4;
   for(const b of lights)b.material.color.setHex(red?0xff3525:0x48ff89);
   for(const car of cars){
     const {side,car:g}=car;
     if(!(red&&Math.abs(car.z*side-4)<.3)&&dist(g.position,player)>3.2)car.z-=side*dt*6;
     if(car.z*side< -22)car.z=22*side;
     g.position.z=car.z;
   }
   npcs.forEach((g,i)=>{g.rotation.y=Math.atan2(player.x-g.position.x,player.z-g.position.z);g.position.y=.05+.04*Math.sin(2*t+i);});
 };
 return r;
}
function rooftop(c){
 const r=studioVisit(c,{wall:1,floor:3,items:[[3,2,0,0,0],[3,1,3,0,6],[3,1,-3,0,2]]},3,false);
 r.r.name='Saffron · Rooftop café';r.r.hint='Order a meal or ride down';
 r.put('cake-slice',0,0,1,0,1.6);
 r.action(0,2,'Chef’s special','Order · 5 pts',()=>{
   if(c.write(a=>a.city.meal=c.now(),-5)){c.cat.showEmote('♡');c.announce('Supper · Faster walking for five minutes');}
 });
 r.action(0,8,'Lift','Street',()=>c.swap(purrington(c)));return r;
}
export function chase(c){
 const r=room(c,'Moonbeam Arcade','Catch five lights or shadows in 45 seconds',9,0x342456),{T,cat}=c;
 let hits=0,time=45,done=false;
 // Reflect the animated cat behind a glass panel without a second scene render.
 const frame=(x,y,w,h,color)=>block(T,r.floor,x,y,-16,w,h,.22,color);
 for(const x of [-5,5])frame(x,2.6,.28,5.4,0xffbc66);
 for(const y of [.13,5.2])frame(0,y,10,.26,0xffbc66);
 const glass=frame(0,2.6,10,5,0x99ceee);
 Object.assign(glass.material,{transparent:true,opacity:.25,depthWrite:false});
 block(T,r.floor,0,2.6,-28,15,6,.3,0x241b42);
 r.floor.userData.barriers.push([0,-16,10,.35,0,5.4]);
 // Build the arcade cabinets outside the moving target's path.
 for(const side of [-1,1]){
   for(let i=0;i<5;i++){
     const x=side*16,z=i*6-12,color=[0x58f9de,0xff6ea6,0xffda66][i%3];
     block(T,r.floor,x,2.4,z,2.3,4.8,3.25,0x25193d);
     const screen=block(T,r.floor,x-side*1.16,3.05,z,.12,1.92,2.68,color);
     screen.material.emissive.setHex(color).multiplyScalar(.55);
     block(T,r.floor,x-side*1.25,1.85,z,.84,.24,3.15,0x8967ce);
     r.put('game-token-set',x-side*1.35,z,1.04,0,2);
     r.floor.userData.barriers.push([x,z,3.25,3.25,0,5]);
   }
   for(let j=0;j<3;j++){
     r.put('energy-crystal',side*(6.3+1.35*j),-16,[1.55,5-j*1.2,1.6]);
     r.put('star-pickup',side*(2+j*3),-17,1.1,0,6.6+.7*Math.sin(j*2));
   }
 }
 batch(T,r.floor);
 const body=cat.bodyMesh;
 let reflect=()=>{};
 if(body){
   const copy=new T.Group(),parts=[];
   for(const source of [body,cat.hatMesh])source?.traverse(node=>{
     if(!node.isMesh)return;
     const piece=new T.Mesh(node.geometry,node.material);
     piece.onBeforeRender=node.onBeforeRender;piece.matrixAutoUpdate=false;
     parts.push([node,piece]);copy.add(piece);
   });
   r.scene.add(copy);
   const plane=new T.Matrix4().makeScale(1,1,-1).setPosition(0,0,-32);
   let seen=false;
   reflect=()=>{
     const {x,z}=cat.position;
     copy.visible=Math.abs(x)<4&&z<-7&&z>-16;
     if(!copy.visible)return;
     if(z<-11){
       cat.headGroup.rotation.z=.23*Math.sin(time*4);
       if(!seen){seen=true;cat.showEmote('?');}
     }
     for(const [node,piece] of parts){
       node.updateWorldMatrix(true,false);
       piece.visible=node===body||cat.hatMesh?.visible;
       piece.matrix.multiplyMatrices(plane,node.matrixWorld);
       piece.matrixWorldNeedsUpdate=true;
     }
   };
   // The player owns this material and geometry across scene switches.
   r.stop=()=>r.scene.remove(copy);
 }
 const spot=new T.Mesh(new T.CircleGeometry(1.14,36),new T.MeshBasicMaterial({color:0xff294a}));
 spot.rotation.x=-Math.PI/2;r.floor.add(spot);
 r.move=(t,dt)=>{
   reflect();if(done)return;
   time-=dt;spot.position.set(Math.sin(t*.49+2*hits)*12,.12,Math.cos(t*.61+hits)*11);
   if(time<=0){done=true;spot.visible=false;c.announce('Time up · Return to try again.');}
   else if(dist(cat.position,spot.position)<2.6){
     c.audio.playCollect(++hits);spot.material.color.setHex(hits%2?0x322940:0xff294a);
     if(hits===5){
       done=true;spot.visible=false;
       if(c.write(s=>s.city.laser++,c.s().city.laser?0:50))c.outcome(true,'Light catcher · Cloud bunny unlocked');
     }
   }
 };
 r.prompt=()=>c.show(done?'Run finished':hits+'/5 · '+Math.ceil(time)+'s · Chase the '+(hits%2?'shadow':'laser'),done?'Street':'',()=>c.swap(purrington(c)));
 return r;
}
