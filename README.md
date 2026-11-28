# 爱偷懒的端 · 个人网站

**已上线：https://lld09025.github.io/**
仓库：https://github.com/LLD09025/LLD09025.github.io （推送到 main 后约 30 秒自动更新）


纯静态网站，没有框架、不用构建、没有依赖。三个文件就是全部：

```
site/
├── index.html              主页（样式、动效、软件列表都在这一个文件里）
├── legal.html              免责声明 / 隐私政策 / 使用条款 / 版权许可
├── apps/                   每个软件的介绍页
│   ├── moyu-timer.html     网页工具（带 iframe 在线预览）
│   ├── word-count.html     网页工具（带 iframe 在线预览）
│   ├── moxia.html          安卓：墨匣（本地小说阅读器）
│   ├── xiaoyu.html         安卓：小鱼
│   ├── sherlock.html       安卓：夏洛克
│   └── folia.html          安卓：Folia 背屏版
├── assets/apps/            各应用的图标与截图（从 APK 里抠出来的真实图标）
├── assets/tool.css         介绍页共用的样式
├── downloads/
│   ├── moyu-timer.html     摸鱼计时器（示例，可直接下载的网页小工具）
│   ├── word-count.html     码字统计（示例，可直接下载的网页小工具）
│   └── goutoujunshi.html   狗头军师（需要自己填模型 API Key，纯前端）
└── README.md               这份说明
```

---

## 1. 本地预览

```bash
cd site
python3 -m http.server 8099
```

然后浏览器打开 `http://127.0.0.1:8099`。
（直接双击 `index.html` 也能看，只是某些浏览器对本地文件限制较多，建议用上面的方式。）

---

## 2. 改内容：只动这几处

全部在 `index.html` 里，用「爱偷懒的端」「3900178448@qq.com」搜一下就能定位：

| 想改的东西 | 在哪 |
| --- | --- |
| 网站标题（浏览器标签页 / 分享卡片） | `<title>` 和 `og:title`、`og:description` |
| 导航栏左上角的名字 | `<span class="brand">` |
| 大标题「把复杂留给自己，把简单留给你。」 | `<h1>` |
| 大标题下的一句话 | `.lede` |
| 三个数字（小工具数 / 免费 / 无追踪） | `.stats` 里的 `.stat` |
| 关于我的两段话 | `#about` 里的 `.body p` |
| 「Now · 最近」三条 | `.now ul` |
| 邮箱（显示、复制按钮、跳转） | 搜索 `3900178448@qq.com`，一共 3 处 |
| 社交链接 | `#contact` 里被注释掉的 `.socials`，填好链接再取消注释 |
| 页脚版权 | `<footer>` |
| 法律文件（免责、隐私、条款、许可） | `legal.html`，改完记得同步「最后更新」日期 |
| 收藏的网站 | 搜 `id="links"`，照着现有 `<a class="link">` 复制一条，改名字、说明和网址即可 |

> 名字、邮箱、文案已经换成了你的。`Now · 最近` 那三条目前还是占位内容，改成你真实的进度会更有味道。

---

## 3. 加一个自己的软件

两步。

**第一步**，把文件放进 `downloads/`，比如 `downloads/我的工具-v1.0.zip`。

**第二步**，打开 `index.html`，找到 `const APPS = [` 这一行，照着样子加一条：

```js
{
  name: '我的工具',
  version: 'v1.0',
  platforms: ['windows'],        // 可多选：web / windows / macos / android
  icon: 'bolt',                  // timer | text | grid | bolt | box
  tone: 'amber',                 // violet | cyan | amber | slate
  size: '3.4 MB',                // 填真实大小
  date: '2026-12-01',
  desc: '一句话说清它是干什么的、解决什么麻烦。',
  file: 'downloads/我的工具-v1.0.zip'
}
```

保存、刷新页面，卡片就出来了。筛选按钮会自动按 `platforms` 工作。

想让它有独立介绍页（含在线预览、功能列表、更新记录），复制 `apps/moyu-timer.html`
改内容，然后在 `APPS` 里加一行 `page: 'apps/你的文件名.html'`，卡片上的标题和「介绍」按钮就会指过去。
`file` 留空的话，按钮会显示「即将上线」，点不动。

如果文件很大（超过 25 MB），别放进 `downloads/`。把文件传到网盘或 GitHub Releases，
然后把 `file` 写成那边的完整链接（`https://...`）就行——`download` 属性对跨域链接不生效，但链接能正常打开。

---

## 4. 上线（免费）

三个都能用，挑一个：

**Cloudflare Pages**（推荐，国内访问相对稳，免费、免备案走境外线路）
1. 注册 Cloudflare → Workers & Pages → Create → Pages → Upload assets
2. 把整个 `site` 文件夹拖进去 → Deploy
3. 得到 `xxx.pages.dev` 的地址，之后每次改完再拖一次就更新了

