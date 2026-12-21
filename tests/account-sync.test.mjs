import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT} from 'jose';
import {createEdenServer} from '../src/server.js';
import {googleSubject} from '../src/account.js';
import {syncSlots,planSync,localKey} from '../public/js/cloud-sync.js';
import {newWorld,writeSlot} from '../public/js/explore.js';
import {once} from 'node:events';

const clientId='123456-example.apps.googleusercontent.com';
test('Google can verify the game origin only when configured, with no cross-site path disclosure',async t=>{
 for(const enabled of [false,true]){
  const {httpServer,roomManager,io}=await createEdenServer({identity:{clientId:enabled?clientId:''}});
  t.after(()=>{roomManager.stop();io.close();httpServer.close()});
  httpServer.listen(0,'127.0.0.1');await once(httpServer,'listening');
  const url='http://127.0.0.1:'+httpServer.address().port;
  for(const path of ['/', '/index.html', '/api/health']){
   const res=await fetch(url+path,{method:'HEAD'});
   assert.equal(res.status,200);
   assert.equal(res.headers.get('referrer-policy'),enabled && path!=='/api/health'?'strict-origin-when-cross-origin':'no-referrer');
  }
 }
});

test('the identity verifier checks issuer, client ID, nonce, signature and expiration',async()=>{
 const {privateKey,publicKey}=await generateKeyPair('RS256');
 const sign=(changes={})=>new SignJWT({nonce:'one-time',aud:clientId,iss:'https://accounts.google.com',
   sub:'sample',exp:Math.floor(Date.now()/1000)+120,...changes}).setIssuedAt().setProtectedHeader({alg:'RS256'}).sign(privateKey);
 const valid=await sign();
 assert.equal(await googleSubject(valid,clientId,'one-time',publicKey),'sample');
 await assert.rejects(googleSubject(valid,clientId,'stale',publicKey));
 await assert.rejects(googleSubject(valid,clientId,'one-time',(await generateKeyPair('RS256')).publicKey));
 for(const fields of [{iss:'other'},{aud:'other'},{exp:1},{azp:'other'}])
   await assert.rejects(googleSubject(await sign(fields),clientId,'one-time',publicKey));
});

test('link guest, revoke old session, switch back from a second device and sign out',async t=>{
 const {httpServer,roomManager,io}=await createEdenServer({identity:{clientId,verify:async(input,id,nonce)=>{
   if(input!==nonce||id!==clientId)throw Error();
   return 'test-google-user';
 }}});
 httpServer.listen(0,'127.0.0.1');await once(httpServer,'listening');
 const url='http://127.0.0.1:'+httpServer.address().port;
 t.after(()=>{roomManager.stop();io.close();httpServer.close();});
 const call=async(session='',op='',params={},origin=url)=>{
   const res=await fetch(url+(op?'/api/account':'/api/session'),{
     method:op?'POST':'GET',headers:{Cookie:session,'Content-Type':'application/json',Origin:origin,'X-Eden-Account':'1'},
     body:op?JSON.stringify({op,...params}):undefined});
   return {cookie:res.headers.get('set-cookie')?.split(';')[0],status:res.status,...await res.json().catch(()=>({}))};
 };
 const guest=await call(),other=await call(),owner=guest.profile.userId;
 assert.equal(guest.googleEnabled,true);
 assert.equal((await call(guest.cookie,'challenge',{owner},'https://unrelated.invalid')).status,403);
 const {nonce}=await call(guest.cookie,'challenge',{owner});
 assert.equal((await call(other.cookie,'google',{owner,credential:nonce})).status,409);
 const result=await call(guest.cookie,'google',{owner,credential:nonce});
 assert.equal(result.switched,false);
 const account=await call(result.cookie);
 assert.equal(account.profile.accountType,'registered');
 assert.equal(account.profile.userId,owner);
 assert.equal(account.profile.friendCode,guest.profile.friendCode);
 assert.notEqual((await call(guest.cookie)).profile.userId,owner);
 assert.notEqual((await call(guest.cookie,'google',{owner,credential:nonce})).status,200);
 const second=other.profile.userId;
 const c=await call(other.cookie,'challenge',{owner:second});
 const access=await call(other.cookie,'google',{owner:second,credential:c.nonce});
 assert.equal(access.switched,true);
 assert.equal((await call(access.cookie)).profile.userId,owner);
 assert.equal((await call(access.cookie,'logout',{owner})).status,200);
 assert.notEqual((await call(access.cookie)).profile.userId,owner);
 assert.equal((await call(result.cookie)).profile.userId,owner);
});

