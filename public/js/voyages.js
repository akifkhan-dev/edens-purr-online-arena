import {tokenModel} from './world-models.js';
import {place} from './world-models.js';
import {kitten} from './creatures.js';
import {farShore} from './highlands.js';
import {studio} from './island-art.js';
import {dist} from './island-rules.js';

// Save order is permanent. These clues never become fast travel until discovered.
export const voyages=[
  ['Pirate Paw Island',83,65,'Look for a bottle on the Moonlight Lake pier.','A salt-stained chart','Unroll','Follow the chart to the wreck and the buried cache.',0x88dbff],
  ['Cloud Kingdom',0,104,'A striped balloon waits south of the snowy peaks.','A basket tied with gold','Lift off','Ride the balloon between three floating gardens.',0xaac3ff],
  ['Whisker Atlantis',67,-52,'A shell sings in the pond west of the sunflowers.','A shell full of air','Dive','Your air bubble lasts forever. Recover three singing pearls.',0x157fa2],
  ['Haunted Cat Mansion',-83,-63,'Follow the wooded path north to a violet door.','Someone is purring inside','Knock','Meet the house spirits. One knows a hidden way.',0x372951],
  ['Candyland',0,-96,'A peppermint glows just inside the crystal arch.','A peppermint key','Taste','Bounce on marshmallows and find three wrapped sweets.',0xffc8e4]
].map(([name,x,z,clue,object,action,hint,sky],index)=>({name,x,z,clue,object,action,hint,sky,index}));

