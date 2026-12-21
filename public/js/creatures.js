import {place} from './world-models.js';
import {mountMaineCoon} from './maine-coon.js';

// All non-player cats use the same mesh, UVs and motion controls as the player.
// The caller scales the whole animal for its age or role. Keep NPC eyes and
// inherited kitten colours, including saves made before coat names changed.
function resident(T,color,coat){
  const g=new T.Group(),body=new T.Group();g.add(body);
  const c=new T.Color(color),eye=coat.eye??(c.r>c.b?0x54c69a:0xf5ae39);
  const breedKey=coat.pattern===2?'siamese':coat.pattern===1?'callie':
    c.r>.77&&c.g>.74&&c.b>.68?'persian':c.r>c.b*1.45?'munchkin':'smokey';
  const cat={visualGroup:body,breedKey};
  const patch=coat.patch??c.clone().multiplyScalar(.53);
  const bib=c.clone().lerp(new T.Color(0xfff4dc),c.r<.18?.1:.64);
  if(!mountMaineCoon(T,cat,{eyeLeft:eye,eyeRight:eye},[color,bib,patch,0x33232c],null))return null;
  body.scale.setScalar(.62);
  g.name='Maine Coon resident';
  gait(g,(t,phase,stride,delay)=>{
    const beat=Math.sin(phase);
    cat.paws.forEach((paw,i)=>{
      const sign=i===1||i===2?-1:1;
      paw.rotation.x=sign*.41*beat*stride;
      paw.position.y=paw.userData.restY+Math.max(0,Math.cos(phase)*sign)*stride*.21;
    });
    cat.tailMesh.morphTargetInfluences[1]=.63*Math.sin(2.1*t+delay);
    cat.tailGroup.rotation.x=.14*Math.cos(phase+t);
    cat.headGroup.rotation.y=.19*Math.sin(1.7*t+delay)*(1-stride);
    cat.headGroup.rotation.x=.045*Math.sin(t*2.8+delay)+.04*beat*stride;
    cat.eyeGroup.scale.y=Math.min(1,Math.abs(Math.sin(.84*t+delay))*18);
  });
  return g;
}
function gait(g,animate){
  let px,pz,phase=0,stride=0;
  const delay=Math.random()*5;
  g.userData.animatePet=(t,dt)=>{
    const {x,z}=g.position,d=Math.hypot(x-px,z-pz);px=x;pz=z;
    const step=d>0&&d<2?d:0;
    phase+=step*3.7;
    stride+=(Math.min(1,step/Math.max(.001,dt*2.2))-stride)*Math.min(1,dt*16);
    animate(t,phase,stride,delay);
  };
}
export const companionModels=['rabbit','low-poly-dragon','fox','bee','penguin','butterfly'];
// Unrigged models share a foot cycle based on actual distance travelled.
function limbMotion(model,id){
  const h=id===5?model.userData.dim[0]:model.userData.dim[1];
  const flutter={value:0},step={value:0};
  for(const part of model.children){
    const mat=part.material=part.material.clone();
    mat.userData.worldShared=false;
    mat.customProgramCacheKey=()=>'companion-'+id+'-'+h;
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{flutter,stepPhase:step});
      s.vertexShader='uniform float flutter, stepPhase;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        vec3 p=position/${h.toFixed(6)};
        float feet=1.-smoothstep(.09,.38,p.y);
        float side=sign(p.x);
        if(${id}==2||${id}==4){
          float swing=stepPhase*side*(${id}==2?sign(p.z):1.)*feet;
          transformed.z+=swing*.13*${h.toFixed(6)};
          transformed.y+=max(0.,swing)*.065*${h.toFixed(6)};
        }
        if(${id}==1||${id}==3||${id}==5){
          float reach=${id}==1?abs(p.z):abs(p.x);
          float wing=smoothstep(.05,.46,reach)*(${id}==5?1.:smoothstep(.36,.71,p.y));
          transformed.y+=wing*flutter*.16*${h.toFixed(6)};
          transformed.x*=1.-wing*abs(flutter)*.21;
        }
      `);
    };
  }
  return {step,flutter};
}
export function walkingAnimal(model){
  if(!model?.userData.dim)return;
  const duck=model.name==='duck';
  const {step}=limbMotion(model,duck?4:2);
  gait(model,(t,phase,stride,delay)=>{
    step.value=Math.sin(phase)*stride;
    model.rotation.z=(duck?.12:.035)*step.value+.018*Math.sin(2*t+delay);
    model.rotation.x=.032*Math.cos(phase)*stride;
  });
}
function companion(T,id){
  const g=new T.Group(),body=new T.Group();g.add(body);
  const height=[1.31,1.26,1.18,.72,1.26,.88][id];
  const fit=id===5?[1.05,height,1.05]:[1.84,height,1.96];
  const model=place(body,companionModels[id],0,0,0,fit,id===1?Math.PI*.29:id===2?-.65:id===3?-1.45:0);
  if(!model)return null;
  g.name=companionModels[id];
  const {step,flutter}=limbMotion(model,id);
  gait(g,(t,phase,stride,delay)=>{
    const beat=Math.sin(phase),idle=Math.sin(t*2.2+delay);
    step.value=beat*stride;flutter.value=Math.sin(t*(id===3?31:id===1?8:13)+delay);
    body.rotation.z=beat*stride*(id===4?.16:.045)+.026*idle;
    body.rotation.x=.036*idle+stride*(id===0?.15:.055)*Math.cos(phase);
    body.position.y=Math.abs(beat)*stride*(id===0?.34:.057);
  });
  return g;
}

// One indexed, vertex-coloured surface per animated joint. A ring specifies
// height, two radii and a drifting centre. Cubic sections shape cheeks, feet,
// tapered ears, wing feathers and the tail without a texture download.
function sculpt(T,parent,material,x=0,y=0,z=0){
  const v=[],c=[],index=[];
  function skin(col,rows,n=12,paint){
    const start=v.length/3,colour=new T.Color(col).multiplyScalar(.61);
    const end=(rows.length-1)*3;
    for(let j=0;j<=end;j++){
      const i=Math.min(rows.length-2,Math.floor(j/3)),u=j/3-i;
      const [h,w,d,ox,oz]=[0,1,2,3,4].map(k=>{
        const get=q=>rows[Math.max(0,Math.min(rows.length-1,q))][k]||0;
        const a=get(i-1),b=get(i),e=get(i+1),f=get(i+2);
        return b+.5*u*(e-a+u*(2*a-5*b+4*e-f+u*(3*(b-e)+f-a)));
      });
      for(let k=0;k<n;k++){
        const t=Math.PI*2*k/n,px=ox+Math.max(.001,w)*Math.cos(t),pz=oz+Math.max(.001,d)*Math.sin(t);
        v.push(px,h,pz);
        const shade=paint?.(px,h,pz,t)??colour;
        c.push(shade.r,shade.g,shade.b);
        if(j){
          const a=start+(j-1)*n+k,b=start+(j-1)*n+(k+1)%n;
          index.push(a,a+n,b,b,a+n,b+n);
        }
      }
    }
  }
  function drop(col,x,y,z,w,h,d,lean=0){
    skin(col,[-1,-.65,0,.65,1].map(f=>[y+h*f,w*Math.sqrt(1-f*f),d*Math.sqrt(1-f*f),x+lean*f,z]),9);
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.setIndex(index);geo.computeVertexNormals();
    const part=new T.Mesh(geo,material);
    part.position.set(x,y,z);parent.add(part);return part;
  }
  return {skin,drop,finish};
}

const ink=0x20192f,milk=0xfff1d4,pink=0xff8a92,honey=0xffac27;
export function kitten(T,color,coat={}){
  return resident(T,color,coat)??animal(T,-1,color,coat);
}
export function buddy(T,id){
  const pet=companion(T,id);
  if(pet)return pet;
  const fallback=new T.Group(),model=animal(T,id,[0xffdfa8,0x39b98b,0xea5132,0x46305c,0x263555,0xab96f5][id]);
  model.scale.setScalar(.49);fallback.add(model);return fallback;
}
function animal(T,id,color,coat={}){
  const cat=id===-1,bun=id===0,dragon=id===1,phoenix=id===2,bug=id===3,penguin=id===4,ghost=id===5;
  const bird=phoenix||penguin,flies=dragon||phoenix||bug||ghost;
  const root=new T.Group(),rig=new T.Group();root.add(rig);
  if(!flies){
    const shadow=new T.Mesh(new T.PlaneGeometry(1.98,cat?2.95:2.1),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.105,.06,.14,.31*(1.-smoothstep(.15,1.,dot(v,v))));}'
    }));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.016;root.add(shadow);
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.69});
  const make=(...p)=>sculpt(T,rig,mat,...p);
  const chest=make(),bib=new T.Color(coat.patch??milk).multiplyScalar(.65);
  if(ghost){
    chest.skin(color,[[.04,0,0],[.12,.55,.5],[.29,.69,.6],[.68,.56,.53],[1.34,.55,.49],[1.5,0,0]],20);
    for(let i=0;i<7;i++)chest.drop(color,.55*Math.sin(i*.898),.21,.44*Math.cos(i*.898),.23,.23,.24);
  }else{
    chest.skin(color,[[.18,0,0,0,-.18],[.23,.34,.48,0,-.16],[.53,.53,cat?.85:.62,0,-.18],
      [.82,.51,cat?.8:.55,0,-.14],[1.1,.39,.42,0,.03],[1.35,.27,.29,0,.19],[1.39,0,0,0,.22]],20,
      (x,y,z)=>z>.17&&Math.abs(x)<.39-.22*Math.abs(y-.72)?bib:null);
  }
  if(bun)chest.drop(milk,0,.63,-.82,.31,.31,.29);
  if(bug)chest.drop(0xffed65,0,.45,-.44,.48,.43,.51);
  if(dragon)for(let j=0;j<4;j++)chest.drop(honey,0,.72+j*.11,-.74+j*.12,.09,.21,.13);
  chest.finish();
  const face=make(0,1.37,.28);
  const isTux=penguin||bird;
  face.skin(color,[[-.63,0,0],[-.56,.43,.42,0,.05],[-.34,.77,.65,0,.04],[-.08,.8,.7],
    [.27,.73,.63,0,-.04],[.55,.52,.46,0,-.07],[.68,.22,.2,0,-.06],[.7,0,0]],28,
    (x,y,z)=>{
      if(isTux&&z>.15&&Math.hypot(Math.abs(x)-.29,y+.12)<.46)return bib;
      if(cat&&coat.pattern===1&&Math.abs(x)<.12-y*.38&&z>.35)return bib;
      if(cat&&coat.pattern===2&&y>.14&&z>.16&&Math.abs(x)<.45&&Math.abs(Math.sin(x*20))<.52)return bib;
    });
  const eyes=make(0,1.35,.28);
  for(const s of [-1,1]){
    if(cat||bun||ghost){
      const h=bun?1.4:ghost?.62:.67;
      for(const inside of [false,true]){
        const r=inside?.61:1;
        face.skin(inside?pink:color,[[.28,.16*r,.14*r,.45*s,.05],[.48,.29*r,.205*r,.46*s,.02],
          [.45+h*.61,.18*r,.143*r,.56*s,-.03],[.45+h*(inside?.83:1),0,0,.67*s,-.075]]
          .map(([y,w,d,x,z])=>[y,w,inside?d*.4:d,x,z+(inside?.147:0)]));
      }
    }
    if(dragon||phoenix)face.skin(honey,[[.27,.19,.14,.42*s,0],[.61,.13,.1,.51*s,-.07],[.98,0,0,.45*s,-.33]]);
    if(bug){
      face.drop(ink,.29*s,.74,0,.039,.36,.037,s*.15);
      face.drop(honey,.44*s,1.1,0,.11,.11,.11);
    }
    eyes.drop(ink,s*.312,0,.651,.146,.194,.097);
    eyes.drop(coat.eye??(bug?0xffbf42:0x49b6a4),s*.312,-.017,.697,.126,.161,.072);
    eyes.drop(ink,s*.309,.007,.73,.084,.137,.057);
    eyes.drop(0xffffff,s*.276,.076,.782,.044,.047,.025);
    eyes.drop(0xfbffff,s*.347,-.062,.78,.018,.02,.012);
    face.drop(0xf7928f,s*.515,-.207,.57,.094,.045,.042);
    if(cat||bun||dragon){
      face.drop(milk,s*.116,-.244,.688,.155,.113,.112);
      if(!dragon)for(let j=0;j<2;j++)face.drop(0xe4cfa5,s*.522,-.245-.061*j,.642,.293,.011,.012);
    }
  }
  if(!ghost&&!bug)face.drop(bird?honey:pink,0,-.174,bird?.748:.792,bird?.174:.09,bird?.11:.06,bird?.149:.055);
  const head=face.finish(),blink=eyes.finish();
  const limbs=[],wings=[];
  if(!flies)for(const side of [-1,1])for(const front of bird?[true]:[true,false]){
    const leg=make(side*.317,.584,front?.33:-.57);
    leg.skin(bird?honey:color,[[-.57,0,0,0,.1],[-.53,.18,.24,0,.08],[-.42,.185,.21,0,.06],
      [-.29,.145,.15],[-.08,.164,.2,0,front?0:-.044],[.12,.176,.179],[.22,0,0]],12,
      (x,y)=>!bird&&y<-.36?bib:null);
    limbs.push({joint:leg.finish(),sign:side*(front?1:-1)});
  }
  if(dragon||bird||bug||ghost)for(const side of [-1,1]){
    const wing=make(.43*side,.91,-.12);
    if(penguin||ghost)wing.drop(color,side*.18,-.23,0,.135,.46,.23,-side*.15);
    else for(let j=0;j<3;j++){
      const feather=bug?0x91f5f2:phoenix?[0xf95537,0xff9528,0xffdd70][j]:[0x25857b,0x56ddbf,0x9eedd6][j];
      wing.skin(feather,[[-.22,.01,.01,0,0],[.04,.29,.102,side*.24,-.16*j],
        [.34,.29,.104,side*(.52-.07*j),-.22*j],[.89-j*.16,0,0,side*(.85-.13*j),-.29*j]]);
    }
    wings.push({joint:wing.finish(),side});
  }
  let tail;
  if(cat||dragon||phoenix){
    const fur=make(0,.57,-.7);
    fur.skin(color,[[-.15,0,0],[0,.15,.18],[.23,.143,.2,.05,-.41],[.56,.134,.154,.16,-.64],
      [.89,.15,.153,.22,-.71],[1.19,.142,.142,.34,-.65],[1.29,0,0,.37,-.59]],12,
      (_,h)=>h>1?bib:null);
    tail=fur.finish();
  }
  let px,pz,phase=0,stride=0;
  const delay=Math.random()*5;
  root.userData.animatePet=(t,dt)=>{
    const {x,z}=root.position,d=Math.hypot(x-px,z-pz);px=x;pz=z;
    const step=d>0&&d<2?d:0;
    phase+=step*3.15;
    stride+=(Math.min(1,step/Math.max(.001,dt*2))-stride)*Math.min(1,dt*16);
    const beat=Math.sin(phase),bounce=Math.abs(beat)*stride;
    rig.position.y=.018*Math.sin(3*t+delay)+(flies?.115*Math.sin(4*t+delay):bounce*(bun?.26:.069));
    rig.rotation.z=beat*stride*(penguin?.15:.027);
    rig.rotation.x=flies?stride*.19:0;
    head.rotation.y=.12*Math.sin(2*t+delay)*(1-stride);
    head.rotation.x=.043*Math.sin(3*t+delay)-bounce*.057;
    blink.rotation.copy(head.rotation);blink.scale.y=Math.min(1,.07+Math.abs(Math.sin(.82*t+delay))*19);
    for(const {joint,sign} of limbs){
      joint.rotation.x=sign*beat*stride*.68;
      joint.position.y=.584+Math.max(0,sign*Math.cos(phase))*stride*.16-rig.position.y*.63;
    }
    for(const {joint,side} of wings)joint.rotation.z=side*(penguin||ghost?.14+.28*beat*stride:-.68+(.49+.22*stride)*Math.sin(t*(bug?28:12)+delay));
    if(tail){tail.rotation.z=.37*Math.sin(3*t+delay);tail.rotation.x=.15*Math.sin(t*4+phase);}
  };
  return root;
}
// Includes residents, travelling companions, kittens and guides, even when they
// are reparented to a separate scene inside a tunnel.
export function animateCast(scene,t,dt){
  scene.traverseVisible(g=>g.userData.animatePet?.(t,dt));
}
