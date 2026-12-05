// 共享战斗引擎：1v1 格斗 / 团队乱斗 / 卡牌决斗，三种模式共用同一套角色数值。
// 服务端权威运行，客户端只发输入、渲染快照。

export const TICK_MS = 33;          // 30Hz
export const DT = TICK_MS / 1000;

const WORLD = {
  fight: { w: 1280, h: 720 },
  arena: { w: 1600, h: 900 },
  moba: { w: 2000, h: 1000 },
};

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------------- 创建 ----------------
export function createMatch({ mode, players, options = {}, seed = Date.now() }) {
  const world = WORLD[mode] || WORLD.fight;
  const rng = mulberry32(seed);
  const teamMode = mode === 'arena' || mode === 'moba';

  const ps = players.map((p, i) => {
    const team = teamMode ? (i % 2 === 0 ? 0 : 1) : i;
    const spawn = mode === 'moba'
      ? { x: team === 0 ? 260 : world.w - 260, y: world.h / 2 + ((i >> 1) - 1) * 110 }
      : teamMode
        ? { x: team === 0 ? 220 : world.w - 220, y: world.h / 2 + ((i >> 1) - 1) * 120 }
        : { x: i === 0 ? 300 : world.w - 300, y: world.h / 2 };
    const c = p.char;
    return {
      id: p.id, name: c.name || p.name || '玩家', team,
      char: c,
      x: spawn.x, y: spawn.y, face: i === 0 ? 1 : -1,
      hp: c.maxHp, maxHp: c.maxHp,
      energy: c.maxEnergy * 0.6, maxEnergy: c.maxEnergy,
      shield: 0, shieldUntil: 0,
      cds: {}, buffs: {},
      cc: null, ccUntil: 0,
      invulnUntil: 0,
      dash: null,
      dead: false, respawnAt: 0,
      kills: 0, deaths: 0,
      input: { mx: 0, my: 0, atk: 0, heavy: 0, skills: [], dash: 0 },
      lastAtk: -99, combo: 0, comboUntil: 0, heavyCd: -99,
      kx: 0, ky: 0, stunUntil: 0, lockUntil: 0, swingAnim: 0,
      sprite: c.sprite || null,
      avatar: c.avatar || c.sprite || null,
    };
  });

  const state = {
    mode, t: 0, phase: 'play', winner: null,
    world, rng: null,
    players: ps,
    structures: [], minions: [], nextWave: 10, wave: 0,
    projectiles: [], zones: [], events: [],
    score: teamMode ? [0, 0] : [0, 0],
    target: mode === 'arena' ? (options.targetScore || 8) : 1,
    timeLimit: mode === 'moba' ? 480 : teamMode ? (options.timeLimit || 180) : 120,
    ramp: 1,
    options,
  };
  state.rng = rng;
  if (mode === 'moba') initMoba(state);
  if (mode === 'card') initCard(state, rng);
  return state;
}

// ---------------- 推塔模式 ----------------
const LANES = [0.22, 0.5, 0.78];      // 上路 / 中路 / 下路（占地图高度的比例）

function initMoba(state) {
  const w = state.world;
  state.lanes = LANES.map(f => Math.round(w.h * f));
  state.structures = [
    { id: 'core0', kind: 'core', team: 0, x: 210, y: w.h / 2, r: 60, hp: 3200, maxHp: 3200, atkCd: 0, dead: false },
    { id: 'core1', kind: 'core', team: 1, x: w.w - 210, y: w.h / 2, r: 60, hp: 3200, maxHp: 3200, atkCd: 0, dead: false },
  ];
  state.lanes.forEach((y, i) => {
    for (const team of [0, 1]) {
      state.structures.push({
        id: `t${team}_${i}`, kind: 'tower', team, lane: i,
        x: team === 0 ? 760 : w.w - 760, y, r: 42,
        hp: 1500, maxHp: 1500, atkCd: 0, dead: false,
      });
    }
  });
  state.nextWave = 8;
  const lanes = state.lanes;
  state.bushes = [];
  for (let i = 0; i < 10; i++) {
    const lane = lanes[i % 3];
    state.bushes.push({
      x: 420 + (i % 5) * 300 + (i > 4 ? 140 : 0),
      y: lane + (i % 2 ? 130 : -130),
      r: 46 + (i % 3) * 10,
    });
  }
}

function spawnWave(state) {
  state.wave++;
  const w = state.world;
  state.lanes.forEach((laneY, li) => {
    for (const team of [0, 1]) {
      for (let i = 0; i < 2; i++) {
        state.minions.push({
          id: `m${team}_${state.wave}_${li}_${i}`, team, lane: li,
          x: team === 0 ? 330 + i * 34 : w.w - 330 - i * 34,
          y: laneY + (i ? 26 : -26),
          r: 14, hp: 280 + state.wave * 20, maxHp: 280 + state.wave * 20,
          atk: 22 + state.wave * 1.4, atkCd: 0, speed: 74, dead: false, laneY,
        });
      }
    }
  });
  pushFx(state, { type: 'wave', n: state.wave });
}

