// 《菜鸡耻辱》主程序：界面、角色创建、联机、战斗循环
import {
  STATS, SKILLS, SKILL_MAP, ELEMENTS, BUDGET, STAT_MIN, STAT_MAX, MAX_ACTIVE, MAX_PASSIVE,
  HEROES, STATES, heroToChar, COUNTERS, countersOf,
  validateBuild, skillCost, statCost, suggestElement, compileCharacter,
} from '../shared/data.js';
import { createMatch, setInput as simSetInput, tick as simTick, snapshot as simSnapshot, isOver as simOver, botInput, cardBotMove, identityBotMove } from '../shared/sim.js';
import { processPhoto, makeSprites, simpleSprite, makeCharacterArt } from './photo.js';
import { BattleRenderer } from './render.js';
import { Renderer3D } from './render3d.js';
import { sfx, unlockAudio, startBgm, stopBgm, bgmPlaying } from './sfx.js';
import { loadRecords, saveRecord, clearRecords, summarize, MODE_NAME, fmtTime, fmtDate } from './records.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fmt = n => Math.round(n);

const VERSION = 'v9.0';

// 测试版反馈联系方式（用户提供后填入）
const FEEDBACK = {
  qqGroup: '708488422',
  contact: 'QQ 群：708488422',
  note: '这三个模式还在早期测试阶段，欢迎提意见',
};
const ITEM_DEF = {
  pill: { name: '回血丹', icon: '丹', color: '#7dffb0', desc: '回复 30% 体力' },
  talisman: { name: '疾风符', icon: '风', color: '#8fd3ff', desc: '移速 +60%，3 秒' },
  ward: { name: '护身符', icon: '护', color: '#ffd166', desc: '获得 25% 体力护盾' },
  drum: { name: '战鼓', icon: '鼓', color: '#ff8a5c', desc: '攻击力 +35%，5 秒' },
  smoke: { name: '迷烟', icon: '烟', color: '#b9a7ff', desc: '周围敌人眩晕 1.2 秒' },
  ironwall: { name: '铁壁符', icon: '壁', color: '#9fb08a', desc: '受伤减半，4 秒' },
};
const QP = new URLSearchParams(location.search);
const SERVER = (() => {
  const fromUrl = QP.get('server');
  if (fromUrl) { try { localStorage.setItem('cc_server', fromUrl); } catch {} }
  const s = fromUrl || localStorage.getItem('cc_server') || location.origin;
  return String(s).replace(/\/+$/, '');
})();
const ON_SITE = /lld09025\.github\.io$/.test(location.hostname) || QP.get('back') === '1';
const SITE_HOME = QP.get('home') || 'https://lld09025.github.io/';
// 公网静态站（GitHub Pages 之类）没有游戏服务器：允许单人练习，联机要另填地址
const PUBLIC_SITE = (QP.get('server') || localStorage.getItem('cc_server'))
  ? false
  : /\.github\.io$/.test(location.hostname);

const myId = () => (S.local ? S.localId : S.id);

const S = {
  id: null, name: '', char: null, room: null, mode: 'card',
  ws: null, snap: null, prevSnap: null, inGame: false, renderer: null,
  screen: 'home', photo: null, cardSel: null,
  hero: null,
  build: {
    name: '', element: 'fire', chaos: 35,
    stats: Object.fromEntries(STATS.map(s => [s.id, 5])),
    skills: [],
  },
  keys: {}, joy: { active: false, x: 0, y: 0 }, pendingSkills: [],
  local: null, localId: 'me', acc: 0,
};

// ---------------- 网络 ----------------
function connect() {
  const base = SERVER.replace(/^http/, 'ws');
  const ws = new WebSocket(`${base}/ws`);
  S.ws = ws;
  ws.onopen = () => {
    S.tries = 0;
    $('#btn-srv')?.classList.remove('attention');
    ws.send(JSON.stringify({ t: 'hello', name: S.name || '玩家' }));
    if (S.char) ws.send(JSON.stringify({ t: 'char', char: S.char }));
    if (S.room) ws.send(JSON.stringify({ t: 'join', code: S.room.code }));
    setStatus(true);
  };
  ws.onclose = () => {
    setStatus(false);
    S.tries = (S.tries || 0) + 1;
    if (S.tries === 3) {
      toast('连不上服务器：点首页「服务器 改」，填房主手机上的地址');
      $('#btn-srv')?.classList.add('attention');
    }
    setTimeout(connect, S.tries > 3 ? 4000 : 1500);
  };
  ws.onmessage = e => handle(JSON.parse(e.data));
}
function send(msg) { if (S.ws?.readyState === 1) S.ws.send(JSON.stringify(msg)); }

function setStatus(ok) {
  const dot = $('#net-dot');
  if (dot) { dot.className = 'dot ' + (ok ? 'ok' : 'bad'); dot.title = ok ? '已连接' : '断线重连中'; }
}

function handle(m) {
  switch (m.t) {
    case 'welcome': S.id = m.id; break;
    case 'room':
      S.room = m.room;
      if (!m.room) { if (!S.inGame) showScreen('home'); break; }
      if (!S.inGame) renderLobby();
      break;
    case 'begin': startGame(m); break;
    case 'snap': onSnap(m.snap); break;
    case 'over': showResult(m); break;
    case 'error': toast(m.msg); break;
    case 'chat': toast(`${m.from}: ${m.text}`); break;
  }
}

// ---------------- 界面切换 ----------------
function showScreen(name) {
  S.screen = name;
  for (const el of $$('.screen')) el.classList.toggle('on', el.id === 'screen-' + name);
  if (name === 'home') renderHome();
}

// ================= 沉浸式体验 =================
const ELEMENT_FX = {
  fire: { c: '#ff7a3a', kind: 'ember' },
  water: { c: '#6ab8ff', kind: 'ring' },
  wind: { c: '#9fe8c0', kind: 'shard' },
  thunder: { c: '#ffe066', kind: 'bolt' },
  earth: { c: '#c9a06a', kind: 'shard' },
  light: { c: '#fff2c0', kind: 'ring' },
  dark: { c: '#b07cff', kind: 'ember' },
};

// 环境飘火星
function startAmbient() {
  const box = $('#ambient');
  if (!box || box.dataset.on) return;
  box.dataset.on = '1';
  for (let i = 0; i < 14; i++) {
    const e = document.createElement('i');
    e.style.left = (4 + Math.random() * 92) + '%';
    e.style.setProperty('--dur', (7 + Math.random() * 7).toFixed(1) + 's');
    e.style.setProperty('--delay', (-Math.random() * 9).toFixed(1) + 's');
    e.style.setProperty('--dx', ((Math.random() - 0.5) * 70).toFixed(0) + 'px');
    e.style.opacity = '';
    box.appendChild(e);
  }
}

// 受击红晕
function hitVignette() {
  const v = $('#vignette');
  if (!v) return;
  v.classList.remove('on'); void v.offsetWidth; v.classList.add('on');
}

// 棋盘震屏
function boardShake() {
  const b = $('#card-ui');
  if (!b) return;
  b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
  setTimeout(() => b.classList.remove('shake'), 460);
}

// 战报（滚动的战场纪事）
function chronicle(text, kind = '') {
  const box = $('#wc');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'wc-line ' + kind;
  el.innerHTML = text;
  box.prepend(el);
  while (box.children.length > 6) box.lastChild.remove();
  [...box.children].forEach((c, i) => c.classList.toggle('fade', i >= 4));
}

// 技能元素特效
function skillFx(element) {
  const box = $('#skfx');
  if (!box) return;
  const fx = ELEMENT_FX[element] || ELEMENT_FX.fire;
  const cx = innerWidth / 2, cy = innerHeight * 0.52;
  const mk = (cls, n, setup) => {
    for (let i = 0; i < n; i++) {
      const e = document.createElement('div');
      e.className = cls;
      e.style.setProperty('--c', fx.c);
      e.style.left = cx + 'px';
      e.style.top = cy + 'px';
      setup(e, i, n);
      box.appendChild(e);
      setTimeout(() => e.remove(), 1000);
    }
  };
  if (fx.kind === 'ring') {
    mk('ring', 3, (e, i) => { e.style.animationDelay = (i * 0.09) + 's'; });
  } else if (fx.kind === 'bolt') {
    mk('bolt', 5, (e, i) => {
      e.style.left = (cx + (i - 2) * 34) + 'px';
      e.style.top = (cy - 180) + 'px';
      e.style.height = (140 + Math.random() * 90) + 'px';
      e.style.animationDelay = (i * 0.035) + 's';
    });
    mk('ring', 1, () => {});
  } else if (fx.kind === 'shard') {
    mk('shard', 14, (e) => {
      const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 130;
      e.style.setProperty('--sx', (Math.cos(a) * d).toFixed(0) + 'px');
      e.style.setProperty('--sy', (Math.sin(a) * d * 0.7).toFixed(0) + 'px');
    });
  } else {
    mk('ember', 20, (e) => {
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 150;
      e.style.setProperty('--sx', (Math.cos(a) * d * 0.6).toFixed(0) + 'px');
      e.style.setProperty('--sy', (-40 - Math.random() * 110).toFixed(0) + 'px');
    });
    mk('ring', 1, () => {});
  }
}

// ---- 多人身份局：座位条 ----
const ROLE_NAME = { lord: '君王', chancellor: '相邦', rebel: '叛军', schemer: '纵横家' };
// 卡牌类模式（1v1 战牌 + 多人身份局）：共用卡牌界面
const isCardLike = (m) => m === 'card' || m === 'identity';

// 座位条（2~8 人）：显示所有对手，可点选目标
function seatBar(snap, meId, onPick) {
  const seats = snap.players.filter(p => p.id !== meId);
  const activeId = snap.active;
  const tgt = S.cardTarget || null;
  const pickable = !!onPick && S.needTarget;
  return `<div class="sgs-seats">${seats.map(p => {
    const isTurn = p.id === activeId;
    const meTurn = snap.active === meId;
    const isDead = p.dead || p.alive === false;
    const cls = ['sgs-seat'];
    if (isTurn) cls.push(meTurn ? 'turn' : 'turn-foe');
    if (isDead) cls.push('dead');
    if (tgt === p.id) cls.push('target');
    if (pickable && !isDead) cls.push('pickable');
    // 身份徽标：君王恒公开；其他人死了也公开（身份局惯例）
    const role = (p.roleRevealed || p.role === 'lord' || isDead) ? (p.role || null) : null;
    return `<div class="${cls.join(' ')}" data-seat="${p.id}">
      ${role ? `<span class="role-badge ${role}">${ROLE_NAME[role] || ''}</span>` : ''}
      <img src="art/heroes/${p.heroId || 'baiqi'}-face.jpg" alt="">
      <div class="st-b">
        <div class="st-n">${p.name}</div>
        <div class="st-hp">${Array.from({ length: p.maxHp || 0 }, (_, i) =>
          `<i class="${i < (p.hp || 0) ? 'on' : ''}"></i>`).join('')}</div>
        <div class="st-c">手牌 ${p.handCount ?? 0}${p.armor ? ' · 甲 ' + p.armor : ''}</div>
      </div>
      ${p.seat != null ? `<span class="seat-no">${p.seat + 1}</span>` : ''}
    </div>`;
  }).join('')}</div>`;
}

// 身份揭示演出
function roleRevealShow(role, isMe) {
  const box = $('#roleReveal');
  if (!box) return;
  const tip = { lord: '你是君王 · 明置身份', chancellor: '你是相邦 · 辅佐君王',
    rebel: '你是叛军 · 推翻君王', schemer: '你是纵横家 · 先除众人' }[role] || '';
  box.innerHTML = `<div class="rr-card" style="background-image:url(art/roles/${role}.jpg)"></div>
    <div class="rr-tip">${tip}</div>`;
  box.classList.add('on');
  sfx.turn?.();
  setTimeout(() => { box.classList.remove('on'); box.innerHTML = ''; }, 1700);
}

// 开局演出
function openingShow(meHero, foeHero) {
  const box = $('#opening');
  if (!box) return;
  const h = (hero, mine) => hero ? `<div class="op-h">
      <img src="art/heroes/${hero.id}-face.jpg" alt="">
      <b>${hero.name || ''}</b><i>${mine ? '你' : '对手'}</i></div>` : '';
  box.innerHTML = `<div class="op-in">
    <h1>战国杀</h1>
    <div class="op-vs">对 局 开 始</div>
    <div class="op-heroes">${h(meHero, true)}<span class="op-x">对</span>${h(foeHero, false)}</div>
  </div>`;
  box.classList.add('on');
  (win => 0)(0);
  setTimeout(() => { box.classList.remove('on'); box.innerHTML = ''; }, 2150);
}

// ---------------- 反馈（测试版） ----------------
function renderFeedback() {
  const box = $('#fb-bar');
  if (!box) return;
  box.innerHTML = `<span class="fb-dot"></span>
    <b>影斗 / 推塔 / 乱斗 是测试版</b>
    <span class="fb-sub">${FEEDBACK.note} · QQ 群 ${FEEDBACK.qqGroup}</span>
    <button id="fb-open">提意见</button>`;
  $('#fb-open').onclick = openFeedback;
}

function openFeedback() {
  sfx.ui();
  const box = $('#feedback');
  const rows = [
    ['影斗 / 推塔 / 乱斗', '测试版', '这三个月读模式还在早期，机制、手感、画面都可能大改'],
    ['战国杀（卡牌）', '正式版', '牌池、平衡、演出已完成，可以当成品玩'],
  ];
  box.innerHTML = `<div class="fb-panel">
    <div class="fb-head"><h3>提意见</h3><button id="fb-close">关闭</button></div>
    <div class="fb-state">
      ${rows.map(([n, s2, d]) => `<div class="fb-row ${s2 === '测试版' ? 'beta' : ''}">
        <b>${n}</b><i>${s2}</i><p>${d}</p></div>`).join('')}
    </div>
    <div class="fb-how">
      <h4>怎么反馈</h4>
      <ol>
        <li>说清楚是<b>哪个模式</b>、<b>什么操作下</b>出的问题</li>
        <li>截个图或录一小段，比纯文字有用得多</li>
        <li>说你的<b>期望</b>是什么（"我希望打起来更快"比"不好玩"有用）</li>
      </ol>
    </div>
    <div class="fb-contact">
      <h4>联系我们</h4>
      <div class="fb-cv"><span>QQ 群</span><b>${FEEDBACK.qqGroup}</b></div>
      <button id="fb-copy">复制群号</button>
      <button id="fb-join" class="primary">打开 QQ 加群</button>
    </div>
    <div class="fb-ver">当前版本 ${VERSION}</div>
  </div>`;
  box.classList.add('on');
  $('#fb-close').onclick = () => { box.classList.remove('on'); sfx.ui(); };
  const cp = $('#fb-copy');
  if (cp) cp.onclick = () => {
    navigator.clipboard?.writeText(FEEDBACK.qqGroup).then(() => toast('群号已复制'), () => toast('复制失败'));
  };
  const jn = $('#fb-join');
  if (jn) jn.onclick = () => {
    // QQ 群卡片：手机上直接唤起 QQ，桌面端回落网页
    const scheme = `mqqapi://card/show_pslcard?src_type=internal&version=1&uin=${FEEDBACK.qqGroup}&card_type=group&source=qrcode`;
    try { location.href = scheme; } catch { /* 忽略 */ }
    setTimeout(() => {
      if (!document.hidden) window.open(`https://qm.qq.com/cgi-bin/qm/qr?k=&group_code=${FEEDBACK.qqGroup}`, '_blank');
    }, 900);
  };
}

// ---------------- 首页 ----------------
function renderHome() {
  const m = $('#home-mode');
  m.innerHTML = '';
  const modes = [
    { id: 'card', name: '战国杀', sub: '1v1 卡牌对战', icon: 'i-card',
      tags: '47 牌面 · 109 张牌池 · 七雄武将', main: true },
    { id: 'identity', name: '合纵局', sub: '3-8 人身份对战', icon: 'i-team',
      tags: '君王 · 相邦 · 叛军 · 纵横家', multi: true },
    { id: 'fight', name: '影斗', sub: '1v1 实时格斗', icon: 'i-sword', tags: '连招 · 重击 · 技能', beta: true },
    { id: 'moba', name: '推塔', sub: '团战推塔', icon: 'i-team', tags: '兵线 · 防御塔 · 基地', beta: true },
    { id: 'arena', name: '乱斗', sub: '2-6 人团战', icon: 'i-bolt', tags: '抢人头 · 先到 8 分', beta: true },
  ];
  for (const md of modes) {
    const b = document.createElement('button');
    b.className = 'mode-card' + (S.mode === md.id ? ' sel' : '') + (md.main ? ' main-mode' : '');
    b.dataset.mode = md.id;
    b.innerHTML = `
      <span class="m-ic"><svg><use href="#${md.icon}"/></svg></span>
      <span class="m-name">${md.name}${md.main ? '<i class="main-tag">主玩法</i>' : ''}${md.multi ? '<i class="multi-tag">多人</i>' : ''}${md.beta ? '<i class="beta-tag">测试版</i>' : ''}</span>
      <span class="m-sub">${md.sub}</span>
      <span class="m-tags">${md.tags}</span>`;
    b.onclick = () => { S.mode = md.id; renderHome(); };
    m.appendChild(b);
  }
  startAmbient();
  $('#home-char').textContent = S.char ? `${S.char.name} · ${ELEMENTS[S.char.element]?.name}` : '还没创建角色';
  $('#home-char').className = 'charline ' + (S.char ? 'has' : '');
  renderFeedback();
}

