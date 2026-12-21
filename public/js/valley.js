import {nearEntrance} from './explore.js';
import {place,batch} from './world-models.js';
import {studio} from './island-art.js';
import {elevation} from './relief.js';
export function landscape({T,world,low,cat,scene,camera,renderer,quality}){
 const ridge=new T.Group(),garden=new T.Group();
 world.add(ridge,garden);
 const cliffs=studio(T,ridge),a=studio(T,garden);
 const fern=0x39865b,grass=0x79b85c,oak=0x88583a,cream=0xffefbf;
 // Keep the tall ridgeline outside the playable radius.
 for(let i=0;i<84;i++){
   const t=i*Math.PI/42,x=Math.sin(t),z=Math.cos(t),r=171+10*Math.sin(9*t),h=17+11*Math.cos(6*t)+6*Math.sin(13*t);
   if(z>.74&&place(ridge,'mountain-range',x*r,-3,z*r,[34,Math.max(12,h+7),32],t))continue;
   cliffs.ball(i%2?0x577f83:0x68878a,x*r,-3,z*r,16,h,16);
   cliffs.ball(z>.74?0xe8f6ff:i%3?fern:grass,x*r,h*.48-3,z*r,14,h*.64,14);
   for(let j=0;j<3;j++){
     if(h<7)continue;
     const u=x*(r-7)+j*2,v=z*(r-7),y=h*.24;
     cliffs.disc(oak,u,y,v,.54,7,.54);
     for(let k=0;k<3;k++)cliffs.ball(k===2?grass:fern,u,y+3+k*2,v,3-k*.62,2.38,3-k*.62);
   }
 }
 cliffs.finish();batch(T,ridge);
 for(let j=0;j<(low?94:340);j++){
   const t=j*2.39996,r=13+(j*43%124),x=Math.cos(t)*r,z=Math.sin(t)*r;
   if((Math.abs(x)<12&&Math.abs(z+7)<8)||nearEntrance(x,z,1.8))continue;
   if(Math.hypot(x-83,z-45)<23||Math.hypot(x,z-94)<32)continue;
   if(place(garden,['grass-clump','daisy-patch','lavender-bush','small-rock-set','fern'][j%5],
     x,elevation(x,z)+.035,z,[2.5,.57+.11*(j%4),2.4],t))continue;
   for(let k=-1;k<=1;k++){
     const u=x+.63*k,y=elevation(u,z),h=.59+.22*Math.sin(j+k);
     a.disc(fern,u,y+h/2,z,.043,h,.043);a.ball(grass,u+.12,y+.29,z,.28,.09,.12,.44);
     for(let l=0;l<5;l++)a.ball([0xff7084,cream,0xb094ea][j%3],u+.146*Math.sin(l*1.257),y+h,z+.146*Math.cos(l*1.257),.13,.091,.13);
     a.ball(0xffb82e,u,y+h+.05,z,.092,.085,.091);
   }
 }
 for(const x of [81,85]){
   (garden.userData.barriers??=[]).push([x,63,.28,16,0,2.04]);
   for(let z=55;z<=71;z+=4){
     a.disc(oak,x,1,z,.14,2,.14);
     a.ball(cream,x,2,z,.19,.16,.19);
     if(z<71)a.box(0xbc8153,x,1.52,z+2,.14,.15,4);
   }
 }
 for(let i=0;i<12;i++){
   // Keep a clear lane at x=83 from the lake to the fishing tunnel.
   const x=[70,79.3,66.6,87.5][i%4],z=25-i%3;
   if(i<4)garden.userData.barriers.push([x,24,4.55,6.44,0,6.7]);
   a.ball(0x596977,x,2,z,2.45,4+i%5,2.4);a.ball(fern,x,5+i%5,z,2.55,1.43,2.52);
 }
 a.finish();batch(T,garden);
 const breeze={value:0};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const node of garden.children){
   if(!node.isInstancedMesh||!/^(grass-clump|daisy-patch|lavender-bush|fern) grove$/.test(node.name))continue;
   node.material=node.material.clone();node.material.userData.worldShared=false;
   node.material.customProgramCacheKey=()=>'valley-wind';
   node.material.onBeforeCompile=shader=>{
     shader.uniforms.windClock=breeze;
     shader.vertexShader='uniform float windClock;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       float seed=dot(instanceMatrix[3].xz,vec2(.48,.27));
       transformed.x+=max(0.,position.y)*(.095*sin(windClock+seed)+.045*sin(2.1*windClock+seed));
       #include <project_vertex>`);
   };
 }
 const foam=new T.Group(),falls=studio(T,foam);world.add(foam);
 for(let i=0;i<11;i++)falls.ball(i%3?0x80defc:0xd2fbff,(i-5)*.57,3,0,.47,4.8,.48);
 foam.position.set(75,0,26);falls.finish();
 const spray=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0xd5f6ff,opacity:.71,transparent:true}),low?34:92);
 const dummy=new T.Object3D();foam.add(spray);spray.frustumCulled=false;
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4();
 const film=quality?.mode==='cinema';
 const rt=low?null:new T.WebGLRenderTarget(film?640:320,film?384:192);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{paw:{value:cat.position},run:{value:0},mirrorTex:{value:rt?.texture||null},reflected:{value:0},projection:{value:matrix},time:{value:0},sky:{value:new T.Color()},sun:{value:0}},
 vertexShader:`varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`uniform mat4 projection;uniform sampler2D mirrorTex;uniform float reflected;
 varying vec3 wp;uniform float time,sun,run;uniform vec3 sky,paw;
 void main(){
 vec2 p=wp.xz;float a=sin(2.7*p.x+time*1.4+sin(p.y*1.4)),b=cos(p.y*3.+time*2.+cos(p.x*1.2));
 float range=length(wp.xz-paw.xz);
 float wake=sin(range*6.-time*7.)*exp(-range*.6)*run;
 a+=wake;b+=wake;
 vec3 N=normalize(vec3(a*.12,1.,b*.16)),V=normalize(cameraPosition-wp);
 vec3 R=reflect(-V,N);
 float edge=pow(1.-clamp(dot(V,N),0.,1.),2.);
 vec3 lake=mix(vec3(.012,.24,.29),sky,.27+edge*.64);
 if(reflected>.5){
   vec4 q=projection*vec4(wp,1.);
   vec2 uv=.5+.5*q.xy/q.w+.006*vec2(a,b);
   if(q.w>0.&&min(uv.x,uv.y)>0.&&max(uv.x,uv.y)<1.)lake=mix(lake,texture2D(mirrorTex,uv).rgb,.37+.52*edge);
 }
 vec2 st=(wp.xz-vec2(83.,45.))/vec2(22.85,20.8);
 float shore=smoothstep(.82,.99,length(st))*(1.-step(1.01,length(st)));
 float lace=sin(length(st)*115.-time*2.+a+b);
 lake+=vec3(.39,.69,.68)*shore*(.25+.72*smoothstep(.4,1.,lace));
 lake+=vec3(.16,.26,.29)*abs(wake);
 float shine=pow(max(0.,dot(R,normalize(vec3(-.25,.44,-.83)))),80.);
 lake+=mix(vec3(.63,.8,1.)*1.6,vec3(1.,.84,.57),sun)*shine+.12*smoothstep(1.79,2.,a+b);
 gl_FragColor=vec4(lake*(.42+.58*sun),.59+edge*.26);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 }`});
 const lake=new T.Mesh(new T.CircleGeometry(1,64),mat);lake.rotation.x=-Math.PI/2;lake.scale.set(22.85,20.8,1);lake.position.set(83,.105,45);world.add(lake);
 // The lake and all nearby puddles share one mirrored view and render budget.
 const ice=new T.Mesh(lake.geometry,new T.MeshStandardMaterial({color:0x9ad8ed,roughness:.29,metalness:.21}));
 ice.rotation.copy(lake.rotation);ice.scale.copy(lake.scale);ice.position.copy(lake.position);ice.position.y=.15;world.add(ice);
 const puddles=new T.Group();world.add(puddles);
 for(const [i,[x,z]] of [[0,15],[-15,7],[16,1],[41,-65],[-49,-29],[37,37],[-34,20],[30,-15],[5,36],[-8,-33]].entries()){
   const pool=new T.Mesh(new T.CircleGeometry(1,32),mat);
   pool.rotation.x=-Math.PI/2;pool.rotation.z=i*1.35;pool.position.set(x,.077,z);
   pool.scale.set(2.7+i%3,1.45,1);puddles.add(pool);
 }
 let wet=0;
 const update=(t,sky)=>{
   breeze.value=reduced.matches?0:t*1.8;
   const near=Math.hypot(cat.position.x-83,cat.position.z-45)<86;
   ice.visible=near&&sky.season===3;foam.visible=lake.visible=near&&!ice.visible;
   wet+=((sky.weather==='Rain'?1:0)-wet)*.022;
   puddles.visible=wet>.05&&puddles.children.some(g=>g.position.distanceTo(cat.position)<27);
   puddles.children.forEach(g=>g.scale.y=1.45*wet);
   mat.uniforms.run.value=reduced.matches?0:Math.min(1,Math.hypot(cat.velocity.x,cat.velocity.z)/7);
   if(!near&&!puddles.visible)return;
   mat.uniforms.time.value=t;mat.uniforms.sun.value=sky.night?.19:1;
   mat.uniforms.sky.value.setHex(sky.night?0x324180:sky.phase==='Sunset'?0xff9673:0x89e4ff);
   if(!near)return;
   for(let i=0;i<spray.count;i++){
     const f=(t*.84+i*.618)%1;
     dummy.position.set(3.25*Math.sin(i*3.63),i%2?7*(1-f*f):.18+5*f*(1-f),i%2?.51+f:3*f);
     dummy.scale.set(.13,i%2?.64:.15,.16);dummy.updateMatrix();spray.setMatrixAt(i,dummy.matrix);
   }
   spray.instanceMatrix.needsUpdate=true;
 };
 let last=-Infinity;
 update.reflect=()=>{
   if(quality?.conserve||!rt||!renderer.setRenderTarget||camera.position.y<.2||(!puddles.visible&&Math.hypot(cat.position.x-83,cat.position.z-45)>36)){
     mat.uniforms.reflected.value=0;return;
   }
   const clock=performance.now();
   if(clock-last<(film?67:100))return;
   last=clock;
   const target=camera.getWorldDirection(new T.Vector3());target.y*=-1;
   mirror.position.copy(camera.position);mirror.position.y=.21-camera.position.y;
   mirror.up.set(0,-1,0);mirror.lookAt(target.add(mirror.position));mirror.updateMatrixWorld();
   mirror.projectionMatrix.copy(camera.projectionMatrix);
   // Oblique near plane clips ground below the surface in the reflected view.
   const plane=new T.Plane(new T.Vector3(0,1,0),-.106).applyMatrix4(mirror.matrixWorldInverse);
   const clip=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
   const p=mirror.projectionMatrix.elements;
   const q=new T.Vector4((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
   if(Math.abs(clip.dot(q))<.001)return;
   clip.multiplyScalar(2/clip.dot(q));p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w;
   matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   const water=lake.visible,wetVisible=puddles.visible,old=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
   try{
     puddles.visible=lake.visible=false;renderer.shadowMap.autoUpdate=false;
     renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,mirror);mat.uniforms.reflected.value=1;
   }finally{renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=shadows;lake.visible=water;puddles.visible=wetVisible;}
 };
 update.dispose=()=>rt?.dispose();
 return update;
}
