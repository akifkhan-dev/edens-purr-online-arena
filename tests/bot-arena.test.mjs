import test from 'node:test';
import assert from 'node:assert/strict';
import { ISLAND_RADIUS, BotArena, arenaLayout, updateHazards, hazardContact } from '../public/js/bot-arena.js';
import { analog, movement, trackDrag } from '../public/js/arena-input.js';

function setup(n = 2, random = () => .5) {
  const events = [];
  const profiles = Array.from({length:n}, (_,i) => ({name:'Kitten ' + i}));
  const arena = new BotArena(profiles, e => events.push(e), random);
  const human = {id:'player',score:0,x:50,z:50};
  arena.layout = {mines:[],beams:[],pads:[]};
  return {arena,human,events,bots:arena.bots};
}

test('a contested star awards points once, then all bots drop the old target', () => {
  const {arena,events,human,bots} = setup();
  const orb = {id:'a',x:28,z:0,value:35,type:'star'};
  for (const b of bots) Object.assign(b,{orb:orb.id,x:28,z:0});
  let count = 0;
  arena.step(1/15,[human],[orb],() => { count++; return {x:-52,z:12}; });
  assert.equal(count,0);
  assert.equal(orb.cooldown,18);
  assert.equal(bots[0].score + bots[1].score,35);
  assert.equal(human.score,0);
  assert.equal(events[0].type,'pickup');
  assert.ok(bots.every(b => b.orb === null));
  for(let i=0;i<181;i++) arena.step(.1,[human],[orb],()=>{count++;return {x:-52,z:12}});
  assert.equal(count,1);
  assert.equal(orb.x,-52);
  assert.equal(events.filter(e=>e.type==='pickup').length,1);
  assert.equal(events.filter(e=>e.type==='respawn').length,1);
});

test('a bot deliberately lines up, signals and pounces, then stops hitting', () => {
  const {arena,events,human,bots:[b]} = setup(1,() => .2);
  Object.assign(b,{attackDelay:0,think:0});
  Object.assign(human,{x:33,z:0});
  for (let i=0;i<30;i++) arena.step(1/30,[human],[],null);
  assert.deepEqual(events.map(e=>e.type),['ready','pounce','boop']);
  assert.equal(b.score,35);
  assert.ok(human.hitDelay > 16);
  assert.ok(b.attackDelay > 4);
  assert.equal(b.isPouncing,false);
});

test('nap, freeze and stun block actions. Another bot cannot chain-hit a player', () => {
  const {arena,events,human,bots:[a,b]} = setup();
  Object.assign(a,{x:50,z:50,isPouncing:true});
  Object.assign(b,{x:50,z:50,isPouncing:true});
  for (const timer of ['napTimer','unconsciousTimer','freezeTimer']) {
    human[timer] = 1;
    arena.boop(a,human);
    human[timer] = 0;
    a[timer] = 1;
    arena.boop(a,human);
    a[timer] = 0;
  }
  assert.equal(events.length,0);
  arena.boop(a,human);
  arena.boop(b,human);
  assert.equal(events.length,1);
  assert.equal(b.score,0);
});

test('friends high-paw, enemy bots take knockback and five hits cause a stun', () => {
  const {arena,events,human,bots:[b]} = setup();
  Object.assign(human,{x:28,z:1,isPouncing:true,friends:[b.name]});
  arena.boop(human,b);
  assert.ok(events[0].friendly);
  assert.equal(human.score,15);
  assert.equal(b.score,15);
  human.friends = [];
  for (let i=0;i<5;i++) {
    b.hitDelay=0;
    human.isPouncing=true;
    arena.elapsed+=2;
    arena.boop(human,b);
  }
  assert.ok(events.at(-1).knockout);
  assert.equal(b.unconsciousTimer,15);
  assert.ok(b.vy > 0);
});

test('only a leader gets Omega, which attracts and doubles pickups once per round', () => {
  const {arena,events,human,bots:[b]} = setup(1,()=>.05);
  arena.roundTime=22;
  b.score=120;
  human.score=121;
  b.think=0;
  const orb={id:'a',x:36,z:0,type:'yarn',value:20};
  const step=()=>arena.step(.05,[human],[orb],()=>({x:-80,z:0}));
  step();
  assert.equal(b.superpowerTimer,0);
  b.think=0;
  human.score=90;
  step();
  assert.ok(orb.x<36);
  for(let i=0;i<240;i++) step();
  assert.equal(events.filter(e=>e.type==='omega').length,1);
  assert.equal(b.score,160);
  arena.setRound(1,2);
  assert.equal(b.usedPower,false);
});

test('seeded 100-second round has seven active scorers, jumps and social actions', () => {
  let seed=72;
  const random = () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const {arena,events,human,bots}=setup(7,random);
  const spawn=()=>({x:random()*104-52,z:random()*104-52});
  const orbs=Array.from({length:55},(_,i)=>({id:String(i),...spawn(),value:20,type:'yarn'}));
  const jumps=new Set();
  for (let i=0;i<1500;i++) {
    arena.step(1/15,[human],orbs,spawn);
    for(const b of bots) {
      if (b.y>0) jumps.add(b.id);
      assert.ok(Math.hypot(b.x,b.z)<93);
    }
  }
  for (const b of bots) {
    assert.ok(events.some(e=>e.id===b.id && e.type==='pickup'));
    assert.ok(events.some(e=>e.id===b.id && ['meow','cheer','purr'].includes(e.type)));
    assert.ok(jumps.has(b.id));
  }
  assert.ok(events.some(e=>e.type==='boop' && e.victim.startsWith('bot_')));
});

test('the sixth hop causes a power nap, and no human means no simulation', () => {
  const {arena,human,bots:[b]}=setup(1);
  for (let i=0;i<6;i++) {
    b.vy=0;
    arena.hop(b);
  }
  assert.equal(b.napTimer,2);
  arena.step(.1,[],[],null);
  assert.equal(b.napTimer,2);
  arena.step(.1,[human],[],null);
  assert.equal(b.napTimer,1.9);
});

test('a new round keeps earned points and scales protection for longer rounds', () => {
  const {arena,human,bots:[b]}=setup(1);
  Object.assign(b,{isPouncing:true,x:50,z:51});
  arena.boop(b,human);
  const shortDelay = human.hitDelay;
  arena.setRound(1,2,270);
  assert.equal(b.score,35);
  human.hitDelay=0;
  b.isPouncing=true;
  arena.boop(b,human);
  assert.ok(human.hitDelay>shortDelay);
});

test('obstacle paths never overlap the spawn, pads, boundary or another patrol', () => {
  for (const level of [1,2,3,4,5,6,7,8,9,10,11,12,20,99,999]) {
    for (let round=1;round<=3;round++) {
      const layout = arenaLayout(level,round);
      assert.deepEqual(layout,arenaLayout(level,round));
      assert.equal(layout.mines.length,8+Math.min(10,level-1)+(round-1)*3);
      assert.ok(layout.beams.length>=1 && layout.beams.length<=4);
      const reserved = [...layout.pads.map(p=>({...p,r:3.5})),{x:0,z:0,r:14}];
      for (const h of [...layout.mines,...layout.beams]) {
        const x=h.x??h.baseX, z=h.z??h.baseZ;
        const r=h.length ? h.length+1.45 : h.patrolRadius+1.85;
        if(h.speed) assert.ok(Math.abs(h.speed)*h.length < 29);
        assert.ok(Math.hypot(x,z)+r<ISLAND_RADIUS-5);
        for(const q of reserved) assert.ok(Math.hypot(x-q.x,z-q.z)>r+q.r);
        reserved.push({x,z,r});
      }
    }
  }
});

test('continuous sweeper collision respects endpoints, direction, jumping and grace',()=>{
  const layout={mines:[],beams:[{x:0,z:0,speed:1,length:12}]};
  const hazards=updateHazards(layout,0,[]);
  const player={id:'cat',x:12.2,z:0,y:0};
  const hit=hazardContact(player,hazards);
  assert.equal(hit.type,'swept');
  assert.equal(Math.cos(hit.angle),-1);
  assert.equal(hazardContact({...player,x:14},hazards),undefined);
  for(const extra of [{y:1.41},{hazardCooldown:.1},{superpowerTimer:1},{freezeTimer:1}]) {
    assert.equal(hazardContact({...player,...extra},hazards),undefined);
  }
  const first=hazards[0];
  updateHazards(layout,Math.PI/2,hazards);
  assert.equal(first,hazards[0]);
  assert.equal(hazardContact({x:0,z:-6,y:0},hazards).type,'swept');
});

test('bots can abandon a risky star and choose an open route',()=>{
  const {arena,bots:[b],human}=setup(1);
  const star={id:'star',x:34,z:0,type:'star'};
  const yarn={id:'yarn',x:28,z:9,type:'yarn'};
  arena.hazards=[{mine:true,x:34,z:0}];
  arena.decide(b,[b,human],[star,yarn]);
  assert.equal(b.orb,'yarn');
  arena.hazards=[];
  Object.assign(human,{x:35,z:0});
  arena.decide(b,[b,human],[star,yarn]);
  assert.equal(b.orb,'yarn');
  human.x=50;
  arena.decide(b,[b,human],[star,yarn]);
  assert.equal(b.orb,'star');
});

test('a bot can sidestep an incoming dash but cannot dodge continuously',()=>{
  const {arena,bots:[b],human}=setup(1,()=>.2);
  Object.assign(human,{x:28,z:-6,rotY:0,isPouncing:true});
  b.think=0;
  arena.step(.05,[human],[],null);
  assert.ok(Math.abs(b.vx)>4);
  assert.ok(b.dodgeCooldown>4);
  for(let i=0;i<20;i++) arena.step(.05,[human],[],null);
  assert.equal(b.sidestep,0);
  assert.ok(b.dodgeCooldown>3);
});

test('bot aim leads movement but stays locked after the warning, allowing a dodge',()=>{
  const {arena,bots:[b],human,events}=setup(1,()=>.5);
  Object.assign(human,{x:28,z:6,vx:20});
  Object.assign(b,{target:human.id,chase:1,think:1});
  arena.step(.05,[human],[],null);
  const aim=b.rotY;
  assert.ok(aim>0 && aim<.3);
  assert.equal(events[0].target,human.id);
  human.x=24;
  arena.step(.05,[human],[],null);
  assert.equal(b.rotY,aim);
  b.isPouncing=true;
  arena.boop(b,{...human,x:b.x,z:b.z,y:4});
  assert.equal(b.score,0);
});

test('analog stick is proportional outside its dead zone, and movement follows camera yaw',()=>{
  const zero=analog(.09,.05);
  assert.deepEqual(zero,{x:0,y:0});
  assert.ok(Math.abs(analog(.515,0).x-.5)<1e-8);
  assert.equal(analog(2,0).x,1);
  const forward=movement({KeyW:true},zero,Math.PI/2);
  assert.ok(Math.abs(forward.z)<1e-8 && forward.x>.999);
  const right=movement({ArrowRight:true},zero,Math.PI/2);
  assert.ok(right.z>.999 && Math.abs(right.x)<1e-8);
  const diagonal=movement({KeyW:true,KeyD:true},zero,.6);
  assert.equal(diagonal.amount,1);
  assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.z)-1)<1e-8);
});

