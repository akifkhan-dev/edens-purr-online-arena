import {HOME_SCALE} from './explore.js';
import {studio} from './island-art.js';
import {grove,label} from './willow-art.js';
import {dist} from './island-rules.js';
import {circle} from './circle.js';
import {photos} from './studio.js';

const el=id=>document.getElementById(id);
const gold=0xffbf39,mint=0x5af9cc,blue=0x4acfff,cream=0xffefe5;
export const calendar=[
  ['New Year fireworks','star','Star crown',0xffcc54,0x252550],
  ['Cherry Blossom Festival','blossom','Sakura ears',0xfc8fae,0xffcdf2],
  ['Summer beach party','shell','Sun visor',0x37c5c7,0x84dffa],
  ['Halloween carnival','pumpkin','Pumpkin cap',0xff7823,0x41325a],
  ['Diwali festival of lights','lamp','Marigold wreath',0xffb728,0x472361],
  ['Christmas village','present','Holly bonnet',0xe93c57,0xa3cbe6]
];
export const seasonAt=ms=>[0,0,1,1,1,2,2,2,3,3,4,5][new Date(ms).getUTCMonth()];
export const trail=[[-19,10],[-28,1],[-36,-9],[-48,-13],[-61,-16],[-73,-7]].map(([x,z])=>({x,z}));
export const clues=['A black cat watches Cottage Green from the west.','“I kept the blue lantern burning.”','“The sea took our maps, but the stars remembered.”','“Seven islands cast shadows. One casts light.”','“Find my lantern beyond the last arch.”','The eighth island awaits.'];
export function validStory(s){
  const n=(x,m)=>Number.isInteger(x)&&x>=0&&x<=m;
  return s===undefined||!!s&&n(s.step,5)&&n(s.badges,63)&&n(s.hat+1,6)&&Number.isInteger(s.hat)&&
    (s.hat===-1||!!(s.badges&(1<<s.hat)))&&typeof s.halo==='boolean'&&typeof s.legend==='boolean'&&typeof s.follow==='boolean'&&
    (!s.follow||s.legend)&&(!s.legend||s.step===5)&&Array.isArray(s.pics)&&s.pics.length<=6&&
    s.pics.every(p=>typeof p==='string'&&p.length<80001&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(p));
}
function midnight(T,kitten){
  const g=kitten(T,0x13132c),k=studio(T,g);
  for(const s of [-1,1]){
    k.ball(blue,.31*s,1.31,.994,.13,.15,.078);k.ball(cream,.31*s,1.35,1.06,.052,.06,.028);
  }
  k.finish();g.scale.setScalar(1.55);return g;
}
export function afterglow(ctx){
  const {T,world,cat,explore,enter,jump,current,announce,show,kitten,clear,audio,low}=ctx;
  const w=explore.state,s=w.story??={step:0,badges:0,hat:-1,halo:false,legend:false,follow:false,pics:[]};
  const social=circle(ctx),lens=photos(ctx),pos=cat.position;
  const menu=el('almanac'),body=menu.querySelector('section');
  let sun,now=0;
  const go=p=>{menu.close();jump({x:p.x,z:p.z+6,yaw:0,pitch:.4,heading:Math.PI});};
  const add=(text,fn)=>{
    const n=document.createElement(fn?'button':'p');n.textContent=text;if(fn)n.onclick=fn;body.append(n);
  };
  function save(patch,points=0){
    const old={...s};Object.assign(s,patch);
    if(explore.commit(points,true))return true;
    Object.assign(s,old);announce('Could not save');return false;
  }
  function open(){
    clear();body.replaceChildren();
    if(!menu.open)menu.showModal();
    const date=seasonAt(explore.serverTime);
    add('The blue paw prints · '+s.step+'/5');
    add(clues[s.step]);
    if(s.step===0)add('Look at night during the first two minutes of each ten-minute cycle. Dusk works too.');
    else add(s.step===5?'Visit the last arch':'Follow the trail',()=>go(trail[s.step]));
    if(s.legend)add(s.follow?'Let Midnight rest':'Travel with Midnight',()=>{save({follow:!s.follow});open();});
    add('Island calendar · The featured festival awards its outfit and garden ornament. Practise any other celebration year-round.');
    for(let j=0;j<6;j++){
      const i=(date+j)%6;
      add((j===0?'★ Featured · ':'')+calendar[i][0],()=>{menu.close();festival(i,date===i);});
      if(s.badges&(1<<i))add((s.hat===i?'Remove ':'Wear ')+calendar[i][2],()=>{save({hat:s.hat===i?-1:i});open();});
    }
  }
  el('calendar-open').onclick=open;
  const entry=()=>({x:pos.x,z:Math.max(-133,Math.min(133,pos.z-5))});
  function festival(i,featured){
    const [name,noun,hat,c,sky]=calendar[i],room=grove(T,39,name,'Follow the lights and touch all six tokens in order.',entry());
    const {art:a,floor,scene}=room;scene.background.setHex(sky);scene.fog.color.copy(scene.background);
    a.disc([0x3a3663,0x8ecf89,0xffcd83,0x5c4066,0x79406b,0xe2f7ff][i],0,.05,0,30,.06,30);
    const tokens=[];
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6,x=Math.sin(t)*21,z=Math.cos(t)*21;
      if(i===1||i===2){
        a.disc(0x83452a,x,2.7,z,.46,5.4,.46);
        for(let k=0;k<6;k++)a.ball(i===1?c:0x388451,x+Math.cos(k)*1.58,5.65,z+Math.sin(k)*1.58,1.75,i===1?1.75:.44,1.42);
        if(i===2)a.disc(blue,x,.12,z,4,.05,3);
      }else if(i===5){
        a.box(j%2?0x507c75:0xc55e4a,x,2,z,6,4,5);
        for(const side of [-1,1])a.box(cream,x+side*1.62,5,z,4,.52,6,-side*.52);
        for(const side of [-1,1])a.box(gold,x,2,z+side*2.54,2,1.55,.12);
      }else if(i===3){
        a.ball(c,x,1.8,z,2.7,2.2,2.5);a.disc(0x528553,x,4,z,.41,1,.41);
        for(const side of [-1,1])a.ball(0x281729,x+side*.84,2,z-Math.sign(z)*2.31,.41,.55,.3);
      }else{
        a.disc(0xbb6542,x,.6,z,1.4,1.2,1.4);a.ball(c,x,2,z,.59,1,.59);
        for(let k=0;k<7;k++)a.ball(k%2?c:0xf658a3,x+Math.sin(k*.9)*2,.21,z+Math.cos(k*.9)*2,.55,.14,.55);
      }
      if(j%2)continue;
      const token=new T.Group(),b=studio(T,token);floor.add(token);token.position.set(x*.59,1.5,z*.59);
      b.ball(c,0,0,0,1,.94,.92);
      if(i===5)b.box(cream,0,0,0,.32,2,2);
      if(i===4||i===3)b.ball(i===4?gold:mint,0,1,0,.3,.54,.3);
      if(i===1||i===2)for(let k=0;k<6;k++)b.ball(cream,Math.sin(k*1.047),Math.cos(k*1.047),0,.56,.56,.3);
      b.ring(gold,0,0,0,1.75,1.75,1.75);b.finish();token.userData.origin=token.position.clone();tokens.push(token);
    }
    a.finish();
    const sparks=new T.Group(),spark=studio(T,sparks);floor.add(sparks);
    for(let k=0;k<32;k++)spark.ball([c,cream,mint,0xff759c][k%4],Math.sin(k)*5,Math.cos(k)*5,Math.sin(k*6)*2,.22,.22,.22);
    spark.finish();sparks.visible=i===0||i===4;
    const sequence=[[0,1,2,3,4,5],[0,2,4,1,3,5],[0,5,4,3,2,1],[0,3,1,4,2,5],[0,2,1,5,3,4],[0,1,5,2,4,3]][i];
    let score=0;
    room.move=t=>{
      const age=t%2.4;
      sparks.position.set(9*Math.sin(Math.floor(t/2.4)*6.8),10-age,-13);sparks.scale.setScalar(age*.79);
      tokens.forEach((p,k)=>{
        const origin=p.userData.origin;
        p.position.y=1.4+.4*Math.sin(t*2+k);
        if(i===1)p.position.x=origin.x+1.9*Math.sin(t+k);
        if(i===2)p.position.z=origin.z+2.6*Math.sin(t*1.45+k);
        if(i===3){
          p.position.x=origin.x+2.2*Math.sin(t*1.7+k);
          p.position.y+=1.1*Math.abs(Math.sin(t*3));
        }
        p.rotation.y=t;p.scale.setScalar(k===sequence[score]?1:.27);
      });
    };
    room.prompt=()=>{
      const goal=tokens[sequence[score]];
      if(!goal)return show(featured?'Festival complete · '+hat:'Practice complete');
      show(noun+' · '+score+'/6 · '+Math.ceil(dist(pos,goal.position))+' m',dist(pos,goal.position)<3.5?'Collect':'',()=>{
        goal.visible=false;audio.playCollect(++score);
        if(score===6){
          const reward=featured&&!(s.badges&(1<<i));
          if(reward&&!save({badges:s.badges|(1<<i),hat:i},100))return;
          ctx.outcome(true,reward?hat+' · +100 pts':'Festival complete!');
        }
      });
    };
    enter(null,room);
  }
  const guide=midnight(T,kitten),friend=midnight(T,kitten);world.add(guide,friend);
  const prints=new T.Group(),trailKit=studio(T,prints);world.add(prints);
  for(let j=0;j<15;j++){
    const x=j%2?.27:-.27;
    trailKit.ball(blue,x,.18,j,.19,.04,.21);
    for(const dx of [-.17,0,.17])trailKit.ball(mint,x+dx,.18,j+.23,.068,.04,.087);
  }
  trailKit.finish();
  let run=0,seen=false;
  function island(){
    const room=grove(T,40,'Eighth Island · Starfall','Gather three stars and bring them to Midnight.',entry());
    const {art:a,scene,floor}=room;
    scene.background.setHex(0x151738);scene.fog.color.copy(scene.background);
    a.disc(0x30286a,0,.05,0,30,.06,30);
    for(let j=0;j<44;j++){
      const x=23*Math.sin(j),z=23*Math.cos(j);
      a.box(j%2?0x4555ad:0x684999,x,j%7,z,2,5+j%7,2,.13);
      a.ball(gold,x,8+j%7,z,.27,.27,.27);
    }
    const pet=midnight(T,kitten);floor.add(pet);pet.position.z=-6;
    label(T,pet,'Midnight',4).position.y=3;
    const stars=[[-13,7],[13,7],[0,-17]].map(([x,z])=>{
      const star=new T.Group(),b=studio(T,star);floor.add(star);
      star.position.set(x,2,z);b.box(gold,0,0,0,1.65,1.65,1.65,.785);b.ring(blue,0,0,0,2,2,1);b.finish();return star;
    });
    a.finish();
    room.move=t=>stars.forEach((g,i)=>{g.rotation.y=t;g.position.y=2+.43*Math.sin(t+i);});
    room.prompt=()=>{
      if(s.legend)return show('Midnight remembers you · Find your friend in Calendar');
      const star=stars.find(g=>g.visible&&dist(pos,g.position)<3.3);
      if(star)return show('Lost starlight','Take',()=>{star.visible=false;audio.playCollect(2);});
      const left=stars.filter(g=>g.visible).length;
      if(left)return show('Recover the stars · '+left+' left');
      show('Return to Midnight',dist(pos,pet.position)<4?'Befriend':'',()=>{
        if(save({legend:true,follow:true},300))ctx.outcome(true,'Midnight joined you · +300 pts');
      });
    };
    enter(null,room);
  }
  function interact(){
    if(!guide.visible||run>0||dist(pos,guide.position)>4)return false;
    if(s.step===5)show('Midnight · The last arch','Sail',island);
    else show('Two blue eyes · '+s.step+'/5','Follow',()=>{
      if(save({step:s.step+1})){run=1;announce(clues[s.step]);}
    });
    return true;
  }
  const hats=calendar.map(([, ,name,color],i)=>{
    const g=new T.Group(),a=studio(T,g);world.add(g);
    a.ring(color,0,0,0,.91,.91,.91);
    for(let j=0;j<6;j++)a.ball(j%2?color:cream,.88*Math.cos(j*1.047),.88*Math.sin(j*1.047),0,.16+i*.027,.2,.15);
    if(i===2)a.ball(color,0,1,0,.96,.47,.15);
    if(i===3||i===5)a.ball(color,0,0,-.3,.97,.93,.46);
    a.finish();g.rotation.x=Math.PI/2;return g;
  });
  const halo=new T.Group(),h=studio(T,halo);world.add(halo);
  for(const x of [-1,1])h.box(gold,x,0,0,.4,.4,.4,.78);
  h.finish();
  const effects=environment(ctx);
  function tick(t,dt,moving,sky,area){
    social.tick();if(current())return;
    sun=sky;now=explore.serverTime;
    const available=s.step>0||sun.night&&now%600000<120000;
    if(available&&!seen)announce('Blue eyes at the west edge of Cottage Green…');
    seen=available;
    guide.visible=available&&(!s.legend||!s.follow||dist(pos,trail[5])<5);
    const p=trail[s.step],prev=trail[s.step-1]||p;
    run=Math.max(0,run-dt*.6);
    guide.position.set(p.x+(prev.x-p.x)*run,.1+.24*Math.abs(Math.sin(t*12))*run,p.z+(prev.z-p.z)*run);
    guide.rotation.y=run?Math.atan2(p.x-prev.x,p.z-prev.z):Math.atan2(pos.x-p.x,pos.z-p.z);
    prints.visible=s.step>0&&!s.legend;
    prints.position.set(prev.x,.04,prev.z);prints.rotation.y=Math.atan2(p.x-prev.x,p.z-prev.z);
    prints.scale.z=dist(p,prev)*(1-run)/15;
    friend.visible=s.follow;
    friend.position.set(pos.x+2.6*Math.cos(cat.rotationY)-2*Math.sin(cat.rotationY),pos.y+.1+.17*Math.abs(Math.sin(t*6)),pos.z-2.6*Math.sin(cat.rotationY)-2*Math.cos(cat.rotationY));friend.rotation.y=cat.rotationY;
    hats.forEach((g,i)=>{g.visible=s.hat===i;if(g.visible)g.position.set(pos.x,pos.y+3.65,pos.z);});
    halo.visible=s.halo;halo.position.set(pos.x,pos.y+4.6,pos.z);halo.rotation.y=t;
    effects(t,dt,sky,area,moving);
  }
  return {tick,interact,lens,stop(){lens.stop();social.stop();menu.close();el('calendar-open').onclick=null;body.replaceChildren();}};
}

