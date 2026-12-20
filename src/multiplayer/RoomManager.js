import {sweep} from '../../public/js/solids.js';
import {randomInt} from 'node:crypto';
import {matchRecord} from '../../public/js/career.js';
import {roundDuration, roundReward, standings, clearBonus} from '../../public/js/match-rules.js';
import { arenaTheme, safeStart, startSpot, spacedDrop, PICKUP_COUNT, BotArena, hazardContact, HAZARD_RECOVERY } from '../../public/js/bot-arena.js';
import {
  PHYSICS_CONSTANTS,
  BOT_PROFILES,
  VALID_REGIONS
} from '../config/catalog.js';
import { db } from '../db/database.js';

class GameRoom {
  constructor(roomId, region, io, maxPlayers = 16) {
    this.roomId = roomId;
    this.region = region;
    this.io = io;
    this.maxPlayers = maxPlayers;
    this.players = new Map();

    this.collectibles = new Map();
    this.initCollectibles();
    this.initBots();
  }

  initCollectibles() {
    this.collectibles.clear();
    for (let i = 0; i < PICKUP_COUNT; i++) {
      const id = `col_${i}`;
      const type = i % 4 === 0 ? 'star' : 'yarn';
      const value = type === 'star' ? 35 : 20;
      const pos = this.randomIslandPosition();
      this.collectibles.set(id, { id, type, value, x: pos.x, y: 0.8, z: pos.z });
    }
  }

  initBots() {
    this.arena = new BotArena(BOT_PROFILES, event => this.onArenaEvent(event));
    this.bots = new Map(this.arena.bots.map(bot => [bot.id, bot]));
  }

  get entrants() {
    return [...this.players.values()].filter(p => p.inMatch);
  }

  get watched() {
    return [...this.players.values()].some(p=>p.watching);
  }

  partyState() {
    if (!this.code) return null;
    return {code:this.code, active:!!this.entrants.length || this.watched,
      members:[...this.players.values()].filter(p=>p.connected).map(p=>({
        id:p.id,name:p.name,ready:!!p.inLobbyReady,level:p.level
      }))};
  }

  notifyParty() {
    if (this.code) this.io.to(this.roomId).emit('party:state',this.partyState());
  }

  toggleReady(p) {
    if (!this.code || !p?.connected || this.entrants.length || this.watched) return;
    p.inLobbyReady=!p.inLobbyReady;
    const members=[...this.players.values()].filter(m=>m.connected);
    if (members.length>=2 && members.every(m=>m.inLobbyReady)) {
      // Start together on a shared map even when personal levels differ.
      const level=Math.min(...members.map(m=>m.level));
      for (const m of members) {
        m.inLobbyReady=false;
        this.startMatchForPlayer(m.id,level);
      }
    }
    this.notifyParty();
  }

  watchState() {
    return {venueSeed:this.venueSeed,round:this.round,level:this.level,remaining:this.remaining,
      collectibles:[...this.collectibles.values()]};
  }

  canEnter(level) {
    if (this.watched && !this.entrants.length) return false;
    return !this.entrants.length ||
      (level === this.level && this.round === 1 && this.arena.roundTime < 10);
  }

  // Serialize each player's writes. The browser only receives confirmed balances.
  save(p, change) {
    p.saved = (p.saved || Promise.resolve()).then(async () => {
      const totals = await db.applyServerGameplayDelta(p.id, change);
      if (!totals) throw new Error('Unknown player');
      p.level = totals.level;
      p.totals = totals;
      this.io.to(p.socketId).emit('match:reward', totals);
      return totals;
    }).catch(err => {
      console.error('[match save]', err);
      this.io.to(p.socketId).emit('match:error', 'Progress could not be saved. Please reconnect.');
      return null;
    });
    return p.saved;
  }

  onArenaEvent(event) {
    const attacker = this.players.get(event.id);
    const victim = this.players.get(event.victim);
    if (attacker && event.type === 'pickup') {
      this.progressMission(attacker, 'yarn');
      this.save(attacker, {activity:{type:'orb'}, pointsDelta: Math.ceil(event.points / 2)});
    }
    if (event.type === 'boop' && !event.friendly) {
      if (attacker) {
        this.progressMission(attacker, 'boop');
        this.save(attacker, {activity:{type:'boop'}, pointsDelta: 25 + (event.knockout ? 80 : 0), kosDelta: event.knockout ? 1 : 0});
      }
      if (victim) victim.roundBoopsReceived++;
    }
    this.io.to(this.roomId).emit('arena:event', event);
    if (victim?.inMatch && victim.roundBoopsReceived >= 3) this.endPlayer(victim,'boop');
  }

