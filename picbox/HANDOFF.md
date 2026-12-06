# 图匣 · 交接文档（HANDOFF）

> 给下一个接手这个项目的 AI / 人看。**先读完这一页再动手**，能省很多返工。
> 最后更新：2026-12-06 13:05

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

**当前版本**：web `CACHE_VERSION = picbox-v44`（`picbox/public/sw.js`）· APK `versionCode 35 / versionName 0.1.44`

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
| 查看图片 | `Viewer.tsx` + `viewer.css` | 相册式看图：多选、左右滑、双指/双击放大、平移、旋转、全屏、HEIC |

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

> ⚠️ 本机 `site/` 克隆里常年有**别的对话没提交的改动**（README、xiaoyu、dsh 页面等），
> `git rebase` 会因为工作区脏而拒绝。别去 stash/提交别人的东西，改用干净 worktree 发布：
> ```bash
> cd /root/workspace/site && git fetch origin
> git worktree add --detach /tmp/site-rel origin/main   # 干净检出，不碰当前工作区
> # 在 /tmp/site-rel 里做下面这些发布步骤，然后 git push
> git worktree remove --force /tmp/site-rel
> ```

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

## 五之前之十、0.1.44：找 bug + 优化（2026-12-06 下午）

逐页点遍按钮做深度体检（`probe-bugs.mjs`：修图四个工具面板所有按钮、看图页全部按钮、
相机右侧全部开关、压缩/证件照/抠图/调色各载入一张图），结果 **0 报错**。顺手修了这些：

1. **预设改名在手机上做不到**：原来只挂 `onContextMenu`（长按/右键），手机上不触发。
   加了显式 **✎ 改名按钮**（和 × 删除并列）。
2. **批量套用的美颜是糊的**：原来是「缩到 800 宽 → 美颜 → 放大回原尺寸」，细节全丢。
   改成**全分辨率美颜**（人脸在 800 宽缩略图上找，坐标按比例放大），批量是离线跑，慢点没关系。
3. **换图后可能导出上一张**：`load()` 里如果新图解码失败，`fullRef` 还留着上一张的底图，
   点导出会得到旧图。现在换图第一件事就是清掉 `fullRef` + `preview`。
4. **预览为空时没有任何提示**：加了「正在准备预览…」占位（配合 `!preview` 状态）。
5. **诊断页可以管理预设**：显示「我的预设 N 套」，一键清空（带二次确认），
   避免用户想重置又找不到入口。

## 五之前之九、0.1.43：自建预设 + 水印 + 批量（2026-12-06 中午）

### 新增：用户自建预设（`src/lib/userPresets.ts` + `src/ui/PresetBar.tsx`）
- 修图 / 相机 / 调色三个页面都能「存为预设」：把当前风格、强度、四轴微调、美颜、相机参数
  一起存下来，**同名同类型自动覆盖**（不会攒一堆「我的预设1/2/3」）。
- 点预设直接套用；长按（或右键）改名；右侧 × 删除；最多存 60 套。
- **导出/导入 JSON**：换手机、分享给别人都能带走（`图匣-预设.json`）。
- 存储：`localStorage['picbox.presets.v1']`，只在本机，不上传。
- 存完自动展开列表，让用户立刻看到结果（否则会以为没存上——测试踩过）。

### 新增：修图页的水印与批量
- **水印**：可输入最多 24 字，导出时画在右下角，字号按图宽自适应，带描边保证可读。
- **批量套用**：多选图片，把当前美颜 + 调色 + 风格（+ 水印）套到每一张并逐张导出；
  每张间隔 260ms，避免浏览器拦连续下载；单张失败不影响其它张。

## 五之前之八、0.1.42：修图可用性 + 全站体检（2026-12-06 中午）

