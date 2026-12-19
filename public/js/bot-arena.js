import {circle,sweep} from './solids.js';
export const ISLAND_RADIUS=128;
export const PICKUP_COUNT=40;

// Pick the clearest of several candidates if a placement is crowded.
export function spacedDrop(others,avoid=[],random=Math.random,radius=ISLAND_RADIUS) {
  let best,score=-1;
  for(let i=0;i<160;i++){
    const a=random()*Math.PI*2, r=24+random()*(radius-31);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    let gap=Infinity;
    for(const p of others)gap=Math.min(gap,(x-p.x)**2+(z-p.z)**2);
    for(const p of avoid)gap=Math.min(gap,((x-p.x)**2+(z-p.z)**2)*(14/(p.clearance||14))**2);
    if(gap>=196)return {x,z};
    if(gap>score){best={x,z};score=gap;}
  }
  return best;
}
export const LIMIT=ISLAND_RADIUS-2.2;
// Shared by the offline arena and the room server. No rendering or wall clock
// dependencies, so an online room makes one set of decisions for all viewers.
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const disabled = cat => cat.inMatch === false || cat.napTimer > 0 || cat.freezeTimer > 0 || cat.unconsciousTimer > 0;
const friends = (a,b) => a.friends?.includes(b.name) || b.friends?.includes(a.name);
const decrement = (cat, key, dt) => { cat[key] = Math.max(0, (cat[key] || 0) - dt); };

// Each footprint reserves the whole swept path. The spawn circle, bounce pads
// and other hazards stay clear even at the outer edge of the patrol.
export function arenaTheme(seed,round){
  // A random starting venue and a nonzero stride give a no-repeat three-round match.
  return ((seed%5)+(round-1)*(1+Math.floor(seed/5)%4))%5;
}
export function arenaLayout(level, round,theme=0) {
  let seed = level * 1000 + round * 100 + 17;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mines = [], beams = [], pads = [];
  const tier = Math.min(10, Math.max(0, level-1));
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * Math.PI;
    const r = [1, 3].includes((level - 1) % 5) ? [25,62,97][i % 3] : [32,86][i % 2];
    pads.push({x:Math.cos(a)*r, z:Math.sin(a)*r});
  }
  const reserved = [{x:0,z:0,r:19}, ...pads.map(p=>({...p,r:3.5}))];
  function place(r) {
    for (let i=0; i<180; i++) {
      const a = random()*Math.PI*2;
      const radius = 15+r + random()*(ISLAND_RADIUS-21-2*r);
      const p = {x:Math.cos(a)*radius, z:Math.sin(a)*radius, r};
      if (reserved.some(q => distance(p,q) < r + q.r + 1)) continue;
      reserved.push(p);
      return p;
    }
  }
  const length = 10 + round + tier*.15;
  const speed = 1.05 + round*.16 + tier*.04;
  for (let i=0; i<1+Math.floor(round/2)+Math.floor(tier/4); i++) {
    const p = place(length+1.45);
    if (p) beams.push({x:p.x,z:p.z,length,speed:speed*((i+theme)%2 ? -1 : 1)});
  }
  const patrolRadius = 2 + round*.4 + tier*.12;
  for (let i=0; i<8 + tier + (round-1)*3; i++) {
    const p = place(patrolRadius+1.85);
    if (p) mines.push({baseX:p.x, baseZ:p.z, phase:random()*2*Math.PI+theme*1.2566370614, patrolRadius});
  }
  // Shared with the renderer, room movement and offline bot simulation.
  const trunks=[];
  if(!theme)for(let i=0;i<30;i+=3){
    const angle=i*Math.PI/15+level*.2,x=42*Math.cos(angle),z=42*Math.sin(angle);
    const near=(u,v,r)=>Math.hypot(x-u,z-v)<r;
    if(pads.some(p=>near(p.x,p.z,6))||beams.some(p=>near(p.x,p.z,p.length+4))||
       mines.some(p=>near(p.baseX,p.baseZ,p.patrolRadius+4)))continue;
    trunks.push({x,z,i});
  }
  const solids=[...trunks.map(p=>circle(p.x,p.z,.65,0,9)),...beams.map(p=>circle(p.x,p.z,1,0,2.23))];
  return {mines, beams, pads,trunks,solids};
}

