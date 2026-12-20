import {label} from './willow-art.js';
import {room,midnight,castle,voyage} from './crossing-world.js';
import {lots,styles,workers,stops,newCrossing,validCrossing,develop,has,rent,timetable,treeStage,growth,treeNames} from './crossing-rules.js';
import {people} from './life-rules.js';
import {familyVisit} from './reverie.js';
import {buddy} from './creatures.js';

const el=id=>document.getElementById(id);
const pretty=id=>id.replaceAll('-',' ');
const coats=[0xffae6c,0xa89ca2,0xfce3c8,0x6b6472];

function village(c){
 const r=room(c,'Willow Rise','Walk up to a lot to buy, build or visit.',0,0xc9dbea);
 const s=c.s(),w=c.explore.state,staff=[];
 for(let j=0;j<29;j++){
   const a=j*2.4;
   r.put(j%3?'pine-tree':'maple-tree',32*Math.sin(a),32*Math.cos(a),9+4*Math.sin(j));
 }
 r.spawn={x:0,z:10};
 const build=(op,i)=>{
   if(c.buy(op,i))c.swap(village(c),true);
 };
 for(const [i,[name,model,price]] of lots.entries()){
   const angle=(i+1)*Math.PI*2/14,x=Math.sin(angle),z=Math.cos(angle);
   const b=has(s.built,i),land=has(s.land,i),worker=has(s.hired,i);
   if(b){
     const g=r.put(model,22*x,22*z,[8.1,11,8],angle+Math.PI);
     if(g){g.userData.passable=true;r.floor.userData.barriers.push([22*x,22*z,7.3,7.3,0,9,angle]);}
     if(worker){
       const cat=r.person(17*x,17*z,coats[i%4]);
       staff.push({cat,x,z,i});
     }
     if(i===9)for(let k=0;k<2;k++){
       const pet=buddy(c.T,k===0?0:2);r.floor.add(pet);pet.position.set(17*x+(k?2:-2)*z,.03,17*z-(k?2:-2)*x);
     }
     if(i===10)for(const side of [-1,1])r.put('sunflower',17*x+side*2*z,17*z-side*2*x,2);
   }else{
     r.put(land?'wooden-crate':'garden-lantern',21*x,21*z,2);
     r.put('picket-fence',23*x,23*z,[8,2,1],angle);
   }
   label(c.T,r.floor,name,5.75).position.set(x*18.4,b?5.4:3.2,z*18.4);
   const title=name+(worker?' · '+workers[i]:'');
   const action=!land?'Buy land · 25':!b?'Build · '+price:i<7?'Open shop':!worker?'Hire · 40':'Say hello';
   r.action(15*x,15*z,title,action,()=>{
     if(!land||!b)return build(land?'build':'land',i);
     if(i<7)return c.openShop(i);
     if(!worker)return build('hire',i);
     c.cat.showEmote('♥');c.announce(workers[i]+' · Another busy day at the '+name.toLowerCase()+'!');
   });
 }
 const family=w.family.alumni||[];
 if(family.length){
   const index=family.length-1,k=family[index];
   r.put('timber-frame-house',0,22,[9,10,8],Math.PI);
   r.person(2,17,k.colour,k);
   r.action(0,15,k.name+'’s household','Visit family',()=>c.swap(familyVisit({...c,returnPose:c.origin},k,index)));
 }else r.put('village-gate',0,22,6);
 r.put(s.restored?'market-stall':'roman-ruins',0,-4,[7,6,6]);
 if(s.restored)r.person(2,-.5,0xefb472);
 r.action(0,0,s.restored?'Moss · The old market':'Abandoned market',s.restored?'Collect income':'Restore · 100',()=>{
   if(!s.restored)return build('restore',0);
   if(!rent(s,c.now()))return c.announce('Hire workers to earn income each hour.');
   build('collect',0);
 });
 const trees=[];
 for(let i=0;i<3;i++){
   const x=(i-1)*7,z=6;
   const g=r.put(['apple-tree','cherry-blossom-tree','maple-tree'][i],x,z,9);
   if(g){g.userData.passable=true;trees.push({g,i,scale:g.scale.y});}
   if(!s.trees[i])r.put('raised-garden-bed-module',x,z,[2,.6,2]);
   r.action(x,z+1.6,'Village orchard','Plant · 10',()=>build('tree',i),()=>!s.trees[i]);
   if(s.trees[i]){
     r.floor.userData.barriers.push([x,z,.88,.88,0,5]);
     const status=()=>treeNames[i]+' · '+growth[treeStage(s.trees[i],c.now())];
     r.action(x,z+1.6,status,'Inspect',()=>c.announce(status()+' · Grows over three days'),()=>true,2.15);
   }
 }
 r.move=t=>{
   for(const {i,g,scale} of trees){
     const stage=treeStage(s.trees[i],c.now());
     g.visible=stage>0;g.scale.setScalar(scale*[.01,.18,.39,.68,1][stage]);
   }
   for(const {i,cat,x,z} of staff){
     const a=1.8*Math.sin(t*.81+i);
     cat.position.set(16.9*x+a*z,.04,16.9*z-a*x);
     cat.rotation.y=Math.atan2(-x+Math.cos(t*.81+i)*z,-z-Math.cos(t*.81+i)*x);
   }
 };
 return r;
}