// ---------------- 角色创建 ----------------
function renderCreator() {
  const b = S.build;
  $('#c-name').value = b.name || S.name || '';
  renderElementChips();
  renderStatSliders();
  renderSkillGrid();
  updateBudget();
  const chaos = S.build.chaos;
  $('#c-preview-inner').innerHTML = S.photo
    ? `<div class="pv-wrap" style="--tilt:${(0.5 + chaos / 22).toFixed(2)}deg;--sq:${(1 + chaos / 260).toFixed(3)};--dur:${(1.6 - chaos / 90).toFixed(2)}s">
         <img class="pv" src="${S.photo.sprite}" alt="立绘">
       </div>
       <div class="hint">${S.photo.cutout ? '已自动抠图' : '背景复杂，保留原图'}</div>`
    : `<div class="ph">📷<br>上传全身照<br><small>自动抠图 + 抽象滤镜</small></div>`;
  $('#c-chaos').value = chaos;
  $('#c-chaos-val').textContent = chaos;
}

function renderElementChips() {
  const box = $('#c-elements');
  box.innerHTML = '';
  for (const [id, el] of Object.entries(ELEMENTS)) {
    const b = document.createElement('button');
    b.className = 'chip' + (S.build.element === id ? ' sel' : '');
    b.style.setProperty('--c', el.color);
    b.innerHTML = `<b>${el.name}</b><small>${el.desc}</small>`;
    b.onclick = () => { S.build.element = id; renderElementChips(); renderSkillGrid(); updateBudget(); };
    box.appendChild(b);
  }
}

function renderStatSliders() {
  const box = $('#c-stats');
  box.innerHTML = '';
  for (const st of STATS) {
    const v = S.build.stats[st.id];
    const row = document.createElement('div');
    row.className = 'stat-row';
    row.innerHTML = `
      <div class="sl"><b>${st.name}</b><small>${st.desc}</small></div>
      <input type="range" min="${STAT_MIN}" max="${STAT_MAX}" value="${v}">
      <div class="sv">${v}<small>${Math.round(v * st.weight)}点</small></div>`;
    row.querySelector('input').oninput = e => {
      S.build.stats[st.id] = Number(e.target.value);
      renderStatSliders(); updateBudget();
    };
    box.appendChild(row);
  }
}

function renderSkillGrid() {
  const box = $('#c-skills');
  box.innerHTML = '';
  const used = S.build.skills;
  const activeCount = used.filter(id => SKILL_MAP[id]?.type !== 'passive').length;
  const passiveCount = used.filter(id => SKILL_MAP[id]?.type === 'passive').length;
  $('#c-skill-count').textContent = `主动 ${activeCount}/${MAX_ACTIVE} · 锁定技 ${passiveCount}/${MAX_PASSIVE}`;

  for (const sk of SKILLS) {
    const on = used.includes(sk.id);
    const cost = skillCost(sk, S.build.element);
    const el = ELEMENTS[sk.element];
    const b = document.createElement('button');
    b.className = 'skill-card' + (on ? ' sel' : '') + (sk.type === 'passive' ? ' passive' : '');
    b.style.setProperty('--c', el?.color || '#888');
    const affordable = on || (sk.type === 'passive'
      ? passiveCount < MAX_PASSIVE
      : activeCount < MAX_ACTIVE);
    b.innerHTML = `
      <div class="sk-top"><span class="sk-el">${el?.name || ''}</span><b>${sk.name}</b>
      ${sk.type === 'passive' ? '<span class="sk-lock">锁定</span>' : ''}
      <span class="sk-cost">${cost}点</span></div>
      <div class="sk-desc">${sk.desc}</div>
      <div class="sk-tags">${(sk.tags || []).map(t => `<i>${t}</i>`).join('')}</div>`;
    b.onclick = () => {
      if (on) S.build.skills = used.filter(id => id !== sk.id);
      else if (affordable) S.build.skills.push(sk.id);
      else { toast(sk.type === 'passive' ? '锁定技最多 2 个' : '主动最多 4 个'); return; }
      renderSkillGrid(); updateBudget();
    };
    box.appendChild(b);
  }
}

function updateBudget() {
  const b = S.build;
  b.name = $('#c-name').value.trim();
  const v = validateBuild({ name: b.name, element: b.element, stats: b.stats, skills: b.skills });
  const left = BUDGET - v.used;
  $('#c-budget').innerHTML = `
    <div class="budget-bar"><div style="width:${Math.min(100, v.used / BUDGET * 100)}%"></div></div>
    <div class="budget-txt"><b class="${left < 0 ? 'bad' : 'good'}">${left}</b> / ${BUDGET} 点剩余</div>`;
  $('#c-warn').innerHTML = [
    ...v.errs.map(e => `<div class="w bad">✖ ${e}</div>`),
    ...v.warns.map(w => `<div class="w warn">⚠ ${w}</div>`),
  ].join('');
  $('#c-save').disabled = !v.ok;
  $('#c-save').textContent = v.ok ? '保存角色' : (v.errs[0] || '规则未满足');
}

async function onPhoto(file) {
  if (!file) return;
  if (file.size > 30 * 1024 * 1024) return toast('这张图太大了，换一张');
  toast('处理照片中…');
  if (!file) return;
  toast('处理照片中…');
  let r = null;
  try {
    r = await processPhoto(file, { chaos: S.build.chaos / 100 });
  } catch (e) {
    console.error('抠图失败', e);
    try { r = await simpleSprite(file); } catch (e2) {
      console.error('兜底也失败', e2);
      return toast('这张图读不出来，换一张试试');
    }
  }
  S.photo = r;
  S.hero = null;
  S.build.element = suggestElement(r.avgRgb, r.bodyRatio);
  if (!S.build.name) {
    S.build.name = S.name || '阿鸡';
    const inp = $('#c-name'); if (inp) inp.value = S.build.name;
  }
  renderCreator();
  toast(r.cutout ? '抠图完成，调抽象度看看' : '背景较复杂，已保留原图');
}

function saveChar() {
  const b = S.build;
  b.name = $('#c-name')?.value.trim() ?? b.name;
  const v = validateBuild({ name: b.name, element: b.element, stats: b.stats, skills: b.skills });
  if (!v.ok) return toast(v.errs[0]);
  const char = {
    name: b.name.trim().slice(0, 12), element: b.element, stats: { ...b.stats },
    skills: [...b.skills], sprite: S.photo?.sprite || null, avatar: S.photo?.avatar || null,
    chaos: b.chaos, bodyRatio: S.photo?.bodyRatio || 2.2,
    state: S.hero?.state || null, title: S.hero?.title || null,
  };
  S.char = compileCharacter({ ...char, id: S.id || 'me' });
  localStorage.setItem('cc_char', JSON.stringify(char));
  send({ t: 'char', char });
  toast('角色已保存');
  showScreen(S.room ? 'lobby' : 'home');
}

// ---------------- 裁切 ----------------
const CROP = { img: null, box: { x: 0, y: 0, w: 0, h: 0 }, drag: null, scale: 1, ox: 0, oy: 0, src: null };

function openCrop() {
  const src = S.photo?.src;
  if (!src) return toast('先传一张照片');
  CROP.img = src;
  CROP.src = src;
  const b = autoPersonBox(src);
  CROP.box = b;
  $('#crop').classList.add('on');
  drawCrop();
}

function autoPersonBox(img) {
  // 用 alpha 包围盒猜人物位置
  const c = document.createElement('canvas');
  const w = Math.min(240, img.width), h = Math.round(img.height * w / img.width);
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  let d = null;
  try { d = ctx.getImageData(0, 0, w, h).data; } catch {}
  if (!d) return { x: img.width * 0.15, y: 0, w: img.width * 0.7, h: img.height };
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 40) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 <= x0) return { x: 0, y: 0, w: img.width, h: img.height };
  const pad = Math.round((x1 - x0) * 0.06);
  const k = img.width / w;
  return {
    x: Math.max(0, (x0 - pad) * k), y: Math.max(0, (y0 - pad) * k),
    w: Math.min(img.width, (x1 - x0 + pad * 2) * k), h: Math.min(img.height, (y1 - y0 + pad * 2) * k),
  };
}

function drawCrop() {
  const c = $('#crop-canvas');
  const r = c.parentElement.getBoundingClientRect();
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = Math.max(1, Math.round(r.width * dpr));
  c.height = Math.max(1, Math.round(r.height * dpr));
  const ctx = c.getContext('2d');
  const img = CROP.img;
  const s = Math.min(c.width / img.width, c.height / img.height);
  CROP.scale = s;
  CROP.ox = (c.width - img.width * s) / 2;
  CROP.oy = (c.height - img.height * s) / 2;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#0b0806';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, CROP.ox, CROP.oy, img.width * s, img.height * s);
  // 遮罩
  const b = CROP.box;
  const X = CROP.ox + b.x * s, Y = CROP.oy + b.y * s, Wd = b.w * s, Hd = b.h * s;
  ctx.fillStyle = 'rgba(0,0,0,.62)';
  ctx.fillRect(0, 0, c.width, Y);
  ctx.fillRect(0, Y + Hd, c.width, c.height - Y - Hd);
  ctx.fillRect(0, Y, X, Hd);
  ctx.fillRect(X + Wd, Y, c.width - X - Wd, Hd);
  // 框
  ctx.strokeStyle = '#4dffc3';
  ctx.lineWidth = 2 * dpr;
  ctx.strokeRect(X, Y, Wd, Hd);
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 3 * dpr;
  ctx.lineCap = 'round';
  const g = 22 * dpr;
  for (const [cx2, cy2] of [[X, Y], [X + Wd, Y], [X, Y + Hd], [X + Wd, Y + Hd]]) {
    ctx.beginPath(); ctx.moveTo(cx2 - g, cy2); ctx.lineTo(cx2 + g, cy2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx2, cy2 - g); ctx.lineTo(cx2, cy2 + g); ctx.stroke();
  }
}

function cropHit(clientX, clientY) {
  const c = $('#crop-canvas');
  const r = c.getBoundingClientRect();
  const px = (clientX - r.left) * (c.width / r.width);
  const py = (clientY - r.top) * (c.height / r.height);
  const ix = (px - CROP.ox) / CROP.scale;
  const iy = (py - CROP.oy) / CROP.scale;
  const b = CROP.box;
  const near = (v, t) => Math.abs(v - t) < 26 / CROP.scale;
  const left = near(ix, b.x), right = near(ix, b.x + b.w);
  const top = near(iy, b.y), bot = near(iy, b.y + b.h);
  const inside = ix > b.x && ix < b.x + b.w && iy > b.y && iy < b.y + b.h;
  if (left && top) return { mode: 'lt', sx: ix, sy: iy, box: { ...b } };
  if (right && top) return { mode: 'rt', sx: ix, sy: iy, box: { ...b } };
  if (left && bot) return { mode: 'lb', sx: ix, sy: iy, box: { ...b } };
  if (right && bot) return { mode: 'rb', sx: ix, sy: iy, box: { ...b } };
  if (left) return { mode: 'l', sx: ix, sy: iy, box: { ...b } };
  if (right) return { mode: 'r', sx: ix, sy: iy, box: { ...b } };
  if (top) return { mode: 't', sx: ix, sy: iy, box: { ...b } };
  if (bot) return { mode: 'b', sx: ix, sy: iy, box: { ...b } };
  if (inside) return { mode: 'move', sx: ix, sy: iy, box: { ...b } };
  return { mode: 'new', sx: ix, sy: iy, box: { x: ix, y: iy, w: 1, h: 1 } };
}

function cropMove(clientX, clientY) {
  if (!CROP.drag) return;
  const c = $('#crop-canvas');
  const r = c.getBoundingClientRect();
  const ix = ((clientX - r.left) * (c.width / r.width) - CROP.ox) / CROP.scale;
  const iy = ((clientY - r.top) * (c.height / r.height) - CROP.oy) / CROP.scale;
  const o = CROP.drag.box, m = CROP.drag.mode;
  const IW = CROP.img.width, IH = CROP.img.height;
  const dx = ix - CROP.drag.sx, dy = iy - CROP.drag.sy;
  let b = { ...o };
  if (m === 'move') { b.x = o.x + dx; b.y = o.y + dy; }
  else if (m === 'new') { b.w = Math.max(8, ix - o.x); b.h = Math.max(8, iy - o.y); }
  else {
    if (m.includes('l')) { b.x = o.x + dx; b.w = o.w - dx; }
    if (m.includes('r')) { b.w = o.w + dx; }
    if (m.includes('t')) { b.y = o.y + dy; b.h = o.h - dy; }
    if (m.includes('b')) { b.h = o.h + dy; }
  }
  b.w = Math.max(16, b.w); b.h = Math.max(16, b.h);
  b.x = Math.max(0, Math.min(IW - b.w, b.x));
  b.y = Math.max(0, Math.min(IH - b.h, b.y));
  b.w = Math.min(IW - b.x, b.w); b.h = Math.min(IH - b.y, b.h);
  CROP.box = b;
  drawCrop();
}

function applyCrop() {
  const img = CROP.img, b = CROP.box;
  const out = document.createElement('canvas');
  const scale = Math.min(1, 540 / Math.max(b.h, 1));
  out.width = Math.max(1, Math.round(b.w * scale));
  out.height = Math.max(1, Math.round(b.h * scale));
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, out.width, out.height);
  S.photo = S.photo || {};
  S.photo.src = out;
  S.photo.bodyRatio = out.height / out.width;
  const sp = makeSprites(out, S.build.chaos / 100);
  S.photo.sprite = sp.sprite;
  S.photo.avatar = sp.avatar;
  try { const art = makeCharacterArt(out); S.photo.face = art.face; S.photo.art = art; } catch {}
  S.hero = null;
  $('#crop').classList.remove('on');
  renderCreator();
  toast('已裁切');
}

function bindCrop() {
  const c = $('#crop-canvas');
  const down = e => {
    const t = e.touches ? e.touches[0] : e;
    CROP.drag = cropHit(t.clientX, t.clientY);
    cropMove(t.clientX, t.clientY);
    e.preventDefault();
  };
  const move = e => {
    if (!CROP.drag) return;
    const t = e.touches ? e.touches[0] : e;
    cropMove(t.clientX, t.clientY);
    e.preventDefault();
  };
  const up = () => { CROP.drag = null; };
  c.addEventListener('touchstart', down, { passive: false });
  c.addEventListener('touchmove', move, { passive: false });
  c.addEventListener('touchend', up);
  c.addEventListener('mousedown', down);
  addEventListener('mousemove', move);
  addEventListener('mouseup', up);
  const gBtn = $('#btn-gender');
  if (gBtn) {
    const gg = S.build.gender || 'male';
    gBtn.textContent = '体型 ' + (gg === 'female' ? '女' : '男');
    gBtn.onclick = () => {
      S.build.gender = (S.build.gender === 'female') ? 'male' : 'female';
      gBtn.textContent = '体型 ' + (S.build.gender === 'female' ? '女' : '男');
      renderCreator();
      toast(S.build.gender === 'female' ? '已切换为女性体型（法杖/长袍）' : '已切换为男性体型（重甲/长剑）');
      sfx.ui();
    };
  }
  $('#btn-crop').onclick = openCrop;
  $('#crop-ok').onclick = applyCrop;
  $('#crop-cancel').onclick = () => $('#crop').classList.remove('on');
  $('#crop-fit').onclick = () => { const i = CROP.img; CROP.box = { x: 0, y: 0, w: i.width, h: i.height }; drawCrop(); };
  $('#crop-person').onclick = () => { CROP.box = autoPersonBox(CROP.img); drawCrop(); };
  $('#crop-reset').onclick = () => { CROP.img = CROP.src; CROP.box = autoPersonBox(CROP.src); drawCrop(); };
  $('#crop-zoom').oninput = e => {
    const z = Number(e.target.value) / 100;
    const b = CROP.box, img = CROP.img;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const nw = Math.min(img.width, img.width / z), nh = Math.min(img.height, img.height / z);
    CROP.box = {
      x: Math.max(0, Math.min(img.width - nw, cx - nw / 2)),
      y: Math.max(0, Math.min(img.height - nh, cy - nh / 2)), w: nw, h: nh,
    };
    drawCrop();
  };
  addEventListener('resize', () => { if ($('#crop').classList.contains('on')) drawCrop(); });
}

// ---------------- 手动修图 ----------------
const RT = { work: null, data: null, orig: null, scale: 1, ox: 0, oy: 0, mode: 'erase', size: 28, drawing: false, undo: [] };

function openRetouch() {
  if (!S.photo?.src) return toast('先传一张照片');
  const src = S.photo.src;
  const work = document.createElement('canvas');
  work.width = src.width; work.height = src.height;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  wctx.drawImage(src, 0, 0);
  RT.work = work;
  RT.ctx = wctx;
  RT.data = wctx.getImageData(0, 0, work.width, work.height);
  RT.orig = new Uint8ClampedArray(RT.data.data);
  RT.undo = [];
  $('#retouch').classList.add('on');
  resizeRetouch();
  drawRetouch();
}

