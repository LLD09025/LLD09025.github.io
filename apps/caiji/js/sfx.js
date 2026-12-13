// 音效合成：全部用 WebAudio 现场生成，不加载任何音频素材。
//
// 硬约定（改这个文件时请保持）：
//   1. 懒初始化：`ac()` 只在第一次真正发声时创建 AudioContext；拿不到（无 window /
//      浏览器没有 AudioContext / 构造被拒）一律返回 null。
//   2. 绝不抛异常：每个发声函数都 `if (!c || muted) return;` + try/catch，
//      上下文不可用时整模块静默降级为「无声」，不能把游戏带崩。
//   3. 音量克制：单发音效 gain 在 0.02~0.10；BGM 总线上限 0.05。
//
// 信号链：  声部 → emit() → bus →[压缩器]→ master(总音量/静音) → destination
//                      └ send(干湿比) → convolver(短混响尾巴) → master
let ctx = null;
let muted = false;   // 静音开关
let master = null;   // 总音量 / 静音
let bus = null;      // 所有声部的汇合点（压缩器之前）

// 混响（给重击、技能、死亡加尾巴）
let revBus = null, revOK = false, revTried = false;

// 事件洪水保护：同一时间窗里最多生成 BUDGET 个声部；同类音效有最小间隔
const BUDGET = 44;
let budget = 0, budgetTimer = null;
const gateMap = new Map();

