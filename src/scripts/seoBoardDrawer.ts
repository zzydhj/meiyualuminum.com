/**
 * seoBoardDrawer.ts — 单页详情抽屉：Google 结果预览 + 长度尺 + 关键词 + 诊断
 *
 * SERP 预览用白底，是故意的：整页深色控制台里突然嵌一块 Google 真实配色的卡片，
 * 客户一眼就懂「这是在看搜索结果长什么样」，而不是又一个自定义卡片。
 * 截断位置按字符数标灰，让人看见卖点是在哪一个字被切掉的。
 *
 * 核心关键词只在该页「内容库/源码里没有关键词」时可编辑。已有关键词的页面，
 * 那串词由 products.keywords 或页面源码决定，在看板里改它不会改线上 meta——
 * 与其给一个改了没用的输入框，不如明写它从哪来、该去哪改。
 */

import { clear, copyText, cutAt, el, id, nextFrame, toast } from "./seoBoardKit";
import {
    DESC_MAX, DESC_MIN, ORIGIN, TITLE_MAX, TITLE_MIN, typeColor,
} from "./seoBoardData";
import type { Overrides, Row } from "./seoBoardData";
import { intentColor, intentHint, intentLabel, resolveIntent } from "./seoBoardIntent";
import { companyFacts } from "../lib/companyProfile";

export type DrawerCtx = {
    row: Row;
    rows: Row[];
    overrides: Overrides;
    saveOverride: (url: string, keyword: string) => Promise<boolean>;
    onOpen: (url: string) => void;
};

let lastFocus: HTMLElement | null = null;

// Escape 不在这里接：主控已经有一个逐层关闭的全局处理（弹窗 → 改判菜单 → 编辑行 → 抽屉）。
// 这里再装一个 document 监听的后果是：菜单与抽屉同时开着时，一次 Escape 会把两层一起关掉。
export function closeDrawer(): void {
    const root = document.getElementById("drawer-root");
    if (root) clear(root);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
}

export function drawerOpen(): boolean {
    const root = document.getElementById("drawer-root");
    return !!root && root.children.length > 0;
}

function breadcrumb(path: string): string {
    const parts = path.split("/").filter(Boolean);
    if (!parts.length) return "meiyualuminum.com";
    const pretty = parts.map(p =>
        decodeURIComponent(p).replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
    );
    return "meiyualuminum.com › " + pretty.join(" › ");
}

function meter(label: string, len: number, max: number, min: number): HTMLElement {
    const wrap = el("div", "sb-meter");
    const head = el("div", "sb-meter-h");
    head.appendChild(el("b", undefined, label));
    const state = len === 0 ? "未填写" : len > max ? "超出 " + (len - max) : len < min ? "偏短" : "合适";
    const color = len === 0 ? "var(--red)" : len > max ? "var(--red)" : len < min ? "var(--amber)" : "var(--green)";
    const right = el("span");
    right.appendChild(document.createTextNode(len + " / " + max + " 字符 · "));
    const badge = el("b", undefined, state);
    badge.style.color = color;
    right.appendChild(badge);
    head.appendChild(right);
    wrap.appendChild(head);
    const track = el("div", "sb-meter-track");
    const fill = el("i");
    fill.style.background = color;
    fill.style.width = "0%";
    track.appendChild(fill);
    const mark = el("u");
    mark.style.left = Math.min(100, (max / (max * 1.25)) * 100) + "%";
    track.appendChild(mark);
    wrap.appendChild(track);
    nextFrame(() => {
        fill.style.width = Math.min(100, (len / (max * 1.25)) * 100) + "%";
    });
    return wrap;
}

function secTitle(t: string): HTMLElement {
    return el("div", "sb-sec-t", t);
}

