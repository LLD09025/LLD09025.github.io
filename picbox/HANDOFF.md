# 图匣 · 交接文档（HANDOFF）

> 给下一个接手这个项目的 AI / 人看。**先读完这一页再动手**，能省很多返工。
> 最后更新：2026-12-05 21:58

---

## 一、这是什么

**图匣**：手机上的本地图片工具箱 + 相机 App。纯前端 + WebView 壳，所有处理在本机完成，照片不上传。

| 形态 | 地址 / 位置 |
| --- | --- |
| 网页（PWA） | https://lld09025.github.io/picbox/ |
| 介绍页 | https://lld09025.github.io/apps/picbox.html |
| APK | https://lld09025.github.io/downloads/picbox-0.1.31.apk |
| Web 源码 | `/root/workspace/picbox`（Vite + React 18 + TS） |
| APK 源码 | `/root/workspace/picbox-apk`（Java，手写 aapt2 链） |
| 站点仓库 | `/root/workspace/site`（= LLD09025/LLD09025.github.io 的克隆） |

**当前版本**：web `CACHE_VERSION = picbox-v31`（`picbox/public/sw.js`）· APK `versionCode 22 / versionName 0.1.31`

---

## 二、功能地图

### 相机（主界面，打开即进）
`src/tools/ProCamera.tsx` + `src/tools/procamera.css`，样式参照 Blackmagic Camera：
- 顶部状态条：`● REC 时码 | 分辨率 | 镜头 | 渲染FPS / 源FPS`
- 取景器：九宫格、直方图（默认关）、水平仪、点屏对焦、构图提示（默认关）、AI 场景标签
- 模式条：照片 / 视频 / 逆光自适应 / 高清（系统相机，仅 APK）/ 多帧降噪 / 性能模式 / 调节
- 参数条 9 格（5 列两行）：`WB · TINT · EV · CONTRAST · SAT · LUT · NR · HDR · FPS`
- 调色盘：横轴色温 2000–9000K，纵轴色调（绿↔洋红）
- 自定义 LUT：导入 `.cube`（3D），带强度滑杆
- 录像 HUD：红色呼吸边框 + `● 时码 | 分辨率 · FPS · Mbps`

### 工具箱（`#/tools`）
| 页面 | 文件 | 说明 |
| --- | --- | --- |
| 证件照 | `IdPhoto.tsx` + `IdSheetPanel.tsx` | 抠图、换底、10 规格、6 寸拼版、JPG/PNG/PDF |
| 美颜 · 滤镜 | `Studio.tsx` | 人脸识别、磨皮美白、视频套滤镜 |
| 抠图 | `Cutout.tsx` | 透明底/换色/背景虚化/去背景 + 边缘收缩羽化 |
| 压缩 | `CompressTool.tsx` | HEIC→JPG、批量压、改尺寸 |
| 调色 | `ColorTool.tsx` | 数据推算 + 22 个风格 + 构图助手 + LUT |
| 诊断日志 | `Diagnostics.tsx` | 导出 txt 给开发者 |

### 核心库（`src/lib/`）
| 文件 | 职责 |
| --- | --- |
| `photoPipeline.ts` | **GPU 主渲染管线**：LUT + 降噪 + 自定义 3D LUT + 逆光HDR + 锐化 + 风格 + 主体分离，全在一个 fragment shader |
| `looks.ts` | 22 个风格（leica/portrait/cinema/clean/mood 五组） |
| `lut3d.ts` | `.cube` 解析 + 打包成 2D 图集（WebGL1 三线性插值） |
| `segment.ts` | MediaPipe 抠图 / 人脸检测（**输入必须是 ImageBitmap**，见坑 1） |
| `color.ts` | 直方图统计、白平衡/曝光/对比推算、CPU LUT |
| `scene.ts` | AI 场景识别 → 推荐 LUT |
| `framing.ts` | 构图分析（三分法/头顶留白/水平倾斜）+ 建议裁切 |
| `diag.ts` | 诊断日志（环形缓冲 + 5s 批量落盘，零渲染开销） |
| `filters2d.ts` | 无 WebGL 时的 2D 降级滤镜 |

