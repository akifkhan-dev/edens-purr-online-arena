import {place} from './world-models.js';

// Deterministic server-clock slots. Offsets span 150 seconds, so consecutive
// starts are always 600–900 seconds apart, even across a reconnect.
export function flightStart(slot){
  return slot*750+((slot*73+Math.floor(slot/5)*53)%151+151)%151;
}
export function flightAge(ms){
  const now=ms/1000,slot=Math.floor(now/750);
  const start=flightStart(slot);
  return now-(now>=start?start:flightStart(slot-1));
}

// The Grab3D scans have folded wings. A cambered fan of overlapping primary
// and secondary feathers extends from each shoulder when the bird takes off.
function wing(T,id,side){
  const positions=[],indices=[],colors=[];
  const shades=id==='bird'?[0x654834,0x745c49,0x493935]:id==='crow'?[0x171727,0x222338,0x10101c]:[0x513826,0x402f26,0x261e1e];
  const span=id==='eagle'?1.45:1.12;
  for(let i=0;i<16;i++){
    const f=i/15,base=positions.length/3;
    const length=span*(.22+.78*Math.sin(1.79*f));
    const z=-.49+.7*f,shade=new T.Color(shades[i%3]);
    for(let j=0;j<=7;j++){
      const u=j/7,w=(.021+.11*Math.sin(Math.PI*u))*(1-.77*u*u);
      for(const k of [-1,0,1]){
        positions.push(side*(length*u-w*k*z),.13*Math.sin(Math.PI*u)-.12*u*u+.014*(1-Math.abs(k))+.001*i,
          z*u+w*k-.11*u*u);
        const brightness=(1-.48*u)*(k===0?1.17:.9);
        colors.push(shade.r*brightness,shade.g*brightness,shade.b*brightness);
      }
      if(j)for(let k=0;k<2;k++){
        const a=base+(j-1)*3+k;
        indices.push(a,a+1,a+3,a+1,a+4,a+3);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
}

function flyer(T,parent,id,height){
  const root=new T.Group(),torso=new T.Group();
  root.add(torso);parent.add(root);
  root.name=id==='bird'?'European robin':id==='crow'?'Crow':'Bald eagle';
  root.scale.setScalar(height);
  const model=place(torso,id,0,-.52,0,1);
  if(!model){root.visible=false;return {root,pose(){root.visible=false;}};}
  const h=model.userData.dim[1];
  const flight={value:0};
  for(const part of model.children){
    const mat=part.material=part.material.clone();
    mat.userData.worldShared=false;
    mat.customProgramCacheKey=()=>'bird-flight-'+id;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.fly=flight;
      shader.vertexShader='uniform float fly;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        vec3 transformed=position;
        float h=${h.toFixed(7)};
        float y=position.y/h;
        float tuck=fly*(1.-smoothstep(.04,.35,y));
        transformed.y+=tuck*h*(.36-y);
        transformed.z-=tuck*h*.13;
        transformed.x*=1.-tuck*.42;
      `);
    };
  }
  const wings=[-1,1].map(side=>{
    const mesh=wing(T,id,side);mesh.position.set(.127*side,.105,.09);root.add(mesh);return mesh;
  });
  function pose(amount,beat){
    flight.value=amount;
    torso.rotation.x=amount*(id==='bird'?.48:.85);
    wings.forEach((mesh,j)=>{
      mesh.visible=amount>.015;
      mesh.scale.x=amount;
      mesh.rotation.z=(j?1:-1)*(.12+.72*beat);
    });
  }
  return {root,pose};
}

export function meadowBirds({T,world,cat,explore,camera}){
  const robins=Array.from({length:4},(_,i)=>({
    ...flyer(T,world,'bird',.76),x:5+i*1.36,z:26+i%2,age:0,ready:true
  }));
  const visitors=['crow','crow','crow','eagle','eagle'].map(id=>flyer(T,world,id,id==='crow'?1.74:2.68));
  let origin;
  const view=new T.Vector3();
  return (t,dt)=>{
    const pos=cat.position;
    for(const [i,b] of robins.entries()){
      const d=Math.hypot(pos.x-b.x,pos.z-b.z);
      if(d>6)b.ready=true;
      if(!b.age&&b.ready&&d<5){b.age=.001;b.ready=false;}
      if(b.age)b.age=b.age+dt>=9?0:b.age+dt;
      const u=b.age*Math.PI*2/9,amount=Math.min(1,b.age*3,(9-b.age)*3);
      b.root.position.set(b.x+9*Math.sin(u),.41+5.3*(1-Math.cos(u)),b.z+6*(1-Math.cos(u)));
      b.root.rotation.y=b.age?Math.atan2(9*Math.cos(u),6*Math.sin(u)):i*1.94+.24*Math.sin(t*2+i);
      b.pose(amount,Math.sin(t*24+i));
    }
    const age=flightAge(explore.serverTime);
    if(age>44)origin=null;
    else if(!origin){
      camera.getWorldDirection(view);view.y=0;view.normalize();
      origin={x:pos.x,z:pos.z,dx:view.x,dz:view.z};
    }
    visitors.forEach(({root,pose},i)=>{
      const eagle=i>2,elapsed=age-(eagle?14:0)-i*.62;
      root.visible=!!origin&&elapsed>=0&&elapsed<26;
      if(!root.visible)return;
      const {x,z,dx,dz}=origin,sign=eagle?-1:1;
      const u=elapsed/26,s=sign*(u-.5)*148,l=22+Math.sin(u*6.28)*9+i*1.5;
      root.position.set(x+dx*l-dz*s,11+i*1.37+1.3*Math.sin(9*u+i)+.18*Math.sin(5*t),z+dz*l+dx*s);
      root.rotation.y=Math.atan2(-dz*sign,dx*sign)-.36*sign*Math.cos(6.28*u);
      root.rotation.z=.18*Math.cos(u*6.28+i);
      const strength=eagle?.045+.52*Math.max(0,Math.cos(t*1.46+i))**4:.76;
      pose(1,Math.sin(t*(eagle?4.5:10)+i)*strength);
    });
  };
}
