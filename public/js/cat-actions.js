import {tokenModel} from './world-models.js';
import {studio} from './island-art.js';
import {dist,restHeight} from './island-rules.js';

const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>clamp(n)**2*(3-2*clamp(n));
export const species=[
  ['Monarch',0xf88025,0xffcf54,1,.9],
  ['Blue morpho',0x20bafa,0x6250fe,1.22,.82],
  ['Swallowtail',0xffde48,0xe84f56,.95,1.15],
  ['Luna',0x8df2ba,0x3bc9b0,1.12,1.05],
  ['Emperor',0x9854ff,0xff81c1,.84,1.06]
];
function butterfly(T,[name,top,bottom,w,h],i){
  const root=new T.Group();
  root.name=name;
  // Size by wingspan. Leave the outer pivot free for flapping and catching.
  const wings=tokenModel(T,root,'butterfly',0,0,0,.9*w,top);
  if(wings){wings.scale.z=h;return root;}
  const fallback=new T.Group();root.add(fallback);
  fallback.scale.setScalar(.9/2.6);
  const {ball,finish}=studio(T,fallback);
  for(const side of [-1,1]){
    ball(0x382442,side*.6*w,.25,0,.67*w,.53*h,.095,side*.72);
    ball(top,side*.6*w,.25,.01,.59*w,.45*h,.12,side*.72);
    ball(bottom,side*.42,-.35,0,.44,.39*h,.12);
    if(i===2||i===3)ball(bottom,side*.63,-.76,0,.088,.44,.07,side*.4);
    for(const face of [-1,1]){
      ball(0xfff8d9,side*.78*w,.42,.13*face,.115,.115,.04);
      ball(0x332040,side*.53,-.41,.12*face,.14,.14,.04);
      ball(top,side*.53,-.41,.16*face,.08,.08,.03);
    }
    ball(0x3a283f,side*.15,.53,0,.029,.27,.03,side*.54);
  }
  ball(0x36223e,0,0,0,.108,.49,.135);
  finish();return root;
}
function catchModel(T,color){
  const g=new T.Group(),{ball,finish}=studio(T,g);
  const fish=tokenModel(T,g,'clownfish',0,-1.06,0,2.14,color);
  if(fish)fish.rotation.x=-Math.PI/2;
  else{
  // The hook sits at the mouth. The tail hangs below it while reeling.
  ball(color,0,-.82,0,.51,.89,.36);
  ball(0xffeabf,-.21,-.85,.02,.32,.72,.32);
  for(const side of [-1,1]){
    ball(color,side*.23,-1.79,0,.21,.51,.12,side*.68);
    ball(color,.05,-.97,side*.32,.25,.29,.105,.6);
    ball(0xffffff,.07,-.44,side*.31,.156,.16,.074);
    ball(0x2b2539,.045,-.43,side*.374,.09,.094,.042);
    for(let k=0;k<3;k++)ball(0xfff6da,.27,-.73-k*.19,side*.27,.062,.069,.047);
  }
  ball(color,.46,-.99,0,.22,.36,.12,.33);
  finish();
  }
  const hook=new T.Mesh(new T.TorusGeometry(.14,.029,6,18,Math.PI*1.54),new T.MeshStandardMaterial({color:0xd6e7f2}));
  hook.position.set(0,.045,.09);hook.rotation.z=2;g.add(hook);
  return g;
}
export function catActions(T,world,cat,audio){
  const butterflies=species.map((s,i)=>butterfly(T,s,i));
  const catches=[0x9ddaf6,0xfe8637,0xa981ff].map(c=>catchModel(T,c));
  const line=new T.InstancedMesh(new T.CylinderGeometry(.047,.047,1,6),new T.MeshBasicMaterial({color:0xfff7cd}),16);
  line.name='Fishing line';line.frustumCulled=false;
  const mud=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0x935434}),32);
  mud.name='Flying soil';mud.frustumCulled=false;
  const rig=new T.Object3D(),up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),delta=new T.Vector3();
  const anchor=new T.Vector3(),tip=new T.Vector3();
  const props=[...butterflies,...catches,line,mud];
  world.add(...props);
  let haul,dig;
  function clear(){
    for(const obj of props)obj.visible=false;
    haul=dig=null;
  }
  clear();
  function thread(end){
    const paw=cat.paws[haul?1:0].children[1];
    paw.getWorldPosition(anchor);a.copy(anchor);
    for(let i=1;i<=16;i++){
      const u=i/16;
      b.lerpVectors(anchor,end,u);b.y-=.44*u*(1-u);
      delta.subVectors(b,a);
      rig.position.lerpVectors(a,b,.5);rig.scale.set(1,delta.length()+.005,1);
      rig.quaternion.setFromUnitVectors(up,delta.normalize());
      rig.updateMatrix();line.setMatrixAt(i-1,rig.matrix);a.copy(b);
    }
    line.instanceMatrix.needsUpdate=true;line.visible=true;
  }
  function cast(g,r,ball){
    const u=ease((Date.now()-g.start)/580);
    cat.targetRotationY=Math.PI;
    cat.paws[0].rotation.x=-1.76-.36*(1-u);
    ball.position.x=cat.position.x+(r.x+4.45-cat.position.x)*u;
    ball.position.z=cat.position.z+(r.z+.6-cat.position.z)*u;
    ball.position.y+=(1-u)+Math.sin(Math.PI*u)*2.5;
    thread(ball.position);
  }
  function reel(t,ball,name){
    const model=catches[name==='Moon koi'?2:name==='Rare sunfin'?1:0];
    haul={t,model,from:ball.position.clone(),origin:cat.position.clone()};
    model.visible=true;
    cat.targetRotationY=0;
  }
  function scoop(t){
    dig={t,angle:cat.rotationY,origin:cat.position.clone()};
  }
  function effects(t){
    const p=cat.position;
    if(haul){
      const u=t-haul.t;
      if(u>2.6||dist(p,haul.origin)>3){haul.model.visible=line.visible=false;haul=null;return;}
      const lift=ease(u/.72);
      tip.set(p.x+1.93,p.y+3.15+.11*Math.cos(7*u),p.z+.9);
      haul.model.position.lerpVectors(haul.from,tip,lift);
      haul.model.position.y+=Math.sin(Math.PI*lift)*1.16;
      haul.model.rotation.z=.19*Math.sin(14*u);
      haul.model.rotation.y=.36*Math.cos(7*u);
      cat.paws[1].rotation.x=-2.5;
      thread(haul.model.position);
      if(u>.61&&!haul.cheered){
        haul.cheered=true;cat.velocity.y=9.6;
        audio.playBreedMeow(cat.breedKey);cat.showEmote('Meow! ♥');
      }
    }
    if(dig){
      const u=t-dig.t;
      if(u>1.45||dist(p,dig.origin)>1.8){mud.visible=false;dig=null;return;}
      const wave=Math.sin(17*u),weight=ease(u/.15)*(1-ease((u-1)/.4));
      cat.headGroup.rotation.x=(.54+.09*Math.abs(wave))*weight;
      cat.visualGroup.position.y-=.16*weight;
      for(let i=0;i<2;i++)cat.paws[i].rotation.x=(-.68+(i?1:-1)*wave*.99)*weight;
      const {angle,origin}=dig,c=Math.cos(angle),s=Math.sin(angle);
      mud.visible=true;
      for(let i=0;i<32;i++){
        const age=u-i*.031,side=Math.floor(i/6)%2?1:-1;
        const x=side*(.34+age*(1.8+i%5*.72)),z=.96-age*(2+i%4);
        const y=.18+age*(3.7+i%6*.69)-12*age*age;
        rig.position.set(origin.x+x*c+z*s,origin.y+y,origin.z+z*c-x*s);
        rig.rotation.set(i,8*age,i+age*5);
        rig.scale.setScalar(age<0||y<.1?0:.064+(i%4)*.035);
        rig.updateMatrix();mud.setMatrixAt(i,rig.matrix);
      }
      mud.instanceMatrix.needsUpdate=true;
    }
  }
  function chase(g,r,t){
    g.caught??=new Set();
    let closest,range=Infinity;
    butterflies.forEach((fly,i)=>{
      fly.visible=!g.caught.has(fly.name);
      if(!fly.visible)return;
      const angle=i*2*Math.PI/5+t*.16+.13*Math.sin(t*1.3+i);
      const radius=15+6*Math.sin(t*.47+i*3);
      fly.position.set(r.x+Math.sin(angle)*radius,2.55+.6*Math.sin(t*2.7+i),r.z+Math.cos(angle)*radius);
      fly.scale.x=.64+.36*Math.sin(t*(14+i)+i);
      fly.rotation.z=.27*Math.sin(angle*6);
      fly.rotation.x=.55+.28*Math.sin(t*5+i);
      fly.rotation.y=.68*Math.sin(angle*2);
      const d=dist(fly.position,cat.position);
      if(d<range){closest=fly;range=d;}
    });
    return {closest,range};
  }
  return {clear,cast,reel,scoop,effects,chase,get busy(){return !!(haul||dig);}};
}

