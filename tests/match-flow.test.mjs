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
  return {join,room,roomManager,url};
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
    await db.putHouse(userId,3,['deck','bed']);
    await db.unlockFreeOutfitWithPoints(userId,'com_1');
    await db.applyServerGameplayDelta(userId,{pointsDelta:48,levelDelta:2,kosDelta:2});
    console.log(userId);
  `);
  const p=JSON.parse(run(`
    const id=await db.getUserIdBySessionHash('hash');
    console.log(JSON.stringify(await db.getFullProfileByUserId(id)));
  `));
  const saved=JSON.parse(run("console.log(JSON.stringify(await db.neighbors('visitor','global',0,6)));"));
  assert.deepEqual(saved.houses.map(h=>[h.name,h.slot,h.items]),[['Luna',3,['deck','bed']]]);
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

import {changeCareer,goals,dayNumber} from '../public/js/career.js';

test('daily goals rotate at UTC midnight, preserve streaks and cap history',()=>{
  const day=dayNumber(Date.parse('2026-12-11T23:59:59Z'));
  assert.equal(dayNumber(Date.parse('2026-12-12T00:00:00Z')),day+1);
  const login={type:'claim',id:'login'};
  const first=changeCareer({},0,login,day);
  assert.equal(first.delta,50);
  assert.equal(changeCareer(first.career,50,login,day).delta,0);
  const second=changeCareer(first.career,50,login,day+1);
  assert.equal(second.delta,60);
  assert.equal(changeCareer(second.career,110,login,day+3).delta,50);
  let c=second.career;
  for (const {id,target,points} of goals(c).slice(1,3)) {
    for (let n=0;n<target;n++) c=changeCareer(c,0,{type:id},day+1).career;
    assert.equal(changeCareer(c,0,{type:'claim',id},day+1).delta,points);
    assert.throws(()=>changeCareer(c,0,{type:'claim',id},day+2),/GOAL_INCOMPLETE/);
  }
  for (let score=0;score<24;score++) c=changeCareer(c,0,{type:'result',record:{
    reason:'finished',mode:'practice',score
  }},day+1).career;
  assert.equal(c.history.length,20);
  assert.equal(c.history[0].score,23);
  assert.equal(c.best,undefined);
});

test('claims and purchases are atomic and clients cannot submit scores', {timeout:10000},async t=>{
  const {join,url}=await game(t);
  const a=await join();
  const post=(type,id)=>fetch(url+'/api/career',{method:'POST',headers:{cookie:a.cookie,
    'Content-Type':'application/json'},body:JSON.stringify({type,id})});
  for (const [type,id] of [['orb','orb'],['claim','finish'],['wear','bow'],['buy','orbit'],['result','9999']]) {
    assert.equal((await post(type,id)).status,400);
  }
  await Promise.all([post('claim','login'),post('claim','login')]);
  assert.equal((await a.profile()).walletPoints,400);
  await Promise.all([post('buy','bow'),post('buy','bow')]);
  assert.equal((await post('buy','blossom')).status,400);
  const saved=await a.profile();
  assert.equal(saved.walletPoints,280);
  assert.equal(saved.career.skin,'none');
  assert.equal(a.p.accessory,'bow');
  await post('remove','accessory');
  assert.equal(a.p.accessory,'none');
  await post('wear','bow');
  assert.equal(a.p.accessory,'bow');
  assert.equal((await a.profile()).walletPoints,280);
});

test('private matches require ready friends, preserve levels and allow read-only spectating', {timeout:10000},async t=>{
  const {join,roomManager}=await game(t);
  const a=await join(), b=await join();
  await db.applyServerGameplayDelta(a.p.id,{levelDelta:4});
  async function move(user,type,code) {
    user.socket.emit('party:action',{type,code});
    return (await once(user.socket,'room:joined'))[0];
  }
  const data=await move(a,'create');
  const code=data.party.code;
  assert.match(code,/^[A-Z0-9]{6}$/);
  assert.equal((await move(b,'join',code.toLowerCase())).roomId,data.roomId);
  const room=roomManager.rooms.get(data.roomId);
  const me=room.players.get(a.p.id), friend=room.players.get(b.p.id);
  assert.equal(me.level,5);
  const outsider=await join();
  assert.notEqual(outsider.joined.roomId,data.roomId);
  a.socket.emit('match:start');
  await once(a.socket,'party:state');
  assert.equal(room.entrants.length,0);
  const start=Promise.all([once(a.socket,'match:state'),once(b.socket,'match:state')]);
  b.socket.emit('match:start');
  await start;
  assert.equal(room.level,1);
  assert.equal(room.entrants.length,2);
  outsider.socket.emit('party:action',{type:'join',code});
  assert.match((await once(outsider.socket,'party:error'))[0],/running/);
  b.socket.emit('watch:start');
  await once(b.socket,'watch:unavailable');
  const eliminated=once(a.socket,'match:result');
  await room.endPlayer(me,'freeze');
  await eliminated;
  a.socket.emit('watch:start');
  await once(a.socket,'watch:start');
  assert.ok(me.watching && !me.inMatch);
  const before=await a.profile();
  assert.equal(before.level,5);
  assert.equal(before.career.history[0].reason,'freeze');
  room.handlePlayerAction(me.id,{type:'pounce'});
  room.handlePlayerMove(me.id,{x:35,z:35});
  assert.equal(me.isPouncing,false);
  assert.equal(me.x,0);
  await room.tick(.05);
  friend.score=8900;
  const final=Promise.all([once(a.socket,'watch:result'),once(b.socket,'match:result')]);
  room.finishRound();room.finishRound();room.finishRound();
  const [[watched],[result]]=await final;
  assert.equal(watched.ranked[0].id,friend.id);
  assert.deepEqual(watched.ranked,result.ranked);
  assert.ok(watched.ranked.length>=3);
  assert.ok(!watched.ranked.some(c=>c.id===me.id));
  assert.equal((await a.profile()).walletPoints,before.walletPoints);
  assert.equal((await a.profile()).career.history.length,1);
  assert.equal((await b.profile()).level,1);
  assert.equal(result.totals.career.counts.finish,1);
  assert.equal(result.totals.career.best,undefined);
  assert.equal((await move(a,'leave')).party,null);
  await move(b,'leave');
  assert.equal(roomManager.rooms.has(data.roomId),false);
});

test('public results update history, daily progress and best scores across profiles', {timeout:10000},async t=>{
  const {join,room,url}=await game(t);
  const a=await join(),b=await join();
  await a.play();await b.play();
  const results=Promise.all([once(a.socket,'match:result'),once(b.socket,'match:result')]);
  a.p.score=551;b.p.score=467;
  room.finishRound();room.finishRound();room.finishRound();
  const [[win]]=await results;
  assert.equal(win.totals.career.history[0].rank,1);
  assert.equal((await b.profile()).career.history[0].rank,2);
  const {rows}=await (await fetch(url+'/api/rankings',{headers:{cookie:b.cookie}})).json();
  const own=rows.find(r=>r.me);
  assert.equal(own.score,467);
  assert.ok(rows.some(r=>r.score===551 && r.rank<own.rank));
  assert.deepEqual(Object.keys(own).sort(),['me','name','rank','score']);
});

test('a solo spectator can follow bots through round changes and leave', {timeout:10000},async t=>{
  const {join,room}=await game(t);
  const a=await join();
  await a.play();
  await room.endPlayer(a.p,'boop');
  a.socket.emit('watch:start');
  await once(a.socket,'watch:start');
  const time=room.arena.roundTime;
  await room.tick(.1);
  assert.ok(room.arena.roundTime>time);
  room.finishRound();
  assert.equal(room.round,2);
  a.socket.emit('watch:stop');
  a.socket.emit('watch:start');
  await once(a.socket,'watch:unavailable');
  assert.equal(room.watched,false);
});

test('Explore publishes read-only plots across rooms, persists after disconnect and isolates regions', {timeout:10000},async t=>{
  const {join}=await game(t);
  const a=await join(),b=await join();
  const move=async (client,region)=>{
    client.socket.emit('room:switch_region',{region});
    assert.equal((await once(client.socket,'room:joined'))[0].region,region);
  };
  await move(a,'eu');await move(b,'eu');
  const send=(c,event,data)=>c.socket.timeout(2000).emitWithAck('houses:'+event,data);
  const save=items=>send(a,'save',{slot:2,items});
  const list=()=>send(b,'list',0);
  const before=await a.profile();
  const changed=once(b.socket,'houses:changed');
  assert.deepEqual(await save(['deck','walls','bed']),{ok:true});
  await changed;
  assert.equal((await send(a,'list',0)).houses.length,0);
  const [plot]=(await list()).houses;
  assert.deepEqual(Object.keys(plot).sort(),['id','items','name','slot']);
  assert.equal(plot.slot,2);
  assert.deepEqual(plot.items,['deck','walls','bed']);
  for(const input of [{slot:2,items:['deck','walls','roof','plum','lagoon']},{slot:2,items:['bad']},{slot:2,items:['roof']},{slot:2,items:['deck','deck']},
    {slot:0,items:[]},{slot:2,items:[],owner:a.joined.playerId},{slot:2,items:[],points:99}])
    assert.ok((await send(b,'save',input)).error);
  await send(b,'save',{slot:2,items:[]});
  assert.deepEqual((await list()).houses,[plot]);
  await save(['deck','walls']);
  assert.equal((await list()).houses[0].id,plot.id);
  assert.deepEqual((await list()).houses[0].items,['deck','walls']);
  assert.equal((await a.profile()).walletPoints,before.walletPoints);
  await move(b,'asia');assert.equal((await list()).houses.length,0);
  a.socket.disconnect();await move(b,'eu');
  assert.equal((await list()).houses.length,1);
  const again=await join(a.cookie);
  await send(again,'save',{slot:2,items:[]});
  assert.deepEqual((await list()).houses,[]);
});

test('Explore neighborhood paging excludes own slots and has no duplicates', async t=>{
  const {join}=await game(t);
  const visitor=await join();
  for(let n=0;n<3;n++){
    const owner=await join();
    for(let slot=1;slot<=3;slot++) await db.putHouse(owner.joined.playerId,slot,['deck']);
    t.after(async()=>{for(let slot=1;slot<=3;slot++)await db.putHouse(owner.joined.playerId,slot,[]);});
  }
  const page=n=>visitor.socket.timeout(2000).emitWithAck('houses:list',n);
  const first=await page(0),next=await page(1);
  assert.equal(first.more,true);assert.equal(next.more,false);
  assert.equal(first.houses.length,6);
  assert.equal(new Set([...first.houses,...next.houses].map(h=>h.id)).size,9);
});

test('two Explorers racing for one orb see one claim and the same cooldown, including late joins',{timeout:8000},async t=>{
  const {join}=await game(t);
  const a=await join(),b=await join();
  async function field(c){
    const next=once(c.socket,'field:state');
    c.socket.emit('field:join');
    return (await next)[0].drops;
  }
  const drops=await field(a);
  assert.deepEqual(await field(b),drops);
  const updates=[a,b].map(c=>once(c.socket,'field:state'));
  const take=(c,i,pos)=>c.socket.timeout(2000).emitWithAck('field:take',{i,y:0,x:pos.x,z:pos.z});
  const results=await Promise.all([a,b].map(c=>take(c,0,drops[0])));
  assert.equal(results.filter(Boolean).length,1);
  const [[first],[second]]=await Promise.all(updates);
  assert.deepEqual(first,second);
  assert.equal(first.drops[0].until-first.now,50000);
  const c=await join();
  assert.deepEqual(await field(c),first.drops);
  assert.equal(await take(c,1,drops[0]),false);
});

test('changing rounds moves an endangered player out of the next mine patrol',async t=>{
  const {join,room}=await game(t);
  const c=await join();await c.play();
  const {arenaLayout,safeStart}=await import('../public/js/bot-arena.js');
  const mine=arenaLayout(room.level,2).mines[0];
  Object.assign(c.p,{x:mine.baseX,z:mine.baseZ,vx:12});
  room.beginRound(2);
  assert.ok(safeStart(c.p,room.arena.layout));
  assert.equal(c.p.vx,0);
  assert.equal(room.matchState(c.p).x,c.p.x);
});

import {cycle,regions,regionAt,fish,week,pack,unpack,racePath} from '../public/js/island-rules.js';
test('island clock, night fish, weekly rollover and shared layout bounds',()=>{
  for(const r of regions)assert.equal(regionAt(r),r);
  assert.equal(cycle(0).night,true);
  assert.equal(cycle(360000).phase,'Day');
  assert.equal(cycle(720000).hour,0);
  assert.notEqual(fish(.01,true)[0],fish(.01,false)[0]);
  const monday=Date.UTC(2026,11,14);
  assert.equal(week(monday)-week(monday-1),1);
  const owned=['deck','walls','roof','loft','bed'],layout={bed:[-3,1,4,1]};
  assert.deepEqual(unpack(pack({owned,layout},owned)).layout,layout);
  assert.throws(()=>unpack(['deck','bed','@'+JSON.stringify(layout)]));
  assert.throws(()=>unpack([...owned,'@{"bed":[100,1,4,0]}']));
});
test('two explorers see the same race start, ordered checkpoints and winner',{timeout:22000},async t=>{
  const {join}=await game(t);
  const {socket:a}=await join(),{socket:b}=await join();
  const pose=(socket,p)=>socket.emit('field:pose',{...p,y:0,angle:0});
  for(const s of [a,b]){
    s.emit('field:join');
    await once(s,'field:state');
    pose(s,racePath[0]);
    s.emit('race:join');
    const [info]=await once(s,'race:state');
    assert.equal(info.count,s===a?1:2);
    if(s===b)await wait(info.start-info.now+150);
  }
  const results=[once(a,'race:state'),once(b,'race:state')];
  pose(b,racePath[2]);
  for(const [i,p] of racePath.entries()){
    pose(a,p);
    assert.equal((await once(a,'race:gate'))[0],i+1);
    await wait(350);
  }
  for(const [info] of await Promise.all(results))assert.equal(info.winner,a.id);
});

test('weather changes on five-minute boundaries, independent of sunrise and midnight',()=>{
  for(let i=0;i<16;i++){
    const start=i*300000;
    const weather=cycle(start).weather;
    for(const ms of [1,89999,90000,180000,299999])assert.equal(cycle(start+ms).weather,weather);
    assert.notEqual(cycle(start+300000).weather,weather);
  }
});

test('camp visitors share treasure progress and cannot duplicate a gift or vote for themselves',{timeout:8000},async t=>{
  const {join}=await game(t);
  const {socket:a}=await join(),{socket:b}=await join();
  const enter=async s=>{
    s.emit('field:join');
    const [state]=await once(s,'festival:state');
    s.emit('field:pose',{x:-16,y:0,z:9,angle:0,course:16});
    return state;
  };
  await enter(a);await enter(b);
  const claim=s=>s.timeout(1500).emitWithAck('festival:act',{kind:'hunt',index:0});
  const claims=await Promise.all([claim(a),claim(b)]);
  assert.equal(claims.filter(Boolean).length,1);
  const {socket:c}=await join();assert.equal((await enter(c)).cache,1);
  await wait(360);
  const gift=()=>a.timeout(1500).emitWithAck('festival:act',{kind:'gift',target:b.id});
  const notice=once(b,'festival:friend');
  assert.ok(await gift());assert.equal((await notice)[0].kind,'gift');
  await wait(360);
  assert.equal(await gift(),false);
  assert.equal(await b.timeout(1500).emitWithAck('festival:act',{kind:'vote',target:b.id}),false);
});

test('Snowball duels count five hits and Shadow Tag ends cleanly on disconnect',{timeout:14000},async t=>{
  const {join}=await game(t);
  const {socket:a}=await join(),{socket:b}=await join();
  for(const s of [a,b]){
    s.emit('field:join');
    await once(s,'field:state');
  }
  async function pair(course){
    for(const s of [a,b])s.emit('field:pose',{x:0,z:s===a?0:2,y:0,angle:0,course});
    const ready=[once(a,'arcade:state'),once(b,'arcade:state')];
    a.emit('arcade:queue',course);
    await once(a,'arcade:waiting');
    b.emit('arcade:queue',course);
    const [[first],[second]]=await Promise.all(ready);
    assert.equal(first.opponent,b.id);
    assert.equal(second.opponent,a.id);
    assert.equal(first.id,course);
  }
  await pair(23);
  await wait(3150);
  const results=Promise.all([once(a,'arcade:result'),once(b,'arcade:result')]);
  for(let i=0;i<5;i++){a.emit('arcade:action');await wait(920);}
  const [[win],[loss]]=await results;
  assert.ok(win.won&&!loss.won&&!loss.draw);
  await pair(26);
  const done=once(a,'arcade:result');
  b.disconnect();
  assert.ok((await done)[0].draw);
});

test('field pets have one owner, swaps are atomic and leaving frees companions',{timeout:8000},async t=>{
  const {join}=await game(t);
  const {socket:a}=await join(),{socket:b}=await join();
  for(const s of [a,b]){
    s.emit('field:join');await once(s,'friends:ready');
  }
  const reserve=(s,mask,need=mask)=>s.timeout(1500).emitWithAck('friends:reserve',{mask,need});
  const results=await Promise.all([reserve(a,1),reserve(b,1)]);
  assert.equal(results.filter(Boolean).length,1);
  const [owner,other]=results[0]?[a,b]:[b,a];
  assert.ok(await reserve(other,2));
  assert.equal(await reserve(owner,2),false);
  assert.equal(await reserve(other,1),false);
  assert.ok(await reserve(owner,4));
  assert.ok(await reserve(other,1));
  assert.equal(await reserve(other,64),false);
  const free=once(other,'friends:busy');
  owner.emit('field:leave');
  assert.deepEqual(await free,[0]);
  assert.ok(await reserve(other,4));
});

test('market reserves stock, settles once, checks guestbook plots and limits bonus crates',{timeout:10000},async t=>{
  const {join}=await game(t);
  const {socket:a}=await join(),{socket:b}=await join(),{socket:c}=await join();
  const trade=(s,kind,args={})=>s.timeout(1500).emitWithAck('market:act',{kind,...args});
  for(const s of [a,b,c]){s.emit('field:join');await once(s,'field:state');}
  const listed=await trade(a,'order',{item:0,want:1});
  assert.equal(listed.stock[0],0);
  assert.ok((await trade(a,'order',{item:0,want:2})).error);
  const id=listed.offers[0].id;
  assert.ok((await trade(c,'cancel',{id})).error);
  const both=await Promise.all([trade(b,'swap',{id}),trade(c,'swap',{id})]);
  assert.equal(both.filter(r=>!r.error).length,1);
  assert.equal((await trade(a,'view')).stock[1],2);
  assert.ok((await trade(a,'bonus',{item:7})).error);
  a.emit('field:pose',{x:0,z:-22,y:0,angle:0,course:28});
  assert.equal((await trade(a,'bonus',{item:7})).stock[7],1);
  assert.ok((await trade(a,'bonus',{item:7})).error);
  assert.equal((await trade(a,'craft',{item:10})).stock[10],1);
  await a.timeout(1500).emitWithAck('houses:save',{slot:3,items:['deck','stall']});
  const {houses}=await b.timeout(1500).emitWithAck('houses:list',0);
  const plot=houses.find(h=>h.items.includes('stall')).id;
  assert.ok((await trade(a,'note',{plot,item:0})).error);
  await trade(b,'note',{plot,item:1});
  await trade(b,'note',{plot,item:2});
  assert.equal((await trade(a,'view')).notes.length,1);
  assert.equal((await trade(a,'view')).notes[0].item,2);
});

test('friend requests protect gifts, house invites and co-op trail rewards',{timeout:9000},async t=>{
  const {join}=await game(t);
  const {socket:a}=await join(),{socket:b}=await join();
  const send=(s,op,code,args)=>s.timeout(1800).emitWithAck('circle',{op,code,...args});
  for(const s of [a,b]){s.emit('field:join');await once(s,'field:state');}
  const alice=(await send(a,'list')).code,bob=(await send(b,'list')).code;
  assert.ok((await send(a,'gift',bob,{item:0})).error);
  await send(a,'ask',bob);
  assert.equal((await send(b,'list')).inbox[0].code,alice);
  assert.equal((await send(b,'accept',alice)).friends.length,1);
  assert.equal((await send(a,'gift',bob,{item:0})).stock[0],0);
  assert.equal((await send(b,'list')).stock[0],2);
  assert.ok((await send(a,'quest',bob)).error);
  for(const [i,[x,z]] of [[100,0],[14,106],[-100,0]].entries()){
    for(const s of [a,b])s.emit('field:pose',{x,z,y:0,angle:0,course:-1});
    await wait(145);
    assert.equal((await send(a,'quest',bob)).friends[0].progress,i+1);
  }
  assert.equal((await send(b,'list')).stock[10],1);
  assert.ok((await send(a,'quest',bob)).error);
  const action=once(b,'circle:notice');
  await send(a,'play',bob,{move:'Nap'});
  assert.equal((await action)[0].move,'Nap');
  const invite=once(b,'circle:notice');
  const house=await a.timeout(1500).emitWithAck('tea:enter',{items:['deck'],invite:bob});
  assert.equal((await invite)[0].invite,house.code);
  assert.equal((await b.timeout(1500).emitWithAck('tea:enter',{code:house.code})).code,house.code);
  await send(a,'remove',bob);
  assert.equal((await send(b,'list')).friends.length,0);
});

test('regional player shops escrow stock and only one buyer can purchase a crate',async t=>{
  const {join}=await game(t);
  const {socket:a}=await join(),{socket:b}=await join(),{socket:c}=await join();
  const act=(s,op,args)=>s.timeout(1800).emitWithAck('town:act',{op,...args});
  for(const s of [a,b,c]){s.emit('field:join');await once(s,'field:state');}
  assert.ok((await act(a,'start',{item:1})).error);
  a.emit('field:pose',{course:41,x:-12,z:12,y:0,angle:0});await wait(135);
  assert.equal((await act(a,'snack',{item:0})).wallet.snacks[0],1);
  const sale=await act(a,'list',{item:0,price:10});
  assert.equal(sale.stock[0],0);
  const id=sale.stalls[0].id;
  assert.ok((await act(a,'take',{id})).error);
  const buys=await Promise.all([b,c].map(s=>act(s,'take',{id})));
  assert.equal(buys.filter(r=>r.error).length,1);
  const won=buys.find(r=>!r.error);
  assert.equal(won.wallet.coins,20);assert.equal(won.stock[0],2);
  assert.equal((await act(a,'view')).wallet.coins,37);
  assert.ok((await act(a,'withdraw',{id})).error);
  assert.equal((await act(a,'start',{item:0})).wallet.task.step,0);
});

test('square notes require stage proximity and hide-and-seek resolves only after countdown and a close search',{timeout:16500},async t=>{
  const {join}=await game(t);
  const {socket:a}=await join(),{socket:b}=await join();
  const act=(s,op)=>s.timeout(1400).emitWithAck('square:act',op);
  const pose=(s,x)=>s.emit('field:pose',{course:16,x,z:9,y:0,angle:0});
  for(const s of [a,b]){s.emit('field:join');await once(s,'field:state');}
  assert.equal(await act(a,'join'),false);
  pose(a,-9);pose(b,11);await wait(150);
  assert.equal(await act(a,4),false);
  const music=once(a,'square:note');
  assert.equal(await act(b,8),true);assert.deepEqual(await music,[8]);await wait(170);
  assert.ok(await act(a,'join'));await wait(160);
  const ready=Promise.all([once(a,'square:round'),once(b,'square:round')]);
  assert.ok(await act(b,'join'));
  const [[left],[right]]=await ready;
  assert.notEqual(left.seeker,right.seeker);assert.equal(left.start,right.start);
  const seeker=left.seeker?a:b,other=left.seeker?b:a;
  await wait(180);assert.equal(await act(seeker,'seek'),false);
  await wait(10020);assert.equal(await act(other,'seek'),false);
  assert.equal(await act(seeker,'seek'),false);
  pose(a,10);pose(b,11);await wait(220);
  const end=once(other,'square:round');
  assert.ok(await act(seeker,'seek'));
  assert.match((await end)[0].result,/Seeker wins/);
});

test('Explore sends a visitor the coat selected on the server',{timeout:8000},async t=>{
  const {join}=await game(t);
  const a=await join(),b=await join();
  for(const {socket} of [a,b]){
    const ready=once(socket,'field:state');
    socket.emit('field:join');
    await ready;
  }
  a.p.breed='bengal';
  const seen=once(b.socket,'field:peer');
  a.socket.emit('field:pose',{x:0,z:0,y:0,angle:0});
  const [peer]=await seen;
  assert.equal(peer.id,a.socket.id);
  assert.equal(peer.coat,'bengal');
});

test('crew requires two distinct cats, one helm per chart, simultaneous shells and one reward per member',{timeout:13000},async t=>{
  const {join}=await game(t),a=(await join()).socket,b=(await join()).socket;
  const act=(s,op,side)=>s.timeout(1200).emitWithAck('crossing:act',{op,side});
  const pose=(s,x,z)=>s.emit('field:pose',{course:48,x,z,y:0,angle:0});
  for(const s of [a,b]){s.emit('field:join');await once(s,'field:state');}
  assert.equal((await act(a,'crew')).count,1);
  pose(a,0,5);await wait(135);
  assert.ok((await act(a,'sail')).error);
  assert.equal((await act(b,'crew')).count,2);
  await wait(135);assert.ok((await act(a,'sail')).ok);
  for(let leg=0;leg<3;leg++){
    pose(a,0,5);await wait(135);
    const next=once(a,'crossing:state');
    assert.ok((await act(a,'read')).ok);
    const [{way,reading}]=await next;
    assert.equal(reading,true);
    pose(a,way?5:-5,-4);pose(b,way?5:-5,-4);await wait(145);
    assert.ok((await act(a,'steer',way)).error);
    assert.ok((await act(b,'steer',way)).ok);
    await wait(135);
  }
  pose(a,-8,0);await wait(135);
  pose(a,8,0);await wait(135);
  pose(a,0,-12);assert.ok((await act(a,'open')).error);
  await wait(140);
  pose(a,-8,0);pose(b,8,0);await wait(145);
  const end=[once(a,'crossing:end'),once(b,'crossing:end')];
  pose(a,0,-12);assert.ok((await act(a,'open')).ok);
  for(const result of end)assert.equal((await result)[0].won,true);
  await wait(135);assert.ok((await act(a,'open')).error);
});

test('online shop listings share style, isolate visitors and close on host departure',{timeout:7000},async t=>{
  const {join}=await game(t);
  const a=(await join()).socket,b=(await join()).socket,d=(await join()).socket;
  const send=(s,op,args)=>s.timeout(1300).emitWithAck('crossing:act',{op,...args});
  for(const s of [a,b,d]){s.emit('field:join');await once(s,'field:state');}
  assert.ok((await send(a,'host',{index:7,style:0})).error);
  await wait(135);
  assert.ok((await send(a,'host',{index:3,style:2})).ok);
  const {shops}=await send(b,'list');
  assert.equal(shops.length,1);assert.equal(shops[0].style,2);
  await wait(135);
  assert.equal((await send(b,'visit',{host:shops[0].host})).index,3);
  let leaked=false;d.on('field:peer',()=>{leaked=true;});
  const peer=once(b,'field:peer');
  a.emit('field:pose',{course:49,x:5,z:4,y:0,angle:0});
  assert.equal((await peer)[0].id,a.id);
  const closed=once(b,'crossing:end');a.emit('field:leave');await closed;
  assert.equal(leaked,false);assert.deepEqual((await send(d,'list')).shops,[]);
});

test('crew actions respect the visible reach, require grounded cats and end when the last partner leaves',{timeout:8000},async t=>{
  const {crewReach,crewHeight,chart:[x,z]}=await import('../public/js/crossing-rules.js');
  const {join}=await game(t),a=(await join()).socket,b=(await join()).socket;
  const act=(s,op)=>s.timeout(1200).emitWithAck('crossing:act',{op});
  for(const s of [a,b]){
    const ready=once(s,'field:state');
    s.emit('field:join');await ready;
    await act(s,'crew');
  }
  async function sail(dx,y){
    await wait(140);
    a.emit('field:pose',{course:48,x:x+dx,z,y,angle:0});
    return act(a,'sail');
  }
  assert.ok((await sail(crewReach+.01,0)).error);
  assert.ok((await sail(0,crewHeight)).error);
  assert.ok((await sail(crewReach,0)).ok);
  const done=once(a,'crossing:end');
  b.disconnect();
  assert.equal((await done)[0].won,false);
  await wait(140);
  assert.equal((await act(a,'crew')).count,1);
});

test('PawChat and PawGram send only to online friends without broadcasting',{timeout:11000},async t=>{
 const {join}=await game(t);
 const [a,b,c]=await Promise.all([join(),join(),join()]).then(v=>v.map(p=>p.socket));
 const send=(s,op,code)=>s.timeout(1700).emitWithAck('circle',{op,code});
 for(const s of [a,b,c]){s.emit('field:join');await once(s,'field:state');}
 const alice=(await send(a,'list')).code,bob=(await send(b,'list')).code;
 const msg=payload=>a.timeout(1800).emitWithAck('paw:send',{code:bob,...payload});
 let leaks=0;c.on('paw:message',()=>leaks++);
 assert.ok((await msg({text:'Not friends'})).error);
 await send(a,'ask',bob);await send(b,'accept',alice);
 await wait(820);
 assert.ok((await msg({text:' '})).error);assert.ok((await msg({text:'x'.repeat(161)})).error);
 assert.ok((await msg({photo:'https://example.org/'})).error);
 let got=once(b,'paw:message');
 assert.ok((await msg({text:'Hello'})).ok);assert.equal((await got)[0].text,'Hello');
 assert.ok((await msg({text:'too fast'})).error);
 await wait(830);
 got=once(b,'paw:message');
 const photo='data:image/jpeg;base64,/9j/2Q==';
 assert.ok((await msg({photo})).ok);assert.equal((await got)[0].photo,photo);
 await send(a,'remove',bob);await wait(820);
 assert.ok((await msg({text:'No longer friends'})).error);
 assert.equal(leaks,0);
});

test('outings isolate hosts, limit riders, and release guests on host exit',{timeout:6500},async t=>{
 const {join}=await game(t);
 const [a,b,d]=await Promise.all([join(),join(),join()]).then(all=>all.map(i=>i.socket));
 const send=(s,req)=>s.timeout(1300).emitWithAck('outing',req);
 assert.ok((await send(a,{op:'camp',biome:0})).error);
 for(const p of [a,b,d]){p.emit('field:join');await once(p,'field:state');}
 assert.ok((await send(a,{op:'party',house:{items:[]},room:0})).error);
 assert.ok((await send(a,{op:'ride',kind:6})).error);
 const {key}=await send(a,{op:'ride',kind:2}),req={op:'join',code:key};
 assert.equal((await send(b,req)).host,false);
 assert.ok((await send(d,req)).error);
 const sent=once(b,'outing:drive');
 const pose={x:4,z:9,y:0,yaw:.5,speed:6};
 a.emit('outing:drive',pose);
 assert.deepEqual((await sent)[0],{...pose,key});
 const end=once(b,'outing:end');a.emit('field:leave');
 assert.equal((await end)[0],key);
 assert.ok((await send(d,req)).error);
 const camp=await send(b,{op:'camp',biome:3});
 assert.equal((await send(d,{op:'join',code:camp.key})).request.biome,3);
 const campTask=(client,step)=>client.timeout(1200).emitWithAck('outing:camp',{step});
 const shared=once(d,'outing:fire');
 assert.equal((await campTask(b,0)).step,1);
 assert.equal((await shared)[0].step,1);
 assert.equal((await campTask(d,1)).step,2);
 assert.equal((await campTask(d,2)).step,3);
 assert.ok((await campTask(b,3)).error);
 const closed=once(d,'outing:end');b.disconnect();await closed;
});
test('regional rescue stations require nearby participants and advance only once',{timeout:6500},async t=>{
 const {join}=await game(t),a=(await join()).socket,b=(await join()).socket;
 for(const p of [a,b]){
   p.emit('field:join');await once(p,'field:state');
   assert.equal((await p.timeout(1200).emitWithAck('outing',{op:'help'})).id,53);
 }
 const act=()=>a.timeout(1200).emitWithAck('outing:help',{step:0});
 assert.ok((await act()).error);
 a.emit('field:pose',{course:53,x:-10,z:7,y:0,angle:0});
 const helped=once(b,'outing:helped');
 assert.equal((await act()).step,1);assert.equal((await helped)[0].actor,a.id);
 assert.equal((await act()).step,1);
});

test('neighbourhood WebSocket updates are scoped and shared courses validate every checkpoint',{timeout:8000},async t=>{
 const {join}=await game(t),a=(await join()).socket,b=(await join()).socket,c=(await join()).socket;
 const send=(s,op,params={})=>s.timeout(2000).emitWithAck('commons',{op,...params});
 assert.ok((await send(a,'found')).error);
 for(const p of [a,b,c]){p.emit('field:join');await once(p,'field:state');}
 const {key}= (await send(a,'found')).group;
 let leaked=false;c.on('district:update',()=>leaked=true);
 await send(b,'join',{code:key});
 const next=once(b,'district:update');
 assert.equal((await send(a,'build')).coins,26);
 assert.equal((await next)[0].progress,1);
 assert.ok((await send(c,'grow')).error);
 for(const route of [[null,[],[]],[[0,0],[1,1],[4,6]],[[0,0],[19,19],[4,6]]]){
   assert.ok((await send(a,'publish',{mode:1,route})).error);
 }
 const route=[[0,0],[10,10],[-10,-10]];
 const code=(await send(a,'publish',{mode:1,route})).route.key;
 assert.deepEqual((await send(c,'read',{code})).route,route);
 assert.equal((await send(a,'publish',{mode:2,route})).route.key,code);
 assert.equal((await send(b,'read',{code})).mode,2);
 assert.equal(leaked,false);
});

test('cloud snapshots validate saves, isolate profiles, reject stale writes and consume recovery keys once',async t=>{
 const {url,join}=await game(t),a=await join(),b=await join();
 const {newWorld}=await import('../public/js/explore.js');
 const call=async(cookie,data,origin=url)=>{
   const res=await fetch(url+'/api/vault',{method:'POST',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json','X-Eden-Vault':'1'},body:JSON.stringify(data)});
   return {status:res.status,body:await res.json().catch(()=>({})),cookie:res.headers.get('set-cookie')?.split(';')[0]};
 };
 const push={op:'push',slot:1,version:0,save:JSON.stringify(newWorld('Ivy'))};
 assert.equal((await call(a.cookie,push,'https://example.invalid')).status,403);
 assert.equal((await call(a.cookie,{...push,save:'{}'})).status,400);
 assert.equal((await call(a.cookie,push)).body.slots[1].name,'Ivy');
 assert.equal((await call(a.cookie,push)).status,409);
 assert.equal((await call(b.cookie,{op:'pull',slot:1})).status,409);
 const {key}=(await call(a.cookie,{op:'issue'})).body;
 assert.equal(key.length,43);
 const recover={op:'recover',code:key};
 const replies=await Promise.all([call(b.cookie,recover),call(b.cookie,recover)]);
 assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
 const {cookie}=replies.find(r=>r.status===200);
 assert.equal((await call(cookie,{op:'pull',slot:1})).body.save,push.save);
 const owner=await fetch(url+'/api/session',{headers:{Cookie:cookie}});
 assert.equal((await owner.json()).profile.userId,a.p.id);
});

test('Hollow Ward needs separate players on the two switches and closes with the host',{timeout:5500},async t=>{
 const {join}=await game(t),a=(await join()).socket,b=(await join()).socket;
 for(const p of [a,b]){p.emit('field:join');await once(p,'field:state');}
 const send=(p,op,params={})=>p.timeout(1200).emitWithAck('gather',{op,...params});
 const {key}=await send(a,'host',{kind:'hospital',theme:0});
 assert.equal((await send(b,'join',{key})).people,2);
 const move=(s,x)=>s.emit('field:pose',{course:57,x,z:-6,y:0,angle:0});
 move(a,-9);move(b,-9);await wait(140);
 assert.ok((await send(a,'switch')).error);
 move(b,9);
 assert.equal((await send(b,'switch')).solved,true);
 assert.equal((await send(a,'view')).solved,true);
 const ended=once(b,'gather:end');a.disconnect();assert.equal((await ended)[0],key);
 assert.ok((await send(b,'join',{key})).error);
});

test('party guests can start a shared dance and hide-and-seek respects the countdown',{timeout:5500},async t=>{
 const {join}=await game(t),a=(await join()).socket,b=(await join()).socket;
 const send=(p,op,params={})=>p.timeout(1500).emitWithAck('gather',{op,...params});
 for(const p of [a,b]){p.emit('field:join');await once(p,'field:state');}
 const party=await send(a,'host',{theme:2,kind:'party'});
 await send(b,'join',{key:party.key});
 const beat=once(a,'gather:beat');
 b.emit('field:pose',{course:56,x:0,z:0,y:0,angle:0});
 assert.equal((await send(b,'dance')).dances,1);
 assert.equal((await beat)[0],party.key);
 await send(a,'leave');
 const round=await send(a,'host',{theme:0,kind:'seek'});
 await send(b,'join',{key:round.key});
 assert.ok((await send(b,'begin')).error);
 const {start,end}=await send(a,'begin');assert.equal(end-start,120000);
 assert.ok((await send(a,'tag')).error);
});
