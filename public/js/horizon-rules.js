export const freshHorizon=()=>({guided:0,cleared:0,visits:0,chapter:0,memorials:[],fest:-1,keepsake:false});
const int=(v,b,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=b;
export function validHorizon(h){
 return h===undefined||!!h&&int(h.guided,3)&&int(h.cleared,511)&&int(h.visits,1e9)&&int(h.chapter,4)&&int(h.fest,1e10,-1)&&typeof h.keepsake==='boolean'&&
 Array.isArray(h.memorials)&&h.memorials.length<=6&&h.memorials.every(m=>m&&typeof m.name==='string'&&m.name.trim().length&&m.name.length<=26&&typeof m.note==='string'&&m.note.length<=110&&typeof m.photo==='string'&&(!m.photo||m.photo.length<=80000&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(m.photo)));
}
export function nature(k){
 if(k.bond<2&&!k.tricks)return 'Curious';
 if(k.tricks&2)return 'Playful';
 if(k.tricks&1)return 'Bold';
 return k.bond>=4?'Affectionate':'Quiet';
}
export const mood=['Hug','Groom','Chase','High-five','Nap together'];
export const events=['Birthday tea','Rooftop dance','Forest picnic','Beach party'];
export const pads=[[-9,-6],[9,-6]];
export const dest=['Whisperwood','Moonrise Fair','Pearl Court','Hollow Ward','Canopy Town','First Light','Rainbow Bridge','Giant House','Island Festival'];
export function grovePlan(n){
 let s=n+179;
 const next=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
 const angle=next()*6.28,lights=[],trees=[];
 for(let i=0;i<5;i++){
   const a=angle+i*1.257,d=8+next()*9;
   lights.push([Math.round(d*Math.cos(a)),Math.round(d*Math.sin(a))]);
 }
 for(let i=0;i<360&&trees.length<64;i++){
   const x=next()*50-25,z=next()*50-25;
   if(Math.hypot(x,z)>26||Math.hypot(x,z)<4||Math.abs(x)<2.5||
      lights.some(([u,v])=>Math.hypot(x-u,z-v)<3.8)||trees.some(([u,v])=>Math.hypot(x-u,z-v)<3.4))continue;
   trees.push([x,z,6+next()*10,Math.floor(next()*4)]);
 }
 return {trees,lights};
}
export function routine(minute,i){
 const stops=[[-19,20],[-24,9],[-40,27],[-34,23],[-22,23],[-19,20]];
 const times=[350,465,780,985,1175,1235],m=(minute+1440-i*22)%1440;
 const j=times.findIndex(t=>t>m);
 if(j<=0)return {x:-19,z:20,task:'Sleeping'};
 const f=Math.min(1,(m-times[j-1])/42),[x,z]=stops[j-1];
 return {x:x+(stops[j][0]-x)*f,z:z+(stops[j][1]-z)*f,task:f<1?'On the way':['','Working','Shopping','Visiting a friend','Walking home','Resting'][j]};
}
