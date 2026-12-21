import {place,batch,hasModel} from './world-models.js';
import {stats} from './explore-rank.js';
import {pose,fenceLine,STOREY,stairs} from './island-rules.js';
import {sites,plots,HOME_SCALE,nearEntrance} from './explore.js';

// Build each prop in local coordinates. Repeated shapes share an instanced draw.
function joinery(T){
  // Soft chamfers catch the light on the edges of woodwork and painted props.
  const geo=new T.BoxGeometry(1,1,1,3,3,3),p=geo.attributes.position,n=geo.attributes.normal;
  for(let i=0;i<p.count;i++){
    const q=new T.Vector3().fromBufferAttribute(p,i);
    const centre=q.clone().clampScalar(-.445,.445);
    for(const k of ['x','y','z'])if(Math.abs(q[k])<.4)centre[k]=Math.sign(q[k])*.445;
    const normal=new T.Vector3(...[q.x,q.y,q.z].map(v=>Math.abs(v)>.4?Math.sign(v):0)).normalize();
    centre.addScaledVector(normal,.055);
    p.setXYZ(i,centre.x,centre.y,centre.z);n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  return geo;
}
function turned(T){
  const profile=[[0,-.5],[.94,-.5],[.99,-.475],[1,-.42],[1,.42],[.99,.475],[.94,.5],[0,.5]];
  return new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),20);
}
export function studio(T,root) {
  const batches=new Map();
  function shape(type,color,x,y,z,w,h,d,tilt=0,yaw=0,pitch=0) {
    const key=type+color;
    if(!batches.has(key)) batches.set(key,{type,color,poses:[]});
    const pose=new T.Object3D();
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    pose.rotation.set(pitch,yaw,tilt);
    pose.updateMatrix();
    batches.get(key).poses.push(pose.matrix);
  }
  function finish() {
    for (const {type,color,poses} of batches.values()) {
      const geo=type==='box'?(poses.length>80?new T.BoxGeometry():joinery(T)):type==='ball'?new T.SphereGeometry(1,poses.length>72?10:16,poses.length>72?7:10):
        type==='ring'?new T.TorusGeometry(1,.105,8,32):poses.length>80?new T.CylinderGeometry(1,1,1,18):turned(T);
      const v=geo.attributes.position,tone=new Float32Array(v.count*3);
      for(let i=0;i<v.count;i++){
        const f=.89+.17*v.getY(i);tone.set([f,f,f*.98],i*3);
      }
      geo.setAttribute('color',new T.BufferAttribute(tone,3));
      const mat=new T.MeshStandardMaterial({color:new T.Color(color).multiplyScalar(.61),vertexColors:true,roughness:.73});
      const mesh=new T.InstancedMesh(geo,mat,poses.length);
      poses.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.frustumCulled=false;
      root.add(mesh);
    }
  }
  return {box:shape.bind(null,'box'),ball:shape.bind(null,'ball'),disc:shape.bind(null,'disc'),ring:shape.bind(null,'ring'),finish};
}
const cream=0xffdea6, oak=0x874433, rose=0xb82950, mint=0x187969, gold=0xffab35;

// A brass bell with a flared lip and two cat ears, shared by the trail and reward.
function chime(T,color) {
  const bell=new T.Group();
  if(place(bell,'bell',0,-.94,0,[2,2.48,2]))return bell;
  const outline=[[.07,1.3],[.39,1.2],[.62,.96],[.68,.24],[.83,-.23],[1,-.43],[1,-.52],[.83,-.52],[.59,-.11],[.49,.7],[.06,1.08]];
  const brass=new T.MeshStandardMaterial({color:0xf89d29,roughness:.38,metalness:.22,side:T.DoubleSide});
  const shell=new T.Mesh(new T.LatheGeometry(outline.map(([x,y])=>new T.Vector2(x,y)),32),brass);
  bell.add(shell);
  const enamel=new T.MeshStandardMaterial({color,roughness:.42,emissive:color,emissiveIntensity:.18});
  for(const [y,r] of [[-.45,.98],[.02,.746],[.91,.626]]) {
    const band=new T.Mesh(new T.TorusGeometry(r,.068,8,32),enamel);
    band.rotation.x=Math.PI/2;
    band.position.y=y;bell.add(band);
  }
  for(const side of [-1,1]) {
    const tip=new T.Mesh(new T.ConeGeometry(.305,.75,4),enamel);
    tip.position.set(side*.445,1.23,0);
    tip.rotation.z=-side*.34;bell.add(tip);
  }
  const clapper=new T.Mesh(new T.SphereGeometry(.31,16,12),enamel);
  clapper.position.y=-.68;bell.add(clapper);
  return bell;
}

export function shrine(T,site) {
  const root=new T.Group();
  root.position.set(site.x,0,site.z);
  const {disc,ball,finish}=studio(T,root);
  disc(mint,0,.021,0,4.6,.04,4.6);
  disc(cream,0,.052,0,4.29,.04,4.29);
  disc(site.color,0,.083,0,3.97,.04,3.97);
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8;
    const x=Math.cos(a),z=Math.sin(a);
    ball(cream,x*3.36,.118,z*3.36,.128,.086,.128);
    if(i%4===2) {
      disc(oak,4.46*x,.87,4.46*z,.19,1.74,.19);
      ball(gold,4.46*x,1.95,4.46*z,.37,.49,.37);
    }
  }
  finish();
  const bell=chime(T,site.color);
  bell.scale.setScalar(1.5);
  const halo=new T.Mesh(new T.TorusGeometry(2.35,.045,8,64),new T.MeshBasicMaterial({color:0xffedaa}));
  halo.position.y=3.67;
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.17),new T.MeshBasicMaterial({color:0xfff2b9}),12);
  const temp=new T.Object3D();
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    temp.position.set(2.86*Math.cos(a),3.43+1.7*Math.sin(a*3),2.86*Math.sin(a));
    temp.scale.set(.7,1.6,.7);temp.updateMatrix();sparks.setMatrixAt(i,temp.matrix);
  }
  sparks.frustumCulled=false;
  root.add(bell,halo,sparks);
  root.userData.animate=(t,yaw)=>{
    bell.position.y=3.55+.24*Math.sin(t*2);
    bell.rotation.z=.16*Math.sin(t*1.8);
    bell.rotation.y=halo.rotation.y=-yaw;
    sparks.rotation.y=t*.54;
  };
  return root;
}

