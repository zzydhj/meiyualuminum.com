#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Astro 模板空格闸门（只读）· 扫 src/，不改任何文件。

【它防的是什么】
Astro 会剔除「文本行尾 → 换行 → inline 元素」之间的空白。于是

    …are spelled
    out on the
    <a href="/certifications/">certifications page</a>

编译成 `on the<a href=…>`，浏览器读作 “onthecertifications page”。源码看着完全
正常，`astro build` 也不报错，只有 view-source 或肉眼才看得见 —— 典型的静默回归。
2026-12-01 一次证书改动里顺带发现全站有 13 处（About / 首页 / 招聘 / 隐私 /
条款 / 制造 / 灵感 / 3D 指南 / 案例 / 计算器），线上买家全都读得到。

【正确写法】把空格写成表达式，Prettier 不会移动它：

    out on the{" "}
    <a href="/certifications/">certifications page</a>

【判为无害、不报的三种情况】
  · inline 元素自己的文字以空格开头（`<span> and …`）；
  · 该行落在 {/* … */} 或 <!-- … --> 注释块里（不会渲染）；
  · 元素是商标/注册符号（® ™ ©）—— 排印规则本来就要求紧贴品牌名，见 ALLOW_MARKS。

用法：python docs/astro-space-gate.py [扫描根目录，默认 src]
退出码：0 = 干净；1 = 有真缺陷。
"""
import io
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

INLINE = ("a", "strong", "em", "b", "i", "span", "code", "small", "sub", "sup",
          "mark", "time", "abbr", "cite", "q")
TAG = "(?:" + "|".join(INLINE) + ")"
START = re.compile(r"^\s*<" + TAG + r"\b[^>]*>(?P<first>.*)$")
ENDS_WORD = re.compile(r"[A-Za-z0-9,;.!?)\u4e00-\u9fff]\s*$")
# 注册/商标符号：紧贴品牌名才是对的，不补空格
MARKS = ("®", "&reg;", "™", "&trade;", "©", "&copy;", "&#174;", "&#8482;", "&#8594;")

root = sys.argv[1] if len(sys.argv) > 1 else "src"
if not os.path.isdir(root):
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    root = os.path.join(here, root)

hits = []
scanned = 0
for dirpath, dirnames, filenames in os.walk(root):
    dirnames[:] = [d for d in dirnames if d not in ("node_modules", ".astro", "dist")]
    for fn in filenames:
        if not fn.endswith(".astro"):
            continue
        p = os.path.join(dirpath, fn)
        scanned += 1
        lines = open(p, encoding="utf-8").read().split("\n")
        fences = [i for i, l in enumerate(lines) if l.strip() == "---"]
        body_from = fences[1] + 1 if len(fences) >= 2 else 0

        # 逐行推进注释状态：{/* … */} 与 <!-- … --> 里的内容不会渲染
        in_c = None  # None | "js" | "html"
        state = []
        for i in range(body_from, len(lines)):
            l = lines[i]
            state.append(in_c)
            j = 0
            while j < len(l):
                if in_c == "js" and l.startswith("*/}", j):
                    in_c, j = None, j + 3
                elif in_c == "html" and l.startswith("-->", j):
                    in_c, j = None, j + 3
                elif in_c is None and l.startswith("{/*", j):
                    in_c, j = "js", j + 3
                elif in_c is None and l.startswith("<!--", j):
                    in_c, j = "html", j + 4
                else:
                    j += 1

        for k in range(body_from, len(lines) - 1):
            idx = k - body_from
            if idx >= len(state) or state[idx] is not None:
                continue
            if idx + 1 >= len(state) or state[idx + 1] is not None:
                continue
            cur, nxt = lines[k], lines[k + 1]
            if not ENDS_WORD.search(cur.rstrip()):
                continue
            m = START.match(nxt)
            if not m:
                continue
            first = m.group("first").lstrip()
            if m.group("first").startswith(" "):
                continue  # 元素自带前导空格
            if any(first.startswith(mark) for mark in MARKS):
                continue  # ®/™ 紧贴品牌名是对的
            hits.append((p, k + 1, cur.strip()[-54:], nxt.strip()[:58]))

print(f"astro-space-gate：扫描 {scanned} 个 .astro（{root}）· 真缺陷 {len(hits)} 处")
for p, ln, a, b in hits:
    print(f"  {p}:{ln}  |…{a} || {b}…")
if hits:
    print("\n修法：在文本行尾补 {\" \"}，例如  …with the{\" \"}\\n<a href=…>…</a>")
sys.exit(1 if hits else 0)
