import {label} from './willow-art.js';
import {pocket} from './reverie.js';
import {tokenModel} from './world-models.js';
import {kitten} from './creatures.js';
import {dist} from './island-rules.js';
import {castlePlan,lostIsle,crewReach,crewHeight,period,stops,timetable,chart,helm,seals,vault} from './crossing-rules.js';

// Each door builds one room. The expedition controller disposes the last
// room, carrying the original island exit through all subsequent doors.
export function room(c,name,hint,biome=9,sky=0x464073){
 const {T,cat,show}=c;
 const r=pocket(T,c.origin,name,hint,sky,biome),{floor,put}=r;
 const barriers=floor.userData.barriers=[];
 r.block=(id,x,z,w,h,d,y=0,yaw=0,solid=true)=>{
   const g=put(id,x,z,h,yaw,y);
   if(g){
     const dim=g.userData.dim;g.scale.set(w/dim[0],h/dim[1],d/dim[2]);g.userData.passable=true;
   }
   if(solid)barriers.push([x,z,w,d,y,h,yaw]);
   return g;
 };
 r.wall=(x,z,w,d,h=6)=>{
   const yaw=w<d?Math.PI/2:0,len=Math.max(w,d),count=Math.ceil(len/6.5);
   for(let i=0;i<count;i++){
     const u=(i+.5)*len/count-len/2;
     r.block('modular-wall-straight',x+(yaw?0:u),z+(yaw?u:0),len/count,h,Math.min(w,d),0,yaw,false);
   }
   for(let j=0;j<=count;j++){
     const u=j*len/count-len/2;
     r.block('modular-pillar',x+(yaw?0:u),z+(yaw?u:0),.72,h+.38,.72,0,0,false);
   }
   barriers.push([x,z,w,d,0,h]);
 };
 r.hall=(w,d)=>{
   for(const s of [-1,1]){
     r.wall(s*w,0,.5,d*2);r.wall(0,s*d,w*2,.5);
     for(const v of [-1,1])put('hanging-lantern-cluster',s*(w-1),v*(d-2),2,0,4);
   }
 };
 r.person=(x,z,color,coat)=>{
   const g=kitten(T,color,coat);floor.add(g);g.scale.setScalar(1.48);g.position.set(x,.05,z);
   return g;
 };
 r.item=(id,x,z,size=1.6,y=1.25)=>tokenModel(T,floor,id,x,y,z,size,0xffdf9e);
 const choices=[];
 r.action=(x,z,title,label,run,active=()=>true,radius=3.3,y=0)=>{
   const ring=new T.Mesh(new T.RingGeometry(1.17,1.29,44),new T.MeshBasicMaterial({color:0xffdd91,side:T.DoubleSide,transparent:true,opacity:.87}));
   ring.position.set(x,y+.055,z);ring.rotation.x=-Math.PI/2;floor.add(ring);
   choices.push({x,z,y,title,label,run,active,radius,ring});return ring;
 };
 const read=f=>typeof f==='function'?f():f;
 r.prompt=()=>{
   let nearest,range=Infinity;
   for(const a of choices){
     a.ring.visible=a.active();if(!a.ring.visible)continue;
     const d=dist(cat.position,a);
     if(d<range){nearest=a;range=d;}
   }
   if(!nearest){show(read(r.tip)||hint,'',null);return;}
   const a=nearest;
   const withinReach=d=>r.r.id===48
     ?d<=crewReach&&cat.position.y<crewHeight
     :d<=a.radius&&Math.abs(cat.position.y-a.y)<2.6;
   const close=withinReach(range);
   show(close?read(a.title):(read(r.tip)||read(a.title))+' · '+Math.ceil(range)+' m',close?read(a.label):'',()=>{
     if(a.active()&&withinReach(dist(cat.position,a))&&c.current()===r)a.run();
   });
 };
 return r;
}