function diagnose(r: Row): Array<{ label: string; hint: string; color: string }> {
    const out: Array<{ label: string; hint: string; color: string }> = [];
    if (r.missK) out.push({ label: "没有主攻关键词", hint: "先定一个目标词，标题和描述都围着它写", color: "var(--amber)" });
    if (r.missT) out.push({ label: "标题是空的", hint: "这页没有 title", color: "var(--red)" });
    if (r.missD) out.push({ label: "没有 meta 描述", hint: "Google 会自己截一段正文当摘要", color: "var(--red)" });
    if (r.longT) out.push({ label: `标题 ${r.titleLen} 字符，超 ${TITLE_MAX}`, hint: "搜索结果里会被截断，把卖点放到前半段", color: "var(--amber)" });
    if (r.shortT) out.push({ label: `标题仅 ${r.titleLen} 字符`, hint: `建议 ${TITLE_MIN}–${TITLE_MAX}，还有空间放限定词`, color: "var(--blue)" });
    if (r.longD) out.push({ label: `描述 ${r.descLen} 字符，超 ${DESC_MAX}`, hint: "超出部分不展示", color: "var(--amber)" });
    if (r.shortD) out.push({ label: `描述仅 ${r.descLen} 字符`, hint: `建议 ${DESC_MIN}–${DESC_MAX}，再补一句卖点和引导点击的话`, color: "var(--blue)" });
    if (r.clash) out.push({ label: "主攻词与其他页面重复", hint: "两个页面抢同一个词，排名互相抵消，改词或合并", color: "var(--violet)" });
    if (r.noindex) out.push({ label: "这页设置成不收（noindex）", hint: "薄分类或未发布，不参与排名，长度问题不计分", color: "var(--ink-3)" });
    return out;
}