function resizeRetouch() {
  if (!RT.work) return;
  const stage = $('.rt-stage');
  const r = stage.getBoundingClientRect();
  const dpr = Math.min(2, devicePixelRatio || 1);
  const c = $('#rt-canvas');
  c.width = Math.max(1, Math.round(r.width * dpr));
  c.height = Math.max(1, Math.round(r.height * dpr));
  const s = Math.min(c.width / RT.work.width, c.height / RT.work.height);
  RT.scale = s;
  RT.ox = (c.width - RT.work.width * s) / 2;
  RT.oy = (c.height - RT.work.height * s) / 2;
  drawRetouch();
}

function drawRetouch() {
  const c = $('#rt-canvas');
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  RT.ctx.putImageData(RT.data, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(RT.work, RT.ox, RT.oy, RT.work.width * RT.scale, RT.work.height * RT.scale);
}

function stampAt(clientX, clientY) {
  const c = $('#rt-canvas');
  const rect = c.getBoundingClientRect();
  const cx = (clientX - rect.left) * (c.width / rect.width);
  const cy = (clientY - rect.top) * (c.height / rect.height);
  const ix = (cx - RT.ox) / RT.scale;
  const iy = (cy - RT.oy) / RT.scale;
  const rad = RT.size / 2;
  const w = RT.work.width, h = RT.work.height;
  const d = RT.data.data;
  const o = RT.orig;
  for (let y = Math.max(0, Math.floor(iy - rad)); y < Math.min(h, iy + rad); y++) {
    for (let x = Math.max(0, Math.floor(ix - rad)); x < Math.min(w, ix + rad); x++) {
      if ((x - ix) ** 2 + (y - iy) ** 2 > rad * rad) continue;
      const i = (y * w + x) * 4;
      if (RT.mode === 'erase') d[i + 3] = 0;
      else { d[i] = o[i]; d[i + 1] = o[i + 1]; d[i + 2] = o[i + 2]; d[i + 3] = 255; }
    }
  }
  drawRetouch();
}

function closeRetouch(apply) {
  if (apply && RT.work) {
    const out = document.createElement('canvas');
    out.width = RT.work.width; out.height = RT.work.height;
    const octx = out.getContext('2d');
    RT.ctx.putImageData(RT.data, 0, 0);
    octx.drawImage(RT.ctx.canvas, 0, 0);
    S.photo.src = out;
    S.photo.cutout = true;
    const sp = makeSprites(out, S.build.chaos / 100);
    S.photo.sprite = sp.sprite;
    S.photo.avatar = sp.avatar;
    try { const art = makeCharacterArt(out); S.photo.face = art.face; S.photo.art = art; } catch {}
  }
  $('#retouch').classList.remove('on');
  renderCreator();
}

function bindRetouch() {
  const c = $('#rt-canvas');
  const down = e => {
    if (!RT.work) return;
    RT.drawing = true;
    RT.undo.push(new Uint8ClampedArray(RT.data.data));
    if (RT.undo.length > 8) RT.undo.shift();
    stampAt(e.clientX, e.clientY);
    e.preventDefault();
  };
  const move = e => {
    if (!RT.drawing) return;
    const t = e.touches ? e.touches[0] : e;
    stampAt(t.clientX, t.clientY);
    e.preventDefault();
  };
  const up = () => { RT.drawing = false; };
  c.addEventListener('touchstart', down, { passive: false });
  c.addEventListener('touchmove', move, { passive: false });
  c.addEventListener('touchend', up);
  c.addEventListener('mousedown', down);
  addEventListener('mousemove', move);
  addEventListener('mouseup', up);

  $$('.rt-mode').forEach(b => b.onclick = () => {
    RT.mode = b.dataset.mode;
    $$('.rt-mode').forEach(x => x.classList.toggle('sel', x === b));
  });
  $('#rt-size').oninput = e => { RT.size = Number(e.target.value); };
  $('#rt-undo').onclick = () => {
    const prev = RT.undo.pop();
    if (!prev) return toast('没有可撤销的');
    RT.data.data.set(prev);
    drawRetouch();
  };
  $('#rt-done').onclick = () => closeRetouch(true);
  $('#rt-cancel').onclick = () => closeRetouch(false);
  $('#btn-retouch').onclick = openRetouch;
  $('#btn-hero').onclick = openHeroes;
  $('#sel-back').onclick = () => showScreen('home');
  $('#sel-reroll').onclick = () => { SEL.foe = HEROES[Math.floor(Math.random() * HEROES.length)]; sfx.ui(); renderSelect(); };
  $('#sel-start').onclick = () => { sfx.win(); startSoloCard(); };
  $('#help-close').onclick = () => $('#help').classList.remove('on');
  $('#heroes-close').onclick = () => $('#heroes').classList.remove('on');
  addEventListener('resize', () => { if ($('#retouch').classList.contains('on')) resizeRetouch(); });
}

// ---------------- 战绩 ----------------
function openStats() {
  showScreen('stats');
  renderStats();
}

function renderStats() {
  const list = loadRecords();
  const s = summarize(list);
  $('#stats-sum').innerHTML = `
    <div class="sm-grid">
      <div class="sm-cell"><b>${s.total}</b><span>总场次</span></div>
      <div class="sm-cell"><b>${s.win}</b><span>胜</span></div>
      <div class="sm-cell"><b>${s.lose}</b><span>负</span></div>
      <div class="sm-cell"><b>${s.winRate}%</b><span>胜率</span></div>
      <div class="sm-cell"><b>${s.kills}</b><span>总击杀</span></div>
      <div class="sm-cell"><b>${s.deaths}</b><span>总死亡</span></div>
      <div class="sm-cell"><b>${s.kd.toFixed(2)}</b><span>K/D</span></div>
      <div class="sm-cell"><b>${s.bestCombo}</b><span>最高连击</span></div>
    </div>
    <div class="sm-foot">累计输出 ${s.dealt} 伤害 · 承受 ${s.taken} · 释放 ${s.casts} 次技能 · 总时长 ${fmtTime(s.playMs)}</div>`;

  const modes = ['fight', 'moba', 'arena', 'card'];
  $('#stats-modes').innerHTML = modes.map(m => {
    const b = s.byMode[m] || { total: 0, win: 0, lose: 0, kills: 0, deaths: 0, dealt: 0 };
    const wr = b.total ? Math.round(b.win / b.total * 100) : 0;
    return `<div class="stm-row">
      <span class="stm-name">${MODE_NAME[m]}</span>
      <span class="stm-bar"><i style="width:${wr}%"></i></span>
      <span class="stm-num">${b.total} 场 · ${wr}%</span>
      <span class="stm-sub">击杀 ${b.kills} · 死亡 ${b.deaths} · 输出 ${b.dealt}</span>
    </div>`;
  }).join('');

  $('#stats-count').textContent = list.length ? `共 ${list.length} 条` : '';
  if (!list.length) {
    $('#stats-list').innerHTML = '<div class="stats-empty">还没有对局记录<br><small>打一局就会记在这里</small></div>';
  } else {
    $('#stats-list').innerHTML = list.slice(0, 40).map(r => {
      const cls = r.win === true ? 'win' : r.win === false ? 'lose' : 'draw';
      const label = r.win === true ? '胜' : r.win === false ? '负' : '平';
      return `<div class="sr-row ${cls}">
        <span class="sr-tag">${label}</span>
        <span class="sr-main"><b>${MODE_NAME[r.mode] || r.mode}</b>
          <small>${fmtDate(r.ts)} · ${fmtTime(r.ms || 0)} · ${r.players || 1} 人${r.local ? '' : ' · 联机'}</small></span>
        <span class="sr-stat">击杀 ${r.kills || 0} / 死亡 ${r.deaths || 0}<small>输出 ${Math.round(r.dealt || 0)}</small></span>
      </div>`;
    }).join('');
  }
}

// 一局结束记一条
// 卡牌结算演出（带本局统计和关键牌）
function showCardGameOver(ev, snap) {
  const win = ev.winner === (S.local ? S.localId : S.id);
  const box = $('#result');
  haptic(win ? 'win' : 'die');
  const stats = ev.stats || {};
  const rows = [
    ['回合数', ev.rounds],
    ['打出牌数', stats.cardPlays],
    ['造成伤害', stats.damage],
    ['触发判定', stats.judges],
    ['摸牌', stats.draws],
    ['技能释放', stats.skillUses],
  ].filter(([, v]) => v != null);
  const mvp = ev.mvpCard;
  box.classList.add('on');
  $('#screen-game').classList.add('result-on');
  box.innerHTML = `<div class="res ${win ? 'win' : 'lose'}">
    <h2>${win ? '胜利！' : '失败…'}</h2>
    <p>战国杀 · ${ev.rounds} 回合 · ${ev.hpLeft}/${ev.maxHp} 体力</p>
    ${mvp ? `<div class="cg-mvp"><b>关键牌</b>
      <span class="cg-card" style="background-image:url(art/cards/${mvp.id}.jpg)">
        <i>${mvp.name}</i><em>×${mvp.count}</em></span></div>` : ''}
    <div class="cg-stats">${rows.map(([k, v]) =>
      `<div class="cg-cell"><b>${v}</b><span>${k}</span></div>`).join('')}</div>
    ${ev.equip?.length ? `<div class="cg-equip">装备：${ev.equip.join(' · ')}</div>` : ''}
    <div class="res-btns">
      <button id="res-again">再来一局</button>
      <button id="res-home">回首页</button>
    </div></div>`;
  $('#res-again').onclick = () => {
    box.classList.remove('on'); $('#screen-game').classList.remove('result-on');
    S.local = null; S.localDone = false; S.inGame = false; S.loopOn = false;
    openSelect();
  };
  $('#res-home').onclick = () => {
    box.classList.remove('on'); $('#screen-game').classList.remove('result-on');
    S.local = null; S.localDone = false; S.inGame = false; S.loopOn = false;
    showScreen('home');
  };
}

function recordMatch(m) {
  const myId = S.local ? S.localId : S.id;
  const snap = S.snapLocal || S.snap;
  const players = snap?.players || [];
  const me = players.find(p => p.id === myId);
  if (!me) return;
  const mode = S.local ? S.local.mode : (S.room?.mode || 'fight');
  const team = me.team;
  const win = m.winner === null ? null
    : m.winner === myId ? true
    : m.winner === 'team' + team ? true
    : String(m.winner).startsWith('team') ? false
    : m.winner === myId ? true : false;
  saveRecord({
    ts: Date.now(), mode, local: !!S.local, players: players.length,
    win: win === null ? null : (m.winner === myId || m.winner === 'team' + team ? true : false),
    kills: me.kills || 0, deaths: me.deaths || 0,
    dealt: me.stat?.dealt || 0, taken: me.stat?.taken || 0,
    casts: me.stat?.casts || 0, maxCombo: me.stat?.maxCombo || 0,
    ms: Math.round((snap?.t || 0) * 1000),
  });
}

// ---------------- 连杀播报 ----------------
function showStreak(text, n) {
  const el = $('#streak');
  if (!el) return;
  el.textContent = text;
  el.className = 'streak on n' + Math.min(n, 6);
  clearTimeout(S._streakT);
  S._streakT = setTimeout(() => { el.className = 'streak'; }, 1400);
  sfx.streak?.(n);
}

// ---------------- 强化商店 ----------------
const UPGRADE_DEF = [
  { id: 'atk', name: '攻击强化', cost: 300, desc: '攻击力 +12%', max: 5 },
  { id: 'hp', name: '体质强化', cost: 280, desc: '体力上限 +15%', max: 5 },
  { id: 'def', name: '护甲强化', cost: 320, desc: '减伤 +6%', max: 4 },
  { id: 'spd', name: '疾行强化', cost: 260, desc: '移速 +10%', max: 4 },
];

function openShop() {
  const snap = S.local ? S.snapLocal : S.snap;
  const me = snap?.players.find(p => p.id === (S.local ? S.localId : S.id));
  if (!me) return;
  $('#shop-gold').textContent = `金币 ${Math.round(me.gold || 0)}`;
  const ups = me.upgrades || {};
  const SK_UP = [
    { max: 3, cost: [220, 380, 560] },
  ][0];
  const skills = (me.skills || []).filter((sk) => sk.type !== 'passive');
  const lvOf = me.skillLv || {};
  const cds = me.skillCd || {};
  const muls = me.skillMul || {};
  const skillRows = skills.map((sk) => {
    const lv = lvOf[sk.id] || 0;
    const full = lv >= SK_UP.max;
    const cost = SK_UP.cost[Math.min(lv, SK_UP.cost.length - 1)];
    const poor = (me.gold || 0) < cost;
    return `<button class="shop-row skill ${full || poor ? 'dis' : ''}${full ? ' full' : ''}" data-skill="${sk.id}">
      <span class="sr-name">${sk.name}<small>冷却 ${(cds[sk.id] ?? sk.cd).toFixed(1)}s · 伤害 ×${(muls[sk.id] ?? 1).toFixed(2)}</small></span>
      <span class="sr-lv">${'●'.repeat(lv)}${'○'.repeat(SK_UP.max - lv)}</span>
      <span class="sr-cost">${full ? '满级' : cost}</span>
    </button>`;
  }).join('');
  const hasMoba = snap?.mode === 'moba';
  $('#shop-list').innerHTML = (hasMoba && skills.length
      ? `<div class="shop-sec">技能升级</div>${skillRows}` : '')
    + UPGRADE_DEF.map(u => {
    const lv = ups[u.id] || 0;
    const full = lv >= u.max;
    const poor = (me.gold || 0) < u.cost;
    const dis = full || poor;
    return `<button class="shop-row ${dis ? 'dis' : ''}" data-up="${u.id}">
      <span class="sr-name">${u.name}<small>${u.desc}</small></span>
      <span class="sr-lv">${'●'.repeat(lv)}${'○'.repeat(u.max - lv)}</span>
      <span class="sr-cost">${full ? '满级' : u.cost}</span>
    </button>`;
  }).join('');
  $$('.shop-row', $('#shop-list')).forEach(b => {
    b.onclick = () => {
      if (b.classList.contains('dis')) { toast('金币不够或已满级'); return; }
      sfx.ui();
      if (b.dataset.skill) cardInput({ type: 'skillup', id: b.dataset.skill });
      else cardInput({ type: 'buy', id: b.dataset.up });
      setTimeout(openShop, 140);
    };
  });
  $('#shop').classList.add('on');
}

// ---------------- 战国武将 ----------------
function openHeroes() {
  const grid = $('#heroes-grid');
  const mine = S.photo ? `<button class="hero-tile mine" data-id="__mine" style="--c:#4dffc3">
      <span class="ht-top"><i>我</i><em>照片角色</em></span>
      <b>${S.build.name || '我朋友'}</b>
      <small>用你上传的照片 + 自己配的主动技和锁定技</small>
      <span class="ht-stats">体${S.build.stats.hp} 攻${S.build.stats.atk} 防${S.build.stats.def} 速${S.build.stats.spd}</span>
    </button>` : '';
  grid.innerHTML = mine + HEROES.map(h => {
    const st = STATES[h.state] || { color: '#8fa0c0' };
    return `<button class="hero-tile" data-id="${h.id}" style="--c:${st.color}">
      <span class="ht-top"><i>${h.state}</i><em>${h.title}</em></span>
      <b>${h.name}</b>
      <small>${h.desc}</small>
      <span class="ht-stats">体${h.stats.hp} 攻${h.stats.atk} 防${h.stats.def} 速${h.stats.spd} 暴${h.stats.crit} 能${h.stats.energy}</span>
    </button>`;
  }).join('');
  $$('.hero-tile', grid).forEach(b => {
    b.onclick = () => {
      if (b.dataset.id === '__mine') { $('#heroes').classList.remove('on'); renderCreator(); return; }
      const hero = HEROES.find(h => h.id === b.dataset.id);
      if (!hero) return;
      S.hero = hero;
      S.photo = null;
      S.build = {
        name: hero.name, element: hero.element, chaos: 20,
        stats: { ...hero.stats }, skills: [...hero.skills],
      };
      $('#heroes').classList.remove('on');
      renderCreator();
      toast(`${hero.state}·${hero.name} 已选中，保存后即可出阵`);
    };
  });
  $('#heroes').classList.add('on');
}

// ---------------- 房间 ----------------
function renderLobby() {
  showScreen('lobby');
  const r = S.room;
  if (!r) return;
  const modeName = { fight: '影斗 1v1', arena: '乱斗团战', card: '牌决 1v1' }[r.mode] || r.mode;
  $('#lobby-code').textContent = r.code;
  const qr = $('#lobby-qr');
  const joinUrl = `${location.origin}/?code=${r.code}`;
  if (qr.dataset.u !== joinUrl) { qr.dataset.u = joinUrl; qr.src = SERVER + '/qr?u=' + encodeURIComponent(joinUrl); }
  $('#lobby-mode').textContent = modeName;
  const list = $('#lobby-players');
  list.innerHTML = '';
  for (const p of r.players) {
    const row = document.createElement('div');
    row.className = 'lobby-row';
    const avatar = p.char?.avatar ? `<img src="${p.char.avatar}">` : `<div class="ph-mini">?</div>`;
    row.innerHTML = `${avatar}
      <div class="li"><b>${p.name}${p.host ? ' 👑' : ''}</b>
      <small>${p.char ? `${p.char.name} · ${ELEMENTS[p.char.element]?.name}` : '还没建角色'}</small></div>
      <span class="ready ${p.ready ? 'on' : ''}">${p.ready ? '已准备' : '未准备'}</span>`;
    list.appendChild(row);
  }
  const me = r.players.find(p => p.id === S.id);
  $('#btn-ready').textContent = me?.ready ? '取消准备' : '准备';
  $('#btn-start').style.display = r.host === S.id ? '' : 'none';
  $('#btn-start').disabled = !r.players.every(p => p.ready && p.char);
  $('#lobby-tip').textContent = r.players.length < 2 ? '再等一个人进来…把房间号发给朋友' : '全部准备后，房主点开始';
}

// 按照片特点推荐技能：高瘦→机动远程，敦实→生存近战，色调→元素
function photoTraits() {
  const r = S.photo;
  if (!r) return { tags: ['爆发', '范围'], el: S.build.element, bright: 0.5 };
  const [R, G, B] = r.avgRgb;
  return {
    tags: r.bodyRatio > 2.5 ? ['机动', '远程', '爆发']
      : r.bodyRatio > 1.9 ? ['爆发', '范围', '控制']
      : ['生存', '近战', '团队'],
    el: S.build.element,
    bright: (0.299 * R + 0.587 * G + 0.114 * B) / 255,
  };
}

function recommendBuild() {
  const tr = photoTraits();
  const scored = SKILLS.map(sk => {
    let sc = 0;
    if (sk.element === tr.el) sc += 3;
    for (const t of sk.tags || []) if (tr.tags.includes(t)) sc += 2;
    if (tr.bright > 0.62 && sk.element === 'light') sc += 1;
    if (tr.bright < 0.38 && sk.element === 'dark') sc += 1;
    if (sk.kind === 'heal' && tr.tags.includes('团队')) sc += 1;
    return { sk, sc: sc + Math.random() * 0.8 };
  }).sort((a, b) => b.sc - a.sc);

  S.build.skills = [];
  // 先按体型挑两个锁定技
  const lockPref = tr.tags.includes('生存') ? ['p_guard', 'p_tough', 'p_wall']
    : tr.tags.includes('机动') ? ['p_swiftcard', 'p_swift', 'p_hawk']
    : ['p_hawk', 'p_vamp', 'p_scheme'];
  for (const id of lockPref) {
    if (S.build.skills.filter(x => SKILL_MAP[x].type === 'passive').length >= MAX_PASSIVE) break;
    if (SKILL_MAP[id] && !S.build.skills.includes(id)) S.build.skills.push(id);
  }
  for (const { sk } of scored) {
    if (S.build.skills.length >= MAX_ACTIVE + MAX_PASSIVE) break;
    const nAct = S.build.skills.filter(id => SKILL_MAP[id].type !== 'passive').length;
    const nPas = S.build.skills.length - nAct;
    if (sk.type === 'passive' ? nPas >= MAX_PASSIVE : nAct >= MAX_ACTIVE) continue;
    S.build.skills.push(sk.id);
    const v = validateBuild({ name: 'x', element: S.build.element, stats: S.build.stats, skills: S.build.skills });
    if (!v.ok) S.build.skills.pop();
  }
  renderSkillGrid(); updateBudget();
  toast(S.photo ? '已按照片特点推荐' : '还没有照片，按元素推荐');
}

// ---------------- 单人练习 ----------------
const DIFF = {
  easy: { react: 0.55, atkChance: 0.5, skillChance: 0.3, atkMul: 0.8, hpMul: 0.85 },
  normal: { react: 0.3, atkChance: 0.8, skillChance: 0.55, atkMul: 1, hpMul: 1 },
  hard: { react: 0.16, atkChance: 0.96, skillChance: 0.8, atkMul: 1.12, hpMul: 1.1 },
};
function diffCfg() { return DIFF[S.diff] || DIFF.normal; }

function randomAiChar() {
  const cfg = diffCfg();
  const hero = HEROES[Math.floor(Math.random() * HEROES.length)];
  const ch = compileCharacter({ ...heroToChar(hero), id: 'ai' });
  ch.atk *= cfg.atkMul;
  ch.maxHp = Math.round(ch.maxHp * cfg.hpMul);
  ch.name = `${hero.state}·${hero.name}`;
  return ch;
}

function startSolo(mode) {
  const bf = $('#beta-flag');
  if (bf) bf.style.display = (mode !== 'card') ? '' : 'none';
  if (mode === 'card') return openSelect();
  if (mode === 'identity') return openIdentitySetup();
  if (mode === 'moba') return startSoloMoba();
  const mine = S.char || compileCharacter({
    id: 'me', name: S.build.name || S.name || '菜鸡', element: S.build.element,
    chaos: S.build.chaos, stats: S.build.stats, skills: S.build.skills.length ? S.build.skills : ['flame_shot', 'gale_step', 'thunder_palm', 'p_rage'],
    sprite: S.photo?.sprite, avatar: S.photo?.avatar, bodyRatio: S.photo?.bodyRatio || 2.2,
  });
  const ai = randomAiChar();
  S.local = createMatch({
    mode, seed: Date.now(),
    players: [{ id: 'me', name: mine.name, char: mine }, { id: 'ai', name: ai.name, char: ai }],
  });
  S.localId = 'me';
  S.acc = 0;
  startGame({ mode, local: true, roster: [
    { id: 'me', name: mine.name, sprite: mine.sprite, avatar: mine.avatar },
    { id: 'ai', name: ai.name, sprite: ai.sprite, avatar: ai.avatar },
  ] });
}

let aiNext = 0;
// ---------- 战国杀选将 ----------
const SEL = { me: null, foe: null };
function openSelect() {
  preloadHeroArt();
  preloadCardArt();
  // 没有自己的角色也能玩：直接选一个战国武将
  if (S.char) SEL.me = { kind: 'photo' };
  else if (!SEL.me || SEL.me.kind === 'photo') SEL.me = { kind: 'hero', id: HEROES[Math.floor(Math.random() * HEROES.length)].id };
  if (!SEL.foe) SEL.foe = HEROES[Math.floor(Math.random() * HEROES.length)];
  renderSelect();
  showScreen('select');
}

function heroTileHTML(hero, selected, mine) {
  if (hero === '__mine') {
    return `<button class="sel-tile mine ${selected ? 'sel' : ''}" data-h="__mine" style="--c:#4dffc3">
      <b>我的照片角色</b><small>${S.char?.name || '我朋友'} · 照片立牌 + 自己配的技能</small></button>`;
  }
  if (hero === '__photo') {
    return `<button class="sel-tile mine ${selected ? 'sel' : ''}" data-h="__photo" style="--c:#4dffc3">
      <b>我的照片角色</b><small>${S.char?.name || '我朋友'}</small></button>`;
  }
  const st = STATES[hero.state] || { color: '#8fa0c0' };
  return `<button class="sel-tile has-img ${selected ? 'sel' : ''}" data-h="${hero.id}" style="--c:${st.color}">
    <img class="st-img" src="art/heroes/${hero.id}-face.jpg" alt="">
    <span class="st-body">
      <span class="st-top"><i>${hero.state}</i><em>${hero.title}</em></span>
      <b>${hero.name}</b>
      <small>${hero.desc}</small>
    </span>
  </button>`;
}

function renderSelect() {
  const mineTile = S.char ? heroTileHTML('__photo', SEL.me?.kind === 'photo') : '';
  $('#sel-grid').innerHTML = [mineTile]
    .concat(HEROES.map(h => heroTileHTML(h, SEL.me?.kind === 'hero' && SEL.me.id === h.id)))
    .join('');
  $$('.sel-tile', $('#sel-grid')).forEach(b => {
    b.onclick = () => {
      if (b.dataset.h === '__photo') SEL.me = { kind: 'photo' };
      else SEL.me = { kind: 'hero', id: b.dataset.h };
      sfx.card();
      renderSelect();
    };
  });
  const tip = $('#sel-tip');
  if (tip) {
    tip.textContent = S.char ? '' : '还没有自己的角色 —— 先用下面的战国武将开打，或回首页「创建/修改角色」上传朋友的照片';
  }
  const meHero = SEL.me?.kind === 'hero' ? HEROES.find(h => h.id === SEL.me.id) : null;
  $('#sel-me').innerHTML = meHero
    ? `<div class="sel-card has-img" style="--c:${STATES[meHero.state]?.color || '#8fa0c0'}">
        <img class="sc-img" src="art/heroes/${meHero.id}-face.jpg" alt="">
        <span class="st-body"><b>${meHero.name}</b><small>${meHero.title} · ${meHero.desc}</small></span></div>`
    : `<div class="sel-card mine"><b>${S.char?.name || '你的照片角色'}</b><small>照片立牌 · ${(S.char?.skills || []).filter(x => x.type !== 'passive').length} 主动 · ${(S.char?.skills || []).filter(x => x.type === 'passive').length} 锁定技</small></div>`;
  const f = SEL.foe;
  $('#sel-foe').innerHTML = `<div class="sel-card has-img" style="--c:${STATES[f.state]?.color || '#8fa0c0'}">
    <img class="sc-img" src="art/heroes/${f.id}-face.jpg" alt="">
    <span class="st-body"><b>${f.name}</b><small>${f.title} · ${f.desc}</small></span></div>`;
}

function startSoloMoba() {
  const mine = S.char || compileCharacter({ ...heroToChar(HEROES[0]), id: 'me' });
  const players = [{ id: 'me', name: mine.name, char: mine }];
  const seen = new Set([mine.name]);
  for (let i = 0; i < 5; i++) {
    let c = randomAiChar(), guard = 0;
    while (seen.has(c.name) && guard++ < 10) c = randomAiChar();
    seen.add(c.name);
    players.push({ id: 'ai' + i, name: c.name, char: c });
  }
  S.local = createMatch({ mode: 'moba', seed: Date.now(), players });
  S.localId = 'me';
  S.acc = 0;
  startGame({ mode: 'moba', local: true, roster: players.map(p => ({
    id: p.id, name: p.name, sprite: p.char.sprite, avatar: p.char.avatar,
  })) });
}

const HERO_ART = new Set();
function preloadHeroArt() {
  for (const h of HEROES) {
    if (HERO_ART.has(h.id)) continue;
    HERO_ART.add(h.id);
    const im = new Image();
    im.src = `art/heroes/${h.id}-face.jpg`;
  }
}

const ART_SET = new Set();
function preloadCardArt() {
  // 手牌用到的 + 常见牌，提前加载，避免发牌时才下载
  for (const sk of SKILLS) {
    const key = 'sk_' + sk.id;
    if (ART_SET.has(key)) continue;
    ART_SET.add(key);
    const im = new Image();
    im.src = `art/skills/${sk.id}.jpg`;
  }
  const keys = ['sha','shan','tao','jiu','wuzhong','juedou','guohe','shunshou','nanman','wanjian',
    'taoyuan','lebu','bingliang','shandian','wanbi','changping','hezong','lianheng','hufu','tuntian',
    'jitun','zongheng','shuanggou','shenniu','crossbow','qinggang','bagua','renwang','dilu','chitu',
    'ganjiang','yuanyang','baili','jueying'];
  for (const k of keys) {
    if (ART_SET.has(k)) continue;
    ART_SET.add(k);
    const im = new Image();
    im.src = `art/cards/${k}.jpg`;
  }
}
window.preloadCardArt = preloadCardArt;

// 合纵局：先选人数
function openIdentitySetup() {
  const box = $('#identitySetup');
  box.innerHTML = `<div class="ids-panel">
    <h3>合纵局</h3>
    <p class="ids-sub">3~8 人身份对战 · 与其他玩家对战请建房</p>
    <div class="ids-nums">
      ${[3,4,5,6,7,8].map(n => `<button data-n="${n}">
        <b>${n}</b><span>人</span>
        <em>${n <= 4 ? '快局' : n <= 6 ? '标准' : '混战'}</em></button>`).join('')}
    </div>
    <div class="ids-roles">
      <span class="role-badge lord">君王</span> 杀光叛军与纵横家
      <span class="role-badge chancellor">相邦</span> 保君王
      <span class="role-badge rebel">叛军</span> 杀君王
      <span class="role-badge schemer">纵横家</span> 先除众人
    </div>
    <button id="ids-close" class="ids-close">返回</button>
  </div>`;
  box.classList.add('on');
  $('#ids-close').onclick = () => { box.classList.remove('on'); sfx.ui(); };
  $$('.ids-nums button', box).forEach(b => {
    b.onclick = () => { box.classList.remove('on'); sfx.ui(); startSoloIdentity(Number(b.dataset.n)); };
  });
}

function startSoloIdentity(n) {
  const mine = S.char || compileCharacter({
    id: 'me', name: S.build.name || S.name || '菜鸡', element: S.build.element,
    chaos: S.build.chaos, stats: S.build.stats,
    skills: S.build.skills.length ? S.build.skills : ['flame_shot', 'gale_step', 'thunder_palm', 'p_rage'],
  });
  const used = new Set([mine.heroId]);
  const players = [{ id: 'me', name: mine.name || '你', char: mine }];
  for (let i = 1; i < n; i++) {
    let h = HEROES[Math.floor(Math.random() * HEROES.length)];
    let guard = 0;
    while (used.has(h.id) && guard++ < 30) h = HEROES[Math.floor(Math.random() * HEROES.length)];
    used.add(h.id);
    players.push({ id: 'ai' + i, name: h.name, char: compileCharacter({ ...heroToChar(h), id: 'ai' + i }) });
  }
  S.local = createMatch({ mode: 'identity', seed: Date.now(), players });
  S.localId = 'me';
  S.cardAcc = 0;
  S.identitySig = null;
  startGame({ mode: 'identity', local: true, roster: players.map(p => ({ id: p.id, name: p.name })) });
  // 身份揭示
  const meP = players[0];
  setTimeout(() => {
    const snap = simSnapshot(S.local, 'me');
    const r = snap.players.find(x => x.id === 'me');
    if (r && r.role) roleRevealShow(r.role, true);
  }, 2400);
}

function startSoloCard() {
  const meH = S.char && HEROES.find(h => h.id === S.char.heroId);
  const foeH = (SEL && SEL.foe) || null;
  setTimeout(() => openingShow(meH, foeH), 260);
  preloadCardArt();
  const base = S.char || compileCharacter({ ...heroToChar(HEROES[0]), id: 'me' });
  let mine = base;
  if (SEL.me?.kind === 'hero') {
    const h = HEROES.find(x => x.id === SEL.me.id);
    mine = compileCharacter({ ...heroToChar(h), id: 'me' });
  }
  const ai = compileCharacter({ ...heroToChar(SEL.foe || HEROES[0]), id: 'ai' });
  S.local = createMatch({ mode: 'card', seed: Date.now(),
    players: [{ id: 'me', name: mine.name, char: mine }, { id: 'ai', name: ai.name, char: ai }] });
  S.localId = 'me';
  S.cardAcc = 0;
  S.cardFirst = true;
  startGame({ mode: 'card', local: true, roster: [
    { id: 'me', name: mine.name, sprite: mine.sprite, avatar: mine.avatar },
    { id: 'ai', name: ai.name, sprite: ai.sprite, avatar: ai.avatar },
  ] });
}
function _unusedStartSoloCard() {
  const mine = S.char || compileCharacter({
    id: 'me', name: S.build.name || S.name || '菜鸡', element: S.build.element,
    chaos: S.build.chaos, stats: S.build.stats,
    skills: S.build.skills.length ? S.build.skills : ['flame_shot', 'gale_step', 'thunder_palm', 'p_rage'],
    sprite: S.photo?.sprite, avatar: S.photo?.avatar, bodyRatio: S.photo?.bodyRatio || 2.2,
  });
  const ai = randomAiChar();
  S.local = createMatch({ mode: 'card', seed: Date.now(),
    players: [{ id: 'me', name: mine.name, char: mine }, { id: 'ai', name: ai.name, char: ai }] });
  S.localId = 'me';
  S.cardAcc = 0;
  startGame({ mode: 'card', local: true, roster: [
    { id: 'me', name: mine.name, sprite: mine.sprite, avatar: mine.avatar },
    { id: 'ai', name: ai.name, sprite: ai.sprite, avatar: ai.avatar },
  ] });
}

let aiCardAt = 0;
function aiCardAct() {
  // 卡牌/身份局 AI 都在 sim.js（纯函数、走 state.aiRng、能在 Node 里跑几百局平衡测试）
  const sim = S.local;
  if (sim.t < aiCardAt) return;
  const isIdentity = sim.mode === 'identity';
  if (!isIdentity && !sim.card) return;
  if (isIdentity && !sim.identity) return;
  const bot = isIdentity ? identityBotMove : cardBotMove;
  for (const p of sim.players) {
    if (p.id === S.localId) continue;
    if (isIdentity && (p.alive === false || p.dead)) continue;
    simSetInput(sim, p.id, bot(sim, p.id, { difficulty: S.diff }));
  }
  aiCardAt = sim.t + 0.8;
}

function stepCardLocal(dt) {
  S.cardAcc = (S.cardAcc || 0) + dt;
  let guard = 0;
  const fx = [];
  while (S.cardAcc >= 1 / 30 && guard++ < 8) {
    S.cardAcc -= 1 / 30;
    aiCardAct();
    const evs = simTick(S.local);
    if (evs) fx.push(...evs);
    if (S.local.card?.phase === 'over') break;
  }
  if (S.cardAcc > 1) S.cardAcc = 1;
  const snap = simSnapshot(S.local, 'me');
  snap.events = fx;
  S.snapLocal = snap;
  if (snap.phase === 'over') {
    S.localDone = true;
    const over = fx.find((e) => e.type === 'cardGameOver') || S.cardOver;
    const win = snap.winner === 'me';
    if (over) {
      // 先砸胜负印章，再出卡牌专属结算（统计 + 关键牌）
      (win ? sfx.win : sfx.lose)();
      sealResult(win);
      setTimeout(() => showCardGameOver(over, snap), 1150);
    } else {
      showResult({ winner: win ? 'me' : (snap.winner ? 'ai' : null) });
    }
    return;
  }
  renderCard(snap);
}

function aiAct() {
  // AI 决策全部在 sim.js 的 botInput 里（纯函数、无浏览器依赖，能在 node 里测）
  const sim = S.local;
  if (!sim) return;
  for (const ai of sim.players) {
    if (ai.id === S.localId) continue;
    simSetInput(sim, ai.id, botInput(sim, ai.id, { difficulty: S.diff }));
  }
}

function stepLocal(dt) {
  S.acc += dt;
  let guard = 0;
  const fx = [];
  while (S.acc >= 1 / 30 && guard++ < 4) {
    S.acc -= 1 / 30;
    aiAct();
    const evs = simTick(S.local);
    if (evs) fx.push(...evs);
    if (simOver(S.local)) break;
  }
  const snap = simSnapshot(S.local, S.localId);
  snap.events = fx;                       // 累积本帧所有事件，避免丢特效
  for (const p of snap.players) { delete p.sprite; }
  S.snapLocal = snap;
  S.renderer.push(snap);
  playEvents(snap);
  updateHud(snap);
  if (simOver(S.local)) {
    S.localDone = true;
    showResult({ winner: S.local.winner === 'me' ? 'me' : (S.local.winner ? 'ai' : null), score: S.local.score });
  }
}

// ---------------- 战斗 ----------------
// 触感反馈：手机上短震，桌面忽略
const HAPTIC = {
  tap: 8, skill: 14, hit: 18, crit: 30, kill: [22, 40, 34], die: [40, 60, 60], win: [18, 40, 18, 40, 60],
};
function haptic(kind) {
  try {
    if (!navigator.vibrate) return;
    const v = HAPTIC[kind];
    if (v) navigator.vibrate(v);
  } catch {}
}

// WebGL 能力检测（不支持就自动用 2D，避免黑屏）
let _webgl = null;
function webglOK() {
  if (_webgl !== null) return _webgl;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    _webgl = !!gl && typeof gl.getParameter === 'function';
  } catch { _webgl = false; }
  return _webgl;
}