test('a second touch cannot steal or release a drag, and interrupted input resets',()=>{
  const handlers={};
  const el={addEventListener:(type,cb)=>handlers[type]=cb,
    setPointerCapture(i){this.id=i;},hasPointerCapture(i){return this.id===i;},releasePointerCapture(){this.id=null;}};
  let value=0;
  const reset=trackDrag(el,()=>true,e=>value=e.pointerId,()=>value=0);
  handlers.pointerdown({pointerId:1,button:0});
  handlers.pointerdown({pointerId:2,button:0});
  handlers.pointermove({pointerId:2});
  handlers.pointerup({pointerId:2});
  assert.equal(value,1);
  handlers.pointercancel({pointerId:1});
  assert.equal(value,0);
  handlers.pointerdown({pointerId:3,button:0});
  reset();
  assert.equal(el.id,null);
  assert.equal(value,0);
});

import {PICKUP_COUNT,LIMIT} from '../public/js/bot-arena.js';
import {PHYSICS_CONSTANTS} from '../src/config/catalog.js';
import {EXPLORE_RADIUS,catalogue,constrainToCottage,gather,install,newWorld,readWorld,sites} from '../public/js/explore.js';

test('exploration rewards use their own wallet, replace pickups and persist across loads',()=>{
  const world=newWorld('Home'),other=newWorld('Lake');
  assert.equal(world.drops.length,PICKUP_COUNT);
  assert.ok(world.drops.every(p=>Math.hypot(p.x,p.z)<EXPLORE_RADIUS));
  const here={...world.drops[0],y:0};
  assert.deepEqual(gather(world,here),[]);
  assert.equal(gather(world,here,0)[0].points,35);
  assert.equal(gather(world,here,0).length,0);
  assert.equal(gather(world,{...world.drops[1],y:0},1)[0].points,20);
  assert.equal(world.orbs,1);
  assert.equal(world.yarn,1);
  assert.equal(world.points,55);
  assert.equal(other.points,0);
  assert.ok(install(world,'deck'));
  world.player.z=10;
  assert.deepEqual(readWorld(JSON.stringify(world)),world);
  assert.equal(world.points,15);
  assert.throws(()=>readWorld('{"version":1}'));
  assert.throws(()=>readWorld(JSON.stringify({...world,player:{...world.player,x:200}})));
});

test('gates are reachable and first visits only pay once, even after reloading',()=>{
  assert.equal(ISLAND_RADIUS,PHYSICS_CONSTANTS.ISLAND_RADIUS);
  assert.equal(LIMIT,PHYSICS_CONSTANTS.BOUNDARY_LIMIT);
  let w=newWorld('Trip');
  w.drops=w.drops.map(()=>({x:10,z:10}));
  for(const site of sites) {
    assert.ok(Math.hypot(site.x,site.z)<LIMIT);
    const pos={...site,y:0};
    assert.equal(gather(w,pos)[0].points,100);
    w=readWorld(JSON.stringify(w));
    assert.deepEqual(gather(w,pos),[]);
  }
  assert.equal(w.points,400);
  assert.equal(w.visited.length,4);
});

test('building enforces costs and prerequisites and storage never charges twice',()=>{
  const w=newWorld('Cottage');
  assert.equal(install(w,'deck'),false);
  w.points=catalogue.reduce((sum,item)=>sum+item.cost,0);
  assert.equal(install(w,'roof'),false);
  for(const {id} of catalogue) assert.equal(install(w,id),id!=='moonarch'&&!treasures.includes(id));
  assert.equal(w.points,0);
  assert.equal(install(w,'deck'),false);
  assert.ok(install(w,'bed'));
  assert.deepEqual(readWorld(JSON.stringify(w)).hidden,['solarium','lagoon','bed']);
  assert.ok(install(w,'bed'));
  assert.deepEqual(w.hidden,['solarium','lagoon']);
  assert.equal(w.points,0);
});

import {HOME_SCALE} from '../public/js/explore.js';

test('the cottage entrance stays open and the walls stop movement',()=>{
  const p={x:0,z:-4};
  constrainToCottage(p);
  assert.deepEqual(p,{x:0,z:-4});
  const side=5*HOME_SCALE,back=-7-3.15*HOME_SCALE;
  assert.ok(side>6);
  p.x=5.65;constrainToCottage(p);
  assert.equal(p.x,5.65); // Former wall is now usable floor.
  p.x=side-.25;
  constrainToCottage(p);
  assert.ok(p.x<side-.8);
  p.x=0;p.z=back+.3;
  constrainToCottage(p);
  assert.ok(p.z>back+.8);
});

test('Shared plots reserve space, honor stored furniture and use translated wall collisions',async()=>{
  const {plots,visibleLayout}=await import('../public/js/explore.js');
  const w=newWorld('local only');
  w.owned=['deck','walls','bed','pots'];w.hidden=['bed'];
  assert.deepEqual(visibleLayout(w),['deck','walls','pots']);
  w.shared=false;
  assert.deepEqual(visibleLayout(w),[]);
  for(const p of plots) {
    assert.ok(w.drops.every(d=>Math.hypot(d.x-p.x,d.z-p.z)>=12));
    const cat={x:p.x+5*HOME_SCALE-.1,z:p.z};
    constrainToCottage(cat,p);
    assert.ok(cat.x<p.x+5*HOME_SCALE-.8);
    assert.ok(arenaLayout(1,1).pads.every(d=>Math.hypot(d.x-p.x,d.z-p.z)>14));
  }
});

import {previewLayout,ringBell,trail,visibleLayout} from '../public/js/explore.js';

test('a legacy slot can finish the trail across reloads exactly once',()=>{
  let w=newWorld('Orchard');
  delete w.trailStep;
  delete w.dusk;
  w=readWorld(JSON.stringify(w));
  assert.equal(w.dusk,false);
  assert.equal(previewLayout(w,'moonarch'),undefined);
  for(const [i,bell] of trail.entries()){
    assert.equal(ringBell(w,trail[(i+1)%3],bell.action),undefined);
    assert.equal(ringBell(w,bell,'wrong'),undefined);
    assert.equal(ringBell(w,bell,bell.action).step,i+1);
    w=readWorld(JSON.stringify(w));
    assert.equal(ringBell(w,bell,bell.action),undefined);
  }
  assert.equal(w.points,250);
  assert.deepEqual(visibleLayout(w),['moonarch']);
  install(w,'moonarch');
  assert.deepEqual(visibleLayout(w),[]);
  assert.throws(()=>readWorld(JSON.stringify({...w,trailStep:4})));
});

test('preview includes prerequisites without charging or sharing and paint switches are free',()=>{
  const w=newWorld('Test');
  assert.deepEqual(visibleLayout(previewLayout(w,'plum')),['deck','walls','roof','plum']);
  assert.deepEqual(w.owned,[]);
  assert.equal(w.points,0);
  w.points=380;
  for(const piece of ['deck','walls','roof','plum','lagoon','plum'])assert.ok(install(w,piece));
  assert.equal(w.points,0);
  assert.deepEqual(visibleLayout(w),['deck','walls','roof','plum']);
  assert.throws(()=>readWorld(JSON.stringify({...w,hidden:[],shared:false})));
});

test('pickup streak caps at twenty, expires after four seconds and resets by round',()=>{
  const {arena,human,events}=setup(0);
  const grab=()=>{arena.step(.05,[human],[{id:'a',x:50,z:50,value:20,type:'yarn'}],()=>({x:0,z:0}));return events.at(-1)};
  assert.deepEqual(Array.from({length:6},()=>grab().bonus),[0,5,10,15,20,20]);
  human.superpowerTimer=2;
  assert.equal(grab().points,60);
  for(let i=0;i<90;i++)arena.step(.05,[human],[],null);
  assert.equal(grab().bonus,0);
  assert.equal(grab().bonus,5);
  arena.setRound(1,2);
  assert.equal(grab().bonus,0);
});

test('Explore bell circles stay clear of bounce pads and neighboring homes',async()=>{
  const {plots}=await import('../public/js/explore.js');
  for(const bell of trail) {
    for(const p of arenaLayout(1,1).pads)assert.ok(Math.hypot(bell.x-p.x,bell.z-p.z)>7);
    for(const p of plots)assert.ok(Math.hypot(bell.x-p.x,bell.z-p.z)>18);
  }
});

test('old dense saves relocate drops, maintain clear plots and preserve respawn clocks',async()=>{
  const {plots,refreshDrops,claimDrop}=await import('../public/js/explore.js');
  const old=newWorld('old');
  old.drops=Array.from({length:96},()=>({x:0,z:10}));
  const {drops}=readWorld(JSON.stringify(old));
  assert.equal(drops.length,40);
  for(const [i,d] of drops.entries()){
    assert.ok(Math.hypot(d.x,d.z+7)>=32);
    for(const p of plots)assert.ok(Math.hypot(d.x-p.x,d.z-p.z)>=22);
    for(const other of drops.slice(i+1))assert.ok(Math.hypot(d.x-other.x,d.z-other.z)>=14);
  }
  const start={...drops[0]};
  assert.ok(claimDrop(drops,0,start,100));
  assert.ok(claimDrop(drops,1,drops[1],100));
  refreshDrops(drops,start,35100);
  assert.equal(drops[1].until,undefined);
  assert.equal(drops[0].until,50100);
  refreshDrops(drops,start,50100);
  assert.ok(Math.hypot(start.x-drops[0].x,start.z-drops[0].z)>=14);
});

import {blocksView,graphicsOptions} from '../public/js/arena-input.js';
import {safeStart,startSpot} from '../public/js/bot-arena.js';
import {writeSlot} from '../public/js/explore.js';

test('camera hides only intersecting props between cat and lens',()=>{
  const cat={x:0,y:0,z:0},lens={x:0,y:9,z:18};
  assert.ok(blocksView(cat,lens,{x:0,z:8},2,8));
  for(const p of [{x:0,z:-3},{x:7,z:8},{x:0,z:24}])assert.ok(!blocksView(cat,lens,p,2,9));
  assert.ok(!blocksView(cat,lens,{x:0,z:13},2,2));
});

test('graphics presets limit render scale and default to adaptive mode',()=>{
  assert.equal(graphicsOptions('unknown',3,true).mode,'auto');
  assert.equal(graphicsOptions('auto',3,true).ratio,1.1);
  assert.equal(graphicsOptions('auto',3,true).shadows,false);
  assert.equal(graphicsOptions('high',3,true).shadows,true);
  assert.equal(graphicsOptions('low',2,false).shadows,false);
  assert.equal(graphicsOptions('medium',2,false).ratio,1.25);
  assert.equal(graphicsOptions('high',3,false).ratio,2);
  assert.deepEqual(analog(NaN,1),{x:0,y:0});
});

test('new layouts leave safe starts for a full room and seven bots',()=>{
  const {arena}=setup(7);
  for(const level of [1,3,6,10,20,999])for(const round of [1,2,3]){
    arena.setRound(level,round);
    const cats=[...arena.bots];
    assert.ok(cats.every(c=>safeStart(c,arena.layout)));
    for(let i=0;i<16;i++){
      const pos=startSpot(cats,arena.layout);
      assert.ok(safeStart(pos,arena.layout));
      assert.ok(cats.every(c=>Math.hypot(c.x-pos.x,c.z-pos.z)>=4));
      cats.push(pos);
    }
  }
});

