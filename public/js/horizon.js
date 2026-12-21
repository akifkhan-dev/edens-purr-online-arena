import {commonsLife} from './commons-life.js';
import {freshHorizon,validHorizon,dest,events,mood,pads} from './horizon-rules.js';
import {dist} from './island-rules.js';
import {place} from './world-models.js';
import {room} from './crossing-world.js';
import {block} from './trail-rides.js';
import {adventure,festival} from './horizon-worlds.js';
import {memorial} from './memorial.js';

const el=id=>document.getElementById(id);
const stamps=[
 ['#cae8d8','M12 2 6 10h3l-5 7h16l-5-7h3L12 2zm0 15v5'],
 ['#ffddb4','M5 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M8 22l4-12 4 12M12 3v7M5 10h14M7 5l10 10M17 5 7 15'],
 ['#c8e6ed','M2 12q5-9 15-1l5-5v12l-5-5Q7 21 2 12zm5-1v1m5-3-2-5 7 2'],
 ['#dcd5eb','M4 21V4h16v17H4zm5 0v-6h6v6M9 9h6m-3-3v6'],
 ['#dfedbf','M2 12 12 3l10 9M5 10v8h14v-8M2 18h20m-12 0v4m4-4v4m-4-4v-6h4v6'],
 ['#f9dcca','M12 2l3 7 7 .5-5.5 5L18 22l-6-4-6 4 1.5-7.5L2 9.5 9 9z'],
 ['#fad5df','M2 18C2-1 22-1 22 18M6 18C6 5 18 5 18 18M10 18c0-6 4-6 4 0'],
 ['#f6e7b7','M2 10 12 2l10 8M5 9v12h14V9m-9 12v-8h4v8m2-16V3h3v4'],
 ['#d5e3fb','M7 4h10M7 18h10M12 1v3m0 14v5M8 4Q0 11 8 18M16 4q8 7 0 14M11 4q-4 7 0 14m2-14q4 7 0 14']
];
const lessons=[['Follow the lights','Walk to the glowing star and interact to pick it up.'],['The first leap','Hop inside the gold ring.'],['Bring it home','Carry the spark to the little house.']];
export function horizon(ctx){
 const {cat,explore,T,now,show,announce,current,peers}=ctx,w=explore.state,p=cat.position;
 w.horizon??=freshHorizon();
 const h=()=>w.horizon;
 const ui=el('horizon-menu'),body=ui.querySelector('section'),note=ui.querySelector('output');
 let net,group,waiting=false,stopped=false,gesture,beat=0,hide=null,revision=0;
 function save(fn,pts=0){
   const last=h(),a=structuredClone(last);
   fn(a);if(!validHorizon(a))return false;
   w.horizon=a;
   if(!explore.commit(pts)){w.horizon=last;message('Save failed. Check device storage.');return false;}
   return true;
 }
 function win(i,text){
   if(h().cleared&1<<i)return announce(text+' · Already stamped');
   if(save(a=>a.cleared|=1<<i,65)){cat.showEmote('★');ctx.outcome(true,text+' · +65 pts');}
 }
 const message=t=>{if(ui.open)note.textContent=t;else announce(t);};
 function page(title){
   revision++;ctx.clear();el('navigator').close();el('trail-book').close();
   body.replaceChildren();el('horizon-title').textContent=title;note.textContent='';
   if(!ui.open)ui.showModal();ui.scrollTop=0;
   if(title!=='Beyond the island')add('‹ Back to island guide',home,'back');
 }
 function add(title,run,css='',parent=body){
   const b=document.createElement(run?'button':'p');b.textContent=title;b.className=css;
   if(run)b.onclick=run;parent.append(b);return b;
 }
 function start(builder){
   if(current()||ctx.blocked())return message('Finish your activity first.');
   if(group?.kind==='seek')return message('Leave hide-and-seek first.');
   ui.close();hide=null;ctx.start(()=>builder(c));
 }
 const c={...ctx,get origin(){return ctx.origin;},h,save,win,page,add,message,body,startWorld:start,home};
 const daylife=commonsLife(c);
 function home(){
   if(current()||ctx.blocked())return;
   page('Beyond the island');
   add('Island passport  ·  '+dest.filter((_,i)=>h().cleared&1<<i).length+' / 9 stamps',null,'passport');
   if(h().guided<3)add('First steps · '+lessons[h().guided][0],()=>start(tutorial),'accent');
   add('Friends & gatherings',friends,'accent');
   add('Household',()=>{ui.close();el('kittens-open').click();});
   add('Neighbourhood & co-op shops',()=>{ui.close();el('community-open').click();});
   const grid=document.createElement('div');grid.className='cards';body.append(grid);
   const copy=['A forest that changes','Wheel & carousel','Underwater kingdom','Co-op escape','Treehouse bridges','Adam & Eve','Memorial garden','Life at cat scale','Parade & games'];
   dest.forEach((title,i)=>{
     const b=add((h().cleared&1<<i?'★ ':'')+title,()=>{
       if(i===3)return hospital();
       if(i===6)return memorial(c);
       if(i===8)return start(festival);
       if(i===0&&!save(a=>a.visits++))return;
       start(()=>adventure(c,i));
     },'',grid);
     const [tint,path]=stamps[i];b.style.setProperty('--tint',tint);
     b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>');
     const t=document.createElement('small');t.textContent=copy[i];b.append(t);
   });
   if(h().keepsake)add('Adam & Eve’s star · '+(h().chapter===4?'Wearing':'Equip'),()=>{save(a=>a.chapter=a.chapter===4?3:4);home();});
   add('Visit Clover’s market west of the cottage. Repaired landmarks stay in your world. A festival prize refreshes every ten minutes.');
 }
 function tutorial(){
   const r=room(c,'First steps','Reach the next glowing marker',0,0xffefb6);
   r.put('cottage-house',0,-16,[9,6,7]);r.put('apple-tree',8,-10,6);
   r.put('apple-tree',-8,-10,7);
   [[0,6],[5,0],[0,-10]].forEach(([x,z],i)=>{
     const star=r.item('star-pickup',x,z,1.5,1.4);
     const prev=r.move;r.move=(t,dt)=>{prev?.(t,dt);if(star){star.visible=i===h().guided;star.rotation.y=t*2;}};
     r.action(x,z,lessons[i][1],['Take star','Catch in air','Light porch'][i],()=>{
       if(i===1&&p.y<.4)return announce('Hop, then interact in the air.');
       if(save(a=>a.guided++,15)){ctx.audio.playCollect(i+1);announce(i===2?'First steps complete · +45 points':lessons[i+1][1]);}
     },()=>h().guided===i);
   });
   r.action(0,-10,'Home at last','Return',()=>ctx.leave(),()=>h().guided===3);
   return r;
 }
 function friends(){
   page('Friends & gatherings');
   if(group?.kind==='seek'){
     add('Invitation · '+group.key+' · '+group.people+' players');
     if(group.host===net.id&&!group.start)add('Begin hiding round',()=>send({op:'begin'},()=>ui.close()));
     add('Return to the game',()=>ui.close());
     add('Leave round',()=>{quit();friends();});
     return;
   }
   add('Share an eight-character invitation with up to seven friends on this server region. The group closes when the host leaves.');
   const input=document.createElement('input');input.placeholder='Invitation code';input.maxLength=8;input.setAttribute('aria-label',input.placeholder);body.append(input);
   add('Join gathering',()=>send({op:'join',key:input.value.trim().toUpperCase()},arrive),'accent');
   add('Host island hide-and-seek',()=>host('seek'));
   add('Host Hollow Ward',()=>host('hospital'));
   events.forEach((name,theme)=>add('Host · '+name,()=>host('party',theme)));
   add('Nearby gestures · A friend within five metres can respond with the same action.');
   mood.forEach((v,index)=>add(v,()=>send({op:'emote',index},()=>{
     ui.close();perform(index);
   })));
 }
 function hospital(){
   page('Hollow Ward');add('Both cats must stand on different switches to unlock the exit. Join through Friends & gatherings.');
   add('Host co-op escape',()=>host('hospital'),'accent');add('Join a friend',friends);
   add('Solo rehearsal · No stamp',()=>start(()=>ward(true)));
 }
 const host=(kind,theme=0)=>send({op:'host',kind,theme},arrive);
 function arrive(data){
   group=data;
   if(group.kind==='seek'){friends();return;}
   start(()=>group.kind==='hospital'?ward(false):party());
 }
 async function send(req,next=()=>{}){
   bind();if(waiting)return;
   if(!net?.connected)return message('Connect to an online Explore server.');
   waiting=true;
   const at=revision,source=net,on=current(),modal=ui.open;
   try{
     const data=await net.timeout(5000).emitWithAck('gather',req);
     if(stopped||net!==source||at!==revision||on!==current()||modal&&!ui.open){
       if(['host','join'].includes(req.op)&&data.key)source.emit('gather:leave');
       return;
     }
     if(data.error)return message(data.error);
     if(data.key)group=data;
     next(data);
   }catch{message('Check your connection.');}finally{waiting=false;}
 }
 function quit(){if(group)net?.emit('gather:leave');group=null;hide=null;cat.visualGroup.visible=true;}
 function shared(r,id){
   r.r.id=id;r.shared=true;r.private=false;r.outing=group.key;
   r.r.name+=' · '+group.key;r.stop=quit;return r;
 }
 function party(){
   const {theme}=group;
   const r=shared(room(c,events[theme],'Invite friends with the code above · Meet at the piano', [2,5,0,3][theme], [0xffc6c5,0x392852,0xc3edff,0xffae84][theme]),56);
   for(let i=0;i<18;i++){
     const x=20*Math.sin(i*.349),z=20*Math.cos(i*.349);
     const prop=r.put(['candy-cane','skyscraper','cherry-blossom-tree','palm-tree'][theme],x,z,[6,theme===1?16:8,6],0,theme===1?-7:0);if(prop)prop.userData.passable=true;
     r.put('star-lantern',x*.63,z*.63,1.25,0,5);
   }
   const piano=r.put('upright-piano',0,-5,[5,3,3]);if(piano)piano.userData.passable=true;r.put('rug',0,0,[14,.09,12]);
   for(const x of [-8,8]){
     r.put('coffee-table',x,0,[5,1.5,3]);r.put(theme===0?'cake-slice':'tea-cup',x,0,1.25,0,1.5);
     r.action(x,3,'Refreshments','Toast',()=>cat.showEmote('♡'));
   }
   r.action(0,-2,()=>group?.people+' guests · '+group?.dances+' dancers','Dance',()=>send({op:'dance'}));
   r.after=()=>{if(beat>now()){cat.visualGroup.position.y=.6*Math.abs(Math.sin(now()*.009));cat.visualGroup.rotation.z=.24*Math.sin(now()*.01);}};
   return r;
 }
 function ward(practice){
   const r=room(c,'Hollow Ward','Read the chart, power both switches, then escape north',9,0x172335);
   r.hall(16,20);
   let chart=false,mask=0;
   const open=()=>practice?mask===3:group?.solved;
   r.scene.fog=new T.FogExp2(0x142335,.042);
   for(const side of [-1,1]){
     r.wall(side*10,0,12,.45,5);
     for(const z of [-13,6,14]){
       r.put('dog-bed',side*12,z,[4,1.1,6]);r.put('curtains',side*15,z,[.6,6,6]);
       block(T,r.floor,side*12,1.9,z-3,3,.45,.3,0xe8dacc);
     }
   }
   const beacon=new T.PointLight(0xcc4d5a,1,18);beacon.position.set(0,4,1);r.floor.add(beacon);
   r.put('scroll',0,6,[3,1.3,3],0,1);
   r.action(0,6,'Ward chart · The twins woke together','Read chart',()=>{chart=true;announce('West and east · Stand on the two gold rings together.');},()=>!chart);
   pads.forEach(([x,z],i)=>{
     r.put('energy-crystal',x,z-2,3);
     r.action(x,z,i?'East breaker':'West breaker','Switch on',()=>{
       if(practice){mask|=1<<i;announce(mask===3?'Exit open':'Now the other switch');}
       else send({op:'switch'},()=>announce('Power restored'));
     },()=>chart&&!open()&&!(mask&1<<i));
   });
   const door=r.put('shoji-sliding-wall',0,-17,[6,6,.5]);
   r.move=t=>{if(door)door.position.x=open()?6:0;beacon.color.setHex(open()?0x67ffbf:0xf0646d);beacon.intensity=open()?1.5:.72+.28*Math.sin(t*3);};
   r.action(0,-14,'Exit unlocked','Escape',()=>{if(!practice)win(3,'Escaped the ward');ctx.leave();},open);
   return practice?r:shared(r,57);
 }
 const spots=[[-7,11],[7,11],[-72,-40],[65,-39],[64,55],[-73,41],[-15,-84],[18,77]];
 const crates=spots.map(([x,z],i)=>{
   const id=['bush','wooden-crate','dresser'][i%3];
   const g=place(ctx.world,id,x,0,z,[4,3.4,4])||block(T,ctx.world,x,1.6,z,3.4,3.2,3.4,0xa4754c);
   g.userData.passable=true;g.userData.verb=['Hide in bush','Hide in box','Hide in dresser'][i%3];
   return g;
 });
 let invitation;
 function perform(index){
   gesture={index,end:now()+3400};cat.showEmote(['♡','♪','!','★','Z'][index]);invitation=null;
 }
 const feedback=data=>{
   if(current()||dist(data,p)>5||group?.kind==='seek')return;
   announce((peers.get(data.id)?.name||'A friend')+' · '+mood[data.index]);
   const v=peers.get(data.id);if(v){
     v.gestureUntil={index:data.index,end:now()+3400};
     if(!gesture||gesture.end<now())invitation={...data,until:now()+6000};
   }
 };
 const update=g=>{if(g.key===group?.key){group=g;if(ui.open&&!waiting&&g.kind==='seek')friends();}};
 function ended(key){if(group?.key!==key)return;const cleared=group.kind==='hospital'&&group.solved;
   group=null;hide=null;cat.visualGroup.visible=true;
   if(current()?.outing===key){if(cleared)win(3,'Escaped the ward');ctx.leave();}
   ui.close();announce('Gathering ended');}
 const disconnected=()=>{if(group)ended(group.key);};
 const music=key=>{if(key===group?.key){beat=now()+4500;[392,523,659,784].forEach((hz,i)=>ctx.audio.chirp(hz,hz*1.1,.25,.05,i*.21));}};
 function detach(){net?.off('gather:update',update).off('gather:end',ended).off('gather:beat',music).off('island:gesture',feedback).off('disconnect',disconnected);}
 function bind(){
   const n=ctx.socket();if(net===n)return;detach();net=n;
   net?.on('gather:update',update).on('gather:end',ended).on('gather:beat',music).on('island:gesture',feedback).on('disconnect',disconnected);
 }
 const crown=Array.from({length:5},()=>block(T,ctx.world,0,0,0,.16,.24,.16,0xffcd64));
 const star=block(T,ctx.world,0,0,0,.42,.42,.42,0xffcb56);star.material.emissive.setHex(0xc78823);
 function tick(t,dt,sky,moving){
   bind();
   if(current()){if(group?.kind==='seek')quit();return;}
   daylife.tick(t,dt,sky);
   crown.forEach((v,i)=>{v.visible=h().fest===Math.floor(now()/600000);if(v.visible){v.position.set(p.x+Math.cos(t+i*1.257),p.y+3.9,p.z+Math.sin(t+i*1.257));v.material.emissive.setHex(0xe77442);}});
   star.visible=h().chapter===4;star.position.set(p.x+1.5*Math.sin(t),p.y+3.4,p.z+1.5*Math.cos(t));star.rotation.set(t,2*t,t);
   const seek=group?.kind==='seek'&&group.start>0;
   if(hide&&(!seek||dist(p,hide)>2||moving)){hide=null;cat.visualGroup.visible=true;}
   crates.forEach((g,i)=>{g.visible=!!seek&&dist(g.position,p)<50;});
   if(hide)cat.visualGroup.visible=false;
   if(gesture?.end>now()&&!moving){
     const {index}=gesture;
     if(index===0){cat.paws[0].rotation.x=cat.paws[1].rotation.x=-1.14;cat.headGroup.rotation.z=.22;}
     if(index===1){cat.motion=[0,0,1,.5+.45*Math.sin(9*t)];cat.headGroup.rotation.x=.34;}
     if(index===2)cat.visualGroup.position.y=.55*Math.abs(Math.sin(8*t));
     if(index===3)cat.paws[0].rotation.x=-1.35;
     if(index===4)cat.homePose=[0,1,0,1];
   }
   for(const v of peers.values())if(v.gestureUntil?.end>now()){
     const type=v.gestureUntil.index;
     if(v.visitor){
       const actor=v.visitor;
       if(type===0)actor.paws[0].rotation.x=actor.paws[1].rotation.x=-1.14;
       if(type===1)actor.motion=[0,0,1,.5+.45*Math.sin(9*t)];
       if(type===3)actor.paws[0].rotation.x=-1.35;
       if(type===4)actor.homePose=[0,1,0,1];
     }
     v.model.rotation.z=[.22,.12,0,-.17,.04][type]*Math.sin(t*3);
     if(type===2)v.model.position.y+=.22*Math.abs(Math.sin(8*t));
   }else if(v.gestureUntil){v.model.rotation.z=0;if(v.visitor){v.visitor.motion=null;v.visitor.homePose=null;}delete v.gestureUntil;}
 }
 function prompt(){
   if(group?.kind!=='seek'){
     if(invitation&&invitation.until>now()&&dist(p,invitation)<5&&!ctx.blocked()){
       const index=invitation.index;
       show((peers.get(invitation.id)?.name||'Friend')+' · '+mood[index],'Join in',()=>send({op:'emote',index},()=>perform(index)));return true;
     }
     return daylife.prompt();
   }
   const g=group,seeker=g.host===net.id;
   if(!g.start){show(g.key+' · '+g.people+' players',seeker?'Start round':'Group',()=>seeker?send({op:'begin'}):friends());return true;}
   const left=Math.ceil((g.end-now())/1000);
   if(left<=0||g.found.length>=g.people-1){
     show(g.found.length>=g.people-1?'Seeker wins':'Hiders win','Finish',quit);return true;
   }
   if(seeker)show(now()<g.start?'Hiding · '+Math.ceil((g.start-now())/1000)+'s':g.found.length+' found · '+left+'s',now()<g.start?'':'Search nearby',()=>send({op:'tag'}));
   else{
     const box=crates.find(g=>dist(g.position,p)<3);
     show(g.found.includes(net.id)?'Found!':hide?'Tucked away · Move to leave':'Hide anywhere · '+left+'s',box&&!hide?box.userData.verb:'Group',()=>{if(box&&!hide){p.x=box.position.x;p.z=box.position.z;hide=box.position;}else friends();});
   }
   return true;
 }
 el('horizon-open').onclick=home;
 return {tick,prompt,home,stop(){stopped=true;quit();detach();ui.close();el('horizon-open').onclick=null;}};
}
