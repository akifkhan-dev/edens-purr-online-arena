import {horizon} from './horizon.js';
import {commons} from './commons.js';
import {newCity,rare,unlocked,citizens,disasters,seasonAlert} from './district-rules.js';
import {purrington,chase} from './purrington.js';
import {parks} from './parks.js';
import {railHatches} from './explore-rank.js';
import {regions,dist} from './island-rules.js';
import {freshTrail,validTrail,interval,schedule,quote,reputation,has,events,wares,titles,wheels,rooms,pieces,wallpapers,floors} from './trail-rules.js';
import {place} from './world-models.js';
import {kitten} from './creatures.js';
import {motor,railway} from './trail-rides.js';
import {camp,studioVisit,emergency,legends} from './trail-stories.js';

const el=id=>document.getElementById(id);
const lodges=[[-62,-42],[-17,-82],[65,-40],[64,45],[17,82],[-66,37]];
const clues=['Follow the woodpecker east out of the trees.','Under the western crystal ridge.','West of the sunflowers.','The western bank by the boats.','Below the eastern snow line.','The easternmost broken arch.'];
const caches=[{x:-63,z:54},{x:-88,z:-28}];
const welcome=['Still awake, wanderer? The moon saved you a seat.','Guardian, even the shy ones trust you.','Your Majesty, the old bells are singing again.','A fellow trader! My best wares are yours.','Another close call? Good to see you.','I never heard you arrive.'];
const pretty=name=>name.replaceAll('-',' ');
export function islandTrails(ctx){
 const {T,cat,explore,announce,clear,current,world}=ctx;
 const ui=el('trail-book'),body=ui.querySelector('section'),note=ui.querySelector('output');
 const w=explore.state;w.trails??=freshTrail();w.trails.city??=newCity();
 const s=()=>w.trails,now=()=>Math.floor(explore.serverTime),p=cat.position;
 const c={...ctx,now,s,swap,write,stamp,market,restore,add,page,start,join,travel,message};
 const park=parks(c),community=commons(c),beyond=horizon(c);
 const merchant=new T.Group(),effects=new T.Group();world.add(merchant,effects);
 merchant.userData.passable=effects.userData.passable=true;
 place(merchant,'market-stall',0,0,-3,4.6);place(merchant,'spring-flower-cart',3,0,-1,2.2);
 merchant.add(kitten(T,0xdb9069,{pattern:1,patch:0x764258}));
 const badge=['star-lantern','leaf','crown','ancient-coin','heart-pickup','feather-collectible','masquerade-mask'].map(id=>place(effects,id,0,0,0,.84));
 const halo=new T.Mesh(new T.TorusGeometry(1.6,.044,6,36),new T.MeshBasicMaterial({color:0xffbc52}));
 halo.rotation.x=Math.PI/2;effects.add(halo);
 const dig=caches.map(q=>place(world,'treasure-chest',q.x,0,q.z,1.4));
 for(const q of railHatches){
   const g=place(world,'garden-shed',q.x,0,q.z-3,[5,4.2,4]);if(g)g.userData.passable=true;
   place(world,'modular-floor-tile',q.x,0,q.z,[3,.2,3]);
 }
 let last,pending=false,stopped=false,net;
 function message(text){if(ui.open)note.textContent=text;else announce(text);}
 function write(edit,pts=0){
   if(w.points+pts<0){message('You need '+(-pts-w.points)+' more house points.');return false;}
   const old=s(),next=structuredClone(old);
   edit(next);const earned=reputation(next);
   if(!validTrail(next))return false;
   w.trails=next;
   if(!explore.commit(pts)){w.trails=old;message('Unable to save. Check storage.');return false;}
   if(earned.length){cat.showEmote('★');message('New title · '+earned.join(' · '));}
   return true;
 }
 function stamp(i){
   if(!has(s().drive,i)&&write(a=>a.drive|=1<<i,35)){announce(wheels[i]+' stamp · +35 pts');ctx.learn(0);}
 }
 function swap(r){
   if(current())ctx.leave(true);
   ui.close();ctx.enter(null,r);
 }
 function start(build){
   if(current()||ctx.blocked()||pending)return;
   c.origin=ctx.pose();swap(build());
 }
 function ended(key){
   if(current()?.outing===key){ctx.leave();announce('The host ended this outing.');}
 }
 function lost(){if(current()?.outing)ended(current().outing);}
 function bind(){
   const socket=ctx.socket();
   if(socket===net)return;
   net?.off('outing:end',ended);net?.off('disconnect',lost);
   net=socket;net?.on('outing:end',ended);net?.on('disconnect',lost);
 }
 async function online(req){
   bind();const socket=net;
   if(pending||current()||ctx.blocked())return;
   if(!socket?.connected)return message('Join an online Explore server to play together.');
   pending=true;message('Connecting…');
   try{
     const g=await socket.timeout(5000).emitWithAck('outing',req);
     if(g.error)return message(g.error);
     if(stopped||current()||socket!==net||!ui.open||ctx.blocked()){socket.emit('outing:leave');return;}
     c.origin=ctx.pose();
     const {house,room,biome,kind}=g.request;
     const r=g.id===50?studioVisit(c,house,room,g):g.id===51?camp(c,biome,g):g.id===52?motor(c,kind,g):emergency(c,g,g.request.restore);
     r.shared=true;r.private=false;r.r.id=g.id;r.outing=g.key;
     if(g.id!==53)r.r.name+=' · '+g.key;
     const stop=r.stop;r.stop=()=>{stop?.();socket.emit('outing:leave');};
     swap(r);
   }catch(err){
     socket.emit('outing:leave');message('Could not start this outing. Please try again.');
     console.warn(err);
   }finally{pending=false;}
 }
 function add(text,fn,cls='',root=body){
   const b=document.createElement(fn?'button':'p');b.textContent=text;b.className=cls;
   if(fn)b.onclick=()=>{if(!pending)fn();};root.append(b);return b;
 }
 function page(name){
   clear();body.replaceChildren();body.className='';note.textContent='';
   el('trail-title').textContent=name;
   if(!ui.open)ui.showModal();ui.scrollTop=0;
   if(name!=='Island trails')add('‹ All trails',home,'back');
 }
 function travel(q){
   ui.close();ctx.jump({...q,heading:Math.PI,yaw:0,pitch:.36});
 }
 function market(){
   page('The wandering stall');
   const a=schedule(now()),close=current()?.r.id===54||dist(p,merchant.position)<5;
   add((welcome[s().wear]||'Pip · Find me before midnight UTC.')+'\n'+clues[a.place]);
   if(!close)add('Travel to '+regions[a.place].name,()=>travel({x:lodges[a.place][0],z:lodges[a.place][1]+3}),'accent');
   else{
     add(w.points+' house points · '+s().sales+' purchases');
     for(const i of a.stock){
       const [name,price]=wares[i],owned=has(s().goods,i);
       if(owned)add(name+' · Collected');
       else add(name+' · '+price+' pts',()=>{
         const draft=structuredClone(s());
         if(!quote(draft,now(),i,w.points))return message('Check your balance or revisit the stall.');
         if(write(a=>Object.assign(a,draft),-price)){market();message(name+' · '+wares[i][2]);}
       });
     }
   }
   add('My keepsakes',keepsakes);
 }
 function keepsakes(){
   page('Keepsakes');
   add('Secret titles · '+titles.filter((_,i)=>has(s().titles,i)).length+'/6\nRescue neighbours, camp under different skies and explore with the guardians.');
   for(const [i,name] of [...titles,'Starlight mask'].entries())if(i===6?has(s().goods,4):has(s().titles,i)){
     add((s().wear===i?'Remove ':'Wear ')+name,()=>{if(write(a=>a.wear=a.wear===i?-1:i))keepsakes();});
   }
   for(const [i,[name,,hint]] of wares.entries())if(has(s().goods,i)){
     add(name+' · '+(i===3&&s().hatch<=now()?'Hatched · A snowy owl will visit camp.':hint));
     if((i===1||i===7)&&!has(s().maps,i))add('Follow '+name,()=>{
       const q=caches[i===1?0:1];travel({x:q.x,z:q.z+3});
     });
   }
 }
 function rides(){
   page('Saltwind garage');
   add('Drive through four gold hoops for a stamp. On the railway choose a branch by steering at the fork. Each first stamp pays 35 points.');
   wheels.forEach((name,kind)=>add((has(s().drive,kind)?'✓ ':'')+name,()=>start(()=>kind===5?railway(c):motor(c,kind))));
   add('Two seats · Send the eight-character code at the top of the ride to your passenger.');
   for(const kind of [2,3,4])add('Host · '+wheels[kind],()=>online({op:'ride',kind}),'accent');
 }
 function join(){
   page('Join a friend');
   add('Use the code from the host’s activity on the same regional server.');
   const input=document.createElement('input');input.placeholder='8-character code';input.maxLength=8;input.setAttribute('aria-label','Outing code');body.append(input);
   add('Join outing',()=>online({op:'join',code:input.value.trim().toUpperCase()}),'accent');
 }
 function nearest(){
   return regions.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b);
 }
 function tents(){
   page('Overnight camp');
   const biome=nearest().id;
   add('Set up a clearing in '+regions[biome].name+' near your current position. Bring your active companion. Visit over different island nights to discover all three gifts.');
   add('Pitch camp here',()=>start(()=>camp(c,biome)),'accent');
   add('Host a camp',()=>online({op:'camp',biome}));
   add('Join a friend',join);
 }
 function estate(index=0){
   page('Cottage annex');
   const h=s().house;
   add(w.points+' house points · Your rooms');
   rooms.forEach((name,i)=>{
     if(has(h.rooms,i))add((i===index?'✓ ':'')+name,()=>estate(i),i===index?'accent':'');
     else add('Build '+name+' · 60 pts',()=>{
       if(write(a=>{a.house.rooms|=1<<i;},-60))estate(i);
     });
   });
   add('Enter '+rooms[index],()=>start(()=>studioVisit(c,h,index,false)),'accent');
   add('Arrange furniture',()=>editor(index));
   add('Wallpaper · '+wallpapers[h.wall],()=>{if(write(a=>a.house.wall=(h.wall+1)%4))estate(index);});
   add('Floor · '+floors[h.floor],()=>{if(write(a=>a.house.floor=(h.floor+1)%4))estate(index);});
   add('Host a house party',()=>online({op:'party',house:{...h,rooms:1|(1<<index),items:h.items.filter(item=>item[0]===index)},room:index}));
   add('Guests see a copy of this room. Share the code at the top of the screen to invite them.');
 }
 function editor(index){
   page(rooms[index]);const items=structuredClone(s().house.items);
   const select=document.createElement('select');select.setAttribute('aria-label','Furnishing');
   pieces.forEach((name,i)=>{if(i===11&&!has(s().goods,2)||i===12&&!has(s().goods,6))return;select.add(new Option(pretty(name),i));});
   body.append(select);
   let chosen=items.find(v=>v[0]===index),drag;
   const map=document.createElement('div');map.className='plan';body.append(map);
   const info=add('');const bar=document.createElement('div');bar.className='bar';body.append(bar);
   const draw=()=>{
     map.replaceChildren();
     for(const v of items)if(v[0]===index){
       const b=add(pretty(pieces[v[1]])+' ↗',()=>{chosen=v;draw();},v===chosen?'active':'',map);
       b.style.left=(50+v[2]*100/24)+'%';b.style.top=(50+v[3]*5)+'%';
       b.style.transform='translate(-50%,-50%) rotate('+v[4]*45+'deg)';
       b.onpointerdown=e=>{drag=chosen=v;map.setPointerCapture(e.pointerId);e.preventDefault();};
     }
     info.textContent=chosen?pretty(pieces[chosen[1]])+' · '+chosen[4]*45+'° · Drag or tap the plan':'Add furniture to start';
   };
   function move(e){
     if(!chosen)return;
     const rect=map.getBoundingClientRect();
     chosen[2]=Math.max(-9,Math.min(9,Math.round(((e.clientX-rect.left)/rect.width-.5)*48)/2));
     chosen[3]=Math.max(-7,Math.min(7,Math.round(((e.clientY-rect.top)/rect.height-.5)*40)/2));
     draw();
   }
   map.onpointermove=e=>{if(drag)move(e);};
   map.onpointerup=map.onpointercancel=()=>{drag=null;draw();};
   map.onpointerdown=e=>{if(e.target===map)move(e);};
   add('Add',()=>{
     if(items.length>=40)return message('All 40 spaces are in use.');
     chosen=[index,Number(select.value),0,0,0];items.push(chosen);draw();
   },'',bar);
   add('Rotate',()=>{if(chosen)chosen[4]=(chosen[4]+1)%8;draw();},'',bar);
   add('Store',()=>{if(chosen)items.splice(items.indexOf(chosen),1);chosen=items.find(v=>v[0]===index);draw();},'',bar);
   add('Save arrangement',()=>{if(write(a=>a.house.items=items))estate(index);},'accent');
   add('Cancel',()=>estate(index));draw();
 }
 function restore(){
   if(s().city.fix>=schedule(now()).slot)return message('This landmark is restored.');
   if(ctx.socket()?.connected){
     if(!ui.open)page('Restoration');
     online({op:'help',restore:true});
   }else start(()=>emergency(c,null,true));
 }
 function pets(){
   page('Legendary companions');
   const v=s().city;
   for(const [i,[name,ability,hint]] of rare.entries()){
     if(!unlocked(v,i))add(name+' · '+hint);
     else add((v.pet===i?'Rest ':'Bring ')+name+'\n'+ability,()=>{if(write(a=>a.city.pet=v.pet===i?-1:i))pets();},v.pet===i?'accent':'');
   }
   add('Visit the rabbit and nest',()=>travel({x:-66,z:-21}));
 }
 function mail(){
   page('PawMail');
   const v=s().city,day=Math.floor(now()/86400000),birthday=day%4;
   add(citizens[birthday]+' · It’s my birthday! Join me for tea on the roof.');
   if(v.party<day)add('Accept invitation',()=>{
     if(write(a=>a.city.party=day,20))start(()=>purrington(c,{x:-10,z:15}));
   });
   for(const [i,name] of citizens.entries()){
     const bond=v.bonds[i];
     add(name+' · '+bond+'/8 ♥ · '+(v.rivals&&i<2?'Rivals':bond>=5?'Best friends':bond?'Friends':'Meet in Purrington'));
     if(bond>=2&&!(v.gifts&1<<i))add('Open gift from '+name,()=>{if(write(a=>a.city.gifts|=1<<i,35))mail();});
   }
   add('Send a crate to a friend',()=>{ui.close();el('friends-open').click();});
 }
 function city(){
   page('Purrington');
   const a=seasonAlert(now());
   add('Ride to Main Street',()=>start(()=>purrington(c)),'accent');
   add('Restore · '+disasters[a.type],restore);
   add('Legendary companions',pets);
   add('PawMail · Friends & gifts',mail);
   add('Laser & shadow chase',()=>start(()=>chase(c)));
   add('Wildlife · Nest & rabbit',()=>travel({x:-66,z:-21}));
   add('Visit residents by the crossings. Shop after dark, try the cinema or take the lift up for supper.');
 }
 function home(){
   if(ctx.blocked()||current()||ctx.lens.active)return announce('Finish this activity first.');
   page('Island trails');
   add('Beyond the island · New adventures & friends',beyond.home,'expansion');
   const a=schedule(now());
   add('Rescue call · '+events[a.event]+'\n'+(s().incident>=a.slot?'Completed':Math.ceil((a.until-now())/60000)+' min left · Join the response'),()=>{
     if(s().incident>=schedule(now()).slot)return message('Check back at the next call.');
     if(ctx.socket()?.connected)online({op:'help'});else start(()=>emergency(c));
   },'call');
   const grid=document.createElement('div');grid.className='cards';body.append(grid);
   for(const [name,hint,fn] of [
     ['Community','Gardens & trade',community.open],['Legendary pets','Special abilities',pets],['Purrington','City & wildlife',city],['Restoration',disasters[a.slot%5],restore],['Pip’s stall','Daily finds',market],['Saltwind','7 vehicles',rides],
     ['Underbough','Branching rails',()=>start(()=>railway(c))],['Cottage annex','Design & parties',()=>estate()],
     ['Lantern camp','Stay overnight',tents],['Adam & Eve',s().story===4?'Sanctuary':'The star key',()=>start(()=>legends(c))],
     ['Keepsakes','Secret titles',keepsakes],['Join a friend','Enter code',join]
   ]){const b=add(name,fn,'',grid);const sub=document.createElement('small');sub.textContent=hint;b.append(sub);}
   add('Look for the Underbough Railway signs west of home and west of Cat Bowling. The hatch is in front of each shed.');
 }
 el('trail-open').onclick=home;
 function tick(t,dt,sky,moving){
   beyond.tick(t,dt,sky,moving);
   if(!current())park.tick(t,dt,sky,moving);
   bind();
   const slot=Math.floor(now()/interval);
   if(last!==slot){
     const a=schedule(now());
     const [x,z]=lodges[a.place];merchant.position.set(x,0,z);
     if(last!==undefined&&!current())announce('Rescue call · '+events[a.event]+' · Island trails');
     last=a.slot;
   }
   for(const [j,g] of dig.entries())if(g){const i=j?7:1;g.visible=has(s().goods,i)&&!has(s().maps,i);}
   const i=s().wear;effects.visible=i>=0;
   if(i>=0){
     effects.position.copy(p);
     badge.forEach((g,j)=>{if(g){g.visible=i===j;g.position.set(Math.sin(t)*1.6,3.6+.25*Math.cos(t*2),Math.cos(t)*1.6);}});
     halo.position.y=.15;halo.material.color.setHex([0xcad6ff,0x82ffb8,0xffcb40,0xff8864,0xff78aa,0x96f9ff,0xe59af4][i]);
   }
 }
 function prompt(){
   if(ctx.blocked()||p.y>2.5)return false;
   if(beyond.prompt()||park.prompt())return true;
   if(dist(p,merchant.position)<5)ctx.show('Pip · The wandering stall','Browse stall',market);
   else if(railHatches.some(q=>dist(p,q)<2.6))ctx.show('Underbough Railway','Open hatch',()=>start(()=>railway(c)));
   else if(dist(p,{x:9,z:-2})<2)ctx.show('East door','Cottage annex',()=>estate());
   else{
     const j=caches.findIndex((q,j)=>dig[j]?.visible&&dist(p,q)<3.7);
     if(j<0)return false;
     ctx.show('Buried cache','Dig up chest',()=>{
       const i=j?7:1;if(!has(s().maps,i)&&write(a=>a.maps|=1<<i,95))announce('Buried treasure · +95 pts');
     });
   }
   return true;
 }
 function taxi(){
   page('PawTaxi');
   add('Request a free ride to an island district.');
   for(const {x,z,name} of regions)add(name,()=>travel({x,z:z+14}));
   add('Purrington',()=>start(()=>purrington(c)));
   add('Home',()=>{ui.close();el('go-home').click();});
 }
 function property(){
   page('PawEstate');add('Your cottage & annex',()=>estate());
   for(const [i,name] of ['Moonrise','Seaview'].entries())add(name+' · '+(s().city.flats&1<<i?'Owned':'140 points'),()=>start(()=>purrington(c,{x:i?10:-10,z:i?15:-15})));
   add('Neighbourhood',community.open);
 }
 function news(){
   page('PawNews');
   const a=schedule(now());
   add('Today · '+clues[a.place],market);
   add(events[a.event]+' · '+Math.ceil((a.until-now())/60000)+' min left',home);
   add('Restoration · '+disasters[a.slot%5],restore);
   add('Night market · '+(c.sky()?.night?'Open':'Opens at night'),city);
   add('Purrington · '+citizens[Math.floor(now()/86400000)%4]+'’s birthday',mail);
 }
 function jobs(){
   page('PawJobs');add('Travel to Bellflower · Six careers',()=>{ui.close();c.borough.jobs();});
   add('Courier contracts',community.jobs);add('Regional market',community.market);
 }
 el('community-open').onclick=community.open;
 return {tick,prompt,apps:{mail,jobs,property,taxi,news},speed(){
   if(s().city.pet===5&&[8,42].includes(current()?.r.id))return 1.42;
   return !current()&&s().city.meal>0&&now()-s().city.meal<300000?1.15:1;
 },stop(){
   stopped=true;beyond.stop();community.stop();el("community-open").onclick=null;net?.off('outing:end',ended);net?.off('disconnect',lost);ui.close();body.replaceChildren();el('trail-open').onclick=null;
 }};
}