function shop(c,i,style,host=''){
 const [name,,,...goods]=lots[i],visiting=!!host;
 const r=room(c,host?host+' · '+name:name,visiting?'Browse the displays or greet the customer.':'Speak to the customer and fetch their order.',[0,1,9][style],[0xb4ddbf,0x695382,0xfbc799][style]);
 r.hall(14,18);r.spawn.z=8;
 const {put,action}=r;
 const s=c.s();
 const client=r.person(0,2,coats[(s.orders[i]+2)%4]);
 const staff=has(s.hired,i)&&!visiting;
 if(staff)r.person(6,-6,coats[i%4]);
 for(const side of [-1,1]){
   put(['apple-tree','crystal-cluster','bookshelf'][style],side*11,-12,[4,6,4]);
   put(['flower-planter','star-lantern','houseplant-set'][style],side*10,9,2.7);
   put('window',side*13.6,1,4,side*1.57,2);
   put('floor-lamp',side*11,0,4);
 }
 r.block('kitchen-counter',0,-11,8,2,2);
 put(['kitchen-sink','oven','potting-bench','fish-tank','sofa','treasure-chest','cat-bed'][i],0,-14,[5,3,3]);
 let order=-1,holding=false,wait=0,elapsed=0;
 const displays=goods.map((id,j)=>{
   const x=(j-1)*8;
   label(c.T,r.floor,pretty(id),4.1).position.set(x,3.6,-6);
   const g=r.item(id,x,-6,2.25,1.7);
   r.block('coffee-table',x,-6,3.8,1,2.35);
   action(x,-4,pretty(id),visiting?'Inspect':'Pick up',()=>{
     if(visiting)return c.announce('On display · '+pretty(id));
     if(j!==order)return c.announce('Look for '+pretty(goods[order]));
     holding=true;c.audio.playCollect(1);
   },()=>visiting||order!==-1&&!holding);
   return g;
 });
 const request=()=>order<0?'Next customer':pretty(goods[order]);
 r.tip=()=>visiting?'Welcome to '+name:order<0?'Meet the next customer':holding?'Deliver the '+request():'Find the '+request();
 action(0,4,()=>visiting?'A regular customer':r.tip(),()=>visiting?'Greet':holding?'Serve':'Take order',()=>{
   if(visiting){c.cat.showEmote('♥');c.announce('Welcome to '+host+'’s '+name);return;}
   if(order<0){order=(c.s().orders[i]*2+i)%3;c.announce('One '+request()+', please!');return;}
   const pts=staff?16:12;
   if(c.write(d=>d.orders[i]++,pts)){
     holding=false;order=-1;wait=elapsed+5;
     c.cat.showEmote('★');c.announce('Served · +'+pts+' pts');
   }
 },()=>elapsed>=wait&&(order<0||holding));
 r.move=(t,dt)=>{
   elapsed+=dt;
   const a=Math.max(0,wait-elapsed);
   client.position.x=8*Math.sin(Math.PI*a/5);
   client.rotation.y=a>2.5?Math.PI/2:a>0?-Math.PI/2:0;
   displays.forEach((g,j)=>{if(g){g.rotation.y=t*.55;g.visible=!(holding&&order===j);}});
 };
 return r;
}

