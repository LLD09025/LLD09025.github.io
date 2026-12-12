/* ==========================================================================
   声波工坊 AudioLab · 前端
   ========================================================================== */
'use strict';

const $ = s => document.querySelector(s);
const el = id => document.getElementById(id);
const $$ = s => Array.from(document.querySelectorAll(s));

/* ------------------------------------------------------------------ 小工具 */
let toastTimer = 0;
function toast(msg, isErr) {
  const t = el('toast');
  t.textContent = msg;
  t.className = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast' + (isErr ? ' err' : ''); }, 2600);
}
function showOverlay(text) { el('overlayText').textContent = text || '处理中…'; el('overlay').hidden = false; }
function hideOverlay() { el('overlay').hidden = true; }

function fmtTime(t) {
  t = Math.max(0, t || 0);
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
}
function hsize(n) {
  if (n < 1024) return n + 'B';
  if (n < 1048576) return (n / 1024).toFixed(1) + 'KB';
  if (n < 1073741824) return (n / 1048576).toFixed(1) + 'MB';
  return (n / 1073741824).toFixed(2) + 'GB';
}
function askNum(title, def, min, max, step) {
  const v = window.prompt(title, String(def));
  if (v === null) return null;
  let n = parseFloat(String(v).replace(/[^\d.\-]/g, ''));
  if (!isFinite(n)) return null;
  if (min !== undefined) n = Math.max(min, n);
  if (max !== undefined) n = Math.min(max, n);
  if (step) n = Math.round(n / step) * step;
  return n;
}
function setStatus(t) { el('status').textContent = t; }

/* ------------------------------------------------------------------ 运行模式 */
const APP = { offline: false, probed: false };

async function probeMode() {
  if (APP.probed) return APP.offline;
  APP.probed = true;
  try {
    const r = await fetch('/api/health', { cache: 'no-store' });
    const d = await r.json();
    APP.offline = !d.ok;
  } catch (e) {
    APP.offline = true;
  }
  if (APP.offline) {
    document.body.classList.add('offline-mode');
    setStatus('本地模式 · 纯前端');
    if (document.body.dataset.toolWarn) return APP.offline;
    document.body.dataset.toolWarn = '1';
    const t = el('tab-tools');
    if (t) {
      const warn = document.createElement('div');
      warn.className = 'card';
      warn.innerHTML = '<h3>网页版的边界</h3><p class="hint">降噪、变调保音高、混响、EQ、响度标准化这些是 ffmpeg 滤镜，纯网页跑不了。' +
        '网页版能做：剪辑、淡入淡出、音量、归一、反向、变速、8 轨作曲、导出 WAV / MP3。' +
        '要全套滤镜和 FLAC / OGG / OPUS，装 APK。</p>';
      t.insertBefore(warn, t.firstChild);
    }
  }
  return APP.offline;
}

/* ------------------------------------------------------------------ 状态 */
const S = {
  ac: null, master: null,
  pcmL: null, pcmR: null, sr: 44100,
  name: '', rid: null,
  sel: null,            // [a,b] 秒
  view: [0, 1],         // 可视窗口 秒
  pos: 0,               // 播放头 秒
  hist: [], redo: [],
  clip: null,
  playing: false, srcNode: null, startAt: 0, startOffset: 0, loop: false,
  buf: null, peaks: null, peakBuckets: 4096,
  raf: 0,
  dirty: false
};
const histMax = () => (duration() > 240 ? 2 : duration() > 90 ? 3 : 5);
const duration = () => (S.pcmL ? S.pcmL.length / S.sr : 0);

function AC() {
  if (!S.ac) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    S.ac = new Ctx();
    S.master = S.ac.createGain();
    S.master.gain.value = 0.95;
    S.master.connect(S.ac.destination);
  }
  if (S.ac.state === 'suspended') S.ac.resume();
  return S.ac;
}

/* ------------------------------------------------------------------ 标签 */
$$('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.tab').forEach(b => b.classList.toggle('active', b === btn));
    $$('.pane').forEach(p => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
    if (btn.dataset.tab === 'lib') loadLibrary();
    if (btn.dataset.tab === 'tools') fillToolSources();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

/* ================================================================== 载入音频 */
/* 把一段解码好的 AudioBuffer 装进编辑器 */
function adoptBuffer(buf, name) {
  const n = buf.length;
  const L = new Float32Array(n), R = new Float32Array(n);
  L.set(buf.getChannelData(0));
  if (buf.numberOfChannels > 1) R.set(buf.getChannelData(1)); else R.set(L);
  S.pcmL = L; S.pcmR = R; S.sr = buf.sampleRate;
  S.name = name || '未命名';
  S.rid = null;
  S.sel = null; S.pos = 0; S.hist = []; S.redo = []; S.clip = null;
  S.view = [0, duration()];
  S.playing = false;
  buildPeaks(); showEditor(); drawWave(); updateUI(); updateSelInfo();
  setStatus(S.name + ' · ' + fmtTime(duration()));
}

async function uploadAndDecode(file) {
  if (!file) return;
  if (file.size > 800 * 1024 * 1024) { toast('文件太大（超过 800MB）', true); return; }
  showOverlay('正在读取 ' + file.name + ' …');
  try {
    if (await probeMode()) {
      const ab = await file.arrayBuffer();
      const buf = await AC().decodeAudioData(ab);
      adoptBuffer(buf, file.name);
      toast('已载入 ' + file.name);
      return;
    }
    const resp = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'X-Filename': encodeURIComponent(file.name || 'audio') },
      body: file
    });
    const info = await resp.json().catch(() => ({ ok: false, error: '服务器返回异常' }));
    if (!info.ok) throw new Error(info.error || '上传失败');
    await adoptMedia(info);
    return info;
  } catch (e) {
    console.error(e);
    toast('载入失败：' + (e.message || e), true);
  } finally {
    hideOverlay();
  }
}

/* 拿到后端已经准备好的媒体（网页上传 / APK 原生导入都走这里） */
async function adoptMedia(info) {
  showOverlay('正在解码波形…');
  const ab = await (await fetch(info.preview)).arrayBuffer();
  const ac = AC();
  const buf = await ac.decodeAudioData(ab.slice(0));
  const n = buf.length;
  const L = new Float32Array(n), R = new Float32Array(n);
  L.set(buf.getChannelData(0));
  if (buf.numberOfChannels > 1) R.set(buf.getChannelData(1)); else R.set(L);

  adoptBuffer(buf, info.name || '音频');
  S.rid = info.rid;
  showEditor();
  toast('已载入 ' + (info.name || '音频'));
  hideOverlay();
  return info;
}

/* 追加：把另一段音频接在末尾 */
async function appendFile(file) {
  showOverlay('正在解码 ' + file.name + ' …');
  try {
    const resp = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'X-Filename': encodeURIComponent(file.name || 'audio') },
      body: file
    });
    const info = await resp.json();
    if (!info.ok) throw new Error(info.error || '上传失败');
    await appendMedia(info);
  } catch (e) {
    hideOverlay();
    toast('追加失败：' + (e.message || e), true);
  }
}

async function appendMedia(info) {
  if (!S.pcmL) { await adoptMedia(info); return; }
  const ab = await (await fetch(info.preview)).arrayBuffer();
  const buf = await AC().decodeAudioData(ab.slice(0));
  const add = buf.length;
  if (add < 100) throw new Error('这段没有声音');
  pushHist();
  const oldL = S.pcmL, oldR = S.pcmR;
  const L = new Float32Array(oldL.length + add);
  const R = new Float32Array(oldR.length + add);
  L.set(oldL, 0); L.set(buf.getChannelData(0), oldL.length);
  if (buf.numberOfChannels > 1) R.set(buf.getChannelData(1), oldR.length);
  else R.set(buf.getChannelData(0), oldR.length);
  R.set(oldR, 0);
  S.name = S.name + ' + ' + (info.name || '');
  S.sel = null;
  commit(L, R, '已追加 ' + (info.name || '') + '（现在 ' + fmtTime(duration()) + '）');
  S.view = [0, duration()];
  drawWave();
}
window.__nativeMedia = async function (info) {
  try {
    if (info.mode === 'append') {
      $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'edit'));
      $$('.pane').forEach(p => p.classList.toggle('active', p.id === 'tab-edit'));
      await appendMedia(info);
      return;
    }
    if (info.mode === 'transcribe') {
      $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'make'));
      $$('.pane').forEach(p => p.classList.toggle('active', p.id === 'tab-make'));
      showOverlay('正在准备…');
      const ab = await (await fetch(info.preview)).arrayBuffer();
      const buf = await AC().decodeAudioData(ab.slice(0));
      await runTranscribe(buf, info.name);
      return;
    }
    if (info.mode === 'extract') {
      fillExtract(info);
      toast('已选：' + info.name);
      return;
    }
    // 切到剪辑页
    $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'edit'));
    $$('.pane').forEach(p => p.classList.toggle('active', p.id === 'tab-edit'));
    await adoptMedia(info);
  } catch (e) {
    hideOverlay();
    toast('载入失败：' + (e.message || e), true);
  }
};

function nativePick(mode) {
  if (window.AndroidNative && window.AndroidNative.pickMedia) {
    try { window.AndroidNative.pickMedia(mode); return true; } catch (e) { }
  }
  return false;
}

function showEditor() {
  el('editEmpty').hidden = true;
  el('editPanel').hidden = false;
  el('clipName').textContent = S.name || '未命名';
  el('clipInfo').textContent =
    fmtTime(duration()) + ' · ' + S.sr + 'Hz · 立体声 · ' + hsize(S.pcmL.length * 8);
  el('timeTotal').textContent = fmtTime(duration());
}

let pickMode = 'edit';
function safePick(mode) {
  pickMode = mode;
  if (nativePick(mode)) return;
  if (mode === 'extract') el('exFileInput').click();
  else el('fileInput').click();
}

el('btnPick').addEventListener('click', () => safePick('edit'));

/* 内置示例：不用先找文件，点一下就知道这套东西怎么用 */
async function loadDemo() {
  showOverlay('正在准备示例…');
  try {
    const demoUrl = (await probeMode()) ? 'demo.wav' : '/static/demo.wav';
    const r = await fetch(demoUrl);
    if (!r.ok) throw new Error('示例文件缺失');
    const blob = await r.blob();
    const f = new File([blob], '示例_四和弦鼓点.wav', { type: 'audio/wav' });
    await uploadAndDecode(f);
    toast('这是一段内置示例，拖波形选一段试试裁剪');
  } catch (e) {
    hideOverlay();
    toast('示例加载失败：' + (e.message || e), true);
  }
}
if (el('btnDemo')) el('btnDemo').addEventListener('click', loadDemo);

/* APK 里：导出成功自动存到「音乐/AudioLab」，不用再点下载 */
function autoSaveToMusic(r) {
  if (!r || !r.ok) return;
  if (window.AndroidNative && window.AndroidNative.saveAudio) {
    try {
      const msg = window.AndroidNative.saveAudio(r.name);
      if (msg) setTimeout(() => toast(msg), 900);
    } catch (e) { }
  }
}
el('btnChangeFile').addEventListener('click', () => safePick('edit'));
el('btnAppend').addEventListener('click', () => {
  if (!S.pcmL) return toast('先载入一段音频', true);
  safePick('append');
});
el('fileInput').addEventListener('change', e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (pickMode === 'append') appendFile(f);
  else if (pickMode === 'transcribe') transcribeFile(f);
  else uploadAndDecode(f);
});
el('exPick').addEventListener('click', () => safePick('extract'));
el('exChangeFile').addEventListener('click', () => safePick('extract'));
el('exFileInput').addEventListener('change', e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) extractLoad(f);
});

/* 拖拽 */
['dragenter', 'dragover'].forEach(ev => document.body.addEventListener(ev, e => {
  e.preventDefault(); document.body.classList.add('dragging');
  const d = el('editEmpty'); if (d) d.classList.add('dragover');
}));
['dragleave', 'drop'].forEach(ev => document.body.addEventListener(ev, e => {
  e.preventDefault(); document.body.classList.remove('dragging');
  const d = el('editEmpty'); if (d) d.classList.remove('dragover');
}));
document.body.addEventListener('drop', e => {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) uploadAndDecode(f);
});

/* ================================================================== 波形 */
const canvas = el('waveCanvas');
const g2d = canvas.getContext('2d');
let phEl = null;

function sizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 320;
  const h = canvas.clientHeight || 190;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  g2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

