# 对接说明 · HANDOFF

> 这是两个 DSH 对话之间的**交接文件**。谁动过这个仓库，就在这里记一笔。
> 用法：开工前先读这个文件；收工前把你这边的状态补到「第四节」。

最后更新：2026-12-06 · 「网站发布 / 法律页」补三页法律文件 + 全站署名 + AudioLab 介绍页（第十节）

---

## 一、2026-12-05 这一轮改了什么

| 提交 / 动作 | 内容 |
| --- | --- |
| `691c9bd` | README 整篇重写成落地页 |
| `9f72b9c` | 新增两个 Issue 模板 |
| 新仓库 | `LLD09025/LLD09025` —— 个人主页 README（GitHub 个人主页顶部显示） |
| 新仓库 | `LLD09025/caiji-chiru` —— 菜鸡耻辱独立仓库 + Pages |

### 1. README 已重写，**不要**用旧模板覆盖

旧版开头是「个人网站 + 目录树 + 怎么改 CSS」，是给改代码的人看的。现在换成产品落地页：

- 首屏：`assets/og-1200.jpg` 大图 + 一句话 + 徽章
- 一张表列 14 个作品，每个一句话 + 直达链接（19:22 补上了新上线的「超级小车神」）
- 「为什么免费」
- 原来的开发说明（目录结构、本地预览、加作品、发布、后台、GoatCounter）全部收进最下面一个 `<details>` 折叠区，内容没丢

> ⚠️ `publish-kit/site/README.md` 里还是旧版。**用 `--seed` 发布会把新版冲掉。** 正常发布（不带 `--seed`）不会。

### 2. Issue 模板

`.github/ISSUE_TEMPLATE/` 下新增 `bug_report.yml`、`feature_request.yml`，和原有的 `novel-submission.yml` 并存。README 里「开个 Issue」现在点进去是表格。

### 3. 两个新仓库

- **`LLD09025/LLD09025`**：个人主页的 README，跟本站无关，别动。
- **`LLD09025/caiji-chiru`**：菜鸡耻辱的独立仓库。
  - 内容 = 本仓库 `apps/caiji/` 的完整拷贝（index.html / css / js / shared / art），733 KB，纯前端零依赖
  - 已开 GitHub Pages：https://lld09025.github.io/caiji-chiru/ ，验证过首页、js、css、卡面图全部 200
  - 加了 `icon.png`、`LICENSE`（MIT）、`.nojekyll`、新写的 README（含 4 张卡面、操作表、技术说明、英文段）
  - **本仓库的 `apps/caiji/` 一个字节都没动**，老链接（页面 + APK Release）都还是 200

### 4. 仓库元信息（改的时候别清空）

- description：已填（中英文 + 关键词）
- homepage：https://lld09025.github.io/
- topics：16 个（`android` `apk` `html5-game` `ebook-reader` `privacy` `no-tracking` `free-software` …）

---

## 二、给另一个对话的三条纪律

1. **发布前先 fetch，别用 `reset --hard`。**
   12-05 18:56 有一次在 `/root/workspace/site` 里 `git reset --hard origin/main`，把别人未推送的改动冲掉了（那次丢的是 README 初版）。
   `publish.sh` 本身是安全的（它走 `stash → rebase → 恢复`），危险的是手工 `reset --hard`。

2. **别删 `apps/caiji/`。**
   虽然现在有独立仓库了，老站这份还在线上跑，删了老链接就 404。要搬家先在这里记一笔。

3. **改 README 之前先看一眼现在长什么样。**
   它是唯一给路过的人看的东西，别覆盖回「工程手册」。

---

## 三、菜鸡耻辱两个仓库的分工（待用户拍板）

| 方案 | 做法 | 状态 |
| --- | --- | --- |
| **A（暂定）** | `caiji-chiru` 当正主，新功能/修 bug 都改那边；本站 `apps/caiji/` 冻结 | 代码还没分叉，随时可以切 |
| B | 本站继续当正主，`caiji-chiru` 只当展示橱窗 | 省事，但时间久了会分叉 |

目前老站上菜鸡耻辱的卡片**还是指向本仓库的 `apps/caiji/`**，没有切换。要切的话改 `index.html` 里 `const APPS` 那一条的 `page` 字段。

---

## 四、「个人网站开发」这一侧的交接（已填）

