// ============ 3D 渲染器（Three.js 程序化建模） ============
import * as THREE from '../vendor/three.min.js';

const STATE_COLORS = {
  秦: 0xd8dee9, 楚: 0xc64840, 齐: 0x9678dc, 赵: 0x4e96e6,
  魏: 0x54c48c, 韩: 0xdcbe50, 燕: 0x82bee6,
};
const ELEMENT_COLORS = {
  fire: 0xff6b3a, water: 0x4aa8ff, wind: 0x5fe0a0, thunder: 0xffe066,
  earth: 0xc9a06a, light: 0xfff2b0, dark: 0xb47aff,
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.08, ...opts });
}

// —— 用 canvas 画一张“脸”贴图（支持 canvas / Image / data URL 字符串）——
function drawFaceTo(c, src, tint) {
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  if (src) {
    const s = Math.min(src.width || 256, src.height || 256);
    g.fillStyle = '#2a1e14';
    g.fillRect(0, 0, 256, 256);
    // 取偏上部分做脸
    const sh = Math.min(s, (src.height || 256) * 0.72);
    g.drawImage(src, (src.width - s) / 2, (src.height || 256) * 0.05, s, sh, 0, 0, 256, 256);
    return true;
  }
  g.fillStyle = '#e8dcc4';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = tint || '#c8442e';
  g.font = 'bold 150px "Noto Serif SC", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('将', 128, 128);
  return false;
}

function isDrawable(v) {
  return v instanceof HTMLCanvasElement || v instanceof HTMLImageElement
    || v instanceof ImageBitmap || v instanceof OffscreenCanvas
    || v instanceof HTMLVideoElement;
}

function makeFaceTexture(src, tint) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const paint = (done) => {
    // 画到 canvas 后需要刷新纹理
    const ok = drawFaceTo(c, done, tint);
    tex.needsUpdate = true;
    return ok;
  };

  if (isDrawable(src)) {
    // Image 可能还没加载完
    if (src instanceof HTMLImageElement && !src.complete) {
      drawFaceTo(c, null, tint);
      src.addEventListener('load', () => paint(src), { once: true });
    } else {
      paint(src);
    }
  } else if (typeof src === 'string' && src) {
    drawFaceTo(c, null, tint);
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => paint(im);
    im.src = src;
  } else {
    drawFaceTo(c, null, tint);
  }
  return tex;
}

