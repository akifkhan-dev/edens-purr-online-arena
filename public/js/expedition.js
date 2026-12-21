import {cinema} from './cinema.js';
import {islandTrails} from './trails.js';
import {phone} from './pawphone.js';
import {rooftops} from './rooftops.js';
import {seasonsInPlay} from './seasons.js';
import {learn as addHabit,traits,freshMind,dominant,forecast} from './immersion-rules.js';
import {crossing} from './crossing.js';
import {wilds} from './wilds.js';
import {mealPosition,stairs,stairHeight,stairLanding,stairPose} from './island-rules.js';
import {tokenModel} from './world-models.js';
import {place,landmarks} from './world-models.js';
import {terrainStep,fitPaws} from './relief.js';
import {detailing,highlands} from './highlands.js';
import {tiled} from './finishes.js';
import {navigation} from './navigation.js';
import {town} from './town.js';
import {afterglow} from './afterglow.js';
import {haven} from './haven.js';
import {arcades,rankPanel} from './explore-rank.js';
import {arches,playroom} from './arcade.js';
import {festival} from './festival.js';
import {willow} from './willow.js';
import {voyages,buildVoyage,buildMarkers} from './voyages.js';

import {doors} from './discovery-rules.js';
import {names,makeCourse,approach,startPoint} from './tunnel-world.js';
import {catActions,poseController,species} from './cat-actions.js';
import {discoveries} from './discoveries.js';
import {STOREY,edgeDistance,HOME_SCALE,WEATHER_MS,regions,regionAt,shelves,dist,cycle,racePath,fish,pose} from './island-rules.js';
import {studio} from './island-art.js';
const el=id=>document.getElementById(id);
const tau=Math.PI*2;
const colors=[0x37886a,0x685f8f,0xd1be50,0x479aa2,0xddeaff,0xba875c];
const gold=0xffc342,cream=0xffebc1,oak=0x794132;
const point=(x,z)=>({x,z});
const at=(p,x,z)=>point(p.x+x,p.z+z);
const circle=(i,n,r)=>[Math.cos(tau*i/n)*r,Math.sin(tau*i/n)*r];
function land(T,r,course=false){
  const root=new T.Group();
  root.position.set(r.x,0,r.z);
  const {disc,box,ball,finish}=studio(T,root);
  const c=colors[r.id];
  const blocks=root.userData.blocks=[];
  const solid=(x,z,radius)=>blocks.push({...at(r,x,z),radius});
  if(course)tiled(T,root,r.id);
  detailing(T,root,r.id);
  for(let i=0;i<21;i++){
    const [x,z]=circle(i,21,29);
    for(const s of [-1,1])ball(i%2?0x769872:0x897a78,x+s*.83,.19,z,.83,.41,.77);
  }
  if(r.id===0){

    for(let i=0;i<38;i++){
      const [x,z]=circle(i*2.398,6.283,10+i*17%19);
      if(Math.abs(x)<6||x>0&&Math.abs(z+8)<4)continue;

      const h=5+i%5;
      if(place(root,['oak-tree','birch-tree','willow-tree','apple-tree','pine-tree'][i%5],x,0,z,h+3,i*1.4)){
        place(root,['toadstool-cluster','fern','tree-stump','giant-fern-cluster'][i%4],x+1,.12,z+1,1+i%3*.32,i);
        continue;
      }
      solid(x,z,1.57);
      disc(0x553c35,x,h/2,z,.73,h,.73);
      for(let j=0;j<5;j++){
        const a=i+j*1.257;
        ball(0x553c35,x+Math.sin(a),.11,z+Math.cos(a),.22,.29,1.26,0,a);
      }
      for(let k=0;k<3;k++)ball([0x19634f,0x308968,0x75b255][k],x+Math.cos(k*2)*1.26,h+k,z+Math.sin(k*2),3.1,2.55,3);
      for(let k=0;k<5;k++)ball(0x147557,x+Math.sin(k)*2,h-1.8,z+Math.cos(k)*2,.24,1.64,.27);
      for(let b=0;b<5;b++){
        const u=x+Math.sin(b*1.257)*2.2,v=z+Math.cos(b*1.257)*2.2;
        ball(b%2?0x78b84b:0x429762,u,h+1+Math.sin(b*3),v,1.62,1.58,1.63);
        ball(i%2?0xf4894e:gold,u,h-.5,v,.26,.34,.27);
      }
      ball(gold,x+1,1,z,.18,.18,.18);
    }
  }else if(r.id===1){
    place(root,'hard-hat',-13.5,.09,7,1.26);
    for(let i=0;i<27;i++){
      const [x,z]=circle(i,27,23);
      if(z<5)solid(x,z,4.8);
      if(z<5)ball(0x443b65,x,1,z,5,7+i%7,5);
      if(place(root,'crystal-cluster',x*.81,.07,z*.81,2+i%5,i))continue;
      for(let k=0;k<3;k++){
        const h=1.4+((i+k)%4);
        box([0x56dbec,0x9966fc,0xf68ccc][k],x*.81+k-1,h/2,z*.81,.83,h,.8,(k-1)*.33,.64);
        ball(cream,x*.81+k-1,h,z*.81,.21,.28,.21);
      }
    }
    for(const x of [-11,11])solid(x,-5,2.4);
    for(let i=0;i<6;i++)ball(0x544b7f,0,9,-5-i*3,13,2.8,4);
    for(let i=0;i<15;i++)ball(0x443b65,Math.cos(i*Math.PI/14)*11,Math.sin(i*Math.PI/14)*9,-5,2.4,2.3,3);
  }else if(r.id===2){
    for(let i=0;i<3;i++)disc([0xf8df9c,0x67cdc7,0x348eac][i],-16,.055+i*.012,-3,8-i,.02,9-i);
    for(let i=0;i<152;i++){
      const x=26*Math.cos(i*2.4)*Math.sqrt((i+1)/152),z=26*Math.sin(i*2.4)*Math.sqrt((i+1)/152);
      if(Math.hypot(x+16,z+3)<9||Math.abs(x)<3||Math.abs(z)<2)continue;
      const h=1.3+(i%5)*.26;
      if(place(root,'sunflower',x,.08,z,h+.55,Math.PI*.5+.36*Math.sin(i)))continue;
      disc(0x547637,x,h/2,z,.073,h,.073);
      ball(0x728926,x+.22,h*.47,z,.43,.13,.13,.45);
      for(let j=0;j<9;j++){
        const [u,v]=circle(j,9,.48);
        ball(j%2?gold:0xffdd47,x+u,h+v,z,.29,.14,.1,tau*j/9);
      }
      ball(0x863f1d,x,h,z+.03,.365,.365,.14);
    }
    for(let j=0;j<3;j++){
      const x=17+j*1.87;
      blocks.push({...at(r,x,-14),radius:1.84,height:2.26});
      disc(0xd99131,x,1.13,-14,1,2.26,1);
      for(const y of [.4,1.74])disc(cream,x,y,-14,1.02,.12,1.02);
    }
  }else if(r.id===3){
    for(let i=0;i<4;i++)disc([0x9adcd5,0x48bdc4,0x327dae,0x365689][i],0,.047+i*.009,-4,23-i*2,.018,21-i*2);
    place(root,'fish-crate-catch',-3.5,.13,9,1.2);
    place(root,'fishing-rod',-3.4,1.29,9,[1.6,4,1.6]);
    for(const x of [-2,2])(root.userData.barriers??=[]).push([x,15,.36,16,.15,1.06]);
    for(let j=0;j<18;j++){
      box(j%2?oak:0xb77248,0,.129,23-j,4,.19,.96);
      if(j%4===0)for(const side of [-2,2])disc(oak,side,.55,23-j,.22,1.1,.22);
    }
    for(let i=0;i<51;i++){
      const [x,z]=circle(i,51,13+(i*11%7));
      if(Math.abs(x)<4)continue;
      disc(0x399566,x,.11,z-4,1.1,.07,.85);
      if(i%2===0)for(let j=0;j<6;j++)ball(0xff8bba,x+Math.sin(j)*.36,.32,z-4+Math.cos(j)*.36,.28,.27,.26);
    }
  }else if(r.id===4){
    for(let i=0;i<18;i++){
      const [x,z]=circle(i,18,24);
      if(z>0&&Math.abs(x)<16)continue;
      solid(x,z,6);
      const h=9+i*11%13;
      for(let n=0;n<6;n++)ball(n>=4?0xf7ffff:0x819aba,x,h*n/6,z,7-n,h/4,7-n);
    }
    if(course)for(const [i,p] of shelves.entries()){
      disc(0x4887b9,p.x,p.y/2,p.z-r.z,3,p.y,3);
      disc(0xe2ffff,p.x,p.y-.09,p.z-r.z,3.15,.2,3.15);
      for(let n=0;n<=i;n++)disc(0x638bd3,p.x+n*.59-i*.295,p.y+.02,p.z-r.z,.2,.04,.2);
    }
  }else{
    for(let i=0;i<16;i++){
      const [x,z]=circle(i,16,24);
      if(Math.abs(x)<6)continue;

      const h=4+(i%3)*2;
      if(place(root,'broken-column-stump',x,.06,z,[6,h,4],i))continue;
      solid(x,z,1.84);
      disc(0xca9a65,x,h/2,z,1,h,1);
      for(const y of [.36,h])box(cream,x,y,z,2.7,.69,2.7);
      if(i%3===0)box(0x779855,x,h+.38,z,2.8,.23,2.8);
    }
    for(const [i,color] of [0xff4276,0xffb622,0x4097ed].entries()){
      disc(cream,i*6-6,.09,9,1.8,.12,1.8);
      disc(color,i*6-6,.18,9,1.55,.1,1.55);
    }
    for(let i=0;i<5;i++)box(0xe1b881,0,i*.68,0,14-i*2,.74,14-i*2);
    for(let k=0;k<3;k++)ball(0x2a9788,0,4+k,0,1.8-k*.53,.71,1.8-k*.53);
  }
  finish();
  if(r.id===1)for(const mesh of root.children){
    const m=mesh.material;if(!m?.color)continue;
    if(m.color.b>m.color.r*1.4||m.color.r>.45){m.emissive.copy(m.color);m.emissiveIntensity=.75;}
  }
  landmarks(T,root,r.id,course);
  return root;
}

