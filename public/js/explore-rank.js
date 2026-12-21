// Map coordinates may move. Indices and course IDs belong to saved scores.
export const railHatches=[{x:-25,z:0},{x:23,z:13}];
export const chimneyLane={x:36,z:-70};
export const arcades=[
  ['The Floor Is Lava','Cinder Crossing',-120,-24,0xf16230,'Hop across all seven stones before they sink.'],
  ['Cat Café','Biscuit Lane',-120,0,0xba6747,'Pick up the order at its counter. Deliver to the waiting cat.'],
  ['Honey Heist','Amber Orchard',120,-24,0xe9a52e,'Gather six honey pots. Watch for the bees!'],
  ['Mouse Chase','Clockwork Pantry',120,0,0x9273c7,'Get within three metres and catch four mice.'],
  ['Rooftop Run','Twilight Terrace',36,-20,0x505ab6,'Leap across seven roofs and reach the beacon.'],
  ['Snowball Showdown','Flurry Fort',-120,36,0x438dcc,'Face a rival within 15 m and throw. First to five hits wins.'],
  ['Midnight Maze','Lantern Labyrinth',-28,17,0x7847b3,'Find both keys, then reach the north gate.'],
  ['River Rush','Driftwood Bend',-10,21,0x197c9b,'Steer left and right through at least six of eight gates.'],
  ['Shadow Tag','Eclipse Court',14,18,0x863988,'Avoid the shadow. Tag a rival up close to pass it on.'],
  ['Cat Bowling','Neon Alley',32,17,0xbd3170,'Move sideways, slide Aim and clear all ten pins in two rolls.'],
  ['Laser Pointer Chase','Pulse Studio',-55,-72,0xe74072,'Get close and swat the red dot six times.'],
  ['Cat Kart Racing','Peach Speedway',-42,-80,0xec6332,'Two laps through the mint arches. Beat the teal kart in 46s.'],
  ['Kitchen Chaos','Sugar Mill',-28,-80,0xe7a251,'Follow two recipes. Finish each in the oven.'],
  ['Aquarium Adventure','Coral Cathedral',24,-78,0x139acc,'Dive for six luminous pearls around the reef.'],
  ['Pillow Fight','Pajama Palace',31,-102,0xa047a5,'Close the gap and bop your rival five times.'],
  ['Cat Detective','The Missing Kitten',120,36,0x824c3c,'Read each clue and inspect the matching spot.'],
  ['Escape Room','Clocktower Vault',-56,74,0x523e87,'Memorise and repeat the four symbols.'],
  ['Minecart Madness','Redstone Shaft',-34,80,0xc65732,'Steer around eight of ten striped barricades.'],
  ['Cloud Gliding','Dawn Peaks',36,77,0x69bcee,'Steer through eight of ten moving hoops.'],
  ['Midnight Mischief','Velvet Hall',50,74,0x484476,'Sneak past five sleeping cats and reach the exit.']
].map(([name,world,x,z,color,hint],i)=>({name,world,x,z,color,hint,i,id:i+(i<10?18:19)}));
export const ranks=[[1,'Curious Kitten'],[6,'Little Wanderer'],[11,'Paw Explorer'],[21,'Master Adventurer'],[31,'Island Guardian'],[41,'Legendary Whisker'],[51,'Celestial Cat'],[76,'Guardian of Eden']];
export const perks=[[6,'Mint paw prints'],[11,'Explorer pennant'],[21,'Stargazer trail'],[31,'Guardian garland'],[41,'Sunset paw prints'],[51,'Celestial spark trail'],[76,'Guardian arch'],[100,'Golden constellation']];
export const threshold=level=>(level-1)*(78+level);
export function levelOf(xp){
  let level=1;
  while(level<100&&xp>=threshold(level+1))level++;
  return level;
}
const bits=n=>(n||0).toString(2).split('1').length-1;
export function stats(w){
  const games=Object.keys(w.bestTimes||{}).length+(w.arcade||[]).filter(Boolean).length;
  const life=w.life||{},album=w.album||{},friends=bits(life.adopted|life.metFriends),stones=bits(life.fragments);
  const goals=[
    ['First steps',w.visited.length,1],['Gatekeeper',w.visited.length,4],
    ['Yarn basket',w.yarn,25],['Orb hunter',w.orbs,25],['Moonbell keeper',w.trailStep,3],
    ['New neighbour',w.owned.length,5],['Home designer',w.owned.length,20],
    ['Best friends',friends,1],['Full house',friends,6],['Willow regular',bits(life.quests),7],
    ['Lost history',stones,6],['Keeper of the crossing',life.chapter===2?1:0,1],
    ['Beyond the horizon',w.voyages?.filter(x=>x===4).length||0,5],
    ['Egg detective',bits(w.journal?.eggs),6],['Field researcher',album.seen?.length||0,50],
    ['Museum curator',album.donated?.length||0,100],['First victory',games,1],
    ['Rising star',games,5],['Arcade champion',games,16],['Century club',w.wins||0,100]
  ];
  const badges=goals.filter(([,n,max])=>n>=max).length;
  const xp=6*w.yarn+10*w.orbs+40*w.visited.length+30*w.trailStep+12*w.owned.length+
    40*friends+50*stones+35*bits(life.quests)+30*bits(w.journal?.eggs)+
    25*(w.voyages||[]).reduce((a,b)=>a+b,0)+12*(album.seen?.length||0)+5*(album.donated?.length||0)+
    60*games+65*(w.wins||0)+60*badges;
  const level=levelOf(xp),title=ranks.filter(([min])=>level>=min).at(-1)[1];
  return {level,title,xp,badges,goals,games};
}
export function validArcade(w){
  const positive=n=>Number.isSafeInteger(n)&&n>0;
  return (w.wins===undefined||positive(w.wins))&&(w.arcade===undefined||
    (Array.isArray(w.arcade)&&[10,arcades.length].includes(w.arcade.length)&&w.arcade.every(r=>r===null||
      (positive(r.best)&&positive(r.until)&&positive(r.wins)))));
}
export function recordWin(w,i,time,ms){
  if(!arcades[i]||w.arcade?.[i]?.until>ms)return false;
  w.arcade??=Array(arcades.length).fill(null);
  while(w.arcade.length<arcades.length)w.arcade.push(null);
  const old=w.arcade[i];
  w.arcade[i]={best:Math.min(old?.best??Infinity,Math.max(1,Math.ceil(time))),until:ms+45000,wins:(old?.wins||0)+1};
  w.wins=(w.wins||0)+1;
  return true;
}
export function rankPanel(w,announce){
  const btn=document.getElementById('explore-level'),dialog=document.getElementById('explorer-card');
  let prev;
  function refresh(){
    const s=stats(w);
    btn.textContent='Lv '+s.level+' · '+s.badges+' ★';
    if(prev&&s.level>prev.level)announce('Explore level '+s.level+' · '+s.title);
    else if(prev&&s.badges>prev.badges)announce('Achievement · '+s.goals.find(([,n,max],i)=>n>=max&&prev.goals[i][1]<max)[0]);
    prev=s;return s;
  }
  btn.onclick=()=>{
    const s=refresh(),list=document.getElementById('rank-list');
    list.replaceChildren();
    const add=(tag,text)=>{
      const e=document.createElement(tag);e.textContent=text;list.append(e);return e;
    };
    add('h3','Level '+s.level+' · '+s.title);
    add('p',s.xp+' XP · '+(s.level===100?'Maximum level':(threshold(s.level+1)-s.xp)+' XP to next level'));
    const bar=add('progress','');bar.max=threshold(s.level+1)-threshold(s.level);bar.value=s.level===100?bar.max:s.xp-threshold(s.level);
    add('p','Earn XP from pickups, discoveries, building, collections and games. Each win adds 65 XP and each achievement adds 60. Your Arena rank is separate.');
    add('h3','Level rewards');
    for(const [n,name] of perks)add('div',(s.level>=n?'✓ ':'')+'Lv '+n+' · '+name);
    add('h3','Achievements · '+s.badges+'/'+s.goals.length);
    for(const [name,n,max] of s.goals)add('div',(n>=max?'★ ':'◇ ')+name+' · '+Math.min(n,max)+'/'+max);
    dialog.showModal();
  };
  refresh();
  return {refresh,get level(){return prev.level;},stop(){btn.onclick=null;dialog.close();}};
}