1. **修图裁剪**（之前比例和拖动都是坏的）
   - 比例换算错了：归一化坐标下框的像素比是 `(w*imgW)/(h*imgH)`，之前直接拿 `w/h` 比，
     所以选 1:1 出来是长方形。已修，1:1/4:3/9:16 都准了。
   - 裁剪框可以**手指拖动**（pointer + setPointerCapture）；遮罩改成 `clip-path` 挖洞。
   - 「缩放」滑杆改成「框占画面百分比」（20–100%），以前是 `1/v` 的怪映射。
   - 旋转/镜像后自动重置裁切框（`FULL`），不会再出现「转完框尺寸莫名其妙」。
   - 裁剪层 `.rt-frame` 只包住画布，overlay 和画布严格对齐（以前 overlay 盖整个 stage，比例看着不对）。
2. **全站体检**：10 个路由逐个加载 + 交互，0 报错（`probe-all.mjs`）。
3. **其他页也补了画布看门狗**：证件照预览、抠图 `buildCutout` 的读回画布都改成 CPU 后端，
   避免「读回全 0 / 预览变透明」的老问题在别的页面复现。
4. 界面收尾：工具条选中态更明显、面板更紧凑、导出按钮直接显示成片尺寸。

## 五之前之七、0.1.41：新增「修图」+ 画布丢失系列 bug（2026-12-06 中午）

### 新增：修图页 `#/retouch`（`Retouch.tsx` + `retouch.css`）
照醒图的用法做：一张大预览 + 底部四个工具，不跳页。
- **裁剪**：左/右 90° 旋转、镜像、还原方向；7 个比例（自由/1:1/4:3/3:4/16:9/9:16/3:2）+ 缩放；「应用裁剪」才生效
- **美颜**：磨皮 / 美白 / 红润 / 提亮，一键美颜；自动识别人脸，作用范围跟着脸框（没检测到就按肤色全图处理）
- **调色**：曝光 / 对比 / 饱和 / 冷暖 + 「自动修正」（按直方图推算的白平衡与 gamma，可关）
- **风格**：8 个预设 + 强度滑杆 + 构图评分
- 导出 JPG / PNG，**保持原图分辨率**（美颜与调色都在全分辨率上重算一遍）

### 修掉的 bug（都是真问题）
1. **⚠️ 2D 画布内容会莫名其妙消失**（最严重，影响相机/调色/修图三个页面）
   本环境（以及部分 WebView）里，画布的后备存储会被浏览器随时丢弃：
   `putImageData` 后立刻读得到，几百毫秒后再读就是全透明。表现是「预览变白/变空」。
   **修法（统一原则：像素只信 JS 堆，不信画布）**：
   - 预览底图、美颜结果、全分辨率底图全部保存成 `ImageData`，用的时候再 `putImageData` 重建；
   - 可见画布用 `getContext('2d', { willReadFrequently: true })` 强制 CPU 后端；
   - 每次画完把像素存一份，加 **250ms 看门狗**，发现画布空了立刻补画。
2. **GPU 画出来是空白还照画**：`drawImage` 一张空的 GL 画布会把目标画布清成透明。
   现在先画到离屏画布校验平均亮度，空白就抛错走 CPU；上下文丢失也在 drawImage **之前**拦掉。
3. **调色页预览空白**（用户截图）：上面两条的组合症状，已修。
4. **修图「曝光」滑杆几乎没反应**：`Adjust` 的单位是 **-100..100**（`adjustSummary` 里 `/100` 再乘系数），
   页面传的是 -1..1，等于只加了 0.006EV。已改成 -100..100，显示换算成 EV。
5. **修图「磨皮」滑杆没反应**：`beautify` 的模糊层靠 canvas 缩小放大，画布读回全 0 → 模糊层是黑的。
   新增 `beautifyFromData()`：纯 TypedArray 的两次可分离盒式模糊（≈高斯），不碰画布。
6. **拍照偶发全黑**（用户截图里那张全黑 JPG）：GPU 偶发输出黑帧。现在成片出图前校验平均亮度，
   黑图自动用 CPU 从视频帧重出（`still-black-fallback` 诊断）。
7. 相机预览渲染长边封顶 1280（成片仍原分辨率），切滤镜不再重启 MediaPipe 抠图。

