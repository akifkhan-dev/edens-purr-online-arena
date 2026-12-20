import {cycle,WEATHER_MS} from './island-rules.js';
export const seasons=['Spring','Summer','Autumn','Winter'];
export const seasonTime=3*86400000;
export function forecast(ms){
 const s=cycle(ms),age=ms%WEATHER_MS,slot=Math.floor(ms/WEATHER_MS);
 const season=Math.floor(ms/seasonTime)%4;
 const storm=s.weather==='Rain'&&age>=45000&&age<210000;
 const next=storm?210000:s.weather==='Rain'&&age<45000?45000:WEATHER_MS;
 const snow=s.weather==='Snow'?Math.min(1,age/90000):cycle(ms-WEATHER_MS).weather==='Snow'?Math.max(0,1-age/60000):0;
 return {...s,storm,slot,age,season,snow,until:ms+next-age,description:storm?'Thunderstorm':s.weather};
}
export const traits=['Adventurous','Sleepy','Gentle','Curious','Social','Mischievous','Hunter'];
export const habits=['Explore the heights and ruins','Finish a nap or curl up','Help a wild animal','Track down treasure or eggs','Visit residents and friends','Swat objects or scratch furniture','Catch fish at Moonlight Lake'];
export const greetings=['Back from another climb? Tell me everything!','I saved the sunny spot for your next nap.','The animals feel safe around you.','Found anything unusual on the trails?','I was hoping you’d stop by today!','Keep those paws away from my teacup!','What bit at the lake today?'];
export const tracks=['Music box','Moonlit keys','Sunlit steps','Quiet'];
export const freshMind=()=>({scores:traits.map(()=>0),track:0,cache:-1,roofs:0});
const uint=n=>Number.isSafeInteger(n)&&n>=0;
export const validMind=m=>m===undefined||!!m&&Array.isArray(m.scores)&&m.scores.length===7&&m.scores.every(n=>uint(n)&&n<=100)&&uint(m.track)&&m.track<tracks.length&&uint(m.roofs)&&Number.isSafeInteger(m.cache)&&m.cache>=-1;
export function dominant(m){
 if(!m)return -1;
 const peak=Math.max(...m.scores);
 return peak>=3?m.scores.indexOf(peak):-1;
}
export function learn(m,i){
 if(!uint(i)||i>=traits.length)return;
 // Let new habits overtake old ones without permanently locking a trait.
 if(m.scores[i]===100)m.scores=m.scores.map(n=>Math.floor(n*.75));
 m.scores[i]++;
}
// Each ledge is centred at x,z. Only a falling cat that crossed the top
// can land, and only a near miss on the way down can trigger a pull-up.
export const roofs=[
 [0,10,8,6,5], [0,1,8,6,5.7], [-9,1,6,6,6.2], [-9,-8,7,6,6.5],
 [1,-8,7,6,7], [11,-8,7,6,7.4], [11,-17,8,6,7.8]
];
export function landing(p,previous,vy,assist=true){
 if(vy>0)return;
 for(const [i,[x,z,w,d,y]] of roofs.entries()){
   if(previous<y-.08||p.y>y+.06)continue;
   const dx=Math.max(0,Math.abs(p.x-x)-w/2),dz=Math.max(0,Math.abs(p.z-z)-d/2);
   if(!dx&&!dz)return {i,y};
   if(assist&&previous>y+.02&&Math.hypot(dx,dz)<1.05)return {i,y,
    pull:{x:Math.max(x-w/2+.7,Math.min(x+w/2-.7,p.x)),y,z:Math.max(z-d/2+.7,Math.min(z+d/2-.7,p.z))}};
 }
}
