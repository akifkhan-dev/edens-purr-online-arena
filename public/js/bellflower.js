import {place} from './world-models.js';
import {studio} from './island-art.js';
import {label,grove} from './willow-art.js';
import {stores,spots,colours} from './town-rules.js';
const cream=0xffedc2,oak=0x784439,gold=0xffbc43,ink=0x323453,leaf=0x348864,rose=0xff6782;
function sign(T,floor,text,x,y,z,w=5){
 const s=label(T,floor,text,w);s.position.set(x,y,z);return s;
}
function glow(T,parent,x,y,z,c){
 const p=new T.Mesh(new T.SphereGeometry(.38,12,8),new T.MeshBasicMaterial({color:c}));p.position.set(x,y,z);parent.add(p);
}
function plaza(T,room,kitten){
 const {floor,art:{disc,box,ball,ring}}=room,staff=[];
 box(0xf3ce9e,0,.034,0,13,.04,48);
 for(let j=-10;j<=10;j++){
   box(j%2?0xe5b38b:0xeebd8e,0,.064,j*2,10,.02,1.92);
   for(const side of [-1,1])box(cream,side*5.4,.08,j*2,.42,.04,1.8);
 }
 for(const z of [-12,0,12])box(0xeebd8e,0,.082,z,36,.03,6);
 for(const [i,[name,clerk,x,z,c]] of stores.entries()){
   const s=Math.sign(x),cx=x+5*s;
   floor.userData.blocks.push({x:cx,z,radius:4.5});
   const building=place(floor,['market-stall','bakery','flower-shop','timber-frame-house','cat-house','mansion'][i],
     cx,.09,z,[9.5,10.8,7.7],-s*Math.PI/2);
   if(!building){
   box(cream,cx,3,z,7,6,9);
   for(const side of [-1,1]){
     box(oak,cx,3,z+side*4.44,7.1,6,.24);
     box(c,cx,6.9,z+side*2.45,8.2,.42,5.6,0,0);
     box(0x57879b,x+1.39*s,2,z+side*2.77,.14,2.8,2.3);
     for(const h of [.62,2,3.39])box(oak,x+1.27*s,h,z+side*2.77,.2,.14,2.52);
     box(cream,x+1.22*s,2,z+side*2.77,.15,2.8,.15);
     disc(oak,x-.2*s,.6,z+side*3.96,.68,1.2,.68);
     ball(leaf,x-.2*s,1.75,z+side*3.96,.91,1.03,.94);
     glow(T,floor,x-.7*s,3,z+side*3.95,gold);
   }
   box(c,x+1.25*s,1.92,z,.27,3.8,2.5);
   box(oak,cx,6.37,z,7.65,.64,9.65);
   box(c,cx,7.41,z,6.2,.67,7.38);
   box(cream,cx,7.85,z,5,.27,6.5);
   for(let j=-5;j<=5;j++){
     const tint=j%2?cream:c;
     box(tint,x,4.56,z+j*.81,3.9,.21,.83,.18*s);
     ball(tint,x-1.83*s,4.1,z+j*.81,.23,.38,.44);
   }
   }else for(const side of [-1,1])place(floor,'garden-lantern',x,0,z+side*4,3.8);
   sign(T,floor,name,x,5.75,z,6.6);
   const npc=kitten(T,[0xff9962,0xffddad,0xc2b5cf,0x76554d,0xffffdd,0x444468][i]);
   npc.position.set(x,0,z);floor.add(npc);staff.push(npc);
   if(i===4)place(floor,'cute-goldfish',x-.9*s,1.17,z+1.2,1.5);
   sign(T,floor,clerk,x,2.76,z,2.8);
   box(c,x-.9*s,.53,z,1,1,3.55);box(oak,x-.9*s,1.08,z,1.17,.15,3.65);
   for(let k=-2;k<=(i===4?0:2);k++)ball([rose,0xd08b45,c,oak,cream,gold][i],x-.9*s,1.35,z+k*.63,.32,.25,.33);
 }
 for(let j=0;j<8;j++){
   const x=-6.9+j%4*1.15,z=-19+Math.floor(j/4)*1.65;
   box(oak,x,.15,z,1.04,.25,1.52);ball(leaf,x,.54,z,.4,.44,.45);ball(rose,x,.85,z,.23,.26,.26);
 }
 disc(0x42bed4,0,.13,-21,3.2,.12,3.6);
 for(let j=0;j<14;j++)ball(0x958773,Math.sin(j*.449)*3.23,.18,-21+Math.cos(j*.449)*3.5,.65,.35,.64);
 if(!place(floor,'clock-tower',5,0,-21,[4.2,13,4.2])){
 box(oak,5,5,-21,3,10,3);box(cream,5,8,-19.4,2.96,2.96,.25);
 ring(gold,5,8,-19.19,1.22,1.22,1);box(ink,5.27,8.32,-19,.16,1,.16,-.64);
 box(ink,4.64,8,-19,.72,.13,.14);
 for(let i=0;i<4;i++)box(ink,5,10+i*.65,-21,4-i,.71,4-i);
 }
 place(floor,'pergola',0,.08,8,[7,5.4,5]);
 place(floor,'bench',0,.1,9.85,[6.55,2.95,2.45]);
 place(floor,'picket-fence',-5,0,-22,1.8);
 place(floor,'bird-bath',-9,0,-21,2.3);
 for(const [i,h] of [[6,2],[7,2],[8,4],[9,2.5]])sign(T,floor,spots[i][0],spots[i][1],h,spots[i][2],4.1);
 box(oak,0,1,8,3,.24,1.7);for(const s of [-1,1])box(oak,s,.51,8,.25,1,.84);
 for(const z of [-7,6]){
   for(const x of [-10,10])disc(oak,x,4,z,.14,8,.14);
   for(let x=-10;x<=10;x++){
     const h=6+x*x*.02;
     box(oak,x,h,z,1.05,.055,.055,.04*x);
     if(x%2===0)ball(x%4?gold:rose,x,h-.35,z,.24,.38,.24);
   }
 }
 return (t,p)=>staff.forEach((g,j)=>{g.rotation.y=Math.atan2(p.x-g.position.x,p.z-g.position.z);g.position.y=.06+.06*Math.sin(t*3+j);});
}
function frontier(T,room,sea,low){
 const {floor,art:{disc,box,ball,ring},scene}=room;
 scene.background.setHex(sea?0x126991:0x251e48);scene.fog=new T.Fog(scene.background,9,45);
 room.fill.color.setHex(sea?0x9afaff:0xb8b1ff);
 disc(sea?0x3ea8ad:0x514476,0,.05,0,30,.08,30);
 const swimmers=room.wildlife=[];
 for(let j=0;j<48;j++){
   const a=j*2.4,r=22+j%7,x=r*Math.sin(a),z=r*Math.cos(a),h=4+j%12;
   ball(sea?0x21648a:0x352859,x,1,z,3,h,3);
   if(j%3===0)continue;
   const c=(sea?[0xff5d71,0xeeae4c,0xce69ca,0x41dfb7]:[0x8bedff,0x9471ff,0x69e3c8,0xe87aff])[j%4];
   for(let k=-2;k<=2;k++){
     const y=sea?1.7+.4*Math.cos(k*2):3.2-Math.abs(k);
     ball(c,x*.84+k*.52,y,z*.84,sea?.2:.58,y+.22,.43,-k*.24);
     if(sea)ball(c,x*.84+k*.52+.29,y*1.41,z*.84,.18,.65,.18,-.72);
   }
   if(!sea&&j%2)glow(T,floor,x*.84,5,z*.84,0x8fffff);
 }
 if(sea){
   for(const s of [-1,1]){
     for(let k=0;k<7;k++)box(k%2?oak:0xa86543,s*(5+k*.11),k*.58,-14,.49,.55,12);
     for(let k=0;k<5;k++)box(oak,4*s,2.4,-9-k*2.4,.38,4.8,.42);
     box(oak,s*3.96,3,-9,5,6,.48);
     ring(gold,s*3.96,3,-8.71,1.1,1.1,1);
   }
   for(let j=0;j<16;j++)box(0xad7552,0,.11,-8.5-j*.76,10,.14,.71);
   box(oak,0,2.9,-20,11,5.8,.53);box(oak,0,5.96,-16,11,.3,8);
   for(const x of [-3,3]){box(oak,x,.85,-16,2.2,1.66,1.63);box(gold,x,.91,-16,.31,1.85,1.8);}
   disc(oak,4,6,-11,.28,12,.28);box(cream,1.5,9,-11,5,4,.2);
   // A branching rock arch at the mouth of the reef cave.
   for(let j=0;j<=12;j++){
     const angle=j*Math.PI/12;
     for(let k=0;k<3;k++)ball(k%2?0x306680:0x285878,11+5*Math.cos(angle),6*Math.sin(angle),1-k*3,1.6,1.7,2);
     if(j%2===0)glow(T,floor,11+5*Math.cos(angle),6*Math.sin(angle),3,0x4deef9);
   }
   for(let j=0;j<13;j++){
     const x=-10+Math.sin(j*2.4)*3,z=8+Math.cos(j*2.4)*3;
     ball(j%2?rose:gold,x,1,z,.43,1.6,.55,.41*Math.sin(j));
   }
   for(let j=0;j<(low?3:7);j++){
     const g=new T.Group(),a=studio(T,g),dolphin=j%2===0,c=dolphin?0x72b4db:0x61cb95;
     a.ball(dolphin?c:leaf,0,0,0,.88,.57,dolphin?2:1.1);a.ball(c,0,0,1.22,.52,.49,.61);
     if(dolphin)a.ball(c,0,-.11,1.81,.31,.22,.63);
     const flippers=[];
     for(const s of [-1,1]){
       a.ball(ink,s*.44,.12,1.44,.084,.084,.09);
       const fin=new T.Group(),f=studio(T,fin);
       fin.position.set(.68*s,0,.27);g.add(fin);flippers.push(fin);
       f.ball(c,s*.48,0,-.23,.72,.12,.34,0,s*.59);f.finish();
       a.ball(0xffffff,s*.44,.151,1.49,.027,.027,.04);
     }
     const tail=new T.Group(),b=studio(T,tail);tail.position.z=dolphin?-1.47:-.69;g.add(tail);
     g.userData.swim=t=>{
       tail.rotation.x=.38*Math.sin(t*(dolphin?5:2)+j);
       flippers.forEach((f,k)=>f.rotation.z=(k?1:-1)*Math.sin(t*(dolphin?3:5)+j)*.64);
     };
     if(dolphin)a.ball(c,0,.5,-.29,.101,.52,.31);
     else for(let i=0;i<6;i++)a.ball(leaf,.47*Math.sin(i*1.047),.47,.54*Math.cos(i*1.047),.31,.11,.35);
     for(const s of [-1,1]){
       b.ball(c,s*.44,0,-.48,.56,.12,.32,0,s*.39);
       if(s===1)b.finish();
     }
     a.finish();g.userData.kind=dolphin?'Dolphin':'Sea turtle';floor.add(g);swimmers.push(g);
   }
 }else{
   // Faceted seams and glowing spires frame the main avenue.
   scene.fog.far=56;
   const crystalGeometry=new T.OctahedronGeometry(1);
   const crystalMaterials=[0x5535a8,0x087b95].map(emissive=>new T.MeshStandardMaterial({color:0xd6f7ff,emissive,flatShading:true}));
   for(let j=0;j<34;j++){
     const gem=new T.Mesh(crystalGeometry,crystalMaterials[j%2]);
     const x=(j%2?1:-1)*(3.5+(j%3)*.45),z=18-j;
     gem.position.set(x,1,z);gem.scale.set(.52,.94+(j%4)*.58,.5);gem.rotation.z=.44*Math.sin(j);floor.add(gem);
   }
   for(const x of [-12,12]){
     for(let j=0;j<7;j++){
       const z=11-j*3;
       for(const s of [-1,1])box(oak,x+s*3,2.5,z,.43,5,.52);
       box(oak,x,5,z,7,.5,.53);box(0x493d56,x,5.6,z,7,.62,3);
       box(oak,x,.14,z,3.6,.16,.46);if(j%2)glow(T,floor,x,4.35,z,gold);
     }
     for(const s of [-1,1])box(0x9b92aa,x+s,.21,2,.15,.18,20);
   }
   for(let i=-3;i<=3;i++){
     const x=i*3;
     if(i){disc(0x9284bf,x,4,-18,.77,8,.77);disc(gold,x,7.7,-18,1,.45,1);}
     box(0x756899,x,8.45,-18,3,1,3.5);box(0x958abc,x,9.3,-18,3,3-Math.abs(i)*.8,3);
   }
   for(const s of [-1,1])for(let j=0;j<5;j++){
     const x=s*(6+j%2*12),z=14-j*6;
     box(0x665b8c,x,2.5,z,3.8,5,4);box(ink,x,1.5,z+2.02,1.6,3,.12);
     for(let k=0;k<3;k++)box(0x968bbc,x,5+k*.7,z,5-k,.7,5-k);
     for(const s of [-1,1]){
       box(gold,x+1.36*s,2.72,z+2.07,.53,.87,.15);
       glow(T,floor,x+1.36*s,2.72,z+2.2,0xffdb78);
     }
     for(const y of [.48,4.54])box(0xb198cd,x,y,z,4.2,.24,4.31);
     (floor.userData.barriers??=[]).push([x,z,3.8,4,0,5]);
   }
 }
 const count=low?70:240,geo=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(count*3),3);
 geo.setAttribute('position',points);
 const dust=new T.Points(geo,new T.PointsMaterial({color:sea?0xcaffff:0xffaeff,size:.14,transparent:true,opacity:.68}));
 dust.frustumCulled=false;floor.add(dust);
 for(const j of sea?[10,11]:[12,13])sign(T,floor,spots[j][0],spots[j][1],3.3,spots[j][2]);
 return (t,pos)=>{
   swimmers.forEach((g,i)=>{
     const a=t*.19+i*2.4;
     if(g.userData.wave){g.userData.until=t+g.userData.wave;g.userData.wave=0;}
     const f=Math.max(0,((g.userData.until||0)-t)/2.7);
     g.position.set(Math.sin(a)*15,4+i%3*1.6+.65*Math.sin(t*2+i)+Math.sin(f*Math.PI)*2,6+Math.cos(a)*9);
     g.rotation.y=Math.atan2(15*Math.cos(a),-9*Math.sin(a));
     g.rotation.z=f*Math.PI*2;g.userData.swim(t);
   });
   for(let j=0;j<count;j++)points.setXYZ(j,21*Math.sin(j*1.32),(j*8.25+t*(sea?1.1:.3))%17,20*Math.cos(j*2.31));
   points.needsUpdate=true;
 };
}
export function district(T,id,kitten,low,where){
 const name=['Bellflower Square','The Drowned Quarter','Amethyst City'][id-41];
 const room=grove(T,id,name,['Meet the shopkeepers or start a shift.','Swim through the wreck and search the reef.','Explore the mine tracks and ruined temple.'][id-41],where);
 const animate=id===41?plaza(T,room,kitten):frontier(T,room,id===42,low);
 room.art.finish();
 for(const mesh of room.floor.children)if(mesh.isInstancedMesh){mesh.castShadow=!low;mesh.receiveShadow=true;}
 room.move=animate;
 return room;
}