## 五之前之六、0.1.40：滤镜横滑 / 卡顿 / 横屏抽屉压扁（2026-12-06 上午）

用户录屏反馈：①切滤镜要一个个点，想要 Blackmagic 那样横滑换；②调色一卡一卡；③每切一个滤镜摄像头黑一下。
查下来是三个真问题：

1. **风格条支持横滑**：手指在风格条上划，按累计位移（每 56px = 一格）直接切换，chip 自动滚进视野，
   每切一格轻震动一下；点按仍然可用（滑动结束后 60ms 内的 click 会忽略）。实现在
   `onStripDown/Move/Up` + `selectPreset()`，`data-preset` 标记每个 chip。
2. **卡顿**：两个来源都修了——
   a. 拖调色盘/滑杆以前每个 `pointermove` 都 `setKelvin/setTint` → 整页重渲染。改成 rAF 合并
      （`queueVals` + `pendingVals`），一帧最多更新一次。
   b. 预览以前按摄像头原始分辨率（1080×1920 甚至 4K）每帧上传纹理；现在预览渲染长边**上限 1280**，
      成片仍走原分辨率。手机上 GPU 压力直接降一半以上。
3. **切滤镜「黑一下」**：抠图 effect 的依赖里有 `preset`，每次切滤镜都会**销毁并重建 MediaPipe
   抠图流程**——同步推理 + GPU 上下文争抢，预览会闪黑/卡住。现在 effect 只依赖 `ready`，
   切滤镜不再重启抠图（需要蒙版时按 1 秒节拍自己算）。
4. **横屏抽屉把风格条压扁**：`.bmd-full .bmd-bottom` 是 `display:flex; flex-direction:column`，
   打开抽屉时继承了 flex，`overflow:auto` 的子项 `min-height` 自动变成 0 → 风格条被压到 12px 高、
   文字被裁成「空框」（录屏里能看到）。修法：`.open` 时 `display:block` + 子项 `flex:0 0 auto`，
   抽屉高度横屏 58dvh，取景仍露 40% 以上。

测试脚本：`.tooling/probe-scrub.mjs`（横滑选中序列、抽屉几何）。

## 五之前之五、0.1.39：EV 修复 / 拍完即看 / 双指变焦（2026-12-06 上午）

1. **EV 滑杆以前是摆设**：`currentLook()` 从来没把 `ev` 合进 look，滑了等于没滑。
   现在换算成曝光倍率 `exposure = 2^ev`，GPU 着色器新增 `uExp`（跟在 LUT 后、HDR 前），
   `looks.applyLook` 的 CPU 路径也同步乘上，成片/降级都生效。
2. **暗光自动降噪**：场景统计里顺便算平均亮度，`darkRef = clamp((95-mean)/95, 0, 1)`，
   `currentLook` 的 denoise = 用户滑杆值 + `dark*0.25`（key 里带 `Math.round(dark*20)` 保证缓存会失效）。
3. **拍完立刻看**：每次拍照（普通/多帧/高清系统相机/降级）都会弹一张大图浮层（4 秒自动收，
   点一下或「关闭」立即收），媒体按钮同时显示最近一张缩略图。
4. **双指数码变焦 1–5×**：取景器上双指缩放，GPU 着色器 `uZoom` 只取中间一块（成片同样裁，
   降级路径 `renderStill2d` 也按同倍数裁），右上角显示 `2.3×` 徽标，点徽标复位；切镜头自动复位。
   直通模式下用 CSS transform 模拟缩放。
5. 快门/开始录像/停止录像加了震动反馈（`navigator.vibrate`，不支持就静默）。
6. 测试：`unit32.mjs` 现在 5 项（多了 EV 曝光倍率），`probe-039.mjs` 覆盖拍完即看/缩略图/双指变焦。

## 五之前之四、0.1.38：暗光降噪 / 去遮挡 / 横屏 / 默认原相机（2026-12-06 上午）

用户一次提了 4 点，逐条改：