export function midnight(c){
 const r=room(c,'Platform 12','The last departure has no destination board.',5,0x222747);
 const {put}=r;
 put('station-clock',-6,2,5);put('bench',8,5,1.9);
 for(let i=-3;i<=3;i++)r.block('railway-track',i*8,-7,5,.27,8,0,Math.PI/2,false);
 for(let i=-4;i<=4;i++){
   put('pine-tree',i*6,-17,11+3*Math.cos(i));put('lantern-post',i*6,-1,3.4);
 }
 const train=put('steam-train',0,-7,[5.5,7,27],Math.PI/2);
 if(train)train.userData.passable=true;
 r.floor.userData.barriers.push([0,-6,52,5,0,6]);
 r.person(-3,1,0xe49952);
 const time=()=>timetable(c.now());
 r.move=()=>{
   const a=time();
   const approach=Math.max(0,1-(c.now()%period)/4000);
   if(train){train.visible=a.open;train.position.x=32*approach**2;}
 };
 r.action(0,1,()=>time().open?'Tilly · Last call · '+time().seconds+'s':'Midnight in '+time().seconds+'s',
   ()=>time().open&&time().seconds<=86?'Board train':'Timetable',()=>{
     const a=time();
     if(a.open&&a.seconds<=86)c.swap(carriage(c,a));
     else c.announce('Departs at island midnight · Boarding lasts 90 seconds');
   });
 return r;
}

function carriage(c,a){
 const r=room(c,'The Midnight Express','Find the passenger, their missing watch and the conductor.',9,0x302345);
 r.hall(6,21);r.spawn.z=12;
 const {put}=r;
 for(const z of [-6,6]){
   for(const side of [-1,1])r.wall(side*4,z,4,.5);
   put('wall-clock',0,z,1.5,0,4.8);
 }
 for(const z of [-14,-9,-3,3,9,14])for(const s of [-1,1]){
   put('armchair',s*4.3,z,[2.6,2.6,2.6],-s*1.57);
   r.floor.userData.barriers.push([s*4.3,z,2,2,0,1.9]);
   put('window',s*5.65,z,2,-s*1.57,2.7);
 }
 const passenger=r.person(-2.8,11,0xffd19f),conductor=r.person(1,-14,0xada8d2);
 r.person(3,1,0xdf9256);
 const watch=r.item('pocket-watch',-2,-2);
 let stage=0;
 r.action(-2.8,11,'Clover · My watch slipped under a seat!','Listen',()=>{stage++;c.announce('Check the middle carriage, on the left.');},()=>!stage);
 r.action(-2,-2,'A silver watch stopped at midnight','Pick up',()=>stage++,()=>stage===1);
 r.action(1,-14,'The conductor recognises the engraving','Return watch',()=>c.swap(terminus(c,a)),()=>stage===2);
 r.move=t=>{
   if(watch){watch.visible=stage===1;watch.rotation.y=t;}
   for(const g of [passenger,conductor])g.rotation.y=.28*Math.sin(t);
 };
 return r;
}