function startGame(m) {
  // 上一局的残留状态全部清掉，否则切换模式会卡住
  S.inGame = true;
  S.snap = null;
  S.snapLocal = null;
  S.prevSnap = null;
  S.cardSig = null;
  S.localDone = false;
  S.acc = 0;
  S.cardAcc = 0;
  S.hudAt = 0;
  S.slowFrames = 0;
  S.pendingSkills = [];
  S.pendingAtk = 0; S.pendingHeavy = 0; S.pendingDash = 0;
  S.recallHeld = false;
  S.lastTs = 0;
  if (S.renderer) { S.renderer.fx = []; S.renderer.particles = []; S.renderer.rings = []; S.renderer.numbers = []; }
  showScreen('game');
  $('#game-hud').classList.toggle('card-mode', isCardLike(m.mode));
  $('#card-ui').classList.toggle('on', isCardLike(m.mode));
  $('#battle-hud').classList.toggle('on', m.mode !== 'card');
  $('#touch').classList.toggle('on', m.mode !== 'card');
  $('#result').classList.remove('on');
  if (m.mode !== 'card') {
    // 除卡牌外一律 3D；只有设备确实不支持 WebGL 才回退 2D
    const want3d = true;
    const use3d = webglOK();
    if (!use3d) toast('这台设备不支持 WebGL，暂时用 2D 立牌');
    S.gfx = use3d ? '3d' : '2d';
    $('#cv').hidden = use3d;
    $('#cv3').hidden = !use3d;
    if (use3d) {
      try {
        S.renderer = new Renderer3D($('#cv3'));
        S.renderer.faceSource = (p) => {
          if (p.id === S.localId) {
            // 优先用「脸部裁剪」，没有才退回整张头像（否则脸会被压成糊块）
            return S.photo?.face || S.photo?.avatar || null;
          }
          return p.face || p.avatar || null;
        };
      } catch (e) {
        console.warn('3D 初始化失败，回退 2D', e);
        S.gfx = '2d'; $('#cv').hidden = false; $('#cv3').hidden = true;
        S.renderer = new BattleRenderer($('#cv'));
      }
    } else {
      S.renderer = new BattleRenderer($('#cv'));
    }
    const qt = localStorage.getItem('cc_q') || 'auto';
    // 手机默认从中档起步，桌面全效
    const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
    if (qt === 'low') S.renderer.setQuality?.(3);
    else if (qt === 'mid') S.renderer.setQuality?.(2);
    else if (qt === 'high') S.renderer.setQuality?.(0);
    else S.renderer.setQuality?.(isMobile ? 1 : 0);
    S.renderer.setAvatars(m.roster || S.room?.players || []);
    startInputLoop();
  } else {
    S.renderer = null;
    $('#cv').style.display = 'none';
    $('#card-ui').innerHTML = '';
    S.cardSig = null;
    if (m.local) setTimeout(() => {
      const snap = simSnapshot(S.local, 'me');
      S.snapLocal = snap;
      renderCard(snap);
    }, 50);
  }
  if (m.mode !== 'card') $('#cv').style.display = '';
  if (!S.loopOn) { S.loopOn = true; requestAnimationFrame(loop); }
  toast(isCardLike(m.mode) ? '你的回合开始' : '战斗开始！');
}

