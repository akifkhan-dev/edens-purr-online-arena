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
export const furniture={bed:[-3,-1],pole:[3,-1.5],bowls:[3,1.5],mat:[0,1],sofa:[0,-2],kitchen:[-3,2],hearth:[1.5,-2],tank:[-1.5,-2],tv:[0,-2],frame:[3,-2]};
export function placeOK(w,id,p){
  if(!Object.hasOwn(furniture,id)||!Array.isArray(p)||p.length!==4||!p.every(Number.isInteger))return false;
  const [x,z,r,f]=p,limit=w.owned.includes('estate')?16:8;
  return Math.abs(x)<=limit&&Math.abs(z)<=(limit===16?12:4)&&r>=0&&r<8&&(f===0||f===1&&w.owned.includes('loft')&&Math.abs(x)<=8&&Math.abs(z)<=4);
}
export function pose(w,id){
  const [x,z]=furniture[id];
  const p=w.layout?.[id];
  return placeOK(w,id,p)?[p[0]/2,p[1]/2,p[2]*Math.PI/4,p[3]]:[x,z,0,0];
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
