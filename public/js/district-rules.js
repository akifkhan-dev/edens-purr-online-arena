export const clinic={x:10,z:5,course:54};
export const citizens=['Rumi','Maple','Iris','Juniper'];
export const rare=[
 ['Phoenix','Reveals a hidden path through the woods','Restore a volcano site','parrot'],
 ['Baby dragon','Melts the ice gate in Snowpaw','Restore an avalanche site','low-poly-dragon'],
 ['Ghost cat','Detects a secret room in Purrington','Make peace between two cats',''],
 ['Golden fox','Tracks buried treasure','Befriend the rabbit','fox'],
 ['Cloud bunny','Glides on island descents','Win a laser chase','rabbit'],
 ['Mini whale','Speeds up underwater travel','Salvage a shipwreck','']
];
export const disasters=['Volcano','Avalanche','Earthquake','Shipwreck','Meteor strike'];
export const zones=[[-51,-52],[13,88],[-92,40],[95,38],[71,-38]];
export const aid=[
 [['Cool lava','fish-bowl'],['Clear basalt','small-rock-set'],['Replant forest','apple-tree']],
 [['Locate trapped cat','star-lantern'],['Dig out snow','ice-block'],['Light beacon','lantern-post']],
 [['Brace arch','modular-pillar'],['Find opening','cave-entrance'],['Recover carving','golden-idol']],
 [['Throw line','yarn-ball'],['Rescue sailor','rowboat'],['Salvage cargo','wooden-crate']],
 [['Find crater','boulder-rock-set'],['Collect fragments','crystal-cluster'],['Plant crystal','gem']]
];
export const newCity=()=>({
 flats:0,fix:-1,restored:0,pet:-1,laser:0,gifts:0,trust:0,scared:0,met:0,
 bonds:[0,0,0,0],dates:[-1,-1,-1,-1],rivals:0,reconciled:0,quest:-1,party:-1,
 letter:-1,meal:-1,visit:-1,arcade:0,secret:0,nest:0,paid:-1
});
export function unlocked(s,i){
 return [s.restored&1,s.restored&2,s.reconciled,s.trust>=3,s.laser,s.restored&8][i]>0;
}
const nat=(n,max=Number.MAX_SAFE_INTEGER,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function validCity(s){
 if(s===undefined)return true;
 const keys={flats:3,restored:31,gifts:63,trust:5,met:15,rivals:1,reconciled:1,secret:31};
 return !!s&&Object.keys(keys).every(k=>nat(s[k],keys[k]))&&
 ['laser','scared','arcade','nest'].every(k=>nat(s[k]))&&
 ['fix','party','letter','meal','visit','paid'].every(k=>nat(s[k],undefined,-1))&&nat(s.quest,3,-1)&&
 nat(s.pet,5,-1)&&(s.pet<0||unlocked(s,s.pet))&&
 [s.bonds,s.dates].every(a=>Array.isArray(a)&&a.length===4)&&
 s.bonds.every(n=>nat(n,8))&&s.dates.every(n=>nat(n,undefined,-1));
}
export function visit(s,i,now){
 const slot=Math.floor(now/720000);
 if(s.dates[i]>=slot)return false;
 s.met|=1<<i;s.dates[i]=slot;s.bonds[i]=Math.min(8,s.bonds[i]+1);
 if((s.met&3)===3&&!s.reconciled)s.rivals=1;
 return true;
}
export function seasonAlert(now){
 const slot=Math.floor(now/600000);
 return {slot,type:slot%5,site:zones[slot%5]};
}
export const safeRoute=v=>Array.isArray(v)&&v.length>=3&&v.length<=12&&v.every((p,i)=>Array.isArray(p)&&p.length===2&&p.every(n=>nat(n,19,-19))&&Math.hypot(...p)<=22&&v.slice(0,i).every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=4));
