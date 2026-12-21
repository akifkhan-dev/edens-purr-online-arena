import {room} from './crossing-world.js';
import {label} from './willow-art.js';
import {drive,wheels,has} from './trail-rules.js';
import {dist} from './island-rules.js';
import {batch} from './world-models.js';

export function block(T,root,x,y,z,w,h,d,color){
 const b=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
 b.position.set(x,y,z);root.add(b);return b;
}
function cameraRig(c,r,v,active){
 const {T,cat}=c;
 let last;
 r.camera=(camera,dt)=>{
   if(!active()){last=null;return false;}
   const p=cat.position,s=Math.sin(v.yaw),z=Math.cos(v.yaw),d=Math.max(11,7/camera.aspect);
   const eye=new T.Vector3(p.x-s*d,p.y+5.8,p.z+z*d);
   if(!last)last=eye;else last.lerp(eye,1-Math.exp(-12*dt));
   camera.position.copy(last);camera.lookAt(p.x+s*2,p.y+1.55,p.z-z*2);return true;
 };
}
function seat(c,p,yaw){
 const a=c.cat;
 a.position.copy(p);a.velocity.set(0,0,0);a.targetRotationY=a.rotationY=Math.PI-yaw;
 a.visualGroup.rotation.y=a.rotationY;
}
function chassis(T,r,kind){
 const g=new T.Group();r.floor.add(g);g.userData.passable=true;
 const box=(...args)=>block(T,g,...args);
 const car=kind===2;
 if(kind===0||car){
   const w=car?5:1.45;
   box(0,.66,0,w,.48,5.9,car?0x197375:0xfb8554);
   if(car){
     box(0,1.14,-2,w,.62,2,0x2c9995);
     box(0,1.1,2,w,.91,1.3,0x2c9995);
     box(0,.6,3,w,.24,.3,0x443e4d);
     box(0,.9,3,1.05,.36,.09,0xffeda7);
     box(0,1.47,2.51,w+.15,.14,.52,0x164a5d);
     for(const x of [-1.83,1.83])box(x,1.1,2.7,.8,.35,.2,0xff483e);
     for(const k of [-1,1]){
       box(k*2.3,1.08,0,.34,.83,3,0x2c9995);
       box(k*1.62,1.16,-3,.72,.38,.13,0xffefbe);
       box(k*1.1,1.64,1.42,1.62,1.45,.5,0xab643d);
     }
   }else{box(0,1.81,-2,.26,2.55,.26,0x304256);box(0,3,-2,2.1,.24,.33,0x304256);}
   for(const x of car?[-2.42,2.42]:[0])for(const z of [-2,2]){
     for(const [radius,length,color] of [[.65,.55,0x2b2642],[.37,.58,0xffdb95]]){
       const tire=new T.Mesh(new T.CylinderGeometry(radius,radius,length,18),new T.MeshStandardMaterial({color}));
       tire.position.set(x,.66,z);tire.rotation.z=Math.PI/2;g.add(tire);
     }
   }
 }else{
   const id=['','go-kart','','rowboat','fishing-boat-small','mine-cart-loaded','sky-glider-cozy'][kind];
   const model=r.put(id,0,0,kind===6?[10,5,8]:kind===1?[5,2.5,6]:[6,4,9]);
   if(model)g.add(model);
   if(kind===3){
     box(0,3,-2,.15,6,.15,0x653e3c);
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute([0,6,-2,0,2,-2,3.6,2,-2],3));
     g.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffb461,side:T.DoubleSide})));
   }
 }
 return g;
}
export function motor(c,kind,group){
 const {T,cat}=c,v={x:0,z:15,y:0,lift:0,yaw:0,kind,time:0,speed:0};
 const water=kind===3||kind===4,air=kind===6;
 const guest=group&&!group.host;
 const r=room(c,wheels[kind]+' · Saltwind Bay','Up / down arrows accelerate & brake · Left / right steer · Or use the stick',water?8:3,0xffe0b8);
 const vehicle=chassis(T,r,kind);
 if(water){
   const sea=new T.Mesh(new T.CircleGeometry(62,96),new T.MeshStandardMaterial({color:0x188fa9,roughness:.23}));
   sea.rotation.x=-Math.PI/2;sea.position.y=.065;r.floor.add(sea);
 }
 if(!water){
   const sand=r.floor.children[0];sand.scale.setScalar(1.9);
   const track=(inner,outer,color,y)=>{
     const g=new T.Mesh(new T.RingGeometry(inner,outer,96),new T.MeshStandardMaterial({color}));
     g.position.y=y;g.rotation.x=-Math.PI/2;r.floor.add(g);
   };
   track(11,21,0x554965,.037);track(11,11.28,0xffddab,.04);track(20.72,21,0xffddab,.04);
   for(let i=0;i<32;i++){
     const a=i*Math.PI/16;
     block(T,r.floor,16*Math.sin(a),.052,16*Math.cos(a),1.7,.02,.14,0xfff2cd).rotation.y=a;
   }
 }
 for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   r.put(water?i%5?'sea-rock-arch':'lighthouse-small':i%4?'palm-tree':'tea-house',34*Math.sin(a),34*Math.cos(a),6+i%8);
 }
 batch(T,r.floor);
 const other=group?r.person(0,0,guest?0x9897af:0xf9b666):null;
 let input={z:0,x:0,amount:0},gate=0,time=0,last=-1,target,joined=false;
 const course=[[0,-14],[16,0],[0,16],[-16,0]];
 const rings=course.map(([x,z],i)=>{
   const ring=new T.Mesh(new T.TorusGeometry(4,.2,8,40),new T.MeshBasicMaterial({color:0xffcb4a}));
   ring.position.set(x,air?7:2,z);ring.rotation.y=i%2?Math.PI/2:0;r.floor.add(ring);return ring;
 });
 r.spawn={x:0,z:15};r.guided=r.ride=r.seated=true;
 r.drive=a=>input=a;
 const socket=c.socket();
 function listen(data){if(data.key===group.key)target=data;}
 function seats(data){if(data.key===group.key)joined=data.present;}
 if(guest)socket.on('outing:drive',listen);
 if(group)socket.on('outing:seat',seats);
 r.stop=()=>{socket?.off('outing:drive',listen);socket?.off('outing:seat',seats);};
 const height=[.94,1.06,.99,1,1.32,1,.6][kind];
 r.move=(t,dt)=>{
   time+=dt;
   if(guest){
     if(target)for(const k of ['x','y','z','yaw','speed'])v[k]+=(target[k]-v[k])*Math.min(1,dt*14);
   }else{
     drive(v,input,dt,has(c.s().goods,5));
     if(group&&time-last>.095){
       last=time;const {x,y,z,yaw,speed}=v;socket.volatile.emit('outing:drive',{x,y,z,yaw,speed});
     }
   }
   vehicle.position.set(v.x,v.y,v.z);vehicle.rotation.y=-v.yaw;
   vehicle.rotation.z=guest?0:-input.x*input.amount*v.speed*.007;
   const side=group?(guest?1:-1)*1.06:0;
   const at=dx=>({x:v.x+dx*Math.cos(v.yaw),y:height+v.y,z:v.z+dx*Math.sin(v.yaw)});
   seat(c,at(side),v.yaw);
   if(other){other.visible=!!(guest||joined);other.position.copy(at(-side));other.rotation.y=Math.PI-v.yaw;}
   for(const [i,g] of rings.entries())g.visible=gate===i;
   if(gate<4&&dist(cat.position,rings[gate].position)<4.8&&(!air||v.y>3)){
     c.audio.playCollect(++gate);
     if(gate===4)c.stamp(kind);
   }
 };
 r.surface=()=>cat.position.y;
 r.prompt=()=>c.show((guest?'Passenger':Math.round(Math.abs(v.speed)*3.6)+' km/h')+' · '+(gate===4?'Circuit complete':gate+'/4 gates'+(air?' · Fly above 3 m':'')),gate===4?'Another lap':'',()=>{gate=0;});
 cameraRig(c,r,v,()=>true);return r;
}

