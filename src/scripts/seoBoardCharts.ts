/**
 * seoBoardCharts.ts — 总览视图：覆盖率环、KPI、类型条形图、长度直方图、问题与冲突
 *
 * 全部数字来自 analyse() 之后的真实行。这里刻意不画趋势折线：站点没有历史快照，
 * 画一条「上周对比」的曲线就是编数据，客户拿去对不上账反而砸招牌。
 * 需要占比感的地方用迷你环（miniRing），它画的是当下真实比例。
 */

import { clear, countUp, el, id, miniRing, nextFrame, pct } from "./seoBoardKit";
import {
    DESC_MAX, ISSUE_DEFS, TITLE_MAX, clashGroups, issueCount, typeColor,
} from "./seoBoardData";
import type { LedgerEntry, Row, Target } from "./seoBoardData";
import { INTENTS, intentColor } from "./seoBoardIntent";

export type OverviewCtx = {
    rows: Row[];
    live: Row[];
    targets: Target[];
    /** 台账词条。总览与页面清单必须同一口径，否则客户在两个视图里数出不同的总数。 */
    ledger: LedgerEntry[];
    onIssue: (key: string) => void;
    onType: (type: string) => void;
    onState: (state: "done" | "noword" | "todo") => void;
    onIntent: (key: string) => void;
    onOpen: (url: string) => void;
};

const C = {
    brass: "var(--brass)",
    blue: "var(--blue)",
    green: "var(--green)",
    amber: "var(--amber)",
    red: "var(--red)",
    violet: "var(--violet)",
    teal: "var(--teal)",
    blueHi: "var(--blue-hi)",
};

function kpi(
    label: string,
    value: number,
    sub: string,
    color: string,
    ratio: number,
    onClick?: () => void,
): HTMLElement {
    const card = el("div", "sb-panel sb-kpi");
    card.style.setProperty("--kc", color);
    card.appendChild(el("div", "sb-kpi-l", label));
    const v = el("div", "sb-kpi-v num");
    v.style.color = color;
    card.appendChild(v);
    card.appendChild(el("div", "sb-kpi-s", sub));
    const spark = el("div", "sb-kpi-spark");
    spark.innerHTML = miniRing(ratio, color);
    card.appendChild(spark);
    countUp(v, value, n => String(n));
    if (onClick) {
        card.classList.add("sb-kpi-act");
        card.title = "点击查看「" + label + "」的全部词条";
        card.addEventListener("click", onClick);
    }
    return card;
}

