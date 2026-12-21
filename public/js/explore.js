import {shortcut} from './preferences.js';
import {validHorizon} from './horizon-rules.js';
import {vaultPanel,slotKey,pendingKey} from './vault.js';
import {validTrail} from './trail-rules.js';
import {validMind} from './immersion-rules.js';
import {validCrossing} from './crossing-rules.js';
import {elevation} from './relief.js';
import {validLegend} from './guardian-rules.js';
import {validFamily} from './town-rules.js';
import {validStory} from './afterglow.js';
import {validHaven,crops} from './haven-rules.js';
import {arcades,validArcade,railHatches,chimneyLane} from './explore-rank.js';
import {validAlbum} from './festival-rules.js';
import {validLife} from './life-rules.js';
import {validBook,goods,treasures,doors} from './discovery-rules.js';
import {regions,STOREY,HOME_SCALE,pose,pack,unpack,furniture,placeOK,freeSpot} from './island-rules.js';
import {spacedDrop, PICKUP_COUNT} from './bot-arena.js';

export const EXPLORE_RADIUS=144;
export {HOME_SCALE} from './island-rules.js';
export const sites=[
  {name:'Moon gate',x:0,z:-109,color:0xc23853},
  {name:'Honey hills',x:100,z:0,color:0xf59a24},
  {name:'Lavender grove',x:-100,z:0,color:0x8156be},
  {name:'Lagoon arch',x:14,z:106,color:0x159e99}
];

// The next landmark only appears when the previous bell has rung.
export const trail=[
  {name:'Dawn bell',x:6,z:30,action:'walk',hint:'Walk into the glowing circle',color:0xffad41},
  {name:'Sky bell',x:51,z:31,action:'hop',hint:'Hop inside the circle',color:0x46dfee},
  {name:'Moon bell',x:68,z:-27,action:'purr',hint:'Purr inside the circle (💖 or P)',color:0xbd8aff}
];

export function ringBell(w,p,action) {
  const stage=w.trailStep??0, bell=trail[stage];
  if(!bell || action!==bell.action || Math.hypot(p.x-bell.x,p.z-bell.z)>4.5) return;
  const complete=stage+1===trail.length;
  const points=complete?150:50;
  w.trailStep=stage+1;
  w.points+=points;
  if(complete && !w.owned.includes('moonarch')) w.owned.push('moonarch');
  return {name:bell.name,points,complete,step:w.trailStep};
}

export const paints=['lagoon','plum'];
export const validPaint=items=>paints.filter(id=>items.includes(id)).length<=1&&!(items.includes('lodge')&&items.includes('solarium'));

// Shell pieces remain installed. Furnishings can be put away and restored for free.
export const catalogue=[
  ['deck','Honey oak floor',40,'','Structure'],
  ['walls','Orchard cottage walls',80,'deck','Structure'],
  ['roof','Terracotta cottage roof',110,'walls','Structure'],
  ['window','Bay window',65,'walls','Structure'],
  ['kitchen','Maple kitchen',95,'deck','Furniture'],
  ['tv','Story television',85,'walls','Furniture'],
  ['hearth','Stone fireplace',110,'walls','Furniture'],
  ['tank','Catch aquarium',100,'deck','Furniture'],
  ['frame','Snapshot frame',40,'walls','Furniture'],
  ['butterfly','Butterfly garden',90,'','Garden'],
  ['pool','Indoor spa wing',220,'roof','Garden'],
  ['paper','Willow wallpaper',45,'walls','Paint'],
  ['tile','Sea glass flooring',45,'deck','Paint'],
  ['bed','Cloud bolster bed',60,'deck','Furniture'],
  ['pole','Sisal climbing post',75,'deck','Furniture'],
  ['bowls','Fish supper',50,'deck','Furniture'],
  ['mat','Blossom rug',70,'deck','Furniture'],
  ['path','Stepping stones',50,'','Garden'],
  ['pots','Daisy planters',90,'','Garden'],
  ['fence','Picket fence',120,'','Garden'],
  ['lamps','Firefly lanterns',150,'','Garden'],
  ['pond','Lily pond',110,'','Garden'],
  ['swing','Porch swing',140,'','Garden'],
  ['sofa','Tufted sofa',125,'deck','Furniture'],
  ['seeds','Catnip & flower garden',95,'','Garden'],
  ['estate','Expanded plot',650,'roof','Structure'],
  ['loft','Second floor',340,'roof','Structure'],
  ['glass','Orchid greenhouse',180,'','Garden'],
  ['stall','Market stall',95,'','Garden'],
  ['wing','Reading room',180,'roof','Structure'],
  ['balcony','Sunset balcony',130,'loft','Structure'],
  ['trophies','Trophy shelf',85,'walls','Furniture'],
  ['solarium','Glasshouse wings',260,'roof','Design'],
  ['lodge','Timber chalet',220,'roof','Design'],
  ...goods.map(g=>[g.id,g.name,0,'','Garden']),
  ['nest','Hatchling nest',0,'','Garden'],
  ['moonarch','Moonbell arch',0,'','Garden'],
  ['lagoon','Lagoon blue',75,'roof','Paint'],
  ['plum','Mulberry',75,'roof','Paint']
].map(([id,name,cost,needs,section])=>({id,name,cost,needs,section}));

