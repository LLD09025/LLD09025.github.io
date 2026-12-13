// ============ 3D 渲染器（Three.js 程序化建模） ============
import * as THREE from '../vendor/three.min.js';
import { lookOf } from '../shared/archetype.js';

const STATE_COLORS = {
  秦: 0xd8dee9, 楚: 0xc64840, 齐: 0x9678dc, 赵: 0x4e96e6,
  魏: 0x54c48c, 韩: 0xdcbe50, 燕: 0x82bee6,
};
const ELEMENT_COLORS = {
  fire: 0xff6b3a, water: 0x4aa8ff, wind: 0x5fe0a0, thunder: 0xffe066,
  earth: 0xc9a06a, light: 0xfff2b0, dark: 0xb47aff,
};

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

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
    // 用线性光照（不启用色调映射），强度好预测
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x2e2418, 2200, 6500);
    // 渐变天穹：远山剪影，避免上方一片死黑
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 32; skyCanvas.height = 256;
    const sg = skyCanvas.getContext('2d');
    const grad = sg.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.00, '#1b2a44');
    grad.addColorStop(0.45, '#4a3a52');
    grad.addColorStop(0.72, '#a06a48');
    grad.addColorStop(1.00, '#e0a060');
    sg.fillStyle = grad; sg.fillRect(0, 0, 32, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(4200, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    this.scene.add(this.sky);
    this.camera = new THREE.PerspectiveCamera(46, 1, 10, 6000);

    // 灯光
    this.hemi = new THREE.HemisphereLight(0xffe6c0, 0x4a3a24, 1.15);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffd9a0, 1.35);
    this.sun.position.set(-320, 520, 180);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 100;
    this.sun.shadow.camera.far = 2600;
    const S0 = 900;
    Object.assign(this.sun.shadow.camera, { left: -S0, right: S0, top: S0, bottom: -S0 });
    this.sun.shadow.camera.updateProjectionMatrix?.();
    this.sun.shadow.bias = -0.0016;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.amb = new THREE.AmbientLight(0x8a7060, 0.55);
    this.scene.add(this.amb);

    try { this.maxAniso = this.renderer.capabilities.getMaxAnisotropy(); } catch { this.maxAniso = 4; }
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
        this.addElementEffect(ev.element, ev.x, ev.y, ev.face || 1, c);
        break;
      }
      case 'aoe': {
        this.addRing(ev.x, ev.y, 0xff7a4a, (ev.r || 200), 0.55, 5);
        this.addShockwave(ev.x, ev.y, ev.r || 200);
        break;
      }
      case 'beam': case 'bolt': {
        const c2 = ELEMENT_COLORS[ev.element] || 0xffe066;
        this.addBeam3D(ev.x, ev.y, ev.tx ?? ev.x2 ?? ev.x, ev.ty ?? ev.y2 ?? ev.y, c2);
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
  tex(name, repeat = 1, kind = '') {
    if (!this._tex) this._tex = {};
    const key = name + repeat + kind;
    if (this._tex[key]) return this._tex[key];
    const suffix = kind === 'n' ? '_n' : kind === 'r' ? '_r' : '';
    const t = new THREE.TextureLoader().load(`art/tex/${name}${suffix}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    // 只有颜色贴图是 sRGB；法线/粗糙度必须保持线性
    if (!suffix) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.maxAniso || 4;
    this._tex[key] = t;
    return t;
  }

  // 统一 PBR 材质：颜色 + 法线 + 粗糙度
  pbr(name, repeat = 1, opt = {}) {
    const map = this.tex(name, repeat).clone();
    map.repeat.set(repeat, repeat); map.needsUpdate = true;
    const nrm = this.tex(name, repeat, 'n').clone();
    nrm.repeat.set(repeat, repeat); nrm.needsUpdate = true;
    const rgh = this.tex(name, repeat, 'r').clone();
    rgh.repeat.set(repeat, repeat); rgh.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      map, normalMap: nrm, roughnessMap: rgh,
      color: 0xffffff, roughness: 1, metalness: 0.02, ...opt,
    });
  }

  // ---------- 3D 地图（仿王者：三路 + 河道 + 野区 + 高地） ----------
  buildWorld(world, mode) {
    const key = mode + world.w + 'x' + world.h;
    if (this.worldKey === key) return;
    this.worldKey = key;
    // 三种模式各有各的地图：决斗台 / 斗兽场 / 王者三路
    if (mode === 'fight' || mode === 'arena') return this.buildArena(world, mode);
    if (this.worldGroup) {
      this.scene.remove(this.worldGroup);
      this.worldGroup.traverse((o) => { o.geometry?.dispose?.(); });
    }
    const grp = new THREE.Group();
    this.worldGroup = grp;
    this.scene.add(grp);

    const W = world.w, H = world.h;
    const lanes = this.lastLanes && this.lastLanes.length ? this.lastLanes : [H * 0.22, H * 0.5, H * 0.78];
    const midX = W / 2;

    const std = (texName, rep, opt = {}) => this.pbr(texName, rep, opt);

    // —— 大地基座（夯土）——
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 1, 1), std('earth', 1));
    ground.material.map = this.tex('earth', 1).clone();
    ground.material.map.repeat.set(W / 300, H / 300);
    ground.material.map.needsUpdate = true;
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(W / 2, 0, H / 2);
    ground.receiveShadow = true;
    grp.add(ground);

    // —— 河道：竖贯中路两侧，把两边隔开（王者里河道是分割线）——
    for (const rx of [midX]) {
      const river = new THREE.Mesh(new THREE.PlaneGeometry(210, H - 120, 1, 1),
        this.pbr('water', 3, { roughness: 0.16, metalness: 0.28, color: 0xcfe8f2 }));
      river.rotation.x = -Math.PI / 2;
      river.position.set(rx, 1.6, H / 2);
      grp.add(river);
      // 河岸石
      for (const off of [-112, 112]) {
        const bank = new THREE.Mesh(new THREE.BoxGeometry(16, 10, H - 120), std('stone', 40));
        bank.position.set(rx + off, 5, H / 2);
        bank.receiveShadow = true;
        grp.add(bank);
      }
    }

    // —— 三条兵道：踩实的土路 + 路缘石 ——
    for (const lz of lanes) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(W - 320, 132, 1, 1),
        this.pbr('earth', 2, { color: 0xf4e2bc }));
      road.rotation.x = -Math.PI / 2;
      road.position.set(W / 2, 2.4, lz);
      grp.add(road);
      for (const off of [-70, 70]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(W - 320, 9, 12), std('stone', 52));
        edge.position.set(W / 2, 4.5, lz + off);
        grp.add(edge);
      }
    }

    // —— 野区：兵道之间的草地 + 树 + 岩石 ——
    const jungleBands = [];
    if (lanes.length >= 3) {
      jungleBands.push([(lanes[0] + lanes[1]) / 2, Math.abs(lanes[1] - lanes[0]) / 2 - 80]);
      jungleBands.push([(lanes[1] + lanes[2]) / 2, Math.abs(lanes[2] - lanes[1]) / 2 - 80]);
    }
    const rnd = (() => { let s2 = 20241212; return () => (s2 = (s2 * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; })();

    for (const [cz, half] of jungleBands) {
      for (const side of [-1, 1]) {
        // 靠河岸和靠外墙各一片野区
        const cx = midX + side * (midX * 0.52);
        const patch = new THREE.Mesh(new THREE.PlaneGeometry(midX * 0.72, half * 1.7, 1, 1),
          this.pbr('grass', 3));
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(cx, 1.2, cz);
        grp.add(patch);

        // 树（圆锥树冠 + 木干）
        const nTree = 7;
        for (let i = 0; i < nTree; i++) {
          const tx = cx + (rnd() - 0.5) * midX * 0.6;
          const tz = cz + (rnd() - 0.5) * half * 1.4;
          if (Math.abs(tz - lanes[1]) < 100) continue;          // 别挡中路
          if (Math.abs(tx - midX) < 125) continue;              // 河里不许长树
          const hgt = 46 + rnd() * 34;
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.6, hgt * 0.42, 7), std('wood', 2));
          trunk.position.set(tx, hgt * 0.21, tz);
          grp.add(trunk);
          const crownMat = std('canopy', 1);
          for (let k = 0; k < 3; k++) {
            const rr = (30 - k * 7) * (0.85 + rnd() * 0.3);
            const crown = new THREE.Mesh(new THREE.ConeGeometry(rr, hgt * 0.5, 9), crownMat);
            crown.position.set(tx, hgt * 0.42 + k * hgt * 0.19, tz);
            crown.castShadow = true;
            grp.add(crown);
          }
        }
        // 岩石
        for (let i = 0; i < 9; i++) {
          const rx2 = cx + (rnd() - 0.5) * midX * 0.62;
          const rz2 = cz + (rnd() - 0.5) * half * 1.5;
          if (Math.abs(rz2 - lanes[1]) < 90) continue;
          if (Math.abs(rx2 - midX) < 125) continue;             // 河里不许有石头
          const sz2 = 12 + rnd() * 22;
          const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(sz2, 0),
            this.pbr('stone', 2, { color: 0xe8ddd0, flatShading: true }));
          rock.position.set(rx2, sz2 * 0.4, rz2);
          rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
          rock.castShadow = true;
          grp.add(rock);
        }
      }
    }

    // —— 草丛（对局里的真草丛，做成草堆）——
    const bushMat = std('grass', 2);
    for (const b of (this.bushes || [])) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(b.r * 0.6, 10, 7), bushMat);
      m.scale.set(1.5, 0.62, 1.5);
      m.position.set(b.x, b.r * 0.26, b.y);
      grp.add(m);
    }

    // —— 高地：两个基地抬高的石台 ——
    for (const str of (this.structures || [])) {
      if (str.kind !== 'core') continue;
      const plat = new THREE.Mesh(new THREE.CylinderGeometry(300, 330, 34, 12), std('stone', 10));
      plat.position.set(str.x, 17, str.y);
      plat.receiveShadow = true;
      grp.add(plat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(300, 8, 6, 24), std('stone', 1));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(str.x, 34, str.y);
      grp.add(rim);
    }

    // —— 外墙垛口 ——
    const wallH = 128, wallT = 48;
    const putWall = (len, x, z, rotY) => {
      const seg = Math.max(1, Math.round(len / 300));
      const w = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, wallT), std('stone', Math.max(4, seg * 3)));
      w.position.set(x, wallH / 2, z);
      w.rotation.y = rotY;
      w.castShadow = true;
      grp.add(w);
      const n = Math.floor(len / 90);
      for (let i = 0; i <= n; i++) {
        const t = (i / n - 0.5) * len;
        const mm = new THREE.Mesh(new THREE.BoxGeometry(46, 34, wallT + 6), std('stone', 1));
        mm.position.set(x + Math.cos(rotY) * t, wallH + 17, z - Math.sin(rotY) * t);
        mm.rotation.y = rotY;
        grp.add(mm);
      }
    };
    putWall(W, W / 2, 0, 0);
    putWall(W, W / 2, H, 0);
    putWall(H, 0, H / 2, Math.PI / 2);
    putWall(H, W, H / 2, Math.PI / 2);

    // —— 火盆照明 ——
    for (const str of (this.structures || [])) {
      if (str.kind !== 'core') continue;
      for (const s2 of [-1, 1]) {
        const px = str.x, pz = str.y + s2 * 160;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 96, 8), std('wood', 1));
        pole.position.set(px, 82, pz);
        grp.add(pole);
        // 三层锥形火焰
        const flame = new THREE.Group();
        for (let k = 0; k < 3; k++) {
          const f = new THREE.Mesh(
            new THREE.ConeGeometry(15 - k * 4, 34 + k * 10, 8),
            new THREE.MeshBasicMaterial({
              color: [0xff4a10, 0xff9a20, 0xffe070][k], transparent: true, opacity: 0.85 - k * 0.15,
              blending: THREE.AdditiveBlending, depthWrite: false,
            })
          );
          f.position.y = k * 9;
          flame.add(f);
        }
        flame.position.set(px, 142, pz);
        flame.userData.isFlame = true;
        grp.add(flame);
        const L = new THREE.PointLight(0xffa050, 1.6, 560, 2);
        L.position.set(px, 155, pz);
        L.userData.isFlame = true;
        grp.add(L);
      }
    }

    this.structMeshes = new Map();
  }

  // ---------- 决斗台（影斗）/ 斗兽场（乱斗） ----------
  buildArena(world, mode) {
    if (this.worldGroup) { this.scene.remove(this.worldGroup); this.worldGroup.traverse((o) => o.geometry?.dispose?.()); }
    const grp = new THREE.Group();
    this.worldGroup = grp;
    this.scene.add(grp);
    const W = world.w, H = world.h;
    const cx = W / 2, cz = H / 2;
    const isColosseum = mode === 'arena';

    // 石砖地面
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 1, 1), this.pbr('stone', 1));
    floor.material.map = this.tex('stone', 1).clone();
    floor.material.map.repeat.set(W / 90, H / 90); floor.material.map.needsUpdate = true;
    floor.material.normalMap = this.tex('stone', 1, 'n').clone();
    floor.material.normalMap.repeat.set(W / 90, H / 90); floor.material.normalMap.needsUpdate = true;
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, cz);
    floor.receiveShadow = true;
    grp.add(floor);

    // 中央圆形决斗台（抬起 22 单位）
    const r = Math.min(W, H) * (isColosseum ? 0.44 : 0.34);
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, 22, 48), this.pbr('stone', 7, { color: 0xd8ccb4 }));
    dais.position.set(cx, 11, cz);
    dais.receiveShadow = true;
    grp.add(dais);
    const daisTop = new THREE.Mesh(new THREE.CircleGeometry(r, 48), this.pbr('earth', 6, { color: 0xe8d8b0 }));
    daisTop.rotation.x = -Math.PI / 2;
    daisTop.position.set(cx, 22.4, cz);
    grp.add(daisTop);
    // 台边金环
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 9, 8, 64), this.pbr('stone', 1, { color: 0xd9b45e, metalness: 0.5, roughness: 0.35 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, 22, cz);
    grp.add(rim);

    // 四周柱廊 + 旗帜
    const n = isColosseum ? 20 : 12;
    const rad = r + (isColosseum ? 360 : 300);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const px = cx + Math.cos(a) * rad, pz = cz + Math.sin(a) * rad;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(13, 16, 165, 10), this.pbr('stone', 5, { color: 0xe0d4bc }));
      col.position.set(px, 82, pz);
      col.castShadow = true;
      grp.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(38, 13, 38), this.pbr('stone', 2, { color: 0xe8dcc4 }));
      cap.position.set(px, 171, pz);
      grp.add(cap);
      if (i % 3 === 0) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 120, 6), this.pbr('wood', 1));
        pole.position.set(px, 228, pz);
        grp.add(pole);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(58, 40), new THREE.MeshStandardMaterial({
          color: i % 6 === 0 ? 0xc8442e : 0xd9b45e, side: THREE.DoubleSide, roughness: 0.85, emissive: 0x2a1008,
        }));
        flag.position.set(px + 30, 262, pz);
        grp.add(flag);
      }
    }

    // 看台（斗兽场才有）
    if (isColosseum) {
      for (let tier = 0; tier < 4; tier++) {
        const tr = rad + 90 + tier * 78;
        const h = 46 + tier * 40;
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(tr, tr, h, 48, 1, true), this.pbr('stone', 16, { color: 0xc8bca6, side: THREE.DoubleSide }));
        ring.position.set(cx, h / 2, cz);
        grp.add(ring);
      }
    }

    // 火盆环绕
    for (let i = 0; i < (isColosseum ? 8 : 4); i++) {
      const a = (i / (isColosseum ? 8 : 4)) * Math.PI * 2 + 0.3;
      const px = cx + Math.cos(a) * (r + 60), pz = cz + Math.sin(a) * (r + 60);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 92, 8), this.pbr('wood', 1));
      pole.position.set(px, 68, pz);
      grp.add(pole);
      const flame = new THREE.Group();
      for (let k2 = 0; k2 < 3; k2++) {
        const f = new THREE.Mesh(new THREE.ConeGeometry(13 - k2 * 3.4, 30 + k2 * 9, 8),
          new THREE.MeshBasicMaterial({ color: [0xff4a10, 0xff9a20, 0xffe070][k2], transparent: true,
            opacity: 0.85 - k2 * 0.15, blending: THREE.AdditiveBlending, depthWrite: false }));
        f.position.y = k2 * 8;
        flame.add(f);
      }
      flame.position.set(px, 122, pz);
      grp.add(flame);
      const L = new THREE.PointLight(0xffa050, 1.5, 620, 2);
      L.position.set(px, 132, pz);
      grp.add(L);
    }

    // 外圈矮墙，把场地围起来
    const wallH = isColosseum ? 150 : 110;
    for (const [len, x, z, rot] of [[W, cx, 0, 0], [W, cx, H, 0], [H, 0, cz, Math.PI / 2], [H, W, cz, Math.PI / 2]]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, 46), this.pbr('stone', Math.max(4, Math.round(len / 90)), { color: 0xcfc2aa }));
      w.position.set(x, wallH / 2, z); w.rotation.y = rot;
      w.castShadow = true;
      grp.add(w);
    }

    this.structMeshes = new Map();
  }

  // 3D 建筑：塔楼 / 基地
  makeTower(st) {
    const g = new THREE.Group();
    const isCore = st.kind === 'core';
    const col = st.team === 0 ? 0x7aa6d8 : 0xd87a6a;
    const baseMat = this.pbr('stone', isCore ? 8 : 5, { color: 0xd8cdb8 });
    const trimMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: 0.25,
      emissive: new THREE.Color(col).multiplyScalar(0.18).getHex() });

    const R = st.r * 1.15;
    const bodyH = isCore ? 150 : 108;

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(R * 0.86, R, bodyH, isCore ? 10 : 8),
      baseMat
    );
    body.position.y = bodyH / 2;
    body.castShadow = true;
    g.add(body);

    // 顶部平台
    const top = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.35, R * 0.95, 20, isCore ? 10 : 8), baseMat);
    top.position.y = bodyH + 10;
    g.add(top);

    // 垛口一圈
    const n = isCore ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const mm = new THREE.Mesh(new THREE.BoxGeometry(isCore ? 34 : 26, 26, 16), baseMat);
      mm.position.set(Math.cos(a) * R * 1.15, bodyH + 33, Math.sin(a) * R * 1.15);
      mm.rotation.y = -a;
      g.add(mm);
    }

    // 势力色环带
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.02, 12, isCore ? 10 : 8), trimMat);
    ring.position.y = bodyH * 0.62;
    g.add(ring);

    // 旗（基地更高）
    if (isCore) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 110, 6),
        new THREE.MeshStandardMaterial({ color: 0x5a4632 }));
      pole.position.set(0, bodyH + 60, 0);
      g.add(pole);
      // 旗面画上字样
      const fc = document.createElement('canvas');
      fc.width = 128; fc.height = 88;
      const fg = fc.getContext('2d');
      fg.fillStyle = '#' + new THREE.Color(col).getHexString();
      fg.fillRect(0, 0, 128, 88);
      fg.strokeStyle = 'rgba(255,235,190,0.85)'; fg.lineWidth = 5;
      fg.strokeRect(6, 6, 116, 76);
      fg.fillStyle = '#fff2d0';
      fg.font = 'bold 54px "Noto Serif SC", serif';
      fg.textAlign = 'center'; fg.textBaseline = 'middle';
      fg.fillText('戰', 64, 46);
      const fTex = new THREE.CanvasTexture(fc);
      fTex.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(70, 48, 8, 4),
        new THREE.MeshStandardMaterial({ map: fTex, side: THREE.DoubleSide, roughness: 0.85 }));
      flag.position.set(37, bodyH + 92, 0);
      g.add(flag);
      g.userData.flag = flag;
    }

    return g;
  }

  // ---------- 野怪（打野营地） ----------
  makeMonster(m) {
    const g = new THREE.Group();
    const kind = m.buff?.kind || 'atk';
    const body = new THREE.MeshStandardMaterial({
      color: { regen: 0x7a6a4a, spd: 0x8a9ab0, atk: 0xb0553a, armor: 0x6a7a5a }[kind] || 0x8a7a5a,
      roughness: 0.85,
    });
    const horn = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.4, metalness: 0.3 });
    const eye = new THREE.MeshBasicMaterial({ color: { regen: 0x7dffb0, spd: 0x8fd3ff, atk: 0xff7a3a, armor: 0xffd166 }[kind] || 0xffd166 });

    const R = (m.r || 34) * 0.9;
    // 躯干
    const torso = new THREE.Mesh(new THREE.SphereGeometry(R * 0.86, 14, 11), body);
    torso.scale.set(1.25, 0.92, 1.5);
    torso.position.y = R * 0.86;
    torso.castShadow = true;
    g.add(torso);
    // 头
    const head = new THREE.Mesh(new THREE.SphereGeometry(R * 0.55, 12, 10), body);
    head.position.set(0, R * 1.25, R * 0.95);
    head.castShadow = true;
    g.add(head);
    // 四足
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.16, R * 0.14, R * 0.95, 7), body);
      leg.position.set(sx * R * 0.66, R * 0.48, sz * R * 0.92);
      g.add(leg);
    }
    // 犄角（岩熊/火狼有）
    if (kind === 'atk' || kind === 'regen') {
      for (const sx of [-1, 1]) {
        const h = new THREE.Mesh(new THREE.ConeGeometry(R * 0.13, R * 0.5, 6), horn);
        h.position.set(sx * R * 0.34, R * 1.6, R * 0.9);
        h.rotation.z = sx * 0.4;
        g.add(h);
      }
    }
    // 眼睛（发光）
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(R * 0.1, 8, 6), eye);
      e.position.set(sx * R * 0.24, R * 1.34, R * 1.34);
      g.add(e);
    }
    // 铁甲蟹：背甲
    if (kind === 'armor') {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(R * 1.02, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), horn);
      shell.scale.set(1.3, 0.7, 1.5);
      shell.position.y = R * 1.1;
      g.add(shell);
    }
    // 地面烟雾色环（提示这是野怪）
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(R * 1.5, R * 1.75, 24),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(m.buff?.color || '#d9b45e'), transparent: true,
        opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 2;
    g.add(ring);

    // 血条
    const bc = document.createElement('canvas'); bc.width = 128; bc.height = 28;
    const bt = new THREE.CanvasTexture(bc);
    const bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: bt, transparent: true, depthTest: false }));
    bar.scale.set(52, 11, 1);
    bar.position.y = R * 2.1;
    g.add(bar);

    g.userData = { ring, barCanvas: bc, barTex: bt, bar, r: R };
    return g;
  }

  syncMonsters(snap) {
    const list = snap.monsters || [];
    if (!this.monsterMeshes) this.monsterMeshes = new Map();
    const alive = new Set();
    for (const m of list) {
      alive.add(m.id);
      let g = this.monsterMeshes.get(m.id);
      if (!g) {
        g = this.makeMonster(m);
        g.position.set(m.x, 0, m.y);
        this.scene.add(g);
        this.monsterMeshes.set(m.id, g);
        g.userData.hp = -1;
      }
      g.visible = !m.dead;
      if (m.dead) continue;
      // 血条
      const pct = Math.round((m.hp / m.maxHp) * 30) / 30;
      if (pct !== g.userData.hp) {
        g.userData.hp = pct;
        const gc = g.userData.barCanvas.getContext('2d');
        gc.clearRect(0, 0, 128, 28);
        gc.fillStyle = 'rgba(8,6,4,0.85)';
        gc.beginPath(); gc.roundRect(0, 6, 128, 16, 8); gc.fill();
        gc.fillStyle = '#c86a4a';
        gc.beginPath(); gc.roundRect(2, 8, 124 * Math.max(0, m.hp / m.maxHp), 12, 6); gc.fill();
        gc.strokeStyle = 'rgba(217,180,94,0.9)'; gc.lineWidth = 2;
        gc.beginPath(); gc.roundRect(1, 7, 126, 14, 7); gc.stroke();
        g.userData.barTex.needsUpdate = true;
      }
      g.userData.ring.material.opacity = 0.35 + Math.sin(this.t * 2.4 + m.x) * 0.14;
      // 待机呼吸
      g.children[0].position.y = g.userData.r * 0.86 + Math.sin(this.t * 2 + m.y) * 1.6;
    }
    for (const [id, g] of this.monsterMeshes) {
      if (!alive.has(id)) {
        this.scene.remove(g);
        g.traverse((o) => { o.geometry?.dispose?.(); });
        this.monsterMeshes.delete(id);
      }
    }
  }

  // ---------- 旗鼓目标点（乱斗） ----------
  syncObjective(snap) {
    const o = snap.objective;
    if (!this.objGroup) {
      // 鼓：圆柱 + 鼓面 + 两面旗
      const g = new THREE.Group();
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 54, 20), this.pbr('wood', 3, { color: 0x9a6a3a }));
      drum.rotation.z = Math.PI / 2;
      drum.position.y = 62;
      drum.castShadow = true;
      g.add(drum);
      for (const sx of [-1, 1]) {
        const face = new THREE.Mesh(new THREE.CircleGeometry(44, 20), this.pbr('stone', 2, { color: 0xe8dcc0 }));
        face.position.set(sx * 27.5, 62, 0);
        face.rotation.y = sx * Math.PI / 2;
        g.add(face);
      }
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(11, 15, 40, 10), this.pbr('wood', 2));
      stand.position.y = 20;
      g.add(stand);
      // 占领圈
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(120, 132, 48),
        new THREE.MeshBasicMaterial({ color: 0xd9b45e, transparent: true, opacity: 0.45,
          side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 3;
      g.add(ring);
      // 鼓面发光
      const glow = new THREE.PointLight(0xffd166, 1.4, 460, 2);
      glow.position.y = 90;
      g.add(glow);
      this.objGroup = g;
      this.objRing = ring;
      this.objGlow = glow;
      this.scene.add(g);
    }
    const g = this.objGroup;
    if (!o || !o.active) { g.visible = false; return; }
    g.visible = true;
    g.position.set(o.x, 0, o.y);
    // 占领方颜色 + 进度
    const owner = o.owner;
    const col = owner === 0 ? 0x4a7ec8 : owner === 1 ? 0xc8442e : 0xd9b45e;
    this.objRing.material.color.setHex(col);
    const cap = owner >= 0 ? 1 : Math.max(o.cap?.[0] || 0, o.cap?.[1] || 0) / (o.capture || 1.8);
    this.objRing.material.opacity = 0.35 + cap * 0.5 + Math.sin(this.t * 3) * 0.08;
    this.objGlow.intensity = 1.2 + cap * 1.6;
    this.objGlow.color.setHex(col);
    g.rotation.y += 0.004;
  }

  // 每帧同步建筑状态
  syncStructures(snap) {
    const list = snap.structures || [];
    this.structures = list;
    for (const st of list) {
      let ch = this.structMeshes.get(st.id);
      if (!ch) {
        ch = this.makeTower(st);
        ch.position.set(st.x, 0, st.y);
        this.scene.add(ch);
        this.structMeshes.set(st.id, ch);
      }
      const pct = Math.max(0, st.hp / st.maxHp);
      // 掉了多少血就压低多少
      ch.scale.y = st.dead ? 0.12 : (0.55 + pct * 0.45);
      ch.position.y = 0;
      // 归零
      ch.position.z = st.y;
      ch.position.x = st.x;
      ch.visible = true;
      if (ch.userData.flag) {
        const fl = ch.userData.flag;
        fl.rotation.y = this.t * 0.6;
        const pos = fl.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          pos.setZ(i, Math.sin(this.t * 5 + x * 0.28) * 3.4);
        }
        pos.needsUpdate = true;
      }
    }
  }

  // ---------- 骨骼人形 ----------
  // 用 Bone 搭一套骨架：髋 → 脊柱 → 胸 → 颈/头 + 双臂 + 双腿
  // 肢体网格挂在骨骼上，动画直接转骨头（真正的骨骼驱动）
  makeRig(p, faceSrc) {
    const look = lookOf(p);
    const LB = look.build || {};
    const bone = (name, len, parent, y) => {
      const b = new THREE.Bone();
      b.name = name;
      b.position.y = y || 0;
      b.userData.len = len || 0;
      if (parent) parent.add(b);
      return b;
    };

    // —— 按角色数据决定体型：血厚就壮，速度快就瘦高 ——
    const bulk = clamp01((LB.bulk != null ? LB.bulk : 0.6));
    const tall = clamp01((LB.tall != null ? LB.tall : 0.5));
    const bodyW = 0.8 + bulk * 0.55;                        // 躯干横向
    const shoulderK = LB.shoulder != null ? LB.shoulder : 1.0;
    const legLen = 0.88 + tall * 0.24;
    const H = 176;                                          // 基准身高

    // 势力色 / 元素色
    const teamCol = p.team === 0 ? 0x4a7ec8 : p.team === 1 ? 0xc8442e : 0x8a6a48;
    const elCol = look.accent != null ? look.accent : (ELEMENT_COLORS[p.element] || 0xd9b45e);
    const cloth = new THREE.Color(teamCol);
    const armor = cloth.clone().multiplyScalar(0.55).getHex();
    const skin = 0xd8b08a;

    const A = look.armor || 'cloth';
    const clothCol = A === 'robe' ? new THREE.Color(elCol).multiplyScalar(0.5).getHex()
      : A === 'royal' ? new THREE.Color(elCol).multiplyScalar(0.42).getHex() : teamCol;
    const mCloth = new THREE.MeshStandardMaterial({ color: clothCol,
      roughness: A === 'robe' ? 0.92 : 0.76 });
    const mArmor = new THREE.MeshStandardMaterial({ color: armor,
      roughness: A === 'plate' ? 0.34 : 0.5, metalness: A === 'plate' ? 0.62 : 0.3 });
    const mSkin = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.85 });
    const mTrim = new THREE.MeshStandardMaterial({ color: elCol, roughness: 0.35, metalness: 0.5,
      emissive: new THREE.Color(elCol).multiplyScalar(0.25).getHex() });
    this._rigMats = { mCloth, mArmor, mSkin, mTrim, teamCol, elCol };

    // 骨架根
    const root = new THREE.Group();
    const hips = bone('hips', 0, root, 62 * legLen + 16);

    // 脊柱 → 胸
    const spine = bone('spine', 30, hips, 0);
    const chest = bone('chest', 30, spine, 34);

    // 颈 → 头
    const neck = bone('neck', 10, chest, 34);
    const headB = bone('head', 0, neck, 12);

    // 躯干网格（挂在 chest 上）
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(13.5 * bodyW, 36, 4, 12), mCloth);
    torso.position.y = 16;
    torso.scale.set(1.18 * bodyW, 1, 0.72 * bodyW);   // 扁一点，不再是圆蛋
    torso.castShadow = true;
    chest.add(torso);

    // 腰带
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(20 * bodyW, 21 * bodyW, 10, 12), mTrim);
    belt.position.y = -2;
    belt.scale.z = 0.8;
    spine.add(belt);

    // 肩甲
    for (const sx of [-1, 1]) {
      const pa = new THREE.Mesh(new THREE.SphereGeometry(12 * bodyW, 10, 8), mArmor);
      pa.position.set(sx * (23 + bodyW * 3) * shoulderK, 25, 0);
      pa.scale.set(1.15, 0.72, 1.0);
      chest.add(pa);
    }

    // 头 + 脸（照片贴在前半球）
    const head = new THREE.Mesh(new THREE.SphereGeometry(15.2, 22, 18), mSkin);
    head.castShadow = true;
    headB.add(head);
    // 脸：贴在头前方的平面（朝向 = 模型 +Z 正面，可控不会跑到侧后方）
    const faceTex = makeFaceTexture(faceSrc, '#' + new THREE.Color(elCol).getHexString());
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(21, 22),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.9, transparent: true })
    );
    face.position.set(0, 0.5, 15.2);          // 必须大于头半径 14.2
    face.renderOrder = 2;
    headB.add(face);
    // ---- 头饰按原型 ----
    const HD = look.head || 'cap';
    if (HD === 'helm') {
      // 兜鍪：半球盔 + 盔缨 + 护颊
      const helm = new THREE.Mesh(new THREE.SphereGeometry(16.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), mArmor);
      helm.position.y = 1.2;
      headB.add(helm);
      const crest = new THREE.Mesh(new THREE.ConeGeometry(5.5, 22, 8), mTrim);
      crest.position.set(0, 20, -1);
      headB.add(crest);
      for (const sx of [-1, 1]) {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(5, 14, 12), mArmor);
        cheek.position.set(sx * 13, -3, 1);
        headB.add(cheek);
      }
    } else if (HD === 'hood') {
      // 头巾：包头 + 后垂布
      const hood = new THREE.Mesh(new THREE.SphereGeometry(16.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.7), mCloth);
      hood.position.y = 1.0;
      headB.add(hood);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(9, 22, 4), mCloth);
      tail.position.set(0, -4, -14);
      tail.rotation.x = 0.3;
      headB.add(tail);
    } else if (HD === 'crown') {
      // 束发冠
      const hair = new THREE.Mesh(new THREE.SphereGeometry(16.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mArmor);
      hair.position.y = 1.4;
      headB.add(hair);
      const band = new THREE.Mesh(new THREE.TorusGeometry(15.4, 2.2, 6, 20), mTrim);
      band.rotation.x = Math.PI / 2;
      band.position.y = 5;
      headB.add(band);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(6.5, 10, 8), mTrim);
      knot.position.set(0, 17, -2);
      headB.add(knot);
    } else {
      // 文士高冠
      const capBase = new THREE.Mesh(new THREE.CylinderGeometry(12, 14, 8, 12), mArmor);
      capBase.position.y = 15;
      headB.add(capBase);
      const capTop = new THREE.Mesh(new THREE.BoxGeometry(17, 11, 15), mArmor);
      capTop.position.y = 24;
      headB.add(capTop);
    }
    // 田单的火牛角
    if (look.horns) {
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(4.5, 20, 7), mTrim);
        horn.position.set(sx * 12, 17, 0);
        horn.rotation.z = sx * 0.5;
        headB.add(horn);
      }
    }

    // 手臂：肩 → 上臂 → 前臂 → 手
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = bone('shoulder' + sx, 0, chest, 22);
      sh.position.x = sx * (25 + bodyW * 4) * shoulderK;   // 肩宽按原型
      const upper = bone('upperArm' + sx, 26, sh, 0);
      const fore = bone('forearm' + sx, 26, upper, -26);
      const hand = bone('hand' + sx, 0, fore, -26);

      const up = new THREE.Mesh(new THREE.CapsuleGeometry(6.4, 18, 3, 8), mSkin);
      up.position.y = -13;
      upper.add(up);
      const fo = new THREE.Mesh(new THREE.CapsuleGeometry(5.4, 17, 3, 8), mSkin);
      fo.position.y = -13;
      fore.add(fo);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(6.4, 10, 8), mSkin);
      hand.add(hd);

      // 小臂护腕（元素色）
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.0, 6, 10), mTrim);
      cuff.position.y = -3;
      fore.add(cuff);

      arms.push({ sx, sh, upper, fore, hand });
    }

    // 腿：髋 → 大腿 → 小腿 → 脚
    const legs = [];
    for (const sx of [-1, 1]) {
      const thigh = bone('thigh' + sx, 30, hips, 0);
      thigh.position.x = sx * 8 * bodyW;
      const shin = bone('shin' + sx, 30, thigh, -30);
      const foot = bone('foot' + sx, 0, shin, -30);

      const th = new THREE.Mesh(new THREE.CapsuleGeometry(8.4, 20, 3, 8), mCloth);
      th.position.y = -15;
      thigh.add(th);
      const sn = new THREE.Mesh(new THREE.CapsuleGeometry(7.0, 19, 3, 8), mCloth);
      sn.position.y = -15;
      shin.add(sn);
      const ft = new THREE.Mesh(new THREE.BoxGeometry(11, 6, 17), mArmor);
      ft.position.set(0, -2, 4);
      foot.add(ft);
      // 护腿
      const greave = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 8.2, 12, 10), mArmor);
      greave.position.y = -4;
      shin.add(greave);

      legs.push({ sx, thigh, shin, foot });
    }

    // ---- 武器：按角色的历史身份来 ----
    const wGroup = new THREE.Group();
    const wMat = mArmor, tMat = mTrim;
    const mk = (geo, m, px, py, pz, rx, ry, rz) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(px || 0, py || 0, pz || 0);
      if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
      wGroup.add(o);
      return o;
    };
    switch (look.weapon || 'sword') {
      case 'greatsword':                       // 白起/赵奢：巨剑
        mk(new THREE.BoxGeometry(9, 96, 2.6), wMat, 0, 34);
        mk(new THREE.BoxGeometry(26, 6, 6), tMat, 0, -14);
        mk(new THREE.CylinderGeometry(2.6, 2.6, 20, 6), wMat, 0, -26);
        break;
      case 'halberd':                          // 乐毅/匡章：戟
        mk(new THREE.CylinderGeometry(2.6, 2.6, 108, 8), wMat, 0, 30);
        mk(new THREE.ConeGeometry(7, 26, 6), tMat, 0, 92);
        mk(new THREE.BoxGeometry(3, 26, 16), wMat, 10, 66, 0);   // 月牙
        mk(new THREE.ConeGeometry(5, 16, 5), wMat, 10, 86, 0);
        break;
      case 'spear':                            // 田单/赵括：长矛
        mk(new THREE.CylinderGeometry(2.5, 2.5, 116, 8), wMat, 0, 32);
        mk(new THREE.ConeGeometry(6.5, 26, 6), tMat, 0, 98);
        mk(new THREE.CylinderGeometry(3.6, 3.6, 12, 8), tMat, 0, -18);
        break;
      case 'axe':                              // 廉颇：战斧
        mk(new THREE.CylinderGeometry(3, 3, 74, 8), wMat, 0, 20);
        mk(new THREE.BoxGeometry(30, 22, 4), tMat, 15, 54);
        mk(new THREE.BoxGeometry(22, 16, 4), tMat, -13, 54);
        break;
      case 'dagger':                           // 荆轲：匕首（藏在前臂）
        mk(new THREE.BoxGeometry(4, 34, 1.8), tMat, 0, 18);
        mk(new THREE.BoxGeometry(9, 4, 4), wMat, 0, 0);
        wGroup.scale.setScalar(0.85);
        break;
      case 'staff':                            // 孙膑：法杖
        mk(new THREE.CylinderGeometry(2.8, 2.8, 104, 8), wMat, 0, 28);
        mk(new THREE.TorusGeometry(9, 2.4, 6, 16), tMat, 0, 84);
        mk(new THREE.SphereGeometry(6.5, 12, 10), tMat, 0, 84);
        break;
      case 'scroll':                           // 文士：卷册
        mk(new THREE.CylinderGeometry(5.5, 5.5, 34, 10), mCloth, 0, 12, 0, 0, 0, Math.PI / 2);
        mk(new THREE.CylinderGeometry(2.2, 2.2, 38, 8), tMat, 0, 12, 0, 0, 0, Math.PI / 2);
        break;
      case 'fan':                              // 孟尝君：羽扇
        mk(new THREE.CylinderGeometry(2, 2, 30, 6), wMat, 0, 6);
        for (let i = -2; i <= 2; i++) {
          mk(new THREE.BoxGeometry(5, 30, 1.4), tMat, i * 5, 34, 0, 0, 0, i * 0.13);
        }
        break;
      default:                                 // 剑
        mk(new THREE.BoxGeometry(5.5, 78, 2.2), tMat, 0, 30);
        mk(new THREE.BoxGeometry(20, 4.5, 4.5), wMat, 0, -12);
        mk(new THREE.CylinderGeometry(2.4, 2.4, 16, 6), wMat, 0, -22);
        break;
    }
    wGroup.rotation.x = -0.22;
    arms[1].hand.add(wGroup);

    // 左手：盾 / 空手
    if (look.shield) {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 5, 14), mArmor);
      shield.rotation.z = Math.PI / 2;
      shield.position.set(-3, -16, 0);
      arms[0].hand.add(shield);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(7, 10, 8), mTrim);
      boss.position.set(-6, -16, 0);
      arms[0].hand.add(boss);
    }

    // 披风（挂在胸后）
    if (look.cape) {
      const cape = new THREE.Mesh(new THREE.PlaneGeometry(34, 78, 5, 6), new THREE.MeshStandardMaterial({
        color: new THREE.Color(elCol).multiplyScalar(0.45).getHex(),
        side: THREE.DoubleSide, roughness: 0.9,
      }));
      cape.position.set(0, -14, -13);
      cape.userData.isCape = true;
      chest.add(cape);
    }

    // 脚下元素光环
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(26, 33, 28),
      new THREE.MeshBasicMaterial({ color: elCol, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 2;
    root.add(ring);

    // 血条（放头顶，尺寸按身高）
    const barCanvas = document.createElement('canvas');
    barCanvas.width = 128; barCanvas.height = 28;
    const barTex = new THREE.CanvasTexture(barCanvas);
    const barSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: barTex, transparent: true, depthTest: false }));
    barSprite.scale.set(52, 11, 1);
    barSprite.position.y = 13;
    headB.add(barSprite);

    return { root, hips, spine, chest, neck, headB, arms, legs, ring, torso, head, face,
      cape: chest.children.find((o) => o.userData?.isCape) || null,
      barCanvas, barTex, barSprite, height: H, teamCol, elCol, look, phase: 0, hp: -1 };
  }

  // 骨骼动画：走路 / 攻击 / 受伤 / 死亡 / 待机呼吸
  animateRig(rig, p, dt, moving, speed) {
    const t = this.t;
    const walking = moving ? Math.min(1, speed) : 0;
    rig.phase += dt * (6 + walking * 9);

    // 待机呼吸
    const breathe = Math.sin(t * 1.6) * 0.02;
    rig.chest.rotation.x = breathe;
    rig.headB.rotation.x = -breathe * 0.6;

    // 走路：四肢反相摆动
    const sw = Math.sin(rig.phase) * 0.75 * walking;
    rig.legs.forEach((l) => {
      l.thigh.rotation.x = l.sx > 0 ? sw : -sw;
      l.shin.rotation.x = Math.max(0, (l.sx > 0 ? -sw : sw)) * 1.1;   // 膝盖只往后弯
    });
    // 手臂：走路时自然摆，和腿反相
    const armSw = -sw * 0.85;
    rig.arms.forEach((a) => {
      a.upper.rotation.x = (a.sx > 0 ? armSw : -armSw) + breathe;
      a.upper.rotation.z = a.sx * 0.26;          // 外倾，避免穿进身体
      a.fore.rotation.x = -0.25 - Math.abs(armSw) * 0.3;
    });

    // 攻击：右臂抡出去
    const atk = Math.max(0, p.swing || 0);
    if (atk > 0) {
      const k = Math.min(1, atk * 5);
      const right = rig.arms[1];
      right.upper.rotation.x = -2.0 * k;
      right.upper.rotation.z = 0.5 * k;
      right.fore.rotation.x = -0.15;
      rig.chest.rotation.y = -0.45 * k;
      rig.hips.rotation.y = -0.2 * k;
    } else {
      rig.chest.rotation.y *= 0.85;
      rig.hips.rotation.y *= 0.85;
    }

    // 受伤：后仰
    const hurt = p.hurtT != null && (this.snapT - p.hurtT) < 0.22;
    rig.chest.rotation.x = breathe + (hurt ? -0.34 : 0);
    rig.spine.rotation.x = hurt ? -0.2 : 0;

    // 死亡：倒地
    if (p.dead) {
      rig.root.rotation.z = Math.PI / 2 * 0.94;
      rig.root.position.y = -8;
    } else {
      rig.root.rotation.z *= 0.7;
      rig.root.position.y = 0;
    }
  }

  drawHpBar(ch) {
    const g = ch.barCanvas.getContext('2d');
    g.clearRect(0, 0, 128, 28);
    const pct = Math.max(0, Math.min(1, ch.hpPct));
    g.fillStyle = 'rgba(8,6,4,0.85)';
    g.beginPath(); g.roundRect(0, 6, 128, 16, 8); g.fill();
    g.fillStyle = pct > 0.55 ? '#8fd76a' : pct > 0.28 ? '#e8c14a' : '#e05540';
    g.beginPath(); g.roundRect(2, 8, 124 * pct, 12, 6); g.fill();
    g.strokeStyle = 'rgba(217,180,94,0.9)';
    g.lineWidth = 2;
    g.beginPath(); g.roundRect(1, 7, 126, 14, 7); g.stroke();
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

  // 按元素的技能特效
  addElementEffect(element, x, z, face, color) {
    const q = this.q || 0;
    if (q >= 3) return;
    const n = q >= 2 ? 6 : 14;
    if (element === 'fire') {
      // 火：向上喷的余烬 + 地面焦痕
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 160;
        this.spawnParticle3D(x + Math.cos(a) * 20, 40 + Math.random() * 30, z + Math.sin(a) * 20,
          Math.cos(a) * sp, 180 + Math.random() * 220, Math.sin(a) * sp,
          0xff7a2a, 0.7, 14);
      }
      this.addRing(x, z, 0xff5a1a, 200, 0.6, 3);
    } else if (element === 'water') {
      this.addRing(x, z, 0x6ab8ff, 210, 0.65, 3);
      this.addRing(x, z, 0xbfe8ff, 150, 0.5, 6);
    } else if (element === 'wind') {
      // 风：螺旋上升的叶片
      for (let i = 0; i < n; i++) {
        const t = i / n, a = t * Math.PI * 4;
        this.spawnParticle3D(x + Math.cos(a) * (30 + t * 60), 20 + t * 150, z + Math.sin(a) * (30 + t * 60),
          Math.cos(a + 1.5) * 90, 120, Math.sin(a + 1.5) * 90, 0x9fe8c0, 0.7, 10);
      }
    } else if (element === 'thunder') {
      // 雷：折线闪电
      this.addLightningBolt(x, z);
    } else if (element === 'earth') {
      // 土：碎石向上炸开
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 140;
        this.spawnParticle3D(x, 20, z, Math.cos(a) * sp, 220 + Math.random() * 200, Math.sin(a) * sp,
          0xc9a06a, 0.9, 18);
      }
      this.addShockwave(x, z, 220);
    } else if (element === 'light') {
      // 光：放射光柱
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(28, 60, 420, 16, 1, true),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.set(x, 210, z);
      this.scene.add(beam);
      this.fxList.push({ mesh: beam, age: 0, dur: 0.7, kind: 'beam' });
      this.addRing(x, z, color, 240, 0.6, 4);
    } else {
      // 暗：黑雾扩散
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(120, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x3a1a5a, transparent: true, opacity: 0.45, depthWrite: false })
      );
      dome.position.set(x, 70, z);
      this.scene.add(dome);
      this.fxList.push({ mesh: dome, age: 0, dur: 0.9, kind: 'dome' });
    }
  }

  addShockwave(x, z, r) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(8, 16, 40),
      new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.85,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 6, z);
    this.scene.add(ring);
    this.fxList.push({ mesh: ring, age: 0, dur: 0.55, kind: 'ring', r1: r });
  }

  addLightningBolt(x, z) {
    const pts = [];
    let px = x, pz = z, py = 620;
    pts.push(new THREE.Vector3(px, py, pz));
    while (py > 10) {
      py -= 70 + Math.random() * 50;
      px += (Math.random() - 0.5) * 90;
      pz += (Math.random() - 0.5) * 90;
      pts.push(new THREE.Vector3(px, Math.max(6, py), pz));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 1,
        blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.scene.add(line);
    this.fxList.push({ mesh: line, age: 0, dur: 0.28, kind: 'fade' });
    const flash = new THREE.PointLight(0xfff0a0, 3, 800, 2);
    flash.position.set(x, 200, z);
    this.scene.add(flash);
    this.fxList.push({ mesh: flash, age: 0, dur: 0.22, kind: 'light' });
  }

  spawnParticle3D(x, y, z, vx, vy, vz, color, ttl, size) {
    if (!this.pts3d) {
      const geo = new THREE.BufferGeometry();
      const MAX = 400;
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3));
      const mat2 = new THREE.PointsMaterial({ size: 16, vertexColors: true, transparent: true,
        opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
      this.pts3d = new THREE.Points(geo, mat2);
      this.pts3d.frustumCulled = false;
      this.pts3d.userData.list = [];
      this.scene.add(this.pts3d);
    }
    const list = this.pts3d.userData.list;
    if (list.length > 380) return;
    list.push({ x, y, z, vx, vy, vz, color: new THREE.Color(color), age: 0, ttl, size });
  }

  updateParticles3D(dt) {
    if (!this.pts3d) return;
    const list = this.pts3d.userData.list;
    const pos = this.pts3d.geometry.attributes.position;
    const col = this.pts3d.geometry.attributes.color;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.age += dt;
      if (p.age >= p.ttl) { list.splice(i, 1); continue; }
      p.vy -= 620 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 4) { p.y = 4; p.vy *= -0.32; p.vx *= 0.7; p.vz *= 0.7; }
    }
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      pos.array[i * 3] = p.x; pos.array[i * 3 + 1] = p.y; pos.array[i * 3 + 2] = p.z;
      const k = 1 - p.age / p.ttl;
      col.array[i * 3] = p.color.r * k; col.array[i * 3 + 1] = p.color.g * k; col.array[i * 3 + 2] = p.color.b * k;
    }
    pos.needsUpdate = true; col.needsUpdate = true;
    this.pts3d.geometry.setDrawRange(0, list.length);
  }

  // 武器拖尾：把轨迹点连成一条渐隐光带
  drawTrail3D(rig, p) {
    if (!rig.trail || rig.trail.length < 2) {
      if (rig.trailMesh) rig.trailMesh.visible = false;
      return;
    }
    if (!rig.trailMesh) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 3), 3));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
        color: (lookOf(p).accent != null ? lookOf(p).accent : 0xffffff),
        transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      line.frustumCulled = false;
      this.scene.add(line);
      rig.trailMesh = line;
    }
    const arr = rig.trailMesh.geometry.attributes.position.array;
    for (let i = 0; i < rig.trail.length && i < 10; i++) {
      const t = rig.trail[i];
      arr[i * 3] = t.p.x; arr[i * 3 + 1] = t.p.y; arr[i * 3 + 2] = t.p.z;
    }
    // 不足的点收到最后一个位置
    for (let i = rig.trail.length; i < 10; i++) {
      const last = rig.trail[rig.trail.length - 1];
      arr[i * 3] = last.p.x; arr[i * 3 + 1] = last.p.y; arr[i * 3 + 2] = last.p.z;
    }
    rig.trailMesh.geometry.attributes.position.needsUpdate = true;
    rig.trailMesh.geometry.setDrawRange(0, rig.trail.length);
    rig.trailMesh.material.opacity = Math.min(0.95, rig.trail.length / 10);
    rig.trailMesh.visible = true;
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
    this.bushes = snap.bushes;
    this.structures = snap.structures;
    this.buildWorld(snap.world, snap.mode);
    this.syncStructures(snap);
    this.syncMonsters(snap);
    this.syncObjective(snap);

    const players = snap.players || [];
    const me = players.find((p) => p.id === myId);
    const alive = new Set();

    for (const p of players) {
      alive.add(p.id);
      let rig = this.chars.get(p.id);
      if (!rig) {
        const faceSrc = this.faceSource?.(p) || null;
        rig = this.makeRig({ ...p, stats: p.char?.stats || p.stats }, faceSrc);
        this.scene.add(rig.root);
        this.chars.set(p.id, rig);
      }

      // 位置（sim 的 x,y → 3D 的 x,z）
      const px = p.x, pz = p.y;
      const dx = px - rig.root.position.x;
      const dz = pz - rig.root.position.z;
      const dist = Math.hypot(dx, dz);
      const moving = dist > 0.6;
      rig.root.position.set(px, rig.root.position.y, pz);

      // 朝向：模型正面是 +Z，所以 face=+1（向右）转 +90°
      const wantY = (p.face || 1) > 0 ? Math.PI / 2 : -Math.PI / 2;
      let cur = rig.root.rotation.y;
      const diff = ((wantY - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      rig.root.rotation.y = cur + diff * Math.min(1, dt * 12);

      // 骨骼动画
      const speed = moving ? Math.min(1, dist / (dt * 260 + 1)) : 0;
      this.snapT = snap.t;
      this.animateRig(rig, p, dt, moving, speed);

      // 攻击拖尾：挥砍时记录武器尖端，画成光带
      const atkAmt = Math.max(0, p.swing || 0);
      if (!rig.trail) { rig.trail = []; }
      if (atkAmt > 0.02 && (this.q || 0) <= 1) {
        const hand = rig.arms[1].hand;
        const tip = new THREE.Vector3(0, 70, 0);
        hand.localToWorld(tip);
        rig.trail.push({ p: tip.clone(), age: 0 });
        if (rig.trail.length > 10) rig.trail.shift();
      }
      for (let i = rig.trail.length - 1; i >= 0; i--) {
        rig.trail[i].age += dt;
        if (rig.trail[i].age > 0.22) rig.trail.splice(i, 1);
      }
      this.drawTrail3D(rig, p);

      // 受伤闪红（改材质 emissive，用缓存材质避免每帧新建）
      const hurt = p.hurtT != null && (snap.t - p.hurtT) < 0.2;
      if (rig._hurt !== hurt) {
        rig._hurt = hurt;
        rig.torso.material = hurt
          ? new THREE.MeshStandardMaterial({ color: 0xff4444, roughness: 0.6, emissive: 0x882222 })
          : this._rigMats.mCloth;
      }

      // 血条
      const pct = Math.round((p.hp / p.maxHp) * 40) / 40;
      if (pct !== rig.hp) { rig.hp = pct; rig.hpPct = p.hp / p.maxHp; this.drawHpBar(rig); }
      rig.barSprite.visible = !p.dead && p.id !== myId;

      // 披风飘动
      if (rig.cape) {
        const pos = rig.cape.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i);
          pos.setZ(i, Math.sin(this.t * 3.4 + y * 0.09) * (2.6 + Math.abs(y) * 0.05) - Math.abs(y) * 0.04);
        }
        pos.needsUpdate = true;
      }

      // 走动扬尘
      if (moving && speed > 0.25 && (this.q || 0) <= 2 && Math.random() < 0.28) {
        this.spawnParticle3D(px + (Math.random() - 0.5) * 22, 6, pz + (Math.random() - 0.5) * 22,
          (Math.random() - 0.5) * 40, 26 + Math.random() * 30, (Math.random() - 0.5) * 40,
          0x9a8464, 0.5, 8);
      }

      // 元素光环
      rig.ring.rotation.z += dt * 0.8;
      rig.ring.material.opacity = 0.3 + Math.sin(this.t * 2 + px) * 0.12;

      // 死亡躺平
      rig.root.visible = !(p.dead && p.respawnT == null);
      if (p.dead && rig.trailMesh) { rig.trailMesh.visible = false; rig.trail.length = 0; }
    }

    // 移除离场的角色
    for (const [id, ch] of this.chars) {
      if (!alive.has(id)) {
        this.scene.remove(ch.group);
        if (ch.trailMesh) { this.scene.remove(ch.trailMesh); ch.trailMesh.geometry.dispose(); }
        this.chars.delete(id);
      }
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
      } else if (f.kind === 'dome') {
        const sc = 1 + k * 1.8;
        f.mesh.scale.set(sc, sc, sc);
        f.mesh.material.opacity = 0.45 * (1 - k);
      } else if (f.kind === 'fade') {
        f.mesh.material.opacity = 1 - k;
      } else if (f.kind === 'light') {
        f.mesh.intensity = 3 * (1 - k);
      } else if (f.kind === 'text') {
        f.mesh.position.y += dt * 90;
        f.mesh.material.opacity = 1 - k * k;
      }
    }

    this.updateParticles3D(dt);

    // 相机：第三人称跟随
    if (me && !me.dead) {
      const camOff = snap.mode === 'moba' ? 1.05 : 1;
      const tx = me.x, tz = me.y;
      const want = new THREE.Vector3(tx, 520 * camOff, tz + 620 * camOff);
      const look = new THREE.Vector3(tx, 80, tz);
      if (!this.camInit) {                     // 第一帧直接到位，避免从原点飞入
        this.camPos.copy(want); this.camLook.copy(look); this.camInit = true;
      } else {
        this.camPos.lerp(want, Math.min(1, dt * 6));
        this.camLook.lerp(look, Math.min(1, dt * 7));
      }
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    if (this.sky) this.sky.position.copy(this.camPos);
    // 让太阳和阴影范围跟着主角，避免阴影只覆盖地图一角
    if (me) {
      this.sun.position.set(me.x - 520, 900, me.y + 300);
      this.sun.target.position.set(me.x, 0, me.y);
      this.sun.target.updateMatrixWorld();
    }

    this.renderer.render(this.scene, this.camera);
  }
}
