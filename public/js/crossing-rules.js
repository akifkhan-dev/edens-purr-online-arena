// Indices are stable across saves and the regional shop directory.
export const lots=[
 ['Cat café','tea-house',95,'tea-cup','milk-bottle','strawberry'],
 ['Bakery','bakery',85,'bread-loaf-basket','cake-slice','cookie-jar'],
 ['Flower shop','flower-shop',90,'daisy-patch','sunflower','lavender-bush'],
 ['Fishing shop','fishing-hut',85,'fish-plate','fishing-rod','seashell'],
 ['Furniture showroom','mansion',125,'armchair','dresser','floor-lamp'],
 ['Treasure exchange','stone-house',125,'gem','ancient-coin','crown'],
 ['Companion daycare','cat-house',110,'yarn-ball','dog-bowl','heart-pillow-plush'],
 ['Guest cottage','cottage-house',80],['Treehouse','treehouse',80],
 ['Companion sanctuary','acorn-cottage',95],['Private garden','greenhouse',70],
 ['Windmill','windmill',105],['Watermill','watermill',105]
];
export const workers=['Saffron','Biscuit','Petal','Finn','Walnut','Opal','Button','Peach','Birch','Sage','Ivy','Gale','Brook'];
export const styles=['Orchard','Moonstone','Honey oak'];
export const stops=['Hush Station','Snowbell Hollow','The floating citadel','Understone','The wandering shore'];
export const minute=60000,day=1440*minute,period=720000;
export function timetable(now){
 const elapsed=now%period,night=Math.floor(now/period);
 return {open:elapsed<90000,night,stop:night%5,seconds:Math.ceil(((elapsed<90000?90000:period)-elapsed)/1000)};
}
export function newCrossing(){
 return {land:0,built:0,hired:0,pay:lots.map(()=>0),decor:Array(7).fill(0),orders:Array(7).fill(0),
  visits:Array(7).fill(0),seen:Array(7).fill(0),trees:[0,0,0],restored:false,
  rides:0,lastRide:-1,castles:0,vaults:0,hauls:0};
}
const int=(n,m=1e12)=>Number.isSafeInteger(n)&&n>=0&&n<=m;
export const has=(b,i)=>!!(b&(1<<i));
const list=(v,n,max)=>Array.isArray(v)&&v.length===n&&v.every(i=>int(i,max));
export function validCrossing(s){
 if(s===undefined)return true;
 const limit=(1<<lots.length)-1;
 return !!s&&(s.isles===undefined||int(s.isles))&&int(s.land,limit)&&int(s.built,limit)&&int(s.hired,limit)&&!(s.built&~s.land)&&!(s.hired&~s.built)&&
   list(s.pay,lots.length,1e14)&&s.pay.every((p,i)=>!!p===has(s.hired,i))&&list(s.decor,7,2)&&list(s.orders,7)&&
   list(s.visits,7,5)&&list(s.seen,7,1e14)&&list(s.trees,3,1e14)&&typeof s.restored==='boolean'&&
   int(s.rides,31)&&int(s.lastRide+1)&&Number.isInteger(s.lastRide)&&int(s.castles)&&int(s.vaults,s.castles)&&int(s.hauls);
}
export function rent(s,now){
 return s.pay.reduce((total,p)=>total+(p?Math.max(0,Math.min(8,Math.floor((now-p)/3600000)))*2:0),0);
}
export const treeStage=(date,now)=>!date?0:1+Math.min(3,Math.max(0,Math.floor((now-date)/day)));
export const treeNames=['Apple','Cherry blossom','Maple'];
export const growth=['Empty','Seedling','Sapling','Young tree','Mature'];
export const lostIsles=[
 ['The wandering shore','lighthouse-small','palm-tree','shipwreck',0xfaad91,'seashell','Once my tenant crawled away, the ocean moved inside.'],
 ['The clockwork fair','ferris-wheel','clock-tower','spring-flower-cart',0xffc2bc,'hourglass-magic','Turn me over and my sand begins another minute.'],
 ['The lantern wood','enchanted-glowing-tree','mushroom-fairy-house','giant-fern-cluster',0x6b6895,'glow-jar-lantern','I keep a handful of fireflies behind glass.'],
 ['The sunken court','roman-ruins','sunken-ruin-column','coral-reef-cluster',0x4386a1,'ancient-coin','A forgotten face is stamped into my gold.']
];
export const lostIsle=s=>lostIsles[(s.isles??0)%lostIsles.length];
export function castlePlan(visit){
 const sign=visit%2?1:-1;
 // The armoury opens into the centre. Enter the library through the garden.
 return {sign,rooms:[{x:13*sign,library:false},{x:-13*sign,library:true}]};
}
export function recordVisit(s,i,now){
 if(!int(i,6)||s.visits[i]>=5||now-s.seen[i]<period)return false;
 s.seen[i]=now;s.visits[i]++;return true;
}
// The caller writes the draft and its price in one local slot transaction.
export function develop(s,op,i,now){
 if(!int(i,lots.length-1)||!int(now,1e14))return null;
 const b=1<<i;
 if(op==='land'&&!(s.land&b)){s.land|=b;return -25;}
 if(op==='build'&&s.land&b&&!(s.built&b)){s.built|=b;return -lots[i][2];}
 if(op==='hire'&&s.built&b&&!(s.hired&b)){s.hired|=b;s.pay[i]=now;return -40;}
 if(op==='style'&&i<7&&s.built&b){s.decor[i]=(s.decor[i]+1)%3;return 0;}
 if(op==='collect'){
   const pts=rent(s,now);if(!pts)return null;
   s.pay=s.pay.map(p=>p&&now>p?now-(now-p)%3600000:p);return pts;
 }
 if(op==='tree'&&i<3&&!s.trees[i]){s.trees[i]=now;return -10;}
 if(op==='restore'&&!s.restored){s.restored=true;return -100;}
 return null;
}
// The deck and wreck use identical reach limits for prompts and server checks.
export const crewReach=3.2,crewHeight=2;
export const chart=[0,5],helm=[[-5,-4],[5,-4]],seals=[[-8,0],[8,0]],vault=[0,-12];