test('slot rotation retains the previous good copy and rejects stale or corrupt writes',()=>{
  const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
  const w=newWorld('Spring'),a=JSON.stringify(w);
  writeSlot(storage,'a',null,a);
  const b=JSON.stringify({...w,points:75});
  writeSlot(storage,'a',a,b);
  assert.equal(m.get('a.backup'),a);
  assert.throws(()=>writeSlot(storage,'a',a,a),/changed/);
  assert.throws(()=>writeSlot(storage,'a',b,'{}'));
  assert.equal(m.get('a'),b);
  m.set('a','broken');
  writeSlot(storage,'a','broken',a);
  assert.equal(m.get('a.backup'),a);
  storage.setItem=()=>{throw Error('quota')};
  assert.throws(()=>writeSlot(storage,'a',a,b),/quota/);
  assert.equal(m.get('a'),a);
});

import {discover,eggs,doors,goods,trail as catPath,treasures,merchantAt,starAt} from '../public/js/discovery-rules.js';
test('island discoveries respect proximity, time, duplicate claims and save boundaries',()=>{
  const w=newWorld('Juniper'),ms=9000;
  const at=p=>({...p,y:p.y||0});
  const act=(type,i,p,night=true,time=ms)=>{
    const result=discover(w,at(p),time,night,type,i);
    if(result){
      w.owned=result.owned;w.journal=result.journal;w.points+=result.points;
    }
    return result;
  };
  assert.equal(act('cat',0,catPath[0],false),undefined);
  assert.equal(act('cat',1,catPath[1]),undefined);
  assert.equal(act('star',0,starAt(ms),false),undefined);
  assert.equal(act('star',0,starAt(ms),true,3000),undefined);
  assert.ok(act('star',0,starAt(ms)));
  assert.equal(act('star',0,starAt(ms)),undefined);
  assert.equal(act('egg',4,{...eggs[4],y:5.5}),undefined);
  assert.equal(act('egg',1,eggs[0]),undefined);
  assert.equal(act('trade',0,merchantAt(ms)),undefined);
  assert.equal(act('meet',0,merchantAt(ms),true,121000),undefined);
  assert.ok(act('meet',0,merchantAt(ms)));
  assert.equal(act('trade',0,merchantAt(ms)),undefined);
  for(const [i,p] of catPath.entries()){
    if(i){
      assert.equal(act('cat',i,p),undefined);
      assert.equal(act('errand',i,catPath[i-1]),undefined);
      assert.ok(act('errand',i,p));
      assert.equal(act('errand',i,p),undefined);
    }
    assert.ok(act('cat',i,p));
  }
  for(const [i,p] of eggs.entries()){
    assert.ok(act('egg',i,p));
    assert.equal(act('egg',i,p),undefined);
  }
  for(const [i,d] of doors.entries()){
    assert.equal(act('door',i,d).points,50);
    assert.equal(act('door',i,d).points,0);
  }
  for(const [i,g] of goods.entries()){
    assert.ok(act('trade',i,merchantAt(ms)));
    assert.equal(act('trade',i,merchantAt(ms)),undefined);
    assert.ok(w.owned.includes(g.id));
  }
  assert.equal(w.journal.dust,2);
  assert.equal(w.journal.paths,63);
  assert.ok(w.owned.includes('nest'));
  assert.deepEqual(readWorld(JSON.stringify(w)),w);
  assert.throws(()=>readWorld(JSON.stringify({...w,journal:{...w.journal,dust:-1}})));
  assert.equal(newWorld('Maple').journal,undefined);
});

test('the travelling shop closes in transit and timed finds expire',()=>{
  const w=newWorld('Acorn');
  const stall=merchantAt(119999),next=merchantAt(180000);
  assert.equal(stall.open,true);
  assert.equal(merchantAt(120000).open,false);
  assert.equal(next.open,true);
  assert.notEqual(stall.region,next.region);
  assert.equal(discover(w,{...stall,y:0},180000,false,'meet'),undefined);
  assert.equal(discover(w,{...starAt(96000),y:0},96000,true,'star',0),undefined);
  assert.ok(discover(w,{...starAt(96000),y:0},96000,true,'star',1));
});

import {poseController} from '../public/js/cat-actions.js';
test('furniture poses put the cat on its side, tuck its paws or blink, then release the rig',()=>{
  function vector(x=0,y=0,z=0){
    return {x,y,z,clone(){return vector(this.x,this.y,this.z);},
      copy(p){this.set(p.x,p.y,p.z);},set(x,y,z){Object.assign(this,{x,y,z});},
      setScalar(v){this.set(v,v,v);}};
  }
  const joint=()=>({position:vector(0,.8,0),rotation:vector(),scale:vector(1,1,1)});
  const cat={breedScale:1,visualGroup:joint(),headGroup:joint(),tailGroup:joint(),paws:Array.from({length:4},joint),eyeGroup:joint(),alertEyes:joint()};
  const rig=poseController(cat);
  const set=(id,t)=>{rig.release();rig.pose({id,start:0,yaw:0},t);};
  set('bed',1);
  assert.ok(cat.visualGroup.rotation.z>1.5);
  assert.ok(cat.eyeGroup.scale.y<.05);
  set('mat',.75);
  assert.ok(cat.paws[0].rotation.x < -1);
  set('mat',3);
  assert.ok(cat.paws[0].rotation.x > 1);
  set('sofa',2);
  assert.ok(cat.alertEyes.visible&&cat.alertEyes.scale.y<.05);
  set('sofa',3);
  assert.equal(cat.alertEyes.scale.y,1);
  rig.release();
  assert.equal(cat.eyeGroup.visible,true);
  assert.equal(cat.visualGroup.rotation.x,0);
  assert.ok(cat.paws.every(p=>p.position.y===.8&&p.rotation.x===0));
});

import {approach,startPoint} from '../public/js/tunnel-world.js';
import {regions as destinations} from '../public/js/island-rules.js';

test('all six entrances have distinct courses and safe return positions facing the arch',()=>{
  assert.deepEqual(doors.map(d=>d.region).sort(),[0,1,2,3,4,5]);
  for(const door of doors){
    const p=approach(door),r=destinations[door.region],start=startPoint(r);
    assert.equal(Math.hypot(p.x-door.x,p.z-door.z),9);
    assert.ok(Math.abs(p.x+9*Math.sin(p.heading)-door.x)<1e-6);
    assert.equal(p.z+9*Math.cos(p.heading),door.z);
    assert.ok(Math.hypot(start.x-r.x,start.z-r.z)<28);
  }
});

import {voyages} from '../public/js/voyages.js';

test('secret journeys have separate entrances clear of the six game tunnels',()=>{
  assert.equal(voyages.length,5);
  for(const v of voyages){
    assert.ok(Math.hypot(v.x,v.z+4.5)<125);
    for(const d of [...doors,...voyages.filter(p=>p!==v)])
      assert.ok(Math.hypot(v.x-d.x,v.z-d.z)>8);
  }
});

test('legacy saves remain readable and voyage milestones stay within their bounds',()=>{
  const w=newWorld('Voyager');
  assert.equal(readWorld(JSON.stringify(w)).voyages,undefined);
  const values=[0,1,2,3,4];
  assert.deepEqual(readWorld(JSON.stringify({...w,voyages:values})).voyages,values);
  for(const voyages of [null,{},[],[1,2,3,4,5],[0,-1,0,0,0],[1,2,3,3.2,4],[1,2,3,'3',4]])
    assert.throws(()=>readWorld(JSON.stringify({...w,voyages})),/Invalid voyage/);
});

import {friends,shards,people,routine,freshLife,validLife} from '../public/js/life-rules.js';
test('Willow residents follow a daily route and have distinct services',()=>{
  assert.equal(new Set(people.map(p=>p.shop)).size,7);
  for(const p of people){
    assert.ok(routine(p,0).sleep);
    assert.ok(!routine(p,540).sleep);
    assert.notEqual(routine(p,540).z,routine(p,765).z);
    for(let minute=0;minute<1440;minute++){
      const {x,z}=routine(p,minute);
      assert.ok(Math.hypot(x,z)<28);
    }
  }
});
test('one friend and one separate fragment in every original region',()=>{
  for(const r of destinations){
    for(const all of [friends,shards]){
      const marker=all[r.id];
      assert.ok(Math.hypot(marker.x-r.x,marker.z-r.z)<28);
      for(const d of doors)assert.ok(Math.hypot(marker.x-d.x,marker.z-d.z)>5);
    }
    const f=friends[r.id],a=shards[r.id];
    assert.ok(Math.hypot(f.x-a.x,f.z-a.z)>7);
  }
});
test('saved adoptions, exhibits and chapter rewards require valid progress',()=>{
  const w=newWorld('Paws');
  assert.equal(readWorld(JSON.stringify(w)).life,undefined);
  w.life={...freshLife(),active:4,adopted:16,fragments:63,chapter:2,halo:1,fish:7,wings:31};
  assert.deepEqual(readWorld(JSON.stringify(w)).life,w.life);
  for(const bad of [{active:0},{fragments:62},{chapter:1},{wings:32},{fish:8},{herbs:-1},{photo:'https://example.com/photo'}]){
    assert.ok(!validLife({...w.life,...bad}));
    assert.throws(()=>readWorld(JSON.stringify({...w,life:{...w.life,...bad}})),/village/);
  }
});
test('new furnishings rotate on the builder grid and shared layouts omit private pictures',async()=>{
  const {furniture,pack,pose,placeOK,unpack}=await import('../public/js/island-rules.js');
  const w={owned:['deck','walls',...Object.keys(furniture)],layout:{},life:{photo:'private'}};
  for(const id of Object.keys(furniture)){
    const [x,z]=pose(w,id);w.layout[id]=[x*2,z*2,1,0];assert.ok(placeOK(w,id,w.layout[id]));
  }
  const payload=pack(w,w.owned);
  assert.ok(!payload.join().includes('private'));
  assert.deepEqual(unpack(payload).layout,w.layout);
});

import {arcades,stats as exploreStats,threshold as xpThreshold,levelOf,recordWin} from '../public/js/explore-rank.js';

test('Explore levels credit legacy progress per save and cap at 100',()=>{
  const w=newWorld('Old');
  assert.equal(exploreStats(w).level,1);
  w.yarn=25;
  const loaded=readWorld(JSON.stringify(w));
  assert.equal(exploreStats(loaded).xp,210);
  assert.equal(exploreStats(loaded).badges,1);
  assert.equal(exploreStats(newWorld('Other')).xp,0);
  for(let n=2;n<=100;n++){
    assert.equal(levelOf(xpThreshold(n)-1),n-1);
    assert.equal(levelOf(xpThreshold(n)),n);
  }
  assert.equal(levelOf(1e8),100);
});

test('Arcade records survive reload, reject invalid data and enforce per-game cooldowns',()=>{
  const w=newWorld('Arcade');
  assert.equal(new Set(arcades.map(d=>d.id)).size,20);
  assert.ok(recordWin(w,0,20,1000));
  assert.equal(recordWin(w,0,4,45999),false);
  assert.ok(recordWin(w,0,12,46000));
  for(let i=1;i<10;i++)assert.ok(recordWin(w,i,18,46000));
  w.bestTimes={0:20,1:10,2:25,3:32,4:17,5:8};
  const loaded=readWorld(JSON.stringify(w));
  assert.equal(loaded.wins,11);
  assert.equal(loaded.arcade[0].best,12);
  assert.equal(exploreStats(loaded).games,16);
  assert.equal(exploreStats(loaded).badges,3);
  w.arcade[0].best=-1;
  assert.throws(()=>readWorld(JSON.stringify(w)));
});