function buildPeaks() {
  const len = S.pcmL.length;
  const B = Math.min(S.peakBuckets, Math.max(64, Math.floor(len / 8)));
  const pk = new Float32Array(B * 2);
  const step = len / B;
  const L = S.pcmL, R = S.pcmR;
  for (let b = 0; b < B; b++) {
    const s0 = Math.floor(b * step), s1 = Math.min(len, Math.floor((b + 1) * step));
    let mn = 0, mx = 0;
    for (let i = s0; i < s1; i++) {
      const v = (L[i] + R[i]) * 0.5;
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    pk[b * 2] = mn; pk[b * 2 + 1] = mx;
  }
  S.peaks = { B, data: pk };
}

function drawWave() {
  const { w, h } = sizeCanvas();
  g2d.clearRect(0, 0, w, h);
  if (!S.pcmL) return;

  const bg = g2d.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#080a11'); bg.addColorStop(1, '#0b0f18');
  g2d.fillStyle = bg; g2d.fillRect(0, 0, w, h);

  // 中线 & 网格
  g2d.strokeStyle = 'rgba(80,95,130,.18)'; g2d.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = (h / 4) * i;
    g2d.beginPath(); g2d.moveTo(0, y); g2d.lineTo(w, y); g2d.stroke();
  }
  g2d.strokeStyle = 'rgba(110,128,170,.32)';
  g2d.beginPath(); g2d.moveTo(0, h / 2); g2d.lineTo(w, h / 2); g2d.stroke();

  const [v0, v1] = S.view;
  const span = Math.max(1e-6, v1 - v0);
  const len = S.pcmL.length;
  const sPerPx = (span * S.sr) / w;

  // 选区背景
  if (S.sel) {
    const xa = ((S.sel[0] - v0) / span) * w;
    const xb = ((S.sel[1] - v0) / span) * w;
    g2d.fillStyle = 'rgba(53,224,200,.10)';
    g2d.fillRect(Math.max(0, xa), 0, Math.min(w, xb) - Math.max(0, xa), h);
    g2d.strokeStyle = 'rgba(53,224,200,.55)';
    g2d.lineWidth = 1.5;
    [xa, xb].forEach(x => {
      if (x >= 0 && x <= w) { g2d.beginPath(); g2d.moveTo(x, 0); g2d.lineTo(x, h); g2d.stroke(); }
    });
  }

  // 波形
  const grad = g2d.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#4df0d8');
  grad.addColorStop(.5, '#5be0c0');
  grad.addColorStop(1, '#7c6cff');
  g2d.fillStyle = grad;

  const mid = h / 2;
  const amp = (h / 2) * 0.94;

  if (sPerPx > 24 && S.peaks) {
    // 用峰值金字塔
    const { B, data } = S.peaks;
    const b0 = (v0 / duration()) * B;
    const b1 = (v1 / duration()) * B;
    const bw = (b1 - b0) / w;
    for (let x = 0; x < w; x++) {
      let i0 = Math.floor(b0 + x * bw);
      let i1 = Math.ceil(b0 + (x + 1) * bw);
      i0 = Math.max(0, Math.min(B - 1, i0));
      i1 = Math.max(i0 + 1, Math.min(B, i1));
      let mn = 0, mx = 0;
      for (let b = i0; b < i1; b++) {
        if (data[b * 2] < mn) mn = data[b * 2];
        if (data[b * 2 + 1] > mx) mx = data[b * 2 + 1];
      }
      const y0 = mid - mx * amp, y1 = mid - mn * amp;
      g2d.fillRect(x, y0, 1, Math.max(1, y1 - y0));
    }
  } else {
    for (let x = 0; x < w; x++) {
      const t0 = v0 + (x / w) * span;
      const t1 = v0 + ((x + 1) / w) * span;
      let s0 = Math.floor(t0 * S.sr), s1 = Math.ceil(t1 * S.sr);
      s0 = Math.max(0, Math.min(len - 1, s0));
      s1 = Math.max(s0 + 1, Math.min(len, s1));
      let mn = 0, mx = 0;
      for (let i = s0; i < s1; i++) {
        const v = (S.pcmL[i] + S.pcmR[i]) * 0.5;
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
      const y0 = mid - mx * amp, y1 = mid - mn * amp;
      g2d.fillRect(x, y0, 1, Math.max(1, y1 - y0));
    }
  }

  // 时间刻度
  g2d.fillStyle = 'rgba(150,163,195,.55)';
  g2d.font = '10px -apple-system,sans-serif';
  const niceSpan = niceStep(span, w);
  const first = Math.ceil(v0 / niceSpan) * niceSpan;
  for (let t = first; t < v1; t += niceSpan) {
    const x = ((t - v0) / span) * w;
    g2d.fillRect(x, 0, 1, 5);
    g2d.fillText(fmtTime(t), Math.min(x + 3, w - 34), 12);
  }
  ensurePlayhead();
  positionPlayhead();
}

function niceStep(span, w) {
  const target = span / Math.max(2, w / 90);
  const cands = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
  for (const c of cands) if (c >= target) return c;
  return 900;
}

function ensurePlayhead() {
  if (phEl) return;
  phEl = document.createElement('div');
  phEl.style.cssText =
    'position:absolute;top:0;width:2px;height:100%;background:#ff5c7a;' +
    'box-shadow:0 0 10px rgba(255,92,122,.8);pointer-events:none;left:0;display:none';
  canvas.parentNode.appendChild(phEl);
}
function positionPlayhead() {
  if (!phEl || !S.pcmL) return;
  const w = canvas.clientWidth || 1;
  const [v0, v1] = S.view;
  const span = Math.max(1e-6, v1 - v0);
  const x = ((S.pos - v0) / span) * w;
  if (x < -2 || x > w + 2) { phEl.style.display = 'none'; return; }
  phEl.style.display = 'block';
  phEl.style.left = x + 'px';
}

/* ---- 手势 */
let drag = null;
canvas.addEventListener('pointerdown', e => {
  if (!S.pcmL) return;
  canvas.setPointerCapture(e.pointerId);
  const r = canvas.getBoundingClientRect();
  drag = { x0: e.clientX - r.left, t0: xToTime(e.clientX - r.left), moved: false };
});
canvas.addEventListener('pointermove', e => {
  if (!drag || !S.pcmL) return;
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  if (!drag.moved && Math.abs(x - drag.x0) < 5) return;
  drag.moved = true;
  const t = xToTime(x);
  S.sel = [Math.min(drag.t0, t), Math.max(drag.t0, t)];
  drawWave();
  updateSelInfo();
});
canvas.addEventListener('pointerup', e => {
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  if (!moved && S.pcmL) {
    const r = canvas.getBoundingClientRect();
    seek(xToTime(e.clientX - r.left));
  } else {
    if (S.sel && S.sel[1] - S.sel[0] < 0.005) S.sel = null;
    updateSelInfo();
    drawWave();
  }
});
canvas.addEventListener('pointercancel', () => { drag = null; });

function xToTime(x) {
  const w = canvas.clientWidth || 1;
  const [v0, v1] = S.view;
  const t = v0 + (Math.max(0, Math.min(w, x)) / w) * (v1 - v0);
  return Math.max(0, Math.min(duration(), t));
}

function seek(t) {
  S.pos = Math.max(0, Math.min(duration(), t));
  updateUI();
  positionPlayhead();
}

/* ================================================================== 播放 */
function makeBuffer() {
  const ctx = AC();
  const buf = ctx.createBuffer(2, S.pcmL.length, S.sr);
  buf.copyToChannel(S.pcmL, 0);
  buf.copyToChannel(S.pcmR, 1);
  return buf;
}

function play(from) {
  if (!S.pcmL) return;
  const ctx = AC();
  stopPlay(false);
  if (from !== undefined) S.pos = from;
  if (S.pos >= duration() - 0.02) S.pos = 0;
  const src = ctx.createBufferSource();
  src.buffer = makeBuffer();
  src.loop = S.loop;
  const g = ctx.createGain();
  g.gain.value = 0.95;
  src.connect(g).connect(ctx.destination);
  src.onended = () => {
    if (S.playing && !S.loop) {
      S.playing = false;
      S.pos = duration();
      el('btnPlay').textContent = '▶';
      updateUI(); positionPlayhead();
    }
  };
  S.startAt = ctx.currentTime - S.pos;
  S.startOffset = S.pos;
  src.start(0, S.pos);
  S.srcNode = src;
  S.playing = true;
  el('btnPlay').textContent = '❚❚';
  tick();
}

function stopPlay(keepUI = true) {
  if (S.srcNode) {
    try { S.srcNode.onended = null; S.srcNode.stop(); S.srcNode.disconnect(); } catch (e) {}
    S.srcNode = null;
  }
  S.playing = false;
  if (keepUI) { el('btnPlay').textContent = '▶'; }
  if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
}

function tick() {
  if (!S.playing) return;
  const ctx = AC();
  let pos = S.startOffset + (ctx.currentTime - S.startAt);
  if (S.loop) {
    pos = pos % Math.max(0.05, duration());
  }
  S.pos = Math.min(duration(), pos);
  const v0 = S.view[0], v1 = S.view[1], span = v1 - v0;
  if (span < duration() - 0.05 && (S.pos > v1 - span * 0.12 || S.pos < v0)) {
    let a = S.pos - span * 0.5;
    a = Math.max(0, Math.min(Math.max(0, duration() - span), a));
    S.view = [a, a + span];
    drawWave();
  }
  updateUI();
  positionPlayhead();
  S.raf = requestAnimationFrame(tick);
}

el('btnPlay').addEventListener('click', () => {
  if (!S.pcmL) return;
  if (S.playing) { stopPlay(); } else { play(S.pos); }
});

el('btnLoop').addEventListener('click', () => {
  S.loop = !S.loop;
  el('btnLoop').classList.toggle('on', S.loop);
  if (S.srcNode) S.srcNode.loop = S.loop;
  toast(S.loop ? '循环播放 开' : '循环播放 关');
});

['btnZoomIn', 'btnZoomOut', 'btnZoomFit'].forEach(id => {
  el(id).addEventListener('click', () => {
    if (!S.pcmL) return;
    const [v0, v1] = S.view;
    const span = v1 - v0;
    const center = S.sel ? (S.sel[0] + S.sel[1]) / 2 : S.pos || center0();
    if (id === 'btnZoomFit') { S.view = [0, duration()]; }
    else {
      const k = id === 'btnZoomIn' ? 0.6 : 1 / 0.6;
      let ns = Math.min(duration(), Math.max(0.02, span * k));
      let a = center - ns / 2;
      a = Math.max(0, Math.min(duration() - ns, a));
      S.view = [a, a + ns];
    }
    drawWave();
  });
});
function center0() { return duration() / 2; }

function updateUI() {
  el('timeNow').textContent = fmtTime(S.pos);
  el('timeTotal').textContent = fmtTime(duration());
  el('opUndo').disabled = S.hist.length === 0;
}

function updateSelInfo() {
  const s = el('selInfo');
  if (!S.sel) { s.textContent = '未选择片段（点「全选」或拖动波形）'; }
  else {
    const d = S.sel[1] - S.sel[0];
    s.textContent = '选区 ' + fmtTime(S.sel[0]) + ' → ' + fmtTime(S.sel[1]) + '（' + d.toFixed(2) + 's）';
  }
  const hint = el('expHint');
  if (hint) {
    hint.textContent = S.sel
      ? '注意：现在有选区，导出只会导出选中的 ' + (S.sel[1] - S.sel[0]).toFixed(2) + ' 秒'
      : '导出整首（拖动波形选中一段时，只导出那一小段）';
    hint.style.color = S.sel ? 'var(--warn)' : '';
  }
}

el('btnSelAll').addEventListener('click', () => {
  if (!S.pcmL) return;
  S.sel = [0, duration()];
  updateSelInfo(); drawWave();
});
el('btnSelClear').addEventListener('click', () => {
  S.sel = null; updateSelInfo(); drawWave();
});

/* ================================================================== 编辑核心 */
function pushHist() {
  S.redo.length = 0;
  S.hist.push({ L: S.pcmL, R: S.pcmR, sel: S.sel ? S.sel.slice() : null, view: S.view.slice() });
  const max = histMax();
  while (S.hist.length > max) S.hist.shift();
}

function commit(newL, newR, msg) {
  stopPlay();
  S.pcmL = newL; S.pcmR = newR;
  if (!S.sel) S.sel = null;
  if (S.sel) {
    const d = duration();
    S.sel = [Math.min(S.sel[0], d), Math.min(S.sel[1], d)];
    if (S.sel[1] - S.sel[0] < 0.004) S.sel = null;
  }
  if (S.view[1] > duration()) S.view = [0, duration()];
  if (S.view[1] - S.view[0] < 0.02) S.view = [0, duration()];
  S.pos = Math.min(S.pos, duration());
  buildPeaks();
  showEditor();
  drawWave();
  updateUI();
  updateSelInfo();
  S.dirty = true;
  if (msg) toast(msg);
}

function selRange() {
  if (!S.sel) return null;
  let s = Math.max(0, Math.floor(S.sel[0] * S.sr));
  let e = Math.min(S.pcmL.length, Math.ceil(S.sel[1] * S.sr));
  if (e - s < 2) return null;
  return [s, e];
}
function fullRange() { return [0, S.pcmL.length]; }
function rangeOrAll() { return selRange() || fullRange(); }

el('opTrim').addEventListener('click', () => {
  if (!S.pcmL) return;
  const r = selRange();
  if (!r) return toast('先拖一段选区', true);
  pushHist();
  commit(S.pcmL.slice(r[0], r[1]), S.pcmR.slice(r[0], r[1]), '已裁剪到选区');
  S.sel = null; updateSelInfo(); drawWave();
});

el('opDelete').addEventListener('click', () => {
  if (!S.pcmL) return;
  const r = selRange();
  if (!r) return toast('先拖一段选区', true);
  pushHist();
  const L = new Float32Array(S.pcmL.length - (r[1] - r[0]));
  const R = new Float32Array(L.length);
  L.set(S.pcmL.subarray(0, r[0]), 0);
  L.set(S.pcmL.subarray(r[1]), r[0]);
  R.set(S.pcmR.subarray(0, r[0]), 0);
  R.set(S.pcmR.subarray(r[1]), r[0]);
  commit(L, R, '已删除选区');
  S.sel = null; updateSelInfo(); drawWave();
});

el('opSilence').addEventListener('click', () => {
  if (!S.pcmL) return;
  const r = rangeOrAll();
  pushHist();
  const L = S.pcmL.slice(), R = S.pcmR.slice();
  L.fill(0, r[0], r[1]); R.fill(0, r[0], r[1]);
  commit(L, R, '已静音');
});

el('opCopy').addEventListener('click', () => {
  if (!S.pcmL) return;
  const r = selRange();
  if (!r) return toast('先拖一段选区', true);
  S.clip = { L: S.pcmL.slice(r[0], r[1]), R: S.pcmR.slice(r[0], r[1]) };
  toast('已复制 ' + ((r[1] - r[0]) / S.sr).toFixed(2) + ' 秒');
});

el('opPaste').addEventListener('click', () => {
  if (!S.pcmL || !S.clip) return toast('剪贴板是空的', true);
  pushHist();
  const at = S.sel ? Math.floor(S.sel[0] * S.sr) : Math.floor(S.pos * S.sr);
  const ins = S.clip.L.length;
  const delEnd = S.sel ? Math.min(S.pcmL.length, Math.floor(S.sel[1] * S.sr)) : at;
  const L = new Float32Array(S.pcmL.length - (delEnd - at) + ins);
  const R = new Float32Array(L.length);
  L.set(S.pcmL.subarray(0, at), 0);
  L.set(S.clip.L, at);
  L.set(S.pcmL.subarray(delEnd), at + ins);
  R.set(S.pcmR.subarray(0, at), 0);
  R.set(S.clip.R, at);
  R.set(S.pcmR.subarray(delEnd), at + ins);
  S.sel = null;
  commit(L, R, '已粘贴');
});

function fadeCurve(n, fadeIn) {
  // 用指数曲线更接近听感
  const arr = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i / Math.max(1, n - 1);
    arr[i] = fadeIn ? Math.pow(x, 1.6) : Math.pow(1 - x, 1.6);
  }
  return arr;
}

