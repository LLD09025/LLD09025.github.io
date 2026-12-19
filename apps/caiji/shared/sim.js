// 共享战斗引擎：1v1 格斗 / 团队乱斗 / 卡牌决斗，三种模式共用同一套角色数值。
// 服务端权威运行，客户端只发输入、渲染快照。

export const TICK_MS = 33;          // 30Hz
export const DT = TICK_MS / 1000;

const WORLD = {
  fight: { w: 1280, h: 720 },
  arena: { w: 1900, h: 1050 },
  moba: { w: 2600, h: 1400 },
};

const COUNTERS = { 秦: '楚', 楚: '齐', 齐: '赵', 赵: '魏', 魏: '韩', 韩: '燕', 燕: '秦' };

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 道具（每局固定次数，公共冷却）
export const ITEMS = [
  { id: 'pill', name: '回血丹', icon: '丹', color: '#7dffb0', uses: 2, cd: 10, desc: '立即回复 30% 体力' },
  { id: 'talisman', name: '疾风符', icon: '风', color: '#8fd3ff', uses: 2, cd: 10, desc: '移速 +60%，持续 3 秒' },
  { id: 'ward', name: '护身符', icon: '护', color: '#ffd166', uses: 2, cd: 10, desc: '获得 25% 体力护盾' },
  { id: 'drum', name: '战鼓', icon: '鼓', color: '#ff8a5c', uses: 1, cd: 14, desc: '攻击力 +35%，持续 5 秒' },
  { id: 'smoke', name: '迷烟', icon: '烟', color: '#b9a7ff', uses: 1, cd: 16, desc: '周围敌人眩晕 1.2 秒' },
  { id: 'ironwall', name: '铁壁符', icon: '壁', color: '#9fb08a', uses: 1, cd: 16, desc: '受到的伤害减半，持续 4 秒' },
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------------- 创建 ----------------
export function createMatch({ mode, players, options = {}, seed = Date.now() }) {
  const world = WORLD[mode] || WORLD.fight;
  const rng = mulberry32(seed);
  const teamMode = mode === 'arena' || mode === 'moba';

  const ps = players.map((p, i) => {
    const team = teamMode ? (i % 2 === 0 ? 0 : 1) : i;
    const spawn = mode === 'moba'
      ? { x: team === 0 ? 320 : world.w - 320, y: world.h / 2 + ((i >> 1) - 1) * 130 }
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
      stat: { dealt: 0, taken: 0, casts: 0, heals: 0, hits: 0, maxCombo: 0 },
      items: ITEMS.map(it => ({ id: it.id, left: it.uses })),
      itemCd: 0,
      streak: 0, bestStreak: 0, gold: 0, upgrades: {}, skillLv: {}, drops: [],
      input: { mx: 0, my: 0, atk: 0, heavy: 0, recall: 0, skills: [], dashQueued: 0, item: null, combo: [] },
      lastAtk: -99, combo: 0, comboUntil: 0, heavyCd: -99, atkBuf: 0, heavyBuf: 0, dashBuf: 0,
      kx: 0, ky: 0, stunUntil: 0, lockUntil: 0, swingAnim: 0,
      lightStreak: 0, lastLightAt: -99, dodgeAt: null, dodgeUsed: false, perfectDodges: 0,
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
  // AI 决策用独立随机流：不消耗战斗用的 state.rng，战斗随机序列与之前逐位一致
  state.aiRng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  if (mode === 'moba') initMoba(state);
  if (mode === 'arena') initArena(state);
  if (mode === 'card') initCard(state, rng);
  if (mode === 'identity') initIdentity(state, rng);
  return state;
}

// ---------------- 乱斗模式：旗鼓目标点 ----------------
// 地图中央定时刷新的争夺目标：圈内人数占优的一方累积进度，先占满者「占领」，占领方在圈内持续回血，
// 并且每 5 秒给占领队伍加 1 分（直接算进比分，所以抢旗鼓能自己赢下比赛）。
export const OBJECTIVE = {
  firstAt: 10,        // 开局 10 秒第一次刷新
  interval: 26,       // 每 26 秒刷一次
  duration: 14,       // 每次出现持续 14 秒
  radius: 130,        // 占领圈半径
  captureTime: 1.8,   // 单方圈内人数占优多久算占领
  scoreEvery: 5,      // 占领方每 5 秒 +1 分
  healRate: 0.05,     // 占领方圈内成员每秒回 5% 体力
  energyPerSec: 6,    // 占领方圈内成员每秒回 6 点能量
  grace: 3,           // 占领后全员离开，宽限 3 秒才丢
};

function initArena(state) {
  const w = state.world;
  state.objective = {
    x: Math.round(w.w / 2), y: Math.round(w.h / 2), r: OBJECTIVE.radius,
    active: false, owner: -1, cap: [0, 0], inside: [0, 0],
    nextAt: OBJECTIVE.firstAt, until: 0, scoreAt: OBJECTIVE.firstAt, lastHeldAt: -99,
  };
}

function updateObjective(state) {
  const o = state.objective;
  if (!o) return;
  // 刷新
  if (!o.active) {
    if (state.t >= o.nextAt) {
      o.active = true; o.owner = -1; o.cap = [0, 0];
      o.until = state.t + OBJECTIVE.duration;
      o.scoreAt = state.t;
      o.lastHeldAt = -99;
      pushFx(state, { type: 'objectiveSpawn', x: o.x, y: o.y, r: o.r, until: o.until });
    }
    return;
  }
  // 到时消失
  if (state.t >= o.until) {
    o.active = false;
    if (o.owner >= 0) pushFx(state, { type: 'objectiveLose', team: o.owner, x: o.x, y: o.y });
    o.owner = -1; o.cap = [0, 0]; o.inside = [0, 0];
    o.nextAt = state.t + OBJECTIVE.interval;
    pushFx(state, { type: 'objectiveEnd', x: o.x, y: o.y });
    return;
  }
  // 圈内人数：多的一方推进度，被反抢的一方进度回退
  o.inside = [0, 0];
  for (const p of state.players) {
    if (p.dead) continue;
    if (Math.hypot(p.x - o.x, p.y - o.y) <= o.r + 20) o.inside[p.team]++;
  }
  const leader = o.inside[0] === o.inside[1] ? -1 : (o.inside[0] > o.inside[1] ? 0 : 1);
  if (leader >= 0) {
    o.cap[leader] += DT;
    o.cap[1 - leader] = Math.max(0, o.cap[1 - leader] - DT * 0.6);
    if (o.cap[leader] >= OBJECTIVE.captureTime && o.owner !== leader) {
      o.owner = leader;
      o.lastHeldAt = state.t;
      pushFx(state, { type: 'objectiveCapture', team: leader, x: o.x, y: o.y, name: leader === 0 ? '旗鼓归左' : '旗鼓归右' });
    }
    // 已经占着的一方不用继续涨进度（避免快照里出现 9.87 这种数字）
    if (o.owner === leader) o.cap[leader] = Math.min(o.cap[leader], OBJECTIVE.captureTime);
  } else if (!o.inside[0] && !o.inside[1]) {
    o.cap[0] = Math.max(0, o.cap[0] - DT);
    o.cap[1] = Math.max(0, o.cap[1] - DT);
  }
  if (o.owner < 0) return;
  // 占领方圈内成员回血回能量
  let held = false;
  for (const p of state.players) {
    if (p.dead || p.team !== o.owner) continue;
    if (Math.hypot(p.x - o.x, p.y - o.y) > o.r + 20) continue;
    held = true;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * OBJECTIVE.healRate * DT);
    p.energy = Math.min(p.maxEnergy, p.energy + OBJECTIVE.energyPerSec * DT);
  }
  if (held) o.lastHeldAt = state.t;
  // 全员离圈超过宽限时间：丢失占领
  if (state.t - o.lastHeldAt > OBJECTIVE.grace) {
    pushFx(state, { type: 'objectiveLose', team: o.owner, x: o.x, y: o.y });
    o.owner = -1; o.cap = [0, 0];
    return;
  }
  // 占领计分（直接进比分，可凭旗鼓赢下这局）
  if (state.t >= o.scoreAt + OBJECTIVE.scoreEvery) {
    o.scoreAt += OBJECTIVE.scoreEvery;
    state.score[o.owner]++;
    pushFx(state, { type: 'objectiveScore', team: o.owner, score: [...state.score], x: o.x, y: o.y });
  }
}

// ---------------- 推塔模式 ----------------
const LANES = [0.22, 0.5, 0.78];      // 上路 / 中路 / 下路（占地图高度的比例）

// 野区中立野怪：击杀后给击杀方「全队」一个限时增益，死后到点刷新。
// 四个营地分守上下两侧野区（避开三路兵线），增益四种：回血 / 移速 / 攻击 / 减伤
const JUNGLE_CAMPS = [
  { id: 'jg_top_a', name: '岩熊', x: 860, y: 180, r: 34, hp: 1150, atk: 46, aggro: 230, respawn: 55, gold: 80,
    buff: { kind: 'regen', mul: 0.03, dur: 45, name: '岩熊之赐', color: '#7dffb0', text: '全队每秒回复 3% 体力' },
    drop: { id: 'xuantie', name: '玄铁甲', kind: 'armor', mul: 0.88, color: '#9fb08a', text: '受到的伤害 -12%（到本局结束）' } },
  { id: 'jg_top_b', name: '风隼', x: 1740, y: 180, r: 28, hp: 950, atk: 38, aggro: 210, respawn: 55, gold: 80,
    buff: { kind: 'spd', mul: 1.3, dur: 45, name: '风隼之赐', color: '#8fd3ff', text: '全队移速 +30%' },
    drop: { id: 'zhuifeng', name: '追风靴', kind: 'spd', mul: 1.15, color: '#8fd3ff', text: '移速 +15%（到本局结束）' } },
  { id: 'jg_bot_a', name: '火狼', x: 860, y: 1220, r: 32, hp: 1000, atk: 54, aggro: 230, respawn: 55, gold: 80,
    buff: { kind: 'atk', mul: 1.25, dur: 45, name: '火狼之赐', color: '#ff8a5c', text: '全队攻击 +25%' },
    drop: { id: 'lieyan', name: '烈焰刃', kind: 'atk', mul: 1.18, color: '#ff8a5c', text: '攻击 +18%（到本局结束）' } },
  { id: 'jg_bot_b', name: '铁甲蟹', x: 1740, y: 1220, r: 32, hp: 1250, atk: 40, aggro: 190, respawn: 55, gold: 80,
    buff: { kind: 'armor', mul: 0.85, dur: 45, name: '铁甲之赐', color: '#c9a06a', text: '全队受到的伤害 -15%' },
    drop: { id: 'panshi', name: '磐石盾', kind: 'regen', mul: 0.01, color: '#c9a06a', text: '每秒回复 1% 体力（到本局结束）' } },
];

// 野怪掉落的临时装备：到本局结束、死亡不掉落、同时最多带 2 件（满了替换最早的那件）
export const MAX_DROPS = 2;

// 装备加成：同类乘算（armor/atk/spd 是倍率），regen 是每秒回复比例（加算）
function dropMul(p, kind, base = 1) {
  if (!p || !p.drops) return base;
  for (const d of p.drops) if (d.kind === kind) base *= d.mul;
  return base;
}
function dropRegen(p) {
  if (!p || !p.drops) return 0;
  let r = 0;
  for (const d of p.drops) if (d.kind === 'regen') r += d.mul;
  return r;
}
// 捡装备（只有最后一击的人拿；满了就替换最早的那件）
function grantDrop(state, p, camp) {
  const drop = camp && camp.drop;
  if (!drop || !p) return;
  if (!p.drops) p.drops = [];
  if (p.drops.length >= MAX_DROPS) p.drops.shift();
  p.drops.push({ id: drop.id, name: drop.name, kind: drop.kind, mul: drop.mul, color: drop.color, text: drop.text, from: camp.id });
  pushFx(state, {
    type: 'monsterDrop', owner: p.id, id: drop.id, name: drop.name, text: drop.text,
    color: drop.color, x: p.x, y: p.y, camp: camp.id, slot: p.drops.length,
  });
}

function initMoba(state) {
  const w = state.world;
  state.lanes = LANES.map(f => Math.round(w.h * f));
  state.structures = [
    { id: 'core0', kind: 'core', team: 0, x: 240, y: w.h / 2, r: 62, hp: 3400, maxHp: 3400, atkCd: 0, dead: false, buffs: {} },
    { id: 'core1', kind: 'core', team: 1, x: w.w - 240, y: w.h / 2, r: 62, hp: 3400, maxHp: 3400, atkCd: 0, dead: false, buffs: {} },
  ];
  state.lanes.forEach((y, i) => {
    for (const team of [0, 1]) {
      state.structures.push({
        id: `t${team}_${i}`, kind: 'tower', team, lane: i,
        x: team === 0 ? 950 : w.w - 950, y, r: 44,
        hp: 1700, maxHp: 1700, atkCd: 0, dead: false, buffs: {},
      });
    }
  });
  state.nextWave = 8;
  state.monsters = JUNGLE_CAMPS.map(c => ({
    id: c.id, kind: 'monster', name: c.name, camp: c, team: -1,
    x: c.x, y: c.y, r: c.r, hp: c.hp, maxHp: c.hp, atk: c.atk,
    atkCd: 0, dead: false, respawnAt: 0, combatAt: -99,
  }));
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
          x: team === 0 ? 420 + i * 38 : w.w - 420 - i * 38,
          y: laneY + (i ? 26 : -26),
          r: 14, hp: 280 + state.wave * 20, maxHp: 280 + state.wave * 20,
          atk: 22 + state.wave * 1.4, atkCd: 0, speed: 74, dead: false, laneY, buffs: {},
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

// 中立野怪（不属于任何一方，塔和小兵不会去打）
function neutralUnits(state) {
  return state.monsters ? state.monsters.filter(m => !m.dead) : [];
}

// 团队增益系数：只有 moba 打野才会带 teamBuff，其它情况恒为 1
function teamMul(p, kind) {
  const b = p && p.teamBuff;
  return b && b.kind === kind ? b.mul : 1;
}

// 击杀野怪 → 击杀方全队获得限时增益
function grantTeamBuff(state, team, camp) {
  const buff = camp?.buff;
  if (!buff || (team !== 0 && team !== 1)) return;
  for (const p of state.players) {
    if (p.team !== team) continue;
    p.teamBuff = {
      kind: buff.kind, mul: buff.mul, until: state.t + buff.dur,
      name: buff.name, text: buff.text, color: buff.color, camp: camp.id,
    };
  }
  pushFx(state, {
    type: 'teamBuff', team, camp: camp.id, buff: buff.kind, name: buff.name,
    text: buff.text, color: buff.color, x: camp.x, y: camp.y, duration: buff.dur,
  });
}

// 技能命中中立野怪（野怪不吃控制，只吃伤害）
function damageMonsters(state, p, x, y, r, amount) {
  if (state.mode !== 'moba' || !state.monsters) return;
  for (const m of state.monsters) {
    if (m.dead) continue;
    if (Math.hypot(m.x - x, m.y - y) > r + m.r) continue;
    damageUnit(state, p.team, p, m, amount);
  }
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

// 升级（金币消费）：atk / hp / spd / def
export const UPGRADES = [
  { id: 'atk', name: '攻击强化', cost: 300, desc: '攻击力 +12%', max: 5 },
  { id: 'hp', name: '体质强化', cost: 280, desc: '体力上限 +15%', max: 5 },
  { id: 'def', name: '护甲强化', cost: 320, desc: '减伤 +6%', max: 4 },
  { id: 'spd', name: '疾行强化', cost: 260, desc: '移速 +10%', max: 4 },
];

// 技能升级（金币消费）：每个主动技能从 0 升到 3 级，升级降低冷却、提高伤害（治疗/护盾单独换算）
export const SKILL_UPGRADE = {
  max: 3,
  cost: [220, 380, 560],
  cdCut: 0.12,      // 每级冷却 -12%
  powerUp: 0.14,    // 每级伤害 +14%
  healUp: 0.15,     // 每级治疗量 +15%
  shieldUp: 0.15,   // 每级护盾 +15%
};

function skillLv(p, sk) {
  return Math.min(SKILL_UPGRADE.max, (p.skillLv && p.skillLv[sk.id]) || 0);
}
// 升级后的实际冷却
function skillCd(p, sk) {
  return sk.cd * (1 - SKILL_UPGRADE.cdCut * skillLv(p, sk));
}
// 升级后的实际倍率
// 快照用：按技能 id 给出「算过等级」的实际冷却秒数 / 实际倍率
function skillSheet(p, which) {
  const out = {};
  for (const sk of p.char.skills) {
    if (sk.type === 'passive') continue;
    out[sk.id] = which === 'cd' ? +skillCd(p, sk).toFixed(2) : +(1 + SKILL_UPGRADE.powerUp * skillLv(p, sk)).toFixed(2);
  }
  return out;
}

function skillPower(p, sk) {
  return (sk.power || 0) * (1 + SKILL_UPGRADE.powerUp * skillLv(p, sk));
}

function buySkillUpgrade(state, p, id) {
  if (state.mode !== 'moba') return;                     // 技能升级只在推塔模式
  const sk = p.char.skills.find(s => s.id === id && s.type !== 'passive');
  if (!sk) { pushQueue(state, { type: 'buyFail', owner: p.id, text: '这个技能不能升级' }); return; }
  const lv = skillLv(p, sk);
  if (lv >= SKILL_UPGRADE.max) { pushQueue(state, { type: 'buyFail', owner: p.id, text: '技能已经满级' }); return; }
  const cost = SKILL_UPGRADE.cost[lv] || SKILL_UPGRADE.cost[SKILL_UPGRADE.cost.length - 1];
  if ((p.gold || 0) < cost) { pushQueue(state, { type: 'buyFail', owner: p.id, text: `金币不够（需要 ${cost}）` }); return; }
  p.gold -= cost;
  p.skillLv = p.skillLv || {};
  p.skillLv[id] = lv + 1;
  pushQueue(state, { type: 'skillUp', owner: p.id, id, lv: lv + 1, cost, name: sk.name, x: p.x, y: p.y });
  return true;
}

function buyUpgrade(state, p, id) {
  const def = UPGRADES.find(u => u.id === id);
  if (!def) return;
  const lv = p.upgrades[id] || 0;
  if (lv >= def.max) { pushQueue(state, { type: 'buyFail', owner: p.id, text: '已经满级' }); return; }
  if ((p.gold || 0) < def.cost) { pushQueue(state, { type: 'buyFail', owner: p.id, text: `金币不够（需要 ${def.cost}）` }); return; }
  p.gold -= def.cost;
  p.upgrades[id] = lv + 1;
  // 立即生效
  if (id === 'atk') p.char.atk *= 1.12;
  else if (id === 'hp') { const add = p.maxHp * 0.15; p.maxHp += add; p.hp += add; }
  else if (id === 'def') p.char.def = Math.min(0.6, p.char.def + 0.06);
  else if (id === 'spd') p.char.spd *= 1.1;
  pushQueue(state, { type: 'upgrade', owner: p.id, id, lv: lv + 1, x: p.x, y: p.y });
  return true;
}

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
  if (target.kind === 'monster') target.combatAt = state.t;   // 挨打也算战斗，打断脱战回位
  pushFx(state, {
    type: 'hit', x: target.x, y: target.y - (target.r || 20), amount: Math.round(dmg),
    target: target.id || 'unit', owner: srcPlayer?.id, crit: false, structure: !!target.kind,
  });
  if (target.hp <= 0) {
    target.hp = 0; target.dead = true;
    if (target.kind === 'monster') {
      // 野怪：给击杀方全队增益 + 击杀者金币，并记录刷新时间
      target.combatAt = state.t;
      target.respawnAt = state.t + (target.camp?.respawn || 55);
      if (srcPlayer && state.mode === 'moba') srcPlayer.gold = (srcPlayer.gold || 0) + (target.camp?.gold || 80);
      grantTeamBuff(state, srcTeam, target.camp);
      if (state.mode === 'moba' && srcPlayer && state.players.includes(srcPlayer)) grantDrop(state, srcPlayer, target.camp);
      pushFx(state, { type: 'monsterDie', x: target.x, y: target.y, id: target.id, name: target.name, team: srcTeam, killer: srcPlayer?.id });
      return;
    }
    if (!target.kind) pushFx(state, { type: 'unitDie', x: target.x, y: target.y, team: target.team });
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
        pushFx(state, { type: 'bolt', x: s.x, y: s.y - 40, x2: near.u.x, y2: near.u.y, color: s.team === 0 ? '#9fd0b0' : '#e8896a' });
        pushFx(state, { type: 'towerShot', x: s.x, y: s.y - 40, x2: near.u.x, y2: near.u.y, team: s.team });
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
  updateMonsters(state);
}

// 野怪：站桩守卫营地，玩家靠近就还手；死了到点重生
// 野怪：站桩守卫营地，玩家靠近就还手；死了到点重生
// 脱战回位：4 秒内既不挨打也不打人，就走回营地并回血；离营地超过 400（被引走）直接拉回。
// 野怪自身不追人，但这条是防「被拉到塔下/基地里白嫖」和防半血留野的兜底。
const MONSTER_LEASH = 400;
const MONSTER_RESET_AFTER = 4;
function updateMonsters(state) {
  if (!state.monsters) return;
  for (const m of state.monsters) {
    if (m.dead) {
      if (state.t >= m.respawnAt) {
        m.dead = false; m.hp = m.maxHp; m.atkCd = 0; m.combatAt = -99;
        m.x = m.camp.x; m.y = m.camp.y;
        pushFx(state, { type: 'monsterSpawn', x: m.x, y: m.y, id: m.id, name: m.name });
      }
      continue;
    }
    const home = m.camp;
    if (Math.hypot(m.x - home.x, m.y - home.y) > MONSTER_LEASH) {
      m.x = home.x; m.y = home.y; m.hp = m.maxHp; m.atkCd = 0;
      pushFx(state, { type: 'monsterReset', x: m.x, y: m.y, id: m.id, name: m.name });
      continue;
    }
    m.atkCd -= DT;
    // 中立：谁离得近就打谁，不看阵营
    let near = null, nd = home.aggro || 220;
    for (const p of state.players) {
      if (p.dead) continue;
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < nd) { nd = d; near = p; }
    }
    if (near && m.atkCd <= 0) {
      m.atkCd = 1.6;
      m.combatAt = state.t;
      damageUnit(state, m.team, null, near, m.atk);
      pushFx(state, { type: 'bolt', x: m.x, y: m.y - 20, x2: near.x, y2: near.y, color: home.buff?.color || '#c9a06a' });
      continue;
    }
    if (near) continue;
    // 脱战：走回营地并回血（回到营地后补满）
    if (state.t - (m.combatAt || -99) <= MONSTER_RESET_AFTER) continue;
    const dHome = Math.hypot(m.x - home.x, m.y - home.y);
    if (dHome > 4) {
      const dx = home.x - m.x, dy = home.y - m.y, len = Math.hypot(dx, dy) || 1;
      m.x += (dx / len) * 90 * DT;
      m.y += (dy / len) * 90 * DT;
    }
    m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.25 * DT);
  }
}

// ---------------- 输入 ----------------
export function setInput(state, pid, input) {
  const p = state.players.find(x => x.id === pid);
  if (!p) return;
  if (state.mode === 'card' || state.mode === 'identity') return cardInput(state, p, input);

  // 非移动类指令（买装备 / 用道具），先处理掉
  if (input.type === 'buy') { buyUpgrade(state, p, input.id); return; }
  if (input.type === 'skillup') { buySkillUpgrade(state, p, input.id); return; }
  if (input.type === 'item' && input.item) { p.input.item = input.item; return; }
  const prev = p.input;
  const inc = Array.isArray(input.skills) ? input.skills.filter(i => typeof i === 'number' && i >= 0 && i < 4) : [];
  p.input = {
    mx: clamp(Number(input.mx) || 0, -1, 1),
    my: clamp(Number(input.my) || 0, -1, 1),
    atk: input.atk ? 1 : 0,
    heavy: input.heavy ? 1 : 0,
    recall: input.recall ? 1 : 0,
    // 追加：同一帧内多次按键不丢
    skills: [...(prev?.skills || []), ...inc].slice(0, 6),
    dashQueued: (prev?.dashQueued || 0) + (input.dash ? 1 : 0),
    item: typeof input.item === 'string' ? input.item : null,
  };
}

// ---------------- 主循环 ----------------
export function tick(state) {
  // 结束之后还要把队列里的事件放出来：结算（cardGameOver）是在 setInput 期间产生的，
  // 如果这里直接 return state.events，那一帧的队列就永远发不出去 → 客户端收不到结算演出
  if (state.phase === 'over') return flushEvents(state);
  state.events = [];
  state.t += DT;
  if (state.mode === 'card' || state.mode === 'identity') { cardTick(state); return flushEvents(state); }

  const w = state.world;
  for (const p of state.players) {
    // 死亡与复活
    if (p.dead) {
      if ((state.mode === 'arena' || state.mode === 'moba') && state.t >= p.respawnAt) respawn(state, p);
      continue;
    }
    if (p.cc && state.t >= p.ccUntil) p.cc = null;
    if (p.hitChain && state.t - (p.hitChainAt || 0) > 1.2) p.hitChain = 0;
    if (p.shield > 0 && state.t >= p.shieldUntil) p.shield = 0;

    // 泉水回血（靠近自家基地）
    if (state.mode === 'moba') {
      const own = state.structures.find(s => s.kind === 'core' && s.team === p.team && !s.dead);
      if (own && Math.hypot(p.x - own.x, p.y - own.y) < 220) {
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.05 * DT);
        p.energy = Math.min(p.maxEnergy, p.energy + p.maxEnergy * 0.05 * DT);
      }
      // 回城读条
      if (p.input.recall) {
        if (!p.recallAt) p.recallAt = state.t;
        const moving = p.input.mx || p.input.my;
        if (moving) p.recallAt = 0;
        else if (state.t - p.recallAt > 3.2) {
          p.recallAt = 0;
          const own2 = state.structures.find(s => s.kind === 'core' && s.team === p.team);
          p.x = (own2 ? own2.x : (p.team === 0 ? 260 : state.world.w - 260)) + (p.team === 0 ? 90 : -90);
          p.y = state.world.h / 2;
          p.hp = p.maxHp; p.energy = p.maxEnergy;
          p.invulnUntil = state.t + 1.2;
          pushFx(state, { type: 'spawn', x: p.x, y: p.y, owner: p.id });
          pushFx(state, { type: 'recall', x: p.x, y: p.y, owner: p.id });
        }
      } else p.recallAt = 0;
    }
    // 能量回复
    p.energy = Math.min(p.maxEnergy, p.energy + p.char.energyRegen * DT);
    // 被动回血
    if (p.char.regen > 0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * p.char.regen * DT);
    // 野怪掉落「磐石盾」：到本局结束的持续回血
    const dRegen = dropRegen(p);
    if (dRegen > 0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * dRegen * DT);
    // 打野团队增益：到期清除，回血类持续生效
    if (p.teamBuff && state.t >= p.teamBuff.until) p.teamBuff = null;
    if (p.teamBuff && p.teamBuff.kind === 'regen') {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * p.teamBuff.mul * DT);
    }

    // 道具冷却
    p.itemCd = Math.max(0, (p.itemCd || 0) - DT);
    if (p.input.item) {
      const slot = p.items.find(x => x.id === p.input.item);
      if (slot && slot.left > 0 && p.itemCd <= 0) {
        const def = ITEMS.find(x => x.id === slot.id);
        slot.left--;
        p.itemCd = def.cd;
        if (slot.id === 'pill') {
          p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
          pushFx(state, { type: 'heal', x: p.x, y: p.y, amount: Math.round(p.maxHp * 0.3), owner: p.id });
        } else if (slot.id === 'talisman') {
          addBuff(p, { spd: 1.6, duration: 3 });
          pushFx(state, { type: 'buff', x: p.x, y: p.y, owner: p.id, color: '#8fd3ff' });
        } else if (slot.id === 'ward') {
          p.shield = Math.max(p.shield, p.maxHp * 0.25);
          p.shieldUntil = state.t + 5;
          pushFx(state, { type: 'shield', x: p.x, y: p.y, owner: p.id });
        } else if (slot.id === 'drum') {
          addBuff(p, { atk: 1.35, duration: 5 });
          pushFx(state, { type: 'buff', x: p.x, y: p.y, owner: p.id, color: '#ff8a5c' });
        } else if (slot.id === 'ironwall') {
          p.dmgCut = 0.5;
          p.dmgCutUntil = state.t + 4;
          pushFx(state, { type: 'shield', x: p.x, y: p.y, owner: p.id });
        } else if (slot.id === 'smoke') {
          for (const e of enemies(state, p)) {
            if (e.dead) continue;
            if (dist(p, e) > 220) continue;
            e.stunUntil = Math.max(e.stunUntil, state.t + 1.2);
            pushFx(state, { type: 'stun', x: e.x, y: e.y, owner: e.id });
          }
          pushFx(state, { type: 'smoke', x: p.x, y: p.y, owner: p.id });
        }
        pushFx(state, { type: 'item', x: p.x, y: p.y, owner: p.id, item: slot.id });
      }
      p.input.item = null;
    }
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

    // 输入缓冲（格斗游戏式）：**被控期间也记录意图**，解控瞬间立刻出招。
    // 之前捕获写在 !stunned 里，导致按住普攻被控时按键全丢、解控后要重新按 —— 人和 AI 都吃亏。
    if (p.input.atk) { p.atkBuf = state.t; p.input.atk = 0; }
    if (p.input.heavy) { p.heavyBuf = state.t; p.input.heavy = 0; }
    if (p.input.dashQueued > 0) { p.dashBuf = state.t; p.input.dashQueued = 0; }

    if (!stunned) {
      const spd = p.char.spd * (p.buffs.spd?.mul || 1) * teamMul(p, 'spd') * dropMul(p, 'spd') * (p.cc === 'slow' ? 0.5 : 1);
      let mx = p.input.mx, my = p.input.my;
      const len = Math.hypot(mx, my);
      if (len > 0) { mx /= len; my /= len; }
      p.x += mx * spd * DT;
      p.y += my * spd * DT;
      if (mx !== 0) p.face = mx > 0 ? 1 : -1;

      // 轻攻击三连（有缓冲，冷却一好立刻补发）
      if (p.atkBuf && state.t - p.atkBuf < 0.35 && state.t - p.lastAtk > 0.17) {
        p.atkBuf = 0;
        lightAttack(state, p);
      }
      // 重攻击
      if (p.heavyBuf && state.t - p.heavyBuf < 0.4 && state.t - p.heavyCd > 0.62) {
        p.heavyBuf = 0;
        heavyAttack(state, p);
      }
      // 冲刺（通用闪避）
      if (p.dashBuf && state.t - p.dashBuf < 0.35 && state.t >= (p.cds.dash || 0)) {
        p.dashBuf = 0;
        p.cds.dash = state.t + 1.5;
        doDash(p, p.input.mx || p.face, p.input.my || 0, 240, 0.15);
        p.invulnUntil = state.t + 0.13;
        p.dodgeAt = state.t; p.dodgeUsed = false;   // 完美闪避判定用
        pushFx(state, { type: 'dash', x: p.x, y: p.y, owner: p.id });
      }
      // 技能（带缓冲：条件满足就补发）
      const actives = p.char.skills.filter(s => s.type !== 'passive');
      for (const idx of p.input.skills) {
        const sk = actives[idx];
        if (sk) useSkill(state, p, sk);
      }
      if (p.skillBuf) {
        const { idx, at } = p.skillBuf;
        if (state.t - at > 0.6) p.skillBuf = null;
        else {
          const sk = actives[idx];
          if (sk && (p.cds[sk.id] || 0) <= 0 && p.energy >= sk.energy) {
            p.skillBuf = null;
            useSkill(state, p, sk);
          }
        }
      }
    } else if (p.input.atk || p.input.heavy) {
      // 被控时按键无效
    }
    p.input.atk = 0; p.input.heavy = 0; p.input.skills = [];
    p.input.dashQueued = 0;
  }

  updateProjectiles(state);
  updateZones(state);
  if (state.mode === 'moba') updateMoba(state);
  if (state.mode === 'arena') updateObjective(state);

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
  return flushEvents(state);
}