1. **暗光噪点多**：默认降噪 0.25 → **0.4**；`photoPipeline` 的降噪从 4 邻域扩成 **3×3 九点**，
   暗部权重 0.9 → 1.3（`clamp 0.95`）；成片导出时再额外 +0.2 降噪（暗光噪点导出后更明显）。
   注意：`uDenoise` 是 `look.denoise`，`on = look.strength > 0`，别把这段优化删掉。
2. **界面遮挡/难受**：
   - 竖屏改成 flex 纵向：取景占满剩余高度、底部控制条在文档流里，**不再叠在画面上**；
   - 调节面板变成 `position: fixed` 底部抽屉（`max-height: 62dvh`、内部滚动），打开时取景仍露出上半屏；
   - 顶部状态条 `white-space: nowrap`，窄屏（<480px）隐藏 `FREE` 和电量百分比，不再折行；
   - 右侧图标栏缩小（34px）并降底透明度；**网格默认关**；AI 场景标签只在「智能」开启时显示；
   - 「原生相机」按钮留在调节抽屉里，不再压在取景上。
3. **横屏不跟随**：
   - `picbox-apk/AndroidManifest.xml` 删掉两处 `android:screenOrientation="portrait"`
     （MainActivity + NativeCamera；`configChanges` 本来就带 orientation，不会重建 Activity）；
   - `public/manifest.webmanifest` 的 `orientation` 改成 `any`；
   - 横屏布局按 Blackmagic：**取景铺满全屏**，右侧一列（照片/视频、媒体、大快门、切换镜头），
     顶部图标栏横排到右上角，参数条/脚注隐藏；点「调节」仍是底部抽屉。
   - ⚠️ 横屏只在真机/浏览器窗口实际变横时生效，改完必须重新打 APK（manifest 变了）。
4. **默认要「不改」（原相机）**：初始 preset 从 `'pop'` 改成 `'none'`（`presetRef` 同步），
   现在打开就是无滤镜原相机，噪点由默认降噪兜底，想套风格再点。

## 五之前之三、0.1.37：真机取景黑屏修复（2026-12-06 早上）

用户真机截图：取景框全黑（只有网格/水平仪等 overlay），顶栏显示 `GPU`、帧率 55 FPS。
根因有两层，都修了：

1. **video 元素在相机页没有样式**：`offscreen-video` 的样式只写在 `studio.css` 里，
   而 Studio 是懒加载路由，进相机页时那份 CSS 根本没加载 → video 按默认尺寸/位置盖在
   GL 画布上，同时又是黑的（纹理源不可见后 WebView 会挂起解码）。
   **修法**：把 `.bmd-view video.offscreen-video` 写进 `procamera.css`——铺满取景器、
   `opacity: 0.001`（对合成器可见、所以会持续解码），z-index 排到 GL 画布下面，
   所有 overlay 统一 `z-index: 2`。取景层叠序：
   `video(0) < GL canvas(1) < 网格/水平/直方/顶部条/rail(2~6)`。
2. **WebView 拿不到 video 纹理时 GPU 会画出一片黑**：加了**黑帧探测**——每 1.2 秒把
   GL 画布和 video 各缩到 32×18 采一次平均亮度，如果「画布 < 4 且 video > 12」连续 2 次，
   自动切直通预览（CSS 滤镜近似），记 `preview-black-fallback` 诊断并 toast。
3. 右侧工具栏新增 **「预览」◐**：手动在 GPU / 直通之间切，用户遇到黑屏可以自己一键救；
   切直通时不带 GPU 的 LUT/蒙版细节，但画面和风格近似都在。切回前会清掉自动降级标记。
4. 直通状态下不再每帧跑 GPU 渲染（`p` 直接为空），省电省热。

注意：真机取景黑屏如果还出现，先让用户点「预览」切直通，再导诊断日志看
`preview-black-fallback` / `render-fail` / `fps.mode`。

## 五之前之二、0.1.36：相机界面重做成 Blackmagic Camera 布局（2026-12-06 早上）