export function install(state,id) {
  const item=catalogue.find(i=>i.id===id);
  if (!item) return false;
  if((id==='moonarch'||treasures.includes(id)) && !state.owned.includes(id)) return false;
  if (state.owned.includes(id)) {
    if (item.section==='Structure') return false;
    if (state.hidden.includes(id)) state.hidden=state.hidden.filter(i=>i!==id);
    else state.hidden.push(id);
  } else {
    if (state.points<item.cost || (item.needs && !state.owned.includes(item.needs))) return false;
    state.points-=item.cost;
    state.owned.push(id);
  }
  if(item.section==='Design'&&!state.hidden.includes(id)){
    const other=id==='lodge'?'solarium':'lodge';
    if(state.owned.includes(other)&&!state.hidden.includes(other))state.hidden.push(other);
  }
  if(paints.includes(id) && !state.hidden.includes(id)){
    for(const other of paints) if(other!==id && state.owned.includes(other) && !state.hidden.includes(other)) state.hidden.push(other);
  }
  return true;
}

export function previewLayout(w,id) {
  const sample={...w,points:Infinity,owned:[...w.owned],hidden:[...w.hidden]};
  const item=catalogue.find(i=>i.id===id);
  if(!item || ((id==='moonarch'||treasures.includes(id)) && !w.owned.includes(id)))return;
  if(item.needs && !sample.owned.includes(item.needs))Object.assign(sample,previewLayout(sample,item.needs));
  if(!sample.owned.includes(id)||sample.hidden.includes(id))install(sample,id);
  return sample;
}

// Reserve the walk from the atlas landing point to each gate as well as
// the gate itself. Bouncy pads and trees vary with the player's arena level.
const entrances=[...doors,...arcades];
export function nearEntrance(x,z,padding=0){
  return entrances.some(g=>{
    const forward=(z-g.z)*(g.region===4?-1:1);
    return Math.abs(x-g.x)<5.5+padding&&forward> -3-padding&&forward<10+padding;
  })||railHatches.some(h=>Math.abs(x-h.x)<3+padding&&z>h.z-6-padding&&z<h.z+3+padding)
    ||Math.hypot(x-chimneyLane.x,z-chimneyLane.z)<3+padding;
}
function exclusions(player) {
  return [...plots.map(p=>({...p,clearance:29})),{x:0,z:-7,clearance:32},player,
    ...sites,...trail,...arenaTrees,...entrances.map(d=>({...d,clearance:6})),
    ...railHatches.map(h=>({x:h.x,z:h.z-1.5,clearance:6})),
    ...regions.map(({x,z})=>({x,z,clearance:30})),{x:75,z:24,clearance:15}];
}
const arenaTrees=Array.from({length:30},(_,i)=>{
  const a=i*Math.PI/15+.2,r=[42,76,112][i%3];
  return {x:r*Math.cos(a),z:r*Math.sin(a),clearance:5};
});
export function scatter(others,player,random=Math.random) {
  return spacedDrop(others,exclusions(player),random,EXPLORE_RADIUS);
}
export function newWorld(name) {
  const drops=[];
  const player={x:0,z:18,yaw:0,pitch:.48,heading:Math.PI};
  while (drops.length<PICKUP_COUNT) drops.push(scatter(drops,player));
  return {version:1,name,trailStep:0,dusk:false,points:0,yarn:0,orbs:0,owned:[],hidden:[],visited:[],drops,player};
}
// Validate both sides before rotating. A corrupt primary must never replace a good backup.
export function writeSlot(storage,key,expected,next){
  if(storage.getItem(key)!==expected)throw Error('changed');
  const current=readWorld(next);
  const backupKey=key+'.backup';
  const original=storage.getItem(backupKey);
  let rotated=false;
  if(expected){
    let previous;
    try{previous=readWorld(expected);}catch{}
    // Idle autosaves should not erase the last meaningful recovery point.
    const progress=w=>JSON.stringify([w.points,w.owned,w.hidden,w.visited,w.trailStep,w.orbs,w.yarn,w.shared,w.dusk,w.garden,w.layout,w.bestTimes,w.sky,w.truffle,w.ruinsSolved,w.weatherClaim,w.journal,w.voyages,w.life,w.album,w.wins,w.arcade,w.haven,w.story,w.family,w.legend,w.wild,w.crossing,w.mind,w.trails,w.horizon]);
    if(previous && (progress(previous)!==progress(current) || !original)){
      storage.setItem(backupKey,expected);rotated=true;
    }
  }
  try{
    if(storage.getItem(key)!==expected)throw Error('changed');
    storage.setItem(key,next);
  }catch(error){
    // Preserve the last meaningful restore point if the larger primary hit quota.
    if(rotated&&storage.getItem(key)===expected&&storage.getItem(backupKey)===expected){
      try{if(original===null)storage.removeItem(backupKey);else storage.setItem(backupKey,original);}catch{}
    }
    throw error;
  }
}

