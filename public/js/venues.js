import {studio} from './island-art.js';
import {surface} from './finishes.js';
export const venues=[
 ['Sakura Sanctuary','#ffc7d7',0xeea6bd,0xb64c5f,0xffd07c],
 ['Neon Rooftops','#171634',0x3c3377,0x20e6ff,0xfe67d3],
 ['Royal Cat Courtyard','#f5d8ae',0xe4c096,0x2d7297,0xfbb54e],
 ['Tropical Paw Paradise','#82d8ea',0x9cdeda,0x00ab9f,0xff8863],
 ['Moonlight Coliseum','#201947',0x4d4e99,0x9faeff,0xf4ce89]
];
const tau=Math.PI*2;
function paint({c,rand,line,oval,stones,wash},id){
 const dark=id===1||id===4;
 const basic=['#93bd71','#21234a','#ebe0cc','#eeca82','#393d68'][id];
 c.fillStyle=basic;c.fillRect(-130,-130,260,260);
 function band(r,w,color){
   c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke();
 }
 if(id===0){
   for(let i=0;i<380;i++)wash(rand()*250-125,rand()*250-125,14,i%2?'#5f8b46':'#c6d374');
   for(let j=0;j<8;j++){
     c.rotate(tau/8);stones(-2.5,17,5,111);
     oval(21,69,11,23,'#ebe09e');oval(21,69,10,22,'#499a9b');
     for(let l=0;l<20;l++)oval(18+rand()*7,53+rand()*30,.85,.42,l%2?'#ffb15f':'#fff6c6',rand()*5);
   }
   for(let i=0;i<4300;i++)oval(rand()*250-125,rand()*250-125,.25,.14,i%3?'#f5aabb':'#ffd6d5',rand()*4);
 }
 if(id===1||id===2){
   for(let i=-16;i<16;i++)for(let j=-16;j<16;j++){
     c.fillStyle=id===1?(i%2===j%2?'#282d51':'#262343'):(Math.abs(i+j)%2?'#e6d0b1':'#fcf3dd');
     c.fillRect(i*8+.09,j*8+.09,7.82,7.82);
     if(id===1)line([[i*8,j*8],[i*8+7.6,j*8]],.15,j%4?'#3f4973':'#2bdbe9');
     else line([[i*8,j*8],[i*8+2,j*8+4],[i*8+6,j*8+5],[i*8+8,j*8+8]],.075,'#b597746a');
   }
   for(let j=0;j<8;j++){
     c.rotate(tau/8);
     line([[0,18],[0,128]],id===1?1.4:5,id===1?'#8155c5':'#a9435c');
     for(const s of [-1,1])line([[s*2.8,18],[s*2.8,128]],.31,id===1?'#6de6ff':'#f4c570');
   }
 }
 if(id===3){
   for(let j=0;j<58;j++)wash(rand()*230-115,rand()*230-115,13,'#fff09b');
   for(let j=0;j<7;j++){
     c.rotate(tau/7);oval(27,84,18,33,'#fff1bf');oval(27,84,17,32,'#69d3cc');oval(27,84,14,29,'#2eaabd');
     stones(-3,15,6,114,true);
     for(let k=0;k<30;k++)oval(21+rand()*10,61+rand()*47,1+rand(),.14,'#fafde899');
   }
 }
 if(id===4){
   for(let j=0;j<12;j++){
     c.rotate(tau/12);const pts=[];
     for(let k=0;k<8;k++)pts.push([rand()*14-7,20+k*13]);
     line(pts,.21,'#9294dd');
     for(const [x,z] of pts){wash(x,z,3,'#7a79e2');oval(x,z,.58,.58,'#fff3bc');}
   }
   for(let j=0;j<900;j++)oval(rand()*250-125,rand()*250-125,.14,.14,'#e2dbff');
 }
 const accent=['#ffe1ad','#42e3fc','#bc8643','#fff0bc','#f2ce7a'][id];
 for(const r of [17,19,42,86,123,125])band(r,r===19?.88:.27,accent);
 oval(0,0,16.9,16.9,['#f7c5bb','#312764','#b45366','#ffe29b','#333765'][id]);
 for(let i=0;i<12;i++){
   c.rotate(tau/12);
   oval(0,13,1.39,2.88,dark?'#696eb5':'#fff3cb');
   line([[-.74,13],[0,14.9],[.74,13],[0,11.3],[-.74,13]],.32,accent);
 }
 oval(0,1.68,4.68,3.3,accent);
 for(let i=-1.5;i<=1.5;i++)oval(i*3,-3.1+Math.abs(i),1.21,1.66,accent,i*.27);
}
export function arenaDecor(T,parent,id,low){
 const [,,fog,accent,gold]=venues[id],cream=0xffecbd,wood=0x754337;
 const a=studio(T,parent),night=id===1||id===4;
 const ground=surface(T,parent,{radius:128,low,paintArena:k=>paint(k,id)});
 const count=id===1?48:32;
 for(let j=0;j<count;j++){
   const angle=j*tau/count,s=Math.sin(angle),c=Math.cos(angle),x=s*136,z=c*136;
   function block(col,y,w,h,d,r=136,u=0){a.box(col,s*r+c*u,y,c*r-s*u,w,h,d,0,angle);}
   if(id===1){
     const h=13+(j*31%49);
     block(j%2?0x29294e:0x312448,h/2,17,h,15,146);
     for(let b=3;b<h;b+=4)for(const side of [-1,1])block(b%3?accent:gold,b,5,1,.3,138,side*3.8);
     block(accent,h,18,.48,16,146);
     block(0x181832,1,17,2,1,129);block(gold,2,17,.24,1,129);
   }else if(id===2||id===4){
     const h=id===2?15:22;
     for(let k=0;k<5;k++)block(id===2?0xcda473:0x625e90,1.6+k*2,29,2,7,134+k*4);
     a.disc(id===2?cream:0x9a99cd,x,h/2,z,1.68,h,1.68);
     for(const y of [2,h-1])a.disc(gold,x,y,z,2.33,1.6,2.33);
     block(id===2?cream:0x827ba2,h+1,28,2.2,6);
     block(accent,h-4,6,10,.3,133);
     block(gold,h-4,1.5,7,.24,132.7);
     if(id===2&&j%2===0){
       a.disc(cream,x,1,z,7,2,7);a.disc(0x4cbcef,x,2.1,z,6,.37,6);
       for(let i=-3;i<=3;i++)a.ball(0x8fddff,x+c*i,3,z-s*i,.24,5-Math.abs(i),.24);
     }
   }else{
     a.disc(wood,x,6,z,1.12,12,1.12);
     if(id===0){
       for(let k=0;k<10;k++)a.ball([0xf57499,0xffafbc,0xffc6d7][k%3],x+Math.sin(k*2.4)*5,10+k%4*1.64,z+Math.cos(k*2.4)*5,6,4,5);
       if(j%4===0){
         for(const u of [-8,8])block(accent,7,1.16,14,1,130,u);
         block(wood,15,25,1.25,2,130);block(accent,12.6,22,1,1.35,130);
       }
     }else{
       for(let k=0;k<8;k++)a.ball(k%2?0x61a94b:0x2c9666,x+Math.sin(k*.785)*4,12,z+Math.cos(k*.785)*4,1.95,.94,5.7,0,k*.785);
       for(let k=-1;k<2;k++)a.ball(wood,x+k,10,z+.64,.76,.82,.74);
     }
   }
 }
 a.finish();
 if(night)for(const mesh of parent.children)if(mesh.isInstancedMesh&&[accent,gold].some(col=>mesh.material.color.equals(new T.Color(col).multiplyScalar(.61)))){
   mesh.material.emissive.copy(mesh.material.color);mesh.material.emissiveIntensity=1.5;
 }
 if(id===3){
   const water=new T.Mesh(new T.CircleGeometry(225,92),new T.MeshStandardMaterial({color:0x21aabe,roughness:.25}));
   water.rotation.x=-Math.PI/2;water.position.y=-1;parent.add(water);
 }
 return ground;
}
export function bouncePad(T,i){
 const g=new T.Group(),a=studio(T,g),[,,,c,b]=venues[i];
 a.disc(0x463456,0,.37,0,2.44,.72,2.44);a.disc(c,0,.89,0,2.34,.39,2.34);a.disc(b,0,1.13,0,2,.15,2);
 for(let k=0;k<8;k++){
   const t=k*tau/8,x=Math.sin(t),z=Math.cos(t);
   if(i===0||i===3)a.ball(i?0x55be89:0xffadc9,x*1.42,1.25,z*1.42,.47,.18,.9,0,t);
   else a.box(i===1?0x1af8fa:0xffffff,x*1.66,1.24,z*1.66,.46,.13,i===4?.64:.36,0,t);
 }
 for(const s of [-1,1])a.box(0x513661,s*.43,1.48,0,1.2,.19,.27,0,-s*.55);
 a.finish();return g;
}