function unitTargets(state, team) {
  return [
    ...state.minions.filter(m => !m.dead && m.team !== team),
    ...state.players.filter(p => !p.dead && p.team !== team),
    ...state.structures.filter(s => !s.dead && s.team !== team),
  ];
}
function nearestUnit(state, from, team, range) {
  let best = null, bd = range;
  for (const u of unitTargets(state, team)) {
    const d = Math.hypot(u.x - from.x, u.y - from.y);
    if (d < bd) { bd = d; best = u; }
  }
  return best ? { u: best, d: bd } : null;
}

const UNIT_SRC = { id: null, char: { crit: 0, critDmg: 1.6, lifesteal: 0, atk: 0 } };

function damageUnit(state, srcTeam, srcPlayer, target, amount) {
  if (target.dead) return;
  if (target.char) {                       // 目标是人：走完整伤害流程（含死亡复活）
    applyDamage(state, srcPlayer || UNIT_SRC, target, amount, {});
    return;
  }
  const guarded = target.kind === 'core' && state.structures.some(s => s.kind === 'tower' && s.team === target.team && !s.dead);
  const mul = guarded ? 0.25 : 1;             // 塔没拆完，基地减伤
  const dmg = amount * mul;
  target.hp -= dmg;
  pushFx(state, {
    type: 'hit', x: target.x, y: target.y - (target.r || 20), amount: Math.round(dmg),
    target: target.id || 'unit', owner: srcPlayer?.id, crit: false, structure: !!target.kind,
  });
  if (target.hp <= 0) {
    target.hp = 0; target.dead = true;
    pushFx(state, { type: 'break', x: target.x, y: target.y, kind: target.kind, owner: target.id });
    if (target.kind === 'core') finish(state, 'team' + target.team);
  }
}

function updateMoba(state) {
  const w = state.world;
  if (state.t >= state.nextWave) { spawnWave(state); state.nextWave = state.t + 22; }

  for (const s of state.structures) {
    if (s.dead) continue;
    s.atkCd -= DT;
    if (s.atkCd <= 0) {
      const near = nearestUnit(state, { x: s.x, y: s.y }, s.team, s.kind === 'core' ? 380 : 340);
      if (near) {
        s.atkCd = s.kind === 'core' ? 1.5 : 1.25;
        const dmg = s.kind === 'core' ? 130 : 72;
        damageUnit(state, s.team, null, near.u, dmg);
        pushFx(state, { type: 'bolt', x: s.x, y: s.y - 40, x2: near.u.x, y2: near.u.y, color: s.team === 0 ? '#6fb4ff' : '#ff8a9a' });
      }
    }
  }

  for (const m of state.minions) {
    if (m.dead) continue;
    m.atkCd -= DT;
    const enemies = unitTargets(state, m.team);
    let best = null, bd = 999;
    for (const u of enemies) {
      const d = Math.hypot(u.x - m.x, u.y - m.y);
      if (d < bd) { bd = d; best = u; }
    }
    if (best && bd < 46) {
      if (m.atkCd <= 0) {
        m.atkCd = 1.1;
        if (best.kind) damageUnit(state, m.team, null, best, m.atk);
        else damageUnit(state, m.team, null, best, m.atk);
      }
    } else {
      const dir = m.team === 0 ? 1 : -1;
      const tx = best ? best.x : (m.team === 0 ? w.w : 0);
      const ty = best ? best.y : (m.laneY ?? w.h / 2);
      const dx = tx - m.x, dy = ty - m.y;
      const len = Math.hypot(dx, dy) || 1;
      m.x += (dx / len) * m.speed * DT;
      m.y += (dy / len) * m.speed * DT;
    }
  }
  state.minions = state.minions.filter(m => !m.dead || state.t - (m.diedAt || 0) < 0);
  state.minions = state.minions.filter(m => !m.dead);
}

// ---------------- 输入 ----------------
export function setInput(state, pid, input) {
  const p = state.players.find(x => x.id === pid);
  if (!p) return;
  if (state.mode === 'card') return cardInput(state, p, input);
  p.input = {
    mx: clamp(Number(input.mx) || 0, -1, 1),
    my: clamp(Number(input.my) || 0, -1, 1),
    atk: input.atk ? 1 : 0,
    heavy: input.heavy ? 1 : 0,
    skills: Array.isArray(input.skills) ? input.skills.slice(0, 4) : [],
    dash: input.dash ? 1 : 0,
  };
}

