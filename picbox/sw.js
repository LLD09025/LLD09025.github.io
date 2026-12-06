/*
 * 图匣 · service worker
 *
 * 设计目标：
 *   1. 首屏 / 图标 / manifest 走预缓存，第二次打开秒开、离线能进。
 *   2. ./wasm/*.wasm（约 11MB）和 ./models/*.tflite 这类大文件同源 GET 走
 *      cache-first + 运行时缓存，第二次打开不再重复下载。
 *   3. 不依赖构建哈希，所以升级只需要改 CACHE_VERSION。
 *
 * 注意：只在生产构建里注册（见 src/main.tsx 的 import.meta.env.PROD 判断），
 * 开发环境不会启用，避免缓存干扰热更新。
 */

const CACHE_VERSION = 'picbox-v40'

// 缓存名前缀：GitHub Pages 的项目站点共用 <用户名>.github.io 这个源，
// 清缓存时只清自己的，别把同源其它 PWA 的缓存一起删了
const CACHE_PREFIX = 'picbox-'

// 核心资源：相对路径，配合 vite base './'，放在任何子目录（如 /picbox/）都能用
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
]

// 离线兜底页（navigation 请求失败时用它）
const OFFLINE_FALLBACK = './index.html'

// ---------------- install：预缓存核心资源 ----------------
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION)
      await Promise.all(
        CORE_ASSETS.map(async (url) => {
          try {
            // cache: 'reload' 绕过 HTTP 缓存，拿到真正最新的文件
            await cache.add(new Request(url, { cache: 'reload' }))
          } catch (err) {
            // 某个资源缺失（比如自定义部署时没有 apple-touch-icon）不影响整体安装
            console.warn('[sw] 预缓存失败，已跳过：', url, err)
          }
        }),
      )
      // 新版本立即接管，不用等旧页面全部关闭
      await self.skipWaiting()
    })(),
  )
})

// ---------------- activate：清理旧版本缓存 ----------------
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

// ---------------- 运行时策略 ----------------

/** navigation 请求：优先网络（保证更新），失败回退到缓存的 index.html */
async function handleNavigation(request) {
  try {
    const response = await fetch(request)
    if (response && response.ok) {
      // 顺手把最新的 index.html 写进缓存，供离线使用
      try {
        const cache = await caches.open(CACHE_VERSION)
        await cache.put(new Request(OFFLINE_FALLBACK), response.clone())
      } catch (err) {
        /* 缓存写入失败不影响返回 */
      }
    }
    return response
  } catch (err) {
    const cached =
      (await caches.match(request)) ||
      (await caches.match(OFFLINE_FALLBACK)) ||
      (await caches.match('./'))
    if (cached) return cached
    throw err
  }
}

/** 同源 GET 静态资源：cache-first，未命中则 fetch 后写缓存 */
async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached

  const response = await fetch(request)
  // 只缓存正常的同源响应；206 分段响应、opaque 响应一律不缓存
  if (response && response.ok && response.type === 'basic') {
    try {
      const cache = await caches.open(CACHE_VERSION)
      await cache.put(request, response.clone())
    } catch (err) {
      /* 配额不足等情况：忽略即可，不影响本次返回 */
    }
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request

  // 只处理 GET；POST / PUT 等一律交给网络
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // 跨域请求不接管、不缓存（例如外部 CDN）
  if (url.origin !== self.location.origin) return

  // 分段请求（Range）不缓存，避免 wasm 加载出问题
  if (request.headers.has('range')) return

  // 导航请求：页面本身走网络优先 + 离线回退
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request))
    return
  }

  // 其余同源静态资源（含 ./wasm/*.wasm、./models/*.tflite）走 cache-first
  event.respondWith(cacheFirst(request))
})
