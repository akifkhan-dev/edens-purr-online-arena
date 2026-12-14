import {studio} from './island-art.js';
import {regions,racePath} from './island-rules.js';

export const names=['Kitten Grove','Amethyst Hollow','Flutter Meadow','Starlit Pier','Frostpeak','Spindle Circuit'];
export function startPoint(r){
  return r.id===5?racePath[0]:{x:r.x,z:r.z+[10,9,9,10,16][r.id]};
}
export function approach(door){
  const side=door.region===4?-1:1;
  return {x:door.x,z:door.z+side*9,yaw:side===1?0:Math.PI,heading:side===1?Math.PI:0,pitch:.38};
}

// A separate scene keeps the island, homes, pickups and field effects out of the course.
// Retain regional coordinates for the server's race checkpoint tests.
export function makeCourse(T,door,land){
  const r=regions[door.region],scene=new T.Scene();
  const sky=[0x9cdecf,0x7663aa,0xffcf98,0x3b437b,0xb3d0f3,0xe69d86][r.id];
  scene.background=new T.Color(sky);
  scene.fog=new T.Fog(sky,37,93);
  const key=new T.DirectionalLight(0xffefd6,1.03);
  key.position.set(-16,28,14);
  const floor=land(T,r,true);
  scene.add(key,new T.HemisphereLight(0xfffaff,0xb6bde0,1.05),floor);
  const scenery=new T.Group();scenery.position.copy(floor.position);scene.add(scenery);
  const {ball,disc,box,finish}=studio(T,scenery);
  const accent=[0x39bb86,0xc08eff,0xffae31,0x6eddd8,0x65aeee,0xfd7181][r.id];
  disc(0x725688,0,-3.1,0,32,6,32);
  disc(0xffce69,0,-.5,0,32.2,.54,32.2);
  for(let i=0;i<32;i++){
    const a=2*Math.PI*i/32,x=Math.sin(a),z=Math.cos(a);
    const h=3+i%3;
    disc(0x644372,x*29,h/2,z*29,.11,h,.11);
    ball(0xffdf75,x*29,h,z*29,.26,.26,.26);
    box(i%2?0xffedce:accent,x*29+.75*z,h-.68,z*29-.75*x,1.48,1,.11,0,a);
    for(let j=-1;j<=1;j++){
      const radius=44+i%7*3;
      ball(i%2?0xfff6ff:0xebe6ff,x*radius+j*2,-5+i%8*1.65+(j===0?1:0),z*radius,4,2.2,3.3);
    }
  }
  finish();
  return {scene,r,floor,door,returnPose:approach(door)};
}
