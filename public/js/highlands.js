import {studio} from './island-art.js';
import {tiled} from './finishes.js';
import {crossing,deck,elevation,rocks} from './relief.js';
const gold=0xffbc46,cream=0xffeab5,wood=0x7c462e;
function radial(T,color,opacity){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffffff88');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,64,64);
 const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
 m.userData.ownsMap=true;return m;
}
export function contact(T,root){
 const g=new T.Mesh(new T.PlaneGeometry(4.5,4.45),radial(T,0x281731,.52));g.rotation.x=-Math.PI/2;root.add(g);return g;
}
export function highlands(T,world,cat,explore,low){
 const b=new T.Group(),a=studio(T,b);world.add(b);
 b.userData.barriers=[-1,1].map(s=>[0,s*2.4,20,.18,5.1,3.3]);
 b.position.set(crossing.x,0,crossing.z);
 for(let j=-13;j<=13;j++){
   const x=j*.78,y=deck(x+61,-103);
   a.box(j%2?wood:0xb4793e,x,y-.134,0,.75,.26,5.1,x*.018);
   for(const s of [-1,1]){
     if(j%3===0)a.disc(wood,x,y+1.14,2.4*s,.11,2.54,.11);
     a.box(cream,x,y+1.95+x*x*.008,2.4*s,.85,.115,.12,x*.034);
     a.box(wood,x,y-.15,2.4*s,.87,.26,.26,.018*x);
   }
 }
 for(const x of [-10,10])for(const z of [-2.6,2.6]){
   a.disc(wood,x,7.6,z,.29,4.4,.29);a.ball(gold,x,9.88,z,.42,.53,.42);
 }
 a.finish();
 const props=new T.Group(),p=studio(T,props);world.add(props);
 for(const [x,z] of [[-57,-103],[-53,108],[87,95]]){
   const h=elevation(x,z);
   for(const s of [-1,1]){
     p.disc(wood,x+3*s,h+1,z-1,.15,3,.15);
     p.ball(gold,x+3*s,h+2.6,z-1,.35,.48,.35);
   }
   p.box(wood,x,h+.76,z-1,6,.22,.72);
 }
 for(const {x,z,h} of rocks){
   p.disc(0x77758c,x,h/2,z,1.68,h,1.68);
   p.disc(0x97bd76,x,h-.05,z,1.65,.1,1.65);
 }
 (world.userData.barriers??=[]).push(...[-1,1].map(s=>[75+s*4.66,19,3.24,13.15,0,6.4]),[75,19,11,13,4.53,3]);
 // A sheltered passage behind the waterfall.
 for(let j=0;j<7;j++){
   const z=14+j*1.65;
   for(const s of [-1,1]){
     p.ball(0x575b75,75+s*4.66,2,z,1.62,4.4,1.64);
     p.ball(j%2?0x87fff7:0xdcb1ff,75+s*3.05,1.08,z,.28,1.05,.29,s*.32);
   }
   p.ball(0x365867,75,6,z,5.53,1.47,1.44);
 }
 p.disc(0x4fb1b3,75,.08,15,2.85,.1,2.62);p.finish();
 const sunbeams=new T.Group();world.add(sunbeams);
 const mist=new T.Group();world.add(mist);
 const ray=radial(T,0xffe6a6,.17),fog=radial(T,0xfff4e6,.22);
 ray.blending=T.AdditiveBlending;
 for(let i=0;i<(low?5:14);i++){
   const shaft=new T.Mesh(new T.PlaneGeometry(2+i%4,25),ray);
   shaft.position.set(-98+i*2.54,7,-46+Math.sin(i)*10);shaft.rotation.z=-.46;sunbeams.add(shaft);
   const cloud=new T.Mesh(new T.PlaneGeometry(42,5),fog);mist.add(cloud);
 }
 // A short, local patch of swaying clover avoids an island-sized field of meshes.
 const leaves=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshStandardMaterial({color:0x4e953a}),low?108:360);
 leaves.frustumCulled=false;
 const stem=new T.Object3D();
 for(let i=0;i<leaves.count;i++){
   const j=Math.floor(i/3),a=i*2.094,r=6+j*13%26;
   const x=r*Math.cos(j*2.4)+Math.cos(a)*.18,z=r*Math.sin(j*2.4)+Math.sin(a)*.18;
   stem.position.set(x,Math.abs(x)<11&&Math.abs(z+7)<7?-.8:.14,z);stem.scale.set(.24,.055,.17);stem.rotation.set(0,-a,.3);stem.updateMatrix();
   leaves.setMatrixAt(i,stem.matrix);
 }
 world.add(leaves);
 const light=new T.PointLight(0xffb051,0,10,1.5);world.add(light);light.position.set(0,2.9,-8);
 const dust=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array((low?32:124)*3),3);
 dust.setAttribute('position',coords);
 const specks=new T.Points(dust,new T.PointsMaterial({color:0xffe8a8,size:.069,transparent:true,opacity:.76,depthWrite:false}));
 specks.frustumCulled=false;world.add(specks);
 const halos=new T.Group();world.add(halos);
 const glow=radial(T,0xafffff,.42);glow.blending=T.AdditiveBlending;
 for(const [x,y,z] of [[75,1.55,15],[0,3,-94],[-57,10,-103],[0,3,-10]]){
   const g=new T.Mesh(new T.PlaneGeometry(7,7),glow);g.position.set(x,y,z);halos.add(g);
 }
 return (t,sky)=>{
   const {x,z}=cat.position;
   props.visible=Math.abs(x)>20;
   leaves.position.x=.065*Math.sin(t*(sky.weather==='Breeze'?3:1.4));
   b.visible=Math.hypot(x-61,z+103)<92;
   sunbeams.visible=!sky.night&&Math.hypot(x+83,z+49)<48;
   mist.visible=sky.phase==='Sunrise'||sky.weather==='Mist';
   if(mist.visible)mist.children.forEach((g,i)=>g.position.set(x+24*Math.cos(i*2.4+t*.05),1.15,z+28*Math.sin(i*2.4)));
   for(let j=0;j<coords.count;j++)coords.setXYZ(j,x+14*Math.sin(j*3.7+t*.044),.45+(j*.87+t*.22)%7,z+13*Math.cos(j*1.3+t*.054));
   coords.needsUpdate=true;
   const hasWindow=explore.state.owned.includes('window')&&!explore.state.hidden.includes('window');
   light.intensity=sky.night&&hasWindow?1.8:0;
   halos.children[3].visible=light.intensity>0;
   glow.opacity=.34+.07*Math.sin(t*2);
 };
}
export function detailing(T,root,id){
 const a=studio(T,root);
 for(let i=0;i<30;i++){
   const t=i*2.4,x=Math.cos(t)*20,z=Math.sin(t)*20;
   if(id===0){
     a.disc(cream,x,.39,z,.135,.78,.135);a.ball(i%2?0xdd4752:0xd29240,x,.81,z,.55,.39,.55);
     for(let j=0;j<3;j++)a.ball(cream,x+.26*Math.cos(j*2),1.14,z+.26*Math.sin(j*2),.084,.06,.08);
     a.ball(0x738d48,x,.19,z-.8,1.38,.33,.53,0,-t);
   }else if(id===2&&Math.abs(x)>10&&i<12){
     const u=i*3-17;
     for(const s of [-1,1]){
       a.disc(wood,19*s,1,u,.18,2,.18);for(const y of [.58,1.55])a.box(wood,19*s,y,u+1.5,.16,.24,3.2);
     }
   }else if(id===3&&Math.abs(x)>4){
     for(let k=-1;k<=1;k++){
       a.disc(0x75a043,x+.25*k,1,z-4,.055,2,.055);a.ball(wood,x+.25*k,2,z-4,.12,.46,.12);
     }
   }else if(id===4&&Math.abs(x)>9){
     a.disc(wood,x,2,z,.38,4,.38);
     for(let j=0;j<3;j++){
       a.ball(0x277066,x,2+j*1.38,z,2.1-j*.48,1.8,2-j*.42);
       a.ball(0xf3faff,x,3+j*1.38,z,1.91-j*.47,.97,1.84-j*.47);
     }
   }else if(id===5){
     a.box(0x738853,x,.18,z,2.3,.26,.36,0,t);
     for(let j=0;j<4;j++)a.ball(0x47774e,x+.52*j,.28,z+.54*Math.sin(j),.53,.12,.38);
   }
 }
 a.finish();
}
export function farShore(T,floor,id){
 const a=studio(T,floor),flames=[];
 const clock={value:0};
 if(id===3){
   const threads=[];
   for(const s of [-1,1])for(const z of [-21,21]){
     const strand=(r,t)=>new T.Vector3(s*(19-r*Math.cos(t)),8-r*Math.sin(t),z);
     for(let j=0;j<8;j++){
       const t=j*Math.PI/14;
       threads.push(strand(0,t),strand(5,t));
       if(j)for(let r=1;r<=4;r++)threads.push(strand(r,t),strand(r,t-Math.PI/14));
     }
   }
   floor.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(threads),new T.LineBasicMaterial({color:0xfefaff,transparent:true,opacity:.45})));
 }
 if(id===2){
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock},
     vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec2 p;uniform float time;
     void main(){
       vec2 wave=p+.44*sin(p.yx*1.6+time*.8);
       float line=abs(sin(wave.x+time*.36)+cos(wave.y+time*.22));
       gl_FragColor=vec4(.65,1.,1.,.29*(1.-smoothstep(.0,.18,line)));
     }`});
   const shine=new T.Mesh(new T.CircleGeometry(28,64),mat);shine.rotation.x=-Math.PI/2;shine.position.y=.06;floor.add(shine);
 }
 if(id===1){
   const gardens=[[0,17],[-14,0],[8,-14]];
   for(const [x,z] of gardens){
     const lawn=tiled(T,floor,7,x,z,8.25,.031);
     lawn.material.color.setHex(0x427457);
     for(let j=0;j<18;j++){
       const u=x+6.8*Math.sin(j*2.4),v=z+6.8*Math.cos(j*2.4);
       a.ball(0x37916d,u,.16,v,.47,.28,.43);
       a.ball(j%2?0xfe669c:0xffbc34,u,.45,v,.23,.26,.25);
     }
   }
   for(let i=0;i<2;i++){
     const [x,z]=gardens[i],[u,v]=gardens[i+1];
     for(let j=0;j<25;j++)a.ball(0xefdfff,x+(u-x)*j/24,-.49,z+(v-z)*j/24,2,.53,1.32);
   }
 }else tiled(T,floor,6+id,0,0,id===0?29:32,[.048,0,.037,.038,.02][id],id===3?'rect':'disc');
 for(let i=0;i<42;i++){
   const t=i*2.4,r=10+i%17,x=Math.sin(t)*r,z=Math.cos(t)*r;
   if(id===0){
     for(let j=-2;j<=2;j++)a.ball(i%2?0xffbc9d:cream,x+j*.086,.17,z,.09,.12,.35,j*.19,j*.29);
   }else if(id===2){
     for(let j=-2;j<=2;j++)a.ball(i%2?0xeb6982:0xe39c53,x+j*.37,.74,z,.18,1.3,.29,-j*.31);
   }else if(id===3&&i<9){
     for(const s of [-1,1]){
       a.disc(cream,s*19,1.4,i*5-20,.22,2.8,.22);
       const flame=new T.Mesh(new T.SphereGeometry(.26,8,6),new T.MeshBasicMaterial({color:0xffc05b}));
       flame.position.set(s*19,3,i*5-20);floor.add(flame);flames.push(flame);
     }
   }else if(id===4&&i<13){
     // Keep the cakes outside the playable radius and the arrival sight line.
     const h=6+i%4,u=33*Math.sin(t),v=33*Math.cos(t);
     if(v>0&&Math.abs(u)<9)continue;
     a.box(0xe18e68,u,h*.5,v,5,h,5);
     a.ball(0xffdfde,u,h,v,3.65,2.6,3.6);
   }
 }
 if(id===4)for(const s of [-1,1])for(let j=-4;j<=4;j++)a.disc(0x743224,s*9+j*.44,4,-25,.37,8+Math.sin(j),.55);
 a.finish();
 return t=>{clock.value=t;flames.forEach((g,i)=>{g.scale.y=1.5+.56*Math.sin(t*7+i*1.7);g.scale.x=.78+.13*Math.cos(t*5+i);});};
}
