import {defaultName} from '../../public/js/maine-coats.js';
import {today, changeCareer} from '../../public/js/career.js';
import {transact} from '../exchange.js';
import pg from 'pg';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AUTHORITATIVE_OUTFITS,
  VALID_BREED_IDS,
  VALID_HAT_IDS,
  VALID_REGIONS,
  VALID_CURRENCIES
} from '../config/catalog.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function databaseOptions(rawUrl) {
  const url = new URL(rawUrl);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.hostname.endsWith('.pooler.supabase.com')) {
    // pg parses TLS parameters from the URL before constructing the client.
    url.searchParams.set('sslmode', 'verify-full');
    if (!url.searchParams.has('sslrootcert')) {
      url.searchParams.set('sslrootcert', path.join(__dirname, 'supabase-root-2021.crt'));
    }
  }
  return {
    connectionString: url.href,
    ssl: local ? false : { rejectUnauthorized: true },
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 12000
  };
}

class DatabaseRepository {
  constructor() {
    this.pool = null;
    this.usePostgres = false;
    this.memory = {
      reports:new Map(), moderation:new Map(), houses: new Map(), exchange:new Map(), vault:new Map(),
      users: new Map(),
      sessions: new Map(),
      profiles: new Map(),
      entitlements: new Map(),
      orders: new Map(),
      transactions: new Map(),
      auditLogs: []
    };
    this._mutex = Promise.resolve();
  }

  async init() {
    const dbUrl = process.env.NODE_TEST_CONTEXT ? '' : process.env.DATABASE_URL?.trim();
    const isProd = !process.env.NODE_TEST_CONTEXT && process.env.NODE_ENV === 'production';

    if (dbUrl && !dbUrl.includes('your_project_ref')) {
      this.pool = new Pool(databaseOptions(dbUrl));
      this.pool.on('error', err => console.warn('[DB] Idle connection closed', err.code));
      await this.runMigrations();
      this.usePostgres = true;
      console.log('[DB] Connected to PostgreSQL and verified schema migrations.');
    } else {
      if (isProd) {
        throw new Error('[DB FATAL] DATABASE_URL is required when NODE_ENV=production.');
      }
      if (!process.env.NODE_TEST_CONTEXT && process.env.NODE_ENV !== 'test') {
        this.savePath = path.resolve(process.env.EDEN_SAVE_PATH || '.data/arena.json');
        fs.mkdirSync(path.dirname(this.savePath), {recursive:true,mode:0o700});
        if (fs.existsSync(this.savePath)) {
          const data = JSON.parse(fs.readFileSync(this.savePath,'utf8'));
          for (const key of ['users','profiles','sessions','entitlements','houses','exchange','vault','reports','moderation']) this.memory[key] = new Map(data[key]);
          for (const sess of this.memory.sessions.values()) sess.expiresAt = new Date(sess.expiresAt);
          for (const [id,items] of this.memory.entitlements) this.memory.entitlements.set(id,new Set(items));
        }
        console.log('[DB] Using local development saves.');
      }
    }
  }

