/* 网站缓存（Service Worker）
 *
 * 目的：第二次打开秒开；弱网/断网也能看之前的页面。
 * 策略：
 *   - 页面（.html）走「先网络、失败再缓存」，保证你能看到最新内容
 *   - 图片 / 字体 / txt 走「先缓存、后台更新」，最快
 *   - 每次改版把 VERSION 改一下就自动清旧缓存
 */
const VERSION = 'lld-f5d8b6d8-hero4';
const STATIC_CACHE = VERSION + '-static';
const PAGE_CACHE = VERSION + '-pages';

const PRECACHE = [
  './',
  'index.html',
  'novels.html',
  'submit.html',
  'support.html',
  'legal.html',
  'read.html',
  '404.html',
  'assets/apps/xiaoyu.png',
  'assets/apps/sherlock.png',
  'assets/apps/moxia.png',
  'assets/apps/folia.svg',
  'assets/apps/backsmith.png',
  'apps/hero-drive/index.html',
  'assets/apps/hero-drive.png',
  'assets/apps/xiaoyu-pet.png',
  'assets/avatar.jpg',
  'assets/favicon.png',
  'downloads/wenan.html',
  'downloads/moyu-timer.html',
  'downloads/word-count.html',
  'downloads/goutoujunshi.html',
  'downloads/dsh.html',
  'downloads/dsh.webmanifest',
  'downloads/moyu-timer.webmanifest',
  'downloads/word-count.webmanifest',
  'downloads/goutoujunshi.webmanifest',
  'assets/icons/moyu-timer-192.png',
  'assets/icons/word-count-192.png',
  'assets/icons/goutoujunshi-192.png',
  'manifest.webmanifest',
  'data/novels.json',
  'data/stats.json',
  'data/sponsors.json',
  'assets/sponsor/qr.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(STATIC_CACHE)
      .then(c => c.addAll(PRECACHE).catch(() => {}))   // 任何一个失败都不影响安装
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // picbox-* 是 /picbox/ 那个应用自己的缓存（里面有 11MB 的抠图 wasm），不能顺手清掉
    await Promise.all(
      keys.filter(k => !k.startsWith(VERSION) && !k.startsWith('picbox-')).map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return;   // 外链、GitHub API 一律不碰

  // /picbox/ 是独立 PWA，有自己的 service worker 管缓存，这里整段让路
  if (url.pathname === '/picbox' || url.pathname.startsWith('/picbox/')) return;

  // 游戏（/apps/caiji/）整段走网络：静态资源有版本号，缓存会造成「新页面 + 旧脚本」混搭
  if (url.pathname === '/apps/caiji' || url.pathname.startsWith('/apps/caiji/')) return;

  // 数据文件（下载数、书架）也要最新，跟页面一个策略
  const isData = /\/data\/[^/]+\.json$/.test(url.pathname);
  const isPage = req.mode === 'navigate' || /\.html$/.test(url.pathname) || url.pathname.endsWith('/') || isData;

  if (isPage) {
    // 先网络（拿最新），失败了用缓存
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(PAGE_CACHE);
        cache.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        const cached = await caches.match(req, { ignoreSearch: true });
        return cached || caches.match('index.html') || Response.error();
      }
    })());
    return;
  }

  // 静态资源：先缓存，命中就直接给；同时后台悄悄更新
  e.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    const network = fetch(req).then(res => {
      if (res && res.ok) caches.open(STATIC_CACHE).then(c => c.put(req, res.clone()));
      return res;
    }).catch(() => null);
    return cached || (await network) || Response.error();
  })());
});