const cream=0xfff0c6,gold=0xffbc31,oak=0x823f29,pink=0xff467b,mint=0x56edce,ink=0x312139;
const at=(x,z)=>({x,z});
function part(T,parent,x,y,z,draw){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);
  const kit=studio(T,g);draw(kit,g);kit.finish();return g;
}
function balloon({ball,disc,box}){
  box(oak,0,.7,0,3,1.4,2.6);
  for(const y of [.15,1.25])box(gold,0,y,0,3.14,.18,2.74);
  for(const x of [-1.28,1.28])for(const z of [-1,1])disc(oak,x,3,z,.06,4,.06);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    ball(i%2?cream:pink,Math.sin(a)*2.4,8,Math.cos(a)*2.4,1.55,4.5,1.55);
  }
  disc(gold,0,4,0,1.6,.5,1.6);ball(gold,0,12,0,1.75,.82,1.75);
}
function door({box,ball,disc}){
  box(ink,0,2,0,3.6,4,.6);ball(ink,0,4,0,1.8,1.65,.32);
  for(const x of [-1.9,1.9])disc(0xa772ff,x,2.4,0,.22,4.8,.22);
  ball(gold,1,1.9,.4,.23,.23,.23);
  for(let i=-1;i<=1;i++)ball(mint,i*.47,4.25-.2*Math.abs(i),.4,.19,.22,.14);
  ball(mint,0,3.58,.4,.46,.38,.14);
}
function shell({ball}){
  for(let i=-3;i<=3;i++)ball(0xffa7bb,i*.39,1.1-.06*i*i,0,.53,1.23,.39,-i*.21);
  ball(cream,0,.68,.72,.67,.67,.67);
}
function pop({disc,ball}){
  disc(cream,0,1.6,0,.16,3.2,.16);
  ball(pink,0,3,0,1.55,1.55,.46);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    ball(cream,.8*Math.cos(a),3+.8*Math.sin(a),.27,.73,.27,.18,a+.28);
  }
}
export function buildMarkers(T,world){
  return voyages.map(v=>part(T,world,v.x,.19,v.z,(k,g)=>{
    k.disc(gold,0,0,0,2,.08,2);k.disc(ink,0,.05,0,1.8,.08,1.8);
    if(v.index===1&&place(g,'hot-air-balloon',0,.08,0,9.5))return;
    if(v.index===3&&place(g,'cemetery-gate',0,.08,0,5.4))return;
    if(v.index===4&&place(g,'wrapped-candy',0,.8,0,[3,3,3]))return;
    [({disc,ball})=>{
      ball(mint,0,1,0,.89,1,.89);disc(mint,0,2,0,.39,1,.39);
      disc(oak,0,2.55,0,.33,.34,.33);disc(cream,0,1,0,.95,.74,.95);
    },balloon,shell,door,pop][v.index](k);
  }));
}
function chest({box}){
  box(oak,0,.74,0,3,1.4,1.8);box(gold,0,1.46,0,3.13,.24,1.95);
  for(const x of [-1,1])box(gold,x,.8,0,.23,1.6,1.92);
  box(cream,0,1,1,.52,.55,.12);
}
function sweet({ball,box},color){
  ball(color,0,0,0,.85,.83,.75);
  for(const s of [-1,1])box(cream,s*1.09,0,0,.74,.74,.7,Math.PI/4);
  ball(cream,-.28,.34,.56,.16,.16,.16);
}
export function buildVoyage(T,v,progress,advance,cat,show,announce){
  const id=v.index,scene=new T.Scene(),floor=new T.Group(),pos=cat.position;
  scene.add(floor);floor.userData.blocks=[];
  scene.background=new T.Color(v.sky);scene.fog=new T.Fog(v.sky,22,75);
  const key=new T.DirectionalLight(0xfff2dd,1.18);key.position.set(-12,28,12);
  scene.add(key,new T.HemisphereLight(0xfffaff,0xc6bcff,1.18));
  const k=studio(T,floor),{ball,disc,box}=k;
  const spawn=at(0,17),r={...at(0,0),name:v.name,id:id+6,hint:v.hint};
  const item=(x,y,z,draw)=>part(T,floor,x,y,z,draw);
  const step=()=>progress()-1;
  const close=(p,d=3.3)=>dist(pos,p)<d;
  const bound=(center,radius)=>{
    const d=dist(pos,center);
    if(d>radius){pos.x=center.x+(pos.x-center.x)*radius/d;pos.z=center.z+(pos.z-center.z)*radius/d;}
  };
  let move=()=>{},prompt=()=>{};
  const complete=()=>show('Discovery complete · 150 pts earned');
  const task=(p,clue,label,fn=advance)=>show(clue,close(p)?label:'',fn);
  if(id===0){
    disc(0x28c7cd,0,-.5,0,69,.45,69);
    for(let i=0;i<3;i++)disc([0x9bece2,cream,0xf4cb75][i],0,-.19+i*.08,0,33-i*2,.14,33-i*2);
    place(floor,'cute-parrot',-8,0,-7,3.46,.4);
    place(floor,'ships-bell',-6,.1,-6,2.86);
    place(floor,'treasure-pile',12,.06,5.5,1.12);
    place(floor,'ship-anchor',13,0,-12,2.8);
    place(floor,'pirate-sloop',-28,-1,-24,18,1);
    for(let i=1;i<9;i++){
      const x=Math.sin(i*2.4)*24,z=Math.cos(i*2.4)*24;
      if(place(floor,'palm-tree',x,0,z,9+i%5,i))continue;
      disc(oak,x,3,z,.44,6,.44);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        ball(0x28ae65,x+Math.cos(a)*1.7,6,z+Math.sin(a)*1.7,2.6,.45,.83,0,-a);
      }
      for(let n=0;n<3;n++)ball(oak,x+.5*n,5.65,z+.34,.42,.52,.43);
    }
    for(const [x,z,tilt] of [[-13,-9,-.2],[17,-19,.42]]){
      if(place(floor,'shipwreck',x,.02,z,[15,10,9],tilt))continue;
      const hull=item(x,0,z,({box,disc,ball})=>{
        for(let j=0;j<5;j++)box(j%2?oak:0xb26c40,0,j*.62,0,8+j,.59,4+j*.49);
        disc(oak,0,6,0,.27,12,.27);box(cream,0,8,0,7,5,.2);
        box(ink,1.8,11.8,0,3.6,2,.16);ball(cream,1.8,11.8,.12,.61,.61,.1);
        for(const x of [-4,-2,2,4])ball(ink,x,2,3,.54,.54,.19);
      });hull.rotation.z=tilt;
    }
    const chart=place(floor,'treasure-map',-3,.14,10,[5,1,4])||item(-3,.47,10,({box})=>{
      box(cream,0,0,0,5,.22,3);
      for(const x of [-2.4,2.4])box(0xe29e4d,x,.15,0,.4,.43,3.2);
      for(const s of [-1,1])box(pink,0,.15,0,2,.1,.32,0,s*.76);
    });
    item(-12,.48,-4,({box})=>box(cream,0,0,0,2,.39,1.5));
    for(const s of [-1,1])box(0xba3a39,13,.1,4,4,.08,.62,0,s*.78);
    const treasure=place(floor,'treasure-chest',13,0,4,2.5)||item(13,0,4,chest);
    move=()=>{chart.visible=step()===0;treasure.visible=step()===3;};
    prompt=()=>{
      if(!step())task(chart.position,'A chart in the sand','Read map');
      else if(step()===1)task(at(-12,-4),'Chart I · Search the western wreck','Read scrap');
      else if(step()===2)task(at(13,4),'Chart II · Red X southeast of the wreck','Dig');
      else complete();
    };
  }else if(id===1){
    for(let j=0;j<8;j++){
      const a=(j+.5)*Math.PI/4;
      place(floor,['sky-island-cottage','sky-island-waterfall','sky-island-windmill','sky-island-garden'][j%4],
        43*Math.sin(a),-8+3*Math.sin(j*7),43*Math.cos(a),[15,17,15],Math.PI+a);
      place(floor,'clouds',51*Math.cos(a),-4+Math.sin(j)*3,51*Math.sin(a),[15,8,15]);
    }
    const gardens=[spawn,at(-14,0),at(8,-14)];
    const stars=gardens.map(({x,z},i)=>{
      disc(0x9682c2,x,-2,z,8,3.7,8);disc(0x83daab,x,-.07,z,8.3,.18,8.3);
      for(let j=0;j<12;j++)ball(cream,x+7.5*Math.sin(j*.524),-1.35,z+7.5*Math.cos(j*.524),2,1.65,2);
      for(let j=-2;j<=2;j++)ball(0xf19acc,x+j*1.4,.35,z-6,.96,.84,.98);
      return tokenModel(T,floor,'star-pickup',x,2,z-3,2.66,0xffba35)||item(x,2,z-3,({box})=>{
        for(let n=0;n<3;n++)box(gold,0,0,0,2.3,2.3,.5,n*Math.PI/3);
      });
    });
    for(let i=0;i<60;i++)ball(0xfffaff,41*Math.sin(i),-8+i%15,41*Math.cos(i),6,3,7);
    const ride=place(floor,'hot-air-balloon',4,0,17,12)||item(4,0,17,balloon);
    let island=0,flight=0;
    move=(t,dt)=>{
      stars.forEach((s,i)=>{s.visible=i>=step();s.rotation.y=t;s.position.y=2+.32*Math.sin(t*2);});
      const a=gardens[island],b=gardens[(island+1)%3];
      if(flight){
        flight=Math.min(1,flight+dt*.32);
        const f=flight*flight*(3-2*flight);
        pos.set(a.x+4+(b.x-a.x)*f,1+7*Math.sin(flight*Math.PI),a.z+(b.z-a.z)*f);
        cat.velocity.set(0,0,0);ride.position.set(pos.x,pos.y-1,pos.z);
        if(flight===1){flight=0;island=(island+1)%3;pos.set(b.x+2,0,b.z);}
      }else{
        bound(a,7.75);ride.position.set(a.x+4,.15+.13*Math.sin(t*2),a.z);
      }
    };
    prompt=()=>{
      if(flight)return show('Sailing through the clouds');
      if(close(ride.position,2.9))return show('Next floating garden','Fly',()=>{flight=.001;});
      if(step()===island)task(stars[island].position,'Sun spark '+(island+1)+'/3','Gather');
      else show(step()===3?'All sparks found · Ride again':'Board the striped balloon');
    };
  }else if(id===2){
    disc(0x59b8bf,0,-.27,0,53,.55,53);
    place(floor,'sunken-ship-bow',-16,0,-12,9,.3);
    place(floor,'sea-rock-arch',13,0,-15,8,-.6);
    for(let i=0;i<28;i++){
      const x=23*Math.sin(i*2.4),z=23*Math.cos(i*2.4);
      if(z>0&&Math.abs(x)<6)continue;
      if(place(floor,['coral-reef-cluster','kelp-forest-cluster','sunken-ruin-column'][i%3],x,.07,z,[5,4+i%5,5],i))continue;
      for(let j=-2;j<=2;j++)ball(i%2?0xf78098:0x25ddaf,x+j*.7,1.3,z,.35,1.6+i%3,.43,-j*.29);
      if(i%4===0)continue;
      disc(0x91ecea,x*.76,4,z*.76,.81,8,.81);
      for(const y of [.42,8])box(cream,x*.76,y,z*.76,2.4,.76,2.4);
    }
    const fish=Array.from({length:11},(_,i)=>item(0,0,0,({ball,box},body)=>{
      if(tokenModel(T,body,'low-poly-clownfish',0,0,0,2.66,i%2?gold:pink))return;
      ball(i%2?gold:pink,0,0,0,1.23,.75,.48);const tail=body.userData.fin=new T.Group(),f=studio(T,tail);
      body.add(tail);tail.position.x=-.91;
      for(const s of [-1,1]){
        f.ball(cream,-.4,.27*s,0,.56,.24,.13,-s*.6);
        ball(cream,.1,-.09,s*.44,.32,.16,.09,.2);
      }
      f.finish();
      for(const s of [-1,1])ball(ink,.62,.14,s*.4,.14,.14,.12);
    }));
    const bubble=new T.Mesh(new T.SphereGeometry(2.65,32,22),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying float rim;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          rim=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`varying float rim;
        void main(){
          gl_FragColor=vec4(mix(vec3(.35,.96,1.),vec3(.96,.92,1.),rim),.08+.92*rim*rim);
        }`
    }));
    scene.add(bubble);
    const glint=item(0,0,0,({ball})=>{
      ball(0xeeffff,-1.36,1.64,1.55,.56,.17,.14,.65);
      ball(0xeeffff,-1.94,1.05,1.52,.14,.14,.12);
    });
    const pearls=[[0,8],[-11,-3],[9,-11]].map(([x,z])=>{
      place(floor,'seashell',x,0,z,[3,1.9,3])||item(x,0,z,shell);
      return tokenModel(T,floor,'power-up-orb',x,2,z,1.6,0xffecad)||item(x,2,z,({ball})=>ball(gold,0,0,0,.83,.83,.83));
    });
    move=t=>{
      bubble.position.copy(pos);bubble.position.y+=1.75;glint.position.copy(bubble.position);
      fish.forEach((f,i)=>{
        const a=i*2.4+t*.27;
        f.position.set(Math.sin(a)*(9+i),5+i%6+Math.cos(3*a),Math.cos(a)*(9+i));f.rotation.y=a;if(f.userData.fin)f.userData.fin.rotation.y=.7*Math.sin(t*8+i);else f.rotation.y+=.16*Math.sin(t*8+i);
      });
      pearls.forEach((p,i)=>{p.visible=i>=step();p.position.y=2.5+.29*Math.sin(t*2+i);});
    };
    prompt=()=>step()===3?complete():task(pearls[step()].position,
      ['First song · Southern shell','Second song · West columns','Last song · Northeast reef'][step()],'Take pearl');
  }else if(id===3){
    box(ink,0,-.27,0,43,.54,53);
    for(let x=-10;x<=10;x++)for(let z=-12;z<=12;z++)
      if((x+z)%2===0)box(0x765987,x*2,.015,z*2,1.98,.03,1.98);
    box(0xb33359,0,.045,5,6,.05,32);
    for(const x of [-21,21])box(0x523265,x,6,0,.7,12,52);
    box(0x523265,0,6,-26,43,12,.7);
    for(let i=-2;i<=2;i++){
      box(0x967bee,i*8,6,-25.5,4,7,.25);box(ink,i*8,6,-25,.28,7,.25);
      box(ink,i*8,6,-25,4,.25,.28);
    }
    for(const s of [-1,1]){
      box(0x593573,s*12,4,-6,17,8,1);
      for(let i=1;i<4;i++){
        box(gold,s*i*5,5,-5.36,3,3.7,.35);
        box(ink,s*i*5,5,-5.1,2.6,3.35,.24);
        ball(mint,s*i*5,5,-4.92,.85,.85,.16);
      }
    }
    for(const s of [-1,1]){
      place(floor,'pumpkin-lantern',s*4,.08,-4,1.8);
      place(floor,'garden-lantern',s*16,.08,-21,5.7);
      place(floor,'dead-tree',s*17,.08,15,9.8,s);
    }
    place(floor,'upright-piano',-12,.11,-21,5.7,.45);
    place(floor,'haunted-dollhouse',12,.08,-20,7,-.45);
    const shelf=place(floor,'bookshelf',0,0,-6,[7.3,9,2.45])||item(0,0,-6,({box})=>{
      box(oak,0,4,0,7,8,1);
      for(let j=0;j<4;j++)for(let i=-4;i<=4;i++)
        box([gold,ink,pink,mint][(i+j+4)%4],i*.71,1+j*1.85,.57,.61,1.45,.35);
    });
    const chairs=[-1,1].map(s=>place(floor,'chesterfield-sofa',s*9,0,6,2.45)||item(s*9,0,6,({box})=>{
      box(0xbf477e,0,1,0,3,.62,2.5);box(0xbf477e,0,2,-1,3,3,.6);
      for(const x of [-1,1])for(const z of [-1,1])box(oak,x,.53,z,.31,1,.31);
    }));
    shelf.userData.mobile=true;
    for(const chair of chairs)chair.userData.mobile=true;
    floor.userData.barriers=[[0,-26,43,.7,0,12]];
    for(const s of [-1,1])floor.userData.barriers.push([s*21,0,.7,52,0,12],[s*12,-6,17,1,0,8]);
    const spirits=[[0,10],[-13,0],[0,-18]].map(([x,z],i)=>{
      const pet=kitten(T,[0x95daff,0xcab4ff,0xb6fee9][i],{eye:0x6efbe6});
      pet.position.set(x,1.2,z);floor.add(pet);
      pet.traverse(m=>{
        if(!m.geometry?.userData.sharedCoon)return;
        m.material.transparent=true;m.material.opacity=.8;
        m.material.emissive.setHex(0x23778f);m.material.emissiveIntensity=.45;
      });
      return pet;
    });
    let opening=0;
    move=(t,dt)=>{
      spirits.forEach((g,i)=>{g.position.y=1.15+.41*Math.sin(2*t+i);g.rotation.y=Math.atan2(pos.x-g.position.x,pos.z-g.position.z);});
      chairs.forEach((g,i)=>{g.position.z=6+4*Math.sin(t+i);g.rotation.y=.6*Math.sin(t+i);});
      if(step()>=2)opening=Math.min(1,opening+dt*1.35);
      shelf.position.x=8*opening;
      pos.x=Math.max(-19,Math.min(19,pos.x));pos.z=Math.max(-24,Math.min(24,pos.z));
      if(opening<1)pos.z=Math.max(-4.6,pos.z);
      else if(Math.abs(pos.z+6)<1.4&&Math.abs(pos.x)>2.7)pos.z=pos.z>=-6?-4.6:-7.4;
    };
    prompt=()=>step()===3?complete():task(spirits[step()].position,
      ['Pip · Will you help us?','Find Boo by the west wall','Follow the passage to Mist'][step()],'Talk',()=>{
        if(advance()&&step()<3)announce(step()===1?'Pip · Boo lost her friend!':'Boo · I moved the bookcase. Hurry!');
      });
  }else{
    disc(0xffc197,0,-.28,0,36,.56,36);
    for(const s of [-1,1])for(let i=-16;i<=16;i++){
      const x=10*s+2*Math.sin(i*.44);
      disc(0xe68f64,x,.04,i*2,3.7,.06,2.6);
      disc(0x813926,x,.09,i*2,3.22,.06,2.18);
    }
    place(floor,'ice-cream-parlor',-14,0,-21,10,.35);
    place(floor,'gingerbread-house',15,0,13,9,-.92);
    place(floor,'chocolate-bar',-17,.23,7,[5,2,6],-.6);
    place(floor,'gingerbread-man',17,.21,-3,[5,2,6]);
    for(let i=0;i<18;i++){
      const x=25*Math.sin(i*2.4),z=25*Math.cos(i*2.4);
      if(z>0&&Math.abs(x)<5)continue;
      const candy=place(floor,i%2?'lollipop':'candy-cane',x,5.4,z,[10,10,10]);
      if(candy){
        const dim=candy.userData.dim;
        if(dim[0]>dim[2])candy.rotation.z=Math.PI/2;else candy.rotation.x=-Math.PI/2;
        candy.rotation.y=-i*2.4;continue;
      }
      const tree=item(x,0,z,pop);tree.scale.setScalar(1+i%3*.45);
      ball(i%2?mint:pink,x,0,z,2.5,1.6,2.5);
    }
    const pads=[at(0,9),at(-10,0),at(10,-9)];
    for(const {x,z} of pads){
      disc(cream,x,.33,z,2.65,.72,2.65);disc(0xffa8be,x,.43,z,2.66,.21,2.66);
      for(const s of [-1,1])ball(ink,x+.66*s,.71,z,.19,.06,.26);
    }
    const treats=[[0,9],[-17,0],[17,-9]].map(([x,z],i)=>place(floor,'wrapped-candy',x,i?1.7:5,z,[2.82,2,2])||item(x,i?1.7:5,z,k=>sweet(k,[pink,mint,gold][i])));
    let spring=false;
    move=t=>{
      const pad=pads.some(p=>close(p,2.6));
      if(!pad)spring=false;
      if(pad&&!spring&&pos.y<.85&&cat.velocity.y<=0){spring=true;cat.velocity.y=18;}
      treats.forEach((g,i)=>{g.visible=i>=step();g.rotation.y=t;});
      if(!step()&&close(treats[0].position,3)&&pos.y>3)advance();
    };
    prompt=()=>{
      if(step()===3)complete();
      else if(!step())show('Bounce under the pink sweet');
      else task(treats[step()].position,step()===1?'Mint · West chocolate river':'Caramel · Northeast bank','Collect');
    };
  }
  k.finish();
  const change=farShore(T,floor,id);
  return {scene,floor,r,spawn,move(t,dt){move(t,dt);change(t);},prompt,returnPose:{x:v.x,z:v.z+4.5,heading:Math.PI,yaw:0,pitch:.4}};
}
