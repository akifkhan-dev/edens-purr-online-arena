import {crops,prices,traits,skills,notes,goods,recipes,burrows,opens,tend,freshHaven} from './haven-rules.js';
import {tunnels,underground} from './hollows.js';
import {friends} from './life-rules.js';
import {sites} from './explore.js';
import {dist,HOME_SCALE as S} from './island-rules.js';
import {studio} from './island-art.js';

const el=id=>document.getElementById(id);
const farm={x:6.75*S,z:-7-6*S},shop={x:10*S,z:-7+5.55*S};
const favorite=(row,labels)=>row.some(Boolean)?labels[row.indexOf(Math.max(...row))]:'Still deciding';
const rests=['bed','sofa','mat'];
export function haven({T,cat,world,explore,level,socket,clear,enter,jump,announce,show,companion,current,sendPose}){
  const w=explore.state,h=w.haven??=freshHaven(),pos=cat.position;
  const has=id=>w.owned.includes(id)&&!w.hidden.includes(id);
  const ui=el('haven'),body=el('haven-body');
  let lastWeather='',page='',sequence=0,locked=false,ended=false;
  function save(fn,pts=0,build=false){
    if(w.points+pts<0){announce('More house points needed');return false;}
    const prior=structuredClone(h);
    fn();
    if(explore.commit(pts,build))return true;
    Object.assign(h,prior);announce('Save failed · Reopen this slot');return false;
  }
  function add(text,fn){
    const n=document.createElement(fn?'button':'p');
    n.textContent=text;if(fn)n.onclick=fn;body.append(n);return n;
  }
  function screen(title){
    page=title;sequence++;clear();body.replaceChildren();el('haven-title').textContent=title;
    if(!ui.open)ui.showModal();
    if(title!=='My cat')add('‹ My cat',menu);
    ui.scrollTop=0;
  }
  const go=p=>{ui.close();jump({...p,yaw:0,heading:Math.PI,pitch:.44});};
  function menu(){
    screen('My cat');
    add(traits[h.trait]+' · '+emotion+' · Level '+level());
    add('Favourite food · '+favorite(h.meals,crops)+'\nFavourite furniture · '+favorite(h.rests,['Cloud bed','Velvet sofa','Blossom rug'])+'\nSleep spot · '+favorite([h.rests[0],h.rests[2]],['Cloud bed','Blossom rug']));
    add('Personality & friendships',personality);
    add('Visit garden',()=>{go({...farm});garden();setTimeout(()=>{if(!ended&&ui.open&&page==='Garden')sendPose();},180);});
    add('Trading post & guestbook',()=>market());
    add('Explore abilities',ability);
    add('Underground trails',paths);
  }
  function personality(){
    screen('Personality & friendships');
    add('Pick a personality to change how your cat spends quiet moments. Walk with a companion to build trust.');
    traits.forEach((name,i)=>add((i===h.trait?'✓ ':'')+name,()=>{if(save(()=>h.trait=i))personality();}));
    for(const f of friends)if(h.bonds[f.i]||w.life.adopted&(1<<f.i)){
      const b=h.bonds[f.i];add(f.name+' · '+(b>=100?'Best friends ♥':b>=40?'Close friends':'Getting to know you')+' · '+b+'/100');
    }
  }
  function paths(){
    screen('Underground trails');
    add('Weather · '+lastWeather+'\nGather three friends and look behind the waterfall.');
    burrows.forEach((p,i)=>add(p.name+' · '+p.rule+(opens(i,lastWeather)?' · Open':' · Closed'),()=>go({x:p.x,z:p.z+5})));
  }
  const enabled=i=>!current()&&level()>=skills[i][0]&&!(h.disabled&(1<<i));
  function ability(){
    screen('Explore abilities');
    add('Skills activate on the main island only. Tap an unlocked skill to toggle it.');
    skills.forEach(([n,name,info],i)=>{
      const b=add('Lv '+n+' · '+name+' · '+(enabled(i)?'On':level()<n?'Locked':'Off')+'\n'+info,()=>{
        if(save(()=>h.disabled^=1<<i))ability();
      });
      b.disabled=level()<n;
    });
    if(enabled(7)){
      add('Teleport to discovered landmarks');
      for(const p of sites)if(w.visited.includes(p.name))add(p.name,()=>go(p));
    }
  }
  const call=data=>socket().timeout(4500).emitWithAck('market:act',data);
  async function bonus(item){
    if(!socket()?.connected)return;
    try{const r=await call({kind:'bonus',item});if(r.stock&&!ended)announce('Trade crate · '+goods[item]);}catch{}
  }
  function select(values,name){
    const list=document.createElement('select');list.setAttribute('aria-label',name);
    values.forEach((v,i)=>{if(v)list.add(new Option(v,String(i)));});body.append(list);return list;
  }
  async function market(plot,action={kind:'view'}){
    if(locked||ended)return;
    screen(plot?'Neighbour’s shop':'Willow exchange');
    if(!socket()?.connected){add('Connect to a server to trade and sign guestbooks.');return;}
    const token=sequence;
    const status=add('Opening the stalls…');locked=true;
    let data;
    try{data=await call({...action,plot:plot||undefined});}
    catch{status.textContent='Connection interrupted. Refresh to check your stock.';add('Refresh',()=>market(plot));return;}
    finally{locked=false;}
    if(ended||token!==sequence||!ui.open)return;
    if(data.error){status.textContent=data.error;add('Refresh',()=>market(plot));return;}
    const {stock,offers}=data;
    status.textContent=action.kind==='note'?'Guestbook signed ♥':'Regional trade crates · '+stock.map((v,i)=>v?goods[i]+' ×'+v:'').filter(Boolean).join(', ');
    if(plot){
      const choice=select(notes,'Guestbook message');
      add('Sign guestbook',()=>market(plot,{kind:'note',item:+choice.value}));
    }else{
      add('Exchange one crate for another. Harvest, catch fish and butterflies, collect wood at cave gates or open the hidden vault. Each source awards up to one bonus crate every 45 seconds.');
      const give=select(goods.map((g,i)=>stock[i]?'Give · '+g:''),'Offer');
      const want=select(goods.map(g=>'Ask · '+g),'Request');
      want.value=give.value==='0'?'1':'0';
      add('Post offer',()=>market(null,{kind:'order',item:+give.value,want:+want.value})).disabled=!give.length;
    }
    add('Refresh offers',()=>market(plot));
    if(!offers.length)add('No open offers yet.');
    for(const o of offers){
      const line=goods[o.item]+' for '+goods[o.want];
      const b=add(o.mine?'Withdraw · '+line:o.name+' · Get '+line,()=>market(plot,{kind:o.mine?'cancel':'swap',id:o.id}));
      b.disabled=!o.mine&&!stock[o.want];
    }
    if(plot)return;
    add('Workshop · Collect a design to keep its blueprint at home even after trading the crate.');
    for(const [item,a,b] of recipes){
      add('Craft '+goods[item]+' · '+goods[a]+' + '+goods[b],()=>market(null,{kind:'craft',item})).disabled=!stock[a]||!stock[b];
      const flag=1<<(item-8);
      if(stock[item]&&!(h.relics&flag))add('Display '+goods[item]+' at home',()=>{if(save(()=>h.relics|=flag,0,true))market();});
    }
    add('My guestbook · Visitors can leave a note from Neighbors.');
    for(const n of data.notes)add(n.name+' · '+notes[n.item]);
  }
  function counter(){
    screen('Maple’s produce counter');
    add('Sell your crops to Maple · '+w.points+' house points.');
    if(!h.basket.some(Boolean))add('Harvest a bed in My cat → Visit garden, then come back.');
    crops.forEach((name,i)=>{
      if(h.basket[i])add(name+' ×'+h.basket[i]+' · Sell one for '+prices[i]+' pts',()=>{
        if(save(()=>h.basket[i]--,prices[i]))counter();
      });
    });
  }
  function garden(){
    screen('Garden');
    add(w.points+' house pts · '+(has('glass')?'Greenhouse · 35% faster, extra harvest':'Four growing beds by your cottage'));
    add('Collect orbs and yarn to find seeds. Search the underground vault for moon orchids.');
    const seed=select(crops.map((c,i)=>h.seeds[i]?c+' ×'+h.seeds[i]:''),'Choose seed');
    h.beds.forEach((b,i)=>{
      const waiting=b&&b.ready>explore.serverTime;
      const btn=add('Bed '+(i+1)+' · '+(!b?'Plant':crops[b.crop]+' · '+(!b.ready?'Water':waiting?'Growing':'Harvest')),()=>{
        if(dist(pos,farm)>6)return;
        let result;
        if(save(()=>result=tend(h,i,+seed.value,explore.serverTime,has('glass')),0,true)){
          if(result==='Harvested')bonus(b.crop);
          garden();
        }
      });
      btn.disabled=!!waiting||(!b&&!seed.length);
      if(waiting)btn.dataset.bed=i;
    });
    add('Maple’s produce counter · Sell crops or give your cat a treat.');
    crops.forEach((c,i)=>{
      if(i<4)add('Buy '+c+' seed · 6 pts',()=>{if(save(()=>h.seeds[i]++, -6))garden();}).disabled=w.points<6;
      if(h.basket[i]){
        add('Sell '+c+' (×'+h.basket[i]+') · +'+prices[i]+' pts',()=>{if(save(()=>h.basket[i]--,prices[i]))garden();});
        add('Taste '+c,()=>{if(save(()=>{h.basket[i]--;h.meals[i]++;})){ui.close();feel('Delighted','♥');}});
      }
    });
  }
  const watch=tunnels(T,world);
  const shopAt=p=>p.items.includes('stall')&&dist(pos,{x:p.plot.x+10*S,z:p.plot.z+5.55*S})<3.6;
  function interact(){
    if(has('wing')&&dist(pos,{x:9*S,z:-7})<2.5){
      show('Reading room','Read',()=>{screen('Tales from below');add(['A violet cave waits west of Whispering Woods. Its doors never close.','The keeper beneath the rain listens to the waterfall.','Copper keeps the last train running. Look beneath the snow.','There is a seed that blooms in moonlight alone.'][h.visits.toString(2).split('1').length-1]);});return true;
    }
    if(dist(pos,farm)<4){show('Kitchen garden','Tend',garden);return true;}
    const other=explore.homes.find(shopAt);
    if(other||has('stall')&&dist(pos,shop)<3.6){
      show('Trading post','Shop',()=>market(other?.id));return true;
    }
    const i=burrows.findIndex(p=>dist(pos,p)<3.6);
    if(i<0)return false;
    const p=burrows[i];
    show(p.name+' · '+p.rule,opens(i,lastWeather)?'Descend':'',()=>{
      bonus(8);enter(null,underground(T,i,pos,h,show,save,announce,bonus));
    });
    return true;
  }
  let emotion='Content',until=0,walk=0,air=false;
  const away=w.time&&Date.now()-w.time>3600000;
  function feel(name,icon){emotion=name;until=Date.now()+15000;cat.showEmote(icon);}
  function idleMood(idle,near){
    if(near&&h.trait===3)return 'sit';
    if(near&&h.trait===5)return 'hello';
    const order=['watch','chase','sleep','groom','chase','stretch'];
    const k=(idle-3)%42;
    if(k<6)return order[h.trait];
    if(h.trait===4&&k<15)return k<10?'watch':'chase';
    if(k<10)return 'scratch';
    if(k<15)return 'stretch';
    if(k<21)return h.trait===2?'sleep':'chase';
    if(k<29)return near?'hello':'groom';
    return k<34?'sit':'sleep';
  }
  function remember(id){
    const i=rests.indexOf(id);
    if(i>=0)h.rests[i]++;
    feel(id==='bed'?'Sleepy':'Relaxed','♥');
  }
  const light=new T.PointLight(0xb5edff,5,24);world.add(light);
  const wings=new T.Group(),plumes=studio(T,wings);world.add(wings);
  for(const s of [-1,1])for(let j=0;j<5;j++)plumes.ball(j%2?0xa4d7ff:0xffecc9,s*(1.8+j*.14),1.85-j*.17,-j*.46,1.54-j*.08,.19,.51,s*.27);
  plumes.finish();
  const scent=new T.Group(),dots=studio(T,scent);world.add(scent);
  for(let j=1;j<=6;j++)dots.ball(0xffbf28,0,.44,1.28*j,.21,.21,.21);dots.finish();
  const spirit=new T.Group(),stars=studio(T,spirit);world.add(spirit);
  for(let j=0;j<12;j++)stars.box(0x80fff1,2*Math.sin(j*.524),.45+j%4*.64,2*Math.cos(j*.524),.2,.2,.2,.78);
  stars.finish();
  const glow=new Map();
  function transform(active){
    if(active&&!glow.size){
      cat.visualGroup.traverse(o=>{
        if(!o.isMesh||!o.material?.emissive)return;
        const original=o.material,ghost=original.clone();
        if(o.geometry.userData.sharedCoon){
          ghost.onBeforeCompile=original.onBeforeCompile;
          ghost.customProgramCacheKey=original.customProgramCacheKey;
        }
        ghost.emissive.setHex(0x57bde6);ghost.emissiveIntensity=.65;
        glow.set(o,original);o.material=ghost;
      });
    }else if(!active&&glow.size){
      for(const [mesh,mat] of glow){mesh.material.dispose();mesh.material=mat;}
      glow.clear();
    }
  }
  const swimming=()=>enabled(5)&&Math.hypot(pos.x-83,pos.z-45)<17&&Math.abs(pos.x-83)>2.8&&pos.y<.4;
  const wall=()=>enabled(3)&&has('walls')&&((Math.abs(Math.abs(pos.x)-5*S)<1.3&&Math.abs(pos.z+7)<3.6*S)||(Math.abs(pos.z+7+3.15*S)<1.3&&Math.abs(pos.x)<5.1*S));
  function hop(){
    if(current())return false;
    if(wall()&&pos.y<7){cat.velocity.y=15;return true;}
    if(enabled(9)&&pos.y<16||enabled(1)&&!air&&pos.y>(cat.surface||0)+.35){
      air=true;cat.velocity.y=11.2;return true;
    }
    return false;
  }
  const countdown=setInterval(()=>{
    if(page==='Garden'&&ui.open){
      for(const b of body.querySelectorAll('[data-bed]')){
        const i=+b.dataset.bed,bed=h.beds[i],left=Math.ceil((bed.ready-explore.serverTime)/1000);
        b.textContent='Bed '+(i+1)+' · '+crops[bed.crop]+' · '+(left>0?left+'s':'Harvest');
        b.disabled=left>0;
      }
    }
  },400);
  function tick(t,dt,moving,sun){
    lastWeather=sun.weather;
    transform(enabled(8));
    if(current()){air=false;return;}
    watch(pos,lastWeather);
    if(pos.y<=(cat.surface||0)+.05)air=false;
    const falling=enabled(6)&&pos.y>1.2&&cat.velocity.y<0;
    if(falling)cat.velocity.y=Math.max(-3.2,cat.velocity.y);
    wings.visible=falling||enabled(9)&&pos.y>1;
    wings.position.copy(pos);wings.rotation.y=cat.rotationY;
    spirit.visible=enabled(8);spirit.position.copy(pos);spirit.rotation.y=t*2;
    light.visible=enabled(4)&&sun.night;light.position.copy(pos);light.position.y+=4;
    const drop=explore.nearest;
    scent.visible=!!(enabled(2)&&drop&&dist(pos,drop)>9);
    if(scent.visible){scent.position.copy(pos);scent.rotation.y=Math.atan2(drop.x-pos.x,drop.z-pos.z);scent.position.y+=.13*Math.sin(5*t);}
    if(swimming()){
      cat.visualGroup.position.y-=.52;
      cat.paws.forEach((p,i)=>p.rotation.x=.8*Math.sin(8*t+i*3));
    }
    if(Date.now()>until)emotion=moving?'Adventurous':h.trait===2?'Sleepy':'Content';
    const i=companion();
    if(i>=0&&moving&&h.bonds[i]<100&&(walk+=dt)>=4){
      walk=0;h.bonds[i]++;
      if(h.bonds[i]===40||h.bonds[i]===100){feel('Loved','♥');announce(friends[i].name+(h.bonds[i]===100?' · Best friends!':' · Close friends!'));explore.commit();}
    }
  }
  el('my-cat').onclick=menu;
  const visitor=e=>market(e.detail);
  el('neighbors').addEventListener('guest',visitor);
  if(away){feel('Missed you','♥');announce('Welcome back! Your cat missed you.');}
  el('life-dialog').addEventListener('produce',counter);
  return {grotto(){
    const room=underground(T,1,pos,h,show,save,announce,bonus);
    room.returnPose={x:75,z:16,yaw:0,pitch:.38,heading:Math.PI};enter(null,room);
  },bonus,tick,interact,idleMood,remember,hop,enabled,feel,
    get speed(){return (swimming()?1.27:1)*(enabled(8)?1.2:1);},
    stop(){transform(false);el('life-dialog').removeEventListener('produce',counter);clearInterval(countdown);ended=true;ui.close();body.replaceChildren();el('my-cat').onclick=null;el('neighbors').removeEventListener('guest',visitor);}};
}