test('cloud revisions are never silently replaced across devices',async()=>{
 const slots={},calls=[];
 const request=async({op,slot,save,version})=>{
   calls.push(op);
   if(op==='list')return {slots:structuredClone(slots)};
   if(op==='pull')return slots[slot];
   assert.equal(version,slots[slot]?.version||0);
   slots[slot]={version:version+1,save};return {slots:structuredClone(slots)};
 };
 const device=()=>{
   const m=new Map();
   const storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
   let conflicts=[],active=false;
   const sync=syncSlots({owner:'guest',storage,key:localKey,request,write:writeSlot,active:()=>active,
     refresh:()=>{},notify:(_,bad=[])=>{conflicts=bad;}});
   return {sync,save:(i,s)=>m.set(localKey(i),s),read:i=>m.get(localKey(i)),
     conflicts:()=>conflicts,play:()=>active=true};
 };
 const a=device(),b=device(),initial=JSON.stringify(newWorld('First'));
 a.save(1,initial);await a.sync.run();assert.equal(calls.length,0);
 await a.sync.toggle(true);assert.equal(slots[1].version,1);
 await b.sync.toggle(true);assert.equal(b.read(1),initial);
 await a.sync.run();assert.equal(slots[1].version,1);
 a.save(1,JSON.stringify(newWorld('Second')));await a.sync.run();await b.sync.run();
 assert.equal(b.read(1),a.read(1));
 b.save(1,JSON.stringify(newWorld('Offline')));a.save(1,JSON.stringify(newWorld('Online')));
 await a.sync.run();await b.sync.run();
 assert.deepEqual(b.conflicts(),[1]);assert.equal(slots[1].save,a.read(1));
 assert.equal(JSON.parse(b.read(1)).name,'Offline');
 b.sync.removed(1);b.save(1,null);await b.sync.run();assert.equal(b.read(1),null);
 a.save(2,initial);await a.sync.run();await b.sync.run();assert.equal(b.read(2),initial);
 b.play();a.save(2,JSON.stringify(newWorld('Fresh')));await a.sync.run();await b.sync.run();
 assert.deepEqual(b.conflicts(),[2]);assert.equal(b.read(2),initial);
 assert.equal(planSync('a',{version:3},null),'compare');
 a.sync.stop();b.sync.stop();
});

test('stale account requests cannot upload into a new profile',async t=>{
 const {httpServer,roomManager,io}=await createEdenServer();
 httpServer.listen(0,'127.0.0.1');await once(httpServer,'listening');
 t.after(()=>{roomManager.stop();io.close();httpServer.close();});
 const url='http://127.0.0.1:'+httpServer.address().port;
 const res=await fetch(url+'/api/vault',{method:'POST',headers:{'Content-Type':'application/json',
   'X-Eden-Vault':'1','X-Eden-Owner':'old-profile',Origin:url},body:JSON.stringify({op:'list'})});
 assert.equal(res.status,409);
 const html=await(await fetch(url)).text();
 assert.equal((html.match(/class="game-icon/g)||[]).length,13);
 assert.doesNotMatch(html,/cdn\.tailwindcss|@phosphor-icons|cdnjs\.cloudflare/);
 const model=await fetch(url+'/maine-coon.glb',{method:'HEAD'});
 assert.match(model.headers.get('cache-control'),/max-age=86400/);
});