---

## 三、构建与发布

### Web
```bash
cd /root/workspace/picbox
npm run build          # 产出 dist/
node scripts/e2e-idphoto.mjs        # 证件照回归（8 项）
SKIP_BIG=1 bash scripts/check-live.sh   # 线上验收
```

### APK（无 Gradle，手写链）
```bash
cd /root/workspace/picbox-apk
bash build.sh 0.1.32   # 参数只影响输出文件名，版本号要手改 AndroidManifest.xml
```
`build.sh` 做的事：把 `picbox/dist` 拷进 `assets/www` → aapt2 compile/link → javac → d8 → zip → zipalign → apksigner（debug keystore）。

**改版本必做两处**：`AndroidManifest.xml` 的 `versionCode`/`versionName`，以及 `build.sh` 的参数。

### 发布（**必须按这个来**）
```bash
cd /root/workspace/site
export GIT_SSH_COMMAND="ssh -F $HOME/.lld-publish/ssh_config"
git fetch -q origin && git rebase -q origin/main      # ← 不许 git reset --hard！
rm -rf picbox && mkdir picbox && cp -a /root/workspace/picbox/dist/. picbox/
cp ../picbox-apk/图匣-X.Y.Z.apk downloads/picbox-X.Y.Z.apk
sed -i 's/旧版本/新版本/g' apps/picbox.html index.html   # APK 文件名必须同步
python3 scripts/stamp-sw.py
git add -A && git commit -m "..." && git push origin HEAD:main
# 等 ~50s 后验证
curl -s https://lld09025.github.io/picbox/sw.js | grep CACHE_VERSION
curl -sI https://lld09025.github.io/downloads/picbox-X.Y.Z.apk | head -1
```

### ⚠️ 发布纪律（另一个对话定的，已确认）
1. **禁止 `git reset --hard`** —— 冲掉过别人没推的改动，用 `fetch + rebase`
2. **不要删 `apps/caiji/`**（老链接还在用）
3. **APK 文件名必须和 `index.html` 的 `const APPS` 一致**，用户报过两次 404
4. **`README.md` / `HANDOFF.md` / `.github/` 归另一个对话**，别动
5. `index.html`、`sw.js`、`apps/`、`picbox/`、`downloads/` 是图匣这边的

---

## 四、踩过的坑（最重要的部分）

### 坑 1：MediaPipe 会清空输入 canvas
把 `HTMLCanvasElement` 喂给 `seg.segment()` 之后，**那个 canvas 的内容会被清空**，后续读像素全是透明/黑。
**铁律**：抠图/人脸一律用 `ImageBitmap` 作为输入和源图（`toSource()`），不要用 canvas 承载。

### 坑 2：WebView 相机拿不到 50MP
`getUserMedia` 最高 1080p/4K。要全像素只能：
- APK 里走「高清（系统相机）」→ `ACTION_IMAGE_CAPTURE` → 回传 base64
- 或原生 `NativeCamera.java`（Camera2 JPEG 最大尺寸）

### 坑 3：帧率会被自己的约束锁死
`MediaStreamConstraints` 里任何一档写了 `frameRate: 30`，只要那一档命中就会一直 30。
现在的顺序是「1080p@目标 → 720p@目标 → 4K@目标 → 任意」，HUD 显示 `渲染FPS / 源FPS`，`源` 就是系统真实给的。

### 坑 4：WebGL 上下文会耗尽
浏览器约 16 个上限。**每次进相机页必须释放**（`glRef.dispose()` + `stillPipeRef.dispose()`），否则进出十几次就全黑。
已经在 `ProCamera` 的 unmount cleanup 里处理，改动时别删。

### 坑 5：显示画布不能同时有 GL 和 2D 上下文
一个 canvas 调过 `getContext('2d')` 就再也拿不到 `webgl`。GL 管线自己建画布挂进 DOM，2D 只用于降级路径。

