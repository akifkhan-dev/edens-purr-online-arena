import {plazaArt} from './square.js';
import {eventAt,sites,caches,exhibits,relics,shelves,travel,newAlbum,discovery,newRound,snapshot,contribute} from './festival-rules.js';
import {festivalArt,campArt,gallery,vehicle,styleHat,wildlife,specimen} from './festival-art.js';
import {studio} from './island-art.js';
import {dist,STOREY} from './island-rules.js';
import {label} from './willow-art.js';
const el=id=>document.getElementById(id);
const timer=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const total=n=>n.toString(2).split('1').length-1;
const elevation=[.8,1.65,.87,.79,2.75,1.75,2.25,.8];

export function festival({T,cat,world,actors,peers,explore,socket,renderer,scene,camera,show,enter,leave,current,clear,announce,dispose}){
  const w=explore.state,a=w.album??=newAlbum(w.life),pos=cat.position;
  const dialog=el('festival'),body=el('festival-content'),button=el('festival-open'),social=el('festival-social');
  let live=eventAt(explore.serverTime),state=snapshot(newRound(live.round)),channel,identity,stopped=false;
  let menuRound='',style=0,gesture=0,until=0,t=0,ride=-1,busy=false,action='',actionEnd=0;
  let wet=false,shake=0,priorSleep=false,wake=0,weather='',offline=newRound(live.round);
  const stage=()=>current()?.r.id??-1;
  function page(text){
    clear();el('festival-title').textContent=text;body.replaceChildren();
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  function add(text,fn){
    const item=document.createElement(fn?'button':'p');item.textContent=text;
    if(fn)item.onclick=fn;body.append(item);return item;
  }
  function save(points=0){
    if(explore.commit(points))return true;
    announce('Save failed. Check this slot.');return false;
  }
  function find(category,id){
    id??=discovery(a,category);
    if(id==null||a.seen.includes(id))return;
    a.seen.push(id);
    if(!save()){a.seen.pop();return;}
    const unlocked=travel.find(r=>r[1]===a.seen.length);
    announce('New · '+exhibits[id].name+(unlocked?' · '+unlocked[0]+' unlocked':''));
  }
  function book(){
    page('Field book · '+a.seen.length+'/'+exhibits.length);
    add('Each new find counts toward a ride. Donate copies to fill the museum. You keep your originals.');
    shelves.forEach(([name,n],i)=>{
      const seen=a.seen.filter(id=>exhibits[id].category===i).length;
      add(name+' · '+seen+'/'+n,()=>collection(i));
    });
    add('Visit museum · '+a.donated.length+' displayed',museum);
  }
  function collection(i){
    page(shelves[i][0]);add(shelves[i][2]);
    const fresh=a.seen.filter(id=>exhibits[id].category===i&&!a.donated.includes(id));
    if(fresh.length)add('Donate '+fresh.length+' · +'+fresh.length*5+' pts',()=>{
      const next=fresh.filter(id=>!a.donated.includes(id));
      a.donated.push(...next);
      if(!save(next.length*5))a.donated.splice(a.donated.length-next.length);
      collection(i);
    });
    add('All collections',book);
    const grid=document.createElement('div');grid.className='exhibit-grid';body.append(grid);
    for(const e of exhibits.filter(e=>e.category===i)){
      const card=document.createElement('span'),known=a.seen.includes(e.id);
      card.textContent=known?(a.donated.includes(e.id)?'✓ ':'✦ ')+e.name:'◆ ? · '+e.hint;
      if(known)card.className='recorded';grid.append(card);
    }
  }
  function switchTo(next){
    dialog.close();el('life-dialog').close();
    if(current())leave();
    action='';enter(null,next);
  }
  function museum(){
    if(stage()===17){dialog.close();return;}
    switchTo(gallery(T,a,stands=>{
      const stand=stands.find(s=>dist(pos,s)<4.6);
      if(stand)show(shelves[stand.i][0],'Inspect',()=>collection(stand.i));
    }));
  }
  function rideMenu(){
    page('Travel · '+a.seen.length+' discoveries');
    add('Rides work on the main island. Walk indoors and in other worlds. The boat launches on Moonlight Lake.');
    add('Walk on paws',()=>choose(-1));
    travel.forEach(([name,n],i)=>{
      const open=a.seen.length>=n;
      add(name+(open?(i===a.ride?' · Selected':''):' · '+n+' finds'),open?()=>choose(i):null);
    });
  }
  function choose(i){
    a.ride=i;save();dialog.close();action='';
    if(i===2)announce('Boat ready · Head to Moonlight Lake');
  }
  function bond(id,name){
    let b=a.bonds.find(q=>q.id===id);
    if(!b){b={id,name,xp:0};a.bonds.unshift(b);a.bonds.length=Math.min(a.bonds.length,64);}
    b.xp++;
  }
  function friend({kind,id,name}){
    bond(id,name);
    if(kind==='gift')w.life.herbs=Math.min(99,w.life.herbs+1);
    save();announce(name+({gift:' sent a herb parcel',vote:' voted for your look',wave:' waved at you'}[kind]));
  }
  function update(data){if(data.round===eventAt(explore.serverTime).round)state=data;}
  function disconnect(){
    channel?.off('festival:state',update);channel?.off('festival:friend',friend);
  }
  async function act(kind,index,target){
    if(stopped||busy)return;
    const online=channel?.connected,round=live.round;
    let ok=false;
    if(online){
      busy=true;
      try{ok=await channel.timeout(3500).emitWithAck('festival:act',{kind,index,target});}
      catch{if(!stopped)announce('Connection lost. Try again.');}
      finally{busy=false;}
    }else if(typeof window.io!=='function'){
      ok=contribute(offline,kind,index,{...pos,course:stage()},explore.serverTime);
      state=snapshot(offline);
    }
    if(stopped||round!==eventAt(explore.serverTime).round)return;
    if(!ok){
      if(kind==='build')announce('Wait 15 seconds between pieces.');
      else if(kind!=='fish')announce('Already claimed or too far away.');
      return;
    }
    if(target){
      bond(ok.id,ok.name);save();dialog.close();announce('Sent to '+ok.name+' · Friendship +1');
    }else if(kind==='event'){
      if(a.round!==round){
        a.round=round;find(6,relics[live.index]);save(80);
      }
      find(5);
    }else if(kind==='hunt')find(3);
    else if(kind==='build')announce('A new piece of the lookout is up!');
  }
  function photo(){
    const c=document.createElement('canvas');c.width=renderer.domElement.width;c.height=renderer.domElement.height;
    renderer.render(current()?.scene||scene,camera);c.getContext('2d').drawImage(renderer.domElement,0,0);
    const link=document.createElement('a');link.download='Eden-group.png';link.href=c.toDataURL();link.click();
  }
  function socialPage(){
    page('Meet the cats');
    if([16,15,-1].includes(stage()))add('Wave, send a free herb parcel or applaud a look once per cat per round. Both cats earn friendship. Get within 9 m.');
    const nearby=[...peers].filter(([,p])=>p.model.visible&&dist(pos,p.model.position)<9);
    if(!nearby.length)add('No cats nearby. Meet a friend at Camp Starlight on the same server.');
    if([16,15,-1].includes(stage()))for(const [id,p] of nearby){
      add(p.name||'Explorer');add('Wave',()=>act('wave',0,id));add('Send herb parcel',()=>act('gift',0,id));
      if(stage()===16)add('Vote for this look',()=>act('vote',0,id));
    }
    add('Change headwear · '+['None','Top hat','Straw hat','Crown'][style],()=>{style=(style+1)%4;dialog.close();});
    for(const [i,text] of ['Sit together','Happy hop','Tilt head'].entries())add(text,()=>{gesture=i+1;until=t+8;dialog.close();});
    add('Download group photo',photo);
    for(const b of a.bonds)add(b.name+' · Friendship level '+(1+Math.floor(b.xp/4))+' · '+b.xp+' hearts');
    scores();
  }
  function scores(){
    for(const [title,rows] of [['Runway votes',state.looks],['Starlit Pier catches',state.fish]]){
      add(title+' · '+(rows.map(r=>r.name+' '+r.score).join('  /  ')||'Open for entries'));
    }
  }
  function menu(){
    page('Explore together');menuRound=live.round+'-'+live.active;
    add(live.theme[0]+' · '+(live.active?timer(live.left)+' left':'opens in '+timer(live.left))).id='round-clock';
    if(live.active)add('Join world event',joinEvent);
    add('Camp Starlight · '+state.work+'/8 built',camp);
    add('Collection book · '+a.seen.length+'/'+exhibits.length,book);
    add('Rides · '+(a.ride<0?'Walking':travel[a.ride][0]),rideMenu);
    add('Nearby cats & photos',socialPage);
    add('Try the box or toy bench near home. Climb the old oak in the woods, or walk to your cottage entrance to perch on the roof.');
    add('World events and camp progress rotate every 20 minutes. Compete by fishing through the lake tunnel.');
    scores();
  }
  function joinEvent(){
    live=eventAt(explore.serverTime);if(!live.active)return menu();
    const e=live,f=festivalArt(T,e);
    let gate=0,started=0,best=0;
    f.prompt=()=>{
      if(!live.active||e.round!==live.round)return show('Event ended','Camp',camp);
      const n=sites.findIndex((p,j)=>!(state.claimed&(1<<j))&&dist(p,pos)<3.7);
      const tally=total(state.claimed);
      if(e.index===5){
        const node=sites[gate];
        if(dist(pos,node)<2.7){
          if(!gate)started=explore.serverTime;
          if(++gate===12){
            const result=(explore.serverTime-started)/1000;
            best=best?Math.min(best,result):result;gate=0;
            announce('Ice lap · '+result.toFixed(1)+'s');
          }
        }
        f.marker.position.set(sites[gate].x,3.65,sites[gate].z);
        return show(timer(live.left)+' · Ice lap '+gate+'/12'+(best?' · Best '+best.toFixed(1)+'s':''),n>=0?'Gather':'',()=>act('event',n));
      }
      show(timer(live.left)+' · '+(tally===12?'All found!':tally+'/12 shared'),n>=0?'Gather':'',()=>act('event',n));
    };
    switchTo(f);
  }
  function camp(){
    const c=campArt(T);plazaArt(T,c);
    c.prompt=()=>{
      if(dist(pos,{x:11,z:9})<6)return show('Lantern stage','Play music',()=>c.music());
      if(Math.abs(pos.x)<3.5&&pos.z>=-3&&pos.z<9)return show('Fashion runway','Show & vote',socialPage);
      if(dist(pos,{x:0,z:-11})<4)return show('Lookout · '+state.work+'/8',state.work<8?'Build':'',()=>act('build',0));
      if(dist(pos,{x:-9,z:9})<4)return show('Campfire','Settle in',()=>{gesture=1;until=t+60;});
      if(state.cache<5){
        const j=state.cache,near=dist(pos,caches[j])<3.5;
        show('Shared hunt · '+['West tent, south side','Northwest trees','East tent, north side','Southeast path','North of runway'][j],near?'Open':'',()=>act('hunt',j));
      }else show('All five chests found · Visit the runway');
    };
    switchTo(c);
  }
  button.onclick=menu;social.onclick=socialPage;
  const countdown=setInterval(()=>{
    if(!dialog.open||!el('round-clock'))return;
    live=eventAt(explore.serverTime);
    if(menuRound!==live.round+'-'+live.active){menu();return;}
    el('round-clock').textContent=live.theme[0]+' · '+(live.active?timer(live.left)+' left':'opens in '+timer(live.left));
  },500);
  const markers=[[-9,-91,2],[91,-53,4],[-83,-45,5]].map(([x,z,kind])=>{
    const g=new T.Group(),kit=studio(T,g);world.add(g);g.position.set(x,1.36,z);
    specimen(kit,kind,[0x54dcff,0xff789e,0xb47140][kind===2?0:kind===4?1:2]);kit.finish();return g;
  });
  const animals=wildlife(T,world);
  const boxSpot={x:8,z:6},tree={x:-72,z:-40};
  animals.box.position.set(boxSpot.x,0,boxSpot.z);
  const plant=studio(T,world);plant.disc(0x885033,tree.x,3,tree.z,.84,6,.84);
  for(let j=0;j<3;j++)plant.ball(0x389252,tree.x+Math.sin(j*2)*2,7,tree.z+Math.cos(j*2)*2,2.8,2.7,2.8);
  plant.finish();
  const toy=new T.Mesh(new T.SphereGeometry(.49,12,9),new T.MeshStandardMaterial({color:0xff6688}));
  world.add(toy);toy.position.set(-6,1,6);
  const bench=studio(T,world);bench.box(0x925131,-6,.32,6,3,.58,1.4);bench.finish();
  function interact(){
    if(action)return false;
    for(let i=0;i<3;i++){
      const g=markers[i];
      if(g.visible&&dist(pos,g.position)<3.5){
        show(['Cave outcrop','Wild blooms','Owl sighting'][i],['Inspect','Pick','Observe'][i],()=>{
          a.dug[i]=explore.serverTime+120000;find([2,4,5][i]);save();
        });return true;
      }
    }
    const options=[[boxSpot,'Cardboard box','Hop inside','box',12],[tree,'Old oak','Climb','climb',12],
      [{x:-6,z:6},'A wobbly toy','Swat','swat',3]];
    if(w.owned.includes('roof'))options.push([{x:0,z:-3},'Cottage','Rooftop','roof',12]);
    for(const [p,name,label,id,duration] of options)if(dist(pos,p)<(id==='roof'?1.25:2.6)){
      show(name,label,()=>{
        action=id;actionEnd=t+duration;cat.velocity.set(0,0,0);
        if(id==='box')pos.set(8,0,6);
        if(id==='climb')pos.set(tree.x,0,tree.z+1.36);
        if(id==='swat')cat.targetRotationY=Math.atan2(-6-pos.x,6-pos.z);
      });return true;
    }
    return false;
  }
  function attach(g,id,type,remote){
    const key=type+'Id';
    if(g.userData[key]===id)return;
    const old=g.userData[type];
    if(old){g.remove(old);dispose(old);}
    g.userData[key]=id;
    if(type==='hat'?!id:id<0){delete g.userData[type];return;}
    const model=type==='hat'?styleHat(T,g,id):vehicle(T,g,id);
    if(remote)model.scale.setScalar(.64);
    g.userData[type]=model;
  }
  const accessories=new T.Group();actors.add(accessories);
  function dress(group,mount,hat,remote){
    attach(group,mount,'vehicle',remote);attach(group,hat,'hat',remote);
    const lift=(elevation[mount]||0)*(remote?.64:1);
    if(group.userData.hat)group.userData.hat.position.y=lift+(remote?1.96:2.87);
    if(group.userData.hat)group.userData.hat.position.z=remote?.8:1.22;
    return lift;
  }
  function tick(time,moving,sun,rest,idle){
    t=time;
    const net=socket(),clock=explore.serverTime,next=eventAt(clock);
    if(net!==channel){
      disconnect();channel=net;identity=null;
      net?.on('festival:state',update);net?.on('festival:friend',friend);
    }
    if(next.round!==state.round){
      offline=newRound(next.round);state=snapshot(offline);identity=null;
      if(next.active)announce(next.theme[0]+' · Open Explore together');
    }
    live=next;
    if(dialog.open&&el('festival-title').textContent==='Explore together'&&menuRound!==live.round+'-'+live.active)menu();
    if(net?.connected&&net.id!==identity){identity=net.id;net.emit('festival:sync');}
    const text=live.active?'✦ '+live.theme[0]+' '+timer(live.left):'Explore together';
    if(button.textContent!==text)button.textContent=text;
    const place=stage(),course=current();
    social.hidden=![15,16,3,13].includes(place);
    if(place===15&&course.round!==live.round)course.animate(clock/1000%3600,{claimed:4095});
    else if(place===15||place===16)course.animate(clock/1000%3600,state);
    if(place===15&&course.round===live.round&&live.index===5&&moving&&live.active){
      cat.velocity.x*=1.045;cat.velocity.z*=1.045;
    }
    if(moving||rest||time>until)gesture=0;
    if(moving||rest||course||time>actionEnd)action='';
    const lake=Math.hypot(pos.x-83,pos.z-45)<21;
    const indoors=Math.abs(pos.x)<11&&Math.abs(pos.z+7)<7;
    ride=course||rest||indoors||action||(a.ride===2?!lake:lake&&![4,5,6].includes(a.ride))?-1:a.ride;
    const v=cat.visualGroup,h=cat.headGroup;
    const height=dress(accessories,ride,rest?0:style,false);
    if(cat.hatMesh)cat.hatMesh.visible=!style&&rest?.id!=='bed'&&rest?.id!=='sofa';
    accessories.position.copy(pos);accessories.rotation.y=cat.rotationY;
    if(ride>=0){
      const drift=ride>=4&&ride<=6?.19*Math.sin(t*2):0;
      accessories.position.y+=drift;v.position.y=height+drift;
      cat.paws.forEach((p,i)=>p.rotation.x=ride===1?.62*Math.sin(12*t+i*Math.PI):.18);
    }
    for(const p of peers.values()){
      if(!p.model.visible)continue;
      const g=p.model;
      const offset=dress(g,p.mount??-1,p.style||0,true);
      if(!g.userData.tag&&p.name)g.userData.tag=label(T,g,p.name,3.5);
      if(g.userData.tag)g.userData.tag.position.y=3.11+offset;
      for(const child of g.children)if(child.isInstancedMesh||child.userData.visitor){
        child.position.y=offset+(p.gesture===2?Math.abs(Math.sin(t*4)):0);
        child.scale.y=p.gesture===1?.68:1;child.rotation.z=p.gesture===3?.24:0;
      }
    }
    if(gesture===1)v.scale.y*=.66;
    if(gesture===2)v.position.y+=Math.abs(Math.sin(t*4))*1.45;
    if(gesture===3)h.rotation.z=.32;
    markers.forEach((g,i)=>{g.visible=clock>=a.dug[i]&&dist(pos,g.position)<44;g.rotation.y=Math.sin(t+i);});
    if(course||rest||ride>=0){wet=false;animals.drops.visible=false;return;}
    const swim=lake&&Math.abs(pos.x-83)>2.5;
    if(wet&&!swim)shake=t+1.34;
    wet=swim;
    const nap=idle%52>=24&&idle%52<37;
    if(priorSleep&&!nap)wake=t+1.6;
    priorSleep=nap;
    animals.bird.position.set(13+Math.sin(t)*5,4.6+Math.sin(4*t),10+2*Math.cos(t));
    animals.squirrel.position.set(-9+Math.sin(t*.7)*4,.15+Math.abs(Math.sin(6*t))*.36,10+Math.cos(t*.7)*3);
    animals.squirrel.rotation.y=t*.7+1.57;
    animals.drops.visible=t<shake;
    toy.position.set(-6,1,6);
    if(action){
      const left=actionEnd-t,age=(action==='swat'?3:12)-left;
      if(action==='swat'){
        cat.paws[0].rotation.x=-1.4*Math.sin(Math.min(1,age*2)*Math.PI);
        const f=Math.max(0,age-.22);
        toy.position.set(-6+f*1.7,Math.max(.49,1+1.5*f-4*f*f),6-f*1.6);
      }else if(action==='box'){
        v.position.y=1.84*Math.sin(Math.min(1,age*1.5)*Math.PI);v.scale.y*=.68;
      }else{
        const roof=action==='roof',f=Math.min(1,age/1.1,left/1.1);
        v.position.y=f*(roof?((w.owned.includes('loft')?2:1)*STOREY+4.32):4.6);
        if(roof)v.position.z=-3.4*f;
        else{cat.targetRotationY=Math.PI;cat.paws.forEach((p,i)=>p.rotation.x=-.88+.48*Math.sin(10*t+i*Math.PI));}
      }
    }else if(swim){
      v.scale.y*=.64;v.position.y=.09*Math.sin(t*6);cat.paws.forEach((p,i)=>p.rotation.x=.75*Math.sin(t*9+i*Math.PI));
    }else if(t<shake){
      v.rotation.z=.21*Math.sin(t*33);h.rotation.y=.32*Math.sin(t*33);animals.drops.position.copy(pos);
    }else if(t<wake&&!moving){
      const f=Math.sin((wake-t)*1.96);h.rotation.x=-.46*f;cat.eyeGroup.scale.y=.12;
      cat.paws[0].rotation.x=cat.paws[1].rotation.x=-1.27*f;
    }else if(!moving&&idle<5){
      const animal=[animals.bird,animals.squirrel].find(g=>dist(pos,g.position)<7);
      if(animal){cat.targetRotationY=Math.atan2(animal.position.x-pos.x,animal.position.z-pos.z);h.rotation.x=animal===animals.bird?-.38:.19;}
      else if(sun.weather==='Rain'&&!indoors){cat.eyeGroup.scale.y*=.58;h.rotation.x=.24;v.scale.y*=.87;}
      else if(indoorWall(pos)&&w.owned.includes('walls')){h.rotation.z=.23*Math.sin(t*4);v.position.x=.16*Math.sin(t*4);}
    }
    weather=sun.weather;
  }
  function indoorWall(p){return Math.abs(p.x)>3.42&&Math.abs(p.x)<4.9&&Math.abs(p.z+7)<2.8;}
  return {tick,find,interact,museum,book,camp,get perched(){return action==='roof'||action==='climb';},fish:()=>act('fish'),get busy(){return !!action;},
    get rideHeight(){return elevation[ride]||0;},get speed(){return travel[ride]?.[2]||1;},get snow(){return weather==='Snow';},
    pose:()=>({mount:ride,style,gesture}),stop(){
      if(cat.hatMesh)cat.hatMesh.visible=true;
      stopped=true;clearInterval(countdown);disconnect();dialog.close();body.replaceChildren();button.onclick=social.onclick=null;
    }};
}