  endPlayer(p, reason, extra = {}, change = {}) {
    if (!p?.inMatch) return;
    p.inMatch = false;
    p.isPouncing = false;
    const penalty = ['quit','disconnect','freeze'].includes(reason);
    p.canWatch = reason==='boop' || reason==='freeze';
    const mode=this.code ? 'private' : 'public';
    const result = {reason,mode,level:this.level,score:p.score,...extra};
    this.notifyParty();
    this.save(p, {
      levelDelta: penalty ? -1 : 0, inActiveMatch:false,
      pendingDisconnectPenalty: reason === 'disconnect' && !this.code, ...change,
      activity:{type:'result',record:matchRecord(result,mode,this.round,p.id)},
      ...(this.code ? {levelDelta:0} : {})
    }).then(totals => {
      this.notifyParty();
      if (totals && p.connected) this.io.to(p.socketId).emit('match:result',{...result,totals});
    });
    return p.saved;
  }

  resetForRound(p) {
    Object.assign(p, {
      currentRound:this.round, roundBoopsReceived:0, roundFreezeCount:0, idleSeconds:0,
      pounceTimer:0, pounceCooldown:0, isPouncing:false, unconsciousTimer:0, freezeTimer:0,
      napTimer:0, superpowerTimer:0, superpowerUsedThisRound:false, hitDelay:6,
      pvpDelay:0, challengeDelay:0, hopDelay:0, hopResetTimer:0, hopCount:0, boopTimestamps:[],
      lastMovedX:p.x, lastMovedZ:p.z, hazardCooldown:0, ready:false,
      missions:this.createMissionsForRound(this.round,this.level)
    });
  }

  beginRound(round) {
    this.round = round;
    this.remaining = roundDuration(this.level);
    this.arena.setRound(this.level,round,this.remaining,arenaTheme(this.venueSeed??0,round));
    for (const p of this.entrants) {
      if(!safeStart(p,this.arena.layout)){
        const others=this.entrants.filter(q=>p!==q).concat(this.arena.bots);
        Object.assign(p,startSpot(others,this.arena.layout),{y:0,vx:0,vy:0,vz:0});
      }
      this.resetForRound(p);
    }
  }

  matchState(p) {
    return {
      venueSeed:this.venueSeed,round:this.round, remaining:this.remaining, level:this.level, score:p.score,
      x:p.x,y:p.y,z:p.z, rotY:p.rotY, boops:p.roundBoopsReceived, freezes:p.roundFreezeCount,
      missions:p.missions, ready:p.ready, usedPower:p.superpowerUsedThisRound,
      superpowerTimer:p.superpowerTimer, hopCount:p.hopCount, hopResetTimer:p.hopResetTimer,
      pounceCooldown:p.pounceCooldown, idleSeconds:p.idleSeconds
    };
  }

  startMatchForPlayer(userId,partyLevel) {
    const p = this.players.get(userId);
    if (!p?.connected || p.inMatch || p.watching || (this.code && !partyLevel) ||
        !this.canEnter(partyLevel || p.level)) return;
    if (!this.entrants.length) {
      for (const other of this.players.values()) other.canWatch=false;
      this.level = partyLevel || p.level;
      this.venueSeed=randomInt(20);
      this.initBots();
      this.beginRound(1);
    }
    // Start inside the protected plaza, leaving room between human players.
    const others = this.entrants;
    const spawn=startSpot([...others,...this.arena.bots],this.arena.layout);
    Object.assign(p, { inMatch:true, score:0, ...spawn,y:0,rotY:Math.PI,vx:0,vy:0,vz:0 });
    this.resetForRound(p);
    this.io.to(p.socketId).emit('match:state', {...this.matchState(p),collectibles:[...this.collectibles.values()]});
    return this.save(p,{inActiveMatch:true,pendingDisconnectPenalty:false});
  }

  // Early finishes require confirmed missions and consent from every active
  // player. Both routes use the exact same final scoreboard.
  requestEarly(p, round) {
    if (!p?.inMatch || round !== this.round || !this.areAllMissionsDone(p)) return;
    p.ready = true;
    this.io.to(p.socketId).emit('match:state',this.matchState(p));
    if (this.entrants.every(other => other.ready && other.connected)) this.finishRound(true);
  }

