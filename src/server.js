import {supportRoutes, multiplayerUntil} from './support.js';
import {accountRoutes} from './account.js';
import compression from 'compression';
import cookie from 'cookie';
import {gatherings} from './gatherings.js';
import {vault} from './vault.js';
import {commonsRequest} from './commons.js';
import {outings} from './outings.js';
import {crossings} from './crossing.js';
import {duelLobby} from './arcade.js';
import {squares} from './square.js';
import {festivals} from './festival.js';
import {randomBytes} from 'node:crypto';
import {racePath,dist,week,pack,unpack} from '../public/js/island-rules.js';
import 'dotenv/config';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { z } from 'zod';

import { EXPLORE_RADIUS, newWorld, claimDrop, refreshDrops, catalogue, plots, validPaint } from '../public/js/explore.js';
import { db } from './db/database.js';
import {
  sessionMiddleware,
  authenticateSocketHandshake, hashRawToken, verifySignedSessionToken,
  apiLimiter,
  strictMutationLimiter
} from './middleware/security.js';
import { paymentService } from './services/paymentService.js';
import { RoomManager } from './multiplayer/RoomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

export async function createEdenServer({identity}={}) {
  await db.init();

  const app = express();
  if (process.env.RENDER === 'true') app.set('trust proxy', 1);
  const httpServer = http.createServer(app);

  app.use(
    helmet({
      crossOriginOpenerPolicy:{policy:'same-origin-allow-popups'},
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://accounts.google.com/gsi/client'],
          scriptSrcAttr: ["'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com/gsi/style'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          frameSrc: ["'self'", 'https://accounts.google.com/gsi/'],
          mediaSrc: ["'self'", 'blob:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          // Three's ImageBitmapLoader fetches embedded GLB textures via blob URLs.
          connectSrc: ["'self'", 'blob:', 'ws:', 'wss:', 'https://accounts.google.com/gsi/']
        }
      }
    })
  );

  const allowedOrigin = process.env.PUBLIC_ORIGIN || true;
  vault(app,db);
  app.use(cors({ origin: allowedOrigin, credentials: true }));
  app.use(express.json({ limit: '32kb' }));
  // Static assets and health probes should never create guest accounts.
  app.use((req,res,next) => {
    if (!req.path.startsWith('/api/') || req.path === '/api/health') return next();
    return sessionMiddleware(req,res,next);
  });

  const io = new SocketIOServer(httpServer, {
    cors: { origin: allowedOrigin, credentials: true },
    maxHttpBufferSize: 16 * 1024
  });

  const googleEnabled=accountRoutes(app,db,io,identity);
  supportRoutes(app,db,io);
  const roomManager = new RoomManager(io);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, postgres: db.usePostgres, regions: roomManager.getRegionCounts() });
  });

  app.get('/api/session', apiLimiter, async (req, res) => {
    try {
      const profile = await db.getFullProfileByUserId(req.userId);
      if (profile.pendingDisconnectPenalty) {
        await db.setMatchStatus(req.userId, { pendingDisconnectPenalty: false });
      }
      res.json({
        profile,googleEnabled,
        regions: roomManager.getRegionCounts(),
        paymentMode: paymentService.providerMode
      });
    } catch (err) {
      res.status(500).json({ error: 'FAILED_TO_LOAD_SESSION' });
    }
  });

  app.get('/api/rankings',apiLimiter,async(req,res)=>{
    try { res.json({rows:await db.rankings(req.userId)}); }
    catch { res.status(503).json({error:'RANKINGS_UNAVAILABLE'}); }
  });

  const careerSchema=z.object({
    type:z.enum(['claim','buy','wear','remove']),id:z.string().min(1).max(32)
  }).strict();
  app.post('/api/career',strictMutationLimiter,async(req,res)=>{
    const action=careerSchema.safeParse(req.body);
    if (!action.success) return res.status(400).json({error:'INVALID_ACTION'});
    try {
      const totals=await db.applyServerGameplayDelta(req.userId,{activity:action.data});
      for (const r of roomManager.rooms.values()) {
        const p=r.players.get(req.userId);
        if (p) Object.assign(p,{skin:totals.career.skin,accessory:totals.career.accessory});
      }
      res.json(totals);
    } catch(err) {
      const known=['GOAL_INCOMPLETE','NEED_POINTS','ITEM_LOCKED','UNKNOWN_ITEM','UNKNOWN_SLOT'];
      if (known.includes(err.message)) return res.status(400).json({error:err.message});
      res.status(503).json({error:'SAVE_FAILED'});
    }
  });

  const appearanceSchema = z.object({
    name: z.string().min(1).max(14).optional(),
    selectedBreed: z.string().optional(),
    selectedOutfit: z.string().optional(),
    selectedHat: z.string().optional(),
    useCustomColors: z.boolean().optional(),
    customEyeLeft: z.string().optional(),
    customEyeRight: z.string().optional(),
    serverRegion: z.string().optional(),
    currency: z.string().optional(),
    friends: z.array(z.string()).optional(),
    sfxEnabled: z.boolean().optional(),
    musicEnabled: z.boolean().optional(),
    vibrationEnabled: z.boolean().optional(),
    sfxVolume: z.number().optional(),
    musicVolume: z.number().optional()
  }).strict();

  app.post('/api/profile/appearance', strictMutationLimiter, async (req, res) => {
    const parsed = appearanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'INVALID_APPEARANCE_PAYLOAD' });
    }
    try {
      const updated = await db.updateAppearanceAndSettings(req.userId, parsed.data);
      for (const room of roomManager.rooms.values()) {
        const rp = room.players.get(req.userId);
        if (rp) {
          rp.name = updated.name;
          rp.breed = updated.selectedBreed;
          rp.outfit = updated.selectedOutfit;
          rp.hat = updated.selectedHat;
          rp.useCustomColors = updated.useCustomColors;
          rp.customEyeLeft = updated.customEyeLeft;
          rp.customEyeRight = updated.customEyeRight;
          rp.friends = updated.friends;
          room.notifyParty();
        }
      }
      return res.json({ profile: updated });
    } catch (err) {
      if (err.message === 'OUTFIT_NOT_OWNED') {
        return res.status(403).json({ error: 'OUTFIT_NOT_OWNED' });
      }
      return res.status(400).json({ error: err.message || 'UPDATE_FAILED' });
    }
  });

  const unlockSchema = z.object({
    outfitId: z.string().min(1).max(64)
  }).strict();

  app.post('/api/profile/unlock-outfit', strictMutationLimiter, async (req, res) => {
    const parsed = unlockSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'INVALID_UNLOCK_PAYLOAD' });
    }
    try {
      const updated = await db.unlockFreeOutfitWithPoints(req.userId, parsed.data.outfitId);
      for (const room of roomManager.rooms.values()) {
        const rp = room.players.get(req.userId);
        if (rp) rp.outfit = updated.selectedOutfit;
      }
      return res.json({ profile: updated });
    } catch (err) {
      if (err.message === 'PAID_OUTFIT_REQUIRES_VERIFIED_PAYMENT') {
        return res.status(403).json({ error: err.message });
      }
      return res.status(400).json({ error: err.message || 'UNLOCK_FAILED' });
    }
  });

  app.get('/api/payments/checkout-info/:outfitId', apiLimiter, (req, res) => {
    try {
      const info = paymentService.getCheckoutStatusForOutfit(req.params.outfitId);
      return res.json(info);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/payments/verify-order', strictMutationLimiter, async (req, res) => {
    const outfitId = typeof req.body?.outfitId === 'string' ? req.body.outfitId : '';
    const result = await paymentService.verifyPremiumPurchaseAttempt(req.userId, outfitId);
    if (!result.verified) {
      return res.status(403).json(result);
    }
    const profile = await db.getFullProfileByUserId(req.userId);
    return res.json({ ...result, profile });
  });

  app.use(compression());
  app.use(express.static(PUBLIC_DIR,{setHeaders(res,file){
    // Google checks the embedding origin. Keep paths and query strings private across sites.
    if(googleEnabled && file===path.join(PUBLIC_DIR,'index.html'))res.set('Referrer-Policy','strict-origin-when-cross-origin');
    if(file.endsWith('.glb')||file.endsWith('three.min.js'))res.set('Cache-Control','public, max-age=86400');
  }}));

  io.use(async (socket, next) => {
    try {
      const userId = await authenticateSocketHandshake(socket.handshake);
      if (!userId) return next(new Error('UNAUTHORIZED_SESSION'));
      const until=await multiplayerUntil(db,userId);
      if(until)return next(Object.assign(new Error('Multiplayer paused'),{data:{until}}));
      socket.userId = userId;
      const token=verifySignedSessionToken(cookie.parse(socket.handshake.headers.cookie||'').edens_purr_sid);
      socket.data.sessionRoom='session:'+hashRawToken(token);
      return next();
    } catch (err) {
      return next(new Error('SOCKET_AUTH_ERROR'));
    }
  });

  // One field per region, shared even across separate arena rooms.
  const fields=new Map(),races=new Map(),teas=new Map();
  const festival=festivals(io),square=squares(io),crossing=crossings(io);
  const duels=duelLobby();
  // The saved roster outlives a session. Only cats in this field reserve pets.
  const rosters=new Map();
  function availability(region){
    const members=rosters.get(region);
    if(!members)return;
    let taken=0;
    for(const mask of members.values())taken|=mask;
    for(const [client,own] of members)client.emit('friends:busy',taken&~own);
    if(!members.size)rosters.delete(region);
  }
  const raceInfo=r=>({start:r.start,now:Date.now(),count:r.players.size,winner:r.winner});
  const clock=setInterval(()=>{
    for(const [key,r] of races)if(Date.now()>r.start+60000||!r.players.size)races.delete(key);
  },3000);
  clock.unref();
  httpServer.once('close',()=>clearInterval(clock));
  const tickFields=setInterval(()=>{
    const now=Date.now();
    for(const [region,drops] of fields){
      if(!drops.some(d=>d.until<=now))continue;
      refreshDrops(drops,{x:0,z:0},now);
      io.to('field:'+region).emit('field:state',{drops,now});
    }
  },500);
  tickFields.unref();
  httpServer.once('close',()=>clearInterval(tickFields));

  const outing=outings(),gather=gatherings();
  io.on('connection', async socket => {
    const userId = socket.userId;
    socket.join(socket.data.sessionRoom);
    let room;
    const current = () => {
      const p = room?.players.get(userId);
      return p?.socketId === socket.id ? p : null;
    };
    let lastClaim=0,lastJoin=0;
    const request=z.object({i:z.number().int().min(0),x:z.number().finite(),z:z.number().finite(),y:z.number().finite()}).strict();
    let petRegion;
    function releaseRoster(){
      if(rosters.get(petRegion)?.delete(socket))availability(petRegion);
      petRegion=undefined;
    }
    socket.on('disconnect',releaseRoster);
    socket.on('friends:reserve',(data,reply)=>{
      const {mask,need}=data||{};
      if(typeof reply!=='function')return;
      if(!inField()||!Number.isInteger(mask)||mask<0||mask>63||!Number.isInteger(need)||need<0||(mask&need)!==need)return reply(false);
      const region=room.region;
      if(petRegion!==region)releaseRoster();
      petRegion=region;
      if(!rosters.has(region))rosters.set(region,new Map());
      const members=rosters.get(region);
      let busy=0;
      for(const [client,bits] of members)if(client!==socket)busy|=bits;
      // No release until we know the replacement is free.
      if(need&busy)return reply(false);
      const assigned=mask&~busy;
      if(members.get(socket)!==assigned){
        members.set(socket,assigned);
        availability(region);
      }
      reply(true);
    });
    socket.on('field:join',()=>{
      const p=current(),now=Date.now();
      if(!p || p.inMatch || p.watching || room.code)return;
      const region=room.region;
      if(now-lastJoin<400 && socket.rooms.has('field:'+region))return;
      lastJoin=now;
      if(!fields.has(region))fields.set(region,newWorld('').drops);
      socket.join('field:'+region);
      club.join();
      socket.emit('friends:ready');
      socket.emit('field:state',{drops:fields.get(region),now});
    });
    let lastPose=0,pose;
    const meeting=gather(socket,()=>room?.region,inField,()=>pose,houseEvent);
    const trip=outing(socket,()=>room?.region,inField,houseEvent);
    const partyTrip=crossing(socket,userId,()=>room?.region,inField,()=>club.name());
    const plaza=square(socket,userId,()=>room?.region,()=>pose,inField);
    const club=festival(socket,userId,()=>room?.region,current,()=>pose,inField);
    const quitDuel=duels(socket,()=>room?.region,inField,()=>pose);
    const point=z.object({x:z.number().finite(),z:z.number().finite(),y:z.number().min(0).max(40),angle:z.number().finite(),course:z.number().int().min(-1).max(59).refine(n=>n<=43||n>=48).optional(),style:z.number().int().min(0).max(3).optional(),mount:z.number().int().min(-1).max(7).optional(),gesture:z.number().int().min(0).max(3).optional(),dance:z.boolean().optional()}).strict();
    function inField(){
      const p=current();
      return p&&!p.inMatch&&!p.watching&&socket.rooms.has('field:'+room.region);
    }
    socket.on('field:pose',data=>{
      const now=Date.now();
      if(!inField()||now-lastPose<95||!point.safeParse(data).success||Math.hypot(data.x,data.z)>EXPLORE_RADIUS)return;
      if(pose?.course===16&&data.course!==16)plaza.leave();
      lastPose=now;pose=data;
      const peer={...data,id:socket.id,name:club.name(),coat:current().breed};
      if(meeting.send(peer))return;
      if(data.course===55||data.course===58){
        if(socket.data.district)socket.to('district:'+room.region+':'+socket.data.district).volatile.emit('field:peer',{...peer,outing:socket.data.district});
        return;
      }
      if(data.course>=50&&data.course<=53)return trip.pose(peer);
      if(data.course===48||data.course===49)return partyTrip.pose(peer);
      if(data.course===16&&plaza.concealed()){
        plaza.reveal(peer);
        return;
      }
      if(data.course===13){
        if(tea)socket.to(tea.channel).volatile.emit('field:peer',peer);
        return;
      }
      socket.to('field:'+room.region).volatile.emit('field:peer',peer);
      const r=races.get(room.region),entry=r?.players.get(socket.id);
      if(!entry||now<r.start||now>r.start+60000||r.winner)return;
      if(!entry.next&&dist(data,racePath[0])>4)return;
      if(now-entry.at<300 || dist(data,racePath[entry.next])>3.05)return;
      entry.at=now;
      entry.next++;
      socket.emit('race:gate',entry.next);
      if(entry.next===racePath.length){
        r.winner=socket.id;
        io.to('race:'+room.region).emit('race:state',raceInfo(r));
      }
    });
    socket.on('race:join',data=>{
      if(point.safeParse(data).success)pose=data;
      if(!inField()||!pose||dist(pose,racePath[0])>4)return socket.emit('race:error','Stand on the start ring');
      const now=Date.now(),key=room.region;
      let r=races.get(key);
      if(!r||r.winner||now>=r.start+60000){
        io.in('race:'+key).socketsLeave('race:'+key);
        r={players:new Map(),start:now+10000};
        races.set(key,r);
      }
      if(now>=r.start)return socket.emit('race:error','Race in progress. Try again shortly.');
      r.players.set(socket.id,{next:0,at:0});
      socket.join('race:'+key);
      io.to('race:'+key).emit('race:state',raceInfo(r));
    });
    function quitRace(){
      if(!room)return;
      const key=room.region,r=races.get(key);
      socket.leave('race:'+key);
      if(r?.players.delete(socket.id)&&!r.winner){
        if(!r.players.size)races.delete(key);
        else io.to('race:'+key).emit('race:state',raceInfo(r));
      }
    }
    socket.on('race:leave',quitRace);
    socket.on('disconnect',quitRace);
    let tea=null;
    function leaveTea(){
      if(!tea)return;
      const group=tea;tea=null;
      socket.leave(group.channel);
      if(group.host===socket.id){
        teas.delete(group.code);
        io.to(group.channel).emit('tea:end');
        io.in(group.channel).socketsLeave(group.channel);
      }
    }
    socket.on('tea:leave',leaveTea);
    socket.on('disconnect',leaveTea);
    function leaveDistrict(){
      if(socket.data.district)socket.leave(socket.data.square);
      delete socket.data.district;delete socket.data.square;
    }
    function leaveField(){
      leaveDistrict();
      meeting.leave();releaseRoster();quitDuel();partyTrip.leave();trip.leave();
      club.clear();plaza.leave();
      leaveTea();
      quitRace();pose=null;
      if(room)socket.leave('field:'+room.region);
    }
    socket.on('field:leave',leaveField);
    socket.on('field:take',(input,ack)=>{
      if(typeof ack!=='function')return;
      const p=current(),now=Date.now();
      if(!p || p.inMatch || p.watching || !socket.rooms.has('field:'+room.region) ||
         now-lastClaim<350 || !request.safeParse(input).success)return ack(false);
      lastClaim=now;
      const drops=fields.get(room.region);
      // Validate and reserve synchronously before sending any replies.
      if(!drops || !claimDrop(drops,input.i,input,now))return ack(false);
      io.to('field:'+room.region).emit('field:state',{drops,now});
      ack(true);
    });
    async function join(profile, level = null, target = null) {
      if (!socket.connected || !profile) return;
      const next = target || roomManager.findAvailableRoom(profile.serverRegion,userId,level);
      if (room && room !== next) socket.leave(room.roomId);
      leaveField();
      room = next;
      for(const channel of socket.rooms) if(channel.startsWith('houses:')) socket.leave(channel);
      socket.join('houses:'+room.region);
      socket.join(room.roomId);
      socket.data.contact=profile.friendCode;
      socket.data.position=()=>inField()?pose:null;
      const p = room.addOrReconnectPlayer(userId,socket.id,profile);
      socket.emit('room:joined', {
        roomId:room.roomId, region:room.region, playerId:userId, profile,
        collectibles:[...room.collectibles.values()],
        now:Date.now(),party:room.partyState(), watch:p.watching ? room.watchState() : null,
        match:p.inMatch ? room.matchState(p) : null
      });
      room.notifyParty();
      room.broadcastSnapshot();
    }
    socket.on('player:move', payload => {
      if (current() && payload && typeof payload === 'object') room.handlePlayerMove(userId,payload);
    });
    socket.on('player:action', action => {
      if (current()) room.handlePlayerAction(userId,action);
    });
    socket.on('match:round_advance', payload => {
      if (payload?.early === true) room.requestEarly(current(),payload.round);
    });
    socket.on('match:quit_midgame', () => room?.endPlayer(current(),'quit'));
    socket.on('disconnect', () => roomManager.handleDisconnect(userId,socket.id));

    // Don't let a second start, region change or reconnect race pending rewards.
    let queued = Promise.resolve();
    function enqueue(task) {
      queued = queued.then(task).catch(err => {
        console.error('[room]',err);
        socket.emit('match:error','Could not load the match. Please reconnect.');
      });
    }
    enqueue(async () => {
      for (const r of roomManager.rooms.values()) await r.players.get(userId)?.saved;
      const profile = await db.getFullProfileByUserId(userId);
      // A process restart can end a room while the persisted account survives.
      // Clear the stale flag without charging a player for a server restart.
      if (profile.inActiveMatch && ![...roomManager.rooms.values()].some(r=>r.players.get(userId)?.inMatch)) {
        await db.setMatchStatus(userId,{inActiveMatch:false});
        profile.inActiveMatch = false;
      }
      await join(profile);
    });
    // Only authenticated sockets in the same public region can browse a neighborhood.
    let windowStart=Date.now(),requests=0;
    function houseEvent(event,schema,handler) {
      socket.on(event,(input,ack)=>{
        if(typeof ack!=='function') return;
        if(Date.now()-windowStart>=60000) { windowStart=Date.now();requests=0; }
        if(++requests>90) return ack({error:'Slow down'});
        const parsed=schema.safeParse(input);
        if(!parsed.success) return ack({error:'Invalid request'});
        enqueue(async()=>{
          if(!current() || !socket.connected) return ack({error:'Reconnect'});
          try { ack(await handler(parsed.data)); }
          catch(err) {
            console.error('[houses]',err);
            ack({error:'House sync unavailable'});
          }
        });
      });
    }
    houseEvent('tea:enter',z.union([
      z.object({code:z.string().regex(/^[0-9A-F]{6}$/)}).strict(),
      z.object({items:z.array(z.string().max(350)).max(catalogue.length+1),invite:z.string().regex(/^PURR-[A-F0-9]{10}$/).optional()}).strict()
    ]),async({code,items,invite})=>{
      if(!inField())return {error:'Enter Explore first'};
      let group;
      if(items){
        const {owned}=unpack(items);
        if(!owned.includes('deck')||new Set(owned).size!==owned.length||!validPaint(owned)||
          owned.some(id=>!catalogue.some(i=>i.id===id&&(!i.needs||owned.includes(i.needs)))))
          return {error:'Invalid cottage'};
        do{code=randomBytes(3).toString('hex').toUpperCase();}while(teas.has(code));
        group={host:socket.id,code,items,region:room.region,channel:'tea:'+code};
      }else{
        group=teas.get(code);
        if(!group||group.region!==room.region||group.host===socket.id)return {error:'Check the code and server'};
        if(io.sockets.adapter.rooms.get(group.channel)?.size>=8)return {error:'The cottage is full'};
      }
      if(invite){
        const peer=[...io.sockets.sockets.values()].find(s=>s.data.contact===invite&&s.rooms.has('field:'+room.region));
        const friends=await db.exchange(room.region,userId,club.name(),{kind:'friends',op:'list',own:socket.data.contact},pose);
        if(!socket.connected||!inField()||group.region!==room.region||!peer?.connected||!friends.friends?.some(f=>f.code===invite)){
          return {error:'Invite an online friend in this region.'};
        }
        peer.emit('circle:notice',{op:'house',name:club.name(),invite:group.code});
      }
      leaveTea();tea=group;teas.set(code,group);socket.join(group.channel);
      return {code,items:group.items};
    });
    let lastPaw=-Infinity;
    const recipient=z.string().regex(/^PURR-[A-F0-9]{10}$/);
    // Ephemeral, directed messages only. Keep photo previews below the existing 16 KiB socket limit.
    houseEvent('paw:send',z.union([
      z.object({code:recipient,text:z.string().trim().min(1).max(160)}).strict(),
      z.object({code:recipient,photo:z.string().max(12000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/)}).strict()
    ]),async req=>{
      if(!inField())return {error:'Enter Explore first'};
      const now=Date.now();
      if(now-lastPaw<800)return {error:'Please wait a moment'};
      lastPaw=now;
      const region=room.region,channel='field:'+region,own=socket.data.contact;
      const data=await db.exchange(region,userId,club.name(),{kind:'friends',op:'list',own},pose);
      if(!inField()||room.region!==region||!data.friends?.some(f=>f.code===req.code))
        return {error:'Choose an accepted friend in your region'};
      const peer=[...io.sockets.sockets.values()].find(s=>s.data.contact===req.code&&s.rooms.has(channel));
      if(!peer?.connected)return {error:'Your friend is offline'};
      peer.emit('paw:message',{name:club.name(),text:req.text,photo:req.photo});
      return {ok:true};
    });
    houseEvent('circle',z.object({
      op:z.enum(['list','ask','accept','decline','remove','gift','quest','play']),
      code:z.string().regex(/^PURR-[A-F0-9]{10}$/).optional(),
      item:z.number().int().min(0).max(11).optional(),
      move:z.enum(['Sit','Nap','Hop']).optional()
    }).strict(),async req=>{
      if(!inField())return {error:'Enter Explore first'};
      const own=socket.data.contact;
      const online=new Map();
      for(const id of io.sockets.adapter.rooms.get('field:'+room.region)||[]){
        const peer=io.sockets.sockets.get(id);
        if(peer?.data.contact)online.set(peer.data.contact,peer);
      }
      const peer=online.get(req.code),other=peer?.data.position();
      if(req.op==='play'&&(!req.move||pose?.course!==-1||other?.course!==-1||dist(pose,other)>9))return {error:'Stand within 9 m on the island.'};
      const result=await db.exchange(room.region,userId,club.name(),{...req,kind:'friends',own,point:!!peer,other},pose);
      if(result.error)return result;
      if(req.op!=='list'&&peer){
        const msg={op:req.op,code:own,name:club.name(),move:req.move,item:req.item};
        if(req.op==='play')msg.at=Date.now()+800;
        peer.emit('circle:notice',{...msg,peer:socket.id});
        if(req.op==='play')socket.emit('circle:notice',{...msg,peer:peer.id});
      }
      for(const p of result.friends)p.online=online.has(p.code);
      return result;
    });
    houseEvent('commons',commonsRequest,async req=>{
      if(!inField())return {error:'Enter Explore first'};
      const region=room.region;
      const result=await db.exchange(region,userId,club.name(),{...req,kind:'commons'},pose);
      if(result.error||!inField()||region!==room.region||req.op==='read')return result;
      const key=result.group?.key;
      if(key!==socket.data.district){
        leaveDistrict();
        if(key){
          socket.data.district=key;
          socket.data.square='district:'+region+':'+key;
          socket.join(socket.data.square);
        }
      }
      if(key&&['grow','gather','build','event','join','prepare','serve','share','unshare'].includes(req.op))
        socket.to(socket.data.square).emit('district:update',result.group);
      return result;
    });
    houseEvent('town:act',z.object({
      op:z.enum(['view','start','quit','work','snack','eat','buy','equip','resell','sell','list','withdraw','take']),
      item:z.number().int().min(0).max(11).optional(),step:z.number().int().min(0).max(5).optional(),
      price:z.number().int().min(1).max(99).optional(),id:z.string().uuid().optional()
    }).strict(),req=>inField()?db.exchange(room.region,userId,club.name(),{kind:'town',...req},pose):{error:'Enter Explore first'});
    houseEvent('market:act',z.object({
      kind:z.enum(['view','order','swap','cancel','craft','bonus','note']),
      item:z.number().int().min(0).max(11).optional(),want:z.number().int().min(0).max(11).optional(),
      plot:z.string().uuid().optional(),id:z.string().uuid().optional()
    }).strict(),req=>inField()?db.exchange(room.region,userId,club.name(),req,pose):{error:'Enter Explore first'});
    houseEvent('houses:list',z.number().int().min(0).max(1000000),
      page=>db.neighbors(userId,room.region,page,plots.length));
    houseEvent('houses:vote',z.object({id:z.string().uuid(),reaction:z.enum(['Cozy','Creative','Dream garden'])}),
      async({id,reaction})=>({ok:await db.vote(userId,room.region,id,reaction,week(Date.now()))}));
    houseEvent('houses:weekly',z.null(),async()=>({top:await db.topHouses(room.region,week(Date.now()))}));
    houseEvent('houses:save',z.object({
      slot:z.number().int().min(1).max(3),
      items:z.array(z.string().max(350)).max(catalogue.length+1)
    }).strict(),async({slot,items})=>{
      let layout,display;
      try{({owned:items,layout,display}=unpack(items));}catch{return {error:'Invalid layout'};}
      if(items.some(id=>!catalogue.some(i=>i.id===id))||!validPaint(items) || new Set(items).size!==items.length ||
         catalogue.some(i=>items.includes(i.id)&&i.needs&&!items.includes(i.needs)))
        return {error:'Invalid layout'};
      const ordered=catalogue.map(i=>i.id).filter(id=>items.includes(id));
      if(await db.putHouse(userId,slot,pack({owned:ordered,layout,display},ordered))) socket.to('houses:'+room.region).emit('houses:changed');
      return {ok:true};
    });
    socket.on('watch:start',()=>{
      const p=current();
      if (!p?.canWatch || p.inMatch) return socket.emit('watch:unavailable');
      p.watching=true;
      socket.emit('watch:start',room.watchState());
      room.notifyParty();
      room.broadcastSnapshot();
    });
    socket.on('watch:stop',()=>{
      const p=current();
      if (p) {p.canWatch=p.watching=false; room.notifyParty();}
    });

    socket.on('party:action',data=>enqueue(async()=>{
      const error=message=>socket.emit('party:error',message);
      const p=current();
      if (!p || p.inMatch || p.watching) return error('Leave the match first.');
      await p.saved;
      const profile=await db.getFullProfileByUserId(userId);
      if (!socket.connected || current()!==p || p.inMatch || p.watching) return;
      let target;
      if (data?.type==='leave' && room.code) {
        socket.leave(room.roomId);
        roomManager.detach(room,userId);
        return join(profile);
      }
      if (room.code) return error('Leave this room before joining another.');
      if (data?.type==='create') target=roomManager.createParty(room.region);
      else if (data?.type==='join' && typeof data.code==='string') {
        target=roomManager.rooms.get('invite_'+data.code.trim().toUpperCase());
        if (!target?.code) return error('Check the code. This room may have closed.');
        if (target.entrants.length || target.watched) return error('That match is already running.');
        if (!target.hasCapacityFor(userId)) return error('Room is full.');
      } else return error('Choose create or enter a room code.');
      socket.leave(room.roomId);
      roomManager.detach(room,userId);
      await join(profile,null,target);
    }));
    socket.on('match:start', () => enqueue(async () => {
      const p = current();
      if (!p || p.inMatch) return;
      await p.saved;
      if (!current() || !socket.connected) return;
      if (p.watching) return;
      if (room.code) {
        if (room.entrants.length || room.watched) return socket.emit('match:error','Wait for this match to finish.');
        return room.toggleReady(p);
      }
      if (!room.canEnter(p.level)) await join(await db.getFullProfileByUserId(userId),p.level);
      if (current() && socket.connected) await room.startMatchForPlayer(userId);
    }));
    socket.on('room:switch_region', payload => enqueue(async () => {
      const p = current();
      if (!p || p.inMatch || p.watching || room.code || typeof payload?.region !== 'string') return;
      await p.saved;
      await join(await db.updateAppearanceAndSettings(userId,{serverRegion:payload.region}));
    }));
  });

  return { app, httpServer, io, roomManager };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const port = Number(process.env.PORT) || 3000;
  createEdenServer()
    .then(({ httpServer }) => {
      httpServer.listen(port, () => {
        console.log(`[EDEN'S PURR SERVER] Live on http://localhost:${port}`);
      });
    })
    .catch((err) => {
      console.error('[SERVER STARTUP ERROR]', err);
      process.exit(1);
    });
}