// ---------------- 主循环 ----------------
export function tick(state) {
  if (state.phase === 'over') return state.events;
  state.events = [];
  state.t += DT;
  if (state.mode === 'card') { cardTick(state); return state.events; }

  const w = state.world;
  for (const p of state.players) {
    // 死亡与复活
    if (p.dead) {
      if (state.mode === 'arena' && state.t >= p.respawnAt) respawn(state, p);
      continue;
    }
    if (p.cc && state.t >= p.ccUntil) p.cc = null;
    if (p.hitChain && state.t - (p.hitChainAt || 0) > 1.2) p.hitChain = 0;
    if (p.shield > 0 && state.t >= p.shieldUntil) p.shield = 0;

    // 能量回复
    p.energy = Math.min(p.maxEnergy, p.energy + p.char.energyRegen * DT);
    // 被动回血
    if (p.char.regen > 0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * p.char.regen * DT);

    // 冷却
    for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - DT);
    for (const k in p.buffs) { p.buffs[k].until -= DT; if (p.buffs[k].until <= 0) delete p.buffs[k]; }

    // 位移冲刺
    if (p.dash) {
      p.dash.left -= DT;
      p.x += p.dash.vx * DT; p.y += p.dash.vy * DT;
      if (p.dash.left <= 0) p.dash = null;
      p.x = clamp(p.x, 30, w.w - 30); p.y = clamp(p.y, 30, w.h - 30);
      continue;
    }

    // 击退位移
    if (p.kx || p.ky) {
      p.x += p.kx * DT; p.y += p.ky * DT;
      const damp = Math.max(0, 1 - 9 * DT);
      p.kx *= damp; p.ky *= damp;
      if (Math.abs(p.kx) < 4) p.kx = 0;
      if (Math.abs(p.ky) < 4) p.ky = 0;
    }
    p.x = clamp(p.x, 30, w.w - 30);
    p.y = clamp(p.y, 30, w.h - 30);
    if (p.swingAnim > 0) p.swingAnim -= DT;

    const stunned = p.cc === 'stun' || state.t < p.stunUntil || state.t < p.lockUntil;
    if (!stunned) {
      const spd = p.char.spd * (p.buffs.spd?.mul || 1) * (p.cc === 'slow' ? 0.5 : 1);
      let mx = p.input.mx, my = p.input.my;
      const len = Math.hypot(mx, my);
      if (len > 0) { mx /= len; my /= len; }
      p.x += mx * spd * DT;
      p.y += my * spd * DT;
      if (mx !== 0) p.face = mx > 0 ? 1 : -1;

      // 轻攻击三连
      if (p.input.atk && state.t - p.lastAtk > 0.3) {
        lightAttack(state, p);
      }
      // 重攻击
      if (p.input.heavy && state.t - p.heavyCd > 0.85) {
        heavyAttack(state, p);
      }
      // 冲刺（通用闪避）
      if (p.input.dash && state.t >= (p.cds.dash || 0)) {
        p.cds.dash = state.t + 1.5;
        doDash(p, p.input.mx || p.face, p.input.my || 0, 240, 0.15);
        p.invulnUntil = state.t + 0.13;
        pushFx(state, { type: 'dash', x: p.x, y: p.y, owner: p.id });
      }
      // 技能
      for (const idx of p.input.skills) {
        const sk = p.char.skills.filter(s => s.type !== 'passive')[idx];
        if (sk) useSkill(state, p, sk);
      }
    } else if (p.input.atk || p.input.heavy) {
      // 被控时按键无效
    }
    p.input.atk = 0; p.input.heavy = 0; p.input.skills = []; p.input.dash = 0;
  }

  updateProjectiles(state);
  updateZones(state);
  if (state.mode === 'moba') updateMoba(state);

  // 僵持时伤害逐渐升高
  state.ramp = Math.min(2.6, 1 + Math.max(0, (state.t - 45) / 35) * 0.38);

  // 结束判定
  if (state.mode === 'fight') {
    const alive = state.players.filter(p => !p.dead);
    if (alive.length <= 1) finish(state, alive[0]?.id || null);
    else if (state.t >= state.timeLimit) {
      const [a, b] = state.players;
      const ra = a.hp / a.maxHp, rb = b.hp / b.maxHp;
      finish(state, Math.abs(ra - rb) < 0.02 ? null : (ra > rb ? a.id : b.id));
    }
  } else {
    if (state.score[0] >= state.target) finish(state, 'team0');
    else if (state.score[1] >= state.target) finish(state, 'team1');
    else if (state.timeLimit && state.t >= state.timeLimit) {
      finish(state, state.score[0] === state.score[1] ? null : (state.score[0] > state.score[1] ? 'team0' : 'team1'));
    }
  }
  return state.events;
}