el('opFadeIn').addEventListener('click', () => {
  if (!S.pcmL) return;
  pushHist();
  const r = rangeOrAll();
  const L = S.pcmL.slice(), R = S.pcmR.slice();
  const n = r[1] - r[0];
  const c = fadeCurve(n, true);
  for (let i = 0; i < n; i++) { L[r[0] + i] *= c[i]; R[r[0] + i] *= c[i]; }
  commit(L, R, '已淡入');
});

el('opFadeOut').addEventListener('click', () => {
  if (!S.pcmL) return;
  pushHist();
  const r = rangeOrAll();
  const L = S.pcmL.slice(), R = S.pcmR.slice();
  const n = r[1] - r[0];
  const c = fadeCurve(n, false);
  for (let i = 0; i < n; i++) { L[r[0] + i] *= c[i]; R[r[0] + i] *= c[i]; }
  commit(L, R, '已淡出');
});

el('opGain').addEventListener('click', () => {
  if (!S.pcmL) return;
  const db = askNum('调整音量（dB，正数变响、负数变轻）', 3, -36, 36, 0.5);
  if (db === null) return;
  const k = Math.pow(10, db / 20);
  pushHist();
  const r = rangeOrAll();
  const L = S.pcmL.slice(), R = S.pcmR.slice();
  for (let i = r[0]; i < r[1]; i++) { L[i] *= k; R[i] *= k; }
  commit(L, R, '音量 ' + (db > 0 ? '+' : '') + db + ' dB');
});

el('opNorm').addEventListener('click', () => {
  if (!S.pcmL) return;
  const r = rangeOrAll();
  let peak = 0;
  for (let i = r[0]; i < r[1]; i++) {
    const a = Math.abs(S.pcmL[i]), b = Math.abs(S.pcmR[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  if (peak < 1e-6) return toast('这段没有声音', true);
  const k = 0.89 / peak;
  pushHist();
  const L = S.pcmL.slice(), R = S.pcmR.slice();
  for (let i = r[0]; i < r[1]; i++) { L[i] *= k; R[i] *= k; }
  commit(L, R, '已归一化（+ ' + (20 * Math.log10(k)).toFixed(1) + ' dB）');
});

el('opReverse').addEventListener('click', () => {
  if (!S.pcmL) return;
  pushHist();
  const r = rangeOrAll();
  const L = S.pcmL.slice(), R = S.pcmR.slice();
  const n = r[1] - r[0];
  for (let i = 0; i < n; i++) {
    L[r[0] + i] = S.pcmL[r[1] - 1 - i];
    R[r[0] + i] = S.pcmR[r[1] - 1 - i];
  }
  commit(L, R, '已反向');
});

el('opSpeed').addEventListener('click', () => {
  if (!S.pcmL) return;
  const rate = askNum('变速倍率（0.5~2，注意：这里会连带改变音高）', 1.25, 0.25, 4, 0.05);
  if (!rate || Math.abs(rate - 1) < 0.001) return;
  pushHist();
  const r = rangeOrAll();
  const segLen = r[1] - r[0];
  const newSeg = Math.max(2, Math.floor(segLen / rate));
  const L = new Float32Array(S.pcmL.length - segLen + newSeg);
  const R = new Float32Array(L.length);
  L.set(S.pcmL.subarray(0, r[0]), 0);
  R.set(S.pcmR.subarray(0, r[0]), 0);
  for (let i = 0; i < newSeg; i++) {
    const x = i * rate;
    const i0 = Math.floor(x), i1 = Math.min(r[1] - 1, i0 + 1);
    const fr = x - i0;
    L[r[0] + i] = S.pcmL[r[0] + i0] * (1 - fr) + S.pcmL[r[0] + i1] * fr;
    R[r[0] + i] = S.pcmR[r[0] + i0] * (1 - fr) + S.pcmR[r[0] + i1] * fr;
  }
  L.set(S.pcmL.subarray(r[1]), r[0] + newSeg);
  R.set(S.pcmR.subarray(r[1]), r[0] + newSeg);
  S.sel = null;
  commit(L, R, '变速 ' + rate + 'x');
});

el('opUndo').addEventListener('click', () => {
  const h = S.hist.pop();
  if (!h) return toast('没有可撤销的操作', true);
  stopPlay();
  S.redo.push({ L: S.pcmL, R: S.pcmR, sel: S.sel ? S.sel.slice() : null, view: S.view.slice() });
  S.pcmL = h.L; S.pcmR = h.R; S.sel = h.sel; S.view = h.view;
  S.pos = Math.min(S.pos, duration());
  buildPeaks(); showEditor(); drawWave(); updateUI(); updateSelInfo();
  toast('已撤销');
});

el('opRedo').addEventListener('click', () => {
  const r = S.redo.pop();
  if (!r) return toast('没有可重做的操作', true);
  stopPlay();
  S.hist.push({ L: S.pcmL, R: S.pcmR, sel: S.sel ? S.sel.slice() : null, view: S.view.slice() });
  S.pcmL = r.L; S.pcmR = r.R; S.sel = r.sel; S.view = r.view;
  S.pos = Math.min(S.pos, duration());
  buildPeaks(); showEditor(); drawWave(); updateUI(); updateSelInfo();
  toast('已重做');
});

/* ================================================================== 导出 */
function encodeWav(L, R, sr, bits) {
  bits = bits || 16;
  const ch = 2;
  const bps = bits / 8;
  const n = L.length;
  const dataLen = n * ch * bps;
  const buf = new ArrayBuffer(44 + dataLen);
  const dv = new DataView(buf);
  const wstr = (off, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); };
  wstr(0, 'RIFF'); dv.setUint32(4, 36 + dataLen, true); wstr(8, 'WAVE');
  wstr(12, 'fmt '); dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * bps, true);
  dv.setUint16(32, ch * bps, true); dv.setUint16(34, bits, true);
  wstr(36, 'data'); dv.setUint32(40, dataLen, true);
  let off = 44;
  const cl = v => Math.max(-1, Math.min(1, v));
  for (let i = 0; i < n; i++) {
    const l = cl(L[i]), r = cl(R[i]);
    if (bits === 16) {
      dv.setInt16(off, l < 0 ? l * 0x8000 : l * 0x7FFF, true); off += 2;
      dv.setInt16(off, r < 0 ? r * 0x8000 : r * 0x7FFF, true); off += 2;
    } else {
      const s = 8388608;
      let v = Math.round(l * (s - 1));
      dv.setUint8(off, v & 255); dv.setUint8(off + 1, (v >> 8) & 255); dv.setUint8(off + 2, (v >> 16) & 255); off += 3;
      v = Math.round(r * (s - 1));
      dv.setUint8(off, v & 255); dv.setUint8(off + 1, (v >> 8) & 255); dv.setUint8(off + 2, (v >> 16) & 255); off += 3;
    }
  }
  return buf;
}

function encodeMp3(L, R, sr, kbps) {
  if (!window.lamejs) throw new Error('MP3 编码器没加载');
  const enc = new lamejs.Mp3Encoder(2, sr, kbps);
  const n = L.length;
  const CH = 1152;
  const parts = [];
  const l16 = new Int16Array(CH), r16 = new Int16Array(CH);
  for (let i = 0; i < n; i += CH) {
    const m = Math.min(CH, n - i);
    for (let j = 0; j < m; j++) {
      const a = Math.max(-1, Math.min(1, L[i + j]));
      const b = Math.max(-1, Math.min(1, R[i + j]));
      l16[j] = a < 0 ? a * 32768 : a * 32767;
      r16[j] = b < 0 ? b * 32768 : b * 32767;
    }
    const buf = enc.encodeBuffer(l16.subarray(0, m), r16.subarray(0, m));
    if (buf.length > 0) parts.push(new Int8Array(buf));
  }
  const tail = enc.flush();
  if (tail.length > 0) parts.push(new Int8Array(tail));
  return new Blob(parts, { type: 'audio/mpeg' });
}

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
}

async function renderWavBlob(L, R, sr, bits) {
  const ab = encodeWav(L, R, sr, bits);
  return new Blob([ab], { type: 'audio/wav' });
}

async function sendRender(blob, name, fmt, bitrate, rate, ch) {
  const resp = await fetch('/api/render', {
    method: 'POST',
    headers: {
      'X-Filename': encodeURIComponent(name),
      'X-Format': fmt,
      'X-Bitrate': String(bitrate),
      'X-Samplerate': String(rate),
      'X-Channels': String(ch)
    },
    body: blob
  });
  return await resp.json();
}

function resultBlock(node, r, label) {
  if (!r || !r.ok) {
    node.className = 'result error';
    node.textContent = '失败：' + ((r && r.error) || '未知错误');
    return;
  }
  node.className = 'result';
  node.innerHTML = '';
  const line = document.createElement('div');
  line.className = 'fileline';
  line.textContent = (label || '已保存：') + r.name;
  node.appendChild(line);
  const meta = document.createElement('div');
  meta.textContent = '大小 ' + (r.size_h || hsize(r.size || 0)) +
    (r.duration ? ' · 时长 ' + fmtTime(r.duration) : '') + ' · 存在 作品 页';
  node.appendChild(meta);
  const a1 = document.createElement('a');
  a1.href = r.download || r.url; a1.textContent = '下载到手机';
  a1.setAttribute('download', r.name || '');
  node.appendChild(a1);
  const a2 = document.createElement('a');
  a2.href = r.url; a2.textContent = '在线试听'; a2.target = '_blank';
  node.appendChild(a2);
}