import {orchardCottage} from './orchard.js';
export function cottage(T,state) {
  if(hasModel('modular-floor-tile'))return orchardCottage(T,state);
  // Lightweight fallback for an interrupted model download.
  const root=new T.Group();
  root.position.z=-7;
  root.scale.set(HOME_SCALE,1,HOME_SCALE);
  const {box,ball,disc,ring,finish}=studio(T,root);
  const has=id=>state.owned.includes(id)&&!state.hidden.includes(id);
  const upper=root.userData.upper=new T.Group();
  root.add(upper);
  // Cottage-local dimensions. Furniture groups carry their own rotation and storey.
  const walls=root.userData.barriers=[];
  const height=has('loft')?STOREY+5:5;
  if(has('walls')){
    walls.push([0,-3.15,10.4,.37,0,height]);
    for(const side of [-1,1])walls.push([side*5,0,.37,6.5,0,height]);
  }
  if(has('roof'))walls.push([0,0,11,7,height-.1,.5]);
  if(has('wing'))walls.push([9,-3,6.2,.22,0,4.5],[9,0,6.7,6.8,4.43,.34]);
  if(has('pool'))walls.push([-10,-3,6.5,.22,0,4.86],[-10,0,7,7,4.85,.26]);
  for(const s of [-1,1]){
    if(has('lodge'))walls.push([s*4.65,4,.48,.5,0,5]);
    if(has('wing'))walls.push([9+s*2.9,2.9,.28,.28,0,4.7]);
    if(has('pool'))for(const z of [-3,3])walls.push([-10+s*3,z,.36,.36,0,4.8]);
    if(has('fence')&&!hasModel('picket-fence'))walls.push([s*fenceLine(has,s),0,.32,12,0,1.82]);
  }
  root.userData.enclosed=has('walls')||has('deck');
  const high=has('loft');
  function furnish(id,cx,cz){
    const [x,z,angle,f]=pose(state,id);
    const group=root.userData[id]=new T.Group();
    // Keep existing furniture coordinates and animation anchors in world units.
    group.position.set(x/HOME_SCALE,f*STOREY,z/HOME_SCALE);
    group.scale.set(1/HOME_SCALE,1,1/HOME_SCALE);group.rotation.y=angle;
    (f?upper:root).add(group);
    // Match the saved footprint and the selected floor, so previews, neighbours
    // and the owner's house all place each prop using the same coordinate frame.
    const asset={
      bed:['cat-bed',[3.42,1.46,3.06]],kitchen:['oven',[2.56,2.04,1.45]],sofa:['sofa',[3.7,2.25,1.76]],pole:['scratching-post',[2.2,3.75,2.32]],
      bowls:['dog-bowl',[2.68,.89,1.28]],mat:['rug',[3.7,.15,3.68]]
    }[id];
    if(asset&&place(group,asset[0],0,.155,0,asset[1])){
      const skip=()=>{};
      if(id==='kitchen')group.userData.barriers=[[0,0,2.5,1.45,0,2]];
      if(id==='bed')group.userData.barriers=[[0,0,3.18,2.7,0,.86]];
      return {box:skip,disc:skip,ball:skip,finish:skip};
    }
    const footprint={pole:[1.16,1.16,3.75],sofa:[3.4,1.76,2.16],hearth:[2.75,1.15,2.5],tank:[2.67,1.17,2.4],kitchen:[2.5,1.45,2],bed:[2.8,1.9,.82]}[id];
    if(footprint)group.userData.barriers=[[0,0,footprint[0],footprint[1],0,footprint[2]]];
    const kit=studio(T,group);
    for(const shape of ['box','disc','ball']){
      const add=kit[shape];
      kit[shape]=(color,px,y,pz,...rest)=>add(color,px-cx,y,pz-cz,...rest);
    }
    return kit;
  }
  if(has('estate')){
    if(!has('wing')&&!has('solarium'))place(root,'bonsai-tree',7.85,.07,1.68,2.7);
    if(!has('pool')&&!has('solarium'))place(root,'cat-house',-7.25,.1,-2.5,[3.65,4.2,3.85],.14);
    if(!has('moonarch')){
      const arbor=place(root,'garden-arbor',0,.05,12.45,[5,5.55,2.8]);
      if(arbor)arbor.scale.setScalar(5.5/arbor.userData.dim[1]);
    }
    disc(0x689857,0,.022,0,14,.05,12);
    for(let i=0;i<16;i++)ball(0x388363,Math.cos(i*.196+3.14)*13,.52,Math.sin(i*.196+3.14)*11,1.3,.86,1.2);
  }
  if(has('seeds')){
    const crop=state.garden;
    const grown=crop&&Date.now()>=crop.ready;
    for(let i=0;i<5;i++){
      const x=-7.2+i*.8;
      box(oak,x,.19,-6,.78,.36,1.8);
      if(!crop)continue;
      ball(mint,x,grown?.74:.46,-6,.28,grown?.63:.2,.34);
      if(grown)for(let j=0;j<5;j++)ball(crop.crop==='Catnip'?0x97ed75:0xff81bf,x+.22*Math.sin(j*1.26),1.29,-6+.22*Math.cos(j*1.26),.18,.18,.18);
    }
  }
  if(high){
    const kit=studio(T,upper);
    const x=stairs.x/HOME_SCALE,w=stairs.width/HOME_SCALE,d=stairs.run/HOME_SCALE,edge=x-w/2;
    const floor=(a,b,width,depth)=>{
      kit.box(oak,a,STOREY,b,width,.21,depth);
      walls.push([a,b,width,depth,STOREY-.11,.22]);
    };
    floor((edge-5.2)/2,0,edge+5.2,6.6);
    for(const s of [-1,1])floor((edge+5.2)/2,s*(6.6+d)/4,5.2-edge,(6.6-d)/2);
    for(let i=0;i<stairs.count;i++){
      const h=(i+1)*STOREY/stairs.count;
      box(i%2?oak:0xb6794c,x,.11+h/2,d*(.5-(i+.5)/stairs.count),w,h,d/stairs.count);
    }
    kit.box(oak,edge,STOREY+.8,0,.09,1.6,d);
    kit.box(oak,x,STOREY+.8,d/2,w,1.6,.09);
    walls.push([x,0,w,d,0,STOREY+1.7]);
    for(const x of [-5,5])for(const z of [-3.2,3.2])kit.box(oak,x,STOREY+2.45,z,.35,5,.34);
    for(let i=-5;i<=5;i++)kit.box(cream,i,STOREY+2.4,-3.15,.99,4.72,.28);
    const front=has('balcony')?6.1:3.2;
    if(has('balcony')){
      for(let j=-5;j<=5;j++)kit.box(j%2?0xc27e51:0xe0ab6f,j,STOREY,4.68,.98,.18,3.02);
      for(const x of [-5,5]){
        kit.box(oak,x,STOREY+1,4.7,.16,.18,3.1);
        kit.box(oak,x,(STOREY+1)/2,6,.27,STOREY+1,.27);
        kit.ball(gold,x,STOREY+1.24,6,.25,.28,.25);
      }
    }
    kit.box(oak,0,STOREY+1,front,10.4,.15,.15);
    for(let i=-5;i<=5;i++)kit.box(oak,i,STOREY+.5,front,.13,1,.13);
    kit.finish();
  }
  const tiles=has('lagoon')?[0x146078,0x2aa6ac]:has('plum')?[0x623573,0xa85a98]:[rose,0xd84462];
  disc(0x46794c,0,.012,0,10,.03,8);
  disc(0x65b574,0,.032,0,9.7,.025,7.75);
  if(has('deck')) {
    for(let i=-5;i<=5;i++) box(has('tile')?(i%2?0x60acab:0x83cdc3):i%2?0xcc8554:0xe39d68,i,.075,0,.985,.12,7);
    box(oak,0,.08,3.52,11,.15,.15);
  } else {
    for(const x of [-5,5]) for(const z of [-3,3]) {
      disc(oak,x,.42,z,.14,.8,.14);
      ball(gold,x,.86,z,.19,.19,.19);
    }
  }
  const shell=new T.Group();
  root.add(shell);
  root.userData.shell=shell;
  {
    const {box,ball,ring,disc,finish}=studio(T,shell);
    if(has('walls')) {
      for(const side of [-1,1]){
        place(shell,'window',side*5.22,1.54,0,[2.92,2.67,.64],side*Math.PI/2);
        place(shell,'flower-planter',side*3.25,.13,-3.61,[2.96,1.54,.74],Math.PI);
      }
      for(let i=0;i<9;i++) {
        const y=.42+i*.52;
        box(has('paper')?(i%2?0x698974:0x92b793):cream,0,y,-3.15,10.4,.51,.37);
        for(const x of [-5,5])box(cream,x,y,0,.37,.51,6.4);
      }
      for(const x of [-5,5]) for(const z of [-3.2,3.2])box(oak,x,2.54,z,.45,4.94,.44);
      box(oak,0,4.85,3.2,10.5,.4,.44);
    }
    if(has('solarium')){
      // Glaze the annex facade when a room occupies this side of the house.
      for(const side of [-1,1]){
        const annex=side===1?has('wing'):has('pool');
        const center=annex?(side===1?9:10):6.88,width=annex?5.45:3.26;
        const front=annex?3.26:2.56,height=annex?4.32:3.35;
        const glass=new T.Mesh(new T.BoxGeometry(width,height,.075),
          new T.MeshStandardMaterial({color:0x7defef,roughness:.18,transparent:true,opacity:.38,depthWrite:false}));
        walls.push([side*center,front,width,.09,0,height]);
        glass.position.set(side*center,height/2,front);shell.add(glass);
        for(let i=0;i<=4;i++)box(mint,side*(center-width/2+i*width/4),height/2,front+.06,.095,height,.16);
        for(const y of [.22,height*.68,height])box(cream,side*center,y,front+.06,width,.11,.15);
        if(!annex)box(mint,side*center,3.68,0,width+.06,.23,5.45,-side*.18);
      }
    }
    if(has('lodge'))for(const side of [-1,1]){
      for(let i=0;i<7;i++)box(oak,side*5.3,.48+i*.68,0,.32,.38,7.4);
      box(oak,side*4.65,2.55,4,.48,5,.5);
      disc(gold,side*4.65,3.6,4.4,.37,.68,.37);
    }
    if(has('roof')) {
      const roof=new T.Group();
      roof.position.y=high?STOREY:0;
      shell.add(roof);
      const snow=root.userData.snow=new T.Group();roof.add(snow);snow.visible=false;
      for(const side of [-1,1]){
        const layer=new T.Mesh(new T.BoxGeometry(6.62,.42,8.22),new T.MeshStandardMaterial({color:0xf3fbff}));
        layer.position.set(side*3,6.22,0);layer.rotation.z=-side*.42;snow.add(layer);
      }
      const {box,ball,disc,ring,finish}=studio(T,roof);
      // A ridge cap, turned finials and a chimney give the modular roof depth.
      disc(oak,0,7.42,0,.22,8.6,.22,0,0,Math.PI/2);
      for(const end of [-4.28,4.28])ball(gold,0,7.44,end,.29,.32,.29);
      for(let i=0;i<7;i++)box(i%2?0x883c36:0xaf5541,3,5.94+.34*i,-1.55,1.15,.33,1.24);
      box(oak,3,8.22,-1.55,1.39,.23,1.49);
      for (const side of [-1,1]) {
        for(let i=0;i<9;i++) {
          const x=(i+.5)*.66, y=7.39-x*.45;
          box(tiles[i%2],x*side,y,0,.84,.32,8.1,-side*.42);
          box(cream,x*side,y-.12,4.09,.8,.34,.22,-side*.42);
          box(cream,side*i*.54,4.97+(2.22-i*.24)/2,3.18,.58,2.22-i*.24,.22);
        }
        // Little cat ears on the eaves.
        const ear=new T.Mesh(new T.ConeGeometry(1,1.96,4),new T.MeshStandardMaterial({color:tiles[1]}));
        ear.position.set(side*3.7,6.55,2.8);
        ear.rotation.z=-side*.16;
        ear.scale.z=.55;
        roof.add(ear);
      }
      ring(oak,0,5.95,3.45,.72,.72,.72);
      disc(gold,0,7.46,0,.28,.27,.28);
      ball(mint,0,5.95,3.43,.65,.65,.09);finish();
    }
    if(has('window')) {
      const glass=root.userData.glass=new T.MeshStandardMaterial({color:0x2570ad,emissive:0xff992e,emissiveIntensity:0});
      const pane=new T.Mesh(new T.SphereGeometry(1,32,18),glass);
      pane.scale.set(1.43,1.43,.12);pane.position.set(0,2.66,-2.91);shell.add(pane);
      const rear=pane.clone();rear.position.z=-3.36;shell.add(rear);
      ring(oak,0,2.66,-2.8,1.44,1.44,1.44);
      for(let i=0;i<3;i++) box(cream,0,2.66,-2.69,.1,2.77,.09,i*Math.PI/3);
      ball(gold,0,2.66,-2.58,.32,.32,.14);
    }
    finish();
  }
  const live=[],life=state.life||{fish:state.display?.[0],wings:state.display?.[1]};
  root.userData.live=t=>{for(const fn of live)fn(t);};
  if(state.story?.badges){
    for(let i=0;i<6;i++)if(state.story.badges&(1<<i)){
      const x=-3+1.32*i;
      disc(oak,x,.68,-6.1,.09,1.36,.09);
      ball([gold,0xf589ad,mint,0xf76219,0xffae0a,rose][i],x,1.55,-6.1,.46,.48,.46);
      ring(cream,x,1.55,-6.1,.6,.6,.6);
    }
  }
  if(has('wing')){
    box(0xcf9967,9,.09,0,6.2,.2,6.2);
    box(cream,9,2.25,-3,6.2,4.5,.22);
    box(0x964b56,9,4.6,0,6.7,.34,6.8);
    for(const x of [6.1,11.9])box(oak,x,2.35,2.9,.28,4.7,.28);
    if(place(root,'bookshelf',8,.2,-2.32,[3.1,4.2,1.22])){
      place(root,'table-lamp',10.92,.18,-1.88,2.2);
      place(root,'houseplant-set',10.91,.18,1.57,[1.4,2.23,1.4]);
    }else for(let i=0;i<3;i++){
      box(oak,9,.45+i*1.16,-2.52,5,.19,.83);
      for(let j=0;j<11;j++)box([mint,rose,gold,0x4975ac][(j+i)%4],7+j*.4,.94+i*1.16,-2.53,.34,.78+(j%3)*.08,.6);
    }
    disc(0xf1b579,9,.22,0,2,.16,1.75);ball(rose,9,.49,0,1.5,.48,1.24);
  }
  if(has('stall')&&!place(root,'market-stall',10,.07,5,[5.4,4.6,3.3])){
    for(const x of [8,12])box(oak,x,1.86,5,.21,3.72,.21);
    for(let j=0;j<9;j++)box(j%2?cream:0xdb4a62,7.8+j*.55,3.8,5,.55,.28,3);
    box(oak,10,.8,5,4.8,1.55,1.82);box(cream,10,1.63,5,5,.18,2);
    for(let i=0;i<12;i++)ball([rose,gold,mint][i%3],8.25+(i%6)*.68,1.94,4.7+Math.floor(i/6)*.64,.32,.32,.32);
  }
  if(has('trophies')){
    const shelf=new T.Group();root.add(shelf);
    shelf.rotation.y=Math.PI/2;shelf.position.x=-1.86;
    const {box,disc,ball,ring,finish}=studio(T,shelf);
    const n=state.haven?Math.ceil(stats(state).badges/4):state.display?.[2]||0;
    box(oak,0,3.24,-2.68,5.9,.18,.75);
    for(let j=0;j<n;j++){
      const x=j*1.07-2.14;
      if(place(shelf,'trophy',x,3.33,-2.68,[.93,1.28,.67]))continue;
      disc(oak,x,3.47,-2.68,.36,.27,.29);disc(gold,x,3.74,-2.68,.1,.38,.1);
      ball(gold,x,4,-2.68,.36,.33,.29);
      for(const s of [-1,1])ring(gold,x+s*.32,4,-2.68,.15,.18,.14);
    }
    finish();
  }
  if(state.haven||state.display){
    const h=state.haven||{relics:state.display[3],beds:[]};
    if(h.relics&2){disc(oak,-3,.6,4.45,.33,1.2,.33);ball(rose,-3,1.17,4.45,.82,.35,.72);}
    if(h.relics&4&&!place(root,'star-lantern',3,.12,4.45,2.65)){disc(oak,3,1,4.45,.12,2,.12);ball(gold,3,2.1,4.45,.57,.62,.57);}
    if(h.relics&8){box(0x675785,-4,.46,4.6,1,.9,.9);ring(cream,-4,1.45,4.6,.62,.62,.6);}
    h.beds.forEach((b,i)=>{
      const x=5.75+(i%2)*2.05,z=-7.1+Math.floor(i/2)*2;
      box(oak,x,.22,z,1.96,.44,1.93);box(b?.ready?0x542d32:0x774639,x,.44,z,1.72,.05,1.72);
      if(!b)return;
      const sprout=new T.Group(),k=studio(T,sprout);
      root.add(sprout);sprout.position.set(x,.48,z);
      k.disc(mint,0,.54,0,.08,1.08,.08);
      for(const s of [-1,1])k.ball(0x60b652,s*.29,.61,0,.44,.15,.23,s*.49);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        k.ball([rose,0xff781a,gold,0x8bdb64,0xc490ff][b.crop],.33*Math.cos(a),1.1,.33*Math.sin(a),.28,.22,.28);
      }
      k.ball(cream,0,1.21,0,.28,.21,.28);k.finish();
      live.push(()=>sprout.scale.setScalar(!b.ready?.25:Date.now()>=b.ready?1:.57));
    });
  }
  if(has('glass')){
    walls.push([6.75,-6.13,4.46,4.37,.08,3.76]);
    for(const x of [4.5,9])for(const z of [-8.3,-3.95])box(mint,x,1.93,z,.17,3.86,.17);
    for(const s of [-1,1])box(mint,6.75+s*1.13,4.35,-6.14,2.66,.16,4.65,-s*.44);
    const panel=new T.Mesh(new T.BoxGeometry(4.46,3.76,4.37),new T.MeshStandardMaterial({color:0x7be9ee,transparent:true,opacity:.19,depthWrite:false}));
    panel.position.set(6.75,1.95,-6.13);root.add(panel);
  }
  if(has('kitchen')){
    const k=furnish('kitchen',0,0);
    k.box(mint,0,.75,0,2.4,1.45,1.2);k.box(cream,0,1.54,0,2.59,.18,1.35);
    k.box(oak,0,.74,.63,1.5,.86,.09);k.box(gold,0,1,.73,1,.1,.1);
    for(const x of [-.77,-.27,.27,.77]){
      k.disc(0x424159,x,1.33,.617,.117,.13,.117,0,0,Math.PI/2);
      k.box(cream,x,1.35,.69,.024,.09,.025);
    }
    k.box(0x402e42,0,.71,.69,1.19,.42,.055);
    k.disc(0x3b3848,0,1.64,0,.65,.05,.65);
    k.disc(oak,0,2.26,0,.12,.16,.12);
    k.disc(rose,0,1.87,0,.64,.5,.64);k.disc(gold,0,2.14,0,.59,.08,.59);
    for(const x of [-.72,.72])k.box(oak,x,2,0,.34,.14,.24);
    k.finish();
  }
  if(has('hearth')){
    const k=furnish('hearth',0,0);
    if(!life.fire||!place(root.userData.hearth,'fireplace',0,.15,0,[2.85,2.8,1.28])){
    k.box(0x39243b,0,1.1,0,2.1,2,.65);
    for(const x of [-1,1])for(let j=0;j<4;j++)k.box(0xa55139,x,.4+j*.52,.15,.49,.48,.86);
    k.box(oak,0,2.35,0,2.87,.27,1.21);k.finish();
    }
    if(life.fire){
      const flame=new T.Group();root.userData.hearth.add(flame);
      const f=studio(T,flame);
      for(const x of [-.44,0,.44])f.ball(x?0xff5321:gold,x,.71,.45,.37,x?.57:.87,.22);
      f.finish();live.push(t=>flame.scale.y=.93+.1*Math.sin(t*8));
    }
  }
  if(has('tv')||has('frame')){
    for(const id of ['tv','frame'])if(has(id)){
      const tv=id==='tv',k=furnish(id,0,0),h=tv?3.34:3.62;
      k.box(tv?0x342436:oak,0,h,-.52,2.8,1.87,.19);
      k.box(tv?[0x15182b,0x4faed4,0x562593][life.tv||0]:cream,0,h,-.4,2.54,1.6,.08);
      k.finish();
      const parent=root.userData[id];
      parent.translateZ(-.6);
      if(tv&&life.tv){
        const moving=new T.Group();parent.add(moving);
        const tvKit=studio(T,moving);
        tvKit.ball(gold,0,0,0,.28,.25,.08);
        if(life.tv===1)tvKit.box(rose,-.32,0,0,.28,.28,.05,.78);
        else tvKit.ball(cream,-.14,.12,0,.16,.16,.08);
        tvKit.finish();live.push(t=>moving.position.set(.79*Math.sin(t),h+.35*Math.cos(t*2),-.3));
      }else if(!tv){
        const photos=life.photo?[life.photo]:state.story?.pics||[];
        const prints=photos.map((pic,i)=>{
          const tex=new T.TextureLoader().load(pic);
          const print=new T.Mesh(new T.PlaneGeometry(2.43,1.47),new T.MeshBasicMaterial({map:tex}));
          print.material.userData.ownsMap=true;print.position.set(0,h,-.32);parent.add(print);
          print.visible=i===0;return print;
        });
        if(prints.length>1)live.push(t=>prints.forEach((print,i)=>print.visible=Math.floor(t/12)%prints.length===i));
      }
    }
  }
  if(has('tank')){
    const k=furnish('tank',0,0);
    k.box(oak,0,.39,0,2.66,.68,1.13);k.box(0x2996b5,0,1.54,-.32,2.57,1.61,.27);
    k.box(mint,0,2.38,0,2.67,.14,1.17);
    for(const x of [-1.24,1.24])k.box(cream,x,1.53,0,.12,1.69,1.06);
    k.finish();root.userData.tank.scale.x=.72;
    for(let i=0;i<3;i++)if(life.fish&(1<<i)){
      const g=new T.Group();root.userData.tank.add(g);
      const f=studio(T,g);f.ball([0xbdedff,0xff8843,gold][i],0,0,0,.33,.19,.16);
      const fin=new T.Group(),tail=studio(T,fin);
      fin.position.x=-.29;g.add(fin);
      for(const s of [-1,1])tail.ball(cream,-.105,s*.072,0,.136,.064,.045,-s*.46);
      tail.finish();live.push(t=>fin.rotation.y=.68*Math.sin(t*10+i));
      f.ball(oak,.16,.04,.14,.05,.05,.05);f.finish();
      live.push(t=>{g.position.set(.68*Math.sin(t+i*2),1.06+i*.46,.18);g.rotation.y=Math.cos(t+i*2)>0?0:Math.PI;});
    }
  }
  if(has('butterfly')){
    for(let i=0;i<5;i++){
      const x=9.7+i*.74;
      disc(mint,x,.55,-5,.07,1.1,.07);ball(rose,x,1.1,-5,.45,.22,.42);
      if(!(life.wings&(1<<i)))continue;
      const g=new T.Group();root.add(g);const f=studio(T,g);
      for(const s of [-1,1])f.ball([0xf88025,0x20bafa,0xffde48,0x8df2ba,0x9854ff][i],s*.25,0,0,.23,.39,.11,s*.6);
      f.finish();live.push(t=>{g.position.set(x+Math.sin(t+i),2+.46*Math.sin(3*t+i),-5+Math.cos(t+i));g.scale.x=.66+.33*Math.sin(14*t);});
    }
  }
  if(has('pool')){
    box(cream,-10,.09,0,7,.18,7);disc(0x21bfce,-10,.22,0,3,.15,3);
    for(let i=0;i<18;i++)ball(mint,-10+3*Math.sin(i*.349),.27,3*Math.cos(i*.349),.57,.27,.56);
    for(const x of [-13,-7])for(const z of [-3,3])box(oak,x,2.4,z,.36,4.8,.36);
    for(const z of [-3,3])box(cream,-10,4.73,z,6.4,.24,.32);
    const steam=new T.Group();root.add(steam);
    const foam=studio(T,steam);
    for(let j=0;j<18;j++)foam.ball(0xc6fffa,2.2*Math.cos(j),.43,2.2*Math.sin(j),.15,.16,.15);
    foam.finish();steam.position.set(-10,0,0);live.push(t=>{steam.rotation.y=t*.45;steam.position.y=.1*Math.sin(4*t);});
    const roof=studio(T,shell);roof.box(0x55b9bf,-10,5,0,7,.26,7);
    roof.box(mint,-10,2.42,-3,6.5,4.86,.22);roof.finish();
  }
  if(has('sofa')){
    const {box,ball,finish}=furnish('sofa',0,0);
    box(0x703869,0,.75,0,3.2,.73,1.5);box(0xb85385,0,1.38,-.61,3.22,1.45,.42);
    for(const side of [-1,1])for(const z of [-.58,.58])box(oak,1.31*side,.25,z,.21,.43,.2,side*.14);
    for(let j=-2;j<=2;j++)ball(0xffac92,j*.54,1.83,-.364,.064,.064,.04);
    box(0xed9c93,0,.56,.754,3,.045,.04);
    for(const side of [-1,1]){
      box(0xf997a8,side*.671,1.25,.14,1.31,.39,1.27);
      ball(0xe87a99,side*.71,1.77,-.35,.7,.51,.18);
      ball(0xffc19e,side*.71,1.79,-.17,.068,.072,.03);
      ball(0xffb590,side*1.12,1.62,.1,.31,.36,.15,side*.24);
      ball(0xb85385,side*1.54,1,0,.31,.82,.81);
    }
    finish();
  }
  if(has('bed')) {
    const {disc,ball,finish}=furnish('bed',-2.95,-.9);
    disc(rose,-2.95,.34,-.9,1.6,.44,1.45);
    ball(0xff8399,-2.95,.6,-.9,1.59,.42,1.44);
    ball(cream,-2.95,.9,-1.58,1.1,.32,.55);
    for(let j=0;j<30;j++){
      const a=j*Math.PI/15;
      ball(0xffbe9e,-2.95+1.58*Math.cos(a),.48,-.9+1.44*Math.sin(a),.056,.046,.055);
    }
    for(const s of [-1,1]){
      ball(0xffdbb7,-2.95+s*.7,1.12,-1.64,.22,.29,.17,-s*.39);
      ball(oak,-2.95+s*.31,1,-1.06,.128,.035,.042,s*.16);
    }
    ball(0xdb6270,-2.95,.96,-1.02,.077,.048,.053);finish();
  }
  if(has('pole')) {
    const {disc,ball,finish}=furnish('pole',3.4,-1.44);
    disc(oak,3.4,.25,-1.44,1.05,.37,1.05);
    disc(0xc89558,3.4,1.65,-1.44,.38,2.85,.38);
    for(let i=0;i<13;i++) disc(cream,3.4,.48+i*.2,-1.44,.4,.07,.4);
    disc(mint,3.4,3,-1.44,1.14,.32,1.14);
    disc(oak,3.4,2.41,-.51,.035,1,.035);
    ball(rose,3.4,1.82,-.51,.27,.27,.27);
    finish();
  }
  if(has('bowls')) {const {disc,finish}=furnish('bowls',3.11,1.64);for(const x of [2.4,3.82]) {
    disc(mint,x,.4,1.64,.6,.52,.6);
    disc(cream,x,.68,1.64,.65,.12,.65);
    disc(x<3?0x58c2ff:oak,x,.75,1.64,.52,.06,.52);
  }
  finish();}
  if(has('mat')) {
    const {disc,finish}=furnish('mat',0,1);
    for(let i=0;i<7;i++)disc(rose,Math.cos(i*.898)*1.12,.145,1+Math.sin(i*.898)*1.12,.73,.04,.73);
    disc(gold,0,.17,1,.85,.045,.85);finish();
  }
  if(has('path')) for(let i=0;i<7;i++)disc(cream,.35*Math.sin(i*3),.043,4.4+i*1.55,1.26,.095,.67);
  for(const side of [-1,1]) {
    if(has('pots')&&!place(root,'flower-planter',side*6.24,.08,4.3,[2.1,1.87,1.43])) {
      const x=side*6.24;
      disc(0xb15129,x,.55,4.3,.7,1,.7);
      disc(oak,x,1.05,4.3,.81,.18,.81);
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        ball(mint,x+.53*Math.cos(a),1.3,4.3+.53*Math.sin(a),.4,.48,.38);
        ball(cream,x+.39*Math.cos(a),1.97+.39*Math.sin(a),4.6,.26,.26,.22);
      }
      ball(gold,x,1.97,4.7,.31,.31,.22);
    }
    if(has('fence')) {
      const edge=side*fenceLine(has,side);
      if(hasModel('picket-fence')){
        for(let j=0;j<4;j++){
          const panel=place(root,'picket-fence',edge,.065,-4.5+j*3,1.82,side*Math.PI/2);
          panel.scale.x=3.005/panel.userData.dim[0];
        }
      }else{
      for(let i=0;i<10;i++){
        const z=i*1.2-5.4;
        box(cream,edge,.86,z,.26,1.72,.78);
        box(cream,edge,1.7,z,.26,.55,.55,0,0,Math.PI/4);
      }
      for(const y of [.46,1.35])box(oak,edge+side*.17,y,0,.2,.22,11.5);
    }
    }
    if(has('lamps')&&!place(root,'garden-lantern',side*2.5,.06,7,3.8)) {
      disc(oak,side*2.5,1.4,7,.14,2.8,.14);
      ball(gold,side*2.5,3,7,.53,.73,.53);
      disc(rose,side*2.5,3.66,7,.47,.2,.47);
    }
  }
  if(has('pond')){
    disc(0x76667a,-6.8,.052,8.6,3.05,.12,2.26);
    disc(0x32989e,-6.8,.122,8.6,2.86,.05,2.08);
    for(let i=0;i<15;i++){
      const a=i*Math.PI*2/15;
      ball(i%2?0x9c8792:0xdfb9a0,-6.8+2.88*Math.cos(a),.18,8.6+2.14*Math.sin(a),.54,.31,.45);
    }
    for(const [x,z] of [[-7.92,8.03],[-6.14,9.42]]){
      disc(0x56984a,x,.18,z,.74,.065,.69);
      for(let i=0;i<6;i++) ball(0xff8aa3,x+.245*Math.cos(i*1.047),.31,z+.245*Math.sin(i*1.047),.21,.19,.18);
      ball(gold,x,.4,z,.146,.16,.146);
    }
  }
  if(has('swing')){
    const prop=root.userData.swing=new T.Group();
    root.add(prop);
    if(!place(prop,'porch-swing',6.8,.06,8.52,[5.25,4.12,2.8])){
    const {disc,ball,box,finish}=studio(T,prop);
    for(const side of [-1,1]){
      box(oak,6.8+side*2,2,8.52,.29,4,.32);
      box(oak,6.8+side*2,.15,8.52,.42,.3,2.4);
      for(const rope of [-1,1])disc(gold,6.8+side*1.48,2.62,8.52+rope*.51,.044,2.96,.044);
    }
    box(oak,6.8,4.04,8.52,4.95,.29,.32);
    box(cream,6.8,1.12,8.52,3.47,.27,1.47);
    box(cream,6.8,1.73,7.87,3.47,1.04,.21);
    ball(rose,6.8,1.34,8.54,1.68,.219,.71);
    finish();
  }
  }
  if(has('starwell')&&!place(root,'fountain',-6.5,.02,13.4,[4.2,4.1,4.2])){
    for(const [y,r] of [[.25,1.8],[1.3,1.08],[2.37,.64]]){
      disc(0x7669a8,-6.5,y,13.4,r,.39,r);
      disc(0x51e1fc,-6.5,y+.21,13.4,r*.9,.08,r*.9);
      disc(gold,-6.5,y+.58,13.4,.18,.9,.18);
      for(let i=0;i<6;i++)ball(0x9eefff,-6.5+Math.cos(i)*r*.9,y+.39,13.4+Math.sin(i)*r*.9,.08,.14,.08);
    }
    for(let i=0;i<5;i++)ball(gold,-6.5-.34*Math.sin(i*1.257),3.28+.34*Math.cos(i*1.257),13.4,.21,.48,.17,i*1.257);
  }
  if(has('windbells')){
    disc(oak,5.34,1.96,11.32,.12,3.92,.12);
    box(oak,4.65,3.92,11.32,1.72,.17,.17);
    disc(gold,4.48,3.6,11.32,.61,.14,.61);
    for(let i=0;i<5;i++){
      const x=3.99+i*.24;
      disc(cream,x,3.25,11.32,.024,.65,.024);
      ball([rose,gold,mint,0x57cbff,0x9655d9][i],x,2.55+.14*Math.cos(i*1.6),11.32,.1,.49,.1);
    }
  }
  if(has('nightbloom'))for(let i=0;i<5;i++){
    const x=-6.75+.68*i,z=5.41+.24*Math.sin(i);
    disc(mint,x,.56,z,.07,1.1,.07);
    for(let n=0;n<6;n++)ball(0x6655cd,x+.27*Math.sin(n*1.047),1.1,z+.27*Math.cos(n*1.047),.16,.3,.17);
    ball(gold,x,1.36,z,.15,.18,.15);
  }
  const duck=has('nest')&&place(root,'duck',3.7,.1,6.3,1.88);
  if(duck){duck.scale.x/=HOME_SCALE;duck.scale.z/=HOME_SCALE;}
  else if(has('nest')){
    disc(0xc57d42,3.7,.24,6.3,1.23,.38,1.23);
    for(let i=0;i<12;i++)ball(0xfdd494,3.7+Math.cos(i*.524),.51,6.3+Math.sin(i*.524),.29,.19,.29);
    ball(gold,3.7,.88,6.3,.73,.74,.7);
    ball(0xff8645,3.7,.92,6.99,.19,.12,.21);
    for(const s of [-1,1]){
      ball(0x31192b,3.7+s*.3,1.15,6.87,.08,.11,.08);
      ball(cream,3.7+s*.67,.91,6.3,.24,.38,.37);
    }
  }
  if(has('moonarch')){
    const arch=root.userData.arch=new T.Group();
    root.add(arch);
    for(const s of [-1,1])walls.push([s*3,10.6,.65,.65,0,5.4]);
    const {box,disc,finish}=studio(T,arch);
    for(const side of [-1,1]){
      disc(mint,side*3,2.72,10.6,.29,5.42,.29);
      for(const y of [.34,4.96,5.67])disc(gold,side*3,y,10.6,.42,.3,.42);
    }
    box(mint,0,5.42,10.6,7.72,.52,.62);
    box(gold,0,5.77,10.6,8.08,.21,.73);
    const prize=chime(T,0xa675ff);
    prize.scale.setScalar(.76);prize.position.set(0,4.53,10.6);arch.add(prize);finish();
  }
  finish();
  return root;
}