// Reuse the same collision objects on every tick. A beam is one continuous
// line segment, so contact at either end is consistent with the visible bar.
export function updateHazards(layout, time, out) {
  let i = 0;
  for (const m of layout.mines) {
    const h = out[i++] ??= {};
    const a = time*1.6 + m.phase;
    h.mine = true;
    h.x = m.baseX + Math.cos(a)*m.patrolRadius;
    h.z = m.baseZ + Math.sin(a)*m.patrolRadius;
  }
  for (const beam of layout.beams) {
    const h = out[i++] ??= {};
    const a = -beam.speed*time;
    h.mine = false;
    h.x = beam.x;
    h.z = beam.z;
    h.length = beam.length;
    h.dx = Math.cos(a);
    h.dz = Math.sin(a);
    h.direction = Math.sign(beam.speed);
  }
  out.length = i;
  return out;
}

function along(h, x, z) {
  return Math.min(h.length, Math.max(0, (x-h.x)*h.dx + (z-h.z)*h.dz));
}

function gapSquared(h, x, z) {
  if (!h.mine) {
    const r = along(h,x,z);
    x -= r*h.dx;
    z -= r*h.dz;
  }
  return (x-h.x)**2 + (z-h.z)**2;
}

export function hazardContact(cat, hazards) {
  if (disabled(cat) || cat.superpowerTimer > 0 || cat.hazardCooldown > 0) return;
  for (const h of hazards) {
    if (cat.y >= (h.mine ? 1.8 : 1.4) || gapSquared(h,cat.x,cat.z) >= (h.mine ? 1.85**2 : 1.45**2)) continue;
    const angle = h.mine ? Math.atan2(cat.x-h.x,cat.z-h.z) :
      Math.atan2(h.direction*h.dz, -h.direction*h.dx);
    return {type:h.mine ? 'mine' : 'swept',id:cat.id,angle};
  }
}

export const HAZARD_RECOVERY = .95;

export function safeStart(p,layout) {
  return Math.hypot(p.x,p.z)<LIMIT &&
    layout.mines.every(m=>Math.hypot(p.x-m.baseX,p.z-m.baseZ)>m.patrolRadius+5) &&
    layout.beams.every(b=>distance(p,b)>b.length+5);
}

export function startSpot(others,layout){
  const spots=[8,3,-2,-7].flatMap(z=>[0,5,-5,10,-10]
    .filter(x=>Math.hypot(x,z)<=12).map(x=>({x,z})));
  for(let i=0;i<18;i++)spots.push({x:15*Math.cos(i*Math.PI/9),z:15*Math.sin(i*Math.PI/9)});
  let best,gap=-1;
  for(const p of spots){
    if(!safeStart(p,layout))continue;
    const d=Math.min(...others.map(q=>distance(p,q)));
    if(d>=4)return p;
    if(d>gap){best=p;gap=d;}
  }
  return best;
}

export class BotArena {
  constructor(profiles, emit, random = Math.random) {
    this.emit = emit;
    this.random = random;
    this.bots = profiles.map((profile, i) => {
      const angle = i / profiles.length * 2 * Math.PI;
      return { ...profile, id: profile.id ?? 'bot_' + i, isBot: true, score: 0,
        x: 28 * Math.cos(angle), z: 28 * Math.sin(angle), y: 0, rotY: 0,
        vx: 0, vy: 0, vz: 0, speed: 5.4 + this.random() * 1.55,
        boopTimestamps: [], hopCount: 0, napTimer: 0, unconsciousTimer: 0, freezeTimer: 0,
        isPouncing: false, pounceTimer: 0, hitDelay: 0, social: 6 + random() * 16 };
    });
    this.hazards = [];
    this.elapsed = 0;
    this.setRound(1, 1);
  }

  setRound(level, round, duration = 100,theme=0) {
    // Three lives must also last through the packaged game's longer rounds.
    this.recovery = Math.max(18, Math.min(54, duration * .18));
    this.layout = arenaLayout(level, round,theme);
    this.roundTime = 0;
    this.chains = new Map();
    for (const b of this.bots) {
      if(!safeStart(b,this.layout)){
        const angle=Math.atan2(b.z,b.x);
        for(let i=0;i<72;i++){
          const a=angle+i*.32,r=i<36?27:18;
          const p={x:r*Math.cos(a),z:r*Math.sin(a)};
          if(safeStart(p,this.layout)&&this.bots.every(q=>q===b||distance(p,q)>4)){
            Object.assign(b,p,{vx:0,vz:0,vy:0,y:0,isPouncing:false,pounceTimer:0});
            break;
          }
        }
      }
      Object.assign(b, { superpowerTimer: 0, usedPower: false, think: this.random() * .55,
        hazardCooldown:0, dodgeCooldown:0, sidestep:0, attackDelay: 3 + this.random() * 5, charge: 0, target: null, orb: null });
    }
  }

