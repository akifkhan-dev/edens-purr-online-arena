import {tokenModel} from './world-models.js';
import {place} from './world-models.js';
import {nightGame} from './night-games.js';
import {grove,label} from './willow-art.js';
import {studio} from './island-art.js';
import {dist} from './island-rules.js';
import {approach} from './tunnel-world.js';
import {arcades,recordWin,railHatches} from './explore-rank.js';
import {passage} from './discoveries.js';

const cream=0xffe2ad,gold=0xffbe32,rose=0xfa456d,mint=0x43e6ba,ink=0x282043,oak=0x9d5036;
const at=(x,z)=>({x,z});
export const steps=[0,-2,1,4,1,-2,-4,-1].map((x,i)=>at(x,18-i*5));
export const gates=[-4,1,6,0,-5,-2,5,1];
export const mazeWalls=[[-7,12,24,1],[14,12,10,1],[7,4,24,1],[-14,4,10,1],[-7,-4,24,1],[14,-4,10,1],[7,-12,24,1],[-14,-12,10,1]];
export function arches(T,world){
  const gates=arcades.map(d=>passage(T,world,{...d,route:true,color:d.color}));
  const signs=[],shown=[];
  function sign(name,w,x,y,z){
    const sprite=label(T,world,name,w);
    sprite.position.set(x,y,z);
    signs.push({sprite,view:new T.Vector3()});
  }
  for(const d of arcades)sign(d.name,7,d.x,6.3,d.z);
  for(const h of railHatches)sign('Underbough Railway',6,h.x,5.2,h.z-3);
  // Compare billboard bounds in camera space divided by depth. The projection
  // scale is the same for every sign, even when the viewport changes shape.
  return (camera,pos)=>{
    for(const g of gates)g.visible=dist(pos,g.position)<55;
    camera.updateMatrixWorld();
    shown.length=0;
    for(const {sprite,view} of signs){
      sprite.visible=false;
      view.copy(sprite.position).applyMatrix4(camera.matrixWorldInverse);
    }
    signs.sort((a,b)=>b.view.z-a.view.z);
    for(const {sprite,view} of signs){
      const depth=-view.z;
      if(depth<1||dist(pos,sprite.position)>=55)continue;
      view.x/=depth;view.y/=depth;
      view.z=sprite.scale.x*.53/depth;
      if(shown.some(v=>Math.abs(view.x-v.x)<view.z+v.z&&Math.abs(view.y-v.y)<.24*(view.z+v.z)))continue;
      sprite.visible=true;shown.push(view);
    }
  };
}
// Keep decorative pieces outside each course's active lanes.
const sets=[
 ['mountain-peak','crystal-cluster','dragon-statue'],
 ['bakery','tea-house','ice-cream-parlor'],
 ['apple-tree','sunflower','acorn-cottage'],
 ['timber-frame-house','garden-shed','clock-tower'],
 ['skyscraper','art-deco-skyscraper','clock-tower'],
 ['snowy-cabin','snowy-pine-tree','snowman'],
 ['dead-tree','lantern-post','castle-tower'],
 ['willow-tree','watermill','fishing-hut'],
 ['ruin-archway','haunted-dollhouse','dead-tree'],
 ['ferris-wheel','skyscraper','art-deco-skyscraper'],
 ['cat-tree','scratching-post','cat-house'],
 ['skyscraper','station-clock','ferris-wheel'],
 ['cookie-jar','cupcake-stand','kitchen-table-set'],
 ['kelp-forest-cluster','coral-reef-cluster','sea-rock-arch'],
 ['cat-bed','heart-pillow-plush','sofa'],
 ['garden-shed','stone-house','flower-shop'],
 ['clock-tower','castle-tower','dead-tree'],
 ['mine-entrance-tunnel','mountain-peak','crystal-cluster'],
 ['sky-island-garden','clouds','sky-island-cottage'],
 ['bookshelf','table-lamp','upright-piano']
];
function arcadeScenery(T,floor,i){
  const theme=sets[i];
  for(let n=0;n<12;n++){
    const a=n*Math.PI/6,r=32;
    if(n===0||n===1||n===11)continue;
    place(floor,theme[n%3],Math.sin(a)*r,i===18?-5:.06,Math.cos(a)*r,[12,i===4?24:7+n%5,9],a+Math.PI);
  }
  if(i===1)for(const side of [-1,1]){
    place(floor,'kitchen-table-set',side*18,.1,14,4.53);
    place(floor,'potted-cactus',side*18,.1,-7,2);
  }
  if(i===2)for(const side of [-1,1])place(floor,'acorn',side*20,.1,-2,1.45);
  if(i===7)place(floor,'covered-bridge',0,0,-24,[14,10,10],Math.PI/2);
  if(i===13)place(floor,'sunken-ship-bow',-18,0,-14,6);
  if(i===15)place(floor,'cat-bed',-16,0,16,3.5);
  if(i===19)for(const s of [-1,1])place(floor,'chesterfield-sofa',s*15,0,11,2.7,-s);
}
export function playroom(T,d,{cat,kitten,peers,show,explore,socket,announce,audio,outcome}){
  const i=d.i,room=grove(T,d.id,d.name,d.hint,d);
  // Match the atlas landing point. The default grove exit can land inside a garden.
  room.returnPose=approach(d);
  const {art:{ball,disc,box,ring,finish},floor}=room;
  arcadeScenery(T,floor,i);
  const w=explore.state,pos=cat.position,now=()=>explore.serverTime;
  const sky=[0xe39570,0xffc89d,0x91ddf2,0xdab7ef,0x51467e,0xb7dafa,0x282049,0x82c9f7,0x393269,0x2f1a54,0x29184f,0xffb572,0xf6ba9a,0x126699,0xe19ae5,0xac6849,0x473862,0x412142,0x67bbff,0x211638][i];
  room.scene.background.setHex(sky);room.scene.fog.color.setHex(sky);
  disc([0xeb4423,0xd79062,0x95bc4c,0xd9af75,0x242045,0xd5edff,0x373365,0x28a3cc,0x372455,0x2d275a,0x171332,0x61bd75,0xe5936a,0x168faa,0xb56ca9,0x955d50,0x282342,0x503031,0x67bbff,0x241433][i],0,.04,0,30,.07,30);
  const part=(x,y,z,draw)=>{
    const g=new T.Group();floor.add(g);g.position.set(x,y,z);
    const kit=studio(T,g);draw(kit);kit.finish();return g;
  };
  const moveTo=p=>{pos.set(p.x,0,p.z);cat.velocity.set(0,0,0);cat.hopCount=0;};
  let active=false,start=0,limit=[48,75,65,55,45,45,86,30,45,70,60,46,80,72,45,66,75,32,32,55][i],score=0,result='',next=0;
  let init=()=>{},update=()=>{},prompt=()=>{},cleanup=()=>{},waiting=false,match=null;
  const elapsed=()=>(now()-start)/1000;
  const left=()=>Math.ceil(limit-elapsed());
  const hud=(text,label,fn)=>show(left()+'s · '+text,label,fn);
  const near=(p,r=3)=>dist(pos,p)<r;
  const ping=()=>audio.playCollect(2);
  function end(win,message){
    if(!active&&!waiting)return;
    const seconds=elapsed();active=false;waiting=false;match=null;
    cleanup();result=message;
    if(win){
      const old=w.arcade?.[i],wins=w.wins;
      if(recordWin(w,i,seconds,now())){
        if(explore.commit(85)){result=(i===9?message:'Won in '+Math.ceil(seconds)+'s')+' · +85 pts';}
        else{w.wins=wins;w.arcade[i]=old||null;result='Save failed · Retry';}
      }
    }
    if(message==='Connection lost'||message.startsWith('No opponent')||message.includes('Draw')||result.startsWith('Save failed'))announce(result);
    else outcome(win,result);
  }
  function begin(){
    if(active||now()<w.arcade?.[i]?.until)return;
    if(waiting)socket()?.emit('arcade:leave');
    waiting=false;active=true;time=0;start=now();score=0;result='';next=0;
    moveTo(room.spawn);init();
  }
  if(i===0||i===4){
    const lava=i===0,platforms=steps.map(({x,z},j)=>{
      const p=part(x,0,z,k=>{
        if(lava){
          k.disc(ink,0,.13,0,2.33,.23,2.33);k.disc(j===7?gold:0x895050,0,.27,0,2.06,.11,2.06);
          k.disc(cream,0,.35,0,.34,.07,.34);
        }else{
          k.box(ink,0,.14,0,4.3,.19,4.2);k.box(j===7?gold:0x886aa7,0,.26,0,4,.12,4);
          for(const side of [-1,1])k.box(mint,side*1.95,.32,0,.14,.06,4);
        }
      });return p;
    });
    for(let j=0;j<40;j++){
      const x=(j%2?1:-1)*(9+(j*7%16)),z=(j*13%45)-22,h=3+j%10;
      if(lava){
        ball(0xffb41a,x,.08,z,1.6,.21,1.4);
        if(Math.abs(x)>17)disc(0x583246,x,h/2,z,2,h,2);
      }else{
        box(ink,x,h/2,z,3,h,3);
        for(let b=1;b<h;b+=2)box(b%3?gold:mint,x,b,z+1.53,1.55,.69,.06);
      }
    }
    const beacon=tokenModel(T,floor,'quest-marker-diamond',0,1,0,1.3)||part(0,1,0,k=>k.box(gold,0,0,0,.78,.78,.78,.785));
    let since=0,attempts=0;
    init=()=>{since=0;attempts=0;platforms.forEach(p=>p.visible=true);};
    update=t=>{
      const goal=steps[score+1];
      beacon.position.set(goal.x,1.43+.33*Math.sin(t*4),goal.z);
      if(pos.y>.08||cat.velocity.y>0)return;
      const landed=steps.findIndex((p,j)=>platforms[j].visible&&near(p,2.32));
      if(landed===score+1){
        if(lava)platforms[score].visible=false;
        score++;ping();since=t;
        if(score===7)return end(true,'Crossed!');
      }else if(landed!==score||(lava&&t-since>3.6)){
        if(++attempts===4)return end(false,'Out of chances');
        score=0;initStones();moveTo(room.spawn);since=t;
      }
    };
    function initStones(){platforms.forEach(p=>p.visible=true);}
    prompt=()=>hud(score+'/7 · '+(4-attempts)+' chances · '+(lava&&time-since>2.3?'Sinking!':'Hop'));
  }
  if(i===1){
    const foods=['Cake','Tea','Toast'];
    const counters=foods.map((name,j)=>{
      const x=(j-1)*11;
      (floor.userData.barriers??=[]).push([x,-11,7.35,3.3,0,2.18]);
      box(oak,x,1,-11,7,2,3);box(cream,x,2,-11,7.35,.34,3.3);
      label(T,floor,name,5).position.set(x,5,-11);
      for(const s of [-2,0,2]){
        if(place(floor,['cake-slice','tea-cup','bread-loaf-basket'][j],x+s,2.18,-11,[1.86,1.37,1.83]))continue;
        disc(cream,x+s,2.25,-11,.91,.12,.91);
        if(j===0){disc(rose,x+s,2.67,-11,.73,.69,.73);ball(cream,x+s,3.11,-11,.32,.29,.32);}
        if(j===1){disc(mint,x+s,2.68,-11,.52,.84,.52);ring(mint,x+s+.53,2.72,-11,.3,.3,.29);}
        if(j===2)box(gold,x+s,2.55,-11,1.18,.4,1.1,.1);
      }
      return at(x,-9);
    });
    for(let j=0;j<12;j++)box(j%2?cream:rose,-22+j*4,7,-16,4,.5,6);
    for(const s of [-1,1])for(const z of [0,8]){
      (floor.userData.blocks??=[]).push({x:s*15,z,radius:2.81,height:2.14});
      disc(oak,s*15,1,z,.43,2,.43);disc(cream,s*15,2,z,2,.29,2);
    }
    const guest=kitten(T,0xf19648);floor.add(guest);guest.scale.setScalar(1.8);
    const tray=tokenModel(T,floor,'fish-plate',0,0,0,1.82)||part(0,0,0,k=>{k.disc(cream,0,0,0,.88,.16,.88);k.ball(rose,0,.32,0,.54,.45,.54);});
    let order,holding;
    init=()=>{order=score===0?1:(order+1+Math.floor(Math.random()*2))%3;holding=false;tray.visible=false;guest.position.set(score%2?9:-9,.15,8);};
    cleanup=()=>tray.visible=false;init();
    update=()=>{tray.position.set(pos.x,3.95,pos.z);};
    prompt=()=>{
      const target=holding?guest.position:counters[order];
      hud(score+'/4 · '+(holding?'Deliver '+foods[order]:'Order · '+foods[order])+' · '+Math.ceil(dist(pos,target))+' m',near(target,3.6)?(holding?'Serve':'Take'):'',()=>{
        ping();if(!holding){holding=true;tray.visible=true;}
        else if(++score===4)end(true,'Orders complete');else init();
      });
    };
  }
  if(i===2){
    const pots=[],bees=[];
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,x=14*Math.sin(a),z=14*Math.cos(a);
      pots.push(part(x,0,z,k=>{
        k.ball(0xde812a,0,1,0,1.41,1.21,1.41);k.disc(cream,0,1,0,1.47,.6,1.47);
        k.disc(gold,0,2.08,0,1,.45,1);
      }));
      const bee=part(x,2,z,k=>{
        k.ball(gold,0,0,0,1,.71,.72);k.ball(ink,0,0,0,.42,.75,.77);
        for(const s of [-1,1]){
          k.ball(ink,.82,.11,s*.36,.13,.16,.14);
          k.ball(cream,.9,.16,s*.42,.064,.062,.063);
        }
      });
      const insect=place(bee,'bee',0,-.59,0,[1.95,1.51,2.26],Math.PI/2);
      if(insect)for(const part of bee.children)if(part!==insect)part.visible=false;
      bee.userData.wings=insect?[]:[-1,1].map(s=>{
        const wing=new T.Group(),w=studio(T,wing);wing.position.y=.49;bee.add(wing);
        w.ball(cream,0,.37,s*.33,.18,.63,.45);w.finish();return wing;
      });bees.push(bee);
      for(let n=0;n<7;n++)disc(n%2?gold:0xe18821,1.6*x,.51+n*.71,1.6*z,2.3,.77,2.3);
    }
    let hits;
    init=()=>{hits=0;pots.forEach(p=>p.visible=true);};
    update=t=>{
      bees.forEach((b,j)=>{
        const a=j*1.047+t*.79;
        b.position.set(Math.sin(a)*(11+4*Math.sin(a*3)),1.27+.39*Math.sin(t*5),14*Math.cos(a));
        b.rotation.y=Math.atan2(14*Math.sin(a),Math.cos(a)*(11+4*Math.sin(a*3))+12*Math.sin(a)*Math.cos(3*a));
        b.rotation.z=.13*Math.sin(t*8+j);
        b.userData.wings.forEach((w,i)=>w.rotation.x=(i?1:-1)*(.25+.67*Math.sin(t*25+j)));
        if(active&&t>next&&pos.y<1.6&&near(b.position,1.81)){
          next=t+2;moveTo(room.spawn);if(++hits===4)end(false,'The bees caught you');
        }
      });
    };
    prompt=()=>{
      const jar=pots.find(p=>p.visible&&near(p.position,2.9));
      hud(score+'/6 · '+(4-hits)+' lives',jar?'Gather':'',()=>{
        jar.visible=false;ping();if(++score===6)end(true,'Honey collected');
      });
    };
  }
  if(i===3){
    const mouse=part(0,0,0,k=>{
      k.ball(0x89849d,0,.7,0,.9,.68,1.13);k.ball(rose,0,.65,1.1,.18,.18,.18);
      for(const s of [-1,1]){
        k.ball(rose,s*.63,1.34,.39,.4,.42,.16);
        k.ball(ink,s*.35,.9,.94,.14,.17,.14);
      }
      for(const s of [-1,1]){
        k.ball(0xfff3d6,s*.32,.967,1.053,.047,.048,.053);
        k.ball(0x89849d,s*.65,1.35,.28,.48,.51,.15);
      }
    });
    const tail=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0,0,0],[.29,-.2,-.6],[.11,0,-1.4],[-.36,.12,-1.85]].map(p=>new T.Vector3(...p))),18,.069,7),new T.MeshStandardMaterial({color:rose}));
    mouse.add(tail);tail.position.set(0,.42,-.87);
    const feet=[];
    for(const x of [-.48,.48])for(const z of [-.55,.55]){
      const leg=new T.Group(),l=studio(T,leg);mouse.add(leg);
      leg.position.set(x,.47,z);l.ball(0x89849d,0,-.12,0,.18,.26,.2);
      l.ball(rose,0,-.32,.06,.17,.13,.24);l.finish();
      feet.push(leg);
    }
    for(let j=0;j<16;j++){
      const x=22*Math.sin(j*.393),z=22*Math.cos(j*.393);
      box(oak,x,3,z,6,6,4);box(gold,x,6.69,z,4,1.37,3);
      ball(oak,x,6.92,z+1.46,.53,.38,.18);
    }
    const runner=place(mouse,'rat',0,0,0,2.05);
    if(runner)for(const part of mouse.children)if(part!==runner)part.visible=false;
    let angle=0;
    init=()=>mouse.position.set(0,0,6);
    update=(t,dt)=>{
      angle+=dt*(.38+score*.12);
      const p=mouse.position,x=13*Math.sin(angle),z=11*Math.sin(angle*2);
      const yaw=Math.atan2(x-p.x,z-p.z),speed=(4.3+score*1.08)*dt;
      p.x+=speed*Math.sin(yaw);p.z+=speed*Math.cos(yaw);mouse.rotation.y=yaw;
      const beat=(4.3+score*1.08)*t*3;
      tail.rotation.y=.47*Math.sin(beat*.5);
      feet.forEach((leg,k)=>leg.rotation.x=(k===1||k===2?-1:1)*.66*Math.sin(beat));
      p.y=(runner?.24:.081)*Math.abs(Math.sin(beat));
      if(runner)runner.rotation.z=.12*Math.sin(beat);
    };
    prompt=()=>hud(score+'/4 · '+Math.ceil(dist(mouse.position,pos))+' m',near(mouse.position)?'Catch':'',()=>{
      ping();if(++score===4)return end(true,'Four mice caught');
      mouse.position.set(pos.x>0?-11:11,0,pos.z>0?-9:9);
    });
  }
  if(i>=10&&i!==14){
    ({init,prompt,update,cleanup}=nightGame({i,T,room,cat,part,kitten,near,hud,end,elapsed,ping,announce}));
  }
  if(i===5||i===8||i===14){
    const pillow=i===14,range=pillow?4.6:15;
    function push(source,target,velocity){
      const yaw=Math.atan2(target.x-source.x,target.z-source.z);
      if(velocity)velocity.set(32*Math.sin(yaw),6,32*Math.cos(yaw));
      else{target.x+=5*Math.sin(yaw);target.z+=5*Math.cos(yaw);}
    }
    const tag=i===8,net=socket(),bot=kitten(T,tag?ink:0x6d7798);
    floor.add(bot);bot.scale.setScalar(1.65);bot.position.z=-8;
    for(let j=0;j<20;j++){
      const x=Math.sin(j*.314)*24,z=Math.cos(j*.314)*24;
      (floor.userData.barriers??=[]).push([x,z,pillow?5.2:tag?2.54:4.1,pillow?4:tag?2.54:3.14,0,pillow?2.55:8]);
      if(pillow){
        box(j%2?rose:mint,x,1,z,5.2,2,4);
        ball(cream,x,2.3,z,2.4,.64,1.4);
      }else if(tag){
        disc(ink,x,4,z,1.27,8,1.27);ball(0xb552ff,x,8,z,1.12,1.12,1.12);
      }else{
        for(let k=0;k<4;k++)box(cream,x,1+k*1.9,z,4.1,1.76,3.14);
        ball(0xffffff,x,8,z,2.39,1.32,2.39);
      }
    }
    const mark=tokenModel(T,floor,'star-pickup',0,0,0,1.22,tag?0xff40bc:gold)||part(0,0,0,k=>k.box(tag?0xff40bc:gold,0,0,0,.79,.79,.76,.78));
    const snow=tokenModel(T,floor,pillow?'heart-pillow-plush':'power-up-orb',0,0,0,pillow?2:1.2)||part(0,0,0,k=>pillow?k.box(cream,0,0,0,2,1,1.3,.3):k.ball(0xffffff,0,0,0,.57,.57,.57));
    const rival=()=>match?peers.get(match.opponent)?.model.position:bot.position;
    let shadow=false,botScore=0,shot=null,botTurn=0,queuedAt=0,retryAt=0;
    function fire(a,b){
      shot={x:a.x,z:a.z,dx:b.x-a.x,dz:b.z-a.z,at:now()};
    }
    function sync(msg){
      if(msg.id!==d.id||(!waiting&&!match))return;
      if(!match){
        waiting=false;active=true;bot.visible=false;
        moveTo(at(0,msg.side?12:-12));cat.rotationY=cat.targetRotationY=msg.side?Math.PI:0;
      }
      match=msg;start=now()+msg.left-45000;
      shadow=msg.shadow===msg.side;score=msg.scores[msg.side];botScore=msg.scores[1-msg.side];
      const p=rival();
      if(msg.hit!==-1&&p){
        if(pillow&&msg.hit!==msg.side)push(p,pos,cat.velocity);
        if(!tag)msg.hit===msg.side?fire(pos,p):fire(p,pos);
        ping();
      }
    }
    function resultOf(msg){
      if(match&&msg.id===d.id)end(msg.won,msg.draw?'Round ended · Draw':'Your rival won');
    }
    function dropped(){if(match||waiting)end(false,'Connection lost');}
    net?.on('arcade:state',sync);net?.on('arcade:result',resultOf);net?.on('disconnect',dropped);
    room.stop=()=>{
      net?.off('arcade:state',sync);net?.off('arcade:result',resultOf);net?.off('disconnect',dropped);
      if(match||waiting)net?.emit('arcade:leave');
    };
    room.duel=()=>{
      if(!net?.connected||waiting||active||now()<w.arcade?.[i]?.until)return;
      waiting=true;queuedAt=now();retryAt=queuedAt+650;net.emit('arcade:queue',d.id);
    };
    room.online=()=>net?.connected&&!waiting&&!active&&now()>=(w.arcade?.[i]?.until||0);
    init=()=>{bot.visible=true;bot.position.set(0,0,-8);botScore=0;shadow=false;next=0;botTurn=3;};
    cleanup=()=>{mark.visible=snow.visible=false;shot=null;};
    cleanup();
    update=(t,dt)=>{
      if(waiting&&now()>retryAt){retryAt=Infinity;net.emit('arcade:queue',d.id);}
      if(waiting&&now()-queuedAt>20000){net.emit('arcade:leave');end(false,'No opponent yet · Try solo');return;}
      if(!active)return;
      const p=rival();if(!p)return;
      if(!match){
        const run=tag&&shadow;
        const x=run?16*Math.sin(t):tag||pillow?pos.x:11*Math.sin(t*.56);
        const z=run?13*Math.cos(t):tag||pillow?pos.z:-4+6*Math.sin(t*.79);
        const yaw=Math.atan2(x-p.x,z-p.z),step=Math.min(Math.hypot(x-p.x,z-p.z),dt*(tag?8:5.6));
        p.x+=Math.sin(yaw)*step;p.z+=Math.cos(yaw)*step;bot.rotation.y=yaw;
        if(tag&&!shadow&&elapsed()>botTurn&&near(p,2.7)){shadow=true;next=elapsed()+1.25;ping();}
        if(!tag&&elapsed()>botTurn&&near(p,range)){
          botTurn=elapsed()+3.15;fire(p,pos);
          if((pillow||Math.hypot(cat.velocity.x,cat.velocity.z)<6)&&pos.y<1){
            if(pillow)push(p,pos,cat.velocity);
            if(++botScore===5)return end(false,'Rival scored five');
          }
        }
      }
      mark.visible=true;
      const target=tag&&!shadow?pos:p;
      mark.position.set(target.x,4.91+.24*Math.sin(t*4),target.z);
      if(shot){
        const f=Math.min(1,(now()-shot.at)/350);snow.visible=f<1;
        snow.position.set(shot.x+f*shot.dx,1.8+2*Math.sin(f*Math.PI),shot.z+f*shot.dz);
      }
    };
    prompt=()=>{
      if(left()>45)return show('Get ready · '+(left()-45));
      const p=rival();
      if(!p)return show('Waiting for rival');
      const ready=elapsed()>=next;
      const aligned=pillow||near(p,2)||(p.x-pos.x)*Math.sin(cat.rotationY)+(p.z-pos.z)*Math.cos(cat.rotationY)>=dist(pos,p)*.65;
      const enabled=ready&&(tag?shadow&&near(p,3.7):near(p,range)&&aligned);
      hud(tag?(shadow?'You’re it · Catch your rival':'Keep away from the shadow'):score+' : '+botScore+' · '+(near(p,range)?aligned?'In range':'Face your rival':'Move closer'),
        enabled?(tag?'Tag':pillow?'Bop':'Throw'):'',()=>{
          next=elapsed()+.93;
          if(match){net.emit('arcade:action');return;}
          ping();
          if(tag){shadow=false;botTurn=elapsed()+2.2;}
          else{fire(pos,p);if(pillow)push(pos,p);if(++score===5)end(true,'Snowball champion');}
        });
    };
    room.timeout=()=>{if(!match)end(tag&&!shadow||!tag&&score>botScore,'Time up');};
  }
  if(i===6){
    room.spawn=at(7,18);
    floor.userData.barriers=mazeWalls.map(([x,z,w,d])=>[x,z,w,d,0,3.4]);
    for(const [x,z,width,depth] of mazeWalls){
      box(0x53407e,x,1.65,z,width,3.32,depth);
      box(0x9771bc,x,3.32,z,width,.19,1.14);
      box(ink,x,.33,z,width,.5,1.1);
      for(let a=x-width/2;a<=x+width/2;a+=2){
        box(0x644f91,a,1.76,z,.085,2.97,1.06);
      }
      for(const h of [1.04,2.5])box(0x443571,x,h,z,width,.06,1.04);
    }
    // Lanterns frame each opening. The changing colours identify each corridor.
    for(const [j,z] of [12,4,-4,-12].entries()){
      const light=[mint,gold,rose,cream][j];
      const center=j%2?-7:7;
      for(const side of [-1,1]){
        const x=center+side*2.24;
        box(ink,x,1.76,z,.5,3.52,1.32);
        for(const face of [-1,1]){
          const p=z+face*.79;
          box(light,x,2.24,p,.44,.74,.35);
          for(const y of [1.82,2.66])box(gold,x,y,p,.61,.1,.5);
        }
      }
      for(const edge of [-1,1])box(light,center+edge*1.45,.1,z,.12,.04,4);
      for(let n=0;n<4;n++)box(0x635597,center,.09,z+n-1.5,2.6,.05,.9);
    }
    for(const x of [-19,19])box(ink,x,1.65,0,1,3.32,40);
    for(const side of [-1,1])floor.userData.barriers.push([0,20*side,39,1,0,3.32],[19*side,0,1,40,0,3.32]);
    for(const z of [-20,20])box(ink,0,1.65,z,39,3.32,1);
    for(const x of [-2,2])disc(mint,x,2,-17,.45,4,.45);
    box(mint,0,4,-17,5,.35,.5);
    const keys=[[-12,8],[12,-8]].map(([x,z])=>tokenModel(T,floor,'key',x,2,z,2.55,0xffbe32)||part(x,2,z,k=>{
      k.ring(gold,0,.68,0,.62,.62,.41);k.box(gold,0,-.56,0,.34,1.6,.34);k.box(gold,.3,-1,0,.8,.34,.34);
    }));
    init=()=>keys.forEach(g=>g.visible=true);
    update=t=>{
      pos.x=Math.max(-17.7,Math.min(17.7,pos.x));pos.z=Math.max(-18.5,Math.min(18.5,pos.z));
      for(const g of keys){
        g.rotation.y=t;
        if(g.visible&&near(g.position,1.95)){g.visible=false;score++;ping();}
      }
      if(score===2&&near(at(0,-17),2.7))end(true,'Escaped');
    };
    prompt=()=>{
      const target=keys.find(k=>k.visible)?.position||at(0,-17);
      hud((score===2?'Mint gate':score+'/2 keys · '+(target.x<0?'West':'East'))+' · '+Math.ceil(dist(pos,target))+' m · Drag or Z/C to turn');
    };
  }
  if(i===7){
    room.spawn=at(0,9);
    const raft=part(0,0,0,k=>{
      for(let j=-2;j<=2;j++)k.ball(j%2?oak:gold,j*.74,.08,0,.42,.21,2.42);
    });
    for(const s of [-1,1])for(let j=-7;j<=7;j++){
      ball(mint,s*16,.15,j*4,5.6,1.2,3.6);
      disc(oak,s*15,2,j*4,.46,4,.46);ball(0x2f8748,s*15,4,j*4,2.34,2,2.35);
    }
    const hoops=gates.map(x=>part(x,0,-20,k=>{
      for(const s of [-1,1]){
        k.disc(cream,3.2*s,2,0,.22,4,.22);
        k.box(rose,4.12*s,3.43,0,1.8,1.13,.19);
      }
      k.box(gold,0,4.24,0,6.8,.4,.49);
    }));
    init=()=>hoops.forEach(g=>g.visible=true);
    update=()=>{
      pos.z=9;cat.velocity.z=0;cat.targetRotationY=Math.PI;
      pos.x=Math.max(-10,Math.min(10,pos.x));raft.position.x=pos.x;raft.position.z=pos.z;
      hoops.forEach((g,j)=>{
        const z=-17-j*25+elapsed()*9;
        g.position.z=z;g.visible=z>=-24&&z<17;
        if(j===next&&z>=9){
          if(Math.abs(pos.x-gates[j])<2.85){ping();score++;}else announce('Missed gate '+(j+1));
          if(++next===8)end(score>=6,score+'/8 gates · Need six');
        }
      });
    };
    prompt=()=>hud(score+'/8 · Steer through six');
  }
  if(i===9){
    box(oak,0,.09,2,13,.12,39);box(cream,0,.19,11,13,.05,.25);
    for(const s of [-1,1])for(let j=0;j<18;j++)box(j%2?rose:mint,6.5*s,.46,19-j*2,.38,.83,1.93);
    for(const side of [-1,1])place(floor,'bowling-ball',side*9,0,11,3.4,-side*.6);
    const pins=[];
    for(let row=0;row<4;row++)for(let j=0;j<=row;j++){
      const x=(j-row/2)*2.2,z=-7-row*2.24;
      pins.push(place(floor,'bowling-pin',x,.15,z,3.1)||part(x,0,z,k=>{
        k.ball(cream,0,1,0,.75,1,.75);k.disc(rose,0,1.98,0,.35,.74,.35);k.ball(cream,0,2.58,0,.51,.54,.51);
      }));
    }
    const lane=document.getElementById('lane'),aim=document.getElementById('lane-aim');
    const dots=Array.from({length:12},()=>part(0,.26,0,k=>k.disc(mint,0,0,0,.115,.06,.115)));
    let rolling=false,tries=0,origin=0,slope=0;
    function guide(visible){lane.hidden=!visible;for(const dot of dots)dot.visible=visible;}
    guide(false);
    init=()=>{
      tries=0;rolling=false;aim.value='0';guide(true);
      for(const p of pins)p.rotation.x=0;
    };
    cleanup=()=>{guide(false);rolling=false;cat.visualGroup.rotation.x=0;};
    room.stop=cleanup;
    room.release=()=>{cat.visualGroup.rotation.x=0;};
    update=()=>{
      if(!rolling){
        pos.x=Math.max(-5.8,Math.min(5.8,pos.x));pos.z=15;cat.velocity.z=0;
        origin=pos.x;slope=laneSlope(origin,Number(aim.value));
        cat.targetRotationY=cat.rotationY=Math.atan2(slope,-1);
        dots.forEach((dot,j)=>dot.position.set(origin+(j+1)*2*slope,.26,15-(j+1)*2));
        return;
      }
      const distance=(elapsed()-next)*24;
      pos.set(origin+distance*slope,.35,15-distance);cat.velocity.set(0,0,0);
      cat.targetRotationY=cat.rotationY=Math.atan2(slope,-1);
      for(const pin of pins){
        const p=pin.position;
        if(!pin.rotation.x&&distance>=15-p.z-1&&laneHit(origin,slope,p)){
          pin.rotation.x=-1.48;score++;ping();
        }
      }
      if(distance>=32){
        rolling=false;moveTo(at(0,15));
        if(score===10||tries===2)return end(score===10,score===10?(tries===1?'Strike!':'Spare!'):score+'/10 pins');
        guide(true);announce((10-score)+' pins left · One more roll');
      }
    };
    room.after=()=>{if(rolling)cat.visualGroup.rotation.x=-(elapsed()-next)*16;};
    prompt=()=>hud(score+'/10 · '+(2-tries)+' rolls left',rolling?'':'Roll',()=>{
      origin=pos.x;slope=laneSlope(origin,Number(aim.value));
      rolling=true;next=elapsed();tries++;guide(false);
    });
  }
  finish();
  let time=0;
  room.move=(t,dt)=>{
    if(!active&&!waiting)return;
    if(active&&left()<=0){if(room.timeout)room.timeout();else end(false,'Time up');return;}
    time+=dt;update(time,dt);
  };
  room.prompt=()=>{
    const duel=document.getElementById('arcade-duel');
    duel.hidden=!room.online?.();
    if(waiting)return show('Looking for another player…','Play solo',begin);
    if(active)return prompt();
    const best=w.arcade?.[i],cd=Math.ceil(((best?.until||0)-now())/1000);
    const text=cd>0?'Best '+best.best+'s · Replay in '+cd+'s':result||'Ready · 85 pts + 65 XP';
    show(text,cd>0?'':room.duel?'Play solo':'Play',begin);
  };
  return room;
}

// Aim is the lateral target halfway through the rack. Test the swept line
// so a slow frame cannot skip a pin. A tight pocket hit scatters both wings.
export const laneSlope=(origin,target)=>(target-origin)/25;
export function laneHit(origin,slope,p){
  const offset=origin+(15-p.z)*slope;
  const pocket=Math.abs(Math.abs(origin+22*slope)-.52)<.13&&Math.abs(slope)<.09;
  return pocket||Math.abs(p.x-offset)<=2.42;
}
