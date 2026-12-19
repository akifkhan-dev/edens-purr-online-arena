// Indices are also save bits. Keep this order stable.
export const friends=[
 ['Pip','Little bunny',-82,-38,'Woods · south path','Finds herbs on walks'],
 ['Ember','Baby dragon',9,-90,'Caves · east crystals','Reveals the dig site within 12 m'],
 ['Sol','Sunset fox',93,-49,'Fields · east path','Points out nearby fragments'],
 ['Lumi','Glow bee',71,52,'Lake · west shallows','Lights the way in the dark'],
 ['Pebble','Baby penguin',-9,98,'Snow · west slope','Stops sliding on ice'],
 ['Wisp','Moon butterfly',-95,51,'Ruins · west columns','Reveals the lost gateway']
].map(([name,type,x,z,clue,gift],i)=>({name,type,x,z,clue,gift,i}));
export const shards=[
 [-79,-57,'Along the golden trail east of the north path','We were the keepers of a seventh shore.'],
 [-6,-101,'Under the west side of the stone arch','Our bells warned us when the sea began to rise.'],
 [94,-37,'Southeast of the hives, among tall flowers','Six boats left carrying our children.'],
 [98,45,'On the eastern lily pads','The last boat carried a kitten black as night.'],
 [2,82,'Below the north ridge','We folded our island into the light to protect it.'],
 [-72,39,'Northeast of the temple','Our descendants live in Willow. Let Nyx lead you home.']
].map(([x,z,hint,page],i)=>({x,z,hint,page,i}));
export const people=[
 ['Maple','Bakery','My grandmother measured flour by the pawful. I still do.','Bring me a wild herb for her biscuits.'],
 ['Reed','Tackle','I once waited three nights for one silver fin. Best three nights of my life.','Show me a catch from Starlit Pier.'],
 ['Iris','Boutique','I sew little pockets into everything. Even a cape needs somewhere for snacks.','Bring a companion to try on a ribbon.'],
 ['Cedar','Workshop','I made this bench from a boat that washed up without a crew.','Lay your cottage floor and I’ll help with the finish.'],
 ['Oona','Museum','Six empty spaces in my display. Six boats in the old song. Coincidence?','Find the first stone with a glowing inscription.'],
 ['Chai','Café','The tea is hot and the gossip is hotter. A black cat just asked for a table for seven.','Cook a supper at home for the night shift.'],
 ['Tilly','Station','My grandfather punched one ticket every night for an island missing from the map.','Discover a world beyond the six tunnels.']
].map(([name,shop,line,task],i)=>({name,shop,line,task,i,x:(i%4-1.5)*11+(i>3?5.5:0),z:i<4?-13:5}));
export const bit=(value,i)=>!!(value&(1<<i));
export const count=n=>n.toString(2).split('1').length-1;
export function freshLife(){
  return {adopted:0,active:-1,fragments:0,quests:0,fish:0,wings:0,herbs:0,meals:0,
    tv:0,fire:0,chapter:0,halo:0,ribbon:0,bait:0,photo:''};
}
export function validLife(s){
  if(s===undefined)return true;
  if(!s||typeof s!=='object'||Array.isArray(s))return false;
  const max={adopted:63,active:5,fragments:63,quests:127,fish:7,wings:31,herbs:99,meals:999,
    tv:2,fire:1,chapter:2,halo:1,ribbon:1,bait:1};
  return (s.metFriends===undefined||(Number.isInteger(s.metFriends)&&s.metFriends>=0&&s.metFriends<=63))&&
    Object.entries(max).every(([k,m])=>Number.isInteger(s[k])&&s[k]>=(k==='active'?-1:0)&&s[k]<=m)&&
    (s.active===-1||bit(s.adopted,s.active))&&(!s.chapter||s.fragments===63)&&(!s.halo||s.chapter===2)&&
    typeof s.photo==='string'&&s.photo.length<=80000&&(!s.photo||/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(s.photo));
}
export function routine(person,minute){
  const {x,z,i}=person;
  const path=[[0,x,z+3,'Sleeping'],[310+i*6,x,z+3,'Waking up'],[385+i*6,x,z+5,'At work'],
    [670+i*9,x,z+5,'At work'],[745+i*9,x*.5,z+7,'Lunch walk'],[840+i*9,x,z+5,'At work'],
    [1020+i*6,x,z+5,'At work'],[1100+i*6,x*.65,z+8,'Evening stroll'],[1200+i*6,x,z+3,'Sleeping'],[1440,x,z+3,'Sleeping']];
  const j=path.findIndex(p=>p[0]>minute);
  const [a,u,v,label]=path[j-1],[b,h,k]=path[j],f=(minute-a)/(b-a);
  return {x:u+(h-u)*f,z:v+(k-v)*f,label,sleep:label==='Sleeping'};
}
