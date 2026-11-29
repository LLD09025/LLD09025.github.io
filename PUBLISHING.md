# 网站发布器（给任何环境用）

这个文件夹让**任何一个**能读手机存储的 Linux 环境（另一个 AI 对话、Termux、电脑 SSH 进来）
都能往 `https://lld09025.github.io/` 发布内容，不需要你的 GitHub 密码。

## 里面有什么

```
publish-kit/
├── lld_site_key   部署密钥（只对这一个仓库有写权限，别的仓库碰不到）
├── lld_site_key.pub
├── publish.sh     发布脚本
└── site/          网站文件（第一次用的种子）
```

## 怎么用（三步）

```bash
# 1. 先把仓库拿到本机（第一次会自动做）
bash /sdcard/Download/DSH-Go/publish-kit/publish.sh "初始化" --seed

# 2. 改文件，改在克隆目录里（默认 ~/lld-site）
vim ~/lld-site/index.html

# 3. 发布
bash /sdcard/Download/DSH-Go/publish-kit/publish.sh "这次改了什么"
```

脚本会：拉最新 → 提交 → 再同步一次 → 推送 → 等 30 秒确认线上返回 200。

## 为什么改克隆目录，而不是改 kit/site

`kit/site` 是**第一次的种子**。两个人如果都改 `kit/site`，每次发布都会互相覆盖。
改成在各自的克隆目录（`~/lld-site`）里改，脚本会用 git 的正常合并流程，你改你的、我改我的。

## 要改克隆位置

```bash
LLD_SITE_DIR=/你的/路径 bash publish.sh "说明"
```

## 撤销这个权限

GitHub 仓库 → Settings → Deploy keys → 删掉标题以 `phone-publisher-` 开头的那个。
删完这个密钥立刻失效，脚本就推不动了。

## 它做不到的

- 不能改仓库设置、不能删仓库、不能碰别的项目（部署密钥只对这一个仓库有效）
- 不能删 Release（那只走账号令牌，不走这个密钥）
- 如果两个环境**同时在推**，后推的会先 rebase，可能需要手动解冲突

## 安全说明

密钥放在 `/sdcard` 上，任何有存储权限的 App 理论上都能读到。
它的权限只有「这一个仓库的读写」，泄露的损失也限于这个仓库（别人可以改你的网站）。
如果哪天不放心，去 GitHub 删掉这把 key，再跑一遍生成流程换新的。

---

## 发安装包（不用 API 令牌）

另一个环境只能 `git push`、调不了 GitHub API，也能发 Release：

```bash
# 1. 把 APK 放进 dist/，文件名就是以后 Release 上的名字
cp ~/你的.apk dist/moxia-1.4.apk

# 2. 提交并推送
git add -A && git commit -m "墨匣 1.4" && git push

# 3. 打 tag 推上去 —— 注意 tag 必须以 apk- 开头
git tag apk-moxia-1.4
git push origin apk-moxia-1.4
```

推完约 20 秒，GitHub Actions 会自动：
建 Release（标题 `moxia-1.4 (Android)`）→ 上传 APK → 把 `dist/` 里的包删掉并提交。

约定：**tag `apk-<名字>` 对应 `dist/<名字>.apk`**。

前提：仓库的 Actions 是开着的（Settings → Actions → General → Allow all actions）。

---

## 缓存版本（自动）

`sw.js` 里的 `VERSION` 不用手改。发布脚本会在提交前自动跑
`python3 scripts/stamp-sw.py`，把页面内容的短哈希写进版本号。
内容一变，访客手机上的旧缓存就自动作废、换新的；内容没变则不动。

想手动检查：

```bash
python3 scripts/stamp-sw.py --check   # 只报告需不需要更新
python3 scripts/stamp-sw.py           # 直接更新
```
