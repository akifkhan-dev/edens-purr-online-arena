import crypto from 'node:crypto';
import cookie from 'cookie';
import express from 'express';
import {z} from 'zod';
import {readWorld} from '../public/js/explore.js';
import {hashRawToken,signSessionToken,strictMutationLimiter,sessionMiddleware} from './middleware/security.js';

const slot=z.number().int().min(1).max(3);
const request=z.discriminatedUnion('op',[
 z.object({op:z.literal('list')}).strict(),
 z.object({op:z.literal('pull'),slot}).strict(),
 z.object({op:z.literal('push'),slot,version:z.number().int().nonnegative(),save:z.string().max(2000000)}).strict(),
 z.object({op:z.literal('issue')}).strict(),
 z.object({op:z.literal('recover'),code:z.string().regex(/^[a-zA-Z0-9_-]{43}$/)}).strict()
]);

// Lock a single owner's snapshots. Recovery consumes the key and creates
// the replacement session in the same transaction.
async function transaction(db,owner,secret,run){
 if(!db.usePostgres)return db._withMemoryLock(()=>{
   if(secret)owner=[...db.memory.vault].find(([,v])=>v.hash===secret)?.[0];
   if(!owner)return {error:'Invalid or already used code.'};
   const v=db.memory.vault.get(owner)??{slots:{}};
   const result=run(v);
   if(result.token)db.memory.sessions.set(hashRawToken(result.token),{userId:owner,expiresAt:new Date(Date.now()+90*86400000)});
   db.memory.vault.set(owner,v);return result;
 });
 const client=await db.pool.connect();
 try{
   await client.query('BEGIN');
   if(!secret)await client.query('INSERT INTO explore_vault (user_id) VALUES ($1) ON CONFLICT DO NOTHING',[owner]);
   const {rows:[v]}=await client.query('SELECT user_id, recovery_hash AS hash, slots FROM explore_vault WHERE '+(secret?'recovery_hash':'user_id')+'=$1 FOR UPDATE',[secret||owner]);
   if(!v){await client.query('ROLLBACK');return {error:'Invalid or already used code.'};}
   const result=run(v);
   if(result.changed)await client.query('UPDATE explore_vault SET slots=$1,recovery_hash=$2 WHERE user_id=$3',[v.slots,v.hash,v.user_id]);
   if(result.token)await client.query("INSERT INTO auth_sessions (token_hash,user_id,expires_at) VALUES ($1,$2,NOW()+interval '90 days')",[hashRawToken(result.token),v.user_id]);
   await client.query('COMMIT');return result;
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
export function vault(app,db){
 app.post('/api/vault',strictMutationLimiter,(req,res,next)=>{
   res.set('Cache-Control','no-store');
   if(!req.is('application/json')||req.get('X-Eden-Vault')!=='1'||req.get('Sec-Fetch-Site')==='cross-site'||
      (req.get('Origin')&&req.get('Origin')!== (process.env.PUBLIC_ORIGIN||req.protocol+'://'+req.get('host')).replace(/\/$/,'')))
     return res.sendStatus(403);
   next();
 },express.json({limit:'3mb'}),sessionMiddleware,async(req,res)=>{
   const expected=req.get('X-Eden-Owner');
   if(expected&&expected!==req.userId)return res.status(409).json({error:'Account changed. Reload this page.'});
   const parsed=request.safeParse(req.body);
   if(!parsed.success)return res.status(400).json({error:'Check your slot or recovery code.'});
   const {op,code,slot,save,version}=parsed.data;
   let name;
   if(op==='push'){
     try{name=readWorld(save).name;}catch{return res.status(400).json({error:'Invalid save.'});}
   }
   try{
     const reply=await transaction(db,req.userId,code&&hashRawToken('recover:'+code),v=>{
       if(op==='recover'){v.hash=null;return {changed:true,token:crypto.randomBytes(32).toString('base64url')};}
       if(op==='issue'){
         const key=crypto.randomBytes(32).toString('base64url');
         v.hash=hashRawToken('recover:'+key);
         return {key,changed:true};
       }
       const old=v.slots[slot];
       if(op==='pull')return old||{error:'Empty cloud slot.'};
       if(op==='push'){
         if((old?.version||0)!==version)return {error:'Cloud save changed. Refresh before saving.'};
         v.slots[slot]={name,version:version+1,time:Date.now(),save};
       }
       return {changed:op==='push',slots:Object.fromEntries(Object.entries(v.slots).map(([i,{name,time,version}])=>[i,{name,time,version}]))};
     });
     if(reply.token){
       res.setHeader('Set-Cookie',cookie.serialize('edens_purr_sid',signSessionToken(reply.token),{
         httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:90*86400}));
       return res.json({ok:true});
     }
     res.status(reply.error?409:200).json({...reply,owner:req.userId});
   }catch{res.status(503).json({error:'Save service unavailable.'});}
 });
}