  finishRound(early = false) {
    const entrants = this.entrants;
    if (!entrants.length && !this.watched) return;
    if (early) for (const p of entrants) p.score += 150;
    const bonus = p => early ? 250 : roundReward(p.score);
    if (this.round < 3) {
      for (const p of entrants) this.save(p,{pointsDelta:bonus(p)});
      this.beginRound(this.round + 1);
      for (const p of entrants) this.io.to(p.socketId).emit('match:state',this.matchState(p));
      return;
    }
    const board = standings([...entrants,...this.arena.bots]);
    board.looks=entrants.map(({id,breed,outfit,hat,skin,accessory,useCustomColors,customEyeLeft,customEyeRight})=>
      ({id,breed,outfit,hat,skin,accessory,useCustomColors,customEyeLeft,customEyeRight}));
    for (const player of this.players.values()) {
      player.canWatch=false;
      if (player.watching) {
        player.watching=false;
        this.io.to(player.socketId).emit('watch:result',{...board,level:this.level,watched:true});
      }
    }
    this.notifyParty();
    for (const p of entrants) {
      const won = board.winners.some(w => w.id === p.id);
      this.endPlayer(p,'finished',{...board,won},{
        levelDelta:won ? 1 : 0, pointsDelta:bonus(p) + (won && !this.code ? clearBonus : 0)
      });
    }
  }

  randomIslandPosition(cats=[]) {
    return spacedDrop([...this.collectibles.values()],cats);
  }

  hasCapacityFor(userId) {
    if (this.players.has(userId)) return true;
    return this.players.size < this.maxPlayers;
  }

  addOrReconnectPlayer(userId, socketId, profile) {
    const existing = this.players.get(userId);
    if (existing) {
      if (existing.disconnectTimer) {
        clearTimeout(existing.disconnectTimer);
        existing.disconnectTimer = null;
      }
      existing.socketId = socketId;
      existing.connected = true;
      existing.skin=profile.career?.skin;
      existing.accessory=profile.career?.accessory;
      existing.name = profile.name;
      existing.breed = profile.selectedBreed;
      existing.outfit = profile.selectedOutfit;
      existing.hat = profile.selectedHat;
      existing.useCustomColors = profile.useCustomColors;
      existing.customEyeLeft = profile.customEyeLeft;
      existing.customEyeRight = profile.customEyeRight;
      if (!existing.inMatch) existing.level = profile.level;
      existing.friends = profile.friends || [];
      return existing;
    }

    const angle = Math.random() * Math.PI * 2;
    const dist = 6 + Math.random() * 10;
    const state = {
      id: userId, socketId, connected: true, disconnectTimer: null,
      skin:profile.career?.skin, accessory:profile.career?.accessory,
      name: profile.name, breed: profile.selectedBreed, outfit: profile.selectedOutfit, hat: profile.selectedHat,
      useCustomColors: profile.useCustomColors, customEyeLeft: profile.customEyeLeft, customEyeRight: profile.customEyeRight,
      level: profile.level, friends: profile.friends || [],
      inMatch: false, currentRound: 1,
      x: Number((Math.cos(angle) * dist).toFixed(2)), y: 0, z: Number((Math.sin(angle) * dist).toFixed(2)),
      vx: 0, vy: 0, vz: 0, rotY: 0, score: 0,
      isPouncing: false, pounceTimer: 0, isLoafing: false, napTimer: 0, unconsciousTimer: 0, freezeTimer: 0,
      superpowerTimer: 0, superpowerUsedThisRound: false, hopCount: 0, hopResetTimer: 0,
      boopTimestamps: [], roundBoopsReceived: 0, roundFreezeCount: 0, idleSeconds: 0,
      lastMovedX: 0, lastMovedZ: 0, missions: this.createMissionsForRound(1, profile.level || 1),
      lastMovePacketAt: Date.now(), movePacketCountWindow: 0, moveWindowStart: Date.now()
    };
    this.players.set(userId, state);
    return state;
  }

  createMissionsForRound(roundNum, levelNum = 1) {
    const levelBonus = Math.max(0, (levelNum || 1) - 1);

    return {
      yarn: {
        current: 0,
        target: 8 + roundNum * 3 + levelBonus * 4,
        done: false
      },
      boop: {
        current: 0,
        target: 2 + roundNum + levelBonus,
        done: false
      },
      social: {
        current: 0,
        target: 4 + levelBonus,
        done: false
      }
    };
}

