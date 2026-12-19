export const themes=[
  ['Meteor shower','Gather fallen stars',0x22204d,0xffb340],
  ['Rainbow bridge','Bring back the prisms',0x89ceef,0xab52ed],
  ['Blood moon','Track the moon spirits',0x481936,0xff4d6d],
  ['Sky whale','Follow the whale’s song',0x5aa6d4,0x22dee4],
  ['Travelling carnival','Collect the tickets',0xfaa389,0xf34c82],
  ['Frozen lake','Skate through ice crystals',0x96c6fa,0x317ff1],
  ['UFO sighting','Inspect the glowing tracks',0x163147,0x87ff72],
  ['Cherry blossom festival','Gather the petals',0xffbacb,0xff6394]
];
export const period=20*60000,duration=5*60000;
export function eventAt(ms){
  const round=Math.floor(ms/period),age=ms-round*period,active=age<duration;
  const index=(round+(active?0:1))%themes.length;
  return {round,index,active,left:Math.ceil(((active?duration:period)-age)/1000),theme:themes[index]};
}
export const sites=Array.from({length:12},(_,i)=>{
  const a=(i+.5)*Math.PI/6,r=i%2?19:11;
  return {x:r*Math.sin(a),z:r*Math.cos(a)};
});
export const caches=[[-16,9],[-7,-14],[16,-9],[7,14],[0,-5]].map(([x,z])=>({x,z}));
export const travel=[
 ['Skateboard',0,1.32],['Bicycle',5,1.55],['Rowboat',10,1.65],['Mine cart',15,1.7],
 ['Hang glider',25,1.85],['Flying carpet',40,2],['Hot-air balloon',60,1.45],['Mini railway',80,1.95]
];
export const shelves=[
 ['Fish',50,'Reel in a catch at Starlit Pier.','minnow|koi|tang|goby|trout|dace|guppy|ray|perch|carp'],
 ['Butterflies',35,'Catch butterflies in Flutter Meadow.','morpho|swallowtail|skipper|emperor|monarch|luna|glasswing'],
 ['Gems',30,'Dig up a chest in Amethyst Hollow or search the cave outcrop.','opal|jade|topaz|diamond|quartz|sapphire'],
 ['Artefacts',25,'Solve a camp treasure clue or finish a tunnel activity.','mask|tablet|coin|bell|amulet'],
 ['Flowers',20,'Harvest a crop or seek wild blooms in the fields.','lily|daisy|orchid|rose'],
 ['Creatures',15,'Watch the wildlife in the woods or contribute at a world event.','owl|fox|squirrel'],
 ['Golden relics',8,'Help at each of the eight rare events.','']
];
const tones=['Honey','Sea glass','Velvet','Starfall','Moonlit'];
const legacy=['Silver minnow','Rare sunfin','Moon koi','Monarch','Blue morpho','Swallowtail','Luna','Emperor'];
export const exhibits=shelves.flatMap(([group,n,hint,types],category)=>{
  const kinds=types.split('|');
  return Array.from({length:n},(_,i)=>{
    let name=tones[Math.floor(i/kinds.length)]+' '+kinds[i%kinds.length];
    if(category===0&&i<3)name=legacy[i];
    if(category===1&&i<5)name=legacy[3+i];
    if(category===6)name=['Golden comet','Prism crown','Crimson orb','Whale shell','Gilded tokens','Frost crystal','Ringed planet','Sakura feather'][i];
    return {name,group,category,hint:category===6?themes[i][0]:hint};
  });
}).map((e,id)=>({...e,id}));
export const relics=exhibits.filter(e=>e.category===6).map(e=>e.id);
export function newAlbum(life={}){
  const seen=[];
  for(let i=0;i<3;i++)if(life.fish&(1<<i))seen.push(i);
  for(let i=0;i<5;i++)if(life.wings&(1<<i))seen.push(i+50);
  return {seen,donated:[],round:-1,dug:[0,0,0],bonds:[],ride:-1};
}
export function validAlbum(a){
  if(a===undefined)return true;
  const list=x=>Array.isArray(x)&&x.length<=exhibits.length&&new Set(x).size===x.length&&x.every(id=>Number.isInteger(id)&&id>=0&&id<exhibits.length);
  return !!a&&list(a.seen)&&list(a.donated)&&a.donated.every(id=>a.seen.includes(id))&&
    Number.isSafeInteger(a.round)&&a.round>=-1&&Array.isArray(a.dug)&&a.dug.length===3&&a.dug.every(v=>Number.isSafeInteger(v)&&v>=0)&&
    Number.isInteger(a.ride)&&a.ride>=-1&&a.ride<travel.length&&(a.ride<0||travel[a.ride][1]<=a.seen.length)&&
    Array.isArray(a.bonds)&&a.bonds.length<=64&&a.bonds.every(b=>typeof b?.id==='string'&&b.id.length<=64&&typeof b.name==='string'&&b.name.length<=32&&Number.isSafeInteger(b.xp)&&b.xp>=0);
}
export function discovery(a,category,roll=Math.random()){
  // The original fish and butterfly species still require their actual catches.
  const pool=exhibits.filter(e=>e.category===category&&!a.seen.includes(e.id)&&
    (category!==0||e.id>=3)&&(category!==1||e.id>=55));
  return pool[Math.floor(roll*pool.length)]?.id;
}
export function newRound(round){
  return {round,claimed:0,work:0,cache:0,votes:new Map(),names:new Map(),fish:new Map(),pairs:new Set(),helpers:new Map()};
}
export function snapshot(r){
  const chart=map=>Array.from(map,([id,score])=>({name:r.names.get(id),score})).sort((a,b)=>b.score-a.score).slice(0,5);
  return {round:r.round,claimed:r.claimed,work:r.work,cache:r.cache,looks:chart(r.votes),fish:chart(r.fish)};
}
// Called on one server process before broadcasting. Each item can disappear only once.
export function contribute(r,kind,index,p,ms){
  const e=eventAt(ms);
  if(e.round!==r.round||!p||!Number.isInteger(index))return false;
  const near=o=>o&&Math.hypot(p.x-o.x,p.z-o.z)<4;
  if(kind==='event'&&e.active&&p.course===15&&near(sites[index])&&!(r.claimed&(1<<index))){
    r.claimed|=1<<index;return true;
  }
  if(p.course!==16)return false;
  if(kind==='hunt'&&index===r.cache&&near(caches[index])){r.cache++;return true;}
  if(kind==='build'&&r.work<8&&near({x:0,z:-11})){r.work++;return true;}
  return false;
}
