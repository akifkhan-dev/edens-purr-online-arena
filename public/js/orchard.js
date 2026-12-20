// Every visible piece is an imported static model. Assemble in metres so the
// same plan works for the editor, a visitor, a shared plot and a full-size cat.
import {place,batch} from './world-models.js';
import {HOME_SCALE as S,STOREY as H,pose,sizes,fenceLine,stairs} from './island-rules.js';
import {stats} from './explore-rank.js';
const pi=Math.PI,side=5*S,back=3.15*S;
const group=(T,parent)=>{const g=new T.Group();parent.add(g);return g;};
function part(parent,id,x,y,z,w,h,d,yaw=0){
  // Fit living models inside their display space without stretching any axis.
  const animal=['duck','clownfish','fox','butterfly'].includes(id);
  const g=place(parent,id,x,y,z,animal?[w,h,d]:1,yaw);
  if(!g)return;
  const dim=g.userData.dim;
  if(!animal)g.scale.set(w/dim[0],h/dim[1],d/dim[2]);
  // Furniture and architectural sections own one explicit footprint each.
  g.userData.passable=true;
  return g;
}
function tint(model,color,amount=.5){
  for(const p of model?.children||[]){
    p.material=p.material.clone();p.material.userData.worldShared=false;
    p.material.color.lerp(color,amount);
  }
}
export function orchardCottage(T,state){
  const root=new T.Group(),data=root.userData;
  root.name='Orchard Cottage';root.position.z=-7;
  const has=id=>state.owned.includes(id)&&!state.hidden?.includes(id);
  const upper=data.upper=group(T,root),shell=data.shell=group(T,root);
  const barriers=data.barriers=[],live=[],life=state.life||{fish:state.display?.[0],wings:state.display?.[1]};
  data.live=t=>{for(const fn of live)fn(t);};
  data.enclosed=has('walls')||has('deck');
  const high=has('loft'),top=high?2*H:H;
  const panel=(...args)=>barriers.push(args);
  const paint=has('paper')?0x79b19b:has('lodge')?0xa47046:null;
  function deck(parent,y,x=0,z=0,w=21.5,d=13.65,n=5,m=3){
    const tiles=group(T,parent);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const g=part(tiles,'modular-floor-tile',x+w*((i+.5)/n-.5),y-.09,z+d*((j+.5)/m-.5),w/n,.22,d/m);
      if(has('tile'))tint(g,new T.Color(0x55e9f5),.84);
    }
    batch(T,tiles);
  }
  if(has('deck'))deck(root,0);
  else for(const sign of [-1,1])part(root,'flower-planter',sign*side,0,back,2.25,1.48,1.3);
  if(high){
    // Frame a real stairwell. Keep the floor and ceiling colliders in sync.
    const {x,width,run,count}=stairs,edge=x-width/2;
    const slab=(cx,cz,w,d,n,m)=>{
      deck(upper,H,cx,cz,w,d,n,m);
      panel(cx,cz,w,d,H-.16,.2);
    };
    slab((edge-10.75)/2,0,edge+10.75,13.65,4,3);
    for(const s of [-1,1])slab((edge+10.75)/2,s*(13.65+run)/4,10.75-edge,(13.65-run)/2,1,1);
    const flight=group(T,root),rise=H/count,depth=run/count;
    flight.name='Oak stairs';
    for(let i=0;i<count;i++){
      const z=run/2-depth*(i+.5);
      part(flight,'modular-floor-tile',x,.13+i*rise,z,width,rise,depth);
      // A recessed timber riser supports each tread.
      if(i)part(flight,'modular-pillar',x,.13,z,width-.32,i*rise,depth);
    }
    const length=Math.hypot(H,run);
    for(const side of [edge+.13,x+width/2-.13]){
      const rail=part(flight,'modular-railing',side,H/2+.52,0,length,1.62,.19,pi/2);
      if(rail){
        rail.rotation.order='YXZ';rail.rotation.z=Math.atan2(H,run);
      }
      for(const s of [-1,1])part(flight,'modular-pillar',side,s===1?.13:H+.13,s*run/2,.25,1.68,.25);
    }
    batch(T,flight);
    part(upper,'modular-railing',edge,H+.13,0,run,1.61,.2,pi/2);
    part(upper,'modular-railing',x,H+.13,run/2,width,1.61,.2);
    panel(edge,0,.2,run,H,1.78);
    panel(x,run/2,width,.2,H,1.78);
    // The guided walk owns the stair footprint, including while jumping.
    panel(x,0,width,run,0,H+1.7);

    if(has('walls')){
      // Leave a balcony opening flanked by working window bays.
      for(const s of [-1,1]){
        part(shell,'modular-wall-window',s*7.86,H,back,5.28,H,.63);
        panel(s*7.86,back,5.28,.42,H,H);
        part(shell,'flower-planter',s*7.86,H+1.32,back+.58,3.07,1.08,1.1);
      }
      part(shell,'modular-wall-door',0,H,back,10.44,H,.4);
      for(const s of [-1,1])panel(s*3.91,back,2.62,.4,H,H);
      panel(0,back,5.2,.4,H+H*2.2/3,H*.8/3);
      part(shell,'round-window',0,H+5.03,back+.26,1.38,1.38,.3);
    }
    const rail=group(T,upper);
    rail.name='Loft railing';
    const end=has('balcony')?11.65:back;
    if(has('balcony')){
      deck(upper,H,0,9.22,21.5,4.82,5,1);
      panel(0,9.22,21.5,4.82,H-.16,.2);
      for(const s of [-1,1]){
        part(rail,'modular-pillar',s*side,0,11.45,.53,H,.53);
        panel(s*side,11.45,.53,.53,0,H);
        part(rail,'modular-railing',s*side,H+.1,9.15,5,1.74,.23,pi/2);
        panel(s*side,9.15,.23,5,H,1.85);
      }
    }
    for(let i=-2;i<=2;i++)part(rail,'modular-railing',4.2*i,H+.12,end,4.2,1.73,.22);
    panel(0,end,21,.22,H,1.85);
    batch(T,rail);
  }
  if(has('walls')){
    const walls=group(T,shell);
    const wall=(id,x,y,z,w,angle=0)=>{
      const g=part(walls,id,x,y,z,w,H,id==='modular-wall-window'?.63:.4,angle);
      if(paint)tint(g,new T.Color(paint),.64);
    };
    panel(0,-back,21.4,.4,0,top);
    for(let j=0;j<6;j++)if(state.story?.badges&(1<<j))
      part(shell,'medal-pickup',-5+j*2,4.2,-back-.47,1.44,1.68,.24,pi);
    for(const s of [-1,1]){
      panel(s*side,0,.4,13.5,0,top);
      // Clear opening of the centre Grab3D doorway, 5.2 m wide.
      panel(s*6.55,back,7.9,.4,0,H);
      for(const y of high?[0,H]:[0]){
        for(let j=-1;j<=1;j++)wall(j?'modular-wall-straight':'modular-wall-window',s*side,y,4.4*j,4.4,-s*pi/2);
        for(const z of [-back,back])part(walls,'modular-pillar',s*side,y,z,.68,H,.68);
        if(has('lodge'))for(const z of [-2.2,2.2])part(walls,'modular-pillar',s*side,y,z,.58,H,.58);
      }
      wall('modular-wall-window',s*7.85,0,back,5.3);
      part(shell,'flower-planter',s*7.85,1.25,back+.57,3.4,1.08,1.12);
      part(shell,'garden-lantern',s*3.55,2.85,back+.54,.88,1.72,.94);
      if(has('lodge')){
        part(shell,'modular-pillar',s*side,0,8.2,.78,H,.78);
        panel(s*side,8.2,.78,.78,0,H);
      }
    }
    wall('modular-wall-door',0,0,back,10.4);
    panel(0,back,5.2,.4,H*2.2/3,H*.8/3);
    for(const y of high?[0,H]:[0])for(let j=-2;j<=2;j++){
      wall(j===0&&has('window')?'modular-wall-window':'modular-wall-straight',4.2*j,y,-back,4.2);
    }
    if(has('window')){
      part(shell,'bay-window',0,1.53,-back-.4,4.24,4.25,1.38,pi);
      part(shell,'curtains',0,1.9,-back+.39,4.1,3.66,.4);
    }
    part(shell,'round-window',0,5.02,back+.25,1.36,1.39,.32);
    part(shell,'wall-clock',0,5.03,back-.29,1.35,1.35,.18,pi);
    batch(T,walls);
  }
  if(has('roof')){
    // The original cottage roof and gables were separated from its sealed shell.
    const roof=part(shell,'cottage-house',0,top-.42,0,23.55,6.39,15.3);
    if(has('lagoon')||has('plum'))tint(roof,new T.Color(has('lagoon')?0x24e4ff:0xbb71ed),.91);
    const frost=data.frost={value:0};
    for(const mesh of roof?.children||[]){
      const mat=mesh.material=mesh.material.clone();mat.userData.worldShared=false;
      mat.customProgramCacheKey=()=> 'snow-roof';
      mat.onBeforeCompile=shader=>{
        shader.uniforms.depthSnow=frost;
        shader.vertexShader='varying float skySide;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nskySide=normal.y;');
        shader.fragmentShader='varying float skySide; uniform float depthSnow;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.92,.99),depthSnow*smoothstep(.2,.7,skySide));');
      };
    }
    panel(0,0,23.4,15.1,top-.05,.24);
    for(const s of [-1,1]){
      part(shell,'modular-wall-straight',s*side,top-.12,0,8.4,1.81,.39,pi/2);
      part(shell,'round-window',s*(side+.25),top+.62,0,2.15,2.15,.26,s*pi/2);
    }
    for(const y of high?[0,H]:[0]){
      const lamp=part(shell,'ceiling-lamp',0,y+H-1.18,1,1.02,1.14,1.02);
      if(lamp)for(const p of lamp.children){
        p.material=p.material.clone();p.material.userData.worldShared=false;
        p.material.emissive.setHex(0xffcc65);p.material.emissiveIntensity=.29;
      }
    }
  }
  for(const [id,[w,h,d]] of Object.entries(sizes)){
    if(!has(id))continue;
    const [x,z,yaw,f]=pose(state,id),g=data[id]=group(T,f?upper:root);
    g.position.set(x,H*f,z);g.rotation.y=yaw;g.name=id;
    if(!['mat','tv','frame','bowls'].includes(id))g.userData.barriers=[[0,0,w,d,0,h+.14]];
    const prop=(name,X=0,Y=.14,Z=0,W=w,B=h,D=d,a=0)=>part(g,name,X,Y,Z,W,B,D,a);
    switch(id){
      case 'bed':prop('dog-bed');break;
      case 'sofa':prop('chesterfield-sofa');break;
      case 'pole':prop('scratching-post');break;
      case 'mat':prop('rug');break;
      case 'bowls':prop('dog-bowl',0,.14,0,w,h,d,pi);break;
      case 'kitchen':
        prop('kitchen-counter',-1.2,.14,0,2.35,h,d);
        prop('oven',1.2,.14,0,2.35,2.83,d);
        break;
      case 'hearth':{
        const fireplace=prop('fireplace');
        if(life.fire){
          const flame=prop('campfire',0,.37,.47,1.75,1.4,1.03);
          if(flame){const sy=flame.scale.y;live.push(t=>flame.scale.y=sy*(1+.07*Math.sin(t*8)));}
        }else tint(fireplace,new T.Color(0x403133),.34);
        break;
      }
      case 'tank':{
        prop('dresser',0,.14,0,w,1.25,d);
        prop('fish-tank',0,1.39,0,w,h,d);
        g.userData.barriers[0][5]+=1.25;
        for(let i=0;i<3;i++)if(life.fish&(1<<i)){
          const fish=prop('clownfish',0,1.85+i*.47,0,.61,.39,.34);
          if(fish)live.push(t=>{fish.position.x=.99*Math.sin(t+i*2);fish.rotation.y=pi/2*Math.cos(t+i*2);});
        }
        break;
      }
      case 'frame':case 'tv':{
        const tv=id==='tv';
        const display=prop(tv?'retro-tv':'picture-frame',0,3.69,-1.12);
        if(tv)prop('modular-floor-tile',0,3.5,-1.12,3.54,.19,.83);
        if(tv&&life.tv){
          const cartoon=prop(life.tv===1?'butterfly':'fox',0,4.46,-.85,.68,.62,.36);
          if(cartoon)live.push(t=>cartoon.position.x=.53*Math.sin(t)-.27);
        }
        const pics=life.photo?[life.photo]:state.story?.pics||[];
        if(!tv&&display)pics.forEach((pic,i)=>{
          const map=new T.TextureLoader().load(pic);
          const photo=new T.Mesh(new T.PlaneGeometry(w*.83,h*.79),new T.MeshBasicMaterial({map}));
          photo.position.set(0,3.69+h/2,-.9);photo.material.userData.ownsMap=true;g.add(photo);
          photo.visible=i===0;
          if(pics.length>1)live.push(t=>photo.visible=Math.floor(t/12)%pics.length===i);
        });
        break;
      }
    }
  }
  // Side rooms and grounds use the same origin as the shared plot and map.
  const yard=group(T,root);
  const garden=(id,x,z,w,h,d,yaw=0,y=.08)=>{
    const g=part(yard,id,x*S,y,z*S,w,h,d,yaw);
    if(!g)return;
    if(['garden-lantern','monstera-plant','flower-planter','fountain','floor-lamp','porch-swing','bonsai-tree','hedge-row','raised-garden-bed-module'].includes(id))
      panel(x*S,z*S,w*.83,d*.84,y,h,yaw);
    if(id==='market-stall')panel(x*S,z*S,w*.94,d*.68,y,h,yaw);
    if(id==='cat-house'||id==='garden-arbor'){
      for(const s of [-1,1])panel(x*S+s*w*.437,z*S,w*.126,d*.92,y,h);
      if(id==='cat-house')panel(x*S,z*S-d*.45,w,.25,y,h);
      panel(x*S,z*S,w,d,h-.62,.56);
    }
    return g;
  };
  for(const s of [-1,1]){
    const annex=s>0?has('wing'):has('pool'),x=s>0?9:-10;
    if(annex){
      deck(root,0,x*S,0,13.2,12.8,3,3);
      for(const i of [-1,0,1])garden(i?'modular-wall-straight':'modular-wall-window',x+i*2,-3,4.2,H,.5);
      panel(x*S,-3*S,12.6,.5,0,H);
      for(const j of [-1,1]){
        garden('modular-pillar',x+j*2.92,2.9,.65,H,.65);
        panel((x+j*2.92)*S,2.9*S,.65,.65,0,H);
      }
      part(shell,'cottage-house',x*S,H-.34,0,14.27,4.64,14.3);
      panel(x*S,0,14,14,H,.24);
      if(s>0){
        garden('bookshelf',8,-2.36,5.64,5.25,1.88);
        panel(8*S,-2.36*S,5.64,1.88,0,5.3);
        garden('armchair',10.5,-1.34,3.99,4.42,3.9,-.48);
        panel(10.5*S,-1.34*S,3.99,3.9,0,4.5,-.48);
        garden('floor-lamp',11.38,-2.47,1.42,5,1.42);
        garden('rug',9,.35,7,.08,5,0,.14);
        garden('monstera-plant',6.7,2,2.38,3.45,2.38);
      }else{
        garden('clawfoot-bathtub',-10,0,8.15,1.88,4.6);
        garden('monstera-plant',-12,-2,2.9,4.22,2.9);
        garden('wall-art',-10,-2.81,6.32,2.2,.15,0,3.45);
      }
    }
    if(has('solarium')){
      const center=annex?x:s*7.1;
      for(const j of [-1,1]){
        garden('shoji-sliding-wall',center+j*(annex?1.99:1.04),annex?3:2.55,annex?3.94:3.15,annex?H:5,.24);
        panel((center+j*(annex?1.99:1.04))*S,(annex?3:2.55)*S,annex?3.94:3.15,.24,0,annex?H:5);
      }
      if(!annex)part(shell,'cottage-house',center*S,4.64,0,8.15,3.18,12.63);
    }
    if(has('pots'))garden('flower-planter',s*6.24,4.3,3.48,2,2.2);
    if(has('lamps'))garden('garden-lantern',s*2.5,7,1.8,4.8,1.8);
    if(has('walls'))garden('hanging-basket',s*9.62/S,3.62,1.25,2.3,1.25,0,H-2.3);
    if(has('fence')){
      const edge=s*fenceLine(has,s);
      for(let i=-3;i<3;i++)garden('picket-fence',edge,1+2*i,2*S,2.29,.33,pi/2);
      panel(edge*S,0,.33,12*S,0,2.32);
    }
    if(has('estate'))for(let i=-2;i<=2;i++){
      garden('hedge-row',s*(2.74+1.19*i),-9.05,2.51,1.74,1.32);
    }
  }
  if(has('estate')){
    if(!has('moonarch'))garden('garden-arbor',0,12.45,8.9,7.7,4.48);
    if(!has('solarium')&&!has('wing'))garden('bonsai-tree',7.8,.5,5,5,4);
    if(!has('solarium')&&!has('pool'))garden('cat-house',-8,-.5,8.24,6.55,7.6);
  }
  if(has('glass')){
    garden('greenhouse',6.75,-6.26,9.68,6.13,10.52);
    for(const s of [-1,1])panel(6.75*S+4.7*s,-6.26*S,.25,10.52,0,6.1);
    panel(6.75*S,-6.26*S-5.12,9.68,.25,0,5);
  }
  if(has('seeds')){
    const grown=state.garden&&Date.now()>=state.garden.ready;
    garden('raised-garden-bed-module',-5.6,-6,9,1.04,3.56);
    if(state.garden)for(let i=-2;i<=2;i++)garden(state.garden.crop==='Catnip'?'fern':'daisy-patch',-5.6+i*.76,-6,1.49,grown?1.56:.62,1.45,0,.94);
  }
  if(has('stall'))garden('market-stall',10,5.55,8.1,6,4.29);
  if(has('trophies')){
    part(shell,'modular-floor-tile',-side+.7,4.15,0,1,.21,10.64);
    const n=state.haven?Math.ceil(stats(state).badges/4):state.display?.[2]||0;
    for(let i=0;i<n;i++)part(shell,'trophy',-side+.76,4.36,i*2-4,1.41,1.57,1,pi/2);
  }
  const relics=state.haven?.relics||state.display?.[3]||0;
  if(relics&2)garden('armchair',-3,4.65,3,3,3);
  if(relics&4)garden('star-lantern',3,4.65,2,3.7,2);
  if(relics&8)garden('magic-orb',-4.45,4.6,2,2,2);
  state.haven?.beds.forEach((bed,i)=>{
    const x=5.75+i%2*2.05,z=-7.1+Math.floor(i/2)*2;
    garden('raised-garden-bed-module',x,z,3.91,.91,3.74);
    if(bed)garden('daisy-patch',x,z,3.12,bed.ready?1.62:.65,2.9,0,.88);
  });
  if(has('butterfly'))for(let i=0;i<5;i++){
    const x=9.89+i*.59;
    garden('lavender-bush',x,-5,1.32,1.37,1.3);
    if(life.wings&(1<<i)){
      const fly=garden('butterfly',x,-5,1.06,.94,.69);
      if(fly)live.push(t=>{fly.position.y=2.1+.42*Math.sin(t*3+i);fly.position.x=x*S+Math.sin(t+i);fly.rotation.z=.27*Math.sin(9*t+i);});
    }
  }
  if(has('path'))for(let i=0;i<3;i++)garden('stepping-stones',0,5.1+i*3.35,7.1,.14,3.56,pi/2,.02);
  if(has('pond'))garden('koi-fish-pond-small',-6.8,8.6,12.26,1.44,9.13);
  if(has('swing'))garden('porch-swing',6.8,8.52,8,6.4,5.68);
  if(has('starwell'))garden('fountain',-6.5,13.4,6.2,5.8,6.2);
  if(has('windbells')){
    garden('modular-pillar',4.65,11.32,.51,4.86,.51);
    garden('wind-chime',4.65,11.7,.87,3.41,1.46,0,1.46);
  }
  if(has('nightbloom'))for(let i=-2;i<=2;i++)garden('fairy-lantern-flower',-5.4+i*.68,5.41,1.47,2.11,1.57);
  if(has('nest'))garden('duck',3.7,6.3,2,1.88,2.65,.24);
  if(has('moonarch')){
    garden('garden-arbor',0,10.6,10.65,8.22,3.6);
    garden('bell',0,10.6,1.65,1.74,1.6,0,6.26);
  }
  batch(T,yard);
  return root;
}
