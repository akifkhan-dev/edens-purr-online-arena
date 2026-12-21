import {regions} from './island-rules.js';
import {elevation} from './relief.js';

const biomes=['#57904d','#484366','#becc65','#edcf94','#ecf6ff','#ac936b','#f4cf84','#c4e3fc','#37aeae','#87503b','#ecaa73'];
function paint(T,size,r,draw){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const c=canvas.getContext('2d');c.translate(size/2,size/2);c.scale(size/(r*2),size/(r*2));
 let seed=13579;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const oval=(x,z,w,h,color,a=0)=>{
   c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,h,a,0,Math.PI*2);c.fill();
 };
 const wash=(x,z,w,color)=>{
   const g=c.createRadialGradient(x,z,0,x,z,w);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
   c.fillStyle=g;c.fillRect(x-w,z-w,2*w,2*w);
 };
 function line(pts,width,color){
   c.lineWidth=width;c.strokeStyle=color;c.lineJoin=c.lineCap='round';c.beginPath();
   for(const [x,z] of pts)c.lineTo(x,z);c.stroke();
 }
 function stones(x,z,w,h,wood=false){
   c.fillStyle=wood?'#4e302d':'#887869';c.fillRect(x,z,w,h);
   const dy=wood?.95:1.46;
   c.save();c.beginPath();c.rect(x,z,w,h);c.clip();
   for(let b=z;b<z+h;b+=dy){
     for(let a=x-rand()*2;a<x+w;){
       const dx=wood?4+rand()*4:1.35+rand()*1.32;
       const shade=Math.floor(rand()*20);
       c.fillStyle=wood?'hsl(19 39% '+(28+shade)+'%)':'hsl(34 24% '+(56+shade)+'%)';
       c.beginPath();c.roundRect(a+.046,b+.045,dx-.09,dy-.09,wood?.03:.21);c.fill();
       line([[a+.16,b+.14],[a+dx-.17,b+.14]],.066,'#fff9d64a');
       if(wood)for(let n=0;n<4;n++)line([[a,b+.22+n*.19],[a+dx*.5,b+.25+n*.18],[a+dx,b+.22+n*.19]],.041,'#3c1f1f40');
       a+=dx;
     }
   }
   c.restore();
 }
 function path(pts,w=4.6){
   for(const [extra,col] of [[2,'#a8a35970'],[.8,'#c0ab66bd'],[0,'#d8b071'],[-1,'#e6c38a']])line(pts,w+extra,col);
   for(let j=1;j<pts.length;j++){
     const [x,z]=pts[j-1],dx=pts[j][0]-x,dz=pts[j][1]-z,len=Math.hypot(dx,dz);
     for(let k=0;k<len*6;k++){
       const f=rand(),b=(rand()-.5)*(w+2)/len;
       oval(x+f*dx-b*dz,z+f*dz+b*dx,.09+rand()*.19,.06+rand()*.12,rand()<.5?'#8b643844':'#fff0ba7a',rand()*3);
     }
   }
 }
 const kit={c,r,rand,wash,oval,line,stones,path};
 draw(kit);
 const tex=new T.CanvasTexture(canvas);tex.flipY=false;tex.anisotropy=4;
 return tex;
}
function zone(k,id,x=0,z=0,blend=false){
 const {c,oval,rand,wash,stones,line,path}=k;
 c.save();c.translate(x,z);
 if(blend){
   for(let j=0;j<70;j++){
     const a=j*2.4,b=24+rand()*6;
     wash(b*Math.sin(a),b*Math.cos(a),8,biomes[id]);
   }
   oval(0,0,26,26,biomes[id]);
 }else{c.fillStyle=biomes[id];c.fillRect(-46,-46,92,92);}
 for(let j=0;j<102;j++)wash(60*rand()-30,60*rand()-30,1+6*rand(),j%2?'#fffbd330':'#40204020');
 if(id===0){
   path(Array.from({length:27},(_,i)=>[4*Math.sin((i-13)*.37),(i-13)*2]),3.6);
   path([[0,-8],[11,-9],[21,-7]],2.5);
 }
 if(id===1||id===5){
   if(id===5)stones(-16,-16,32,32);
   for(let j=0;j<65;j++){
     const x=rand()*46-23,z=rand()*46-23;
     const pts=[[x,z],[x-.5,z-1.4],[x+1.5,z-2],[x+1,z-4],[x+3,z-6]];
     line(pts,.24,id===1?'#8b72cf':'#654a37');line(pts,.097,id===1?'#9efbff':'#483931');
   }
 }
 if(id===2){
   for(let j=-5;j<=5;j++)line([[j*4,-18],[j*4+2,0],[j*4,18]],1.18,'#f4cf6980');
   path([[-18,18],[1,9],[4,-9],[18,-21]]);
 }
 if(id===4)line([[-10,26],[5,12],[6,4],[-6,-6],[4,-26]],3.5,'#9bd9efbb');
 if(id===8)for(let j=0;j<180;j++){
   const a=rand()*60-30,b=rand()*60-30;
   line([[a,b],[a+1,b-.82],[a+2,b-.34],[a+2.5,b+.96]],.085,'#bcfef851');
 }
 if(id===9)stones(-22,-27,44,54,true);
 if(id===10)for(let j=-8;j<=8;j++)for(let h=-8;h<=8;h++){
   oval(j*4,h*4,1.87,1.87,'#d8925b');oval(j*4,h*4,1.7,1.7,'#f8c783');
   for(let n=0;n<6;n++)oval(j*4+Math.cos(n*1.047),h*4+Math.sin(n*1.047),.13,.14,'#a45237');
 }
 c.restore();
}
function field(k){
 const {c,rand,wash,path,stones,oval}=k;
 c.fillStyle='#87b962';c.fillRect(-145,-145,290,290);
 for(let i=0;i<900;i++)wash(rand()*288-144,rand()*288-144,3+rand()*13,i%2?'#d2e26857':'#39856066');
 for(const r of regions){
   zone(k,r.id,r.x,r.z,true);
   path(Array.from({length:18},(_,j)=>{
     const t=.11+j*.038;return [r.x*t+Math.sin(t*12)*1.8,r.z*t+Math.cos(t*12)*1.8];
   }));
 }
 path([[-52,-99],[2,-118],[29,-103],[92,-103]]);
 path([[6,19],[2,39],[0,66]]);
 path([[-40,24],[-28,21],[-10,25],[2,20],[14,22],[32,21]]);
 // Two coastal walks connect the outer arcades with the island trails.
 for(const side of [-1,1]){
   path([[120*side,-24],[120*side,40]]);
   path([[98*side,0],[120*side,4]]);
   path([[83*side,-16],[104*side,-16],[120*side,-15]],3.4);
   path([[83*side,28],[104*side,28],[120*side,29]],3.4);
 }
 path([[0,20],[0,2]],5.3);
 for(const [x,z] of [[0,-7],[-32,-48],[32,-48],[-58,0],[58,0],[-32,48],[32,48]]){
   wash(x,z,12,'#93552fe6');stones(x-4,z+3,8,4);
 }
 for(let i=0;i<650;i++){
   const x=rand()*262-131,z=rand()*262-131;
   if(regions.some(r=>Math.hypot(x-r.x,z-r.z)<32)||Math.hypot(x,z)<22)continue;
   for(let j=0;j<3;j++)oval(x+.16*Math.cos(j*2.094),z+.16*Math.sin(j*2.094),.17,.135,'#337f4b99',j*2.094);
 }
 for(let i=0;i<7400;i++){
   const x=rand()*280-140,z=rand()*280-140;
   if(z>60&&Math.abs(x)<33)continue;
   oval(x,z,.13+rand()*.19,.13, i%3?'#24482432':'#fffeb854',rand()*3);
 }
}
export function tiled(T,parent,id,x=0,z=0,r=32,y=.013,shape='disc'){
 const tex=paint(T,768,r,k=>zone(k,id));
 const mat=new T.MeshStandardMaterial({map:tex,color:0x929292,roughness:[1,8,9].includes(id)?.42:.88});
 mat.userData.ownsMap=true;
 const geo=shape==='disc'?new T.CircleGeometry(r,96):new T.PlaneGeometry(43,53);
 const uv=geo.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setY(j,1-uv.getY(j));
 const g=new T.Mesh(geo,mat);g.rotation.x=-Math.PI/2;g.position.set(x,y,z);
 g.receiveShadow=true;parent.add(g);return g;
}
// Fine grain stays in world units, independent of island radius or camera zoom.
export function surface(T,parent,{radius,exploring,low,paintArena}){
 const tex=paint(T,low?1024:2048,radius,exploring?field:paintArena);
 const geo=new T.PlaneGeometry(radius*2,radius*2,exploring?248:64,exploring?248:64);
 geo.rotateX(-Math.PI/2);
 const v=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<v.count;i++){
   const scale=Math.min(1,radius/Math.hypot(v.getX(i),v.getZ(i))),x=v.getX(i)*scale,z=v.getZ(i)*scale;
   v.setXYZ(i,x,.013+(exploring?elevation(x,z):0),z);
   uv.setXY(i,.5+x/(2*radius),.5+z/(2*radius));
 }
 geo.computeVertexNormals();
 const snowCover={value:0},seasonTint={value:new T.Color()},wet={value:0},phase={value:0},light={value:1};
 const mat=new T.MeshStandardMaterial({map:tex,color:0x949494,roughness:.79});
 mat.userData.ownsMap=true;
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{snowCover,seasonTint,wet,phase,daylight:light,isField:{value:exploring?1:0}});
   s.vertexShader='varying vec3 fieldPos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfieldPos=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=`varying vec3 fieldPos;
   uniform float wet,phase,daylight,isField,snowCover; uniform vec3 seasonTint;
   float fleck(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
   float grain(vec2 v){
     vec2 i=floor(v),f=smoothstep(0.,1.,fract(v));
     return mix(mix(fleck(i),fleck(i+vec2(1.,0.)),f.x),mix(fleck(i+vec2(0.,1.)),fleck(i+1.),f.x),f.y);
   }
   `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 st=fieldPos.xz;
    float patina=grain(st*1.73);
    float grit=grain(st*vec2(11.,18.));
    diffuseColor.rgb*=daylight*(.83+.19*grit+.15*patina);
    diffuseColor.rgb*=seasonTint;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.77,.91)*daylight,snowCover*(.43+.39*grain(st*.28)+.07*grit));
    float film=wet*smoothstep(.27,.73,grain(st*.42));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.58,.69,.83),film);
   `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,max(film,isField*(1.-smoothstep(20.,30.,distance(st,vec2(0.,-94.))))));').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`vec3 reflection=reflect(-normalize(vViewPosition),normal);
    outgoingLight+=film*vec3(.28,.36,.44)*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.)*(.84+.16*sin(phase+reflection.x*19.));
    gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
 };
 const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;parent.add(mesh);
 return (dt,sun)=>{
   snowCover.value=sun?.snow||0;
   seasonTint.value.setHex([0xfff4f8,0xfffbdc,0xffc595,0xcbdeff][sun?.season]??0xffffff);
   phase.value+=dt;wet.value+=((sun?.weather==='Rain'?1:0)-wet.value)*Math.min(1,dt*.23);light.value=sun?.night?.62:1;};
}