import {laneSlope,laneHit} from '../public/js/arcade.js';

test('aimed bowling can split the rack, strike or miss, regardless of frame rate',()=>{
  const rack=[];
  for(let r=0;r<4;r++)for(let j=0;j<=r;j++)rack.push({x:(j-r/2)*2.2,z:-7-r*2.24});
  const hit=(origin,aim)=>pin=>laneHit(origin,laneSlope(origin,aim),pin);
  const left=hit(0,-1.7),right=hit(0,1.7);
  assert.ok(rack.every(p=>left(p)||right(p)));
  assert.ok(rack.some(p=>left(p)&&!right(p)));
  assert.ok(rack.every(hit(0,.6)));
  assert.ok(rack.some(p=>!hit(5,5)(p)));
  assert.ok(laneSlope(3,-1)<0);
});

test('the extended shore saves without affecting Arena, and releasing pets preserves XP',()=>{
  const w=newWorld('Shore');
  w.player.x=136;w.player.z=0;
  w.life={...freshLife(),active:1,adopted:3};
  const before=exploreStats(w);
  w.life={...w.life,active:-1,adopted:0,metFriends:3};
  assert.deepEqual(exploreStats(readWorld(JSON.stringify(w))),before);
  assert.equal(ISLAND_RADIUS,128);
  assert.equal(EXPLORE_RADIUS,144);
  assert.throws(()=>readWorld(JSON.stringify({...w,player:{...w.player,x:145}})));
  assert.equal(validLife({...w.life,metFriends:64}),false);
});

import {freshHaven,validHaven,tend,opens,skills} from '../public/js/haven-rules.js';
test('garden beds survive saves and pay only once after watering',()=>{
  const w=newWorld('Grow');
  const h=w.haven=freshHaven();
  assert.ok(validHaven(h));
  assert.equal(tend(h,0,0,10,false),'Planted');
  assert.equal(tend(h,0,1,11,false),'Watered');
  assert.equal(tend(h,0,0,90010,false),undefined);
  const loaded=readWorld(JSON.stringify(w)).haven;
  assert.equal(tend(loaded,0,0,90011,false),'Harvested');
  assert.equal(loaded.basket[0],2);
  assert.equal(tend(loaded,0,4,90012,false),undefined);
  assert.equal(loaded.basket[0],2);
  tend(h,1,0,10,true);tend(h,1,0,11,true);
  assert.ok(h.beds[1].ready<h.beds[0].ready);
  tend(h,1,0,90011,true);
  assert.equal(h.basket[0],3);
  h.beds[2]={crop:6,ready:0,planted:0};
  assert.throws(()=>readWorld(JSON.stringify(w)));
});
test('an underground gate is always open, two are weather dependent',()=>{
  assert.ok(opens(0,'Clear')&&opens(1,'Rain')&&opens(1,'Mist')&&opens(2,'Breeze')&&opens(2,'Snow'));
  assert.ok(!opens(1,'Snow')&&!opens(2,'Rain'));
  assert.deepEqual(skills.map(s=>s[0]),[5,10,15,20,25,30,40,50,75,100]);
});

test('shared trophy, aquarium and market displays omit private local inventories',async()=>{
  const {pack,unpack}=await import('../public/js/island-rules.js');
  const w=newWorld('Secret');
  w.owned=['deck','walls','tank','butterfly','trophies'];
  w.life={...freshLife(),fish:5,wings:3};
  w.haven={...freshHaven(),relics:15};
  const data=pack(w,w.owned);
  assert.deepEqual(unpack(data).display,[5,3,1,14]);
  assert.doesNotMatch(data.join(),/Secret|basket|meals|bonds/);
  assert.throws(()=>unpack(['tank','@{"_show":[88,0,0,0]}']));
});

import {seasonAt,validStory} from '../public/js/afterglow.js';
test('original arcade records migrate in order without using the underground course id',()=>{
  const w=newWorld('Veteran');
  w.arcade=Array(10).fill(null);w.arcade[9]={until:2000,wins:3,best:5};
  const upgraded=readWorld(JSON.stringify(w));
  assert.equal(upgraded.arcade.length,20);
  assert.ok(recordWin(upgraded,19,20,20000));
  assert.equal(upgraded.arcade[9].best,5);
  assert.ok(arcades.every(d=>d.id!==28&&d.id<39));
});
test('festival calendar covers six themes, validates unlocks and bounds private photos',()=>{
  assert.equal(new Set(Array.from({length:12},(_,i)=>seasonAt(Date.UTC(2026,i,1)))).size,6);
  const s={badges:1,hat:0,step:0,follow:false,legend:false,pics:[],halo:false};
  assert.ok(validStory(s));
  for(const change of [{follow:true},{hat:2},{step:6},{pics:['https://example.org/image']},{pics:Array(7).fill('data:image/jpeg;base64,ABC=')}]){
    assert.equal(validStory({...s,...change}),false);
  }
});

test('all six careers require ordered stops, correct district and delay, and pay once',async()=>{
  const {jobs,spots,trade,wallet,validWallet,stockFor}=await import('../public/js/town-rules.js');
  const a=wallet(),at=i=>({x:spots[i][1],z:spots[i][2],course:spots[i][3]??41});
  let now=1800000000000;
  for(const [item,[,steps]] of jobs.entries()){
    assert.equal(trade(a,{op:'start',item},at(0),now),undefined);
    for(const [step,[site]] of steps.entries()){
      const work={op:'work',step,item};
      assert.ok(trade(a,work,at(site),now));
      now+=15000;
      assert.ok(trade(a,work,{course:-1,x:0,z:0},now));
      assert.equal(trade(a,work,at(site),now),undefined);
      assert.ok(trade(a,work,at(site),now));
      assert.ok(validWallet(a));
    }
  }
  assert.equal(a.crystals,2);
  assert.deepEqual(a.done,[1,1,1,1,1,1]);
  for(const [i,item] of stockFor(now).entries()){
    assert.ok(trade(a,{op:'buy',item},at(0),now));
    assert.equal(trade(a,{op:'buy',item},at(i+2),now),undefined);
    assert.ok(validWallet(a));
    assert.ok(trade(a,{op:'buy',item},at(i+2),now));
    assert.equal(trade(a,{op:'resell',item},at(0),now),undefined);
    assert.ok(trade(a,{op:'resell',item},at(0),now));
  }
  assert.notDeepEqual(stockFor(now),stockFor(now+604800000));
});

test('family growth, guardians, offline wallets and old Explore slots survive reload',async()=>{
  const {newWorld,readWorld}=await import('../public/js/explore.js');
  const {wallet,growth}=await import('../public/js/town-rules.js');
  const w=readWorld(JSON.stringify(newWorld('Legacy')));
  const k={parent:-1,name:'Miso',bond:1,born:1000,next:0,tricks:1,colour:42,patch:3,pattern:1};
  w.family={kids:[k],active:0,practice:wallet()};
  assert.deepEqual(readWorld(JSON.stringify(w)).family,w.family);
  assert.ok(growth(k,1000)<1);assert.equal(growth(k,172801000),1);
  k.parent=0;assert.throws(()=>readWorld(JSON.stringify(w)));
  k.parent=-1;w.family.practice.coins=-1;assert.throws(()=>readWorld(JSON.stringify(w)));
});

test('failed primary save preserves the earlier chapter recovery copy',async()=>{
  const {newWorld}=await import('../public/js/explore.js');
  const w=newWorld('Recovery'),old=JSON.stringify(w);
  w.legend={path:[0],step:0,star:-1,pitch:0,tracking:true,voice:true};
  const primary=JSON.stringify(w);
  const data={slot:primary,'slot.backup':old};
  const storage={getItem:k=>data[k],setItem(k,v){if(k==='slot')throw Error('quota');data[k]=v;}};
  w.legend.path.push(1);
  assert.throws(()=>writeSlot(storage,'slot',primary,JSON.stringify(w)),/quota/);
  assert.equal(data.slot,primary);assert.equal(data['slot.backup'],old);
});

test('all 20 venue orders are distinct and practice uses the same hazards',async()=>{
  const {arenaTheme}=await import('../public/js/bot-arena.js');
  const {arena}=setup();
  const orders=new Set();
  for(let seed=0;seed<20;seed++){
    const order=[1,2,3].map(round=>arenaTheme(seed,round));
    assert.equal(new Set(order).size,3);
    orders.add(order.join());
    for(const [i,id] of order.entries()){
      assert.ok(id>=0&&id<5);
      arena.setRound(6,i+1,90,id);
      assert.deepEqual(arena.layout,arenaLayout(6,i+1,id));
    }
  }
  assert.equal(orders.size,20);
});

test('bridge deck is continuous from either bank and leaves the ravine open',async()=>{
  const {terrainStep,walkHeight,rocks}=await import('../public/js/relief.js');
  for(const sign of [-1,1]){
    const cat={position:{x:61-13*sign,y:6,z:-103},velocity:{y:0},surface:6};
    for(let j=0;j<=104;j++){
      cat.position.x=61+sign*(j*.25-13);
      cat.surface=terrainStep(cat);
      assert.ok(cat.position.y>=5&&cat.position.y<6.3);
      assert.equal(cat.surface,cat.position.y);
    }
    for(let i=-10;i<=10;i++)assert.equal(walkHeight(61,-103+i,0),0);
  }
  let y=0;
  for(const r of rocks)assert.equal(y=walkHeight(r.x,r.z,y),r.h);
});
test('hills permit grounded pickups while bridge users cannot reach below',async()=>{
  const {claimDrop}=await import('../public/js/explore.js');
  const drops=[{x:-57,z:-103},{x:61,z:-103}];
  assert.ok(claimDrop(drops,0,{...drops[0],y:8}));
  assert.ok(!claimDrop(drops,1,{...drops[1],y:5.16}));
  assert.ok(claimDrop(drops,1,{...drops[1],y:0}));
});

test('the companion stays beside the player and four kitten slots rotate together behind them',async()=>{
  const {formation}=await import('../public/js/town-rules.js');
  const pos={x:47,z:-31};
  for(const yaw of [0,.4,Math.PI/2,Math.PI,5.3])for(let count=1;count<=4;count++){
    const group=[pos,formation(pos,yaw,-1,count)];
    for(let i=0;i<count;i++){
      const p=formation(pos,yaw,i,count);
      assert.ok(Math.abs((p.x-pos.x)*Math.sin(yaw)+(p.z-pos.z)*Math.cos(yaw)+4.45)<1e-8);
      for(const q of group)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>2.5);
      group.push(p);
    }
  }
});

test('kitten clocks include care and graduation preserves the family tree and active trick',async()=>{
  const {wallet,adulthood,countdown,graduate,validFamily}=await import('../public/js/town-rules.js');
  const kids=['Plum','Fig','Bean','Pip'].map((name,i)=>({name,parent:i-1,born:1000,colour:0x334455,patch:0xeeeeee,pattern:2,tricks:0,bond:0,next:0}));
  const f={practice:wallet(),kids,active:3};
  assert.ok(validFamily(f));
  assert.equal(countdown(kids[0],1000),'48:00:00');
  kids[0].bond=10;
  assert.equal(countdown(kids[0],1000),'26:24:00');
  assert.equal(countdown(kids[0],adulthood(kids[0])+5000),'00:00:00');
  graduate(f,0);
  assert.equal(f.alumni[0].name,'Plum');
  assert.equal(f.kids[0].guardian,'Plum');
  assert.equal(f.kids[1].parent,0);
  assert.equal(f.active,2);
  graduate(f,2);
  assert.equal(f.active,-1);
  assert.ok(validFamily(JSON.parse(JSON.stringify(f))));
});

