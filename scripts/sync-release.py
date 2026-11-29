#!/usr/bin/env python3
"""
把「刚发出去的 Release」同步回网站。

  python3 scripts/sync-release.py --tag apk-moxia-1.4 --file moxia-1.4.apk --size 131964

做三件事：
  1. index.html 里 dlKey 匹配的那个软件条目：更新 file / version / size / date
  2. apps/*.html 介绍页里指向同一软件的旧下载链接
  3. 什么都不匹配就安静退出（不算错）

配合 .github/workflows/publish-apk.yml：推 tag 后自动跑。
"""
import argparse
import datetime
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://github.com/LLD09025/LLD09025.github.io/releases/download"


def human_size(n):
    if not n:
        return ""
    if n < 1024:
        return "%d B" % n
    if n < 1024 * 1024:
        return "%.0f KB" % (n / 1024)
    return "%.1f MB" % (n / 1024 / 1024)


def entry_spans(block):
    """返回每个条目在 block 里的 (start, end) 区间，包含结尾的 '  },'"""
    spans = []
    for m in re.finditer(r"(?m)^  \{\n", block):
        start = m.start()
        # 从 start 往后找第一个行首 "  }"
        nxt = re.search(r"(?m)^  \},?\n?", block[start:])
        if not nxt:
            break
        end = start + nxt.end()
        spans.append((start, end))
    return spans


def set_field(text, field, value):
    pat = re.compile(r"(" + field + r": ')[^']*(')")
    if pat.search(text):
        return pat.sub(lambda m: m.group(1) + value + m.group(2), text, count=1)
    return text


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tag", required=True)
    ap.add_argument("--file", required=True)
    ap.add_argument("--size", type=int, default=0)
    args = ap.parse_args()

    if not args.tag.startswith("apk-"):
        print("tag 不是 apk- 开头，跳过")
        return 0

    fname = pathlib.PurePath(args.file).name   # 兼容误传 dist/xxx.apk
    stem = fname[:-4] if fname.lower().endswith(".apk") else fname
    dlkey = stem.split("-")[0].lower()
    rest = stem[len(dlkey):].lstrip("-")
    version = ("v" + rest) if rest else ""
    url = "%s/%s/%s" % (BASE, args.tag, fname)
    today = datetime.date.today().isoformat()
    size_txt = human_size(args.size)

    idx = ROOT / "index.html"
    html = idx.read_text(encoding="utf-8")
    m = re.search(r"(const APPS = \[)(.*?)(\n\];)", html, re.S)
    if not m:
        print("找不到 APPS 数组")
        return 1

    block = m.group(2)
    hit = False
    for (a, b) in entry_spans(block):
        e = block[a:b]
        if ("dlKey: '" + dlkey + "'") not in e:
            continue
        new_e = set_field(e, "file", url)
        if version:
            new_e = set_field(new_e, "version", version)
        if size_txt:
            new_e = set_field(new_e, "size", size_txt)
        new_e = set_field(new_e, "date", today)
        block = block[:a] + new_e + block[b:]
        hit = True
        print("index.html: %s -> %s (%s)" % (dlkey, version or "?", url))
        break

    if not hit:
        print("没有 dlKey='%s' 的条目，跳过" % dlkey)
        return 0

    html = html[:m.start(2)] + block + html[m.end(2):]
    idx.write_text(html, encoding="utf-8")

    # 介绍页
    pat = re.compile(
        r"https://github\.com/LLD09025/LLD09025\.github\.io/releases/download/"
        + re.escape(dlkey) + r"-[^/\"']+/[^\"']+\.apk"
    )
    for p in (ROOT / "apps").glob("*.html"):
        t = p.read_text(encoding="utf-8")
        if not pat.search(t):
            continue
        t2 = pat.sub(url, t)
        if t2 != t:
            p.write_text(t2, encoding="utf-8")
            print("%s: 下载链接已更新" % p.name)

    return 0


if __name__ == "__main__":
    sys.exit(main())