import {validWild} from './wild-rules.js';
export function readWorld(value) {
  const w=JSON.parse(value);
  if (w?.version!==1 || !Number.isSafeInteger(w.points) || w.points<0 ||
      ![w.owned,w.hidden,w.visited,w.drops].every(Array.isArray) ||
      !w.player || ![w.player.heading,w.player.pitch,w.player.yaw].every(Number.isFinite) ||
      ![...w.drops,w.player].every(p=>p && Math.hypot(p.x,p.z)<=EXPLORE_RADIUS)) throw Error('Invalid save');
  if(typeof w.name!=='string'||new Set(w.owned).size!==w.owned.length||
    w.visited.some(name=>!sites.some(s=>s.name===name))||new Set(w.visited).size!==w.visited.length)throw Error('Invalid save');
  if(w.voyages!==undefined&&(!Array.isArray(w.voyages)||w.voyages.length!==5||
    w.voyages.some(n=>!Number.isInteger(n)||n<0||n>4)))throw Error('Invalid voyage');
  if(!validLegend(w.legend))throw Error('Invalid chapter history');
  if(!validHorizon(w.horizon))throw Error("Invalid island passport");
  if(!validTrail(w.trails))throw Error("Invalid trail progress");
  if(!validMind(w.mind))throw Error('Invalid personality');
  if(!validCrossing(w.crossing))throw Error('Invalid island history');
  if(!validWild(w.wild))throw Error('Invalid wildlife progress');
  if(!validFamily(w.family))throw Error('Invalid family record');
  if(!validStory(w.story))throw Error('Invalid calendar or album');
  if(!validHaven(w.haven))throw Error('Invalid garden or skills');
  if(!validArcade(w))throw Error('Invalid arcade record');
  if(w.arcade?.length===10)w.arcade.push(...Array(10).fill(null));
  if(!validAlbum(w.album))throw Error('Invalid collection');
  if(!validLife(w.life))throw Error('Invalid village progress');
  if(!validBook(w))throw Error('Invalid journal');
  if(w.layout && Object.entries(w.layout).some(([id,p])=>!w.owned.includes(id)||!placeOK(w,id,p)))throw Error('Invalid furniture');
  if(w.garden && (!['Catnip','Flowers'].includes(w.garden.crop)||!Number.isFinite(w.garden.ready)))throw Error('Invalid garden');
  for(const scores of [w.bestTimes,w.cooldowns]){
    if(scores!==undefined && (!scores||typeof scores!=='object'||Array.isArray(scores)||
      Object.entries(scores).some(([id,n])=>!(/^[0-5]$/).test(id)||!Number.isSafeInteger(n)||n<0)))throw Error('Invalid activity data');
  }
  w.trailStep??=0;
  w.dusk=w.dusk===true;
  if(!Number.isInteger(w.trailStep)||w.trailStep<0||w.trailStep>trail.length||
     ![w.orbs,w.yarn].every(n=>Number.isSafeInteger(n)&&n>=0)||
     ![w.player,...w.drops].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z))||
     !w.owned.every(id=>catalogue.some(i=>i.id===id && (!i.needs||w.owned.includes(i.needs)))) ||
     !w.hidden.every(id=>w.owned.includes(id)&&!catalogue.some(i=>i.id===id&&i.section==='Structure'))||
     !validPaint(w.owned.filter(id=>!w.hidden.includes(id))) ||
     (w.trailStep===trail.length)!==w.owned.includes('moonarch')) throw Error('Invalid save');
  const old=w.drops.slice(0,PICKUP_COUNT);
  w.drops=[];
  for(const d of old) {
    if(w.drops.some(p=>Math.hypot(p.x-d.x,p.z-d.z)<14) ||
      exclusions({x:0,z:0,clearance:24}).some(p=>Math.hypot(p.x-d.x,p.z-d.z)<(p.clearance||14)))continue;
    w.drops.push({x:d.x,z:d.z,...(Number.isSafeInteger(d.until)&&d.until>0?{until:d.until}:{})});
  }
  while(w.drops.length<PICKUP_COUNT) w.drops.push(scatter(w.drops,w.player));
  return w;
}
export function refreshDrops(drops,player,now=Date.now()){
  for(const [i,d] of drops.entries())if(d.until && now>=d.until)drops[i]=scatter(drops,player);
}
export function claimDrop(drops,i,pos,now=Date.now()){
  const d=drops[i];
  if(!d || d.until || pos.y>elevation(pos.x,pos.z)+2.4 || Math.hypot(d.x-pos.x,d.z-pos.z)>1.8)return false;
  d.until=now+(i%4===0?50000:35000);
  return true;
}
function credit(w,i){
  const orb=i%4===0, points=orb?35:20;
  w[orb?'orbs':'yarn']++;
  w.points+=points;
  let seed;
  if(w.haven){
    const n=++w.haven.picked;
    if(n%3===0){
      const index=n%21===0?4:Math.floor(n/3)%4;
      w.haven.seeds[index]++;seed=crops[index];
    }
  }
  return {i,points,...(seed?{seed}:{}),name:orb?'Orb':'Yarn'};
}
export function gather(w,position,index=-1) {
  const rewards=[];
  if (position.y>elevation(position.x,position.z)+2.4) return rewards;
  if(index>=0 && claimDrop(w.drops,index,position))rewards.push(credit(w,index));
  for (const site of sites) {
    if (Math.hypot(site.x-position.x,site.z-position.z)>6 || w.visited.includes(site.name)) continue;
    w.visited.push(site.name);
    w.points+=100;
    rewards.push({points:100,name:site.name});
  }
  return rewards;
}