function environment({T,cat,world,audio,low,explore}){
  const pos=cat.position;
  const particles=(n,color,size)=>{
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
    const dots=new T.Points(g,new T.PointsMaterial({size,color,transparent:true,opacity:.85}));
    dots.frustumCulled=false;world.add(dots);return dots;
  };
  const air=particles(low?38:110,gold,.14),leaves=particles(low?14:34,0xe5944b,.24);
  const drops=particles(low?16:54,0xc5edff,.12);
  const rings=Array.from({length:8},()=>{
    const g=new T.Mesh(new T.RingGeometry(.91,1,22),new T.MeshBasicMaterial({color:0xabedff,transparent:true,depthWrite:false}));
    g.rotation.x=-Math.PI/2;world.add(g);return g;
  });
  const puddles=[[9,14],[-11,-15],[5,26],[-24,17]].map(([x,z])=>{
    const p=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x628db6,transparent:true,opacity:.67}));
    p.rotation.x=-Math.PI/2;p.position.set(x,.13,z);p.scale.set(2.8,1.5,1);world.add(p);return p;
  });
  const birds=Array.from({length:4},(_,j)=>{
    const b=new T.Group(),kit=studio(T,b);world.add(b);
    kit.ball(cream,0,0,0,.43,.33,.54);kit.ball(gold,0,.09,.52,.12,.08,.2);kit.finish();
    const wings=[-1,1].map(s=>{
      const wing=new T.Mesh(new T.BoxGeometry(.81,.11,.32),new T.MeshLambertMaterial({color:0x56869a}));
      wing.position.x=s*.52;b.add(wing);return wing;
    });
    const home={x:5+j*1.3,z:26+j%2};
    return {b,wings,home,fly:0};
  });
  const blades=new T.Group(),grass=studio(T,blades);world.add(blades);
  for(let j=0;j<(low?180:680);j++){
    const a=j*2.4,r=17+j*17%119,x=r*Math.sin(a),z=r*Math.cos(a);
    for(const side of [-1,1])grass.box(j%2?0x58924d:0x6caa60,x+side*.14,.31,z,.12,.67,.12,-side*.2);
  }
  grass.finish();
  blades.children.forEach(mesh=>mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.paws={value:pos};
    shader.vertexShader='uniform vec3 paws;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec2 offset=instanceMatrix[3].xz-paws.xz;
      transformed.x+=sign(offset.x)*max(0.,position.y+.5)*3.0*(1.-smoothstep(0.,2.4,length(offset)));
      #include <project_vertex>`);
  });
  let sound=0;
  return (t,dt,sky,area,moving)=>{
    const lake=Math.hypot(pos.x-83,pos.z-45)<20,rain=sky.weather==='Rain',roof=Math.abs(pos.x)<6&&Math.abs(pos.z+7)<4;
    puddles.forEach(p=>p.visible=rain);
    rings.forEach((g,i)=>{
      const f=(t*.78+i/8)%1;
      g.visible=i<3?lake&&moving:rain;
      if(!g.visible)return;
      if(!g.userData.last||f<g.userData.last){
        const p=i<3?pos:puddles[(i-3)%4].position;
        g.position.set(p.x,.16,p.z);
      }
      g.userData.last=f;g.scale.setScalar(.18+f*1.64);g.material.opacity=.74*(1-f);
    });
    const built=id=>explore.state.owned.includes(id)&&!explore.state.hidden.includes(id);
    drops.visible=rain&&!roof&&built('roof');
    if(drops.visible){
      const points=drops.geometry.attributes.position,peak=built('loft')?12.6:7.6;
      for(let j=0;j<points.count;j++){
        const phase=t*2.7+j*.61,cycle=Math.floor(phase),u=phase-cycle;
        const x=5.86*Math.sin(j*39+cycle),z=3.85*Math.sin(j*21+cycle*3);
        const height=u<.6?(.6-u)*5:8*(u-.6)*(1-u);
        points.setXYZ(j,x*HOME_SCALE,peak-.45*Math.abs(x)+height,z*HOME_SCALE-7);
      }
      points.needsUpdate=true;
    }
    for(const bird of birds){
      const {b,wings,home}=bird;
      if(!bird.fly&&dist(pos,home)<5)bird.fly=1;
      if(bird.fly)bird.fly=Math.max(0,bird.fly-dt/8);
      const u=bird.fly*Math.PI*2;
      b.position.set(home.x+Math.sin(u)*9,.45+6*(1-Math.cos(u)),home.z+6*(1-Math.cos(u)));
      wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(u?.86*Math.sin(t*19):-.4));
    }
    air.material.color.setHex(sky.night?0xe0ff74:0xffe8ae);
    for(const g of [air,leaves]){
      g.visible=!roof&&(g===air||area?.id===0||sky.weather==='Breeze');
      if(!g.visible)continue;
      const a=g.geometry.attributes.position;
      for(let j=0;j<a.count;j++){
        const x=pos.x+((j*17.7+t*.46)%34)-17,z=pos.z+((j*9.6+t*.18)%35)-17;
        a.setXYZ(j,x+Math.sin(t+j),g===air?2.6+2*Math.sin(.8*t+j):11-(t*1.34+j*.75)%11,z);
      }
      a.needsUpdate=true;
    }
    if(t>sound){
      sound=t+(rain?.31:3.5+Math.random()*4);
      const f=rain?(roof?370:690):[1380,754,510,242,175,320][area?.id]||620;
      audio.chirp(f,rain?f*.35:f*1.5,rain?.08:.36,rain?.012:.021);
      if(!rain)audio.chirp(f*1.49,f*.79,.41,.014,.35);
    }
  };
}
