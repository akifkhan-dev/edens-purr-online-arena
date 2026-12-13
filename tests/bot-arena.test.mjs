import test from 'node:test';
import assert from 'node:assert/strict';
import { BotArena } from '../public/js/bot-arena.js';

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
  assert.equal(count,1);
  assert.equal(bots[0].score + bots[1].score,35);
  assert.equal(human.score,0);
  assert.equal(events[0].type,'pickup');
  assert.ok(bots.every(b => b.orb === null));
  assert.equal(orb.x,-52);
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
    assert.ok(events.some(e=>e.id===b.id && ['meow','loaf','cheer','purr'].includes(e.type)));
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