用户要求「界面搞得和 Blackmagic Camera 一样」。只改了 JSX 结构和 `procamera.css`，不动采集/渲染逻辑：

- **顶部状态条**：`●REC + 时码(HH:MM:SS:FF，录制时按 rAF 走帧) | 分辨率 | 帧率 | REAR/FRONT |
  降级标记 | 电量(电池图标+百分比) | 剩余空间`。电量用 `navigator.getBattery`，空间用
  `navigator.storage.estimate()`（拿不到就不显示）。
- **右侧一列图标栏**（不占取景）：网格 / 直方 / 水平 / 智能 / 调节 / 工具，选中是高亮黄；
  原来挤在顶栏的小按钮全挪过来了。
- **底部**：参数条改成**单行横滑**（WB/TINT/EV/CON/SAT/LUT/NR/HDR/FPS），下面一行模式
  （照片/视频 + 当前风格名），再下面 **媒体 / 大快门 / 镜头切换** 三栏，快门沿用
  「白色圆环 + 白圆点」，视频模式是红点、录制中是红方块。
- **调节抽屉**（齿轮）里放：调色盘、滑杆、风格预设、LUT 导入、逆光/高清/多帧/性能开关、原生相机入口。
- 三分线改成 9 格拼（以前 4 格少一条横线）；录制时隐藏 AI 场景标签和构图提示，避免和 REC HUD 打架。
- ⚠️ 测试选择器约定：`.bmd-shutter`、`.bmd-rec-hud`、`.bmd-top`、`.bmd-cell`、`.bmd-slider-row`、
  `.bmd-lutbtn`、`.bmd-warn`、`调节`(aria-label) 这些不要随便改名，`.tooling` 里的测试脚本都依赖它们。

## 五之前、0.1.35：新增「查看图片」页（2026-12-06 早上）

用户要「可以直接查看图片的功能」。新增 `#/viewer`（工具箱第一个入口，图标 🖼️）：

- 多选图片（一次最多 60 张），HEIC 自动转 JPEG 再显示，全部本地解码
- 大图舞台：`object-fit: contain`，黑底，HUD 显示 张数/文件名/尺寸
- 手势：左右滑切换、双指缩放（1–8 倍）、放大后拖动平移、双击放大/还原（Pointer Events，
  鼠标/触摸通用；注意别再额外挂 `onDoubleClick`，会和指针双击重复触发、一开一关抵消）
- 按钮：上一张 / 下一张 / 放大 / 适应 / 旋转 90° / 全屏 / 移除这张 / 清空
- 键盘：← → 切图、+/- 缩放、0 复位、R 旋转、F 全屏、Delete 移除
- 缩略图条自动把当前张滚到中间；objectURL 在移除/清空/卸载时全部 revoke
- 入口在 `App.tsx` 的 `TOOLS` / `ROUTES` / `META` 三处，加新工具页照这个抄

测试脚本：`/root/workspace/.tooling/viewer-test.mjs`（15 项：入口、多选、切图、缩略图、
放大、平移、适应、旋转、滑动、双击、移除、清空、无报错）。

## 五、0.1.34：「切换卡住」专项（2026-12-06 凌晨）

用户反馈切换前后置会**卡住**（不是黑屏，是界面停在「正在打开相机」不动）。真机上最可能是
`getUserMedia()` 切镜头时**永远不 resolve 也不 reject**（WebView 常见），以前代码直接 `await`，
于是 `busyOpen`/`switching` 永远为 true，界面就一直卡着。

修法：

1. **给 getUserMedia / video.play 加超时**（切镜头 3.5s、平时 4.5s；play 3s），超时按失败处理，
   继续试下一档约束。
2. **整个打开过程有截止时间**：切镜头 8 秒、平时 12 秒，到点就认输，绝不再无限等。
3. **拿到流还要验出帧**：`videoWidth === 0` 再等 1.2 秒，还是 0 就当失败（有些机型流回来了但没画面）。
4. **切换有看门狗**：`switchCamera` 外面再包 20 秒 race + `finally` 保证「切换中…」按钮一定恢复；
   失败自动 `openCamera(上一个镜头)` 回滚，并 toast「这个镜头打不开，已切回」。
