import {tokenModel} from './world-models.js';
import {place} from './world-models.js';
import {studio} from './island-art.js';
import {grove,label} from './willow-art.js';
import {sites,caches,shelves,exhibits} from './festival-rules.js';
const cream=0xffedc8,gold=0xffb534,ink=0x332946,rose=0xe74e6b,mint=0x218f86,oak=0x8c4933;
function model(T,parent,x,y,z,draw){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);
  const kit=studio(T,g);draw(kit);kit.finish();return g;
}
export function specimen(k,kind,c,variant=0){
  const {box,ball,disc,ring}=k;
  if(kind===0){
    ball(c,0,0,0,1.1,.65,.47);box(cream,-1,0,0,.78,.78,.24,.79);
    ball(ink,.56,.12,.41,.11,.12,.1);
  }else if(kind===1){
    for(const s of [-1,1]){
      ball(c,s*.55,.29,0,.55,.75,.14,-s*.61);
      ball(gold,s*.46,-.46,0,.38,.46,.14,s*.64);
    }
    ball(ink,0,0,0,.12,.62,.13);
  }else if(kind===2){
    box(c,0,0,0,1.33,1.33,1.33,.785,.52);ball(cream,.36,.27,.78,.19,.19,.14);
  }else if(kind===3){
    disc(oak,0,-.62,0,.53,.32,.53);ball(c,0,.04,0,.72,.84,.72);
    disc(gold,0,.77,0,.45,.17,.45);ring(gold,.64,.19,0,.37,.37,.4);
  }else if(kind===4){
    for(let i=0;i<6;i++)ball(c,.58*Math.cos(i*1.047),.58*Math.sin(i*1.047),0,.47,.45,.26);
    ball(gold,0,0,.22,.39,.39,.28);
  }else if(kind===5){
    ball(c,0,0,0,.87,.94,.75);
    for(const s of [-1,1]){
      box(c,s*.58,.64,0,.56,.56,.33,.78);ball(cream,s*.34,.13,.65,.34,.34,.14);
      ball(ink,s*.34,.12,.78,.16,.19,.11);
    }
    ball(gold,0,-.21,.73,.14,.19,.14);
  }else if(variant===1){
    disc(gold,0,0,0,.94,.45,.94);
    for(let i=0;i<7;i++)box(gold,.7*Math.sin(i*.898),.32,.7*Math.cos(i*.898),.52,.52,.41,.78);
  }else if(variant===2||variant===5){
    ring(gold,0,0,0,1,1,.5);box(variant===2?rose:mint,0,0,0,.92,.92,.43,.78);
  }else if(variant===3){
    ball(gold,0,0,0,1.17,.67,.7);ball(ink,.63,.03,.57,.11,.11,.11);
    box(gold,-1.09,.24,0,.67,.67,.31,.78);
  }else if(variant===4||variant===7){
    box(gold,0,.36,0,2,.62,.28);
    for(let i=-2;i<=2;i++)box(variant===4?gold:cream,i*.37,-.31,0,.21,.86,.17);
  }else if(variant===6){
    disc(gold,0,0,0,1.23,.26,1.23);ball(gold,0,.18,0,.68,.64,.68);
  }else for(let i=0;i<3;i++)box(gold,0,0,0,1.51,1.51,.42,i*Math.PI/3);
}
export function gallery(T,album,open){
  const a=grove(T,17,'Willow Museum','Approach a stand to inspect its collection or donate finds.',{x:0,z:-45});
  const {floor,art:{box,disc,finish}}=a;
  floor.userData.barriers=[[0,-21,45,.6,0,14]];
  for(const side of [-1,1])for(let i=-4;i<=4;i++)floor.userData.barriers.push([20*side,i*5,1.2,1.2,0,12]);
  box(0xb47457,0,.04,0,44,.1,44);box(0x673369,0,.12,1,6,.08,40);
  for(let i=-4;i<=4;i++){
    box(ink,i*5,7,-21,5,14,.6);
    box(0x6a90bb,i*5,7,-20.6,3.3,10,.26);
    for(const s of [-1,1])disc(cream,20*s,6,i*5,.6,12,.6);
  }
  const stands=shelves.map(([name],i)=>{
    const x=i===6?0:(i%2?1:-1)*(13-3*Math.floor(i/2)),z=i===6?-15:11-9*Math.floor(i/2);
    floor.userData.blocks.push({x,z,radius:4.23,height:1.15});
    disc(ink,x,.51,z,3.5,1,3.5);disc(gold,x,1.04,z,3.59,.18,3.59);
    const tag=label(T,floor,name,5);tag.position.set(x,5.7,z);
    return {x,z,i,tag};
  });
  // Build only the specimens currently needed by a display.
  const cases=new Map();
  function specimenFor(id){
    if(cases.has(id))return cases.get(id);
    const {category}=exhibits[id];
    const {x,z}=stands[category];
    const choices=[
      ['low-poly-clownfish'],['cute-butterfly'],['gem','energy-crystal','fantasy-diamond','crystal-cluster-magic','rock-candy','crystal-ball'],
      ['masquerade-mask','scroll','ancient-coin','bell','medal-pickup'],
      ['fairy-lantern-flower','daisy-patch','sunflower','lavender-bush'],['cute-owl','cute-fox','cute-squirrel'],
      ['star-pickup','crown','magic-orb','seashell','game-token-set','energy-crystal','ringed-planet','feather-collectible']
    ][category];
    const index=id-exhibits.findIndex(e=>e.category===category);
    const g=tokenModel(T,floor,choices[index%choices.length],x,2.7,z,2.1,[gold,mint,rose,0x51badc,0x9949ff][id%5])||model(T,floor,x,2.7,z,k=>specimen(k,category,[gold,mint,rose,0x51badc,0x9949ff][id%5],id-(exhibits.length-8)));
    cases.set(id,g);return g;
  }
  finish();
  let visible=[],prev=-1;
  a.move=t=>{
    if(prev!==album.donated.length){
      prev=album.donated.length;
      for(const s of stands)s.list=album.donated.filter(n=>exhibits[n].category===s.i);
    }
    for(const g of visible)g.visible=false;
    visible=[];
    for(const s of stands){
      const list=s.list;
      for(let j=0;j<Math.min(3,list.length);j++){
        const g=specimenFor(list[(j+Math.floor(t/5))%list.length]),angle=t*.42+j*2.094;
        g.visible=true;visible.push(g);
        g.position.set(s.x+Math.sin(angle)*2,2.64+.24*Math.sin(t+j),s.z+2*Math.cos(angle));g.rotation.y=.43*Math.cos(t+j);
      }
    }
  };
  a.prompt=()=>open(stands);
  return a;
}
export function festivalArt(T,event){
  const [title,help,sky,c]=event.theme,i=event.index;
  const a=grove(T,15,title,help,{x:0,z:18});
  a.round=event.round;
  a.scene.background.setHex(sky);a.scene.fog.color.copy(a.scene.background);
  const {floor,art:{ball,box,disc,ring,finish}}=a;
  disc([0x414773,0xb4ecff,0x392241,0x427fc1,0xffc887,0x91d7ff,0x273649,0xe69cb7][i],0,.045,0,29,.08,29);
  const moving=new T.Group();floor.add(moving);const k=studio(T,moving);
  if(i===0){
    for(let j=0;j<48;j++){
      const x=Math.sin(j*2.4)*32,y=5+j%20,z=32*Math.cos(j*2.4);
      k.ball(gold,x,y,z,.41,.41,.41);k.ball(cream,x+1.36,y+1.36,z,.12,2,.12,-.785);
    }
  }else if(i===1){
    for(let j=0;j<7;j++){
      const color=[rose,0xfb963a,gold,0x38c676,0x356dc5,0x8243b3,0xf367ae][j];
      ring(color,0,0,-22,19-j,19-j,.6);box(color,(j-3)*1.24,.15,0,1.25,.09,41);
    }
    disc(mint,0,.14,-21,7,.21,7);
    for(let j=0;j<36;j++)ball(cream,26*Math.sin(j),0,26*Math.cos(j),3,2,3);
  }else if(i===2){
    ball(0xff3359,-12,8,-16,6,6,6);
    for(let j=0;j<30;j++)k.ball(c,20*Math.sin(j),2+j%6,20*Math.cos(j),.39,.44,.39);
  }else if(i===3){
    k.ball(0x3756a4,0,0,0,9,3.6,3.8);k.ball(0xb3f0ff,1,-1,0,7.8,2.85,3.58);
    for(const s of [-1,1]){
      k.ball(ink,5,.32,2.96*s,.44,.46,.41);k.ball(0x478bc8,0,-1.4,4*s,3.82,.59,1.53,0,s*.49);
      k.ball(0x478bc8,-9,1,s*1.93,2.9,.63,1.38,0,s*.64);
    }
    for(let j=0;j<7;j++)k.ball(cream,3*Math.sin(j),3+j*.68,0,.29,.42,.35);
  }else if(i===4){
    for(let j=1;j<10;j++){
      const x=25*Math.sin(j*.628),z=25*Math.cos(j*.628);
      if(place(floor,'market-stall',x,0,z,[5.7,5.8,4],j*.628+Math.PI))continue;
      for(let n=-3;n<=3;n++)box(n%2?cream:rose,x+n*.74,4,z,.76,.6,4);
      box(mint,x,1,z,5,2,3);
      for(const s of [-2,2])disc(oak,x+s,2,z,.13,4,.13);
      ball(gold,x,5.5,z,.75,.96,.75);
    }
  }else if(i===5){
    for(let j=0;j<35;j++)ball(cream,27*Math.sin(j),1,27*Math.cos(j),3,2,3);
    for(const s of sites)ring(cream,s.x,2.4,s.z,2.6,2.6,.42);
    a.marker=tokenModel(T,floor,'quest-marker-diamond',0,3,0,1.84)||model(T,floor,0,3,0,m=>m.box(gold,0,0,0,1.25,1.25,.5,.78));
  }else if(i===6){
    k.disc(ink,0,0,0,7,1,7);k.ball(mint,0,.4,0,4,2.4,4);
    for(let j=0;j<16;j++)k.ball(c,6*Math.sin(j*.393),-.5,6*Math.cos(j*.393),.58,.58,.58);
    for(let j=0;j<33;j++)ball(c,1.2*Math.sin(j*.4)+j%2,.15,16-j,.23,.06,.41);
  }else{
    for(let j=1;j<20;j++){
      const x=24*Math.sin(j*.314),z=24*Math.cos(j*.314);
      if(z>0&&Math.abs(x)<10)continue;
      if(place(floor,'cherry-blossom-tree',x,0,z,10.5,j))continue;
      disc(oak,x,3,z,.5,6,.5);
      for(let q=0;q<4;q++)ball(q%2?0xff95ac:0xffcecb,x+Math.sin(q)*2,6+q*.52,z+Math.cos(q)*2,3.3,2.63,3.3);
    }
    for(let j=0;j<150;j++)k.ball(cream,22*Math.sin(j),j%14,23*Math.cos(j*1.73),.2,.09,.24);
  }
  k.finish();finish();
  const reward=['star-pickup','fantasy-diamond','magic-orb','seashell','game-token-set','energy-crystal','ringed-planet','daisy-patch'][i];
  const finds=sites.map(s=>tokenModel(T,floor,reward,s.x,1,s.z,1.89,c)||model(T,floor,s.x,1,s.z,b=>{
    if(i===3){
      b.disc(ink,0,.29,0,.1,1.36,.1);b.ball(cream,-.34,-.32,0,.51,.34,.22);
      b.box(gold,.31,.91,0,.7,.29,.18,-.33);
    }else if(i===4){
      b.box(rose,0,0,0,1.97,1.12,.16);b.box(cream,0,0,0,1.74,.88,.19);b.box(rose,0,0,0,.62,.62,.25,.78);
    }else if(i===6){
      b.ball(c,0,0,0,.62,.5,.23);
      for(const u of [-1,0,1])b.ball(c,u*.56,.69-.24*Math.abs(u),0,.24,.32,.19);
    }else specimen(b,[6,2,5,3,6,2,2,4][i],c);
  }));
  a.animate=(t,state)=>{
    if(i===3||i===6){
      moving.position.set(11*Math.sin(t*.19),8+Math.sin(t*.6),-8+6*Math.cos(t*.19));
      moving.rotation.y=i===6?t:t*.19;
    }else{moving.rotation.y=t*.14;moving.position.y=i===0||i===7?-(t*2%6):Math.sin(t);}
    finds.forEach((g,j)=>{g.visible=!(state.claimed&(1<<j));g.position.y=1.7+.33*Math.sin(t*2+j);g.rotation.y=t;});
  };
  return a;
}
export function campArt(T){
  const a=grove(T,16,'Starlight Square','Walk the runway, play music or build the lookout.',{x:0,z:18});
  a.scene.background.setHex(0x292450);a.scene.fog.color.copy(a.scene.background);
  const {floor,art:{box,disc,ball,finish}}=a;
  for(const s of [-1,1]){
    for(const side of [-1,1])box(s>0?rose:mint,13*s+1.67*side,2,0,6,.37,7,-side*.94);
    box(cream,s*4,.11,3,1,.16,13);
    for(let j=0;j<6;j++)ball(gold,s*4,.57,8-j*2,.41,.41,.41);
  }
  box(0xbd3e77,0,.11,3,7,.16,13);
  for(let j=0;j<12;j++)ball(oak,-9+2*Math.sin(j*.524),.4,9+2*Math.cos(j*.524),.6,.45,.6);
  const fire=model(T,floor,-9,0,9,k=>{
    for(const x of [-.78,0,.78])k.ball(x?rose:gold,x,1,0,.72,x?1:2,.9);
  });
  disc(cream,0,.06,-11,5,.13,5);finish();
  const sky=studio(T,floor);
  for(let i=0;i<96;i++)sky.ball(cream,38*Math.sin(i*2.4),4+i%20,38*Math.cos(i*2.4),.13,.13,.13);
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      sky.disc(oak,side*20,3,15-i*4,.14,6,.14);
      sky.ball(gold,side*20,6,15-i*4,.54,.62,.54);
    }
  }
  sky.finish();
  const parts=Array.from({length:8},(_,i)=>model(T,floor,0,0,-11,k=>{
    if(i<4)k.box(oak,i%2?3:-3,3,i<2?3:-3,.55,6,.55);
    else if(i===4)k.box(cream,0,6,0,8,.45,8);
    else if(i<7)k.box(mint,(i-5.5)*4,8.7,0,5.3,.58,9,i===5?.55:-.55);
    else{k.disc(oak,0,11,0,.19,4,.19);k.box(gold,1.3,12,0,2.6,1.6,.18);}
  }));
  const chest=place(floor,'magic-chest-glowing',0,0,0,[3.1,2.48,2.48])||model(T,floor,0,0,0,k=>{k.box(oak,0,.8,0,2.6,1.6,1.6);k.box(gold,0,1.44,0,2.7,.25,1.75);});
  a.animate=(t,state)=>{
    fire.scale.y=.92+.14*Math.sin(t*9);
    parts.forEach((p,i)=>p.visible=state.work>i);
    const next=caches[state.cache];chest.visible=!!next;if(next)chest.position.set(next.x,.06,next.z);
  };
  return a;
}

