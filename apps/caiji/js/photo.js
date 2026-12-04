// 照片处理：抠图 → 抽象滤镜 → 立绘/头像。纯前端，无依赖。
export async function loadImage(file) {
  if (typeof createImageBitmap === 'function') {
    // 大图先缩再解码，避免手机内存吃紧
    if (file.size > 1.5 * 1024 * 1024) {
      try { return await createImageBitmap(file, { resizeHeight: 900, resizeQuality: 'medium' }); } catch {}
    }
    try { return await createImageBitmap(file); } catch {}
  }
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

const dist3 = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// ---------- 1. 抠图 + 裁成人物立绘 ----------
export async function cutoutPhoto(file, { maxH = 720 } = {}) {
  const img = await loadImage(file);
  const scale = Math.min(1, maxH / Math.max(img.height, 1));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const cv = canvasOf(w, h);
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;

  // 背景色：四边像素中位数
  const border = [];
  const push = (x, y) => { const i = (y * w + x) * 4; border.push([px[i], px[i + 1], px[i + 2]]); };
  for (let x = 0; x < w; x += 2) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y += 2) { push(0, y); push(w - 1, y); }
  border.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const bg = border[Math.floor(border.length / 2)] || [255, 255, 255];

  const mask = new Uint8Array(w * h).fill(1);
  let tol = 48;
  const flood = (t) => {
    mask.fill(1);
    const seen = new Uint8Array(w * h);
    const stack = [];
    for (let x = 0; x < w; x++) { stack.push(x, 0, x, h - 1); }
    for (let y = 0; y < h; y++) { stack.push(0, y, w - 1, y); }
    while (stack.length) {
      const y2 = stack.pop(), x2 = stack.pop();
      if (x2 < 0 || y2 < 0 || x2 >= w || y2 >= h) continue;
      const idx = y2 * w + x2;
      if (seen[idx]) continue;
      seen[idx] = 1;
      const i = idx * 4;
      if (dist3([px[i], px[i + 1], px[i + 2]], bg) > t) continue;
      mask[idx] = 0;
      stack.push(x2 + 1, y2, x2 - 1, y2, x2, y2 + 1, x2, y2 - 1);
    }
    let kept = 0;
    for (let i = 0; i < mask.length; i++) if (mask[i]) kept++;
    return kept / mask.length;
  };

  let ratio = flood(tol);
  for (let i = 0; i < 8 && ratio > 0.92; i++) { tol = Math.max(12, tol - 6); ratio = flood(tol); }
  for (let i = 0; i < 8 && ratio < 0.10; i++) { tol += 10; ratio = flood(tol); }
  const cutoutOk = ratio < 0.93 && ratio > 0.04;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x, i = idx * 4;
      if (!cutoutOk) { px[i + 3] = 255; continue; }
      if (!mask[idx]) { px[i + 3] = 0; continue; }
      let edge = 0;
      if (x > 0 && !mask[idx - 1]) edge++;
      if (x < w - 1 && !mask[idx + 1]) edge++;
      if (y > 0 && !mask[idx - w]) edge++;
      if (y < h - 1 && !mask[idx + w]) edge++;
      px[i + 3] = edge >= 2 ? 110 : 255;
    }
  }
  ctx.putImageData(data, 0, 0);

  // 包围盒
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (px[(y * w + x) * 4 + 3] > 60) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  if (maxX <= minX || maxY <= minY) { minX = 0; minY = 0; maxX = w - 1; maxY = h - 1; }
  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.04);
  minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
  const bw = maxX - minX + 1, bh = maxY - minY + 1;

  const targetH = 360;
  const targetW = Math.max(1, Math.round(bw * targetH / bh));
  const out = canvasOf(targetW, targetH);
  const octx = out.getContext('2d');
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(cv, minX, minY, bw, bh, 0, 0, targetW, targetH);

  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < px.length; i += 16) {
    if (px[i + 3] < 80) continue;
    r += px[i]; g += px[i + 1]; b += px[i + 2]; n++;
  }
  n = n || 1;
  return {
    src: out, avgRgb: [r / n, g / n, b / n], bodyRatio: bh / bw,
    cutout: cutoutOk, width: w, height: h,
  };
}