  async runMigrations() {
    if (!this.pool) return;
    const dir = path.join(__dirname, 'migrations');
    const sql = fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()
      .map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async _withMemoryLock(fn) {
    const prev = this._mutex;
    let release;
    this._mutex = new Promise(resolve => { release = resolve; });
    await prev;
    try {
      const result = await fn();
      if (this.savePath) {
        const {users,profiles,sessions,entitlements,houses,exchange,vault,reports,moderation} = this.memory;
        const json = JSON.stringify({users,profiles,sessions,entitlements,houses,exchange,vault,reports,moderation},
          (_,v) => v instanceof Map || v instanceof Set ? [...v] : v);
        const temp = this.savePath + '.tmp';
        await fs.promises.writeFile(temp,json,{mode:0o600});
        await fs.promises.rename(temp,this.savePath);
      }
      return result;
    } finally {
      release();
    }
  }

  generateFriendCode() {
    return 'PURR-' + crypto.randomBytes(5).toString('hex').toUpperCase();
  }

  async createGuestUserAndSession(tokenHash, userAgent = '', ipAddress = '') {
    const userId = crypto.randomUUID();
    const friendCode = this.generateFriendCode();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 90);

    if (this.usePostgres) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(`INSERT INTO users (id, account_type) VALUES ($1, 'guest')`, [userId]);
        await client.query(
          `INSERT INTO auth_sessions (token_hash, user_id, user_agent, ip_address, expires_at) VALUES ($1, $2, $3, $4, $5)`,
          [tokenHash, userId, userAgent, ipAddress, expiresAt]
        );
        await client.query(`INSERT INTO player_profiles (user_id, friend_code, display_name) VALUES ($1, $2, $3)`, [userId, friendCode, defaultName]);
        await client.query(`INSERT INTO outfit_entitlements (user_id, outfit_id, source) VALUES ($1, 'none', 'starter')`, [userId]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
      return this.getFullProfileByUserId(userId);
    }

    return this._withMemoryLock(async () => {
      this.memory.users.set(userId, { id: userId, accountType: 'guest', email: null, passwordHash: null, createdAt: new Date() });
      this.memory.sessions.set(tokenHash, { tokenHash, userId, expiresAt });
      this.memory.profiles.set(userId, {
        userId,
        name: defaultName,
        friendCode,
        level: 1,
        walletPoints: 350,
        totalKOs: 0,
        selectedBreed: 'smokey',
        selectedOutfit: 'none',
        selectedHat: 'crown',
        useCustomColors: false,
        customEyeLeft: '#ffbf36',
        customEyeRight: '#4cd98c',
        serverRegion: 'global',
        currency: 'INR',
        friends: [],
        sfxEnabled: true,
        musicEnabled: true,
        vibrationEnabled: true,
        sfxVolume: 85,
        musicVolume: 70,
        inActiveMatch: false,
        pendingDisconnectPenalty: false
      });
      this.memory.entitlements.set(userId, new Set(['none']));
      return this.getFullProfileByUserId(userId);
    });
  }

  async getUserIdBySessionHash(tokenHash) {
    if (!tokenHash) return null;
    if (this.usePostgres) {
      const res = await this.pool.query(`SELECT user_id FROM auth_sessions WHERE token_hash = $1 AND expires_at > NOW()`, [tokenHash]);
      return res.rows[0]?.user_id || null;
    }
    const sess = this.memory.sessions.get(tokenHash);
    if (!sess || sess.expiresAt < new Date()) return null;
    return sess.userId;
  }

  async getFullProfileByUserId(userId, connection = this.pool) {
    if (this.usePostgres) {
      const profRes = await connection.query(
        `SELECT p.*, u.account_type, u.email FROM player_profiles p JOIN users u ON u.id = p.user_id WHERE p.user_id = $1`,
        [userId]
      );
      if (profRes.rowCount === 0) return null;
      const row = profRes.rows[0];
      const entRes = await connection.query(`SELECT outfit_id FROM outfit_entitlements WHERE user_id = $1 AND is_active = TRUE`, [userId]);
      const unlockedOutfits = entRes.rows.map(r => r.outfit_id);
      if (!unlockedOutfits.includes('none')) unlockedOutfits.unshift('none');

      return {
        userId: row.user_id,
        accountType: row.account_type,
        email: row.email || null,
        name: row.display_name, career:today(row.career),
        friendCode: row.friend_code,
        level: row.level,
        walletPoints: row.wallet_points,
        totalKOs: row.total_kos,
        selectedBreed: row.selected_breed,
        selectedOutfit: unlockedOutfits.includes(row.selected_outfit) ? row.selected_outfit : 'none',
        selectedHat: row.selected_hat,
        useCustomColors: row.use_custom_colors,
        customEyeLeft: row.custom_eye_left,
        customEyeRight: row.custom_eye_right,
        unlockedOutfits,
        friends: Array.isArray(row.friends) ? row.friends : [],
        serverRegion: row.server_region,
        currency: row.currency,
        sfxEnabled: row.sfx_enabled,
        musicEnabled: row.music_enabled,
        vibrationEnabled: row.vibration_enabled,
        sfxVolume: row.sfx_volume,
        musicVolume: row.music_volume,
        inActiveMatch: row.in_active_match,
        pendingDisconnectPenalty: row.pending_disconnect_penalty
      };
    }

    const p = this.memory.profiles.get(userId);
    const u = this.memory.users.get(userId);
    if (!p || !u) return null;
    const ents = Array.from(this.memory.entitlements.get(userId) || ['none']);
    return {
      ...p, career:today(p.career),
      accountType: u.accountType,
      email: u.email,
      unlockedOutfits: ents,
      selectedOutfit: ents.includes(p.selectedOutfit) ? p.selectedOutfit : 'none'
    };
  }