export function gates(T) {
  const root=new T.Group();
  for(const {x,z,color} of sites) {
    const gate=new T.Group();
    root.add(gate);
    gate.position.set(x,0,z);
    if(place(gate,'village-gate',0,0,0,[11,8.6,5],x?Math.PI/2:0))continue;
    const {box,ball,disc,finish}=studio(T,gate);
    const axis=x?0:1;
    gate.userData.barriers=[-1,1].map(s=>[axis*s*3.9,(1-axis)*s*3.9,.98,.98,0,8]);
    disc(color,x,.035,z,6,.08,6);
    disc(cream,x,.08,z,5.54,.045,5.54);
    for (const side of [-1,1]) {
      const px=x+axis*side*3.9,pz=z+(1-axis)*side*3.9;
      disc(color,px,4,pz,.47,8,.47);
      for(const y of [.62,6,7.7])disc(gold,px,y,pz,.59,.36,.59);
      ball(gold,px,8.85,pz,.64,.7,.64);
    }
    for (const y of [6.4,8.1]) box(color,x,y,z,11,.6,1,0,axis?0:Math.PI/2);
    ball(rose,x,7.41,z,.95,1.2,.95);
    finish();
    for(const part of gate.children)part.position.set(-x,0,-z);
  }
  return root;
}