  progressMission(player, key, amount = 1) {
    const m = player.missions?.[key];
    if (!m || m.done) return false;
    m.current = Math.min(m.target, m.current + amount);
    if (m.current >= m.target) {
      m.done = true;
      return true;
    }
    return false;
  }

  areAllMissionsDone(player) {
    if (!player.missions) return false;
    return Object.values(player.missions).every(m => m.done);
  }

  handlePlayerMove(userId, payload) {
    const p = this.players.get(userId);
    if (!p || !p.connected || p.watching || p.napTimer > 0) return;

    const now = Date.now();
    if (now - p.moveWindowStart > 1000) {
      p.moveWindowStart = now;
      p.movePacketCountWindow = 0;
    }
    p.movePacketCountWindow++;
    if (p.movePacketCountWindow > 38) return;
    if (p.freezeTimer > 0 || p.unconsciousTimer > 0) return;

    const dt = Math.max(0.016, Math.min(0.5, (now - p.lastMovePacketAt) / 1000));
    p.lastMovePacketAt = now;

    const nextX = Number(payload.x);
    const nextY = Number(payload.y);
    const nextZ = Number(payload.z);
    const nextRotY = Number(payload.rotY);
    if (!Number.isFinite(nextX) || !Number.isFinite(nextY) || !Number.isFinite(nextZ) || !Number.isFinite(nextRotY)) return;

    const radialDist = Math.hypot(nextX, nextZ);
    let clampedX = nextX;
    let clampedZ = nextZ;
    if (radialDist > PHYSICS_CONSTANTS.ISLAND_RADIUS - 2.0) {
      const a = Math.atan2(nextZ, nextX);
      clampedX = Math.cos(a) * (PHYSICS_CONSTANTS.ISLAND_RADIUS - 2.2);
      clampedZ = Math.sin(a) * (PHYSICS_CONSTANTS.ISLAND_RADIUS - 2.2);
    }

    const stepDist = Math.hypot(clampedX - p.x, clampedZ - p.z);
    const maxStep = PHYSICS_CONSTANTS.MAX_ALLOWED_SPEED_UNITS_PER_SEC * dt + 3.5;
    if (p.inMatch && stepDist > maxStep) {
      const dirA = Math.atan2(clampedZ - p.z, clampedX - p.x);
      clampedX = p.x + Math.cos(dirA) * maxStep;
      clampedZ = p.z + Math.sin(dirA) * maxStep;
    }

    if(this.arena?.layout?.solids){
      const point={x:clampedX,y:Math.max(0,Math.min(28,nextY)),z:clampedZ};
      sweep(point,p.x,p.z,{x:0,z:0},this.arena.layout.solids);
      clampedX=point.x;clampedZ=point.z;
    }
    p.vx = (clampedX - p.x) / dt;
    p.vz = (clampedZ - p.z) / dt;
    p.x = Number(clampedX.toFixed(2));
    p.y = Number(Math.max(0, Math.min(28, nextY)).toFixed(2));
    p.z = Number(clampedZ.toFixed(2));
    p.rotY = Number(nextRotY.toFixed(3));
    p.isLoafing = false;
  }
  handlePlayerAction(userId, action) {
    const p = this.players.get(userId);
    if (!p?.connected || p.watching || p.freezeTimer > 0 || p.unconsciousTimer > 0 || p.napTimer > 0) return;
    const type = action?.type;
    if(type==='emote' && action.emoteIndex===2)return;
    if (['meow','purr','emote'].includes(type)) {
      if (p.inMatch) this.progressMission(p,'social');
    } else if (!p.inMatch) return;
    else if (type === 'hop') {
      if (p.hopDelay > 0) return;
      p.hopDelay = .35;
      p.hopResetTimer = 3.2;
      this.progressMission(p,'social');
      if (++p.hopCount >= 6) {
        p.hopCount = 0;
        p.napTimer = 2;
        p.isPouncing = false;
      }
    } else if (type === 'pounce') {
      if (p.pounceCooldown > 0) return;
      p.isPouncing = true;
      p.pounceTimer = .38;
      p.pounceCooldown = p.superpowerTimer > 0 ? .45 : 1.15;
    } else if (type === 'superpower') {
      if (p.superpowerUsedThisRound || !this.isTopScorer(userId)) return;
      p.superpowerUsedThisRound = true;
      p.superpowerTimer = 10;
    } else return;
    this.io.to(this.roomId).emit('player:action', {
      id:p.id,type,napTimer:p.napTimer,breed:p.breed,emoteIndex:action.emoteIndex
    });
  }

