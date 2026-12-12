/* ============================================================
   扒谱引擎 · 单声部旋律转录
   - 基频检测：YIN（差分函数 + 累积均值归一化）
   - 音符分段：音高跳变 + 能量门限
   - 节拍：能量包络自相关
   - 调性：音高直方图 × 24 个大小调模板
   - 音色：频谱质心 / 谐波比 / 起音斜率 → 启发式分类
   纯后端无依赖，全部在浏览器里跑。
   ============================================================ */
(function (global) {
  'use strict';

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const SOLFA = ['1', '#1', '2', '#2', '3', '4', '#4', '5', '#5', '6', '#6', '7'];

  /* ---------------- 降采样（简单抗混叠：先平均） ---------------- */
  function downsample(x, from, to) {
    if (to >= from) return x;
    const ratio = from / to;
    const n = Math.floor(x.length / ratio);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = Math.floor(i * ratio);
      const e = Math.min(x.length, Math.floor((i + 1) * ratio));
      let sum = 0;
      for (let j = s; j < e; j++) sum += x[j];
      out[i] = sum / Math.max(1, e - s);
    }
    return out;
  }

  /* ---------------- YIN 基频估计 ---------------- */
  function yin(frame, sr, fmin, fmax, threshold) {
    const n = frame.length;
    const tauMin = Math.max(2, Math.floor(sr / fmax));
    const tauMax = Math.min(n - 2, Math.floor(sr / fmin));
    const d = new Float32Array(tauMax + 1);

    for (let tau = tauMin; tau <= tauMax; tau++) {
      let sum = 0;
      const lim = n - tau;
      for (let i = 0; i < lim; i++) {
        const diff = frame[i] - frame[i + tau];
        sum += diff * diff;
      }
      d[tau] = sum;
    }
    // 累积均值归一化
    const cmnd = new Float32Array(tauMax + 1);
    let running = 0;
    cmnd[0] = 1;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      running += d[tau];
      cmnd[tau] = running > 0 ? d[tau] * (tau - tauMin + 1) / running : 1;
    }
    // 第一个低于阈值的谷
    let best = -1;
    for (let tau = tauMin + 1; tau < tauMax; tau++) {
      if (cmnd[tau] < threshold && cmnd[tau] <= cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1]) {
        best = tau;
        break;
      }
    }
    if (best < 0) {
      // 退而求其次：全局最小
      let mv = 1, mi = -1;
      for (let tau = tauMin + 1; tau < tauMax; tau++) {
        if (cmnd[tau] < mv) { mv = cmnd[tau]; mi = tau; }
      }
      if (mi < 0 || mv > 0.5) return { f0: 0, conf: 0 };
      best = mi;
    }
    // 抛物线插值细化
    let tau = best;
    if (best > tauMin && best < tauMax) {
      const y0 = cmnd[best - 1], y1 = cmnd[best], y2 = cmnd[best + 1];
      const denom = 2 * (2 * y1 - y0 - y2);
      if (Math.abs(denom) > 1e-9) tau = best + (y2 - y0) / denom;
    }
    return { f0: sr / tau, conf: Math.max(0, 1 - cmnd[best]) };
  }

  /* ---------------- 简易 FFT（用于频谱特征） ---------------- */
  function fftMag(sig) {
    const n = 1 << Math.floor(Math.log2(sig.length));
    const re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 0; i < n; i++) re[i] = sig[i];
    // bit reversal
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const ur = re[i + k], ui = im[i + k];
          const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
          const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
          re[i + k] = ur + vr; im[i + k] = ui + vi;
          re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
          const ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
    const mag = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) mag[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
    return mag;
  }

  /* ---------------- 主流程 ---------------- */
  function analyze(L, R, sr, onProgress) {
    const mono = new Float32Array(L.length);
    for (let i = 0; i < L.length; i++) mono[i] = (L[i] + R[i]) * 0.5;

    const target = 11025;
    const x = downsample(mono, sr, target);
    const srr = Math.min(sr, target);

    const frame = 1024, hop = 128;
    const frames = Math.max(0, Math.floor((x.length - frame) / hop));
    if (frames < 4) return { ok: false, error: '音频太短' };

    // 全局能量参考
    let peak = 0;
    for (let i = 0; i < x.length; i += 7) peak = Math.max(peak, Math.abs(x[i]));
    const gate = Math.max(0.004, peak * 0.06);

    const pitches = new Float32Array(frames);
    const confs = new Float32Array(frames);
    const energy = new Float32Array(frames);
    const centroid = new Float32Array(frames);
    const harmonic = new Float32Array(frames);

    for (let f = 0; f < frames; f++) {
      const off = f * hop;
      let e = 0;
      for (let i = 0; i < frame; i++) e += x[off + i] * x[off + i];
      energy[f] = Math.sqrt(e / frame);

      if (energy[f] < gate) { pitches[f] = 0; confs[f] = 0; continue; }

      const win = new Float32Array(frame);
      for (let i = 0; i < frame; i++) {
        const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (frame - 1));
        win[i] = x[off + i] * w;
      }
      const y = yin(win, srr, 65, 1100, 0.14);
      pitches[f] = y.conf > 0.25 ? y.f0 : 0;
      confs[f] = y.conf;

      if (f % 3 === 0) {
        const mag = fftMag(win);
        let num = 0, den = 0;
        for (let i = 1; i < mag.length; i++) { num += i * mag[i]; den += mag[i]; }
        const binHz = srr / (mag.length * 2);
        centroid[f] = den > 0 ? (num / den) * binHz : 0;
        // 谐波能量占比：以检测到的 f0 为准，看 2f/3f/4f 处是否有能量
        if (pitches[f] > 0) {
          let hsum = 0, total = 0;
          for (let i = 1; i < mag.length; i++) total += mag[i];
          for (let h = 1; h <= 4; h++) {
            const bin = Math.round(pitches[f] * h / binHz);
            for (let d = -2; d <= 2; d++) {
              const k = bin + d;
              if (k > 0 && k < mag.length) hsum += mag[k];
            }
          }
          harmonic[f] = total > 0 ? Math.min(1, hsum / total) : 0;
        }
      } else {
        centroid[f] = centroid[f - 1];
        harmonic[f] = harmonic[f - 1];
      }
      if (onProgress && f % 200 === 0) onProgress(f / frames);
    }

    // 中值滤波去掉八度跳变噪声
    const smoothed = new Float32Array(frames);
    for (let f = 0; f < frames; f++) {
      const seg = [];
      for (let k = -3; k <= 3; k++) {
        const i = f + k;
        if (i >= 0 && i < frames && pitches[i] > 0) seg.push(pitches[i]);
      }
      seg.sort((a, b) => a - b);
      smoothed[f] = seg.length ? seg[Math.floor(seg.length / 2)] : 0;
    }

    // 转 MIDI，分段
    const hopSec = hop / srr;
    const raw = [];
    let cur = null;
    for (let f = 0; f < frames; f++) {
      const p = smoothed[f];
      const midi = p > 0 ? Math.round(69 + 12 * Math.log2(p / 440)) : 0;
      if (!midi) {
        if (cur && cur.frames >= 3) raw.push(cur);
        cur = null;
        continue;
      }
      if (cur && cur.midi === midi && cur.last === midi) {
        // 同一个音高：靠能量凹陷判断是不是「重复音」
        if (energy[f] < cur.peak * 0.45) {
          cur.dip++;
          if (cur.dip >= 2) {          // 两帧明显掉能量 → 断成两个音
            raw.push(cur);
            cur = { midi: midi, last: midi, start: f * hopSec, frames: 1, peak: energy[f], dip: 0 };
            continue;
          }
        } else {
          cur.dip = 0;
          cur.peak = Math.max(cur.peak, energy[f]);
          cur.frames++;
        }
      } else if (cur && Math.abs(cur.midi - midi) <= 1 && cur.frames < 2) {
        cur.midi = midi; cur.last = midi; cur.frames++;
        cur.peak = Math.max(cur.peak || 0, energy[f]);
      } else {
        if (cur && cur.frames >= 3) raw.push(cur);
        cur = { midi: midi, last: midi, start: f * hopSec, frames: 1, peak: energy[f], dip: 0 };
      }
    }
    if (cur && cur.frames >= 3) raw.push(cur);

    // 合并过短音符（< 90ms）到邻居
    const merged = [];
    for (const n of raw) {
      const dur = n.frames * hopSec;
      if (dur < 0.09 && merged.length && Math.abs(merged[merged.length - 1].midi - n.midi) <= 1) {
        merged[merged.length - 1].dur += dur;
        continue;
      }
      merged.push({ midi: n.midi, start: n.start, dur: Math.max(0.08, dur) });
    }

    // 节拍估计
    const bpm = estimateBpm(energy, hopSec) || 90;

    // 量化到 16 分音符
    const step = 60 / bpm / 4;
    const notes = merged.map(n => {
      const startStep = Math.max(0, Math.round(n.start / step));
      const lenStep = Math.max(1, Math.round(n.dur / step));
      return { midi: n.midi, startStep: startStep, lenStep: lenStep, start: n.start, dur: n.dur };
    }).filter(n => n.lenStep >= 1);

    // 调性
    const key = detectKey(notes);

    // 音色猜测
    const inst = guessInstrument(centroid, harmonic, energy, hopSec);

    // 和弦
    let chords = [];
    try { chords = detectChords(x, srr, bpm, L.length / sr); } catch (e) { }

    return {
      ok: true, bpm: bpm, key: key, notes: notes, inst: inst, chords: chords,
      duration: L.length / sr,
      avgCentroid: median(centroid), avgHarmonic: median(harmonic)
    };
  }

  function median(arr) {
    const a = Array.prototype.slice.call(arr).filter(v => v > 0).sort((x, y) => x - y);
    if (!a.length) return 0;
    return a[Math.floor(a.length / 2)];
  }

  function estimateBpm(energy, hopSec) {
    // 能量包络自相关，取 60-180 BPM 的最佳 lag
    const n = energy.length;
    if (n < 40) return 0;
    let mean = 0;
    for (let i = 0; i < n; i++) mean += energy[i];
    mean /= n;
    const e = new Float32Array(n);
    for (let i = 0; i < n; i++) e[i] = Math.max(0, energy[i] - mean);

    const minBpm = 60, maxBpm = 180;
    const lagMin = Math.max(2, Math.floor(60 / (maxBpm * hopSec)));
    const lagMax = Math.min(n - 2, Math.floor(60 / (minBpm * hopSec)));
    let bestLag = 0, bestVal = 0;
    for (let lag = lagMin; lag <= lagMax; lag++) {
      let s = 0;
      for (let i = 0; i + lag < n; i++) s += e[i] * e[i + lag];
      s /= (n - lag);
      if (s > bestVal) { bestVal = s; bestLag = lag; }
    }
    if (!bestLag) return 0;
    let bpm = 60 / (bestLag * hopSec);
    while (bpm < 70) bpm *= 2;
    while (bpm > 180) bpm /= 2;
    return Math.round(bpm);
  }

  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const MINOR = [0, 2, 3, 5, 7, 8, 10];
  function detectKey(notes) {
    const hist = new Array(12).fill(0);
    notes.forEach(n => { hist[((n.midi % 12) + 12) % 12] += n.lenStep || 1; });
    const total = hist.reduce((a, b) => a + b, 0) || 1;
    let best = { score: -1e9, root: 0, minor: false };
    for (let root = 0; root < 12; root++) {
      for (const minor of [false, true]) {
        const tpl = minor ? MINOR : MAJOR;
        let sc = 0;
        for (let i = 0; i < 12; i++) {
          const rel = (i - root + 12) % 12;
          const w = tpl.indexOf(rel) >= 0 ? 1 : -0.55;
          sc += hist[i] / total * w;
        }
        sc += hist[root] / total * 0.6;  // 主音加权
        if (sc > best.score) best = { score: sc, root: root, minor: minor };
      }
    }
    return { root: best.root, minor: best.minor, name: NOTE_NAMES[best.root] + (best.minor ? 'm' : '') };
  }

  /* 频谱启发式：给个「大概像什么」，不是精确分类 */
  function guessInstrument(centroid, harmonic, energy, hopSec) {
    const c = median(centroid);
    const h = median(harmonic);
    // 起音斜率：能量上升的平均速度
    let rise = 0, cnt = 0;
    for (let i = 1; i < energy.length; i++) {
      const d = energy[i] - energy[i - 1];
      if (d > 0.002) { rise += d / hopSec; cnt++; }
    }
    rise = cnt ? rise / cnt : 0;

    if (c < 900 && h > 0.45) return { label: '贝斯 / 低音乐器', conf: 0.55, centroid: c, harmonic: h };
    if (c > 3200 && h < 0.35) return { label: '打击乐 / 噪声类', conf: 0.5, centroid: c, harmonic: h };
    if (h > 0.6 && c < 2200) return { label: '人声 / 吹奏类', conf: 0.5, centroid: c, harmonic: h };
    if (h > 0.5 && c >= 2200) return { label: '弦乐 / 钢琴类', conf: 0.45, centroid: c, harmonic: h };
    if (h < 0.4 && c > 1500) return { label: '合成器 / 电声', conf: 0.45, centroid: c, harmonic: h };
    return { label: '不太确定（混合或含噪）', conf: 0.3, centroid: c, harmonic: h };
  }

  /* ---------------- 和弦识别（chroma + 模板匹配） ---------------- */
  const CHORD_TPL = [
    { suf: '', notes: [0, 4, 7], w: 1.00 },
    { suf: 'm', notes: [0, 3, 7], w: 1.00 },
    { suf: '7', notes: [0, 4, 7, 10], w: 0.86 },
    { suf: 'm7', notes: [0, 3, 7, 10], w: 0.86 },
    { suf: 'maj7', notes: [0, 4, 7, 11], w: 0.86 }
  ];

  function chromaOf(x, srr, offset, size) {
    const n = 1 << Math.floor(Math.log2(size));
    const frame = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      frame[i] = (x[offset + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
    }
    const mag = fftMag(frame);
    const ch = new Float32Array(12);
    const binHz = srr / (mag.length * 2);
    for (let i = 2; i < mag.length; i++) {
      const f = i * binHz;
      if (f < 65 || f > 2500) continue;
      const midi = Math.round(69 + 12 * Math.log2(f / 440));
      const pc = ((midi % 12) + 12) % 12;
      ch[pc] += mag[i] * mag[i];
    }
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += ch[i];
    if (sum > 0) for (let i = 0; i < 12; i++) ch[i] /= sum;
    return ch;
  }

  function matchChord(chroma) {
    let best = { score: -1, name: '', root: 0, suf: '' };
    for (let root = 0; root < 12; root++) {
      for (const tpl of CHORD_TPL) {
        let inSum = 0, outSum = 0;
        for (let pc = 0; pc < 12; pc++) {
          const rel = (pc - root + 12) % 12;
          if (tpl.notes.indexOf(rel) >= 0) inSum += chroma[pc];
          else outSum += chroma[pc];
        }
        const sc = (inSum - outSum * 0.65 + chroma[root] * 0.25) * (tpl.w || 1);
        if (sc > best.score) {
          best = { score: sc, name: NOTE_NAMES[root] + tpl.suf, root: root, suf: tpl.suf };
        }
      }
    }
    return best.score > 0.05 ? best : null;
  }

  function detectChords(x, srr, bpm, durSec) {
    const beat = 60 / (bpm || 90);
    const winSec = Math.min(0.35, beat * 0.6);
    const chords = [];
    let prev = null;
    for (let t = 0; t < durSec - 0.1; t += beat) {
      const off = Math.floor(t * srr);
      const size = Math.floor(winSec * srr);
      if (off + size >= x.length) break;
      const ch = chromaOf(x, srr, off, size);
      const m = matchChord(ch);
      if (!m) { prev = null; continue; }
      if (prev && prev.name === m.name) {
        prev.dur += beat;
      } else {
        const item = { name: m.name, root: m.root, suf: m.suf, start: t, dur: beat };
        chords.push(item);
        prev = item;
      }
    }
    // 合并太短的和弦（<1 拍）
    const out = [];
    chords.forEach(c => {
      if (out.length && (c.dur < beat * 0.9 || out[out.length - 1].name === c.name)) {
        out[out.length - 1].dur += c.dur;
      } else {
        out.push(c);
      }
    });
    return out;
  }

  /* ---------------- 简谱 ---------------- */
  /** 把音符转成简谱文本：数字 + 高低音点 + 时值线 */
  function toJianpu(notes, key, bpm, bars) {
    if (!notes.length) return { lines: [], tokens: [] };
    const root = key ? key.root : 0;
    const tokens = [];
    // 以第一个音所在八度为中音区
    let refOct = Math.floor(notes[0].midi / 12);

    notes.forEach(n => {
      const rel = ((n.midi - root) % 12 + 12) % 12;
      let digit = SOLFA[rel];
      let oct = Math.floor((n.midi - root) / 12) - Math.floor((notes[0].midi - root) / 12);
      tokens.push({
        text: digit,
        oct: oct,           // 正数上加点，负数下加点
        steps: n.lenStep,   // 16 分音符数
        midi: n.midi,
        start: n.startStep
      });
    });
    return { tokens: tokens, root: root };
  }

  global.TA = { analyze: analyze, toJianpu: toJianpu, NOTE_NAMES: NOTE_NAMES, SOLFA: SOLFA };
})(window);
