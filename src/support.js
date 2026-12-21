import {randomUUID} from 'node:crypto';
import cookie from 'cookie';
import {z} from 'zod';
import rateLimit from 'express-rate-limit';
import {hashRawToken, verifySignedSessionToken} from './middleware/security.js';

const code = z.string().regex(/^PURR-[A-F0-9]{10}$/);
const state = z.enum(['Open','Reviewing','Resolved']);
const page = z.number().int().min(0).max(100000).default(0);
const message = n => z.string().trim().min(n).max(1200).refine(s=>!s.includes('\0'));
const request = z.discriminatedUnion('op',[
  z.object({op:z.literal('mine')}).strict(),
  z.object({op:z.literal('report'),category:z.enum(['Graphics','Controls','Multiplayer','Saves','Gameplay','Other']),
    area:z.enum(['Menu','Arena','Explore','Startup']),details:message(8),
    diagnostics:z.object({width:z.number().int().min(1).max(65535),height:z.number().int().min(1).max(65535),
      touch:z.boolean(),standalone:z.boolean()}).strict().optional()}).strict(),
  z.object({op:z.literal('reports'),status:state.optional(),page}).strict(),
  z.object({op:z.literal('review'),id:z.string().uuid(),status:state}).strict(),
  z.object({op:z.literal('players'),query:z.string().trim().max(32).default(''),filter:z.enum(['All','Online','Paused']).default('All'),page}).strict(),
  z.object({op:z.literal('moderate'),code,hours:z.union([z.literal(0),z.literal(1),z.literal(24),z.literal(168)]),reason:message(4).refine(s=>s.length<=200)}).strict(),
  z.object({op:z.literal('history'),page}).strict()
]);
const adminCode=()=>code.safeParse(process.env.EDEN_ADMIN_CODE?.trim().toUpperCase()).data;
const size=15;
const fail=(status,error)=>Object.assign(new Error(error),{status});
const active=until=>Date.parse(until)>Date.now()?until:null;

export async function multiplayerUntil(db,id){
  if(!db.usePostgres)return active(db.memory.profiles.get(id)?.pausedUntil);
  const result=await db.pool.query('SELECT multiplayer_until FROM player_profiles WHERE user_id=$1',[id]);
  return active(result.rows[0]?.multiplayer_until);
}

async function canManage(db,req){
  if(!adminCode()||req.userProfile.accountType!=='registered'||req.userProfile.friendCode!==adminCode())return false;
  const token=verifySignedSessionToken(cookie.parse(req.headers.cookie||'').edens_purr_sid);
  if(!token)return false;
  const hash=hashRawToken(token);
  if(!db.usePostgres){
    const s=db.memory.sessions.get(hash);
    return s?.userId===req.userId && s.googleVerified===true && s.expiresAt>new Date();
  }
  return (await db.pool.query('SELECT 1 FROM auth_sessions WHERE token_hash=$1 AND user_id=$2 AND google_verified AND expires_at>now()',[hash,req.userId])).rows.length===1;
}

async function fileReport(db,report){
  // Five per hour per profile even across reloads. Serialize concurrent submissions.
  const tooMany=()=>fail(429,'Five reports sent this hour. Please try again later.');
  if(!db.usePostgres)return db._withMemoryLock(()=>{
    const recent=[...db.memory.reports.values()].filter(r=>r.reporter===report.reporter && Date.parse(r.created)>Date.now()-3600000);
    if(recent.length>=5)throw tooMany();
    db.memory.reports.set(report.id,report);
  });
  const c=await db.pool.connect();
  try{
    await c.query('BEGIN');
    await c.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[report.reporter]);
    const recent=await c.query("SELECT id FROM game_reports WHERE reporter=$1 AND created>now()-interval '1 hour' LIMIT 5",[report.reporter]);
    if(recent.rows.length>=5)throw tooMany();
    const {id,reporter,category,area,details,diagnostics}=report;
    await c.query('INSERT INTO game_reports(id,reporter,category,area,details,diagnostics) VALUES ($1,$2,$3,$4,$5,$6)',[id,reporter,category,area,details,diagnostics??null]);
    await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}

async function moderate(db,actor,{code,hours,reason}){
  if(code===adminCode())throw fail(403,'You cannot pause the administrator.');
  const until=hours?new Date(Date.now()+hours*3600000).toISOString():null;
  let target;
  if(db.usePostgres){
    const r=await db.pool.query(`WITH changed AS (
      UPDATE player_profiles SET multiplayer_until=$2 WHERE friend_code=$1 AND user_id<>$3 RETURNING user_id
    ) INSERT INTO game_moderation(actor,target,reason,until_time)
      SELECT $3,user_id,$4,$2 FROM changed RETURNING target`,[code,until,actor,reason]);
    target=r.rows[0]?.target;
  }else await db._withMemoryLock(()=>{
    const p=[...db.memory.profiles.values()].find(p=>p.friendCode===code&&p.userId!==actor);
    if(!p)return;
    target=p.userId;
    p.pausedUntil=until;
    db.memory.moderation.set(randomUUID(),{actor,target,reason,until,created:new Date().toISOString()});
  });
  if(!target)throw fail(404,'Player unavailable.');
  return {target,until};
}