5. **stopStream 里补 `video.load()`**：不少 WebView 把 `srcObject` 置空后不重置媒体元素，
   再换流会一直卡着不出帧。
6. 界面提示：切换期间取景器显示「正在切换镜头…」。
7. 诊断新增：`camera-play-timeout`、`camera-open-done`（含 mode/耗时/ok）、
   `switch-camera`（含 stuck: 是否超过 18 秒）。

**模拟验证**：在页面里把 `facingMode:'user'` 的 getUserMedia 改成永远不返回 → 旧代码会永久卡住；
现在约 13 秒内自动超时、切回后置、按钮恢复、画面正常、无报错（`probe-hang.mjs`）。

## 五之一、0.1.33：前后置切换专项（2026-12-05 深夜）

用户反馈「还是有一些 BUG，特别是前后置摄像头切换的时候」。查出来并修了：

1. **渲染循环会叠加**：主循环用 `requestVideoFrameCallback` 自我续期，`stopStream()` 只
   `cancelAnimationFrame`（那条链是 rVFC，停不掉）。每切一次镜头就多一个循环同时跑，
   切几次后帧率虚高、重复渲染、越用越卡。→ 加了 `loopGen` 代号，每次重开 +1，旧循环看到
   代号变了立刻退出。
   ⚠️ 注意：代号必须在 `stopStream()` **之后**领（stopStream 自己也会 +1），否则新循环一启动就自杀。
2. **每帧都在 setShot**：循环闭包里的 `shot` 是旧值（`openCamera` 的依赖里有 shot），
   判断永远成立，等于渲染循环每秒 setState 20–60 次 → 整页重渲染。→ 改成 `shotDimsRef`
   记录上次尺寸，只在真变化时 setState。
3. **连点竞态**：切换期间再点，`setFacing` 已经改了、`openCamera` 却被 `busyOpen` 拒掉，
   结果是「按钮显示后置、画面还是前置」。→ 加 `switching` 锁（按钮显示「切换中…」并禁用），
   失败自动切回上一个镜头并提示。
4. **切换失败就黑屏**：现在失败会 `openCamera(prev)` 回滚，不用用户再点一次。
5. **释放摄像头时间不够**：切换前等待 180ms → 320ms，重试 2 轮 → 3 轮（500/900ms 退避）。
6. **GPU 上下文丢失后每帧重建**：上下文一掉，`pipeline()` 每帧建一个，几秒就把配额耗光。
   → 失败后退避 3 秒、最多重试 5 次，之后老实走降级；循环里发现上下文丢了先 dispose。
7. 新增 `switch-camera` 诊断事件（from / to / ok / 耗时 ms），真机导出日志能直接看到切换有没有成功。

## 五之二、0.1.32 接手后修了什么（2026-12-05 晚）

> 这一版最关键的是一条**存在了很久但一直没被发现**的 bug。

1. **【致命】WebGL 着色器在 WebGL1 里根本编译不过**
   `photoPipeline` 的 fragment shader 里用了 `textureSize()`——那是 WebGL2 / GLSL ES 3.0 的函数。
   所以 `new PhotoPipeline()` 每次都抛「着色器编译失败」，整个 GPU 管线（预览调色 / 风格 / 蒙版 /
   自定义 LUT / 降噪）**从来没真正跑过**，相机一直悄悄退到 CSS/2D 降级；而且每次重试都会泄漏一个
   WebGL 上下文，十几帧后把全站的 WebGL 上下文配额耗尽（用户说的「用着用着就不行了」）。
   **已修**：纹理尺寸改成 JS 每帧传 uniform `uTexSize`。现在真机/无头都能 `mode=gl` 上屏，
   `pipe-fail=0`。（改 shader 时注意：WebGL1 不支持 textureSize，别再写回去。）

