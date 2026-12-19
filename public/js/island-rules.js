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
// Positions are in world metres. Wall decor and rugs occupy different
// vertical bands, so a rug can go under a table but two tables cannot stack.
export const HOME_SCALE=1.36;
export const furniture={bed:[-4,-1.5],pole:[4,-1.5],bowls:[4,2],mat:[0,0],sofa:[0,-2],kitchen:[-4,2],hearth:[1,2],tank:[-1.5,2],tv:[-4,-2],frame:[4,-2]};
const extents={bed:[1.6,1.45],pole:[1.15,1.21],bowls:[1.37,.66],sofa:[1.86,.88],kitchen:[1.3,.8],hearth:[1.44,.64],tank:[.97,.63],tv:[1.4,.14],frame:[1.4,.14],mat:[1.85,1.85]};
function footprint(id,[x,z,r,f]){
  const [w,d]=extents[id],angle=r*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle);
  const wall=id==='tv'||id==='frame';
  return {id,x:x/2-(wall?1.12*s:0),z:z/2-(wall?1.12*c:0),w:Math.abs(c)*w+Math.abs(s)*d,d:Math.abs(s)*w+Math.abs(c)*d,f,wall};
}
function clash(a,b){
  if(a.f!==b.f||a.id==='mat'||b.id==='mat')return false;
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
  const [x,z,r,f]=p,limit=w.owned.includes('estate')?16:8;
  return Math.abs(x)<=limit&&Math.abs(z)<=(limit===16?12:4)&&r>=0&&r<8&&(f===0||f===1&&w.owned.includes('loft')&&Math.abs(x)<=8&&Math.abs(z)<=4);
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
  const ordered=ids.sort((a,b)=>Number(!!w.layout?.[a])-Number(!!w.layout?.[b]));
  for(const id of ordered){
    const home=[...furniture[id].map(v=>v*2),0,0];
    const requested=placeOK(w,id,w.layout?.[id])?w.layout[id]:home;
    const fits=p=>{
      const a=footprint(id,p);
      if(Math.abs(a.x)+a.w>5*HOME_SCALE-.22||Math.abs(a.z)+a.d>3.15*HOME_SCALE-.26){
        if(!has('estate')||a.f||a.wall||a.z-a.d<3.15*HOME_SCALE+.15||Math.abs(a.x)+a.w>5*HOME_SCALE-.22||a.z+a.d>8.25)return false;
        if(garden.some(b=>Math.abs(a.x-b.x)<a.w+b.w&&Math.abs(a.z-b.z)<a.d+b.d))return false;
      }
      if(a.wall&&!a.f&&has('window')&&Math.abs(a.x)<2.95&&a.z< -2.5)return false;
      return !used.some(b=>clash(a,b));
    };
    let best=requested;
    if(!fits(best)){
      let cost=Infinity;
      for(let x=-8;x<=8;x++)for(let z=-4;z<=4;z++)for(const r of new Set([requested[2],0])){
        const p=[x,z,r,requested[3]],d=(x-requested[0])**2+(z-requested[1])**2+(r===requested[2]?0:30);
        if(d<cost&&fits(p)){cost=d;best=p;}
      }
      if(!Number.isFinite(cost)){
        // A completely packed, user-rotated room may leave no clear cell.
        // Revert its arrangement to the guaranteed disjoint floor plan.
        for(const k of ids)plan[k]=[...furniture[k].map(v=>2*v),0,w.layout?.[k]?.[3]||0];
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