// 自适应画质：按实测帧时间逐级升降（抽出来方便测试）
function adaptQuality(dt) {
  // 冷启动保护：前 2 秒在编译着色器/建场景，帧时间不作数
  S.qWarm = (S.qWarm || 0) + dt;
  if (S.qWarm < 4.0) return null;   // 进图后 4 秒内不判定
  S.ftWin = S.ftWin || [];
  S.ftWin.push(dt);
  if (S.ftWin.length < 90) return null;
  S.ftWin.shift();
  const avg = S.ftWin.reduce((a, b) => a + b, 0) / S.ftWin.length;
  const r = S.renderer;
  if (!r || typeof r.setQuality !== 'function') return null;
  const q = r.quality ?? 0;
  const manual = localStorage.getItem('cc_q') || 'auto';
  if (manual !== 'auto') return null;              // 手动档位不自动改
  if (avg > 0.033 && q < 3) {       // 阈值放到 30fps，别在 57fps 时误降
    r.setQuality(q + 1);
    S.ftWin = [];
    toast(q + 1 === 1 ? '帧率偏低，已降低画质' : q + 1 === 2 ? '帧率仍低，继续降画质' : '已切到极简画面');
    return 'down';
  }
  if (avg < 0.013 && q > 0) {
    r.setQuality(q - 1);
    S.ftWin = [];
    return 'up';
  }
  return null;
}

function loop(ts) {
  if (!S.inGame) { S.loopOn = false; return; }
  const dt = Math.min(0.05, (ts - (S.lastTs || ts)) / 1000);
  S.lastTs = ts;
  adaptQuality(dt);
  try {
    if (S.local && !S.localDone) {
      if (isCardLike(S.local.mode)) stepCardLocal(dt);
      else stepLocal(dt);
      if (S.renderer && S.snapLocal) S.renderer.render(S.snapLocal, S.localId, dt);
    } else if (S.renderer && S.snap?.world) {
      S.renderer.render(S.snap, S.id, dt);
    }
    S.errCount = 0;
  } catch (e) {
    S.errCount = (S.errCount || 0) + 1;
    console.warn('渲染异常', e);
    if (S.errCount === 12) {
      if (S.gfx === '3d') {
        toast('3D 渲染出错，已切回 2D');
        localStorage.setItem('cc_gfx', '2d');
        S.gfx = '2d';
        $('#cv').hidden = false; $('#cv3').hidden = true;
      } else {
        toast('画面出错，已尝试自动恢复');
      }
      try { S.renderer = new BattleRenderer($('#cv')); } catch {}
    }
    if (S.errCount > 60) { S.loopOn = false; toast('渲染持续失败，请退出重进'); return; }
  }
  requestAnimationFrame(loop);
}

function onSnap(snap) {
  S.prevSnap = S.snap;
  S.snap = snap;
  if (isCardLike(snap.mode)) {
    for (const ev of snap.events || []) if (ev.type === 'cardfx' || ev.type === 'log') sfx.card();
    renderCard(snap);
    return;
  }
  playEvents(snap);
  if (S.renderer) { S.renderer.push(snap); S.renderer.setAvatars(S.room?.players || []); }
  updateHud(snap);
}

function updateHud(snap) {
  const now = performance.now();
  if (S.hudAt && now - S.hudAt < 90) return;
  S.hudAt = now;
  const myId = S.local ? S.localId : S.id;
  const me = snap.players.find(p => p.id === myId);
  if (!me) return;
  const hp = Math.max(0, me.hp / me.maxHp);
  $('#hud-hp').style.width = (hp * 100) + '%';
  $('#hud-hp-txt').textContent = `${fmt(me.hp)} / ${fmt(me.maxHp)}`;
  $('#hud-en').style.width = Math.min(100, me.energy / me.maxEnergy * 100) + '%';
  const skills = me.skills || [];
  const box = $('#hud-skills');
  if (box.dataset.sig !== skills.join(',')) {
    box.dataset.sig = skills.join(',');
    box.innerHTML = skills.map((id, i) => {
      const sk = SKILL_MAP[id];
      const cdVal = me.cds?.[sk.id] || 0;
      const cdMax = sk.cd || 1;
      const cdPct = cdVal > 0 ? Math.max(0, Math.min(1, cdVal / cdMax)) : 0;
      return `<button class="skbtn${cdVal > 0 ? ' cooling' : ''}" data-i="${i}"
        style="--c:${ELEMENTS[sk.element]?.color || '#fff'};--cd:${(cdPct * 360).toFixed(0)}deg;background-image:url(art/skills/${sk.id}.jpg)">
        <b class="sk-label">${sk.name}</b><small>${i + 1}</small>
        <span class="cd-sweep"></span>
        <span class="cd">${cdVal > 0 ? cdVal.toFixed(1) : ''}</span></button>`;
    }).join('');
    $$('.skbtn', box).forEach(b => b.onclick = (e) => {
      e.preventDefault();
      const i = Number(b.dataset.i);
      act('skill', i);
      // 立刻给一个视觉回弹，不管成功与否
      b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap');
      if (b.classList.contains('cooling')) {
        const sk = SKILL_MAP[skills[i]];
        toast(b.querySelector('.cd')?.textContent ? `冷却中 ${b.querySelector('.cd').textContent}s` : '能量不足');
        sfx.whiff();
      }
    });
  }
  $$('.skbtn', box).forEach((b, i) => {
    const sk = SKILL_MAP[skills[i]];
    if (!sk) return;
    const cd = me.cds?.[sk.id] || 0;
    const cdEl = b.querySelector('.cd');
    cdEl.textContent = cd > 0 ? cd.toFixed(1) : '';
    const cooling = cd > 0 || me.energy < sk.energy;
    b.classList.toggle('cooling', cooling);
    const deg = cd > 0 ? Math.min(360, (cd / (sk.cd || 1)) * 360) : 0;
    b.style.setProperty('--cd', deg.toFixed(0) + 'deg');
    b.classList.toggle('ready', !cooling);
    if (cdEl) cdEl.style.display = cd > 0 ? 'grid' : 'none';
  });
  // 道具栏
  const itemBox = $('#hud-items');
  const items = me.items || [];
  const sig = items.map(x => x.id + x.left).join(',') + '|' + Math.ceil(me.itemCd || 0);
  if (itemBox.dataset.sig !== sig) {
    itemBox.dataset.sig = sig;
    itemBox.innerHTML = items.map(it => {
      const def = ITEM_DEF[it.id] || {};
      const cd = Math.ceil(me.itemCd || 0);
      const dis = it.left <= 0 || cd > 0;
      return `<button class="itembtn ${dis ? 'cooling' : ''}" data-item="${it.id}"
        style="--c:${def.color || '#d9b45e'}" title="${def.desc || ''}">
        <b>${def.icon || '?'}</b>
        <small>${it.left}</small>
        ${cd > 0 ? `<span class="icd">${cd}</span>` : ''}
      </button>`;
    }).join('');
    $$('.itembtn', itemBox).forEach(b => {
      b.onclick = () => { if (!b.classList.contains('cooling')) { act('item', b.dataset.item); sfx.ui(); } };
    });
  }

  // ---- 团队增益（打野给的全队 buff）----
  const tbBox = $('#teambuffs');
  if (tbBox) {
    const tb = me.teamBuff;
    const sig = tb ? `${tb.kind}|${Math.ceil(tb.left || 0)}` : '';
    if (tbBox.dataset.sig !== sig) {
      tbBox.dataset.sig = sig;
      tbBox.innerHTML = tb ? `<div class="tbuff" style="--c:${tb.color || '#d9b45e'}">
        <i></i>${tb.name}<em>${Math.ceil(tb.left || 0)}s</em></div>` : '';
    }
  }

  // ---- 打野装备（最多 2 件）----
  const dpBox = $('#drops');
  if (dpBox) {
    const dr = me.drops || [];
    const sig = dr.map((d) => d.id).join(',');
    if (dpBox.dataset.sig !== sig) {
      dpBox.dataset.sig = sig;
      dpBox.innerHTML = dr.map((d) => `<div class="drop" style="--c:${d.color || '#d9b45e'}"
        title="${d.name}：${d.text || ''}"><b>${(d.name || '?')[0]}</b><small>${d.name}</small></div>`).join('');
    }
  }

  // ---- 旗鼓目标点（乱斗）----
  const obBox = $('#objbar');
  if (obBox) {
    const o = snap.objective;
    if (!o || !o.active) {
      obBox.classList.remove('on');
    } else {
      obBox.classList.add('on');
      const capMax = o.capture || 1.8;
      const l = Math.min(100, ((o.cap?.[0] || 0) / capMax) * 50);
      const r = Math.min(100, ((o.cap?.[1] || 0) / capMax) * 50);
      $('.ob-l', obBox).style.width = l + '%';
      $('.ob-r', obBox).style.width = r + '%';
      const n0 = o.inside?.[0] || 0, n1 = o.inside?.[1] || 0;
      $('.ob-tip', obBox).textContent = o.owner >= 0
        ? `${o.owner === 0 ? '我方' : '敌方'}已占领 · 剩余 ${Math.ceil(o.left || 0)}s`
        : `争夺中 ${n0} : ${n1} · 领先者 ${Math.max(o.cap?.[0] || 0, o.cap?.[1] || 0).toFixed(1)}s`;
    }
  }

  // ---- 连段指示（影斗）----
  const chBox = $('#chain');
  if (chBox) {
    const n = me.lightChain || 0;
    if (n > 0) {
      chBox.classList.add('on');
      $$('i', chBox).forEach((el, i) => el.classList.toggle('lit', i < n));
    } else chBox.classList.remove('on');
  }

  // ---- 子弹时间视觉 ----
  const bfx = $('#bulletFx');
  if (bfx) {
    const b = snap.bullet;
    const mine = b && b.owner === (S.local ? S.localId : S.id);
    bfx.classList.toggle('on', !!mine && (b.left || 0) > 0);
  }

  // 金币 + 商店按钮（只有推塔模式有）
  const goldBox = $('#shop-gold');
  if (goldBox) goldBox.textContent = `金币 ${Math.round(me.gold || 0)}`;
  const shopBtn = $('#btn-shop');
  if (shopBtn) shopBtn.style.display = snap.mode === 'moba' ? '' : 'none';

  const score = snap.score || [0, 0];
  if (snap.mode === 'moba') {
    const myTeam = me.team;
    const foeTowers = (snap.structures || []).filter(x => x.kind === 'tower' && x.team !== myTeam && !x.dead).length;
    const foeCore = (snap.structures || []).find(x => x.kind === 'core' && x.team !== myTeam);
    $('#hud-score').textContent = foeTowers ? `敌塔 ${foeTowers}` : `拆基地！${Math.round(foeCore?.hp || 0)}`;
  } else {
    $('#hud-score').textContent = snap.mode === 'arena'
      ? `${score[0]} : ${score[1]}`
      : (me.kills ? `击杀 ${me.kills}` : '');
  }
  const tl = snap.timeLimit ? Math.max(0, snap.timeLimit - snap.t) : 0;
  $('#hud-timer').textContent = snap.timeLimit ? `${Math.floor(tl / 60)}:${String(Math.floor(tl % 60)).padStart(2, '0')}` : '';
  if (snap.mode === 'moba') {
    const rb = $('#btn-recall');
    if (rb) {
      rb.style.setProperty('--p', ((me.recall || 0) * 100).toFixed(0));
      rb.classList.toggle('on', !!me.recall);
    }
  }
  if (me.dead && (snap.mode === 'arena' || snap.mode === 'moba')) {
    $('#hud-dead').classList.add('on');
    $('#hud-dead').textContent = `${Math.max(0, me.respawnAt - snap.t).toFixed(1)} 秒后复活`;
  } else $('#hud-dead').classList.remove('on');
}