export function renderOverview(ctx: OverviewCtx): void {
    const { rows, live, targets, ledger } = ctx;
    // 三种状态就是业主的口径：有词有页面 / 没词有页面 / 有词没页面。
    // 环与 KPI 全部从台账数，不再用「参与排名页面」当分母——那会把待补的词漏在外面。
    const done = ledger.filter(e => e.state === "done").length;
    const noword = ledger.filter(e => e.state === "noword").length;
    const todo = ledger.filter(e => e.state === "todo").length;
    const total = ledger.length;
    const coverage = pct(done, total);
    const hidden = rows.filter(r => r.noindex).length;
    const problems = live.filter(r =>
        r.missK || r.missD || r.missT || r.longT || r.longD || r.shortT || r.shortD || r.clash,
    ).length;
    const groups = clashGroups(rows);
    const longT = issueCount(live, "longT");
    const descBad = live.filter(r => r.missD || r.longD).length;
    // 「问题」的口径统一按项数算，与下方问题清单的合计一致；
    // 页面数放在副文案里。两个口径混用会让客户加不出同一个总数。
    const issueTotal = ISSUE_DEFS.reduce((n, d) => n + issueCount(live, d.key), 0);

    // ── 三段覆盖率环 ────────────────────────────────
    // 452.4 = 2πr，r=72，与模板里的周长必须一致。三段依次接在圆周上，
    // 段间留 2px 缝当分隔；都用 butt 端点，圆头会互相压叠把比例画歪。
    const CIRC = 452.4;
    const denom = Math.max(1, total);
    let acc = 0;
    for (const seg of [
        { key: "ring-fg", n: done },
        { key: "ring-noword", n: noword },
        { key: "ring-todo", n: todo },
    ]) {
        const node = id(seg.key);
        const len = (seg.n / denom) * CIRC;
        const draw = Math.max(0, len - (len > 6 ? 2 : 0));
        node.setAttribute("stroke-dasharray", "0 " + CIRC);
        node.setAttribute("stroke-dashoffset", (-acc).toFixed(1));
        // 隐藏标签页里 nextFrame 直接落终值，不会停在空环
        nextFrame(() => {
            node.setAttribute("stroke-dasharray", draw.toFixed(1) + " " + (CIRC - draw).toFixed(1));
        });
        acc += len;
    }

    // 环心数字直接写在模板里（#ring-num），不在这里 createElement：
    // 动态插一个 span 会被 .sb-ring-c 的后代选择器当成副标题，38px 变 10.5px。
    countUp(id("ring-num"), coverage, undefined, 1100);
    countUp(id("lg-done"), done);
    countUp(id("lg-noword"), noword);
    countUp(id("lg-todo"), todo);

    // ── KPI ─────────────────────────────────────────
    const box = id("kpis");
    clear(box);
    box.appendChild(kpi("台账词条", total,
        `页面 ${rows.length} 行 · 参与排名 ${live.length} · ${hidden} 页不收`, C.blue, 1));
    box.appendChild(kpi("已做内容", done,
        `有词也有页面 · 覆盖率 ${coverage}%`, C.brass, done / denom, () => ctx.onState("done")));
    box.appendChild(kpi("未定词页面", noword,
        "有页面但还没定主攻词", C.teal, noword / denom, () => ctx.onState("noword")));
    box.appendChild(kpi("待补内容", todo,
        `已登记还没页面 · ${targets.length} 个词`, C.amber, todo / denom, () => ctx.onState("todo")));
    box.appendChild(kpi("待处理问题", issueTotal,
        issueTotal ? `涉及 ${problems} 个页面` : "全部达标", issueTotal ? C.red : C.green,
        problems / Math.max(1, live.length)));
    box.appendChild(kpi("标题会被截断", longT,
        `渲染后超过 ${TITLE_MAX} 字符`, longT ? C.amber : C.green,
        longT / Math.max(1, live.length)));
    box.appendChild(kpi("描述缺失或超限", descBad,
        `空描述或超 ${DESC_MAX} 字符`, descBad ? C.violet : C.green,
        descBad / Math.max(1, live.length)));
    box.appendChild(kpi("抢词冲突", groups.length,
        groups.length ? "多页争同一个词" : "主攻词互不重叠", groups.length ? C.violet : C.green,
        groups.length / Math.max(1, done)));

    renderTypeBars(ctx);
    renderIntentMix(ctx);
    renderHistogram(live);
    renderIssueList(ctx);
    renderClashBox(ctx, groups);
}

/**
 * 搜索意图分布。这张图回答的是「我们的内容结构偏在哪边」：
 * 全是产品场景词 = 只接得住已经知道要买什么的人；询价 / 对比 / 指南太少
 * = 买家在做决策的那一段搜不到我们。数字全部从台账数，与那一列同口径。
 */
function renderIntentMix(ctx: OverviewCtx): void {
    const bar = id("intent-bar");
    const grid = id("intent-mix");
    clear(bar);
    clear(grid);
    const total = ctx.ledger.length;
    const counts = new Map<string, number>();
    for (const e of ctx.ledger) counts.set(e.intent, (counts.get(e.intent) || 0) + 1);
    const rows = INTENTS
        .map(d => ({ key: d.key as string, label: d.label, hint: d.hint, n: counts.get(d.key) || 0 }))
        .filter(x => x.n > 0);
    const none = counts.get("") || 0;
    if (none) rows.push({ key: "none", label: "未判定", hint: "认不出是哪类，不硬套类别", n: none });

    if (!total) {
        grid.appendChild(emptyBlock("还没有数据", "同步一次，这里就按八种意图分开显示"));
        return;
    }

    rows.sort((a, b) => b.n - a.n);
    for (const r of rows) {
        const seg = el("i");
        const c = intentColor(r.key === "none" ? "" : r.key);
        seg.style.background = c;
        seg.style.width = "0%";
        seg.title = `${r.label}：${r.n} 条 · ${pct(r.n, total)}%`;
        seg.addEventListener("click", () => ctx.onIntent(r.key));
        bar.appendChild(seg);
        nextFrame(() => { seg.style.width = pct(r.n, total) + "%"; });
    }

    for (const r of rows) {
        const c = intentColor(r.key === "none" ? "" : r.key);
        const tile = el("button", "sb-itile");
        tile.style.setProperty("--ic", c);
        tile.title = r.hint + "\n点击筛出这 " + r.n + " 条词";
        const head = el("span", "sb-itile-h");
        const dot = el("i");
        dot.style.background = c;
        head.appendChild(dot);
        head.appendChild(el("b", undefined, r.label));
        head.appendChild(el("em", undefined, pct(r.n, total) + "%"));
        tile.appendChild(head);
        tile.appendChild(el("span", "sb-itile-n num", String(r.n)));
        const track = el("span", "sb-itile-t");
        const fill = el("i");
        fill.style.background = c;
        fill.style.width = "0%";
        track.appendChild(fill);
        tile.appendChild(track);
        tile.appendChild(el("span", "sb-itile-s", r.hint));
        tile.addEventListener("click", () => ctx.onIntent(r.key));
        grid.appendChild(tile);
        nextFrame(() => { fill.style.width = pct(r.n, total) + "%"; });
    }
}