export function constrainToCottage(pos,plot={x:0,z:-7}) {
  // Expand each plank by the radius of a cat and resolve the shallowest overlap.
  for (const [cx,cz,halfX,halfZ] of walls) {
    const x=pos.x-plot.x-cx,z=pos.z-plot.z-7-cz;
    const dx=halfX-Math.abs(x),dz=halfZ-Math.abs(z);
    if(dx<=0 || dz<=0)continue;
    if(dx<dz) pos.x=plot.x+cx+(x<0?-halfX:halfX);
    else pos.z=plot.z+7+cz+(z<0?-halfZ:halfZ);
  }
}
const walls=[[0,-7-3.15*HOME_SCALE,5*HOME_SCALE+.84,.83],
  ...[-1,1].map(side=>[side*5*HOME_SCALE,-7,.83,3.11*HOME_SCALE+.83])];

const el=id=>document.getElementById(id);
function node(tag,text,cls='') {
  const n=document.createElement(tag);
  n.className=cls;
  n.textContent=text;
  return n;
}
function button(label,click) {
  const n=node('button',label,'club-action');
  n.onclick=click;
  return n;
}
// Six walkable plots per page, between the inner mushrooms and the outer trees.
export const plots=[[-32,-48],[32,-48],[-58,0],[58,0],[-32,48],[32,48]]
  .map(([x,z])=>({x,z}));

export function visibleLayout(w) {
  return !w || w.shared===false ? [] :
    catalogue.filter(i=>w.owned.includes(i.id)&&!w.hidden.includes(i.id)).map(i=>i.id);
}

function neighborhood({socket,render,clear,visit,active}) {
  const dialog=el('neighbors'),list=el('neighbor-list');
  let page=0,homes=[],region='',more=false,epoch=0,timer,refresh,channel,loading=false;
  const queue=new Map();
  const pending=pendingKey;
  let sending=false,retry;
  function status() {
    el('house-sync').textContent=!channel?'Offline · Local save only':queue.size?'Sync pending':'Connected';
  }
  async function flush() {
    if(sending || !channel || !queue.size) return;
    sending=true;
    const [slot,items]=queue.entries().next().value;
    let failed=true;
    try {
      const result=await channel.timeout(5500).emitWithAck('houses:save',{slot,items});
      if(result.ok && queue.get(slot)===items) {
        queue.delete(slot);
        if(localStorage.getItem(pending(slot))===JSON.stringify(items)) localStorage.removeItem(pending(slot));
      }
      failed=!result.ok;
    } catch {} finally {
      sending=false;
      status();
      clearTimeout(retry);
      if(queue.size) retry=setTimeout(flush,failed?12000:80);
    }
  }
  function publish(slot,w) {
    const items=pack(w,visibleLayout(w));
    queue.set(slot,items);
    try {localStorage.setItem(pending(slot),JSON.stringify(items));} catch {}
    status();flush();
  }
  function show(message) {
    el('district').textContent=(region?region.toUpperCase()+' · ':'')+'Neighborhood '+(page+1);
    el('previous-homes').disabled=loading||!page;
    el('next-homes').disabled=loading||!more;
    el('open-neighbors').textContent=homes.length?'Neighbors · '+homes.length:'Neighbors';
    list.replaceChildren();
    if(message) list.append(node('p',message));
    for(const h of homes) {
      const row=node('div','','world-row'),info=node('div','');
      info.append(node('strong',h.name+' · Plot '+h.slot),node('small',h.items.length+' placed · '+
        (h.items.includes('roof')?'Cottage':h.items.includes('deck')?'Building':'Garden')));
      row.append(info,button('Visit',()=>{
        dialog.close();clear();visit(h);
      }));
      const reactions=node('select','');
      reactions.setAttribute('aria-label','Leave a reaction');
      for(const text of ['Cozy','Creative','Dream garden'])reactions.append(node('option',text));
      const like=button('♡ Like',async()=>{
        like.disabled=true;
        try{
          const res=await channel.timeout(5000).emitWithAck('houses:vote',{id:h.id,reaction:reactions.value});
          like.textContent=res.ok?'♥ Liked':'Retry';
        }catch{like.textContent='Retry';}
        like.disabled=false;
      });
      row.append(button('Shop & sign',()=>dialog.dispatchEvent(new CustomEvent('guest',{detail:h.id}))),reactions,like);list.append(row);
    }
  }
  el('weekly').onclick=async()=>{
    const board=el('top-homes');
    board.textContent='Connecting…';
    try{
      const {top}=await channel.timeout(5000).emitWithAck('houses:weekly',null);
      board.textContent=top.length?'This week · One like per visitor per house':'No likes yet this week';
      top.forEach((h,i)=>{
        const counts=['Cozy','Creative','Dream garden'].map(r=>[r,h.reactions.filter(v=>v===r).length]).filter(a=>a[1]);
        board.append(node('p',(i+1)+'. '+h.name+' · Plot '+h.slot+' · ♥ '+h.likes+' · '+counts.map(a=>a.join(' × ')).join(' · ')));
      });
    }catch{board.textContent='Connect to see the weekly rankings.';}
  };
  async function read() {
    if(!active()) return;
    if(!channel) return show('Connect to the game server to visit other cats.');
    const token=++epoch;
    loading=true;
    if(!homes.length) show('Finding houses…');
    try {
      const res=await channel.timeout(5500).emitWithAck('houses:list',page);
      if(token!==epoch || !active()) return;
      if(res.error) throw Error();
      loading=false;
      if(!res.houses.length && page>0) {page--;return read();}
      region=res.region;more=res.more;
      // Keep visitors at the same cottage when a new owner joins the page.
      const free=new Set(plots);
      const prev=new Map(homes.map(h=>[h.id,h.plot]));
      for(const h of res.houses) free.delete(prev.get(h.id));
      const available=[...free];
      homes=res.houses.map(h=>{const design=unpack(h.items);return {...h,items:design.owned,layout:design.layout,display:design.display,plot:prev.get(h.id)||available.shift()};});
      render(homes);
      show(homes.length?'':'No neighbors yet. Build something to share the first plot on this server.');
    } catch {
      if(token===epoch) {loading=false;show('Could not refresh. Retrying automatically.');}
    }
  }
  function changed() {
    if(!active() || refresh) return;
    refresh=setTimeout(()=>{refresh=null;read();},400);
  }
  function reset() {
    epoch++;loading=false;more=false;homes=[];page=0;region='';render([]);
    clearTimeout(refresh);refresh=null;
  }
  el('previous-homes').onclick=()=>{if(!loading && page){page--;read();}};
  el('next-homes').onclick=()=>{if(!loading && more){page++;read();}};
  el('open-neighbors').onclick=()=>{clear();dialog.showModal();if(!loading)read();};
  dialog.onclose=clear;
  return {
    publish,
    connect(online) {
      channel?.off('houses:changed',changed);
      channel=online?socket():null;
      reset();status();
      if(channel) {
        channel.on('houses:changed',changed);
        for(let slot=1;slot<=3;slot++) {
          try {
            const raw=localStorage.getItem(pending(slot));
            if(raw)queue.set(slot,JSON.parse(raw));
          } catch {}
        }
        flush();
      }
      if(active()) read();
    },
    start() {
      read();
      timer=setInterval(()=>{if(!document.hidden && !loading) read();},30000);
    },
    stop() {
      clearInterval(timer);dialog.close();reset();
    },
    get houses(){return homes;},
    collide(pos) {
      for(const h of homes) if(h.items.includes('walls')) constrainToCottage(pos,h.plot);
    }
  };
}