function terminus(c,a){
 const i=a.stop;
 const [isle,landmark,left,right,sky,relic,riddle]=lostIsle(c.s());
 const name=i===4?isle:stops[i];
 const r=room(c,name,'Which object belongs to the missing stationmaster?', [5,4,7,1,3][i],[0x656084,0x7f93bb,0x98b2ed,0x473961,sky][i]);
 const {put}=r;
 const tower=put(['clock-tower','snowy-cabin','castle','castle-tower',landmark][i],0,-17,[19,18,11],0,i===2?4:0);
 if(i===0){
   for(let j=-2;j<=2;j++)r.block('railway-track',j*9,-10,4,.18,9,0,Math.PI/2,false);
   put('bench',6,-8,1.6);put('wooden-crate',-5,-8,1.4);
 }else if(i===1){
   put('mountain-range',0,-27,[52,21,14]);
   for(const side of [-1,1])put('mountain-peak',side*23,-19,[19,21,15]);
 }else if(i===2){
   put('sky-island-waterfall',0,-17,[19,10,13],0,-6.2);
   for(const side of [-1,1])put('clouds',side*10,-18,[15,5,7],0,1.7);
 }else if(i===3){
   for(const side of [-1,1]){
     put('stone-house',side*13,-12,[8,9,7],-side*.7);
     put('lantern-post',side*5,-9,4);
     put('mine-cart-loaded',side*14,6,2);
   }
   put('cave-entrance',0,-24,[36,24,12]);
 }
 const scenery=[['dead-tree','station-clock'],['snowy-pine-tree','snowy-cabin'],['clouds','sky-island-waterfall'],['crystal-cluster','mine-entrance-tunnel'],[left,right]][i];
 for(let j=1;j<=14;j++){
   const ang=2*Math.PI*j/15;
   put(scenery[j%2],22*Math.sin(ang),22*Math.cos(ang),[8,7+j%4,8],ang);
 }
 const clues=['I have a face and two hands but no voice.','I was water before the mountain froze me into a cube.','A king lost me above the clouds.','I split a lantern’s light into colours.',riddle];
 const ids=['wall-clock','ice-block','crown','gem',relic];
 const items=[];
 r.person(0,7,0xe2cfac);
 r.tip=clues[i];
 for(let j=-1;j<=1;j++){
   const k=(i+(j+1)-(a.night%3)+5)%5;
   const g=r.item(ids[k],j*9,-3,2.15);items.push(g);
   r.action(j*9,-3,clues[i],'Choose '+ids[k].replaceAll('-',' '),()=>{
     if(k!==i)return c.announce('The station stays silent. Try another relic.');
     if(c.s().lastRide>=a.night)return c.announce('This departure is already stamped.');
     if(c.write(s=>{s.rides|=1<<i;s.lastRide=a.night;if(i===4)s.isles=(s.isles??0)+1;},80)){
       c.leave();c.outcome(true,name+' · +80 pts');
     }
   });
 }
 r.move=t=>{
   items.forEach(g=>{if(g)g.rotation.y=t*.7;});
   if(i===2&&tower)tower.position.y=4+.35*Math.sin(t*.7);
 };
 return r;
}

export function castle(c){
 const {sign,rooms}=castlePlan(c.s().castles);
 const r=room(c,'Briarhold Castle','Search the two wings for a key and a secret door.',5,0x393045);
 r.spawn.z=17;
 const {put}=r;
 put('castle',0,-19,[26,24,14]);put('fountain',0,1,3);
 for(const side of [-1,1]){
   put('dead-tree',side*17,13,7.7);
   put('broken-column-stump',side*5,6,2.2);
   put('garden-lantern',side*9,11,2.4);
 }
 const key=r.item('key',sign*13,3);
 let found=false,opening=0;
 const shelf=put('bookshelf',-sign*13,0,[7,6,3]);if(shelf)shelf.userData.mobile=true;
 for(const {x,library} of rooms){
   const side=Math.sign(x);
   put('castle-tower',side*20,-9,[8,16,8]);
   put('dragon-statue',side*5,-9,5);
   r.wall(x,-5,12,.5);
   r.wall(side*19,2,.5,14);
   if(library){
     r.wall(side*7,2,.5,14);
     for(const dx of [-4.5,4.5]){
       r.wall(x+dx,9,3,.5);
       put('bookshelf',x+dx,-2,[2.4,4,2]);
       put('hanging-lantern-cluster',x+dx,4,2,0,4);
     }
     put('rug',x,4,[7,.15,5]);
     put('book-stack',x+side*4,4,1.5);
     label(c.T,r.floor,'Royal library',5).position.set(x,4.1,9);
   }else{
     r.wall(x,9,12,.5);
     r.wall(side*7,-2.5,.5,5);
     r.wall(side*7,7.5,.5,3);
     for(const dx of [-3,3])put('dragon-statue',x+dx,-2,4);
     put('wooden-crate',x+side*4,6,1.8);
     r.item('viking-helmet',x,-2,2);
     label(c.T,r.floor,'Guard room',5).position.set(side*7,4,3);
   }
 }
 r.tip=()=>found?'Enter the library from the garden':'Find the guard room off the central path';
 r.action(sign*13,3,'A brass key in the courtyard','Take key',()=>{found=true;c.audio.playCollect(1);},()=>!found);
 r.action(-sign*13,3,'A book bears the royal seal',()=>found?'Turn key':'Inspect',()=>{
   if(!found)return c.announce('A key glints in the other wing');
   opening=.01;
 },()=>!opening);
 r.move=(t,dt)=>{
   if(key){key.visible=!found;key.rotation.y=t;}
   if(opening){
     opening+=dt;
     if(shelf)shelf.position.x=-sign*(13+Math.min(1,opening)*4);
     if(opening>=1.05)c.swap(prison(c,sign));
   }
 };
 return r;
}

