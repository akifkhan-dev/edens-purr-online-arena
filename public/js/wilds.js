import {shortcut} from './preferences.js';
import {dist,pose,sizes,edgeDistance,STOREY} from './island-rules.js';
import {walkHeight} from './relief.js';
import {place,tokenModel} from './world-models.js';
import {buddy,kitten,walkingAnimal} from './creatures.js';
import {formation} from './town-rules.js';
import {dreamWorld,familyVisit} from './reverie.js';
import {instincts} from './instincts.js';
import {freshWild,advance,rescues,nests,dreams,eggPhase,rescueStep,remaining,grown} from './wild-rules.js';
const el=id=>document.getElementById(id);
const colors={egg:0xffb053,rescue:0x67ffd5,home:0xff99cf,secret:0xd4afff};
const owned=(w,id)=>w.owned.includes(id)&&!w.hidden.includes(id);
function homeSpace(w){
  const spots=[];
  if(!owned(w,'deck'))return spots;
  const props=Object.keys(sizes).filter(id=>owned(w,id)&&!['frame','tv'].includes(id)).map(id=>[id,...pose(w,id)]);
  // Pack small cushions on the clear floor, leaving the door and stairs open.
  for(let z=5.55;z>=-5.5;z-=.2)for(let x=5.15;x>-9.5;x-=.2){
    if(Math.abs(x)<2.5&&z>2.6)continue;
    if(spots.some(p=>Math.hypot(p.x-x,p.z+7-z)<1.59))continue;
    if(props.every(([id,u,v,r,f])=>f||edgeDistance({x,z},id,u,v,r)>.75))spots.push({x,z:z-7});
    if(spots.length===5)return spots;
  }
  // A custom layout can fill the whole cottage. Move spare nests onto the porch.
  for(const x of [-4.5,4.5,-6.2,6.2,-7.9])if(spots.length<5)spots.push({x,z:1.45});
  return spots;
}
function scentTrail(T,world){
  // One draw call for all twelve glowing paw prints.
  const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.83,depthWrite:false});
  const marks=new T.InstancedMesh(new T.SphereGeometry(1,7,5),mat,48);
  marks.frustumCulled=false;marks.visible=false;world.add(marks);
  const o=new T.Object3D();
  return (pos,target,t)=>{
    marks.visible=!!target;
    if(!target)return;
    const total=dist(pos,target),a=Math.atan2(target.x-pos.x,target.z-pos.z),s=Math.sin(a),c=Math.cos(a);
    mat.color.setHex(colors[target.kind]);
    let n=0;
    for(let i=0;i<12;i++){
      const d=1.55+i*1.64+(t*1.35%1.64);
      if(d>total)break;
      const side=i%2?.36:-.36;
      for(let j=0;j<4;j++){
        const x=pos.x+s*(d+(j?.27:0))+c*(side+(j?(j-2)*.19:0));
        const z=pos.z+c*(d+(j?.27:0))-s*(side+(j?(j-2)*.19:0));
        o.position.set(x,walkHeight(x,z,pos.y)+.3+.045*Math.sin(t*3+i),z);
        o.scale.set(j?.09:.22,.055,j?.115:.18);o.rotation.y=a;o.updateMatrix();marks.setMatrixAt(n++,o.matrix);
      }
    }
    marks.count=n;marks.instanceMatrix.needsUpdate=true;
  };
}
export function wilds(ctx){
  const {T,cat,world,explore,clear,announce,show,enter,actions,dispose,current,audio}=ctx;
  const w=explore.state,pos=cat.position,now=()=>Math.floor(explore.serverTime);
  let s=w.wild??=freshWild(),sense=false,tracked='',clock=0,targets=[],lastLayout='',spaces=[];
  const ui=el('field-notes'),body=ui.querySelector('section'),meter=el('scent-tip'),toggle=el('cat-senses');
  const instinctsController=instincts(ctx),marks=scentTrail(T,world);
  let timer,notice='',visitor,display,displayId=-1,follower,petId=-1,hatchedAt=-10,nap,offer=-1;
  const home={x:4.65,z:3.8},present={x:-4.75,z:4.4};
  const message=msg=>{notice=msg;announce(msg);};
  function apply(op,i){
    const draft=structuredClone(s),points=advance(draft,op,i,now());
    if(points===null)return false;
    const prior=w.life.active;
    if(draft.pet>=0&&(op==='pet'||op==='hatch'))w.life.active=-1;
    w.wild=draft;
    if(!explore.commit(points)){w.wild=s;w.life.active=prior;message('Could not save. Check this slot.');return false;}
    s=draft;
    if(op==='rescue')ctx.learn(2);
    if(op==='find'||op==='dream'&&points)ctx.learn(3);
    audio.playCollect(points?3:1);return true;
  }
  function obj(id,p,size,y=0,yaw=0){
    const g=place(world,id,p.x,y,p.z,size,yaw)||new T.Group();
    g.userData.passable=true;
    return g;
  }
  function token(id,size,tint){
    const g=tokenModel(T,world,id,0,0,0,size,tint);
    if(g)return g;
    const fallback=new T.Mesh(new T.OctahedronGeometry(size*.42),new T.MeshStandardMaterial({color:tint}));
    world.add(fallback);return fallback;
  }
  const gift=token('gift-box',1.35,0xffd58d);
  const beacon=token('quest-marker-diamond',1.2,0x7cffe3);
  const eggs=nests.map(e=>{
    const egg=token(e.i===4?'dragon-egg':'easter-egg',1.33,e.color);
    const mark=new T.Line(new T.BufferGeometry().setFromPoints([[-.21,.44,.28],[.05,.18,.45],[-.12,.08,.49],[.14,-.17,.44],[-.01,-.36,.34]].map(v=>new T.Vector3(...v))),
      new T.LineBasicMaterial({color:0x392040}));
    egg.add(mark);
    const cushion=token('heart-pillow-plush',1.47,e.color);
    return {egg,mark,cushion};
  });
  const wildlife=rescues.map(r=>{
    const animal=obj(r.model,r,r.height),steps=r.steps.map(a=>a.prop?obj(a.prop,a,a.prop==='duck'?.74:a.prop==='snowy-cabin'?5.5:1.28):null);
    const block=r.i===0?obj('fallen-log',r,[4.4,1.5,2]):r.i===2?obj('maple-tree',r,9):null;
    if(block)block.position.z+=r.i===0?.69:-1.7;
    if(r.i===2)block.userData.passable=false;
    if(r.i!==3)walkingAnimal(animal);
    if(r.i===1)steps.forEach(walkingAnimal);
    if(r.i===4){
      const shelter=steps.at(-1);
      shelter.position.z-=5;
      shelter.userData.passable=false;
    }
    const treasure=token('treasure-chest',1.6,0xfbd377);
    return {animal,steps,block,treasure,last:-1,released:-50};
  });
  function setSense(active,key=''){
    sense=active;tracked=key;
    el('game-canvas').classList.toggle('feline-sense',active);
    toggle.setAttribute('aria-pressed',String(active));meter.hidden=!active;
    if(!active)marks(pos,null,clock);
  }
  toggle.onclick=()=>{if(!current())setSense(!sense);};
  function track(key){ui.close();setSense(true,key);}
  function add(text,click){
    const item=document.createElement(click?'button':'p');item.textContent=text;
    if(click)item.onclick=click;body.append(item);return item;
  }
  function goto(k,index){
    if(current()||ctx.busy()){message('Finish the current activity first.');return;}
    ui.close();enter(null,familyVisit({...ctx,returnPose:ctx.pose()},k,index));
  }
  function page(tab=0){
    clear();clearInterval(timer);body.replaceChildren();notice='';
    if(!ui.open)ui.showModal();
    const nav=ui.querySelector('nav');
    [...nav.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tab)));
    const timers=[];
    const again=fn=>()=>{fn();if(ui.open){const msg=notice;page(tab);if(msg)ui.querySelector('output').textContent=msg;}};
    ui.querySelector('output').textContent='';
    if(tab===0){
      add('Find eggs with '+shortcut('KeyQ')+'. Bring one to a cottage floor and press '+shortcut('KeyG')+' near the cushion. The clock runs while you’re away.');
      nests.forEach(e=>{
        const i=e.i,phase=eggPhase(s,i,now()),title=e.name+' · '+e.h+'h';
        if(phase==='hidden')add(title+'  /  '+e.region+'  →',()=>track('egg'+i));
        else if(phase==='hatched')add(e.pet+' · '+(s.pet===i?'Rest at home':'Travel together'),again(()=>apply('pet',i)));
        else{
          const line=add(title,()=>track('egg'+i));
          timers.push(()=>{line.textContent=e.name+' · '+(phase==='carried'?owned(w,'deck')?'Take to the cushion':'Build a cottage floor':s.eggs[i]>now()?remaining(s.eggs[i]-now()):'Ready to hatch')+'  →';});
        }
      });
      add('One travelling companion at a time. Selecting a hatchling lets your adopted friend rest.');
    }else if(tab===1){
      add('Follow turquoise prints. Help each animal, stay for its recovery, then release it. Return later for hidden gifts.');
      for(const r of rescues){
        const b=add(r.name,()=>track('rescue'+r.i));
        timers.push(()=>{
          const step=rescueStep(s,r.i,now());
          b.disabled=!step;
          b.textContent=r.name+' · '+r.region+'\n'+(!step?'Released · Returns in '+remaining(s.cache[r.i]-now()):step.waiting?'Recovering · '+remaining(s.recover[r.i]-now()):step.cache?'Find hidden gift':step.label)+'  →';
        });
      }
    }else if(tab===2){
      add('Grown kittens keep their names, markings and memories. They bring a gift a day after leaving and every three days after a visit.');
      const list=w.family.alumni||[];
      if(!list.length)add('Meet Bean at Little Paws in Bellflower Square to adopt a kitten.');
      for(let i=list.length-1;i>=0;i--){
        const k=list[i],c=grown(k,i);
        add(k.name+' · '+c.role+'\nRaised by '+c.guardian+' · Visit home  →',()=>goto(k,i));
        const b=add('');timers.push(()=>b.textContent=c.due>now()?'Next visit in '+remaining(c.due-now()):'Visiting your cottage · Find the pink trail');
      }
      if(list.length)add('Track cottage visits',()=>track('family'));
    }else if(tab===3){
      add('Nap in your cat bed. When a dream appears, press '+shortcut('KeyG')+' to enter. Finish its three clues to earn a decoration. Pick one to display at home.');
      dreams.forEach(([name,,reward],i)=>{
        if(s.won&1<<i)add(name+' · '+reward+' / '+(s.decor===i?'Put away':'Display'),again(()=>apply('display',i)));
        else add('☾  '+name);
      });
    }else{
      add(shortcut('KeyQ')+' toggles feline senses. Follow glowing paw prints and the compass. Try tracking an egg, animal or familiar visitor from these tabs.');
      add('Investigate the play garden at Sunflower Fields. Catch a falling leaf, swat yarn off the table or balance on the fence.');
      add('Track the play garden',()=>track('play'));
      add('Find a hidden passage',()=>track('passage'));
      add('Your cat listens to nearby wildlife, sniffs discoveries and fluffs its tail around larger animals. Walk outside to bring a gift home.');
    }
    const refresh=()=>timers.forEach(fn=>fn());refresh();timer=setInterval(refresh,1000);ui.scrollTop=0;
  }
  [...ui.querySelector('nav').children].forEach((b,i)=>b.onclick=()=>page(i));
  el('wild-open').onclick=()=>page();ui.onclose=()=>clearInterval(timer);
  const putTarget=(key,kind,p,label,action,fn,range=3,big=false)=>targets.push({key,kind,x:p.x,z:p.z,d:dist(pos,p),label,action,fn,range,big,sniff:kind==='egg'||kind==='secret'});
  function hatchery(time){
    let slot=0;
    for(const e of nests){
      const i=e.i,{egg,mark,cushion}=eggs[i],phase=eggPhase(s,i,time),outside=phase==='hidden';
      egg.visible=cushion.visible=mark.visible=false;
      if(phase==='hatched')continue;
      if(!outside&&!spaces.length)continue;
      const p=outside?e:spaces[slot++];
      const pct=s.eggs[i]?Math.max(0,1-(s.eggs[i]-time)/(e.h*3600000)):0;
      cushion.visible=!outside;cushion.position.set(p.x,.33,p.z);
      egg.visible=phase!=='carried'&&dist(pos,p)<(outside?(sense?40:11):35);
      egg.position.set(p.x,outside?.77:.99,p.z);
      egg.rotation.z=Math.sin(clock*8)*pct*.21;
      egg.rotation.y=outside?clock*.6:0;
      mark.visible=pct>.6;mark.geometry.setDrawRange(0,Math.max(0,Math.min(5,2+Math.floor((pct-.6)*8))));
      for(const mesh of egg.children[0]?.children||[])mesh.material.emissiveIntensity=.15+pct*(.4+.2*Math.sin(clock*5));
      const op=outside?'find':phase==='carried'?'nest':phase==='ready'?'hatch':'';
      const label=e.name+' egg'+(op?'':' · '+remaining(s.eggs[i]-time));
      putTarget('egg'+i,'egg',p,label,{find:'Take egg',nest:'Incubate',hatch:'Hatch'}[op],()=>{
        if(!op||!apply(op,i))return;
        if(op==='hatch'){hatchedAt=clock;cat.showEmote('♥');ctx.outcome(true,e.pet+' hatched · +40 pts');}
        message(op==='find'?e.name+' egg · '+(spaces.length?'Take home to incubate':'Build a cottage floor'):op==='nest'?e.name+' egg is warming':e.pet+' joined you');
      },outside?2.75:2.25);
    }
    if(s.pet!==petId){
      if(follower){world.remove(follower);dispose(follower);follower=null;}
      petId=s.pet;
      if(petId>=0){
        follower=buddy(T,nests[petId].model);world.add(follower);
        const color=new T.Color(nests[petId].color);
        follower.traverse(m=>{if(m.material&&!m.material.userData.worldShared){m.material.color.lerp(color,.28);m.material.emissive?.copy(color).multiplyScalar(.08);}});
      }
    }
    if(follower){
      const p=formation(pos,cat.rotationY,-1,0),v=follower.position;
      const angle=Math.atan2(p.x-v.x,p.z-v.z),flight=petId>=3;
      follower.rotation.y=dist(v,p)>.01?angle:cat.rotationY;
      v.set(p.x,(cat.surface===STOREY?STOREY:walkHeight(p.x,p.z,pos.y))+(flight?1+.22*Math.sin(clock*4):.06),p.z);
      follower.scale.setScalar(.88*Math.min(1,(clock-hatchedAt)*1.5));
    }
    if(displayId!==s.decor){
      if(display){world.remove(display);dispose(display);display=null;}
      displayId=s.decor;
      if(displayId>=0)display=token(dreams[displayId][1],1.57,0xffd694);
    }
    if(display){display.visible=spaces.length>0;display.position.set(2.16,3.36,-.92);display.rotation.y=clock*.6;}
  }
  function rescueTrails(time,dt){
    for(const r of rescues){
      const i=r.i,n=s.progress[i],step=rescueStep(s,i,time),end=r.steps.length;
      const g=wildlife[i],{animal,block,steps,treasure}=g;
      if(g.last!==n){
        if(g.last===end&&n>end)g.released=clock;
        g.last=n;
      }
      if(block)block.visible=i!==0||!n;
      treasure.visible=!!step?.cache&&dist(pos,step)<(sense?15:3.2);
      if(step?.cache)treasure.position.set(step.x,.66,step.z);
      const released=n>end,age=clock-g.released;
      let spot=i===4?r.steps[Math.min(n,end-1)]:r;
      if(released){
        const a=step?Math.max(0,Math.min(1,(14-dist(pos,animal.position))/11)):0;
        spot=step?{x:r.steps.at(-1).x-6*a,z:r.steps.at(-1).z-4*a}:age<3?
          {x:spot.x+age*3,z:spot.z+age*2}:{x:spot.x+7+2*Math.sin(clock*.5),z:spot.z+6+Math.cos(clock*.5)*2};
      }
      const p=animal.position,dx=spot.x-p.x,dz=spot.z-p.z;
      const motion=Math.hypot(dx,dz),k=Math.min(1,dt*3.4/Math.max(.01,motion));
      p.x+=dx*k;p.z+=dz*k;
      const above=i===2&&n<3?3.45:i===3&&released?2.2+.45*Math.sin(clock*3):0;
      p.y+=(above+.06-p.y)*Math.min(1,dt*6);
      animal.rotation.y=motion>.2?Math.atan2(dx,dz):Math.atan2(pos.x-p.x,pos.z-p.z);
      if(i===3)animal.rotation.z=.035*Math.sin(clock*(motion>.2?10:2));
      animal.visible=dist(pos,p)<48;
      // Older slots only know when the first hidden cache becomes available.
      if(i!==1&&released&&animal.visible&&time>=(s.releasedAt?.[i]?s.releasedAt[i]+3600000:s.cache[i])){
        if(!g.young){
          g.young=obj(r.model,p,r.height*.46);
          if(i!==3)walkingAnimal(g.young);
        }
      }
      if(g.young){
        const kid=g.young;
        kid.visible=animal.visible;
        kid.position.set(p.x+1.56+.36*Math.cos(clock),i===3?p.y*.71:.04,p.z+1.2+.48*Math.sin(clock));
        kid.rotation.y=animal.rotation.y+.22*Math.sin(clock*2);
      }
      steps.forEach((prop,j)=>{
        if(!prop)return;
        const follow=i===1&&n>j;
        prop.visible=follow||n===j||i===4&&(n>j||j===end-1);
        if(follow){
          const v=prop.position,a=.78*Math.sin(clock*.64+j)+j*2.1;
          const center=n>=end?p:pos;
          const x=center.x+Math.sin(a)*2,z=center.z+Math.cos(a)*2;
          prop.rotation.y=Math.atan2(x-v.x,z-v.z);
          const k=Math.min(1,dt*6/Math.max(.1,Math.hypot(x-v.x,z-v.z)));
          v.x+=(x-v.x)*k;v.z+=(z-v.z)*k;
          v.y=.04+.07*Math.abs(Math.sin(7*clock+j));
        }
      });
      if(!step||dist(p,step)>2)putTarget('animal'+i,'rescue',p,r.name,null,null,0,i===4);
      if(!step)continue;
      const label=r.name+(step.waiting?' · '+remaining(s.recover[i]-time):' · '+step.label);
      putTarget('rescue'+i,'rescue',step,label,step.waiting?null:step.label,()=>{
        if(s.progress[i]!==n||!apply('rescue',i))return;
        if(step.cache){actions.scoop(clock);message(r.name+' remembered you · +25 pts');}
        else if(n===end){ctx.outcome(true,r.name+' released · +80 pts');}
        else if(n+1===end)message('Safe now · 30 seconds to recover');
        else {message(r.steps[n+1].label);setSense(true,'rescue'+i);}
      },3.35,i===4);
    }
  }
  function family(time){
    const list=w.family.alumni||[],index=list.findIndex((k,i)=>grown(k,i).due<=time);
    const k=list[index];
    if(visitor?.k!==k){
      if(visitor){world.remove(visitor.g);dispose(visitor.g);visitor=null;}
      if(k){
        const g=kitten(T,k.colour,k);g.scale.setScalar(1.48);world.add(g);visitor={k,g};
        announce(k.name+' is visiting with a gift!');
      }
    }
    gift.visible=!!visitor;
    if(!visitor)return;
    const {g}=visitor,c=grown(k,index);
    g.position.set(home.x+.48*Math.sin(clock),.05,home.z);
    g.rotation.y=Math.atan2(pos.x-g.position.x,pos.z-g.position.z);
    gift.position.set(home.x-1.2,.72,home.z+.9);
    putTarget('family','home',home,k.name+' · '+c.role,'Welcome home',()=>{
      if(c.due>now()||list[index]!==k)return;
      const old=k.lastVisit;k.lastVisit=now();
      if(!explore.commit(60)){k.lastVisit=old;message('Visit could not be saved');return;}
      cat.showEmote('♥');audio.playBreedMeow(cat.breedKey);
      announce(k.name+' · '+c.memory+'  +60 pts');
    },3.6);
  }
  const keepsake=token('feather-collectible',1.14,0xffe695);
  let wandering=0;
  function tick(t,dt,moving,free){
    clock=t;targets=[];
    if(current()){
      if(sense)setSense(false);
      instinctsController.tick(t,dt,null,false,false);return;
    }
    const time=now(),key=JSON.stringify([w.owned,w.hidden,w.layout]);
    if(key!==lastLayout){lastLayout=key;spaces=homeSpace(w);}
    hatchery(time);rescueTrails(time,dt);family(time);
    if(free&&moving&&dist(pos,home)>30)wandering+=dt;
    keepsake.visible=time>=s.gift&&wandering>=45;
    if(keepsake.visible){
      keepsake.position.set(present.x,.69+.12*Math.sin(t*3),present.z);keepsake.rotation.y=t;
      putTarget('feather','home',present,'Your cat brought a feather','Keep gift',()=>{
        if(apply('gift',0)){wandering=0;announce('A feather from your walk · +15 pts');}
      });
    }
    putTarget('play','secret',{x:47,z:-71},'Sunflower play garden');
    putTarget('passage','secret',{x:75,z:15},'Behind the waterfall');
    for(const v of ctx.voyages)if(!w.voyages?.[v.index])putTarget('portal'+v.index,'secret',v,v.object);
    targets.sort((a,b)=>a.d-b.d);
    const near=targets.find(a=>!['play','passage'].includes(a.key));
    instinctsController.tick(t,dt,near,free,moving);
    const target=targets.find(a=>a.key===tracked)||targets.find(a=>a.action)||targets.find(a=>a.kind==='secret');
    if(sense&&target){
      const a=(Math.round(Math.atan2(target.x-pos.x,pos.z-target.z)*4/Math.PI)+8)%8;
      const text=target.label+' · '+Math.ceil(target.d)+' m '+['N','NE','E','SE','S','SW','W','NW'][a];
      if(meter.textContent!==text)meter.textContent=text;
      meter.style.borderColor='#'+colors[target.kind].toString(16).padStart(6,'0');
      beacon.position.set(target.x,walkHeight(target.x,target.z)+3.6+.28*Math.sin(t*3),target.z);
      beacon.rotation.y=t;
    }
    beacon.visible=!!(sense&&target);
    marks(pos,sense&&target,t);
  }
  function interact(){
    if(cat.surface>=STOREY||cat.isPouncing||pos.y>1)return false;
    const close=a=>a.fn&&a.action&&a.d<=a.range;
    const a=targets.find(a=>a.key===tracked&&close(a))||targets.find(close);
    if(!a){
      const waiting=targets.find(p=>p.d<=(p.kind==='egg'?1.05:p.range)&&p.fn&&!p.action);
      if(waiting){show(waiting.label,'',null);return true;}
      return instinctsController.prompt(show);
    }
    show(a.label.split(' · '+a.action)[0],a.action,()=>{
      if(!current()&&dist(pos,a)<=a.range)a.fn();
    });
    return true;
  }
  function sleeping(rest,t){
    if(rest!==nap){
      nap=rest;offer=-1;
      if(rest?.id==='bed'){
        const count=s.sleep;
        s.sleep++;
        if(!explore.commit()){s.sleep=count;return;}
        if(count%2===0)offer=Math.floor(count/2)%dreams.length;
      }
    }
    if(!rest||offer<0||t-rest.start<8)return false;
    const i=offer;
    show('☾ '+dreams[i][0]+' · '+Math.ceil(rest.end-t)+'s','Dream',()=>{
      const pose={...ctx.pose(),x:rest.entry.x,z:rest.entry.z};
      offer=-1;enter(null,dreamWorld({...ctx,returnPose:pose},i,n=>apply('dream',n)));
    },true);
    return true;
  }
  return {tick,interact,sleeping,instincts:instinctsController,
    openFamily:()=>page(2),toggle:toggle.onclick,
    stop(){
      setSense(false);clearInterval(timer);ui.close();ui.onclose=toggle.onclick=el('wild-open').onclick=null;
      for(const b of ui.querySelectorAll('nav button'))b.onclick=null;
      body.replaceChildren();instinctsController.stop();
    }};
}