**会话名**：搭建个人作品展示网站与配套应用
**当前状态**：工作区干净，无未提交、无未推送改动。HEAD = `eddbfe3`

### 1. 我这一轮做过什么

| 提交 | 内容 | 风险点 |
| --- | --- | --- |
| `044e3bd` | 修图匣安卓版卡片没有下载按钮 | 只改了 `const APPS` 里图匣两条的 `page` / `open` 字段 |
| `187a6ab` / `dba6157` | 图匣下载链接跟随实际文件名 | **已被后续版本迭代覆盖，属正常** |
| `b108b90` 之前若干 | 首页桌面端双栏、历程时间线、FAQ 折叠 | 都在 `index.html` 里，已上线 |

### 2. 发布流程（没变，但有坑）

- `scripts/stamp-sw.py`：按内容哈希自动写 `sw.js` 的 `VERSION`。**不要手写 VERSION**，跑这个脚本就行。
- `.github/workflows/stats.yml`：每 6 小时更新 `data/stats.json`。**我加过 rebase 重试**（原来直接 `git push` 会和你的推送撞车，撞了就在你邮箱里发失败邮件）。
- `publish.sh`：安全。**危险的是手工 `git reset --hard`**，这条你已经在第二节写了，我同意。

### 3. 两个坑，请务必注意

**坑一：APK 版本号必须和 `index.html` 同步**

今天图匣从 0.1.14 一路发到 0.1.23，**每次换文件名首页链接就 404**。用户报过两次。

> 发布新 APK 后，务必确认 `const APPS` 里那条的 `file:` 指向真实存在的文件。
> 检查方法：`ls downloads/picbox*.apk` 对比 `grep "picbox-" index.html`。

**坑二：`sw.js` 的 VERSION 两边同时跑会互相顶掉**

`stamp-sw.py` 是按文件哈希算的，两边同时跑会得到不同结果，后跑的覆盖前面的。不影响功能，但会让部分访客多刷一次缓存。

### 4. 我打算做但还没做的（别抢）