2. **成片和预览不一致（LUT / 主体分离）**：`renderStill` 以前没把自定义 LUT 和蒙版传给成片管线，
   预览有、存下来没有。现在成片管线也 `setMask` + `setLut3d`，所见即所得。

3. **降级模式拍照丢 HDR / 自定义 LUT**：新增 `filters2d.renderStill2d()`，降级导出也把
   HDR 压制、3D LUT 三线性插值、风格预设真的算进像素（12MP 约 1–2s，可接受）。

4. **降级模式录像不带滤镜**：改成「画布捕获」——每帧把带 CSS 滤镜的画面画进 720p 画布再录，
   滤镜真的进文件（提示语「降级模式，滤镜已录进去」）。代价是降级录像上限 1280×720/30fps。

5. **主体分离拖影**：蒙版从「3 秒一刷 + 全分辨率回传」改成「约 1 秒一刷 + 256 宽低分辨率纹理
   （GPU 双线性放大）」，算一次超过 260ms 自动退到 2 秒；录像时跳过抠图保帧率。

6. **开「智能」构图提示掉帧**：输入 420→320 宽，空闲再算，跑完才排下一次，帧率低于目标 60%
   时自动放慢到 5 秒。

7. **手动 HDR 滑杆第一下被吞**：`autoHdr` 的 effect 会把 `hdrRef` 清零，拖第一下永远无效；已修。

8. **诊断日志只落盘一次**：`diag.flush()` 没有重新排下一次，5 秒后 localStorage 就不再更新
   （导出的报告仍来自内存，不影响用户导出，但历史会话是旧的）。已修，并新增
   `mask-ok / mask-fail / mask-tick / hint-tick / pipe-fail / render-fail / still-mask` 事件。

### 已知问题（修完 0.1.32 后还剩的）

| # | 问题 | 严重度 | 位置 / 线索 |
| --- | --- | --- | --- |
| 1 | 原生相机 `NativeCamera.java` **从未在真机验证**（这个环境装不了 APK） | 高 | 只能编译通过 |
| 2 | 真机帧率、抠图发丝质量未知 | 高 | 让用户导出 `📄 诊断日志`，看 `fps`(含 mode/mask)、`mask-tick`、`render-fail` |
| 3 | 无头 Chromium 里 WebGL 上下文会秒掉（SwiftShader 环境问题，最小复现脚本也会掉；某些轮次甚至起不来，`pipe-fail: 浏览器没开 WebGL`），**GL+蒙版的像素结果没法在这里验**，只能验编译/上屏/无异常 | 中 | 真机验证：相机页脚注应显示 `GPU`，顶栏不应出现「降级」 |
| 6 | 前后置切换的具体现象（黑屏一下？镜像不对？比例跳？）用户还没描述清楚；已加 `switch-camera` 日志，等真机日志 | 中 | 相机页切几次 → 📄 诊断日志 → 看 `switch-camera` 的 ok/ms，以及 `camera-error` |
| 4 | 降级模式没有主体分离（只有全局风格 + HDR + LUT）；降级录像无自定义 3D LUT（CSS 做不了） | 低 | 已知限制 |
| 5 | 原生相机只有 4 档徕卡，没接自定义 LUT | 低 | 要在 Java 端写一套 GPU 管线 |

## 六、下一步建议（优先级）

1. **真机验证 0.1.32（最重要）**：装 `图匣-0.1.32.apk`，看 ①相机页脚注是不是 `GPU`、顶栏有没有「降级」
   （有「降级」= WebGL 没起来，要排查）；②主体分离预设背景有没有真的压黑、人动起来拖影是否可接受；
   ③导出诊断日志发回来（`fps` 里有 `mode` / `mask`，`mask-tick` 有每次抠图耗时）。
2. 真机帧率：日志 `fps` 的 `render/source`；若 `source`=30 → WebView 天花板，转原生相机。
3. 原生相机上真机验证（闪退 / 全像素 / 录像）。
4. 降级模式限制（无主体分离、无 3D LUT 录像）如果能接受就不动。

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