import {mountMaineCoon} from './maine-coon.js';
import {kitten,animateCast} from './creatures.js';
export function expedition({quality,dirLight,limit,T,poseSnapshot,catTypes,scene,renderer,camera,cat,explore,warp,restView,mealView,dispose,light,sky,socket,announce,clear,audio,low,outcome,view}){
  const world=new T.Group(),props=regions.map(r=>land(T,r));
  const hills=highlands(T,world,cat,explore,low);
  world.add(...props);scene.add(world);
  const actors=new T.Group();
  world.add(actors);
  let course=null;
  const w=()=>explore.state,now=()=>Date.now();
  const atlas=el('atlas'),panel=el('trip'),action=el('trip-action'),hint=el('trip-hint'),cancel=el('trip-cancel');
  const mesh=(geo,color,opacity=1)=>new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:T.DoubleSide}));
  const target=mesh(new T.TorusGeometry(2.22,.135,7,36),0xffcf41);
  const chest=new T.Group(),kit=studio(T,chest);
  if(!place(chest,'treasure-chest',0,0,0,[3.4,2.5,2.2])){
  kit.box(oak,0,.7,0,2.4,1.25,1.45);
  kit.box(gold,0,1.39,0,2.51,.22,1.52);
  for(const x of [-.89,.89])kit.box(gold,x,.75,0,.19,1.43,1.53);
  kit.box(cream,0,.96,.83,.44,.59,.14);kit.finish();
  }
  const truffle=tokenModel(T,world,'forest-mushroom',0,0,0,1.55,0xffad28)||mesh(new T.DodecahedronGeometry(.68),0xffb151);
  truffle.position.set(-63,1.15,-55);
  world.add(truffle);

  let seal=0,grown=false;
  const prize=tokenModel(T,world,'energy-crystal',0,0,0,2.12,0xfb8cf7)||mesh(new T.OctahedronGeometry(.8),0xfb8cf7);
  const float=mesh(new T.SphereGeometry(.47,12,9),0xff5260);
  const kittens=[0xff9547,0xfad4a1,0xb79cdb].map(c=>kitten(T,c));

  const drops=new Float32Array((low?125:380)*3);
  const buffer=new T.BufferGeometry();
  buffer.setAttribute('position',new T.BufferAttribute(drops,3));
  const particles=new T.Points(buffer,new T.PointsMaterial({size:3,sizeAttenuation:false,color:0xffffff,depthWrite:false}));
  const rainbow=new T.Group();
  for(const [i,color] of [0xff6383,0xffa257,0xffe984,0x6ae4bf,0x72bcff,0xc4a2ff].entries()){
    rainbow.add(mesh(new T.RingGeometry(29+i,30+i,54,1,0,Math.PI),color,.58));
  }
  const footprints=Array.from({length:22},()=>{
    const g=new T.Group(),{ball,finish}=studio(T,g);
    ball(0x966553,0,0,0,.18,.012,.16);
    for(let i=-1;i<=1;i++)ball(0x966553,.13*i,0,.215-.04*Math.abs(i),.066,.016,.071);
    finish();g.visible=false;return g;
  });
  world.add(prize,particles,rainbow,...footprints);
  actors.add(target,float,chest,...kittens);
  const peers=new Map();
  let play,area,t=0,sun,prevSky,stamp=0,foot=0,poseTime=0,idle=0,up=false,floor=0,climb,rest,act,extra,bonus,net;
  const pos=cat.position;
  // Save a safe dismount point instead of placing the next session in a cushion.
  if(has('loft')&&[5,STOREY].includes(w().player?.surface)&&Math.abs(pos.x)<5.32*HOME_SCALE&&Math.abs(pos.z+7)<6.23*HOME_SCALE){
    up=true;floor=cat.surface=pos.y=STOREY;cat.root.position.copy(pos);
  }
  // A save from before the staircase may be inside its new footprint.
  function clearStairwell(){
    if(climb||!has('loft')||Math.abs(pos.x-stairs.x)>=stairs.width/2+.83||Math.abs(pos.z+7)>=stairs.run/2+.83)return;
    const landing=stairLanding(up);
    pos.set(landing.x,landing.surface,landing.z);cat.root.position.copy(pos);
  }
  clearStairwell();
  const actions=catActions(T,actors,cat,audio),poses=poseController(cat);
  const secrets=discoveries({T,world,actions,explore,pos,show,enter,clear,kitten,announce,audio});
  const back=el('back-island'),info=el('course-title');
  function transition(duration=650){
    const veil=el('tunnel-veil');
    veil.getAnimations().forEach(a=>a.cancel());
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    veil.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(3)'}],
      {duration,easing:'ease-out'});
  }
  const fair=festival({T,cat,world,actors,peers,explore,socket,renderer,scene,camera,show,enter,leave,current:()=>course,clear,announce,dispose});
  const mind=w().mind??=freshMind(),trained=traits.map(()=>-100);
  let impulse=18,lastArea=-1;
  function learn(i){
    if(!explore.state||t-trained[i]<2)return;
    const old=[...mind.scores],prior=dominant(mind);
    addHabit(mind,i);
    if(!explore.commit()){mind.scores=old;return;}
    trained[i]=t;
    const next=dominant(mind);
    if(next!==prior&&next!==-1)announce('New habit · '+traits[next]+' · PawPhone');
  }
  const village=willow({learn,fair,T,world,actors,cat,explore,enter,leave,current:()=>course,clear,show,kitten,socket,announce,renderer,camera,scene,up:()=>up,
    soak:()=>{
      pos.set(-10*HOME_SCALE,0,-7);cat.velocity.set(0,0,0);
      rest={id:'pool',start:t,end:t+60,yaw:0,label:'Soak'};
    },
    travel:r=>jump(approach(doors.find(d=>d.region===r.id)))});
  const markers=buildMarkers(T,world);
  const arcadeGates=arches(T,world);
  const rank=rankPanel(w(),announce);
  const skills=haven({T,cat,world,explore,level:()=>rank.level,socket,sendPose,clear,enter,jump,announce,show,companion:village.companion,current:()=>course});
  const extras=afterglow({T,world,actions,cat,explore,enter,jump,current:()=>course,announce,show,kitten,clear,audio,low,socket,peers,village,scene,renderer,camera,outcome});
  const borough=town({quality,openFamily:()=>wild.openFamily(),T,dispose,audio,renderer,scene,camera,cat,world,actors,kitten,explore,current:()=>course,enter,leave,socket,clear,show,announce,low,lens:extras.lens});
  const nav=navigation({T,world,cat,explore,kitten,audio,show,jump,clear,announce,low,peers,socket,current:()=>course,fair,borough,lens:extras.lens});
  const wild=wilds({learn,T,cat,world,renderer,explore,show,announce,clear,actions,enter,leave,dispose,audio,outcome,voyages,
    current:()=>course,pose:poseSnapshot,busy:()=>!!(climb||rest||wild.instincts.crossing||fair.busy||actions.busy)});
  const instinct=wild.instincts;
  const trips=crossing({T,cat,explore,enter,leave,show,clear,announce,socket,audio,outcome,pose:poseSnapshot,current:()=>course,
    blocked:()=>!!(climb||rest||instinct.crossing||fair.busy||actions.busy||fair.rideHeight)});
  const blocked=()=>!!(climb||rest||instinct.crossing||fair.busy||actions.busy||fair.rideHeight);
  const tools={T,cat,world,explore,show,announce,clear,audio,learn,low,outcome,current:()=>course,blocked,skills,borough,trips,socket,lens:extras.lens};
  const seasons=seasonsInPlay(tools);
  const park=el('park-open').onclick=()=>{
    if(blocked()||course)return announce('Finish your current activity first.');
    enter(null,rooftops({...tools,origin:poseSnapshot()}));
  };
  const trails=islandTrails({...tools,enter,leave,pose:poseSnapshot,jump,peers,sky:()=>sun,sheltered:()=>has("roof")&&Math.abs(pos.x)<10&&Math.abs(pos.z+7)<7,renderer,camera,scene});
  const film=cinema({...tools,quality,dirLight,limit,camera,renderer,scene});
  const device=phone({...tools,park,apps:trails.apps,renderer});
  el('wander').addEventListener('explore-save',rank.refresh);
  el('arcade-duel').onclick=()=>course?.duel?.();
  const rewards=[11,31,76,100].map((level,i)=>{
    const g=new T.Group(),k=studio(T,g);
    if(i===0){
      k.disc(oak,-7,2,-3,.12,4,.12);k.box(0x3d9e94,-6,3.35,-3,2,.99,.14);k.ball(gold,-7,4,-3,.26,.26,.26);
    }else if(i===1){
      if(!place(g,'hanging-lantern-cluster',0,3.5,-3.46,[4.2,1.67,1.7]))for(let n=-5;n<=5;n++)k.ball(n%2?gold:0x54c8b0,n,4.33+.014*n*n,-3.46,.25,.24,.25);
    }else if(i===2){
      for(let n=0;n<=16;n++)k.box(n%2?gold:0x6556c2,4*Math.cos(n*Math.PI/16),5*Math.sin(n*Math.PI/16),3,1.11,1.05,.64,n*Math.PI/16);
    }else for(let n=0;n<7;n++)tokenModel(T,g,'star-pickup',2.4*Math.cos(n*.898),3.7+.5*Math.sin(n*2),2.4*Math.sin(n*.898),.52,gold);
    k.finish();(i===3?actors:world).add(g);return {g,level};
  });
  function arcadeEntry(){
    const d=arcades.find(d=>dist(pos,d)<6);
    if(!d)return false;
    if(dist(pos,d)<2.18){
      enter(null,playroom(T,d,{cat,kitten,peers,show,explore,socket,announce,audio,outcome}));
    }else show(d.name+' · Walk through the arch');
    return true;
  }
  function travel(v){
    if(course)return;
    const state=w();
    state.voyages??=[0,0,0,0,0];
    const progress=()=>state.voyages[v.index];
    function advance(){
      const old=progress();
      if(old>=4)return false;
      state.voyages[v.index]++;
      if(!explore.commit(old===3?150:0)){
        state.voyages[v.index]=old;announce('Check save storage');return false;
      }
      audio.playCollect(3);
      if(old===3)announce(v.name+' · +150 house pts');
      return true;
    }
    if(!progress()&&!advance())return;
    enter(null,buildVoyage(T,v,progress,advance,cat,show,announce));
  }
  function enter(door,trip){
    if(course)return;
    poses.release();reset();clear();up=false;floor=cat.surface=0;
    course=trip||makeCourse(T,door,land);
    if(course.shared)clearPeers();
    if(course.r.id===16)course.music=nav.club.music;

    course.scene.add(cat.root,actors);
    for(const p of peers.values())p.model.visible=false;
    const r=course.r;
    warp({heading:Math.PI,yaw:0,pitch:.4,...(trip?.spawn||startPoint(r))});
    explore.save();
    cat.root.position.copy(pos);
    document.body.classList.add('in-course');
    el('take-drop').hidden=true;
    view(r.id);
    back.textContent=course.private?(course.dream?'Wake up':'Go back'):'Back to island';
    info.textContent=trip?r.name:names[r.id]+' · '+r.game;
    el('course-help').textContent=r.hint;
    transition();poseTime=0;
  }
  function leave(stopping=false){
    if(!course)return;
    reset();clear();
    if(course.shared)clearPeers();
    scene.add(cat.root);world.add(actors);
    for(const p of peers.values())p.model.visible=false;
    if(course.r.id===13)village.disconnect();
    view(null);course.release?.();course.stop?.();el('arcade-duel').hidden=true;
    const pose=course.returnPose;
    dispose(course.scene);course=null;
    document.body.classList.remove('in-course');
    if(!stopping){
      warp(pose);
      up=pose.surface===STOREY&&has('loft');
      if(up)pos.y=cat.surface=STOREY;
      floor=cat.surface;cat.root.position.copy(pos);
      transition();poseTime=0;
    }
  }
  back.onclick=()=>leave();
  function placeTimer(){
    const stick=el('joystick-zone').getBoundingClientRect();
    panel.style.setProperty('--stick-top',stick.top+'px');
    panel.style.setProperty('--stick-inset',Math.min(stick.left,innerWidth-stick.right)+'px');
  }
  const resize=new ResizeObserver(placeTimer);
  resize.observe(el('joystick-zone'));
  window.addEventListener('resize',placeTimer);
  function reset(){
    if(play?.online)net?.emit('race:leave');
    instinct.cancel();climb=null;actions.clear();hint.textContent='';rest=null;idle=0;play=null;act=null;panel.hidden=true;
    for(const g of [target,float,chest,...kittens])g.visible=false;
  }
  reset();
  function clearPeers(){
    for(const {model} of peers.values()){actors.remove(model);dispose(model);}
    peers.clear();
  }
  function peer(data){
    // Regional traffic should never fill the 16 visible slots in a crew or shop.
    if(course?.shared?data.course!==course.r.id||data.outing!==course.outing:data.course>=48)return;
    let p=peers.get(data.id);
    const coat=Object.hasOwn(catTypes,data.coat)?data.coat:'smokey';
    if(p&&p.coat!==coat){
      actors.remove(p.model);dispose(p.model);peers.delete(data.id);p=null;
    }
    if(!p){
      if(peers.size>=16)return;
      const cfg=catTypes[coat],visitor={visualGroup:new T.Group(),breedKey:coat};
      let model,walk;
      if(mountMaineCoon(T,visitor,cfg,[cfg.bodyColor,cfg.bellyColor,cfg.patchColor1,cfg.patchColor2],null)){
        // Keep mount, gesture and nameplate transforms independent of coat size.
        model=new T.Group();
        const body=new T.Group();body.userData.visitor=true;model.add(body);
        body.add(visitor.visualGroup);visitor.visualGroup.scale.setScalar(cfg.visualScale/1.35);
        let phase=0;
        walk=(t,d)=>{
          phase+=Math.min(d,1)*2.8;
          visitor.paws.forEach((paw,i)=>{
            paw.rotation.x=Math.min(.38,d*6)*Math.sin(phase+(i===1||i===2?Math.PI:0));
          });
          visitor.tailMesh.morphTargetInfluences[1]=.7*Math.sin(t*1.8);
        };
      }else model=kitten(T,cfg.bodyColor);
      model.scale.setScalar(1.35);
      actors.add(model);p={model,walk,visitor:walk?visitor:null};peers.set(data.id,p);
      model.position.set(data.x,data.y,data.z);
    }
    Object.assign(p,data,{coat,seen:now()});
  }
  function raceState(info){
    if(!play?.online)return;
    play.start=info.start-info.now+now();play.count=info.count;
    if(info.count>1)play.contested=true;
    if(info.winner){
      const won=info.winner===net.id;
      finish(!won?'Another cat won this race':play.contested?'First across the line!':'Time trial complete',won?(play.contested?90:75):0);
    }
  }
  const gate=i=>{if(play?.online)play.i=i;};
  const error=msg=>{if(play?.online)finish(msg,0);};
  function detach(){
    net?.off('field:peer',peer);net?.off('race:state',raceState);net?.off('race:gate',gate);net?.off('race:error',error);
  }
  function connect(){
    const current=socket();
    if(net===current)return;
    detach();net=current;
    net?.on('field:peer',peer);net?.on('race:state',raceState);net?.on('race:gate',gate);net?.on('race:error',error);
  }
  function finish(name,amount){
    if(amount&&!play)return;
    const old=amount?{wins:w().wins,bestTimes:{...w().bestTimes},cooldowns:{...w().cooldowns}}:null;
    if(amount&&play){
      const id=play.id;
      w().wins=(w().wins||0)+1;
      if(id!==2&&id!==3)fair.find(id===1?2:3);
      w().bestTimes??={};
      const seconds=Math.max(1,Math.ceil((now()-play.start)/1000));
      w().bestTimes[id]=Math.min(w().bestTimes[id]||Infinity,seconds);
      w().cooldowns??={};w().cooldowns[id]=now()+45000;
    }
    if(amount&&play?.id===2)skills.bonus(6);
    if(amount&&play?.id===3)skills.bonus(5);
    if(amount)learn(play.id===3?6:play.id===1?3:0);
    if(amount)skills.feel('Proud','★');
    reset();
    if(amount&&!explore.commit(amount)){
      Object.assign(w(),old);
      return announce('Check save storage');
    }
    outcome(!!amount,amount?name+' · +'+amount+' pts':name);
  }
  function jump(p){
    reset();up=false;idle=0;floor=0;rest=null;clear();
    warp(p);transition(340);
  }
  function begin(r){
    if(!course||course.r!==r||play||now()<w().cooldowns?.[r.id])return;
    const id=r.id;
    play={id,start:now(),i:0,limit:[78,58,60,16,55,60][id]};
    if(id===0){
      const phase=Math.random()*tau;
      kittens.forEach((k,i)=>{
        const a=phase+i*tau/3;
        k.position.set(r.x+Math.sin(a)*17,.07,r.z+Math.cos(a)*17);k.visible=true;
      });
    }
    if(id===1)play.spot=at(r,Math.random()*14-7,Math.random()*15-7);
    if(id===3){play.bite=now()+2300+Math.random()*3700;float.visible=true;float.position.set(r.x,.55,r.z+2);}
    if(id===5){
      play.online=!!net?.connected;
      play.start=now()+(play.online?10000:3000);
      if(play.online)net.emit('race:join',{x:pos.x,z:pos.z,y:pos.y,angle:cat.rotationY});
    }
    announce(r.hint);
  }
  let lastHeading=0,poseSent=0;
  function sendPose(){
    if(course?.private)return;
    net?.volatile.emit('field:pose',{x:pos.x,z:pos.z,y:pos.y,angle:cat.rotationY,course:course?.r.id??-1,...fair.pose(),dance:nav.club.playing});
  }
  let shown=false;
  function show(text,label,fn,stop=false){
    shown=true;
    if(panel.hidden)panel.hidden=false;
    if(hint.textContent!==text)hint.textContent=text;
    action.hidden=!label;cancel.hidden=!stop;act=fn;
    if(label&&action.textContent!==label)action.textContent=label;
  }
  action.onclick=()=>{if(!atlas.open&&!action.hidden&&act){const fn=act;act=null;fn();}};
  cancel.onclick=()=>{if(rest?.entry){pos.x=rest.entry.x;pos.z=rest.entry.z;}reset();};
  function destination(p,y=.35){
    target.visible=true;target.position.set(p.x,y,p.z);
    target.rotation.set(Math.PI/2,0,0);
    return Math.round(dist(pos,p))+' m';
  }
  function game(r){
    const g=play,elapsed=(now()-g.start)/1000,left=Math.ceil(g.limit-elapsed);
    if(left<=0)return finish('Time up',0);
    const title=r.game+' · '+left+'s · ';
    if(g.id===0){
      const close=kittens.find(k=>k.visible&&dist(k.position,pos)<3.2);
      const nearest=Math.min(...kittens.filter(k=>k.visible).map(k=>dist(k.position,pos)));
      show(title+g.i+'/3 found · '+(nearest<7?'Purring nearby':Math.ceil(nearest)+' m'),close?'Greet kitten':'',()=>{
        if(!close?.visible)return;
        close.visible=false;audio.playCollect(++g.i);
        if(g.i===3)finish('All kittens home',85);
      },true);
    }
    if(g.id===1){
      const d=dist(g.spot,pos);
      chest.position.set(g.spot.x,.06,g.spot.z);
      chest.visible=d<(village.companion()===1?12:3);
      if(actions.busy)return show('Digging…','',null,true);
      show(title+g.i+'/2 · '+(d<2?'Right here!':d<5?'Hot':d<10?'Warm':'Cold')+' · '+Math.ceil(d)+' m','Dig',()=>{
        if(dist(pos,g.spot)<2){
          if(++g.i===2)finish('Twin amethysts',75);
          else{g.spot=at(r,g.spot.x>r.x?-6:6,Math.random()*12-6);audio.playCollect(2);}
        }
        else{g.start-=2000;announce('Empty spot · −2s');}
        actions.scoop(t);
      },true);
    }
    if(g.id===2){
      const {closest,range}=actions.chase(g,r,t);
      const close=range<3.25;
      show(title+g.i+'/3 · '+closest.name+' · '+Math.ceil(range)+' m',close?'Catch':'',()=>{
        if(!close||g.caught.has(closest.name))return;
        g.caught.add(closest.name);closest.visible=false;
        const index=species.findIndex(a=>a[0]===closest.name);
        fair.find(1,index>=0&&!(w().life.wings&(1<<index))?50+index:undefined);
        if(index>=0&&!(w().life.wings&(1<<index))){
          w().life.wings|=1<<index;explore.commit(0,true);
        }
        audio.playCollect(++g.i);
        if(g.i===3)finish('Butterfly champion',70);
      },true);
    }
    if(g.id===3){
      const delta=now()-g.bite;
      if(delta>1250+1000*w().life.bait||dist(pos,at(r,0,10))>6)return finish('The fish escaped',0);
      float.position.y=delta>=0?.09:.7+.15*Math.sin(t*5);
      actions.cast(g,r,float);
      if(delta>=0&&!g.sound){audio.playCollect(3);g.sound=true;}
      show(delta>=0?'A bite! Reel now!':delta> -650?'Ripples… wait!':'Watch the float…','Reel in',()=>{
        if(now()<g.bite||now()>g.bite+1250+1000*w().life.bait)return finish('The fish escaped',0);
        const caught=fish(Math.random(),sun.night);
        const speciesId=['Silver minnow','Rare sunfin','Moon koi'].indexOf(caught[0]);
        fair.find(0,(w().life.fish&(1<<speciesId))?undefined:speciesId);
        fair.fish();w().life.fish|=1<<speciesId;
        finish(...caught);
        explore.commit(0,true);
        actions.reel(t,float,caught[0]);
      },true);
    }
    if(g.id===4){
      const step=shelves[g.i];
      show(title+'Hop to '+(g.i+1)+'/5 · '+destination(step,step.y+.15),'',null,true);
      if(dist(pos,step)<2.72&&Math.abs(pos.y-step.y)<.12&&cat.velocity.y<=0){
        audio.playCollect(++g.i);if(g.i===5)finish('Summit reached',105);
      }
    }
    if(g.id===5){
      if(g.online&&!net.connected)return finish('Disconnected · Rejoin the race',0);
      const next=racePath[g.i];
      if(!next)return;
      const d=destination(next);
      if(elapsed<0)return show('Start in '+Math.ceil(-elapsed)+'s · '+(g.count||1)+' racers · Stay in the ring','',null,true);
      show(title+'Ring '+(g.i+1)+'/7 · '+d,'',null,true);
      if(!g.online&&dist(pos,next)<3.05){audio.playCollect(2);if(++g.i===7)finish('Time trial complete',75);}
    }
  }
  function climate(dt){
    const ms=explore.serverTime;
    const next=forecast(ms);
    if(sun)Object.assign(sun,next);else sun=next;
    if(w().sky==='night'||(!w().sky&&w().dusk)){sun.night=true;sun.phase='Night';}
    if(w().sky==='day'){sun.night=false;sun.phase='Day';}
    const key=sun.phase+sun.description;
    if(prevSky!==key){
      prevSky=key;light(sun.night);sky(sun);
    }
    const label=(area?.name||'Cottage Green')+' · '+sun.phase+' · '+sun.description;
    if(el('atlas-open').textContent!==label)el('atlas-open').textContent=label;
    rainbow.visible=sun.weather==='Rainbow';
    rainbow.position.set(pos.x,1,pos.z-66);
    const kind=sun.weather;
    const rain=kind==='Rain',snow=kind==='Snow',leaves=kind==='Breeze';
    const indoors=has('roof')&&Math.abs(pos.x)<5*HOME_SCALE&&Math.abs(pos.z+7)<3.24*HOME_SCALE;
    if(!course)seasons.tick(t,dt,sun,indoors);
    particles.visible=!course&&!indoors&&(rain||snow||leaves);
    if(particles.visible){
      particles.material.color.setHex(rain?0x85cbff:snow?0xffffff:leaves?0xffad52:0xffed70);
      particles.material.size=rain?2:snow?4:3;
      for(let i=0;i<drops.length;i+=3){
        drops[i]=pos.x+((i*11.73+t*(leaves?4:.6))%43)-21;
        drops[i+1]=rain||snow||leaves?20-((i*1.62+t*(rain?21:snow?2:1.7))%20):2+Math.sin(i+t*2);
        drops[i+2]=pos.z+(i*13.51%44)-22+Math.sin(i+t);
      }
      buffer.attributes.position.needsUpdate=true;particles.frustumCulled=false;
    }
    const keyId=Math.floor(ms/WEATHER_MS);
    if(keyId!==stamp){
      stamp=keyId;
      const index=keyId%6;
      bonus={...at(regions[index],9,7),key:keyId};
    }
    prize.visible=w().weatherClaim!==keyId&&(kind!=='Clear'||sun.night);
    prize.position.set(bonus.x,2+.45*Math.sin(t*2),bonus.z);prize.rotation.y=t;
    const tint=rain?0x3cbcff:snow?0xb8faff:0xffba53;
    if(prize.material)prize.material.color.setHex(tint);
    else for(const part of prize.children[0].children)part.material.emissive.setHex(tint);
  }
  function has(id){return w().owned.includes(id)&&!w().hidden.includes(id);}
  const guide=el('region-list');
  function open(){
    clear();guide.replaceChildren();
    const walks=el('walks');walks.replaceChildren();
    for(const [name,x,z,heading=Math.PI] of [['Summit trail',-57,-92],['Sky bridge',48,-103,Math.PI/2],['Ravine',61,-95],['Lake falls',75,34],['Stepping rocks',111,84]]){
      const b=document.createElement('button');b.className='club-action';b.textContent=name;
      b.onclick=()=>{atlas.close();jump({x,z,heading,yaw:Math.PI-heading,pitch:.32});};walks.append(b);
    }
    for(const r of regions){
      const entry=document.createElement('button');
      const door=doors.find(d=>d.region===r.id);
      entry.style.setProperty('--region','#'+colors[r.id].toString(16).padStart(6,'0'));
      entry.innerHTML='<b>'+r.name+'</b><strong>'+names[r.id]+' tunnel</strong><small>Travel to the entrance</small>';
      entry.onclick=()=>{
        atlas.close();jump(approach(door));
      };
      guide.append(entry);
    }
    const listGames=el('arcade-list');listGames.replaceChildren();
    for(const d of arcades){
      const b=document.createElement('button'),best=w().arcade?.[d.i];
      b.style.setProperty('--region','#'+d.color.toString(16).padStart(6,'0'));
      b.innerHTML='<b>'+d.name+'</b><strong>'+d.world+'</strong><small>'+(best?'Best '+best.best+'s · '+best.wins+' won':'Travel to entrance')+'</small>';
      b.onclick=()=>{atlas.close();jump(approach(d));};listGames.append(b);
    }
    el('weather-note').textContent=prize.visible?crystalName()+' glows in '+regions[bonus.key%6].name+'. Look east of the camp path.':'A new weather crystal may appear when the sky changes.';
    const list=el('voyages');list.replaceChildren();
    for(const v of voyages){
      const n=w().voyages?.[v.index]||0;
      const item=document.createElement(n?'button':'p');
      item.textContent=n?v.name+' · '+(n===4?'Complete':(n-1)+'/3')+' · Visit':'?  '+v.clue;
      if(n)item.onclick=()=>{atlas.close();travel(v);};
      list.append(item);
    }
    atlas.showModal();
  }
  el('atlas-open').onclick=open;
  el('go-home').addEventListener('click',reset);
  const crystalName=()=>({Rain:'Raindrop sapphire',Mist:'Mist pearl',Snow:'Frost shard',Breeze:'Leaf amber',Rainbow:'Prism stone',Clear:'Firefly opal'})[sun.weather];
  function interact(){
    if(truffle.visible&&dist(pos,truffle.position)<2.6){
      show('Golden mushroom','Gather',()=>{
        if(w().truffle)return;
        w().truffle=true;
        if(explore.commit(95))announce('Golden mushroom · +95 house pts');
      });return true;
    }
    if(area?.id===5&&!w().ruinsSolved){
      const i=[-6,0,6].findIndex(x=>dist(pos,at(area,x,9))<2.2);
      if(i!==-1){
        show('Sea, rose, sun · '+seal+'/3','Press '+['rose','gold','blue'][i],()=>{
          if(w().ruinsSolved)return;
          seal=[2,0,1][seal]===i?seal+1:0;
          if(!seal)return announce('Seals reset · Begin with the sea');
          audio.playCollect(seal);
          if(seal===3){
            w().ruinsSolved=true;
            if(explore.commit(125))announce('Temple treasure · +125 house pts');
          }
        });return true;
      }
    }
    const home=point(0,-7);
    const plant=point(-5.6*HOME_SCALE,-7-6*HOME_SCALE);
    if(has('seeds')&&dist(pos,plant)<4){
      const crop=w().garden;
      if(!crop){
        show('Garden plot · Grow for two minutes','Plant catnip',()=>plantCrop('Catnip'));
        extra='Plant flowers';
      }else if(crop.ready<=now())show(crop.crop+' ready','Harvest',()=>{
        if(!w().garden)return;
        delete w().garden;fair.find(4);
        if(explore.commit(35,true))announce(crop.crop+' harvested · +35 house pts');
      });
      else show(crop.crop+' · '+Math.ceil((crop.ready-now())/1000)+'s','',null);
      return true;
    }
    if(dist(pos,home)>17)return false;
    const distance=id=>{
      const [x,z,angle]=pose(w(),id);
      return edgeDistance(pos,id,x,z-7,angle)+(id==='mat'?1.07:0);
    };
    for(const id of ['bed','sofa','pole','bowls','mat'].sort((a,b)=>distance(a)-distance(b))){
      if(!has(id))continue;
      const [x,z,angle,f]=pose(w(),id);
      if(f!==Number(up)||distance(id)>1.95||Math.abs(pos.y-floor)>.35)continue;
      if(id==='mat'&&(!has('deck')||Math.abs(pos.x)>10.5||Math.abs(pos.z+7)>6.62||Math.abs(z)>6.62))continue;
      const label={bed:'Nap',sofa:'Curl up',pole:'Scratch',bowls:'Eat',mat:'Loaf'}[id];
      show('At home',label,()=>{
        skills.remember(id);
        if(id==='pole')learn(5);
        const long=['bed','sofa','mat'].includes(id);
        const yaw=angle+(id==='bed'?Math.PI/2:0);
        rest={id,start:t,end:t+(long?63.7:5),yaw,label};
        if(id==='bowls'){
          const meal=mealPosition(w(),pos,cat.breedScale,f,mealView);
          const delta=cat.rotationY-meal.yaw;
          rest.yaw=cat.targetRotationY=meal.yaw;
          rest.entry={x:pos.x,z:pos.z,toX:meal.x,toZ:meal.z,turn:Math.atan2(Math.sin(delta),Math.cos(delta)),duration:.52};
          restView?.(meal.yaw,id,meal.x,f*STOREY,meal.z,meal.view);
        }else if(long){
          const delta=cat.rotationY-yaw;
          rest.entry={x:pos.x,z:pos.z,toX:x,toZ:z-7,turn:Math.atan2(Math.sin(delta),Math.cos(delta)),duration:id==='mat'?.38:.59};
          cat.targetRotationY=yaw;
          restView?.(angle,id,x,f*STOREY,z-7);
        }else cat.targetRotationY=Math.atan2(x-pos.x,z-7-pos.z);
        cat.velocity.set(0,0,0);audio.playCollect(1);
      },false);
      return true;
    }
    return false;
  }
  function plantCrop(crop){
    if(!has('seeds')||w().garden)return;
    w().garden={crop,ready:now()+120000};
    explore.commit(0,true);announce(crop+' planted');
  }
  el('trip-extra').onclick=()=>{if(extra)plantCrop('Flowers');};
  function nearStairs(){
    if(!has('loft')||cat.isPouncing||fair.rideHeight)return false;
    const landing=stairLanding(up);
    return Math.abs(pos.y-landing.surface)<.18&&Math.abs(pos.z-landing.z)<1.24&&
      Math.abs(pos.x-landing.x)<2.65;
  }
  function takeStairs(){
    if(!nearStairs()||climb)return;
    const start=stairLanding(up);
    climb={start:t,from:{x:pos.x,z:pos.z,surface:start.surface,heading:cat.rotationY},
      align:Math.max(.25,dist(pos,start)/5),startPoint:start,end:stairLanding(!up)};
    clear();cat.velocity.set(0,0,0);cat.targetRotationY=up?0:Math.PI;
  }
  function walkStairs(){
    const {start,from,startPoint,end,align}=climb;
    const a=Math.min(1,(t-start)/align),u=Math.min(1,Math.max(0,(t-start-align)/2.6));
    pos.x=from.x+(startPoint.x-from.x)*a;
    pos.z=from.z+(startPoint.z-from.z)*a+(end.z-startPoint.z)*u;
    pos.y=stairHeight(pos.z+7);
    cat.velocity.set(0,0,0);
    // Pitch into the slope gradually as the front and rear paws meet the steps.
    const {pitch,lift}=stairPose(pos.z+7,up,cat.breedScale);
    const v=cat.visualGroup;
    v.rotation.order='YXZ';v.rotation.x=pitch;
    v.position.y+=lift;
    cat.headGroup.rotation.x-=v.rotation.x*.55;
    if(u>=1){up=!up;climb=null;cat.hopCount=0;}
    return pos.y;
  }
  // Use the sofa's seated posture without moving the player or entering
  // a timed furniture interaction. Idle motion never takes control of yaw.
  let sitting=null;
  function life(dt,moving){
    const near=Array.from(peers.values()).find(p=>p.model.visible&&dist(pos,p.model.position)<6);
    idle=moving||play||course?.r.id>=18||pos.y>floor+.35?0:idle+dt;
    if(rest){
      idle=0;
      if(moving||cat.velocity.y>0||rest.end<=t||!has(rest.id)){
        if(rest.entry&&Math.hypot(pos.x-rest.entry.toX,pos.z-rest.entry.toZ)<7){
          pos.x=rest.entry.x;pos.z=rest.entry.z;
        }
        if(t-rest.start>=8&&['bed','mat','sofa'].includes(rest.id))learn(1);
        rest=null;
      }else if(rest.entry){
        const e=rest.entry,a=Math.min(1,(t-rest.start)/e.duration,(rest.end-t)/e.duration),f=a*a*(3-2*a);
        pos.x=e.x+(e.toX-e.x)*f;pos.z=e.z+(e.toZ-e.z)*f;
      }
    }
    let mood=course?.seated?'sit':rest?.id;
    const habit=dominant(mind);
    if(!mood&&idle>3){
      mood=skills.idleMood(idle,near);
      if(!course&&habit>=0&&idle%18<8)mood=['sit','sleep','groom','sit',near?'hello':'groom','scratch','sit'][habit];
      if(!course&&habit>=0&&t>impulse&&!fair.busy&&!actions.busy){
        impulse=t+35;cat.showEmote(['★','Zzz','♡','?','♥','♪','!'][habit]);
        if(habit===4&&near)audio.playBreedMeow(cat.breedKey);
      }
    }
    const h=cat.headGroup,v=cat.visualGroup;
    h.rotation.y=0;
    if(!course&&idle>3&&!rest){
      if(habit===3||habit===6){h.rotation.y=.42*Math.sin(t*(habit===6?2.1:.8));h.rotation.z=habit===3?.18:.02;}
      if(habit===1||habit===2)cat.eyeGroup.scale.y*=habit===1?.16:.72;
      if(habit===0)h.rotation.x=-.19;
      if(habit===5)cat.paws[0].rotation.x-=.65*Math.max(0,Math.sin(t*4));
    }
    if(mood==='hello'&&near){
      h.rotation.x=-.18;
      if(t>(cat.greeted||0)){cat.greeted=t+14;cat.showEmote('♥');}
    }
    if(mood==='stretch'){
      const ease=Math.sin(Math.PI*((idle-3)%42<6?(idle-3)%42/6:((idle-3)%42-10)/5));
      h.rotation.x=.3*ease;v.scale.y*=1-.2*ease;
      for(const p of cat.paws.slice(0,2))p.rotation.x=-1.45*ease;
    }
    if(mood==='scratch'){h.rotation.z=.25;cat.paws[2].rotation.x=-1.75+.37*Math.sin(t*18);}
    if(mood==='groom'||mood==='pole'){
      h.rotation.x=.28+.21*Math.sin(t*9);
      h.rotation.y=mood==='groom'?-.42:0;
      cat.paws[0].rotation.x=-1.35+.33*Math.sin(t*9);
      if(mood==='pole')cat.paws[1].rotation.x=-1.35-.33*Math.sin(t*9);
    }
    if(mood==='pool'){
      v.position.y=1.04;v.scale.y*=.73+.025*Math.sin(t*3);
      cat.eyeGroup.scale.y=.08;
      for(const [i,paw] of cat.paws.entries())paw.rotation.x=.6*Math.sin(3*t+i*Math.PI);
    }
    const seated=(mood==='sit'||mood==='sleep')&&!fair.busy&&!fair.rideHeight&&
      !actions.busy&&Math.abs(pos.y-floor)<.12;
    if(seated){
      sitting??={id:'ground',start:t,yaw:cat.rotationY};
      sitting.yaw=cat.rotationY;
      poses.pose(sitting,t);
    }else sitting=null;
    if(rest&&['mat','bed','sofa','bowls'].includes(mood))poses.pose(rest,t);
    else if(!course&&has('deck')&&Math.abs(pos.x)<5.1*HOME_SCALE&&Math.abs(pos.z+7)<3.22*HOME_SCALE){
      v.position.y+=.115;
      cat.shadowPatch.position.y+=.115;
    }
    if(!course?.guided&&moving&&t>foot&&pos.y<=floor+.15){
      const print=footprints.shift();footprints.push(print);
      print.visible=true;
      const snow=area?.id===4||fair.snow;
      print.userData.until=t+(snow||area?.id===3?7:3.8);
      print.children[0].material.color.setHex(rank.level>=41?0xff7462:rank.level>=6?0x39d4b5:snow?0x84b5dc:area?.id===3?0xad784f:0x855837);
      if(rank.level>=21){
        if(!print.userData.spark){
          const spark=mesh(new T.BoxGeometry(.15,.15,.15),gold);
          spark.position.set(.32,.28,0);spark.rotation.z=.785;print.add(spark);print.userData.spark=spark;
        }
        if(rank.level>=51){print.userData.spark.scale.setScalar(1.8);print.userData.spark.material.color.setHex(0xbd90ff);}
      }
      print.position.set(pos.x+.24*(Math.floor(t*5)%2?1:-1),pos.y+.084,pos.z);
      print.rotation.y=cat.rotationY;foot=t+.2;
    }
    for(const p of footprints)if(p.visible){
      const left=p.userData.until-t;
      p.visible=left>0;p.scale.setScalar(Math.min(1,Math.max(0,left)));
    }
  }
  function tick(dt,moving){
    t+=dt;device.tick();
    connect();
    if(course){
      const r=course.r,d=dist(pos,r);
      if(d>28){
        pos.x=r.x+(pos.x-r.x)*28/d;pos.z=r.z+(pos.z-r.z)*28/d;
      }
    }
    area=course?.r||regionAt(pos);
    if(!course&&area&&area.id!==lastArea){
      lastArea=area.id;
      if([1,4,5].includes(lastArea))learn(0);
    }
    course?.move?.(t,dt);
    for(const {g,level} of rewards)g.visible=rank.level>=level;
    if(rank.level>=100){rewards[3].g.position.copy(pos);rewards[3].g.rotation.y=t;}

    truffle.visible=!w().truffle;truffle.rotation.y=t;
    const ripe=!!w().garden&&w().garden.ready<=now();
    if(ripe&&!grown)explore.commit(0,true);
    grown=ripe;
    if(up&&(Math.abs(pos.x)>5.32*HOME_SCALE||pos.z< -7-3.35*HOME_SCALE||pos.z> -7+(has('balcony')?6.23:3.35)*HOME_SCALE))up=false;
    if(climb||instinct.crossing)moving=true;
    floor=climb?walkStairs():instinct.crossing?instinct.balance(t):up?STOREY:course?course.surface?.(pos)??0:terrainStep(cat);
    if(area?.id===5){
      const d=Math.max(Math.abs(pos.x-area.x),Math.abs(pos.z-area.z));
      if(d<=7)floor=.37+.68*Math.min(4,Math.floor(7-d));
    }
    if(area?.id===4){
      if(!cat.isPouncing&&village.companion()!==4){cat.velocity.x*=1.052;cat.velocity.z*=1.052;}
      if(course)for(const step of shelves)if(dist(pos,step)<3.08&&pos.y>=step.y-.36&&cat.velocity.y<=0)floor=step.y;
    }
    if(pos.y<=floor && cat.velocity.y<=0){
      pos.y=floor;cat.velocity.y=0;
      if(floor)cat.hopCount=0;
    }
    cat.surface=floor;

    cat.root.position.copy(pos);
    for(let i=0;i<props.length;i++)props[i].visible=dist(pos,regions[i])<(low?68:113);
    // Keep an idle heartbeat below the 2.5 s peer timeout. Send turning and movement promptly.
    const activePose=moving||Math.abs(cat.velocity.y)>.1||Math.abs(cat.rotationY-lastHeading)>.01||course;
    if(net?.connected&&(now()>poseTime||activePose&&now()-poseSent>=135)){
      poseSent=now();lastHeading=cat.rotationY;poseTime=poseSent+(activePose?135:420);sendPose();
    }
    for(const [id,p] of peers){
      if(now()-p.seen>2500){actors.remove(p.model);dispose(p.model);peers.delete(id);continue;}
      p.model.visible=(p.course??-1)===(course?.r.id??-1);
      const v=p.model.position;
      p.walk?.(t,.24*Math.hypot(p.x-v.x,p.z-v.z));
      v.x+=(p.x-v.x)*.24;v.y+=(p.y-v.y)*.24;v.z+=(p.z-v.z)*.24;
      p.model.rotation.y=p.angle;
    }
    climate(dt);life(dt,moving);skills.tick(t,dt,moving,sun);village.tick(t,dt,course);fair.tick(t,moving,sun,rest,idle);course?.after?.();actions.effects(t);extras.tick(t,dt,moving,sun,area);borough.tick(t,dt,sun);if(!course)secrets.update(t,dt,sun,false);
    nav.club.tick();nav.legend.tick(t,sun,rest,course?.r.id??-1,idle);
    wild.tick(t,dt,moving,!rest&&!up&&!climb&&!instinct.crossing&&!fair.busy&&!actions.busy&&!fair.rideHeight);
    animateCast(course?.scene||world,t,dt);
    film.tick(t,dt,sun);trails.tick(t,dt,sun,moving);
    if(!course){hills(t,sun);if(!rest&&!up&&!climb)fitPaws(cat);}
    shown=false;act=null;extra=null;
    target.visible=false;
    if(climb||instinct.crossing)panel.hidden=true;
    else if(course?.prompt)course.prompt();
    else if(play){
      game(course.r);
    }else if(actions.busy||fair.busy){
      panel.hidden=true;
    }else if(rest){if(!wild.sleeping(rest,t))show(rest.label+' · '+Math.ceil(rest.end-t)+'s','',null,true);}
    else if(!course&&nearStairs())show('Cottage stairs',up?'Go downstairs':'Go upstairs',takeStairs);
    else if(!course&&trails.prompt()){}
    else if(!course&&seasons.prompt()){}
    else if(!course&&dist(pos,{x:39,z:-67})<2.8)show('Chimney Lane','Parkour',park);
    else if(!course&&wild.interact()){ /* Field interaction owns the prompt. */ }
    else if(!course&&prize.visible&&dist(prize.position,pos)<3){
      show(crystalName(),'Gather',()=>{
        if(w().weatherClaim===stamp)return;
        w().weatherClaim=stamp;
        if(explore.commit(55))announce(crystalName()+' · +55 house pts');
      });
    }
    else if(course){
      const p=startPoint(area);
      const d=destination(p);
      const wait=Math.ceil(((w().cooldowns?.[area.id]||0)-now())/1000);
      const close=dist(pos,p)<4;
      const best=w().bestTimes?.[area.id];
      show((best?'Best '+best+'s':area.game)+' · '+(wait>0?'Restarts in '+wait+'s':close?'Ready':d+' to start'),wait<=0&&close?(area.id===3?'Fish':'Play'):'',()=>begin(area));
    }
    else {
      const v=voyages.find(v=>dist(pos,v)<3.8);
      if(dist(pos,{x:75,z:15})<3)show('Behind the falls','Descend',()=>skills.grotto());
      else if(v)show(v.object,v.action,()=>travel(v));
      else if(!secrets.errand()&&!nav.legend.interact()&&!extras.interact()&&!skills.interact()&&!arcadeEntry()&&!village.interact(t)&&!secrets.interact()&&!fair.interact())interact();
    }
    if(rest&&!panel.classList.contains('rest-timer'))placeTimer();
    panel.classList.toggle('rest-timer',!!rest);
    if(!shown&&!panel.hidden)panel.hidden=true;
    el('trip-extra').hidden=!extra;
  }
  return {tick,drive:input=>course?.drive?.(input),get camera(){return course?.camera||film.view;},get filming(){return film.active;},get riding(){return course?.ride&&course.guided;},clearStairwell,senses:wild.toggle,get guided(){return !!climb||!!instinct.crossing||!!course?.guided;},get climbing(){return !!climb;},get resting(){return !!rest||this.guided;},get restView(){return rest?.entry?rest.id:null;},get restLift(){return rest?.entry?(rest.id==='sofa'?1.57:rest.id==='bed'?.15:-.32):0;},voice:nav.legend.voice,reflect:borough.reflect,skills,lens:extras.lens,get passage(){return !course&&Math.abs(pos.x-75)<3.6&&pos.z>12&&pos.z<29;},get deep(){return course?.r.id===28;},get perched(){return fair.perched;},get rideHeight(){return fair.rideHeight;},get speed(){return fair.speed*skills.speed*instinct.speed*trails.speed();},release(){poses.release();course?.release?.();},get stage(){return course?.scene;},get returnPose(){return climb?.from||instinct.crossing||course?.returnPose;},get savePoint(){return rest?.entry||pos;},
    cutAway(lens){
      if(course)return;
      for(const g of [...secrets.entrances,...markers,...arcadeGates]){
        if(markers.includes(g)||arcadeGates.includes(g))g.visible=dist(pos,g.position)<55;

      }
    },
    get upper(){return up;},get active(){return play;},
    stop(){
      cat.surface=0;el('go-home').removeEventListener('click',reset);
      el('wander').removeEventListener('explore-save',rank.refresh);
      el('arcade-duel').onclick=null;rank.stop();
      leave(true);film.stop();trails.stop();device.stop();el('park-open').onclick=null;trips.stop();wild.stop();nav.stop();borough.stop();extras.stop();skills.stop();fair.stop();village.stop();back.onclick=null;
      resize.disconnect();window.removeEventListener('resize',placeTimer);
      panel.classList.remove('rest-timer');poses.release();secrets.stop();reset();detach();atlas.close();panel.hidden=true;
      cat.headGroup.rotation.y=0;
      world.parent?.remove(world);dispose(world);
    }};
}