test('both friendship routes have long legs with a task before each new leg',async()=>{
  for(const source of ['discovery-rules','afterglow']){
    const {trail}=await import('../public/js/'+source+'.js');
    assert.ok(trail.length>=5);
    for(let i=1;i<trail.length;i++)assert.ok(Math.hypot(trail[i].x-trail[i-1].x,trail[i].z-trail[i-1].z)>=27);
  }
});

test('fences clear both wings and furniture placement resolves old overlaps consistently for visitors',async()=>{
  const {layoutPlan,freeSpot,fenceLine,furniture,pack,unpack}=await import('../public/js/island-rules.js');
  const w={owned:['deck','loft','estate','window',...Object.keys(furniture)],layout:{bed:[0,-4,0,0]},hidden:[]};
  const plan=layoutPlan(w);
  assert.notDeepEqual(plan.bed,plan.sofa);
  assert.deepEqual(w.layout.bed,[0,-4,0,0]);
  assert.deepEqual(layoutPlan(unpack(pack(w,w.owned))),plan);
  assert.equal(freeSpot(w,'bed',[0,-4,0,0]),false);
  assert.equal(freeSpot(w,'bed',[0,-4,0,1]),true);
  const expanded={owned:['estate','bed'],layout:{},hidden:[]};
  assert.ok(freeSpot(expanded,'bed',[0,12,0,0]));
  expanded.owned.push('path');
  assert.equal(freeSpot(expanded,'bed',[0,12,0,0]),false);
  for(const side of [-1,1]){
    assert.ok(fenceLine(k=>k==='solarium',side)>8.6);
    assert.ok(fenceLine(k=>['solarium','wing','pool'].includes(k),side)>13);
  }
});

test('Maine Coon coats preserve all saved selections and match the arena roster',async()=>{
  const {coats,defaultName}=await import('../public/js/maine-coats.js');
  const {VALID_BREED_IDS,BOT_PROFILES}=await import('../src/config/catalog.js');
  assert.deepEqual(VALID_BREED_IDS,['smokey','callie','scottish','siamese','persian','bengal','munchkin','mainecoon']);
  const names=Object.values(coats).map(([name])=>name);
  assert.equal(new Set(names).size,8);
  assert.deepEqual([defaultName,...BOT_PROFILES.map(p=>p.name)],names);
  for(const bot of BOT_PROFILES)assert.equal(coats[bot.breed][0],bot.name);
});

test('Maine Coon ships as one textured static GLB under the game mesh budget',async()=>{
  const {readFile}=await import('node:fs/promises');
  const file=await readFile(new URL('../public/maine-coon.glb',import.meta.url));
  assert.equal(file.toString('ascii',0,4),'glTF');
  assert.equal(file.readUInt32LE(4),2);
  assert.equal(file.readUInt32LE(8),file.length);
  const asset=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  assert.equal(asset.skins?.length||0,0);
  assert.equal(asset.animations?.length||0,0);
  assert.equal(asset.meshes.length,1);
  const [mesh]=asset.meshes[0].primitives;
  const faces=asset.accessors[mesh.indices].count/3;
  assert.ok(faces>0&&faces<40000);
  assert.ok(asset.accessors[mesh.attributes.TEXCOORD_0]);
  const tex=asset.materials[mesh.material].pbrMetallicRoughness.baseColorTexture;
  assert.ok(asset.bufferViews[asset.images[asset.textures[tex.index].source].bufferView]);
});

test('world packs contain the catalogued static models and all six companions',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {modelPacks}=await import('../public/js/world-models.js');
  const {companionModels}=await import('../public/js/creatures.js');
  const {friends}=await import('../public/js/life-rules.js');
  const fromPack=name=>readFile(new URL('../public/models/'+name,import.meta.url));
  const {packs,license}=JSON.parse(await fromPack('sources.json'));
  assert.equal(license,'CC0-1.0');
  const ids=new Set();
  let bytes=0;
  for(const name of modelPacks){
    const file=await fromPack(name+'.glb');
    bytes+=file.length;
    assert.equal(file.readUInt32LE(8),file.length);
    const data=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
    assert.equal(data.skins?.length||0,0);
    assert.equal(data.animations?.length||0,0);
    const models=data.scenes[0].nodes.map(i=>data.nodes[i].extras.asset);
    assert.deepEqual(models,packs[name].map(m=>m.id));
    for(const id of models){
      assert.ok(!ids.has(id),id);
      ids.add(id);
    }
  }
  assert.ok(bytes<14*1024*1024);
  assert.equal(ids.size,273);
  const animals=Object.values(packs).flat().filter(x=>x.page.includes('/animals/'));
  assert.equal(animals.length,16);
  for(const m of animals){
    assert.equal(m.tier,'high-detail');
    assert.ok(!m.source.includes('rigged'));
    assert.ok(!m.id.startsWith('cute-'));
  }
  for(const name of ['European Robin','Snowy Owl','Bald Eagle','Crow'])assert.ok(animals.some(m=>m.name===name));
  assert.equal(friends.length,companionModels.length);
  for(const id of companionModels)assert.ok(ids.has(id),id);
});

import {box,circle,sweep,spatialGrid} from '../public/js/solids.js';
import {chaseCamera,turn} from '../public/js/chase-camera.js';

test('a dash cannot tunnel through a thin fence, keeps tangential speed and clears it when high enough',()=>{
  const fence=box(2,0,.09,18,0,1.3);
  const v={x:15,y:0,z:4},p={x:10,y:0,z:4};
  sweep(p,-9,0,v,[fence]);
  assert.ok(Math.abs(p.x-1.115)<1e-6);
  assert.ok(Math.abs(p.z-4)<1e-6);
  assert.equal(v.x,0);assert.equal(v.z,4);
  p.y=1.5;p.x=10;
  sweep(p,-9,0,v,[fence]);
  assert.ok(Math.abs(p.x-10)<1e-6);
});

test('arch opening stays clear, crossing overhead panels stops a jump without pushing the cat out',()=>{
  const grid=spatialGrid();
  grid.add(circle(-2,0,.5,0,7));grid.add(circle(2,0,.5,0,7));
  grid.add({...box(0,0,6,2,4,5),ceiling:true});
  const v={x:0,y:4,z:9},p={x:0,y:1.8,z:3};
  sweep(p,0,-3,v,grid.at);
  assert.ok(Math.abs(p.z-3)<1e-6);
  assert.equal(p.y,4-2.56);assert.equal(v.y,0);
  grid.add(box(0,0,8,.3,0,5,Math.PI/4));
  const f=grid.fraction({x:0,y:2,z:-6},{x:0,y:2,z:6});
  assert.ok(f>.4&&f<.5);
});

test('camera retracts immediately, waits before returning, settles at idle and widens on sprint',()=>{
  const follow=chaseCamera(),p={x:1,y:0,z:0};
  const input={heading:0,tilt:.3,zoom:1,speed:0,aspect:1,offset:0,grounded:true};
  const frame=(fraction=1)=>follow(1/60,p,input,()=>fraction).end.z;
  const start=frame(),tight=frame(.2);
  assert.ok(tight<start*.21);
  assert.equal(frame(),tight);
  for(let i=0;i<180;i++)frame();
  assert.equal(frame(),start);assert.equal(frame(),start);
  input.sprint=true;input.speed=12;
  for(let i=0;i<120;i++)frame();
  assert.ok(frame()>1.11*start);
  input.reduced=true;
  for(let i=0;i<360;i++)frame();
  assert.equal(frame(),start);
  assert.ok(turn(3.13,-3.13,18,.016)>3.13);
  assert.ok(Math.abs(turn(0,1,15,1/30)-turn(turn(0,1,15,1/60),1,15,1/60))<1e-10);
});

test('Arena solid layout covers the same trunks and sweeper bases on both ends',()=>{
  for(let i=0;i<5;i++){
    const layout=arenaLayout(4,2,i);
    assert.equal(layout.solids.length,layout.trunks.length+layout.beams.length);
    assert.deepEqual(layout.solids,arenaLayout(4,2,i).solids);
    for(const {x,z} of layout.trunks.concat(layout.beams)){
      assert.ok(layout.solids.some(b=>b.x===x&&b.z===z&&b.bottom===0&&b.top>1));
    }
  }
});

test('Orchard interior fits a full-size cat, including on the diagonal upstairs',async()=>{
  const {sizes,STOREY,layoutPlan,pose,furniture,edgeDistance,pack,unpack}=await import('../public/js/island-rules.js');
  const room={owned:['deck','walls','roof','window','loft',...Object.keys(furniture)],layout:{bed:[0,-1,1,1]},hidden:[]};
  assert.ok(sizes.bed[0]>.996*4.65*1.1+2);
  assert.ok(sizes.sofa[1]+3.6<STOREY);
  const [x,z,yaw,f]=pose(room,'bed');
  assert.equal(f,1);assert.equal(yaw,Math.PI/4);
  const p={x:x+4.1*Math.sin(yaw),z:z+4.1*Math.cos(yaw)};
  assert.ok(Math.abs(edgeDistance(p,'bed',x,z,yaw)-1.05)<1e-6);
  assert.deepEqual(layoutPlan(unpack(pack(room,room.owned))),layoutPlan(room));
  const deck=box(0,0,21.5,13.65,STOREY-.16,STOREY+.04);
  const feet={x:1,y:STOREY,z:2};
  sweep(feet,0,0,{x:2,y:0,z:1},[deck]);
  assert.ok(Math.abs(feet.x-1)<1e-6&&Math.abs(feet.z-2)<1e-6);
});

test('Maine Coon rolls onto the cushion and returns to standing after a coat swap',async()=>{
  const {restHeight}=await import('../public/js/island-rules.js');
  function vector(x=0,y=0,z=0){
    return {x,y,z,clone(){return vector(this.x,this.y,this.z);},copy(p){this.set(p.x,p.y,p.z);},
      set(x,y,z){Object.assign(this,{x,y,z});},setScalar(n){this.set(n,n,n);}};
  }
  const joint=()=>({position:vector(0,1,0),rotation:vector(),scale:vector(1,1,1)});
  const cat={maine:true,visualGroup:joint(),headGroup:joint(),tailGroup:joint(),paws:Array.from({length:4},joint),eyeGroup:joint()};
  const rig=poseController(cat);
  for(const scale of [.86,1.04,1.1]){
    cat.breedScale=scale;cat.headGroup=joint();cat.paws=Array.from({length:4},joint);
    const rest={id:'bed',yaw:Math.PI*.75,start:0,end:63.7,entry:{turn:.4,duration:.59}};
    rig.pose(rest,2.2);
    assert.equal(cat.visualGroup.rotation.z,-Math.PI/2);
    assert.ok(cat.eyeGroup.scale.y<.02&&cat.headGroup.rotation.x>.5);
    assert.ok(Math.abs(cat.visualGroup.position.y-restHeight.bed-.355*scale)<.00001);
    rig.release();rig.pose(rest,rest.end-.3);
    assert.ok(Math.abs(cat.visualGroup.rotation.z)<1e-8);
    assert.ok(cat.eyeGroup.scale.y>.95);
    rig.release();assert.equal(cat.homePose,null);assert.equal(cat.headGroup.position.y,1);
    const ground={id:'ground',yaw:1.4,start:0};
    rig.pose(ground,3);
    assert.equal(cat.homePose[2],1);
    assert.equal(cat.visualGroup.rotation.y,1.4);
    assert.equal(cat.visualGroup.scale.y,scale);
    assert.equal(cat.visualGroup.position.y,0);
    assert.ok(cat.paws[2].rotation.x<-.9);
    rig.release();assert.equal(cat.homePose,null);
    assert.equal(cat.paws[2].rotation.x,0);
    rig.pose({...rest,id:'mat'},3);
    assert.equal(cat.homePose[1],1);
    assert.ok(Math.abs(cat.visualGroup.position.y+.178*4.65*scale-restHeight.mat)<.00001);
    rig.release();
    rig.pose({...rest,id:'bowls',end:5},1.7);
    assert.equal(cat.motion[0],1);
    assert.ok(cat.headGroup.rotation.x>1&&cat.headGroup.position.y<.1);
    assert.ok(cat.headGroup.position.z>0);
    rig.release();assert.equal(cat.motion,null);assert.equal(cat.headGroup.position.z,0);
  }
});