function finish(state, winner) {
  state.phase = 'over'; state.winner = winner;
  pushFx(state, { type: 'over', winner });
}

function respawn(state, p) {
  p.dead = false; p.hp = p.maxHp; p.energy = p.char.maxEnergy * 0.5;
  p.shield = 0; p.cc = null; p.cds = {}; p.buffs = {};
  p.x = p.team === 0 ? (state.mode === 'moba' ? 260 : 220) : state.world.w - (state.mode === 'moba' ? 260 : 220);
  p.y = state.world.h / 2 + (Math.random() - 0.5) * 160;
  pushFx(state, { type: 'spawn', x: p.x, y: p.y, owner: p.id });
}

// ---------------- 战斗动作 ----------------
function buffMul(p, key) {
  let m = 1;
  for (const b of Object.values(p.buffs)) if (b[key]) m *= b[key];
  return m;
}

const COMBO_STEPS = [
  { range: 92, arc: 1.15, mul: 0.85, knock: 90, stun: 0.10, cd: 0.30 },
  { range: 98, arc: 1.5, mul: 0.95, knock: 130, stun: 0.12, cd: 0.32 },
  { range: 108, arc: 2.0, mul: 1.45, knock: 330, stun: 0.26, cd: 0.46 },
];

function unitsInRange(state, p, range) {
  if (state.mode !== 'moba') return [];
  const team = p.team;
  return [
    ...state.minions.filter(m => !m.dead && m.team !== team),
    ...state.structures.filter(s => !s.dead && s.team !== team),
  ].filter(u => Math.hypot(u.x - p.x, u.y - p.y) <= range + (u.r || 16));
}

