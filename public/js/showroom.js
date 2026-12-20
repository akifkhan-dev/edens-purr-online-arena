import {cottage} from './island-art.js';
import {STOREY,sizes,pose,furniture,layoutPlan} from './island-rules.js';
import {HOME_SCALE as scale} from './explore.js';

// Local focus, target height and framing diameter in metres. Only the chosen
// item and its supporting architecture appear in the close-up. Move mode
// keeps the rest of the selected floor visible to judge clearances.
const views={
  deck:[0,0,0,15],tile:[0,0,0,15],walls:[0,0,2.4,16],paper:[0,0,2.4,16],
  roof:[0,0,6,17],window:[0,-2.8,2.7,5.2],loft:[0,0,6,17],balcony:[0,4,5.7,16],
  estate:[0,0,2,43],wing:[9,0,2.1,10],trophies:[-4.54,0,3.6,8],
  fence:[0,0,1.5,42],solarium:[0,0,2,24],lodge:[0,0,3,18],
  butterfly:[11,-5,1,7],pool:[-10,0,1,11],path:[0,9,0,13],pots:[6.24,4.3,1,4.3],
  lamps:[0,7,1.8,8.6],pond:[-6.8,8.6,.26,9.2],swing:[6.8,8.52,2,7.4],
  seeds:[-5.6,-6,.36,6],glass:[6.75,-6.14,2.4,8],stall:[10,5,2,7.6],
  starwell:[-6.5,13.4,1.9,6],windbells:[4.65,11.32,2.4,5.6],nightbloom:[-5.4,5.41,1,5.2],
  nest:[3.7,6.3,1,4],moonarch:[0,10.6,3,11]
};
export function showroom(T,dispose){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.06,180);
  const key=new T.DirectionalLight(0xffedd2,1.02);key.position.set(6,14,11);
  scene.add(key,new T.HemisphereLight(0xfff7f0,0xb89dbc,.94));
  scene.background=new T.Color(0x97cdb0);
  const grass=new T.Mesh(new T.PlaneGeometry(250,250),new T.MeshStandardMaterial({color:0x466a43}));
  grass.rotation.x=-Math.PI/2;grass.position.y=-.02;scene.add(grass);
  let model,prev,focus,frame;
  function reset(){
    if(model){scene.remove(model);dispose(model);}
    model=prev=focus=null;
  }
  function render(renderer,home,explore,time){
    const {id,editing,inside}=explore.selection;
    const token=[id,editing,inside].join();
    if(prev!==home||token!==focus){
      reset();prev=home;focus=token;
      const state=home.userData.design;
      const active=state.owned.filter(k=>!state.hidden.includes(k));
      const roof=['roof','lagoon','plum'].includes(id);
      const furnitureItem=Object.hasOwn(furniture,id);
      let [x,z,y,size]=views[roof?'roof':id]||[0,1,3,36];
      let yaw=.17,elev=.51,level=0;
      const keep=new Set([id]);
      if(furnitureItem){
        const [u,v,angle,f]=pose(state,id);
        level=f;keep.add('deck');keep.add('tile');
        if(f)keep.add('loft');
        const wall=id==='tv'||id==='frame';
        x=(u-(wall?1.12*Math.sin(angle):0))/scale;
        z=(v-(wall?1.12*Math.cos(angle):0))/scale;
        y=f*STOREY+(wall?4.8:id==='tank'?1.88:sizes[id][1]/2+.14);
        yaw=angle+.18;elev=wall?.18:id==='mat'?1.24:.51;
        size=Math.max(...sizes[id])*1.17;
        if(editing){
          const expanded=!f&&active.includes('estate');
          x=0;z=expanded?1.5:0;y=f*STOREY+.5;size=expanded?30:25;yaw=0;elev=1.37;
        }
      }else{
        if(['deck','tile','path','estate','pond','seeds'].includes(id))elev=1.02;
        if(id==='trophies'){yaw=1.54;elev=.21;keep.delete('walls');}
        if(['paper','walls','window','balcony','loft','lodge','solarium','fence','tile','trophies'].includes(id)||roof)keep.add('deck');
        if(['paper','window','lodge','fence','solarium'].includes(id)||roof)keep.add('walls');
        if(['window','paper'].includes(id)){elev=.12;yaw=.08;}
        if(['wing','stall','lodge','solarium'].includes(id))elev=.22;
        if(id==='loft'){yaw=.66;elev=.86;y=4.3;}
        if(id==='balcony')keep.add('loft');
        if(id==='fence'||id==='solarium'){
          keep.add('roof');keep.add('loft');
          y=active.includes('loft')?5:3;
          elev=.42;
          for(const key of ['solarium','wing','pool','stall','glass','butterfly','estate'])keep.add(key);
          size=id==='fence'||active.includes('fence')?38:active.includes('wing')||active.includes('pool')?35:24;
          keep.add('fence');
        }
        if(roof){
          keep.add('roof');keep.add('loft');
          y=9;if(active.includes('loft'))y+=STOREY;
        }
      }
      if(!furnitureItem)size*=1.55;
      const owned=id&&!editing?active.filter(k=>keep.has(k)):active;
      const sample={...state,owned,hidden:[],layout:layoutPlan(state)};
      if(id&&!editing){sample.story=null;if(id!=='glass'&&id!=='trophies')sample.haven=null;}
      model=cottage(T,sample);scene.add(model);
      model.userData.shell.visible=!inside;
      model.userData.upper.visible=level===1||!inside||id==='loft'||id==='balcony';
      if(furnitureItem&&level&&!editing){
        // The front railing would sit between the lens and low furniture.
        const upper=model.userData.upper;
        for(const o of upper.children)if(o.isInstancedMesh||o.name==='Loft railing')o.visible=false;
        if(model.name!=='Orchard Cottage'){
        const floor=new T.Mesh(new T.BoxGeometry(10.4,.21,6.6),new T.MeshStandardMaterial({color:0xad6940}));
        floor.position.y=STOREY;upper.add(floor);}
      }
      if(editing&&level)for(const k of Object.keys(furniture))if(model.userData[k]&&!pose(state,k)[3])model.userData[k].visible=false;
      frame={x:x*scale,y,z:z*scale-7,size,yaw,elev};
    }
    const {x,y,z,size,yaw,elev}=frame;
    const w=innerWidth,h=innerHeight,wide=w>h,box=document.getElementById('builder').getBoundingClientRect();
    const width=wide?Math.max(100,box.left):w,height=wide?h:Math.max(90,box.top);
    const distance=size*.57*h/(Math.min(width,height)*Math.tan(Math.PI/9));
    // Offset the lens instead of rotating away from the item to make space for the shop.
    camera.setViewOffset(w,h,(w-width)/2,(h-height)/2,w,h);
    camera.position.set(x+Math.sin(yaw)*Math.cos(elev)*distance,y+Math.sin(elev)*distance,z+Math.cos(yaw)*Math.cos(elev)*distance);
    camera.lookAt(x,y,z);model.userData.live?.(time);
    renderer.render(scene,camera);
  }
  return {render,reset};
}