import {flightAge,flightStart} from '../public/js/flight.js';
import {mealPosition} from '../public/js/island-rules.js';
import {collection,changeCareer,today} from '../public/js/career.js';

test('birds have a shared server clock and start 10–15 minutes apart',()=>{
  for(let i=2000000;i<2000500;i++){
    const start=flightStart(i),interval=flightStart(i+1)-start;
    assert.ok(interval>=600&&interval<=900);
    assert.equal(flightAge(1000*start),0);
    assert.equal(flightAge(1000*start+19000),19);
    assert.equal(flightAge(1000*(start+interval)-1000),interval-1);
  }
});

test('retired colour purchases do not change the cat or break owned charms',()=>{
  const c=today({skin:'dusk',owned:['dusk','wings'],accessory:'wings'});
  assert.equal(c.skin,'none');
  assert.deepEqual(collection.map(x=>x.id),['bow','wings','orbit']);
  assert.throws(()=>changeCareer(c,800,{type:'buy',id:'tide'}),/UNKNOWN_ITEM/);
  assert.equal(changeCareer(c,0,{type:'wear',id:'wings'}).delta,0);
});

test('the dish stays under the muzzle on both floors at every rotation',()=>{
  for(const floor of [0,1])for(let r=0;r<8;r++)for(const scale of [.86,1,1.1]){
    const w={owned:['deck','walls','loft','bowls'],layout:{bowls:[0,0,r,floor]}};
    const {x,z,yaw,bx,bz}=mealPosition(w,{x:0,z:-5},scale,floor);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    assert.ok(Math.abs(bx-x-scale*(2.1*s+.12*c))<.001);
    assert.ok(Math.abs(bz-z-scale*(2.1*c-.12*s))<.001);
  }
});

import {mouseLook} from '../public/js/chase-camera.js';
function lookHarness(coarse=false){
  let canPlay=true,turns=0,requests=0,hint;
  const win=new EventTarget(),doc=new EventTarget();
  win.matchMedia=()=>({matches:coarse});
  doc.defaultView=win;doc.hasFocus=()=>true;
  const canvas=new EventTarget();canvas.ownerDocument=doc;
  const lock=target=>{
    doc.pointerLockElement=target;
    doc.dispatchEvent(new Event('pointerlockchange'));
  };
  canvas.requestPointerLock=()=>{requests++;lock(canvas);};
  doc.exitPointerLock=()=>lock(null);
  const control=mouseLook(canvas,()=>canPlay,dx=>turns+=dx,p=>hint=p);
  const move=(movementX=12,movementY=0,clientX=0,clientY=0)=>
    doc.dispatchEvent(Object.assign(new Event('mousemove'),{movementX,movementY,clientX,clientY}));
  return {control,canvas,move,lock,menu(open){canPlay=!open;control.sync();},
    state(){return {locked:doc.pointerLockElement===canvas,turns,requests,hint};}};
}

test('mouse look starts with gameplay and Tab remains paused through menus and clicks',()=>{
  const {control,canvas,move,menu,state}=lookHarness();
  control.start();move(-745,-334);move();
  assert.deepEqual(state(),{locked:true,turns:12,requests:1,hint:false});
  control.toggle();move();
  canvas.dispatchEvent(Object.assign(new Event('pointerdown'),{button:0,pointerType:'mouse'}));
  menu(true);menu(false);move();
  assert.deepEqual(state(),{locked:false,turns:12,requests:1,hint:true});
  control.toggle();move(-430,-330,430,330);move();
  assert.deepEqual(state(),{locked:true,turns:24,requests:2,hint:false});
  menu(true);move();assert.equal(state().locked,false);
  menu(false);move();
  assert.deepEqual(state(),{locked:true,turns:36,requests:3,hint:false});
});

test('Escape and browser denial do not cause repeated pointer requests',()=>{
  const {control,canvas,lock,state}=lookHarness();
  control.start();lock(null);
  for(let i=0;i<100;i++)control.sync();
  assert.deepEqual(state(),{locked:false,turns:0,requests:1,hint:true});
  let denied=0;
  canvas.requestPointerLock=()=>{denied++;throw Error('Unavailable');};
  control.toggle();
  for(let i=0;i<100;i++)control.sync();
  assert.equal(denied,1);
  const touch=lookHarness(true);touch.control.start();
  assert.equal(touch.state().requests,0);
});

test('stairs connect both cottage floors continuously with level landings and opposite climbing poses',async()=>{
  const {stairs,STOREY,stairHeight,stairLanding,stairPose}=await import('../public/js/island-rules.js');
  let previous=0;
  for(let i=0;i<=120;i++){
    const z=stairs.landing*(1-i/60),h=stairHeight(z);
    assert.ok(h>=previous&&h-previous<.1);
    previous=h;
    const up=stairPose(z,false),down=stairPose(z,true);
    assert.equal(up.pitch,-down.pitch);
    assert.equal(up.lift,down.lift);
    if(i===60){assert.equal(h,STOREY/2);assert.ok(up.pitch<-.6);}
  }
  for(const up of [false,true]){
    const {x,z,surface}=stairLanding(up);
    assert.equal(x,stairs.x);
    assert.equal(surface,up?STOREY:0);
    assert.equal(stairHeight(z+7),surface);
    assert.equal(stairPose(z+7,up).lift,0);
    assert.ok(Math.abs(z+7)-stairs.run/2>.84);
  }
});

test('second floor clears old furniture from the steps and reserves both landings without overwriting edits',async()=>{
  const {stairs,layoutPlan,freeSpot,pack,unpack}=await import('../public/js/island-rules.js');
  const room={owned:['deck','walls','roof','pole'],layout:{pole:[16,0,0,0]},hidden:[]};
  assert.deepEqual(layoutPlan(room).pole,[16,0,0,0]);
  room.owned.push('loft');
  assert.ok(layoutPlan(room).pole[0]/2+1.45<stairs.x-stairs.width/2);
  for(const f of [0,1]){
    for(const z of [-9,0,9])assert.equal(freeSpot(room,'pole',[16,z,0,f]),false);
    assert.ok(freeSpot(room,'pole',[0,0,0,f]));
  }
  assert.deepEqual(layoutPlan(unpack(pack(room,room.owned))),layoutPlan(room));
  assert.deepEqual(room.layout.pole,[16,0,0,0]);
});

test('five nursery clocks continue offline, unlock exactly once and permit swapping or resting',async()=>{
  const {nests,advance,validWild,freshWild,eggPhase,hour,remaining}=await import('../public/js/wild-rules.js');
  const time=1800000000000;
  let s=freshWild();
  assert.deepEqual(nests.map(e=>e.h),[.5,2,6,12,24]);
  for(const {i,h} of nests){
    assert.equal(advance(s,'pet',i,time),null);
    assert.equal(advance(s,'nest',i,time),null);
    assert.equal(advance(s,'find',i,time),0);
    assert.equal(advance(s,'find',i,time),null);
    assert.equal(eggPhase(s,i,time),'carried');
    assert.equal(advance(s,'nest',i,time),0);
    assert.equal(s.eggs[i],time+h*hour);
  }
  assert.equal(remaining(s.eggs[4]-time),'24:00:00');
  s=JSON.parse(JSON.stringify(s));
  for(const {i,h} of nests){
    const ready=time+h*hour;
    assert.equal(eggPhase(s,i,ready-1),'incubating');
    assert.equal(advance(s,'hatch',i,ready-1),null);
    assert.equal(eggPhase(s,i,ready),'ready');
    assert.equal(advance(s,'hatch',i,ready),40);
    assert.equal(advance(s,'hatch',i,ready),null);
    assert.equal(s.pet,i);assert.ok(validWild(s));
  }
  advance(s,'pet',0,time);assert.equal(s.pet,0);
  advance(s,'pet',0,time);assert.equal(s.pet,-1);
  assert.equal(s.hatched,31);
});

test('wildlife encounters persist through recovery, release and daily gift cooldowns',async()=>{
  const {rescues,advance,validWild,freshWild,rescueStep,hour,day}=await import('../public/js/wild-rules.js');
  let s=freshWild();
  const time=1800000000000;
  for(const {i,steps} of rescues){
    for(const step of steps){
      assert.equal(rescueStep(s,i,time).label,step.label);
      assert.equal(advance(s,'rescue',i,time),0);
      assert.ok(validWild(s));
    }
    s=JSON.parse(JSON.stringify(s));
    assert.equal(rescueStep(s,i,time+29999).waiting,true);
    assert.equal(advance(s,'rescue',i,time+29999),null);
    const release=time+30000;
    assert.equal(advance(s,'rescue',i,release),80);
    assert.equal(advance(s,'rescue',i,release+hour-1),null);
    assert.equal(advance(s,'rescue',i,release+hour),25);
    assert.equal(advance(s,'rescue',i,release+hour+day-1),null);
    assert.equal(advance(s,'rescue',i,release+hour+day),25);
    assert.ok(validWild(s));
  }
});

test('grown kittens remember their guardian, learned tricks, profession and visits across saves',async()=>{
  const {graduate,wallet,validFamily}=await import('../public/js/town-rules.js');
  const {grown,day}=await import('../public/js/wild-rules.js');
  const f={kids:[],practice:wallet(),active:-1};
  const time=1800000000000;
  for(let i=0;i<3;i++){
    f.kids.push({name:'Mochi '+i,colour:12,patch:24,pattern:2,guardian:'Eve',bond:8,tricks:4});
    graduate(f,0,time);
    const k=JSON.parse(JSON.stringify(f.alumni[i]));
    assert.equal(k.job,i);
    assert.equal(grown(k,i).guardian,'Eve');
    assert.match(grown(k,i).memory,/bow/);
    assert.equal(grown(k,i).due,time+day);
    k.lastVisit=time+day;
    assert.equal(grown(k,i).due,time+4*day);
  }
  assert.ok(validFamily(f));
  f.alumni[0].job=3;assert.equal(validFamily(f),false);
});