function renderTypeBars(ctx: OverviewCtx): void {
    const box = id("chart-types");
    clear(box);
    const map = new Map<string, { total: number; done: number }>();
    for (const r of ctx.live) {
        const cur = map.get(r.type) || { total: 0, done: 0 };
        cur.total++;
        if (!r.missK) cur.done++;
        map.set(r.type, cur);
    }
    const list = [...map.entries()].sort((a, b) => b[1].total - a[1].total);
    if (!list.length) {
        box.appendChild(emptyBlock("还没有数据", "点右上角「同步数据」拉取内容库与交付页面"));
        return;
    }
    const max = Math.max(...list.map(x => x[1].total));
    for (const [type, v] of list) {
        const row = el("div", "sb-bar-row");
        row.title = `${type}：${v.done}/${v.total} 已定主攻词，点击查看该类型`;
        row.style.cursor = "pointer";
        const name = el("div", "sb-bar-name", type);
        name.style.color = typeColor(type);
        row.appendChild(name);
        const track = el("div", "sb-bar-track");
        // 轨道长度按该类型页面数占最大类型的比例，填充再按覆盖率——
        // 这样一眼能同时读出「这类有多少页」和「其中多少页做了词」
        const outer = el("div", "sb-bar-outer");
        outer.style.width = pct(v.total, max) + "%";
        const fill = el("div", "sb-bar-fill");
        fill.style.background = `linear-gradient(90deg, color-mix(in srgb, ${typeColor(type)} 62%, #ffffff), ${typeColor(type)})`;
        fill.style.width = "0%";
        outer.appendChild(fill);
        track.appendChild(outer);
        row.appendChild(track);
        row.appendChild(el("div", "sb-bar-val", `${v.done} / ${v.total}`));
        row.addEventListener("click", () => ctx.onType(type));
        box.appendChild(row);
        nextFrame(() => {
            fill.style.width = pct(v.done, v.total) + "%";
        });
    }
}

const BUCKETS: Array<[number, number, string, string]> = [
    [0, 20, "0–20", C.blue],
    [20, 30, "20–30", C.amber],
    [30, 40, "30–40", C.green],
    [40, 50, "40–50", C.green],
    [50, 60, "50–60", C.green],
    [60, 70, "60–70", C.amber],
    [70, 80, "70–80", C.red],
    [80, 9999, "80+", C.red],
];

function renderHistogram(live: Row[]): void {
    const box = id("chart-len");
    clear(box);
    const counts = BUCKETS.map(b => live.filter(r => r.titleLen >= b[0] && r.titleLen < b[1]).length);
    const max = Math.max(1, ...counts);
    BUCKETS.forEach((b, i) => {
        const col = el("div", "sb-hist-col");
        const bar = el("div", "sb-hist-bar");
        bar.dataset.v = `${b[2]} 字符：${counts[i]} 页`;
        bar.style.background = `linear-gradient(180deg, ${b[3]}, color-mix(in srgb, ${b[3]} 68%, #ffffff))`;
        bar.style.height = "0%";
        col.appendChild(bar);
        col.appendChild(el("div", "sb-hist-x", b[2]));
        box.appendChild(col);
        nextFrame(() => {
            bar.style.height = Math.max(3, Math.round((counts[i] / max) * 100)) + "%";
        });
    });
    const legend = document.getElementById("len-legend");
    if (legend) {
        clear(legend);
        for (const pair of [[C.blue, "偏短"], [C.green, "合适"], [C.amber, "临界"], [C.red, "会被截断"]] as const) {
            const s = el("span");
            const i = el("i");
            i.style.background = pair[0];
            s.appendChild(i);
            s.appendChild(document.createTextNode(pair[1]));
            legend.appendChild(s);
        }
    }

    // 卡片下半部的三个真实统计。直方图只给分布，不给「多少页达标」这个结论，
    // 客户还得自己数柱子；顺手把卡片高度也填到与左侧条形图齐平。
    const stats = document.getElementById("len-stats");
    if (stats) {
        clear(stats);
        const lens = live.map(r => r.titleLen).filter(n => n > 0).sort((a, b) => a - b);
        const median = lens.length ? lens[Math.floor(lens.length / 2)] : 0;
        const longest = lens.length ? lens[lens.length - 1] : 0;
        const fit = live.filter(r => r.titleLen >= 25 && r.titleLen <= 60).length;
        for (const item of [
            ["中位数", median + " 字符", C.blueHi],
            ["最长", longest + " 字符", longest > 60 ? C.red : C.green],
            ["长度达标", pct(fit, live.length) + "%", C.green],
        ] as const) {
            const cell = el("div", "sb-hist-stat");
            cell.appendChild(el("span", undefined, item[0]));
            const b = el("b", undefined, item[1]);
            b.style.color = item[2];
            cell.appendChild(b);
            stats.appendChild(cell);
        }
    }
}