export class Renderer3D {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.stub = !!opts.stub;   // 测试用：不创建真实 WebGL 上下文
    this.renderer = this.stub
      ? { setClearColor() {}, setSize() {}, setPixelRatio() {}, render() {}, domElement: canvas }
      : new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x14100c, 1);
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x241a12, 900, 2400);
    this.camera = new THREE.PerspectiveCamera(46, 1, 10, 6000);

    // 灯光
    this.hemi = new THREE.HemisphereLight(0xffe6c0, 0x2a1d12, 1.05);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffd9a0, 1.5);
    this.sun.position.set(-320, 520, 180);
    this.scene.add(this.sun);
    this.amb = new THREE.AmbientLight(0x604838, 0.5);
    this.scene.add(this.amb);

    this.chars = new Map();
    this.projectiles = new Map();
    this.fxList = [];
    this.particles = [];
    this.rings = [];
    this.numbers = [];
    this.myId = null;
    this.camPos = new THREE.Vector3(0, 520, 620);
    this.camLook = new THREE.Vector3();
    this.groundY = 0;
    this.worldKey = null;
    this.lowQ = false;
    this.t = 0;
    this.resize();
  }

  // 与 2D 渲染器保持接口兼容（这些是普通可写数组，main.js 会清空它们）
  setAvatars(map) { this.avatarMap = map; }
  push(ev, snap) { this.handleEvent(ev, snap); }

  // 把 sim 事件转成 3D 特效
  handleEvent(ev, snap) {
    if (!ev) return;
    const me = this.myId;
    switch (ev.type) {
      case 'hit': {
        const mine = ev.target === me || ev.owner === me;
        const col = mine ? 0xffd85e : 0xc8b89a;
        const p = snap?.players?.find(x => x.id === ev.target);
        if (p) {
          this.addBurst(p.x, 110, p.y, col, mine ? 12 : 5);
          if (ev.amount) this.addDamageText(p.x, 200, p.y, ev.amount, ev.crit);
        }
        if (mine) this.addRing(ev.owner === me ? p?.x || 0 : p?.x || 0, p?.y || 0, 0xffb060, 130, 0.35);
        break;
      }
      case 'swing': {
        this.addRing(ev.x, ev.y, ev.heavy ? 0xff9a4a : 0xd9b45e, ev.heavy ? 150 : 95, 0.28, 8);
        break;
      }
      case 'cast': {
        const c = ELEMENT_COLORS[ev.element] || 0xffe066;
        this.addRing(ev.x, ev.y, c, 190, 0.5, 6);
        this.addBurst(ev.x, 90, ev.y, c, 10);
        break;
      }
      case 'aoe': {
        this.addRing(ev.x, ev.y, 0xff7a4a, (ev.r || 200), 0.55, 5);
        break;
      }
      case 'heal': {
        this.addBurst(ev.x, 100, ev.y, 0x7dffb0, 12);
        if (ev.amount) this.addDamageText(ev.x, 210, ev.y, '+' + Math.round(ev.amount), false);
        break;
      }
      case 'shield': case 'buff': {
        this.addRing(ev.x, ev.y, ev.color ? parseInt(ev.color.slice(1), 16) : 0xffd166, 110, 0.45, 6);
        break;
      }
      case 'death': {
        const p = snap?.players?.find(x => x.id === ev.owner);
        if (p) this.addBurst(p.x, 100, p.y, 0xff5566, 16);
        break;
      }
      case 'item': {
        const col = { pill: 0x7dffb0, talisman: 0x8fd3ff, ward: 0xffd166 }[ev.item] || 0xffffff;
        this.addRing(ev.x, ev.y, col, 120, 0.5, 5);
        this.addBurst(ev.x, 100, ev.y, col, 10);
        break;
      }
    }
  }

  setQuality(low) {
    this.lowQ = low;
    this.renderer.setPixelRatio(Math.min(low ? 1 : 1.5, devicePixelRatio || 1));
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ---------- 场景（地面、边界） ----------
  buildWorld(world, mode) {
    const key = mode + world.w + 'x' + world.h;
    if (this.worldKey === key) return;
    this.worldKey = key;
    if (this.worldGroup) this.scene.remove(this.worldGroup);
    const grp = new THREE.Group();
    this.worldGroup = grp;
    this.scene.add(grp);

    // 地面
    const gTex = new THREE.TextureLoader().load(`art/scene/${mode === 'moba' ? 'moba' : mode === 'arena' ? 'arena' : 'fight'}.jpg`);
    gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping;
    gTex.repeat.set(world.w / 900, world.h / 900);
    gTex.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(world.w, world.h),
      new THREE.MeshStandardMaterial({ map: gTex, color: 0x6a5a44, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(world.w / 2, 0, world.h / 2);
    grp.add(ground);

    // 边界线
    const lineMat = new THREE.LineBasicMaterial({ color: 0xd9b45e, transparent: true, opacity: 0.35 });
    const pts = [
      [0, 0], [world.w, 0], [world.w, world.h], [0, world.h], [0, 0],
    ].map(([x, z]) => new THREE.Vector3(x, 3, z));
    grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));

    // 兵线
    if (mode === 'moba' && this.lastLanes) {
      for (const z of this.lastLanes) {
        const dashMat = new THREE.LineDashedMaterial({ color: 0xd6b26e, dashSize: 40, gapSize: 30, transparent: true, opacity: 0.35 });
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(120, 2, z), new THREE.Vector3(world.w - 120, 2, z),
        ]), dashMat);
        l.computeLineDistances();
        grp.add(l);
      }
    }
  }

  // ---------- 程序化人形 ----------
  makeCharacter(snap, p) {
    const g = new THREE.Group();
    const teamCol = p.team === 0 ? 0x4a7ec8 : 0xc8442e;
    const bodyCol = p.team == null ? 0x8a6a48 : teamCol;
    const dark = new THREE.Color(bodyCol).multiplyScalar(0.62).getHex();

    const H = 170;  // 总身高（世界单位）

    // 躯干
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(26, 44, 4, 10), mat(bodyCol));
    torso.position.y = 92;
    torso.castShadow = true;
    g.add(torso);

    // 肩甲
    for (const sx of [-1, 1]) {
      const pa = new THREE.Mesh(new THREE.SphereGeometry(16, 10, 8), mat(dark, { metalness: 0.35, roughness: 0.5 }));
      pa.position.set(sx * 28, 118, 0);
      pa.scale.set(1, 0.8, 0.9);
      g.add(pa);
    }

    // 头
    const head = new THREE.Mesh(new THREE.SphereGeometry(30, 18, 14), mat(0x2a1e14));
    head.position.y = 152;
    head.castShadow = true;
    g.add(head);
    // 脸（球形前面一块，贴照片）
    const faceTex = makeFaceTexture(p.faceCanvas, '#c8442e');
    const faceGeo = new THREE.SphereGeometry(30.6, 16, 12, Math.PI * 0.62, Math.PI * 0.76, Math.PI * 0.22, Math.PI * 0.62);
    const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.85 }));
    face.position.y = 152;
    face.rotation.y = Math.PI * 0.5;
    g.add(face);

    // 四肢（可动画）
    const limbGeo = new THREE.CapsuleGeometry(9, 46, 3, 8);
    const arms = [];
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 30, 116, 0);
      const arm = new THREE.Mesh(limbGeo, mat(dark));
      arm.position.y = -28;
      arm.castShadow = true;
      pivot.add(arm);
      // 手（武器色）
      const hand = new THREE.Mesh(new THREE.SphereGeometry(11, 8, 6), mat(0xe8dcc4));
      hand.position.y = -54;
      pivot.add(hand);
      g.add(pivot);
      arms.push({ pivot, sx });
    }
    const legs = [];
    for (const sx of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 13, 62, 0);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(11, 42, 3, 8), mat(dark));
      leg.position.y = -26;
      leg.castShadow = true;
      pivot.add(leg);
      g.add(pivot);
      legs.push({ pivot, sx });
    }

    // 元素光环
    const ringCol = ELEMENT_COLORS[p.element] || 0xd9b45e;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(38, 46, 28),
      new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 3;
    g.add(ring);

    // 血条（贴图 sprite）
    const barCanvas = document.createElement('canvas');
    barCanvas.width = 128; barCanvas.height = 24;
    const barTex = new THREE.CanvasTexture(barCanvas);
    const barSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex, transparent: true, depthTest: false }));
    barSprite.scale.set(110, 20, 1);
    barSprite.position.y = 205;
    g.add(barSprite);

    return { group: g, arms, legs, torso, head, face, ring, barCanvas, barTex, barSprite, H, bodyCol, dark, faceTex, hp: -1 };
  }

  drawHpBar(ch) {
    const g = ch.barCanvas.getContext('2d');
    g.clearRect(0, 0, 128, 24);
    const pct = Math.max(0, Math.min(1, ch.hpPct));
    g.fillStyle = 'rgba(8,6,4,0.85)';
    g.roundRect(0, 4, 128, 16, 8); g.fill();
    g.fillStyle = pct > 0.55 ? '#8fd76a' : pct > 0.28 ? '#e8c14a' : '#e05540';
    g.roundRect(2, 6, 124 * pct, 12, 6); g.fill();
    g.strokeStyle = 'rgba(217,180,94,0.85)';
    g.lineWidth = 2;
    g.roundRect(1, 5, 126, 14, 7); g.stroke();
    ch.barTex.needsUpdate = true;
  }

  // ---------- 特效 ----------
  addRing(x, z, color, r1 = 160, dur = 0.45, y = 4) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(10, 14, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    this.scene.add(m);
    this.fxList.push({ mesh: m, age: 0, dur, r1, kind: 'ring' });
  }

  addBurst(x, y, z, color, n = 10) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const vel = [];
    for (let i = 0; i < n; i++) {
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 140;
      vel.push([Math.cos(a) * sp, 80 + Math.random() * 160, Math.sin(a) * sp]);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color, size: 12, transparent: true, opacity: 1, depthWrite: false });
    const pts = new THREE.Points(geo, pm);
    this.scene.add(pts);
    this.fxList.push({ mesh: pts, age: 0, dur: 0.55, vel, kind: 'burst' });
  }

  addDamageText(x, y, z, amount, crit) {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    const g = c.getContext('2d');
    g.font = `bold ${crit ? 46 : 36}px "Noto Serif SC", serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = 'rgba(20,10,4,0.9)';
    g.strokeText(amount, 64, 32);
    g.fillStyle = crit ? '#ffd85e' : '#fff2dc';
    g.fillText(amount, 64, 32);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(70, 35, 1);
    sp.position.set(x + (Math.random() - 0.5) * 30, y, z);
    this.scene.add(sp);
    this.fxList.push({ mesh: sp, age: 0, dur: 0.85, kind: 'text' });
  }

  // ---------- 主渲染 ----------
  render(snap, myId, dt = 1 / 60) {
    if (!snap || !snap.world) return;
    this.myId = myId;
    this.t += dt;
    this.resize();
    this.lastLanes = snap.lanes;
    this.buildWorld(snap.world, snap.mode);

    const players = snap.players || [];
    const me = players.find((p) => p.id === myId);
    const alive = new Set();

    for (const p of players) {
      alive.add(p.id);
      let ch = this.chars.get(p.id);
      if (!ch) {
        const faceCanvas = this.faceSource?.(p) || null;
        ch = this.makeCharacter(snap, { ...p, faceCanvas });
        this.scene.add(ch.group);
        this.chars.set(p.id, ch);
      }
      // 位置（sim 的 x,y → 3D 的 x,z）
      const px = p.x, pz = p.y;
      const dx = px - ch.group.position.x;
      const dz = pz - ch.group.position.z;
      const moving = Math.hypot(dx, dz) > 0.6;
      ch.group.position.set(px, 0, pz);

      // 朝向
      const wantFace = (p.face || 1) > 0 ? Math.PI / 2 : -Math.PI / 2;
      let cur = ch.group.rotation.y;
      let diff = ((wantFace - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      ch.group.rotation.y = cur + diff * Math.min(1, dt * 12);

      // 走路摆动
      const spd = moving ? Math.min(1, Math.hypot(dx, dz) / (dt * 260)) : 0;
      ch.walkPhase = (ch.walkPhase || 0) + dt * 12 * spd;
      const sw = Math.sin(ch.walkPhase) * 0.7 * spd;
      ch.legs.forEach((l) => { l.pivot.rotation.x = l.sx > 0 ? sw : -sw; });

      // 攻击挥臂
      const atk = p.swing || 0;
      ch.arms.forEach((a) => {
        const base = a.sx > 0 ? -0.15 : 0.15;
        a.pivot.rotation.x = base - Math.max(0, atk) * 2.2;
        a.pivot.rotation.z = a.sx * (0.12 + Math.max(0, atk) * 0.4);
      });

      // 受伤闪红
      const hurt = p.hurtT && (snap.t - p.hurtT) < 0.18;
      ch.torso.material.emissive = new THREE.Color(hurt ? 0xff3333 : 0x000000);
      ch.torso.material.emissiveIntensity = hurt ? 1.4 : 0;

      // 死亡
      if (p.dead) {
        ch.group.rotation.z = Math.PI / 2 * 0.92;
        ch.group.position.y = -20;
        ch.group.visible = p.respawnT == null;
      } else {
        ch.group.rotation.z = 0;
        ch.group.position.y = 0;
        ch.group.visible = true;
      }

      // 血条
      const pct = Math.round((p.hp / p.maxHp) * 40) / 40;
      if (pct !== ch.hp) { ch.hp = pct; ch.hpPct = p.hp / p.maxHp; this.drawHpBar(ch); }
      ch.barSprite.visible = !p.dead && p.id !== myId;

      // 元素光环旋转
      ch.ring.rotation.z += dt * 0.8;
      ch.ring.material.opacity = 0.35 + Math.sin(this.t * 2 + px) * 0.12;
    }

    // 移除离场的角色
    for (const [id, ch] of this.chars) {
      if (!alive.has(id)) { this.scene.remove(ch.group); this.chars.delete(id); }
    }

    // 特效更新
    for (let i = this.fxList.length - 1; i >= 0; i--) {
      const f = this.fxList[i];
      f.age += dt;
      const k = f.age / f.dur;
      if (k >= 1) {
        this.scene.remove(f.mesh);
        f.mesh.geometry?.dispose?.();
        f.mesh.material?.map?.dispose?.();
        f.mesh.material?.dispose?.();
        this.fxList.splice(i, 1);
        continue;
      }
      if (f.kind === 'ring') {
        const s = 1 + k * (f.r1 / 12);
        f.mesh.scale.set(s, s, s);
        f.mesh.material.opacity = 0.9 * (1 - k);
      } else if (f.kind === 'burst') {
        const pos = f.mesh.geometry.attributes.position;
        for (let j = 0; j < f.vel.length; j++) {
          pos.array[j * 3] += f.vel[j][0] * dt;
          pos.array[j * 3 + 1] += (f.vel[j][1] - 320 * f.age) * dt;
          pos.array[j * 3 + 2] += f.vel[j][2] * dt;
        }
        pos.needsUpdate = true;
        f.mesh.material.opacity = 1 - k;
      } else if (f.kind === 'text') {
        f.mesh.position.y += dt * 90;
        f.mesh.material.opacity = 1 - k * k;
      }
    }

    // 相机：第三人称跟随
    if (me && !me.dead) {
      const camOff = snap.mode === 'moba' ? 1.05 : 1;
      const tx = me.x, tz = me.y;
      const want = new THREE.Vector3(tx, 430 * camOff, tz + 560 * camOff);
      this.camPos.lerp(want, Math.min(1, dt * 6));
      this.camLook.lerp(new THREE.Vector3(tx, 80, tz), Math.min(1, dt * 7));
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    this.renderer.render(this.scene, this.camera);
  }
}