**Vercel / Netlify**：同理，拖文件夹即可，流程几乎一样。

**GitHub Pages**
1. 建仓库 → 上传文件 → Settings → Pages → Source 选 `main` 分支根目录
2. 得到 `用户名.github.io/仓库名`

### 想要自己的域名

- 域名在阿里云 / 腾讯云 / Cloudflare 买，`.com` 一年几十块，`.dev` `.me` 也不错。
- **域名指向境外服务器（Cloudflare / Vercel / GitHub Pages）不需要备案**；
  一旦用国内服务器（阿里云、腾讯云的国内节点），就必须 ICP 备案（免费，但要 1–3 周，需要身份证和人脸核验）。
- 想省事：域名 + Cloudflare Pages，不用备案。

---

## 5. 细节说明

- **没有统计代码、没有 Cookie、没有外部字体和脚本**。整站只有一个 HTML 文件，断网也能打开，加载通常在一两百毫秒内。
- 所有颜色集中在 CSS 顶部的 `:root` 里，想换色调（比如把紫色 `--violet` 换成别的）只改那里。
- 动效尊重系统的「减弱动态效果」设置，开了之后动画自动关掉。
- 手机上一样能用：断点 820px（关于页两栏变一栏）和 640px（导航收起链接）。

---

## 6. 还没做的（想要就说）

- 作品集 / 项目截图墙
- 更新日志页面（每个软件一行版本记录）
- 留言板或评论区（需要后端或第三方服务）
- 中英双语切换

---

## 站点后台（admin.html）

地址：`https://lld09025.github.io/admin.html`

- 进去要密码；**页面里没有明文密码**，只存一段 PBKDF2-SHA256 的盐和哈希。
- 能看：每个安装包的下载次数（GitHub Releases 真实数据）、总下载、星标 / Fork / 仓库体积。
- 十分钟不动会自动锁上；关掉标签页也会锁（sessionStorage）。
- 试错 5 次锁 30 秒。

**改密码**：随便找一台能跑 Python 的机器，执行

```bash
python3 - <<'EOF'
import hashlib, base64
pw = b'你的新密码'
salt = b'lld09025-admin-v1-salt'
print('HASH:', hashlib.pbkdf2_hmac('sha256', pw, salt, 260000, 32).hex())
print('SALT:', base64.b64encode(salt).decode())
EOF
```

把输出的 `HASH` 换掉 `admin.html` 里的 `HASH_HEX`，`SALT` 换掉 `SALT_B64` 就行。

**安全边界（重要）**：这是纯前端门禁，挡的是「随手点进来的人」，挡不住懂技术的人——
静态站的代码谁都能下载。所以后台里只放本来就公开的数据（下载次数、星标）。
不要往里放私密信息。想真正安全，换成 Cloudflare Access（登录指定邮箱才放行）。

---

## 访客统计（现在没有，三步开通）

GitHub Pages 不提供访客数。想要「正在看网站的人」，用免费的 GoatCounter：

1. 去 https://www.goatcounter.com/signup 注册，子域名建议 `lld-duan`
2. 它会给你一段 `<script data-goatcounter="https://lld-duan.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>`
3. 把那段发我，我加到 `index.html`、`legal.html`、`admin.html` 和 `apps/*.html` 里

之后 `lld-duan.goatcounter.com` 就是你的实时看板：实时访客、来源、热门页面、国家。
它不写 Cookie、不收集个人信息，符合你站上「0 Cookie」的声明。

---

## 从别的环境发布（比如另一个 AI 对话）

发布不需要 GitHub 密码，用一套「只对这个仓库有写权限」的部署密钥。

**位置**：`/sdcard/Download/DSH-Go/publish-kit/`

```
publish-kit/
├── lld_site_key     部署密钥（只有这个仓库的写权限，泄露也只影响这个仓库）
├── publish.sh       一键发布脚本
└── site/            网站文件，改这里
```

**用法**（任何能读 /sdcard 的 Linux 环境）：

```bash
# 1. 改文件
vim /sdcard/Download/DSH-Go/publish-kit/site/index.html

# 2. 发布
bash /sdcard/Download/DSH-Go/publish-kit/publish.sh "这次改了什么"
```

脚本会：拉取线上最新 → 覆盖同步 → rebase 后再推 → 等 30 秒验证线上返回 200。
**先拉后推**这一步很关键，两个环境同时改也不会互相覆盖。

注意：部署密钥在 /sdcard 上权限是 0660，ssh 不认，所以脚本会先复制到
`~/.lld-publish/` 并 chmod 600。这是正常的，不是多此一举。

**撤销这个权限**：GitHub 仓库 → Settings → Deploy keys → 删掉 `phone-publisher-*`。

---

## 从别的环境发布

见 [PUBLISHING.md](PUBLISHING.md)：手机存储里有 `publish-kit/`，任何能读 /sdcard 的环境都能发布。
