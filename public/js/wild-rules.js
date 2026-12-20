// Array order is part of the local save format. Timestamps use the Explore clock.
export const hour=3600000,day=24*hour;
export const nests=[
 ['Woodland','Bramble','Whispering Woods',-104,-35,.5,0x8bfd99,0],
 ['Ocean','Skipper','Moonlight Lake',104,59,2,0x53e4ff,4],
 ['Crystal','Quartz','Crystal Caves',20,-115,6,0xc7a0ff,2],
 ['Celestial','Lyra','Snowpaw Mountains',-13,115,12,0xffed9b,5],
 ['Dragon','Cinder','Forgotten Ruins',-105,62,24,0xff8b54,1]
].map(([name,pet,region,x,z,h,color,model],i)=>({i,name,pet,region,x,z,h,color,model}));
export const rescues=[
 ['Red fox','fox','Whispering Woods',-75,-67,1.8,[
   ['Lift the log',0,0],['Find water',14,4,'milk-bottle'],['Give water',0,0]]],
 ['Mallard family','duck','Moonlight Lake',93,69,1.88,[
   ['Listen for ducklings',0,0],['Call first duckling',10,-3,'duck'],['Call second duckling',5,9,'duck'],['Call last duckling',-9,6,'duck'],['Reunite family',0,0]]],
 ['Red squirrel','squirrel','Sunflower Fields',67,-65,1.17,[
   ['Check the branches',0,0],['Find an acorn',-8,4,'acorn'],['Coax down',0,0]]],
 ['Snowy owl','snowy-owl','Crystal Caves',-17,-81,1.63,[
   ['Check wing',0,0],['Gather herbs',-11,-6,'fern'],['Wrap the wing',0,0]]],
 ['Lost deer','deer','Snowpaw Mountains',11,106,4.65,[
   ['Calm deer',0,0],['Light first beacon',5,-11,'garden-lantern'],['Light second beacon',20,-3,'garden-lantern'],['Guide to shelter',26,6,'snowy-cabin']]]
].map(([name,model,region,x,z,height,steps],i)=>({i,name,model,region,x,z,height,steps:steps.map(([label,dx,dz,prop])=>({label,x:x+dx,z:z+dz,prop}))}));
export const dreams=[
 ['Tiny paws, giant kitchen','tea-cup','Porcelain cup'],
 ['The endless steps','star-lantern','Stair lantern'],
 ['Sugar tide','cupcake-stand','Cupcake stand'],
 ['The singing grove','glowing-mushroom-cluster','Moon mushrooms'],
 ['Upside-down Willow','hourglass-magic','Reversed hourglass'],
 ['Someone I remember','heart-pillow-plush','Heart cushion']
];
export const careers=[
 ['Lake fisher','fishing-hut','fish-crate-catch','fish-plate','My first catch was smaller than my paw!'],
 ['Village baker','bakery','bread-loaf-basket','cake-slice','Do you remember when I could barely reach the counter?'],
 ['Treasure hunter','treehouse','treasure-map','treasure-chest','I still follow the tracks you taught me to read.']
];
export function grown(k,index){
 const career=k.job??index%careers.length;
 const [role,house,work,gift,line]=careers[career];
 const memory=k.tricks&4?'I still practise my bow.':k.tricks&2?'Remember teaching me to twirl?':k.tricks&1?'I still leap just like you.':k.bond?'I remember every time you brushed my fur.':line;
 return {role,house,work,gift,memory,guardian:k.guardian||'Your cat',due:(k.lastVisit?k.lastVisit+3*day:k.leftAt?k.leftAt+day:0)};
}
export const freshWild=()=>({found:0,hatched:0,eggs:[0,0,0,0,0],pet:-1,
 progress:[0,0,0,0,0],recover:[0,0,0,0,0],cache:[0,0,0,0,0],
 sleep:0,won:0,decor:-1,gift:0});
const uint=(n,limit)=>Number.isSafeInteger(n)&&n>=0&&n<=limit;
export const validTime=n=>uint(n,1e14);
export function validWild(s){
 if(s===undefined)return true;
 if(!s||!uint(s.found,31)||!uint(s.hatched,31)||(s.hatched&~s.found)||!Number.isInteger(s.pet)||!uint(s.pet+1,5)||
    (s.pet!==-1&&!(s.hatched&1<<s.pet))||!uint(s.won,63)||!Number.isInteger(s.decor)||!uint(s.decor+1,6)||
    (s.decor!==-1&&!(s.won&1<<s.decor))||!uint(s.sleep,1e9)||!validTime(s.gift))return false;
 if(s.releasedAt!==undefined&&(!Array.isArray(s.releasedAt)||s.releasedAt.length!==5||!s.releasedAt.every(validTime)))return false;
 if(!['eggs','progress','recover','cache'].every(k=>Array.isArray(s[k])&&s[k].length===5))return false;
 return rescues.every(({i,steps})=>validTime(s.eggs[i])&&(!s.eggs[i]||((s.found&~s.hatched)&1<<i))&&
   uint(s.progress[i],steps.length+1)&&validTime(s.recover[i])&&validTime(s.cache[i])&&
   !!s.recover[i]===(s.progress[i]===steps.length)&&(!s.cache[i]||s.progress[i]>steps.length));
}
export function eggPhase(s,i,now){
 if(s.hatched&1<<i)return 'hatched';
 if(!(s.found&1<<i))return 'hidden';
 return !s.eggs[i]?'carried':now<s.eggs[i]?'incubating':'ready';
}
export function rescueStep(s,i,now){
 const r=rescues[i],n=s.progress[i],end=r.steps.at(-1);
 if(n<r.steps.length)return r.steps[n];
 if(n===r.steps.length)return {...end,label:now>=s.recover[i]?'Release into the wild':'Resting',waiting:now<s.recover[i]};
 if(s.cache[i]>now)return null;
 return {...end,x:end.x-(i===1?4:8),z:end.z-5,label:'Dig for a gift',cache:true};
}
// Apply to a draft. The caller commits progress and house points together.
export function advance(s,op,i,now){
 const bit=1<<i;
 if(!uint(i,op==='dream'||op==='display'?5:4)||!validTime(now))return null;
 switch(op){
 case 'find':
   if(eggPhase(s,i,now)!=='hidden')return null;
   s.found|=bit;return 0;
 case 'nest':
   if(eggPhase(s,i,now)!=='carried')return null;
   s.eggs[i]=now+nests[i].h*hour;return 0;
 case 'hatch':
   if(eggPhase(s,i,now)!=='ready')return null;
   s.hatched|=bit;s.eggs[i]=0;s.pet=i;return 40;
 case 'pet':
   if(!(s.hatched&bit))return null;
   s.pet=s.pet===i?-1:i;return 0;
 case 'rescue':{
   const step=rescueStep(s,i,now);
   if(!step||step.waiting)return null;
   if(step.cache){s.cache[i]=now+day;return 25;}
   const n=++s.progress[i],end=rescues[i].steps.length;
   if(n===end)s.recover[i]=now+30000;
   if(n>end){(s.releasedAt??=Array(5).fill(0))[i]=now;s.recover[i]=0;s.cache[i]=now+hour;return 80;}
   return 0;
 }
 case 'dream':
   if(s.won&bit)return 0;
   s.won|=bit;s.decor=i;return 65;
 case 'display':
   if(!(s.won&bit))return null;
   s.decor=s.decor===i?-1:i;return 0;
 case 'gift':
   if(now<s.gift)return null;
   s.gift=now+day;return 15;
 default:return null;
 }
}
export function remaining(ms){
 const t=Math.max(0,Math.ceil(ms/1000));
 return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
}