function prison(c,sign){
 const r=room(c,'The hidden stair','Descend into the cells and trace the tunnel to the two seals.',1,0x302538);
 r.hall(16,18);r.spawn.z=15;
 for(let n=0;n<12;n++)r.block('modular-floor-tile',0,14-n,6,(12-n)*.4,1,0,0,false);
 r.block('modular-floor-tile',0,16,6,4.8,3,0,0,false);
 r.surface=p=>Math.abs(p.x)<=3&&p.z>=2.5?Math.min(12,Math.floor(p.z-2.5)+1)*.4:0;
 for(const s of [-1,1]){
   r.wall(s*3.2,10,.34,15,8);
   r.wall(s*11,1,10,.43);
   for(let j=0;j<6;j++)r.block('modular-pillar',s*(7+j*1.4),-7,.29,5,.29);
   r.put('wooden-crate',s*12,-12,2);
   r.put('lantern',s*3,-9,2);
 }
 const statues=[-1,1].map(s=>r.put('dragon-statue',s*8,-4,4.8));
 let progress=0;
 r.tip=()=>progress===2?'The tunnel at the far end is open':(progress===0?sign:-sign)<0?'Turn the west statue · left of stairs':'Turn the east statue · right of stairs';
 [-1,1].forEach((s,j)=>r.action(s*8,-1.8,()=>r.tip(),'Turn statue',()=>{
   if(s!==(progress? -sign:sign)){progress=0;c.announce('The seals reset. Follow the inscription.');}
   else {progress++;c.audio.playCollect(progress);}
 },()=>progress<2));
 r.block('modular-floor-tile',0,-11,5,.08,11,0,0,false);
 for(const side of [-1,1])r.wall(side*3,-11,.35,10,5);
 r.action(0,-14,'A narrow tunnel leads to the treasury','Crawl through',()=>c.swap(throne(c,sign)),()=>progress===2);
 r.move=(t,dt)=>statues.forEach((g,j)=>{
   const unlocked=progress===2||progress===1&&(j?1:-1)===sign;
   if(g)g.rotation.y+=((unlocked?Math.PI:0)-g.rotation.y)*Math.min(1,dt*5);
 });
 r.put('mine-entrance-tunnel',0,-16,6);
 return r;
}