test('dream keepsakes cannot be equipped early or award points twice and old slots still load',async()=>{
  const {newWorld,readWorld}=await import('../public/js/explore.js');
  const {advance,dreams,day,freshWild}=await import('../public/js/wild-rules.js');
  const w=newWorld('Old cottage');
  assert.equal(readWorld(JSON.stringify(w)).wild,undefined);
  const s=w.wild=freshWild();
  for(const i of dreams.keys()){
    assert.equal(advance(s,'display',i,day),null);
    assert.equal(advance(s,'dream',i,day),65);
    assert.equal(advance(s,'dream',i,day),0);
    assert.equal(advance(s,'display',i,day),0);
    assert.equal(s.decor,-1);
  }
  assert.equal(advance(s,'gift',0,day),15);
  assert.equal(advance(s,'gift',0,day+1),null);
  assert.deepEqual(readWorld(JSON.stringify(w)).wild,s);
  for(const patch of [{found:32},{hatched:1},{eggs:[0]},{pet:null},{decor:9},{progress:[1,3,5,3,1]},{cache:[1,0,0,0,0]}]){
    assert.throws(()=>readWorld(JSON.stringify({...w,wild:{...s,...patch}})),/wildlife/);
  }
});

test('train follows island midnight, rotates through all stations and ends boarding after 90 seconds',async()=>{
  const {timetable,period}=await import('../public/js/crossing-rules.js');
  assert.deepEqual(Array.from({length:6},(_,i)=>timetable(period*i).stop),[0,1,2,3,4,0]);
  assert.equal(timetable(period-1).seconds,1);
  assert.equal(timetable(89999).open,true);
  assert.equal(timetable(90000).open,false);
});

test('village deeds, staff, tree growth, friend visits and income survive save and reject invalid changes',async()=>{
  const {newWorld,readWorld}=await import('../public/js/explore.js');
  const {newCrossing,develop,recordVisit,treeStage,period,rent,lots}=await import('../public/js/crossing-rules.js');
  const w=newWorld('Rise'),now=1800000000000,h=3600000;
  assert.equal(readWorld(JSON.stringify(w)).crossing,undefined);
  const s=w.crossing=newCrossing();
  for(const [i,[,,cost]] of lots.entries()){
    assert.equal(develop(s,'build',i,now),null);
    assert.equal(develop(s,'land',i,now),-25);
    assert.equal(develop(s,'hire',i,now),null);
    assert.equal(develop(s,'build',i,now),-cost);
    assert.equal(develop(s,'hire',i,now),-40);
    assert.equal(develop(s,'hire',i,now),null);
  }
  assert.equal(rent(s,now+50*h),16*lots.length);
  assert.equal(develop(s,'collect',0,now+50*h),16*lots.length);
  assert.equal(develop(s,'collect',0,now+50*h),null);
  assert.equal(develop(s,'tree',2,now),-10);
  assert.equal(treeStage(s.trees[2],now),1);assert.equal(treeStage(s.trees[2],now+h),1);
  for(const [hours,stage] of [[24,2],[48,3],[71,3],[72,4],[500,4]])
    assert.equal(treeStage(s.trees[2],now+hours*h),stage);
  assert.ok(recordVisit(s,1,now));assert.equal(recordVisit(s,1,now+period-1),false);
  assert.ok(recordVisit(s,1,now+period));
  assert.deepEqual(readWorld(JSON.stringify(w)).crossing,s);
  for(const patch of [{built:0},{land:3},{pay:[]},{decor:[8]},{vaults:99},{trees:[-1,0,0]}])
    assert.throws(()=>readWorld(JSON.stringify({...w,crossing:{...s,...patch}})),/island history/);
});

test('the castle swaps its rooms and the final route cycles through four saved mysteries',async()=>{
  const {castlePlan,newCrossing,lostIsle,validCrossing}=await import('../public/js/crossing-rules.js');
  const a=castlePlan(1),b=castlePlan(2);
  assert.equal(a.rooms.find(r=>r.library).x,b.rooms.find(r=>!r.library).x);
  assert.deepEqual(a,castlePlan(3));
  const s=newCrossing(),first=lostIsle(s);
  const names=new Set();
  for(let i=0;i<4;i++){
    const [name,,,,,item,clue]=lostIsle(JSON.parse(JSON.stringify(s)));
    assert.ok(item&&clue);names.add(name);s.isles=i+1;assert.ok(validCrossing(s));
  }
  assert.equal(names.size,4);assert.deepEqual(lostIsle(s),first);
  assert.equal(validCrossing({...s,isles:-1}),false);
});

test('forecasts follow regional rain phases, day and night, seasons and snow melt',async()=>{
 const {forecast,seasonTime}=await import('../public/js/immersion-rules.js');
 assert.equal(forecast(0).night,true);
 assert.equal(forecast(344999).storm,false);
 assert.equal(forecast(345000).storm,true);
 assert.equal(forecast(345000).until,510000);
 assert.equal(forecast(510000).storm,false);
 assert.equal(forecast(600000).weather,'Rainbow');
 assert.equal(forecast(1545000).snow,.5);
 assert.equal(forecast(1800000).snow,1);
 assert.equal(forecast(1860000).snow,0);
 assert.deepEqual([0,1,2,3,4].map(i=>forecast(i*seasonTime).season),[0,1,2,3,0]);
});
test('habits develop independently of chosen personality and malformed slots fail validation',async()=>{
 const {newWorld,readWorld}=await import('../public/js/explore.js');
 const {freshMind,dominant,learn}=await import('../public/js/immersion-rules.js');
 const w=newWorld('Paws');assert.ok(readWorld(JSON.stringify(w)));
 const m=w.mind=freshMind();
 for(let i=0;i<7;i++){
   m.scores.fill(0);learn(m,i);learn(m,i);assert.equal(dominant(m),-1);
   learn(m,i);assert.equal(dominant(readWorld(JSON.stringify(w)).mind),i);
 }
 for(let j=0;j<200;j++)learn(m,1);
 assert.equal(dominant(m),1);
 for(const patch of [{scores:[1]},{track:4},{scores:[-1,2,2,2,2,2,2]},{cache:-2},{roofs:1.1}])
  assert.throws(()=>readWorld(JSON.stringify({...w,mind:{...m,...patch}})),/personality/);
});
test('each rooftop is landable, missed jumps catch within one metre and never lift from the street',async()=>{
 const {roofs,landing}=await import('../public/js/immersion-rules.js');
 for(const [i,[x,z,w,d,y]] of roofs.entries()){
   assert.equal(landing({x,y,z},y+.1,-2).i,i);
   assert.ok(landing({x:x+w/2+.6,y,z},y+.1,-1).pull);
   assert.equal(landing({x:x+w/2+1.2,y,z},y+.1,-1),undefined);
   assert.equal(landing({x,y:0,z},0,0),undefined);
   assert.equal(landing({x,y,z},y+.1,2),undefined);
 }
});

test('Pip rotates stock and can only charge for a find once',async()=>{
 const {freshTrail,schedule,quote,day}=await import('../public/js/trail-rules.js');
 const seen=new Set(),places=new Set();
 for(let n=0;n<120;n++){
   const ms=(20430+n)*day,a=schedule(ms),i=a.stock[0],s=freshTrail();
   assert.deepEqual(schedule(ms+day-1).stock,a.stock);
   assert.equal(new Set(a.stock).size,5);places.add(a.place);
   a.stock.forEach(id=>seen.add(id));
   assert.equal(quote(s,ms,i,0),false);
   assert.equal(quote(s,ms,i,90),true);
   assert.equal(quote(s,ms,i,90),false);
   assert.equal(s.sales,1);
 }
 assert.equal(places.size,6);assert.equal(seen.size,8);
});
test('old Explore slots load and invalid room layouts fail before spawning',async()=>{
 const {newWorld,readWorld}=await import('../public/js/explore.js');
 const {freshTrail,validTrail}=await import('../public/js/trail-rules.js');
 const w=newWorld('Mocha');
 assert.ok(readWorld(JSON.stringify(w)));
 w.trails=freshTrail();assert.ok(readWorld(JSON.stringify(w)));
 for(const item of [[0,99,1,0,0],[3,4,0,0,0],[0,3,0,0,8],[0,1,10,5,1],[0,1,1.4,5,0]]){
   w.trails.house.items=[item];assert.equal(validTrail(w.trails),false);
   assert.throws(()=>readWorld(JSON.stringify(w)),/trail/);
 }
});
test('relief rewards expire and titles stay unlocked without duplicate announcements',async()=>{
 const {freshTrail,rescue,reputation,interval}=await import('../public/js/trail-rules.js');
 const s=freshTrail();
 for(let i=0;i<9;i++){
   assert.equal(rescue(s,i,i*interval),65);assert.equal(rescue(s,i,i*interval),0);
 }
 assert.equal(rescue(s,9,10*interval),0);assert.equal(s.help,63);
 assert.deepEqual(reputation(s),['Nine Lives']);
 Object.assign(s,{stations:7,story:4,visitor:7,nights:3,sales:4});assert.equal(reputation(s).length,5);
 assert.equal(s.titles,63);assert.deepEqual(reputation(s),[]);
});
test('steering, braking, lift and coast boundaries hold at multiple frame rates',async()=>{
 const {drive}=await import('../public/js/trail-rules.js');
 for(const fps of [30,60,120])for(const kind of [0,1,2,3,4,6]){
   const v={x:0,z:0,yaw:0,y:0,lift:0,speed:0,time:0,kind};
   for(let i=0;i<fps;i++)drive(v,{x:.25,z:-.95,amount:1},1/fps);
   assert.ok(v.x>0&&v.z<0&&v.speed>8);if(kind===6)assert.ok(v.y>1);
   const prev=v.speed;
   drive(v,{x:0,z:1,amount:1},1/fps);assert.ok(v.speed<prev);
   for(let i=0;i<fps*5;i++)drive(v,{x:0,z:-1,amount:1},1/fps);
   assert.ok(Math.hypot(v.x,v.z)<=26.001);
 }
});

test('old trail slots open without city data, and legendary companions require progress',async()=>{
 const {newCity,visit,seasonAlert}=await import('../public/js/district-rules.js');
 const {validTrail,freshTrail}=await import('../public/js/trail-rules.js');
 const save=freshTrail();
 assert.ok(validTrail(save));
 const v=save.city=newCity();
 assert.ok(visit(v,0,1000));assert.equal(visit(v,0,1001),false);
 assert.equal(v.bonds[0],1);
 visit(v,1,1001);assert.equal(v.rivals,1);
 v.pet=0;assert.ok(!validTrail(save));v.restored=1;assert.ok(validTrail(save));
 v.trust=6;assert.ok(!validTrail(save));
 assert.deepEqual(Array.from({length:6},(_,i)=>seasonAlert(i*600000).type),[0,1,2,3,4,0]);
});

test('the shadow camera holds still for small steps and follows distant players',async()=>{
 const {lightCell}=await import('../public/js/cinema.js');
 assert.deepEqual(lightCell({x:78,z:-39}),{x:80,z:-40});
 assert.deepEqual(lightCell({x:79,z:-41}),{x:80,z:-40});
 assert.deepEqual(lightCell({x:90,z:-48}),{x:88,z:-48});
});

async function regionalMarket(){
 const {transact}=await import('../src/exchange.js');
 const book={cats:{},offers:[]};
 return (user,op,args={},offset=0,pose=null)=>transact(book,user,user,{kind:'commons',op,...args},pose,null,3000000+offset);
}