// 音效 / 震动反馈
function playEvents(snap) {
  for (const ev of snap.events || []) {
    if (ev.type === 'swing') sfx.swing(ev.heavy, ev.step);
    if (ev.type === 'whiff') sfx.whiff();
    if (ev.type === 'death') sfx.death();
    if (ev.type === 'dash') sfx.dash();
    if (ev.type === 'bolt') sfx.bolt();
    if (ev.type === 'break') sfx.break();
    if (ev.type === 'wave') sfx.wave();
    if (ev.type === 'hit') {
      const meId = S.local ? S.localId : S.id;
      if (ev.owner === meId) haptic(ev.crit ? 'crit' : 'hit');
      else if (ev.target === meId) haptic('hit');
    }
    if (ev.type === 'death' && ev.killer === (S.local ? S.localId : S.id)) haptic('kill');
    if (ev.type === 'item') sfx.item();
    if (ev.type === 'monsterDie') { toast(`${ev.name} 被击破`); sfx.kill?.(); haptic('kill'); }
    else if (ev.type === 'monsterReset') { /* 回位静默 */ }
    else if (ev.type === 'teamBuff') {
      const snapNow = S.local ? S.snapLocal : S.snap;
      const meNow = snapNow?.players?.find((x) => x.id === (S.local ? S.localId : S.id));
      const mine2 = ev.team != null && meNow && ev.team === meNow.team;
      toast(`${mine2 ? '我方' : '敌方'}获得【${ev.name}】`);
      sfx.buff?.();
    }
    else if (ev.type === 'objectiveSpawn') { toast('旗鼓出现，去中央争夺'); sfx.wave?.(); }
    else if (ev.type === 'objectiveCapture') { showStreak(ev.name || '旗鼓占领', 4); sfx.pickup?.(); haptic('crit'); }
    else if (ev.type === 'objectiveScore') { toast('旗鼓得分 +1'); }
    else if (ev.type === 'objectiveLose') { toast('旗鼓失守'); }
    else if (ev.type === 'monsterDrop') {
      const mineD = ev.owner === (S.local ? S.localId : S.id);
      toast(`${mineD ? '获得' : '对方获得'}【${ev.name}】`);
      if (mineD) { sfx.pickup?.(); haptic('skill'); }
    }
    else if (ev.type === 'skillUp') { toast(`${ev.name || '技能'} 升到 ${ev.lv} 级`); sfx.upgrade?.(); haptic('skill'); }
    else if (ev.type === 'buyFail') { toast(ev.text || '买不了'); sfx.whiff?.(); }
    else if (ev.type === 'upgrade') { sfx.upgrade?.(); }
    else if (ev.type === 'comboBonus') { showStreak(ev.text || '轻轻重·破防', 3); sfx.crit?.(); haptic('crit'); }
    else if (ev.type === 'perfectDodge') { showStreak(ev.text || '完美闪避', 5); sfx.dodge?.(); haptic('crit');
      S.bulletFlash = 0.9; }
    if (ev.type === 'streak' && (ev.owner === (S.local ? S.localId : S.id))) showStreak(ev.text, ev.n);
    if (ev.type === 'shutdown' && (ev.owner === (S.local ? S.localId : S.id))) showStreak(ev.text, 6);
    if (ev.type === 'skillBlocked' && ev.owner === (S.local ? S.localId : S.id)) {
      const sk = SKILL_MAP[ev.skill];
      toast(ev.reason === 'cd' ? `${sk?.name || '技能'} 冷却中` : '能量不足');
      sfx.whiff();
    }
  }
  const myId = S.local ? S.localId : S.id;
  for (const ev of snap.events || []) {
    const mine = ev.target === myId || ev.owner === myId;
    if (ev.type === 'hit') {
      sfx.hit(ev.crit);
      if (ev.target === myId) {
        navigator.vibrate?.(ev.crit ? 30 : 14);
        S.renderer?.hurt?.(ev.crit ? 1 : 0.6);
      }
    } else if (ev.type === 'cast') {
      const me = snap.players.find(p => p.id === ev.owner);
      if (ev.owner === myId) sfx.cast(me?.element);
    } else if (ev.type === 'death') {
      if (mine) sfx.death();
    } else if (ev.type === 'heal') {
      if (ev.owner === myId) sfx.heal();
    } else if (ev.type === 'shield' || ev.type === 'buff') {
      if (ev.owner === myId) sfx.heal();
    }
  }
}

// ---------------- 输入 ----------------
// 离散动作：本地模式直接写入模拟，联机模式排队等下一次上报
function act(kind, value) {
  if (S.local) {
    const p = S.local.players.find(x => x.id === S.localId);
    if (!p) return;
    if (kind === 'skill') { p.input.skills.push(value); haptic('skill'); return; }
    if (kind === 'atk') { p.input.atk = 1; return; }
    if (kind === 'heavy') { p.input.heavy = 1; haptic('skill'); return; }
    if (kind === 'dash') { p.input.dashQueued = (p.input.dashQueued || 0) + 1; haptic('tap'); }
    if (kind === 'item') { p.input.item = value; haptic('tap'); }
    return;
  }
  if (kind === 'item') S.pendingItem = value;
  else if (kind === 'skill') S.pendingSkills.push(value);
  else if (kind === 'atk') S.pendingAtk = 1;
  else if (kind === 'heavy') S.pendingHeavy = 1;
  else if (kind === 'dash') S.pendingDash = 1;
}

function startInputLoop() {
  if (S.inputTimer) clearInterval(S.inputTimer);
  S.inputTimer = setInterval(() => {
    if (!S.inGame) return;
    let mx = 0, my = 0;
    if (S.joy.active) { mx = S.joy.x; my = S.joy.y; }
    if (S.keys.a || S.keys.arrowleft) mx -= 1;
    if (S.keys.d || S.keys.arrowright) mx += 1;
    if (S.keys.w || S.keys.arrowup) my -= 1;
    if (S.keys.s || S.keys.arrowdown) my += 1;
    const atk = S.local ? 0 : (S.keys.j || S.keys[' '] ? 1 : 0);
    const heavy = S.local ? 0 : (S.keys.l || S.keys.u ? 1 : 0);
    const recall = S.recallHeld ? 1 : 0;
    const dash = S.local ? 0 : (S.keys.k || S.keys.shift ? 1 : 0);
    if (S.local) {
      // 本地：只更新方向与回城，攻击/技能由 act() 直接写入，避免采样覆盖
      const p = S.local.players.find(x => x.id === S.localId);
      if (p) { p.input.mx = mx; p.input.my = my; p.input.recall = recall ? 1 : 0; }
    } else {
      const input = {
        mx, my, atk: atk || S.pendingAtk ? 1 : 0, heavy: heavy || S.pendingHeavy ? 1 : 0,
        recall, dash: dash || S.pendingDash ? 1 : 0, skills: S.pendingSkills, item: S.pendingItem || null,
      };
      send({ t: 'input', input });
      S.pendingItem = null;
    }
    S.pendingSkills = [];
    S.pendingAtk = 0; S.pendingHeavy = 0; S.pendingDash = 0;
  }, 33);
}

addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  S.keys[k] = true;
  if (!S.inGame) return;
  if (k >= '5' && k <= '7') {
    const idx = Number(k) - 5;
    const snap = S.local ? S.snapLocal : S.snap;
    const me = snap?.players.find(p => p.id === myId());
    const it = me?.items?.[idx];
    if (it && it.left > 0 && !(me.itemCd > 0)) act('item', it.id);
    return;
  }
  if (k >= '1' && k <= '4') {
    const i = Number(k) - 1;
    const snap = S.local ? S.snapLocal : S.snap;
    const me = snap?.players.find(p => p.id === myId());
    if (me?.skills?.[i]) act('skill', i);
  }
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
});
addEventListener('keyup', e => { S.keys[e.key.toLowerCase()] = false; });

function bindTouch() {
  const pad = $('#joy'), knob = $('#joy-knob');
  let cx = 0, cy = 0, R = 56;
  const start = e => {
    const t = e.touches ? e.touches[0] : e;
    const r = pad.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = r.width / 2;
    S.joy.active = true; move(t);
  };
  const move = e => {
    if (!S.joy.active) return;
    const t = e.touches ? e.touches[0] : e;
    let dx = t.clientX - cx, dy = t.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = dx / len * R; dy = dy / len * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    S.joy.x = dx / R; S.joy.y = dy / R;
    e.preventDefault?.();
  };
  const end = () => { S.joy.active = false; S.joy.x = 0; S.joy.y = 0; knob.style.transform = ''; };
  pad.addEventListener('touchstart', start, { passive: false });
  pad.addEventListener('touchmove', move, { passive: false });
  pad.addEventListener('touchend', end);
  pad.addEventListener('mousedown', start);
  addEventListener('mousemove', move);
  addEventListener('mouseup', end);

  // 技能按钮：触摸按下即触发（比 click 快 100ms 左右）
  document.addEventListener('touchstart', (e) => {
    const b = e.target.closest?.('.skbtn, .itembtn');
    if (!b || !S.inGame) return;
    e.preventDefault();
    if (b.classList.contains('skbtn')) {
      act('skill', Number(b.dataset.i));
      b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap');
    } else if (b.classList.contains('itembtn')) {
      if (!b.classList.contains('cooling')) act('item', b.dataset.item);
    }
  }, { passive: false });

  const atk = $('#btn-atk');
  const holdAtk = () => { S.keys.j = true; };
  const relAtk = () => { S.keys.j = false; };
  atk.addEventListener('touchstart', e => { e.preventDefault(); holdAtk(); });
  atk.addEventListener('touchend', e => { e.preventDefault(); relAtk(); });
  atk.addEventListener('mousedown', holdAtk);
  atk.addEventListener('mouseup', relAtk);
  const dash = $('#btn-dash');
  dash.addEventListener('touchstart', e => { e.preventDefault(); S.keys.k = true; act('dash'); setTimeout(() => S.keys.k = false, 120); });
  dash.addEventListener('click', () => { S.keys.k = true; act('dash'); setTimeout(() => S.keys.k = false, 120); });
  const recallBtn = $('#btn-recall');
  if (recallBtn) recallBtn.onclick = () => {
    S.recallHeld = !S.recallHeld;
    recallBtn.classList.toggle('on', S.recallHeld);
    toast(S.recallHeld ? '回城读条中，别动' : '取消回城');
  };
  const heavyBtn = $('#btn-heavy');
  const tapKey = (key) => { S.keys[key] = true; act('heavy'); setTimeout(() => { S.keys[key] = false; }, 120); };
  heavyBtn.addEventListener('touchstart', e => { e.preventDefault(); tapKey('l'); });
  heavyBtn.addEventListener('click', () => tapKey('l'));
}

// ---------------- 卡牌界面（三国杀式）----------------
const CARD_TYPE_LABEL = { basic: '基本', trick: '锦囊', equip: '装备' };
const CARD_COLOR_DOT = { red: '♥', black: '♠' };

// 把飘字挂在某个面板上（优先面板，没有就挂全局层）
function avoidFloat(row, text, kind) {
  const host = row || $('#sgs-fx');
  floatNum(host, (kind === 'dmg' ? '-' : '+') + text, kind, text >= 3);
}

// 记录上一帧血量，用于判断哪些点掉/回
const _hpPrev = new Map();

function hpDots(p) {
  const prev = _hpPrev.get(p.id);
  _hpPrev.set(p.id, p.hp);
  let out = '';
  for (let i = 0; i < p.maxHp; i++) {
    const wasOn = prev == null ? i < p.hp : i < prev;
    const isOn = i < p.hp;
    let cls = isOn ? 'on' : '';
    if (wasOn && !isOn) cls += ' pop';       // 刚掉的血
    else if (!wasOn && isOn) cls += ' gain'; // 刚回的血
    out += `<i class="${cls}"></i>`;
  }
  return `<div class="hp-dots">${out}</div>`;
}

function hpDotsOld(p) {
  let out = '';
  for (let i = 0; i < p.maxHp; i++) out += `<i class="${i < p.hp ? 'on' : ''}"></i>`;
  return `<div class="hp-dots">${out}</div>`;
}

function equipRow(p) {
  const eq = p.equip || {};
  const items = [eq.weapon, eq.armor, eq.horse].filter(Boolean);
  if (!items.length) return '<div class="equip-row empty">无装备</div>';
  return `<div class="equip-row">${items.map(c => `<span class="equip-chip">${c.name}</span>`).join('')}</div>`;
}

function judgeRow(p) {
  const j = (p.judge || []).map(c => `<span class="judge-chip">${c.name}</span>`).join('');
  return j ? `<div class="judge-row">判定区 ${j}</div>` : '';
}

function portraitHTML(p, mine) {
  if (p.heroId) return `<img class="sgs-avatar" src="art/heroes/${p.heroId}-face.jpg" alt="">`;
  if (p.avatar) return `<img class="sgs-avatar" src="${p.avatar}" alt="">`;
  const st = STATES[p.state] || { color: '#8fa0c0' };
  return `<div class="sgs-tile" style="--c:${st.color}"><span>${(p.name || '将')[0]}</span></div>`;
}


// ============ 多人身份局渲染 ============
const TARGET_CARDS = new Set(['sha','guohe','shunshou','juedou','nanman','wanjian','lebu','bingliang',
  'changping','wanbi','hezong','lianheng','zongheng','shuanggou','shenniu','zhizi','maling','xiayu','huanbing','lianhz','menghui','hezongm']);
function needsTarget(card) { return TARGET_CARDS.has(card && card.id); }

function renderIdentity(snap, meId) {
  const me = snap.players.find(p => p.id === meId);
  if (!me) return;
  const sig = JSON.stringify([
    snap.phase, snap.active, snap.turn, snap.aliveCount, snap.spectator,
    snap.players.map(p => [p.id, p.hp, p.handCount, p.alive, p.roleRevealed, p.armor]),
    S.cardTarget, S.needTarget, (me.hand || []).map(c => c.uid).join(','),
  ]);
  if (sig === S.identitySig) return;
  S.identitySig = sig;

  cardFxFromEvents(snap);

  const myTurn = snap.active === meId && snap.phase === 'play';
  const reacting = snap.phase === 'react' && snap.pending?.target === meId ? snap.pending : null;
  const alive = snap.players.filter(p => p.alive !== false && !p.dead);

  // 观战：我已阵亡
  if (snap.spectator || me.alive === false || me.dead) {
    $('#card-ui').innerHTML = `
      <div class="warchronicle" id="wc"></div>
      ${seatBar(snap, meId)}
      <div class="spec-box">
        <b>你已阵亡</b>
        <p>身份：${me.roleName || ''} · 击杀 ${me.kills || 0}</p>
        <p class="spec-tip">剩余 ${snap.aliveCount ?? alive.length} 人 · 观战中</p>
      </div>`;
    fitCardUi();
    return;
  }

  const hand = (me.hand || []).map((c, i) => {
    const dis = reacting
      ? !((reacting.need === 'shan' && c.id === 'shan') || (reacting.need === 'sha' && c.id === 'sha'))
      : !myTurn;
    return `<button class="sgs-card card3d t-${c.type}${dis ? ' dis' : ''}" data-idx="${i}">
      <span class="sgs-cn">${c.name}</span>
      <span class="sgs-ct">${c.color === 'red' ? '♥' : '♠'}</span>
      ${needsTarget(c) && myTurn ? '<span class="need-tgt">选目标</span>' : ''}
    </button>`;
  }).join('');

  const roleTag = me.role ? `<span class="role-badge ${me.role} me-role">${me.roleName || ''}</span>` : '';
  $('#card-ui').innerHTML = `
    <div class="warchronicle" id="wc"></div>
    ${seatBar(snap, meId)}
    <div class="sgs-banner" id="sgs-banner">${
      snap.phase === 'over' ? '对局结束' : myTurn ? '你的回合 · 请出牌' : '等待其他玩家'
    }</div>
    <div class="sgs-me-panel">
      <div class="mp-av"><img src="art/heroes/${me.heroId || 'baiqi'}-face.jpg" alt="">${roleTag}</div>
      <div class="mp-b">
        <b>${me.name}</b>
        ${hpDots(me)}
        <span class="mp-c">手牌 ${me.handCount ?? 0} · 范围 ${me.range ?? 1}${me.armor ? ' · 甲 ' + me.armor : ''}</span>
      </div>
      <div class="mp-piles"><span>牌堆 <b>${snap.deckCount ?? '?'}</b></span>
        <span>弃牌 <b>${snap.discardCount ?? '?'}</b></span></div>
    </div>
    <div class="sgs-hand">${hand}</div>
    <div class="card-actions">
      ${reacting ? '<button id="card-pass">不出</button>' : `<button id="card-end" ${myTurn ? '' : 'disabled'}>结束回合</button>`}
    </div>`;
  bindIdentityInput(snap, me);
  fitCardUi();
}

function bindIdentityInput(snap, me) {
  const send2 = (input) => {
    if (S.local) simSetInput(S.local, S.localId, input);
    else send({ t: 'input', input });
  };
  $$('.sgs-card', $('#card-ui')).forEach(b => {
    b.onclick = () => {
      if (b.classList.contains('dis')) { toast('现在出不了这张'); return; }
      const idx = Number(b.dataset.idx);
      const c = (me.hand || [])[idx];
      sfx.ui();
      if (c && needsTarget(c)) {
        S.pendingCard = { idx };
        S.needTarget = true;
        S.cardTarget = null;
        toast('选一个目标');
        S.identitySig = null;
        renderIdentity(simSnapshot(S.local, S.localId), S.localId);
      } else {
        send2({ type: 'play', idx });
      }
    };
  });
  $$('.sgs-seat', $('#card-ui')).forEach(el => {
    el.onclick = () => {
      if (!S.needTarget) return;
      const tid = el.dataset.seat;
      const t = (me.targets || []).find(x => x.id === tid);
      if (t && t.inRange === false) { toast('距离不够'); return; }
      const pc = S.pendingCard;
      sfx.ui();
      if (pc) send2({ type: 'play', idx: pc.idx, target: tid });
      S.pendingCard = null; S.needTarget = false; S.cardTarget = null;
      S.identitySig = null;
    };
  });
  const end = $('#card-end');
  if (end) end.onclick = () => { sfx.ui(); S.needTarget = false; send2({ type: 'end' }); };
  const pass = $('#card-pass');
  if (pass) pass.onclick = () => { sfx.ui(); send2({ type: 'end' }); };
}

