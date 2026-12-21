import {shortcut} from './preferences.js';
import {room} from './crossing-world.js';
import {roofs,landing} from './immersion-rules.js';
import {batch} from './world-models.js';
import {label} from './willow-art.js';

export function rooftops(c){
 const {T,cat,learn,clear,announce,audio}=c,p=cat.position;
 const r=room(c,'Chimney Lane',shortcut('KeyG')+' to climb or balance · '+shortcut('KeyE')+' to hop · Light all seven roofs',0,0xffcca6);
 r.spawn={x:0,z:18};
 const {put,action}=r;
 const block=(x,y,z,w,h,d,color,solid=false)=>{
   const b=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
   b.position.set(x,y,z);b.receiveShadow=b.castShadow=true;r.floor.add(b);
   if(solid)r.floor.userData.barriers.push([x,z,w,d,y-h/2,h]);return b;
 };
 let previous=0,move,hidden=false,landed=-1,passed=0,lastReward=-10,t=0,won=false;
 const lamps=[];
 const paint=[0x72b8a5,0xf7b476,0xcf7161,0x98a4cf,0x61a397,0xe89182,0xf1c87f];
 for(const [i,[x,z,w,d,h]] of roofs.entries()){
   block(x,h/2,z,w-.25,h-.12,d-.25,paint[i]);
   block(x,h-.18,z,w,.36,d,0x694054);
   for(let k=-2;k<=2;k++)block(x,h-.08,z+k*1.16,w-.14,.17,1.07,0x984f55);
   for(const a of [-1,1]){
     put('window',x+a*2, z+d/2,1.6,0,h-2.75);
     block(x+a*2,h-2.78,z+d/2+.05,1.85,.17,.55,0xffddae);
   }
   const side=i===0?-1:1,cx=x+side*(w/2-.72),cz=z-d/2+.72;
   block(cx,h+.73,cz,.85,1.5,.85,0x985542);
   block(cx,h+1.56,cz,1.16,.22,1.16,0xffd5a4);
   const lamp=put('garden-lantern',cx,cz,1.33,0,h+1.68);if(lamp)lamp.userData.passable=true;
   const bulb=new T.Mesh(new T.SphereGeometry(.44,10,8),new T.MeshBasicMaterial({color:0xffd95c,transparent:true,opacity:.78}));
   bulb.position.set(cx,h+2.63,cz);r.floor.add(bulb);lamps.push(bulb);
   const door=put('modular-wall-door',x,z+d/2-.15,[2.8,3.6,.53]);
   if(door)door.userData.passable=true;
   const planter=put('flower-planter',x-2,z+d/2+.28,[1.72,.67,.78],0,h-2.76);
   if(planter)planter.userData.passable=true;
   for(const s of [-1,1]){
     block(x+s*(w/2-.18),h/2,z+d/2-.11,.24,h,.25,0xffd9ae);
     put('round-window',x+s*(w/2-.1),z,[1.4,1.4,.24],s*Math.PI/2,h-2.5);
   }
   label(T,r.floor,i===6?'Finish':'Roof '+(i+1),3.25).position.set(x,h+1.8,z);

 }
 const tree=put('maple-tree',-3.25,14.8,[8,10,8]);
 if(tree)tree.userData.passable=true;
 for(const [x,z,h] of [[3,13.2,5],[13.5,-4.8,7.4]]){
   const pipe=new T.Mesh(new T.CylinderGeometry(.21,.21,h,16),new T.MeshStandardMaterial({color:0x386565,metalness:.5}));
   pipe.position.set(x,h/2,z);r.floor.add(pipe);
   for(let j=1;j<h;j+=1.55)block(x,j,z,.55,.13,.56,0xf8c274);
 }
 // Free movement on roofs. Stop sideways penetration below the eaves.
 let oldX=r.spawn.x,oldZ=r.spawn.z;
 function walls(){
   for(const [x,z,w,d,h] of roofs){
     const a=w/2+.58,b=d/2+.58;
     if(p.y>=h-.18||Math.abs(p.x-x)>=a||Math.abs(p.z-z)>=b)continue;
     if(Math.abs(oldX-x)>=a||Math.abs(oldZ-z)<b&&a-Math.abs(p.x-x)<b-Math.abs(p.z-z)){
       p.x=x+Math.sign(oldX-x||1)*a;cat.velocity.x=0;
     }else{p.z=z+Math.sign(oldZ-z||1)*b;cat.velocity.z=0;}
   }
 }
 const start=(kind,to,duration,arc=0,done)=>{
   clear();cat.velocity.set(0,0,0);cat.isPouncing=false;
   move={kind,from:p.clone(),to,duration,arc,age:0,done};
   cat.targetRotationY=Math.atan2(to.x-p.x,to.z-p.z);
 };
 const free=()=>!move&&!hidden;
 const ground=()=>free()&&p.y<.4;
 const climb=(x,i)=>()=>{
   const [rx,rz,,,y]=roofs[i];
   start('Climb',{x:rx+x*.35,z:rz+1.5,y},1.55,1.05,()=>learn(0));
 };
 action(-3.25,16,'Old oak · First roof','Climb tree',climb(-3,0),ground,2.8);
 action(3,14.7,'Copper drainpipe','Climb pipe',climb(3,0),ground,2.8);
 action(13.5,-3.4,'Back alley · Roof six','Climb pipe',climb(3,5),ground,2.7);
 block(-9,5.96,-3.5,.67,.45,3.4,0xffcb84);
 action(-9,0,'Narrow wall','Balance',()=>start('Balance',{x:-9,y:6.5,z:-7},2.15,.18),()=>free()&&landed===2,3.3,6.2);
 const finish=r.item('bell',11,-17,2,9.1);
 action(11,-17,'Every lantern lit','Ring bell',()=>{
   const m=c.explore.state.mind;
   m.roofs++;
   if(!c.explore.commit(65)){m.roofs--;return announce('Could not save. Try again.');}
   won=true;learn(0);c.outcome(true,'Chimney Lane · +65 pts');
 },()=>free()&&!won&&landed===6&&passed===127,3.4,7.8);
 // Cardboard hideout, tunnel and scratchable sofa along the street.
 const cardboard=0xc68d52;
 for(const s of [-1,1]){
   block(9+s*2,1.51,15,.13,3,4.4,cardboard);
   block(9,1.51,15+s*2.15,4,3,.14,cardboard);
   block(9+s*2.65,3,15,1.4,.12,4.4,0xeab473).rotation.z=-s*.33;
 }
 action(9,18,'An empty cardboard box','Hide',()=>start('Hop in',{x:9,z:15,y:0},.83,4.4,()=>{hidden=true;learn(5);}),ground,2.7);
 action(9,15,'Nobody can see you','Pop out',()=>{hidden=false;start('Hop out',{x:9,z:18.7,y:0},.83,4.4);},()=>hidden);
 for(const s of [-1,1])block(-11+s*2.55,2,11,2.65,4,5,0x507d83,true);
 block(-11,3.15,11,2.55,1.7,5,0x507d83,true);
 for(const s of [-1,1])action(-11,11+s*3.7,'A gap under the arch','Squeeze through',()=>start('Squeeze',{x:-11,y:0,z:11-s*4.3},1.8,0,()=>learn(0)),ground,2.1);
 put('chesterfield-sofa',-9,19,[5,2.8,3],Math.PI);
 action(-9,16.6,'Velvet sofa','Scratch',()=>{cat.targetRotationY=0;start('Scratch',p.clone(),1.6,0,()=>learn(5));},ground,2.35);
 put('coffee-table',15,9,[4,1.8,3]);
 const jar=r.item('cookie-jar',15,9,1.4,2);
 action(15,11,'A very tempting cookie jar','Knock over',()=>{lastReward=t;learn(5);audio.playCollect(1);},()=>ground()&&t-lastReward>8,2.8);
 for(let j=0;j<22;j++){const a=j*Math.PI/11;put(j%3?'cypress-tree':'clock-tower',29*Math.sin(a),29*Math.cos(a),8+j%6);}
 const skyline=new T.Group();r.floor.add(skyline);
 for(let i=0;i<14;i++){
   const angle=i*2.399;
   const house=put(['timber-frame-house','bakery','tea-house'][i%3],Math.sin(angle)*35,Math.cos(angle)*35,[12,11+i%5,12],angle+Math.PI);
   if(house){skyline.add(house);house.userData.passable=true;}
 }
 batch(T,skyline);
 r.tip=()=>move?move.kind:won?'Bell rung · Explore or go back':landed>=0?'Roof '+(landed+1)+' · '+passed.toString(2).replaceAll('0','').length+'/7 lit · Hop toward the next number':'Climb the oak or a drainpipe';
 r.move=(now,dt)=>{
   t=now;
   lamps.forEach((light,i)=>light.visible=!!(passed&1<<i));
   if(finish){finish.visible=!won;finish.rotation.y=t;}
   if(jar){const a=t-lastReward,u=a<8?Math.min(1,a/.65):0;jar.position.set(15+u*2.85,2+u*2-3.35*u*u,9);jar.rotation.z=-u*4.8;}
   if(move){
     const m=move,u=Math.min(1,(m.age+=dt)/m.duration),a=u*u*(3-2*u);
     if(m.kind==='Climb'){
       const dx=m.to.x<0?-3.25:m.to.x>7?13.5:3;
       const dz=m.to.z>0?(dx<0?15.2:13.93):-4.06;
       const approach=Math.min(1,u*5),over=Math.min(1,Math.max(0,(u-.69)/.31));
       p.x=(m.from.x+(dx-m.from.x)*approach)*(1-over)+m.to.x*over;
       p.z=(m.from.z+(dz-m.from.z)*approach)*(1-over)+m.to.z*over;
       p.y=m.to.y*Math.min(1,u/.77)+Math.sin(over*Math.PI)*.68;
     }else{p.lerpVectors(m.from,m.to,a);p.y+=Math.sin(u*Math.PI)*m.arc;}
     cat.velocity.set(0,0,0);
     if(u===1){move=null;m.done?.();}
   }else if(hidden){p.set(9,0,15);cat.velocity.set(0,0,0);}
   else{
     const hit=landing(p,previous,cat.velocity.y,previous-p.y>.025);
     if(hit?.pull){start('Catch ledge',hit.pull,.37,.55);cat.showEmote('!');}
     else if(!hit)walls();
   }
   oldX=p.x;oldZ=p.z;
 };
 r.surface=()=>{
   if(move){landed=-1;return previous=p.y;}
   const hit=landing(p,previous,cat.velocity.y,false);
   landed=hit?.i??-1;
   if(hit&&!(passed&1<<landed)){passed|=1<<landed;audio.playCollect(landed+1);learn(0);}
   previous=hit?.y??p.y;return hit?.y??0;
 };
 r.after=()=>{
   const k=move?.kind;
   if(k==='Balance')cat.visualGroup.rotation.z=.14*Math.sin(t*6);
   if(k==='Squeeze'||hidden){
     cat.visualGroup.position.y-=hidden?.89:.58;
     cat.visualGroup.rotation.x=hidden?.08:.12;
     cat.headGroup.rotation.x=.41;
     for(const paw of cat.paws)paw.rotation.x=-1.13;
   }
   if(k==='Climb'||k==='Scratch'||k==='Catch ledge'){
     cat.visualGroup.rotation.x=k==='Climb'?-.85:-.28;
     cat.paws.slice(0,2).forEach((paw,i)=>paw.rotation.x=-1.2+.46*Math.sin(16*t+i*Math.PI));
   }
 };
 Object.defineProperty(r,'guided',{get:()=>!!move||hidden});
 r.stop=()=>{cat.visualGroup.rotation.x=0;cat.visualGroup.rotation.z=0;};
 return r;
}
