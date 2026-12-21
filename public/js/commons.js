import {pieces} from './trail-rules.js';
import {room} from './crossing-world.js';
import {block} from './trail-rides.js';
import {goods} from './haven-rules.js';
import {safeRoute} from './district-rules.js';
import {dist} from './island-rules.js';
import {purrington} from './purrington.js';
import {label} from './willow-art.js';

const themes=['Hurdles','Treasure hunt','Hedge maze'];
function course(c,{route,mode,name='Practice'}){
 const r=room(c,themes[mode]+' · '+name,'Reach the numbered markers in order',0,0xf3cea4);
 let next=0,timer=0;
 const nodes=route.map(([x,z],i)=>{
   const marker=r.item(mode===1?'treasure-chest':'star-pickup',x,z,1.45,.95);
   const sign=label(c.T,r.floor,'#'+(i+1),2.8);sign.position.set(x,3.3,z);
   if(mode!==1){
     const w=mode===2?6:4,h=mode===2?3:1.16;
     const side=(i%2?1:-1);
     block(c.T,r.floor,x,h/2,z+side*2,w,h,.7,mode===2?0x387c53:0xc17454);
     r.floor.userData.barriers.push([x,z+side*2,w,.7,0,h]);
     if(mode===2){
       block(c.T,r.floor,x+3,h/2,z,.7,h,4,0x387c53);
       r.floor.userData.barriers.push([x+3,z,.7,4,0,h]);
     }
   }
   return {x,z,marker,sign};
 });
 r.spawn={x:0,z:24};
 r.move=(t,dt)=>{
   if(next===nodes.length)return;
   timer+=dt;
   const v=nodes[next];
   if(v.marker)v.marker.rotation.y=t*2;
   if(dist(c.cat.position,v)<1.85&&(mode!==0||c.cat.position.y>.5)){
     v.sign.visible=false;if(v.marker)v.marker.visible=false;
     c.audio.playCollect(++next);
     if(next===nodes.length)c.outcome(true,'Finished in '+timer.toFixed(1)+'s');
   }
 };
 r.prompt=()=>c.show(next===nodes.length?'Finished · '+timer.toFixed(1)+'s':(mode===0?'Jump at ':'Find ')+'#'+(next+1)+' · '+Math.ceil(dist(c.cat.position,nodes[next]))+' m · '+timer.toFixed(1)+'s','',null);
 return r;
}

