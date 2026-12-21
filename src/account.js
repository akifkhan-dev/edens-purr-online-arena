import {randomBytes} from 'node:crypto';
import {createRemoteJWKSet,jwtVerify} from 'jose';
import cookie from 'cookie';
import {strictMutationLimiter,hashRawToken,verifySignedSessionToken,signSessionToken} from './middleware/security.js';

const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
export async function googleSubject(token,audience,nonce,keys=googleKeys){
  const {payload}=await jwtVerify(token,keys,{
    algorithms:['RS256'],issuer:['accounts.google.com','https://accounts.google.com'],
    audience,requiredClaims:['sub','iat','exp','nonce'],maxTokenAge:'10m'
  });
  if(!nonce||payload.nonce!==nonce||typeof payload.sub!=='string'||!payload.sub.length||
     payload.sub.length>255||(payload.azp&&payload.azp!==audience))throw Error('Invalid identity');
  return payload.sub;
}

async function exchange(db,guest,oldHash,subject,nextHash){
  // Both sign-out and sign-in invalidate the initiating session. Never join two
  // profiles by email or move inventory between an existing owner and a guest.
  if(!db.usePostgres)return db._withMemoryLock(()=>{
    if(db.memory.sessions.get(oldHash)?.userId!==guest)return null;
    let owner;
    if(subject){
      const user=db.memory.users.get(guest);
      if(user.accountType!=='guest')return null;
      owner=[...db.memory.users.values()].find(u=>u.googleSubject===subject)?.id;
      if(!owner){owner=guest;user.googleSubject=subject;user.accountType='registered';}
      db.memory.sessions.set(nextHash,{userId:owner,googleVerified:true,expiresAt:new Date(Date.now()+90*86400000)});
    }
    db.memory.sessions.delete(oldHash);
    return owner||true;
  });
  const c=await db.pool.connect();
  try{
    await c.query('BEGIN');
    const old=await c.query('DELETE FROM auth_sessions WHERE token_hash=$1 AND user_id=$2 AND expires_at>now()',[oldHash,guest]);
    if(!old.rowCount){await c.query('ROLLBACK');return null;}
    let owner;
    if(subject){
      const me=await c.query("SELECT id FROM users WHERE id=$1 AND account_type='guest' FOR UPDATE",[guest]);
      if(!me.rowCount){await c.query('ROLLBACK');return null;}
      const prior=await c.query('SELECT id FROM users WHERE google_subject=$1',[subject]);
      owner=prior.rows[0]?.id||guest;
      if(owner===guest)await c.query("UPDATE users SET account_type='registered',google_subject=$1 WHERE id=$2",[subject,guest]);
      await c.query("INSERT INTO auth_sessions(token_hash,user_id,expires_at,google_verified) VALUES($1,$2,now()+interval '90 days',true)",[nextHash,owner]);
    }
    await c.query('COMMIT');
    return owner||true;
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}

export function accountRoutes(app,db,io,{clientId=process.env.GOOGLE_CLIENT_ID,verify=googleSubject}={}){
  const challenges=new Map();
  const enabled=/^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(clientId||'');
  app.post('/api/account',strictMutationLimiter,async(req,res)=>{
    res.set('Cache-Control','no-store');
    const expected=(process.env.PUBLIC_ORIGIN||req.protocol+'://'+req.get('host')).replace(/\/$/,'');
    if(!req.is('application/json')||req.get('Origin')!==expected||req.get('X-Eden-Account')!=='1')return res.sendStatus(403);
    const {op,credential,owner}=req.body||{};
    const raw=verifySignedSessionToken(cookie.parse(req.headers.cookie||'').edens_purr_sid);
    if(!raw||owner!==req.userId)return res.status(409).json({error:'Profile changed. Reload this page.'});
    const old=hashRawToken(raw);
    if(op!=='logout'&&!enabled)return res.status(503).json({error:'Google sign-in is not configured.'});
    if(op==='challenge'){
      for(const [k,v] of challenges)if(v.until<=Date.now())challenges.delete(k);
      if(challenges.size>=2048)return res.sendStatus(429);
      const nonce=randomBytes(32).toString('base64url');
      challenges.set(old,{nonce,until:Date.now()+600000});
      return res.json({nonce,clientId});
    }
    const challenge=challenges.get(old);
    challenges.delete(old);
    const logout=op==='logout';
    let subject;
    if(!logout){
      if(op!=='google'||typeof credential!=='string'||credential.length>8192||!challenge||challenge.until<=Date.now())
        return res.status(400).json({error:'Reopen Cloud saves to start sign-in again.'});
      try{subject=await verify(credential,clientId,challenge.nonce);}
      catch{return res.status(401).json({error:'Google could not verify this sign-in. Reopen Cloud saves and try again.'});}
    }else if(req.userProfile.accountType!=='registered')return res.sendStatus(400);
    try{
      const next=randomBytes(32).toString('base64url');
      const target=await exchange(db,req.userId,old,subject,hashRawToken(next));
      if(!target)return res.status(409).json({error:'Profile changed. Reload this page.'});
      res.setHeader('Set-Cookie',cookie.serialize('edens_purr_sid',logout?'':signSessionToken(next),{
        httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:logout?0:90*86400
      }));
      res.json({ok:true,switched:!logout&&target!==req.userId});
      io.in('session:'+old).disconnectSockets(true);
    }catch{res.status(503).json({error:'Account unavailable. Please retry.'});}
  });
  return enabled;
}
