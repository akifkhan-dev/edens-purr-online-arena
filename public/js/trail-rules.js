import {validCity} from './district-rules.js';
// Slot progress is separate from the regional trade wallet and private albums.
export const day=86400000, interval=600000;
export const events=['Kitten in the cedar','The broken bridge','Balloon adrift','Raid on the pier','Flood at Willow Bend','Passenger without a ticket'];
export const wheels=['Scooter','Go-kart','Roadster','Sailboat','Fishing boat','Minecart','Glider'];
export const titles=['The Night Wanderer','Guardian of the Forest','The Forgotten King','Master Merchant','Nine Lives','The Invisible Paw'];
export const wares=[
 ['Dawn prism',55,'Adds 15 points to future rescues.'],
 ['Corsair chart',30,'Find a buried cache in the ruins.'],
 ['Moon piano',65,'A special furnishing for the studio.'],
 ['Speckled egg',45,'An owl will hatch in ten minutes and join your camps.'],
 ['Starlight mask',40,'Wear it from the keepsake case.'],
 ['Sealed scroll',70,'Tailwind gives your vehicles more speed.'],
 ['Glasshouse',65,'A rare greenhouse for your terrace.'],
 ['Gilded chart',35,'Follow a second trail in the woods.']
];
export const pieces=['chesterfield-sofa','armchair','coffee-table','monstera-plant','bookshelf','fish-tank','trophy','floor-lamp','cat-bed','flower-planter','raised-garden-bed-module','upright-piano','greenhouse','fireplace','retro-tv','koi-fish-pond-small'];
export const rooms=['Sunroom','Library','Aquarium','Roof garden'];
export const wallpapers=['Juniper','Rose linen','Midnight','Buttercream'];
export const floors=['Honey oak','Sea glass','Terrazzo','Walnut'];
export const freshTrail=()=>({
 day:-1,bought:0,goods:0,maps:0,hatch:0,sales:0,incident:-1,help:0,rescues:0,
 stations:0,story:0,drive:0,nights:0,night:-1,visitor:0,titles:0,wear:-1,
 house:{rooms:1,wall:0,floor:0,items:[[0,0,-5,-4,1],[0,3,6,-5,0],[0,2,-2,0,0]]}
});
const int=(n,max=Number.MAX_SAFE_INTEGER,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export const has=(mask,i)=>!!(mask&(1<<i));
export function validHouse(h){
 return !!h&&int(h.rooms,15,1)&&has(h.rooms,0)&&int(h.wall,3)&&int(h.floor,3)&&
 Array.isArray(h.items)&&h.items.length<=40&&h.items.every(v=>Array.isArray(v)&&v.length===5&&
 int(v[0],3)&&has(h.rooms,v[0])&&int(v[1],pieces.length-1)&&int(v[2]*2,18,-18)&&int(v[3]*2,14,-14)&&int(v[4],7));
}
export function validTrail(s){
 if(s===undefined)return true;
 const limits={bought:255,goods:255,maps:255,help:63,stations:7,story:4,drive:127,visitor:7,titles:63};
 return !!s&&validCity(s.city)&&validHouse(s.house)&&['day','incident','night'].every(k=>int(s[k],undefined,-1))&&
 ['hatch','sales','rescues','nights',...Object.keys(limits)].every(k=>int(s[k],limits[k]))&&
 int(s.wear,6,-1)&&(s.wear===-1||(s.wear===6?has(s.goods,4):has(s.titles,s.wear)));
}
export function schedule(ms){
 const date=Math.floor(ms/day),slot=Math.floor(ms/interval);
 let seed=(date+1741)>>>0;
 const draw=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296);};
 // Mix adjacent day seeds before selecting the first offer.
 draw(1);draw(1);draw(1);
 const pool=wares.map((_,i)=>i);
 const stock=Array.from({length:5},()=>pool.splice(draw(pool.length),1)[0]);
 return {date,slot,event:slot%6,place:(date+draw(3)*2)%6,stock,until:(slot+1)*interval};
}
export function quote(s,ms,i,points){
 const a=schedule(ms);
 if(!a.stock.includes(i)||has(s.goods,i)||a.date===s.day&&has(s.bought,i))return false;
 if(points<wares[i][1])return false;
 if(s.day!==a.date){s.day=a.date;s.bought=0;}
 s.bought|=1<<i;s.goods|=1<<i;s.sales++;
 if(i===3)s.hatch=ms+600000;
 return true;
}
export function reputation(s){
 const before=s.titles;
 for(const [i,ok] of [s.nights>=2,has(s.help,0)&&has(s.stations,0),s.story===4,s.sales>=4,s.rescues>=9,s.visitor===7].entries()){
   if(ok)s.titles|=1<<i;
 }
 return titles.filter((_,i)=>has(s.titles&~before,i));
}
export function rescue(s,slot,now){
 if(schedule(now).slot!==slot||slot<=s.incident)return 0;
 s.incident=slot;s.help|=1<<(slot%6);s.rescues++;
 return has(s.goods,0)?80:65;
}
export function drive(v,input,dt,boost=false){
 const max=[11,17,20,10,9,12,19][v.kind]*(boost?1.18:1);
 const thrust=-input.z*input.amount,steer=input.x*input.amount;
 const change=thrust===0?4:Math.sign(thrust)*v.speed<0?20:10;
 const target=thrust*max*(thrust<0?.44:1);
 v.speed+=Math.max(-dt*change,Math.min(dt*change,target-v.speed));
 v.yaw+=steer*dt*2.35*(v.speed<-.1?-1:1);
 v.x+=Math.sin(v.yaw)*v.speed*dt;v.z-=Math.cos(v.yaw)*v.speed*dt;
 const d=Math.hypot(v.x,v.z);
 if(d>26){v.x*=26/d;v.z*=26/d;v.speed*=.28;}
 const water=v.kind===3||v.kind===4;
 const height=v.kind===6?Math.max(0,v.speed*.46):water?.13+.1*Math.sin(v.time*2.7):.085*Math.sin(v.x*2+v.z)*Math.abs(v.speed)/max;
 v.lift+=(height-v.y)*42*dt;v.lift*=Math.exp(-8*dt);v.y+=v.lift*dt;v.time+=dt;
 return v;
}
export const response=[
 [['Gather rope','yarn-ball'],['Lower a basket','bread-loaf-basket'],['Carry kitten home','cat-bed']],
 [['Gather timber','fallen-log'],['Haul a beam','wooden-crate'],['Secure span','ships-bell']],
 [['Grab mooring line','ship-anchor'],['Fill burner','campfire'],['Land balloon','star-lantern']],
 [['Sound alarm','ships-bell'],['Raise signal','lantern-post'],['Repel pirates','ship-anchor']],
 [['Clear drain','boulder-rock-set'],['Open sluice','watermill'],['Deliver supplies','fish-crate-catch']],
 [['Read timetable','station-clock'],['Find scarf','heart-pillow-plush'],['Escort passenger','pocket-watch']]
];
export const posts=[[-10,7],[0,-9],[11,5]];
