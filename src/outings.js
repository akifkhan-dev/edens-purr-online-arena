import {randomBytes} from 'node:crypto';
import {z} from 'zod';
import {schedule,validHouse,posts} from '../public/js/trail-rules.js';

const request=z.discriminatedUnion('op',[
 z.object({op:z.literal('join'),code:z.string().regex(/^[A-F0-9]{8}$/)}).strict(),
 z.object({op:z.literal('party'),house:z.custom(validHouse),room:z.number().int().min(0).max(3)}).strict(),
 z.object({op:z.literal('camp'),biome:z.number().int().min(0).max(5)}).strict(),
 z.object({op:z.literal('ride'),kind:z.number().int().min(0).max(6).refine(i=>[2,3,4].includes(i))}).strict(),
 z.object({op:z.literal('help'),restore:z.boolean().optional()}).strict()
]);
const bounded=z.number().finite().min(-30).max(30);
const motion=z.object({x:bounded,z:bounded,y:bounded,yaw:z.number().finite().min(-10000).max(10000),speed:bounded}).strict();
const ids={party:50,camp:51,ride:52,help:53};
export function outings(){
 const groups=new Map();
 return (socket,region,inField,register)=>{
   let group,pose,last=0;
   function leave(){
     const g=group;if(!g)return;
     group=null;pose=null;g.members.delete(socket);
     if(g.id===52&&g.host!==socket)g.host.emit("outing:seat",{key:g.key,present:false});
     if(!g.members.size||g.host===socket){
       groups.delete(g.key);
       for(const [peer,clear] of g.members){clear();peer.emit('outing:end',g.key);}
       g.members.clear();
     }
   }
   const active=()=>group&&inField()&&group.region===region();
   register('outing',request,req=>{
     if(!inField()||group)return {error:'Finish your current outing first.'};
     const now=Date.now(),slot=schedule(now).slot;
     const key=req.op==='join'?req.code:req.op==='help'?(req.restore?'restore-':'help-')+region()+'-'+slot:randomBytes(4).toString('hex').toUpperCase();
     let g=groups.get(key);
     if(req.op==='join'){
       if(!g||g.region!==region())return {error:'Check the code and region.'};
     }else if(!g){
       if(req.op==='party'&&!(req.house.rooms&(1<<req.room)))return {error:'Room is locked.'};
       g={key,host:req.op==='help'?null:socket,region:region(),req,id:ids[req.op],step:0,members:new Map(),start:now,slot};
       groups.set(key,g);
     }else if(req.op!=='help')return {error:'Try again.'};
     if(g.members.size>=(g.id===52?2:12))return {error:'No free seats.'};
     group=g;g.members.set(socket,()=>{group=null;});
     if(g.id===52&&g.host!==socket)g.host.emit("outing:seat",{key:g.key,present:true});
     return {key,since:g.since,step:g.step,id:g.id,start:g.start,slot:g.slot,host:g.host===socket,request:g.req,driver:g.host?.id};
   });
   register('outing:help',z.object({step:z.number().int().min(0).max(2)}).strict(),({step})=>{
     if(!active()||group.id!==53||group.slot!==schedule(Date.now()).slot)return {error:'That call has ended.'};
     if(group.step!==step)return {step:group.step};
     const [x,z]=posts[step];
     if(!pose||pose.outing!==group||Math.hypot(pose.x-x,pose.z-z)>5)return {error:'Move closer and try again.'};
     group.step++;
     for(const peer of group.members.keys())peer.emit('outing:helped',{key:group.key,step:group.step,actor:socket.id});
     return {step:group.step};
   });
   register('outing:camp',z.object({step:z.number().int().min(0).max(3)}).strict(),({step})=>{
     if(!active()||group.id!==51)return {error:'Camp has ended.'};
     if(step===group.step){
       if(step===3&&Date.now()-group.since<2400)return {error:'Let the fish roast a little longer.'};
       group.step++;group.since=Date.now();
       for(const peer of group.members.keys())peer.emit('outing:fire',{key:group.key,step:group.step,since:group.since});
     }
     return {step:group.step};
   });
   socket.on('outing:music',()=>{
     if(!active()||group.id!==50||Date.now()-(group.chord||0)<2200)return;
     group.chord=Date.now();
     for(const peer of group.members.keys())peer.emit('outing:chord',group.key);
   });
   function relay(event,data){
     for(const peer of group.members.keys())if(peer!==socket)peer.volatile.emit(event,data);
   }
   socket.on('outing:drive',data=>{
     if(!active()||group.id!==52||group.host!==socket||Date.now()-last<55||!motion.safeParse(data).success)return;
     last=Date.now();relay('outing:drive',{...data,key:group.key});
   });
   socket.on('outing:leave',leave);socket.on('disconnect',leave);
   return {leave,pose(data){
     if(!active()||group.id!==data.course||group.id===52)return;
     if(group.id===53)pose={x:data.x,z:data.z,outing:group};
     relay('field:peer',{...data,outing:group.key});
   }};
 };
}