function throne(c,sign){
 const r=room(c,'The dragon vault','Sit on the throne, then open the chest without waking the dragon.',9,0x493345);
 r.hall(15,17);r.spawn.z=7;
 const {put}=r;
 const beast=put('low-poly-dragon',sign*7,-2,[10,5,10],-sign*.9);
 const throne=put('armchair',0,-10,[5.2,5,4.9]);if(throne)throne.userData.passable=true;
 r.item('crown',0,-11,2,5.4);
 const snore=label(c.T,r.floor,'Z z z',3);
 put('rug',sign*7,-2,[10,.35,10]);
 if(beast)beast.rotation.x=.24;
 for(const side of [-1,1]){
   put('castle-tower',side*9,-14,[5,14,5]);
   put('hanging-lantern-cluster',side*3,-10,2.5,0,5);
   put('dragon-statue',side*5,-12,5);
 }
 put('magic-chest-glowing',-sign*9,-9,2.4);
 for(const side of [-1,1])for(let i=0;i<3;i++)put('treasure-pile',side*12,3+i*3,1.65);
 let crowned=false,won=false;
 r.action(0,-7,'The throne recognises your paw','Sit on throne',()=>{
   crowned=true;r.seated=true;c.cat.position.set(0,1.72,-9.1);c.cat.rotationY=c.cat.targetRotationY=0;
   c.cat.velocity.set(0,0,0);c.announce('The royal seal has opened the chest');
 },()=>!crowned);
 r.surface=p=>r.seated&&dist(p,{x:0,z:-9.1})<.85?1.72:0;
 r.action(-sign*9,-7,'The sleeping dragon stirs','Unlock vault',()=>{
   if(c.write(s=>s.vaults++,105)){won=true;c.outcome(true,'Briarhold treasure · +105 pts');}
 },()=>crowned&&!won);
 r.action(0,10,'A passage back to daylight','Leave castle',()=>c.leave(),()=>won);
 r.move=t=>{
   snore.position.set(sign*7,5.4+.3*Math.sin(1.6*t),-2);
   if(beast)beast.rotation.z=.03*Math.sin(1.6*t);
   if(!won&&!r.seated&&dist(c.cat.position,{x:sign*7,z:-2})<5){
     c.cat.position.set(0,0,7);c.cat.velocity.set(0,0,0);
     crowned=false;c.announce('The dragon woke up! Keep to the other side.');
   }
   if(r.seated&&!r.surface(c.cat.position))r.seated=false;
 };
 return r;
}