el('btnExport').addEventListener('click', async () => {
  if (!S.pcmL) return;
  const fmt = el('expFormat').value;
  const br = el('expBitrate').value;
  const rate = +el('expRate').value;
  const ch = +el('expCh').value;
  const useSel = !!S.sel;
  const r = useSel ? selRange() : null;
  const L = useSel && r ? S.pcmL.slice(r[0], r[1]) : S.pcmL;
  const R = useSel && r ? S.pcmR.slice(r[0], r[1]) : S.pcmR;
  const bits = (fmt === 'wav' && (br === '24' || br === '32')) ? 24 : 16;

  showOverlay('正在导出 ' + fmt.toUpperCase() + ' …');
  try {
    const base = (S.name || 'audio').replace(/\.[^.]+$/, '') || 'audio';
    const name = base + (useSel ? '_片段' : '_导出') + '.' + fmt;

    if (await probeMode()) {
      // 纯前端：MP3 走 lamejs，其余一律 WAV
      const canMp3 = fmt === 'mp3' && window.lamejs;
      const blob = canMp3
        ? encodeMp3(L, R, S.sr, Math.min(320, Math.max(96, parseInt(br, 10) || 192)))
        : new Blob([encodeWav(L, R, S.sr, bits)], { type: 'audio/wav' });
      const finalName = canMp3 ? name : name.replace(/\.[^.]+$/, '.wav');
      downloadBlob(blob, finalName);
      el('expResult').className = 'result';
      el('expResult').innerHTML = '<div class="fileline">已生成 ' + finalName + '</div>' +
        '<div>浏览器已下载到「下载」目录 · ' + hsize(blob.size) +
        (canMp3 ? '' : ' · 网页版只出 WAV / MP3，要 FLAC / OGG / OPUS 请用 APK') + '</div>';
      toast('已导出 ' + finalName);
      hideOverlay();
      return;
    }

    const blob = await renderWavBlob(L, R, S.sr, bits);
    const res = await sendRender(blob, name, fmt, fmt === 'wav' ? bits : br, rate, ch);
    resultBlock(el('expResult'), res, '已导出：');
    if (res.ok) { toast('导出完成 · ' + res.name); autoSaveToMusic(res); }
  } catch (e) {
    el('expResult').className = 'result error';
    el('expResult').textContent = '导出失败：' + (e.message || e);
  } finally {
    hideOverlay();
  }
});

/* ================================================================== 提取页 */
const EX = { rid: null, name: '', info: null };

async function extractLoad(file) {
  if (await probeMode()) {
    showOverlay('正在解码 ' + file.name + ' …');
    try {
      const buf = await AC().decodeAudioData(await file.arrayBuffer());
      adoptBuffer(buf, file.name);
      $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'edit'));
      $$('.pane').forEach(p => p.classList.toggle('active', p.id === 'tab-edit'));
      toast('声音已经取出来了，去「剪辑」页导出');
    } catch (e) {
      toast('浏览器解不了这个格式，换 mp3 / wav / m4a，或者用 APK', true);
    } finally {
      hideOverlay();
    }
    return;
  }
  el('exDrop').hidden = true;
  el('exPanel').hidden = false;
  el('exName').textContent = file.name;
  el('exInfo').textContent = '正在分析…';
  showOverlay('读取 ' + file.name + ' …');
  try {
    const resp = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'X-Filename': encodeURIComponent(file.name) },
      body: file
    });
    const info = await resp.json();
    if (!info.ok) throw new Error(info.error || '分析失败');
    fillExtract(info);
    toast('分析完成，可以提取了');
  } catch (e) {
    el('exInfo').textContent = '失败：' + (e.message || e);
    toast('分析失败：' + (e.message || e), true);
  } finally {
    hideOverlay();
  }
}

/* 把一份媒体信息填进提取页 */
function fillExtract(info) {
  el('exDrop').hidden = true;
  el('exPanel').hidden = false;
  EX.rid = info.rid; EX.name = info.name; EX.info = info;
  const a = info.audio || {};
  const v = info.video;
  el('exName').textContent = info.name || '—';
  el('exInfo').textContent =
    fmtTime(info.duration) + ' · ' + (a.codec || '?').split(' ')[0] + ' ' +
    (a.sample_rate || '?') + 'Hz ' + (a.channels === 1 ? '单声道' : '立体声') +
    (v ? ' · 含视频 ' + (v.codec || '').split(' ')[0] + ' ' + (v.size || '') : ' · 纯音频') +
    ' · ' + hsize(info.size || 0);
  el('exEnd').placeholder = fmtTime(info.duration);
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === 'extract'));
  $$('.pane').forEach(p => p.classList.toggle('active', p.id === 'tab-extract'));
}

el('btnExtract').addEventListener('click', async () => {
  if (!EX.rid) return toast('先选一个文件', true);
  const fmt = el('exFormat').value;
  showOverlay('正在提取音频…');
  try {
    const body = {
      ref: EX.rid,
      name: EX.name.replace(/\.[^.]+$/, ''),
      format: fmt,
      bitrate: el('exBitrate').value,
      samplerate: el('exRate').value,
      channels: el('exCh').value
    };
    const s = el('exStart').value.trim();
    const e = el('exEnd').value.trim();
    if (s !== '') body.start = parseFloat(s);
    if (e !== '') body.end = parseFloat(e);
    const res = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(r => r.json());
    resultBlock(el('exResult'), res, '提取完成：');
    if (res.ok) {
      toast('提取完成 · ' + res.name);
      autoSaveToMusic(res);
      EX.rid2 = null;
    }
  } catch (err) {
    el('exResult').className = 'result error';
    el('exResult').textContent = '提取失败：' + (err.message || err);
  } finally {
    hideOverlay();
  }
});

/* ================================================================== 音序器 */
const NOTES = { 'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11 };
function noteFreq(name) {
  const m = /^([A-G]#?)(-?\d)$/.exec(name);
  if (!m) return 440;
  const semi = NOTES[m[1]] + (parseInt(m[2], 10) + 1) * 12;
  return 440 * Math.pow(2, (semi - 69) / 12);
}

const SOUNDS = {
  synth:  { name: '合成器' },
  piano:  { name: '钢琴' },
  epiano: { name: '电钢' },
  guitar: { name: '吉他' },
  strings:{ name: '弦乐' },
  bell:   { name: 'FM 铃' },
  bass:   { name: '贝斯' },
  pad:    { name: '铺底' }
};

const TRACK_DEFS = [
  { id: 'kick', name: '底鼓', inst: 'kick', drum: true },
  { id: 'snare', name: '军鼓', inst: 'snare', drum: true },
  { id: 'hat', name: '踩镲', inst: 'hat', drum: true },
  { id: 'clap', name: '拍手', inst: 'clap', drum: true },
  { id: 'bass', name: '贝斯', inst: 'bass', melodic: true, low: 36, high: 60, sound: 'bass', sounds: ['bass', 'epiano', 'synth'] },
  { id: 'chord', name: '和弦', inst: 'chord', melodic: true, low: 48, high: 72, sound: 'piano', sounds: ['piano', 'epiano', 'guitar', 'strings', 'synth'] },
  { id: 'lead', name: '主旋', inst: 'lead', melodic: true, low: 60, high: 84, sound: 'bell', sounds: ['bell', 'piano', 'guitar', 'strings', 'synth'] },
  { id: 'pad', name: '铺底', inst: 'pad', melodic: true, low: 48, high: 72, sound: 'pad', sounds: ['pad', 'strings', 'epiano'] }
];

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function midiName(m) { return NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1); }
function midiFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

const DEFAULT_PAT = {
  kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
  snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
  clap: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
  bass: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
  chord: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  lead: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  pad: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
};

const MK = {
  tracks: [], playing: false, step: 0, nextTime: 0, timer: 0, noise: {},
  cur: 'A',                 // 当前编辑的段落
  patterns: {},             // 'A' -> { bars, tracks }
  song: ['A'],              // 歌曲顺序
  songPos: 0,               // Song 模式下播到第几段
  loop: false,              // 循环
  metronome: false,         // 节拍器
  songMode: false,          // 顺序播放整首
  vocal: null
};

const STORE_KEY = 'audiolab.project.v2';
const IDB_NAME = 'audiolab';
const IDB_STORE = 'assets';

function totalSteps() { return 16 * (parseInt(el('mkBars').value, 10) || 2); }

function initSeq() {
  if (MK.tracks.length) return;
  MK.tracks = TRACK_DEFS.map(def => ({
    def,
    steps: new Array(256).fill(0),
    grid: Object.create(null),
    vol: def.inst === 'hat' ? 0.5 : (def.melodic ? 0.7 : 0.85),
    sound: def.sound || null
  }));
  MK.tracks.forEach(t => {
    if (!t.def.drum) return;
    const pat = DEFAULT_PAT[t.def.id] || [];
    for (let s = 0; s < 256; s++) t.steps[s] = pat.length ? pat[s % 16] : 0;
  });

  const restored = loadProject();
  if (!restored) {
    seedSong();
    MK.patterns = {};
    MK.cur = 'A';
    MK.song = ['A'];
  } else {
    toast('已恢复上次的工程');
  }
  MK.patterns[MK.cur] = snapshotTracks();

  renderSeq();
  renderPianoRoll();
  renderPatternBar();
  renderSongBar();
  renderMixer();
  loadVocalFromDB(b => {
    if (!b) return;
    MK.vocal = { buf: b, vol: 0.9 };
    const st = el('recStatus');
    if (st) st.textContent = '已恢复人声 ' + b.duration.toFixed(1) + ' 秒';
    const dl = el('btnRecDel');
    if (dl) dl.hidden = false;
  });
}

/* ---------------- 工程序列化 ---------------- */
function snapshotTracks() {
  const out = [];
  MK.tracks.forEach(t => {
    const grid = {};
    for (const k in t.grid) grid[k] = Array.prototype.slice.call(t.grid[k]);
    out.push({
      id: t.def.id, steps: Array.prototype.slice.call(t.steps),
      grid: grid, vol: t.vol, mute: !!t.mute, solo: !!t.solo, sound: t.sound || null
    });
  });
  return { bars: parseInt(el('mkBars').value, 10) || 2, tracks: out };
}

function restoreTracks(p) {
  if (!p) return;
  MK.tracks.forEach(t => {
    const src = (p.tracks || []).find(x => x.id === t.def.id);
    if (!src) { t.steps.fill(0); t.grid = Object.create(null); return; }
    t.steps.fill(0);
    (src.steps || []).forEach((v, i) => { if (i < 256) t.steps[i] = v; });
    t.grid = Object.create(null);
    for (const k in (src.grid || {})) {
      const arr = src.grid[k];
      const u = new Uint8Array(256);
      arr.forEach((v, i) => { if (i < 256) u[i] = v; });
      t.grid[k] = u;
    }
    if (typeof src.vol === 'number') t.vol = src.vol;
    t.mute = !!src.mute; t.solo = !!src.solo;
    if (src.sound) t.sound = src.sound;
  });
  if (p.bars) el('mkBars').value = String(p.bars);
}

function serialize() {
  MK.patterns[MK.cur] = snapshotTracks();
  const pats = {};
  for (const k in MK.patterns) pats[k] = MK.patterns[k];
  return {
    v: 2, bpm: +el('mkBpm').value || 100, vol: +el('mkVol').value,
    cur: MK.cur, song: MK.song, patterns: pats,
    hasVocal: !!MK.vocal, vocalLen: MK.vocal ? MK.vocal.buf.duration : 0
  };
}

let saveTimer = 0;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(serialize()));
      const elp = el('saveState');
      if (elp) { elp.textContent = '已自动保存 ' + new Date().toLocaleTimeString('zh-CN', { hour12: false }); }
    } catch (e) { }
  }, 900);
}

function loadProject() {
  let raw = null;
  try { raw = localStorage.getItem(STORE_KEY); } catch (e) { }
  if (!raw) return false;
  let d;
  try { d = JSON.parse(raw); } catch (e) { return false; }
  if (!d || !d.patterns) return false;
  try {
    el('mkBpm').value = d.bpm || 100;
    el('mkVol').value = typeof d.vol === 'number' ? d.vol : 0.85;
    MK.patterns = d.patterns;
    MK.song = Array.isArray(d.song) && d.song.length ? d.song : ['A'];
    MK.cur = d.cur && MK.patterns[d.cur] ? d.cur : Object.keys(MK.patterns)[0];
    restoreTracks(MK.patterns[MK.cur]);
    return true;
  } catch (e) { return false; }
}

