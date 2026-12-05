#!/usr/bin/env python3
"""
自动给 sw.js 打版本号。

问题：Service Worker 缓存是按 VERSION 分的，改了网站内容但版本号没变，
      访客手机上可能还留着旧文件。
做法：把所有页面 + 样式相关文件的内容算一个短哈希，写进 sw.js 的 VERSION。
      内容一变哈希就变，旧缓存自动清掉；内容没变则不动，不会白刷访客缓存。

用法：
    python3 scripts/stamp-sw.py          # 更新版本号
    python3 scripts/stamp-sw.py --check  # 只检查，不写入

每次发布前跑一次即可（发布脚本可以顺带调用）。
"""
import argparse
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SW = ROOT / "sw.js"

# 参与指纹的文件：内容一改就该清缓存的那些
WATCH = [
    "index.html",
    "novels.html",
    "submit.html",
    "read.html",
    "legal.html",
    "support.html",
    "404.html",
    "downloads/wenan.html",
    "assets/ai/web-llm.js",
    "downloads/moyu-timer.html",
    "downloads/word-count.html",
    "downloads/goutoujunshi.html",
    "manifest.webmanifest",
    "downloads/moyu-timer.webmanifest",
    "downloads/word-count.webmanifest",
    "downloads/goutoujunshi.webmanifest",
    "data/novels.json",
    "data/stats.json",
    "data/sponsors.json",
]


def fingerprint() -> str:
    h = hashlib.sha256()
    # 小说正文也参与：换书就要清缓存
    for extra in sorted((ROOT / "novels").glob("*.txt")):
        h.update(extra.name.encode())
        h.update(extra.read_bytes())
    for rel in WATCH:
        p = ROOT / rel
        if not p.exists():
            h.update(("missing:" + rel).encode())
            continue
        h.update(rel.encode())
        h.update(p.read_bytes())
    return h.hexdigest()[:8]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()

    if not SW.exists():
        print("找不到 sw.js")
        return 1

    src = SW.read_text(encoding="utf-8")
    m = re.search(r"const VERSION = '([^']+)';", src)
    if not m:
        print("sw.js 里没有 const VERSION = '...';")
        return 1

    old = m.group(1)
    fp = fingerprint()
    new = f"lld-{fp}"

    if old == new:
        print(f"版本没变：{new}")
        return 0

    if args.check:
        print(f"需要更新：{old} → {new}")
        return 2

    src = src.replace(f"const VERSION = '{old}';", f"const VERSION = '{new}';", 1)
    SW.write_text(src, encoding="utf-8")
    print(f"已更新版本：{old} → {new}")
    print("（访客下次打开时会自动清掉旧缓存换新的）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
