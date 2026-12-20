// Private, short-lived scenes. A save here always points back to dry land.
import {dreams,grown} from './wild-rules.js';
import {dist} from './island-rules.js';
import {place,tokenModel,batch} from './world-models.js';
import {tiled} from './finishes.js';
import {studio} from './island-art.js';
import {kitten} from './creatures.js';

export function pocket(T,returnPose,name,hint,sky,biome){
  const scene=new T.Scene(),floor=new T.Group();
  scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,26,67);
  const light=new T.DirectionalLight(0xffecd3,.78);light.position.set(-9,17,10);
  scene.add(floor,light,new T.HemisphereLight(0xfffbff,0xccaaff,.98));
  tiled(T,floor,biome,0,0,30);
  const put=(id,x,z,size,yaw=0,y=0)=>place(floor,id,x,y,z,size,yaw);
  return {scene,floor,put,returnPose,private:true,r:{id:44,x:0,z:0,name,hint},spawn:{x:0,z:13}};
}

export function familyVisit({T,show,cat,announce,returnPose,leave},k,index){
  const c=grown(k,index);
  const room=pocket(T,returnPose,k.name+'’s home',c.role+' · Come say hello',0xffdec6,0);
  const {floor,put}=room;
  const host=kitten(T,k.colour,k);host.scale.setScalar(1.48);floor.add(host);
  put(c.house,0,-12,[20,14,12]);put(c.work,-6,-2,2.1);
  put('moss-log-bench',6,-2,2,-.5);
  for(const s of [-1,1]){
    put('flower-planter',s*4,-6,1.7);put('garden-lantern',s*5,5,2.8);
    put('picket-fence',s*9,8,[9,2,1]);put('apple-tree',s*13,-6,10);
    put('cherry-blossom-tree',s*15,7,12);
  }
  batch(T,floor);
  const job=tokenModel(T,floor,c.gift,4,.96,4,1.7,0xffca84);
  const action=['Sort the catch','Share cake','Open chest'][k.job??index%3];
  let greeted=false,helped=false;
  if(job)job.visible=false;
  room.move=t=>{
    const p=host.position;
    p.set(-2.5+2*Math.sin(t*.65),.06,-1);
    if(job){
      job.visible=greeted&&!helped;
      job.rotation.y=t*.62;job.position.y=1+.13*Math.sin(4*t);
    }
    host.rotation.y=Math.atan2(cat.position.x-p.x,cat.position.z-p.z);
  };
  room.prompt=()=>{
    const close=dist(cat.position,host.position)<4;
    if(!greeted)show(k.name+' · '+c.role,close?'Greet':'',()=>{
      greeted=true;cat.showEmote('♥');announce(k.name+' remembers '+c.guardian+' ♡');
    });
    else if(!helped&&job)show(k.name+' · '+c.role+' · '+Math.ceil(dist(cat.position,job.position))+' m',
      dist(cat.position,job.position)<3?action:'',()=>{helped=true;cat.showEmote('♥');announce(k.name+' purrs a thank you.');});
    else show(k.name+' · '+c.memory,'Go back',()=>leave());
  };
  return room;
}

