// Shared by the offline arena and the room server. No rendering or wall clock
// dependencies, so an online room makes one set of decisions for all viewers.
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const disabled = cat => cat.inMatch === false || cat.napTimer > 0 || cat.freezeTimer > 0 || cat.unconsciousTimer > 0;
const friends = (a,b) => a.friends?.includes(b.name) || b.friends?.includes(a.name);
const decrement = (cat, key, dt) => { cat[key] = Math.max(0, (cat[key] || 0) - dt); };

export function arenaLayout(level, round) {
  let seed = level * 1000 + round * 100 + 17;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mines = [], beams = [], pads = [];
  const count = 10 + (level - 1) * 4 + (round - 1) * 5;
  for (let i = 0; i < count; i++) {
    const angle = i / count * 2 * Math.PI + random() * .3;
    const radius = 12 + random() * 73;
    mines.push({ baseX: Math.cos(angle) * radius, baseZ: Math.sin(angle) * radius,
      phase: random() * 2 * Math.PI, patrolRadius: 2 + round * 1.4 + level * .5 });
  }
  const sweepers = Math.min(7, 1 + Math.floor(level / 2) + round);
  for (let i = 0; i < sweepers; i++) {
    const angle = i / sweepers * 2 * Math.PI, radius = 24 + (i % 3) * 22;
    beams.push({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius,
      length: 13 + round * 1.5, speed: (1.4 + round * .45 + level * .18) * (i % 2 ? -1 : 1) });
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * Math.PI;
    const radius = [1, 3].includes((level - 1) % 5) ? [18,42,66][i % 3] : [24,56][i % 2];
    pads.push({x: Math.cos(a) * radius, z: Math.sin(a) * radius});
  }
  return { mines, beams, pads };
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
    this.elapsed = 0;
    this.setRound(1, 1);
  }

  setRound(level, round, duration = 100) {
    // Three lives must also last through the packaged game's longer rounds.
    this.recovery = Math.max(18, Math.min(54, duration * .18));
    this.layout = arenaLayout(level, round);
    this.roundTime = 0;
    for (const b of this.bots) {
      Object.assign(b, { superpowerTimer: 0, usedPower: false, think: this.random() * .55,
        attackDelay: 3 + this.random() * 5, charge: 0, target: null, orb: null });
    }
  }

  // Reaction time, aim error and long breaks between attempts stay the same
  // at every level. Pick among nearby opportunities instead of always winning
  // the race to the mathematically closest orb.
  decide(b, cats, orbs) {
    b.think = .45 + this.random() * .55;
    let best = Infinity;
    b.orb = null;
    for (const orb of orbs) {
      const contested = this.bots.some(other => other !== b && other.orb === orb.id);
      const cost = distance(b, orb) * (orb.type === 'star' ? .79 : 1)
        + (contested ? 7 : 0) + this.random() * 9;
      if (cost < best) { best = cost; b.orb = orb.id; }
    }
    if (!b.usedPower && this.roundTime > 16 && b.score >= 120 &&
        cats.every(c => c === b || c.score < b.score) && this.random() < .09) {
      b.usedPower = true;
      b.superpowerTimer = 10;
      this.emit({type:'omega', id:b.id});
    }
    if (b.attackDelay <= 0 && !b.target && this.random() < .42) {
      let range = 13;
      for (const rival of cats) {
        if (rival === b || disabled(rival) || rival.hitDelay > 0 || rival.challengeDelay > 0 ||
            this.bots.some(other => other.target === rival.id)) continue;
        const d = distance(b, rival);
        if (d < range) { range = d; b.target = rival.id; b.chase = 2.1; }
      }
    }
    if (!b.target && b.social <= 0) {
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
    let target = cats.find(c => c.id === b.target);
    if (!target || disabled(target) || target.hitDelay > 0 || b.chase <= 0 || distance(b,target) > 16) {
      if (b.target) b.attackDelay = 2;
      b.target = null;
      b.charge = 0;
      target = null;
    }
    if (target && !b.charge && distance(b,target) < 7.2 && b.y < .35) {
      if (!target.isBot) target.challengeDelay = this.recovery * .55;
      b.charge = .32 + this.random() * .28;
      b.chase = 1;
      b.rotY = Math.atan2(target.x - b.x, target.z - b.z) + (this.random() - .5) * .66;
      this.emit({type:'ready', id:b.id});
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
    const follow = 1 - Math.exp(-6 * dt);
    b.vx += (speed * Math.sin(b.rotY) - b.vx) * follow;
    b.vz += (speed * Math.cos(b.rotY) - b.vz) * follow;
  }

  move(b, cats, orbs, dt) {
    for (const key of ['napTimer','freezeTimer','unconsciousTimer','hopReset','loafTimer',
      'superpowerTimer','pounceTimer','attackDelay','chase','think','social','knockback']) decrement(b,key,dt);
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
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.y = Math.max(0, b.y + b.vy * dt);
    b.vy = b.y > 0 ? b.vy - 25 * dt : 0;
    const radius = Math.hypot(b.x,b.z);
    if (radius > 92.8) {
      b.x *= 92.8 / radius;
      b.z *= 92.8 / radius;
      b.vx = b.vz = 0;
      b.think = 0;
    }
    if (disabled(b) || b.knockback) return;
    if (b.y === 0 && this.layout.pads.some(p => distance(b,p) < 2.5)) b.vy = 16.5;
    if (b.superpowerTimer) return;
    for (const hazard of this.hazards) {
      const d = distance(b,hazard);
      if (d < 4 && d > 2.3 && !b.isPouncing && !b.charge && b.y === 0 &&
          this.random() < 1 - Math.exp(-5 * dt)) this.hop(b);
      if (d >= (hazard.mine ? 1.85 : 1.45) || b.y >= (hazard.mine ? 1.8 : 1.4) || disabled(b)) continue;
      const a = Math.atan2(b.z - hazard.z,b.x - hazard.x);
      b.vx = Math.cos(a) * 23;
      b.vz = Math.sin(a) * 23;
      b.vy = 10;
      b.knockback = .47;
      b.isPouncing = false;
      b.charge = 0;
      if (hazard.mine) b.score = Math.max(0,b.score - 15);
      this.emit({type:hazard.mine ? 'mine' : 'swept', id:b.id});
      break;
    }
  }

  boop(a, v) {
    if (!a.isPouncing || disabled(a) || disabled(v) || (a.isBot || v.isBot ? v.hitDelay : v.pvpDelay) > 0 ||
        v.pounceTimer > .1 || distance(a,v) >= 2.15 || a === v) return;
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

  step(dt, humans, orbs, respawn) {
    if (!humans.length || dt <= 0) return;
    this.elapsed += dt;
    this.roundTime += dt;
    const cats = [...humans,...this.bots];
    for (const c of cats) decrement(c,'hitDelay',dt);
    for (const p of humans) {
      decrement(p,'challengeDelay',dt);
      decrement(p,'pvpDelay',dt);
    }
    this.hazards = this.layout.mines.map(m => {
      const a = this.roundTime * 1.6 + m.phase;
      return {x:m.baseX + Math.cos(a)*m.patrolRadius, z:m.baseZ + Math.sin(a)*m.patrolRadius, mine:true};
    });
    for (const beam of this.layout.beams) {
      const a = -beam.speed * this.roundTime;
      for (let r = 1.5; r <= beam.length; r += 2) {
        this.hazards.push({x:beam.x + Math.cos(a)*r, z:beam.z + Math.sin(a)*r});
      }
    }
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
        const points = orb.value * (winner.superpowerTimer > 0 ? 2 : 1);
        winner.score += points;
        const {x,z} = respawn();
        this.emit({type:'pickup', id:winner.id, orb:orb.id, points, x,z});
        orb.x = x;
        orb.z = z;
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