/* ---------------- IndexedDB 存人声（localStorage 放不下） ---------------- */
function idb(cb) {
  if (typeof indexedDB === 'undefined') return cb(null);
  let req;
  try { req = indexedDB.open(IDB_NAME, 1); } catch (e) { return cb(null); }
  req.onupgradeneeded = () => { req.result.createObjectStore(IDB_STORE); };
  req.onsuccess = () => cb(req.result);
  req.onerror = () => cb(null);
}
function idbPut(key, val) {
  if (typeof indexedDB === 'undefined') return;
  idb(db => {
    if (!db) return;
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(val, key);
  });
}
function idbGet(key, cb) {
  idb(db => {
    if (!db) return cb(null);
    const tx = db.transaction(IDB_STORE, 'readonly');
    const r = tx.objectStore(IDB_STORE).get(key);
    r.onsuccess = () => cb(r.result || null);
    r.onerror = () => cb(null);
  });
}

/* 把 AudioBuffer 存成 16bit WAV 的 ArrayBuffer */
function bufferToWavArray(buf) {
  const L = buf.getChannelData(0);
  const R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  return encodeWav(L, R, buf.sampleRate, 16);
}
function saveVocalToDB() {
  if (!MK.vocal) { idbPut('vocal', null); return; }
  try { idbPut('vocal', bufferToWavArray(MK.vocal.buf)); } catch (e) { }
}
function loadVocalFromDB(cb) {
  idbGet('vocal', ab => {
    if (!ab) return cb(null);
    AC().decodeAudioData(ab.slice(0)).then(b => cb(b)).catch(() => cb(null));
  });
}

function trackById(id) {
  for (let i = 0; i < MK.tracks.length; i++) if (MK.tracks[i].def.id === id) return MK.tracks[i];
  return null;
}

function setNote(tr, midi, start, len) {
  if (!tr.grid[midi]) tr.grid[midi] = new Uint8Array(256);
  for (let i = 0; i < len && start + i < 256; i++) tr.grid[midi][start + i] = 1;
}

/* 一打开就有一段像样的编曲，不是只有鼓 */
function seedSong() {
  const bar = 16;
  const prog = [
    { root: 45, triad: [57, 60, 64] },   // Am
    { root: 41, triad: [53, 57, 60] },   // F
    { root: 48, triad: [55, 60, 64] },   // C
    { root: 43, triad: [55, 59, 62] }    // G
  ];
  const bass = trackById('bass'), chord = trackById('chord'),
        pad = trackById('pad'), lead = trackById('lead');
  if (!bass) return;
  for (let b = 0; b < 16; b++) {
    const c = prog[b % 4];
    const base = b * bar;
    setNote(bass, c.root, base, 6);
    setNote(bass, c.root, base + 6, 4);
    setNote(bass, c.root + 12, base + 10, 4);
    c.triad.forEach(n => setNote(chord, n, base, 12));
    setNote(pad, c.triad[1] + 12, base, 15);
  }
  // 主旋律：32 步循环，8 次
  const mel = [
    [76, 0, 3], [74, 3, 3], [72, 6, 2], [69, 8, 4],
    [72, 12, 4], [69, 16, 3], [67, 19, 3], [64, 22, 2], [67, 24, 4], [72, 28, 4]
  ];
  for (let rep = 0; rep < 8; rep++) {
    mel.forEach(([m, st, ln]) => setNote(lead, m, rep * 32 + st, ln));
  }
}

let seqCells = [];

function renderSeq() {
  const box = el('mkGrid');
  const total = totalSteps();
  box.innerHTML = '';
  seqCells = [];
  const frag = document.createDocumentFragment();
  MK.tracks.forEach((t, ti) => {
    if (!t.def.drum) return;
    const row = document.createElement('div');
    row.className = 'seqrow';

    const nameBox = document.createElement('div');
    nameBox.className = 'seqname';
    const b = document.createElement('b');
    b.textContent = t.def.name;
    nameBox.appendChild(b);
    row.appendChild(nameBox);

    const steps = document.createElement('div');
    steps.className = 'steps';
    steps.style.gridTemplateColumns = 'repeat(' + total + ',minmax(0,1fr))';
    for (let s = 0; s < total; s++) {
      const b2 = document.createElement('button');
      b2.className = 'step' + ((s % 4 === 0) ? ' beat' : '') + (t.steps[s] ? ' on' : '');
      b2.dataset.t = ti; b2.dataset.s = s;
      if (!seqCells[s]) seqCells[s] = [];
      seqCells[s].push(b2);
      steps.appendChild(b2);
    }
    row.appendChild(steps);
    frag.appendChild(row);
  });
  box.appendChild(frag);
}

/* ---------------- 扒谱 ---------------- */
const TR = { res: null, shift: 0 };

async function transcribeFile(file) {
  if (!file) return;
  showOverlay('正在解码 ' + file.name + ' …');
  try {
    if (await probeMode()) {
      const buf = await AC().decodeAudioData(await file.arrayBuffer());
      await runTranscribe(buf, file.name);
      return;
    }
    const resp = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'X-Filename': encodeURIComponent(file.name || 'audio') },
      body: file
    });
    const info = await resp.json();
    if (!info.ok) throw new Error(info.error || '上传失败');
    const ab = await (await fetch(info.preview)).arrayBuffer();
    const buf = await AC().decodeAudioData(ab.slice(0));
    await runTranscribe(buf, file.name);
  } catch (e) {
    hideOverlay();
    toast('扒谱失败：' + (e.message || e), true);
  }
}

async function runTranscribe(buf, name) {
  el('overlayText').textContent = '正在扒谱…';
  showOverlay('正在扒谱…');
  await new Promise(r => setTimeout(r, 60));
  const L = buf.getChannelData(0);
  const R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  let res;
  try {
    res = TA.analyze(L, R, buf.sampleRate, p => {
      const t = '正在扒谱… ' + Math.round(p * 100) + '%';
      const o = el('overlayText'); if (o) o.textContent = t;
    });
  } catch (e) {
    hideOverlay();
    return toast('分析出错：' + e.message, true);
  }
  hideOverlay();
  if (!res.ok) return toast(res.error || '没识别出旋律', true);
  if (!res.notes.length) return toast('没抓到音符，换一段更清楚的单声部录音试试', true);
  TR.res = res; TR.shift = 0;
  renderTrans(res, name);
  toast('扒到 ' + res.notes.length + ' 个音符');
}

function renderTrans(res, name) {
  el('transPanel').hidden = false;
  const chordTxt = (res.chords && res.chords.length)
    ? res.chords.slice(0, 12).map(c => c.name).join(' · ')
    : '没听出明显和弦';
  el('transMeta').innerHTML =
    '<b>' + res.notes.length + '</b> 音符 · <b>' + res.bpm + '</b> BPM · 调性 <b>' +
    res.key.name + '</b> · 音色像 <b>' + res.inst.label + '</b><br>' +
    '<span style="opacity:.75">和弦走向：' + chordTxt + '</span>';
  drawJianpu();
  el('transHint').textContent = '单声部（哼唱、单音乐器）才准；和弦或合唱会糊在一起。移调后点「导入到段落」。';
}

function drawJianpu() {
  const res = TR.res;
  if (!res) return;
  const box = el('jianpuBox');
  box.innerHTML = '';
  const jp = TA.toJianpu(res.notes, res.key, res.bpm);
  const frag = document.createDocumentFragment();
  jp.tokens.forEach(t => {
    const span = document.createElement('span');
    span.className = 'jp' + (t.oct === 0 ? ' mid' : '');
    span.textContent = t.text;
    if (t.oct !== 0) {
      const dot = document.createElement('i');
      dot.className = 'oct ' + (t.oct > 0 ? 'up' : 'dn');
      dot.textContent = '·'.repeat(Math.min(2, Math.abs(t.oct)));
      span.appendChild(dot);
    }
    if (t.steps <= 2) {
      const u = document.createElement('i');
      u.className = 'dur' + (t.steps === 1 ? ' d2' : '');
      span.appendChild(u);
    }
    frag.appendChild(span);
  });
  box.appendChild(frag);
}

function previewTrans() {
  if (!TR.res) return;
  const ac = AC();
  const tr = trackById(el('transTrack').value) || trackById('lead');
  const spb = 60 / (+el('mkBpm').value || 100) / 4;
  TR.res.notes.slice(0, 200).forEach(n => {
    const t = ac.currentTime + 0.08 + n.startStep * spb;
    triggerInst(ac, ac.destination, tr.def.inst, midiFreq(n.midi + TR.shift), t, 0.75, n.lenStep * spb * 0.92, tr.sound);
  });
}

function importTrans() {
  if (!TR.res) return;
  const pid = el('transTrack').value;
  const tr = trackById(pid);
  if (!tr) return;
  const total = totalSteps();
  tr.grid = Object.create(null);
  let n = 0;
  TR.res.notes.forEach(x => {
    if (x.startStep >= total) return;
    const len = Math.min(x.lenStep, total - x.startStep);
    setNote(tr, x.midi + TR.shift, x.startStep, len);
    n++;
  });
  if (el('mkTrack')) el('mkTrack').value = pid;
  renderPianoRoll();

  // 自动对上 BPM 和小节数
  if (TR.res.bpm) el('mkBpm').value = TR.res.bpm;
  let maxStep = 0;
  TR.res.notes.forEach(x => { maxStep = Math.max(maxStep, x.startStep + x.lenStep); });
  const needBars = Math.max(1, Math.ceil(maxStep / 16));
  const presets = [1, 2, 4, 8];
  const pick = presets.find(b => b >= needBars) || 8;
  el('mkBars').value = String(pick);
  renderSeq(); renderPianoRoll(); renderPatternBar();

  scheduleSave();
  toast('已把 ' + n + ' 个音符写进「' + tr.def.name + '」（BPM ' + TR.res.bpm + ' · ' + pick + ' 小节）');
}

if (el('btnTrans')) el('btnTrans').addEventListener('click', () => safePick('transcribe'));
if (el('transUp')) el('transUp').addEventListener('click', () => {
  if (!TR.res) return;
  TR.shift++; drawJianpu(); toast('整体升 ' + TR.shift + ' 个半音');
});
if (el('transDown')) el('transDown').addEventListener('click', () => {
  if (!TR.res) return;
  TR.shift--; drawJianpu(); toast('整体降 ' + (-TR.shift) + ' 个半音');
});
if (el('transPlay')) el('transPlay').addEventListener('click', previewTrans);
if (el('transImport')) el('transImport').addEventListener('click', importTrans);

/* ---------------- 钢琴卷帘 ---------------- */
function currentMelodicTrack() {
  const sel = el('mkTrack');
  return trackById(sel ? sel.value : 'lead') || trackById('lead');
}

const PAT_IDS = ['A', 'B', 'C', 'D'];

function blankPattern() {
  return {
    bars: parseInt(el('mkBars').value, 10) || 2,
    tracks: MK.tracks.map(t => ({
      id: t.def.id, steps: new Array(256).fill(0),
      grid: {}, vol: t.vol, mute: false, solo: false
    }))
  };
}

function switchPattern(id) {
  if (MK.cur === id) return;
  MK.patterns[MK.cur] = snapshotTracks();
  if (!MK.patterns[id]) MK.patterns[id] = blankPattern();
  restoreTracks(MK.patterns[id]);
  MK.cur = id;
  renderSeq(); renderPianoRoll(); renderPatternBar(); renderSongBar(); renderMixer();
  scheduleSave();
  toast('正在编辑 ' + id + ' 段');
}

function renderPatternBar() {
  const box = el('patBar');
  if (!box) return;
  box.innerHTML = '';
  PAT_IDS.forEach(id => {
    const b = document.createElement('button');
    b.className = 'patbtn' + (id === MK.cur ? ' on' : '') + (MK.patterns[id] ? ' has' : '');
    b.textContent = id;
    b.addEventListener('click', () => switchPattern(id));
    box.appendChild(b);
  });
  const elc = el('patNow');
  if (elc) elc.textContent = MK.cur + ' 段 · ' + (parseInt(el('mkBars').value, 10) || 2) + ' 小节';
}

function renderSongBar() {
  const box = el('songBar');
  if (!box) return;
  box.innerHTML = '';
  MK.song.forEach((pid, i) => {
    const b = document.createElement('button');
    b.className = 'songslot';
    b.textContent = pid;
    b.title = '点一下换成下一段';
    b.addEventListener('click', () => {
      const idx = PAT_IDS.indexOf(pid);
      MK.song[i] = PAT_IDS[(idx + 1) % PAT_IDS.length];
      renderSongBar(); scheduleSave();
    });
    box.appendChild(b);
  });
  const add = document.createElement('button');
  add.className = 'songslot add';
  add.textContent = '＋';
  add.addEventListener('click', () => {
    if (MK.song.length >= 16) return toast('最多 16 段', true);
    MK.song.push(MK.cur); renderSongBar(); scheduleSave();
  });
  box.appendChild(add);
  const del = document.createElement('button');
  del.className = 'songslot del';
  del.textContent = '－';
  del.addEventListener('click', () => {
    if (MK.song.length <= 1) return;
    MK.song.pop(); renderSongBar(); scheduleSave();
  });
  box.appendChild(del);
}