export function initExplore({paintDrops,beacon,socket,render,visit,enter,exit,view,position,rebuild,reward,clear,allowed}) {
  const slots=el('worlds'),shop=el('builder'),hud=el('wander'),list=el('save-list');
  let state=null,key,elapsed=0,guide=0,guideTime=0,section='Structure',lastWrite;
  const village=neighborhood({socket,render,clear,visit,active:()=>!!state});
  let lastLayout,preview,interior=false;
  const collect=el('take-drop'),clock=el('drop-clock');
  let nearestDrop=null,channel,shared=null,field=[],offset=0,claiming=false,near=-1,lastPos;
  function display(drops){
    field=drops;
    near=-1;collect.hidden=true;
    paintDrops(field);
    guideTime=0;
  }
  function receive({drops,now}){
    if(!state || !shared)return;
    offset=now-Date.now();
    display(drops);
  }
  function sync(){
    shared=!!channel || typeof window.io==='function';
    offset=0;
    clock.textContent=shared?'Syncing pickups…':'';
    if(!shared)refreshDrops(state.drops,state.player);
    display(shared?[]:state.drops);
    if(channel?.connected)channel.emit('field:join');
  }
  function stop(){
    channel?.emit('field:leave');
    claiming=false;lastPos=null;collect.hidden=true;
    village.stop();
  }
  function connect(online){
    village.connect(online);
    channel?.off('field:state',receive);
    channel=online?socket():null;
    channel?.on('field:state',receive);
    if(state)sync();
  }
  async function take(){
    if(!state || !lastPos || !writable() || claiming || near<0 || shop.open || el('neighbors').open)return;
    const i=near,w=state,{x,y,z}=lastPos,d=field[i];
    if(!d || d.until || Math.hypot(x-d.x,z-d.z)>1.8 || y>elevation(x,z)+2.4)return;
    claiming=true;
    collect.hidden=true;
    try{
      const ok=shared?await channel?.timeout(4000).emitWithAck('field:take',{i,x,y,z}):claimDrop(field,i,lastPos);
      if(w!==state || !ok || !writable())return;
      if(!shared)display(field);
      reward(credit(w,i));balance();save();
    }catch{if(w===state)channel?.emit('field:join');}
    finally{if(w===state)claiming=false;}
  }
  collect.onclick=take;
  function updateField(pos){
    const now=Date.now()+offset;
    if(!shared && field.some(d=>d.until<=now)){
      refreshDrops(field,pos,now);display(field);save();
    }
    let first=Infinity,closest=null,best=Infinity;
    near=-1;
    for(const [i,d] of field.entries()){
      if(d.until){first=Math.min(first,d.until);continue;}
      const distance=(d.x-pos.x)**2+(d.z-pos.z)**2;
      if(distance<best){best=distance;closest=d;}
      if(distance<=1.8**2 && pos.y<=elevation(pos.x,pos.z)+2.4)near=i;
    }
    collect.hidden=claiming||near<0;
    if(!collect.hidden)collect.textContent='Collect '+(near%4?'yarn':'orb')+' · '+shortcut('KeyF');
    const label=!field.length?'Syncing pickups…':first===Infinity?'Tap Collect or press '+shortcut('KeyF')+' nearby':
      'Next respawn in '+Math.max(0,Math.ceil((first-now)/1000))+'s';
    if(clock.textContent!==label)clock.textContent=label;
    nearestDrop=closest;return closest;
  }
  const quest=el('trail');
  const trailGuide=sites.length+1;
  function updateTrail(){
    const next=trail[state.trailStep];
    quest.textContent=next?'✦ Moonbell '+state.trailStep+'/3':'✓ Moonbell arch';
    quest.setAttribute('aria-pressed',String(guide===trailGuide));
    el('trail-clue').textContent=next&&guide===trailGuide?next.hint+' · '+(state.trailStep+1)+'/3':'';
    beacon(next);
  }
  function attempt(action,pos){
    if(!state || shop.open || el('neighbors').open) return;
    if(stale)return;
    const result=ringBell(state,pos,action);
    if(!result)return;
    guide=result.complete?0:trailGuide;
    guideTime=0;
    if(result.complete) rebuild(state);
    updateTrail();balance();save();reward(result);
  }
  function lighting(){

    el('dusk').textContent=state.sky==='day'?'↻ Auto sky':state.dusk?'☀ Day':'☾ Night';
  }
  el('dusk').onclick=()=>{state.sky=state.sky==='day'?'auto':state.sky==='night'?'day':'night';state.dusk=state.sky==='night';lighting();save();};
  quest.onclick=()=>{
    if(state.trailStep===trail.length){section='Garden';build();el('house-items').lastElementChild.scrollIntoView({block:'nearest'});return;}
    guide=guide===trailGuide?0:trailGuide;guideTime=0;updateTrail();
  };
  function save() {
    if (!state) return false;
    const status=el('save-status');
    if(stale){status.textContent='Save changed in another tab · Reopen this world';return false;}
    try {
      const raw=localStorage.getItem(key);
      if (raw!==lastWrite) throw Error('changed');
      state.player=position();
      state.time=Date.now();
      const next=JSON.stringify(state);
      writeSlot(localStorage,key,lastWrite,next);
      lastWrite=next;
      cloud.changed();
      hud.dispatchEvent(new Event('explore-save'));
      const layout=pack(state,visibleLayout(state)).join();
      if(layout!==lastLayout) {
        village.publish(Number(key.slice(-1)),state);
        lastLayout=layout;
      }
      elapsed=0;
      el('storage-warning').hidden=true;
      status.textContent='Saved · '+new Date().toLocaleTimeString();
      return true;
    } catch (err) {
      el('storage-warning').hidden=false;
      status.textContent=err.message==='changed'?'Save changed in another tab':'Cannot save · Check browser storage';
      return false;
    }
  }
  let stale=false;
  window.addEventListener('storage',e=>{
    if(state && (e.key===key || e.key===null) && e.newValue!==lastWrite){
      stale=true;collect.hidden=true;el('storage-warning').hidden=false;
      el('save-status').textContent='Save changed in another tab · Reopen this world';
    }
  });
  function writable(){
    try{if(localStorage.getItem(key)===lastWrite)return true;}catch{}
    el('save-status').textContent='Save changed or unavailable · Reopen this world';
    return false;
  }
  function balance() {
    el('house-total').textContent=state.points+' house pts';
    el('house-counts').textContent=state.orbs+' orbs · '+state.yarn+' yarn · '+state.visited.length+'/4 gates';
    el('shop-total').textContent=state.points+' pts';
  }
  function load(slot,data,raw) {
    if (state || !allowed()) return;
    try {
      if(localStorage.getItem(slot)!==raw) return showSlots();
    } catch {return showSlots();}
    stale=false;state=data; key=slot; lastWrite=raw; guide=guideTime=0; section="Structure";
    slots.close();
    lastLayout=null;
    el('share-home').checked=state.shared!==false;
    enter(state);sync();
    lighting();updateTrail();
    village.start();
    collect.hidden=true;
    hud.hidden=false;
    balance();
    save();
  }
  const cloud=vaultPanel(showSlots,i=>!!state&&(!i||key===slotKey(i)));
  function showSlots() {
    if (!allowed()) return;
    list.replaceChildren();
    for(let i=1;i<=3;i++) {
      const slot=slotKey(i);
      const row=node('div','','world-row');
      list.append(row);
      let raw,world;
      try {raw=localStorage.getItem(slot);}
      catch {row.textContent='Allow site storage to use save slots.';break;}
      let backup;
      try{backup=readWorld(localStorage.getItem(slot+'.backup'));}catch{}
      const restore=()=>{
        if(confirm('Restore '+backup.name+' with '+backup.points+' points? Your current copy will be backed up.')){
          load(slot,backup,raw);
        }
      };
      if (raw!==null) {
        try {world=readWorld(raw);} catch {}
        const info=node('div','');
        info.append(node('strong',i+' · '+(world?.name||'Unreadable save')));
        if (world) {
          info.append(node('small',world.points+' pts · '+world.owned.length+' items · '+new Date(world.time).toLocaleString()));
          row.append(info,button('Load',()=>load(slot,world,raw)));
        } else row.append(info);
        if(backup)row.append(button('Restore',restore));
        const remove=button('Delete',()=>{
          if (confirm('Remove save '+i+' and hide its house? You can restore it until the slot is reused.') && localStorage.getItem(slot)===raw) {
            try{
              if(world)localStorage.setItem(slot+'.backup',raw);
              cloud.removed(i);
              localStorage.removeItem(slot);
            }catch{info.append(node('small','Could not back up this slot. Nothing was deleted.'));return;}
            village.publish(i,null);
            showSlots();
          }
        });
        remove.className='quiet';
        row.append(remove);
      } else {
        const input=node('input','');
        input.placeholder='Meadow '+i;
        input.maxLength=24;
        input.setAttribute('aria-label','Name save '+i);
        row.append(input,button('New game',()=>{
          if(backup&&!confirm('Replace the recovery copy of '+backup.name+'?'))return;
          const fresh=newWorld(input.value.trim()||input.placeholder);
          load(slot,fresh,null);
          if(backup && state===fresh && lastWrite!==null)localStorage.removeItem(slot+'.backup');
        }));
        if(backup)row.append(button('Restore',restore));
      }
    }
    if (!slots.open) slots.showModal();
  }
  let editing=null,selected=null;
  function edit(id){
    editing=id;selected=id;preview=null;interior=true;
    rebuild(state);shopPage();
  }
  function shopPage() {
    balance();
    const current=catalogue.find(k=>k.id===selected);
    el('house-preview').textContent=current?(preview?'Preview · ':'Placed · ')+current.name+(current.id in furniture?' · Floor '+(pose(state,current.id)[3]+1):''):'';
    el('house-angle').textContent=current?'Whole house':interior?'Show roof':'See inside';

    const items=el('house-items');
    items.replaceChildren();
    for (const tab of shop.querySelectorAll('[data-section]')) tab.setAttribute('aria-pressed',String(section===tab.dataset.section));
    if(editing){
      const id=editing;
      const [x,z,angle,floor]=pose(state,id);
      const grid=node('div','','place-grid');
      const label=node('p',catalogue.find(item=>item.id===id).name+' · Floor '+(floor+1)+' · '+x+', '+z);
      const move=(dx,dz,turn=0,f=floor)=>{
        const next=[x*2+dx,z*2+dz,(Math.round(angle*4/Math.PI)+turn+8)%8,f];
        if(!freeSpot(state,id,next)){label.textContent='That spot is blocked. Try a clear spot on this floor.';draw(marker,2*x,2*z);return;}
        if(!writable())return;
        state.layout??={};state.layout[id]=next;
        rebuild(state);save();shopPage();
      };
      grid.append(button('↶ 45°',()=>move(0,0,-1)),button('↑',()=>move(0,-1)),button('45° ↷',()=>move(0,0,1)),
        button('←',()=>move(-1,0)),button('Done',()=>{editing=null;shopPage();}),button('→',()=>move(1,0)),
        button('Reset',()=>{if(!writable())return;delete state.layout?.[id];rebuild(state);save();shopPage();}),
        button('↓',()=>move(0,1)));
      if(state.owned.includes('loft'))grid.append(button(floor?'Downstairs':'Upstairs',()=>move(0,0,0,1-floor)));
      const pad=node('div','','floor-map'),marker=node('span','◆');
      pad.setAttribute('aria-label','Drag the diamond to move furniture');
      const expanded=!floor&&state.owned.includes('estate'),mx=19,mz=expanded?20:12;
      function draw(dot,a,b){
        dot.style.left=(50+45*a/mx)+'%';dot.style.top=(50+45*b/mz)+'%';
      }
      for(const other of Object.keys(furniture)){
        if(!state.owned.includes(other)||state.hidden.includes(other)||other===id)continue;
        const [u,v,,story]=pose(state,other);
        if(story!==floor)continue;
        const dot=node('small','•');dot.title=other;draw(dot,2*u,2*v);pad.append(dot);
      }
      draw(marker,x*2,z*2);pad.append(marker);
      let desired;
      const drag=e=>{
        if(!pad.hasPointerCapture(e.pointerId))return;
        const r=pad.getBoundingClientRect();
        const axis=(n,m)=>Math.round(Math.max(-1,Math.min(1,(n-.5)/.45))*m);
        desired=[axis((e.clientX-r.left)/r.width,mx),axis((e.clientY-r.top)/r.height,mz)];
        draw(marker,...desired);
      };
      pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);drag(e);};
      pad.onpointermove=drag;
      pad.onpointerup=e=>{if(desired&&pad.hasPointerCapture(e.pointerId))move(desired[0]-2*x,desired[1]-2*z);};
      pad.onpointercancel=()=>{desired=null;draw(marker,x*2,z*2);};
      items.append(label,node('small','Drag to place · Dots mark other furniture'),pad,grid);
      return;
    }
    for (const item of catalogue.filter(i=>i.section===section)) {
      const owned=state.owned.includes(item.id), fixed=item.section==='Structure';
      const locked=(item.id==='moonarch'||treasures.includes(item.id))&&!owned;
      const clue=item.id==='moonarch'?'Finish the Moonbell Trail':item.id==='nest'?'Find six hidden eggs':'Trade with Saffron';
      const need=item.needs && !state.owned.includes(item.needs);
      const name=node('div','');
      name.append(node('strong',item.name),node('small',locked?clue:need?'Needs '+catalogue.find(i=>i.id===item.needs).name:owned?'Owned':item.cost+' house pts'));
      const buy=button(locked?'Locked':owned?(fixed?'Built':state.hidden.includes(item.id)?'Place':'Store'):fixed?'Build':'Buy',()=>{
        if (!writable() || !install(state,item.id)) return;
        preview=null;selected=state.hidden.includes(item.id)?null:item.id;
        interior=!!selected&&(item.id in furniture||['pool','deck','tile','loft','balcony'].includes(item.id));
        rebuild(state);
        save();
        shopPage();
      });
      buy.dataset.build=item.id;
      buy.disabled=locked||(owned?fixed:need||item.cost>state.points);
      const row=node('div','','world-row');
      row.append(name);
      if(!locked) {
        const trying=preview===item;
        const tryButton=button(trying?'Undo':'View',()=>{
          preview=trying?null:item;selected=preview?.id||null;
          interior=!!selected&&(item.id in furniture||['pool','deck','tile','loft','balcony'].includes(item.id));
          rebuild(trying?state:previewLayout(state,item.id));
          shopPage();
        });
        tryButton.className='try-item';
        tryButton.setAttribute('aria-label',(trying?'Undo preview of ':'Preview ')+item.name);
        row.append(tryButton);
        name.onclick=()=>tryButton.click();name.style.cursor='pointer';
      }
      if(owned && !state.hidden.includes(item.id)&&item.id in furniture)row.append(button('Move',()=>edit(item.id)));
      row.append(buy);
      items.append(row);
    }
  }
  shop.onclose=()=>{
    if(state && preview) rebuild(state);
    editing=null;preview=null;selected=null;interior=false;clear();
  };
  el('house-angle').onclick=()=>{
    if(selected){if(preview)rebuild(state);selected=editing=preview=null;interior=false;}
    else interior=!interior;
    shopPage();
  };
  function build() {
    if(!state) return;
    clear();
    shopPage();
    shop.showModal();
  }
  for (const tab of shop.querySelectorAll('[data-section]')) tab.onclick=()=>{
    if(preview)rebuild(state);
    editing=null;preview=null;selected=null;section=tab.dataset.section;interior=section==='Furniture';shopPage();
  };
  el('share-home').onchange=e=>{
    state.shared=e.target.checked;
    if(!save()) {
      state.shared=!state.shared;
      e.target.checked=state.shared;
      el('house-sync').textContent='Save failed';
    }
  };
  el('open-worlds').onclick=showSlots;
  el('open-builder').onclick=build;
  el('save-world').onclick=()=>{if(save())cloud.flush();};
  el('go-home').onclick=()=>{clear();view();save();};
  el('leave-world').onclick=()=>{
    if (!save() && !confirm('Leave without saving your latest changes?')) return;
    hud.hidden=true;
    stop();
    state=null;
    cloud.flush();
    exit();
  };
  el('guide').onclick=()=>{
    guide=guide===trailGuide?0:(guide+1)%trailGuide;guideTime=0;updateTrail();
  };
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&save())cloud.flush();});
  return {
    save,connect,take,
    get homes(){return village.houses;},get nearest(){return nearestDrop;},
    get serverTime(){return Date.now()+offset;},
    get state(){return state;},
    get upstairs(){return editing&&pose(state,editing)[3]===1;},
    commit(points=0,update=false){
      if(!state||stale||!writable())return false;
      state.points+=points;
      if(!save()){state.points-=points;return false;}
      if(update)rebuild(state);
      balance();return true;
    },
    attempt,
    get selection(){return {id:selected,editing,inside:interior};},
    get interior(){return shop.open && interior;},
    suspend() {
      stop();
      save();
      shop.close();
      hud.hidden=true;
      state=null;
      cloud.flush();
      exit();
    },
    get active(){return !!state;},
    get building(){return shop.open;},
    get browsing(){return el('horizon-menu').open||el('trail-book').open||el('pawphone').open||el('crossing').open||el('field-notes').open||el('navigator').open||el('orbit').open||el('pocket').open||el('borough').open||el('screening').open||el('circle').open||el('memories').open||el('almanac').open||el('haven').open||el('explorer-card').open||el('festival').open||el('life-dialog').open||el('neighbors').open||el('atlas').open||el('journal').open||el('caravan').open;},
    tick(dt,pos) {
      if (!state || shop.open || el('neighbors').open) return;
      if(stale)return;
      village.collide(pos);
      // Keep the doorway open. A solid back and two sides stop the cat from
      // walking through walls, including on a dash.
      if(state.owned.includes('walls')&&pos.y<STOREY*(state.owned.includes('loft')?2:1)) constrainToCottage(pos);
      lastPos=pos;
      const results=gather(state,pos);
      for(const event of results) reward(event);
      elapsed+=dt;
      if (results.length) balance();
      if (results.length || elapsed>=5) {elapsed=0;save();}
      if(!state.trailStep)attempt('walk',pos);
      guideTime-=dt;
      if(guideTime>0 && !results.length) return;
      guideTime=.1;
      const closest=updateField(pos);
      const nearest=guide===trailGuide?trail[state.trailStep]:guide?sites[guide-1]:closest;
      if(!nearest){el('guide').textContent='No pickups yet';return;}
      const destination=nearest.name||'Pickup';
      const dx=nearest.x-pos.x,dz=nearest.z-pos.z;
      const a=Math.atan2(dx,-dz)-position().yaw;
      el('guide').style.setProperty('--bearing',a+'rad');
      const text=destination+' · '+Math.round(Math.hypot(dx,dz))+' m'+(state.visited.includes(destination)?' ✓':'');
      if(el('guide').textContent!==text) el('guide').textContent=text;
    }
  };
}