test('the auction reserves goods, refunds outbid players and settles exactly once',async()=>{
 const act=await regionalMarket();
 const {auctions,stock}=act('A','offer',{item:0});
 const {id}=auctions[0];
 assert.equal(stock[0],0);
 assert.ok(act('A','bid',{id,price:1}).error);
 assert.equal(act('B','bid',{id,price:5}).coins,25);
 assert.ok(act('C','bid',{id,price:5}).error);
 assert.equal(act('C','bid',{id,price:6}).coins,24);
 assert.equal(act('B','view').coins,30);
 assert.equal(act('A','view',{},180000).coins,36);
 assert.equal(act('C','view',{},180001).stock[0],2);
 assert.equal(act('A','view',{},180002).coins,36);
 assert.equal(act('A','offer',{item:1},180003).stock[1],0);
 assert.equal(act('A','view',{},360004).stock[1],1);
});

test('clinic deliveries reject the arcade, wrong map, expiry and repeated claims',async()=>{
 const act=await regionalMarket();
 const {clinic}=await import('../public/js/district-rules.js');
 act('A','accept');
 assert.ok(act('A','deliver',{},1000,{...clinic,z:-15}).error);
 assert.ok(act('A','deliver',{},1000,{...clinic,course:-1}).error);
 assert.ok(act('A','deliver',{},180000,clinic).error);
 assert.ok(act('A','accept',{},180001).delivery);
 assert.equal(act('A','deliver',{},180002,clinic).coins,52);
 assert.ok(act('A','deliver',{},180003,clinic).error);
 assert.ok(act('A','accept',{},180004).error);
});

test('gardens pay all residents once and neighbourhoods survive the founder leaving',async()=>{
 const act=await regionalMarket(),{key}=act('A','found').group;
 act('B','join',{code:key});act('A','grow');
 assert.ok(act('B','gather',{},179999).error);
 assert.equal(act('B','gather',{},180000).stock[0],2);
 assert.equal(act('A','view',{},180001).stock[0],2);
 assert.ok(act('A','gather',{},180002).error);
 act('A','leave');
 assert.equal(act('B','view').group.key,key);
 assert.ok(act('A','build').error);
 act('B','leave');assert.ok(act('C','join',{code:key}).error);
});

test('regional prices move with supply and the spread prevents instant profits',async()=>{
 const act=await regionalMarket(),price=act('A','view').prices[0][0];
 assert.equal(act('A','sell',{item:0}).prices[0][0],price-1);
 const result=act('A','buy',{item:0});
 assert.equal(result.stock[0],1);assert.equal(result.coins,28);
});

test('the changing forest protects every lantern clearing and the main path',async()=>{
 const {grovePlan}=await import('../public/js/horizon-rules.js');
 for(let n=0;n<60;n++){
   const a=grovePlan(n);
   assert.equal(a.lights.length,5);
   assert.notDeepEqual(a.lights,grovePlan(n+1).lights);
   for(const [x,z] of a.trees){
     assert.ok(Math.abs(x)>=2.5);
     for(const [u,v] of a.lights)assert.ok(Math.hypot(x-u,z-v)>=3.8);
   }
 }
});

test('passport progress and optional memorial photos survive a round trip',async()=>{
 const {newWorld,readWorld}=await import('../public/js/explore.js');
 const {freshHorizon}=await import('../public/js/horizon-rules.js');
 const v=newWorld('River');v.horizon=freshHorizon();
 v.horizon.memorials.push({name:'Ivy',note:'Loved the sun',photo:'data:image/jpeg;base64,AA=='});
 assert.deepEqual(readWorld(JSON.stringify(v)).horizon,v.horizon);
 v.horizon.memorials[0].photo='https://example.invalid/remote';assert.throws(()=>readWorld(JSON.stringify(v)));
});

test('neighbours must use distinct accounts to earn a co-op sale and cannot claim it twice',async()=>{
 const act=await regionalMarket(),{key}=act('A','found').group;
 act('B','join',{code:key});
 act('A','build');act('A','build');
 assert.equal(act('A','prepare',{item:0}).stock[0],0);
 assert.ok(act('A','serve').error);
 assert.ok(act('C','serve').error);
 assert.equal(act('B','serve').coins,36);
 assert.equal(act('A','view').coins,32);assert.ok(act('B','serve').error);
 const {house}= (await import('../public/js/trail-rules.js')).freshTrail();
 act('A','share',{house});assert.deepEqual(act('B','view').group.homes[0].house,house);
 act('A','leave');assert.equal(act('B','view').group.homes.length,0);
});

test('round trees let the camera look past a corner outside the real trunk',async()=>{
 const {circle,clip}=await import('../public/js/solids.js'),b=circle(0,0,1,0,5);
 assert.equal(clip({x:1.2,y:1,z:3},{x:1.2,y:1,z:1.1},b),1);
 assert.ok(clip({x:0,y:1,z:3},{x:0,y:1,z:-3},b)<.4);
});

test('Nyx waits at each clue, keeps the cave key clear and leads to the crossing',async()=>{
  const {nyxStop}=await import('../public/js/willow.js');
  const {shards}=await import('../public/js/life-rules.js');
  const {dist}=await import('../public/js/island-rules.js');
  const {gate}=await import('../public/js/willow-art.js');
  const {voyages}=await import('../public/js/voyages.js');
  for(const a of shards){
    const start=nyxStop(a,0,-1);
    assert.equal(start.target,a);
    assert.ok(dist(start,a)>3.2);
    for(const v of voyages)assert.ok(dist(start,v)>3.8);
    for(const step of [4,2,1,0]){
      const from={x:start.x+step,z:start.z};
      assert.deepEqual(nyxStop(from,0,-1),start);
    }
    assert.equal(nyxStop(a,1<<a.i,-1),null);
  }
  assert.equal(nyxStop(gate,0,-1),null);
  const keeper=nyxStop(gate,63,-1);
  assert.equal(keeper.target,gate);
  assert.ok(dist(keeper,gate)>4);
  assert.deepEqual(nyxStop({x:0,z:0},0,5),keeper);
  assert.deepEqual(nyxStop({x:0,z:45},63,-1),keeper);
});

test('showcase lifts one paw before licking, wipes after licking and eases back to idle',async()=>{
  const {showcaseMotion}=await import('../public/js/maine-coon.js');
  const pose=time=>{
    const cat={headGroup:{rotation:{},position:{y:2.42}},eyeGroup:{scale:{y:1}},
      tongue:{visible:false,position:{set(){}},rotation:{set(){}},scale:{set(){}}}};
    showcaseMotion(cat,time);
    return cat;
  };
  let licks=0,wipes=0,previous=0;
  for(let frame=600;frame<=1020;frame++){
    const c=pose(frame/60);
    const [bow,,lift,wipe]=c.motion||[0,0,0,0];
    assert.equal(bow,0);
    assert.ok(Math.abs(previous-lift)<.04);
    if(c.tongue.visible){
      assert.equal(lift,1);
      assert.equal(wipe,0);
      assert.equal(wipes,0);
      licks++;
    }
    if(wipe>.9)wipes++;
    previous=lift;
  }
  assert.ok(licks>20&&wipes>10);
  assert.equal(previous,0);
  assert.deepEqual(pose(11).motion,pose(33).motion);
});

test('Arcade and tunnel approaches stay clear of other entrances and their prompts',async()=>{
  const {railHatches,chimneyLane}=await import('../public/js/explore-rank.js');
  const {station,gate}=await import('../public/js/willow-art.js');
  const {nearEntrance,EXPLORE_RADIUS}=await import('../public/js/explore.js');
  const {zones}=await import('../public/js/district-rules.js');
  const {walkHeight}=await import('../public/js/relief.js');
  const gates=[...arcades.map(a=>[a,6]),...doors.map(d=>[d,7])];
  const all=[...gates,...railHatches.map(h=>[h,2.6]),[chimneyLane,2.8],[station,4],[gate,4],
    ...zones.map(([x,z])=>[{x,z},7])];
  for(const [g,r] of gates){
    const arrival=approach(g);
    const name=g.name||'Tunnel '+g.region;
    for(const [other,range] of all){
      if(g===other)continue;
      const distance=(x,z)=>Math.hypot(x-other.x,z-other.z);
      assert.ok(distance(g.x,g.z)>r+range,name+' shares a prompt with '+JSON.stringify(other));
      const nearestZ=Math.max(Math.min(g.z,arrival.z),Math.min(Math.max(g.z,arrival.z),other.z));
      assert.ok(distance(g.x,nearestZ)>range+.84,name+' approach blocked by '+JSON.stringify(other));
    }
    for(let step=0;step<=9;step++){
      const x=g.x,z=g.z+step*Math.sign(arrival.z-g.z);
      assert.ok(nearEntrance(x,z),name+' approach left open to bounce pads and trees');
      assert.ok(Math.hypot(x,z)<EXPLORE_RADIUS-3,name+' beyond the island rim');
      assert.equal(walkHeight(x,z),0,name+' on uneven terrain');
    }
  }
  for(const hatch of railHatches){
    assert.ok(nearEntrance(hatch.x,hatch.z));
    assert.ok(nearEntrance(hatch.x,hatch.z-3));
    for(const [g] of gates){
      // The shed stands behind the hatch. Include its roof and the arch decorations.
      assert.ok(Math.abs(hatch.x-g.x)>8||Math.abs(hatch.z-3-g.z)>6);
    }
  }
});

import {keyboard} from '../public/js/preferences.js';
test('custom actions swap without losing bindings and persist across reloads',()=>{
  const k=keyboard();
  assert.equal(k.assign('KeyG','KeyF'),'KeyF');
  assert.equal(k.assign('KeyW','KeyU'),undefined);
  const restored=keyboard(k.snapshot());
  assert.equal(restored.code('KeyF'),'KeyG');
  assert.equal(restored.code('KeyG'),'KeyF');
  assert.equal(restored.label('KeyG'),'F');
  assert.equal(restored.code('KeyW'),null);
  assert.equal(restored.code('KeyU'),'KeyW');
  assert.equal(restored.code('ArrowUp'),'ArrowUp');
  const direction=movement({[restored.code('KeyU')]:true},{x:0,y:0},0);
  assert.equal(direction.z,-1);
  restored.reset();
  assert.equal(restored.code('KeyU'),null);
  assert.equal(restored.code('KeyW'),'KeyW');
});
test('reserved keys and invalid saved actions cannot disable keyboard navigation',()=>{
  for(const invalid of [{KeyG:'KeyW'},{KeyG:'Escape'},{KeyG:['KeyR']},null]){
    const k=keyboard(invalid);
    assert.equal(k.code('KeyG'),'KeyG');
    for(const key of ['Tab','Escape','ControlLeft','F8','ArrowUp']){
      assert.equal(k.assign('KeyG',key),false);
      assert.equal(k.code(key),key);
    }
    assert.equal(k.code('KeyG'),'KeyG');
  }
});
test('both Shift keys and the secondary meow shortcut respect reassignment',()=>{
  const k=keyboard();
  assert.equal(k.code('Digit2'),'KeyM');
  k.assign('KeyO','Digit2');
  assert.equal(k.code('Digit2'),'KeyO');
  k.assign('Space','ShiftRight');
  assert.equal(k.code('ShiftRight'),'Space');
  assert.equal(k.code('ShiftLeft'),'Space');
  assert.equal(k.code('Space'),'ShiftLeft');
  for(const [action,code] of Object.entries(k.snapshot()))assert.equal(k.code(code),action);
});