  // Reaction time, aim error and long breaks between attempts stay the same
  // at every level. Pick among nearby opportunities instead of always winning
  // the race to the mathematically closest orb.
  decide(b, cats, orbs) {
    b.think = .45 + this.random() * .55;
    let best = Infinity;
    const previous = b.orb;
    b.orb = null;
    for (const orb of orbs) {
      const d = distance(b,orb);
      const value = d * (orb.type === 'star' ? .8 : 1);
      if (value > best + 2) continue;
      // Let a closer rival take a contested pickup when a clear route exists.
      const losingRace = cats.some(c => c !== b && !disabled(c) &&
        (!c.isBot || c.orb === orb.id) && distance(c,orb)+2 < d && distance(c,orb) < 10);
      const unsafe = !b.superpowerTimer && this.hazards.some(h => gapSquared(h,orb.x,orb.z) < 12);
      const cost = value + (losingRace ? 9 : 0) + (unsafe ? 12 : 0)
        - (orb.id === previous ? 2 : 0) + this.random()*8;
      if (cost < best) { best = cost; b.orb = orb.id; }
    }
    if (!b.usedPower && this.roundTime > 16 && b.score >= 120 &&
        cats.every(c => c === b || c.score < b.score) && this.random() < .09) {
      b.usedPower = true;
      b.superpowerTimer = 10;
      this.emit({type:'omega', id:b.id});
    }
    if (b.attackDelay <= 0 && !b.target && this.random() < .42) {
      let bestRival = Infinity;
      for (const rival of cats) {
        if (rival === b || disabled(rival) || rival.hitDelay > 0 || rival.challengeDelay > 0 ||
            this.bots.some(other => other.target === rival.id)) continue;
        const d = distance(b, rival);
        if (d > 13 || rival.isPouncing || rival.y > 2.5) continue;
        const priority = d - (rival.score > b.score ? 2 : 0) + (friends(b,rival) ? 3 : 0);
        if (priority < bestRival) { bestRival = priority; b.target = rival.id; b.chase = 2.1; }
      }
    }
    // A dodge is a short commitment made at decision time. Players can
    // bait it, and the same bot cannot dodge again for several seconds.
    if (!b.dodgeCooldown && b.y === 0 && !b.charge) {
      const threat = cats.find(c => c !== b && !friends(c,b) && (c.isPouncing || c.charge > 0)
        && !disabled(c) && distance(b,c)<8 &&
        Math.sin(c.rotY)*(b.x-c.x)+Math.cos(c.rotY)*(b.z-c.z) > distance(b,c)*.75);
      if (threat && this.random() < .38) {
        b.sidestep = .36;
        b.dodgeCooldown = 5;
        b.dodgeAngle = threat.rotY + (this.random() < .5 ? -1 : 1)*Math.PI/2;
        b.target = null;
      }
    }
    if (!b.target && !b.sidestep && b.social <= 0) {
      const type = ['purr','meow','loaf','cheer'][Math.floor(this.random() * 4)];
      if (type === 'loaf') b.loafTimer = 2.8;
      this.emit({type, id:b.id});
      b.social = 16 + this.random() * 17;
    }
    if (!b.target && b.y === 0 && !b.loafTimer && this.random() < .085) this.hop(b);
  }

  hop(b) {
    if (b.y > 0 || b.vy > 0 || disabled(b)) return;
    b.hopReset = 3.2;
    if (++b.hopCount >= 6) {
      b.napTimer = 2;
      b.hopCount = 0;
      b.vx = b.vz = 0;
      this.emit({type:'nap', id:b.id});
    } else {
      b.vy = 11.2;
    }
  }