export function voyage(c,under){
 const r=room(c,under?'The drowned vault':'The Starling',under?'Stand on both shells together.':'One cat reads the chart. Another steers.',8,under?0x255278:0x70bcdd);
 r.r.id=48;r.private=false;r.shared=true;
 const {put,item,action}=r;
 const state=()=>c.crew;
 if(!under){
   r.spawn.z=7;
   const deck=r.floor.children[0];
   deck.scale.setScalar(2);
   deck.material.color.setHex(0x68bced);
   deck.material.map.wrapT=c.T.RepeatWrapping;
   deck.position.y=-.64;
   r.block('modular-floor-tile',0,0,15,.67,24,-.66,0,false);
   for(const side of [-1,1]){
     r.block('modular-railing',side*7.4,0,24,1.65,.34,0,Math.PI/2);
     r.block('modular-railing',0,side*12,15,1.25,.34);
     put('ships-bell',side*6,-8,1.5);
     put('wooden-crate',side*6,7,2);
     put('pirate-sloop',side*30,-19,14,side*.5,-.8);
   }
   r.block('modular-pillar',0,-8.8,.62,16,.62);
   r.block('modular-pillar',5,-8.8,.42,10,.42,13,0,false)?.rotation.set(0,0,Math.PI/2);
   r.block('modular-wall-straight',0,-8.8,9,5,.12,8,0,false);
   put('ships-bell',0,-8.15,1.5,0,3.4);
   item('treasure-map',...chart,2.45);
   action(...chart,()=>r.tip(),()=>state().phase==='port'?'Set sail':'Read chart',()=>c.send({op:state().phase==='port'?'sail':'read'}),()=>!state().ready);
   const rocks=helm.map(([x,z],side)=>{
     item('ship-anchor',x,z,2.1);
     action(x,z,()=>r.tip(),side?'Steer right':'Steer left',()=>c.send({op:'steer',side}),()=>state().ready&&!state().reading);
     const g=put('boulder-rock-set',x,-26,4);
     if(g)g.userData.passable=true;
     return g;
   });
   const islands=[];
   for(let i=0;i<12;i++){
     const g=put(i%3?'sea-rock-arch':'palm-tree',(i%2?1:-1)*(16+i%5),-20,4+i%6);
     if(g)g.userData.passable=true;
     islands.push(g);
   }
   let course=0,drift=0,travel=0,previous=0;
   r.tip=()=>{
     const s=state();
     const secs=Math.max(0,Math.ceil((s.until-c.now())/1000));
     if(s.phase==='port')return 'Chart · '+s.count+'/6 crew · '+(s.count<2?'Need 2 · ':'')+secs+'s';
     return secs+'s · '+s.leg+'/3 · Hull '+s.lives+'/3 · '+(!s.ready?'Read the chart':(s.reading?'Tell the helm · ':'Steer ')+(s.way?'RIGHT':'LEFT'));
   };
   r.move=(t,dt)=>{
     const s=state(),p=c.cat.position;
     p.x=Math.max(-6.38,Math.min(6.38,p.x));p.z=Math.max(-11,Math.min(11,p.z));
     if(s.ready)previous=s.way;
     if(s.leg!==course){course=s.leg;drift=previous?1:-1;}
     drift*=Math.exp(-dt*1.45);
     if(s.phase!=='port')travel+=dt*4;
     deck.material.map.offset.y=travel/120;
     islands.forEach((g,i)=>{
       if(!g)return;
       g.position.z=(travel+i*7.91)%48-26;
       g.position.x=(i%2?1:-1)*(16+i%5)-5*drift;
     });
     rocks.forEach((g,i)=>{if(g){g.visible=s.ready&&i!==s.way;g.position.y=-.75+.27*Math.sin(t*2);}});
   };
 }else{
   put('sunken-ship-bow',14,-12,[11,12,12],-.7);
   put('shipwreck',-16,0,[11,10,18],1.5);
   put('sea-rock-arch',0,-6,7);
   const chest=put('treasure-chest',0,-16,[8,5,6]);
   for(const side of [-1,1]){
     put('sunken-ruin-column',side*6,-14,8);
     put('treasure-pile',side*4,-16,2.8);
     put('treasure-pile',side*7,-18,2.2);
   }
   for(let j=0;j<19;j++){
     const a=j*2.4;put(j%2?'kelp-forest-cluster':'coral-reef-cluster',21*Math.sin(a),21*Math.cos(a),3+j%4);
   }
   const fish=Array.from({length:9},(_,i)=>put('clownfish',0,0,.82+i%3*.25));
   const plates=seals.map(([x,z])=>item('seashell',x,z,2,.35));
   const bubble=new c.T.Mesh(new c.T.SphereGeometry(2.28,24,16),new c.T.MeshPhongMaterial({
     color:0x9aeaff,transparent:true,opacity:.14,depthWrite:false,shininess:110}));
   r.scene.add(bubble);
   r.tip=()=>Math.max(0,Math.ceil((state().until-c.now())/1000))+'s · '+(state().phase==='vault'?'Both seals lit · Swim to the chest':'Stand on both shells together · '+(state().plates?1:0)+'/2');
   action(...vault,'The tide lock opens','Open vault',()=>c.send({op:'open'}),()=>state().phase==='vault');
   r.move=t=>{
     bubble.position.copy(c.cat.position);bubble.position.y+=1.6;
     plates.forEach((g,i)=>{if(g)g.position.y=state().plates&(1<<i)?3.7:.36;});
     if(chest)chest.rotation.z=state().phase==='vault'?.06*Math.sin(t*4):0;
     fish.forEach((g,i)=>{
       if(!g)return;
       const a=t*.39+i;
       g.position.set(13*Math.sin(a),4+i%4+.36*Math.sin(t+i),13*Math.cos(a));g.rotation.y=Math.PI/2+a;
     });
   };
 }
 return r;
}
