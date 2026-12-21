import {actionCode} from './preferences.js';
// Keep the light frustum on a stable grid. Individual paw steps should never
// move the light or change which texels sample a fixed piece of scenery.
export function lightCell(p,step=8){
 return {x:Math.round(p.x/step)*step,z:Math.round(p.z/step)*step};
}
export function focusLight(light,p,size){
 const shadow=light.shadow,cam=shadow.camera;
 const {x,z}=p?lightCell(p):{x:0,z:0};
 const extent=p?(size>=2048?41:32):145;
 light.position.set(x+45,75,z+40);light.target.position.set(x,0,z);
 light.target.updateMatrixWorld();
 if(cam.right!==extent){
   Object.assign(cam,{left:-extent,right:extent,bottom:-extent,top:extent});
   cam.updateProjectionMatrix();
 }
}
export function dampVector(current,target,speed,dt){
 return current.lerp(target,1-Math.exp(-speed*dt));
}
function haze(T,sea){
 // Integrate a short column of illuminated mist along the viewing ray.
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,
   uniforms:{clock:{value:0},deep:{value:sea?1:0},strength:{value:1},centre:{value:new T.Vector3()}},
   vertexShader:`varying vec3 worldPos;
   void main(){vec4 w=modelMatrix*vec4(position,1.);worldPos=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec3 worldPos;uniform float clock,deep,strength;uniform vec3 centre;
   void main(){
     vec3 rd=normalize(worldPos-cameraPosition);
     vec3 delta=cameraPosition-centre;
     float b=dot(rd,delta);
     float h=sqrt(max(0.,b*b-dot(delta,delta)+36.));
     float lo=max(0.,-b-h),d=max(0.,-b+h-lo);
     float glow=0.;
     for(int i=0;i<6;i++){
       vec3 v=delta+rd*(lo+(float(i)+.5)*d/6.);
       vec2 xy=v.xz-v.y*vec2(.43,.23);
       float beam=1.-smoothstep(.3,2.6,length(xy));
       float noise=sin(3.*xy.x+clock+.54*v.y)*cos(4.*xy.y-.5*clock);
       glow+=beam*(.8+noise*.2)*(1.-smoothstep(3.5,5.9,length(v)));
     }
     gl_FragColor=vec4(mix(vec3(1.,.80,.44),vec3(.22,.78,1.),deep),strength*glow*d*.0027);
   }`
 });
 const g=new T.Mesh(new T.SphereGeometry(6,16,10),material);
 g.onBeforeRender=()=>material.uniforms.centre.value.copy(g.position);
 return g;
}
export function cinema(ctx){
 const {T,cat,world,audio,current,clear,camera,quality,dirLight,renderer,scene,explore}=ctx;
 const p=cat.position,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const cover=groundCover(world,quality);
 if(quality.shadows&&quality.mode==="cinema")world.traverse(g=>{if(g.isMesh&&/tree|cottage-house|gazebo/.test(g.name+" "+g.parent.name))g.castShadow=true;});
 const high=quality.mode==='high'||quality.mode==='cinema';
 const shafts=[];
 if(high)for(const [x,z] of [[-86,-48],[-75,-51],[-80,-42],[2,16],[-7,14],[41,-68]]){
   const g=haze(T,false);g.position.set(x,5.1,z);world.add(g);shafts.push(g);
 }
 const focus=new T.Vector3(),end=new T.Vector3(),ear=new T.Vector3();
 const coast=new T.Vector3(75,5,26);
 let film=false,yaw=0,age=0,ambience=0,wet=false,last,currentBeams=[],nextBird=0;
 const button=document.getElementById('cinematic');
 const close=document.getElementById('end-cinema');
 function set(enabled){
   if(enabled&&(current()||ctx.blocked()||ctx.lens.active||explore.building))return;
   film=enabled;clear();document.body.classList.toggle('cinematic',film);
   if(film){age=0;focus.copy(p);focus.y+=1.55;yaw=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);}
 }
 button.onclick=()=>set(true);close.onclick=()=>set(false);
 function input(e){
   if(film&&['Escape','KeyV','KeyP','KeyN','KeyB','KeyH','Space','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(actionCode(e))){
     set(false);e.preventDefault();e.stopImmediatePropagation();
   }
 }
 function pointer(e){if(film){set(false);e.preventDefault();e.stopImmediatePropagation();}}
 window.addEventListener('keydown',input,true);
 window.addEventListener('pointerdown',pointer,true);
 function view(cam,dt){
   if(!film)return false;
   if(explore.browsing||current()||ctx.lens.active||explore.building){set(false);return false;}
   age+=dt;
   const a=yaw+(reduced.matches?0:age*.15),d=Math.max(11,8/cam.aspect)+(reduced.matches?0:2*Math.cos(age*.24));
   focus.x=p.x;focus.z=p.z;focus.y=p.y+1.57;
   end.set(p.x+Math.sin(a)*d,p.y+4.2+(reduced.matches?0:1.45*Math.cos(age*.32)),p.z+Math.cos(a)*d);
   const f=ctx.limit(focus,end);
   if(f<.21){set(false);return false;}
   cam.position.lerpVectors(focus,end,Math.min(1,f*.97));
   cam.lookAt(focus);return true;
 }
 // Sound sources are transformed to listener space after the camera moves.
 function tone(source,hz,dur,volume,fall){
   const a=audio.ctx;
   if(!audio.sfxEnabled||!audio.sfxVolume||a?.state!=='running'||document.hidden||!a.createPanner)return;
   const d=p.distanceTo(source);if(d>32)return;
   const node=a.createPanner(),osc=a.createOscillator(),gain=a.createGain(),now=a.currentTime;
   ear.copy(source).sub(p).applyQuaternion(camera.quaternion.clone().invert());
   node.panningModel='HRTF';node.refDistance=5;node.setPosition(ear.x,ear.y,ear.z);
   osc.frequency.setValueAtTime(hz,now);osc.frequency.exponentialRampToValueAtTime(fall,now+dur);
   gain.gain.setValueAtTime(.00001,now);gain.gain.linearRampToValueAtTime(volume,now+.04);
   gain.gain.exponentialRampToValueAtTime(.00001,now+dur);
   osc.connect(gain);gain.connect(node);node.connect(audio.effectsBus);
   osc.onended=()=>{osc.disconnect();gain.disconnect();node.disconnect();};
   osc.start();osc.stop(now+dur+.02);
 }
 const bird=new T.Vector3(-79,5,-46),bubble=new T.Vector3();
 function tick(t,dt,s){
   const r=current();
   if(r!==last){
     last=r;currentBeams=[];
     wet=!!r&&(r.r.id===8||r.r.id===42||r.r.name==='The drowned vault'||r.r.name==='Pearl Court');
     if(wet){
       r.scene.fog=new T.FogExp2(0x185778,.032);
       r.scene.add(new T.HemisphereLight(0x48ddff,0x0a3350,.56));
       if(!ctx.low)for(const [x,z] of [[-6,-6],[1,-1],[8,7],[4,-14]]){
         const g=haze(T,true);g.position.set(x,5,z);r.scene.add(g);currentBeams.push(g);
       }
     }
   }
   if(!r)cover(p);
   if(!r&&quality.shadows)focusLight(dirLight,p,quality.size);
   for(const g of wet?currentBeams:shafts){
     g.visible=wet||!r&&!s.night&&!s.storm&&s.weather!=='Rain'&&p.distanceToSquared(g.position)<1000;
     if(g.visible){g.material.uniforms.clock.value=reduced.matches?0:t*.5;g.material.uniforms.strength.value=wet?1.2:s.weather==='Mist'?1.45:.72;}
   }
   if(t>ambience){
     ambience=t+.5;
     if(wet){bubble.set(p.x+5*Math.sin(t),p.y+2,p.z-3);tone(bubble,320,.36,.025,685);}
     else if(!r)tone(coast,142+Math.sin(t)*22,.68,.032,53);
   }
   if(t>nextBird&&!r){nextBird=t+5.5;tone(bird,s.night?530:1470,.38,.046,s.night?442:2260);}
 }
 return {tick,view,get active(){return film;},stop(){
   set(false);focusLight(dirLight,null,quality.size);button.onclick=close.onclick=null;
   window.removeEventListener('keydown',input,true);window.removeEventListener('pointerdown',pointer,true);
 }};
}