export function railway(c){
 const {T,cat}=c,r=room(c,'The Underbough','Board at the lantern · Steer at the fork · Visit all three shrines',1,0x201e49);
 const cart=r.put('mine-cart-loaded',0,16,[4,2.6,5]);
 if(cart)cart.userData.passable=true;
 const signs=[];const lines=[[-18,-7,'Sporewood'],[0,-20,'Sunken temple'],[18,-7,'Crystal Falls']];
 const v={yaw:0};let motion=false,branch=-1,distance=0,speed=0,input={x:0,z:0,amount:0},station=-1;
 function track(x,z){
   const length=Math.hypot(x,z-4),a=Math.atan2(x,z-4);
   for(let j=0;j<Math.ceil(length/2);j++){
     const f=(j+.5)/Math.ceil(length/2);
     block(T,r.floor,x*f,.15,4+(z-4)*f,3,.22,.43,0x764e44).rotation.y=a;
   }
   for(const k of [-1,1])block(T,r.floor,x/2+k*Math.cos(a),.31,(z+4)/2-k*Math.sin(a),.15,.15,length,0xd9b275).rotation.y=a;
 }
 track(0,16);
 for(const [i,[x,z,name]] of lines.entries()){
   track(x,z);const sign=label(T,r.floor,name,6);sign.position.set(x,6,z-2);signs.push(sign);
   const stone=r.item(['forest-mushroom','golden-idol','crystal-ball'][i],x,z-3,2);
   r.action(x,z-3,name,()=>has(c.s().stations,i)?'Read carving':'Take seal',()=>{
     if(!has(c.s().stations,i)&&!c.write(s=>s.stations|=1<<i,35))return;
     c.announce(['The grey guardian led the miners home.','The first city was built by two cats.','Eve hid the key where the sky meets the stone.'][i]);
     if(stone)stone.rotation.y+=1;
   },()=>!motion);
 }
 for(let j=0;j<18;j++){
   const a=j*2.4;
   r.put('glowing-mushroom-cluster',-18+Math.sin(a)*(5+j%5),-7+Math.cos(a)*6,1.6+j%4);
   if(j%2===0)r.put('crystal-cluster-magic',18+Math.sin(a)*7,-8+Math.cos(a)*6,1.5+j%4);
   const b=r.put('boulder-rock-set',Math.sin(a)*33,Math.cos(a)*33,[17,14,17]);if(b)b.userData.passable=true;
 }
 r.put('ruin-archway',0,-24,9);r.put('roman-ruins',-9,-20,8);r.put('roman-ruins',9,-20,8);
 r.put('sky-island-waterfall',19,-17,14);
 const lake=new T.Mesh(new T.CircleGeometry(6,54),new T.MeshStandardMaterial({color:0x49ccec,emissive:0x13577e}));
 lake.rotation.x=-Math.PI/2;lake.position.set(18,.06,-11);r.floor.add(lake);
 r.person(-4,13,0xd89b6e);r.put('lantern-post',3,16,4);
 for(const [x,z,color] of [[-18,-8,0xf386ff],[18,-10,0x5efaff],[0,-20,0xffab58]]){
   const lamp=new T.PointLight(color,1.6,19);lamp.position.set(x,5,z);r.floor.add(lamp);
 }
 batch(T,r.floor);
 const begin=()=>{motion=true;speed=0;c.clear();};
 r.spawn={x:0,z:20};r.ride=true;Object.defineProperty(r,"seated",{get:()=>motion});
 r.action(0,16,'Branch line · Left, straight or right','Board cart',begin,()=>!motion&&station===-1,4.6);
 lines.forEach(([x,z],i)=>r.action(x,z,'Back to the lantern','Return cart',begin,()=>!motion&&station===i,2.45));
 const show=r.prompt;
 r.prompt=()=>motion?c.show(station>=0?'Returning to junction':branch<0?'A / D to choose · '+lines[input.x<-.3?0:input.x>.3?2:1][2]:lines[branch][2]+' · S to brake','',null):show();
 r.drive=a=>input=a;
 Object.defineProperty(r,'guided',{get:()=>motion});
 r.move=(t,dt)=>{
   signs.forEach(g=>g.visible=dist(cat.position,g.position)>9);
   lake.material.emissiveIntensity=.9+.3*Math.sin(t*3);
   if(!motion)return;
   speed=Math.max(0,Math.min(13,speed+dt*(input.z>.3?-18:input.z<-.3?10:4)));
   const back=station>=0;
   distance+=speed*dt*(back?-1:1);
   if(distance>=12&&branch<0)branch=input.x<-.3?0:input.x>.3?2:1;
   const [x,z]=lines[Math.max(0,branch)],len=Math.hypot(x,z-4);
   distance=Math.max(0,Math.min(12+len,distance));
   const f=Math.max(0,(distance-12)/len);
   const px=x*f,pz=f?4+(z-4)*f:16-distance;
   v.yaw=(f?Math.atan2(x,4-z):0)+(back?Math.PI:0);
   if(cart){cart.position.set(px,.36,pz);cart.rotation.y=-v.yaw;}
   seat(c,{x:px,y:1.85+Math.sin(15*distance)*.045,z:pz},v.yaw);
   if((back&&!distance)||(!back&&distance>=12+len)){
     c.clear();motion=false;station=back?-1:branch;if(back)branch=-1;
     cat.position.set(px,0,pz+(back?3:-2.8));if(!back)c.stamp(5);
   }
 };
 r.surface=()=>motion?cat.position.y:0;cameraRig(c,r,v,()=>motion);return r;
}