### 坑 6：风格分组写死会漏渲染
`ColorTool` 的 `['portrait','cinema','clean','mood']` 曾经漏掉新增的 `leica` 组，导致四个徕卡预设**根本没渲染**，用户说“预设没用”。加新组记得同步。

### 坑 7：动画只动 transform / opacity
改 `left/top/box-shadow/max-height` 每帧触发重排 → 卡。已统一到 transform/opacity + `will-change`。

---

## 五、已知问题（没修完的）

| # | 问题 | 严重度 | 位置 / 线索 |
| --- | --- | --- | --- |
| 1 | 原生相机 `NativeCamera.java` **从未在真机验证**（这个环境装不了 APK） | 高 | 只能编译通过；用户装过 0.1.23 但没反馈 |
| 2 | 真机帧率未知 | 高 | 需要用户导出诊断日志（`📄 诊断日志`） |
| 3 | 降级模式（无 WebGL）下：录像不带滤镜、拍照丢 HDR/自定义 LUT | 中 | `ProCamera` 的 `passthroughRef` 分支 |
| 4 | 构图提示要开「智能」才跑，开了会明显掉帧（每 1.6s 一次人脸识别） | 中 | `ProCamera` smartHint effect |
| 5 | 主体分离蒙版 3 秒才刷一次，移动的人会拖影 | 中 | `maskRef` 刷新间隔 |
| 6 | 原生相机只有 4 档徕卡，没接自定义 LUT | 低 | 要在 Java 端写一套 GPU 管线 |

---

## 六、下一步建议（优先级）

1. **拿真机诊断日志**：让用户用一版、导出 txt，看 `相机流`、`渲染帧率`、`卡顿长帧`
   - 若 `源` = 30 → WebView 天花板，转原生
   - 若 `源` = 60 但渲染低 → 降处理分辨率（`ProCamera` 里 capW 960 可降到 720）
2. **原生相机上真机验证**：重点看是否闪退、是否能出全像素、录像是否可用
3. 若用户坚持要 Blackmagic 级体验 → **重写原生相机全链路**（Camera2 + GLSurfaceView + MediaCodec），现有 `NativeCamera.java` 可作为起点
4. 修「已知问题」3–5

---

## 七、测试脚本在哪

`/root/workspace/.tooling/`（playwright 装在这，`node xxx.mjs` 直接跑）：
- `audit.mjs` — 9 个路由全扫 + 相机重开，收集报错
- `leak2.mjs` — 进出相机页 10 次查上下文泄漏
- `rec-audit.mjs` — 拍照/录像流程 + HUD + 录完预览
- `look2.mjs` — 预设切换是否真的改变输出（比对导出字节）
- `diag-test.mjs` — 诊断导出
- `cut-test.mjs` — 抠图页

**测试环境限制**：无 GPU（软件 GL）、无真实摄像头（fake device 只给 640×480@20 或 1280×720）、装不了 APK。
所以**帧率、画质、真机行为一律不能靠这里下结论**。

---

## 八、用户偏好（很重要）

- 说话直接，不绕弯子；**不要用“已经修好了”这种话，除非真跑通了**
- 他要的是**专业相机**：取景流畅、全像素、复杂光照能用、滤镜好看、预设可自定义
- 反感：卡顿、假验证、预设“看着没反应”
- 每次交付要给：APK 直链 + 这一版改了什么 + 需要他验证哪几点
- APK 放到 `/sdcard/Download/DSH-Go/` 并 `present`

---

## 九、一分钟自检清单（改完东西跑一遍）

```bash
cd /root/workspace/picbox && npx tsc --noEmit && npm run build
cd /root/workspace/picbox-apk && bash build.sh 0.1.xx      # 确认无编译错误
node /root/workspace/.tooling/audit.mjs                     # 全路由 0 报错？
node /root/workspace/.tooling/leak2.mjs                     # 10 次进出不掉
node scripts/e2e-idphoto.mjs                                # 8/8 PASS？
cd /root/workspace/site && SKIP_BIG=1 bash ../picbox/scripts/check-live.sh
```
