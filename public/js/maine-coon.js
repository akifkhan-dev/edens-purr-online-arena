import {MeshoptDecoder} from '../vendor/meshopt.js';
import {coatKeys} from './maine-coats.js';

// One geometry and atlas for the whole session. Individual cats only own their
// material and pose controls. Leave the procedural model available offline.
let template;
export async function loadMaineCoon(T){
  const result=await new T.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('../maine-coon.glb',import.meta.url).href);
  const model=result.scene.children[0];
  if(!model?.isMesh||!model.material.map||!model.geometry.attributes.uv)throw Error('Missing Maine Coon texture or geometry');
  // The unrigged model is stored with 15-bit positions. Reconstruct the
  // author's coordinate frame once, before measuring the cat or posing it.
  // Three r128's CPU transforms read the raw normalized integer attributes.
  const geo=model.geometry;
  for(const name of ['position','normal']){
    const a=geo.getAttribute(name);
    if(!a?.normalized)continue;
    const scale=a.array instanceof Int8Array?127:32767;
    const attr=new T.BufferAttribute(new Float32Array(a.count*3),3);
    for(let i=0;i<a.count;i++)attr.setXYZ(i,a.getX(i)/scale,a.getY(i)/scale,a.getZ(i)/scale);
    geo.setAttribute(name,attr);
  }
  model.updateWorldMatrix(true,false);
  geo.applyMatrix4(model.matrixWorld);
  geo.computeBoundingBox();geo.computeBoundingSphere();
  model.material.map.anisotropy=2;
  model.geometry.userData.sharedCoon=true;
  template=model;
}

const standing=[0,0,0,0];
const scale=4.65, center=.105;
export function mountMaineCoon(T,cat,cfg,colors){
  if(!template)return false;
  const group=cat.visualGroup;
  const anchor=(x=0,y=0,z=0)=>{
    const a=new T.Group();a.position.set(x,y,z);group.add(a);return a;
  };
  const head=cat.headGroup=anchor(.017*scale,.521*scale,(.394-center)*scale);
  head.rotation.order='ZYX';
  // The attachment follows the same pitch, yaw and roll as the skinned muzzle.
  const tongue=cat.tongue=new T.Mesh(new T.SphereGeometry(1,12,8),
    new T.MeshStandardMaterial({color:0xe87e85,roughness:.53}));
  tongue.visible=false;head.add(tongue);
  cat.ears=[];
  cat.alertEyes=null;
  cat.eyeGroup=new T.Group();
  cat.animeMouthMesh=new T.Group();cat.animeMouthMesh.visible=false;
  cat.tailGroup=anchor(0,.311*scale,(-.145-center)*scale);
  cat.tailMesh={morphTargetInfluences:[0,0]};
  cat.paws=[];
  for(const front of [true,false])for(const side of [-1,1]){
    const hip=anchor(side*.064*scale,.25*scale,((front?.305:-.085)-center)*scale);
    hip.userData.restY=hip.position.y;
    // The second attachment is used by the fishing line.
    const tip=new T.Group();tip.position.set(0,-.222*scale,.045*scale);
    hip.add(new T.Group(),tip);cat.paws.push(hip);
  }
  const mesh=new T.Mesh(template.geometry,template.material.clone());
  mesh.name='Maine Coon';mesh.scale.setScalar(scale);mesh.position.z=-center*scale;
  mesh.castShadow=true;mesh.receiveShadow=false;group.add(mesh);
  cat.bodyMesh=mesh;
  const palette=[colors[0],colors[1],colors[2]??colors[0],colors[3]??colors[2]??colors[0],
    cat.useCustomColors?cat.customEyeLeft:cfg.eyeLeft,cat.useCustomColors?cat.customEyeRight:cfg.eyeRight];
  const uniforms=coatShader(T,mesh.material,coatKeys.indexOf(cat.breedKey)+1||1,palette);
  // Read the gameplay pose after walking, fishing, home and photo overrides.
  mesh.onBeforeRender=()=>{
    const {paws,eyeGroup,tailGroup,tailMesh}=cat;
    paws.forEach((leg,i)=>{
      uniforms.strideAngle.value.setComponent(i,leg.rotation.x);
      uniforms.lift.value.setComponent(i,(leg.position.y-leg.userData.restY)/scale);
    });
    uniforms.look.value.set(head.rotation.x,head.rotation.y,head.rotation.z,head.position.y/scale-.521);
    uniforms.cover.value=(head.userData.hat||cat.hatMesh?.visible&&!['crown','beret'].includes(cat.hatKey))?1:0;
    uniforms.instinct.value.fromArray(cat.instinct||standing);
    uniforms.motion.value.fromArray(cat.motion||standing);
    uniforms.home.value.fromArray(cat.homePose||standing);
    const w=tailMesh.morphTargetInfluences;
    uniforms.flick.value.set(w[1]-w[0],tailGroup.rotation.x,1-eyeGroup.scale.y,cat.animeMouthMesh.visible?1:0);
  };
  return true;
}

