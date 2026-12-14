import {newRound,eventAt,snapshot,contribute} from '../public/js/festival-rules.js';
import {z} from 'zod';
const action=z.object({kind:z.enum(['event','hunt','build','gift','vote','fish','wave']),index:z.number().int().min(0).max(11).optional(),target:z.string().max(64).optional()}).strict();

export function festivals(io){
  const rounds=new Map(),participants=new Map();
  function state(region){
    const {round}=eventAt(Date.now());
    if(rounds.get(region)?.round!==round)rounds.set(region,newRound(round));
    return rounds.get(region);
  }
  return function attach(socket,id,region,player,pose,active){
    let last=0,lastSync=0,lastFish=0;
    const name=()=>String(player()?.name||'Explorer').slice(0,32);
    const member={id,name,pose,active,region};
    socket.on('festival:sync',()=>{
      if(!active()||Date.now()-lastSync<750)return;
      lastSync=Date.now();participants.set(socket.id,member);
      socket.emit('festival:state',snapshot(state(region())));
    });
    socket.on('festival:act',(data,ack)=>{
      if(typeof ack!=='function')return;
      const ms=Date.now(),p=pose();
      if(!active()||!p||ms-last<320||!action.safeParse(data).success)return ack(false);
      last=ms;
      const {kind,index,target}=data,r=state(region());
      const once=(key)=>{if(r.pairs.has(key))return false;r.pairs.add(key);return true;};
      if(['vote','wave','gift'].includes(kind)){
        const other=participants.get(target),q=other?.pose();
        if(!other||!q||!other.active()||other.region()!==region()||other.id===id||
          q.course!==p.course||![16,-1,15].includes(p.course)||Math.hypot(p.x-q.x,p.z-q.z)>9||
          (kind==='vote'&&p.course!==16)||!once(kind+':'+id+':'+other.id))return ack(false);
        r.names.set(other.id,other.name());
        if(kind==='vote')r.votes.set(other.id,(r.votes.get(other.id)||0)+1);
        io.to(target).emit('festival:friend',{id,name:name(),kind});
        ack({id:other.id,name:other.name()});
      }else if(kind==='fish'){
        if(p.course!==3||Math.hypot(p.x-83,p.z-59)>7||ms-lastFish<45000)return ack(false);
        lastFish=ms;
        r.names.set(id,name());r.fish.set(id,(r.fish.get(id)||0)+1);ack(true);
      }else{
        if(kind==='build'&&ms-(r.helpers.get(id)||0)<15000)return ack(false);
        if(!contribute(r,kind,index,p,ms))return ack(false);
        if(kind==='build')r.helpers.set(id,ms);
        ack(true);
      }
      io.to('field:'+region()).emit('festival:state',snapshot(r));
    });
    const clear=()=>participants.delete(socket.id);
    socket.on('disconnect',clear);
    return {join(){participants.set(socket.id,member);socket.emit('festival:state',snapshot(state(region())));},clear,name};
  };
}
