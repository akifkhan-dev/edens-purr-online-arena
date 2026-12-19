import {tokenModel} from './world-models.js';
import {place} from './world-models.js';
import {label} from './willow-art.js';
import {dist} from './island-rules.js';

const mint=0x54f5c2,gold=0xffc247,rose=0xff547e,cream=0xffefcd,ink=0x27204b;
const polar=(angle,r)=>({x:r*Math.sin(angle),z:r*Math.cos(angle)});
export const track=Array.from({length:12},(_,i)=>polar(i*Math.PI/6,16));
export const bends=[0,-5,5,0,5,-5,0,5,-5,0];
export function nightGame({i,T,room,cat,part,kitten,near,hud,end,elapsed,ping,announce}){
  const {floor,art:{box,ball,disc,ring}}=room,pos=cat.position;
  const text=(name,x,z,y=4)=>label(T,floor,name,5).position.set(x,y,z);
  const crystal=(p,color)=>tokenModel(T,floor,'power-up-orb',p.x,1.5,p.z,2.15,color)||part(p.x,1.5,p.z,k=>{
    k.box(color,0,0,0,1.12,1.12,1.12,.785);
    k.ring(cream,0,0,0,1.05,1.05,1.05);
  });
  let init=()=>{},update=()=>{},prompt=()=>{},cleanup=()=>{};
  let score=0,mistakes=0;
  if(i===10){
    for(let j=-6;j<=6;j++){
      box(0x483674,j*4,.095,0,.045,.025,40);
      box(0x483674,0,.095,j*4,40,.025,.045);
    }
    const dot=part(0,.17,0,k=>{k.ball(0xff1234,0,0,0,.83,.21,.83);k.ring(0xff7191,0,0,0,1.4,1.4,.4);});
    const light=new T.PointLight(0xff1234,6,5);light.position.y=.85;dot.add(light);
    let phase=0;
    init=()=>phase=Math.random()*6;
    update=(t,dt)=>{
      phase+=dt*(.36+score*.027);
      dot.position.set(14*Math.sin(phase),.22,11*Math.cos(phase*1.62));
      dot.rotation.x=Math.PI/2;
    };
    prompt=()=>hud(score+'/6 · '+Math.ceil(dist(pos,dot.position))+' m',near(dot.position,3)?'Swat':'',()=>{
      ping();phase+=1.5;if(++score===6)end(true,'Laser caught');
    });
  }
  if(i===11){
    disc(ink,0,.11,0,20,.06,20);disc(0x448c70,0,.15,0,11,.06,11);
    for(let j=0;j<48;j++){
      const a=j*Math.PI/24,p=polar(a,21);
      box(j%2?rose:cream,p.x,.48,p.z,2.55,.86,.74,0,a);
    }
    const gates=track.map((p,j)=>{
      const g=part(p.x,0,p.z,k=>{
        for(const s of [-1,1])k.box(gold,s*3.8,2,0,.31,4,.31);
        k.box(mint,0,4,0,8,.52,.3);
      });g.rotation.y=j*Math.PI/6+Math.PI/2;return g;
    });
    function kart(c){
      const body=new T.Group();
      if(place(body,'go-kart',0,.07,0,[3.2,2.4,4.2])){
        floor.add(body);return body;
      }
      return part(0,0,0,k=>{
        k.box(c,0,.64,0,2.6,.78,3.7);k.box(cream,0,1,1.42,2.54,.4,.5);
        for(const x of [-1.31,1.31])for(const z of [-1.12,1.12])k.ball(ink,x,.54,z,.4,.55,.55);
      });
    }
    const car=kart(rose),bot=kart(mint),driver=kitten(T,0xe48b43);
    bot.add(driver);driver.position.y=1;
    room.spawn={...track[0]};
    init=()=>{car.visible=bot.visible=true;gates.forEach(g=>g.visible=false);gates[1].visible=true;};
    update=()=>{
      const a=elapsed()*Math.PI/23,p=polar(a,15);
      bot.position.set(p.x,0,p.z);bot.rotation.y=a+Math.PI/2;
      const r=Math.hypot(pos.x,pos.z);
      if(r<12||r>19.4){const v=Math.max(12,Math.min(19.4,r));pos.x*=v/(r||1);pos.z*=v/(r||1);}
      car.position.copy(pos);car.rotation.y=cat.rotationY;
      const j=(score+1)%12;
      if(near(track[j],3.9)){
        ping();gates[j].visible=false;
        if(++score===24)return end(true,'Finish line');
        gates[(j+1)%12].visible=true;
      }
    };
    room.after=()=>{if(car.visible)cat.visualGroup.position.y+=.74;};
    cleanup=()=>{car.visible=bot.visible=false;};
    prompt=()=>hud('Lap '+(1+Math.floor(score/12))+'/2 · '+score%12+'/12 · Follow the mint arch');
  }
  if([12,15,16].includes(i)){
    const kitchen=i===12,detective=i===15;
    const names=kitchen?['Bread','Milk','Berry','Oven']:detective?['Library','Window','Desk','Rug']:['Moon','Leaf','Sun','Star'];
    (floor.userData.barriers??=[]).push([0,-18,45,1,0,8]);
    const sites=[[-11,0],[-6,-12],[6,-12],[11,0]].map(([x,z],j)=>{
      const c=[0x956adb,mint,gold,rose][j];
      floor.userData.barriers.push([x,z,5.3,3.2,0,2.18]);
      box(kitchen?cream:0x754c51,x,1,z,5,2,3);
      box(c,x,2,z,5.3,.25,3.2);
      const model=(kitchen?['bread-loaf-basket','milk-bottle','strawberry','oven']:detective?
        ['book-stack','window','scroll','rug']:['ringed-planet','leaf','star-lantern','star-pickup'])[j];
      const display=place(floor,model,x,2.13,z,[2.66,1.97,2.34]);
      if(display)display.userData.passable=true;
      else if(kitchen){
        if(j===3){box(ink,x,1,z+1.51,3,1.65,.1);box(gold,x,1,z+1.6,2,1,.1);}
        else{disc(j===2?rose:cream,x,2.9,z,1,1.55,1);disc(c,x,3.7,z,1.1,.22,1.1);}
      }else if(detective){
        for(let n=-2;n<=2;n++)box(n%2?c:cream,x+n*.68,3,z,.62,1.7,1.1);
      }else ring(c,x,3,z,1,1,1);
      text(names[j],x,z,5);return {x,z};
    });
    for(let j=-4;j<=4;j++){
      box(j%2?0x433655:0x352b4d,j*5,4,-18,5,8,1);
      box(gold,j*5,6,-17.42,1.6,.34,.12);
    }
    let pattern,preview,round;
    const shuffle=()=>{
      const pool=[0,1,2,3];pattern=[];
      while(pool.length)pattern.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
      if(kitchen)pattern=pattern.filter(n=>n!==3).concat(3);
      preview=elapsed()+6;score=0;
    };
    init=()=>{round=0;shuffle();};
    const kittenFound=kitten(T,0xff9b75);floor.add(kittenFound);kittenFound.position.set(0,0,-6);
    kittenFound.visible=false;
    const start=init;init=()=>{kittenFound.visible=false;start();};
    prompt=()=>{
      const j=sites.findIndex(p=>near(p,4));
      const target=pattern[score];
      if(!kitchen&&!detective&&elapsed()<preview)return hud('Remember · '+pattern.map(n=>names[n]).join(' → '));
      const clues=['Where stories sleep','Where daylight enters','Where letters are written','Soft beneath your paws'];
      const line=kitchen?'Recipe '+(round+1)+'/2 · '+names[target]:detective?clues[target]:'Recall the sequence';
      hud(line+' · '+score+'/4',j<0?'':kitchen?'Use':detective?'Inspect':'Press',()=>{
        if(j!==target){
          if(++mistakes===4)return end(false,'Four mistakes');
          if(!kitchen&&!detective){score=0;preview=elapsed()+4;}
          announce('Try another · '+(4-mistakes)+' chances');return;
        }
        ping();if(++score!==4)return;
        if(kitchen&&++round<2){shuffle();return;}
        if(detective)kittenFound.visible=true;
        end(true,detective?'Kitten found!':kitchen?'Dinner served!':'Door unlocked!');
      });
    };

  }
  if(i===13){
    const pearls=[];
    for(let j=0;j<24;j++){
      const p=polar(j*Math.PI/12,20);
      for(let n=-2;n<=2;n++)ball(j%2?0xf07391:mint,p.x+n*.45,1.4,p.z,.35,1.6+.7*Math.sin(j+n),.45,n*.25);
      if(j%4===0)pearls.push(crystal(polar(j*Math.PI/12,14),cream));
    }
    const fish=Array.from({length:9},(_,j)=>tokenModel(T,floor,'low-poly-clownfish',0,0,0,2.35,j%2?gold:0x41becd)||part(0,0,0,k=>{
      k.ball(j%2?gold:0x41becd,0,0,0,1,.54,.43);k.box(rose,-1,0,0,.6,.64,.13,.785);
      k.ball(ink,.48,.11,.4,.11,.11,.1);
    }));
    init=()=>pearls.forEach(g=>g.visible=true);
    update=t=>{
      fish.forEach((g,j)=>{const a=t*.5+j;g.position.set(Math.sin(a)*(8+j),3+j%4,Math.cos(a)*(8+j));g.rotation.y=a;});
      pearls.forEach((g,j)=>{g.position.y=1.4+.48*Math.sin(j+t*2);g.rotation.y=t;});
    };
    prompt=()=>{
      const g=pearls.find(p=>p.visible&&near(p.position,3.7));
      const d=Math.min(...pearls.filter(p=>p.visible).map(p=>dist(p.position,pos)));
      hud(score+'/6 · Nearest pearl '+Math.ceil(d)+' m',g?'Dive':'',()=>{g.visible=false;ping();if(++score===6)end(true,'Pearls recovered');});
    };
  }
  if(i===17||i===18){
    const sky=i===18;
    const ride=part(0,0,0,k=>{
      if(sky)for(const s of [-1,1])k.ball(cream,2*s,1,0,2.4,.24,1.2,.23*s);
      else{
        k.box(0x994f37,0,.75,0,3,.97,3);
        for(const s of [-1,1])k.box(gold,s*1.45,1.44,0,.22,.6,3);
      }
    });
    for(let j=-5;j<=5;j++){
      if(sky)for(const s of [-1,1])ball(cream,17*s,2+j%3,j*4,5,2.7,4);
      else{
        box(0x906043,0,.17,j*4,17,.17,.52);
        for(const x of [-6,-4,-1,1,4,6])box(ink,x,.26,j*4,.18,.2,4);
        for(const x of [-13,13])ball(0x573761,x,1,j*4,4,6,3);
      }
    }
    const obstacles=bends.map((x,j)=>part(x,0,0,k=>{
      if(sky)k.ring(gold,0,2.6,0,3.4,3.4,3.4);
      else{ k.box(0xad363e,0,1.25,0,4,2.5,1);k.box(cream,0,1.35,.6,4,.4,.12,.36); }
    }));
    let passed;
    init=()=>{passed=0;ride.visible=true;};
    update=t=>{
      pos.z=10;cat.velocity.z=0;pos.x=Math.max(-6,Math.min(6,pos.x));
      ride.position.copy(pos);
      obstacles.forEach((g,j)=>{
        g.position.z=10+(elapsed()-3-j*2.55)*10;g.visible=g.position.z>-23&&g.position.z<15;
        if(sky)g.position.x=bends[j]+.83*Math.sin(t+j);
        if(j!==passed||g.position.z<10)return;
        const d=Math.abs(g.position.x-pos.x);
        if(sky?d<2.9:d>2.7){score++;ping();}else announce(sky?'Missed the hoop':'Cart bumped!');
        if(++passed===10)end(score>=8,score+'/10 · Need eight');
      });
    };
    room.after=()=>{if(ride.visible)cat.visualGroup.position.y+=sky?.56:1.18;};
    cleanup=()=>ride.visible=false;
    prompt=()=>hud(score+'/'+passed+' · '+(sky?'Fly through rings':'Dodge barriers'));
  }
  if(i===19){
    const snoozers=[];
    for(let j=0;j<5;j++){
      const z=12-j*6;
      box(0x412f61,0,.13,z,21,.15,5.7);
      for(const x of [-11,11]){(floor.userData.barriers??=[]).push([x,z,1,6,0,4]);box(0x6b466c,x,2,z,1,4,6);ball(gold,x,4,z,.55,.55,.55);}
      const npc=kitten(T,0xf4c584);floor.add(npc);npc.scale.set(1.6,.83,1.6);npc.position.set(0,.19,z);
      snoozers.push(npc);
    }
    text('EXIT',0,-18);
    let safe=0;
    update=t=>{
      pos.x=Math.max(-9,Math.min(9,pos.x));
      snoozers.forEach((n,j)=>{
        n.position.x=5*Math.sin(t*1.15+j*2);
        if(t>safe&&near(n.position,4.1)){
          safe=t+1.2;pos.set(0,0,18);cat.velocity.set(0,0,0);announce('You woke a cat!');
          if(++mistakes===3)end(false,'Too noisy');
        }
      });
      if(pos.z< -16&&Math.abs(pos.x)<4)end(true,'Quiet paws!');
    };
    init=()=>safe=0;
    prompt=()=>hud((3-mistakes)+' chances · Slip past the cats to EXIT');
  }
  const begin=init;
  return {init(){score=mistakes=0;begin();},update,prompt,cleanup};
}
