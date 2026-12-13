import {sites} from './explore.js';

// Build each prop in local coordinates. Repeated shapes share an instanced draw.
function studio(T,root) {
  const batches=new Map();
  function shape(type,color,x,y,z,w,h,d,tilt=0,yaw=0) {
    const key=type+color;
    if(!batches.has(key)) batches.set(key,{type,color,poses:[]});
    const pose=new T.Object3D();
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    pose.rotation.set(0,yaw,tilt);
    pose.updateMatrix();
    batches.get(key).poses.push(pose.matrix);
  }
  function finish() {
    for (const {type,color,poses} of batches.values()) {
      const geo=type==='box'?new T.BoxGeometry():type==='ball'?new T.SphereGeometry(1,16,10):
        type==='ring'?new T.TorusGeometry(1,.105,8,32):new T.CylinderGeometry(1,1,1,24);
      const mat=new T.MeshStandardMaterial({color:new T.Color(color).multiplyScalar(.61),roughness:.85});
      const mesh=new T.InstancedMesh(geo,mat,poses.length);
      poses.forEach((m,i)=>mesh.setMatrixAt(i,m));
      mesh.frustumCulled=false;
      root.add(mesh);
    }
  }
  return {box:shape.bind(null,'box'),ball:shape.bind(null,'ball'),disc:shape.bind(null,'disc'),ring:shape.bind(null,'ring'),finish};
}
const cream=0xffdea6, oak=0x874433, rose=0xb82950, mint=0x187969, gold=0xffab35;

export function cottage(T,state) {
  const root=new T.Group();
  root.position.z=-7;
  const {box,ball,disc,ring,finish}=studio(T,root);
  const has=id=>state.owned.includes(id)&&!state.hidden.includes(id);
  disc(0x46794c,0,.012,0,10,.03,8);
  disc(0x65b574,0,.032,0,9.7,.025,7.75);
  if(has('deck')) {
    for(let i=-5;i<=5;i++) box(i%2?0xcc8554:0xe39d68,i,.075,0,.985,.12,7);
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
      for(let i=0;i<9;i++) {
        const y=.42+i*.52;
        box(cream,0,y,-3.15,10.4,.51,.37);
        for(const x of [-5,5])box(cream,x,y,0,.37,.51,6.4);
      }
      for(const x of [-5,5]) for(const z of [-3.2,3.2])box(oak,x,2.54,z,.45,4.94,.44);
      box(oak,0,4.85,3.2,10.5,.4,.44);
    }
    if(has('roof')) {
      for (const side of [-1,1]) {
        for(let i=0;i<9;i++) {
          const x=(i+.5)*.66, y=7.39-x*.45;
          box(i%2?rose:0xd84462,x*side,y,0,.84,.32,8.1,-side*.42);
          box(cream,x*side,y-.12,4.09,.8,.34,.22,-side*.42);
          box(cream,side*i*.54,4.97+(2.22-i*.24)/2,3.18,.58,2.22-i*.24,.22);
        }
        // Little cat ears on the eaves.
        const ear=new T.Mesh(new T.ConeGeometry(1,1.96,4),new T.MeshStandardMaterial({color:0xb5284c}));
        ear.position.set(side*3.7,6.55,2.8);
        ear.rotation.z=-side*.16;
        ear.scale.z=.55;
        shell.add(ear);
      }
      ring(oak,0,5.95,3.45,.72,.72,.72);
      disc(gold,0,7.46,0,.28,.27,.28);
      ball(mint,0,5.95,3.43,.65,.65,.09);
    }
    if(has('window')) {
      ball(0x43a8da,0,2.66,-2.91,1.43,1.43,.12);
      ring(oak,0,2.66,-2.8,1.44,1.44,1.44);
      for(let i=0;i<3;i++) box(cream,0,2.66,-2.69,.1,2.77,.09,i*Math.PI/3);
      ball(gold,0,2.66,-2.58,.32,.32,.14);
    }
    finish();
  }
  if(has('bed')) {
    disc(rose,-2.95,.34,-.9,1.6,.44,1.45);
    ball(0xff8399,-2.95,.6,-.9,1.59,.42,1.44);
    ball(cream,-2.95,.9,-1.58,1.1,.32,.55);
  }
  if(has('pole')) {
    disc(oak,3.4,.25,-1.44,1.05,.37,1.05);
    disc(0xc89558,3.4,1.65,-1.44,.38,2.85,.38);
    for(let i=0;i<13;i++) disc(cream,3.4,.48+i*.2,-1.44,.4,.07,.4);
    disc(mint,3.4,3,-1.44,1.14,.32,1.14);
    disc(oak,3.4,2.41,-.51,.035,1,.035);
    ball(rose,3.4,1.82,-.51,.27,.27,.27);
  }
  if(has('bowls')) for(const x of [2.4,3.82]) {
    disc(mint,x,.4,1.64,.6,.52,.6);
    disc(cream,x,.68,1.64,.65,.12,.65);
    disc(x<3?0x58c2ff:oak,x,.75,1.64,.52,.06,.52);
  }
  if(has('mat')) {
    for(let i=0;i<7;i++)disc(rose,Math.cos(i*.898)*1.12,.145,1+Math.sin(i*.898)*1.12,.73,.04,.73);
    disc(gold,0,.17,1,.85,.045,.85);
  }
  if(has('path')) for(let i=0;i<7;i++)disc(cream,.35*Math.sin(i*3),.043,4.4+i*1.55,1.26,.095,.67);
  for(const side of [-1,1]) {
    if(has('pots')) {
      const x=side*5.4;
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
      for(let i=0;i<9;i++)box(cream,8*side,.97,i*1.25-5,.32,1.92,.83);
      for(const y of [.46,1.35])box(oak,side*8,y,0,.36,.25,11);
    }
    if(has('lamps')) {
      disc(oak,side*2.5,1.4,7,.14,2.8,.14);
      ball(gold,side*2.5,3,7,.53,.73,.53);
      disc(rose,side*2.5,3.66,7,.47,.2,.47);
    }
  }
  finish();
  return root;
}

export function gates(T) {
  const root=new T.Group();
  const {box,ball,disc,finish}=studio(T,root);
  for(const {x,z,color} of sites) {
    const axis=x?0:1;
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
  }
  finish();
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
export function meadow(T,radius,colors) {
  const root=new T.Group();
  const {ball,finish}=studio(T,root);
  for(let i=0;i<120;i++) {
    const a=i*2.39996,r=27+((i*37)%97)/97*(radius-30);
    const x=r*Math.cos(a),z=r*Math.sin(a);
    for(const side of [-1,1]) ball(0x448758,x+side*.23,.15,z,.12,.39,.13,-side*.65);
    if(i%3===0) {
      for(let j=0;j<5;j++) {
        const b=j*1.257;
        ball(colors[0],x+.25*Math.cos(b),.43+.1*Math.sin(b),z+.19*Math.sin(b),.185,.14,.175);
      }
      ball(gold,x,.51,z,.17,.15,.17);
    }
  }
  finish();
  return root;
}