export function crossing(ctx){
 const {explore,current,enter,leave,clear,announce,socket,pose}=ctx;
 const w=explore.state,ui=el('crossing'),body=ui.querySelector('section'),note=ui.querySelector('output');
 const c={...ctx,s:()=>w.crossing,now:()=>Math.floor(explore.serverTime)};
 w.crossing??=newCrossing();
 let net,stopped=false,busy=false,joining=false,timer,pageId=0;
 function message(msg){if(ui.open)note.textContent=msg;else announce(msg);}
 function write(edit,pts=0){
   if(w.points+pts<0){message('You need '+(-pts-w.points)+' more house points.');return false;}
   const prev=w.crossing,next=structuredClone(prev);edit(next);
   if(!validCrossing(next))return false;
   w.crossing=next;
   if(explore.commit(pts))return true;
   w.crossing=prev;message('Unable to save. Check your slot.');return false;
 }
 c.write=write;
 c.buy=(op,i)=>{
   const d=structuredClone(c.s()),pts=develop(d,op,i,c.now());
   if(pts===null||!write(s=>Object.assign(s,d),pts))return false;
   if(pts)message((pts>0?'+':'')+pts+' house points');
   return true;
 };
 function swap(next,stay=false){
   if(!current())c.origin=pose();
   next.returnPose=c.origin;
   if(stay)next.spawn=pose();
   if(current()){current().switching=true;leave(true);}
   ui.close();enter(null,next);
 }
 c.swap=swap;
 function bind(r){
   r.private=false;r.shared=true;
   r.stop=()=>{if(!r.switching)net?.emit('crossing:leave');};
   return r;
 }
 function update(s){
   c.crew=s;
   if(current()?.r.id===48&&s.phase==='dive'&&!current().under){
     const r=bind(voyage(c,true));r.under=true;swap(r);
   }
 }
 function end({reason,won}){
   if(!current()?.shared)return;
   leave();
   if(won){
     if(write(s=>s.hauls++,120))c.outcome(true,reason);
   }else announce(reason);
 }
 const offline=()=>end({reason:'Disconnected · Back on the island'});
 function detach(){
   net?.off('crossing:state',update);net?.off('crossing:end',end);net?.off('disconnect',offline);
 }
 function connect(){
   if(socket()!==net){
     detach();net=socket();net?.on('crossing:state',update);net?.on('crossing:end',end);net?.on('disconnect',offline);
   }
   return net?.connected;
 }
 function send(req,done){
   if(!connect())return message('Connect to a regional server first.');
   if(busy)return;
   const joiningRoom=['crew','host','visit'].includes(req.op);
   const ref=current(),from=net;
   busy=true;joining=joiningRoom;
   from.timeout(4500).emit('crossing:act',req,(error,data)=>{
     busy=joining=false;
     if(stopped||ref!==current()||joiningRoom&&!ref&&!ui.open||error){
       if(joiningRoom)from.emit('crossing:leave');
       if(error&&!stopped)message('No reply. Please try again.');
       return;
     }
     if(data.error)return message(data.error);
     done?.(data);
   });
 }
 c.send=send;
 c.openShop=i=>{
   const style=c.s().decor[i];
   if(!connect())return swap(shop(c,i,style));
   send({op:'host',index:i,style},()=>{
     const r=bind(shop(c,i,style));r.r.id=49;swap(r);
     announce('Open to visitors in your region');
   });
 };
 function add(text,fn){
   const e=document.createElement(fn?'button':'p');
   e.textContent=text;if(fn)e.onclick=fn;body.append(e);return e;
 }
 function page(tab=0){
   const s=c.s(),id=++pageId;
   clear();clearInterval(timer);body.replaceChildren();note.textContent='';
   if(!ui.open)ui.showModal();
   ui.scrollTop=0;
   [...ui.querySelector('nav').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)));
   if(tab===0){
     const line=add('');
     const clock=()=>{
       const a=timetable(c.now());
       line.textContent='The Midnight Express · '+(a.open?'Boarding ends in ':'Next train in ')+Math.floor(a.seconds/60)+'m '+a.seconds%60+'s\n'+stops.filter((v,i)=>has(s.rides,i)).length+'/5 stops discovered';
     };
     clock();timer=setInterval(clock,1000);
     add('Visit Platform 12',()=>swap(midnight(c)));
     add('Briarhold Castle · '+s.vaults+' vaults opened',()=>{if(write(s=>s.castles++))swap(castle(c));});
     add('The Starling · 2–6 online cats\nUse the chart table to gather a crew. A second player must steer. At the wreck, stand on both shells together.');
     add('Join treasure expedition · '+s.hauls+' recovered',()=>send({op:'crew'},data=>{c.crew=data;swap(bind(voyage(c,false)));}));
   }else if(tab===1){
     add('Walk through Willow Rise · '+w.points+' pts',()=>swap(village(c)));
     const earned=rent(s,c.now());
     add('Collect '+earned+' pts · Workers earn 2 per hour for up to 8 hours',earned?()=>{if(c.buy('collect',0))page(tab);}:null);
     lots.forEach(([name,,price],i)=>{
       const op=!has(s.land,i)?'land':!has(s.built,i)?'build':!has(s.hired,i)?'hire':'';
       const desc={land:'Land · 25 pts',build:'Build · '+price+' pts',hire:'Hire '+workers[i]+' · 40 pts','':workers[i]+' is working'};
       add(name+'  /  '+desc[op],op?()=>{const top=ui.scrollTop;if(c.buy(op,i)){page(tab);ui.scrollTop=top;}}:null);
     });
   }else if(tab===2){
     add('Build shops in Village. Open one to serve orders. Online shops welcome visitors in your region until you leave.');
     for(let i=0;i<7;i++)if(has(s.built,i)){
       add(lots[i][0]+' · '+s.orders[i]+' served\nOpen '+(connect()?'to visitors':'in practice'),()=>c.openShop(i));
       add('Interior · '+styles[s.decor[i]]+'  →  '+styles[(s.decor[i]+1)%3],()=>{if(c.buy('style',i))page(tab);});
     }
     add('Find open shops',()=>send({op:'list'},({shops})=>{
       if(id!==pageId||!ui.open)return;
       page(2);
       if(!shops.length)note.textContent='No other shops open here yet.';
       for(const {host,title,index} of shops)add('Visit '+title+' · '+lots[index][0],()=>send({op:'visit',host},v=>{
         const r=bind(shop(c,v.index,v.style,v.title));r.r.id=49;swap(r);
       }));
       ui.scrollTop=ui.scrollHeight;
     }));
   }else{
     add('Willow Rise · '+s.trees.filter(Boolean).length+'/3 trees planted · Market '+(s.restored?'restored':'in ruins'));
     add('Visit the orchard and market',()=>swap(village(c)));
     add('Orchard · Trees mature in three days, even while you’re away.\n'+treeNames.map((n,i)=>n+' · '+growth[treeStage(s.trees[i],c.now())]).join('\n'));
     for(const [i,k] of (w.family.alumni||[]).entries()){
       add('Visit '+k.name+'’s household',()=>swap(familyVisit({...c,returnPose:pose()},k,i)));
     }
     add('Visit Willow residents on different island days to grow closer.');
     for(const p of people)add(p.name+'   '+'♥'.repeat(s.visits[p.i])+'♡'.repeat(5-s.visits[p.i]));
     add('Grown households · '+(w.family.alumni?.length||0)+'\nReturn to released wildlife after an hour to meet their young. Save camera photos and build a Snapshot frame for a rotating album.');
   }
 }
 el('crossing-open').onclick=()=>{if(!ctx.blocked()&&!current())page();else announce('Finish your current activity first.');};
 [...ui.querySelector('nav').children].forEach((b,i)=>b.onclick=()=>page(i));
 ui.onclose=()=>clearInterval(timer);
 return {page,stop(){
   stopped=true;if(joining)net?.emit('crossing:leave');detach();
   ui.close();clearInterval(timer);body.replaceChildren();el('crossing-open').onclick=ui.onclose=null;
   for(const b of ui.querySelectorAll('nav button'))b.onclick=null;
 }};
}
