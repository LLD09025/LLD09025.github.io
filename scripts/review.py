#!/usr/bin/env python3
"""
审核投稿：把 GitHub Issue 里的小说拉下来，通过了就上架。

用法（在本机跑，需要 gh 已登录）：

  python3 scripts/review.py list                 # 看待审列表
  python3 scripts/review.py show 12              # 看第 12 号投稿的全文
  python3 scripts/review.py ok 12                # 通过并上架
  python3 scripts/review.py no 12 "理由"          # 驳回（会关掉 issue 并留言）
  python3 scripts/review.py published            # 看已上架的书

上架做的事：
  - 正文写成 novels/<id>.txt（UTF-8）
  - 追加到 data/novels.json
  - 给 issue 打「已上架」标签并关闭，留一句通知
"""
import json
import re
import subprocess
import sys
import pathlib
import datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPO = "LLD09025/LLD09025.github.io"
LABEL = "投稿"
LABEL_OK = "已上架"


def gh(*args, check=True):
    r = subprocess.run(["gh", *args], capture_output=True, text=True)
    if check and r.returncode != 0:
        raise SystemExit("gh 失败: " + (r.stderr or r.stdout)[:300])
    return r.stdout


def issues():
    out = gh("issue", "list", "--repo", REPO, "--label", LABEL,
             "--state", "open", "--limit", "50",
             "--json", "number,title,author,createdAt,body")
    return json.loads(out)


def field(body, name, fallback=""):
    """从 issue 表单里抠出字段（GitHub 表单渲染成 '### 字段名' 分段）"""
    m = re.search(r"###\s*" + re.escape(name) + r"\s*\n+(.+?)(?=\n###|\Z)", body, re.S)
    if not m:
        return fallback
    v = m.group(1).strip()
    if v in ("_No response_", "无", "None"):
        return fallback
    return v


def slug(s):
    s = re.sub(r"[^\w\u4e00-\u9fa5-]+", "-", s).strip("-")
    return (s or "work")[:40]


def cmd_list():
    data = issues()
    if not data:
        print("没有待审的投稿。")
        return
    print(f"待审 {len(data)} 篇：\n")
    for it in data:
        print(f"  #{it['number']:<4} {it['title']}")
        print(f"        {it['author']['login']} · {it['createdAt'][:10]}")


def cmd_show(num):
    body = gh("issue", "view", str(num), "--repo", REPO, "--json", "body,title",
              "--jq", '.title + "\\n---\\n" + .body')
    print(body)


def load_store():
    p = ROOT / "data" / "novels.json"
    return json.loads(p.read_text(encoding="utf-8")), p


def cmd_ok(num):
    raw = gh("issue", "view", str(num), "--repo", REPO, "--json",
             "body,title,author", "--jq", '.title + "\\u0001" + .body')
    title_raw, body = raw.split("\u0001", 1)

    title = field(body, "作品名", title_raw.replace("[投稿]", "").strip())
    author = field(body, "署名", "佚名")
    kind = field(body, "类型", "短篇小说")
    words_s = field(body, "大概字数", "0")
    summary = field(body, "一句话简介", "")
    content = field(body, "正文", "")

    if not content or len(content) < 100:
        raise SystemExit(f"#{num} 的正文太短（{len(content)} 字），可能没填进去，先别上架。")

    words = int(re.sub(r"[^0-9]", "", words_s) or 0) or len(content)

    store, path = load_store()
    wid = f"{num}-{slug(title)}"
    (ROOT / "novels").mkdir(exist_ok=True)
    txt_path = ROOT / "novels" / f"{wid}.txt"
    txt_path.write_text(content, encoding="utf-8")

    store["works"] = [w for w in store["works"] if w.get("id") != wid]
    store["works"].append({
        "id": wid,
        "title": title,
        "author": author,
        "kind": kind,
        "words": words,
        "summary": summary,
        "date": datetime.date.today().isoformat(),
        "file": f"novels/{wid}.txt",
        "issue": num,
        "status": "published",
    })
    store["works"].sort(key=lambda w: w.get("date", ""), reverse=True)
    store["updated"] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    path.write_text(json.dumps(store, ensure_ascii=False, indent=2), encoding="utf-8")

    gh("issue", "comment", str(num), "--repo", REPO, "--body",
       f"通过审核，已上架：https://lld09025.github.io/novels.html\n\n正文保存在 `{txt_path.name}`。"
       "想撤下随时说一声。")
    try:
        gh("issue", "edit", str(num), "--repo", REPO, "--add-label", LABEL_OK)
    except SystemExit:
        # 标签还没建过就先建一个，再打一次
        gh("label", "create", LABEL_OK, "--repo", REPO,
           "--color", "4fd1c5", "--description", "审核通过，已放进阅读架", check=False)
        gh("issue", "edit", str(num), "--repo", REPO, "--add-label", LABEL_OK)
    gh("issue", "close", str(num), "--repo", REPO)

    print(f"已上架 #{num}：{title}（{author}，{words} 字）")
    print(f"  文件：{txt_path.relative_to(ROOT)}")
    print("  接下来：git add novels data && git commit && git push")


def cmd_no(num, reason=""):
    gh("issue", "comment", str(num), "--repo", REPO, "--body",
       "这次先不上了" + (f"：{reason}" if reason else "。") + "\n\n谢谢投稿，别灰心。")
    gh("issue", "close", str(num), "--repo", REPO)
    print(f"已驳回 #{num}")


def cmd_published():
    store, _ = load_store()
    works = store.get("works", [])
    if not works:
        print("书架上还没有作品。")
        return
    print(f"已上架 {len(works)} 本：\n")
    for w in works:
        print(f"  {w['title']:<20} {w.get('author',''):<12} {w.get('words',0):>7} 字  {w.get('date','')}")


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    cmd = sys.argv[1]
    if cmd == "list":
        cmd_list()
    elif cmd == "show" and len(sys.argv) > 2:
        cmd_show(sys.argv[2])
    elif cmd == "ok" and len(sys.argv) > 2:
        cmd_ok(sys.argv[2])
    elif cmd == "no" and len(sys.argv) > 2:
        cmd_no(sys.argv[2], " ".join(sys.argv[3:]))
    elif cmd == "published":
        cmd_published()
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