function finish(state, winner) {
  state.phase = 'over'; state.winner = winner;
  pushFx(state, { type: 'over', winner });
}

function respawn(state, p) {
  p.dead = false; p.hp = p.maxHp; p.energy = p.char.maxEnergy * 0.5;
  p.shield = 0; p.cc = null; p.cds = {}; p.buffs = {};
  p.x = p.team === 0 ? (state.mode === 'moba' ? 260 : 220) : state.world.w - (state.mode === 'moba' ? 260 : 220);
  p.y = state.world.h / 2 + (state.rng() - 0.5) * 160;
  pushFx(state, { type: 'spawn', x: p.x, y: p.y, owner: p.id });
}

// ---------------- 战斗动作 ----------------
function buffMul(p, key) {
  const b = p && p.buffs && p.buffs[key];
  return b && b.mul ? b.mul : 1;
}

// 有效减伤率：防御增益乘在「还没被减免的伤害」上，而不是乘在减免比例上。
// 否则小防御角色开金刚不坏几乎没收益（def 5 → 仅多减 9%）；现在 def×1.5 ≈ 再减 33%。
// 上限夹到 0.75，避免防御叠满后接近无敌（外层还会再按 0.55 封顶）。
const DEF_CAP = 0.75;
function effectiveDef(unit, defBuff) {
  const base = Math.max(0, unit.char.def);
  if (!defBuff || defBuff <= 1) return base;
  return Math.min(DEF_CAP, 1 - (1 - Math.min(0.9, base)) / defBuff);
}

// ---- 影斗模式的连招奖励 ----
// 连招奖励 / 完美闪避只在这些模式生效，想扩到其它模式改这个集合就行（arena 已放开）
const MELEE_REWARD_MODES = { fight: true, arena: true };
const LIGHT_CHAIN_WINDOW = 1.0;      // 两次轻击间隔 1 秒内算同一连段
const LIGHT_HEAVY_BONUS = 0.35;      // 三连击内「轻-轻-重」：重击额外 +35% 伤害
const PERFECT_DODGE_WINDOW = 0.12;   // 挨打前 0.12 秒内闪避 = 完美闪避
const BULLET_TIME = 0.9;             // 完美闪避后的子弹时间持续秒数
// 完美闪避的内部冷却：2v2 里被两个人一起打时，0.12 秒窗口会连续触发，子弹时间会刷成"常驻"
// 这条 CD 让「子弹时间」最多每 1.2 秒一次；闪避冷却也只砍到剩 0.5 秒（不归零），
// 否则「完美闪避→冷却归零→马上再闪→再完美」会连成无限无敌帧
const PERFECT_DODGE_CD = 1.2;
const DASH_REFUND_LEFT = 0.5;

// 手机上没有鼠标瞄准，判定要宽松：范围加大、扇形接近半圆
const COMBO_STEPS = [
  { range: 150, arc: 2.6, mul: 0.85, knock: 90, stun: 0.10, cd: 0.20 },
  { range: 158, arc: 2.9, mul: 0.95, knock: 130, stun: 0.12, cd: 0.22 },
  { range: 172, arc: 3.2, mul: 1.45, knock: 330, stun: 0.26, cd: 0.36 },
];

function unitsInRange(state, p, range) {
  if (state.mode !== 'moba') return [];
  const team = p.team;
  return [
    ...state.minions.filter(m => !m.dead && m.team !== team),
    ...state.structures.filter(s => !s.dead && s.team !== team),
    ...neutralUnits(state),
  ].filter(u => Math.hypot(u.x - p.x, u.y - p.y) <= range + (u.r || 16));
}

