// 战斗画面渲染：2D Canvas。照片立绘 + 「抽象张力」动画（抖动/拉伸/条带错位/描边发光）
const SPRITE_H = 210;

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export class BattleRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.images = new Map();
    this.profiles = new Map();
    this.disp = new Map();     // 平滑后的坐标
    this.hitAt = new Map();
    this.fx = [];
    this.shake = 0;
    this.time = 0;
    this.lastSnap = null;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.dpr = dpr;
  }

  setAvatars(list) {
    for (const p of list || []) {
      const src = p.sprite || p.avatar;
      if (!src || this.images.has(p.id)) continue;
      const img = new Image();
      img.onload = () => { img.ready = true; };
      img.src = src;
      this.images.set(p.id, img);
    }
  }

  profile(id, chaos = 0.65) {
    let p = this.profiles.get(id);
    if (p) return p;
    const seed = hashSeed(id) * 1000;
    p = {
      seed,
      chaos,
      wobbleFreq: 1.6 + hashSeed(id + 'f') * 2.2,
      wobbleAmp: 0.015 + chaos * 0.075,
      squash: 0.03 + chaos * 0.09,
      glitch: chaos > 0.3 ? chaos * 7 : 0,
      strips: chaos > 0.35 ? Math.round(3 + chaos * 11) : 0,
      stretchW: 0.92 + hashSeed(id + 'w') * (0.25 + chaos * 0.35),
      bob: 0.6 + hashSeed(id + 'b') * 1.6,
    };
    this.profiles.set(id, p);
    return p;
  }

  push(snap) {
    this.lastSnap = snap;
    for (const ev of snap.events || []) this.addFx(ev);
  }

  addFx(ev) {
    const t = performance.now();
    if (ev.type === 'hit') {
      this.fx.push({ ...ev, born: t, ttl: 850 });
      this.shake = Math.min(10, this.shake + (ev.crit ? 7 : 2.5));
      this.hitAt.set(ev.target, t);
    } else if (ev.type === 'slash') this.fx.push({ ...ev, born: t, ttl: 260 });
    else if (ev.type === 'aoe') this.fx.push({ ...ev, born: t, ttl: 520 });
    else if (ev.type === 'bolt') this.fx.push({ ...ev, born: t, ttl: 220 });
    else if (ev.type === 'heal') this.fx.push({ ...ev, born: t, ttl: 900 });
    else if (ev.type === 'shield' || ev.type === 'buff') this.fx.push({ ...ev, born: t, ttl: 600 });
    else if (ev.type === 'death') { this.fx.push({ ...ev, born: t, ttl: 900 }); this.shake = 12; }
    else if (ev.type === 'cast') this.fx.push({ ...ev, born: t, ttl: 300 });
  }

  render(snap, myId, dt = 1 / 60) {
    if (!snap) return;
    this.time += dt;
    const ctx = this.ctx;
    const { world } = snap;
    const W = this.canvas.width, H = this.canvas.height;
    const scale = Math.min(W / world.w, H / world.h);
    const ox = (W - world.w * scale) / 2;
    const oy = (H - world.h * scale) / 2;

    this.shake *= 0.86;
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(scale, 0, 0, scale, ox + sx * scale, oy + sy * scale);

    // 位置平滑
    for (const p of snap.players) {
      const d = this.disp.get(p.id) || { x: p.x, y: p.y };
      const jump = Math.hypot(p.x - d.x, p.y - d.y);
      const k = jump > 320 ? 1 : Math.min(1, dt * 20);
      d.x += (p.x - d.x) * k;
      d.y += (p.y - d.y) * k;
      d.vx = (p.x - d.x) * 60;
      this.disp.set(p.id, d);
    }

    this.drawFloor(ctx, world, snap);
    this.drawZones(ctx, snap);
    const players = [...snap.players].sort((a, b) => (this.disp.get(a.id)?.y || a.y) - (this.disp.get(b.id)?.y || b.y));
    for (const p of players) this.drawShadow(ctx, p);
    for (const p of players) this.drawPlayer(ctx, p, snap, myId);
    this.drawProjectiles(ctx, snap);
    this.drawFx(ctx);

    // 暗角
    const vg = ctx.createRadialGradient(world.w / 2, world.h / 2, world.h * 0.35,
      world.w / 2, world.h / 2, Math.max(world.w, world.h) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, world.w, world.h);

    this.fx = this.fx.filter(f => performance.now() - f.born < f.ttl);
  }

  drawFloor(ctx, world, snap) {
    const W = world.w, H = world.h;
    const g = ctx.createRadialGradient(W / 2, H * 0.55, 40, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#13203a');
    g.addColorStop(0.55, '#0b1424');
    g.addColorStop(1, '#05080f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 菱形网格
    ctx.save();
    ctx.strokeStyle = 'rgba(96,150,255,0.075)';
    ctx.lineWidth = 1;
    const step = 96;
    ctx.beginPath();
    for (let x = -H; x < W + H; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x + H, H); }
    for (let x = -H; x < W + H; x += step) { ctx.moveTo(x, H); ctx.lineTo(x + H, 0); }
    ctx.stroke();
    ctx.restore();

    // 队伍光晕
    if (snap.mode === 'arena') {
      for (const [team, x] of [[0, 0], [1, W - 340]]) {
        const c = team === 0 ? '84,170,255' : '255,110,120';
        const grd = ctx.createLinearGradient(x, 0, x + 340, 0);
        grd.addColorStop(team === 0 ? 0 : 1, `rgba(${c},0.20)`);
        grd.addColorStop(team === 0 ? 1 : 0, `rgba(${c},0)`);
        ctx.fillStyle = grd;
        ctx.fillRect(x, 0, 340, H);
      }
      ctx.font = 'bold 150px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.028)';
      ctx.fillText(snap.score?.[0] ?? 0, W / 2 - 190, H / 2 + 55);
      ctx.fillText(snap.score?.[1] ?? 0, W / 2 + 190, H / 2 + 55);
    } else {
      // 中央法阵
      ctx.save();
      ctx.translate(W / 2, H / 2);
      const t = this.time * 0.15;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 150 + i * 46, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(120,180,255,${0.07 - i * 0.03})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.rotate(t);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * 120, y = Math.sin(a) * 120;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = 'rgba(120,180,255,0.09)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 边框
    ctx.strokeStyle = 'rgba(110,170,255,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.strokeStyle = 'rgba(77,255,195,0.12)';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, W - 16, H - 16);
  }

  drawZones(ctx, snap) {
    for (const z of snap.zones || []) {
      const pulse = 0.35 + 0.25 * Math.sin(this.time * 10);
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
      ctx.fillStyle = hexA(z.color || '#ff6b4a', 0.12);
      ctx.fill();
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = hexA(z.color || '#ff6b4a', pulse + 0.3);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  drawShadow(ctx, p) {
    if (p.dead) return;
    const d = this.disp.get(p.id) || p;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(d.x, d.y + 4, 34, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.restore();
  }

  drawPlayer(ctx, p, snap, myId) {
    const img = this.images.get(p.id);
    const d = this.disp.get(p.id) || p;
    const prof = this.profile(p.id, p.chaos ?? 0.65);
    const teamColor = snap.mode === 'arena' ? (p.team === 0 ? '#5aa8ff' : '#ff6e78') : (p.id === myId ? '#5affc0' : '#ffb85a');
    const t = this.time;

    ctx.save();
    if (p.dead) {
      ctx.globalAlpha = 0.22;
      ctx.translate(d.x, d.y); ctx.rotate(Math.PI / 2); ctx.translate(-d.x, -d.y);
    }

    // 脚下光环
    ctx.beginPath();
    ctx.ellipse(d.x, d.y + 2, 42, 15, 0, 0, Math.PI * 2);
    ctx.strokeStyle = hexA(teamColor, p.id === myId ? 0.85 : 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();

    if (img && img.ready) {
      this.drawAbstract(ctx, img, d, p, prof, t);
    } else {
      const grd = ctx.createLinearGradient(d.x, d.y - 150, d.x, d.y);
      grd.addColorStop(0, hexA(teamColor, 0.9));
      grd.addColorStop(1, hexA(teamColor, 0.35));
      ctx.fillStyle = grd;
      roundRect(ctx, d.x - 26, d.y - 118, 52, 118, 18);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(d.x, d.y - 140, 26, 0, Math.PI * 2);
      ctx.fillStyle = hexA(teamColor, 0.9);
      ctx.fill();
      ctx.fillStyle = '#06121c';
      ctx.font = '900 26px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText((p.name || '?')[0], d.x, d.y - 131);
    }

    // 名字 + 血条 + 能量
    const bw = 92, by = d.y - SPRITE_H - 38;
    ctx.textAlign = 'center';
    ctx.font = '700 14px system-ui';
    const nameW = Math.min(120, ctx.measureText(p.name).width + 20);
    ctx.fillStyle = 'rgba(5,9,16,0.72)';
    roundRect(ctx, d.x - nameW / 2, by - 26, nameW, 20, 8);
    ctx.fill();
    ctx.fillStyle = p.id === myId ? '#8bffe0' : '#dbe6f8';
    ctx.fillText(p.name, d.x, by - 11.5);

    // 血条槽
    ctx.fillStyle = 'rgba(4,7,13,0.85)';
    roundRect(ctx, d.x - bw / 2 - 1, by - 1, bw + 2, 12, 6);
    ctx.fill();
    const hpR = Math.max(0, p.hp / p.maxHp);
    const hpGrad = ctx.createLinearGradient(d.x - bw / 2, by, d.x + bw / 2, by);
    if (p.id === myId) { hpGrad.addColorStop(0, '#1fbf85'); hpGrad.addColorStop(1, '#5dffc6'); }
    else if (snap.mode === 'arena') { hpGrad.addColorStop(0, teamColor); hpGrad.addColorStop(1, '#ffffff88'); }
    else { hpGrad.addColorStop(0, '#ff4d6d'); hpGrad.addColorStop(1, '#ff9a8b'); }
    ctx.fillStyle = hpGrad;
    roundRect(ctx, d.x - bw / 2, by, Math.max(0, bw * hpR), 10, 5);
    ctx.fill();
    // 分段刻度
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const x = d.x - bw / 2 + (bw / 4) * i;
      ctx.beginPath(); ctx.moveTo(x, by + 1); ctx.lineTo(x, by + 9); ctx.stroke();
    }
    if (p.shield > 0) {
      ctx.fillStyle = 'rgba(190,225,255,0.85)';
      roundRect(ctx, d.x - bw / 2, by + 12, bw * Math.min(1, p.shield / p.maxHp), 3.5, 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(4,7,13,0.75)';
    roundRect(ctx, d.x - bw / 2, by + 17, bw, 4.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#ffc860';
    roundRect(ctx, d.x - bw / 2, by + 17, bw * Math.min(1, p.energy / p.maxEnergy), 4.5, 2.5);
    ctx.fill();

    if (p.cc === 'stun') {
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 22px system-ui';
      ctx.fillText('★', d.x, by - 34);
    }
    if (p.dead && snap.mode === 'arena') {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px system-ui';
      ctx.fillText('复活 ' + Math.max(0, (p.respawnAt - snap.t)).toFixed(1), d.x, d.y - 20);
    }
    ctx.restore();
  }

  // 核心：抽象立绘
  drawAbstract(ctx, img, d, p, prof, t) {
    const h = SPRITE_H;
    const w = h * (img.width / img.height) * prof.stretchW;
    const hit = performance.now() - (this.hitAt.get(p.id) || -9999);
    const hitK = hit < 200 ? 1 - hit / 200 : 0;

    const walk = Math.min(1, Math.abs(d.vx || 0) / 220);
    const phase = t * (5 + prof.bob * 2);
    const squashY = 1 + Math.sin(phase) * prof.squash * (0.4 + walk) + hitK * 0.16;
    const squashX = 1 - Math.sin(phase) * prof.squash * 0.7 * (0.4 + walk) - hitK * 0.12;
    const tilt = Math.sin(t * prof.wobbleFreq + prof.seed) * prof.wobbleAmp;
    const bobY = Math.sin(phase * 0.7) * (2 + walk * 4);

    ctx.save();
    ctx.translate(d.x, d.y - 6 + bobY);
    ctx.rotate(tilt + hitK * 0.12 * Math.sign(Math.sin(prof.seed * 9) || 1));
    ctx.scale((p.face < 0 ? -1 : 1) * squashX, squashY);

    // 元素色描边发光
    const el = ELEMENT_COLORS[p.element] || '#ffffff';
    ctx.shadowColor = hexA(el, 0.55 + prof.chaos * 0.4);
    ctx.shadowBlur = 10 + prof.chaos * 16;

    if (prof.strips > 1) {
      // 条带错位：每一帧轻微撕裂，抽象张力
      const n = prof.strips;
      const sh = img.height / n;
      const dh = h / n;
      for (let i = 0; i < n; i++) {
        const off = Math.sin(t * 7 + i * 1.9 + prof.seed) * prof.glitch;
        ctx.drawImage(img, 0, i * sh, img.width, sh, -w / 2 + off, -h + i * dh, w, dh + 0.6);
      }
    } else {
      ctx.drawImage(img, -w / 2, -h, w, h);
    }
    ctx.restore();
  }

  drawProjectiles(ctx, snap) {
    for (const pr of snap.projectiles || []) {
      const c = pr.color || '#fff';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r * 2.4, 0, Math.PI * 2);
      ctx.fillStyle = hexA(c, 0.16);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  drawFx(ctx) {
    const now = performance.now();
    for (const f of this.fx) {
      const k = (now - f.born) / f.ttl;
      if (k > 1) continue;
      const a = 1 - k;
      if (f.type === 'hit') {
        ctx.globalAlpha = a;
        ctx.font = `bold ${f.crit ? 30 : 22}px system-ui`;
        ctx.textAlign = 'center';
        ctx.fillStyle = f.crit ? '#ffd166' : '#ffffff';
        ctx.fillText((f.crit ? '暴击 ' : '') + f.amount, f.x, f.y - k * 46);
        ctx.globalAlpha = 1;
      } else if (f.type === 'slash') {
        ctx.globalAlpha = a;
        ctx.strokeStyle = f.color || '#fff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 54, -0.9, 0.9);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (f.type === 'aoe') {
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * (0.6 + k * 0.5), 0, Math.PI * 2);
        ctx.strokeStyle = f.color || '#fff';
        ctx.lineWidth = 8 * a + 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (f.type === 'bolt') {
        ctx.globalAlpha = a;
        ctx.strokeStyle = f.color || '#ffe066';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo((f.x + f.x2) / 2 + (Math.random() - 0.5) * 40, (f.y + f.y2) / 2 + (Math.random() - 0.5) * 40);
        ctx.lineTo(f.x2, f.y2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (f.type === 'heal') {
        ctx.globalAlpha = a;
        ctx.font = 'bold 20px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7dffb0';
        ctx.fillText('+' + f.amount, f.x, f.y - 60 - k * 40);
        ctx.globalAlpha = 1;
      } else if (f.type === 'shield' || f.type === 'buff') {
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 90, 70 * (1 + k * 0.3), 0, Math.PI * 2);
        ctx.strokeStyle = f.type === 'shield' ? 'rgba(200,230,255,0.9)' : (f.color || '#fff');
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (f.type === 'death') {
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ff5b5b';
        ctx.font = 'bold 26px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('击倒!', f.x, f.y - 80 - k * 40);
        ctx.globalAlpha = 1;
      } else if (f.type === 'cast') {
        ctx.globalAlpha = a * 0.8;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 90, 30 + k * 50, 0, Math.PI * 2);
        ctx.strokeStyle = f.color || '#fff';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }
}

const ELEMENT_COLORS = {
  fire: '#ff6b4a', water: '#4aa8ff', wind: '#5fe0a0', thunder: '#ffe066',
  earth: '#c9a06a', light: '#fff2b0', dark: '#b47aff',
};

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexA(hex, a) {
  if (!hex || hex[0] !== '#') return `rgba(255,255,255,${a})`;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}
