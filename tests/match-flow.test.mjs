import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { io } from 'socket.io-client';
import { createEdenServer } from '../src/server.js';
import { db } from '../src/db/database.js';
import { fixedClock, standings, clearBonus } from '../public/js/match-rules.js';

test('walking and pouncing have the same distance at 30, 60, 90, 120 and 144 fps', () => {
  function run(fps) {
    const step = fixedClock();
    let n=0, x=0, v=0;
    for (let frame=0; frame<fps*3; ++frame) step(1/fps, dt => {
      if (n===60) v=27;
      if (n<60) v += 13.5*dt*6;
      x+=v*dt;
      v*= n>=60 && n<83 ? .96 : .86;
      n++;
    });
    assert.equal(n,180);
    return x;
  }
  for (const fps of [30,90,120,144]) assert.equal(run(fps),run(60));
  let n=0;
  fixedClock()(40,()=>n++);
  assert.equal(n,15);
});

test('positive first-place ties share the win and zero scores cannot clear a level', () => {
  const scoreboard = scores => standings(scores.map((score,i)=>({id:String(i),score}))).winners.map(w=>w.id);
  assert.deepEqual(scoreboard([0,0]),[]);
  assert.deepEqual(scoreboard([5,10,10]),['1','2']);
  assert.deepEqual(scoreboard([100,500,150]),['1']);
});

async function game(t) {
  const { httpServer, roomManager, io:hub } = await createEdenServer();
  roomManager.stop(); // Advance the simulation explicitly, independent of network timing.
  httpServer.listen(0,'127.0.0.1');
  await once(httpServer,'listening');
  const url = 'http://127.0.0.1:' + httpServer.address().port;
  const room = roomManager.rooms.get('global_arena_1');
  room.collectibles.clear();
  t.after(async()=>{
    await new Promise(resolve=>hub.close(resolve));
    roomManager.stop();
  });
  async function join(cookie) {
    if (!cookie) cookie = (await fetch(url+'/api/session')).headers.get('set-cookie').split(';')[0];
    const socket=io(url,{extraHeaders:{Cookie:cookie},transports:['websocket'],reconnection:false});
    const [joined]=await once(socket,'room:joined');
    const p=room.players.get(joined.playerId);
    async function play() {
      socket.emit('match:start');
      await once(socket,'match:state');
      await p.saved;
    }
    return {socket, p, play, cookie, joined, profile:()=>db.getFullProfileByUserId(p.id)};
  }
  return {join,room,roomManager};
}

test('a pickup and human boop score once and lobby visitors cannot earn points', {timeout:8000}, async t=>{
  const {join,room}=await game(t);
  const a=await join(), b=await join(), lobby=await join();
  await a.play();await b.play();
  Object.assign(lobby.p,{x:0,z:8,score:99999});
  assert.ok(Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)>=4);
  b.p.x=1;
  room.collectibles.set('orb',{id:'orb',x:0,z:8,value:35});
  a.socket.emit('match:complete');
  a.socket.emit('match:round_advance',{round:1,early:true});
  a.socket.emit('player:action',{type:'knockout',targetId:b.p.id});
  a.socket.emit('player:action',{type:'pounce'});
  await once(a.socket,'player:action');
  await room.tick(1/60);
  await room.tick(1/60);
  await a.p.saved;
  assert.equal(room.round,1);
  assert.equal(a.p.score,70);
  assert.equal(a.p.missions.boop.current,1);
  assert.equal(a.p.missions.yarn.current,1);
  assert.equal((await a.profile()).walletPoints,350+18+25);
  assert.equal(b.p.roundBoopsReceived,1);
  assert.equal(b.p.unconsciousTimer,0);
  assert.equal((await lobby.profile()).walletPoints,350);
  assert.equal(room.isTopScorer(a.p.id),true);
  for (let i=0;i<2;++i) {
    b.p.pvpDelay=0;
    a.p.pounceCooldown=0;
    room.handlePlayerAction(a.p.id,{type:'pounce'});
    await room.tick(1/60);
  }
  await b.p.saved;
  assert.equal(b.p.inMatch,false);
  assert.equal((await b.profile()).inActiveMatch,false);
  assert.equal((await b.profile()).level,1);
});

test('only the winner gets the level and clear bonus across three timed rounds', {timeout:8000}, async t=>{
  const {join,room}=await game(t);
  const a=await join(), b=await join();
  await a.play();await b.play();
  a.p.score=1000;b.p.score=200;
  const results = Promise.all([a,b].map(c=>once(c.socket,'match:result')));
  for(let i=0;i<3;++i) {
    room.remaining=.01;
    await room.tick(.02);
  }
  const [[win],[loss]]=await results;
  assert.equal(win.won,true);
  assert.equal(loss.won,false);
  assert.deepEqual(win.ranked,loss.ranked);
  assert.equal(win.ranked.length,9);
  assert.equal(win.totals.walletPoints,350+1500+clearBonus);
  assert.equal(loss.totals.walletPoints,350+300);
  room.finishRound();
  assert.equal((await a.profile()).level,2);
  assert.equal((await b.profile()).level,1);
  assert.equal((await a.profile()).inActiveMatch,false);
});

