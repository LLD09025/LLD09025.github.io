// 战绩与历史：存 localStorage，供战绩页展示
const KEY = 'cc_records_v1';
const MAX = 200;

export function loadRecords() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function saveRecord(rec) {
  try {
    const arr = loadRecords();
    arr.unshift(rec);
    if (arr.length > MAX) arr.length = MAX;
    localStorage.setItem(KEY, JSON.stringify(arr));
  } catch {}
}

export function clearRecords() {
  try { localStorage.removeItem(KEY); } catch {}
}

export const MODE_NAME = { fight: '影斗', moba: '推塔', arena: '乱斗', card: '战国杀' };

export function summarize(list = loadRecords()) {
  const s = {
    total: list.length, win: 0, lose: 0, draw: 0,
    kills: 0, deaths: 0, dealt: 0, taken: 0, casts: 0, maxCombo: 0,
    byMode: {}, bestCombo: 0, playMs: 0,
  };
  for (const r of list) {
    if (r.win === true) s.win++; else if (r.win === false) s.lose++; else s.draw++;
    s.kills += r.kills || 0;
    s.deaths += r.deaths || 0;
    s.dealt += Math.round(r.dealt || 0);
    s.taken += Math.round(r.taken || 0);
    s.casts += r.casts || 0;
    if ((r.maxCombo || 0) > s.bestCombo) s.bestCombo = r.maxCombo;
    s.playMs += r.ms || 0;
    const m = r.mode || 'fight';
    const b = s.byMode[m] || (s.byMode[m] = { total: 0, win: 0, lose: 0, kills: 0, deaths: 0, dealt: 0 });
    b.total++;
    if (r.win === true) b.win++; else if (r.win === false) b.lose++;
    b.kills += r.kills || 0;
    b.deaths += r.deaths || 0;
    b.dealt += Math.round(r.dealt || 0);
  }
  s.winRate = s.total ? Math.round(s.win / s.total * 100) : 0;
  s.kd = s.deaths ? (s.kills / s.deaths) : s.kills;
  return s;
}

export function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  if (s < 60) return s + ' 秒';
  const m = Math.floor(s / 60);
  if (m < 60) return m + ' 分 ' + (s % 60) + ' 秒';
  return Math.floor(m / 60) + ' 时 ' + (m % 60) + ' 分';
}

export function fmtDate(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