export function mushroom(T,color) {
  const root=new T.Group();
  const {ball,disc,finish}=studio(T,root);
  disc(0xedb67c,0,.47,0,.81,.94,.81);
  ball(cream,0,.92,0,2.08,.34,2.08);
  ball(color,0,1.14,0,2.14,.68,2.14);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7;
    ball(0xfff2dc,1.48*Math.cos(a),1.6,1.48*Math.sin(a),.3,.087,.3);
  }
  ball(0xfff2dc,0,1.78,0,.49,.1,.49);
  finish();
  return root;
}

export function sweeper(T,beam,color) {
  const root=new T.Group();
  const {ball,box,disc,finish}=studio(T,root);
  root.position.set(beam.x,.76,beam.z);
  disc(oak,0,.08,0,1,1.64,1);
  disc(gold,0,.86,0,1.18,.32,1.18);
  ball(color,0,1.09,0,.88,.52,.88);
  const n=Math.ceil(beam.length),len=beam.length/n;
  for(let i=0;i<n;i++)box(i%2?cream:color,(i+.5)*len,0,0,len+.01,.8,.89);
  ball(color,beam.length,0,0,.67,.67,.67);
  finish();
  return root;
}

// Scatter clumps in a repeatable pattern. All flowers share a few draw calls.
export function meadow(T,radius,colors,simple=false,exploring=false) {
  const root=new T.Group();
  const {ball,finish}=studio(T,root);
  // Curved drifts with alternating daisies and lavender, and low mossy stones.
  for(let j=0;j<(simple?10:24);j++){
    const a=j*2.39996, patchRadius=38+(j*31%(radius-46));
    const cx=patchRadius*Math.cos(a),cz=patchRadius*Math.sin(a);
    if([...sites,...plots].some(p=>Math.hypot(p.x-cx,p.z-cz)<20))continue;
    for(let n=-4;n<=4;n++){
      const x=cx+Math.cos(a)*n*.84-Math.sin(a)*Math.sin(n);
      const z=cz+Math.sin(a)*n*.84+Math.cos(a)*Math.sin(n);
      const h=.32+.11*Math.cos(n*7+j);
      if(exploring&&nearEntrance(x,z,1))continue;
      if(place(root,n===0||n===1?'small-rock-set':j%2?'lavender-bush':'daisy-patch',x,.035,z,[1.26,h*2.36,1.2],a))continue;
      ball(0x448758,x,.15,z,.54,.23,.43);
      if(n===0||n===1){
        ball(0x827d92,x,h*.28,z,.64,h*1.45,.56);
        ball(0x799d51,x,h*1.43,z,.48,.16,.43);
      }else{
        ball(0x448758,x,h,z,.055,h,.055);
        if(j%2)ball(0xb582ee,x,h*2,z,.16,.31,.15,.23);
        else{
          for(let k=0;k<5;k++)ball(cream,x+.19*Math.cos(k*1.257),h*2,z+.19*Math.sin(k*1.257),.16,.09,.16);
          ball(gold,x,h*2+.06,z,.13,.08,.13);
        }
      }
    }
  }
  for(let i=0;i<(simple?56:120);i++) {
    const a=i*2.39996,r=27+((i*37)%97)/97*(radius-30);
    const x=r*Math.cos(a),z=r*Math.sin(a);
    if(exploring&&nearEntrance(x,z,1))continue;
    if(place(root,i%3?'grass-clump':'daisy-patch',x,.03,z,[1.23,.77,1.15],a))continue;
    for(const side of [-1,1]) ball(0x448758,x+side*.23,.15,z,.12,.39,.13,-side*.65);
    if(i%3===0) {
      for(let j=0;j<5;j++) {
        const b=j*1.257;
        ball(colors[0],x+.25*Math.cos(b),.43+.1*Math.sin(b),z+.19*Math.sin(b),.185,.14,.175);
      }
      ball(gold,x,.51,z,.17,.15,.17);
    }
  }
  batch(T,root);
  finish();
  return root;
}