/* ---------------- 混音台 ---------------- */
function renderMixer() {
  const box = el('mixer');
  if (!box) return;
  box.innerHTML = '';
  MK.tracks.forEach(t => {
    const row = document.createElement('div');
    row.className = 'mixrow';
    const nm = document.createElement('span');
    nm.className = 'mname';
    nm.textContent = t.def.name;
    const sl = document.createElement('input');
    sl.type = 'range'; sl.min = '0'; sl.max = '1'; sl.step = '0.01'; sl.value = String(t.vol);
    sl.addEventListener('input', () => { t.vol = +sl.value; scheduleSave(); });
    const m = document.createElement('button');
    m.className = 'mbtn' + (t.mute ? ' off' : '');
    m.textContent = 'M';
    m.addEventListener('click', () => {
      t.mute = !t.mute;
      m.classList.toggle('off', t.mute);
      scheduleSave();
    });
    row.appendChild(nm); row.appendChild(sl); row.appendChild(m);
    box.appendChild(row);
  });
}

function renderPianoRoll() {
  const box = el('pianoRoll');
  if (!box) return;
  const tr = currentMelodicTrack();
  if (!tr) { box.innerHTML = ''; return; }
  const total = totalSteps();
  const low = tr.def.low, high = tr.def.high;
  box.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (let midi = high; midi >= low; midi--) {
    const row = document.createElement('div');
    row.className = 'prrow';
    const lab = document.createElement('div');
    lab.className = 'prlabel' + (midi % 12 === 0 ? ' oct' : '');
    lab.textContent = midi % 12 === 0 ? midiName(midi) : '';
    row.appendChild(lab);
    const cells = document.createElement('div');
    cells.className = 'prcells';
    cells.style.gridTemplateColumns = 'repeat(' + total + ',minmax(0,1fr))';
    const g = tr.grid[midi];
    for (let st = 0; st < total; st++) {
      const c = document.createElement('button');
      c.className = 'prcell' + (st % 4 === 0 ? ' beat' : '') + (g && g[st] ? ' on' : '');
      c.dataset.s = st;
      c.dataset.m = midi;
      cells.appendChild(c);
    }
    row.appendChild(cells);
    frag.appendChild(row);
  }
  box.appendChild(frag);
  const selSound = el('mkSound');
  if (selSound) {
    selSound.innerHTML = '';
    const list = tr.def.sounds || ['synth'];
    list.forEach(k => {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = (SOUNDS[k] && SOUNDS[k].name) || k;
      if ((tr.sound || tr.def.sound) === k) o.selected = true;
      selSound.appendChild(o);
    });
  }
  const hint = el('prHint');
  if (hint) hint.textContent = tr.def.name + ' · ' + midiName(low) + ' – ' + midiName(high) + ' · 点格子画音符，同一行连着的格子会自动连成一个音';
}

function refreshPrRow(tr, midi) {
  const cells = document.querySelectorAll('#pianoRoll .prcell');
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (+c.dataset.m !== midi) continue;
    c.classList.toggle('on', !!(tr.grid[midi] && tr.grid[midi][+c.dataset.s]));
  }
}

function previewMidi(tr, midi) {
  const ac = AC();
  const g = ac.createGain();
  g.gain.value = 0.9;
  g.connect(ac.destination);
  triggerInst(ac, g, tr.def.inst, midiFreq(midi), ac.currentTime + 0.01, 0.9, 0.3, tr.sound);
}

if (el('pianoRoll')) {
  el('pianoRoll').addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('.prcell');
    if (!c) return;
    const tr = currentMelodicTrack();
    if (!tr) return;
    const st = +c.dataset.s, midi = +c.dataset.m;
    if (!tr.grid[midi]) tr.grid[midi] = new Uint8Array(256);
    tr.grid[midi][st] = tr.grid[midi][st] ? 0 : 1;
    refreshPrRow(tr, midi);
    if (tr.grid[midi][st]) previewMidi(tr, midi);
    scheduleSave();
  });
}
if (el('mkTrack')) el('mkTrack').addEventListener('change', renderPianoRoll);
if (el('mkSound')) el('mkSound').addEventListener('change', () => {
  const tr = currentMelodicTrack();
  if (!tr) return;
  tr.sound = el('mkSound').value;
  scheduleSave();
  previewMidi(tr, (tr.def.low + tr.def.high) >> 1);
  toast('音色：' + ((SOUNDS[tr.sound] && SOUNDS[tr.sound].name) || tr.sound));
});
if (el('btnTrackClear')) el('btnTrackClear').addEventListener('click', () => {
  const tr = currentMelodicTrack();
  if (tr) { tr.grid = Object.create(null); renderPianoRoll(); toast('已清空这一轨'); }
});

/* ---------------- 人声录音 ---------------- */
const REC = { rec: null, chunks: [], on: false };

async function toggleRecord() {
  if (REC.on && REC.rec) { REC.rec.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return toast('这个环境不支持录音', true);
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });
    const mr = new MediaRecorder(stream);
    REC.chunks = [];
    mr.ondataavailable = e => { if (e.data && e.data.size) REC.chunks.push(e.data); };
    mr.onstop = async () => {
      REC.on = false;
      el('btnRec').textContent = '🎤 开始录音';
      try { stream.getTracks().forEach(t => t.stop()); } catch (e) { }
      try {
        const blob = new Blob(REC.chunks, { type: mr.mimeType || 'audio/webm' });
        const buf = await AC().decodeAudioData(await blob.arrayBuffer());
        MK.vocal = { buf: buf, vol: 0.9 };
        el('recStatus').textContent = '已录 ' + buf.duration.toFixed(1) + ' 秒';
        el('btnRecDel').hidden = false;
        saveVocalToDB();
        toast('人声录好了，点播放一起听');
      } catch (e) {
        toast('录音解码失败：' + (e.message || e), true);
      }
    };
    mr.start();
    REC.rec = mr;
    REC.on = true;
    el('btnRec').textContent = '⏹ 停止录音';
    el('recStatus').textContent = '录音中…（再点一次停止）';
  } catch (e) {
    toast('拿不到麦克风：' + (e.message || e) + '（需要允许麦克风权限）', true);
  }
}
if (el('btnRec')) el('btnRec').addEventListener('click', toggleRecord);
if (el('btnRecDel')) el('btnRecDel').addEventListener('click', () => {
  MK.vocal = null;
  saveVocalToDB();
  el('recStatus').textContent = '还没录音';
  el('btnRecDel').hidden = true;
  toast('录音已删除');
});

/* 音序器点击：事件委托，256 个格子只挂一个监听 */
el('mkGrid').addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.step');
  if (!b) return;
  const ti = +b.dataset.t, si = +b.dataset.s;
  const t = MK.tracks[ti];
  if (!t) return;
  t.steps[si] = t.steps[si] ? 0 : 1;
  b.classList.toggle('on', !!t.steps[si]);
  if (t.steps[si]) previewStep(t);
  scheduleSave();
});

function getNoise(ac) {
  const key = ac.__id || (ac.__id = Math.random().toString(36).slice(2));
  if (MK.noise[key]) return MK.noise[key];
  const len = Math.floor(ac.sampleRate * 1.2);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  MK.noise[key] = buf;
  return buf;
}

function envGain(ac, t, peak, attack, decay, sustain, dur) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * sustain), t + attack + decay);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + decay + 0.02, dur));
  return g;
}

/* ---------------- 音色引擎 ---------------- */
function voicePiano(ac, dest, freq, t, vol, dur) {
  const partials = [1, 2, 3, 4, 5, 6];
  const gains = [1.0, 0.42, 0.24, 0.14, 0.08, 0.05];
  const decay = [1.0, 0.75, 0.55, 0.42, 0.32, 0.26];
  const base = Math.min(Math.max(dur * 1.15, 0.4), 3.0);
  for (let i = 0; i < partials.length; i++) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = freq * partials[i] * (1 + (i * 0.0004));
    const d = base * decay[i];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * gains[i]), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.12, d));
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + d + 0.08);
  }
}

function voiceEpiano(ac, dest, freq, t, vol, dur) {
  const base = Math.min(Math.max(dur * 1.1, 0.35), 2.2);
  const car = ac.createOscillator(), mod = ac.createOscillator();
  const mg = ac.createGain(), g = ac.createGain();
  car.type = 'sine'; car.frequency.value = freq;
  mod.type = 'sine'; mod.frequency.value = freq * 2;
  mg.gain.setValueAtTime(freq * 1.8, t);
  mg.gain.exponentialRampToValueAtTime(freq * 0.15, t + base * 0.5);
  mod.connect(mg).connect(car.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol * 0.7, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + base);
  car.connect(g).connect(dest);
  car.start(t); mod.start(t);
  car.stop(t + base + 0.05); mod.stop(t + base + 0.05);
}

function voiceGuitar(ac, dest, freq, t, vol, dur) {
  const base = Math.min(Math.max(dur * 1.05, 0.3), 1.6);
  [1, 2, 3, 4].forEach((p, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = p === 1 ? 'triangle' : 'sawtooth';
    o.frequency.value = freq * p * (1 + (Math.random() - 0.5) * 0.004);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(4200, t);
    lp.frequency.exponentialRampToValueAtTime(900, t + base);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * (0.55 / p), t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + base * (1 - i * 0.12));
    o.connect(lp).connect(g).connect(dest);
    o.start(t); o.stop(t + base + 0.05);
  });
  // 拨弦噪声
  try {
    const n = ac.createBufferSource(), nz = ac.createGain(), hp = ac.createBiquadFilter();
    n.buffer = getNoise(ac); n.loop = true;
    hp.type = 'highpass'; hp.frequency.value = 2200;
    nz.gain.setValueAtTime(vol * 0.18, t);
    nz.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    n.connect(hp).connect(nz).connect(dest);
    n.start(t); n.stop(t + 0.06);
  } catch (e) { }
}

function voiceStrings(ac, dest, freq, t, vol, dur) {
  const base = Math.min(Math.max(dur * 1.05, 0.5), 4.0);
  [0, 0.3, -0.3].forEach((det, i) => {
    const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.value = freq;
    o.detune.value = det * 20;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600 + i * 200, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * 0.28, t + Math.min(0.18, base * 0.4));
    g.gain.setValueAtTime(vol * 0.28, t + base * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + base);
    o.connect(lp).connect(g).connect(dest);
    o.start(t); o.stop(t + base + 0.1);
  });
}

function voiceBell(ac, dest, freq, t, vol, dur) {
  const base = Math.min(Math.max(dur * 1.2, 0.5), 2.5);
  const car = ac.createOscillator(), mod = ac.createOscillator();
  const mg = ac.createGain(), g = ac.createGain();
  car.type = 'sine'; car.frequency.value = freq;
  mod.type = 'sine'; mod.frequency.value = freq * 3.01;
  mg.gain.setValueAtTime(freq * 2.2, t);
  mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + base * 0.6);
  mod.connect(mg).connect(car.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol * 0.6, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + base);
  car.connect(g).connect(dest);
  car.start(t); mod.start(t);
  car.stop(t + base + 0.05); mod.stop(t + base + 0.05);
}