  async updateAppearanceAndSettings(userId, updates) {
    const clean = {};
    if (typeof updates.name === 'string') {
      const trimmed = updates.name.trim().replace(/[<>]/g, '').slice(0, 14);
      if (trimmed.length >= 1) clean.name = trimmed;
    }
    if (updates.selectedBreed && VALID_BREED_IDS.includes(updates.selectedBreed)) clean.selectedBreed = updates.selectedBreed;
    if (updates.selectedHat && VALID_HAT_IDS.includes(updates.selectedHat)) clean.selectedHat = updates.selectedHat;
    if (typeof updates.useCustomColors === 'boolean') clean.useCustomColors = updates.useCustomColors;
    if (typeof updates.customEyeLeft === 'string' && /^#[0-9a-fA-F]{6}$/.test(updates.customEyeLeft)) clean.customEyeLeft = updates.customEyeLeft;
    if (typeof updates.customEyeRight === 'string' && /^#[0-9a-fA-F]{6}$/.test(updates.customEyeRight)) clean.customEyeRight = updates.customEyeRight;
    if (updates.serverRegion && VALID_REGIONS.includes(updates.serverRegion)) clean.serverRegion = updates.serverRegion;
    if (updates.currency && VALID_CURRENCIES.includes(updates.currency)) clean.currency = updates.currency;
    if (Array.isArray(updates.friends)) {
      clean.friends = updates.friends.filter(f => typeof f === 'string').map(f => f.trim().slice(0, 20)).filter(Boolean).slice(0, 30);
    }
    if (typeof updates.sfxEnabled === 'boolean') clean.sfxEnabled = updates.sfxEnabled;
    if (typeof updates.musicEnabled === 'boolean') clean.musicEnabled = updates.musicEnabled;
    if (typeof updates.vibrationEnabled === 'boolean') clean.vibrationEnabled = updates.vibrationEnabled;
    if (typeof updates.sfxVolume === 'number') clean.sfxVolume = Math.max(0, Math.min(100, Math.round(updates.sfxVolume)));
    if (typeof updates.musicVolume === 'number') clean.musicVolume = Math.max(0, Math.min(100, Math.round(updates.musicVolume)));

    if (this.usePostgres) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        if (updates.selectedOutfit) {
          const entCheck = await client.query(
            `SELECT 1 FROM outfit_entitlements WHERE user_id = $1 AND outfit_id = $2 AND is_active = TRUE`,
            [userId, updates.selectedOutfit]
          );
          if (updates.selectedOutfit === 'none' || entCheck.rowCount > 0) {
            clean.selectedOutfit = updates.selectedOutfit;
          } else {
            throw new Error('OUTFIT_NOT_OWNED');
          }
        }
        await client.query('SELECT user_id FROM player_profiles WHERE user_id = $1 FOR UPDATE', [userId]);
        const current = await this.getFullProfileByUserId(userId,client);
        const merged = { ...current, ...clean };
        await client.query(
          `UPDATE player_profiles
           SET display_name = $2, selected_breed = $3, selected_outfit = $4, selected_hat = $5,
               use_custom_colors = $6, custom_eye_left = $7, custom_eye_right = $8, server_region = $9,
               currency = $10, friends = $11::jsonb, sfx_enabled = $12, music_enabled = $13,
               vibration_enabled = $14, sfx_volume = $15, music_volume = $16, updated_at = NOW()
           WHERE user_id = $1`,
          [
            userId, merged.name, merged.selectedBreed, merged.selectedOutfit, merged.selectedHat,
            merged.useCustomColors, merged.customEyeLeft, merged.customEyeRight, merged.serverRegion,
            merged.currency, JSON.stringify(merged.friends), merged.sfxEnabled, merged.musicEnabled,
            merged.vibrationEnabled, merged.sfxVolume, merged.musicVolume
          ]
        );
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
      return this.getFullProfileByUserId(userId);
    }

    return this._withMemoryLock(async () => {
      const p = this.memory.profiles.get(userId);
      const ents = this.memory.entitlements.get(userId) || new Set(['none']);
      if (!p) throw new Error('USER_NOT_FOUND');
      if (updates.selectedOutfit) {
        if (updates.selectedOutfit !== 'none' && !ents.has(updates.selectedOutfit)) {
          throw new Error('OUTFIT_NOT_OWNED');
        }
        clean.selectedOutfit = updates.selectedOutfit;
      }
      Object.assign(p, clean);
      return this.getFullProfileByUserId(userId);
    });
  }

  async unlockFreeOutfitWithPoints(userId, outfitId) {
    const catalogItem = AUTHORITATIVE_OUTFITS[outfitId];
    if (!catalogItem) throw new Error('INVALID_OUTFIT_ID');
    if (catalogItem.tier === 'Iconic' || catalogItem.tier === 'Mysterious') {
      throw new Error('PAID_OUTFIT_REQUIRES_VERIFIED_PAYMENT');
    }

    if (this.usePostgres) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        const profRes = await client.query(`SELECT level, wallet_points FROM player_profiles WHERE user_id = $1 FOR UPDATE`, [userId]);
        if (profRes.rowCount === 0) throw new Error('USER_NOT_FOUND');
        const { level, wallet_points } = profRes.rows[0];

        const existingRes = await client.query(
          `SELECT 1 FROM outfit_entitlements WHERE user_id = $1 AND outfit_id = $2 AND is_active = TRUE`,
          [userId, outfitId]
        );
        if (existingRes.rowCount > 0) {
          await client.query(`UPDATE player_profiles SET selected_outfit = $2, updated_at = NOW() WHERE user_id = $1`, [userId, outfitId]);
          await client.query('COMMIT');
          return this.getFullProfileByUserId(userId);
        }

        if (level < (catalogItem.reqLevel || 1)) throw new Error(`INSUFFICIENT_LEVEL_REQ_${catalogItem.reqLevel}`);
        if (wallet_points < (catalogItem.reqPoints || 0)) throw new Error(`INSUFFICIENT_POINTS_REQ_${catalogItem.reqPoints}`);

        const newBalance = wallet_points - (catalogItem.reqPoints || 0);
        await client.query(`UPDATE player_profiles SET wallet_points = $2, selected_outfit = $3, updated_at = NOW() WHERE user_id = $1`, [userId, newBalance, outfitId]);
        await client.query(
          `INSERT INTO outfit_entitlements (user_id, outfit_id, source) VALUES ($1, $2, 'points_unlock') ON CONFLICT (user_id, outfit_id) DO UPDATE SET is_active = TRUE`,
          [userId, outfitId]
        );
        await client.query(
          `INSERT INTO match_audit_logs (user_id, event_type, points_delta, metadata) VALUES ($1, 'unlock_free_outfit', $2, $3::jsonb)`,
          [userId, -(catalogItem.reqPoints || 0), JSON.stringify({ outfitId })]
        );
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
      return this.getFullProfileByUserId(userId);
    }

    return this._withMemoryLock(async () => {
      const p = this.memory.profiles.get(userId);
      const ents = this.memory.entitlements.get(userId);
      if (!p || !ents) throw new Error('USER_NOT_FOUND');
      if (ents.has(outfitId)) {
        p.selectedOutfit = outfitId;
        return this.getFullProfileByUserId(userId);
      }
      if (p.level < (catalogItem.reqLevel || 1)) throw new Error(`INSUFFICIENT_LEVEL_REQ_${catalogItem.reqLevel}`);
      if (p.walletPoints < (catalogItem.reqPoints || 0)) throw new Error(`INSUFFICIENT_POINTS_REQ_${catalogItem.reqPoints}`);
      p.walletPoints -= (catalogItem.reqPoints || 0);
      ents.add(outfitId);
      p.selectedOutfit = outfitId;
      return this.getFullProfileByUserId(userId);
    });
  }

