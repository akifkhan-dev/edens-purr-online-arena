import {stats} from './explore-rank.js';
// Shared by Explore, the neighborhood validator and the race server.
export const regions=[
  ['Whispering Woods',-83,-49,'Hide and seek','Find three kittens among the trees.'],
  ['Crystal Caves',0,-94,'Treasure dig','Follow the warmth meter and dig up two gems.'],
  ['Sunflower Fields',83,-49,'Butterfly chase','Catch three of five species in 60s.'],
  ['Moonlight Lake',83,49,'Fishing','Cast from the pier. Find moon koi after dark.'],
  ['Snowpaw Mountains',0,94,'Cat parkour','Hop up the five numbered ice shelves in order.'],
  ['Forgotten Ruins',-83,49,'Yarn race','Pass each gold hoop in order.']
].map(([name,x,z,game,hint],id)=>({id,name,x,z,game,hint}));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const regionAt=p=>regions.find(r=>dist(p,r)<34);
export const shelves=[[-6,11],[0,6],[6,0],[0,-6],[-6,-12]].map(([x,z],i)=>({x,z:z+94,y:1.1*(i+1)}));
export const racePath=[[-83,62],[-96,55],[-98,41],[-85,34],[-71,42],[-70,56],[-83,62]].map(([x,z])=>({x,z}));
export const WEATHER_MS=300000;
export const weatherNames=['Clear','Rain','Rainbow','Breeze','Mist','Snow','Clear','Breeze'];
export function cycle(ms){
  const minute=Math.floor(ms/500)%1440;
  const hour=Math.floor(minute/60);
  const weather=weatherNames[Math.floor(ms/WEATHER_MS)%weatherNames.length];
  const night=hour<5||hour>=20;
  return {hour,minute,night,weather,phase:night?'Night':hour<8?'Sunrise':hour<17?'Day':'Sunset'};
}
// Keep the loafing rug clear. Only wall decor can sit above lower pieces.
export const HOME_SCALE=2.1, STOREY=6.65;
// Full dimensions in game metres, shared by the mesh, interactions and editor.
// The longest Maine Coon measures 5.10 m, plus clearance for paws and the bolster.
export const sizes={
  bed:[7.6,1.31,6.1],sofa:[7.1,2.68,3.95],pole:[2.9,4.6,2.9],bowls:[3.2,.72,1.55],
  kitchen:[4.75,3.05,2.1],hearth:[3.9,3.4,1.7],tank:[3.35,2.15,1.72],
  mat:[5.9,.06,4.2],tv:[3.3,2.16,.45],frame:[3.5,2.36,.41]
};
// Dimensions in cottage metres. The two landings face opposite directions.
export const stairs={x:8.3,width:3.96,run:6.2,landing:4.62,count:13};
export function stairLanding(up){
  return {x:stairs.x,z:-7+(up?-1:1)*stairs.landing,surface:up?STOREY:0};
}
export function stairHeight(z){
  return STOREY*Math.min(1,Math.max(0,.5-z/stairs.run));
}
// Fit the spine to the slope between front and hind paws. Averaging the
// heights eases over the lip instead of snapping at the first and last steps.
export function stairPose(z,descending,scale=1){
  const reach=.86*scale,front=stairHeight(z-reach),rear=stairHeight(z+reach);
  const pitch=Math.atan2(front-rear,2*reach);
  return {pitch:descending?pitch:-pitch,lift:(front+rear)/2-stairHeight(z)+.36*Math.sin(pitch)};
}
export const restHeight={bed:.14+sizes.bed[1]*.62,sofa:.14+sizes.sofa[1]*.617,mat:.14+sizes.mat[1]};
export function edgeDistance(p,id,x,z,angle){
  const dx=p.x-x,dz=p.z-z,c=Math.cos(angle),s=Math.sin(angle),[w,,d]=sizes[id];
  return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-w/2),Math.max(0,Math.abs(dx*s+dz*c)-d/2));
}
export const furniture={bed:[-5.5,-2.5],pole:[8,-3.5],bowls:[7.5,0],mat:[0,3],sofa:[2.5,-3.5],kitchen:[-7,4.5],hearth:[7.5,4.5],tank:[-8,1.5],tv:[-6,-4.5],frame:[4.5,-4.5]};
// Keep a walkable aisle beside the rug and both ends of the flight clear.
const loftFurniture={...furniture,sofa:[2,-4],bowls:[0,-.5],pole:[4.5,-.5],
  hearth:[-4.5,2],tank:[-8.5,1.5],mat:[.5,3.5],frame:[4,-4.5]};