const nowMs = () => { try { return performance.now(); } catch { return Date.now(); } };
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v)) ? v : d;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function ac() {
  try {
    if (ctx) {
      try {
        if (ctx.state === 'suspended') {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch {}
      return ctx;
    }
    const w = typeof window !== 'undefined' ? window : null;
    if (!w) return null;
    const AC = w.AudioContext || w.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0.0001 : 1;
    master.connect(ctx.destination);
    bus = ctx.createGain();
    bus.gain.value = 1;
    try { // 峰值保护，防止多个音效叠加削波
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -8; comp.knee.value = 6; comp.ratio.value = 4;
      comp.attack.value = 0.004; comp.release.value = 0.12;
      bus.connect(comp); comp.connect(master);
    } catch { bus.connect(master); }
    return ctx;
  } catch { ctx = null; master = null; bus = null; return null; }
}

// 把一条声部接到总线上；send>0 时额外送进混响
function emit(c, node, send, dest) {
  try {
    if (dest) { node.connect(dest); return; }
    node.connect(bus || master || c.destination);
    const amt = num(send, 0);
    if (amt > 0) {
      const r = reverb(c);
      if (r) { const sg = c.createGain(); sg.gain.value = clamp(amt, 0, 1); node.connect(sg); sg.connect(r); }
    }
  } catch {}
}

function reverb(c) {
  if (!revTried) {
    revTried = true;
    try {
      const conv = c.createConvolver();
      const len = Math.max(1, Math.floor(c.sampleRate * 1.0));
      const buf = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      conv.buffer = buf;
      revBus = c.createGain(); revBus.gain.value = 1;
      const wet = c.createGain(); wet.gain.value = 0.4;
      revBus.connect(conv); conv.connect(wet); wet.connect(master || c.destination);
      revOK = true;
    } catch { revBus = null; revOK = false; }
  }
  return revOK ? revBus : null;
}

// 同类音效最小间隔（毫秒）；返回 false 表示这次跳过
function gate(key, gap) {
  try {
    const t = nowMs();
    const p = gateMap.get(key);
    if (p != null && t - p < gap) return false;
    gateMap.set(key, t);
    return true;
  } catch { return true; }
}

// 时间窗内的声部预算
function spend(n = 1) {
  try {
    if (budget + n > BUDGET) return false;
    budget += n;
    if (!budgetTimer) {
      budgetTimer = setTimeout(() => { budget = 0; budgetTimer = null; }, 80);
      if (budgetTimer && budgetTimer.unref) budgetTimer.unref();
    }
    return true;
  } catch { return true; }
}

// 复用的白噪声缓冲区（1 秒），省掉每次发声重新填 buffer
let nbuf = null;
function noiseBuf(c) {
  if (!nbuf || nbuf.sampleRate !== c.sampleRate) {
    nbuf = c.createBuffer(1, Math.floor(c.sampleRate), c.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return nbuf;
}

// 单音（可扫频、可加混响、可指定目标节点）
function tone(o = {}) {
  const c = ac();
  if (!c || muted) return;
  try {
    const dur = clamp(num(o.dur, 0.12), 0.01, 3);
    // 单发音效最高 0.3；接内部节点（BGM 总线）时允许更高，因为后面还压着 0.05 的 BGM 音量
    const gain = clamp(num(o.gain, 0.08), 0, o.dest ? 1 : 0.3);
    const t0 = c.currentTime + Math.max(0, num(o.delay, 0));
    const f0 = clamp(num(o.freq, 440), 20, 18000);
    const f1 = o.to ? clamp(num(o.to, f0), 20, 18000) : 0;
    const osc = c.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f0, t0);
    if (f1) osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = c.createGain();
    const atk = clamp(num(o.attack, 0.012), 0.002, Math.min(0.5, dur));
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    emit(c, g, num(o.send, 0), o.dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  } catch {}
}

// 噪声（低通 / 高通 / 带通，可扫频、可加混响）
function noise(o = {}) {
  const c = ac();
  if (!c || muted) return;
  try {
    const dur = clamp(num(o.dur, 0.1), 0.005, 3);
    const gain = clamp(num(o.gain, 0.08), 0, 0.3);
    const t0 = c.currentTime + Math.max(0, num(o.delay, 0));
    const type = o.type || (o.hp != null ? 'highpass' : 'lowpass');
    const def = type === 'highpass' ? 1400 : 1800;
    const f0 = clamp(num(o.lp != null ? o.lp : o.hp, def), 40, 18000);
    const f1 = o.to ? clamp(num(o.to, f0), 40, 18000) : 0;
    const src = c.createBufferSource();
    src.buffer = noiseBuf(c);
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = clamp(num(o.q, 0.8), 0.1, 24);
    f.frequency.setValueAtTime(f0, t0);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = c.createGain();
    const atk = clamp(num(o.attack, 0.005), 0.001, Math.min(0.3, dur));
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g);
    emit(c, g, num(o.send, 0), o.dest);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  } catch {}
}

// 非谐分音叠加：金属泛音 / 编钟 / 古筝（加法合成，不用采样）
function partials(o = {}) {
  const c = ac();
  if (!c || muted) return;
  try {
    const t0 = c.currentTime + Math.max(0, num(o.delay, 0));
    const f0 = clamp(num(o.f0, 400), 20, 12000);
    const ratios = o.ratios || [1, 1.58, 2.34];
    const gains = o.gains || [1, 0.55, 0.3];
    const dur = clamp(num(o.dur, 0.3), 0.02, 4);
    const gain = clamp(num(o.gain, 0.06), 0, o.dest ? 1 : 0.2);
    const per = num(o.per, 1.8);          // 高阶分音衰减更快
    const type = o.type || 'sine';
    for (let i = 0; i < ratios.length; i++) {
      const pdur = dur * Math.pow(per, -i);
      const pg = gain * num(gains[i], 1 / (i + 1));
      if (pg < 0.004 || pdur < 0.02) continue;
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(clamp(f0 * ratios[i], 20, 18000), t0);
      if (o.detune) osc.detune.value = num(o.detune, 0) * (i + 1);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(pg, t0 + Math.min(0.012, pdur * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + pdur);
      osc.connect(g);
      emit(c, g, num(o.send, 0.16), o.dest);
      osc.start(t0);
      osc.stop(t0 + pdur + 0.03);
    }
  } catch {}
}

export function unlockAudio() { try { ac(); } catch {} }

export function setMuted(v) {
  muted = !!v;
  try {
    const c = ctx;
    if (c && master) {
      const t = c.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
      master.gain.linearRampToValueAtTime(muted ? 0.0001 : 1, t + 0.08);
    }
  } catch {}
}
export function isMuted() { return muted; }

// ---------------- 环境音 BGM：古代战场 ----------------
// 低频持续和声（压迫感） + 风沙底噪 + 古筝/编钟点缀，总线音量压到 0.05
let bgm = null;

export function startBgm() {
  const c = ac();
  if (!c || bgm) return;
  try {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.linearRampToValueAtTime(0.05, c.currentTime + 4);
    g.connect(bus || master || c.destination);
    const nodes = [g];

    // 1) 低频和声：A1 + E2 + A2，轻微失谐做「号角」厚度
    for (const [f, type, lv] of [[55, 'sine', 0.5], [82.5, 'sine', 0.26], [110, 'triangle', 0.13], [55.4, 'sine', 0.16]]) {
      const osc = c.createOscillator(), l = c.createGain();
      osc.type = type; osc.frequency.value = f; l.gain.value = lv;
      osc.connect(l); l.connect(g);
      osc.start();
      nodes.push(osc);
    }
    // 2) 风沙底噪：循环噪声过低通，慢 LFO 起伏
    const wind = c.createBufferSource();
    wind.buffer = noiseBuf(c); wind.loop = true;
    const wf = c.createBiquadFilter();
    wf.type = 'lowpass'; wf.frequency.value = 320; wf.Q.value = 0.6;
    const wg = c.createGain(); wg.gain.value = 0.1;
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 0.07; lg.gain.value = 0.05;
    lfo.connect(lg); lg.connect(wg.gain);
    wind.connect(wf); wf.connect(wg); wg.connect(g);
    wind.start(); lfo.start();
    nodes.push(wind, lfo);

    // 3) 古筝（谐波加法）+ 编钟（非谐分音）点缀，五声音阶
    const PENTA = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26];
    const pluck = () => {
      if (!bgm) return;
      try {
        const f = PENTA[Math.floor(Math.random() * PENTA.length)];
        partials({ f0: f, ratios: [1, 2, 3, 4, 5], gains: [1, 0.42, 0.22, 0.12, 0.07],
          dur: 1.7, gain: 0.5, per: 1.9, type: 'triangle', send: 0, dest: g });
        tone({ freq: f / 2, to: f / 2, type: 'sine', dur: 1.9, gain: 0.16, attack: 0.02, send: 0, dest: g });
      } catch {}
      bgm.timer = setTimeout(pluck, 1900 + Math.random() * 3200);
    };
    const bell = () => {
      if (!bgm) return;
      try {
        partials({ f0: PENTA[Math.floor(Math.random() * 3)], ratios: [1, 2.76, 5.4, 8.93],
          gains: [1, 0.5, 0.28, 0.16], dur: 2.6, gain: 0.3, per: 2.1, send: 0, dest: g });
      } catch {}
      bgm.bellTimer = setTimeout(bell, 8000 + Math.random() * 9000);
    };

    bgm = { gain: g, nodes, timer: null, bellTimer: null };
    bgm.timer = setTimeout(pluck, 900);
    bgm.bellTimer = setTimeout(bell, 6000);
  } catch { bgm = null; }
}

export function stopBgm() {
  const old = bgm;
  bgm = null;
  if (!old) return;
  try {
    const c = ctx;
    if (c && old.gain) {
      const t = c.currentTime;
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), t);
      old.gain.gain.linearRampToValueAtTime(0.0001, t + 0.5);
    }
  } catch {}
  try { if (old.timer) clearTimeout(old.timer); } catch {}
  try { if (old.bellTimer) clearTimeout(old.bellTimer); } catch {}
  setTimeout(() => {
    try {
      for (const n of old.nodes) {
        try { if (n.stop) n.stop(); } catch {}
        try { if (n.disconnect) n.disconnect(); } catch {}
      }
      try { old.gain.disconnect(); } catch {}
    } catch {}
  }, 700);
}

export function bgmPlaying() { return !!bgm; }

// ---------------- 音效表 ----------------
export const sfx = {
  // —— 界面 / 通用 ——
  ui() {
    if (!gate('ui', 45)) return;
    noise({ dur: 0.012, gain: 0.03, hp: 3600 });
    tone({ freq: 520, to: 700, type: 'triangle', dur: 0.05, gain: 0.05, attack: 0.004 });
  },

  // —— 命中：短促「啪」，带噪声成分（不是纯正弦） ——
  hit(crit) {
    if (crit) return sfx.crit();
    if (!gate('hit', 26)) return;
    if (!spend(3)) return;
    noise({ dur: 0.045, gain: 0.085, type: 'bandpass', lp: 2400, q: 0.9, send: 0.1 });  // 击体的「啪」
    noise({ dur: 0.012, gain: 0.05, hp: 3400 });                                        // 极短瞬态（点击感）
    tone({ freq: 190, to: 62, type: 'square', dur: 0.07, gain: 0.06 });                 // 中频闷实感
  },

  // —— 暴击：更重更低 + 金属泛音 ——
  crit() {
    if (!gate('crit', 55)) return;
    if (!spend(5)) return;
    noise({ dur: 0.09, gain: 0.09, lp: 1500, send: 0.18 });                             // 更重的噪声体
    tone({ freq: 130, to: 38, type: 'square', dur: 0.16, gain: 0.09, send: 0.12 });     // 低频下坠
    partials({ f0: 300, ratios: [1, 1.58, 2.34], gains: [1, 0.55, 0.3],
      dur: 0.34, gain: 0.055, per: 1.7, send: 0.25 });                                   // 金属泛音
  },

  // 供外部直接取用的别名（重击 / 普通命中）
  heavy() {
    if (!gate('heavy', 70)) return;
    if (!spend(3)) return;
    tone({ freq: 120, to: 36, type: 'sine', dur: 0.3, gain: 0.1, attack: 0.006, send: 0.4 }); // 低频冲击
    noise({ dur: 0.2, gain: 0.09, lp: 700, send: 0.35 });                                       // 尘土
    partials({ f0: 150, ratios: [1, 1.72, 2.68], gains: [1, 0.4, 0.2],
      dur: 0.5, gain: 0.04, per: 1.6, send: 0.5 });                                             // 混响尾巴上的余音
  },
  lightHit() {
    if (!gate('hit', 26)) return;
    if (!spend(2)) return;
    noise({ dur: 0.03, gain: 0.07, type: 'bandpass', lp: 3000, q: 1, send: 0.1 });
    tone({ freq: 230, to: 90, type: 'triangle', dur: 0.05, gain: 0.05 });
  },

  // —— 技能释放：按元素区分音色 ——
  cast(el) {
    const key = typeof el === 'string' ? el : '';
    if (!gate('cast' + key, 55)) return;
    if (!spend(6)) return;
    switch (key) {
      case 'fire':   // 噪声爆燃
        noise({ dur: 0.34, gain: 0.09, type: 'lowpass', lp: 1800, to: 260, send: 0.25 });
        noise({ dur: 0.08, gain: 0.05, hp: 2600 });
        tone({ freq: 90, to: 48, type: 'sawtooth', dur: 0.3, gain: 0.07, send: 0.2 });
        break;
      case 'water':  // 下滑音
        tone({ freq: 720, to: 240, type: 'sine', dur: 0.3, gain: 0.075, send: 0.25 });
        noise({ dur: 0.26, gain: 0.05, type: 'bandpass', lp: 1500, to: 500, q: 3, send: 0.2 });
        break;
      case 'wind':   // 呼啸噪声
        noise({ dur: 0.42, gain: 0.07, type: 'bandpass', lp: 700, to: 2600, q: 6, send: 0.3 });
        tone({ freq: 440, to: 900, type: 'sine', dur: 0.3, gain: 0.03, send: 0.2 });
        break;
      case 'thunder': // 噼啪噪点
        noise({ dur: 0.05, gain: 0.08, hp: 3800 });
        noise({ dur: 0.09, gain: 0.06, hp: 2600, delay: 0.06 });
        tone({ freq: 1400, to: 240, type: 'square', dur: 0.14, gain: 0.05, send: 0.2 });
        break;
      case 'earth':  // 低沉撞击
        tone({ freq: 110, to: 42, type: 'sine', dur: 0.26, gain: 0.1, attack: 0.004, send: 0.35 });
        noise({ dur: 0.18, gain: 0.07, lp: 420, send: 0.3 });
        break;
      case 'light':  // 明亮和弦
        [0, 4, 7].forEach((semi, i) => tone({
          freq: 659.26 * Math.pow(2, semi / 12), type: 'triangle',
          dur: 0.3, gain: 0.05, delay: i * 0.045, send: 0.35,
        }));
        partials({ f0: 1318.5, ratios: [1, 2, 3], gains: [1, 0.4, 0.2], dur: 0.6, gain: 0.03, send: 0.4 });
        break;
      case 'dark':   // 低沉嗡鸣
        tone({ freq: 70, to: 58, type: 'sawtooth', dur: 0.7, gain: 0.055, attack: 0.05, send: 0.35 });
        tone({ freq: 70.6, to: 59, type: 'sawtooth', dur: 0.7, gain: 0.045, attack: 0.06, send: 0.35 });
        tone({ freq: 45, type: 'sine', dur: 0.75, gain: 0.05, attack: 0.05, send: 0.2 });
        break;
      default:
        tone({ freq: 420, to: 700, type: 'sawtooth', dur: 0.16, gain: 0.06, send: 0.2 });
        noise({ dur: 0.1, gain: 0.05, lp: 2400, send: 0.15 });
    }
  },

  heal() {
    if (!gate('heal', 80)) return;
    tone({ freq: 620, to: 930, type: 'sine', dur: 0.24, gain: 0.06, send: 0.3 });
    tone({ freq: 930, to: 1240, type: 'triangle', dur: 0.28, gain: 0.04, delay: 0.07, send: 0.3 });
    partials({ f0: 1244, ratios: [1, 2], gains: [1, 0.4], dur: 0.5, gain: 0.022, send: 0.35 });
  },

  // —— 死亡：下行滑音 ——
  death() {
    if (!gate('death', 60)) return;
    if (!spend(3)) return;
    tone({ freq: 300, to: 45, type: 'sawtooth', dur: 0.45, gain: 0.1, send: 0.3 });
    noise({ dur: 0.32, gain: 0.07, lp: 1100, to: 300, send: 0.3 });
    tone({ freq: 150, to: 40, type: 'sine', dur: 0.5, gain: 0.05, delay: 0.04, send: 0.3 });
  },

  // —— 击杀：下行两声闷响 + 噪声 ——
  kill() {
    if (!gate('kill', 60)) return;
    if (!spend(3)) return;
    tone({ freq: 210, to: 130, type: 'square', dur: 0.11, gain: 0.08 });
    tone({ freq: 150, to: 70, type: 'square', dur: 0.14, gain: 0.09, delay: 0.1, send: 0.2 });
    noise({ dur: 0.18, gain: 0.07, lp: 900, to: 400, send: 0.25 });
  },

  // —— 连杀播报：上行琶音，n 越大音越高、越激昂 ——
  // n=2 两音；n=3 三音；n>=4 四音；n>=6（超神）再加一层高八度长音
  streak(n) {
    const k = clamp(Math.round(num(n, 2)), 2, 12);
    if (!gate('streak' + k, 120)) return;
    if (!spend(6)) return;
    const roots = [523.25, 587.33, 659.26, 783.99, 880, 987.77];  // C5 D5 E5 G5 A5 B5
    const root = roots[Math.min(k - 2, roots.length - 1)];
    const steps = k <= 2 ? [0, 7] : k === 3 ? [0, 4, 7] : [0, 4, 7, 12];
    steps.forEach((semi, i) => {
      const f = root * Math.pow(2, semi / 12);
      const g = 0.05 + Math.min(0.03, (k - 2) * 0.008);           // 越杀越响（0.05 → 0.08）
      tone({ freq: f, to: f * 1.02, type: 'triangle', dur: 0.16 + k * 0.012,
        gain: g, delay: i * 0.075, send: 0.3 });
      partials({ f0: f * 2, ratios: [1, 2.76, 5.4], gains: [1, 0.35, 0.18],
        dur: 0.5, gain: 0.022, delay: i * 0.075, send: 0.35, dest: undefined });   // 编钟味
    });
    if (k >= 6) {  // 超神：长音余韵
      tone({ freq: root * 2, to: root * 2, type: 'sine', dur: 1.1, gain: 0.045,
        delay: steps.length * 0.075 + 0.05, send: 0.45 });
    }
    if (k >= 4) noise({ dur: 0.3, gain: 0.045, type: 'bandpass', lp: 900, to: 3000, q: 4, send: 0.3 });
  },

  // —— 完美闪避：「嗖」+ 低频「嗡」（子弹时间） ——
  dodge() {
    if (!gate('dodge', 90)) return;
    noise({ dur: 0.13, gain: 0.06, type: 'bandpass', lp: 2600, to: 700, q: 5, send: 0.2 });
    tone({ freq: 520, to: 210, type: 'triangle', dur: 0.16, gain: 0.05, send: 0.2 });
    tone({ freq: 72, to: 66, type: 'sine', dur: 0.55, gain: 0.055, attack: 0.05, delay: 0.03, send: 0.15 });
  },

  // —— 旗鼓占领：上行三音（胜利感） ——
  pickup() {
    if (!gate('pickup', 100)) return;
    [0, 4, 7].forEach((semi, i) => tone({
      freq: 587.33 * Math.pow(2, semi / 12), type: 'triangle',
      dur: 0.2, gain: 0.06, delay: i * 0.11, send: 0.3,
    }));
    partials({ f0: 1174.7, ratios: [1, 2, 3], gains: [1, 0.45, 0.22], dur: 0.7, gain: 0.025, send: 0.4 });
  },

  // —— 团队增益：温暖持续和弦，两层正弦缓慢上扬 ——
  buff() {
    if (!gate('buff', 120)) return;
    tone({ freq: 196, to: 233.08, type: 'sine', dur: 0.8, gain: 0.05, attack: 0.12, send: 0.3 });
    tone({ freq: 293.66, to: 349.23, type: 'sine', dur: 0.85, gain: 0.045, attack: 0.14, delay: 0.04, send: 0.35 });
    tone({ freq: 440, to: 466.16, type: 'triangle', dur: 0.9, gain: 0.028, attack: 0.18, delay: 0.08, send: 0.4 });
  },

  // —— 买强化 / 技能升级：清脆的两声上行（硬币 / 编钟） ——
  upgrade() {
    if (!gate('upgrade', 60)) return;
    partials({ f0: 1318.5, ratios: [1, 2.76, 5.4], gains: [1, 0.45, 0.22],
      dur: 0.42, gain: 0.055, per: 1.8, send: 0.3 });
    partials({ f0: 1975.5, ratios: [1, 2.76, 5.4], gains: [1, 0.4, 0.2],
      dur: 0.5, gain: 0.045, delay: 0.1, per: 1.8, send: 0.35 });
    noise({ dur: 0.03, gain: 0.035, hp: 5000, delay: 0.1 });
  },

  // —— 挥击 / 打空 ——
  swing(heavy, step = 0) {
    if (heavy) sfx.heavy();
    const st = clamp(Math.round(num(step, 0)), 0, 5);
    if (!gate('swing' + st, 40)) return;
    noise({
      dur: heavy ? 0.15 : 0.075, gain: heavy ? 0.08 : 0.06,
      type: 'bandpass', lp: heavy ? 700 : 1500 + st * 180, q: heavy ? 2 : 3,
      to: heavy ? 260 : 500 + st * 220, send: heavy ? 0.25 : 0.12,
    });
    if (!heavy) tone({ freq: 400 + st * 90, to: 170, type: 'sawtooth', dur: 0.06, gain: 0.045, send: 0.1 });
  },

  whiff() {
    if (!gate('whiff', 55)) return;
    noise({ dur: 0.08, gain: 0.045, type: 'bandpass', lp: 1500, to: 500, q: 3, send: 0.1 });
    tone({ freq: 260, to: 120, type: 'sine', dur: 0.07, gain: 0.025 });
  },

  dash() {
    if (!gate('dash', 45)) return;
    noise({ dur: 0.14, gain: 0.06, type: 'bandpass', lp: 900, to: 3000, q: 2, send: 0.15 });
    tone({ freq: 280, to: 540, type: 'triangle', dur: 0.11, gain: 0.04, send: 0.15 });
  },

  bolt() {
    if (!gate('bolt', 40)) return;
    tone({ freq: 980, to: 240, type: 'square', dur: 0.12, gain: 0.05, send: 0.15 });
    noise({ dur: 0.1, gain: 0.05, hp: 2800, send: 0.15 });
  },

  break() {
    if (!gate('break', 90)) return;
    noise({ dur: 0.4, gain: 0.1, type: 'lowpass', lp: 1200, to: 320, send: 0.45 });
    tone({ freq: 140, to: 42, type: 'sawtooth', dur: 0.4, gain: 0.09, send: 0.35 });
    for (let i = 0; i < 3; i++) noise({ dur: 0.05, gain: 0.035, hp: 2000, delay: 0.05 + i * 0.07, send: 0.3 });
  },

  item() {
    if (!gate('item', 60)) return;
    tone({ freq: 520, to: 880, type: 'triangle', dur: 0.16, gain: 0.055, send: 0.25 });
    tone({ freq: 780, to: 1180, type: 'sine', dur: 0.2, gain: 0.04, delay: 0.06, send: 0.3 });
    partials({ f0: 1560, ratios: [1, 2, 3], gains: [1, 0.4, 0.2], dur: 0.4, gain: 0.02, send: 0.3 });
  },

  wave() {
    if (!gate('wave', 60)) return;
    tone({ freq: 220, to: 340, type: 'triangle', dur: 0.26, gain: 0.055, send: 0.3 });
    tone({ freq: 330, to: 460, type: 'triangle', dur: 0.26, gain: 0.045, delay: 0.08, send: 0.3 });
    noise({ dur: 0.3, gain: 0.04, type: 'bandpass', lp: 500, to: 2000, q: 3, send: 0.25 });
  },

  towerHit() {
    if (!gate('tower', 60)) return;
    tone({ freq: 170, to: 80, type: 'square', dur: 0.11, gain: 0.07, send: 0.25 });
    noise({ dur: 0.09, gain: 0.05, lp: 700, send: 0.2 });
  },

  // —— 卡牌 ——
  card() {
    if (!gate('card', 40)) return;
    noise({ dur: 0.04, gain: 0.04, type: 'bandpass', lp: 2600, q: 2, send: 0.05 });
    tone({ freq: 760, to: 940, type: 'triangle', dur: 0.06, gain: 0.035 });
  },
  deal() {
    if (!gate('deal', 35)) return;
    noise({ dur: 0.05, gain: 0.045, hp: 3000, send: 0.05 });
    tone({ freq: 900, to: 1200, type: 'triangle', dur: 0.05, gain: 0.03 });
  },
  drawCard() {
    if (!gate('drawCard', 40)) return;
    noise({ dur: 0.08, gain: 0.05, type: 'bandpass', lp: 2400, to: 4200, q: 2, send: 0.08 });
    tone({ freq: 780, to: 1000, type: 'triangle', dur: 0.06, gain: 0.04 });
  },
  play() {
    if (!gate('play', 45)) return;
    noise({ dur: 0.11, gain: 0.075, type: 'bandpass', lp: 2000, q: 1.2, send: 0.1 });
    tone({ freq: 420, to: 220, type: 'triangle', dur: 0.12, gain: 0.055, send: 0.15 });
  },
  playCard() {
    if (!gate('playCard', 45)) return;
    noise({ dur: 0.1, gain: 0.06, type: 'bandpass', lp: 1800, q: 1.2, send: 0.1 });
    tone({ freq: 560, to: 760, type: 'triangle', dur: 0.1, gain: 0.05, send: 0.15 });
  },
  turn() {
    if (!gate('turn', 120)) return;
    tone({ freq: 392, type: 'sine', dur: 0.2, gain: 0.05, send: 0.3 });
    tone({ freq: 523.25, type: 'sine', dur: 0.24, gain: 0.045, delay: 0.1, send: 0.3 });
    partials({ f0: 784, ratios: [1, 2.76], gains: [1, 0.4], dur: 0.6, gain: 0.02, send: 0.35 });
  },

  // —— 胜负 ——
  win() {
    [523.25, 659.26, 783.99, 1046.5].forEach((f, i) => {
      tone({ freq: f, type: 'triangle', dur: 0.2, gain: 0.075, delay: i * 0.09, send: 0.3 });
      partials({ f0: f, ratios: [1, 2, 3], gains: [1, 0.35, 0.18], dur: 0.9, gain: 0.02, delay: i * 0.09, send: 0.4 });
    });
  },
  lose() {
    [392, 330, 262].forEach((f, i) => tone({
      freq: f, to: f * 0.98, type: 'sine', dur: 0.26, gain: 0.07, delay: i * 0.12, send: 0.3,
    }));
    tone({ freq: 98, to: 88, type: 'sine', dur: 0.9, gain: 0.05, attack: 0.1, delay: 0.3, send: 0.35 });
  },
};

/** 自检用：把音效表里所有函数名列出来 */
export function listSfx() {
  try { return Object.keys(sfx); } catch { return []; }
}

/** 自检用：读一眼当前输出电平（毫瓦表），拿不到上下文时 ok:false */
let probeAn = null;
export function probe() {
  try {
    const c = ac();
    if (!c || !master) return { ok: false, state: 'none', rms: 0, peak: 0, muted, bgm: !!bgm };
    if (!probeAn || probeAn.context !== c) { probeAn = c.createAnalyser(); probeAn.fftSize = 1024; master.connect(probeAn); }
    const n = 1024;
    const buf = new Float32Array(n);
    probeAn.getFloatTimeDomainData(buf);
    let sum = 0, peak = 0;
    for (let i = 0; i < n; i++) { const v = buf[i]; sum += v * v; const a = v < 0 ? -v : v; if (a > peak) peak = a; }
    return {
      ok: true, state: c.state, time: c.currentTime,
      rms: Math.sqrt(sum / n), peak, muted, bgm: !!bgm,
    };
  } catch { return { ok: false, state: 'err', rms: 0, peak: 0, muted, bgm: !!bgm }; }
}