  steer(b, cats, orbs, dt) {
    if (!b.charge && b.think <= 0) this.decide(b,cats,orbs);
    if (b.loafTimer || disabled(b)) { b.vx = b.vz = 0; return; }
    if (b.sidestep > 0) {
      b.rotY = b.dodgeAngle;
      b.vx = b.speed*Math.sin(b.rotY);
      b.vz = b.speed*Math.cos(b.rotY);
      return;
    }
    let target = b.target && cats.find(c => c.id === b.target);
    if (!target || disabled(target) || target.hitDelay > 0 || b.chase <= 0 || distance(b,target) > 16) {
      if (b.target) b.attackDelay = 2;
      b.target = null;
      b.charge = 0;
      target = null;
    }
    if (target && !b.charge && distance(b,target) < 7.2 && b.y < .35 && !(target.y > 2.5)) {
      if (!target.isBot) target.challengeDelay = this.recovery * .55;
      b.charge = .32 + this.random() * .28;
      b.chase = 1;
      // Lead a moving rival a little, then lock aim during the visible wind-up.
      const lead = v => Math.max(-1.6,Math.min(1.6,(v || 0)*.2));
      b.rotY = Math.atan2(target.x + lead(target.vx) - b.x,
        target.z + lead(target.vz) - b.z) + (this.random() - .5) * .66;
      this.emit({type:'ready', id:b.id, target:target.id});
    }
    if (b.charge > 0) {
      b.vx = b.vz = 0;
      decrement(b,'charge',dt);
      if (!b.charge) {
        const speed = b.superpowerTimer > 0 ? 42 : 27;
        b.vx = Math.sin(b.rotY) * speed;
        b.vz = Math.cos(b.rotY) * speed;
        b.vy = 6.8;
        b.pounceTimer = .38;
        b.isPouncing = true;
        b.attackDelay = 5 + this.random() * 5;
        b.target = null;
        this.emit({type:'pounce', id:b.id});
      }
      return;
    }
    const goal = target || orbs.find(o => o.id === b.orb);
    if (!goal) { b.vx = b.vz = 0; return; }
    const speed = b.speed * (b.superpowerTimer ? 1.44 : 1);
    b.rotY = Math.atan2(goal.x - b.x, goal.z - b.z);
    if (!b.superpowerTimer && b.y === 0) {
      const x = b.x + Math.sin(b.rotY)*3, z = b.z + Math.cos(b.rotY)*3;
      for (const h of this.hazards) {
        if (gapSquared(h,x,z) > 9 || gapSquared(h,b.x,b.z) < 5) continue;
        const side = (h.x-b.x)*Math.cos(b.rotY) - (h.z-b.z)*Math.sin(b.rotY);
        b.rotY += side > 0 ? -.85 : .85;
        if (!b.hopReset && this.random() < 1-Math.exp(-3*dt)) this.hop(b);
        break;
      }
    }
    const follow = 1 - Math.exp(-6 * dt);
    b.vx += (speed * Math.sin(b.rotY) - b.vx) * follow;
    b.vz += (speed * Math.cos(b.rotY) - b.vz) * follow;
  }

  move(b, cats, orbs, dt) {
    for (const key of ['napTimer','freezeTimer','unconsciousTimer','hopReset','loafTimer',
      'superpowerTimer','pounceTimer','attackDelay','chase','think','social','knockback','dodgeCooldown','sidestep','hazardCooldown']) decrement(b,key,dt);
    if (!b.hopReset) b.hopCount = 0;
    if (!b.pounceTimer || disabled(b)) b.isPouncing = false;
    if (disabled(b)) {
      b.vx = b.vz = b.charge = 0;
      b.target = null;
    } else if (b.isPouncing || b.knockback) {
      const drag = Math.exp((b.isPouncing ? -2.4 : -6) * dt);
      b.vx *= drag;
      b.vz *= drag;
    } else {
      this.steer(b,cats,orbs,dt);
    }
    const x=b.x,z=b.z;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.y = Math.max(0, b.y + b.vy * dt);
    b.vy = b.y > 0 ? b.vy - 25 * dt : 0;
    const velocity={x:b.vx,z:b.vz};
    if(this.layout.solids) sweep(b,x,z,velocity,this.layout.solids);
    b.vx=velocity.x;b.vz=velocity.z;
    const radius = Math.hypot(b.x,b.z);
    if (radius > LIMIT) {
      b.x *= LIMIT / radius;
      b.z *= LIMIT / radius;
      b.vx = b.vz = 0;
      b.think = 0;
    }
    if (disabled(b) || b.knockback) return;
    if (b.y === 0 && this.layout.pads.some(p => distance(b,p) < 2.5)) b.vy = 16.5;
    const hit = hazardContact(b,this.hazards);
    if (!hit) return;
    b.vx = Math.sin(hit.angle)*23;
    b.vz = Math.cos(hit.angle)*23;
    b.vy = 10;
    b.knockback = .47;
    b.hazardCooldown = HAZARD_RECOVERY;
    b.isPouncing = false;
    b.charge = 0;
    if (hit.type === 'mine') b.score = Math.max(0,b.score-15);
    this.emit(hit);
  }

