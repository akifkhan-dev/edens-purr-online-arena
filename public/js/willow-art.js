import {place} from './world-models.js';
import {studio,cottage} from './island-art.js';
import {people,routine} from './life-rules.js';
import {dist,cycle,unpack} from './island-rules.js';
const mint=0x268675,ink=0x30213c,cream=0xffe6b8,gold=0xffbe3e,oak=0x79432e,rose=0xe7586b;
export const station={x:0,z:-45},gate={x:0,z:50};
export function label(T,parent,text,w=6){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=84;
  const c=canvas.getContext('2d');c.fillStyle='#352642';c.beginPath();c.roundRect(1,1,382,82,38);c.fill();
  c.fillStyle='#ffedbf';c.font='bold 46px sans-serif';c.textAlign='center';c.fillText(text,192,59,350);
  const map=new T.CanvasTexture(canvas),m=new T.SpriteMaterial({map});
  m.userData.ownsMap=true;
  const s=new T.Sprite(m);s.scale.set(w,w*.22,1);parent.add(s);return s;
}
export {buddy} from './creatures.js';
export function grove(T,id,name,hint,where){
  const scene=new T.Scene(),floor=new T.Group();
  floor.userData.blocks=[];scene.add(floor);
  const sun=new T.DirectionalLight(0xffedcd,1.15);sun.position.set(-12,22,11);
  const fill=new T.HemisphereLight(0xfffbec,0xd2c8ff,1);
  scene.add(sun,fill);
  scene.background=new T.Color(id===12?0x483969:0x98dce6);
  scene.fog=new T.Fog(scene.background,26,68);
  const art=studio(T,floor);
  art.disc(id===12?0x4d7e8a:0x7eba74,0,-.32,0,31,.64,31);
  for(let j=0;j<32;j++){
    const a=j*Math.PI/16,x=Math.sin(a)*30,z=Math.cos(a)*30;
    if(z>19&&Math.abs(x)<13)continue;
    if(j%4===0&&place(floor,id===12?'enchanted-glowing-tree':j%8?'pine-tree':'oak-tree',x,.04,z,7+j%5,a))continue;
    art.ball(id===12?0x8871ce:mint,x,1,z,3,2+j%4,3);
    art.ball(gold,x,2.1+j%2,z+2,.38,.38,.38);
  }
  return {scene,art,floor,fill,r:{id,name,hint,x:0,z:0},spawn:{x:0,z:18},returnPose:{x:where.x,z:where.z+5,yaw:0,pitch:.42,heading:Math.PI}};
}
export function town(T,kitten,clock,pos,show,talk){
  const town=grove(T,11,'Willow Village','Visit the shop cats. They stroll at lunch and sleep after dusk.',station);
  const {floor,art:{box,disc,ball,finish}}=town;
  box(0xe4b47b,0,.015,2,7,.03,44);
  for(const z of [-7,12])box(0xe4b47b,0,.045,z,43,.05,5);
  if(!place(floor,'fountain',0,.12,-1,[7.6,5,7.6])){
  disc(oak,0,.1,-1,3.7,.35,3.7);disc(0x37bade,0,.32,-1,3.4,.17,3.4);
  disc(cream,0,1,-1,.55,2,.55);ball(gold,0,2.42,-1,1.1,1.1,1.1);
  }
  floor.userData.blocks.push({x:0,z:-1,radius:4});
  const residents=people.map(p=>{
    const {x,z,i}=p,c=[rose,0x3883ad,0xb474bb,oak,0x996345,mint,0x414686][i];
    const base=z-2;
    const shop=['bakery','fishing-hut','flower-shop','watermill','mansion','tea-house','clock-tower'][i];
    const building=place(floor,shop,x,.05,base,[10.25,13.2,8.14]);
    const sign=label(T,floor,p.shop);sign.position.set(x,5.32,base+3.83);
    if(i===1)place(floor,'fish-bowl',x+2.23,.08,base+4.47,1.33);
    if(!building){
    box(cream,x,2.8,base,8,5.6,6);

    for(const s of [-1,1]){
      box(c,x+s*2.12,6.4,base,5.3,.6,7.4,-s*.46);
      box(oak,x+s*2.55,2.34,base+3.06,1.96,2.36,.18);
      box(gold,x+s*2.55,2.34,base+3.2,1.56,1.9,.12);
      box(oak,x+s*2.55,2.34,base+3.29,.1,2,.12);
      ball(mint,x+s*3.3,.56,base+3.38,1,.77,.93);
    }
    box(c,x,1.7,base+3.1,2.1,3.4,.36);ball(gold,x+.7,1.72,base+3.39,.16,.16,.16);
    for(let n=-4;n<=4;n++)box(n%2?c:cream,x+n*.87,4.28,base+3.71,.88,.36,1.75);

    // Different silhouettes identify each building from across the square.
    if(i===4){
      for(const u of [-3.2,-1.5,1.5,3.2])disc(cream,x+u,2,base+3.95,.27,4,.27);
      ball(gold,x,7.35,base,1.32,1.32,1.32);
    }else if(i===5||i===0){
      box(oak,x-2.7,6.84,base,1.13,3,1.15);
      for(let j=0;j<3;j++)ball(cream,x-2.8+j*.47,8.87+j*.61,base,.38+j*.15,.43,.48);
      for(const u of [-2.5,2.5]){
        disc(oak,x+u,.58,z+3,.2,1.1,.2);disc(c,x+u,1.13,z+3,.96,.14,.96);
        disc(cream,x+u,1.39,z+3,.24,.4,.24);
      }
    }else if(i===6){
      box(c,x,7,base,3.2,4,3.2);box(oak,x,9,base,3.72,.35,3.72);
      ball(cream,x,7.6,base+1.65,1.08,1.08,.21);
      box(ink,x,7.95,base+1.9,.15,.73,.1);box(ink,x+.27,7.59,base+1.9,.68,.12,.1);
    }
    }else{
      for(const side of [-1,1])place(floor,'flower-planter',x+side*3.3,.08,base+3.5,[2.4,1.45,1.22]);
    }
    if(!building)floor.userData.blocks.push({x,z:base,radius:4.5});
    const g=kitten(T,[0xd98045,0x57729d,0xffedcb,0x654235,0x9587b6,0xe1af80,ink][i]);floor.add(g);
    const tag=label(T,floor,p.name,3.25);
    return {p,g,tag,sign};
  });
  for(const x of [-8,8,-16,16])for(const z of [16,-3]){
    if(!place(floor,'lantern-post',x,0,z,4.6)){
      disc(ink,x,2,z,.13,4,.13);ball(gold,x,4,z,.58,.64,.58);
    }
    if(place(floor,'flower-planter',x,.09,z+.66,[2.8,1.2,1.2]))continue;
    for(let i=-2;i<=2;i++){
      ball(mint,x+i*.51,.28,z,.57,.51,.56);
      ball(i%2?rose:cream,x+i*.48,.78,z,.29,.25,.32);
    }
  }
  // Station platform and a small steam engine beside the ticket office.
  place(floor,'station-clock',16,.08,9,4.8);
  place(floor,'park-bench',-12,.07,17,2.37,-.45);
  place(floor,'spring-flower-cart',-18,.09,1,4,.66);
  place(floor,'village-well',-17,.08,9,5,.4);
  place(floor,'sakura-tree-large',-17,.08,16,11.4,.6);
  place(floor,'garden-trellis',-16,.12,-3,3);
  for(const s of [-1,1])place(floor,'bush',s*12,.05,16,1.4);
  if(place(floor,'steam-train',20.5,.17,2,[4.2,6.5,21])){
    for(let j=-3;j<=3;j++)place(floor,'railway-track',20.5,.04,j*4,[4.25,.38,4.2]);
  }else{
  for(const x of [19,22])box(ink,x,.1,0,.18,.16,32);
  box(mint,20.5,1.87,4,3.65,2.35,8);box(rose,20.5,4,2,4.15,2.48,3.7);
  disc(ink,20.5,4,6,1,2,1);
  for(const x of [18.55,22.45])for(const z of [1,4,7])ball(ink,x,1,z,.46,1.1,1.1);
  }
  finish();
  let near;
  town.move=t=>{
    const time=cycle(clock());
    town.fill.intensity=time.night?.45:1;
    town.scene.background.setHex(time.night?0x342e59:0x98dce6);town.scene.fog.color.copy(town.scene.background);
    near=null;
    for(const a of residents){
      const {p,g,tag}=a,u=routine(p,time.minute);
      g.position.set(u.x,.08,u.z);
      g.scale.set(1.27,u.sleep?.61+.015*Math.sin(t*2):1.27,1.27);
      const moving=a.status&&dist(a.status,u)>.0001;
      if(moving)g.rotation.y=Math.atan2(u.x-a.status.x,u.z-a.status.z);
      else if(dist(pos,u)<5)g.rotation.y=Math.atan2(pos.x-u.x,pos.z-u.z);
      tag.position.set(u.x,u.sleep?1.97:3.4,u.z);tag.visible=dist(pos,u)<13;
      a.sign.visible=dist(pos,p)<24;
      a.status=u;
      if(dist(pos,u)<3.8&&(!near||dist(pos,u)<dist(pos,near.status)))near=a;
    }
  };
  town.prompt=()=>{
    const a=near;
    if(a)show(a.p.name+' · '+a.status.label,a.status.sleep?'Wake gently':'Talk',()=>talk(a.p));
    else if(Math.abs(pos.x)>18&&Math.abs(pos.z-4)<6)show('Willow railway','Tickets',()=>talk(people[6]));
  };
  return town;
}
export function seventh(T,kitten,pos,show,end){
  const island=grove(T,12,'The Seventh Island','Follow the lanterns to Nyx at the old observatory.',gate);
  const {art:{box,ball,disc,ring,finish},floor}=island;
  for(let i=0;i<16;i++){
    box(0x9992c3,0,.05,17-i*1.8,5,.15,1.7);
    for(const s of [-1,1]){
      const x=s*(9+i%3),z=20-i*2.6;
      disc(0x7778a4,x,3,z,1.22,6,1.22);
      box(cream,x,6,z,3,.65,3);ball(gold,x,7,z,.82,.82,.82);
      ball(mint,s*3,.44,17-i*1.8,.36,.46,.36);
    }
  }
  for(let i=0;i<6;i++)ball(gold,6*Math.sin(i*1.047),6+6*Math.cos(i*1.047),-16,.85,.85,.85);
  ring(cream,0,6,-16,6,6,1);
  for(let i=0;i<90;i++)ball(cream,32*Math.sin(i),8+i%17,32*Math.cos(i),.1,.1,.1);
  const nyx=kitten(T,0x20182e);floor.add(nyx);nyx.scale.setScalar(1.6);nyx.position.z=-9;
  label(T,floor,'Nyx',3.5).position.set(0,4,-9);
  finish();island.prompt=()=>{if(dist(pos,nyx.position)<4)show('Nyx · Keeper of the crossing','Listen',end);};
  return island;
}
export function gathering(T,items,code){
  const party=grove(T,13,'Housewarming · '+code,'Share this code with friends on your server. Leave to end your visit.',{x:0,z:2});
  const house=cottage(T,unpack(items));party.floor.add(house);
  for(let i=-6;i<=6;i++)party.art.ball(i%2?gold:rose,i*1.8,6+.04*i*i,1,.43,.59,.44);
  party.art.finish();party.prompt=()=>{};
  party.move=t=>house.userData.live?.(t);
  return party;
}

