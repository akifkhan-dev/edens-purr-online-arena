import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {io as connect} from 'socket.io-client';
import {createEdenServer} from '../src/server.js';
import {db} from '../src/db/database.js';

test('Private reports, Google-only moderation, reversible socket pauses and history',{timeout:26000},async t=>{
  const {httpServer,io,roomManager}=await createEdenServer({identity:{clientId:'123-test.apps.googleusercontent.com',verify:async(value,_,nonce)=>{
    assert.equal(value,nonce);
    return 'moderator-qa';
  }}});
  const sockets=[];
  t.after(()=>{for(const s of sockets)s.disconnect();roomManager.stop();io.close();httpServer.close();delete process.env.EDEN_ADMIN_CODE});
  // SQL_CHECK
  httpServer.listen(0,'127.0.0.1');await once(httpServer,'listening');
  const url='http://127.0.0.1:'+httpServer.address().port;
  const session=async(cookie='')=>{
    const r=await fetch(url+'/api/session',{headers:{cookie}});
    const {profile}=await r.json();
    return {cookie:r.headers.get('set-cookie')?.split(';')[0]||cookie,id:profile.userId,code:profile.friendCode};
  };
  async function post(who,body,expected=200,path='support',origin=url){
    const r=await fetch(url+'/api/'+path,{method:'POST',headers:{Cookie:who.cookie,Origin:origin,'Content-Type':'application/json','X-Eden-Owner':who.id,'X-Eden-Support':'1','X-Eden-Account':'1','X-Eden-Vault':'1'},body:JSON.stringify(body)});
    const result=await r.json().catch(()=>({}));
    assert.equal(r.status,expected,JSON.stringify([body.op,result.error]));
    if(path!=='support')return {...result,cookie:r.headers.get('set-cookie')?.split(';')[0]};
    assert.equal(r.headers.get('cache-control'),'no-store');
    return result;
  }
  const owner=await session(),player=await session();
  const mine={op:'mine'},queue={op:'reports'},report={op:'report',area:'Explore',category:'Controls',details:'<b>Jump</b> stops while walking',diagnostics:{width:390,height:860,touch:true,standalone:false}};
  await post(player,queue,403);
  await post(player,{...report,owner:owner.id},400);
  await post(player,report,403,'support','https://example.org');
  await post({...player,id:owner.id},report,409);
  const {id}=await post(player,report,201);
  assert.deepEqual((await post(owner,mine)).rows,[]);
  assert.equal((await post(player,mine)).rows[0].id,id);
  const challenge=await post(owner,{op:'challenge',owner:owner.id},200,'account');
  const login=await post(owner,{op:'google',owner:owner.id,credential:challenge.nonce},200,'account');
  const admin=await session(login.cookie);
  await post(admin,queue,403);
  process.env.EDEN_ADMIN_CODE=player.code;
  await post(player,queue,403);
  process.env.EDEN_ADMIN_CODE=owner.code;
  assert.equal((await post(admin,mine)).admin,true);
  const {rows,counts}=await post(admin,queue);
  assert.equal(counts.open,1);
  assert.equal(rows[0].code,player.code);
  assert.equal(rows[0].diagnostics.width,390);
  assert.equal(rows[0].details,report.details);
  const review={op:'review',id,status:'Resolved'};
  await post(player,review,403);
  await post(admin,review);
  assert.equal((await post(player,mine)).rows[0].status,'Resolved');
  assert.equal((await post(admin,{...queue,status:'Open'})).rows.length,0);
  const pause={op:'moderate',code:player.code,hours:1,reason:'Test action'};
  await post(player,pause,403);
  await post(admin,{...pause,code:admin.code},403);
  await post(admin,{...pause,hours:2},400);
  function join(){
    const s=connect(url,{extraHeaders:{Cookie:player.cookie},transports:['websocket'],forceNew:true,reconnection:false});
    sockets.push(s);return s;
  }
  const s=join();await once(s,'room:joined');
  const connected=await post(admin,{op:'players',filter:'Online',query:player.code});
  assert.equal(connected.rows.length,1);
  assert.equal(connected.rows[0].online,true);
  assert.ok(!('email' in connected.rows[0]));
  const kicked=once(s,'disconnect');
  await post(admin,pause);await kicked;
  const [err]=await once(join(),'connect_error');
  assert.ok(err.data.until);
  assert.equal((await post(admin,{op:'players',filter:'Paused'})).rows[0].code,player.code);
  await post(player,mine);
  await post(admin,{...pause,hours:0});
  await once(join(),'room:joined');
  assert.equal((await post(admin,{op:'history'})).rows.length,2);
  const {key}=await post(admin,{op:'issue'},200,'vault');
  const fresh=await session();
  const recovery=await post(fresh,{op:'recover',code:key},200,'vault');
  const recovered=await session(recovery.cookie);
  assert.equal(recovered.id,admin.id);
  await post(recovered,queue,403);
  for(let i=0;i<4;i++)await post(player,report,201);
  await post(player,report,429);
});