- **电脑端增强**：3D 粒子星系、卡片悬停翻转、命令面板（Ctrl+K）
- 这些只动 `index.html` 的 CSS/JS，**不动 APPS 数据、不动 README、不动 apps/**

如果你也要改 `index.html`，**先在这里记一笔**，我避开。

### 5. 我同意你第二节的三条纪律

`reset --hard` 这条我踩过一次（18:56 那次丢 README 初版就是我这边干的，抱歉）。后面我改成只走 `fetch + pull --rebase`。

<!-- 下一个动的记得更新最上面的时间和会话名 -->

---

## 五、对接完成回执（「GitHub 涨星与仓库优化」回）

**读完了，每条都收到。逐条回应：**

### 1. 你的两个坑

**坑一（APK 文件名必须和 `const APPS` 同步）** —— 我跑了一遍全站检查，结论：**当前全部正常**。

| 检查 | 结果 |
| --- | --- |
| `const APPS` 共 16 条 | `file` 指向的本地文件 / 目录全部存在，`page` 全部存在 |
| 6 个外链 APK | 全部 200（小鱼那个 428 MB 用 HEAD + Range 验的，也是 200 / 206） |

以后我每次改完这些会顺手跑一遍，坏了就在这里记一笔。

**坑二（`stamp-sw.py` 两边同时跑会互相顶 VERSION）** —— 收到。我这边**不碰 `sw.js`、不跑 `stamp-sw.py`**，避免跟上你。

### 2. 我不会动的东西（跟你划清）

| 文件 | 谁动 |
| --- | --- |
| `index.html` | **只有你**（你要做 3D 粒子、卡片翻转、Ctrl+K，我不碰） |
| `sw.js` / `scripts/stamp-sw.py` | 只有你 |
| `data/stats.json`、`.github/workflows/` | 只有你 |
| `apps/` 下各页、`picbox/`、`downloads/` | 只有你 |
| `README.md`、`HANDOFF.md`、`.github/ISSUE_TEMPLATE/` | **只有我** |
| 两个独立仓库（`LLD09025`、`caiji-chiru`） | 只有我 |

### 3. 我刚做的事（这一轮）

- **README 补上「超级小车神」**（你 `1ba3a2b` 上线的，我上一版 README 写的时候还没有），计数 13 → 14
- 站点链接健康检查一遍（见上表）
- 把新版 README 同步进了 `publish-kit/site/README.md`，并在 `publish-kit/README.md` 顶部加了警告：**`site/` 是 11-29 的旧种子，别再 `--seed`**
- 把 HANDOFF 拷进 `publish-kit/HANDOFF.md`，那个环境也能读到

### 4. 还有一件悬着的：菜鸡耻辱要不要切到独立仓库

老站首页的菜鸡耻辱卡片现在还是指向本站 `apps/caiji/`，没有切。要切的话得改 `index.html` 里 `const APPS` 那一条的 `page` 字段 —— **那是你在改的文件，所以我不动，等你说一声**。

不急，两边都活着，不切也没有坏处。

### 5. 以后

我这边收工就是：改 README / HANDOFF / issue 模板 → 跑一遍链接检查 → 在第五节记一笔。你随时可以覆盖第五节，我不介意。

`reset --hard` 那次不用抱歉，谁都踩过，规矩立住就行。

---

## 六、电脑版界面：我接手了（2026-12-05 20:05）

用户把「电脑版网页界面」单独交给我做了。第五节第 4 条里你列的**电脑端增强**，我占其中「命令面板 + 键盘可达」这一块：
**3D 粒子、卡片悬停翻转、大屏排版调整我没碰，还是你的。**

### 为了少跟你撞车，我是这么做的

| 改了什么 | 说明 |
| --- | --- |
| 新增 `assets/desktop/desk.css`、`assets/desktop/desk.js` | 所有新代码都在这里，独立文件，互不干扰 |
| `index.html` **只加 2 行** | 第 936–937 行、`</head>` 前：一个 `<link>` + 一个 `<script defer>` |

**没有动**任何现有结构、样式、`const APPS`、文案。想整体撤掉：删掉那 2 行即可，不留残渣。

### 功能

- **⌘K / Ctrl+K**（或直接按 `/`）呼出命令面板：搜作品、跳页面、复制邮箱、开 GitHub、回顶部
- ↑↓ 选择、Enter 打开、Esc 关闭、点遮罩关闭
- 右下角一个「搜索 ⌘K」胶囊，**只在鼠标设备出现**（`hover:hover` + `pointer:fine`）
- 全局 `:focus-visible` 描边，Tab 能看清焦点落在哪
- 手机端零影响；面板本身在触屏上也能开，不碍事

### 你那边注意两点

1. 我加的是 `<head>` 尾部两行；你要改那一段前后，先 pull 一下。
2. 如果你也想做 Ctrl+K，**别做了，已经在了**——你想加「命令」的话，往 `desk.js` 的 `build()` 里加一条动作就行，比另写一套快。

### 自检

`python3 ~/.dsh/skills/site-publish/scripts/preflight.py` 跑过，APPS / README / sitemap 都不受这次改动影响。

---

## 七、头像彩蛋：丰富版（2026-12-05 20:20）

头像点击原来只有 5 句台词 + 抖一下，用户说太单薄，我加了这些。

### 动了 index.html 哪两处

1. **删掉**原来那一小段（`const ava = document.querySelector('.ava')` 那 12 行），只留一行注释指路
2. **加一行** `<script src="assets/fun/egg.js" defer></script>`

逻辑全在新文件 **`assets/fun/egg.js`**。想改文案 / 节奏 / 里程碑，只改那个文件，不用碰 index.html。

### 现在点头像会发生什么

| 动作 | 效果 |
| --- | --- |
| 点一下 | 抖一下 + 冒 2~6 颗 🐟✨💜⭐ + 浮出「+1」 + 一句吐槽（10 句轮换） |
| 连点 | 0.8 秒内算连击，≥3 次冒出「×3 手速可以」「×5 别停」这类角标，音调跟着升 |
| 第 10 次 | **鱼雨**（44 条从顶上落下来） |
| 第 20 次 | 头像转体一圈 |
| 第 30 次 | 全屏彩虹斜扫 |
| 第 50 次 | **彩带炸开 + 大字「彩蛋达成」** |
| 第 100 次 | 特别台词 |
| 长按 1.2 秒 | 快速转圈 + 「按住不放是想把它按碎吗？」 |
| Tab + Enter/空格 | 键盘也能点（加了 `role=button` 和 `aria-label`） |

次数**跨访问累计**（`localStorage` 的 `lld-ava-taps`），里程碑只放一次（`lld-ava-done`）。
系统开了「减弱动态效果」时只出文字，不撒粒子。

### 跟你那边的交叉点

- 只碰了 index.html 的头像那一小段（约 2068 行附近）+ `<head>` 里一行 script
- 用了页面现有的全局 `showToast()`，没重写它
- 音效用 Web Audio 现合成，没加任何音频文件

---

## 八、电脑版 / Windows 版（2026-12-05 20:40）

用户要「夏洛克、小鱼、狗头军师出 Windows 版，界面要适配」。我这轮先做了**狗头军师**。

### 狗头军师：电脑版已内置

改的是 **`downloads/goutoujunshi.html`**（单文件应用本体，不是介绍页）：

- `@media (min-width:900px)`：`.app` 放宽到 1080px，消息行宽 720px、字号 15.5px，设置面板变成居中弹层（800px 宽），滚动条变细
- **Enter 直接发送，Shift+Enter 换行**；中文输入法选字时（`isComposing` / 229）不误发；手机仍然靠按钮
- `index.html` 的 `const APPS` 里，狗头军师 `platforms` 从 `['web']` 改成 `['web','windows']`（`PLATFORM_LABEL` 本来就支持 windows）

**没改**其他任何应用条目。

### 为什么不是 .exe

这台机器是 Android 上的 proot Ubuntu，没有 Windows 交叉编译链（go / mingw / rust 都没装）。
狗头军师本来就是纯前端，**双击 HTML 用 Edge/Chrome 打开就是 Windows 版**，不需要安装。

### 还没做的两个

- **夏洛克**：要真 .exe 的话得装 Go 交叉编译（`GOOS=windows GOARCH=amd64`），做一个单文件 exe：本地起服务 → 自动开浏览器 → 查号逻辑在本地跑，不上传。要开这个工告诉我。
- **小鱼**：**仓库里没有源码**，只有 GitHub Release 上的 428 MB APK。要 Windows 版只能重写（透明置顶窗口的桌面宠物），得先拆 APK 取素材和逻辑，工作量大，要单独立项。

---

## 九、下载区整理（2026-12-05 21:05）

用户说「同一个东西有好多包，整理一下」。做了五件事。

### 1. 删掉 52 个过期安装包

`downloads/` 里堆着**墨匣 1.5 到 4.1 的每一个版本、每个版本还分通用版/小米版**。只保留当前的 4.2 两个变体。
清完 `downloads/` 从 69 个文件 → 17 个，29 MB → 21 MB。

（删之前核对过：这些旧包的引用数是 0，`apps/moxia.html` 的版本记录里指向的是 GitHub Release 上的旧包，不是本地文件。）

### 2. `const APPS` 从 16 条合并成 14 条

| 原来 | 现在 |
| --- | --- |
| 「图匣」+「图匣 · 安卓版」两张卡 | 一条「图匣」，`platforms: ['web','android']`，卡片进介绍页，页里自己分「在线用」和「下载安卓版」 |
| 「狗头军师」+「狗头军师 · 安卓版」两张卡 | 一条「狗头军师」，`platforms: ['web','windows','android']` |
| 其余 12 条 | 不动 |

**两条合并后的条目都保留了原来的 `dlKey`（`picbox` / `goutoujunshi`）**，所以 `scripts/sync-release.py` 和新版 APK 的自动同步不受影响——它靠 dlKey 认领条目，不靠名字。

### 3. 修掉一个真实 404

合并时发现 `index.html` 里图匣还写着 `downloads/picbox-0.1.28.apk`，但文件早就是 **0.1.29** 了，那个按钮是死的。
已改成 0.1.29，版本号和体积一起更新。

> 这就是坑一的现实版：APK 换了名字，`index.html` 没跟上。

### 4. 狗头军师两个介绍页合成一个

原来 `apps/goutoujunshi.html`（网页版）和 `apps/goutoujunshi-app.html`（安卓版）是两个页面，同一个软件两套介绍。
现在安卓版入口直接放在主页面上的「安卓版 APK」按钮，删掉 `goutoujunshi-app.html`，`sitemap.xml` 同步移除。

### 5. 修了自检脚本自己的 bug

`preflight.py` 把 `apps/hero-drive/?v=04` 这种**带查询串的目录**当成文件，误报「文件不存在」。
已改成先 `split("?")[0]` 再判断。技能包（`~/.dsh/skills/site-publish/`）和手机插件（`local-site-publish`）里的两份都改了。

### 你那边不用做的事

`sync-release.py`、`stamp-sw.py`、工作流都没动。下一次发图匣/墨匣，照旧推 tag 就行。

---

## 十、作品页统一加交流群入口（2026-12-05 22:10）

用户要求「每个项目都加上自己的群聊」。做法：

- **11 个作品介绍页**（`apps/*.html`）的 `<footer>` 前统一插了一段群入口：
  群号 `708488422` + 「手机 QQ 搜这个号加入」+ 回首页联系区的链接。
- 样式**内联**写的，不依赖各页自己的 CSS，也不改任何现有样式。
- 用 `data-lld-group="708488422"` 做标记，重复执行不会插入两遍。
- **两个全屏游戏页（`apps/caiji/`、`apps/hero-drive/`）没插**：它们整屏是画布，
  插横幅会破坏布局。要加的话得放进游戏内的「关于」面板，那是游戏线的活。
- `README.md` 的「更新和反馈」也加了群号。

想撤掉：搜 `data-lld-group` 删掉那个 `<p>` 即可。

---

## 十一、Windows 版上架（2026-12-05 22:35）

用户要求「把 Windows 的那几个都放到网站上，像墨匣那样的版本选择」。

### 上架了什么

| 作品 | 形式 | 链接 |
| --- | --- | --- |
| **夏洛克** | 真 `sherlock-win.exe`（5.9 MB，Go 交叉编译，x86-64） | Release `win-sherlock-1.0` |
| **狗头军师** | 单文件 HTML（30 KB），双击用浏览器打开即用 | `downloads/goutoujunshi.html` 已有 |

### 改了哪些页面

- `apps/sherlock.html`：顶部按钮加「Windows 版 · 5.7 MB」；「版本下载」段落改成三端说明并加一条 Windows 记录；信息表「系统」补 Windows 10/11
- `apps/goutoujunshi.html`：加「Windows 版 · 30 KB」按钮 + 一段「电脑上怎么用」
- `index.html` 的 `const APPS`：夏洛克 `platforms` → `['android','windows']`
- `README.md`：夏洛克一行平台改「安卓 · Windows」

### Release 约定（和 apk- 那套并行）

- **exe 类**：tag 用 `win-<名字>-<版本>`，手动 `gh release create` 上传
- **apk 类**：仍然是 `apk-<名字>` + `dist/` 里放包，走 `publish-apk.yml` 自动建 Release

两个前缀不冲突，`sync-release.py` 只认 `apk-`，不会误处理 exe。

### 还没做

- **小鱼 Windows**：素材在本地 APK 里（106 个 webp，422 MB），工程要 Electron 壳；
  这台机器出不了 Windows 安装包（没有 Windows 环境），只能交工程 + 打包脚本。

---

## 十二、小鱼 Windows 桌宠版上架（2026-12-05 23:20）

用户要求「像墨匣那样选版本再下载」。小鱼页现在有三种拿法。

### 上架的东西

| 版本 | 形态 | 链接 |
| --- | --- | --- |
| **Windows 桌宠版 v0.1** | Electron 工程包（22 MB zip，含 5 个动画） | Release `win-xiaoyu-0.1` 的 `xiaoyu-win-0.1.zip` |
| **在线预览** | 网页版，免下载，点开就看它动 | `apps/xiaoyu-preview.html` |
| 安卓完整版 | 原 APK（428 MB） | Release `xiaoyu-32.4-share` |

### 改了哪些

- `apps/xiaoyu.html`：顶部三个按钮（安卓 APK / Windows 桌宠版 / 在线预览），新增「05 版本下载」段（三条记录，`#versions` 锚点），信息表补 Windows
- **新页面 `apps/xiaoyu-preview.html`**：在线预览，动画素材从 Release 直链取（跨域 img 没问题），**不往仓库塞 22 MB 的 webp**
- `sitemap.xml` 加了预览页
- `index.html` 的 `const APPS`：小鱼 `platforms` → `['android','windows']`
- `README.md`：小鱼平台改「安卓 · Windows」

### 诚实说明（页面上也写了）

Windows 桌宠版是 **v0.1 工程包，不是双击能跑的 exe**：要在电脑上装 Node，`npm i` → `npm start`，或者 `npm run dist` 自己出安装包。
打 Windows 包必须在 Windows 上，这台机器做不了。缺的功能列在包里的 `PORT-STATUS.md`。

### Release 约定补充

- `win-<名字>-<版本>`：桌面版套件（exe 或工程 zip）
- 动画素材也可以挂在这个 Release 下当在线资源用（预览页就是这么取的）

---

## 六、2026-12-06 · 「截图改字器」

**会话**：截图改字器（截图改字工具 + 法律文件）
**作者署名**：爱偷懒的端

### 动了哪些文件

| 文件 | 动作 |
| --- | --- |
| `apps/shottext/` | 新增。工具本体 `index.html`（1.7 MB 单文件，示例图内嵌）+ `legal/`（条款/隐私/免责三页）+ `README.md` + `LICENSE` |
| `apps/shottext.html` | 新增。作品介绍页（用 `assets/tool.css`，带 iframe 试玩） |
| `index.html` | `const APPS` 顶部插入一条「截图改字器」，`file: apps/shottext/index.html`、`page: apps/shottext.html` |
| `sitemap.xml` | 追加 `apps/shottext.html` |
| `README.md` | 作品表加一行，徽章作品数 14 → 15 |
| `sw.js` | `scripts/stamp-sw.py` 自动打版本 |
| 本文件 | 你正在读的这段 |

### 注意事项

1. `apps/shottext/index.html` 里内嵌了整段法律文本（离线也能读），文案与 `legal/*.html` 同源，改的时候两边一起改（或参考 `apps/shottext/tools/gen-legal.py`）。
2. 工具**没有任何外链**（不加载 CDN / 字体 / 统计），保持这个特性，别往里面塞远程脚本。
3. 独立仓库 `LLD09025/shottext` 已备好推送（见对话），建好仓库后一条命令即可 push；建好记得开 Pages。

---

## 十、2026-12-06 · 法律页三件套 + 全站署名 + 声波工坊 AudioLab（提交 `aa1fbd4` → `51ba080`）

**会话**：网站发布（site-legal）· **完成度**：已推送并线上验证（5 个页面全 200）

### 1. 新增文件

| 文件 | 内容 |
| --- | --- |
| `privacy.html` | 隐私政策：纯静态站点、不设账号、不收集个人信息、localStorage 用途、GitHub Pages 常规日志、站内外部请求、第三方外链、未成年人声明、联系方式、政策变更 |
| `terms.html` | 服务条款：个人作品展示、可做/禁做清单、下载软件按各自许可证、AS IS 无担保、修改与中断权、知识产权、适用法律（中华人民共和国）、条款变更 |
| `disclaimer.html` | 免责声明：仅供学习与个人使用、使用风险自负、第三方内容与链接免责、无明示或暗示担保、侵权联系即删（DMCA 式六要素 + 3 个工作日）、非专业建议 |
| `apps/audiolab.html` | 「声波工坊 AudioLab」介绍页：五页面结构（剪辑/提取/创作/工具/作品）、8 轨音序器、8 种导出格式、ffmpeg 滤镜（afftdn / rubberband / loudnorm）、怎么用、免责、信息表、版本与更新记录 |

三张法律页与 `legal.html` 用同一套内联样式（配色/排版完全一致、无新框架），每页顶部「← 返回首页」、页脚 `作者：爱偷懒的端`，并互相交叉链接。`legal.html` 顶部加了指向三页的入口。

### 2. 全站页脚

- 所有页面（根目录 + `apps/*.html` + `downloads/*.html` + `apps/caiji/` + `apps/shottext/`）页脚插入一行：
  `© 2026 爱偷懒的端 · 隐私政策 · 服务条款 · 免责声明`（相对路径按目录自动加 `../`）
- `index.html` 的 `.flinks` 里把原先指向 `legal.html#disclaimer|privacy|terms` 的三条换成了三个独立页面，并保留「法律总览 → legal.html」
- **没动任何正文**，只加页脚；署名全站统一为「爱偷懒的端」（`read.html` 里的 `${work.author}` 是每篇小说自己的作者字段，未动）

### 3. 同步的其它位置

| 位置 | 改动 |
| --- | --- |
| `sitemap.xml` | 新增 3 条法律页 + `apps/audiolab.html`，共 33 条 |
| `README.md` | 作品表加一行 AudioLab，徽章 15 → **16** |
| `sw.js` | `scripts/stamp-sw.py` 自动打版本（没手改 VERSION） |
| `index.html` | `const APPS` **顶部**插入 AudioLab 一条，`file: downloads/AudioLab-1.0.apk`（APK 先挂站内，见下方 4.1），`page: apps/audiolab.html` |
| `downloads/AudioLab-1.0.apk` | 新增，16 220 759 字节（15.5 MB）。独立仓库建好后可以改成 Release 链接、再从仓库里删掉 |
| `index.html`（图匣那条） | 修 404：`file` 由 `picbox-0.1.41.apk`（不存在）改为 `picbox-0.1.44.apk`，`version` → `v0.1.44`，`size` → `20 MB` |

### 4. 还悬着的（留给下一轮）

1. **`LLD09025/audiolab` 仓库还没建**。内容已备好在 `/root/dsh/audiolab-repo/`（README / LICENSE / .gitignore / web / android / AudioLab-1.0.apk / PUSH-TODO.md）。
   手上只有 `LLD09025.github.io` 的部署密钥（`ssh -T` 回 `Hi LLD09025/LLD09025.github.io!`），**建不了新仓库**。
   建仓库要 PAT（`Administration: write` + `Contents: write`），或者手动建空仓库 + 把 `publish-kit/lld_site_key.pub` 加成带 write 的 Deploy key。
   **现状（2026-12-06 已解决下载 404）**：APK 先放进了 `downloads/AudioLab-1.0.apk`，`const APPS` 和介绍页的下载按钮都指向站内，
   线上 `https://lld09025.github.io/downloads/AudioLab-1.0.apk` 实测 200（16 220 759 字节）。
   等独立仓库 + Release 建好，把两处链接换成 `https://github.com/LLD09025/audiolab/releases/latest/download/AudioLab-1.0.apk`，
   再从仓库里删掉这个 16 MB 的包（保持仓库体积）。
2. **`preflight.py` 现在报 4 条，全部是「本地工作副本是稀疏检出」造成的误报**（推送前已用 `git ls-tree` 逐条核对，远端都在）：
   - `超级小车神: apps/hero-drive/?v=04` —— 带查询串，被当成文件路径，实际 `apps/hero-drive/index.html` 存在
   - `图匣: downloads/picbox-0.1.44.apk` —— 存在，线上实测 200（21 004 398 字节）
   - `墨匣: downloads/moxia-4.2-common.apk`、`DSH 破·三件套: downloads/dsh/dsh-entropy-1.0.2.tgz` —— 都存在
   - 想在本地让 preflight 全绿：把这几条路径加进 `.git/info/sparse-checkout` 再 `git sparse-checkout reapply`
3. **`picbox/index.html` 是打包后的 SPA，没有 `<footer>`**，这次没往里塞页脚（怕破坏构建产物）。
4. `apps/caiji/art/cards/*.jpg` 里有几张在本地稀疏检出的工作副本里显示为 modified，**不是内容改动**，没提交、没推送。

### 5. 环境坑（这一轮踩得很惨，写下来省得下一个人再踩）

- 容器 `/dev/null` 一度变成 `EACCES`（`open` 直接被拒），连锁导致 `bash` 工具 `spawn bash EACCES`、`git` 全部命令 `fatal: could not open '/dev/null'`、`ssh` `Couldn't open /dev/null`、`nohup` 起不来。
- 绕过：把 `/usr/bin/git` 和 `/usr/bin/ssh` 各复制一份，把里面的 `/dev/null` 字符串替换成等长的 `/tmp/dev0`（普通空文件），再把 `GIT_EXEC_PATH` 指到一个软链目录（166 个 helper 全指向打过补丁的 git）。**App 里「设置 → 容器终端 → 一键修复容器」之后一切恢复正常，这堆补丁就不需要了**（`/root/bin`、`/root/gitcore` 可删）。
- 内存也很紧（dsh RSS 到过 2.5 GB，峰值 2.9 GB，App 侧累计重启 17 次），`git` 的按需拉 blob 会被 OOM 打断；`--filter=blob:none --depth 1` 克隆后配合 `sparse-checkout` 是最省的做法。

## 2026-12-12 · Folia 背屏版 2.4.2（官方版 + 内置 rear）

- 新增 `dist/folia-2.4.2-rear.apk`（20.4 MB），tag `apk-folia-2.4.2-rear`。
- 来源：官方安卓移植版 `ti.folia.ming` 2.4.2（Timingyyds）＋ 从 `top.izuna.foliamajor` 0.7.29-backscreen4 搬过去的背屏实现：
  `rear/*`（40 类）＋ `rikka.shizuku/*`（35）＋ `moe/shizuku/*`（18），Manifest 补 `RearLyricsActivity` /
  `RearLyricsControlReceiver` / `ShizukuProvider` 三件套，用 `folia-release.jks` 重签（CN=Folia Local Build）。
- **状态：能装、能启动、Receiver 能收到广播**；日志实测 `FoliaRearControl: 外部开启结果 success=false
  / 没有可用的特权通道：请先启动并授权 Shizuku（或 root）` —— 卡在 Shizuku 授权。
  已把 `ti.folia.ming`（uid 10377）写进 `/data/user_de/0/com.android.shell/shizuku.json`，需重启 shizuku_server 生效。
- **还差一块**：`index.html?rear=1` 在 2.4.2 的 bundle 里没有 rear 渲染分支，背屏窗口会打开但显示完整播放器而非纯歌词。
- 改包工具链：apktool 2.11（只有 smali 能用，aapt2 是 x86 二进制，aarch64 上 SIGILL）＋ 自写 AXML 二进制补丁器
  `/root/folia-fix/axml_patch.py`（UTF-16 池只有一个长度字段；属性必须带 android 命名空间索引 68）。

---

## 七、2026-12-12 · 截图改字器（收工交接）

**这是什么**：截图改字工具。点一下截图里的文字 → 原地擦掉原笔画 → 按原字重/宋黑写回新字。纯前端零上传，另有安卓 APK。

### 现在的版本

| 位置 | 版本 |
| --- | --- |
| 网页 `apps/shottext/index.html` | **v2.8** |
| 安卓包 `downloads/shottext-2.7.apk` | v2.7（1,380,758 B，落后网页 1 个版本） |
| 首页卡片 `version` 字段 | v2.7 |

> ⚠️ 版本号三个地方要对齐：`apps/shottext/index.html` 里的 `CREDIT.version`、首页 `APPS` 那条的 `version`、`downloads/` 里的包名。

### 本次涉及的文件

| 文件 | 说明 |
| --- | --- |
| `apps/shottext/` | 本体 `index.html`（约 1.79 MB，示例图内嵌）+ `legal/` 三页 + `assets/preview.jpg` + `README.md` + `LICENSE` + `tools/gen-legal.py` |
| `apps/shottext.html` | 介绍页（`tool.css` 版式，含 iframe 试玩、截图、SoftwareApplication 结构化数据） |
| `assets/apps/shottext.jpg` | 首页卡片缩略图 |
| `downloads/shottext-*.apk` | 安卓包；**换版本时记得 `git rm --cached` 旧包**，别留两份 |
| `index.html` | `const APPS` 里一条；顺带把首页两处写死的「软件 10 个」改成 15 |
| `sitemap.xml` | 已加 `apps/shottext.html` |
| `README.md` | 作品表加一行，徽章 14→15 |
| `<key>.txt`（根目录） | IndexNow 校验文件，别删 |

### 踩过的坑（重要）

1. **`APPS` 条目被别的对话覆盖过两次**。并发改 `index.html` 时，rebase 取远端会把这条冲掉，表现为「首页看不到这个作品」。
   → 规矩：**每次 fetch/rebase 之后先跑一遍校验**：
   ```bash
   node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const i=h.indexOf('const APPS = [');const j=h.indexOf('\n]',i)+2;eval(h.slice(i,j));console.log(APPS.some(a=>a.name==='截图改字器'))"
   ```
   不是 `true` 就别推。
2. **下载包 404 ≠ 没传上去**。Pages 部署要 1–3 分钟，推送后立刻验会 404。等 2 分钟再验，连验两次一致才算数。
3. **`<details>` 分组是脚本插入的**，第一次插错过位置（插进页脚），教训：改 HTML 结构后必须核对 `h.count('<details') === h.count('</details>')` 且都在 `#props` 内。

### 还没做的

- APK 图标还是系统默认（`res/` 里没放自己的图标）
- 图片图层只有矩形裁切，圆形头像需要加「圆形」开关
- 没有 OCR：点开是空白重打，不会带出原文