const extents=Object.fromEntries(Object.entries(sizes).map(([id,[w,,d]])=>[id,[w/2,d/2]]));
function footprint(id,[x,z,r,f]){
  const [w,d]=extents[id],angle=r*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle);
  const wall=id==='tv'||id==='frame';
  return {id,x:x/2-(wall?1.12*s:0),z:z/2-(wall?1.12*c:0),w:Math.abs(c)*w+Math.abs(s)*d,d:Math.abs(s)*w+Math.abs(c)*d,f,wall};
}
function clash(a,b){
  if(a.f!==b.f)return false;
  if(a.wall!==b.wall&&(a.wall?b:a).id!=='pole')return false;
  return Math.abs(a.x-b.x)<a.w+b.w+.045 && Math.abs(a.z-b.z)<a.d+b.d+.045;
}
export function fenceLine(has,side){
  if(side<0&&has('pool'))return 14.4;
  if(side>0&&(has('wing')||has('stall')||has('butterfly')))return 13.95;
  if(has('estate'))return 13.9;
  if(has('glass')&&side>0)return 9.65;
  return has('solarium')?9.12:8;
}
export function placeOK(w,id,p){
  if(!Object.hasOwn(furniture,id)||!Array.isArray(p)||p.length!==4||!p.every(Number.isInteger))return false;
  const [x,z,r,f]=p,limit=19;
  return Math.abs(x)<=limit&&z>=-12&&z<=(!f&&w.owned.includes('estate')?20:12)&&r>=0&&r<8&&(f===0||f===1&&w.owned.includes('loft'));
}
const planned=new WeakMap();
export function layoutPlan(w){
  const ids=Object.keys(furniture).filter(id=>w.owned.includes(id)&&!w.hidden?.includes(id));
  const key=JSON.stringify([w.owned,w.hidden,w.layout]);
  const cached=planned.get(w);
  if(cached?.key===key)return cached.plan;
  const plan={},used=[];
  const has=k=>w.owned.includes(k)&&!w.hidden?.includes(k);
  // Exterior features are drawn in cottage coordinates, furniture in metres.
  const garden=[];
  const reserve=(id,x,z,width,depth)=>{
    if(has(id))garden.push({x:x*HOME_SCALE,z:z*HOME_SCALE,w:width*HOME_SCALE,d:depth*HOME_SCALE});
  };
  reserve('path',0,6,1.64,2.5);reserve('nest',3.7,6.3,1.34,1.34);
  reserve('nightbloom',-5.4,5.41,1.65,1.65);reserve('pond',-6.8,8.6,3.1,2.3);
  for(const side of [-1,1]){
    reserve('lamps',side*2.5,7,.55,.55);
    reserve('balcony',side*5,6,.2,.2);
    reserve('pots',side*6.24,4.3,1.1,1.1);
  }
  // Reserve unedited items first. Rehome a conflicting legacy edit at the
  // closest clear half-step. Leave the original requested coordinates intact.
  const defaults=has('loft')?loftFurniture:furniture;
  const ordered=ids.sort((a,b)=>Number(!!w.layout?.[a])-Number(!!w.layout?.[b]));
  for(const id of ordered){
    const home=[...defaults[id].map(v=>v*2),0,0];
    const requested=placeOK(w,id,w.layout?.[id])?w.layout[id]:home;
    const fits=p=>{
      const a=footprint(id,p);
      if(has('loft')&&a.z-a.d<6.6){
        if(a.x+a.w>stairs.x-stairs.width/2-.2)return false;
        // Leave a route from the landing into the room.
        const limit=p[2]%2?4.95:4.45; // A diagonal footprint has empty corners.
        if(!a.wall&&a.id!=='mat'&&a.x+a.w>limit&&(a.f?-a.z:a.z)+a.d>2.5)return false;
      }
      if(Math.abs(a.x)+a.w>5*HOME_SCALE-.22||Math.abs(a.z)+a.d>3.15*HOME_SCALE-.26){
        if(!has('estate')||a.f||a.wall||a.z<5.9||Math.abs(a.x)+a.w>5*HOME_SCALE-.22||a.z+a.d>12.25)return false;
        if(garden.some(b=>Math.abs(a.x-b.x)<a.w+b.w&&Math.abs(a.z-b.z)<a.d+b.d))return false;
      }
      if(!a.wall&&id!=='mat'&&has('walls')&&Math.abs(a.x)<a.w+2.25&&a.z+a.d>4.5)return false;
      if(a.wall&&!a.f&&has('window')&&Math.abs(a.x)<2.95&&a.z< -2.5)return false;
      return !used.some(b=>clash(a,b));
    };
    let best=requested;
    if(!fits(best)){
      let cost=Infinity;
      for(let x=-19;x<=19;x++)for(let z=-12;z<=12;z++)for(const r of new Set([requested[2],0])){
        const p=[x,z,r,requested[3]],d=(x-requested[0])**2+(z-requested[1])**2+(r===requested[2]?0:30);
        if(d<cost&&fits(p)){cost=d;best=p;}
      }
      if(!Number.isFinite(cost)){
        // A completely packed, user-rotated room may leave no clear cell.
        // Revert its arrangement to the guaranteed disjoint floor plan.
        for(const k of ids){
          const f=w.layout?.[k]?.[3]||0,[x,z]=defaults[k];
          // Mirror the packed floor upstairs so its rear landing stays open.
          plan[k]=[x*2,f?-2*z:2*z,f?4:0,f];
        }
        break;
      }
    }
    plan[id]=best;used.push(footprint(id,best));
  }
  planned.set(w,{key,plan});return plan;
}
export function freeSpot(w,id,p){
  if(!placeOK(w,id,p))return false;
  const next=layoutPlan({...w,layout:{...w.layout,[id]:p}}),cur=layoutPlan(w);
  return next[id]?.every((v,i)=>v===p[i])&&Object.keys(cur).every(k=>k===id||cur[k].every((v,i)=>v===next[k][i]));
}
export function pose(w,id){
  const p=layoutPlan(w)[id]||w.layout?.[id];
  return placeOK(w,id,p)?[p[0]/2,p[1]/2,p[2]*Math.PI/4,p[3]]:[...furniture[id],0,0];
}
export function pack(w,items){
  if(!items.length)return [];
  const entries=Object.keys(furniture).filter(id=>items.includes(id)&&placeOK(w,id,w.layout?.[id])).map(id=>[id,w.layout[id]]);
  // Only the four public display counts accompany furniture placements.
  const display=w.display||[items.includes('tank')?w.life?.fish||0:0,
    items.includes('butterfly')?w.life?.wings||0:0,
    items.includes('trophies')&&w.haven?Math.ceil(stats(w).badges/4):0,(w.haven?.relics||0)&14];
  if(display.some(Boolean))entries.push(['_show',display]);
  return entries.length?[...items,'@'+JSON.stringify(Object.fromEntries(entries))]:items;
}
export function unpack(items){
  const data=items.filter(x=>x.startsWith('@'));
  if(data.length>1)throw Error('Bad placement');
  const owned=items.filter(x=>!x.startsWith('@')),layout=data.length?JSON.parse(data[0].slice(1)):{};
  const display=layout?._show;
  if(display!==undefined){
    if(!Array.isArray(display)||display.length!==4||display.some((n,i)=>!Number.isInteger(n)||n<0||n>[7,31,5,14][i]))throw Error('Bad display');
    delete layout._show;
  }
  if(!layout || Array.isArray(layout)||typeof layout!=='object'||Object.entries(layout).some(([id,p])=>!owned.includes(id)||!placeOK({owned},id,p)))throw Error('Bad placement');
  return {owned,layout,hidden:[],...(display?{display}:{})};
}
export function fish(roll,night){
  if(night&&roll<.1)return ['Moon koi',110];
  if(roll<.28)return ['Rare sunfin',65];
  return ['Silver minnow',30];
}
export const week=ms=>Math.floor((ms+3*86400000)/604800000);