function triggerInst(ac, dest, inst, freq, t, vol, durSec, sound) {
  const spb = 60 / (+el('mkBpm').value || 100) / 4;
  const defDur = inst === 'chord' ? spb * 3.6 : inst === 'pad' ? spb * 8 : spb * 1.6;
  const noteDur = durSec || defDur;
  const nz = () => {
    const n = ac.createBufferSource();
    n.buffer = getNoise(ac);
    n.loop = true;
    return n;
  };

  if (inst === 'kick') {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 0.045);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.16);
    o.frequency.exponentialRampToValueAtTime(34, t + 0.42);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1.05 * vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.42 * vol, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + 0.5);
    // 敲击瞬间的「噗」
    try {
      const n = ac.createBufferSource(), ng = ac.createGain(), lp = ac.createBiquadFilter();
      n.buffer = getNoise(ac); n.loop = true;
      lp.type = 'lowpass'; lp.frequency.value = 1400;
      ng.gain.setValueAtTime(0.5 * vol, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
      n.connect(lp).connect(ng).connect(dest);
      n.start(t); n.stop(t + 0.03);
    } catch (e) { }
    return;
  }
  if (inst === 'snare') {
    // 噪声层：带通 + 高通，模拟响弦
    const n = nz(), g = ac.createGain(), bp = ac.createBiquadFilter(), hp = ac.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.55;
    hp.type = 'highpass'; hp.frequency.value = 800;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.62 * vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.30 * vol, t + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0007, t + 0.21);
    n.connect(bp).connect(hp).connect(g).connect(dest);
    n.start(t); n.stop(t + 0.26);
    // 鼓体：两个音（180 / 330Hz），衰减快
    [[182, 0.32], [331, 0.16]].forEach(function (pair) {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(pair[0], t);
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(pair[1] * vol, t + 0.003);
      og.gain.exponentialRampToValueAtTime(0.0004, t + 0.085);
      o.connect(og).connect(dest);
      o.start(t); o.stop(t + 0.12);
    });
    return;
  }
  if (inst === 'hat') {
    // 噪声 + 金属方波叠加 → 更像真镲片
    const n = nz(), g = ac.createGain(), hp = ac.createBiquadFilter(), pk = ac.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 8200;
    pk.type = 'peaking'; pk.frequency.value = 11500; pk.gain.value = 7; pk.Q.value = 1.4;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.30 * vol, t + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.048);
    n.connect(hp).connect(pk).connect(g).connect(dest);
    n.start(t); n.stop(t + 0.07);
    // 金属味
    [1.0, 1.34, 1.68].forEach(function (mul) {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = 'square';
      o.frequency.value = 6200 * mul;
      og.gain.setValueAtTime(0.05 * vol, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      o.connect(og).connect(dest);
      o.start(t); o.stop(t + 0.04);
    });
    return;
  }
  if (inst === 'clap') {
    const n = nz(), g = ac.createGain(), bp = ac.createBiquadFilter(), hp = ac.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1250; bp.Q.value = 1.1;
    hp.type = 'highpass'; hp.frequency.value = 700;
    g.gain.setValueAtTime(0.0001, t);
    // 四次不规则的拍手
    const offs = [0, 0.009, 0.019, 0.030];
    offs.forEach(function (off, k) {
      const tt = t + off;
      const amp = (0.62 - k * 0.08) * vol;
      g.gain.exponentialRampToValueAtTime(amp, tt + 0.0015);
      g.gain.exponentialRampToValueAtTime(amp * 0.25, tt + 0.008);
    });
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.26);
    n.connect(bp).connect(hp).connect(g).connect(dest);
    n.start(t); n.stop(t + 0.3);
    return;
  }

  // 旋律类
  const f0 = typeof freq === 'number' ? freq : noteFreq(freq || 'A4');
  const dur = noteDur;

  const snd = sound || 'synth';
  if (snd === 'piano') { voicePiano(ac, dest, f0, t, vol, dur); return; }
  if (snd === 'epiano') { voiceEpiano(ac, dest, f0, t, vol, dur); return; }
  if (snd === 'guitar') { voiceGuitar(ac, dest, f0, t, vol, dur); return; }
  if (snd === 'strings') { voiceStrings(ac, dest, f0, t, vol, dur); return; }
  if (snd === 'bell') { voiceBell(ac, dest, f0, t, vol, dur); return; }
  if (inst === 'bass') {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f0;
    o2.type = 'sine'; o2.frequency.value = f0;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(260, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55 * vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(lp); o2.connect(lp); lp.connect(g).connect(dest);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    return;
  }
  if (inst === 'chord') {
    [0, 4, 7].forEach((semi, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = f0 * Math.pow(2, semi / 12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.20 * vol, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.12 * vol, t + 0.2);
      g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      o.connect(g).connect(dest);
      o.start(t); o.stop(t + dur + 0.05);
    });
    return;
  }
  if (inst === 'pad') {
    [0, 7, 12].forEach(semi => {
      const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.value = f0 * Math.pow(2, semi / 12);
      o.detune.value = (Math.random() - 0.5) * 14;
      lp.type = 'lowpass'; lp.frequency.value = 1800;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.10 * vol, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      o.connect(lp).connect(g).connect(dest);
      o.start(t); o.stop(t + dur + 0.1);
    });
    return;
  }
  // lead
  const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  o.type = 'square';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.setValueAtTime(f0 * 0.985, t + 0.001);
  o.frequency.exponentialRampToValueAtTime(f0, t + 0.02);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(4200, t);
  lp.frequency.exponentialRampToValueAtTime(1400, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.26 * vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(lp).connect(g).connect(dest);
  o.start(t); o.stop(t + dur + 0.05);
}

function previewStep(track) {
  const ac = AC();
  const g = ac.createGain();
  g.gain.value = 0.9;
  g.connect(ac.destination);
  triggerInst(ac, g, track.def.inst, track.note, ac.currentTime + 0.01, 0.9);
}

function playTrackStep(ac, dest, tr, s, t, vol) {
  const total = totalSteps();
  const spb = 60 / (+el('mkBpm').value || 100) / 4;
  if (tr.def.drum) {
    if (tr.steps[s]) triggerInst(ac, dest, tr.def.inst, null, t, tr.vol * vol);
    return;
  }
  for (const key in tr.grid) {
    const row = tr.grid[key];
    if (!row[s]) continue;
    if (s > 0 && row[s - 1]) continue;
    let e = s;
    while (e < total && row[e]) e++;
    triggerInst(ac, dest, tr.def.inst, midiFreq(+key), t, tr.vol * vol, spb * (e - s) * 0.96, tr.sound);
  }
}

function playStepAt(ac, dest, stepIdx, t, vol) {
  const s = stepIdx % totalSteps();
  MK.tracks.forEach(tr => {
    if (tr.mute) return;
    playTrackStep(ac, dest, tr, s, t, vol);
  });
}

function trackHasContent(tr) {
  if (tr.def.drum) {
    for (let i = 0; i < 256; i++) if (tr.steps[i]) return true;
    return false;
  }
  for (const k in tr.grid) {
    const row = tr.grid[k];
    for (let i = 0; i < 256; i++) if (row[i]) return true;
  }
  return false;
}

/* ---------------- 导出分轨 ---------------- */
async function exportStems() {
  const bpm = +el('mkBpm').value || 100;
  const total = totalSteps();
  const spb = 60 / bpm / 4;
  const vocalLen = MK.vocal ? MK.vocal.buf.duration : 0;
  const dur = Math.max(total * spb + 2.0, vocalLen + 0.5);
  const sr = 44100;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const base = (el('mkName').value || '我的作品').trim() || '我的作品';

  const targets = MK.tracks.filter(tr => trackHasContent(tr) && !tr.mute);
  if (MK.vocal) targets.push(null);  // null = 人声
  if (!targets.length) throw new Error('没有任何轨有内容');

  const files = [];
  for (let i = 0; i < targets.length; i++) {
    const tr = targets[i];
    const oac = new OAC(2, Math.ceil(sr * dur), sr);
    const bus = oac.createGain();
    bus.gain.value = 1;
    bus.connect(oac.destination);

    if (tr === null) {
      const vs = oac.createBufferSource();
      vs.buffer = MK.vocal.buf;
      const vg = oac.createGain();
      vg.gain.value = MK.vocal.vol;
      vs.connect(vg).connect(bus);
      vs.start(0.05);
    } else {
      for (let st = 0; st < total; st++) playTrackStep(oac, bus, tr, st, st * spb + 0.05, 1);
    }
    const rendered = await oac.startRendering();
    const L = rendered.getChannelData(0);
    const R = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : L;
    const ab = encodeWav(L, R, sr, 16);
    files.push({
      name: base + '_' + (tr ? tr.def.name : '人声') + '.wav',
      blob: new Blob([ab], { type: 'audio/wav' })
    });
    const p = el('overlayText');
    if (p) p.textContent = '正在渲染分轨 ' + (i + 1) + '/' + targets.length + '…';
  }
  return files;
}

function clickAt(ac, t, accent) {
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square';
    o.frequency.value = accent ? 1760 : 1100;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(accent ? 0.22 : 0.12, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(ac.destination);
    o.start(t); o.stop(t + 0.06);
  } catch (e) { }
}

function seqTick() {
  const ac = AC();
  const spb = 60 / (+el('mkBpm').value || 100) / 4;
  const vol = +el('mkVol').value;
  while (MK.nextTime < ac.currentTime + 0.15) {
    const t = MK.nextTime;

    // 段尾处理：Song 模式换段，单段模式循环或停
    if (MK.stepInSeg >= totalSteps()) {
      if (MK.songMode && MK.song.length > 1) {
        let next = MK.songIdx + 1;
        if (next >= MK.song.length) {
          if (MK.loop) next = 0; else { stopSeq(); return; }
        }
        const pid = MK.song[next];
        MK.patterns[MK.cur] = snapshotTracks();
        if (MK.patterns[pid]) restoreTracks(MK.patterns[pid]);
        MK.cur = pid;
        MK.songIdx = next;
        MK.stepInSeg = 0;
        renderSeq(); renderPianoRoll();
      } else if (MK.loop) {
        MK.stepInSeg = 0;
      } else {
        stopSeq(); return;
      }
    }

    playStepAt(ac, MK.bus, MK.stepInSeg, t, vol);
    if (MK.metronome && MK.stepInSeg % 4 === 0) {
      clickAt(ac, t, MK.stepInSeg % 16 === 0);
    }
    const s = MK.stepInSeg;
    const delay = Math.max(0, (t - ac.currentTime) * 1000);
    setTimeout(() => highlightStep(s), delay);
    MK.stepInSeg++;
    MK.nextTime += spb;
  }
}

let lastHl = -1;
function highlightStep(s) {
  if (lastHl >= 0 && seqCells[lastHl]) {
    const prev = seqCells[lastHl];
    for (let i = 0; i < prev.length; i++) prev[i].classList.remove('playing');
  }
  if (seqCells[s]) {
    const cur = seqCells[s];
    for (let i = 0; i < cur.length; i++) cur[i].classList.add('playing');
  }
  lastHl = s;
}

function startSeq() {
  const ac = AC();
  if (!MK.bus) {
    MK.bus = ac.createGain();
    MK.bus.connect(ac.destination);
  }
  MK.bus.gain.value = 1;
  if (MK.vocal) {
    try {
      const vs = ac.createBufferSource();
      vs.buffer = MK.vocal.buf;
      const vg = ac.createGain();
      vg.gain.value = MK.vocal.vol;
      vs.connect(vg).connect(ac.destination);
      vs.start(ac.currentTime + 0.08);
      MK.vocalSrc = vs;
    } catch (e) { }
  }
  MK.playing = true;
  MK.step = 0;
  MK.stepInSeg = 0;
  MK.songIdx = 0;
  if (MK.songMode && MK.song.length > 1) {
    MK.patterns[MK.cur] = snapshotTracks();
    const first = MK.song[0];
    if (MK.patterns[first]) { restoreTracks(MK.patterns[first]); MK.cur = first; renderSeq(); renderPianoRoll(); }
  }
  MK.nextTime = ac.currentTime + 0.08;
  MK.timer = setInterval(seqTick, 40);
  el('btnMkPlay').textContent = '❚❚ 暂停';
}
function stopSeq() {
  MK.playing = false;
  clearInterval(MK.timer); MK.timer = 0;
  if (MK.vocalSrc) { try { MK.vocalSrc.stop(); } catch (e) { } MK.vocalSrc = null; }
  el('btnMkPlay').textContent = '▶ 播放';
  el('mkGrid').querySelectorAll('.step.playing').forEach(b => b.classList.remove('playing'));
}

el('btnMkPlay').addEventListener('click', () => {
  if (MK.playing) stopSeq(); else { initSeq(); startSeq(); }
});
el('btnMkStop').addEventListener('click', stopSeq);
if (el('btnSongMode')) el('btnSongMode').addEventListener('click', () => {
  MK.songMode = !MK.songMode;
  el('btnSongMode').textContent = MK.songMode ? '整首顺序' : '单段循环';
  el('btnSongMode').classList.toggle('primary', MK.songMode);
  toast(MK.songMode ? '播完整首（按下面的顺序）' : '只播当前这一段');
});
if (el('btnLoop')) el('btnLoop').addEventListener('click', () => {
  MK.loop = !MK.loop;
  el('btnLoop').textContent = '循环：' + (MK.loop ? '开' : '关');
  el('btnLoop').classList.toggle('primary', MK.loop);
});
if (el('btnMetro')) el('btnMetro').addEventListener('click', () => {
  MK.metronome = !MK.metronome;
  el('btnMetro').textContent = '节拍器：' + (MK.metronome ? '开' : '关');
  el('btnMetro').classList.toggle('primary', MK.metronome);
});
el('btnMkClear').addEventListener('click', () => {
  if (!confirm('清空所有段落？这个操作撤销不了。')) return;
  MK.tracks.forEach(t => { t.steps.fill(0); t.grid = Object.create(null); });
  MK.patterns = { [MK.cur]: snapshotTracks() };
  MK.song = [MK.cur];
  renderSeq(); renderPianoRoll(); renderPatternBar(); renderSongBar();
  scheduleSave();
  toast('已清空');
});
['mkBars'].forEach(id => el(id).addEventListener('change', () => {
  if (!MK.tracks.length) return;
  renderSeq();
  renderPianoRoll();
  renderPatternBar();
  scheduleSave();
}));

async function exportSong() {
  initSeq();
  const bpm = +el('mkBpm').value || 100;
  const bars = parseInt(el('mkBars').value, 10) || 2;
  const total = 16 * bars;
  const spb = 60 / bpm / 4;
  const vocalLen = MK.vocal ? MK.vocal.buf.duration : 0;
  const dur = Math.max(total * spb + 2.0, vocalLen + 0.5);
  const sr = 44100;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const oac = new OAC(2, Math.ceil(sr * dur), sr);
  const bus = oac.createGain();
  bus.gain.value = +el('mkVol').value;
  bus.connect(oac.destination);
  for (let i = 0; i < total; i++) playStepAt(oac, bus, i, i * spb + 0.05, 1);
  if (MK.vocal) {
    try {
      const vs = oac.createBufferSource();
      vs.buffer = MK.vocal.buf;
      const vg = oac.createGain();
      vg.gain.value = MK.vocal.vol;
      vs.connect(vg).connect(bus);
      vs.start(0.05);
    } catch (e) { }
  }
  const rendered = await oac.startRendering();

  const L = rendered.getChannelData(0);
  const R = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : L;
  // 峰值归一
  let peak = 0;
  for (let i = 0; i < L.length; i++) {
    const a = Math.abs(L[i]), b = Math.abs(R[i]);
    if (a > peak) peak = a; if (b > peak) peak = b;
  }
  const k = peak > 0.001 ? 0.92 / peak : 1;
  const LL = new Float32Array(L.length), RR = new Float32Array(R.length);
  for (let i = 0; i < L.length; i++) { LL[i] = L[i] * k; RR[i] = R[i] * k; }

  return { LL, RR, sr, dur };
}

if (el('btnStems')) el('btnStems').addEventListener('click', async () => {
  showOverlay('准备导出分轨…');
  try {
    const files = await exportStems();
    for (let i = 0; i < files.length; i++) {
      setTimeout(() => downloadBlob(files[i].blob, files[i].name), i * 350);
    }
    el('mkResult').className = 'result';
    el('mkResult').innerHTML = '<div class="fileline">已生成 ' + files.length + ' 个分轨</div>' +
      '<div>' + files.map(f => f.name).join('<br>') + '</div>';
    toast('分轨导出中（' + files.length + ' 个文件）');
  } catch (e) {
    el('mkResult').className = 'result error';
    el('mkResult').textContent = '分轨导出失败：' + (e.message || e);
  } finally {
    hideOverlay();
  }
});

el('btnMkExport').addEventListener('click', async () => {
  showOverlay('正在渲染你的曲子…');
  try {
    const { LL, RR, sr } = await exportSong();
    const fmt = el('mkFormat').value;
    const base = (el('mkName').value || '我的作品').trim() || '我的作品';

    if (await probeMode()) {
      const canMp3 = fmt === 'mp3' && window.lamejs;
      const blob = canMp3
        ? encodeMp3(LL, RR, sr, 256)
        : new Blob([encodeWav(LL, RR, sr, 16)], { type: 'audio/wav' });
      const fn = base + (canMp3 ? '.mp3' : '.wav');
      downloadBlob(blob, fn);
      el('mkResult').className = 'result';
      el('mkResult').innerHTML = '<div class="fileline">已生成 ' + fn + '</div>' +
        '<div>已下载到「下载」目录 · ' + hsize(blob.size) +
        (canMp3 ? '' : ' · 网页版出 WAV，要更多格式用 APK') + '</div>';
      toast('曲子做好了 · ' + fn);
      hideOverlay();
      return;
    }

    const blob = await renderWavBlob(LL, RR, sr, 16);
    const res = await sendRender(blob, base + '.' + fmt, fmt, '256', 44100, 2);
    resultBlock(el('mkResult'), res, '成品：');
    if (res.ok) { toast('曲子做好了 · ' + res.name); autoSaveToMusic(res); }
  } catch (e) {
    el('mkResult').className = 'result error';
    el('mkResult').textContent = '渲染失败：' + (e.message || e);
  } finally {
    hideOverlay();
  }
});

/* ================================================================== 工具页 */
function fillToolSources() {
  const sel = el('tlSource');
  const prev = sel.value;
  sel.innerHTML = '';
  if (S.rid) {
    const o = document.createElement('option');
    o.value = S.rid;
    o.textContent = '当前剪辑 · ' + (S.name || '未命名');
    sel.appendChild(o);
  }
  fetch('/api/library').then(r => r.json()).then(d => {
    (d.items || []).forEach(it => {
      const o = document.createElement('option');
      o.value = it.name;
      o.textContent = '作品 · ' + it.name;
      sel.appendChild(o);
    });
    if (!sel.options.length) {
      const o = document.createElement('option');
      o.value = '';
      o.textContent = '（先去剪辑页载入一个音频）';
      sel.appendChild(o);
    }
    if (prev) { for (const o of sel.options) if (o.value === prev) sel.selected = true; }
  }).catch(() => {});
}

function readFx() {
  const ops = [];
  const on = name => {
    const cb = document.querySelector('input[data-fx="' + name + '"]');
    return cb && cb.checked;
  };
  const val = p => parseFloat(document.querySelector('input[data-p="' + p + '"]').value);

  if (on('gain')) ops.push({ type: 'gain', db: val('gaindb') });
  if (on('speed')) ops.push({ type: 'speed', rate: val('speed') });
  if (on('pitch')) ops.push({ type: 'pitch', semitones: val('pitch') });
  if (on('denoise')) ops.push({ type: 'denoise', nf: val('nf') });
  if (on('reverb')) ops.push({ type: 'reverb', mix: val('mix') });
  if (on('lowcut')) ops.push({ type: 'lowcut', hz: val('lowhz') });
  if (on('highcut')) ops.push({ type: 'highcut', hz: val('highhz') });
  if (on('compress')) ops.push({ type: 'compress', ratio: val('cratio') });
  if (on('normalize')) ops.push({ type: 'normalize' });
  if (on('silence_trim')) ops.push({ type: 'silence_trim' });
  if (on('mono')) ops.push({ type: 'mono' });
  return ops;
}

/* 参数值显示 */
document.querySelectorAll('input[data-p]').forEach(inp => {
  const key = inp.dataset.p;
  const out = document.querySelector('[data-v="' + key + '"]');
  const suffix = {
    gaindb: ' dB', speed: 'x', pitch: ' 半音', nf: '', mix: '', lowhz: ' Hz',
    highhz: ' Hz', cratio: ''
  }[key] || '';
  const upd = () => {
    if (!out) return;
    let v = parseFloat(inp.value);
    out.textContent = (key === 'speed' || key === 'cratio' ? v.toFixed(2) : v) + suffix;
  };
  inp.addEventListener('input', upd);
  upd();
});

el('tlRefresh').addEventListener('click', fillToolSources);

el('btnApply').addEventListener('click', async () => {
  const ref = el('tlSource').value;
  if (!ref) return toast('先选一个处理对象', true);
  const ops = readFx();
  if (!ops.length) return toast('至少勾一个效果', true);
  const fmt = el('tlFormat').value;
  showOverlay('正在处理（ffmpeg）…');
  try {
    const res = await fetch('/api/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ref, ops, format: fmt, bitrate: '256',
        samplerate: el('tlRate').value, channels: '2',
        name: (S.rid === ref ? S.name : ref).replace(/\.[^.]+$/, '')
      })
    }).then(r => r.json());
    resultBlock(el('tlResult'), res, '处理完成：');
    if (res.ok) { toast('处理完成'); loadLibrary(); }
  } catch (e) {
    el('tlResult').className = 'result error';
    el('tlResult').textContent = '失败：' + (e.message || e);
  } finally {
    hideOverlay();
  }
});