// Skinning is procedural. The source mesh has no skeleton. Blend the shoulder,
// neck and tail regions in the original metre coordinates so there are no seams.
const poseShader=`
uniform float cover;
uniform vec4 strideAngle, lift, look, flick, home, motion, instinct;
varying vec3 furPos;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 poseCat(vec3 p,inout vec3 n) {
  vec3 bind=p;
  float front=smoothstep(.065,.16,p.z);
  float side=smoothstep(-.02,.02,p.x);
  float leg=(1.-smoothstep(.13,.295,p.y))*smoothstep(-.218,-.134,p.z);
  float arm=mix(mix(strideAngle.z,strideAngle.w,side),mix(strideAngle.x,strideAngle.y,side),front);
  float height=mix(mix(lift.z,lift.w,side),mix(lift.x,lift.y,side),front);
  float neck=smoothstep(.366,.493,p.y)*smoothstep(.17,.345,p.z);
  float plume=(1.-smoothstep(-.265,-.118,p.z))*smoothstep(.197,.324,p.y);
  vec2 shoulder=vec2(.25,mix(-.085,.305,front));
  p.yz=shoulder+turn(arm*leg)*(p.yz-shoulder);
  p.y+=height*leg;
  // Orient the exposed ear tips independently and fluff the plume on surprise.
  float tip=(1.-cover)*smoothstep(.574,.64,bind.y)*smoothstep(.26,.34,bind.z);
  p.x+=tip*instinct.x*.026;
  p.z+=tip*instinct.x*sign(bind.x-.017)*.018;
  p.x*=1.+.52*plume*instinct.y;
  p.y+=plume*instinct.y*(.055+.12*(bind.y-.36));
  // Fold tall tufts under a closed brim before applying the head transform.
  float ear=cover*smoothstep(.551,.594,p.y)*smoothstep(.255,.31,p.z);
  p.y=mix(p.y,min(p.y,.564)+.055*max(0.,p.y-.564),ear);
  p.x=mix(p.x,.017,.35*ear);
  vec3 pivot=vec3(.017,.521,.394);
  p-=pivot;
  p.yz=turn(look.x*neck)*p.yz;
  p.zx=turn(look.y*neck)*p.zx;
  p.xy=turn(look.z*neck)*p.xy;
  p.y+=look.w*neck;
  p+=pivot;
  // Carry the chest with the chin. The feet stay planted under the shoulders.
  float bow=motion.x;
  float fore=smoothstep(.01,.32,bind.z)*smoothstep(.045,.30,bind.y)*(1.-neck);
  p.z+=motion.y*neck+bow*fore*.071;
  p.y-=bow*fore*.147;
  p.z+=bow*leg*front*.052;
  p.y-=leg*front*max(0.,-arm)*.045*bow;
  // Curl the near foreleg from the toes up. Rotate the paw as one piece
  // around its wrist, then flex the elbow and swing from the shoulder.
  if(motion.z>0. && bind.x<0. && bind.z>.235 && bind.y<.255){
    float limb=(1.-smoothstep(-.026,0.,bind.x))*smoothstep(.235,.292,bind.z);
    float reach=motion.z*limb*(1.-smoothstep(.154,.255,bind.y));
    float wipe=motion.w;
    vec2 wrist=vec2(.061,.327),elbow=vec2(.144,.324),root=vec2(.23,.326);
    // Roll the pads inward and carry the lighting normals through each bend.
    mat2 roll=turn(-.82*reach*(1.-smoothstep(.042,.114,bind.y)));
    mat2 curl=turn((.35+.55*wipe)*reach*(1.-smoothstep(.043,.085,bind.y)));
    mat2 flex=turn(-1.02*reach*(1.+.42*(1.-motion.z))*(1.-smoothstep(.112,.172,bind.y)));
    mat2 swing=turn((-1.29-.54*wipe)*reach);
    vec2 cuff=vec2(-.061,.026);
    p.xy=cuff+roll*(p.xy-cuff);
    p.yz=wrist+curl*(p.yz-wrist);
    p.yz=elbow+flex*(p.yz-elbow);
    p.yz=root+swing*(p.yz-root);
    n.xy=roll*n.xy;
    n.yz=swing*(flex*(curl*n.yz));
    p.x+=reach*(.033-.056*wipe)*(1.-smoothstep(.062,.184,bind.y));
    p.z+=reach*(.001+.017*wipe);
  }
  p.z+=.145;p.y-=.31;
  p.xz=turn(.46*flick.x*plume*(1.-max(home.x,max(home.y,home.z))))*p.xz;
  p.yz=turn(.53*flick.y*plume)*p.yz;
  p.z-=.145;p.y+=.31;
  p.x+=sign(p.x)*.009*flick.w*neck*smoothstep(.585,.665,p.y);
  float resting=max(home.x,max(home.y,home.z));
  if(resting>0.){
    float hind=1.-smoothstep(-.04,.31,bind.z);
    float chest=smoothstep(-.05,.2,bind.z)*(1.-neck);
    p.x*=1.+.035*resting*chest*sin(home.w*2.07);
    p.y+=.004*resting*chest*sin(home.w*2.07);
    p.y-=.226*hind*home.z*(1.-leg*.22);
    p.z+=.071*hind*home.z*(1.-plume);
    // Fold feet into the chest fur. Compress the lower ruff into a broad
    // contact patch matching the amount the root descends onto the rug.
    float tuck=home.y;
    p.x*=1.-.58*tuck*leg;
    p.z=mix(p.z,mix(-.012,.229,front),.83*leg*tuck);
    p.y=mix(p.y,.195+.16*bind.y,tuck*leg);
    p.y=mix(p.y,max(.178,p.y-.047*(1.-neck)),tuck);

    // Bend the plume to lie along the flank instead of entering the backrest.
    float wrap=plume*(home.z+.88*home.y);
    float t=clamp((-.14-bind.z)/.36,0.,1.);
    p.z=mix(p.z,-.09-.085*sin(t*4.62)+.145*t*t,wrap);
    p.x+=wrap*.215*sin(1.64*t);
    p.y=mix(p.y,.095+(bind.y-.47)*.39+.008*sin(home.w*1.8+t),wrap);
    p.x-=.033*t*home.z;
    // In the right-side sleeping pose positive local X faces the mattress.
    // Ease the tail over the cushion, then compress only the fur at contact.
    p.y-=home.x*plume*(.075+.21*t*t);
    p.z+=home.x*(plume*.14*t*t+hind*.037);
    p.z-=home.x*chest*.025;
    p.x+=home.x*leg*.047;
    p.x-=home.x*neck*.057;
    p.y-=home.x*neck*.021;
    p.z-=home.x*neck*.032;
    p.x=mix(p.x,.039,home.x*plume*.45);
    float contact=max(0.,p.x-.063);
    p.x=mix(p.x,min(p.x,.063)+contact/(1.+62.*contact),home.x);
    p.y=max(p.y,max(.001,.178*home.y));
  }
  return p;
}`;

