import {room} from './crossing-world.js';
import {batch,place} from './world-models.js';
import {block} from './trail-rides.js';
import {label} from './willow-art.js';
import {dist} from './island-rules.js';
import {dest,grovePlan} from './horizon-rules.js';

function forest(c){
 const r=room(c,dest[0],'Follow the five lanterns, then visit the heart tree',0,0x182949);
 const {trees,lights}=grovePlan(c.h().visits);
 r.scene.fog=new c.T.FogExp2(0x263e4c,.036);
 for(const [x,z,h,i] of trees)r.put(['pine-tree','maple-tree','willow-tree','birch-tree'][i],x,z,h);
 r.put('enchanted-glowing-tree',0,0,9);
 let step=0;
 const wisps=lights.map(([x,z],i)=>{
   r.put('glowing-mushroom-cluster',x,z,1.2);
   const lamp=r.put('fairy-lantern',x,z,1.7,0,2);
   r.action(x,z,()=> 'Forest song · '+step+'/5','Light lantern',()=>{
     c.audio.chirp(330+i*70,440+i*70,.42,.04);step++;
   },()=>step===i);
   return lamp;
 });
 const fire=new c.T.PointLight(0x82ffd4,2,10);r.floor.add(fire);
 r.move=t=>{
   wisps.forEach((v,i)=>{if(v){v.visible=i<=step;v.position.y=2+.33*Math.sin(t*2+i);}});
   const [x,z]=lights[step]||[0,0];fire.position.set(x,3,z);
 };
 r.action(0,3,'The tree remembers your song','Sing',()=>{step++;c.win(0,'Whisperwood');},()=>step===5);
 batch(c.T,r.floor);return r;
}
function fair(c){
 const {T,cat}=c,r=room(c,dest[1],'Restore power to both rides and take a turn on each',9,0x2a2046);
 let ride=-1,time=0,taken=0,power=0;
 r.ride=true;
 for(const i of [0,1]){
   const x=i?13:-13;
   r.put('dead-tree',x*1.35,10,9);
   r.put('crystal-ball',x,9,1.7);
   r.action(x,11,'Generator '+(i+1),'Reconnect',()=>{power|=1<<i;c.audio.playCollect(1);},()=>!(power&1<<i)&&ride<0);
   r.action(x,-1,i?'Moon carousel':'Lantern wheel','Ride',()=>{
     time=0;ride=i;r.guided=true;cat.velocity.set(0,0,0);
   },()=>!!(power&1<<i)&&ride<0);
 }
 const wheel=new T.Group();wheel.position.set(-13,9,-7);r.floor.add(wheel);
 const rim=new T.Mesh(new T.TorusGeometry(7, .24,8,64),new T.MeshStandardMaterial({color:0xd74251,emissive:0x4e1632}));wheel.add(rim);
 for(const s of [-1,1]){
   const stand=block(T,r.floor,-13+s*2.5,4.4,-8,.64,10,.7,0x53487e);stand.rotation.z=s*.48;
 }
 const cabins=[],horses=[];
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   const spoke=block(T,wheel,0,0,0,.14,14,.14,0xffc262);spoke.rotation.z=a;
   const g=new T.Group();wheel.add(g);g.position.set(7*Math.sin(a),-7*Math.cos(a),0);
   block(T,g,0,0,0,3.6,.35,2.8,0xf5ae61);
   for(const s of [-1,1])block(T,g,s*1.69,1,0,.17,2,.17,0x73daca);
   cabins.push(g);
   const horse=new T.Group();r.floor.add(horse);horses.push(horse);
   place(horse,i%2?'rabbit':'fox',0,0,0,1.68);
   block(T,horse,0,1.4,0,.1,5.8,.1,0xf0b662);
 }
 const canopy=new T.Mesh(new T.ConeGeometry(7,3,16),new T.MeshStandardMaterial({color:0xff7388}));canopy.position.set(13,7,-7);r.floor.add(canopy);
 r.put('star-pickup',13,-7,1.6,0,8.5);
 r.put('haunted-dollhouse',0,-20,9);
 r.put('market-stall',5,6,4);
 for(const [x,z] of [[-7,5],[-2,-11],[5,-11],[18,7],[-19,6]])r.put('pumpkin-lantern',x,z,1.5);
 for(let j=0;j<22;j++){
   const u=j/21;
   const lamp=r.put('star-lantern',-21+j*2,-14,1.1,0,9+1.85*Math.cos(u*4*Math.PI));
   if(lamp)lamp.rotation.z=.32*Math.sin(u*4*Math.PI);
 }
 for(const sign of [-1,1]){
   r.put('dead-tree',sign*18,-15,11);
   r.put('haunted-dollhouse',sign*10,-20,8);
   r.put('lantern-post',sign*6,14,5);
 }
 const platform=new T.Mesh(new T.CylinderGeometry(6.6,7,.5,36),new T.MeshStandardMaterial({color:0x664577}));
 platform.position.set(13,.23,-7);r.floor.add(platform);
 block(T,r.floor,13,3.4,-7,.66,7,.66,0xf4bf59);
 batch(T,r.floor);
 r.spawn={x:0,z:20};
 const end=()=>{
   if(time>=9)taken|=1<<ride;
   cat.position.set(ride?13:-13,0,0);cat.velocity.set(0,0,0);ride=-1;r.guided=false;
   if(taken===3){c.win(1,'Two tickets to the moon');taken=0;}
 };
 const normal=r.prompt;
 r.prompt=()=>ride<0?normal():c.show('Riding · '+Math.ceil(10-time)+'s','Step off',end);
 r.move=(t,dt)=>{
   if(ride>=0)time+=dt;
   const a=time*Math.PI/5;
   wheel.rotation.z=ride===0?a:0;
   cabins.forEach(g=>g.rotation.z=-wheel.rotation.z);
   horses.forEach((g,i)=>{
     const angle=i*Math.PI/4+(ride===1?a*2:0);
     g.position.set(13+4.8*Math.sin(angle),1+.4*Math.cos(angle*3),-7+4.8*Math.cos(angle));
     g.rotation.y=angle+Math.PI/2;
   });
   if(ride<0)return;
   if(ride===0)cat.position.set(-13+7*Math.sin(a),9.18-7*Math.cos(a),-7);
   else{cat.position.copy(horses[0].position);cat.position.y+=1.32;}
   cat.velocity.set(0,0,0);
   if(time>=10)end();
 };
 r.camera=cam=>{if(ride<0)return false;cat.root.visible=true;const v=cat.position;cam.position.set(v.x*.68,v.y+5,9);cam.lookAt(v.x,v.y+1,v.z);return true;};
 return r;
}
function kingdom(c){
 const {T}=c,r=room(c,dest[2],'Find the pearl in each palace wing',3,0x1b687c);
 r.scene.fog=new T.FogExp2(0x17506b,.029);
 let pearls=0;
 const eels=[];
 for(const k of [-1,1]){
   r.wall(k*18,-5,.5,24);r.wall(k*10,-17,16,.5);
   r.wall(k*5,0,.5,9);r.wall(k*13,7,10,.55);
   r.put('sea-rock-arch',k*6,7,6);
   for(let j=0;j<5;j++){
     r.put('coral-reef-cluster',k*16,-14+j*4,3);
     r.put('sunken-ruin-column',k*20,-13+j*6,9);
   }
   const i=k===1?1:2;
   r.put('seashell',k*12,-12,1.7);
   const orb=r.put('magic-orb',k*12,-12,1.15,0,2);
   r.action(k*12,-10,'Pearl gallery','Take pearl',()=>{pearls|=i;if(orb)orb.visible=false;c.audio.playCollect(i);},()=>!(pearls&i));
   const beast=r.put('low-poly-dragon',k*14,1,4.5,0,5);
   if(beast)eels.push(beast);
 }
 r.put('castle',0,-23,[15,13,9]);r.put('dragon-statue',0,-12,5);
 r.action(0,-8,'The tide guardian wakes','Return pearls',()=>{pearls=7;c.win(2,'Pearl keeper');},()=>pearls===3);
 const bubbles=new T.BufferGeometry(),pts=new Float32Array(450);
 bubbles.setAttribute('position',new T.BufferAttribute(pts,3));
 const clouds=new T.Points(bubbles,new T.PointsMaterial({size:.13,color:0xbcfcff,transparent:true,opacity:.65}));
 clouds.frustumCulled=false;r.floor.add(clouds);
 r.move=t=>{
   c.cat.velocity.y=Math.max(c.cat.velocity.y,-2.7);
   eels.forEach((g,i)=>{g.position.z=9*Math.sin(t*.46+i);g.position.y=6+1.1*Math.sin(t+i);g.rotation.y=Math.PI/2*(1-Math.cos(t*.46+i));});
   for(let i=0;i<pts.length;i+=3){pts[i]=20*Math.sin(i*14)+Math.sin(t+i);pts[i+1]=(t*1.7+i*2.4)%14;pts[i+2]=Math.cos(i*4)*20;}
   bubbles.attributes.position.needsUpdate=true;
 };
 batch(T,r.floor);return r;
}
function canopy(c){
 const {T,cat}=c,r=room(c,dest[4],'Climb to the treetops and deliver the post across the bridges',0,0x93d6d7);
 const towns=[[-12,12],[-12,-12],[12,-12],[12,12]];
 let high=false,letters=0;
 const lift=(x,z,y)=>{
   cat.position.set(x,y,z);cat.velocity.set(0,0,0);cat.surface=y;
 };
 for(const [i,[x,z]] of towns.entries()){
   const tree=r.put('oak-tree',x+Math.sign(x)*7,z+Math.sign(z)*7,[9,17,9]);if(tree)tree.userData.passable=true;
   block(T,r.floor,x,4,z,.95,8,.95,0x76523c);
   block(T,r.floor,x,7.7,z,9,.6,9,0x91543b);
   const hut=r.put(['tree-stump-house','pinecone-tower','acorn-cottage','treehouse'][i],x+Math.sign(x)*2.6,z+Math.sign(z)*2.2,[3.7,6,3.7],0,8);
   if(hut)hut.userData.passable=true;
   const friend=r.person(x+Math.sign(x)*2,z-1.4,0xf9a256);friend.position.y=8;
   const marker=label(T,r.floor,['Post office','Acorn guild','Windmill library','Treehouse inn'][i],4.8);
   marker.position.set(x+Math.sign(x)*2,12,z-1.4);
   r.action(x,z,['Post office','Acorn guild','Windmill library','Treehouse inn'][i],i?'Deliver':'Take letters',()=>{
     if(++letters===4)c.win(4,'Canopy post');else c.announce('Next · '+['','North','East','South'][letters]);
   },()=>letters===i&&high,3.4,8);
   const [u,v]=towns[(i+1)%4],horizontal=x!==u;
   for(let j=1;j<16;j++){
     const a=x+(u-x)*j/16,b=z+(v-z)*j/16;
     block(T,r.floor,a,7.88,b,horizontal?1.45:3.7,.24,horizontal?3.7:1.45,0xbc7955);
     for(const k of [-1,1]){
       const dx=horizontal?0:k*1.8,dz=horizontal?k*1.8:0;
       if(j%3===0)block(T,r.floor,a+dx,8.52,b+dz,.13,1.2,.13,0x854f3e);
       block(T,r.floor,a+dx,9,b+dz,horizontal?1.5:.1,.1,horizontal?.1:1.5,0xeec370);
     }
   }
 }
 r.put('garden-arbor',-9,14,5);
 for(let i=0;i<34;i++){
   const a=i*2.4,rad=22+i%7;
   r.put(i%2?'pine-tree':'birch-tree',Math.sin(a)*rad,Math.cos(a)*rad,5+i%5);
 }
 batch(T,r.floor);
 r.camera=cam=>{
   if(!high)return false;
   const p=cat.position;
   cam.position.set(p.x*.77,p.y+10,p.z+11);
   cam.lookAt(p.x,p.y+1.25,p.z-2);cat.root.visible=true;return true;
 };
 r.spawn={x:-8,z:18};
 r.action(-9,15,'Rope lift','Go up',()=>{high=true;lift(-11,11,8);},()=>!high);
 r.action(12,15,'Rope lift','Go down',()=>{high=false;lift(12,15,0);},()=>high&&letters===4,3,8);
 r.surface=p=>{
   const x=Math.abs(p.x),z=Math.abs(p.z);
   const on=Math.abs(x-12)<4.5&&Math.abs(z-12)<4.5||Math.min(Math.abs(x-12),Math.abs(z-12))<=1.85&&Math.max(x,z)<=12;
   if(!on||p.y<7.65)high=false;
   if(on&&p.y>=7.65)high=true;
   return high?8:0;
 };
 return r;
}
function firstLight(c){
 const r=room(c,'First Light','Follow the guardians to the last two lanterns',5,0x59497d);
 const adam=r.person(-5,6,0x85879e),eve=r.person(7,-6,0xf0b278,{pattern:1,patch:0x4b3b46});
 r.put('enchanted-glowing-tree',0,-14,10);r.put('sky-island-waterfall',-15,-8,12);
 r.put('sky-island-garden',17,4,10);
 for(let i=-5;i<=5;i++)r.put('star-lantern',i*2,-2,1.3,0,4+.2*Math.abs(i));
 r.action(-5,6,'Adam · Our first home vanished when the two lanterns went out.','Take his flame',()=>{if(c.save(a=>a.chapter=1))c.announce('Find Eve across the lights.');},()=>!c.h().chapter);
 r.action(7,-6,'Eve · I kept the last ember. Let’s light the tree together.','Join flames',()=>c.save(a=>a.chapter=2),()=>c.h().chapter===1);
 r.action(0,-10,'The light finds its way home','Light the tree',()=>{
   if(c.save(a=>{a.chapter=4;a.keepsake=true;}))c.win(5,'Adam & Eve’s orbiting star');
 },()=>c.h().chapter===2);
 r.move=t=>{
   for(const g of [adam,eve])g.rotation.y=Math.atan2(c.cat.position.x-g.position.x,c.cat.position.z-g.position.z);
   if(c.h().keepsake){adam.position.x=-3+Math.cos(t);eve.position.x=3+Math.sin(t);adam.position.z=eve.position.z=-8;}
 };
 return r;
}
export function adventure(c,i){
 if(i===5&&c.s().story<4&&!(c.h().cleared&1)){
   const r=room(c,'The hidden crossing','Collect a Whisperwood stamp or restore Adam and Eve’s star key',5,0x564364);
   r.put('magic-portal',0,-6,8);
   r.action(0,-2,'A paw print in the mist','Read clue',()=>c.announce('Light all five lanterns in Whisperwood to open this crossing.'));
   return r;
 }
 return [forest,fair,kingdom,null,canopy,firstLight,null,giant][i](c);
}
function giant(c){
 const {T,cat}=c,p=cat.position,r=room(c,dest[7],'Steal the fish, climb the curtains and escape through the window',9,0xffddbe);
 r.hall(23,23);
 const box=(...args)=>block(T,r.floor,...args);
 let high=false,fish=false,hiding=false,opened=false,knocked=-1,immune=0,clock=0;
 // The couch is supported by four legs with space for a cat to crawl below.
 const sofa=r.put('sofa',-11,1,[15,10,9],0,3.6);
 if(sofa)sofa.userData.passable=true;
 r.floor.userData.barriers.push([-11,1,15,8,3.6,.5]);
 for(const x of [-17,-5])for(const z of [-2,4]){
   box(x,1.8,z,.7,3.6,.7,0x7c533a);r.floor.userData.barriers.push([x,z,.7,.7,0,3.6]);
 }
 r.put('rug',1,9,[17,.1,12]);
 r.put('armchair',-16,15,9);
 r.put('monstera-plant',17,15,10);
 box(15,5,-13,9,10,8,0x80b8c8);
 box(15,7,-8.9,8.8,5.8,.28,0xf6f5de);
 box(15,2,-8.9,8.8,3.8,.28,0xf6f5de);
 box(12,6,-8.5,.4,3,.4,0xb28244);
 r.floor.userData.barriers.push([15,-13,9,8,0,10]);
 r.put('milk-bottle',17,-14,4,0,10);
 r.put('curtains',9,-11,[6,16,4]);r.put('window',15,-19,[10,11,3],0,9);
 r.put('kitchen-counter',-11,-16,[15,8,7]);
 const door=box(-10,2.7,-12,7,5.4,.42,0x7c4d36);
 const plate=r.put('fish-plate',-10,-11,[5,2,4],0,.4);
 const cup=r.put('tea-cup',-9,0,1.6,0,1.2);
 r.put('coffee-table',-9,0,[6,1.2,4]);
 const base=box(10,.08,6,5,.13,5,0x996338);
 for(const k of [-1,1]){
   box(10+k*2.5,1.6,6,.15,3.2,5,0xc58a50);
   box(10,1.6,6+k*2.5,5,3.2,.15,0xb37b46);
 }
 const bot=new T.Group();r.floor.add(bot);
 const disc=new T.Mesh(new T.CylinderGeometry(2.1,2.2,1.2,36),new T.MeshStandardMaterial({color:0x23304b}));
 disc.position.y=.67;bot.add(disc);block(T,bot,0,1.32,.84,1,.1,.34,0x56efda);
 r.action(-9,3,'An exceptionally fragile teacup','Knock off',()=>knocked=clock,()=>knocked<0);
 r.action(10,9,'Cardboard fortress','Hide',()=>{hiding=true;p.set(10,0,6);},()=>!hiding);
 r.action(10,6,'Safe inside the box','Jump out',()=>{hiding=false;p.set(10,0,10);},()=>hiding);
 r.action(-10,-9,'Cupboard','Open cupboard',()=>opened=true,()=>!opened);
 r.action(-10,-9,'A stolen supper','Take fish',()=>{fish=true;c.audio.playCollect(2);},()=>opened&&!fish);
 r.action(8,-8,'Curtain ladder','Climb curtains',()=>{high=true;p.set(12,10,-11);cat.surface=10;cat.velocity.set(0,0,0);},()=>!high);
 r.action(15,-15,'A window above the fridge','Escape',()=>{
   if(!fish)return c.announce('Find the fish in the cupboard first.');
   c.win(7,'Kitchen escape');c.leave();
 },()=>high,3.4,10);
 r.surface=()=>{high=p.y>=9.85&&Math.abs(p.x-15)<4.6&&Math.abs(p.z+13)<4.2;return high?10:0;};
 r.move=(t,dt)=>{
   clock=t;
   if(hiding&&dist(p,base.position)>2)hiding=false;
   if(plate)plate.visible=opened&&!fish;
   if(opened)door.position.x=Math.min(-3,door.position.x+dt*8);
   if(cup&&knocked>=0){
     const u=Math.min(1,t-knocked);cup.position.set(-9+u*2,Math.max(.08,1.2-6*u*u),3*u);cup.rotation.x=u*1.4;
   }
   const a=t*.75;bot.position.set(11*Math.sin(a),0,9*Math.cos(a));bot.rotation.y=Math.atan2(11*Math.cos(a),-9*Math.sin(a));
   if(!hiding&&!high&&p.y<1.1&&t>immune&&dist(p,bot.position)<2.75){
     immune=t+2.5;fish=false;cat.velocity.set(0,6,9);cat.showEmote('!');c.announce('Vacuum alert · Hop over it or hide in the box');
   }
 };
 r.after=()=>{if(hiding)cat.homePose=[0,1,0,1];};
 return r;
}
export function festival(c){
 const {T,now}=c,r=room(c,dest[8],'Eat at the stalls · Run the parade loop for this festival’s prize',2,0x172149);
 r.r.id=59;r.shared=true;r.private=false;
 const colors=[0xffd96c,0xff83a8,0x7ae9cc,0xaab5ff];
 const parade=colors.map((v,i)=>{
   const cat=r.person(0,0,v);
   const x=i%2?17:-17,z=i<2?9:-9;
   r.put('market-stall',x,z,5);r.put(['cake-slice','bread-loaf-basket','tea-cup','ice-cream-parlor'][i],x,z+1,1.4,0,1.7);
   r.action(x,z+3,'Festival stall','Taste',()=>{c.cat.showEmote('♡');c.audio.playCollect(i+1);});
   return cat;
 });
 const path=[[0,8],[-8,0],[0,-8],[8,0],[0,8]];
 let stage=0,deadline=0;
 path.forEach(([x,z],i)=>r.action(x,z,()=>i?'Parade · '+Math.ceil((deadline-now())/1000)+'s':'Finish the lap in 25 seconds',i===0?'Start race':i===4?'Finish':'Stamp '+i,()=>{
   if(!stage)deadline=now()+25000;
   if(++stage!==5)return c.audio.playCollect(i+1);
   stage=0;
   const slot=Math.floor(now()/600000);
   if(c.h().fest===slot)return c.announce('Race complete · Come back next festival for another prize');
   if(c.save(a=>a.fest=slot,30)){c.win(8,'Lantern racer');c.announce('Festival prize · +30 points and a lantern crown until the next festival');}
 },()=>i===stage));
 const particles=new T.BufferGeometry(),xyz=new Float32Array(300);
 particles.setAttribute('position',new T.BufferAttribute(xyz,3));
 const spark=new T.Points(particles,new T.PointsMaterial({size:.49,color:colors[0],transparent:true,depthWrite:false}));
 spark.frustumCulled=false;r.floor.add(spark);
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
 for(let i=0;i<16;i++)r.put('star-lantern',15*Math.cos(i*.393),15*Math.sin(i*.393),1.4,0,5);
 batch(T,r.floor);
 r.move=()=>{
   const t=now()/1000;
   if(stage&&now()>deadline){stage=0;c.announce('Time up · Try another lap');}
   parade.forEach((g,i)=>{const a=t*.33-i*.36;g.position.set(12*Math.sin(a),.24*Math.abs(Math.sin(t*4+i)),12*Math.cos(a));g.rotation.y=a+Math.PI/2;});
   const f=quiet?.72:t%3,frame=Math.floor(t/3);
   spark.position.set(Math.sin(frame)*12,16,-17);
   spark.material.color.setHex(colors[frame%4]);spark.material.opacity=Math.max(0,1-f*.43);
   for(let i=0;i<100;i++){
     const a=i*2.4,y=i/50-1,v=Math.sqrt(1-y*y);
     xyz[3*i]=v*6*f*Math.cos(a);xyz[3*i+1]=7*y*f-2.6*f*f;xyz[3*i+2]=v*6*f*Math.sin(a);
   }
   particles.attributes.position.needsUpdate=true;
 };
 return r;
}