// Approach the food well on the left of the double feeder. Score both sides so the same pose
// works in the loft, against a wall and at every 45-degree placement.
export function mealPosition(w,pos,scale,floor,viewFor){
  const [x,z,a]=pose(w,'bowls');
  let best=null;
  for(let i=0;i<16;i++){
    const yaw=a+i*Math.PI/8,dx=Math.sin(yaw),dz=Math.cos(yaw);
    const bx=x-.80*Math.cos(a),bz=z-7+.80*Math.sin(a);
    const X=bx-scale*(2.1*dx+.12*dz),Z=bz-scale*(2.1*dz-.12*dx);
    let cost=Math.hypot(X-pos.x,Z-pos.z)+2*Math.abs(Math.sin(yaw-a));
    for(const length of [0,1.5*scale]){
      const p={x:X-length*dx,z:Z-length*dz};
      if(Math.abs(p.x)>9.48||Math.abs(p.z+7)>6.15)cost+=100;
      for(const id of ['bed','sofa','pole','tank','hearth','kitchen']){
        if(!w.owned.includes(id)||w.hidden?.includes(id))continue;
        const [px,pz,angle,f]=pose(w,id);
        if(f===floor&&edgeDistance(p,id,px,pz-7,angle)<.82)cost+=30;
      }
    }
    // Don't lean over the second dish to reach the far one.
    if(Math.sin(yaw-a)<-.55)cost+=8;
    const view=viewFor?.(X,STOREY*floor,Z,yaw,bx,bz);
    if(view)cost-=view.score*12;
    if(!best||cost<best.cost)best={x:X,z:Z,yaw,bx,bz,cost,view};
  }
  return best;
}