const themes=[
 ['oven','kitchen-counter','kitchen-sink','milk-bottle','cookie-jar'],
 ['clouds','ringed-planet','sky-island-waterfall','star-lantern','sky-island-windmill'],
 ['candy-cane','gingerbread-house','lollipop','ice-cream-parlor','chocolate-bar'],
 ['toadstool-cluster','enchanted-glowing-tree','mushroom-fairy-house','giant-fern-cluster','fairy-lantern-flower'],
 ['watermill','timber-frame-house','bakery','clock-tower','village-well'],
 ['willow-tree','acorn-cottage','lavender-bush','treehouse','flower-shop']
];
const tasks=[
 ['Find the spilled ingredients','milk-bottle','strawberry','cake-slice'],
 ['Follow three stars up the stairs','star-pickup','star-pickup','star-pickup'],
 ['Catch three drifting sweets','wrapped-candy','rock-candy','wrapped-candy'],
 ['Wake the mushrooms in song order','glowing-mushroom-cluster','glowing-mushroom-cluster','glowing-mushroom-cluster'],
 ['Turn time forwards','pocket-watch','hourglass-magic','wall-clock'],
 ['Follow the familiar cat','heart-pickup','heart-pickup','heart-pickup']
];
export function dreamWorld(ctx,i,win){
  const {T,cat,show,leave,returnPose,announce,audio,explore}=ctx;
  const [name,,reward]=dreams[i],task=tasks[i],pos=cat.position;
  const room=pocket(T,returnPose,name,task[0],[0xfbd4ab,0x998bd9,0xffc2d3,0x433c7d,0x86cbe9,0xafa4ea][i],
    [9,1,10,0,8,0][i]);
  room.dream=true;
  const {floor,put}=room;
  // An open approach behind the spawn keeps even a long camera boom clear.
  floor.userData.barriers=[];
  for(let j=1;j<15;j++){
    const a=j*2*Math.PI/15,x=24*Math.sin(a),z=24*Math.cos(a);
    const g=put(themes[i][j%5],x,z,[10,10+j%4*2,10],a+Math.PI,0);
    if(g){
      const [w,h,d]=g.userData.dim.map(n=>n*g.scale.y);
      // Inverted roofs hang from the sky. Put their colliders above the cat.
      if(i===4){g.rotation.z=Math.PI;g.position.y=h+3.8;}
      g.userData.passable=true;
      if(i!==1)floor.userData.barriers.push([x,z,w*.93,d*.93,i===4?g.position.y-h:0,h,a+Math.PI]);
    }
    if(i===3||i===5)put('fairy-lantern-flower',.8*x,.8*z,2);
  }
  // Scatter a ribbon of fireflies and ground detail inside the skyline.
  const sparks=new Float32Array(100*3);
  for(let j=0;j<100;j++){
    const a=j*2.4,r=4+(j*17%20);
    sparks.set([Math.cos(a)*r,1+((j*31)%100)*.095,Math.sin(a)*r],3*j);
  }
  const dust=new T.BufferGeometry();
  dust.setAttribute('position',new T.BufferAttribute(sparks,3));
  const fireflies=new T.Points(dust,new T.PointsMaterial({color:0xfff0b7,size:.12,transparent:true,opacity:.82}));
  room.scene.add(fireflies);
  const edge=['cookie-jar','clouds','wrapped-candy','toadstool-cluster','book-stack','daisy-patch'][i];
  for(let j=0;j<23;j++){
    const a=2.4*j,r=14+j%4;
    const x=r*Math.sin(a),z=r*Math.cos(a);
    if(Math.abs(x)>5)put(edge,x,z,[2.8,1+j%3*.36,2.5],a);
  }
  const stairs=i===1;
  if(stairs){
    // Side and rear collisions prevent walking straight onto the last step.
    for(const side of [-1,1])floor.userData.barriers.push([side*3.12,0,.18,21,0,10]);
    floor.userData.barriers.push([0,-10.62,6,.18,0,10]);
    for(let j=0;j<21;j++){
      const h=(j+1)*.42;
      if(j%4===0)for(const side of [-1,1])put('star-lantern',side*3.1,10-j,1.44,0,h);
      const g=put('modular-floor-tile',0,10-j,1,0,0);
      if(g){const [x,y,z]=g.userData.dim;g.scale.set(6/x,h/y,1/z);}
      else{const k=studio(T,floor);k.box(0xc5a574,0,h/2,10-j,6,h,1);k.finish();}
    }
    room.surface=p=>Math.abs(p.x)<3&&p.z<=10.5&&p.z>=-10.5?Math.min(21,1+Math.floor(10.5-p.z))*.42:0;
  }
  batch(T,floor);
  const route=stairs?[[0,6],[0,0],[0,-9]]:[[-8,5],[7,0],[-3,-10]];
  const lights=route.map(([x,z],j)=>{
    const g=tokenModel(T,floor,task[j+1],x,1.4,z,2.2,[0xffcd73,0x61ffec,0xff90d9][j])||new T.Group();
    // Use an illuminated floor ring even if the optional prop pack failed.
    const ring=new T.Mesh(new T.RingGeometry(1.36,1.53,40),new T.MeshBasicMaterial({color:0xffdf91,side:T.DoubleSide}));
    ring.rotation.x=-Math.PI/2;floor.add(ring);g.userData.ring=ring;
    g.position.set(x,1.4,z);return g;
  });
  let index=0,complete=false,elapsed=0;
  const guide=new T.PointLight(0xffce76,1.6,7);floor.add(guide);
  const guest=explore.state.family?.alumni?.at(-1)||explore.state.family?.kids[0];
  const destination=new T.Vector3();
  const friend=i===5?kitten(T,guest?.colour??0xf8c784,guest):null;
  if(friend){floor.add(friend);friend.position.set(0,0,10);friend.scale.setScalar(1.25);}
  room.move=(t,dt)=>{
    elapsed+=dt;
    fireflies.rotation.y=.06*t;fireflies.position.y=.42*Math.sin(t*.8);
    lights.forEach((g,j)=>{
      g.visible=!complete&&j>=index;
      const ring=g.userData.ring;ring.visible=g.visible&&j===index;
      if(!g.visible)return;
      const p=g.position;
      if(i===2){p.x=route[j][0]+Math.sin(elapsed*1.2+j)*4;p.z=route[j][1]+2*Math.cos(elapsed+j);}
      p.y=1.45+.28*Math.sin(t*3+j)+(room.surface?.(p)||0);
      ring.position.set(p.x,.065+(room.surface?.(p)||0),p.z);
      if(j===index)guide.position.copy(p);
      g.rotation.y=(i===4?-1:1)*t;
      g.scale.setScalar(j===index?1+.12*Math.sin(4*t):.62);
    });
    if(friend){
      const p=friend.position,q=lights[index].position,d=dist(p,q);
      if(d>.4){friend.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);p.lerp(destination.set(q.x,0,q.z),Math.min(1,dt*4/d));}
    }
  };
  room.prompt=()=>{
    if(complete)return show(reward+' · Dream complete','Wake up',()=>leave());
    const p=lights[index].position,d=dist(pos,p),near=d<2.85&&Math.abs(pos.y-p.y)<2.6;
    const label=['Gather','Touch star','Catch','Play note','Turn forward','Remember'][i];
    const clue=friend?(guest?.name||'A familiar cat'):i===0?['Find the milk','Find a strawberry','Find the cake'][index]:task[0];
    show(clue+' · '+(index+1)+'/3 · '+Math.ceil(d)+' m',near?label:'',()=>{
      if(complete||dist(pos,p)>2.85)return;
      audio.playCollect(index+1);
      if(index<2){index++;return;}
      if(!win(i))return;
      complete=true;guide.visible=false;cat.showEmote('★');announce('Dream keepsake · '+reward);
    });
  };
  return room;
}