  isTopScorer(id) {
    return standings([...this.entrants,...this.arena.bots]).winners.some(w=>w.id===id);
  }

  updatePlayer(p,dt) {
    for (const key of ['pounceTimer','pounceCooldown','napTimer','hopDelay','hopResetTimer',
      'unconsciousTimer','freezeTimer','superpowerTimer','hazardCooldown']) {
      p[key] = Math.max(0,(p[key] || 0)-dt);
    }
    if (!p.hopResetTimer) p.hopCount = 0;
    if (p.isPouncing && !p.pounceTimer) {
      p.isPouncing = false;
      this.io.to(p.socketId).emit('arena:event',{type:'miss',id:p.id});
    }
    if (p.freezeTimer || p.unconsciousTimer || p.napTimer) return;
    if (Math.hypot(p.x-p.lastMovedX,p.z-p.lastMovedZ) > 1.25 || p.isPouncing || p.hopResetTimer) {
      p.lastMovedX = p.x;
      p.lastMovedZ = p.z;
      p.idleSeconds = 0;
    } else if ((p.idleSeconds += dt) >= 10) {
      p.idleSeconds = 0;
      p.freezeTimer = 10;
      p.score = Math.max(0,p.score-150);
      this.save(p,{pointsDelta:-150});
      this.onArenaEvent({type:'freeze',id:p.id});
      if (++p.roundFreezeCount >= 3) this.endPlayer(p,'freeze');
    }
  }

  async tick(dt) {
    if (!this.players.size) return;
    const active = this.entrants.filter(p=>p.connected);
    const watching = [...this.players.values()].some(p=>p.watching && p.connected);
    if (active.length || watching) {
      for (const p of active) this.updatePlayer(p,dt);
      const live = active.filter(p=>p.inMatch);
      this.arena.step(dt,live,[...this.collectibles.values()],cats=>this.randomIslandPosition(cats),watching);
      for (const p of live) {
        const hit = hazardContact(p,this.arena.hazards);
        if (!hit) continue;
        if (hit.type === 'mine') p.score = Math.max(0,p.score - 15);
        p.hazardCooldown = HAZARD_RECOVERY;
        this.onArenaEvent(hit);
      }
      this.remaining = Math.max(0,this.remaining-dt);
      if (this.remaining < 1e-8) this.finishRound();
    }
    if (active.length || watching || this.players.size > 1) this.broadcastSnapshot();
  }

  broadcastSnapshot() {
    const playersPayload = [];
    for (const p of this.players.values()) {
      if (!p.connected) continue;
      playersPayload.push({
        skin:p.skin,accessory:p.accessory,
        id: p.id, name: p.name, playing:p.inMatch, breed: p.breed, speed:Math.hypot(p.vx,p.vz),
        superpowerTimer:p.superpowerTimer, pounceTimer:p.pounceTimer, outfit: p.outfit, hat: p.hat,
        useCustomColors: p.useCustomColors, customEyeLeft: p.customEyeLeft, customEyeRight: p.customEyeRight,
        x: p.x, y: p.y, z: p.z, rotY: p.rotY, score: p.score,
        isPouncing: p.isPouncing, isLoafing: p.isLoafing,
        napTimer: Number((p.napTimer || 0).toFixed(1)),
        unconsciousTimer: Number((p.unconsciousTimer || 0).toFixed(1)),
        freezeTimer: Number((p.freezeTimer || 0).toFixed(1))
      });
    }
    const botsPayload = [];
    const entrants = this.entrants;
    for (const b of entrants.length || this.watched ? this.bots.values() : []) {
      botsPayload.push({
        id: b.id, name: b.name, breed: b.breed, outfit: b.outfit, hat: b.hat,
        isBot: true, x: b.x, y: b.y, z: b.z, rotY: b.rotY, score: b.score,
        vx: b.vx, vz: b.vz, napTimer: b.napTimer, loafTimer: b.loafTimer,
        superpowerTimer: b.superpowerTimer, pounceTimer: b.pounceTimer,
        isPouncing: b.isPouncing, unconsciousTimer: Number((b.unconsciousTimer || 0).toFixed(1))
      });
    }
    for (const p of entrants) {
      if (p.connected) this.io.to(p.socketId).emit('match:state',this.matchState(p));
    }
    this.io.to(this.roomId).emit('world:snapshot', {
      t: Date.now(), roomId: this.roomId, region: this.region,
      players: playersPayload, bots: botsPayload,
      venueSeed:this.venueSeed,round:this.round, remaining:this.remaining, level:this.level,
      arenaTime: this.arena.roundTime,
      // Only moving magnet pickups need position updates between respawns.
      magnets: [...this.collectibles.values()].filter(c => c.pulled).map(c => [c.id,c.x,c.z])
    });
  }
}