// ---------- 2. 抽象滤镜：色阶压缩 + 高饱和 + 贴纸描边 ----------
export function abstractify(src, chaos = 0.6) {
  const w = src.width, h = src.height;
  const out = canvasOf(w, h);
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const sat = 1 + chaos * 1.1;
  const con = 1 + chaos * 0.55;
  const levels = Math.max(3, Math.round(12 - chaos * 9));
  const step = 255 / (levels - 1);

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = gray + (r - gray) * sat;
    g = gray + (g - gray) * sat;
    b = gray + (b - gray) * sat;
    r = (r - 128) * con + 128;
    g = (g - 128) * con + 128;
    b = (b - 128) * con + 128;
    d[i] = Math.round(Math.round(r / step) * step);
    d[i + 1] = Math.round(Math.round(g / step) * step);
    d[i + 2] = Math.round(Math.round(b / step) * step);
  }
  ctx.putImageData(img, 0, 0);

  // 贴纸描边：向外扩 alpha，再画深色边
  const mask = ctx.getImageData(0, 0, w, h).data;
  const thick = Math.max(1, Math.round(1 + chaos * 4));
  const stroke = canvasOf(w, h);
  const sctx = stroke.getContext('2d');
  const sd = sctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (mask[i + 3] > 80) continue;
      let near = false;
      for (let dy = -thick; dy <= thick && !near; dy += Math.max(1, thick >> 1)) {
        for (let dx = -thick; dx <= thick; dx += Math.max(1, thick >> 1)) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (mask[(ny * w + nx) * 4 + 3] > 80) { near = true; break; }
        }
      }
      if (near) {
        sd.data[i] = 8; sd.data[i + 1] = 10; sd.data[i + 2] = 16;
        sd.data[i + 3] = 235;
      }
    }
  }
  sctx.putImageData(sd, 0, 0);

  const final = canvasOf(w, h);
  const fctx = final.getContext('2d');
  fctx.drawImage(stroke, 0, 0);
  fctx.drawImage(out, 0, 0);
  return final;
}

// ---------- 3. 生成立绘 + 头像 ----------
export function makeSprites(src, chaos = 0.6) {
  const art = abstractify(src, chaos);
  const spriteWebp = art.toDataURL('image/webp', 0.85);
  const sprite = spriteWebp.startsWith('data:image/webp') ? spriteWebp : art.toDataURL('image/png');

  const av = canvasOf(160, 160);
  const actx = av.getContext('2d');
  actx.fillStyle = '#0a0c14';
  actx.fillRect(0, 0, 160, 160);
  const srcH = Math.min(art.height * 0.52, art.height);
  const srcW = Math.min(art.width, srcH);
  actx.drawImage(art, (art.width - srcW) / 2, 0, srcW, srcH, 0, 0, 160, 160);
  return { sprite, avatar: av.toDataURL('image/png'), art };
}

export async function processPhoto(file, { chaos = 0.65 } = {}) {
  const cut = await cutoutPhoto(file);
  const sp = makeSprites(cut.src, chaos);
  return {
    ...cut, sprite: sp.sprite, avatar: sp.avatar,
  };
}

// 兜底：抠图失败时直接缩放成一张图
export async function simpleSprite(file, maxH = 360) {
  const img = await loadImage(file);
  const scale = Math.min(1, maxH / Math.max(img.height, 1));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const cv = canvasOf(w, h);
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  const sp = makeSprites(cv, 0.5);
  return { src: cv, sprite: sp.sprite, avatar: sp.avatar, avgRgb: [128, 128, 128], bodyRatio: h / w, cutout: false };
}

export function fileToDataUrl(file) {
  return new Promise((res) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.readAsDataURL(file);
  });
}