function swingHits(state, p, { range, arc }, onHit) {
  let hit = false;
  for (const e of enemies(state, p)) {
    if (e.dead) continue;
    if (dist(p, e) > range + 22) continue;
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    const facing = p.face > 0 ? 0 : Math.PI;
    const diff = Math.abs(((ang - facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (diff > arc / 2) continue;
    hit = true;
    onHit(e);
  }
  for (const u of unitsInRange(state, p, range)) {
    if (u.kind) {
      damageUnit(state, p.team, p, u, p.char.atk * 1.0);
      hit = true;
    } else {
      damageUnit(state, p.team, p, u, p.char.atk * 1.6);
      hit = true;
    }
  }
  return hit;
}

function lightAttack(state, p) {
  const inChain = state.t < p.comboUntil;
  const step = inChain ? Math.min(p.combo, 2) : 0;
  const cfg = COMBO_STEPS[step];
  p.combo = step + 1 > 2 ? 0 : step + 1;
  p.comboUntil = state.t + cfg.cd + 0.28;
  p.lastAtk = state.t;
  p.swingAnim = 0.16 + step * 0.03;
  pushFx(state, { type: 'swing', x: p.x, y: p.y, owner: p.id, face: p.face, step, heavy: false });

  swingHits(state, p, cfg, (e) => {
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    applyDamage(state, p, e, p.char.atk * cfg.mul, {
      type: 'basic', knock: cfg.knock, stun: cfg.stun, dir: ang,
    });
  });
}

function heavyAttack(state, p) {
  p.heavyCd = state.t;
  p.lastAtk = state.t;
  p.lockUntil = state.t + 0.22;
  p.swingAnim = 0.3;
  pushFx(state, { type: 'swing', x: p.x, y: p.y, owner: p.id, face: p.face, step: 3, heavy: true });
  const hit = swingHits(state, p, { range: 118, arc: 2.4 }, (e) => {
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    applyDamage(state, p, e, p.char.atk * 2.1, {
      type: 'heavy', knock: 520, stun: 0.42, dir: ang, guardBreak: true,
    });
  });
  if (!hit) pushFx(state, { type: 'whiff', x: p.x + p.face * 70, y: p.y, owner: p.id });
}

function doDash(p, mx, my, distance, duration) {
  const len = Math.hypot(mx, my) || 1;
  p.dash = { vx: (mx / len) * distance / duration, vy: (my / len) * distance / duration, left: duration };
}

function enemies(state, p) {
  return state.players.filter(o => o.id !== p.id && (state.mode !== 'arena' || o.team !== p.team));
}
function allies(state, p) {
  return state.players.filter(o => state.mode === 'arena' && o.team === p.team);
}

function useSkill(state, p, sk) {
  if ((p.cds[sk.id] || 0) > 0 || p.energy < sk.energy) return;
  p.cds[sk.id] = sk.cd;
  p.energy -= sk.energy;
  pushFx(state, { type: 'cast', x: p.x, y: p.y, owner: p.id, skill: sk.id, color: sk.color || '#fff' });

  const aim = aimPoint(state, p, sk);
  switch (sk.kind) {
    case 'projectile': {
      const dx = aim.x - p.x, dy = aim.y - p.y, len = Math.hypot(dx, dy) || 1;
      state.projectiles.push({
        id: 'pr' + (state.t * 1000 | 0) + Math.random(), x: p.x, y: p.y,
        vx: dx / len * sk.speed, vy: dy / len * sk.speed,
        r: sk.radius || 14, owner: p.id, team: p.team,
        power: sk.power, life: sk.range / sk.speed, color: sk.color || '#fff',
        cc: sk.cc || null, pierce: !!sk.pierce, hit: [],
      });
      break;
    }
    case 'melee': {
      const hits = sk.hits || 1;
      for (const e of enemies(state, p)) {
        if (e.dead) continue;
        const d = dist(p, e);
        if (d > (sk.range || 90) + 18) continue;
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        const facing = p.face > 0 ? 0 : Math.PI;
        let diff = Math.abs(((ang - facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (diff > (sk.arc || 1.4) / 2) continue;
        for (let i = 0; i < hits; i++) applyDamage(state, p, e, p.char.atk * sk.power, { type: 'skill', skill: sk.id });
        if (sk.cc) applyCC(state, e, sk.cc);
      }
      pushFx(state, { type: 'slash', x: p.x + p.face * 50, y: p.y, owner: p.id, color: sk.color || '#fff' });
      break;
    }
    case 'aoe': {
      if (sk.selfCenter) {
        for (const e of enemies(state, p)) if (!e.dead && dist(p, e) <= sk.radius) {
          applyDamage(state, p, e, p.char.atk * sk.power, { type: 'skill', skill: sk.id });
          if (sk.cc) applyCC(state, e, sk.cc);
        }
        if (sk.heal) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * sk.heal);
        pushFx(state, { type: 'aoe', x: p.x, y: p.y, r: sk.radius, color: sk.color || '#fff', owner: p.id });
      } else {
        state.zones.push({
          x: aim.x, y: aim.y, r: sk.radius, owner: p.id, team: p.team,
          power: sk.power, cc: sk.cc || null, at: state.t + (sk.delay || 0),
          color: sk.color || '#fff', skill: sk.id, fired: false,
        });
        pushFx(state, { type: 'mark', x: aim.x, y: aim.y, r: sk.radius, color: sk.color || '#fff' });
      }
      break;
    }
    case 'dash': {
      const mx = aim.x - p.x, my = aim.y - p.y;
      doDash(p, mx, my, sk.distance || 220, 0.16);
      if (sk.invuln) p.invulnUntil = state.t + sk.invuln;
      if (sk.power) {
        for (const e of enemies(state, p)) if (!e.dead && dist(p, e) <= (sk.radius || 90)) {
          applyDamage(state, p, e, p.char.atk * sk.power, { type: 'skill', skill: sk.id });
        }
      }
      if (sk.buff) addBuff(p, sk.buff);
      break;
    }
    case 'heal': {
      const targets = [p, ...allies(state, p)].filter(t => !t.dead && dist(p, t) <= (sk.radius || 200));
      for (const t of targets) {
        const amt = t.maxHp * sk.heal * (t.char.healBonus || 1);
        t.hp = Math.min(t.maxHp, t.hp + amt);
        pushFx(state, { type: 'heal', x: t.x, y: t.y, amount: Math.round(amt), owner: t.id });
      }
      break;
    }
    case 'shield': {
      p.shield = Math.max(p.shield, sk.shield);
      p.shieldUntil = state.t + (sk.duration || 4);
      pushFx(state, { type: 'shield', x: p.x, y: p.y, owner: p.id });
      break;
    }
    case 'buff': {
      addBuff(p, sk.buff);
      pushFx(state, { type: 'buff', x: p.x, y: p.y, owner: p.id, color: sk.color || '#fff' });
      break;
    }
    case 'chain': {
      let from = p, hitList = [];
      for (let i = 0; i < (sk.chains || 2); i++) {
        const cands = enemies(state, p).filter(e => !e.dead && !hitList.includes(e) && dist(from, e) <= sk.range);
        if (!cands.length) break;
        cands.sort((a, b) => dist(from, a) - dist(from, b));
        const tgt = cands[0];
        hitList.push(tgt);
        applyDamage(state, p, tgt, p.char.atk * sk.power, { type: 'skill', skill: sk.id });
        pushFx(state, { type: 'bolt', x: from.x, y: from.y, x2: tgt.x, y2: tgt.y, color: sk.color || '#ffe066' });
        from = tgt;
      }
      break;
    }
  }
}

function addBuff(p, buff) {
  for (const k of ['spd', 'def', 'atk']) if (buff[k]) p.buffs[k] = { mul: buff[k], until: buff.duration };
  if (buff.spd) p.buffs.spd = { mul: buff.spd, until: buff.duration };
}

function aimPoint(state, p, sk) {
  const es = enemies(state, p).filter(e => !e.dead);
  const range = sk.range || 400;
  if (sk.selfCenter) return { x: p.x, y: p.y };
  let best = null, bd = 1e9;
  for (const e of es) { const d = dist(p, e); if (d < bd) { bd = d; best = e; } }
  if (best && bd <= range) return { x: best.x, y: best.y };
  return { x: p.x + p.face * Math.min(range, 300), y: p.y };
}

function applyCC(state, target, cc) {
  target.cc = cc.type;
  target.ccUntil = state.t + cc.duration;
  pushFx(state, { type: 'cc', x: target.x, y: target.y, kind: cc.type, owner: target.id });
}

function applyDamage(state, src, tgt, raw, meta = {}) {
  if (tgt.dead || state.t < tgt.invulnUntil) return 0;
  if (meta.knock) {
    const a = meta.dir ?? Math.atan2(tgt.y - src.y, tgt.x - src.x);
    tgt.kx += Math.cos(a) * meta.knock;
    tgt.ky += Math.sin(a) * meta.knock;
  }
  if (meta.stun) {
    const chained = state.t < tgt.stunUntil;
    const dur = meta.stun * (chained ? 0.4 : 1);
    tgt.stunUntil = Math.max(tgt.stunUntil, state.t + dur);
    tgt.hitChain = (tgt.hitChain || 0) + 1;
    tgt.hitChainAt = state.t;
  }
  const crit = state.rng() < src.char.crit;
  let dmg = raw * (crit ? src.char.critDmg : 1) * state.ramp;
  const defMul = tgt.char.def * buffMul(tgt, 'def');
  dmg *= (1 - Math.min(0.55, defMul));
  dmg = Math.max(1, dmg);
  let absorbed = 0;
  if (tgt.shield > 0) { absorbed = Math.min(tgt.shield, dmg); tgt.shield -= absorbed; dmg -= absorbed; }
  tgt.hp -= dmg;
  if (src.char.lifesteal > 0 && dmg > 0) src.hp = Math.min(src.maxHp, src.hp + dmg * src.char.lifesteal);
  pushFx(state, {
    type: 'hit', x: tgt.x, y: tgt.y - 40, amount: Math.round(dmg),
    crit, target: tgt.id, owner: src.id, skill: meta.skill || null, absorbed: Math.round(absorbed),
  });
  if (tgt.hp <= 0) killPlayer(state, src, tgt);
  return dmg;
}

function killPlayer(state, src, tgt) {
  tgt.hp = 0; tgt.dead = true; tgt.deaths++;
  if (src) src.kills++;
  pushFx(state, { type: 'death', x: tgt.x, y: tgt.y, owner: tgt.id, killer: src?.id });
  if (state.mode === 'arena') {
    state.score[tgt.team]++;
    tgt.respawnAt = state.t + (state.mode === 'moba' ? 8 : 4);
    pushFx(state, { type: 'score', team: tgt.team, score: [...state.score] });
  }
}

function updateProjectiles(state) {
  const w = state.world;
  for (const pr of state.projectiles) {
    pr.x += pr.vx * DT; pr.y += pr.vy * DT; pr.life -= DT;
    if (pr.life <= 0 || pr.x < 0 || pr.x > w.w || pr.y < 0 || pr.y > w.h) { pr.dead = true; continue; }
    const owner = state.players.find(p => p.id === pr.owner);
    if (!owner) { pr.dead = true; continue; }
    if (state.mode === 'moba') {
      for (const u of [...state.minions.filter(m => !m.dead && m.team !== owner.team),
        ...state.structures.filter(s => !s.dead && s.team !== owner.team)]) {
        if (Math.hypot(pr.x - u.x, pr.y - u.y) < pr.r + (u.r || 16)) {
          damageUnit(state, owner.team, owner, u, owner.char.atk * pr.power * 0.7);
          if (!pr.pierce) pr.dead = true;
        }
      }
    }
    for (const e of enemies(state, owner)) {
      if (e.dead || pr.hit.includes(e.id)) continue;
      if (dist(pr, e) < pr.r + 26) {
        applyDamage(state, owner, e, owner.char.atk * pr.power, { skill: 'projectile' });
        if (pr.cc) applyCC(state, e, pr.cc);
        pr.hit.push(e.id);
        if (!pr.pierce) pr.dead = true;
      }
    }
  }
  state.projectiles = state.projectiles.filter(p => !p.dead);
}

function updateZones(state) {
  for (const z of state.zones) {
    if (z.fired) continue;
    if (state.t >= z.at) {
      z.fired = true;
      const owner = state.players.find(p => p.id === z.owner);
      if (owner) for (const e of enemies(state, owner)) {
        if (!e.dead && dist(z, e) <= z.r + 20) {
          applyDamage(state, owner, e, owner.char.atk * z.power, { skill: z.skill });
          if (z.cc) applyCC(state, e, z.cc);
        }
      }
      pushFx(state, { type: 'aoe', x: z.x, y: z.y, r: z.r, color: z.color, owner: z.owner });
    }
  }
  state.zones = state.zones.filter(z => !z.fired);
}

function pushFx(state, ev) { state.events.push(ev); }

// ---------------- 卡牌模式 ----------------
const CARD_BASIC = [
  { kind: 'attack', name: '攻', cost: 1, dmg: 1.0, color: '#ff6b4a' },
  { kind: 'dodge', name: '闪', cost: 0, color: '#5fe0a0' },
  { kind: 'peach', name: '桃', cost: 1, heal: 0.075, color: '#ff8fc7' },
];

function initCard(state, rng) {
  state.turn = 0;
  state.round = 1;
  state.log = [];
  state.pending = null;
  for (const p of state.players) {
    const deck = [];
    for (let i = 0; i < 6; i++) deck.push({ ...CARD_BASIC[0], uid: 'a' + i });
    for (let i = 0; i < 4; i++) deck.push({ ...CARD_BASIC[1], uid: 'd' + i });
    for (let i = 0; i < 3; i++) deck.push({ ...CARD_BASIC[2], uid: 'p' + i });
    for (const sk of p.char.skills.filter(s => s.type !== 'passive')) {
      deck.push({
        uid: 's' + sk.id, kind: 'skill', skillId: sk.id, name: sk.name, cost: sk.card?.cost ?? 1,
        dmg: sk.card?.dmg || 0, heal: sk.card?.heal || 0, shield: sk.card?.shield || 0,
        cc: sk.card?.cc || null, draw: sk.card?.draw || 0, color: sk.color || '#c9a0ff',
        desc: sk.card?.text || sk.desc,
      });
    }
    shuffle(deck, rng);
    p.deck = deck; p.hand = []; p.discard = [];
    p.hp = p.maxHp; p.shield = 0; p.energy = 3; p.maxEnergy = 3;
    for (let i = 0; i < 4; i++) drawCard(p, rng);
  }
  beginTurn(state, state.players[0], rng);
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
}
function drawCard(p, rng) {
  if (!p.deck.length) { p.deck = p.discard; p.discard = []; shuffle(p.deck, rng); }
  if (p.deck.length) p.hand.push(p.deck.pop());
}

function beginTurn(state, p, rng) {
  p.energy = 3;
  drawCard(p, rng); drawCard(p, rng);
  if (p.char.regen > 0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * p.char.regen * 4);
  state.phase = 'play';
  state.pending = null;
  state.events.push({ type: 'turn', player: p.id, round: state.round });
}

function cardInput(state, p, input) {
  if (state.phase === 'over') return;
  const active = state.players[state.turn];
  if (input.type === 'end') {
    if (state.phase === 'react' && state.pending?.target === p.id) resolveReaction(state, false);
    else if (state.phase === 'play' && active.id === p.id) endTurn(state);
    return;
  }
  if (input.type !== 'play') return;
  const card = p.hand[input.idx];
  if (!card) return;

  if (state.phase === 'react') {
    if (state.pending?.target !== p.id) return;
    if (card.kind === 'dodge') {
      p.hand.splice(input.idx, 1); p.discard.push(card);
      state.events.push({ type: 'log', text: `${p.name} 使用【闪】` });
      resolveReaction(state, true);
    }
    return;
  }
  if (state.phase !== 'play' || active.id !== p.id) return;
  if (card.cost > p.energy) return;
  p.energy -= card.cost;
  p.hand.splice(input.idx, 1); p.discard.push(card);
  const foe = state.players.find(o => o.id !== p.id);

  if (card.kind === 'attack' || (card.kind === 'skill' && card.dmg > 0)) {
    const dmg = (card.dmg || 0) * (40 + p.char.atk * 3.5);
    state.pending = { attacker: p.id, target: foe.id, dmg, card, cardName: card.name, shield: card.shield || 0, cc: card.cc, heal: card.heal };
    state.phase = 'react';
    state.events.push({ type: 'log', text: `${p.name} 使用【${card.name}】` });
  } else {
    applyCardSelf(state, p, card);
  }
}

function applyCardSelf(state, p, card) {
  if (card.kind === 'peach') {
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.075);
    state.events.push({ type: 'log', text: `${p.name} 回复生命` });
  } else if (card.heal) p.hp = Math.min(p.maxHp, p.hp + card.heal * p.maxHp * 0.1);
  if (card.shield) p.shield += card.shield * p.maxHp * 0.12;
  if (card.draw) drawCard(p, state.rng);
  state.events.push({ type: 'cardfx', player: p.id, card: card.name });
}

function resolveReaction(state, dodged) {
  const pend = state.pending;
  const atk = state.players.find(p => p.id === pend.attacker);
  const tgt = state.players.find(p => p.id === pend.target);
  if (!dodged) {
    let dmg = pend.dmg;
    if (tgt.shield > 0) { const a = Math.min(tgt.shield, dmg); tgt.shield -= a; dmg -= a; }
    tgt.hp -= dmg;
    if (pend.cc === 'stun') { tgt.cc = 'stun'; tgt.ccUntil = state.t + 1; }
    state.events.push({ type: 'hit', x: tgt.x, y: tgt.y, amount: Math.round(dmg), target: tgt.id, owner: atk.id });
    if (tgt.hp <= 0) {
      tgt.hp = 0; tgt.dead = true;
      state.phase = 'over'; state.winner = atk.id;
      state.events.push({ type: 'over', winner: atk.id });
      return;
    }
  } else {
    state.events.push({ type: 'log', text: `闪避成功` });
  }
  state.pending = null;
  state.phase = 'play';
}

function endTurn(state) {
  const cur = state.players[state.turn];
  while (cur.hand.length > 6) { cur.discard.push(cur.hand.pop()); }
  state.turn = (state.turn + 1) % state.players.length;
  if (state.turn === 0) state.round++;
  beginTurn(state, state.players[state.turn], state.rng);
}

function cardTick(state) {
  if (state.pending) {
    state.pending.t = (state.pending.t || 0) + DT;
    if (state.pending.t > 7) resolveReaction(state, false);
  }
}

// ---------------- 快照 ----------------
export function snapshot(state, viewerId = null) {
  if (state.mode === 'card') {
    return {
      mode: 'card', phase: state.phase, t: state.t, turn: state.turn, round: state.round,
      winner: state.winner, pending: state.pending,
      players: state.players.map(p => ({
        id: p.id, name: p.name, team: p.team, hp: p.hp, maxHp: p.maxHp, energy: p.energy,
        shield: p.shield, dead: p.dead, handCount: p.hand.length, deckCount: p.deck.length,
        avatar: p.avatar, element: p.char.element,
        hand: p.id === viewerId ? p.hand : null,
      })),
      log: state.log.slice(-6),
      events: state.events,
    };
  }
  return {
    mode: state.mode, phase: state.phase, t: state.t, winner: state.winner,
    world: state.world, score: state.score, target: state.target, timeLimit: state.timeLimit,
    players: state.players.map(p => ({
      id: p.id, name: p.name, team: p.team, x: p.x, y: p.y, face: p.face,
      hp: p.hp, maxHp: p.maxHp, energy: p.energy, maxEnergy: p.maxEnergy,
      shield: p.shield, dead: p.dead, cc: p.cc, respawnAt: p.respawnAt,
      kills: p.kills, deaths: p.deaths, cds: p.cds, element: p.char.element,
      combo: p.combo, swing: Math.max(0, p.swingAnim), heavyCd: Math.max(0, 0.85 - (state.t - p.heavyCd)),
      stun: state.t < p.stunUntil || p.cc === 'stun',
      skills: p.char.skills.filter(s => s.type !== 'passive').map(s => s.id),
      avatar: p.avatar, sprite: p.sprite, invuln: state.t < p.invulnUntil,
      chaos: p.char.chaos ?? 0.65, bodyRatio: p.char.bodyRatio || 2.2,
      bodyColor: p.char.bodyColor, hairColor: p.char.hairColor, skinColor: p.char.skinColor,
    })),
    projectiles: state.projectiles.map(pr => ({ id: pr.id, x: pr.x, y: pr.y, r: pr.r, color: pr.color, owner: pr.owner })),
    lanes: state.lanes || null,
    bushes: state.bushes || null,
    structures: (state.structures || []).map(s => ({
      id: s.id, kind: s.kind, team: s.team, x: s.x, y: s.y, r: s.r, lane: s.lane,
      hp: s.hp, maxHp: s.maxHp, dead: s.dead,
    })),
    minions: (state.minions || []).map(m => ({ id: m.id, team: m.team, x: m.x, y: m.y, hp: m.hp, maxHp: m.maxHp, r: m.r })),
    zones: state.zones.map(z => ({ x: z.x, y: z.y, r: z.r, color: z.color, at: z.at })),
    events: state.events,
  };
}

export function isOver(state) { return state.phase === 'over'; }
