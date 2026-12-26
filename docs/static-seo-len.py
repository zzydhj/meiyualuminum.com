# -*- coding: utf-8 -*-
"""静态/SSR 页的 title 与 description 长度体检（只读）。

为什么需要它：docs/seo-audit.py 只读数据库里的 seo_title / seo_description，
静态页的 SEO 写在 .astro 源码里，从来不在审计范围内——所以 about.astro 注释
自称「已控制在 160 内」而实际是 164，没有任何工具会发现这件事。

做法：直接量构建产物。预渲染页取 dist/client 的 <title> 与 meta description；
SSR 页（about / products / blog / videos）取 dist/server chunk 里的字符串，
title 再按 BaseLayout 的 `{pageTitle} | {titleSuffix}` 规则补上后缀。
"""
import glob
import io
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "dist")
SUFFIX = " | MEIYU"  # BaseLayout 默认 titleSuffix（src/layouts/BaseLayout.astro）

rows = []

# 1) 预渲染页：量真实渲染结果
for p in glob.glob(os.path.join(DIST, "client", "**", "*.html"), recursive=True):
    t = open(p, encoding="utf-8", errors="replace").read()
    m = re.search(r"<title>(.*?)</title>", t, re.S)
    # 属性之间允许换行：public/ 下的静态页被格式化器拆成了
    # `<meta name="description"\n  content="…">`，旧正则只认单行写法，
    # 于是那三个 3D 指南页整个从体检里消失（其中两页 desc 实际 236 / 243 字）。
    # 这类「工具看着绿、其实没量」比报错危险，所以这里必须吃空白。
    d = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', t, re.S)
    rel = os.path.relpath(p, DIST).replace("\\", "/")
    if m:
        rows.append((rel, "title", len(m.group(1).strip()), 60))
    if d:
        rows.append((rel, "desc", len(d.group(1).strip()), 160))

# 2) SSR 页：源码里是常量，量 chunk 中的字符串字面量
for p in glob.glob(os.path.join(DIST, "server", "**", "*.mjs"), recursive=True):
    t = open(p, encoding="utf-8", errors="replace").read()
    rel = os.path.relpath(p, DIST).replace("\\", "/")
    for m in re.finditer(r'<meta\s+name="description"\s+content="([^"]{20,})"', t, re.S):
        rows.append((rel, "desc(SSR)", len(m.group(1).strip()), 160))
    # title 是模板拼接，量 pageTitle 常量 + 后缀。BaseLayout 的 hasBrandInTitle
    # 规则：标题里已含 meiyu/镁域 则不追加后缀，这里跟着它走，不然会误报。
    for m in re.finditer(r'const (?:pageTitle|title)\s*=\s*"([^"]{10,})"', t):
        raw = m.group(1).strip()
        full = raw if re.search(r"\bmeiyu|镁域", raw, re.I) else raw + SUFFIX
        rows.append((rel, "title(SSR)", len(full), 60))

over = [r for r in rows if r[2] > r[3]]
print(f"共量 {len(rows)} 项")
if over:
    print(f"\n超标 {len(over)} 项：")
    for rel, kind, n, lim in sorted(over, key=lambda x: -(x[2] - x[3])):
        print(f"  {kind:<20} {n:>4} / {lim}  (+{n - lim})  {rel}")
else:
    print("全部在限内")

print("\n最长的 8 项：")
for rel, kind, n, lim in sorted(rows, key=lambda x: -x[2])[:8]:
    print(f"  {kind:<20} {n:>4} / {lim}   {rel}")

sys.exit(1 if over else 0)