  boop(a, v) {
    if (!a.isPouncing || disabled(a) || disabled(v) || (a.isBot || v.isBot ? v.hitDelay : v.pvpDelay) > 0 ||
        v.pounceTimer > .1 || distance(a,v) >= 2.15 || Math.abs((a.y || 0)-(v.y || 0)) > 2.3 || a === v) return;
    a.isPouncing = false;
    a.pounceTimer = 0;
    const friendly = !!friends(a,v);
    a.score += friendly ? 15 : 35;
    let knockout = false;
    const angle = Math.atan2(v.x - a.x,v.z - a.z);
    if (friendly) {
      v.score += 15;
    } else {
      // One successful hit ends the dash. Protect a human across all seven
      // attackers, including accidental contact during a bot vs bot chase.
      if (v.isBot) v.hitDelay = 1.15;
      else if (a.isBot) v.hitDelay = this.recovery;
      else v.pvpDelay = 1.15;
      if (v.isBot) {
        v.vx = Math.sin(angle) * 26;
        v.vz = Math.cos(angle) * 26;
        v.vy = 8.5;
        v.knockback = .48;
        v.charge = v.loafTimer = 0;
        v.target = null;
      }
      if (v.boopTimestamps) {
        v.boopTimestamps = v.boopTimestamps.filter(t => this.elapsed - t < 15);
        v.boopTimestamps.push(this.elapsed);
        if (v.boopTimestamps.length >= 5) {
          v.boopTimestamps = [];
          v.unconsciousTimer = 15;
          knockout = true;
        }
      }
    }
    this.emit({ type:'boop', id:a.id, victim:v.id, angle, friendly, knockout });
  }

  step(dt, humans, orbs, respawn, watching = false) {
    if ((!humans.length && !watching) || dt <= 0) return;
    this.elapsed += dt;
    this.roundTime += dt;
    const cats = [...humans,...this.bots];
    for (const c of cats) decrement(c,'hitDelay',dt);
    for (const p of humans) {
      decrement(p,'challengeDelay',dt);
      decrement(p,'pvpDelay',dt);
    }
    updateHazards(this.layout,this.roundTime,this.hazards);
    for(const orb of orbs)if(orb.cooldown>0){
      orb.cooldown=Math.max(0,orb.cooldown-dt);
      if(!orb.cooldown){
        Object.assign(orb,respawn(cats));
        this.emit({type:'respawn',orb:orb.id,x:orb.x,z:orb.z});
      }
    }
    orbs=orbs.filter(o=>!o.cooldown);
    for (const bot of this.bots) this.move(bot,cats,orbs,dt);
    for (const orb of orbs) {
      let winner = null, nearest = 1.85, magnet = null, reach = 16;
      for (const c of cats) {
        if (disabled(c)) continue;
        const d = distance(c,orb);
        if (d < nearest) { winner = c; nearest = d; }
        if (c.superpowerTimer > 0 && d < reach) { magnet = c; reach = d; }
      }
      orb.pulled = !!magnet && !winner;
      if (winner) {
        // Use simulation time on both the server and in practice. Omega doubles base points only.
        const last=this.chains.get(winner.id);
        const chain=last && this.roundTime-last.at<=4 ? last.count+1 : 1;
        this.chains.set(winner.id,{at:this.roundTime,count:chain});
        const bonus=Math.min(20,5*(chain-1));
        const points = orb.value * (winner.superpowerTimer > 0 ? 2 : 1)+bonus;
        winner.score += points;
        orb.cooldown=orb.type==='star'?18:12;
        this.emit({type:'pickup', id:winner.id, orb:orb.id, points, chain, bonus, cooldown:orb.cooldown});
        for (const b of this.bots) if (b.orb === orb.id) b.orb = null;
      } else if (magnet) {
        const pull = 1 - Math.exp(-6 * dt);
        orb.x += (magnet.x - orb.x) * pull;
        orb.z += (magnet.z - orb.z) * pull;
      }
    }
    for (const a of cats) {
      if (!a.isPouncing) continue;
      for (const v of cats) {
        this.boop(a,v);
        if (!a.isPouncing) break;
      }
    }
  }
}
