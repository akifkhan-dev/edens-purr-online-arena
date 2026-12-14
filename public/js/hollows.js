import {studio} from './island-art.js';
import {grove,label,buddy} from './willow-art.js';
import {burrows,opens} from './haven-rules.js';
import {dist} from './island-rules.js';

const gold=0xffba56,ink=0x2e2448,aqua=0x56eee1,stone=0x625181;
export function tunnels(T,world){
  const gates=burrows.map((p,i)=>{
    const g=new T.Group(),a=studio(T,g);
    world.add(g);g.position.set(p.x,0,p.z);
    a.box(ink,0,2,0,6,4,.5);
    for(let j=0;j<13;j++){
      const r=j*Math.PI/12;
      a.box(j%2?stone:0x8e7da8,3*Math.cos(r),2+3*Math.sin(r),0,1.1,.94,2,r);
    }
    for(const s of [-1,1]){
      a.box(stone,3*s,1,0,1,2,2);a.ball(gold,s*2,2,1,.32,.44,.32);
      a.box(ink,s*.94,.13,3,.17,.14,6);
    }
    for(let j=0;j<6;j++)a.box(0x884853,0,.06,j,3,.12,.44);
    a.finish();label(T,g,p.name,7).position.set(0,6.8,0);
    const light=new T.PointLight(aqua,3,8);light.position.set(0,3,2);g.add(light);
    return {g,light};
  });
  return (pos,weather)=>gates.forEach(({g,light},i)=>{
    g.visible=dist(pos,g.position)<52;light.visible=g.visible&&opens(i,weather);
  });
}

export function underground(T,index,pos,h,show,save,announce,bonus){
  const room=grove(T,28,'The Lantern Deep','Meet the three keepers, then search behind the waterfall.',burrows[index]);
  const {floor,art:a,scene}=room;
  scene.background.setHex(0x18112e);scene.fog.color.copy(scene.background);scene.fog.near=10;scene.fog.far=41;
  room.fill.color.setHex(0xb2adfa);
  a.disc(0x362451,0,.02,0,30,.04,30);
  const stops=[{x:-15,z:9},{x:0,z:-15},{x:15,z:9}];
  room.spawn={x:stops[index].x*.84,z:stops[index].z+5};

  for(let j=0;j<46;j++){
    const t=j*2.4,r=25+j%4,x=r*Math.sin(t),z=r*Math.cos(t);
    a.ball(stone,x,0,z,4,9+j%7,4);
    a.ball(ink,x,14,z,9,5,9);
    a.disc(aqua,x*.87,7+j%4,z*.87,.12,4,.12);
  }
  a.disc(ink,0,15,0,32,1,32);
  for(let j=0;j<28;j++){
    const x=-15+Math.sin(j*2.4)*(6+j%5),z=8+Math.cos(j*2.4)*(6+j%5),y=.8+(j%5)*.65;
    a.disc(0xe6c3ff,x,y/2,z,.29,y,.29);
    a.ball([0x65e6ef,0xe663ad,0xb281ff][j%3],x,y,z,y*.55+.4,y*.3+.19,y*.55+.4);
    for(const s of [-1,1])a.ball(0xffef9a,x+s*y*.24,y+y*.26,z,.19,.14,.19);
  }
  const spray=new T.Group();floor.add(spray);
  const water=studio(T,spray);
  for(let j=0;j<15;j++){
    const x=(j-7)*.8;
    a.disc(j%2?0x3095cd:0x57cbe9,x,5,-19,.58,10,.55);
    for(let k=0;k<4;k++)water.ball(aqua,x,k*2+(j%3)*.59,-18.4,.1,.49,.1);
    a.ball(0xbdeeff,x,.24,-18+.42*Math.sin(j),1,.54,1);
  }
  water.finish();a.disc(0x2974a3,0,.08,-18,8,.08,4);
  for(let j=0;j<72;j++){
    const r=j*Math.PI/36;
    for(const radius of [10,12])a.box(0xb69064,radius*Math.sin(r),.19,radius*Math.cos(r),1.1,.13,.18,0,r);
    a.box(ink,11*Math.sin(r),.1,11*Math.cos(r),.47,.18,3.2,0,r);
  }
  for(let j=0;j<6;j++){
    a.box(0x7a4b43,20,2,4+j*2,.58,4,.55);
    a.box(0x98594a,16,4,4+j*2,9,.46,.63);
  }
  const cart=new T.Group();floor.add(cart);
  const rail=studio(T,cart);rail.box(0xbd5940,0,.55,0,2.8,.72,3.25);
  for(const s of [-1,1])rail.box(gold,s*1.32,1,0,.19,.43,3.29);
  rail.finish();
  const keepers=stops.map((p,i)=>{
    const pet=buddy(T,[0,3,5][i]);floor.add(pet);pet.position.set(p.x,0,p.z);
    const light=new T.PointLight([0xee6ae4,aqua,gold][i],12,14);
    light.position.set(p.x,4,p.z);scene.add(light);
    label(T,pet,['Mallow','Mist','Copper'][i],4).position.y=3;
    return pet;
  });
  for(const s of [-1,1]){
    const x=s*6;
    a.disc(stone,x,1,0,2,2,2);a.ball(stone,x,3,0,1.42,1.8,1.2);
    a.ball(0x9383b9,x,5,0,1.87,1.52,1.4);
    for(const side of [-1,1]){
      a.box(stone,x+side*1.12,6.2,0,1.1,1.1,.86,.78);
      a.ball(gold,x+side*.68,5,1.31,.28,.17,.09);
    }
  }
  const treasure={x:0,z:-22};
  a.box(0x9b4947,0,.75,-22,3,1.5,2);a.box(gold,0,1.42,-22,3.2,.28,2.1);
  a.finish();
  let ride=0;
  room.move=(time,dt)=>{
    keepers.forEach((pet,i)=>{pet.position.y=.35+.3*Math.sin(time*2+i);pet.rotation.y=Math.atan2(pos.x-pet.position.x,pos.z-pet.position.z);});
    spray.position.y=1-(time*4%2);
    if(ride)ride=Math.max(0,ride-dt);
    const angle=ride?-ride*Math.PI/5:0;
    cart.position.set(Math.sin(angle)*11,0,Math.cos(angle)*11);cart.rotation.y=angle;
    if(ride){pos.copy(cart.position);pos.y=1;}
  };
  room.prompt=()=>{
    if(ride)return show('Old railway · '+Math.ceil(ride)+' s','Hop off',()=>ride=0);
    if(dist(pos,cart.position)<3)return show('Abandoned railway','Ride',()=>ride=10);
    const i=stops.findIndex(p=>dist(p,pos)<3.6);
    if(i>=0){
      const line=['A golden seed sleeps behind the falls.','Two stone cats guard the secret.','The old rails still run!'][i];
      return show(line,h.visits&(1<<i)?'Say hello':'Befriend',()=>{
        if(h.visits&(1<<i))return announce(line);
        if(save(()=>h.visits|=1<<i,25))announce('Keeper found · +25 pts');
      });
    }
    if(dist(pos,treasure)<3){
      if(h.visits!==7)return show('Find all three keepers');
      if(h.relics&1)return show('The moon orchid is growing again');
      return show('Lost seed vault','Unlock',()=>{
        if(save(()=>{h.relics|=1;h.seeds[4]+=3;},150)){
          bonus(7);announce('Three moon orchid seeds · +150 pts');
        }
      });
    }
    show('Keepers '+stops.filter((p,i)=>h.visits&(1<<i)).length+'/3 · '+(h.visits===7?'Behind the falls':'Look for lanterns'));
  };
  return room;
}