function fitCardUi() {
  const n = (S.snapLocal?.players || []).length || 2;
  const ui = $('#card-ui');
  if (ui) ui.classList.toggle('many', n >= 5);
}

function renderCard(snap) {
  startAmbient();
  const meId = myId();
  if (snap.mode === 'identity') return renderIdentity(snap, meId);
  const me = snap.players.find(p => p.id === meId);
  const foe = snap.players.find(p => p.id !== meId);
  if (!me || !foe) return;

  cardFxFromEvents(snap);

  const sig = JSON.stringify([
    snap.phase, snap.turn, snap.pending?.kind, snap.pending?.target, snap.log?.length,
    snap.players.map(p => [p.hp, p.handCount, p.armor, p.skipPlay, (p.judge || []).length,
      p.equip?.weapon?.id, p.equip?.armor?.id, p.equip?.horse?.id, (p.locks || []).join(','),
      (p.traps || []).map(t => t.id).join(','),
      JSON.stringify(p.turnBuffs || {}),
      Object.values(p.skillLv || {}).join(','), Object.values(p.skillCd || {}).join(',')]),
    me.hand?.map(c => c.uid).join(','),
  ]);
  if (sig === S.cardSig) return;
  S.cardSig = sig;

  const myTurn = snap.active === meId && snap.phase === 'play';
  const reacting = snap.phase === 'react' && snap.pending?.target === meId ? snap.pending : null;
  const foeReacting = snap.phase === 'react' && snap.pending?.target === foe.id ? snap.pending : null;

  const panel = (p, mine) => `
    <div class="sgs-row ${mine ? 'mine' : 'foe'}${snap.active === p.id && snap.phase !== 'over'
      ? (mine ? ' mine-turn' : ' foe-turn') : ''}">
      <div class="sgs-portrait">${portraitHTML(p, mine)}</div>
      <div class="sgs-info">
        <div class="sgs-head">
          <b>${p.name}${p.title ? `<em class="sgs-title">${p.title}</em>` : ''}${p.state ? `<i class="sgs-state">${p.state}</i>` : ''}${(() => {
            const other = p.id === meId ? foe : me;
            if (!p.state || !other.state) return '';
            if (countersOf(p.state, other.state)) return '<i class="sgs-counter">克制</i>';
            if (countersOf(other.state, p.state)) return '<i class="sgs-counter down">被克</i>';
            return '';
          })()}</b>
          <span class="sgs-meta">手牌 ${p.handCount}${p.armor ? ` · 护甲 ${p.armor}` : ''} · 距离 ${p.dist} / 范围 ${p.range}</span>
        </div>
        ${hpDots(p)}
        ${equipRow(p)}
        ${judgeRow(p)}
        ${(p.traps || []).length ? `<div class="trap-row">${p.traps.map(t =>
          `<span class="trap-chip" style="--c:${t.color || '#b9a7ff'}" title="${t.text || ''}">伏 · ${t.name}${t.dmg ? ` ${t.dmg}` : ''}</span>`).join('')}</div>` : ''}
        ${(() => {
          const tb = p.turnBuffs;
          if (!tb) return '';
          const chips = [];
          if (tb.range) chips.push(`<span class="buff-chip" title="本回合攻击范围 +${tb.range}">范围 +${tb.range}</span>`);
          if (tb.dmg) chips.push(`<span class="buff-chip" title="本回合每次伤害 +${tb.dmg}">伤害 +${tb.dmg}</span>`);
          if (tb.guard) chips.push(`<span class="buff-chip" title="本回合免疫一次伤害">免伤×${tb.guard}</span>`);
          if (tb.armor) chips.push(`<span class="buff-chip" title="本回合额外护甲 +${tb.armor}">护甲 +${tb.armor}</span>`);
          return chips.length ? `<div class="buff-row">${chips.join('')}</div>` : '';
        })()}
        ${(p.locks || []).length ? `<div class="lock-row">${p.locks.map(n => `<span class="lock-chip">${n}</span>`).join('')}</div>` : ''}
      </div>
    </div>`;

  const handCards = (me.hand || []).map((c, i) => {
    let dis = false;
    if (reacting) dis = !((reacting.need === 'shan' && c.id === 'shan') || (reacting.need === 'sha' && c.id === 'sha'));
    else if (!myTurn) dis = true;
    else if (c.id === 'sha') {
      const crossbow = me.equip?.weapon?.id === 'crossbow';
      dis = me.dist > me.range || (!crossbow && (snap.shaUsed || 0) >= 1);
    }
    else if (c.id === 'tao') dis = me.hp >= me.maxHp;
    const isResp = reacting && ((reacting.need === 'shan' && c.id === 'shan') || (reacting.need === 'sha' && c.id === 'sha'));
    let reason = '';
    if (reacting) reason = '现在只能出' + (reacting.need === 'shan' ? '【避】' : '【伐】');
    else if (!myTurn) reason = '还没轮到你';
    else if (c.id === 'sha') reason = me.dist > me.range ? `距离不够（需要 ${me.dist}，武器范围 ${me.range}）` : '本回合【伐】已用完，装秦弩才能连出';
    else if (c.id === 'tao') reason = '体力已满';
    const isNew = !S.seenCards || !S.seenCards.has(c.uid);
    if (!S.seenCards) S.seenCards = new Set();
    S.seenCards.add(c.uid);
    return `<button class="sgs-card card3d t-${c.type}${isNew ? ' drawn' : ''}${dis && !isResp ? ' dis' : ''}${isResp ? ' resp' : ''}${S.cardFirst ? ' deal' : ''}"
      data-i="${i}" data-reason="${reason}" style="--d:${i * 0.07}s;background-image:url(art/cards/${c.id}.jpg)">
      <span class="sc-corner ${c.color}">${c.color === 'red' ? '♥' : '♠'}</span>
      <span class="sc-name">${c.name}</span>
      <span class="sc-desc">${c.text || ''}</span></button>`;
  }).join('');
  S.cardFirst = false;

  const shaTip = (!reacting && myTurn && (snap.shaUsed || 0) >= 1 && me.equip?.weapon?.id !== 'crossbow')
    ? '本回合已出过【伐】，装秦弩才能连出' : '';
  const pendingText = reacting
    ? (reacting.kind === 'duel' ? '【决斗】：你需要出【伐】'
      : `对方对你使用【${reacting.kind === 'wanjian' ? '弩阵齐射' : reacting.kind === 'nanman' ? '合纵攻秦' : '伐'}】，需要【${reacting.need === 'shan' ? '避' : '伐'}】`)
    : foeReacting ? `等待 ${foe.name} 响应…` : '';

  $('#card-ui').innerHTML = `
    <div class="sgs-top">${panel(foe, false)}</div>
    <div class="sgs-table">
      <button class="sgs-help" id="sgs-help">?</button>
      <div class="sgs-banner" id="sgs-banner">${snap.phase === 'over' ? '对局结束' : myTurn ? '你的出牌阶段' : '等待对方'}</div>
      ${pendingText ? `<div class="react">${pendingText}</div>` : (shaTip ? `<div class="tip-line">${shaTip}</div>` : '')}
      <div class="sgs-center">
        <div class="sgs-log">${(snap.log || []).slice(-3).map(l => `<div>${l}</div>`).join('')}</div>
        <div class="sgs-piles">
          <div class="sgs-pile">
            <div class="pl-stack"></div>
            <div class="pl-num">${snap.deckCount ?? '?'}</div>
            <div class="pl-lbl">牌堆</div>
          </div>
          <div class="sgs-pile">
            <div class="pl-stack discard">${snap.discardCount ? '' : '空'}</div>
            <div class="pl-num">${snap.discardCount ?? '?'}</div>
            <div class="pl-lbl">弃牌</div>
          </div>
        </div>
      </div>
    </div>
    <div class="sgs-bottom">
      ${panel(me, true)}
      ${(me.skills || []).length ? `<div class="sgs-skills">${me.skills.map((sk, i) => {
        const lv = (me.skillLv || {})[sk.id] || 0;
        const uses = (me.skillCd || {})[sk.id];
        const mul = (me.skillMul || {})[sk.id] || 1;
        const noUse = uses != null && uses <= 0;
        return `<button class="sgs-skill ${myTurn && !noUse ? '' : 'dis'}" data-sk="${i}"
          style="background-image:url(art/skills/${sk.id}.jpg)"
          title="${sk.name}${lv ? ` ${lv}级` : ''}${uses != null ? ` · 本回合剩 ${uses} 次` : ''}${mul > 1 ? ` · 效果 ×${mul}` : ''}">
          <b>${sk.name}</b>
          ${lv ? `<span class="sk-lv">${lv}</span>` : ''}
          ${uses != null && uses <= 0 ? '<span class="sk-out">用完</span>' : ''}
        </button>`; }).join('')}</div>` : ''}
      ${(me.cardItems && (me.cardItems.pill || me.cardItems.ward)) ? `<div class="sgs-items">
        ${me.cardItems.pill ? `<button class="sgs-item ${myTurn && me.hp < me.maxHp ? '' : 'dis'}" data-item="pill"
          style="--c:#7dffb0"><b>丹</b><small>回血</small></button>` : ''}
        ${me.cardItems.ward ? `<button class="sgs-item ${myTurn ? '' : 'dis'}" data-item="ward"
          style="--c:#ffd166"><b>护</b><small>护甲</small></button>` : ''}
      </div>` : ''}
      <div class="warchronicle" id="wc"></div>
      <div class="sgs-hand">${(() => { bindHandTilt(); return handCards; })()}</div>
      <div class="card-actions">
        ${reacting ? `<button id="card-pass">不出</button>` : `<button id="card-end" ${myTurn ? '' : 'disabled'}>结束回合</button>`}
      </div>
    </div>`;

  const cardInput = (input) => {
    if (S.local) simSetInput(S.local, S.localId, input);
    else send({ t: 'input', input });
  };
  $$('.sgs-card', $('#card-ui')).forEach(b => {
    b.onclick = () => {
      if (b.classList.contains('dis') && !b.classList.contains('resp')) {
        toast(b.dataset.reason || '这张牌现在不能出');
        sfx.whiff();
        return;
      }
      sfx.play();
      b.classList.add('fly');
      cardInput({ type: 'play', idx: Number(b.dataset.i) });
    };
  });
  $$('.sgs-skill', $('#card-ui')).forEach(b => {
    b.onclick = () => {
      if (b.classList.contains('dis')) return;
      sfx.cast(me.element);
      b.classList.remove('used'); void b.offsetWidth; b.classList.add('used');
      skillFx(me.element);
      cardInput({ type: 'skill', idx: Number(b.dataset.sk) });
    };
  });
  const end = $('#card-end');
  if (end) end.onclick = () => { sfx.ui(); cardInput({ type: 'end' }); };
  const pass = $('#card-pass');
  if (pass) pass.onclick = () => { sfx.ui(); cardInput({ type: 'end' }); };
  $$('.sgs-item', $('#card-ui')).forEach(b => {
    b.onclick = () => {
      if (b.classList.contains('dis')) { toast('现在用不了'); return; }
      sfx.item(); cardInput({ type: 'item', item: b.dataset.item });
    };
  });
  const help = $('#sgs-help');
  if (help) help.onclick = () => { sfx.ui(); $('#help').classList.add('on'); };
}

// ---------- 卡牌动画与音效 ----------
function cardFxFromEvents(snap) {
  for (const ev of snap.events || []) {
    if (ev.type === 'cardPlay') {
      showPlayedCard(ev.card, ev.by === myId());
      sfx.playCard();
      if (ev.card?.name) chronicle(`<b>${ev.by === myId() ? '你' : '对手'}</b> 打出【${ev.card.name}】`);
    } else if (ev.type === 'cardDraw') {
      sfx.drawCard();
    } else if (ev.type === 'turn') {
      banner(ev.player === myId() ? '你的回合' : '对方回合');
      const bn = document.querySelector('.sgs-banner');
      if (bn) { bn.classList.remove('anim'); void bn.offsetWidth; bn.classList.add('anim'); }
      sfx.turn();
    } else if (ev.type === 'hit') {
      sfx.hit(ev.crit);
      const row = document.querySelector('.sgs-row.' + (ev.target === myId() ? 'mine' : 'foe'));
      if (row) {
        row.classList.remove('hit');
        void row.offsetWidth;                 // 强制重排，让动画能重复触发
        row.classList.add('hit');
        setTimeout(() => row.classList.remove('hit'), 380);
        if (ev.target === myId()) { haptic('hit'); hitVignette(); boardShake(); }
        avoidFloat(row, ev.amount ?? 1, 'dmg');
        const tgt = ev.target === myId() ? '你' : '对手';
        chronicle(`<b>${tgt}</b> 受到 <b>${ev.amount ?? 1}</b> 点伤害`, 'dmg');
      }
      if (row) { row.classList.add('shake'); setTimeout(() => row.classList.remove('shake'), 320); }
      floatNumber(ev.amount, ev.target === myId() ? 'mine' : 'foe', ev.crit);
    } else if (ev.type === 'die') {
      sfx.death();
    } else if (ev.type === 'fail') {
      toast(ev.text);
    } else if (ev.type === 'heal') {
      chronicle(`<b>${ev.who === myId() ? '你' : '对手'}</b> 回复 <b>${ev.amount ?? 1}</b> 点体力`, 'heal');
    } else if (ev.type === 'firstTurnBonus') {
      toast('后手补偿：本回合攻击范围 +1');
      sfx.buff?.();
    } else if (ev.type === 'cardGameOver') {
      S.cardOver = ev;
    } else if (ev.type === 'item' && ev.text) {
      toast(ev.text); sfx.item();
    } else if (ev.type === 'judge') {
      showJudgeCard(ev);
      showJudge(ev);
      sfx.deal();
    }
  }
}

const ATK_CARDS = new Set(['sha', 'juedou', 'nanman', 'wanjian', 'shenniu', 'shuanggou', 'maling', 'xiayu']);

// 飘字：伤害 / 治疗 / 护甲
function floatNum(el, text, kind = 'dmg', big = false) {
  const host = el || $('#sgs-fx') || $('#card-ui');
  if (!host) return;
  const r = host.getBoundingClientRect();
  const n = document.createElement('div');
  n.className = `fx-num ${kind}${big ? ' big' : ''}`;
  n.textContent = text;
  n.style.left = (r.width * (0.28 + Math.random() * 0.44)) + 'px';
  n.style.top = (r.height * 0.42) + 'px';
  host.appendChild(n);
  setTimeout(() => n.remove(), 1150);
}

// 出牌落点冲击环
function slamAt(el) {
  const host = el || $('#sgs-fx');
  if (!host) return;
  const r = host.getBoundingClientRect();
  const s2 = document.createElement('div');
  s2.className = 'slam';
  s2.style.left = (r.width / 2) + 'px';
  s2.style.top = (r.height * 0.42) + 'px';
  host.appendChild(s2);
  setTimeout(() => s2.remove(), 700);
}

// 判定翻牌：从背面翻到正面
function showJudgeCard(ev) {
  const layer = $('#sgs-fx');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'played-card sgs-judge-fx';
  el.style.left = '50%';
  el.style.top = '50%';
  el.style.backgroundImage = ev.card ? `url(art/cards/${ev.card}.jpg)` : 'none';
  el.style.background = ev.card ? '' : 'linear-gradient(160deg,#2a1a10,#120a06)';
  el.innerHTML = `<span class="pc-name">判定${ev.red ? ' · 红' : ' · 黑'}</span>`;
  el.style.setProperty('--fx', '0px');
  el.style.setProperty('--fy', '-30px');
  layer.appendChild(el);
  sfx.crit?.();
  setTimeout(() => el.remove(), 900);
}

// 手牌 3D 倾斜（指针跟随）
let tiltBound = false;
function bindHandTilt() {
  if (tiltBound) return;
  tiltBound = true;
  const layer = $('#sgs-fx')?.parentElement || document;
  layer.addEventListener('pointermove', (e) => {
    const cards = $$('.sgs-hand .card3d');
    for (const c of cards) {
      const r = c.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = (e.clientX - cx) / (r.width * 2.2);
      const dy = (e.clientY - cy) / (r.height * 2.2);
      const near = Math.abs(e.clientX - cx) < r.width * 1.4 && Math.abs(e.clientY - cy) < r.height * 1.6;
      if (near) {
        c.classList.add('tilting');
        c.style.transform = `perspective(600px) rotateY(${(dx * 22).toFixed(1)}deg) rotateX(${(-dy * 20).toFixed(1)}deg) translateY(-10px) scale(1.06)`;
      } else if (c.classList.contains('tilting')) {
        c.classList.remove('tilting');
        c.style.transform = '';
      }
    }
  }, { passive: true });
}

