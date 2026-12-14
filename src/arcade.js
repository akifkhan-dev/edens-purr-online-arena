// Two-player, opt-in Explore rounds. A waiting player can switch to solo at any time.
export function duelLobby(){
  const waiting=new Map();
  return function register(socket,region,active,position){
    let match,key;
    const self={socket,position,active,detach(){match=null;}};
    function leave(){
      if(waiting.get(key)===self)waiting.delete(key);
      if(match)match.end(null);
    }
    socket.on('arcade:leave',leave);
    socket.on('disconnect',leave);
    socket.on('arcade:queue',id=>{
      if(!active()||![23,26,33].includes(id)||position()?.course!==id||match)return;
      leave();key=region()+':'+id;
      const other=waiting.get(key);
      if(!other||!other.active()||other.position()?.course!==id){
        waiting.set(key,self);socket.emit('arcade:waiting');return;
      }
      waiting.delete(key);
      const pair=[other,self],scores=[0,0],last=[0,0];
      const start=Date.now()+3000,end=start+45000,tag=id===26;
      let shadow=0,protectedUntil=start,over=false;
      function send(hit=-1){
        pair.forEach((p,i)=>p.socket.emit('arcade:state',{id,opponent:pair[1-i].socket.id,side:i,
          left:end-Date.now(),scores,shadow,hit}));
      }
      const timer=setInterval(()=>{
        const now=Date.now();
        if(pair.some(p=>!p.active()||p.position()?.course!==id))return game.end(null);
        if(now>=end)return game.end(tag?1-shadow:scores[0]===scores[1]?null:Number(scores[1]>scores[0]));
        send();
      },500);
      const game={
        end(winner){
          if(over)return;
          over=true;clearInterval(timer);
          pair.forEach((p,i)=>{
            p.detach();p.socket.emit('arcade:result',{id,won:i===winner,draw:winner===null});
          });
        },
        attempt(player){
          const i=pair.indexOf(player),ms=Date.now();
          if(over||i<0||ms<start||ms>=end||ms-last[i]<850||ms<protectedUntil)return;
          const a=player.position(),b=pair[1-i].position();
          if(a?.course!==id||b?.course!==id)return;
          const x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z);
          if(tag){
            if(i!==shadow||d>3.7)return;
            shadow=1-i;protectedUntil=ms+2200;
          }else if(id===33?d>4.6:d>15||(d>2&&x*Math.sin(a.angle)+z*Math.cos(a.angle)<d*.65))return;
          last[i]=ms;scores[i]++;send(i);
          if(!tag&&scores[i]>=5)game.end(i);
        }
      };
      pair.forEach(p=>p.set(game));send();
    });
    self.set=value=>{match=value;};
    socket.on('arcade:action',()=>match?.attempt(self));
    return leave;
  };
}
