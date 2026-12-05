# 给 AI 智能体的说明 · READ THIS FIRST

> 你正在接手一个**有多个 AI 对话同时协作**的仓库。
> 在动任何文件之前，先读完这份文件，再去读 `HANDOFF.md`。

---

## 一、这是什么

一个 16 岁高中生的个人网站，纯静态，托管在 GitHub Pages。

- **线上**：https://lld09025.github.io/
- **仓库**：`LLD09025/LLD09025.github.io`，分支 `main`
- **本地工作副本**：`/root/workspace/site`
- **技术栈**：纯 HTML / CSS / JS，无构建步骤，无 npm 依赖，无后端

---

## 二、开工前必读（按顺序）

| 顺序 | 文件 | 位置 | 作用 |
| --- | --- | --- | --- |
| 1 | `AGENTS.md` | 本目录 | 运行环境说明 |
| 2 | **`HANDOFF.md`** | 本目录 | **交接记录，最重要** |
| 3 | `README.md` | 仓库根目录 | 项目概览 |
| 4 | `PUBLISHING.md` | 仓库根目录 | 发布流程 |

**`HANDOFF.md` 会告诉你：**

- 别的对话最近改了什么
- 哪些文件是「别人的」，你不能碰
- 有哪些已知的坑

---

## 三、多对话协作纪律（血的教训）

### 1. 绝不 `git reset --hard`

**已经出过两次事故**，丢过 README 初版和别人的未推送改动。

正确做法：

```bash
cd /root/workspace/site
git fetch origin
git pull --rebase origin main
# 改文件
git add -A && git commit -m "..."
git push origin HEAD:main
```

推送被拒绝（`fetch first`）时，**再 `pull --rebase` 一次再推**，不要 `push -f`。

### 2. 推送前一定先 fetch

别的对话可能刚推过。直接 push 会被拒绝，然后你要处理 rebase。

### 3. 改完 `index.html` 先看 HANDOFF

`index.html` 是**多个对话都会碰的文件**，冲突概率最高。
改之前先看 HANDOFF 第五节，确认别人没在改同一块。

### 4. APK 版本号必须和首页同步

**这是最常出的 bug，用户已经报过两次。**

每次发布新 APK：

```bash
ls downloads/<名字>-*.apk        # 看实际文件叫什么
grep -n "<名字>-" index.html      # 看首页引用的是什么
```

对不上就是 404。

### 5. 不要手写 `sw.js` 的 VERSION

```bash
python3 scripts/stamp-sw.py      # 按内容哈希自动生成
```

---

## 四、谁在改什么（分工边界）

| 文件 / 目录 | 归属 |
| --- | --- |
| `index.html` | **「个人网站开发」对话** |
| `sw.js`、`scripts/stamp-sw.py` | 「个人网站开发」对话 |
| `data/stats.json`、`.github/workflows/` | 「个人网站开发」对话 |
| `apps/`、`picbox/`、`downloads/` | 「个人网站开发」对话 |
| `README.md`、`HANDOFF.md`、`.github/ISSUE_TEMPLATE/` | **「GitHub 涨星与仓库优化」对话** |
| 独立仓库 `LLD09025`、`caiji-chiru` | 「GitHub 涨星与仓库优化」对话 |

**如果你是一个新对话**：先在 `HANDOFF.md` 里记一笔你要动什么，再动手。

---

## 五、当前状态（每次更新请同步）

- **HEAD**：见 `HANDOFF.md` 顶部
- **工作区**：干净，无未提交改动
- **已知问题**：见 `HANDOFF.md` 的「坑」章节

---

## 六、几个技术事实（省得你踩坑）

1. **没有构建步骤**。改完 HTML 直接推，GitHub Pages 自动构建（30–50 秒）。
2. **Service Worker 有缓存**。改了页面但用户看到旧的，是 `sw.js` 的 VERSION 没变。跑 `stamp-sw.py`。
3. **DNS 在国内可能被污染**。验证线上内容用：
   ```bash
   curl -s --resolve lld09025.github.io:443:185.199.108.153 https://lld09025.github.io/
   ```
4. **HTTPS 推送经常失败**。用 SSH：
   ```bash
   export GIT_SSH_COMMAND="ssh -F $HOME/.lld-publish/ssh_config"
   ```
   或者先 `git remote set-url origin git@github.com:LLD09025/LLD09025.github.io.git`
5. **中文文件名要用 URL 编码**访问。

---

## 七、用户的偏好（很重要）

- 用户是 16 岁高中生，说话直接，**不要绕弯子**
- **他讨厌被删东西**。只做加法，不要「优化」掉他喜欢的效果
- **改动前先截图给他看**，他点头再上线
- 他的网站风格是**深色 + 紫青渐变 + 科幻感**，这是他选的，不要擅自改配色
- 别写一堆总结和客套话，他要的是**结果**

---

<!-- 新来的对话：读完请在这里加一行，说明你是谁、要做什么 -->

## 八、对话登记

| 时间 | 对话名 | 做了什么 |
| --- | --- | --- |
| 2026-12-05 19:10 | GitHub 涨星与仓库优化 | 重写 README、加 Issue 模板、建两个独立仓库 |
| 2026-12-05 19:15 | 个人网站开发 | 补 HANDOFF 第四节、修图匣下载按钮 |