function showPlayedCard(card, mine) {
  const layer = $('#sgs-fx');
  if (!layer || !card) return;
  const el = document.createElement('div');
  const atk = ATK_CARDS.has(card.id);
  el.className = `played-card t-${card.type} ${mine ? 'mine' : 'foe'}${atk ? ' atk' : ''}`;
  el.style.backgroundImage = `url(art/cards/${card.id}.jpg)`;
  el.innerHTML = `<span class="pc-corner ${card.color}">${card.color === 'red' ? '♥' : '♠'}</span><span class="pc-name">${card.name}</span>`;
  el.style.left = '50%';
  el.style.top = mine ? '44%' : '30%';

  // 起点 = 我的手牌里那张牌的真实位置（打出时它已经从手牌消失，所以用最后一格估算）
  const layerR = layer.getBoundingClientRect();
  const handEl = mine ? $('.sgs-hand .card3d:last-child') : null;
  let fx = 0, fy = mine ? 240 : -240;
  if (handEl) {
    const hr = handEl.getBoundingClientRect();
    fx = (hr.left + hr.width / 2) - (layerR.left + layerR.width / 2);
    fy = (hr.top + hr.height / 2) - (layerR.top + layerR.height / 2);
  }
  el.style.setProperty('--fx', fx.toFixed(0) + 'px');
  el.style.setProperty('--fy', fy.toFixed(0) + 'px');
  el.style.setProperty('--rz', ((mine ? -1 : 1) * (4 + (card.id.length % 5))) + 'deg');
  // 攻击牌朝对方前冲
  el.style.setProperty('--lx', mine ? '0px' : '0px');
  el.style.setProperty('--ly', mine ? '-54px' : '54px');
  el.style.setProperty('--ox', ((Math.random() - 0.5) * 30).toFixed(0) + 'px');
  el.style.setProperty('--oy', mine ? '-46px' : '46px');
  layer.appendChild(el);
  if (atk) haptic('hit');
  setTimeout(() => slamAt(layer), 430);        // 落定时砸一圈冲击波
  setTimeout(() => el.remove(), 1250);
}

function showJudge(ev) {
  const layer = $('#sgs-fx');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = `judge-card ${ev.card.color} ${ev.fail ? 'fail' : 'pass'}`;
  el.style.backgroundImage = `url(art/cards/${ev.card.id}.jpg)`;
  el.innerHTML = `<span class="jc-label">判定 · ${ev.effect}</span>
    <span class="jc-name">${ev.card.name}</span>
    <span class="jc-suit">${ev.card.color === 'red' ? '♥' : '♠'}</span>
    <span class="jc-result">${ev.fail ? '生效' : '通过'}</span>`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function banner(text) {
  const host = $('#sgs-banner');
  if (!host) return;
  host.textContent = text;
  host.classList.remove('pop');
  void host.offsetWidth;
  host.classList.add('pop');
}

function floatNumber(n, side, crit) {
  const layer = $('#sgs-fx');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = `dmg-num ${side} ${crit ? 'crit' : ''}`;
  el.textContent = '-' + n;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function sealResult(win, screenshotOnly) {
  const layer = $('#sgs-fx');
  if (!layer) return;
  const mask = document.createElement('div');
  mask.className = 'seal-mask';
  layer.appendChild(mask);
  setTimeout(() => mask.remove(), 1600);
  const el = document.createElement('div');
  el.className = 'win-seal ' + (win ? 'win' : 'lose');
  el.textContent = win ? '胜' : '败';
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1600);
}

function showResult(m) {
  const myId = S.local ? S.localId : S.id;
  const snap = S.snapLocal || S.snap;
  const players = snap?.players || [];
  const me = players.find(p => p.id === myId);
  const win = S.local ? m.winner === 'me'
    : (m.winner === myId || m.winner === 'team' + players.find(p => p.id === myId)?.team);
  recordMatch(m);
  const hasWinner = m.winner !== null;
  if (hasWinner) { (win ? sfx.win : sfx.lose)(); haptic(win ? 'win' : 'die'); sealResult(win); }

  /* ---- 统计 ---- */
  const rank = [...players].sort((a, b) =>
    ((b.stat?.dealt || 0) + (b.kills || 0) * 200) - ((a.stat?.dealt || 0) + (a.kills || 0) * 200));
  const mvp = rank[0];
  const statRow = (p, isMe) => {
    const st = p.stat || {};
    const score = Math.round((st.dealt || 0) + (p.kills || 0) * 200);
    const max = Math.max(1, ...players.map(x => Math.round((x.stat?.dealt || 0) + (x.kills || 0) * 200)));
    return `<div class="st-row ${isMe ? 'me' : ''}">
      <span class="st-name">${p.name}${p.id === mvp?.id && players.length > 1 ? '<i class="mvp">MVP</i>' : ''}</span>
      <span class="st-bar"><i style="width:${Math.round(score / max * 100)}%"></i></span>
      <span class="st-num">${Math.round(st.dealt || 0)}</span>
      <span class="st-sub">击杀 ${p.kills || 0} · 承伤 ${Math.round(st.taken || 0)}${st.casts ? ` · 技能 ${st.casts}` : ''}</span>
    </div>`;
  };

  const box = $('#result');
  const paint = () => {
  box.classList.add('on');
  $('#screen-game').classList.add('result-on');
  box.innerHTML = `<div class="res ${win ? 'win' : 'lose'}">
    <h2>${m.winner === null ? '平局' : win ? '胜利！' : '失败…'}</h2>
    <p>${S.local && S.local.mode === 'moba' ? '拆塔对战' : S.local && S.local.mode === 'arena' ? `比分 ${m.score?.[0] ?? 0} : ${m.score?.[1] ?? 0}` : S.local && S.local.mode === 'card' ? '战国杀' : '单挑对决'}
      ${players.length > 1 ? ` · ${players.length} 人` : ''}</p>
    <div class="st-list">${rank.map(p => statRow(p, p.id === myId)).join('')}</div>
    ${me ? `<div class="st-mine">你打出 ${Math.round(me.stat?.dealt || 0)} 伤害 · 承受 ${Math.round(me.stat?.taken || 0)}${me.stat?.maxCombo ? ` · 最高连击 ${me.stat.maxCombo}` : ''}</div>` : ''}
    <div class="res-btns">
      ${S.local ? '<button id="res-again">再来一局</button>' : ''}
      <button id="res-home">${S.local ? '回首页' : '回房间'}</button>
    </div></div>`;

  const again = $('#res-again');
  if (again) again.onclick = () => {
    box.classList.remove('on');
    $('#screen-game').classList.remove('result-on');
    S.localDone = false; S.inGame = false; S.loopOn = false;
    const mode = S.local.mode;
    S.local = null;
    if (mode === 'card') openSelect(); else startSolo(mode);
  };
  $('#res-home').onclick = () => {
    const wasRoom = !!S.room;
    box.classList.remove('on');
    $('#screen-game').classList.remove('result-on');
    S.inGame = false; S.local = null; S.localDone = false; S.loopOn = false;
    if (wasRoom) { showScreen('lobby'); renderLobby(); } else { S.room = null; showScreen('home'); }
  };
  };
  // 先让「胜/败」印章砸下来，再显示明细
  if (hasWinner) setTimeout(paint, 1150); else paint();
}

// ---------------- 提示 ----------------
// 自绘确认框：不依赖系统 confirm（APK WebView 里 confirm 需要原生支持，容易失效）
function askConfirm(text, title = '确认') {
  return new Promise(resolve => {
    const dlg = $('#dialog');
    $('#dlg-title').textContent = title;
    $('#dlg-text').textContent = text;
    dlg.classList.add('on');
    const done = (v) => { dlg.classList.remove('on'); $('#dlg-ok').onclick = null; $('#dlg-cancel').onclick = null; resolve(v); };
    $('#dlg-ok').onclick = () => done(true);
    $('#dlg-cancel').onclick = () => done(false);
  });
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
}

// ---------------- 事件绑定 ----------------
function bind() {
  addEventListener('pointerdown', unlockAudio, { once: true });
  document.addEventListener('click', e => {
    const t = e.target.closest('.btn, .mode-card, .chip, .skill-card, .card, .skbtn, .mini, .back');
    if (t) sfx.ui();
  }, true);
  $('#c-photo-input').onchange = e => onPhoto(e.target.files[0]);
  $('#c-chaos').oninput = e => {
    S.build.chaos = Number(e.target.value);
    if (S.photo?.src) {
      const sp = makeSprites(S.photo.src, S.build.chaos / 100);
      S.photo.sprite = sp.sprite; S.photo.avatar = sp.avatar;
    }
    renderCreator();
  };
  $('#c-name').oninput = () => { S.build.name = $('#c-name').value; updateBudget(); };
  $('#c-save').onclick = saveChar;
  $('#c-back').onclick = () => showScreen(S.room ? 'lobby' : 'home');
  $('#c-random').onclick = () => recommendBuild();

  $('#btn-create-char').onclick = () => { renderCreator(); showScreen('create'); };
  $('#btn-host').onclick = () => {
    if (PUBLIC_SITE) return toast('公网版没有服务器：点「服务器 改」填房主地址，或用 APK 连局域网');
    send({ t: 'create', mode: S.mode, options: {} });
  };
  $('#btn-solo').onclick = () => startSolo(S.mode);
  $('#diff').addEventListener('click', e => {
    const b = e.target.closest('button[data-d]');
    if (!b) return;
    S.diff = b.dataset.d;
    localStorage.setItem('cc_diff', S.diff);
    $$('#diff button').forEach(x => x.classList.toggle('sel', x === b));
    toast('难度：' + ({ easy: '简单', normal: '普通', hard: '困难' })[S.diff]);
  });
  $('#btn-join').onclick = () => {
    const code = ($('#join-code').value || '').trim().toUpperCase();
    if (code.length < 4) return toast('输入 4 位房间号');
    if (PUBLIC_SITE) return toast('公网版连不了：先点「服务器 改」填房主地址');
    send({ t: 'join', code });
  };
  $('#join-code').oninput = e => { e.target.value = e.target.value.toUpperCase(); };
  $('#btn-ready').onclick = () => {
    const me = S.room?.players.find(p => p.id === S.id);
    send({ t: 'ready', value: !me?.ready });
  };
  $('#btn-start').onclick = () => send({ t: 'start' });
  $('#btn-quit').onclick = async () => {
    const yes = await askConfirm('退出这局？进度不会保存。', '退出对局');
    if (!yes) return;
    try { send({ t: 'leave' }); } catch {}
    S.inGame = false;
    S.local = null; S.localDone = false;
    S.room = null; S.snap = null; S.snapLocal = null;
    S.cardSig = null; S.loopOn = false;
    if (S.inputTimer) { clearInterval(S.inputTimer); S.inputTimer = null; }
    $('#result').classList.remove('on');
    $('#screen-game').classList.remove('result-on');
    showScreen('home');
  };
  $('#btn-leave').onclick = () => {
    send({ t: 'leave' });
    S.inGame = false; S.room = null; S.local = null; S.localDone = false;
    showScreen('home');
  };
  $('#lobby-code').onclick = () => {
    navigator.clipboard?.writeText(location.origin + ' 房间号 ' + S.room?.code);
    toast('已复制房间号');
  };
  bindTouch();
  bindRetouch();
  bindCrop();
  addEventListener('resize', () => S.renderer?.resize());
}

// 一键生成一个均衡角色（测试 / 懒人用）
function autoChar() {
  S.build.name = S.build.name || '菜鸡' + Math.floor(Math.random() * 90 + 10);
  S.build.stats = { hp: 6, atk: 6, def: 6, spd: 6, crit: 5, energy: 5 };
  recommendBuild();
  if (!validateBuild({ ...S.build, name: S.build.name }).ok) {
    S.build.skills = S.build.skills.slice(0, 3);
  }
  saveChar();
}

// ---------------- 启动 ----------------
function boot() {
  S.name = localStorage.getItem('cc_name') || '';
  S.diff = localStorage.getItem('cc_diff') || 'normal';
  $('#nick').value = S.name;
  $('#nick').oninput = e => { S.name = e.target.value; localStorage.setItem('cc_name', S.name); };
  $$('#diff button').forEach(b => b.classList.toggle('sel', b.dataset.d === S.diff));
  const saved = localStorage.getItem('cc_char');
  if (saved) {
    try {
      const c = JSON.parse(saved);
      S.char = compileCharacter(c);
      S.build = { name: c.name, element: c.element, chaos: c.chaos ?? 65, stats: { ...c.stats }, skills: [...c.skills] };
      S.photo = c.sprite ? { sprite: c.sprite, avatar: c.avatar, cutout: true } : null;
    } catch {}
  }
  bind();
  $('#srv-host').textContent = SERVER;
  $('#ver').textContent = VERSION;
  const qt = localStorage.getItem('cc_q') || 'auto';
  const qLabel = { auto: '画质 自动', low: '画质 流畅', high: '画质 精细' };
  $('#btn-quality').textContent = qLabel[qt] || qLabel.auto;
  const bgmOn = localStorage.getItem('cc_bgm') === '1';
  $('#btn-bgm').textContent = bgmOn ? '音乐 开' : '音乐 关';
  if (bgmOn) { const kick = () => { startBgm(); removeEventListener('pointerdown', kick); }; addEventListener('pointerdown', kick, { once: true }); }
  $('#btn-bgm').onclick = () => {
    const on = !bgmPlaying();
    localStorage.setItem('cc_bgm', on ? '1' : '0');
    if (on) startBgm(); else stopBgm();
    $('#btn-bgm').textContent = on ? '音乐 开' : '音乐 关';
    sfx.ui();
  };
  const gb = $('#btn-gfx');
  if (gb) {
    const ok3d = webglOK();
    gb.textContent = ok3d ? '3D 已开启' : '3D 不可用';
    gb.disabled = true;
    gb.style.opacity = '0.6';
    if (!ok3d) gb.title = '这台设备不支持 WebGL';
  }
  const sb = $('#btn-shop');
  if (sb) sb.onclick = () => { sfx.ui(); openShop(); };
  const sc = $('#shop-close');
  if (sc) sc.onclick = () => $('#shop').classList.remove('on');
  $('#btn-stats').onclick = () => { sfx.ui(); openStats(); };
  $('#stats-back').onclick = () => showScreen('home');
  $('#stats-clear').onclick = async () => {
    const yes = await askConfirm('清空所有战绩记录？这个不能撤销。', '清空战绩');
    if (yes) { clearRecords(); renderStats(); toast('战绩已清空'); }
  };
  $('#btn-quality').onclick = () => {
    const next = qt === 'auto' ? 'low' : qt === 'low' ? 'high' : 'auto';
    localStorage.setItem('cc_q', next);
    location.reload();
  };
  if (ON_SITE) {
    const back = $('#back-home');
    back.classList.add('on');
    back.href = SITE_HOME;
  }
  $('#btn-srv').onclick = () => {
    const v = prompt('服务器地址（例如 http://192.168.1.5:8080）', SERVER);
    if (!v) return;
    localStorage.setItem('cc_server', v.trim());
    location.search = '?server=' + encodeURIComponent(v.trim());
  };
  if (PUBLIC_SITE) {
    setStatus(false);
    $('#public-note').classList.add('on');
    $('#apk-link').classList.add('on');
    $('#btn-host').disabled = true;
    $('#btn-join').disabled = true;
  } else {
    connect();
  }
  showScreen('home');

  const qp = new URLSearchParams(location.search);
  (async () => {
    if (qp.get('photo')) {
      try {
        const b = await (await fetch(qp.get('photo'))).blob();
        await onPhoto(new File([b], 'photo.jpg', { type: b.type || 'image/jpeg' }));
      } catch { toast('测试图片加载失败'); }
    }
    if (qp.get('auto') === '1') autoChar();
  })();
  if (qp.get('screen') === 'create') { renderCreator(); showScreen('create'); }
  if (qp.get('debug')) {
    const d = document.createElement('pre');
    d.style.cssText = 'position:fixed;left:0;top:0;z-index:999;background:#000c;color:#0f0;font-size:10px;padding:6px;max-width:100%';
    const upd = () => {
      const r = (sel) => { const e = document.querySelector(sel); if (!e) return sel + ':none'; const b = e.getBoundingClientRect(); return `${sel}:x${b.x | 0} w${b.width | 0}`; };
      d.textContent = `iw=${innerWidth} ih=${innerHeight} dpr=${devicePixelRatio} sw=${document.documentElement.scrollWidth}\n`
        + r('.card-box') + '\n' + r('.sec') + '\n' + r('.modes') + '\n' + r('.row') + '\n' + r('.logo');
    };
    document.body.appendChild(d);
    setTimeout(upd, 600);
  }
  if (qp.get('code')) {
    S.joinCode = qp.get('code').toUpperCase();
    $('#join-code').value = S.joinCode;
    const tryJoin = () => {
      if (!S.ws || S.ws.readyState !== 1) return setTimeout(tryJoin, 300);
      send({ t: 'join', code: S.joinCode });
    };
    tryJoin();
  }
  window.__cc = { S, send, startSolo, simSetInput, simSnapshot, showResult, sealResult, act, adaptQuality, seatBar, roleRevealShow, chronicle, skillFx };   // 调试钩子
  addEventListener('error', e => { window.__ccErr = String(e.message); });
  addEventListener('unhandledrejection', e => { window.__ccErr = 'rej:' + String(e.reason); });
}
boot();