const ease=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
export function showcaseMotion(cat,time){
  const h=cat.headGroup,t=time%22;
  const stretch=ease((t-3)/1.15)*ease((7-t)/1.5);
  const lift=ease((t-10)/.86)*ease((16.8-t)/.93);
  if(stretch){
    cat.motion=[stretch,.094*stretch,0,0];
    cat.paws[0].rotation.x=cat.paws[1].rotation.x=-.75*stretch;
    h.rotation.x=.36*stretch;
    h.position.y-=.91*stretch;
    h.position.z+=.094*scale*stretch;
  }else if(lift){
    const stroke=ease((t-13.55)/.37)*ease((16-t)/.35)*(.5+.5*Math.sin(4.85*(t-13.75)));
    const lick=ease((t-10.9)/.3)*ease((13.55-t)/.37)*(.5+.5*Math.sin(10.1*t));
    h.rotation.x=lift*(.47+.07*lick-.12*stroke);
    h.rotation.y=-.43*lift;h.rotation.z=lift*(.04-.17*stroke);
    h.position.y-=.445*lift;
    cat.eyeGroup.scale.y*=1-.9*lift;
    cat.motion=[0,0,lift,stroke];
    cat.tongue.visible=lick>.08;
    cat.tongue.position.set(.078,-.288-.012*lick,.847+.051*lick);
    cat.tongue.rotation.set(.32,-.24,0);
    cat.tongue.scale.set(.064,.034,.135*lick);
  }
}