async function list(db,input,owner,online){
  const {op,page=0,status,query='',filter}=input;
  const offset=page*size,limit=size+1;
  if(db.usePostgres){
    if(op==='history')return (await db.pool.query(`SELECT p.friend_code AS code,p.display_name AS name,m.reason,m.until_time AS until,m.created
      FROM game_moderation m JOIN player_profiles p ON p.user_id=m.target ORDER BY m.id DESC LIMIT $1 OFFSET $2`,[limit,offset])).rows;
    if(op==='players')return (await db.pool.query(`SELECT display_name AS name,friend_code AS code,level,server_region AS region,
      multiplayer_until AS until,user_id=ANY($1::uuid[]) AS online FROM player_profiles
      WHERE (strpos(lower(display_name),lower($2))>0 OR strpos(lower(friend_code),lower($2))>0)
      AND ($3='All' OR ($3='Online' AND user_id=ANY($1::uuid[])) OR ($3='Paused' AND multiplayer_until>now()))
      ORDER BY online DESC,friend_code LIMIT $4 OFFSET $5`,[[...online],query,filter,limit,offset])).rows;
    return (await db.pool.query(`SELECT r.id,r.category,r.area,r.details,r.diagnostics,r.status,r.created,p.friend_code AS code,p.display_name AS name
      FROM game_reports r JOIN player_profiles p ON p.user_id=r.reporter
      WHERE ($1::uuid IS NULL OR r.reporter=$1) AND ($2::text IS NULL OR r.status=$2)
      ORDER BY r.created DESC,r.id LIMIT $3 OFFSET $4`,[op==='mine'?owner:null,status??null,limit,offset])).rows;
  }
  const m=db.memory;
  const player=id=>({code:m.profiles.get(id).friendCode,name:m.profiles.get(id).name});
  if(op==='players')return [...m.profiles.values()].map(p=>({...player(p.userId),level:p.level,region:p.serverRegion,until:p.pausedUntil,online:online.has(p.userId)}))
    .filter(p=>[p.name,p.code].some(s=>s.toLowerCase().includes(query.toLowerCase())) && (filter==='All'||(filter==='Online'?p.online:active(p.until))))
    .sort((a,b)=>Number(b.online)-Number(a.online)||a.code.localeCompare(b.code)).slice(offset,offset+limit);
  if(op==='history')return [...m.moderation.values()].reverse().slice(offset,offset+limit).map(({target,actor,...rest})=>({...rest,...player(target)}));
  return [...m.reports.values()].reverse().filter(r=>(op!=='mine'||owner===r.reporter)&&(!status||status===r.status))
    .slice(offset,offset+limit).map(({reporter,...r})=>({...r,...player(reporter)}));
}

export function supportRoutes(app,db,io){
  const limit=rateLimit({windowMs:60000,max:45,message:{error:'Please wait a minute and retry.'}});
  app.post('/api/support',limit,async(req,res)=>{
    res.set('Cache-Control','no-store');
    const origin=(process.env.PUBLIC_ORIGIN||req.protocol+'://'+req.get('host')).replace(/\/$/,'');
    if(!req.is('application/json')||req.get('Origin')!==origin||req.get('X-Eden-Support')!=='1')return res.sendStatus(403);
    if(req.get('X-Eden-Owner')!==req.userId)return res.status(409).json({error:'Profile changed. Please reload.'});
    const parsed=request.safeParse(req.body);
    if(!parsed.success)return res.status(400).json({error:'Check the fields and try again.'});
    const input=parsed.data,{op}=input,owner=req.userId;
    try{
      if(op==='report'){
        const {category,area,details,diagnostics}=input;
        const id=randomUUID();
        await fileReport(db,{id,reporter:owner,category,area,details,diagnostics,status:'Open',created:new Date().toISOString()});
        return res.status(201).json({id});
      }
      const admin=await canManage(db,req);
      if(op==='mine')return res.json({admin,code:req.userProfile.friendCode,rows:(await list(db,input,owner)).slice(0,10)});
      if(!admin)return res.status(403).json({error:'Admin access requires the designated player and a fresh Google sign-in.'});
      if(op==='review'){
        if(db.usePostgres){
          const r=await db.pool.query('UPDATE game_reports SET status=$2 WHERE id=$1 RETURNING id',[input.id,input.status]);
          if(!r.rows.length)throw fail(404,'Report not found.');
        }else await db._withMemoryLock(()=>{
          const r=db.memory.reports.get(input.id);
          if(!r)throw fail(404,'Report not found.');
          r.status=input.status;
        });
        return res.json({ok:true});
      }
      if(op==='moderate'){
        const {target,until}=await moderate(db,owner,input);
        if(until)for(const socket of io.sockets.sockets.values())if(socket.userId===target){
          socket.emit('support:pause',until);
          socket.disconnect(true);
        }
        return res.json({ok:true,until});
      }
      const online=new Set([...io.sockets.sockets.values()].map(s=>s.userId));
      const counts=db.usePostgres?(await db.pool.query(`SELECT (SELECT count(*)::int FROM player_profiles) AS players,
        (SELECT count(*)::int FROM game_reports WHERE status='Open') AS open,
        (SELECT count(*)::int FROM player_profiles WHERE multiplayer_until>now()) AS paused`)).rows[0]:
        {players:db.memory.profiles.size,open:[...db.memory.reports.values()].filter(r=>r.status==='Open').length,
          paused:[...db.memory.profiles.values()].filter(p=>active(p.pausedUntil)).length};
      const rows=await list(db,input,owner,online);
      return res.json({counts:{...counts,online:online.size},rows:rows.slice(0,size),more:rows.length>size});
    }catch(e){
      if([403,404,429].includes(e.status))return res.status(e.status).json({error:e.message});
      return res.status(503).json({error:'Support is unavailable. Please try again.'});
    }
  });
}
