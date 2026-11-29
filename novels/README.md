# 阅读架 · 作品正文

这里放审核通过的投稿正文，一本一个 `.txt`（UTF-8）。

## 加一本新书

```bash
# 1. 看有没有待审的
python3 scripts/review.py list

# 2. 看某一篇全文
python3 scripts/review.py show 12

# 3. 通过：会写 txt、更新 data/novels.json、关掉 issue
python3 scripts/review.py ok 12

# 4. 驳回
python3 scripts/review.py no 12 "题材不太合适"

# 5. 推上去
git add novels data && git commit -m "上架：书名" && git push
```

## 撤下一本

删 `novels/<id>.txt`，并从 `data/novels.json` 的 `works` 里删掉那一条，推上去即可。