// Reset transforms the normal walk cycle does not own before the next step.
export function poseController(cat){
  const v=cat.visualGroup;
  let h=cat.headGroup,tail=cat.tailGroup,posed=false;
  let base=h.position.clone(),tailBase=tail.position.clone();
  let paws=cat.paws.map(p=>p.position.clone());
  function release(){
    if(!posed)return;
    posed=false;
    cat.homePose=cat.motion=null;
    h.rotation.y=h.rotation.z=h.rotation.x=0;
    if(cat.shadowPatch)cat.shadowPatch.scale.setScalar(1);
    for(const g of v.children||[])if(g.userData?.restHidden){g.visible=true;delete g.userData.restHidden;}
    v.position.set(0,0,0);
    if(cat.alertEyes){cat.alertEyes.visible=false;cat.eyeGroup.visible=true;}
    v.rotation.order='XYZ';v.rotation.x=v.rotation.z=0;
    h.position.copy(base);tail.position.copy(tailBase);
    cat.paws.forEach((p,i)=>{p.position.copy(paws[i]);p.rotation.x=0;});
  }
  function pose(rest,t){
    // A coat change replaces the attachment points during the same session.
    if(h!==cat.headGroup){
      h=cat.headGroup;tail=cat.tailGroup;
      base=h.position.clone();tailBase=tail.position.clone();
      paws=cat.paws.map(p=>p.position.clone());
    }
    const ground=rest.id==='ground';
    if(cat.maine){
      posed=true;
      if(rest.id==='bowls'){
        const age=t-rest.start,approach=rest.entry?.duration||.48;
        const step=ease(Math.min(age,rest.end-t)/approach);
        const eat=ease((age-approach*.55)/.72)*ease((rest.end-t-approach*.55)/.61);
        const chew=.5+.5*Math.cos(age*10.5),pause=ease((age-2.43)/.34)*ease((3.53-age)/.49);
        const bend=eat*(1-.22*pause);
        const scale=cat.breedScale;
        v.scale.setScalar(scale);v.rotation.y=rest.yaw+(rest.entry?.turn||0)*(1-step);
        v.position.y=.115;
        // Offset the pivot by the difference between mouth and bowl height.
        const reach=.128*bend;
        cat.motion=[bend,reach,0,0];
        h.rotation.x=bend*(1.01+.065*chew);
        h.rotation.y=.051*Math.sin(age*4)*eat;
        h.position.y=base.y-bend*(.418*4.65-(.715+.054*chew)/scale);
        h.position.z=base.z+reach*4.65;
        for(const paw of cat.paws)paw.rotation.x=0;
        cat.eyeGroup.scale.y*=1-.52*bend;
        return;
      }
      // The body keeps its breed scale. Fold the limbs before lowering the
      // ribcage, pivot around the supporting flank and breathe at the shoulder.
      const age=Math.min(t-rest.start,(rest.end??Infinity)-t),nap=rest.id==='bed',sit=ground||rest.id==='sofa';
      const entry=rest.entry?.duration||0,land=ease(age/Math.max(.01,entry));
      const elapsed=Math.max(0,age-entry);
      const fold=ease(elapsed/.76);
      const roll=nap?ease((elapsed-.22)/.96):0;
      const reach=!sit&&!nap?ease(elapsed/.55)*(1-ease((elapsed-.78)/.83)):0;
      const tuck=!sit&&!nap?ease((elapsed-.78)/.83):0;
      const scale=cat.breedScale,heading=rest.yaw;
      v.scale.setScalar(scale);v.rotation.order='YXZ';
      v.rotation.y=heading;v.rotation.z=-roll*Math.PI/2;v.rotation.x=0;
      const side=-1.34*scale*roll,forward=ground?0:nap?.11*scale*roll:sit?.42*fold:.24*tuck;
      const drop=nap?(.355*roll-.56*fold*(1-roll)):sit?0:-.178*4.65*tuck;
      const hop=!ground&&(nap||sit)?.78*Math.sin(land*Math.PI):0;
      const support=ground?0:restHeight[rest.id];
      v.position.set(side*Math.cos(heading)+forward*Math.sin(heading),
        support*land+scale*drop+hop,forward*Math.cos(heading)-side*Math.sin(heading));
      if(land<1&&rest.entry)v.rotation.y+=rest.entry.turn*(1-land);
      cat.homePose=[nap?fold:0,tuck,sit?fold:0,t-rest.start];
      h.position.y=base.y-(nap?.43*fold:sit?.08*fold:.2*reach+.13*tuck);
      h.rotation.x=nap?.69*fold:sit?.02+.046*Math.sin(elapsed*1.72):.16*reach;
      h.rotation.z=nap?.1*roll:.048*Math.sin(elapsed*1.54);
      h.rotation.y=nap?-.49*roll:sit?.27*Math.sin(elapsed*.81):0;
      const blink=1-.98*Math.max(0,1-Math.abs((elapsed%4.63)-2)/.13);
      cat.eyeGroup.scale.y=nap?1-.995*ease((elapsed-.33)/.45):blink;
      cat.paws.forEach((p,i)=>{
        const s=i%2?1:-1;
        p.rotation.x=nap?(i<2?.46+s*.12:-.64+s*.13)*fold:sit?(i<2?-.07:-.97)*fold:
          i<2?-.93*reach+.31*tuck:-.41*tuck;
        p.position.y=paws[i].y+(nap?.16*fold:sit&&i>=2?-.06*fold:.25*tuck);
      });
      if(!ground&&cat.shadowPatch){
        const shadow=cat.shadowPatch;
        shadow.position.y=.08+land*(restHeight[rest.id]+(nap?.007:-.061));
        shadow.rotation.z=-rest.yaw;
        shadow.scale.set(nap?.76:.7,nap?1.51:1.08,1);
      }
      tail.rotation.x=0;
      if(!ground&&(nap||sit))for(const g of v.children||[])if(g.visible&&g.userData?.dim){
        g.visible=false;g.userData.restHidden=true;
      }
      return;
    }
    posed=true;
    const age=t-rest.start,settle=ease(age/.65);
    v.rotation.order='YXZ';v.rotation.y=rest.yaw;
    v.rotation.z=0;v.position.set(0,0,0);
    const scale=cat.breedScale;
    v.scale.setScalar(scale);
    if(rest.id==='mat'){
      const reach=ease(age/.55)*(1-ease((age-.9)/.88));
      const tuck=ease((age-.9)/.88);
      v.position.y=.14-.20*scale*settle;
      h.position.y=base.y-.16*settle;
      h.rotation.x=.2*reach;
      cat.paws.forEach((p,i)=>{
        p.rotation.x=i<2?-1.43*reach+1.16*tuck:-1.06*settle;
        p.position.y=paws[i].y-(i<2?.28:.15)*settle;
        p.position.x=paws[i].x*(1-.27*tuck);
      });
    }else if(rest.id==='bed'){
      const roll=ease(age/.92);
      v.rotation.z=roll*1.51;
      v.position.y=.97+scale*(.79*roll-.28*Math.sin(roll*Math.PI));
      v.position.x=scale*roll*Math.cos(rest.yaw)*1.21;
      v.position.z=-scale*roll*Math.sin(rest.yaw)*1.21;
      v.scale.y*=1+.019*Math.sin(age*2.1);
      h.position.y=base.y-.26*roll;
      h.rotation.x=.18*roll;
      cat.eyeGroup.scale.y=Math.max(.025,1-2*roll);
      cat.paws.forEach((p,i)=>p.rotation.x=(i<2?.68:-.81)*roll);
      tail.position.z=tailBase.z+.21*roll;
    }else{
      // Tilt the whole torso and fitted garment about the haunches.
      v.position.y=(ground?0:1.54)-.035*settle*scale;
      v.rotation.x=-.4*settle;
      v.position.z=.21*settle;
      h.rotation.x=.4*settle;
      h.rotation.y=.11*Math.sin(age*.83);
      for(let i=0;i<4;i++){
        const p=cat.paws[i];
        p.rotation.x=i<2?.28*settle:-.98*settle;
        if(i<2)p.position.y=paws[i].y-.18*settle;
        else p.position.z=paws[i].z+.22*settle;
      }
      const eyes=cat.alertEyes||cat.eyeGroup;
      if(cat.alertEyes){cat.eyeGroup.visible=false;cat.alertEyes.visible=true;}
      eyes.scale.y=1-.96*Math.max(0,1-Math.abs((age%3.9)-2)/.115);
    }
  }
  return {pose,release};
}
