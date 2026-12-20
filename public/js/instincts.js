import {place,tokenModel} from './world-models.js';
import {dist} from './island-rules.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function instincts({learn,T,cat,world,announce,audio,clear}){
  const pos=cat.position,table={x:47,z:-71},rail={x:58,z:-71};
  const bench=place(world,'coffee-table',table.x,0,table.z,[5,1.95,3]);
  const height=bench?bench.scale.y*bench.userData.dim[1]:1.5;
  if(bench){
    const [w,h,d]=bench.userData.dim;
    bench.userData.barriers=[[0,0,w*.92,d*.92,0,h]];
  }
  const ball=tokenModel(T,world,'yarn-ball',table.x,height+.39,table.z,.84);
  const fence=place(world,'picket-fence',rail.x,0,rail.z,2);
  if(fence){const [w,,d]=fence.userData.dim;fence.scale.x=9/w;fence.scale.z=.44/d;}
  const tree=place(world,'maple-tree',39,0,-71,12);
  const leaf=tokenModel(T,world,'leaf',41,4,-68,.93,0xffc73e);
  const start={x:rail.x-5,z:rail.z};
  let push=-50,catchAt=-50,cross=null,puff=0,last=0,clock=0;
  function prompt(show){
    if(cross)return true;
    if(bench&&ball&&dist(pos,table)<3.25&&clock-push>9){
      show('Just a little nudge…','Swat yarn',()=>{
        cat.targetRotationY=Math.atan2(table.x-pos.x,table.z-pos.z);push=clock;learn(5);audio.playCollect(1);
      });return true;
    }
    if(fence&&dist(pos,start)<2.6){
      show('Balance practice','Walk fence',()=>{
        clear();cat.velocity.set(0,0,0);cat.targetRotationY=Math.PI/2;
        cross={x:pos.x,z:pos.z,heading:cat.rotationY,surface:0,start:clock};
      });return true;
    }
    return false;
  }
  function balance(t){
    const a=t-cross.start,u=clamp(a/.58,0,1),v=clamp((a-3.58)/.58,0,1);
    pos.x=cross.x+(rail.x-4.5-cross.x)*u+clamp((a-.58)*3,0,9)+1.5*v;
    pos.z=cross.z+(rail.z-cross.z)*u;
    pos.y=2*(u-v)+.86*(Math.sin(u*Math.PI)+Math.sin(v*Math.PI));
    cat.velocity.set(0,0,0);
    cat.visualGroup.rotation.z=.09*Math.sin(6*a);
    cat.tailGroup.rotation.x=-.6;
    if(v===1){cross=null;cat.showEmote('★');}
    return pos.y;
  }
  function tick(t,dt,nearest,free,moving){
    clock=t;
    const v=cat.instinct??=[0,0,0,0];
    const elapsed=t-push;
    if(ball){
      const u=clamp(elapsed-.25,0,2.3);
      ball.position.x=table.x+(elapsed<9?u*2.2:0);
      ball.position.y=elapsed<9?Math.max(.42,height+.39-7*Math.max(0,u-.59)**2):height+.39;
      ball.rotation.z=-u*4;
      if(free&&elapsed<.68)cat.paws[0].rotation.x-=1.32*Math.sin(elapsed*Math.PI/.68);
    }
    if(leaf&&tree){
      const a=(t%7)/7;
      leaf.visible=t-catchAt>6;
      leaf.position.set(41+2*Math.sin(a*6),7-6.7*a,-68+1.45*Math.cos(8*a));leaf.rotation.set(.6,7*a,Math.sin(a*13));
      if(free&&leaf.visible&&dist(pos,leaf.position)<2.5&&Math.abs(leaf.position.y-pos.y-1.5)<1.1){
        cat.paws[0].rotation.x-=1.13;
        if(a>.75){catchAt=t;audio.playCollect(1);cat.showEmote('♪');}
      }
    }
    let ear=free&&!moving?.48*Math.sin(t*15)*Math.pow(Math.max(0,Math.sin(t*1.81+.85*Math.sin(t*.32))),12):0,look=0,caution=0;
    if(free&&nearest&&nearest.d<12){
      const dx=nearest.x-pos.x,dz=nearest.z-pos.z;
      const angle=Math.atan2(dx,dz)-cat.rotationY;
      ear=Math.sin(angle);look=Math.cos(angle)>.15?ear:0;
      if(nearest.big&&nearest.d<7){
        caution=1;
        if(nearest.d<4.8&&t>last){puff=1;last=t+18;cat.showEmote('!');}
      }
      if(!moving&&nearest.d<4&&nearest.sniff)cat.headGroup.rotation.x+=.28+.09*Math.sin(8*t);
    }
    puff=Math.max(0,puff-dt*.55);
    const k=1-Math.exp(-8*dt);
    v[0]+=(ear-v[0])*k;v[1]+=((free?puff:0)-v[1])*k;
    v[2]+=(look-v[2])*k;v[3]+=(caution-v[3])*k;
    if(free){cat.headGroup.rotation.y+=.42*v[2];cat.headGroup.rotation.x+=.12*v[3];}
  }
  return {tick,prompt,balance,get crossing(){return cross;},get speed(){return 1-.36*(cat.instinct?.[3]||0);},
    cancel(){cross=null;},stop(){cat.instinct=null;}};
}