export function archive(T,kitten,pos,show,read,clock){
  const room=grove(T,14,'Under the museum','The keepers turn at midnight. Find the torn diary.',station);
  const {art:{box,ball,finish},floor}=room;
  room.scene.background.setHex(0x302546);room.scene.fog.color.copy(room.scene.background);
  box(0x6f5c85,0,.025,0,45,.05,45);
  for(let x=-20;x<=20;x+=4){
    for(const side of [-1,1]){
      box(ink,side*22,5,x,2,11,4);
      box(ink,x,5,side*22,4,11,2);
    }
    for(let i=0;i<4;i++)box(oak,x,2*i,-20,4,.36,1.3);
    for(let j=0;j<5;j++)box(j%2?rose:mint,x+j*.65-1.3,2.95,-20,.55,1.66,.79);
  }
  const keepers=[-7,7].map(x=>{
    const g=kitten(T,0x9e92ac);g.scale.setScalar(3);g.position.set(x,1,0);
    box(oak,x,.5,0,5,1,5);floor.add(g);return g;
  });
  box(oak,0,1,-6,4,2,3);box(cream,0,2.1,-6,2.6,.2,2);
  for(let i=0;i<4;i++)box(ink,0,2.22,-6.6+i*.4,1.74,.03,.12);
  ball(gold,0,3.64,-6,.52,.52,.52);finish();
  room.move=()=>{
    const minute=cycle(clock()).minute;
    keepers.forEach((g,i)=>g.rotation.y=(i?-1:1)*Math.min(1,minute/8,(1440-minute)/8)*1.54);
    pos.x=Math.max(-19,Math.min(19,pos.x));pos.z=Math.max(-18,Math.min(19,pos.z));
  };
  room.prompt=()=>{if(dist(pos,{x:0,z:-6})<4)show('A torn diary','Read',read);};
  return room;
}
