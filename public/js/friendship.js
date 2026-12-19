import {place} from './world-models.js';
import {tokenModel} from './world-models.js';
import {studio} from './island-art.js';
import {dist} from './island-rules.js';
import {elevation} from './relief.js';

// Each walk ends with a short landmark activity. The saved step points to
// the destination, so reopening a slot never requires tracking a moving NPC.
export function guideWalk({T,world,pos,show,actions,audio,guide,path,finish,tint}){
  const group=new T.Group();world.add(group);
  const kit=(draw)=>{
    const g=new T.Group(),a=studio(T,g);draw(a);a.finish();group.add(g);return g;
  };
  const chest=place(group,'magic-chest-glowing',0,0,0,[2.4,2,1.8])||kit(a=>{
    a.box(0x8d4531,0,.48,0,1.85,.94,1.15);
    a.ball(0xac5939,0,.94,0,.95,.51,.59);
    for(const x of [-.67,.67])a.box(0xffcd55,x,.59,0,.16,1.18,1.19);
    a.box(0xffce55,0,.76,.62,.4,.45,.12);
  });
  const pointer=tokenModel(T,group,'quest-marker-diamond',0,0,0,1.35)||kit(a=>{
    for(const s of [-1,1])a.box(0xffce43,s*.21,0,0,.64,.18,.25,s*.74);
  });
  const marks=[0,1,2].map(i=>[2,3,4,5].map(task=>
    tokenModel(T,group,['sunflower','fairy-lantern','magic-orb','lantern'][task-2],0,0,0,1.64,[0xff9d41,0x62fcce,0xff92d8][i])||kit(a=>{
    const color=[0xff9d41,0x62fcce,0xff92d8][i];
    if(task===2){
      a.disc(0x268675,0,-.53,0,.06,1.06,.06);
      a.ball(color,0,0,0,.38,.38,.29);
      for(let j=0;j<5;j++)a.ball(0xffefd4,.45*Math.sin(j*1.257),.45*Math.cos(j*1.257),0,.26,.26,.18);
    }else if(task===3){
      a.disc(0x845739,0,.77,0,.76,.15,.76);
      for(let j=0;j<6;j++){
        const h=.84+j*.13;
        a.disc(color,.51*Math.sin(j*1.047),.7-h/2,.51*Math.cos(j*1.047),.09,h,.09);
      }
      a.ball(0xffdc54,0,-.25,0,.29,.28,.29);
    }else if(task===4){
      a.ball(0xfff8b6,0,0,0,.26,.27,.25);
      a.ring(color,0,0,0,.48,.48,.48);
      for(const s of [-1,1])a.ball(color,s*.48,.19,0,.35,.14,.13,s*.63);
    }else{
      a.ball(color,0,0,0,.49,.68,.49);
      for(const s of [-1,1])a.disc(0x744129,0,s*.53,0,.43,.16,.43);
      a.ring(0xffc958,0,.77,0,.21,.24,.21);
    }
  })));
  const dirt=kit(a=>{for(let i=0;i<10;i++)a.ball(0xb47448,Math.sin(i)*.56,.09,Math.cos(i)*.5,.66,.2,.45);});
  const prints=kit(a=>{for(let j=0;j<18;j++){
    const x=j%2?.23:-.23;
    a.ball(tint,x,.12,j,.2,.045,.21);
    for(const dx of [-.17,0,.17])a.ball(tint,x+dx,.12,j+.24,.066,.037,.066);
  }});
  const names=['','Dig up the chest','Pick three flowers','Ring the chimes in order','Catch three drifting lights','Wake the star lanterns'];
  const verbs=['','Dig','Pick','Chime','Catch','Light'];
  let last=-1,index=0,travel=0,count=0,started=-1,time=0,origin,active=false;
  function tick(t,dt,i,pending){
    index=i;time=t;
    const p=path[i],prev=path[i-1]||p;
    if(last!==i){
      travel=last===i-1&&i>0?dist(prev,p):0;
      last=i;started=-1;count=0;
    }
    const d=dist(prev,p)||1;
    // Wait for a distracted player. Approaching the destination also resumes the walk.
    if(dist(pos,guide.position)<14||dist(pos,p)<travel+2)travel=Math.max(0,travel-dt*4.7);
    const u=travel/d,x=p.x+(prev.x-p.x)*u,z=p.z+(prev.z-p.z)*u;
    guide.position.set(x,elevation(x,z)+.045,z);
    guide.rotation.y=travel?Math.atan2(p.x-prev.x,p.z-prev.z):Math.atan2(pos.x-x,pos.z-z);
    active=!!pending&&travel===0;
    group.visible=guide.visible&&(active||travel>0);
    prints.visible=travel>0||active;
    prints.position.set(prev.x,0,prev.z);prints.rotation.y=Math.atan2(p.x-prev.x,p.z-prev.z);
    prints.scale.z=(d-travel)/18;
    if(active&&started>=0&&dist(origin,pos)>1.8&&time-started<1.46)started=-1;
    dirt.visible=active&&i===1;
    dirt.position.set(p.x+2,0,p.z);
    chest.visible=dirt.visible&&started>=0;
    chest.position.set(p.x+2,started<0?0:Math.min(0,(time-started-1.3)*1.4),p.z);
    pointer.visible=active;
    if(dirt.visible)pointer.position.set(p.x+2,2+.16*Math.sin(t*4),p.z);
    pointer.rotation.y=Math.atan2(pos.x-pointer.position.x,pos.z-pointer.position.z);
    marks.forEach((set,k)=>{
      set.forEach((g,j)=>g.visible=active&&j+2===i&&k>=count&&(i!==3||k===count));
      const g=set[i-2];
      if(!g?.visible)return;
      const angle=k*2.094+(i===4?t*.56:0),r=i===4?4.4:3.6;
      g.position.set(p.x+r*Math.cos(angle),.94+.34*Math.sin(t*3+k),p.z+r*Math.sin(angle));
      g.rotation.y=i===2?Math.atan2(pos.x-g.position.x,pos.z-g.position.z):t;
      if(k===count)pointer.position.copy(g.position).y+=1.48;
    });
  }
  function interact(){
    if(!guide.visible||!index)return false;
    const p=path[index];
    if(travel>0){
      if(dist(pos,guide.position)>17)return false;
      show('Follow the paw prints · '+Math.ceil(travel)+' m');return true;
    }
    if(!active||dist(pos,p)>10)return false;
    const target=index===1?dirt:marks[count][index-2];
    const distance=dist(pos,target.position);
    if(index===1&&started>=0&&time-started<1.46){show('Digging for the buried chest…');return true;}
    const ready=distance<2.65&&pos.y<2;
    const action=index===1&&started>=0?'Open chest':verbs[index];
    show(names[index]+(index===1?'':' · '+count+'/3')+(ready?'':' · '+Math.ceil(distance)+' m'),ready?action:'',()=>{
      if(dist(pos,target.position)>=2.65)return;
      if(index===1&&started<0){origin=pos.clone();actions.scoop(time);started=time;return;}
      audio.playCollect(2+count);
      if(index!==1&&count<2){count++;return;}
      if(finish(index))active=false;
    });
    return true;
  }
  return {tick,interact,get moving(){return travel>0;}};
}