export function openDrawer(ctx: DrawerCtx): void {
    const root = id("drawer-root");
    clear(root);
    lastFocus = document.activeElement as HTMLElement | null;

    const r = ctx.row;
    const scrim = el("div", "sb-scrim");
    scrim.addEventListener("click", closeDrawer);
    root.appendChild(scrim);

    const d = el("aside", "sb-drawer");
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");

    // ── 头部 ────────────────────────────────────────────────────
    const h = el("div", "sb-drawer-h");
    const ht = el("div", "sb-drawer-ht");
    ht.appendChild(el("h3", undefined, r.kw || r.rawTitle || r.url));
    ht.appendChild(el("div", "u", ORIGIN + r.url));
    const tags = el("div", "sb-drawer-tags");
    const tp = el("span", "sb-pill", r.type);
    tp.style.color = typeColor(r.type);
    tp.style.borderColor = `color-mix(in srgb, ${typeColor(r.type)} 34%, transparent)`;
    tp.style.background = `color-mix(in srgb, ${typeColor(r.type)} 10%, transparent)`;
    tags.appendChild(tp);
    tags.appendChild(el("span", "sb-pill " + (r.noindex ? "p-mute" : "p-ok"), r.noindex ? "noindex" : "已进 sitemap"));
    tags.appendChild(el("span", "sb-pill p-info", r.titleSource === "DB" ? "内容库 " + r.source : "源码交付页"));
    const it = resolveIntent(r.kw, r.url, ctx.overrides[r.url]?.intent);
    const ip = el("span", "sb-pill", "意图 · " + intentLabel(it.key));
    ip.style.color = intentColor(it.key);
    ip.style.borderColor = `color-mix(in srgb, ${intentColor(it.key)} 34%, transparent)`;
    ip.style.background = `color-mix(in srgb, ${intentColor(it.key)} 10%, #ffffff)`;
    ip.title = it.why;
    tags.appendChild(ip);
    const score = el("span", "sb-pill " + (r.score >= 90 ? "p-ok" : r.score >= 60 ? "p-warn" : "p-bad"), "健康分 " + r.score);
    tags.appendChild(score);
    ht.appendChild(tags);
    h.appendChild(ht);
    const x = el("button", "sb-x", "✕");
    x.setAttribute("aria-label", "关闭");
    x.addEventListener("click", closeDrawer);
    h.appendChild(x);
    d.appendChild(h);

    // ── 主体 ────────────────────────────────────────────────────
    const b = el("div", "sb-drawer-b");

    b.appendChild(secTitle("Google 搜索结果预览"));
    const serp = el("div", "sb-serp");
    const top = el("div", "sb-serp-top");
    top.appendChild(el("div", "sb-serp-fav", "MY"));
    const site = el("div", "sb-serp-site");
    // 预览里的站点名跟着真值走（companyFacts.siteName），不再另写一份字面量：
    // 以前这里写的是 MEIYU Aluminium，而线上 og:site_name 是 Meiyu Aluminum，
    // 看板预览与真实结果对不上，量出来的长度与品牌写法都会误导判断。
    site.appendChild(el("b", undefined, companyFacts.siteName));
    site.appendChild(el("span", undefined, breadcrumb(r.url)));
    top.appendChild(site);
    serp.appendChild(top);
    const tc = cutAt(r.rendered || "（标题为空）", TITLE_MAX);
    const st = el("div", "sb-serp-title");
    st.appendChild(document.createTextNode(tc.head));
    if (tc.tail) st.appendChild(el("span", "sb-serp-cut", " …"));
    serp.appendChild(st);
    const dc = cutAt(r.desc || "（没有 meta 描述，Google 会从正文里自己截一段。）", DESC_MAX);
    const sd = el("p", "sb-serp-desc");
    sd.appendChild(document.createTextNode(dc.head));
    if (dc.tail) sd.appendChild(el("span", "sb-serp-cut", " …"));
    serp.appendChild(sd);
    b.appendChild(serp);
    if (tc.tail || dc.tail) {
        const note = el("div", "sb-serp-note");
        const bits: string[] = [];
        if (tc.tail) bits.push(`标题被切掉 ${r.rendered.length - tc.head.length} 字符`);
        if (dc.tail) bits.push(`描述被切掉 ${r.desc.length - dc.head.length} 字符`);
        note.textContent = "灰色省略号之后不会展示：" + bits.join("，");
        b.appendChild(note);
    }

    b.appendChild(secTitle("搜索意图 / 内容类型"));
    const ib = el("div", "sb-intent-box");
    ib.style.setProperty("--ic", intentColor(it.key));
    const ih = el("div", "sb-intent-box-h");
    ih.appendChild(el("b", undefined, intentLabel(it.key)));
    ih.appendChild(el("span", "sb-pill " + (it.manual ? "p-warn" : "p-mute"), it.manual ? "人工改判" : "规则自动"));
    ib.appendChild(ih);
    ib.appendChild(el("p", "sb-intent-box-hint", intentHint(it.key)));
    ib.appendChild(el("p", "sb-intent-box-why", it.why));
    ib.appendChild(el("p", "sb-intent-box-tip", "要改它：回到页面清单，点这一行的意图标签，或用勾选后的「改判意图」批量处理。"));
    b.appendChild(ib);

    b.appendChild(secTitle("长度"));
    b.appendChild(meter("标题（含品牌后缀）", r.titleLen, TITLE_MAX, TITLE_MIN));
    b.appendChild(meter("Meta 描述", r.descLen, DESC_MAX, DESC_MIN));

    b.appendChild(secTitle("关键词"));
    if (r.allKw.length) {
        const chips = el("div", "sb-kw-chips");
        r.allKw.forEach((k, i) => chips.appendChild(el("span", "sb-kw-chip" + (i === 0 ? " first" : ""), k)));
        b.appendChild(chips);
        b.appendChild(el("div", "sb-src-note",
            r.titleSource === "DB"
                ? `来自内容库 ${r.source}.keywords，第一个即主攻词。要改请改内容库，看板不写业务表。`
                : "来自页面源码的 meta keywords。要改请改 .astro 源码后重新部署。"));
    } else {
        b.appendChild(el("div", "sb-src-note", "此页没有关键词字段，可在下面人工登记主攻词（只存在看板里，不改动线上 meta）。"));
        const row = el("div", "sb-edit-row");
        const input = el("input");
        input.type = "text";
        input.placeholder = "例如：perforated aluminum ceiling panel";
        input.value = ctx.overrides[r.url]?.keyword || "";
        const save = el("button", "sb-btn sb-btn-gold", "登记");
        const commit = async () => {
            const v = input.value.trim();
            save.disabled = true;
            const ok = await ctx.saveOverride(r.url, v);
            save.disabled = false;
            if (ok) {
                toast(v ? "已登记主攻词：" + v : "已清除登记的主攻词", "ok");
                closeDrawer();
            }
        };
        save.addEventListener("click", commit);
        input.addEventListener("keydown", e => {
            if (e.key === "Enter") void commit();
        });
        row.appendChild(input);
        row.appendChild(save);
        b.appendChild(row);
        window.setTimeout(() => input.focus(), 120);
    }

    b.appendChild(secTitle("交付文案"));
    const raw = el("div", "sb-raw");
    raw.appendChild(el("div", "sb-raw-l", "TITLE"));
    raw.appendChild(el("div", "sb-raw-v mono", r.rendered || "—"));
    raw.appendChild(el("div", "sb-raw-l", "DESCRIPTION"));
    raw.appendChild(el("div", "sb-raw-v", r.desc || "—"));
    b.appendChild(raw);

    const issues = diagnose(r);
    b.appendChild(secTitle(issues.length ? "诊断 " + issues.length + " 项" : "诊断"));
    if (!issues.length) {
        b.appendChild(el("div", "sb-ok-note", "这一页没有发现问题：主攻词、标题与描述长度都达标，且不与其它页抢词。"));
    } else {
        const list = el("div", "sb-diag");
        for (const it of issues) {
            const line = el("div", "sb-diag-item");
            const dot = el("i");
            dot.style.background = it.color;
            line.appendChild(dot);
            const txt = el("div");
            const bb = el("b", undefined, it.label);
            bb.style.color = it.color;
            txt.appendChild(bb);
            txt.appendChild(el("span", undefined, it.hint));
            line.appendChild(txt);
            list.appendChild(line);
        }
        b.appendChild(list);
    }

    if (r.clashWith.length) {
        b.appendChild(secTitle("与这些页面争同一个词"));
        const urls = el("div", "sb-clash-urls");
        for (const u of r.clashWith) {
            const btn = el("button", "sb-clash-url mono", u);
            btn.addEventListener("click", () => ctx.onOpen(u));
            urls.appendChild(btn);
        }
        b.appendChild(urls);
    }

    d.appendChild(b);

    // ── 底部动作 ────────────────────────────────────────────────
    const f = el("div", "sb-drawer-f");
    const open = el("a", "sb-btn sb-btn-gold sb-btn-link", "打开页面 ↗");
    open.href = ORIGIN + r.url;
    open.target = "_blank";
    open.rel = "noopener";
    f.appendChild(open);
    const cp = el("button", "sb-btn", "复制文案");
    cp.addEventListener("click", async () => {
        const text = `URL: ${ORIGIN + r.url}\n主攻词: ${r.kw || "—"}\nTitle: ${r.rendered}\nDescription: ${r.desc}`;
        const ok = await copyText(text);
        toast(ok ? "已复制这一页的 SEO 文案" : "复制失败，请手动选择", ok ? "ok" : "bad");
    });
    f.appendChild(cp);
    const cu = el("button", "sb-btn", "复制 URL");
    cu.addEventListener("click", async () => {
        const ok = await copyText(ORIGIN + r.url);
        toast(ok ? "已复制页面地址" : "复制失败，请手动选择", ok ? "ok" : "bad");
    });
    f.appendChild(cu);
    d.appendChild(f);

    root.appendChild(d);
    x.focus();
}