function coatShader(T,material,breed,palette){
 const u={breed:{value:breed},cover:{value:0}};
 for(const id of ['strideAngle','lift','look','flick','home','motion','instinct'])u[id]={value:new T.Vector4()};
 ['coat','bib','furPatch','accent','iris','otherIris'].forEach((k,i)=>u[k]={value:new T.Color(palette[i])});
 material.customProgramCacheKey=()=>'maine-coon-v1';
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u);
   s.vertexShader=poseShader+'\n'+s.vertexShader
     .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n vec3 posedCat=poseCat(position,objectNormal);')
     .replace('#include <begin_vertex>','furPos=position;vec3 transformed=posedCat;');
   s.fragmentShader=`
 varying vec3 furPos;
 uniform int breed;
 uniform vec4 flick;
 uniform vec3 coat,bib,furPatch,accent,iris,otherIris;
 float hairSpot(vec3 p,vec3 o,vec3 r,float n){
   return 1.-smoothstep(.80,1.04,length((p-o)/r)+n);
 }
 float dots(vec3 v){
   vec3 c=floor(v);
   vec3 x=fract(sin(vec3(dot(c,vec3(16.,23.,31.)),dot(c,vec3(25.,17.,90.)),dot(c,vec3(26.,13.,41.))))*1516.27);
   return step(.86,x.y)*(1.-smoothstep(.035,.145,distance(fract(v),.2+.6*x)));
 }
 `+s.fragmentShader.replace('#include <map_fragment>',`
 vec4 furRaw=texture2D(map,vUv);
 {
 vec3 p=furPos;
 float x=p.x,y=p.y,z=p.z;
 vec3 raw=furRaw.rgb;
 vec3 weights=vec3(.32,.57,.11);
 float l=dot(raw,weights);
 float avg=dot(texture2D(map,vUv,2.2).rgb,weights);
 float grain=clamp((l-avg)*1.12,-.23,.21);
 float weave=sin(51.*z+37.*y)*sin(26.*y-69.*x)*.138+sin(133.*y+79.*z)*.055+grain*.69;
 float stripe=1.-smoothstep(.12,.45,l);
 float white=smoothstep(.72,.96,l);
 float head=smoothstep(.28,.35,z)*smoothstep(.435,.49,y);
 float tail=1.-smoothstep(-.218,-.126,z-.08*smoothstep(.37,.54,y));
 tail*=smoothstep(.22,.36,y);
 float chin=hairSpot(p,vec3(.022,.468,.47),vec3(.068,.04,.069),.25*weave);
 float chest=smoothstep(.23,.39,z)*smoothstep(.218,.333,y)*(1.-smoothstep(.4,.48,y));
 float pale=max(white,max(chin,chest*.72));
 float ears=smoothstep(.568,.628,y)*head;
 float dx=x-.022;
 float faceMask=hairSpot(p,vec3(.023,.514,.473),vec3(.094,.084,.084),weave*.32);
 float eyeArea=max(hairSpot(p,vec3(-.01,.537,.461),vec3(.016,.013,.016),0.),hairSpot(p,vec3(.048,.538,.447),vec3(.015,.013,.014),0.));
 float nose=hairSpot(p,vec3(.030,.501,.497),vec3(.014,.010,.011),0.);
 float pink=smoothstep(.47,.78,l)*smoothstep(.58,.613,y)*smoothstep(.395,.435,z);
 float detail=clamp(.74+l*.39+grain*.58,.39,1.19);
 vec3 f=mix(coat,bib,pale)*detail;
 if(breed==1) f*=.87+.27*l;
 if(breed==2){
    float orange=max(hairSpot(p,vec3(.05,.365,.184),vec3(.19,.113,.112),weave),
     hairSpot(p,vec3(-.07,.360,-.047),vec3(.098,.14,.095),weave));
    orange=max(orange,hairSpot(p,vec3(.096,.235,-.083),vec3(.101,.088,.096),weave));
    float dark=max(hairSpot(p,vec3(.06,.38,-.03),vec3(.14,.128,.117),weave),hairSpot(p,vec3(-.115,.31,.26),vec3(.097,.123,.086),weave));
    dark=max(dark,hairSpot(p,vec3(.073,.158,.288),vec3(.075,.078,.054),weave));
    float split=smoothstep(-.008,.008,dx+.026*weave);
    float blaze=smoothstep(.002,.019,abs(dx)-max(0.,.044-(y-.49)*.39)+.025*weave);
    float cap=head*blaze*smoothstep(.465,.513,y+.043*weave);
    orange=max(orange,max(cap*(1.-split),tail));
    dark=max(dark,max(cap*split,tail*smoothstep(.15,.48,stripe)));
    f=mix(mix(coat,furPatch,orange),accent,dark)*detail;
 }
 if(breed==3){
   float cap=smoothstep(.516,.596,y+.018*weave)*head;
   f=mix(f,furPatch*detail,max(cap,.54*stripe));
   f=mix(f,bib*detail,max(chin,head*(1.-smoothstep(.005,.021,abs(dx)))*(1.-smoothstep(.54,.602,y))));
 }
 if(breed==4){
   float feet=(1.-smoothstep(.045,.209,y+.012*weave));
   float face=1.-smoothstep(.036,.115,length((p-vec3(.023,.517,.47))*vec3(1.,1.11,.88))+weave*.016);
   float mask=max(max(tail,feet),max(face,smoothstep(.555,.627,y)*head));
   f=mix(f,mix(furPatch,accent,stripe)*(.61+.8*l+grain*.5),mask);
 }
 if(breed==5)f=mix(coat,bib,pale)*clamp(.845+l*.236+grain*.95,.5,1.12);
 if(breed==6||breed==7){
   float black=1.-smoothstep(.10,.49,l);
   float cream=max(white,chin);
   f=mix(mix(coat,furPatch,black),bib,cream)*(.72+.43*l+grain*.5);
   if(breed==7)f=mix(f,accent*detail,max(chest,pale*.45));
 }
 if(breed==8){
   float nebula=smoothstep(.07,.97,.39+.21*sin(19.*y+11.*z)+.29*cos(12.*z-26.*x)+.21*sin(38.*z+24.*y));
   f=mix(coat,accent,nebula*.88)*(.58+.81*l+grain);
   f=mix(f,mix(furPatch,bib,.4)*(.64+.6*l),max(chest,pale*.6));
   f+=vec3(.65,.6,.69)*dots(p*58.)*(1.-head);
 }
 // Keep facial features distinct from the coat. Preserve the iris light and pupil.
 float edges=head*(1.-smoothstep(.045,.158,l))*max(eyeArea,max(nose,.22*(1.-smoothstep(.540,.554,y))));
 f=mix(f,raw,edges*.96);
 f=mix(f,raw,max(nose,pink*.92));
 vec3 eyeColor=mix(raw,(x<.018?iris:otherIris)*(.41+.83*l)+vec3(.105*l),smoothstep(.16,.45,l)*(1.-smoothstep(.81,.99,l)));
 f=mix(f,eyeColor,eyeArea);
 float lid=abs(y-.537-5.*pow(abs(x-(x<.018?-.01:.048)),2.));
 float eyelids=max(hairSpot(p,vec3(-.01,.537,.461),vec3(.024,.019,.024),0.),hairSpot(p,vec3(.048,.538,.447),vec3(.023,.019,.022),0.));
 f=mix(f,mix(coat*.8,vec3(.052),1.-smoothstep(.0007,.0026,lid)),eyelids*smoothstep(.08,.48,flick.z));
 // The arena renderer uses linear output, unlike the sRGB model viewer.
 diffuseColor*=vec4(pow(clamp(f,0.,1.),vec3(1.14))*.61,furRaw.a);
 }`);
 };
 return u;
}