function renderIssueList(ctx: OverviewCtx): void {
    const box = id("issue-list");
    clear(box);
    const items = ISSUE_DEFS
        .map(d => ({ d: d, n: issueCount(ctx.live, d.key) }))
        .filter(x => x.n > 0)
        .sort((a, b) => b.n - a.n);
    if (!items.length) {
        box.appendChild(emptyBlock("没有待处理问题", "所有参与排名的页面都通过了长度与关键词检查"));
        return;
    }
    for (const item of items) {
        const row = el("div", "sb-issue");
        const ic = el("div", "sb-issue-ic", item.d.glyph);
        ic.style.color = item.d.color;
        ic.style.background = `color-mix(in srgb, ${item.d.color} 14%, transparent)`;
        ic.style.border = `1px solid color-mix(in srgb, ${item.d.color} 34%, transparent)`;
        row.appendChild(ic);
        const t = el("div", "sb-issue-t");
        t.appendChild(el("b", undefined, item.d.label));
        t.appendChild(el("span", undefined, item.d.hint));
        row.appendChild(t);
        const n = el("div", "sb-issue-n", String(item.n));
        n.style.color = item.d.color;
        row.appendChild(n);
        row.appendChild(el("div", "sb-issue-go", "›"));
        row.addEventListener("click", () => ctx.onIssue(item.d.key));
        box.appendChild(row);
    }
}

function renderClashBox(ctx: OverviewCtx, groups: Array<{ kw: string; urls: string[] }>): void {
    const box = id("clash-box");
    clear(box);
    if (!groups.length) {
        box.appendChild(emptyBlock("没有抢词", "每个参与排名的页面都有各自的主攻词"));
        return;
    }
    const wrap = el("div", "sb-clash-list");
    for (const g of groups.slice(0, 12)) {
        const item = el("div", "sb-clash-item");
        const head = el("div", "sb-clash-head");
        head.appendChild(el("b", undefined, g.kw));
        head.appendChild(el("span", "sb-pill p-clash", g.urls.length + " 个页面"));
        item.appendChild(head);
        const urls = el("div", "sb-clash-urls");
        for (const u of g.urls) {
            const b = el("button", "sb-clash-url mono", u);
            b.addEventListener("click", () => ctx.onOpen(u));
            urls.appendChild(b);
        }
        item.appendChild(urls);
        wrap.appendChild(item);
    }
    box.appendChild(wrap);
    if (groups.length > 12) {
        box.appendChild(el("div", "sb-clash-more", `另有 ${groups.length - 12} 组，去「问题诊断」看全部`));
    }
}

export function emptyBlock(title: string, sub: string): HTMLElement {
    const d = el("div", "sb-empty");
    d.appendChild(el("b", undefined, title));
    d.appendChild(el("span", undefined, sub));
    return d;
}

/** 骨架屏：同步期间铺在表格与 KPI 区，避免空白被误读成「没有数据」。 */
export function skeletonRows(host: HTMLElement, rows: number, cols: number): void {
    clear(host);
    for (let i = 0; i < rows; i++) {
        const tr = el("tr", "sb-skel-row");
        for (let c = 0; c < cols; c++) {
            const td = el("td");
            const bar = el("div", "sb-skel");
            bar.style.width = (c === 0 ? 70 : 45 + ((i * 7 + c * 13) % 45)) + "%";
            td.appendChild(bar);
            tr.appendChild(td);
        }
        host.appendChild(tr);
    }
}

export function skeletonKpis(): void {
    const box = id("kpis");
    clear(box);
    for (let i = 0; i < 8; i++) {
        const card = el("div", "sb-panel sb-kpi");
        card.appendChild(el("div", "sb-skel")).style.width = "48%";
        const big = el("div", "sb-skel");
        big.style.width = "38%";
        big.style.height = "26px";
        big.style.margin = "12px 0 8px";
        card.appendChild(big);
        card.appendChild(el("div", "sb-skel")).style.width = "72%";
        box.appendChild(card);
    }
}