  // Only the display copy lives here. Progress and currencies never travel with a house.
  async putHouse(owner,slot,items) {
    if (this.usePostgres) {
      const result=items.length
        ? await this.pool.query(`INSERT INTO explore_houses(plot_id,owner_id,slot,items)
            VALUES($1,$2,$3,$4) ON CONFLICT(owner_id,slot) DO UPDATE SET items=EXCLUDED.items
            WHERE explore_houses.items IS DISTINCT FROM EXCLUDED.items`,[crypto.randomUUID(),owner,slot,items])
        : await this.pool.query('DELETE FROM explore_houses WHERE owner_id=$1 AND slot=$2',[owner,slot]);
      return !!result.rowCount;
    }
    return this._withMemoryLock(()=>{
      const key=owner+':'+slot,old=this.memory.houses.get(key);
      if(!items.length) return this.memory.houses.delete(key);
      if(old && old.items.join()===items.join()) return false;
      this.memory.houses.set(key,{owner,slot,id:old?.id||crypto.randomUUID(),items,votes:old?.votes||{}});
      return true;
    });
  }

  async vote(visitor,region,id,reaction,week){
    if(this.usePostgres){
      const r=await this.pool.query(`INSERT INTO cottage_votes(plot,visitor,week,reaction)
        SELECT h.plot_id,$1,$2,$3 FROM explore_houses h JOIN player_profiles p ON p.user_id=h.owner_id
        WHERE h.plot_id=$4 AND p.server_region=$5 AND h.owner_id<>$1
        ON CONFLICT(plot,visitor,week) DO UPDATE SET reaction=EXCLUDED.reaction`,[visitor,week,reaction,id,region]);
      return !!r.rowCount;
    }
    return this._withMemoryLock(()=>{
      const h=[...this.memory.houses.values()].find(h=>h.id===id);
      if(!h||h.owner===visitor||this.memory.profiles.get(h.owner)?.serverRegion!==region)return false;
      h.votes??={};
      h.votes[visitor]={week,reaction};
      return true;
    });
  }

