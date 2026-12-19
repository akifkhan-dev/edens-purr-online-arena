import {tokenModel} from './world-models.js';
import {place} from './world-models.js';
import {guideWalk} from './friendship.js';
import {names} from './tunnel-world.js';
import {studio} from './island-art.js';
import {regions,dist,cycle} from './island-rules.js';
import {book,discover,doors,trail,eggs,goods,merchantAt,starAt,nearby} from './discovery-rules.js';

const el=id=>document.getElementById(id);
const gold=0xffbd37,ivory=0xffedc9,teal=0x168583;
function prop(T,world,draw){
  const g=new T.Group(),kit=studio(T,g);
  draw(kit,g);kit.finish();world.add(g);
  return g;
}
export function passage(T,world,d){
  const entry=new T.Group();
  const arcade=d.route===true;
  const gateway=arcade?'magic-portal':['cave-entrance','mine-entrance-tunnel','garden-arbor','sea-rock-arch','cave-entrance','ruin-archway'][d.region];
  if(place(entry,gateway,0,0,0,[8.9,5.6,6.6],d.region===4?Math.PI:0)){
    const accents=arcade?['crystal-cluster','fairy-lantern-flower','apple-tree','cookie-jar','lantern-post','snowman','pumpkin-lantern','fern','glowing-mushroom-cluster','bowling-pin','cat-tree','station-clock','cupcake-stand','coral-reef-cluster','heart-pillow-plush','garden-lantern','dead-tree','mine-cart-loaded','clouds','cat-bed']:
        ['toadstool-cluster','crystal-cluster','sunflower','coral-reef-cluster','snowy-pine-tree','broken-column-stump'];
    for(const s of [-1,1])place(entry,accents[arcade?d.i:d.region],s*3.72,.05,.66,[2.45,3.25,2.45],-s*.38);
    world.add(entry);entry.position.set(d.x,0,d.z);return entry;
  }
  const g=prop(T,world,({ball,box,disc})=>{
    for(let i=0;i<13;i++){
      const a=i*Math.PI/12;
      box(i===6?gold:i%2?0x756684:(d.color||0x897b99),3.2*Math.cos(a),.22+4.5*Math.sin(a),0,1.6,1.3,2.4,a);
    }
    for(const s of [-1,1]){
      ball(0x3c8065,4*s,.68,0,1.45,1.7,1.99);
      ball(0x84ad5e,3.4*s,2.4,0,.96,.9,1.3);
      for(const z of [-1.24,1.24])ball(d.route?0x6cf4ff:gold,s*3.1,1.8,z,.3,.38,.3);
    }
    for(let i=-3;i<=3;i++)disc(0xb49a89,0,.07,i,2,.06,.52);
    for(const s of [-1,1]){
      for(let j=0;j<6;j++){
        const x=s*(3.6+.53*Math.sin(j));
        ball(j%2?teal:0x66a358,x,2.91+.42*Math.cos(j),Math.sin(j*3)*1.34,.46,.52,.51);
        ball(j%2?gold:ivory,x,3+.43*Math.cos(j),1.32,.13,.14,.14);
      }
      for(let j=0;j<12;j++)ball(j%2?gold:ivory,2.41*Math.cos(j*.52),.34+3.5*Math.abs(Math.sin(j*.52)),s*.85,.074,.074,.074);
    }
    ball(0x191738,0,.3,0,2.88,4.13,.85);
  });
  g.position.set(d.x,0,d.z);
  return g;
}
function stall(T,world,kitten){
  return prop(T,world,({box,ball,disc},g)=>{
    const cat=kitten(T,0xfaa14b);cat.position.set(0,.92,0);g.add(cat);
    for(const s of [-1,1]){
      disc(0x78404c,2*s,2,0,.11,4,.11);
      ball(gold,2*s,3.36,.5,.31,.42,.31);
      box(0x8c5644,1.66*s,.66,1,.34,1.32,1.2);
      ball(s===1?0xb27eff:teal,1.47*s,1.8,1,.38,.47,.38);
    }
    box(0x754646,0,1.3,1,4.6,.2,1.4);
    for(let i=-4;i<=4;i++){
      const c=i%2?ivory:0xdd4967;
      box(c,i*.56,4,0,.56,.34,3.66);
      ball(c,i*.56,3.8,1.8,.284,.43,.16);
    }
  });
}
export function discoveries({T,world,actions,explore,pos,show,enter,clear,kitten,announce,audio}){
  const w=()=>explore.state,clock=()=>explore.serverTime;
  const clues=['Green eyes','A streak of gold','Roots and stone','Blue lanterns','The striped canopy','A little heartbeat','Under the leaves','Three colours','A distant chime'];
  const journal=el('journal'),shop=el('caravan'),button=el('journal-open');
  const shells=eggs.map(e=>{
    const shell=tokenModel(T,world,'easter-egg',0,0,0,1.81,e.color)||prop(T,world,({ball,disc})=>{
      ball(e.color,0,0,0,.62,.86,.62);
      disc(gold,0,-.17,0,.63,.13,.63);
      for(let i=0;i<6;i++)ball(ivory,.5*Math.sin(i*1.047),.35,.5*Math.cos(i*1.047),.105,.12,.105);
    });
    shell.position.set(e.x,e.y+1,e.z);return shell;
  });
  const arches=doors.map(d=>passage(T,world,d));
  const cart=stall(T,world,kitten);
  const midnight=kitten(T,0x262138,{eye:0xb0ff53});
  world.add(midnight);midnight.scale.setScalar(1.24);
  const walk=guideWalk({T,world,pos,show,actions,audio,guide:midnight,path:trail,
    tint:0x99f462,finish:i=>claim('errand',i)});
  const star=tokenModel(T,world,'star-pickup',0,0,0,2.17,0xffb82a)||prop(T,world,({ball})=>{
    ball(ivory,0,0,0,.5,.5,.5);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      ball(gold,-.47*Math.sin(a),.47*Math.cos(a),0,.25,.61,.24,a);
    }
  });
  for(const m of star.children)if(m.material){m.material.emissive.setHex(0xffb82a);m.material.emissiveIntensity=.85;}
  const tail=prop(T,world,({ball})=>{
    for(let i=1;i<=14;i++)ball(ivory,i*.85,i*.52,0,.48-i*.026,.4-i*.025,.4-i*.025);
  });
  let night=false,notice=-1,tab='stories',lastBook;
  const visit={x:-4,z:9};
  let petAgain=0;
  function claim(kind,i){
    const state=w(),result=discover(state,pos,clock(),night,kind,i);
    if(!result)return false;
    const prev=state.journal,items=state.owned;
    state.journal=result.journal;state.owned=result.owned;
    if(!explore.commit(result.points,items.length!==result.owned.length)){
      state.journal=prev;state.owned=items;announce('Could not save. Check this world before trying again.');return false;
    }
    audio.playCollect(3);
    announce(result.label+(result.points?' · +'+result.points+' house pts':''));
    return true;
  }
  function entries(j){
    const n=j.cat===trail.length;
    return [
      [n,'Midnight','Midnight visits your cottage after dark.',j.cat?'Return to the green paw prints and finish the task at each stop.':'At night, look down the path in Whispering Woods.'],
      [j.stars>0,'Shooting stars',j.stars+' gathered · Each fallen star yields stardust.','Watch the night sky. A golden star lands every 90 seconds.'],
      [j.paths&1,'The root tunnel','Whispering Woods · Kitten Grove','Walk south along the winding forest trail, past the trees.'],
      [j.paths&2,'The tide tunnel','Sunflower Fields · Flutter Meadow','Look for blue lanterns south of the flower fields.'],
      [j.met,'Saffron','A travelling cat who trades stardust for garden pieces.','Look for the striped canopy. Saffron stays for two minutes.'],
      [j.eggs===63,'Hatchling nest','A tiny friend lives in your garden.','Find all six patterned eggs to unlock a garden companion.'],
      [w().truffle,'Golden truffle','A rare find in the woods.','Look down the smaller branching forest path.'],
      [w().ruinsSolved,'Temple seals','You woke the three ancient seals.','Three colours lie at the foot of the ruined temple.'],
      [w().trailStep===3,'Moonbell arch','The three bells are singing together.','Use the Moonbell compass to follow the chimes.']
    ];
  }
  function refreshClues(){
    const j=book(w()),ms=clock(),m=merchantAt(ms),s=starAt(ms);
    const dark=w().sky==='night'||(!w().sky&&w().dusk)||(w().sky!=='day'&&cycle(ms).night);
    el('sky-clue').textContent=dark?(s.stamp<=j.last?'Star collected':regions[s.region].name+' · '+(s.age<4?'A star is falling':'Look for a fallen star'))+' · '+Math.ceil(90-s.age)+'s left':'Shooting stars return after dark.';
    el('trade-clue').textContent=m.open?'Saffron is in '+regions[m.region].name+' for '+m.remaining+'s. Look east of the start ring.':'Saffron is travelling. Next stop in '+m.remaining+'s.';
  }
  function drawBook(){
    refreshClues();
    const j=book(w());
    const rows=entries(j),found=eggs.filter((_,i)=>j.eggs&(1<<i)).length;
    el('journal-stats').textContent=rows.filter(r=>r[0]).length+' of '+rows.length+' stories  ·  '+found+'/6 eggs  ·  ✦ '+j.dust+' stardust';
    el('journal-stats').textContent+='  ·  '+doors.filter(d=>j.paths&(1<<d.route)).length+'/6 tunnels';
    const list=el('journal-entries');list.replaceChildren();
    for(const b of journal.querySelectorAll('[data-page]'))b.setAttribute('aria-pressed',String(b.dataset.page===tab));
    const pages=tab==='stories'?rows:eggs.map((e,i)=>[j.eggs&(1<<i),e.name+' egg',regions[i].name,regions[i].name+' · '+e.hint]);
    for(const [i,[done,name,detail,hint]] of pages.entries()){
      const row=document.createElement('li'),title=document.createElement('b'),desc=document.createElement('small');
      row.className=done?'found':'';
      title.textContent=done?'✓ '+name:'◇  '+(tab==='stories'?clues[i]:'Egg '+(i+1));
      desc.textContent=done?detail:hint;
      row.append(title,desc);list.append(row);
    }
  }
  function drawShop(){
    const list=el('offers');list.replaceChildren();
    const j=book(w()),m=merchantAt(clock());
    el('purse').textContent='✦ '+j.dust+' stardust · Leaving in '+m.remaining+'s';
    goods.forEach((g,i)=>{
      const b=document.createElement('button'),owned=w().owned.includes(g.id);
      b.textContent=g.name+'  ·  '+(owned?'Owned':'✦ '+g.cost);
      b.disabled=owned||j.dust<g.cost;
      b.onclick=()=>{if(claim('trade',i))drawShop();};
      list.append(b);
    });
  }
  button.onclick=()=>{clear();drawBook();journal.showModal();journal.scrollTop=0;watch(journal,refreshClues);};
  for(const b of journal.querySelectorAll('[data-page]'))b.onclick=()=>{tab=b.dataset.page;drawBook();};
  let timer;
  function watch(dialog,fn){
    clearInterval(timer);timer=setInterval(fn,1000);dialog.onclose=()=>clearInterval(timer);
  }

  function update(t,dt,sun,busy){
    const ms=clock(),m=merchantAt(ms),s=starAt(ms),j=book(w());
    night=sun.night;
    if(lastBook!==w().journal||button.dataset.ready!=='yes'){
      button.dataset.ready='yes';lastBook=w().journal;button.textContent='Journal · ✦ '+j.dust;
    }
    shells.forEach((g,i)=>{
      g.visible=!(j.eggs&(1<<i))&&dist(pos,eggs[i])<15;
      if(g.visible){g.position.y=eggs[i].y+1.1+.17*Math.sin(t*2);g.rotation.y=t*.7;}
    });
    arches.forEach((g,i)=>g.visible=dist(pos,doors[i])<65);
    cart.visible=m.open&&dist(pos,m)<45;
    cart.position.set(m.x,0,m.z);
    const home=j.cat===trail.length;
    midnight.visible=home?night&&dist(pos,visit)<38:night||j.cat>0;
    if(home){
      walk.tick(t,dt,0,false);
      midnight.position.set(visit.x+1.3*Math.sin(t*.53),.045,visit.z+.83*Math.cos(t*.53));
      midnight.rotation.y=Math.atan2(pos.x-midnight.position.x,pos.z-midnight.position.z);
    }else walk.tick(t,dt,j.cat,j.errand);
    star.visible=night&&s.stamp>j.last;tail.visible=star.visible&&s.age<4;
    if(star.visible){
      if(s.age<4&&notice!==s.stamp&&!busy&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        el('meteor').animate([{transform:'translate(44vw,-14vh) rotate(-28deg)',opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.74},{transform:'translate(-49vw,33vh) rotate(-28deg)',opacity:0}],{duration:1800});
      const fall=Math.max(0,1-s.age/4);
      star.position.set(s.x+fall*54,1.75+fall*33+.26*Math.sin(t*2),s.z);
      star.rotation.z=t*.7;tail.position.copy(star.position);
      if(!busy&&notice!==s.stamp){notice=s.stamp;announce('✦ A star '+(fall?'is falling in ':'landed in ')+regions[s.region].name);}
    }
  }
  function interact(){
    const ms=clock(),j=book(w()),m=merchantAt(ms),s=starAt(ms);
    const i=eggs.findIndex((e,i)=>!(j.eggs&(1<<i))&&nearby(pos,e));
    if(i>=0)show(eggs[i].name+' egg','Collect egg',()=>claim('egg',i));
    else if(j.cat===trail.length&&midnight.visible&&nearby(pos,visit))show('Midnight came to visit',ms>=petAgain?'Pet':'',()=>{
      petAgain=clock()+3000;
      audio.playCollect(2);announce('Midnight purrs and leans into your paw.');
    });
    else if(!j.errand&&!walk.moving&&j.cat<trail.length&&midnight.visible&&nearby(pos,trail[j.cat])&&dist(midnight.position,trail[j.cat])<1)
      show('A cat with green eyes',j.cat===trail.length-1?'Befriend':'Follow',()=>claim('cat',j.cat));
    else if(star.visible&&s.age>=4&&nearby(pos,s))show('A fallen star','Gather',()=>claim('star',s.stamp));
    else if(m.open&&nearby(pos,m,4.5))show('Saffron · Wandering merchant','Trade',()=>{
      if(!book(w()).met&&!claim('meet'))return;
      clear();drawShop();shop.showModal();
      watch(shop,()=>{const next=merchantAt(clock());if(!next.open||next.visit!==m.visit)shop.close();else el('purse').textContent='✦ '+book(w()).dust+' stardust · Leaving in '+next.remaining+'s';});
    });
    else{
      const door=doors.find(d=>nearby(pos,d,7));
      if(!door)return false;
      const walkIn=()=>{
        if(!(book(w()).paths&(1<<door.route))&&!claim('door',door.index))return;
        enter(door);
      };
      if(nearby(pos,door,2.05))walkIn();
      else show(names[door.region]+' · Tunnel',nearby(pos,door,4)?'Enter tunnel':'',walkIn);
    }
    return true;
  }
  return {update,interact,errand:walk.interact,entrances:[...arches,cart],stop(){
    for(const effect of el('meteor').getAnimations())effect.cancel();
    clearInterval(timer);journal.onclose=shop.onclose=null;
    journal.close();shop.close();el('offers').replaceChildren();button.onclick=null;delete button.dataset.ready;
    for(const b of journal.querySelectorAll('[data-page]'))b.onclick=null;
  }};
}
