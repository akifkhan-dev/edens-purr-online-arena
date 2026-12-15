import test from 'node:test';
import assert from 'node:assert/strict';
import {eventAt,period,duration,themes,exhibits,relics,shelves,newAlbum,validAlbum,discovery,newRound,contribute,snapshot,sites,caches} from '../public/js/festival-rules.js';
import {newWorld,readWorld} from '../public/js/explore.js';

test('eight scheduled events have a five-minute window and rotate without overlap',()=>{
  assert.equal(new Set(themes.map(e=>e[0])).size,8);
  for(let i=0;i<16;i++){
    const start=i*period;
    assert.equal(eventAt(start).index,i%8);
    assert.equal(eventAt(start).left,300);
    assert.equal(eventAt(start+duration-1).active,true);
    assert.equal(eventAt(start+duration).active,false);
    assert.equal(eventAt(start+period-1).index,(i+1)%8);
    assert.equal(eventAt(start+period-1).left,1);
  }
});
test('all 183 collection IDs are unique, reachable and linked to the right cases',()=>{
  assert.deepEqual(shelves.map(x=>x[1]),[50,35,30,25,20,15,8]);
  assert.equal(exhibits.length,183);assert.equal(new Set(exhibits.map(e=>e.name)).size,183);
  const a=newAlbum({fish:7,wings:31});
  assert.deepEqual(a.seen,[0,1,2,50,51,52,53,54]);
  for(let i=0;i<6;i++){
    for(let id=discovery(a,i);id!==undefined;id=discovery(a,i)){
      assert.ok(!a.seen.includes(id));a.seen.push(id);
    }
  }
  for(const id of relics){assert.equal(exhibits[id].category,6);a.seen.push(id);}
  a.donated=[...a.seen];a.ride=7;
  assert.equal(a.seen.length,183);assert.ok(validAlbum(a));
  assert.deepEqual(readWorld(JSON.stringify({...newWorld('Willow'),album:a})).album,a);
});
test('new saves reject unearned donations, rides and duplicate entries',()=>{
  const a=newAlbum();
  assert.ok(validAlbum(undefined));
  for(const patch of [{donated:[0]},{seen:[1,1]},{ride:2},{dug:[1,-1,3]},{seen:[183]},{bonds:[{}]}])
    assert.equal(validAlbum({...a,...patch}),false);
});
test('regional claims are shared, single-use, proximity-checked and expire',()=>{
  const r=newRound(1),p={course:15,...sites[0]};
  assert.ok(!contribute(r,'event',0,p,0));
  assert.ok(!contribute(r,'event',0,p,period+duration));
  assert.ok(!contribute(r,'event',5,p,period));
  assert.ok(!contribute(r,'event',0,{...p,course:-1},period));
  assert.ok(contribute(r,'event',0,p,period));
  assert.ok(!contribute(r,'event',0,p,period));
  assert.equal(snapshot(r).claimed,1);
  assert.ok(!contribute(r,'hunt',1,{course:16,...caches[1]},period));
  for(const [i,spot] of caches.entries())assert.ok(contribute(r,'hunt',i,{course:16,...spot},period));
  for(let i=0;i<9;i++)assert.equal(contribute(r,'build',0,{course:16,x:0,z:-11},period),i<8);
});

test('all 32 story paths finish once and survive slot rotation',async()=>{
  const {finishChapter,validLegend,endings}=await import('../public/js/guardian-rules.js');
  const {readWorld,newWorld}=await import('../public/js/explore.js');
  const w=newWorld('Old slot');
  assert.equal(readWorld(JSON.stringify(w)).legend,undefined);
  const totals=[0,0];
  for(let n=0;n<32;n++){
    const s=w.legend={path:[],step:0,tracking:true,star:-1,pitch:0,voice:true};
    for(let i=0;i<5;i++){
      assert.ok(!finishChapter(s,i,1));
      s.step=1;
      assert.ok(finishChapter(s,i,n>>i&1));
      assert.ok(!finishChapter(s,i,1));
      assert.deepEqual(readWorld(JSON.stringify(w)).legend,s);
    }
    totals[Number(s.path.reduce((a,b)=>a+b)>=3)]++;
    assert.ok(validLegend(s));s.path.push(2);assert.throws(()=>readWorld(JSON.stringify(w)));
  }
  assert.equal(endings.length,2);assert.deepEqual(totals,[16,16]);
});

test('sky watch exposes every phenomenon, expires chase windows and keeps cycle ids stable',async()=>{
  const {phenomenon}=await import('../public/js/guardian-rules.js');
  const names=new Set();
  for(let i=0;i<64;i++){
    const ms=i*300000;
    for(const night of [false,true]){
      const ev=phenomenon(ms,night,'Clear');names.add(ev.name);
      assert.equal(ev.left,110);assert.equal(ev.round,i);
      assert.equal(phenomenon(ms+110000,night,'Clear').chase,false);
    }
  }
  assert.equal(names.size,5);
  assert.equal(phenomenon(900000,false,'Rain').name,'Starstorm');
  assert.equal(phenomenon(300000,false,'Rainbow').name,'After-rain rainbow');
});