// Compact static, non-interactive foliage in place only on cell changes.
// Preserve the original matrices so a return trip can restore every clump.
export function groundCover(world,quality){
 const groups=[],m=quality.mode;
 const reach=m==='low'?32:m==='cinema'?86:m==='high'?66:49;
 world.updateMatrixWorld(true);
 world.traverse(g=>{
   if(!g.isInstancedMesh||g.count<8||!(/^(grass-clump|daisy-patch|lavender-bush|small-rock-set|sunflower|fern|toadstool-cluster) grove$/.test(g.name)))return;
   const src=g.instanceMatrix.array.slice(),a=g.matrixWorld.elements;
   const points=[];
   for(let i=0;i<src.length;i+=16){
     const x=src[i+12],z=src[i+14];
     points.push([a[0]*x+a[8]*z+a[12],a[2]*x+a[10]*z+a[14],i]);
   }
   groups.push({g,src,points});
 });
 let u,v,budget;
 return pos=>{
   const x=Math.round(pos.x/5)*5,z=Math.round(pos.z/5)*5;
   const range=quality.conserve?Math.min(32,reach):reach;
   if(u===x&&v===z&&budget===range)return;budget=range;
   u=x;v=z;
   for(const {g,src,points} of groups){
     let n=0;
     for(const [px,pz,i] of points){
       if((px-x)**2+(pz-z)**2>range*range)continue;
       g.instanceMatrix.array.set(src.subarray(i,i+16),n++*16);
     }
     g.count=n;g.visible=n>0;g.instanceMatrix.needsUpdate=true;
   }
 };
}