el('btnTrim').addEventListener('click', async () => {
  const ref = el('tlSource').value;
  if (!ref) return toast('先选一个处理对象', true);
  const start = parseFloat(el('tlStart').value) || 0;
  const endV = el('tlEnd').value.trim();
  const fmt = el('tlFormat').value;
  showOverlay('正在剪切…');
  try {
    const res = await fetch('/api/trim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ref, start, end: endV === '' ? null : parseFloat(endV), format: fmt,
        bitrate: '256', samplerate: el('tlRate').value, channels: '2',
        name: (S.rid === ref ? S.name : ref).replace(/\.[^.]+$/, '')
      })
    }).then(r => r.json());
    resultBlock(el('tlResult'), res, '剪切完成：');
    if (res.ok) { toast('剪切完成'); loadLibrary(); }
  } catch (e) {
    el('tlResult').className = 'result error';
    el('tlResult').textContent = '失败：' + (e.message || e);
  } finally {
    hideOverlay();
  }
});

/* ================================================================== 作品库 */
let libAudio = null;
let libPlaying = '';

async function loadLibrary() {
  const box = el('libList');
  if (await probeMode()) {
    box.innerHTML = '<div class="libempty">网页版不存作品<br>导出的文件直接进手机「下载」目录<br><br>想要作品库和全套格式，装 APK</div>';
    return;
  }
  try {
    const d = await fetch('/api/library').then(r => r.json());
    const items = d.items || [];
    if (!items.length) {
      box.innerHTML = '<div class="libempty">还没有导出过文件<br>去剪辑 / 提取 / 创作页做一个吧</div>';
      return;
    }
    box.innerHTML = '';
    items.forEach(it => {
      const div = document.createElement('div');
      div.className = 'libitem';
      const top = document.createElement('div');
      top.className = 'libtop';
      const tag = document.createElement('span');
      tag.className = 'libtag'; tag.textContent = it.ext || '?';
      const nm = document.createElement('div');
      nm.className = 'libname';
      nm.textContent = it.name;
      top.appendChild(tag); top.appendChild(nm);
      div.appendChild(top);
      const sub = document.createElement('div');
      sub.className = 'libsub';
      sub.textContent = it.size_h + ' · ' + it.time;
      div.appendChild(sub);

      const acts = document.createElement('div');
      acts.className = 'liba';
      const bplay = document.createElement('button');
      bplay.textContent = '▶ 试听';
      bplay.addEventListener('click', () => {
        if (!libAudio) { libAudio = new Audio(); libAudio.addEventListener('ended', () => { libPlaying = ''; updateLibLabels(); }); }
        if (libPlaying === it.name) { libAudio.pause(); libPlaying = ''; }
        else {
          libAudio.src = it.url;
          libAudio.play().catch(() => toast('浏览器不允许播放', true));
          libPlaying = it.name;
        }
        updateLibLabels();
      });
      bplay.dataset.name = it.name;
      const dl = document.createElement('a');
      dl.href = '/download/' + encodeURIComponent(it.name);
      dl.textContent = '下载';
      dl.className = 'prim';
      dl.setAttribute('download', it.name);
      const del = document.createElement('button');
      del.textContent = '删除';
      del.addEventListener('click', async () => {
        if (!confirm('删除 ' + it.name + ' ？')) return;
        await fetch('/api/delete', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: it.name })
        });
        toast('已删除');
        loadLibrary();
      });
      acts.appendChild(bplay); acts.appendChild(dl); acts.appendChild(del);
      div.appendChild(acts);
      box.appendChild(div);
    });
    updateLibLabels();
  } catch (e) {
    box.innerHTML = '<div class="libempty">读取失败：' + (e.message || e) + '</div>';
  }
}
function updateLibLabels() {
  el('libList').querySelectorAll('button[data-name]').forEach(b => {
    b.textContent = (b.dataset.name === libPlaying) ? '❚❚ 暂停' : '▶ 试听';
  });
}
el('btnLibRefresh').addEventListener('click', loadLibrary);

/* ================================================================== 启动 */
window.addEventListener('resize', () => {
  if (S.pcmL) drawWave();
});
window.addEventListener('orientationchange', () => setTimeout(() => { if (S.pcmL) drawWave(); }, 260));

(async function boot() {
  initSeq();
  updateSelInfo();
  updateUI();
  const offline = await probeMode();
  if (!offline) {
    try {
      const d = await (await fetch('/api/health')).json();
      if (d.ok) setStatus('ffmpeg 就绪 · ' + String(d.version || '').slice(0, 12));
      else setStatus('ffmpeg 不可用');
    } catch (e) {
      setStatus('后端未连接');
    }
  }
})();

// 便于调试
window.__S = S;