  async topHouses(region,week){
    if(this.usePostgres)return (await this.pool.query(`SELECT h.plot_id AS id,p.display_name AS name,h.slot,
      count(*)::int AS likes,array_agg(v.reaction ORDER BY v.visitor) AS reactions
      FROM cottage_votes v JOIN explore_houses h ON h.plot_id=v.plot JOIN player_profiles p ON p.user_id=h.owner_id
      WHERE p.server_region=$1 AND v.week=$2 GROUP BY h.plot_id,p.display_name,h.slot
      ORDER BY likes DESC,h.plot_id LIMIT 10`,[region,week])).rows;
    const out=[];
    for(const h of this.memory.houses.values()){
      const profile=this.memory.profiles.get(h.owner);
      if(profile?.serverRegion!==region)continue;
      const reactions=Object.values(h.votes||{}).filter(v=>v.week===week).map(v=>v.reaction);
      if(reactions.length)out.push({id:h.id,name:profile.name,slot:h.slot,likes:reactions.length,reactions});
    }
    return out.sort((a,b)=>b.likes-a.likes||a.id.localeCompare(b.id)).slice(0,10);
  }

  async neighbors(viewer,region,page,size) {
    const offset=page*size;
    let rows;
    if(this.usePostgres) {
      ({rows}=await this.pool.query(`SELECT h.plot_id AS id,p.display_name AS name,h.slot,h.items
        FROM explore_houses h JOIN player_profiles p ON h.owner_id=p.user_id
        WHERE p.server_region=$1 AND h.owner_id<>$2 ORDER BY h.plot_id LIMIT $3 OFFSET $4`,
        [region,viewer,size+1,offset]));
    } else {
      rows=[...this.memory.houses.values()]
        .filter(h=>h.owner!==viewer && this.memory.profiles.get(h.owner)?.serverRegion===region)
        .sort((a,b)=>a.id.localeCompare(b.id)).slice(offset,offset+size+1)
        .map(({owner,id,slot,items})=>({id,slot,items,name:this.memory.profiles.get(owner).name}));
    }
    return {region,page,more:rows.length>size,houses:rows.slice(0,size)};
  }

  async exchange(region,user,name,request,pose){
    const plot=request.plot;
    if(!this.usePostgres)return this._withMemoryLock(()=>{
      const home=plot&&[...this.memory.houses.values()].find(h=>h.id===plot);
      if(plot&&(!home||this.memory.profiles.get(home.owner)?.serverRegion!==region))return {error:'House unavailable'};
      const book=this.memory.exchange.get(region)||{cats:{},offers:[]};
      const result=transact(book,user,name,request,pose,home?.owner);
      this.memory.exchange.set(region,book);
      return result;
    });
    const c=await this.pool.connect();
    try{
      await c.query('BEGIN');
      const host=plot&&(await c.query(`SELECT h.owner_id FROM explore_houses h JOIN player_profiles p
        ON h.owner_id=p.user_id WHERE h.plot_id=$1 AND p.server_region=$2`,[plot,region])).rows[0]?.owner_id;
      if(plot&&!host){await c.query('ROLLBACK');return {error:'House unavailable'};}
      await c.query('INSERT INTO explore_exchange(region) VALUES($1) ON CONFLICT DO NOTHING',[region]);
      const book=(await c.query('SELECT ledger FROM explore_exchange WHERE region=$1 FOR UPDATE',[region])).rows[0].ledger;
      const result=transact(book,user,name,request,pose,host);
      if(!result.error&&request.kind!=='view')await c.query('UPDATE explore_exchange SET ledger=$2 WHERE region=$1',[region,book]);
      await c.query('COMMIT');
      return result;
    }catch(e){await c.query('ROLLBACK');throw e;}
    finally{c.release();}
  }

