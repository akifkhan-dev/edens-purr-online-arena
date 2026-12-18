import {studio} from './island-art.js';
import {label} from './willow-art.js';
const el=id=>document.getElementById(id);
export function plazaArt(T,room){
 const {floor}=room,a=studio(T,floor);
 room.spawn={x:0,z:13};
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
   a.box([0x49debf,0xbc79ee,0xf69275,0xffdc74][(i+j*3)%4],7+i*2,.14,5+j*2,1.88,.2,1.88);
 }
 for(let j=0;j<5;j++){
   a.disc(0x774365,7+j*2,1.23,3,.83,2.46,.83);
   a.disc(0xffd88a,7+j*2,2.5,3,.88,.19,.88);
 }
 for(const [name,x,z] of [['Dance & music',11,6],['Bonfire',-9,9],['Lookout',0,-11],['Runway',0,0]]){
   label(T,floor,name,5).position.set(x,4,z);
 }
 for(let i=0;i<9;i++){
   const u=i*2.4,x=18*Math.sin(u),z=18*Math.cos(u);
   if(z>10&&Math.abs(x)<12)continue;
   for(let j=-1;j<=1;j++){
     const u=x+j*1.7;
     a.ball(j?0x236467:0x388575,u,1.32,z,1.75,1.89,1.44);
     a.ball(0x77b875,u,2.57,z,1.24,.91,1.18);
     floor.userData.blocks.push({x:u,z,radius:1.94});
   }
 }
 a.finish();
}
export function square({socket,cat,peers,explore,current,audio,announce,clear,page,add,close}){
 const strip=el('square-strip'),button=strip.querySelector('button'),text=strip.querySelector('span');
 const here=()=>current()?.r.id===16;
 let net,round,active=false,playing=false,until=0;
 function note(n){
   if(!here())return;
   const x=[262,294,330,392,440][n%5];
   if(n>=5)audio.chirp(180+n*9,51,.19,.11);
   else{audio.chirp(x,x,.48,.07);audio.chirp(x*2,x*2,.32,.033);}
 }
 function update(r){
   if(!here())return;
   round=r.result?null:r;
   if(r.result)announce(r.result);
   if(r.start&&r.seeker&&explore.serverTime<r.start)clear();
 }
 function act(op){
   if(!net?.connected)return announce('Join the same online region to play together.');
   net.timeout(3000).emit('square:act',op,(err,ok)=>{
     if(err||!ok)return announce(op==='seek'?'No hidden cat within 3.8 m':'Try again once the square is ready.');
     if(op==='leave')round=null;
   });
 }
 function music(){
   page('The lantern stage');
   add('Play for nearby cats. Notes are shared with everyone in the square.');
   for(let n=0;n<10;n++)add(n<5?'Chimes · '+['C','D','E','G','A'][n]:'Drum '+(n-4),()=>{
     note(n);if(net?.connected)act(n);
   });
   add('Dance for 15 seconds',()=>{until=explore.serverTime+15000;close();});
 }
 function dance(v,t){
   v.rotation.z=.28*Math.sin(t*5);v.position.y+=.52*Math.abs(Math.sin(t*5));
 }
 function tick(){
   const next=socket();
   if(net!==next){
     detach();net=next;
     net?.on('square:note',note);net?.on('square:round',update);net?.on('disconnect',reset);
   }
   if(!here()){
     if(active){reset();active=false;}
     return;
   }
   active=true;strip.hidden=false;
   const time=explore.serverTime,pre=round?.start>time;
   playing=until>time;
   if(playing)dance(cat.visualGroup,time*.001);
   for(const p of peers.values()){
     if(p.dance&&p.model.visible)for(const m of p.model.children)if(m.isInstancedMesh || m.userData.peerBody)dance(m,time*.001);
   }
   if(pre&&round.seeker){cat.velocity.x=0;cat.velocity.z=0;}
   const search=round?.seeker&&!pre;
   const msg=!round?'Hide & seek':!round.start?'Waiting for a friend':(pre?(round.seeker?'Count':'Hide'):round.caught?'Found':search?'Find '+round.left:'Stay hidden')+' · '+Math.max(0,Math.ceil(((pre?round.start:round.end)-time)/1000))+'s';
   if(text.textContent!==msg)text.textContent=msg;
   const label=!round?'Join':search?'Search':'Leave';
   if(button.textContent!==label)button.textContent=label;
   document.body.classList.toggle('counting',!!(pre&&round.seeker));
   for(const p of peers.values())if(p.course===16&&p.model.userData.tag)p.model.userData.tag.visible=!round?.seeker;
 }
 button.onclick=()=>act(!round?'join':round.seeker&&round.start<=explore.serverTime?'seek':'leave');
 function reset(){
   for(const p of peers.values())if(p.model.userData.tag)p.model.userData.tag.visible=true;
   round=null;playing=false;until=0;strip.hidden=true;document.body.classList.remove('counting');
 }
 function detach(){net?.off('square:note',note);net?.off('square:round',update);net?.off('disconnect',reset);reset();}
 return {music,tick,get playing(){return playing;},stop(){detach();button.onclick=null;}};
}