export function commons(c){
 const {page,add,start,message,current,now,cat}=c;
 const ui=document.getElementById('trail-book'),body=ui.querySelector('section');
 let latest,busy=false,stopped=false,seq=0;
 function field(placeholder){
   const input=document.createElement('input');input.placeholder=placeholder;input.maxLength=8;
   input.setAttribute('aria-label',placeholder);body.append(input);return input;
 }
 async function send(op,fields={},render=menu){
   if(busy)return;
   const net=c.socket();if(!net?.connected)return message('Connect to an online Explore server for this activity.');
   const id=++seq,room=current(),title=document.getElementById('trail-title').textContent;
   busy=true;
   try{
     const data=await net.timeout(6000).emitWithAck('commons',{op,...fields});
     if(stopped||seq!==id)return;
     if(data.error)return message(data.error);
     if(op!=='read')latest=data;
     if(room!==current()||!room&&(!ui.open||title!==document.getElementById('trail-title').textContent))return;
     render(data);
   }catch(e){message('Check your connection and refresh before trying again.');}
   finally{busy=false;}
 }
 function load(render){
   page('Community');add('Opening the regional ledger…');send('view',{},render);
 }
 function menu(data){
   page('Community');
   add(data.coins+' coins · '+(data.group?data.group.names.length+' neighbours':'No neighbourhood yet'));
   add('Neighbourhood',()=>square(data),'accent');
   add('Build a challenge',()=>editor(data.route));
   add('Market & auctions',()=>market(data));
   add('Courier desk',()=>courier(data));
   add('Play a friend’s challenge',playCode);
 }
 function playCode(){
   page('Community courses');const key=field('Course code');
   add('Play course',()=>send('read',{code:key.value.trim().toUpperCase()},d=>start(()=>course(c,d))),'accent');
 }
 function square(data){
   page('Neighbourhood');
   const g=data.group;
   if(!g){
     add('Create a permanent neighbourhood or enter a code from a friend in your region.');
     add('Found a neighbourhood',()=>send('found',{},square),'accent');
     const key=field('Neighbourhood code');
     add('Move in',()=>send('join',{code:key.value.trim().toUpperCase()},square));return;
   }
   add('Invite code · '+g.key+'\n'+g.names.join(' · ')+'\n'+data.coins+' coins · '+g.progress+'/6 construction steps');
   add('Share my furnished sunroom',()=>{
     const {wall,floor,items}=c.s().house;
     send('share',{house:{rooms:1,wall,floor,items:items.filter(a=>a[0]===0)}},square);
   });
   add('Stop sharing my room',()=>send('unshare',{},square));
   if(g.homes.length)add('Visit neighbour street · '+g.homes.length,()=>start(()=>street(g)));
   if(g.progress>=2){
     add('Co-op counter · Chef earns 10 coins, server earns 6. Serve within three minutes or the crate spoils.');
     if(g.order)add('Serve '+g.order.name+'’s '+(g.order.item?'shop':'café')+' customer',()=>send('serve',{},square));
     else for(const item of [0,1])add((item?'Shop · Pack ':'Café · Prepare ')+goods[item]+' × 1',()=>send('prepare',{item},square));
   }
   add('Walk to the square',()=>start(()=>garden(g)),'accent');
   if(g.progress<6)add('Contribute · 4 coins',()=>send('build',{},square));
   if(!g.planted)add('Plant strawberries · 2 coins',()=>send('grow',{},square));
   else if(data.time-g.planted>=180000)add('Harvest for everyone',()=>send('gather',{},square));
   else add('Ripening · '+Math.ceil((g.planted+180000-data.time)/1000)+'s');
   if(g.party>data.time)add('Lantern festival in progress');
   else if(g.progress>=2)add('Host a ten-minute festival',()=>send('event',{},square));
   add('Refresh',()=>load(square));
   add('Leave neighbourhood…',()=>{
     page('Move out?');add('If you are the last member, the neighbourhood and garden will be removed.');
     add('Stay',()=>square(data));add('Move out',()=>send('leave'));
   });
 }
 function street(g){
   const r=room(c,'Neighbour Street','Walk through each open doorway to visit a furnished home',0,0xffccad);
   r.r.id=58;r.shared=true;r.private=false;r.outing=g.key;r.spawn={x:0,z:0};
   g.homes.forEach(({name,house},i)=>{
     const side=i%2?1:-1,x=side*9,z=(Math.floor(i/2)-Math.floor((g.homes.length-1)/4))*7;
     block(c.T,r.floor,x,.06,z,10,.1,6.8,[0xeeaf69,0x67ceb7,0xa59cd6,0x9a6052][house.floor]);
     const wall=(a,b,w,d)=>{
       block(c.T,r.floor,a,1.8,b,w,3.6,d,[0x3a7469,0xb95572,0x342d67,0xffde92][house.wall]);
       r.floor.userData.barriers.push([a,b,w,d,0,3.6]);
     };
     wall(x+side*5,z,.22,6.9);
     for(const k of [-1,1])wall(x,z+k*3.4,10,.2);
     for(const [room,id,u,v,angle] of house.items)if(!room){
       const obj=r.put(pieces[id],x+u*.41,z+v*.35,[1.6,1.7,1.35],angle*Math.PI/4,.11);
       if(obj)obj.userData.passable=true;
     }
     const sign=label(c.T,r.floor,name,4);sign.position.set(x,3.6,z);
     r.action(x,z,name+'’s sunroom','Wave',()=>c.cat.showEmote('♡'));
   });
   return r;
 }
 function garden(state){
   const r=room(c,'Lantern Square · '+state.key,'Build and plant in Community · Neighbours can join at any time',0,0x635587);
   r.r.id=55;r.shared=true;r.private=false;r.outing=state.key;
   let g=state;
   const buildings=['gazebo','bakery','windmill'].map((id,i)=>r.put(id,-13+i*13,-11,[9,11,9]));
   const plots=Array.from({length:6},(_,i)=>{
     const x=-10+i*4;r.put('raised-garden-bed-module',x,1,[3.3,.95,3]);
     return r.put('strawberry',x,1,1.5,0,.8);
   });
   const lights=Array.from({length:12},(_,i)=>r.put('star-lantern',Math.sin(i*.524)*16,Math.cos(i*.524)*16,1.5,0,5));
   const net=c.socket(),update=data=>{if(data.key===g.key)g=data;};
   net.on('district:update',update);r.stop=()=>net.off('district:update',update);
   r.move=t=>{
     buildings.forEach((b,i)=>{if(b)b.visible=g.progress>=2*(i+1);});
     for(const v of plots)if(v){v.visible=g.planted>0;v.position.y=.25+.72*Math.min(1,(now()-g.planted)/180000);}
     lights.forEach((glo,i)=>{if(glo){glo.visible=g.party>now();glo.position.y=5+Math.sin(t+i);}});
   };
   r.action(0,6,'Community board','Check progress',()=>send('view',{},d=>{
     if(d.group){update(d.group);message(d.group.names.join(' · ')+' · '+d.group.progress+'/6 built');}
   }));
   r.action(-8,7,'Festival','Dance',()=>cat.showEmote('♪'),()=>g.party>now());
   return r;
 }
 function editor(existing){
   let route=existing?.route.map(p=>p.slice())||[],mode=existing?.mode||0;
   page('Course studio');add('Tap to place 3–12 checkpoints. Keep at least 4 metres between markers. Publishing replaces your previous course.');
   const button=add(themes[mode],()=>{mode=(mode+1)%3;button.textContent=themes[mode];});
   const grid=document.createElement('div');grid.className='plan route';body.append(grid);
   function draw(){
     grid.replaceChildren();route.forEach(([x,z],i)=>{
       const b=add(String(i+1),()=>{route.splice(i,1);draw();},'',grid);
       b.style.left=50+x*2.25+'%';b.style.top=50+z*2.25+'%';
     });
   }
   grid.onclick=e=>{
     if(e.target!==grid)return;
     const b=grid.getBoundingClientRect(),at=f=>Math.round((f-.5)*100/2.25);
     const next=[at((e.clientX-b.left)/b.width),at((e.clientY-b.top)/b.height)];
     const trial=route.concat([next]);
     if(Math.hypot(...next)>22||next.some(n=>Math.abs(n)>19)||route.some(p=>Math.hypot(p[0]-next[0],p[1]-next[1])<4)||trial.length>12)
       return message('Place markers inside the circle with space between them.');
     route=trial;message('');draw();
   };
   draw();
   const valid=()=>safeRoute(route)||message('Add at least three separated markers.');
   if(existing)add('Published · '+existing.key);
   add('Test run',()=>{if(valid())start(()=>course(c,{mode,route}));});
   add('Publish & get code',()=>{if(valid())send('publish',{route,mode},d=>{editor(d.route);message('Share code · '+d.route.key);});},'accent');
   add('Enter a friend’s code',playCode);
 }
 function market(d){
   page('Market & auctions');add(d.coins+' coins · Prices change with supply. Crates and bids are held until the next market visit after the three-minute auction.');
   add('Refresh market',()=>load(market),'accent');
   for(const a of d.auctions){
     const title=goods[a.item]+' · '+a.name+' · '+a.price+' coins · '+Math.ceil((a.until-d.time)/1000)+'s';
     if(a.mine||a.leading)add(title+(a.mine?' · Yours':' · Leading'));
     else add(title+'\nBid '+(a.price+1),()=>send('bid',{id:a.id,price:a.price+1},market));
   }
   goods.forEach((name,item)=>{
     const [price,stock]=d.prices[item];
     add(name+' · '+d.stock[item]+' owned · '+stock+' in stock');
     const row=document.createElement('div');row.className='bar';body.append(row);
     if(stock)add('Buy '+(price+3),()=>send('buy',{item},market),'',row);
     if(d.stock[item]){
       add('Sell '+price,()=>send('sell',{item},market),'',row);
       add('Auction',()=>send('offer',{item},market),'',row);
     }
   });
 }
 function courier(d){
   page('Courier desk');
   if(d.delivery){
     add('Bring one '+goods[d.delivery.item]+' crate to Purrington’s vet clinic within '+Math.ceil((d.delivery.due-d.time)/1000)+'s · 22 coins.');
     add('Travel to Purrington',()=>start(()=>purrington(c)),'accent');
   }else{
     add('Next delivery · '+goods[Math.floor(d.time/300000)%4]+' · 22 coins');
     add('Accept delivery',()=>send('accept',{},courier),'accent');
   }
   add('Market & auctions',()=>market(d));
 }
 c.delivery=()=>latest?.delivery?.due>now();
 c.deliver=()=>send('deliver',{},()=>message('Crate delivered · +22 coins'));
 return {open(){page('Community');add('Neighbourhood',()=>load(square),'accent');add('Course studio',()=>editor(latest?.route));add('Regional ledger & saved course',()=>load(menu));add('Market & auctions',()=>load(market));add('Courier desk',()=>load(courier));add('Play a friend’s challenge',playCode);},market:()=>load(market),jobs:()=>load(courier),stop(){stopped=true;seq++;}};
}