  async rankings(userId) {
    if (this.usePostgres) {
      const result = await this.pool.query(`
        WITH scores AS (
          SELECT user_id,display_name AS name,(career->>'best')::integer AS score
          FROM player_profiles WHERE (career->>'best')::integer > 0
        ), ranks AS (
          SELECT *,rank() OVER (ORDER BY score DESC)::integer AS rank,
                 row_number() OVER (ORDER BY score DESC,user_id) AS n FROM scores
        ) SELECT name,score,rank,user_id=$1 AS me FROM ranks
          WHERE n<=50 OR user_id=$1 ORDER BY n`,[userId]);
      return result.rows;
    }
    let previous=-1, rank=0;
    return [...this.memory.profiles.values()].filter(p=>p.career?.best>0)
      .sort((a,b)=>b.career.best-a.career.best || a.userId.localeCompare(b.userId))
      .map((p,i)=>{
        if (previous!==p.career.best) {rank=i+1; previous=p.career.best;}
        return {name:p.name,score:previous,rank,me:p.userId===userId};
      }).filter((row,i)=>i<50 || row.me);
  }

  async applyServerGameplayDelta(userId, {pointsDelta=0,levelDelta=0,kosDelta=0,
      inActiveMatch,pendingDisconnectPenalty,activity}) {
    // Read the balance, ownership and claim flags under one lock.
    function apply(p) {
      const edit = activity && changeCareer(p.career,p.walletPoints,activity);
      const totals = {
        walletPoints:Math.max(0,p.walletPoints+Math.trunc(pointsDelta)+(edit?.delta||0)),
        level:Math.max(1,Math.min(999,p.level+Math.trunc(levelDelta))),
        totalKOs:Math.max(0,p.totalKOs+Math.trunc(kosDelta))
      };
      if (edit) {
        p.career=edit.career;
        if (!['orb','boop'].includes(activity.type)) totals.career=p.career;
      }
      if (typeof inActiveMatch==='boolean') p.inActiveMatch=inActiveMatch;
      if (typeof pendingDisconnectPenalty==='boolean') p.pendingDisconnectPenalty=pendingDisconnectPenalty;
      Object.assign(p,totals);
      return totals;
    }
    if (!this.usePostgres) return this._withMemoryLock(async()=>{
      const p=this.memory.profiles.get(userId);
      return p ? apply(p) : null;
    });
    const client=await this.pool.connect();
    try {
      await client.query('BEGIN');
      const {rows:[p]}=await client.query(`SELECT level,wallet_points AS "walletPoints",
        total_kos AS "totalKOs",career FROM player_profiles WHERE user_id=$1 FOR UPDATE`,[userId]);
      if (!p) {await client.query('ROLLBACK');return null;}
      const totals=apply(p);
      await client.query(`UPDATE player_profiles SET wallet_points=$2,level=$3,total_kos=$4,
        in_active_match=COALESCE($5,in_active_match),
        pending_disconnect_penalty=COALESCE($6,pending_disconnect_penalty),
        career=$7::jsonb, updated_at=NOW() WHERE user_id=$1`,
        [userId,p.walletPoints,p.level,p.totalKOs,inActiveMatch??null,pendingDisconnectPenalty??null,JSON.stringify(p.career)]);
      await client.query('COMMIT');
      return totals;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {client.release();}
  }

  async setMatchStatus(userId, { inActiveMatch, pendingDisconnectPenalty }) {
    if (this.usePostgres) {
      await this.pool.query(
        `UPDATE player_profiles SET in_active_match = COALESCE($2, in_active_match), pending_disconnect_penalty = COALESCE($3, pending_disconnect_penalty), updated_at = NOW() WHERE user_id = $1`,
        [userId, inActiveMatch ?? null, pendingDisconnectPenalty ?? null]
      );
      return;
    }
    return this._withMemoryLock(async () => {
      const p = this.memory.profiles.get(userId);
      if (!p) return;
      if (typeof inActiveMatch === 'boolean') p.inActiveMatch = inActiveMatch;
      if (typeof pendingDisconnectPenalty === 'boolean') p.pendingDisconnectPenalty = pendingDisconnectPenalty;
    });
  }
}

export const db = new DatabaseRepository();