test('early finish waits for all humans, rejects old votes, and can still be won by a bot', {timeout:8000}, async t=>{
  const {join,room}=await game(t);
  const a=await join(), b=await join();
  await a.play();await b.play();
  room.arena.bots[0].score=1000;
  for(let i=1;i<=3;++i) {
    for (const p of [a.p,b.p]) for(const key in p.missions) room.progressMission(p,key,100);
    room.requestEarly(b.p,i-1);
    room.requestEarly(a.p,i);
    assert.equal(room.round,i);
    assert.equal(b.p.ready,false);
    room.requestEarly(b.p,i);
  }
  await a.p.saved;
  assert.equal(a.p.score,450);
  assert.equal((await a.profile()).walletPoints,350+750);
  assert.equal((await a.profile()).level,1);
});

test('refresh resumes live state and a later disconnect only deducts one level', {timeout:8000}, async t=>{
  const {join,room,roomManager}=await game(t);
  const a=await join();
  await db.applyServerGameplayDelta(a.p.id,{levelDelta:3});
  a.p.level=4;
  await a.play();
  room.beginRound(2);
  Object.assign(a.p,{x:5,score:470,roundBoopsReceived:2,roundFreezeCount:1});
  room.progressMission(a.p,'yarn',7);
  a.socket.disconnect();
  const b=await join(a.cookie);
  assert.equal(b.joined.match.score,470);
  assert.equal(b.joined.match.round,2);
  assert.equal(b.joined.match.missions.yarn.current,7);
  assert.equal(b.joined.match.boops,2);
  assert.equal(b.joined.match.freezes,1);
  assert.equal(b.joined.match.x,5);
  assert.equal((await b.profile()).level,4);
  roomManager.reconnectGraceMs=15;
  const left = once(roomManager.io.sockets.sockets.get(b.socket.id),'disconnect');
  b.socket.disconnect();
  await left;
  for (let i=0;i<100 && room.players.has(a.p.id);i++) await wait(10);
  const profile=await a.profile();
  assert.equal(profile.level,3);
  assert.equal(profile.pendingDisconnectPenalty,true);
  assert.equal(profile.inActiveMatch,false);
  const c=await join(a.cookie);
  assert.equal(c.joined.match,null);
  assert.equal(c.joined.profile.level,3);
});

test('three freezes demote once, wallet floors at zero, duplicate quit is ignored', {timeout:8000}, async t=>{
  const {join,room}=await game(t);
  const a=await join();
  await db.applyServerGameplayDelta(a.p.id,{levelDelta:3});
  a.p.level=4;
  await a.play();
  const frozen = once(a.socket,"match:result");
  a.p.score=600;
  for(let n=0;n<3;n++){
    Object.assign(a.p,{idleSeconds:9.99,freezeTimer:0});
    await room.tick(.02);
  }
  await a.p.saved;
  assert.equal((await frozen)[0].reason,"freeze");
  assert.equal(a.p.score,150);
  assert.equal((await a.profile()).walletPoints,0);
  assert.equal((await a.profile()).level,3);
  await a.play();
  a.socket.emit('match:quit_midgame');
  a.socket.emit('match:quit_midgame');
  await once(a.socket,'match:result');
  assert.equal((await a.profile()).level,2);
});

test('local development saves retain the same session, unlocks and rewards after restart', async t=>{
  const {mkdtemp, rm} = await import('node:fs/promises');
  const {tmpdir} = await import('node:os');
  const {join} = await import('node:path');
  const {execFileSync} = await import('node:child_process');
  const dir = await mkdtemp(join(tmpdir(),'eden-test-'));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  const env = {...process.env,NODE_ENV:'development',DATABASE_URL:'',EDEN_SAVE_PATH:join(dir,'save.json')};
  delete env.NODE_TEST_CONTEXT;
  const run = program => execFileSync(process.execPath, ['--input-type=module','-e',
    "import {db} from './src/db/database.js'; await db.init(); "+program],{env,encoding:'utf8'}).trim().split('\n').at(-1);
  const id=run(`
    const {userId}=await db.createGuestUserAndSession('hash');
    await db.updateAppearanceAndSettings(userId,{name:'Luna',sfxVolume:23});
    await db.unlockFreeOutfitWithPoints(userId,'com_1');
    await db.applyServerGameplayDelta(userId,{pointsDelta:48,levelDelta:2,kosDelta:2});
    console.log(userId);
  `);
  const p=JSON.parse(run(`
    const id=await db.getUserIdBySessionHash('hash');
    console.log(JSON.stringify(await db.getFullProfileByUserId(id)));
  `));
  assert.equal(p.userId,id);
  assert.equal(p.level,3);
  assert.equal(p.walletPoints,298);
  assert.equal(p.totalKOs,2);
  assert.equal(p.name,'Luna');
  assert.equal(p.sfxVolume,23);
  assert.ok(p.unlockedOutfits.includes('com_1'));
});

test('miss feedback is private, and a mine only charges once during recovery', {timeout:8000}, async t=>{
  const {join,room}=await game(t);
  const a=await join(), b=await join();
  await a.play();await b.play();
  b.p.x=30;
  room.arena.layout={pads:[],beams:[],mines:[]};
  const events=[];
  b.socket.on('arena:event',e=>events.push(e.type));
  const miss=once(a.socket,'arena:event');
  room.handlePlayerAction(a.p.id,{type:'pounce'});
  for(let i=0;i<7;i++) await room.tick(1/15);
  assert.equal((await miss)[0].type,'miss');
  assert.equal(a.p.score,0);
  const mine=once(b.socket,'arena:event');
  room.arena.layout.mines.push({baseX:0,baseZ:8,patrolRadius:0,phase:0});
  a.p.score=80;
  for(let i=0;i<12;i++) await room.tick(1/15);
  await mine;
  assert.deepEqual(events,['mine']);
  assert.equal(a.p.score,65);
  assert.equal((await a.profile()).walletPoints,350);
});