export function vehicle(T,parent,i){
  const rig=new T.Group();
  const [id,width,height,length,yaw,y]=[
    ['skateboard',2.23,.8,4.85,0,0],['bicycle',2,3.1,5.1,0,0],
    ['rowboat',4.6,1.27,6.68,0,-.24],['mine-cart-loaded',3.44,1.13,4,0,0],
    ['sky-glider-cozy',9,2.2,6,0,4.2],['rug',4,.32,5.5,0,1.45],
    ['hot-air-balloon',7.8,13,7.8,0,1.12],['wooden-toy-train',3,1.62,6,0,0]
  ][i];
  const mount=place(rig,id,0,y,0,[width,height,length],yaw);
  if(mount){
    mount.userData.passable=true;
    const [w,h,d]=mount.userData.dim,sideways=w>d&&i!==4&&i!==6;
    if(sideways)mount.rotation.y=Math.PI/2;
    mount.scale.set((sideways?length:width)/w,height/h,(sideways?width:length)/d);
    parent.add(rig);return rig;
  }
  return model(T,parent,0,0,0,({box,disc,ring,ball})=>{
    if(i===0||i===1||i===3||i===7){
      const bike=i===1;
      for(const z of [-1.34,1.34]){
        const size=bike?.83:.41;
        if(bike)ring(ink,0,size,z,size,size,.66,0,Math.PI/2);
        else for(const x of [-1.03,1.03])ring(ink,x,size,z,size,size,1,0,Math.PI/2);
      }
      if(bike){
        box(oak,0,1.49,0,1.38,.25,1.92);
        for(const s of [-1,1])box(rose,0,1.12,s*.7,.22,.25,1.75,0,0);
        for(const z of [-1.34,1.34])for(let n=0;n<8;n++){
          const a=n*.785;
          ball(cream,0,.83+.64*Math.sin(a),z+.64*Math.cos(a),.068,.068,.068);
        }
      }else box(i===0?rose:mint,0,.69,0,2.11,.24,4.26);
      if(bike){
        for(const z of [-1.34,1.34])disc(rose,0,1.39,z,.14,1.19,.14);
        disc(ink,0,2.38,1.41,.11,1.9,.11);box(oak,0,2.82,1.41,2.34,.18,.18);
      }else if(i!==0){
        for(const x of [-1.25,1.25])box(oak,x,1,0,.24,1.17,4.3);
        for(const z of [-2,2])box(i===7?rose:oak,0,1,z,2.6,1.17,.26);
        if(i===7){disc(ink,0,2,2.5,.43,2,.43);ball(gold,0,1,2.94,.37,.37,.37);}
      }
    }else if(i===2){
      ball(oak,0,.32,0,2.08,.54,3.55);
      for(const x of [-1.65,1.65])ball(cream,x,.66,0,.38,.39,2.39);
    }else if(i===4){
      for(const s of [-1,1])box(s<0?mint:gold,2.47*s,4.6,0,5.3,.24,3.9,-s*.18,s*.42);
      disc(oak,0,3.85,-1,.12,2,.12);
    }else if(i===5){
      box(gold,0,0,0,4,.21,5.5);box(0x9639b2,0,.13,0,3.6,.16,5);
      for(const x of [-1.6,1.6])box(rose,x,.26,0,.22,.15,4.84);
    }else{
      box(oak,0,.62,0,3.58,1.2,3.58);
      for(const x of [-1.62,1.62])for(const z of [-1.62,1.62])disc(gold,x,3.53,z,.09,5,.09);
      for(let j=0;j<12;j++)ball(j%2?cream:rose,2.54*Math.sin(j*.524),9.4,2.54*Math.cos(j*.524),1.65,4.45,1.65);
    }
  });
}
export function styleHat(T,parent,id){
  const headwear=new T.Group();
  if(place(headwear,['','top-hat','straw-hat','crown'][id],0,0,0,[1.17,1.07,1.17])){
    parent.add(headwear);return headwear;
  }
  return model(T,parent,0,0,0,k=>{
    if(id===1){k.disc(rose,0,0,0,1,.12,1);k.disc(ink,0,.37,0,.63,.74,.63);k.disc(gold,0,.2,0,.65,.13,.65);}
    if(id===2)for(let i=0;i<9;i++)k.ball(i%2?cream:rose,.83*Math.cos(i*.698),0,.83*Math.sin(i*.698),.34,.31,.31);
    if(id===3){k.disc(gold,0,0,0,.92,.32,.92);for(let i=0;i<6;i++)k.box(gold,.72*Math.cos(i*1.047),.2,.72*Math.sin(i*1.047),.55,.55,.4,.78);}
  });
}
export function wildlife(T,parent){
  const bird=tokenModel(T,parent,'cute-owl',0,0,0,1.84)||model(T,parent,0,0,0,k=>specimen(k,5,0x98543a));
  const box=place(parent,'wooden-crate',0,0,0,[3.58,2.43,3.55])||model(T,parent,0,0,0,k=>{
    for(const s of [-1,1]){
      k.box(0xbe8452,1.64*s,.9,0,.17,1.8,3.42);
      k.box(0xe7ac70,0,.9,s*1.7,3.45,1.8,.17);
      k.box(0xde9359,s*2.29,1.53,0,1.49,.1,3.3,-s*.4);
    }
  });
  const drops=model(T,parent,0,0,0,k=>{
    for(let j=0;j<16;j++)k.ball(0x8fe7ff,Math.sin(j*2.4)*2,j%4*.61,2*Math.cos(j*2.4),.11,.21,.11);
  });
  const squirrel=place(parent,'cute-squirrel',0,0,0,1.64)||model(T,parent,0,0,0,k=>{
    k.ball(oak,0,.67,0,.49,.69,.48);k.ball(0xb9612c,0,1.29,.29,.64,.55,.58);
    k.ball(0xb9612c,0,1,-.72,.47,.96,.41);
    for(const s of [-1,1]){k.ball(ink,.31*s,1.36,.77,.085,.12,.08);k.ball(oak,s*.34,1.79,.25,.19,.32,.16);}
  });
  return {bird,box,drops,squirrel};
}
