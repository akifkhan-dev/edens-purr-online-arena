import {crewReach,crewHeight,chart,helm,seals,vault} from '../public/js/crossing-rules.js';
import {randomInt,randomUUID} from 'node:crypto';

// Only the members of one crew or one shop can see its poses. No local save,
// inventory, photograph or account identifier is transferred to another player.
export function crossings(io,clock=Date.now){
 const crews=new Set(),shops=new Map(),members=new Map();
 function state(g){
   return {phase:g.phase,count:g.players.size,leg:g.leg,lives:g.lives,way:g.way,
     ready:g.ready,plates:g.plates,until:g.until};
 }
 function sync(g){
   for(const m of g.players.values())m.socket.emit('crossing:state',{...state(g),reading:g.reader===m.id});
 }
 function remove(m){
   const g=m.group;if(!g)return;
   g.players.delete(m.id);m.group=null;members.delete(m.id);
   m.socket.leave(g.room);
 }
 function end(g,reason,won=false){
   clearTimeout(g.timer);crews.delete(g);shops.delete(g.host);
   for(const m of g.players.values()){
     m.socket.emit('crossing:end',{reason,won});remove(m);
   }
 }
 function plates(g){
   const mask=[...g.players.values()].reduce((b,m)=>b|(m.near(seals[0],2.45)?1:m.near(seals[1],2.45)?2:0),0);
   if(g.plates===mask)return;
   g.plates=mask;
   if(mask===3)g.phase='vault';
   sync(g);
 }
 function attach(socket,id,zone,active,name){
   let last=-Infinity;
   const m={socket,id,group:null,pose:null,near([x,z],r=crewReach){
     return m.pose&&clock()-m.at<1800&&Math.hypot(m.pose.x-x,m.pose.z-z)<=r&&m.pose.y<crewHeight;
   }};
   function leave(){
     const g=m.group;if(!g)return;
     remove(m);
     if(g.host){if(g.host===socket.id)end(g,'The shop closed');return;}
     if(!g.players.size||g.phase!=='port'&&g.players.size<2)return end(g,'Crew left · Voyage ended');
     if(g.reader===id){g.ready=false;g.reader=null;}
     if(g.phase==='dive')plates(g);
     sync(g);
   }
   function join(g){
     members.set(id,m);m.group=g;m.pose=null;
     g.players.set(id,m);socket.join(g.room);
   }
   function pose(peer){
     const g=m.group;if(!g||g.zone!==zone()||peer.course!==(g.host?49:48))return;
     m.pose=peer;m.at=clock();
     socket.to(g.room).volatile.emit('field:peer',peer);
     if(g.phase==='dive')plates(g);
   }
   socket.on('crossing:leave',leave);socket.on('disconnect',leave);
   socket.on('crossing:act',(a,ack)=>{
     if(typeof ack!=='function'||!a||typeof a!=='object')return;
     const now=clock(),fail=error=>ack({error});
     if(!active()||now-last<100)return fail('Try again in a moment');
     last=now;
     const op=a.op;
     if(op==='list')return ack({shops:[...shops.values()].filter(g=>g.zone===zone()&&g.players.size<16)
       .slice(0,40).map(({host,title,index,style})=>({host,title,index,style}))});
     if(!m.group){
       if(members.has(id))return fail('Already visiting on another device');
       if(op==='host'&&Number.isInteger(a.index)&&a.index>=0&&a.index<7&&Number.isInteger(a.style)&&a.style>=0&&a.style<3){
         const g={host:socket.id,room:'shop:'+socket.id,title:name(),index:a.index,style:a.style,zone:zone(),players:new Map()};
         shops.set(socket.id,g);join(g);return ack({ok:true});
       }
       if(op==='visit'){
         const g=shops.get(a.host);
         if(!g||g.zone!==zone()||g.players.size>=16)return fail('Shop closed or full');
         join(g);return ack({index:g.index,style:g.style,title:g.title});
       }
       if(op!=='crew')return fail('Join a crew first');
       let g=[...crews].find(v=>v.zone===zone()&&v.phase==='port'&&v.players.size<6);
       if(!g){
         g={zone:zone(),room:'crew:'+randomUUID(),phase:'port',leg:0,lives:3,way:-1,ready:false,plates:0,
            until:now+180000,players:new Map()};
         crews.add(g);g.timer=setTimeout(()=>end(g,'Crew gathering timed out'),180000);g.timer.unref();
       }
       join(g);sync(g);return ack(state(g));
     }
     const g=m.group;
     if(g.host||g.zone!==zone()||now>=g.until)return fail('Voyage unavailable');
     if(op==='sail'&&g.phase==='port'&&g.players.size>=2&&m.near(chart)){
       clearTimeout(g.timer);g.until=now+300000;
       g.timer=setTimeout(()=>end(g,'The tide turned · Try again'),300000);g.timer.unref();
       g.phase='sail';
     }else if(op==='read'&&g.phase==='sail'&&!g.ready&&m.near(chart)){
       g.reader=id;g.way=randomInt(2);g.ready=true;
     }else if(op==='steer'&&g.phase==='sail'&&g.ready&&(a.side===0||a.side===1)&&m.near(helm[a.side])){
       if(g.reader===id)return fail('A second cat must steer');
       g.ready=false;g.way===a.side?g.leg++:g.lives--;g.way=-1;
       if(!g.lives){end(g,'Ship grounded · Try again');return ack({ok:true});}
       if(g.leg===3){g.phase='dive';for(const v of g.players.values())v.pose=null;}
     }else if(op==='open'&&g.phase==='vault'&&m.near(vault)){
       end(g,'Wreck recovered · 120 house points each',true);return ack({ok:true});
     }else return fail('Check your position and the current objective');
     sync(g);ack({ok:true});
   });
   return {leave,pose};
 }
 return attach;
}