function swingHits(state, p, { range, arc }, onHit) {
  let hit = false;
  // 自动吸附：攻击瞬间转向最近的敌人（手游常见做法，避免"贴脸打不到"）
  let nearest = null, nd = 1e9;
  for (const e of enemies(state, p)) {
    if (e.dead) continue;
    const d = dist(p, e);
    if (d < nd) { nd = d; nearest = e; }
  }
  if (nearest && nd <= range + 70) p.face = nearest.x >= p.x ? 1 : -1;

  for (const e of enemies(state, p)) {
    if (e.dead) continue;
    const d = dist(p, e);
    // 距离放宽：立牌有宽度，视觉贴身就算命中
    if (d > range + 70) continue;
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    const facing = p.face > 0 ? 0 : Math.PI;
    const diff = Math.abs(((ang - facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    // 扇形放宽；很近时忽略角度（贴脸必中）
    if (d > range * 0.6 && diff > arc * 0.8) continue;
    hit = true;
    onHit(e);
  }
  for (const u of unitsInRange(state, p, range)) {
    if (u.kind === 'monster') {
      // 野怪血量厚，普攻对它按 1.8 倍结算，单人也能在几秒内清掉一个营地
      damageUnit(state, p.team, p, u, p.char.atk * 1.8);
      hit = true;
    } else if (u.kind) {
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
  // 连段计数：间隔太久就重新从 1 开始（重击会清零）
  p.lightStreak = (inChain && state.t - (p.lastLightAt || -99) <= LIGHT_CHAIN_WINDOW) ? (p.lightStreak || 0) + 1 : 1;
  p.lastLightAt = state.t;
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
  p.lockUntil = state.t + 0.14;
  p.swingAnim = 0.3;
  pushFx(state, { type: 'swing', x: p.x, y: p.y, owner: p.id, face: p.face, step: 3, heavy: true });
  // 三连击内「轻-轻-重」：重击额外伤害 + 更长硬直，鼓励贴脸打节奏
  const chained = MELEE_REWARD_MODES[state.mode]
    && (p.lightStreak || 0) >= 2
    && state.t - (p.lastLightAt || -99) <= LIGHT_CHAIN_WINDOW;
  const mul = 2.1 * (chained ? 1 + LIGHT_HEAVY_BONUS : 1);
  if (chained) {
    pushFx(state, { type: 'comboBonus', owner: p.id, x: p.x, y: p.y, mul: +mul.toFixed(2), text: '轻轻重·破防' });
  }
  p.lightStreak = 0;
  const hit = swingHits(state, p, { range: 190, arc: 3.4 }, (e) => {
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    applyDamage(state, p, e, p.char.atk * mul, {
      type: chained ? 'heavyCombo' : 'heavy', knock: chained ? 620 : 520,
      stun: chained ? 0.55 : 0.42, dir: ang, guardBreak: true,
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
  if (!sk) return;
  const actives = p.char.skills.filter(s => s.type !== 'passive');
  const idx = actives.findIndex(s => s.id === sk.id);
  if ((p.cds[sk.id] || 0) > 0) {
    if (idx >= 0) p.skillBuf = { idx, at: state.t };
    pushFx(state, { type: 'skillBlocked', owner: p.id, reason: 'cd', skill: sk.id });
    return;
  }
  if (p.energy < sk.energy) {
    if (idx >= 0) p.skillBuf = { idx, at: state.t };
    pushFx(state, { type: 'skillBlocked', owner: p.id, reason: 'energy', skill: sk.id });
    return;
  }
  p.cds[sk.id] = skillCd(p, sk);
  p.energy -= sk.energy;
  p.lastCastAt = state.t;          // 3D 用：驱动 Spellcast 动画
  if (p.stat) p.stat.casts++;
  pushFx(state, { type: 'cast', x: p.x, y: p.y, owner: p.id, skill: sk.id, color: sk.color || '#fff' });

  const lv = skillLv(p, sk);
  const pw = skillPower(p, sk);                 // 已把技能等级加成算进去的倍率
  const aim = aimPoint(state, p, sk);
  switch (sk.kind) {
    case 'projectile': {
      const dx = aim.x - p.x, dy = aim.y - p.y, len = Math.hypot(dx, dy) || 1;
      state.projectiles.push({
        id: 'pr' + (state.prSeq = (state.prSeq || 0) + 1), x: p.x, y: p.y,
        vx: dx / len * sk.speed, vy: dy / len * sk.speed,
        r: sk.radius || 14, owner: p.id, team: p.team,
        power: pw, life: sk.range / sk.speed, color: sk.color || '#fff',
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
        for (let i = 0; i < hits; i++) applyDamage(state, p, e, p.char.atk * pw, { type: 'skill', skill: sk.id });
        if (sk.cc) applyCC(state, e, sk.cc);
      }
      damageMonsters(state, p, p.x, p.y, sk.range || 90, p.char.atk * pw * hits * 1.5);
      pushFx(state, { type: 'slash', x: p.x + p.face * 50, y: p.y, owner: p.id, color: sk.color || '#fff' });
      break;
    }
    case 'aoe': {
      if (sk.selfCenter) {
        for (const e of enemies(state, p)) if (!e.dead && dist(p, e) <= sk.radius) {
          applyDamage(state, p, e, p.char.atk * pw, { type: 'skill', skill: sk.id });
          if (sk.cc) applyCC(state, e, sk.cc);
        }
        damageMonsters(state, p, p.x, p.y, sk.radius, p.char.atk * pw * 1.5);
        if (sk.heal) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * sk.heal * (1 + SKILL_UPGRADE.healUp * lv));
        pushFx(state, { type: 'aoe', x: p.x, y: p.y, r: sk.radius, color: sk.color || '#fff', owner: p.id });
      } else {
        state.zones.push({
          x: aim.x, y: aim.y, r: sk.radius, owner: p.id, team: p.team,
          power: pw, cc: sk.cc || null, at: state.t + (sk.delay || 0),
          color: sk.color || '#fff', skill: sk.id, fired: false,
        });
        pushFx(state, { type: 'mark', x: aim.x, y: aim.y, r: sk.radius, color: sk.color || '#fff' });
      }
      break;
    }
    case 'dash': {
      const mx = aim.x - p.x, my = aim.y - p.y;
      doDash(p, mx, my, sk.distance || 220, 0.16);
      if (sk.invuln) { p.invulnUntil = state.t + sk.invuln; p.dodgeAt = state.t; p.dodgeUsed = false; }
      if (sk.power) {
        for (const e of enemies(state, p)) if (!e.dead && dist(p, e) <= (sk.radius || 90)) {
          applyDamage(state, p, e, p.char.atk * pw, { type: 'skill', skill: sk.id });
        }
        damageMonsters(state, p, p.x, p.y, sk.radius || 90, p.char.atk * pw * 1.5);
      }
      if (sk.buff) addBuff(p, sk.buff);
      break;
    }
    case 'heal': {
      const targets = [p, ...allies(state, p)].filter(t => !t.dead && dist(p, t) <= (sk.radius || 200));
      for (const t of targets) {
        const amt = t.maxHp * sk.heal * (1 + SKILL_UPGRADE.healUp * lv) * (t.char.healBonus || 1);
        t.hp = Math.min(t.maxHp, t.hp + amt);
        if (p.stat) p.stat.heals += amt;
        pushFx(state, { type: 'heal', x: t.x, y: t.y, amount: Math.round(amt), owner: t.id });
      }
      break;
    }
    case 'shield': {
      p.shield = Math.max(p.shield, sk.shield * (1 + SKILL_UPGRADE.shieldUp * lv));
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
        applyDamage(state, p, tgt, p.char.atk * pw, { type: 'skill', skill: sk.id });
        pushFx(state, { type: 'bolt', x: from.x, y: from.y, x2: tgt.x, y2: tgt.y, color: sk.color || '#ffe066' });
        from = tgt;
      }
      break;
    }
  }
}

function addBuff(p, buff) {
  if (!buff) return;
  for (const k of ['spd', 'def', 'atk']) {
    if (buff[k]) p.buffs[k] = { mul: buff[k], until: buff.duration };
  }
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
  if (tgt.dead) return 0;
  if (state.t < tgt.invulnUntil) {
    // 挨打前 0.12 秒内按的闪避 = 完美闪避 → 子弹时间
    if (MELEE_REWARD_MODES[state.mode] && !tgt.dodgeUsed && tgt.dodgeAt != null
      && state.t >= (tgt.perfectCd || 0)
      && state.t - tgt.dodgeAt <= PERFECT_DODGE_WINDOW) {
      perfectDodge(state, tgt, src);
    }
    return 0;
  }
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
  let dmg = raw * (crit ? src.char.critDmg : 1) * state.ramp * buffMul(src, 'atk') * teamMul(src, 'atk') * dropMul(src, 'atk');
  const defMul = effectiveDef(tgt, buffMul(tgt, 'def'));
  dmg *= (1 - Math.min(0.55, defMul));
  dmg *= teamMul(tgt, 'armor');                 // 打野「铁甲之赐」：全队受到的伤害降低
  dmg *= dropMul(tgt, 'armor');                 // 野怪掉落「玄铁甲」：受到的伤害降低
  dmg = Math.max(1, dmg);
  // 铁壁符：受到的伤害减半
  if (tgt.dmgCut && state.t < (tgt.dmgCutUntil || 0)) dmg *= (1 - tgt.dmgCut);
  let absorbed = 0;
  if (tgt.shield > 0) { absorbed = Math.min(tgt.shield, dmg); tgt.shield -= absorbed; dmg -= absorbed; }
  tgt.hp -= dmg;
  tgt.hurtT = state.t;
  if (src.stat) { src.stat.dealt += dmg; src.stat.hits++; }
  if (tgt.stat) tgt.stat.taken += dmg;
  if (src.combo > (src.stat?.maxCombo || 0)) src.stat.maxCombo = src.combo;
  if (src.char.lifesteal > 0 && dmg > 0) src.hp = Math.min(src.maxHp, src.hp + dmg * src.char.lifesteal);
  pushFx(state, {
    type: 'hit', x: tgt.x, y: tgt.y - 40, amount: Math.round(dmg),
    crit, target: tgt.id, owner: src.id, skill: meta.skill || null, absorbed: Math.round(absorbed),
  });
  tgt.recallAt = 0;
  if (tgt.hp <= 0) killPlayer(state, src, tgt);
  return dmg;
}

// 完美闪避的奖励：子弹时间——对手被拉慢、自己提速，闪避立刻转好并回能量
function perfectDodge(state, tgt, src) {
  tgt.dodgeUsed = true;
  tgt.perfectDodges = (tgt.perfectDodges || 0) + 1;
  tgt.perfectCd = state.t + PERFECT_DODGE_CD;
  state.bullet = { owner: tgt.id, at: state.t, until: state.t + BULLET_TIME };
  tgt.invulnUntil = Math.max(tgt.invulnUntil, state.t + 0.2);
  tgt.cds.dash = Math.min(tgt.cds.dash || 0, state.t + DASH_REFUND_LEFT);   // 只砍到剩 0.5 秒
  tgt.energy = Math.min(tgt.maxEnergy, tgt.energy + 14);
  addBuff(tgt, { spd: 1.4, duration: BULLET_TIME });
  if (src && src.cc !== undefined && !src.dead) {          // src 是玩家才有 cc 字段（野怪/塔不算）
    applyCC(state, src, { type: 'slow', duration: BULLET_TIME });
  }
  pushFx(state, { type: 'perfectDodge', owner: tgt.id, x: tgt.x, y: tgt.y,
    until: state.bullet.until, text: '完美闪避·子弹时间' });
}

const STREAK_NAME = ['', '', '双杀', '三杀', '四杀', '五杀', '超神'];

function killPlayer(state, src, tgt) {
  tgt.hp = 0; tgt.dead = true; tgt.deaths++;
  // 被杀：连杀中断
  tgt.streak = 0;
  if (src) {
    src.kills++;
    src.streak = (src.streak || 0) + 1;
    if (src.streak > (src.bestStreak || 0)) src.bestStreak = src.streak;
    // 金币：击杀给 120，连杀额外奖励
    if (state.mode === 'moba') {
      src.gold = (src.gold || 0) + 120 + Math.min(200, (src.streak - 1) * 40);
      if (tgt.gold) tgt.gold = Math.round(tgt.gold * 0.6);   // 被击杀掉一部分
    }
    // 连杀播报
    if (src.streak >= 2) {
      pushFx(state, { type: 'streak', owner: src.id, n: src.streak,
        text: STREAK_NAME[Math.min(src.streak, 6)], x: src.x, y: src.y });
      // 连杀回一点血，鼓励继续打
      src.hp = Math.min(src.maxHp, src.hp + src.maxHp * 0.12 * Math.min(3, src.streak - 1));
    }
  }
  if (tgt.streak >= 3 && src) {
    pushFx(state, { type: 'shutdown', owner: src.id, victim: tgt.id,
      text: '终结连杀', x: tgt.x, y: tgt.y });
    if (state.mode === 'moba') src.gold = (src.gold || 0) + 150;
  }
  pushFx(state, { type: 'death', x: tgt.x, y: tgt.y, owner: tgt.id, killer: src?.id });
  if (state.mode === 'arena' || state.mode === 'moba') {
    tgt.respawnAt = state.t + (state.mode === 'moba' ? 8 : 4);
    pushFx(state, { type: 'score', team: tgt.team, score: [...state.score] });
    if (state.mode === 'arena') state.score[tgt.team]++;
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
        ...state.structures.filter(s => !s.dead && s.team !== owner.team),
        ...neutralUnits(state)]) {
        if (Math.hypot(pr.x - u.x, pr.y - u.y) < pr.r + (u.r || 16)) {
          const mul = u.kind === 'monster' ? 1.5 : 0.7;
          damageUnit(state, owner.team, owner, u, owner.char.atk * pr.power * mul);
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
      if (owner) {
        for (const e of enemies(state, owner)) {
          if (!e.dead && dist(z, e) <= z.r + 20) {
            applyDamage(state, owner, e, owner.char.atk * z.power, { skill: z.skill });
            if (z.cc) applyCC(state, e, z.cc);
          }
        }
        damageMonsters(state, owner, z.x, z.y, z.r, owner.char.atk * z.power * 1.5);
      }
      pushFx(state, { type: 'aoe', x: z.x, y: z.y, r: z.r, color: z.color, owner: z.owner });
    }
  }
  state.zones = state.zones.filter(z => !z.fired);
}

function pushFx(state, ev) { state.events.push(ev); }

// 购买类指令在 setInput 里执行、发生在两次 tick 之间，那时产生的事件会被下一帧
// tick 开头的 `state.events = []` 清掉（客户端就看不到购买提示）。
// 所以这类事件先入队，等这一帧 tick 收尾时再并入事件流，随快照发出去。
function pushQueue(state, ev) {
  if (!state.queue) state.queue = [];
  state.queue.push(ev);
}
function flushEvents(state) {
  if (state.queue && state.queue.length) {
    for (const ev of state.queue) state.events.push(ev);
    state.queue = [];
  }
  return state.events;
}

// ---------------- 卡牌模式（战国杀 1v1）----------------
// 阶段：判定 → 摸牌 → 出牌 → 结束（弃牌）；牌名取战国典故
// 牌：伐/避/药/誓师酒、战国锦囊、战国装备；有距离、攻击范围、每回合「伐」次数
const CARD_DEFS = [
  // 基本牌
  { id: 'sha', name: '伐', type: 'basic', color: 'black', n: 14, range: 1, text: '出兵征伐：对距离内敌人造成 1 点伤害，可被【避】抵消' },
  { id: 'shan', name: '避', type: 'basic', color: 'red', n: 10, text: '避其锋芒：响应【伐】或【弩阵齐射】' },
  { id: 'tao', name: '药', type: 'basic', color: 'red', n: 7, text: '汤药疗伤：回复 1 点体力，濒死时可自救' },
  { id: 'jiu', name: '誓师酒', type: 'basic', color: 'black', n: 2, text: '壮行：本回合下一张【伐】伤害 +1' },
  // 锦囊
  { id: 'wuzhong', name: '毛遂自荐', type: 'trick', color: 'red', n: 5, text: '脱颖而出：摸 2 张牌' },
  { id: 'juedou', name: '叫阵', type: 'trick', color: 'black', n: 3, text: '阵前叫战：双方轮流出【伐】，先不出者受 1 点伤害' },
  { id: 'guohe', name: '断粮道', type: 'trick', color: 'black', n: 3, text: '长平断粮：弃掉对方一张牌' },
  { id: 'shunshou', name: '鸡鸣狗盗', type: 'trick', color: 'red', n: 2, text: '孟尝君门客：获得对方一张牌' },
  { id: 'nanman', name: '合纵攻秦', type: 'trick', color: 'black', n: 2, text: '六国合纵：对方需出【伐】，否则受 1 点伤害' },
  { id: 'wanjian', name: '弩阵齐射', type: 'trick', color: 'red', n: 2, text: '秦弩列阵：对方需出【避】，否则受 1 点伤害' },
  { id: 'taoyuan', name: '歃血为盟', type: 'trick', color: 'red', n: 2, text: '诸侯会盟：回复 1 点体力' },
  { id: 'lebu', name: '反间计', type: 'trick', color: 'red', n: 2, text: '纵横之术：置于对方阵前，判定为黑则其跳过出牌阶段' },
  { id: 'bingliang', name: '绝粮', type: 'trick', color: 'black', n: 2, text: '围城断粮：置于对方阵前，判定为黑则其跳过摸牌阶段' },
  { id: 'wanbi', name: '完璧归赵', type: 'trick', color: 'red', n: 2, text: '蔺相如：弃对方一张牌，自己摸一张' },
  { id: 'changping', name: '长平之围', type: 'trick', color: 'black', n: 2, text: '围而不攻：对方跳过下个出牌阶段' },
  { id: 'shandian', name: '火牛阵', type: 'trick', color: 'black', n: 2, text: '田单火牛：置于自己阵前，判定为黑则受 3 点伤害，否则转给对方' },
  // 装备
  { id: 'hezong', name: '远交近攻', type: 'trick', color: 'black', n: 2, text: '范雎之策：对方弃一张牌，你摸一张' },
  { id: 'lianheng', name: '连横破纵', type: 'trick', color: 'red', n: 2, text: '张仪之说：获得对方装备区一张牌' },
  { id: 'hufu', name: '胡服骑射', type: 'trick', color: 'red', n: 2, text: '赵武灵王：本回合【伐】不限次数' },
  { id: 'tuntian', name: '屯田', type: 'trick', color: 'red', n: 2, text: '耕战之策：摸 1 张并回复 1 点体力' },
  { id: 'jitun', name: '急行军', type: 'trick', color: 'black', n: 2, text: '本回合摸牌阶段已结束：立即摸 2 张，但失去 1 点体力' },
  { id: 'zongheng', name: '纵横捭阖', type: 'trick', color: 'black', n: 1, text: '苏秦张仪之术：把对方一张手牌变成你的' },
  { id: 'shuanggou', name: '越甲吞吴', type: 'trick', color: 'black', n: 1, text: '勾践卧薪：对方每有一件装备，就受 1 点伤害' },
  { id: 'shenniu', name: '神牛阵', type: 'trick', color: 'red', n: 1, text: '齐之技击：造成 2 点伤害，无法用【避】抵消' },
  { id: 'ganjiang', name: '干将莫邪', type: 'equip', slot: 'weapon', range: 3, color: 'black', n: 1, text: '攻击范围 3，命中后对方弃 1 张牌' },
  { id: 'yuanyang', name: '鸳鸯阵', type: 'equip', slot: 'armor', color: 'red', n: 1, text: '每次受到伤害减 1（每回合最多 2 次）' },
  { id: 'baili', name: '百里马', type: 'equip', slot: 'horse', color: 'red', n: 1, text: '你算别人的距离 -2' },
  { id: 'jueying', name: '绝影', type: 'equip', slot: 'horse', color: 'black', n: 1, text: '别人算你的距离 +2' },
  { id: 'crossbow', name: '秦弩', type: 'equip', slot: 'weapon', range: 1, color: 'black', n: 1, text: '攻击范围 1，本回合【伐】不限次数' },
  { id: 'qinggang', name: '越王剑', type: 'equip', slot: 'weapon', range: 2, color: 'black', n: 1, text: '攻击范围 2，无视对方护甲' },
  { id: 'bagua', name: '鱼鳞阵', type: 'equip', slot: 'armor', color: 'black', n: 2, text: '需要出【避】时判定，红色视为打出【避】' },
  { id: 'renwang', name: '犀甲', type: 'equip', slot: 'armor', color: 'black', n: 1, text: '黑色的【伐】对你无效' },
  { id: 'dilu', name: '驷马', type: 'equip', slot: 'horse', color: 'black', n: 1, text: '千乘之国：别人算你的距离 +1' },
  { id: 'chitu', name: '追风', type: 'equip', slot: 'horse', color: 'red', n: 1, text: '快马轻骑：你算别人的距离 -1' },
  // ---------- 扩展包：13 张新牌面（机制互不重复，全部用战国典故命名）---------
  { id: 'zhizi', name: '质子之约', type: 'trick', color: 'red', n: 2, text: '各取对方一张手牌互换（长安君质于齐）' },
  { id: 'maling', name: '马陵伏兵', type: 'trick', color: 'black', n: 2, dmg: 2, text: '置于对方阵前：其回合开始时先受 2 点伤害（不可避、非判定）' },
  { id: 'bianfa', name: '商鞅变法', type: 'trick', color: 'black', n: 2, text: '本回合你的攻击范围 +2（距离规则随你变）' },
  { id: 'menghui', name: '渑池之会', type: 'trick', color: 'red', n: 2, text: '你得 1 张、对方得 2 张（换先手的博弈牌）' },
  { id: 'hezongm', name: '合纵之盟', type: 'trick', color: 'red', n: 2, text: '若对方手牌比你多，你摸牌追平（最多 3 张）' },
  { id: 'lianhz', name: '连横之约', type: 'trick', color: 'black', n: 2, text: '双方各弃一张手牌（对方先弃）' },
  { id: 'changcheng', name: '长城壁垒', type: 'trick', color: 'black', n: 1, text: '获得 2 点护甲' },
  { id: 'tuibis', name: '退避三舍', type: 'trick', color: 'red', n: 2, text: '本回合你免疫一次（来自对方的）伤害' },
  { id: 'jungong', name: '军功爵制', type: 'trick', color: 'black', n: 2, text: '本回合你每次造成的伤害 +1' },
  { id: 'huanbing', name: '缓兵之计', type: 'trick', color: 'red', n: 2, text: '弃掉对方判定区一张牌；成功则你摸 1 张' },
  { id: 'xiayu', name: '狭路相逢', type: 'trick', color: 'black', n: 2, text: '手牌少的一方受 1 点伤害（赵奢：狭路相逢勇者胜）' },
  { id: 'weiwuzu', name: '魏武卒', type: 'equip', slot: 'armor', color: 'black', n: 1, text: '每回合第一次受到的伤害 -2（吴起练魏武卒）' },
  { id: 'chidao', name: '驰道', type: 'equip', slot: 'horse', color: 'red', n: 1, text: '双方之间的距离 -1（秦驰道，双向）' },
];

// ---------------- 多人身份局（战国杀·合纵局）----------------
// 4 种身份，全部战国典故命名：君王 / 相邦 / 叛军 / 纵横家（0~1 个）
export const IDENTITY_ROLES = {
  lord:       { name: '君王',   public: true,  desc: '身份明置、体力上限 +1；杀光所有叛军与纵横家' },
  chancellor: { name: '相邦',   public: false, desc: '身份隐藏；保君王，帮他杀光叛军与纵横家' },
  rebel:      { name: '叛军',   public: false, desc: '身份隐藏；杀死君王' },
  schemer:    { name: '纵横家', public: false, desc: '身份隐藏；先让其他人死，最后与君王单挑并杀死他' },
};
// 人数配置（座位随机分配这些身份）
// 人数配置（座位随机分配这些身份）。**相邦数量跟着叛军走**：
// 原表 4~5 人是 1 相邦 vs 1~2 叛军 → 君王方 98%/70%（太稳），6 人是 1 相邦 vs 3 叛军 → 君王方 0%（太崩）。
// 240 局实测后按"相邦 ≈ 叛军"重排，让各人数的胜率都落在合理区间（数据见 test/identity.mjs 输出）。
export const IDENTITY_SETUPS = {
  3: ['lord', 'rebel', 'schemer'],                                                  // 君王 1 / 叛军 1
  4: ['lord', 'rebel', 'rebel', 'schemer'],                                         // 君王 1 / 叛军 2
  5: ['lord', 'chancellor', 'rebel', 'rebel', 'schemer'],                           // 相邦 1 / 叛军 2
  6: ['lord', 'chancellor', 'chancellor', 'rebel', 'rebel', 'schemer'],             // 相邦 2 / 叛军 2
  7: ['lord', 'chancellor', 'chancellor', 'rebel', 'rebel', 'rebel', 'schemer'],    // 相邦 2 / 叛军 3
  8: ['lord', 'chancellor', 'chancellor', 'chancellor', 'rebel', 'rebel', 'rebel', 'schemer'],  // 相邦 3 / 叛军 3
};
export const IDENTITY_MIN = 3;
export const IDENTITY_MAX = 8;
export const isIdentity = (state) => state.mode === 'identity';

// 存活玩家的座位环（距离计算用；死了就被跳过）
function identitySeatRing(state) {
  return state.players.filter(p => p.alive !== false).map(p => p.seat).sort((a, b) => a - b);
}
const IDENTITY_ROLE_NAME = (role) => (IDENTITY_ROLES[role] || {}).name || role;
const identityRoleOf = (state, role) => state.players.find(p => p.role === role) || null;

// 身份局目标选择：只接受指令里显式给的 target（避免误伤队友）
function identityTargetFor(state, p, card, input) {
  const want = input?.target;
  if (want === undefined || want === null) return null;   // 必须显式指定，绝不自动挑（否则容易误伤队友）
  const t = state.players.find(x => x.id === want);
  if (!t || t.id === p.id || t.alive === false) return null;
  return t;
}
// 从 p 出发、按下标环找最近的一个"允许攻击"的玩家（range 内优先）
function identityNearest(state, p, filter) {
  const ring = identitySeatRing(state);
  let best = null, bd = 1e9;
  for (const o of state.players) {
    if (o.id === p.id || o.alive === false) continue;
    if (filter && !filter(o)) continue;
    const d = cardDistance(state, p, o);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
// 座位顺序里的下一个存活玩家（火牛阵转移等用）
function identityNextAlive(state, p) {
  const n = state.players.length;
  for (let k = 1; k <= n; k++) {
    const q = state.players[(p.seat + k) % n];
    if (q && q.alive !== false && q.id !== p.id) return q;
  }
  return null;
}

function initIdentity(state, rng) {
  const n = Math.max(IDENTITY_MIN, Math.min(IDENTITY_MAX, state.players.length));
  const roles = shuffleArr((IDENTITY_SETUPS[n] || IDENTITY_SETUPS[IDENTITY_MIN]).slice(), rng ?? state.rng);
  state.card = {
    deck: buildDeck(rng ?? state.rng),
    discard: [],
    turn: 0,
    round: 1,
    phase: 'play',
    pending: null,
    log: [],
    winner: null,
    winnerRole: null,
    identity: true,
    shaUsed: 0,
    jiuBuff: false,
    stats: { cardPlays: 0, damage: 0, judges: 0, draws: 0, turns: 0, skillUses: 0, items: 0, traps: 0, trapHits: 0, kills: 0 },
    cardCounts: {},
    lastKill: null,
  };
  state.players.forEach((p, i) => {
    p.stat = { dealt: 0, taken: 0, casts: 0, heals: 0, hits: 0 };
    p.cardItems = { pill: 1, ward: 1 };
    p.lock = {};
    for (const sk of p.char.skills.filter(s => s.type === 'passive')) {
      for (const k of Object.keys(sk.passive || {})) p.lock[k] = (p.lock[k] || 0) + sk.passive[k];
    }
    p.role = roles[i] || 'rebel';
    p.seat = i;
    p.alive = true;
    p.roleRevealed = p.role === 'lord';                 // 君王身份明置
    // 身份局体力：基础沿用 1v1 的 10~14；君王按 lead 规格 +1，人多时再 +1（6~8 人局叛军集火太猛，实测君王方胜率会掉到 0~5%）
    const lordBonus = 1 + Math.max(0, Math.floor((n - 4) / 3));      // 4人+1、7~8人+2
    const guardBonus = n >= 6 ? 1 : 0;                                // 6~8 人局叛军 3~4 个，相邦也 +1 才扛得住
    p.maxHp = Math.max(10, Math.min(14, Math.round((p.char.maxHp || 1000) / 91)))
      + (p.role === 'lord' ? lordBonus : 0) + (p.role === 'chancellor' ? guardBonus : 0);
    p.hp = p.maxHp;
    p.hand = [];
    p.equip = { weapon: null, armor: null, horse: null };
    p.judge = [];
    p.skipPlay = false;
    p.skipDraw = false;
    p.dead = false;
    p.team = i;
    p.skillLv = {};
    p.traps = [];
    p.turnsStarted = 0;
    p.firstTurnBonus = false;
    p.rangeBonus = 0; p.dmgBonus = 0; p.guardNext = 0; p.heavyGuard = 0;
    p.skills = [];
    for (const sk of p.char.skills.filter(s => s.type !== 'passive')) p.skills.push({ ...sk, kind: 'skill' });
    for (let k = 0; k < 4; k++) cardDraw(state, p, 1);
  });
  // 只发"发牌完毕"的信号与人数；各自的身份从自己的快照里读（避免把隐藏身份广播出去）
  pushQueue(state, { type: 'roleDeal', seats: n, roles: IDENTITY_SETUPS[n].length });
  beginTurn(state, state.players[0]);
}

// 身份局胜负判定：君王+相邦 / 叛军 / 纵横家 三线
function identityCheckWin(state) {
  const c = state.card;
  if (!c || c.phase === 'over') return false;
  const lord = identityRoleOf(state, 'lord');
  const rebelsAlive = state.players.some(p => p.role === 'rebel' && p.alive !== false);
  const schemerAlive = state.players.some(p => p.role === 'schemer' && p.alive !== false);
  const lordAlive = !!lord && lord.alive !== false;
  let winnerRole = null;
  if (!lordAlive) {
    if (schemerAlive) {
      // 君王已死但纵横家还活着：游戏继续（纵横家 vs 剩下的相邦）；只剩纵横家时他才赢
      const others = state.players.filter(p => p.alive !== false && p.role !== 'schemer');
      if (!others.length) winnerRole = 'schemer';
    } else winnerRole = 'rebel';
  } else if (!rebelsAlive && !schemerAlive) winnerRole = 'lord';
  if (!winnerRole) return false;
  c.winnerRole = winnerRole;
  c.winner = winnerRole === 'lord' ? (lord ? lord.id : null)
    : winnerRole === 'rebel' ? (state.players.find(p => p.role === 'rebel' && p.alive !== false)?.id
      || state.players.find(p => p.role === 'rebel')?.id || null)
      : (state.players.find(p => p.role === 'schemer')?.id || null);
  c.phase = 'over';
  state.phase = 'over';
  state.winner = winnerRole;
  const winP = state.players.find(p => p.id === c.winner) || null;
  pushQueue(state, {
    type: 'gameOver', winner: winnerRole,
    winnerPlayer: c.winner, winnerName: winP ? winP.name : null,
    rounds: c.round, alive: state.players.filter(p => p.alive !== false).length,
    roles: state.players.map(p => ({ id: p.id, role: p.role, alive: p.alive !== false, kills: p.kills || 0 })),
    stats: { ...(c.stats || {}) },
  });
  return true;
}

// 击杀奖惩（按 lead 的规则）：杀叛军→摸 3；君王/相邦杀相邦→弃光自己的牌；纵横家杀人→无奖惩
function identityKillReward(state, killer, victim) {
  const c = state.card;
  if (!killer || killer.role === 'schemer') {
    pushQueue(state, { type: 'killReward', player: killer ? killer.id : null, victim: victim.id, kind: 'none' });
    return;
  }
  if (victim.role === 'rebel') {
    cardDraw(state, killer, 3);
    pushQueue(state, { type: 'killReward', player: killer.id, victim: victim.id, kind: 'rebel', draw: 3 });
    cardLog(c, `${killer.name} 讨平叛军【${victim.name}】，摸 3 张牌`);
  } else if (victim.role === 'chancellor' && (killer.role === 'lord' || killer.role === 'chancellor')) {
    const n = killer.hand.length + Object.values(killer.equip).filter(Boolean).length;
    for (const card of killer.hand.splice(0)) c.discard.push(card);
    for (const slot of Object.keys(killer.equip)) { if (killer.equip[slot]) { c.discard.push(killer.equip[slot]); killer.equip[slot] = null; } }
    pushQueue(state, { type: 'killReward', player: killer.id, victim: victim.id, kind: 'punish', discarded: n });
    cardLog(c, `${killer.name} 误杀相邦【${victim.name}】，弃掉所有牌（${n} 张）`);
  } else {
    pushQueue(state, { type: 'killReward', player: killer.id, victim: victim.id, kind: 'none' });
  }
}

// 卡牌模式的技能成长：按回合数自动升级（第 3/6/9 回合各升 1 级，上限 3 级）。
// 字段与 moba 完全同名同结构（skillLv / skillCd / skillMul），客户端一套 UI 通吃两种模式。
// 卡牌里没有"秒"这个概念，所以两个字段在卡牌里的含义是：
//   skillCd  = 本回合该技能还能用几次（0 = 本回合已用完）
//   skillMul = 效果倍率（每级 +0.5 → 1.0 / 1.5 / 2.0 / 2.5）
//   "冷却降低" 在卡牌里体现为「每回合可用次数」提升：lv2 可 2 次、lv3 可 3 次
export const CARD_SKILL_GROWTH = { atRounds: [3, 6, 9], max: 3, mulPerLv: 0.5 };

function cardSkillLv(p, sk) {
  return Math.min(CARD_SKILL_GROWTH.max, (p.skillLv && p.skillLv[sk.id]) || 0);
}
function cardSkillMaxUses(lv) {
  return lv >= 2 ? 2 : 1;     // 满级也只到 2（等级只提升效果，不再提高可用次数）
}
// 每回合「全局」技能次数上限：按该玩家当前最高技能等级算（1 或 2）
function cardSkillGlobalCap(p) {
  let maxLv = 0;
  for (const sk of (p.skills || [])) maxLv = Math.max(maxLv, cardSkillLv(p, sk));
  return maxLv >= 2 ? 2 : 1;
}
function cardSkillMul(lv) {
  return 1 + CARD_SKILL_GROWTH.mulPerLv * lv;
}
// 卡牌快照用：按技能 id 给出「本回合剩余可用次数 / 效果倍率」
function cardSkillSheet(p, c, which) {
  const out = {};
  for (const sk of (p.skills || [])) {
    const lv = cardSkillLv(p, sk);
    if (which === 'cd') {
      const used = ((c.skillsUsed || {})[p.id] || []).filter(id => id === sk.id).length;
      const usedTotal = (((c.skillsUsed || {})[p.id]) || []).length;          // 本回合已用的技能总次数
      out[sk.id] = Math.max(0, Math.min(cardSkillMaxUses(lv) - used, cardSkillGlobalCap(p) - usedTotal));
    } else {
      out[sk.id] = +cardSkillMul(lv).toFixed(2);
    }
  }
  return out;
}
// 回合开始时按回合数补级，并广播 skillUp（客户端复用 moba 的音效/飘字）
function growCardSkills(state, p) {
  const c = state.card;
  const targetLv = Math.min(CARD_SKILL_GROWTH.max, CARD_SKILL_GROWTH.atRounds.filter(r => c.round >= r).length);
  if (!p.skillLv) p.skillLv = {};
  for (const sk of (p.skills || [])) {
    const lv = cardSkillLv(p, sk);
    if (targetLv <= lv) continue;
    p.skillLv[sk.id] = targetLv;
    // 升级发生在 beginTurn（由 setInput 触发、在两次 tick 之间），直接 push 会被下一帧 tick 清掉，
    // 所以走 pushQueue：这一帧 tick 收尾时并入事件流，随快照发到客户端
    pushQueue(state, { type: 'skillUp', owner: p.id, id: sk.id, lv: targetLv, name: sk.name, mode: 'card', round: c.round });
  }
}

// 需要指定目标的牌（判定/伤害/拿牌类锦囊 + 【伐】）。1v1 时目标恒定是唯一的对手；
// 身份局由指令里的 target 指定。自用牌（摸牌/回血/装备/自我强化）不需要目标。
const CARD_NEEDS_TARGET = {
  sha: 1, guohe: 1, shunshou: 1, juedou: 1, nanman: 1, wanjian: 1, lebu: 1, bingliang: 1,
  changping: 1, wanbi: 1, hezong: 1, lianheng: 1, zongheng: 1, shuanggou: 1, shenniu: 1,
  zhizi: 1, maling: 1, xiayu: 1, huanbing: 1, lianhz: 1, menghui: 1, hezongm: 1,
};

function shuffleArr(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function buildDeck(rng) {
  const deck = [];
  for (const def of CARD_DEFS) {
    for (let i = 0; i < def.n; i++) {
      deck.push({
        uid: def.id + '_' + i,
        id: def.id, name: def.name, type: def.type, color: def.color,
        slot: def.slot, range: def.range || 1, text: def.text, dmg: def.dmg,
      });
    }
  }
  return shuffleArr(deck, rng);
}

function initCard(state, rng) {
  state.card = {
    deck: buildDeck(rng),
    discard: [],
    turn: 0,
    round: 1,
    phase: 'play',
    pending: null,
    log: [],
    winner: null,
    shaUsed: 0,
    jiuBuff: false,
    // 本局统计：给结算演出（cardGameOver）用
    stats: { cardPlays: 0, damage: 0, judges: 0, draws: 0, turns: 0, skillUses: 0, items: 0, traps: 0, trapHits: 0 },
    cardCounts: {},        // {玩家id: {牌id: 打出次数}} → 用来评 mvpCard
  };
  state.players.forEach((p, i) => {
    p.stat = { dealt: 0, taken: 0, casts: 0, heals: 0, hits: 0 };
    p.cardItems = { pill: 1, ward: 1 };
    p.lock = {};                                  // 锁定技开关
    for (const sk of p.char.skills.filter(s => s.type === 'passive')) {
      for (const k of Object.keys(sk.passive || {})) p.lock[k] = (p.lock[k] || 0) + sk.passive[k];
    }
    // 起手体力：原来 3~10（一局只有 3 回合）→ 现在 10~14。
    // 除数 91 是按 18 武将的 char.maxHp（910~1508）实测挑的：五个档位 10/11/12/13/14 都能用上，
    // 只有最肉的两位会被 14 封顶，既保留角色差异、又保证谁都撑得过 5 回合，不会开局被秒。
    p.maxHp = Math.max(10, Math.min(14, Math.round((p.char.maxHp || 1000) / 91)));
    p.hp = p.maxHp;
    p.hand = [];
    p.equip = { weapon: null, armor: null, horse: null };
    p.judge = [];
    p.skipPlay = false;
    p.skipDraw = false;
    p.dead = false;
    p.team = i;
    p.skillLv = {};                               // 技能成长等级（0~3）
    p.traps = [];                                 // 伏兵：对方回合开始时结算
    p.turnsStarted = 0;                           // 自己已经过了几个回合（后手补偿用）
    p.firstTurnBonus = false;
    p.rangeBonus = 0; p.dmgBonus = 0; p.guardNext = 0; p.heavyGuard = 0;   // 回合内临时状态
    p.skills = [];
    for (const sk of p.char.skills.filter(s => s.type !== 'passive')) p.skills.push({ ...sk, kind: 'skill' });
    // 后手补偿：第二个玩家（i=1）起手多摸 1 张
    for (let k = 0; k < (i === 1 ? 5 : 4); k++) cardDraw(state, p, 1);
  });
  beginTurn(state, state.players[0]);
}

// 统一的"打出一张牌"入口：发 cardPlay 事件 + 记本局统计 + 记该玩家的出牌计数（结算演出要用）
function cardPlayed(state, p, card) {
  const c = state.card;
  if (c.stats) c.stats.cardPlays = (c.stats.cardPlays || 0) + 1;
  if (c.cardCounts) {
    c.cardCounts[p.id] = c.cardCounts[p.id] || {};
    c.cardCounts[p.id][card.id] = (c.cardCounts[p.id][card.id] || 0) + 1;
  }
  p.stat.plays = (p.stat.plays || 0) + 1;
  pushQueue(state, { type: 'cardPlay', by: p.id, card: { id: card.id, name: card.name, type: card.type, color: card.color } });
}

function cardDraw(state, p, n = 1) {
  const c = state.card;
  for (let i = 0; i < n; i++) {
    if (!c.deck.length) { c.deck = shuffleArr(c.discard, state.rng); c.discard = []; }
    if (!c.deck.length) return;
    if (p.hand.length >= 12) { c.discard.push(c.deck.pop()); continue; }
    p.hand.push(c.deck.pop());
    if (c.stats) c.stats.draws = (c.stats.draws || 0) + 1;
    pushQueue(state, { type: 'cardDraw', by: p.id });
  }
}

const cardLog = (c, text) => { c.log.push(text); if (c.log.length > 40) c.log.shift(); c.logDirty = true; };

function cardDistance(state, from, to) {
  let d = 1;
  if (state.mode === 'identity') {
    // 环形座位：相邻为 1，绕另一边取较小值；只用存活玩家成环（死了就被跳过）
    const seat = identitySeatRing(state);
    const i = seat.indexOf(from.seat), j = seat.indexOf(to.seat);
    if (i >= 0 && j >= 0) d = seat.length <= 2 ? 1 : Math.min(Math.abs(i - j), seat.length - Math.abs(i - j));
  }
  const toh = to.equip.horse, froh = from.equip.horse;
  if (toh && toh.id === 'dilu') d += 1;
  if (toh && toh.id === 'jueying') d += 1;
  if (froh && froh.id === 'chitu') d -= 1;
  if (froh && froh.id === 'baili') d -= 1;
  if (toh && toh.id === 'chidao') d -= 1;      // 驰道：双向拉近
  if (froh && froh.id === 'chidao') d -= 1;
  return Math.max(1, d);
}
function attackRange(p) {
  return Math.max(1, p.equip.weapon?.range || 1) + (p.rangeBonus || 0);
}

function beginTurn(state, p) {
  const c = state.card;
  c.phase = 'judge';
  c.pending = null;
  c.shaUsed = 0;
  c.jiuBuff = false;
  c.unlimitedSha = false;
  p.armorGuard = 0;
  p.heavyGuard = 0;      // 魏武卒：每回合首次受伤 -2 的重置
  c.active = p.id;
  if (c.stats) c.stats.turns = (c.stats.turns || 0) + 1;   // 本局回合数（两个分支都要算）
  p.rangeBonus = 0; p.dmgBonus = 0; p.guardNext = 0;       // 上回合的临时效果不延续（先清，再挂后手补偿）
  p.turnsStarted = (p.turnsStarted || 0) + 1;
  // 后手补偿：第二个玩家的第一个自己的回合，攻击范围 +1（只那一个回合，让他能更早够到人）
  if (state.mode === 'card' && state.players.indexOf(p) === 1 && p.turnsStarted === 1 && !p.firstTurnBonus) {
    p.firstTurnBonus = true;
    p.rangeBonus = 1;
    pushQueue(state, { type: 'firstTurnBonus', player: p.id, range: 1 });
  }
  // 身份局保底：回合拖到很久还没打完，就开始"粮尽"掉血（不可避），保证一定能收敛
  if (isIdentity(state) && c.round >= 18) {
    cardLog(c, `${p.name} 粮尽，损失 1 点体力`);
    damageCard(state, p, 1, null);
    if (c.phase === 'over') return;
  }
  growCardSkills(state, p);          // 技能随回合数成长（第 3/6/9 回合）
  cardLog(c, `${p.name} 的回合`);
  resolveTraps(state, p);            // 伏兵先结算
  if (state.card.phase === 'over') return;
  judgePhase(state, p);
  if (state.card.phase === 'over') return;
  if (p.skipPlay) {
    cardLog(c, `${p.name} 被围，跳过出牌阶段`);
    p.skipPlay = false;
    c.phase = 'play';
    c.skillsUsed = c.skillsUsed || {};
    c.skillsUsed[p.id] = [];
    p.guardUsed = false;
    pushQueue(state, { type: 'turn', player: p.id });
    return;
  }
  if (!p.skipDraw) cardDraw(state, p, 2 + (p.lock?.swiftcard ? 1 : 0));
  p.skipDraw = false;
  if (p.lock?.regen && p.hp < p.maxHp) { p.hp += 1; cardLog(c, `${p.name} 回春：回复 1 点体力`); }
  c.phase = 'play';
  c.failCount = 0;
  c.skillsUsed = c.skillsUsed || {};
  c.skillsUsed[p.id] = [];
  p.guardUsed = false;
  pushQueue(state, { type: 'turn', player: p.id });
}

// 伏兵（马陵伏兵）：置于对方阵前，对方回合开始先结算（不可避、不触发判定）
function resolveTraps(state, p) {
  const c = state.card;
  if (!p.traps || !p.traps.length) return;
  for (const card of [...p.traps]) {
    p.traps.splice(p.traps.indexOf(card), 1);
    c.discard.push(card);
    const dmg = card.dmg || 2;
    cardLog(c, `${p.name} 中了【${card.name}】，受 ${dmg} 点伤害`);
    if (p.stat) p.stat.trapsHit = (p.stat.trapsHit || 0) + 1;
    if (c.stats) c.stats.trapHits = (c.stats.trapHits || 0) + 1;
    damageCard(state, p, dmg, null);
    if (c.phase === 'over') return;
  }
}

function judgePhase(state, p) {
  const c = state.card;
  for (const card of [...p.judge]) {
    p.judge.splice(p.judge.indexOf(card), 1);
    c.discard.push(card);
    const judged = judgeDraw(state, p);
    if (c.stats) c.stats.judges = (c.stats.judges || 0) + 1;
    if (card.id === 'lebu') {
      const fail = judged.color === 'black';
      pushQueue(state, { type: 'judge', player: p.id, card: { id: judged.id, name: judged.name, color: judged.color }, effect: '反间计', fail });
      if (fail) { p.skipPlay = true; cardLog(c, `${p.name} 反间计生效，跳过出牌`); }
      else cardLog(c, `${p.name} 反间计判定通过`);
    } else if (card.id === 'bingliang') {
      const fail = judged.color === 'black';
      pushQueue(state, { type: 'judge', player: p.id, card: { id: judged.id, name: judged.name, color: judged.color }, effect: '绝粮', fail });
      if (fail) { p.skipDraw = true; cardLog(c, `${p.name} 绝粮生效，跳过摸牌`); }
      else cardLog(c, `${p.name} 绝粮判定通过`);
    } else if (card.id === 'shandian') {
      const fail = judged.color === 'black';
      pushQueue(state, { type: 'judge', player: p.id, card: { id: judged.id, name: judged.name, color: judged.color }, effect: '火牛阵', fail });
      if (fail) {
        cardLog(c, `${p.name} 火牛阵命中，受 3 点伤害`);
        damageCard(state, p, 3, null);
      } else {
        const foe = state.mode === 'identity' ? identityNextAlive(state, p) : state.players.find(x => x.id !== p.id);
        if (foe) { foe.judge.push(card); cardLog(c, `火牛阵传给 ${foe.name}`); }
      }
    }
  }
}

function judgeDraw(state, p) {
  const c = state.card;
  if (!c.deck.length) { c.deck = shuffleArr(c.discard, state.rng); c.discard = []; }
  const card = c.deck.pop() || { id: 'sha', color: 'black', name: '杀' };
  c.discard.push(card);
  return card;
}

function damageCard(state, target, amount, src) {
  const c = state.card;
  // 退避三舍：本回合免疫一次「来自对方」的伤害（自己造成的自伤不受影响）
  if (target.guardNext && src && src !== target) {
    target.guardNext = 0;
    cardLog(c, `${target.name} 退避三舍：免掉了这次伤害`);
    pushQueue(state, { type: 'guard', player: target.id, card: 'tuibis' });
    return;
  }
  // 魏武卒：每回合第一次受到的伤害 -2
  if (target.equip?.armor?.id === 'weiwuzu' && !target.heavyGuard) {
    target.heavyGuard = 1;
    amount = Math.max(0, amount - 2);
    cardLog(c, `${target.name} 魏武卒：本次伤害 -2`);
    if (amount === 0) return;
  }
  if (target.lock?.guard && !target.guardUsed) {
    target.guardUsed = true;
    amount = Math.max(0, amount - 1);
    cardLog(c, `${target.name} 铁卫：本次伤害 -1`);
    if (amount === 0) return;
  }
  if (target.equip?.armor?.id === 'yuanyang' && (target.armorGuard || 0) < 2) {
    target.armorGuard = (target.armorGuard || 0) + 1;
    amount = Math.max(0, amount - 1);
    cardLog(c, `${target.name} 鸳鸯阵：本次伤害 -1`);
    if (amount === 0) return;
  }
  if (target.armorTemp > 0) {
    target.armorTemp -= 1;
    cardLog(c, `${target.name} 的护甲挡下 1 点伤害`);
    return;
  }
  target.hp -= amount;
  if (c.stats) c.stats.damage = (c.stats.damage || 0) + amount;
  if (src?.stat) { src.stat.dealt += amount; src.stat.hits++; }
  if (target.stat) target.stat.taken += amount;
  pushQueue(state, { type: 'hit', x: 0, y: 0, amount, target: target.id, owner: src?.id, crit: amount >= 2 });
  if (target.hp <= 0) dying(state, target, src);
}

function dying(state, p, src) {
  const c = state.card;
  const tao = p.hand.findIndex(x => x.id === 'tao');
  if (tao >= 0) {
    const card = p.hand.splice(tao, 1)[0];
    c.discard.push(card);
    p.hp += 1;
    cardLog(c, `${p.name} 使用【药】自救`);
    return;
  }
  p.hp = 0;
  p.dead = true;
  if (isIdentity(state)) {
    p.alive = false;
    p.roleRevealed = true;
    // 死亡弃牌（身份局惯例）：手牌/装备/判定区/伏兵区全部进弃牌堆，避免死者被针对
    for (const card of p.hand.splice(0)) c.discard.push(card);
    for (const slot of Object.keys(p.equip)) { if (p.equip[slot]) { c.discard.push(p.equip[slot]); p.equip[slot] = null; } }
    for (const card of p.judge.splice(0)) c.discard.push(card);
    for (const card of p.traps.splice(0)) c.discard.push(card);
    pushQueue(state, { type: 'die', player: p.id, role: p.role, seat: p.seat });
    pushQueue(state, { type: 'roleReveal', player: p.id, role: p.role, name: IDENTITY_ROLE_NAME(p.role), seat: p.seat });
    if (src && src.id) src.kills = (src.kills || 0) + 1;
    if (c.stats) c.stats.kills = (c.stats.kills || 0) + 1;
    identityKillReward(state, src, p);
    cardLog(c, `${p.name}（${IDENTITY_ROLE_NAME(p.role)}）阵亡`);
    if (!identityCheckWin(state)) {
      // 死的是当前行动者 → 立刻把回合交给下一个存活玩家，否则会卡住
      const cur = state.players[c.turn];
      if (cur && cur.alive === false) beginTurn(state, nextTurn(state));
    }
    return;
  }
  pushQueue(state, { type: 'die', player: p.id });
  c.phase = 'over';
  const winner = src ? src.id : (state.players.find(x => x.id !== p.id)?.id || null);
  c.winner = winner;
  state.phase = 'over';
  state.winner = winner;
  pushQueue(state, { type: 'over', winner });
  // 结算演出：谁赢、打了多少回合、剩多少体力、本局最关键的牌（打出次数最多的那张）
  const winP = state.players.find(x => x.id === winner) || null;
  const counts = (c.cardCounts || {})[winner] || {};
  let mvpId = null, mvpN = 0;
  for (const id of Object.keys(counts)) if (counts[id] > mvpN) { mvpN = counts[id]; mvpId = id; }
  const mvpCard = mvpId ? { id: mvpId, name: (CARD_DEFS.find(d => d.id === mvpId) || {}).name || mvpId, count: mvpN } : null;
  pushQueue(state, {
    type: 'cardGameOver',
    winner, winnerName: winP ? winP.name : null, loserName: p.name,
    rounds: c.round, hpLeft: winP ? winP.hp : 0, maxHp: winP ? winP.maxHp : 0,
    mvpCard, stats: { ...(c.stats || {}) },
    winnerHand: winP ? winP.hand.length : 0, equip: winP ? Object.values(winP.equip).filter(Boolean).map(x => x.name) : [],
  });
}

function cardInput(state, p, input) {
  const c = state.card;
  if (!c || c.phase === 'over' || p.dead) return;
  const active = state.players[c.turn];

  if (input.type === 'buy') {
    if (state.mode !== 'moba') return;
    buyUpgrade(state, p, input.id);
    return;
  }

  if (input.type === 'item') {
    if (c.phase !== 'play' || c.active !== p.id) return;
    const it = input.item;
    if (!p.cardItems || !p.cardItems[it]) return fail(state, '这个道具用完了');
    if (it === 'pill') {
      if (p.hp >= p.maxHp) return fail(state, '体力已满');
      p.cardItems[it]--;
      p.hp = Math.min(p.maxHp, p.hp + 1);
      if (c.stats) c.stats.items = (c.stats.items || 0) + 1;
      pushQueue(state, { type: 'item', player: p.id, item: it, text: '回血丹：回复 1 点体力' });
      cardLog(c, `${p.name} 使用【回血丹】回复 1 点体力`);
    } else if (it === 'ward') {
      const who = (isIdentity(state) && input.target) ? state.players.find(x => x.id === input.target && x.alive !== false) : p;
      if (!who) return fail(state, '需要指定一个存活的目标');
      p.cardItems[it]--;
      who.armorTemp = (who.armorTemp || 0) + 1;
      if (c.stats) c.stats.items = (c.stats.items || 0) + 1;
      pushQueue(state, { type: 'item', player: p.id, item: it, text: '护身符：获得 1 点护甲', target: who === p ? null : who.id });
      cardLog(c, `${p.name} 使用【护身符】${who === p ? '获得 1 点护甲' : '给 ' + who.name + ' 1 点护甲'}`);
    }
    return;
  }

  if (input.type === 'end') {
    if (c.phase === 'react' && c.pending?.target === p.id) resolvePending(state, false);
    else if (c.phase === 'play' && active.id === p.id) endTurn(state);
    return;
  }
  if (input.type === 'skill') {
    const sk = (p.skills || [])[input.idx];
    if (!sk || c.phase !== 'play' || active.id !== p.id) return;
    const used = c.skillsUsed?.[p.id] || [];
    const lv = cardSkillLv(p, sk);
    const maxUses = cardSkillMaxUses(lv);
    const usedCount = used.filter(id => id === sk.id).length;
    // 每回合上限：单个技能 lv0~1 一次 / lv2~3 两次；整回合所有技能合计也受限（1 或 2 次）
    const globalCap = cardSkillGlobalCap(p);
    if (used.length >= globalCap) return fail(state, '本回合的技能已经用完了');
    if (usedCount >= maxUses) return fail(state, maxUses > 1 ? '这个技能本回合用完了' : '这个技能本回合用过了');
    if (p.stat) p.stat.casts++;
    const foe = isIdentity(state) ? identityTargetFor(state, p, sk, input) : state.players.find(x => x.id !== p.id);
    used.push(sk.id);
    c.skillsUsed[p.id] = used;
    const kind = sk.kind;
    const amt = Math.max(1, Math.round(cardSkillMul(lv)));   // 1 → lv1:2 lv2:2 lv3:3
    const tag = lv > 0 ? `（${lv} 级）` : '';
    if (kind === 'heal') {
      const who = (isIdentity(state) && input.target) ? (state.players.find(x => x.id === input.target && x.alive !== false) || p) : p;
      who.hp = Math.min(who.maxHp, who.hp + amt);
      if (p.stat) p.stat.heals += amt;
      cardLog(c, `${p.name} 发动【${sk.name}】${tag}，回复 ${amt} 点体力${who === p ? '' : '（给 ' + who.name + '）'}`);
    }
    else if (kind === 'shield' || kind === 'buff') { p.armorTemp = (p.armorTemp || 0) + amt; cardLog(c, `${p.name} 发动【${sk.name}】${tag}，获得 ${amt} 点护甲`); }
    else if (kind === 'dash') { cardDraw(state, p, amt); cardLog(c, `${p.name} 发动【${sk.name}】${tag}，摸 ${amt} 张牌`); }
    else { damageCard(state, foe, amt, p); cardLog(c, `${p.name} 发动【${sk.name}】${tag}，造成 ${amt} 点伤害`); }
    if (c.stats) c.stats.skillUses = (c.stats.skillUses || 0) + 1;
    return;
  }
  // 语义指令（身份局客户端按这个发）：{type:'sha', target} / {type:'trick', id, target}
  if (input.type === 'sha' || input.type === 'trick') {
    if (c.phase !== 'play' || active.id !== p.id) return;
    const wantId = input.type === 'sha' ? 'sha' : input.id;
    const idx = p.hand.findIndex(x => x.id === wantId);
    if (idx < 0) return fail(state, '手上没有这张牌');
    input = { ...input, type: 'play', idx };
  }
  if (input.type !== 'play') return;
  const card = p.hand[input.idx];
  if (!card) return;

  // 目标选择：1v1 是唯一的对手（与改动前逐位一致）；身份局读指令里的 target
  const foe = state.mode === 'identity' ? identityTargetFor(state, p, card, input) : state.players.find(x => x.id !== p.id);
  if (CARD_NEEDS_TARGET[card.id]) {
    if (!foe || foe.dead) return fail(state, '需要指定一个存活的目标');
  }

  // 响应阶段：只能出【闪】/【杀】
  if (c.phase === 'react') {
    if (c.pending?.target !== p.id) return;
    const need = c.pending.need;
    if (need === 'shan' && card.id === 'shan') {
      p.hand.splice(input.idx, 1); c.discard.push(card);
      cardPlayed(state, p, card);            // 响应牌也算"打出的牌"（统计/出场次数要准）
      cardLog(c, `${p.name} 打出【避】`);
      resolvePending(state, true);
      return;
    }
    if (need === 'sha' && card.id === 'sha') {
      p.hand.splice(input.idx, 1); c.discard.push(card);
      cardPlayed(state, p, card);
      cardLog(c, `${p.name} 打出【伐】`);
      resolvePending(state, true);
      return;
    }
    return;
  }
  if (c.phase !== 'play' || active.id !== p.id) return;

  // 出牌
  if (card.id === 'sha') {
    // 每回合【伐】次数：默认 1；秦弩/胡服骑射 = 不限；连弩 = +1；矢尽援绝等临时加成 = +N
    const shaLimit = c.unlimitedSha || p.equip.weapon?.id === 'crossbow'
      ? 99 : 1 + (p.shaBonus || 0) + (p.equip.weapon?.id === 'liannu' ? 1 : 0);
    if (c.shaUsed >= shaLimit) return fail(state, '本回合【伐】已用完');
    if (!foe) return fail(state, '需要指定一个存活的目标');
    if (cardDistance(state, p, foe) > attackRange(p)) return fail(state, '距离不够');
    p.hand.splice(input.idx, 1); c.discard.push(card);
    cardPlayed(state, p, card);
    c.shaUsed++;
    let dmg = 1 + (c.jiuBuff ? 1 : 0) + (p.dmgBonus || 0);   // 誓师酒 / 军功爵制
    if (p.char.state && foe.char.state && COUNTERS[p.char.state] === foe.char.state) {
      dmg += 1;
      cardLog(c, `${p.name} 势力克制 ${foe.name}，伤害 +1`);
    }
    if (p.lock?.hawk && state.rng() < 0.3) { dmg += 1; cardLog(c, `${p.name} 鹰视：伤害 +1`); }
    c.jiuBuff = false;
    cardLog(c, `${p.name} 对 ${foe.name} 使用【伐】`);
    c.pending = { kind: 'sha', from: p.id, target: foe.id, need: 'shan', dmg, card };
    c.phase = 'react';
    return;
  }
  if (card.id === 'tao') {
    // 身份局可以给盟友喂药（传 target）；不传 target 就是自己 → 1v1 行为逐位不变
    const who = (isIdentity(state) && input.target) ? state.players.find(x => x.id === input.target && x.alive !== false && x.id !== p.id) : p;
    if (!who) return fail(state, '需要指定一个存活的队友');
    if (who.hp >= who.maxHp) return fail(state, `${who === p ? '' : who.name + ' '}体力已满`);
    p.hand.splice(input.idx, 1); c.discard.push(card);
    who.hp = Math.min(who.maxHp, who.hp + 1);
    cardLog(c, `${p.name} 使用【药】${who === p ? '' : '救' + who.name}`);
    cardPlayed(state, p, card);
    return;
  }
  if (card.id === 'jiu') {
    p.hand.splice(input.idx, 1); c.discard.push(card);
    cardPlayed(state, p, card);
    c.jiuBuff = true;
    cardLog(c, `${p.name} 使用【酒】，下一张【杀】伤害 +1`);
    return;
  }
  if (card.type === 'equip') {
    p.hand.splice(input.idx, 1);
    cardPlayed(state, p, card);
    const old = p.equip[card.slot];
    if (old) c.discard.push(old);
    p.equip[card.slot] = card;
    cardLog(c, `${p.name} 装备【${card.name}】`);
    return;
  }
  if (card.type === 'trick') {
    // 缓兵之计放宽后有前置条件：对方判定区与装备区都空着就没得拆，直接判为"打不出去"（牌不消耗）
    if (card.id === 'huanbing' && !foe.judge.length && !Object.values(foe.equip).filter(Boolean).length) {
      return fail(state, '对方判定区与装备区都是空的');
    }
    p.hand.splice(input.idx, 1); c.discard.push(card);
    cardPlayed(state, p, card);
    if (p.lock?.scheme) { cardDraw(state, p, 1); cardLog(c, `${p.name} 谋略：摸 1 张牌`); }
    switch (card.id) {
      case 'wuzhong': cardDraw(state, p, 2); cardLog(c, `${p.name} 使用【无中生有】`); break;
      case 'taoyuan': p.hp = Math.min(p.maxHp, p.hp + 1); cardLog(c, `${p.name} 使用【桃园结义】`); break;
      case 'guohe': {
        const pool = [...foe.hand.map((x, i) => ({ where: 'hand', i })), ...Object.values(foe.equip).filter(Boolean).map((x) => ({ where: 'equip', card: x }))];
        if (!pool.length) { cardLog(c, `${foe.name} 没有牌`); break; }
        const pick = pool[Math.floor(state.rng() * pool.length)];
        if (pick.where === 'hand') c.discard.push(foe.hand.splice(pick.i, 1)[0]);
        else { c.discard.push(pick.card); foe.equip[pick.card.slot] = null; }
        cardLog(c, `${p.name} 过河拆桥，弃掉 ${foe.name} 一张牌`);
        break;
      }
      case 'shunshou': {
        const pool = [...foe.hand.map((x, i) => ({ where: 'hand', i })), ...Object.values(foe.equip).filter(Boolean).map((x) => ({ where: 'equip', card: x }))];
        if (!pool.length) { cardLog(c, `${foe.name} 没有牌`); break; }
        const pick = pool[Math.floor(state.rng() * pool.length)];
        if (pick.where === 'hand') p.hand.push(foe.hand.splice(pick.i, 1)[0]);
        else { p.hand.push(pick.card); foe.equip[pick.card.slot] = null; }
        cardLog(c, `${p.name} 顺手牵羊，获得 ${foe.name} 一张牌`);
        break;
      }
      case 'juedou': {
        c.pending = { kind: 'duel', from: p.id, target: foe.id, need: 'sha', dmg: 1, turns: 0 };
        c.phase = 'react';
        cardLog(c, `${p.name} 向 ${foe.name} 发起【决斗】`);
        break;
      }
      case 'nanman': {
        if (foe.hand.some(x => x.id === 'sha')) {
          c.pending = { kind: 'nanman', from: p.id, target: foe.id, need: 'sha', dmg: 1 };
          c.phase = 'react';
          cardLog(c, `【南蛮入侵】：${foe.name} 需要出【伐】`);
        } else { damageCard(state, foe, 1, p); cardLog(c, `【南蛮入侵】命中 ${foe.name}`); }
        break;
      }
      case 'wanjian': {
        if (foe.hand.some(x => x.id === 'shan')) {
          c.pending = { kind: 'wanjian', from: p.id, target: foe.id, need: 'shan', dmg: 1 };
          c.phase = 'react';
          cardLog(c, `【万箭齐发】：${foe.name} 需要出【闪】`);
        } else { damageCard(state, foe, 1, p); cardLog(c, `【万箭齐发】命中 ${foe.name}`); }
        break;
      }
      case 'hezong': {
        const pool = [...foe.hand.map((x, i) => ({ where: 'hand', i })), ...Object.values(foe.equip).filter(Boolean).map((x) => ({ where: 'equip', card: x }))];
        if (pool.length) {
          const pick = pool[Math.floor(state.rng() * pool.length)];
          if (pick.where === 'hand') c.discard.push(foe.hand.splice(pick.i, 1)[0]);
          else { c.discard.push(pick.card); foe.equip[pick.card.slot] = null; }
        }
        cardDraw(state, p, 1);
        cardLog(c, `${p.name} 远交近攻：弃对方一张，自己摸一张`);
        break;
      }
      case 'lianheng': {
        const eqs = Object.values(foe.equip).filter(Boolean);
        if (!eqs.length) { cardLog(c, `${foe.name} 没有装备`); break; }
        const pick = eqs[Math.floor(state.rng() * eqs.length)];
        foe.equip[pick.slot] = null;
        p.hand.push(pick);
        cardLog(c, `${p.name} 连横破纵：夺走 ${foe.name} 的【${pick.name}】`);
        break;
      }
      case 'hufu': {
        c.unlimitedSha = true;
        c.shaUsed = 0;
        cardLog(c, `${p.name} 胡服骑射：本回合【伐】不限次数`);
        break;
      }
      case 'tuntian': {
        cardDraw(state, p, 1);
        if (p.hp < p.maxHp) p.hp += 1;
        cardLog(c, `${p.name} 屯田：摸 1 张并回复 1 点体力`);
        break;
      }
      case 'jitun': {
        cardDraw(state, p, 2);
        damageCard(state, p, 1, null);
        cardLog(c, `${p.name} 急行军：摸 2 张，损失 1 点体力`);
        break;
      }
      case 'zongheng': {
        if (!foe.hand.length) { cardLog(c, `${foe.name} 没有手牌`); break; }
        const pick = Math.floor(state.rng() * foe.hand.length);
        p.hand.push(foe.hand.splice(pick, 1)[0]);
        cardLog(c, `${p.name} 纵横捭阖：夺走 ${foe.name} 一张手牌`);
        break;
      }
      case 'shuanggou': {
        const n = Object.values(foe.equip).filter(Boolean).length;
        if (n === 0) { cardLog(c, `${foe.name} 没有装备，越甲吞吴无效`); break; }
        damageCard(state, foe, n, p);
        cardLog(c, `${p.name} 越甲吞吴：${foe.name} 有 ${n} 件装备，受 ${n} 点伤害`);
        break;
      }
      case 'shenniu': {
        damageCard(state, foe, 2, p);
        cardLog(c, `${p.name} 神牛阵：${foe.name} 受 2 点伤害（不可避）`);
        break;
      }
      case 'wanbi': {
        const pool = [...foe.hand.map((x, i) => ({ where: 'hand', i })), ...Object.values(foe.equip).filter(Boolean).map((x) => ({ where: 'equip', card: x }))];
        if (pool.length) {
          const pick = pool[Math.floor(state.rng() * pool.length)];
          if (pick.where === 'hand') c.discard.push(foe.hand.splice(pick.i, 1)[0]);
          else { c.discard.push(pick.card); foe.equip[pick.card.slot] = null; }
        }
        cardDraw(state, p, 1);
        cardLog(c, `${p.name} 完璧归赵：弃对方一张，自己摸一张`);
        break;
      }
      case 'changping': {
        foe.skipPlay = true;
        cardLog(c, `${p.name} 长平之围：${foe.name} 下回合无法出牌`);
        break;
      }
      case 'lebu': case 'bingliang': {
        foe.judge.push(card);
        cardLog(c, `${p.name} 对 ${foe.name} 使用【${card.name}】`);
        break;
      }
      case 'zhizi': {                    // 质子之约：双方各取对方一张手牌互换
        if (!foe.hand.length || !p.hand.length) { cardLog(c, '双方都要有手牌，质子之约无效'); break; }
        const fi = Math.floor(state.rng() * foe.hand.length);
        const mi = Math.floor(state.rng() * p.hand.length);
        const give = p.hand.splice(mi, 1)[0];
        const take = foe.hand.splice(fi, 1)[0];
        p.hand.push(take); foe.hand.push(give);
        cardPlayed(state, p, card);
        cardLog(c, `${p.name} 与 ${foe.name} 互换人质：交换了一张手牌`);
        break;
      }
      case 'maling': {                   // 马陵伏兵：埋进对方伏兵区，其回合开始先挨 2 点
        foe.traps = foe.traps || [];
        foe.traps.push({ id: card.id, name: card.name, text: card.text, color: card.color, dmg: card.dmg || 2, slot: undefined, range: undefined });
        if (c.stats) c.stats.traps = (c.stats.traps || 0) + 1;
        cardLog(c, `${p.name} 在 ${foe.name} 阵前埋下【马陵伏兵】`);
        break;
      }
      case 'bianfa': {                   // 商鞅变法：本回合攻击范围 +2
        p.rangeBonus = (p.rangeBonus || 0) + 2;
        cardLog(c, `${p.name} 商鞅变法：本回合攻击范围 +2（现为 ${attackRange(p)}）`);
        break;
      }
      case 'menghui': {                  // 渑池之会：我得 1、对方得 2
        cardDraw(state, p, 1); cardDraw(state, foe, 2);
        cardLog(c, `${p.name} 渑池之会：你摸 1 张，${foe.name} 摸 2 张`);
        break;
      }
      case 'hezongm': {                  // 合纵之盟：手牌追平对方（最多 3）
        const need = Math.min(3, Math.max(0, foe.hand.length - p.hand.length));
        if (need > 0) { cardDraw(state, p, need); cardLog(c, `${p.name} 合纵之盟：摸 ${need} 张追平 ${foe.name}`); }
        else cardLog(c, `${p.name} 合纵之盟：手牌不落后，无牌可补`);
        break;
      }
      case 'lianhz': {                   // 连横之约：双方各弃一张（对方先弃）
        for (const who of [foe, p]) {
          if (!who.hand.length) continue;
          const i2 = Math.floor(state.rng() * who.hand.length);
          c.discard.push(who.hand.splice(i2, 1)[0]);
          cardLog(c, `${who.name} 弃一张（连横之约）`);
        }
        break;
      }
      case 'changcheng': {               // 长城壁垒：+2 护甲
        p.armorTemp = (p.armorTemp || 0) + 2;
        cardLog(c, `${p.name} 长城壁垒：获得 2 点护甲`);
        break;
      }
      case 'tuibis': {                   // 退避三舍：本回合免疫一次伤害
        p.guardNext = 1;
        cardLog(c, `${p.name} 退避三舍：本回合免一次伤害`);
        break;
      }
      case 'jungong': {                  // 军功爵制：本回合伤害 +1
        p.dmgBonus = (p.dmgBonus || 0) + 1;
        cardLog(c, `${p.name} 军功爵制：本回合每次伤害 +1`);
        break;
      }
      case 'huanbing': {                 // 缓兵之计：拆对方判定区（摸 1）；判定区空则改拆装备区
        if (foe.judge.length) {
          const ji = Math.floor(state.rng() * foe.judge.length);
          c.discard.push(foe.judge.splice(ji, 1)[0]);
          cardDraw(state, p, 1);
          cardLog(c, `${p.name} 缓兵之计：解掉 ${foe.name} 判定区一张，摸 1 张`);
        } else {
          const eqs = Object.values(foe.equip).filter(Boolean);
          const pick = eqs[Math.floor(state.rng() * eqs.length)];
          foe.equip[pick.slot] = null;
          c.discard.push(pick);
          cardLog(c, `${p.name} 缓兵之计：判定区没牌，改拆 ${foe.name} 的【${pick.name}】`);
        }
        break;
      }
      case 'xiayu': {                    // 狭路相逢：手牌少的一方受 1 点
        const victim = p.hand.length <= foe.hand.length ? p : foe;
        const from = victim === p ? foe : p;
        cardLog(c, `狭路相逢：手牌少的 ${victim.name} 受 1 点伤害`);
        damageCard(state, victim, 1, from);
        break;
      }
      case 'shandian': {
        p.judge.push(card);
        cardLog(c, `${p.name} 将【闪电】置于自己判定区`);
        break;
      }
    }
    return;
  }
}

function fail(state, msg) {
  pushQueue(state, { type: 'fail', text: msg });
  if (!state.card) return;                 // 非卡牌模式只发事件
  state.card.lastFail = { text: msg, t: state.t };
  cardLog(state.card, msg);
  const c = state.card;
  if (!c) return;
  c.failCount = (c.failCount || 0) + 1;
  // 连续失败太多次，等于这回合没事可做，防止死循环
  if (c.failCount >= 3 && c.phase === 'play') {
    c.failCount = 0;
    endTurn(state);
  }
}

function resolvePending(state, dodged) {
  const c = state.card;
  const pend = c.pending;
  c.pending = null;
  c.phase = 'play';
  if (!pend) return;
  const attacker = state.players.find(x => x.id === pend.from);
  const target = state.players.find(x => x.id === pend.target);

  if (pend.kind === 'duel' && dodged) {
    // 决斗：对方出了杀，轮到我出 —— 参与者只有发起者和目标两人，互换即可（1v1 时与改动前一致）
    c.pending = { ...pend, from: pend.target, target: pend.from, turns: (pend.turns || 0) + 1 };
    c.phase = 'react';
    return;
  }
  if (dodged) {
    cardLog(c, `${target.name} 抵消了这次攻击`);
    return;
  }
  // 防具
  let dmg = pend.dmg || 1;
  if (!dodged && target.equip.armor) {
    if (target.equip.armor.id === 'bagua') {
      const judged = judgeDraw(state, target);
      if (judged.color === 'red') { cardLog(c, `${target.name} 鱼鳞阵判定成功，视为出【避】`); return; }
    }
    if (target.equip.armor.id === 'renwang' && pend.kind === 'sha' && pend.card?.color === 'black') {
      cardLog(c, `犀甲挡下黑色【伐】`);
      return;
    }
  }
  damageCard(state, target, dmg, attacker);
  cardLog(c, `${target.name} 受到 ${dmg} 点伤害`);
  if (attacker?.equip?.weapon?.id === 'ganjiang' && !target.dead && target.hand.length) {
    c.discard.push(target.hand.pop());
    cardLog(c, `干将莫邪：${target.name} 弃 1 张牌`);
  }
  if (attacker?.lock?.vamp && attacker.hp < attacker.maxHp) {
    attacker.hp += 1;
    cardLog(c, `${attacker.name} 嗜血：回复 1 点体力`);
  }
  if (c.phase !== 'over' && pend.kind === 'duel') {
    // 决斗继续：轮到另一方出杀
    const other = state.players.find(x => x.id !== pend.target);
    if (other && other.id === pend.from) return;
  }
}

// 只推进"轮到谁"：身份局跳过阵亡座位；card 模式与改动前逐位一致（+1 取模、绕回 0 算一轮）
function nextTurn(state) {
  const c = state.card, n = state.players.length;
  let next = (c.turn + 1) % n;
  if (isIdentity(state)) {
    for (let k = 1; k <= n; k++) {
      const cand = (c.turn + k) % n;
      if (state.players[cand].alive !== false) { next = cand; break; }
    }
    if (next <= c.turn) c.round++;
  } else if (next === 0) c.round++;
  c.turn = next;
  return state.players[next];
}

function endTurn(state) {
  const c = state.card;
  const p = state.players[c.turn];
  // 弃牌到体力上限
  while (p.hand.length > p.maxHp) c.discard.push(p.hand.pop());
  p.skipPlay = false;
  beginTurn(state, nextTurn(state));
}

function cardTick(state) {
  const c = state.card;
  if (!c || c.phase === 'over') return;
  if (c.pending) {
    c.pending.t = (c.pending.t || 0) + DT;
    if (c.pending.t > 8) {
      const target = state.players.find(x => x.id === c.pending.target);
      const need = c.pending.need;
      // 超时自动用八卦阵/放弃
      cardLog(c, `${target.name} 超时未响应`);
      resolvePending(state, false);
    }
  }
}


// ---------------- 单人练习 / 补位机器人 AI ----------------
// 纯函数：给定权威状态与某个玩家 id，产出这一帧该喂给 setInput 的输入。
// 放 sim.js 是为了：客户端单人练习直接调用、服务端以后能给空位补机器人、测试不用浏览器。
// 决策随机走 state.aiRng（独立随机流），不消耗战斗用的 state.rng。
// 会用的机制：打野拿团队增益、抢旗鼓、金币消费（技能升级+属性强化）、影斗「轻-轻-重」连招与完美闪避。
// atkGap / skillGap 是「出手间隔」而不是概率：光靠概率没用 —— AI 每帧都在按键，
// 会被普攻 0.17s / 技能自身冷却卡住，三档难度打出来的出手数几乎一样（实测 346/360/318）。
// 用间隔限量后，easy 的出招率真的低于 hard，DPS 差一倍左右，难度才是真的分级。
export const BOT_DIFF = {
  easy:   { react: 0.55, atkChance: 0.40, skillChance: 0.30, atkGap: 0.45, skillGap: 0.55, farmAt: 0.62, healAt: 0.26 },
  normal: { react: 0.30, atkChance: 0.80, skillChance: 0.55, atkGap: 0.22, skillGap: 0.35, farmAt: 0.52, healAt: 0.36 },
  hard:   { react: 0.16, atkChance: 0.96, skillChance: 0.80, atkGap: 0.15, skillGap: 0.22, farmAt: 0.45, healAt: 0.46 },
};
const BOT_BUY_GAP = 0.5;      // 两次消费之间的最小间隔，避免一帧把钱花光
const BOT_OBJ_EDGE = 90;      // 旗鼓争夺时「圈边消耗」的站位（圈半径 + 这个值）
// 出手距离：sim 的普攻判定是「射程 + 70 宽容」（轻击 150+70=220），
// AI 之前按 150 出手，等于站在能打到的距离却不出手，白丢大量输出；取 190 留一点余量
const BOT_MELEE_REACH = 190;

const botMem = (p) => (p.ai || (p.ai = { planAt: 0, goal: null, spendAt: 0, atkAt: 0, skillAt: 0 }));

// 最近的敌对玩家（arena 跳过队友）
function botFoeNear(state, p, maxD = 420) {
  let best = null, bd = maxD;
  for (const o of state.players) {
    if (o.dead || o.id === p.id) continue;
    if (state.mode === 'arena' && o.team === p.team) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function botNearestUnit(state, p, list) {
  let best = null, bd = 1e9;
  for (const u of list) {
    if (u.dead || u.team === p.team) continue;
    const d = Math.hypot(u.x - p.x, u.y - p.y);
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}
function botNearestMonster(state, p) {
  if (!state.monsters) return null;
  let best = null, bd = 1e9;
  for (const m of state.monsters) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

// 花钱：主技能先升到 2 级，再买最便宜的属性强化。有钱就花，不攒。
function botSpend(state, p) {
  const mem = botMem(p);
  if (state.t < mem.spendAt) return null;
  const actives = p.char.skills.filter(s => s.type !== 'passive');
  const main = actives[0];
  if (main) {
    const lv = skillLv(p, main);
    if (lv < 2 && (p.gold || 0) >= SKILL_UPGRADE.cost[lv]) {
      mem.spendAt = state.t + BOT_BUY_GAP;
      botMem(p).lastSpend = { kind: 'skillup', id: main.id, at: state.t };
      return { type: 'skillup', id: main.id };
    }
  }
  const buyable = UPGRADES
    .filter(u => (p.upgrades[u.id] || 0) < u.max && (p.gold || 0) >= u.cost)
    .sort((a, b) => a.cost - b.cost);
  if (buyable.length) {
    mem.spendAt = state.t + BOT_BUY_GAP;
    botMem(p).lastSpend = { kind: 'buy', id: buyable[0].id, at: state.t };
    return { type: 'buy', id: buyable[0].id };
  }
  return null;
}

// 规划目标（每隔 react 秒重挑一次，中间帧沿用现目标）
function botGoal(state, p, cfg) {
  const hpRatio = p.hp / p.maxHp;
  if (state.mode === 'moba') {
    const own = state.structures.find(s => s.kind === 'core' && s.team === p.team && !s.dead);
    const foe = botFoeNear(state, p, 430);
    // 残血且离家远：回城读条补状态
    if (own && hpRatio < cfg.healAt * 0.7 && Math.hypot(p.x - own.x, p.y - own.y) > 320) return { type: 'recall' };
    if (foe) return { type: 'fight', u: foe };
    // 血量健康、附近没敌人、还没团队增益：去清最近的那个营地
    if (hpRatio > cfg.farmAt && !p.teamBuff) {
      const m = botNearestMonster(state, p);
      if (m) return { type: 'farm', u: m };
    }
    // 推线：优先小兵，其次敌方建筑
    const minion = botNearestUnit(state, p, state.minions);
    if (minion && Math.hypot(minion.x - p.x, minion.y - p.y) < 760) return { type: 'push', u: minion };
    const tower = botNearestUnit(state, p, state.structures);
    if (tower) return { type: 'push', u: tower };
    return { type: 'idle' };
  }
  if (state.mode === 'arena') {
    const o = state.objective;
    const foe = botFoeNear(state, p, 520);
    if (o && o.active) {
      const myIn = o.inside[p.team], enIn = o.inside[1 - p.team];
      // 对方人多：退到圈边消耗，不进圈送
      if (enIn > myIn) return { type: 'kite', x: o.x, y: o.y, r: o.r + BOT_OBJ_EDGE, u: foe };
      const foeInRing = foe && Math.hypot(foe.x - o.x, foe.y - o.y) <= o.r + 60;
      const foeClose = foeInRing && Math.hypot(foe.x - p.x, foe.y - p.y) <= 200;
      if (foeClose) return { type: 'fight', u: foe };
      const d = Math.hypot(p.x - o.x, p.y - o.y);
      if (d > o.r - 40) return { type: 'enter', x: o.x, y: o.y, u: foeInRing ? foe : null };
      // 已经站在圈里：守住圈心，别追着人跑出圈（否则进度永远攒不满）
      return { type: 'hold', x: o.x, y: o.y, u: foeInRing ? foe : null };
    }
    return foe ? { type: 'fight', u: foe } : { type: 'idle' };
  }
  const foe = botFoeNear(state, p, 1e9);
  return foe ? { type: 'fight', u: foe } : { type: 'idle' };
}

// 把目标翻译成本帧输入
function botAct(state, p, goal, cfg, rng) {
  if (!goal) return {};
  if (goal.type === 'recall') return { recall: 1 };
  const out = { mx: 0, my: 0 };
  const u = goal.u;
  const hpRatio = p.hp / p.maxHp;

  // ---- 移动 ----
  let tx = goal.x != null ? goal.x : (u ? u.x : null);
  let ty = goal.y != null ? goal.y : (u ? u.y : null);
  if (goal.type === 'kite') {
    // 站在圈外一圈：从中心朝自己当前位置往外推 BOT_OBJ_EDGE
    const dx = p.x - goal.x, dy = p.y - goal.y, len = Math.hypot(dx, dy) || 1;
    tx = goal.x + (dx / len) * goal.r;
    ty = goal.y + (dy / len) * goal.r;
  }
  if (tx != null) {
    const dx = tx - p.x, dy = ty - p.y;
    const dist = Math.hypot(dx, dy);
    const stopAt = u ? (u.kind === 'monster' ? 60 : u.kind ? 90 : 66) : 30;
    if (dist > stopAt) {
      out.mx = Math.sign(dx);
      out.my = Math.abs(dy) > 40 ? Math.sign(dy) : 0;
    }
  }

  // ---- 攻击 / 连招（按难度的出手间隔限量，不是每帧乱按）----
  // 被控期间的按键由 sim 层的输入缓冲接管（解控瞬间补发），AI 这边不用再自己补偿
  const mem = botMem(p);
  const d = u ? Math.hypot(u.x - p.x, u.y - p.y) : 1e9;
  if (d < BOT_MELEE_REACH && state.t >= (mem.atkAt || 0)) {
    if (MELEE_REWARD_MODES[state.mode]) {
      // 会看自己的连段：轻击攒到 2 段且重击冷却好，就补一记重击吃「轻轻重」加成
      const chained = (p.lightStreak || 0) >= 2 && state.t - (p.lastLightAt || -99) <= 0.9;
      const heavyReady = state.t - (p.heavyCd || -99) > 0.62;
      if (chained && heavyReady) { out.heavy = 1; mem.atkAt = state.t + 0.62; }
      else if (rng() < cfg.atkChance) { out.atk = 1; mem.atkAt = state.t + cfg.atkGap; }
    } else {
      if (rng() < cfg.atkChance) { out.atk = 1; mem.atkAt = state.t + cfg.atkGap; }
      if (rng() < 0.1) out.heavy = 1;
    }
  }

  // ---- 技能 ----
  const actives = p.char.skills.filter(s => s.type !== 'passive');
  if (state.t >= (mem.skillAt || 0)) {
    for (let i = 0; i < actives.length; i++) {
      const sk = actives[i];
      if ((p.cds[sk.id] || 0) > 0 || p.energy < sk.energy) continue;
      const range = sk.range || (sk.kind === 'dash' ? 280 : 200);
      if (d <= range + 60 && rng() < cfg.skillChance) { out.skills = [i]; mem.skillAt = state.t + cfg.skillGap; break; }
    }
  }

  // ---- 闪避：残血撤退，或在对手下一刀到来前起手，去赌完美闪避 ----
  // 「连段已攒满、重击就要出手」时不闪 —— 否则一直闪出去，连招永远打不出来
  const midCombo = MELEE_REWARD_MODES[state.mode]
    ? (p.lightStreak || 0) >= 2 && state.t - (p.lastLightAt || -99) <= 0.9 && state.t - (p.heavyCd || -99) > 0.62
    : false;
  const dashReady = state.t >= (p.cds.dash || 0);
  const foeSwing = u && u.swingAnim > 0;
  const sinceFoeHit = u && typeof u.lastAtk === 'number' ? state.t - u.lastAtk : 99;
  // 预判闪避（要靠 sim 的输入缓冲配合）：刚挨完一刀就按下闪避，被控期间它会先排队，
  // 解控那一帧立刻生效 —— 正好落在对手下一刀（约 0.17s 一轮）之前 0.07s 左右，
  // 既进无敌帧、又落在完美窗口内。实测：按在解控之后才起手会晚 0.01~0.02s，永远擦边吃不到。
  // 还要贴身：闪避一帧横移 53px，站太远会直接闪出对手攻击距离，那一刀都不会落下来。
  const incoming = d < 130 && sinceFoeHit >= 0.02 && sinceFoeHit <= 0.12;
  if (!midCombo && dashReady && u && d < 260
    && (hpRatio < cfg.healAt * 0.75 || foeSwing || incoming) && rng() < 0.75) {
    out.dash = 1;
    const escaping = hpRatio < cfg.healAt * 0.75;      // 残血：往后撤，先保命
    if (escaping) {
      out.mx = Math.sign(p.x - u.x);
      out.my = Math.sign(p.y - u.y);
      if (!out.mx && !out.my) out.mx = -p.face;        // 正对面就朝背后闪
    } else {
      // 想赌完美闪避：横向绕圈闪，留在对手射程里，这样他下一刀会落进无敌帧/完美窗口。
      // 如果往后闪会直接闪出射程 → 挨打事件根本不发生，永远吃不到完美闪避（实测 0/17）
      out.mx = Math.sign(p.y - u.y);
      out.my = Math.sign(u.x - p.x);
    }
  }
  return out;
}

// 对外入口：AI 玩家这一帧的输入（卡牌模式不走这里）
export function botInput(state, pid, opts = {}) {
  const p = state.players.find(x => x.id === pid);
  if (!p || p.dead || state.phase === 'over' || state.mode === 'card' || state.mode === 'identity') return {};
  const cfg = BOT_DIFF[opts.difficulty] || BOT_DIFF.normal;
  const rng = state.aiRng || state.rng;
  const mem = botMem(p);
  // 消费指令是一帧的一次性动作，优先发出去
  if (state.mode === 'moba') {
    const spend = botSpend(state, p);
    if (spend) return spend;
  }
  if (state.t >= mem.planAt) {
    mem.planAt = state.t + cfg.react * (0.6 + rng() * 0.8);
    mem.goal = botGoal(state, p, cfg);
  }
  return botAct(state, p, mem.goal, cfg, rng);
}


// ---------------- 卡牌模式 AI ----------------
// 纯函数：给定权威状态与某个玩家 id，产出这一帧该喂给 setInput 的输入（卡牌模式）。
// 放在 sim.js 的原因：① 无浏览器可测（test/cards.mjs / test/card-balance.mjs 直接跑 200 局）
// ② 以后服务端也能给卡牌对局补机器人 ③ 新旧牌策略只实现一处。
// 决策随机走 state.aiRng（独立随机流），不消耗战斗/发牌用的 state.rng。
export const CARD_BOT_DIFF = {
  easy:   { gap: 0.12, mindHp: 2, killHp: 1, equipChance: 0.60, trickChance: 0.30 },
  normal: { gap: 0.06, mindHp: 2, killHp: 2, equipChance: 0.85, trickChance: 0.55 },
  hard:   { gap: 0.03, mindHp: 3, killHp: 2, equipChance: 1.00, trickChance: 0.80 },
};

const cardIdx = (p, id) => p.hand.findIndex(x => x.id === id);

// 1v1 卡牌 AI：目标恒定是唯一的对手（与改动前逐位一致）
export function cardBotMove(state, pid, opts = {}) {
  return cardBotDecide(state, pid, null, opts);
}

// 共用决策内核：显式传入目标（1v1 传 null → 自动取唯一对手；身份局传按身份选出来的对手）
function cardBotDecide(state, pid, forcedFoe, opts = {}) {
  const c = state.card;
  const p = state.players.find(x => x.id === pid);
  if (!p || !c || p.dead || c.phase === 'over') return {};
  const cfg = CARD_BOT_DIFF[opts.difficulty] || CARD_BOT_DIFF.normal;
  const rng = state.aiRng || state.rng;
  const foe = forcedFoe || state.players.find(x => x.id !== p.id);
  if (!foe) return {};
  // 身份局：限制一回合内的出牌次数（手牌会越攒越多，否则 AI 永远有牌可出、回合结束不了）。
  // 只作用于身份局 —— 1v1 的 AI 行为保持逐位不变（有基线文件守着）。
  if (isIdentity(state)) {
    const mark = c.round + '|' + c.turn;
    if (!p.aiTurn || p.aiTurn.mark !== mark) p.aiTurn = { mark, n: 0 };
    if (p.aiTurn.n >= (opts.maxPlaysPerTurn || 6)) return { type: 'end' };
  }

  // 响应阶段：需要【避】/【伐】就出，没有就放弃
  if (c.phase === 'react') {
    if (c.pending?.target !== p.id) return {};
    const need = c.pending.need;
    const idx = cardIdx(p, need);
    return idx >= 0 ? { type: 'play', idx } : { type: 'end' };
  }
  if (c.phase !== 'play' || c.active !== p.id) return {};

  // 节奏：同一局面短时间内不重复决策（避免每帧刷一张牌）
  const sig = `${c.turn}|${c.round}|${c.shaUsed}|${c.unlimitedSha ? 1 : 0}|${p.hand.length}|${p.hp}|${foe.hp}|${p.equip.weapon?.id || ''}|${p.equip.armor?.id || ''}`;
  const mem = p.cardAi || (p.cardAi = { sig: '', at: -99 });
  const gap = opts.gap !== undefined ? opts.gap : cfg.gap;
  if (mem.sig === sig && state.t - mem.at < gap) return {};
  mem.sig = sig; mem.at = state.t;

  const play = (idx) => ({ type: 'play', idx });
  const skill = (i) => ({ type: 'skill', idx: i });
  const item = (id) => ({ type: 'item', item: id });
  const lowHp = p.hp <= cfg.mindHp;
  const canSha = () => cardIdx(p, 'sha') >= 0 && cardDistance(state, p, foe) <= attackRange(p)
    && ((c.shaUsed || 0) < 1 || p.equip.weapon?.id === 'crossbow' || c.unlimitedSha);
  const skillAvail = (i) => !((c.skillsUsed?.[p.id] || []).includes((p.skills || [])[i]?.id));

  // 1) 残血：药 / 回血丹 / 治疗技能 / 退避三舍（保命优先）
  if (lowHp) {
    const tao = cardIdx(p, 'tao');
    if (tao >= 0 && p.hp < p.maxHp && p.cardItems?.pill) return item('pill');
    if (tao >= 0 && p.hp < p.maxHp) return play(tao);
    const heal = (p.skills || []).findIndex((sk, i) => sk.kind === 'heal' && skillAvail(i));
    if (heal >= 0) return skill(heal);
    // 退避三舍：自己残血、对方手里还有牌 → 留一手（只免一次，但够扛一刀）
    const tb = cardIdx(p, 'tuibis');
    if (tb >= 0 && !p.guardNext && foe.hand.length > 0) return play(tb);
  }
  // 2) 补刀：对方残血，优先不可避伤害 → 伏兵 → 【伐】
  if (foe.hp <= cfg.killHp && foe.hp > 0) {
    const sn = cardIdx(p, 'shenniu');
    if (sn >= 0 && foe.hp <= 2) return play(sn);
    // 马陵伏兵：对手 ≤2 血且他阵前还没埋过 → 埋下去，他回合开始必吃 2 点（不可避）直接补刀
    const ml = cardIdx(p, 'maling');
    if (ml >= 0 && (foe.traps || []).length === 0 && foe.hp <= 2) return play(ml);
    if (canSha()) return play(cardIdx(p, 'sha'));
  }
  // 3) 加伤铺垫：军功爵制（本回合每次 +1）/ 誓师酒（下一张【伐】+1）——能出【伐】时先用
  if (cardIdx(p, 'jungong') >= 0 && (p.dmgBonus || 0) === 0 && canSha()) return play(cardIdx(p, 'jungong'));
  if (cardIdx(p, 'jiu') >= 0 && !c.jiuBuff && canSha()) return play(cardIdx(p, 'jiu'));
  // 4) 手牌劣势：质子之约（换一张）/ 合纵之盟（追平）
  if (p.hand.length <= 2 || foe.hand.length - p.hand.length >= 2) {
    const zz = cardIdx(p, 'zhizi');
    if (zz >= 0 && p.hand.length > 1 && foe.hand.length > 0) return play(zz);
    const hz = cardIdx(p, 'hezongm');
    if (hz >= 0 && foe.hand.length > p.hand.length) return play(hz);
  }
  // 5) 保命类锦囊（长城壁垒 / 连横之约）——只在自己不占优时用
  if (p.hp <= p.maxHp * 0.6) {
    const cc = cardIdx(p, 'changcheng');
    if (cc >= 0 && (p.armorTemp || 0) < 2) return play(cc);
  }
  // 6) 装备：有空槽就装（武器 > 防具 > 马）
  // 注意：findIndex 返回 -1 表示"没有"；别写成 `a >= 0 && b`（false >= 0 在 JS 里是真，会返回 idx=false）
  const wIdx = p.hand.findIndex(x => x.type === 'equip' && x.slot === 'weapon' && !p.equip.weapon);
  const aIdx = p.hand.findIndex(x => x.type === 'equip' && x.slot === 'armor' && !p.equip.armor);
  const hIdx = p.hand.findIndex(x => x.type === 'equip' && x.slot === 'horse' && !p.equip.horse);
  const eqIdx = wIdx >= 0 ? wIdx : (aIdx >= 0 ? aIdx : hIdx);
  if (eqIdx >= 0 && rng() < cfg.equipChance) return play(eqIdx);
  // 7) 攻击：【伐】
  if (canSha()) return play(cardIdx(p, 'sha'));
  // 8) 技能：受"每回合全局上限"约束；AI 也不再每回合把上限打满（卡牌主体必须是牌）
  const usedTotal = ((c.skillsUsed || {})[p.id] || []).length;
  const globalCap = cardSkillGlobalCap(p);
  if (usedTotal < globalCap) {
    const dmgSkill = (p.skills || []).findIndex((sk, i) => !['heal', 'shield', 'buff', 'dash'].includes(sk.kind) && skillAvail(i));
    if (dmgSkill >= 0 && rng() < 0.5) return skill(dmgSkill);
    const anySkill = (p.skills || []).findIndex((sk, i) => skillAvail(i));
    if (anySkill >= 0 && rng() < 0.35) return skill(anySkill);
  }
  // 火牛阵：只在"赌赢了能直接打死、赌输了也死不了（我 >3 血）"或"绝境搏一把（我 ≤2 且对手 ≤4）"时才用
  const sd = cardIdx(p, 'shandian');
  if (sd >= 0 && ((foe.hp <= 3 && p.hp > 3) || (p.hp <= 2 && foe.hp <= 4))) return play(sd);
  // 9) 狭路相逢：只有「自己手牌多、对方手牌少」才用，否则是自己吃亏
  const xy = cardIdx(p, 'xiayu');
  if (xy >= 0 && p.hand.length > foe.hand.length) return play(xy);
  // 10) 拆判定区（缓兵之计）：对方判定区有牌才用
  const hb = cardIdx(p, 'huanbing');
  if (hb >= 0 && (foe.judge.length > 0 || Object.values(foe.equip).filter(Boolean).length > 0)) return play(hb);
  // 11) 其它锦囊：挑一张"条件满足"的用（随机门限，避免每局一模一样）
  const trickIdx = p.hand.findIndex(x => x.type === 'trick' && x.id !== 'shandian' && x.id !== 'xiayu' && x.id !== 'huanbing');
  if (trickIdx >= 0 && rng() < cfg.trickChance) return play(trickIdx);
  // 12) 还有装备没穿（前面概率没过）
  if (eqIdx >= 0) return play(eqIdx);
  return { type: 'end' };
}

// 身份局 AI：按身份挑目标（君王/相邦打叛军→纵横家；叛军打君王；纵横家先装忠臣再反水）
function identityRoleFoe(state, p) {
  const alive = state.players.filter(o => o.alive !== false && o.id !== p.id);
  if (!alive.length) return null;
  const nearest = (list) => {
    let best = null, bd = 1e9;
    for (const o of list) { const d = cardDistance(state, p, o); if (d < bd) { bd = d; best = o; } }
    return best;
  };
  const lord = state.players.find(o => o.role === 'lord');
  const rebels = alive.filter(o => o.role === 'rebel');
  const schemers = alive.filter(o => o.role === 'schemer');
  const chancellors = alive.filter(o => o.role === 'chancellor');
  if (p.role === 'lord' || p.role === 'chancellor') {
    if (rebels.length) return nearest(rebels);
    if (schemers.length) return nearest(schemers);
    return nearest(alive);                      // 只剩自己人也要打最近的，避免卡住
  }
  if (p.role === 'rebel') {
    if (lord && lord.alive !== false) return lord;
    return nearest(chancellors.length ? chancellors : alive);
  }
  // 纵横家：① 装忠臣（打叛军）② 清场（打相邦）③ 反水（单挑君王）
  if (rebels.length) return nearest(rebels);
  if (chancellors.length) return nearest(chancellors);
  if (lord && lord.alive !== false) return lord;
  return nearest(alive);
}

// 射程内最近的存活玩家（身份局 AI 的回溯目标）
function identityReachableFoe(state, p) {
  let best = null, bd = 1e9;
  const range = attackRange(p);
  for (const o of state.players) {
    if (o.id === p.id || o.alive === false) continue;
    const d = cardDistance(state, p, o);
    if (d <= range && d < bd) { bd = d; best = o; }
  }
  return best;
}

// 身份局 AI 入口：返回可直接喂 setInput 的输入（含 target）
export function identityBotMove(state, pid, opts = {}) {
  const c = state.card;
  const p = state.players.find(x => x.id === pid);
  if (!p || !c || !isIdentity(state) || c.phase === 'over' || p.alive === false) return {};
  // 身份局的"保君王"逻辑：君王血低时，相邦优先把治疗手段给君王（药/护身符/治疗技能）
  if (c.phase === 'play' && (p.role === 'chancellor' || p.role === 'lord')) {
    const lord = state.players.find(x => x.role === 'lord');
    if (lord && lord.alive !== false && lord.id !== p.id && lord.hp < lord.maxHp * 0.4) {
      const mark = c.round + '|' + c.turn;
      if (!p.aiTurn || p.aiTurn.mark !== mark) p.aiTurn = { mark, n: 0 };
      // 一回合只出手一次救君王：否则相邦每回合能把君王奶满，"保君王"变成无敌（实测 4~6 人局君王方 98%/88%）
      if (p.aiTurn.n < (opts.maxPlaysPerTurn || 6) && !p.aiTurn.healedLord) {
        const taoIdx = p.hand.findIndex(x => x.id === 'tao');
        if (taoIdx >= 0) { p.aiTurn.healedLord = true; p.aiTurn.n++; return { type: 'play', idx: taoIdx, target: lord.id }; }
        if (p.cardItems?.ward && !lord.armorTemp) { p.aiTurn.healedLord = true; p.aiTurn.n++; return { type: 'item', item: 'ward', target: lord.id }; }
        const healIdx = (p.skills || []).findIndex((sk, i) => sk.kind === 'heal'
          && !((c.skillsUsed?.[p.id] || []).includes(sk.id) || []).length
          && (((c.skillsUsed?.[p.id]) || []).length < cardSkillGlobalCap(p)));
        if (healIdx >= 0) { p.aiTurn.healedLord = true; p.aiTurn.n++; return { type: 'skill', idx: healIdx, target: lord.id }; }
      }
    }
  }
  const foe = identityRoleFoe(state, p);
  let act = cardBotDecide(state, pid, foe, opts);
  // 卡牌是回合制：空输入（被"节奏节流"挡下）会让这个回合永远结束不了（实测卡死 300 秒）。
  // 所以主决策为空时，用 gap=0 立刻再决策一次，保证每帧都给出一个明确输入。
  if (!act || !act.type) act = cardBotDecide(state, pid, foe, { ...opts, gap: 0 });
  // 身份局特有：按身份选的目标够不着时，用射程内最近的人再试一次；否则双方都够不着就会一直空过回合
  if (!act || !act.type || act.type === 'end') {
    const reach = identityReachableFoe(state, p);
    if (reach && (!foe || reach.id !== foe.id)) {
      const retry = cardBotDecide(state, pid, reach, { ...opts, gap: 0 });
      if (retry && retry.type) act = retry;        // 'end' 也要采纳，否则又变成空输入
    }
  }
  if (!act || !act.type) return act || {};
  if (isIdentity(state) && p.aiTurn && act.type !== 'end') p.aiTurn.n++;
  if (act.type === 'play' && act.idx !== undefined) {
    const card = p.hand[act.idx];
    if (card && CARD_NEEDS_TARGET[card.id] && foe) return { ...act, target: foe.id };
  }
  if (act.type === 'skill' && foe) return { ...act, target: foe.id };
  return act;
}

// ---------------- 快照 ----------------
export function snapshot(state, viewerId = null) {
  if (state.mode === 'card' || state.mode === 'identity') {
    const c = state.card || {};
    return {
      mode: state.mode, phase: c.phase === 'over' ? 'over' : c.phase, t: state.t,
      turn: c.turn, round: c.round, active: c.active,
      winner: c.winner, pending: c.pending ? { ...c.pending, card: undefined } : null,
      players: state.players.map(p => ({
        id: p.id, name: p.name, team: p.team, hp: p.hp, maxHp: p.maxHp,
        dead: p.dead, handCount: p.hand.length, armor: p.armorTemp || 0, stat: p.stat, cardItems: p.cardItems,
        equip: p.equip, judge: p.judge, skipPlay: p.skipPlay,
        avatar: p.avatar, element: p.char.element, state: p.char.state || null, title: p.char.title || null, heroId: p.char.heroId || null, gender: p.char.gender || 'male',
        skills: p.skills?.map(s => ({ id: s.id, name: s.name, desc: s.desc })),
        locks: p.char.skills.filter(s => s.type === 'passive').map(s => s.name),
        hand: p.id === viewerId ? p.hand : null,
        range: attackRange(p), dist: state.players.length > 1 ? cardDistance(state, p, state.players.find(x => x.id !== p.id)) : 1,
        // 技能成长（与 moba 同名同结构）：卡牌里 skillCd = 本回合还能用几次，skillMul = 效果倍率
        skillLv: p.skillLv || {},
        skillCd: cardSkillSheet(p, c, 'cd'),
        skillMul: cardSkillSheet(p, c, 'mul'),
        traps: (p.traps || []).map(x => ({ id: x.id, name: x.name, text: x.text, color: x.color, dmg: x.dmg || 2 })),
        // ---- 身份局专有（card 模式下这些是 undefined，不影响老字段）----
        role: isIdentity(state) ? ((p.id === viewerId || p.roleRevealed) ? p.role : 'hidden') : undefined,
        roleRevealed: isIdentity(state) ? !!p.roleRevealed : undefined,
        roleName: isIdentity(state) ? ((p.id === viewerId || p.roleRevealed) ? IDENTITY_ROLE_NAME(p.role) : '隐藏') : undefined,
        seat: isIdentity(state) ? p.seat : undefined,
        alive: isIdentity(state) ? p.alive !== false : undefined,
        kills: isIdentity(state) ? (p.kills || 0) : undefined,
        targets: isIdentity(state) && p.alive !== false ? state.players.filter(o => o.alive !== false && o.id !== p.id)
          .map(o => ({ id: o.id, dist: cardDistance(state, p, o), inRange: cardDistance(state, p, o) <= attackRange(p) })) : undefined,
        turnBuffs: { range: p.rangeBonus || 0, dmg: p.dmgBonus || 0, guard: p.guardNext || 0, armor: p.armorTemp || 0 },
      })),
      deckCount: c.deck?.length || 0,
      discardCount: c.discard?.length || 0,
      shaUsed: c.shaUsed || 0,
      maxSha: state.players.some(p => p.equip?.weapon?.id === 'crossbow') ? 99 : 1,
      lastFail: c.lastFail || null,
      // 身份局：观战者视角 + 终局阵营
      spectator: isIdentity(state) ? !!(viewerId && state.players.find(x => x.id === viewerId && x.alive === false)) : undefined,
      identity: isIdentity(state) || undefined,
      winnerRole: isIdentity(state) ? (c.winnerRole || null) : undefined,
      aliveCount: isIdentity(state) ? state.players.filter(x => x.alive !== false).length : undefined,
      stats: { ...(c.stats || {}) },
      cardCounts: c.cardCounts || {},
      log: (c.log || []).slice(-8),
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
      kills: p.kills, deaths: p.deaths, cds: p.cds, element: p.char.element, stat: p.stat,
      gold: Math.round(p.gold || 0), upgrades: p.upgrades || {}, skillLv: p.skillLv || {}, streak: p.streak || 0,
      skillCd: skillSheet(p, 'cd'), skillMul: skillSheet(p, 'mul'),
      items: p.items, itemCd: p.itemCd,
      drops: (p.drops || []).map(d => ({ id: d.id, name: d.name, text: d.text, color: d.color, kind: d.kind })),
      teamBuff: p.teamBuff ? {
        kind: p.teamBuff.kind, mul: p.teamBuff.mul, name: p.teamBuff.name,
        text: p.teamBuff.text, color: p.teamBuff.color, until: p.teamBuff.until,
        left: Math.max(0, p.teamBuff.until - state.t),
      } : null,
      combo: p.combo, swing: Math.max(0, p.swingAnim), heavyCd: Math.max(0, 0.85 - (state.t - p.heavyCd)), hurtT: p.hurtT || -9, dashT: p.dodgeAt || -9, castT: p.lastCastAt || -9,
      lightChain: p.lightStreak || 0, perfectDodges: p.perfectDodges || 0,
      dodgeCd: Math.max(0, (p.cds.dash || 0) - state.t),
      stun: state.t < p.stunUntil || p.cc === 'stun',
      skills: p.char.skills.filter(s => s.type !== 'passive').map(s => s.id),
      avatar: p.avatar, sprite: p.sprite, invuln: state.t < p.invulnUntil,
      chaos: p.char.chaos ?? 0.65, bodyRatio: p.char.bodyRatio || 2.2,
      state: p.char.state || null, title: p.char.title || null, heroId: p.char.heroId || null, gender: p.char.gender || 'male',
      recall: p.recallAt ? Math.min(1, (state.t - p.recallAt) / 3.2) : 0,
      bodyColor: p.char.bodyColor, hairColor: p.char.hairColor, skinColor: p.char.skinColor,
    })),
    projectiles: state.projectiles.map(pr => ({ id: pr.id, x: pr.x, y: pr.y, r: pr.r, color: pr.color, owner: pr.owner })),
    lanes: state.lanes || null,
    bushes: state.bushes || null,
    bullet: state.bullet && state.t < state.bullet.until ? {
      owner: state.bullet.owner, until: state.bullet.until, left: state.bullet.until - state.t,
    } : null,
    objective: state.objective ? {
      x: state.objective.x, y: state.objective.y, r: state.objective.r,
      active: state.objective.active, owner: state.objective.owner,
      cap: [state.objective.cap[0], state.objective.cap[1]],
      inside: [state.objective.inside[0], state.objective.inside[1]],
      capture: OBJECTIVE.captureTime, scoreEvery: OBJECTIVE.scoreEvery,
      until: state.objective.until, nextAt: state.objective.nextAt,
      left: state.objective.active ? Math.max(0, state.objective.until - state.t) : 0,
      nextIn: state.objective.active ? 0 : Math.max(0, state.objective.nextAt - state.t),
    } : null,
    structures: (state.structures || []).map(s => ({
      id: s.id, kind: s.kind, team: s.team, x: s.x, y: s.y, r: s.r, lane: s.lane,
      hp: s.hp, maxHp: s.maxHp, dead: s.dead,
    })),
    minions: (state.minions || []).map(m => ({ id: m.id, team: m.team, x: m.x, y: m.y, hp: m.hp, maxHp: m.maxHp, r: m.r })),
    monsters: (state.monsters || []).map(m => ({
      id: m.id, name: m.name, x: m.x, y: m.y, r: m.r, hp: m.hp, maxHp: m.maxHp,
      dead: m.dead, respawnAt: m.respawnAt,
      buff: m.camp?.buff ? { kind: m.camp.buff.kind, name: m.camp.buff.name, text: m.camp.buff.text, color: m.camp.buff.color } : null,
    })),
    zones: state.zones.map(z => ({ x: z.x, y: z.y, r: z.r, color: z.color, at: z.at })),
    events: state.events,
  };
}

export function isOver(state) { return state.phase === 'over'; }
