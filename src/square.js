// One short hide-and-seek game per regional square. Keep locations server-side
// until play starts and only expose the chosen seeker and hider count.
export function squares(io,clock=Date.now){
 const games=new Map();
 function finish(g,text){
   clearTimeout(g.timer);games.delete(g.zone);
   for(const m of g.players.values())m.socket.emit('square:round',{result:text});
 }
 function publish(g){
   for(const m of g.players.values())m.socket.emit('square:round',{
     start:g.start,end:g.end,seeker:g.seeker===m.id,count:g.players.size,
     caught:!!m.caught,left:[...g.players.values()].filter(p=>p.id!==g.seeker&&!p.caught).length
   });
 }
 function advance(g){
   if(games.get(g.zone)!==g)return;
   if(!g.start&&g.players.size>=2){
     g.seeker=[...g.players.keys()][Math.floor(Math.random()*g.players.size)];
     g.start=clock()+10000;g.end=g.start+45000;
     clearTimeout(g.timer);
     g.timer=setTimeout(()=>finish(g,'Time up · Hiders win!'),55000);g.timer.unref();
   }
   publish(g);
 }
 return function attach(socket,id,region,pose,active){
   let joined,last=-Infinity;
   const m={socket,id,pose,caught:false};
   function leave(){
     const g=joined;joined=null;
     if(!g||games.get(g.zone)!==g)return;
     g.players.delete(id);
     if(!g.players.size||g.seeker===id||g.start&&![...g.players.values()].some(v=>v.id!==g.seeker&&!v.caught))finish(g,'Round closed · Player left');
     else publish(g);
   }
   socket.on('square:act',(a,ack)=>{
     if(typeof ack!=='function')return;
     const ms=clock(),p=pose(),zone=region();
     if(!active()||p?.course!==16||ms-last<140)return ack(false);
     last=ms;
     if(Number.isInteger(a)&&a>=0&&a<10){
       if(Math.hypot(p.x-11,p.z-9)>6)return ack(false);
       socket.to('field:'+zone).emit('square:note',a);return ack(true);
     }
     if(a==='leave'){leave();return ack(true);}
     let g=games.get(zone);
     if(a==='join'){
       if(g?.players.has(id)||g?.start&&ms>=g.start||g?.players.size>=8)return ack(false);
       if(!g){
         g={zone,players:new Map(),start:0,end:0};
         games.set(zone,g);g.timer=setTimeout(()=>finish(g,'No other players joined'),60000);g.timer.unref();
       }
       m.caught=false;joined=g;g.players.set(id,m);advance(g);return ack(true);
     }
     if(a!=='seek'||!g||g!==joined||g.seeker!==id||ms<g.start||ms>=g.end)return ack(false);
     const cats=[...g.players.values()].filter(v=>v.id!==id&&!v.caught);
     const other=cats.find(v=>{const q=v.pose();return q?.course===16&&Math.hypot(q.x-p.x,q.z-p.z)<=3.8;});
     if(!other)return ack(false);
     other.caught=true;
     if(cats.length===1)finish(g,'All found · Seeker wins!');
     else publish(g);
     ack(true);
   });
   socket.on('disconnect',leave);
   return {leave,reveal(data){
     if(!joined||clock()<joined.start)return;
     for(const v of joined.players.values()){
       const q=v.pose();
       if(v.id!==id&&q&&Math.hypot(q.x-data.x,q.z-data.z)<6)v.socket.volatile.emit('field:peer',data);
     }
   },concealed(){return games.get(joined?.zone)===joined&&!!joined?.start&&joined.seeker!==id&&!m.caught;}};
 };
}
