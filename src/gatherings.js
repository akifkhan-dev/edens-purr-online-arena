import {randomBytes} from 'node:crypto';
import {z} from 'zod';
import {pads} from '../public/js/horizon-rules.js';

const failure=error=>({error});
const scheme=z.discriminatedUnion('op',[
 z.object({op:z.literal('host'),kind:z.enum(['party','hospital','seek']),theme:z.number().int().min(0).max(3)}).strict(),
 z.object({op:z.literal('join'),key:z.string().regex(/^[0-9A-F]{8}$/)}).strict(),
 z.object({op:z.literal('emote'),index:z.number().int().min(0).max(4)}).strict(),
 ...['view','begin','switch','tag','dance','leave'].map(op=>z.object({op:z.literal(op)}).strict())
]);
export function gatherings(){
 const rooms=new Map();
 return function bind(socket,region,active,pose,register){
   let group,emoted=0;
   const snapshot=g=>({key:g.key,kind:g.kind,theme:g.theme,host:g.host,people:g.members.size,solved:g.solved,
     start:g.start,end:g.end,found:[...g.found],now:Date.now(),dances:g.dancers.size});
   function notify(g){
     for(const s of g.members.keys())s.emit('gather:update',snapshot(g));
   }
   function leave(){
     if(!group)return;
     const g=group;group=null;
     g.members.delete(socket);g.found.delete(socket.id);g.dancers.delete(socket.id);
     if(!g.members.size||g.host===socket.id){
       rooms.delete(g.key);
       for(const [s,m] of g.members){m.clear();s.emit('gather:end',g.key);}
       g.members.clear();
     }else notify(g);
   }
   socket.on('gather:leave',leave);
   socket.on('disconnect',leave);
   register('gather',scheme,req=>{
     const {op}=req,now=Date.now();
     if(!active())return failure('Return to Explore first.');
     if(op==='leave'){leave();return {ok:true};}
     if(op==='emote'){
       const p=pose();
       if(p?.course!==-1||now-emoted<1600||group?.kind==='seek')return failure('Meet your friend on the main island.');
       emoted=now;
       socket.to('field:'+region()).emit('island:gesture',{id:socket.id,index:req.index,x:p.x,z:p.z});return {ok:true};
     }
     if(op==='join'||op==='host'){
       if(group)return failure('Leave your current group first.');
       if(op==='host'){
         let key;
         do{key=randomBytes(4).toString('hex').toUpperCase();}while(rooms.has(key));
         group={key,kind:req.kind,theme:req.theme,region:region(),host:socket.id,members:new Map(),start:0,end:0,found:new Set(),dancers:new Set(),solved:false};
         rooms.set(key,group);
       }else{
         const g=rooms.get(req.key);
         if(!g||g.region!==region()||g.start||g.members.size>=8)return failure('Check the invitation, region and available seats.');
         group=g;
       }
       group.members.set(socket,{pose,clear(){group=null;}});notify(group);
       return snapshot(group);
     }
     const g=group;
     if(!g||region()!==g.region)return failure('The gathering has ended.');
     if(op==='view')return snapshot(g);
     if(op==='dance'&&g.kind==='party'&&pose()?.course===56){
       g.dancers.add(socket.id);
       for(const s of g.members.keys())s.emit('gather:beat',g.key);
     }else if(op==='switch'&&g.kind==='hospital'){
       const players=[...g.members.values()].map(m=>m.pose()).filter(p=>p?.course===57&&p.y<2);
       if(!pads.every(([x,z])=>players.some(p=>Math.hypot(p.x-x,p.z-z)<3.3)))return failure('Stand on both switches together.');
       g.solved=true;
     }else if(op==='begin'&&g.kind==='seek'&&!g.start&&g.host===socket.id&&g.members.size>=2){
       g.start=now+20000;g.end=g.start+120000;
     }else if(op==='tag'&&g.kind==='seek'&&g.host===socket.id&&g.start&&now>=g.start&&now<g.end&&pose()?.course===-1){
       const p=pose();
       for(const [s,m] of g.members){
         const v=m.pose();
         if(s!==socket&&v?.course===-1&&Math.hypot(p.x-v.x,p.z-v.z)<4)g.found.add(s.id);
       }
     }else return failure('Wait for your group or check your role.');
     notify(g);return snapshot(g);
   });
   return {leave,send(peer){
     const g=group;
     if(g?.kind==='seek'&&peer.course!==-1)leave();
     if(peer.course===56||peer.course===57){
       if(group&&peer.course===(g.kind==='party'?56:g.kind==='hospital'?57:-1))
         for(const s of g.members.keys())if(s!==socket)s.volatile.emit('field:peer',{...peer,outing:g.key});
       return true;
     }
     if(group?.kind==='seek'&&g.start&&Date.now()<g.end&&g.host!==socket.id&&!g.found.has(socket.id)){
       return true;
     }
     return false;
   }};
 };
}