export class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
    this.maxPlayersPerRoom = Number(process.env.MAX_PLAYERS_PER_ROOM) || 16;
    this.reconnectGraceMs = Number(process.env.RECONNECT_GRACE_MS) || 15000;

    VALID_REGIONS.forEach(region => {
      const roomId = `${region}_arena_1`;
      this.rooms.set(roomId, new GameRoom(roomId, region, io, this.maxPlayersPerRoom));
    });

    const tickHz = Number(process.env.SERVER_TICK_RATE_HZ) || 15;
    this.tickInterval = setInterval(() => {
      const dt = 1 / tickHz;
      for (const room of this.rooms.values()) {
        room.tick(dt).catch(err => console.error('[ROOM TICK ERROR]', err));
      }
    }, Math.round(1000 / tickHz));
    this.tickInterval.unref?.();
  }

  stop() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    for (const room of this.rooms.values()) {
      for (const p of room.players.values()) {
        if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
      }
    }
  }

  createParty(region) {
    const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code;
    do {
      code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');
    } while (this.rooms.has('invite_'+code));
    const room=new GameRoom('invite_'+code,region,this.io,this.maxPlayersPerRoom);
    room.code=code;
    this.rooms.set(room.roomId,room);
    return room;
  }

  detach(room,id) {
    clearTimeout(room.players.get(id)?.disconnectTimer);
    room.players.delete(id);
    this.io.to(room.roomId).emit('player:left',{id});
    if (room.code && !room.players.size) this.rooms.delete(room.roomId);
    else room.notifyParty();
  }

  findAvailableRoom(region, userId, level = null) {
    const cleanRegion = VALID_REGIONS.includes(region) ? region : 'global';
    for (const room of this.rooms.values()) {
      if (room.players.has(userId)) {
        const p = room.players.get(userId);
        if (room.code || p.watching || p.inMatch || (room.region === cleanRegion && (level === null || room.canEnter(level)))) return room;
        clearTimeout(p.disconnectTimer);
        room.players.delete(userId);
      }
    }
    for (const room of this.rooms.values()) {
      if (!room.code && room.region === cleanRegion && room.hasCapacityFor(userId) && (level === null || room.canEnter(level))) return room;
    }
    let newIndex = this.rooms.size + 1;
    while (this.rooms.has(`${cleanRegion}_arena_${newIndex}`)) newIndex++;
    const newRoomId = `${cleanRegion}_arena_${newIndex}`;
    const newRoom = new GameRoom(newRoomId, cleanRegion, this.io, this.maxPlayersPerRoom);
    this.rooms.set(newRoomId, newRoom);
    return newRoom;
  }

  handleDisconnect(userId, socketId) {
    for (const room of this.rooms.values()) {
      const p = room.players.get(userId);
      if (p && p.socketId === socketId) {
        p.connected = false;
        p.inLobbyReady=false;
        room.notifyParty();
        p.disconnectTimer = setTimeout(async () => {
          if (p.connected || p.socketId !== socketId) return;
          if (p.inMatch) await room.endPlayer(p,'disconnect');
          if (p.connected || p.socketId !== socketId) return;
          this.detach(room,userId);
        }, this.reconnectGraceMs);
        p.disconnectTimer.unref?.();
      }
    }
  }

  getRegionCounts() {
    const counts = { global: 0, asia: 0, na: 0, eu: 0, sa: 0 };
    for (const room of this.rooms.values()) {
      if (room.code) continue;
      const connectedHumans = Array.from(room.players.values()).filter(p => p.connected).length;
      counts[room.region] = (counts[room.region] || 0) + connectedHumans + room.bots.size;
    }
    return counts;
  }
}
