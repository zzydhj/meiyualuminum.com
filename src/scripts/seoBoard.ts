/**
 * seoBoard.ts — /seo-board/ 控制台的主控
 *
 * 分工：取数与判定在 seoBoardData，总览图表在 seoBoardCharts，详情抽屉在
 * seoBoardDrawer，关键词池在 seoBoardPool，这里只管会话、视图状态、表格与事件。
 *
 * 三条不能破的线：
 *   1. 客户端不出现 Supabase 地址与 key —— 那把 publishable key 对四张表有
 *      UPDATE/DELETE 权限，读库一律走 /api/seo/db 鉴权代理。
 *   2. 所有指标从真实行算出来，不编排名、不编搜索量、不编历史曲线。
 *   3. 看板不写业务表。人工登记的主攻词只落 KV overrides，不动 products.keywords，
 *      也不动任何 .astro 源码——避免「后台改了但线上没变」的错觉。
 */

import { clear, copyText, debounce, download, el, id, relTime, toCsv, toast } from "./seoBoardKit";
import {
    DEFAULT_SUFFIX, ISSUE_DEFS, ORIGIN, analyse, fetchSitemapPaths, hasIssue,
    liveRows, loadAll, typeColor,
} from "./seoBoardData";
import type { Overrides, Row, Target } from "./seoBoardData";
import { emptyBlock, renderOverview, skeletonKpis, skeletonRows } from "./seoBoardCharts";
import { closeDrawer, drawerOpen, openDrawer } from "./seoBoardDrawer";
import { initPool } from "./seoBoardPool";

type ViewKey = "overview" | "pages" | "pool" | "issues";
type TableKey = "pages" | "issues";

type TableState = {
    filter: string;
    type: string;
    sort: string;
    dir: number;
    sel: Set<string>;
};

type SavedView = {
    id: string;
    name: string;
    view: TableKey;
    filter: string;
    type: string;
    q: string;
    sort: string;
    dir: number;
};

const VIEW_TITLE: Record<ViewKey, string> = {
    overview: "总览",
    pages: "页面清单",
    pool: "关键词池",
    issues: "问题诊断",
};

const COLS: Array<{ key: string; label: string; cls: string }> = [
    { key: "kw", label: "核心关键词", cls: "sb-c-kw" },
    { key: "descLen", label: "关键词描述", cls: "sb-c-desc" },
    { key: "titleLen", label: "SEO 标题（渲染后）", cls: "sb-c-title" },
    { key: "type", label: "页面类型", cls: "sb-c-type" },
    { key: "score", label: "状态", cls: "sb-c-state" },
    { key: "url", label: "页面地址", cls: "sb-c-url" },
];

let ROWS: Row[] = [];
let LIVE: Row[] = [];
let TARGETS: Target[] = [];
let OVERRIDES: Overrides = {};
let NOTICES: string[] = [];
let SUFFIX = DEFAULT_SUFFIX;
let lastSync = 0;
let syncing = false;
let authed = false;
let view: ViewKey = "overview";
let query = "";

const TS: Record<TableKey, TableState> = {
    pages: { filter: "live", type: "", sort: "type", dir: 1, sel: new Set() },
    issues: { filter: "all", type: "", sort: "score", dir: 1, sel: new Set() },
};

let SAVED: SavedView[] = [];
const SAVE_KEY = "seob.views.v1";

// ── 会话 ────────────────────────────────────────────────────────
async function whoami(): Promise<boolean> {
    const r = await fetch("/api/seo/session", { credentials: "same-origin" });
    const j = await r.json();
    return j.authed === true;
}

function setMode(ok: boolean): void {
    authed = ok;
    id("login").hidden = ok;
    id("app").hidden = !ok;
    if (!ok) {
        ROWS = [];
        LIVE = [];
        TARGETS = [];
        OVERRIDES = {};
        NOTICES = [];
        TS.pages.sel.clear();
        TS.issues.sel.clear();
        closeDrawer();
        void loginStats();
        window.setTimeout(() => id<HTMLInputElement>("pw").focus(), 80);
    }
}

async function loginStats(): Promise<void> {
    // sitemap 是公开端点，未登录也能读，登录页那个数字因此是真的而不是占位。
    // 不用 countUp：登录页只停几秒，滚动动画只会让人先看到一个错的中间值。
    try {
        const paths = await fetchSitemapPaths();
        id("lg-a").textContent = String(paths.size);
    } catch {
        id("lg-a").textContent = "—";
    }
}

async function login(): Promise<void> {
    const err = id("login-err");
    err.hidden = true;
    const btn = id<HTMLButtonElement>("btn-login");
    const pw = id<HTMLInputElement>("pw");
    if (!pw.value) {
        err.textContent = "请输入项目密码";
        err.hidden = false;
        pw.focus();
        return;
    }
    btn.disabled = true;
    btn.textContent = "验证中…";
    try {
        const r = await fetch("/api/seo/session", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password: pw.value }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
            err.textContent = j.error || "登录失败 HTTP " + r.status;
            err.hidden = false;
            pw.select();
            return;
        }
        pw.value = "";
        setMode(true);
        toast("欢迎回来，正在拉取全站数据", "ok");
        await boot();
    } catch (e) {
        err.textContent = "网络异常：" + (e as Error).message;
        err.hidden = false;
    } finally {
        btn.disabled = false;
        btn.textContent = "进入控制台";
    }
}

// ── 状态条 ──────────────────────────────────────────────────────
function status(text: string, kind: "ok" | "busy" | "bad" = "ok"): void {
    id("status-t").textContent = text;
    // 窄屏下文字被隐了，只留彩色圆点，完整状态放 title 里供悬停/长按查看
    id("status").title = text;
    const dot = document.querySelector("#status .sb-dot") as HTMLElement | null;
    if (dot) {
        const c = kind === "busy" ? "var(--amber)" : kind === "bad" ? "var(--red)" : "var(--green)";
        dot.style.background = c;
        dot.style.boxShadow = `0 0 8px ${c}`;
    }
}

function renderNotices(): void {
    const box = id("notices");
    clear(box);
    for (const n of NOTICES) {
        const d = el("div", "sb-notice");
        d.appendChild(el("span", "sb-notice-ic", "!"));
        d.appendChild(el("span", "sb-notice-t", n));
        const x = el("button", "sb-notice-x", "✕");
        x.addEventListener("click", () => d.remove());
        d.appendChild(x);
        box.appendChild(d);
    }
}

// ── 同步 ────────────────────────────────────────────────────────
function applyOverrides(): void {
    // 必须从 srcKw 重算，不能只在 r.kw 为空时写入：
    // 那样「清除登记」后 KV 已空而内存里还留着旧词，表格与计数都要等下一次
    // 同步才会还原——实测里这就是一个看着像没还原的缺陷。
    for (const r of ROWS) {
        const o = OVERRIDES[r.url];
        r.kw = r.srcKw || (o && o.keyword ? o.keyword : "");
    }
}

function reanalyse(): void {
    applyOverrides();
    analyse(ROWS, new Set(ROWS.filter(r => r.indexed).map(r => r.url)), SUFFIX);
    LIVE = liveRows(ROWS);
}

let INDEXED = new Set<string>();

async function boot(): Promise<void> {
    if (syncing) return;
    syncing = true;
    const btn = id<HTMLButtonElement>("btn-sync");
    btn.disabled = true;
    id("sync-ic").classList.add("sb-spin");
    NOTICES = [];
    renderNotices();
    status("同步中…", "busy");
    skeletonKpis();
    skeletonRows(id("tbody"), 8, COLS.length + 1);
    skeletonRows(id("tbody2"), 6, COLS.length + 1);
    try {
        await loadStore();
        const rep = await loadAll(s => status("同步中… " + s, "busy"));
        ROWS = rep.rows;
        INDEXED = rep.indexed;
        SUFFIX = rep.suffix;
        NOTICES = rep.notices;
        applyOverrides();
        analyse(ROWS, INDEXED, SUFFIX);
        LIVE = liveRows(ROWS);
        lastSync = Date.now();
        renderAll();
        status(`已同步 · ${ROWS.length} 行 · ${(rep.ms / 1000).toFixed(1)}s`, "ok");
        id("rail-sync").textContent = "上次同步 " + relTime(lastSync);
        toast(`同步完成：${LIVE.length} 个参与排名页面，${LIVE.filter(r => !r.missK).length} 个已定主攻词`, "ok");
    } catch (e) {
        const msg = (e as Error).message || String(e);
        status("同步失败", "bad");
        NOTICES = ["同步失败：" + msg];
        renderNotices();
        renderAll();
        toast("同步失败：" + msg, "bad");
        if (/会话已过期/.test(msg)) setMode(false);
    } finally {
        syncing = false;
        btn.disabled = false;
        id("sync-ic").classList.remove("sb-spin");
    }
}

async function loadStore(): Promise<void> {
    for (const key of ["targets", "overrides"]) {
        const r = await fetch("/api/seo/store?key=" + key, { credentials: "same-origin" });
        if (r.status === 401) throw new Error("会话已过期，请重新登录");
        if (!r.ok) {
            NOTICES.push(`${key} 读取失败 HTTP ${r.status}，本次按空处理`);
            continue;
        }
        const j = await r.json();
        if (j.warning) NOTICES.push(String(j.warning));
        if (key === "targets") TARGETS = Array.isArray(j.value) ? j.value : [];
        else OVERRIDES = j.value && typeof j.value === "object" ? j.value : {};
    }
}

async function putStore(key: string, value: unknown): Promise<boolean> {
    try {
        const r = await fetch("/api/seo/store?key=" + key, {
            method: "PUT",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(value),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
            toast("保存失败：" + (j.error || "HTTP " + r.status), "bad");
            if (r.status === 401) setMode(false);
            return false;
        }
        return true;
    } catch (e) {
        toast("保存失败：" + (e as Error).message, "bad");
        return false;
    }
}

async function saveOverride(url: string, keyword: string): Promise<boolean> {
    const next: Overrides = Object.assign({}, OVERRIDES);
    if (keyword) next[url] = { keyword: keyword };
    else delete next[url];
    if (!(await putStore("overrides", next))) return false;
    OVERRIDES = next;
    reanalyse();
    renderAll();
    return true;
}

// ── 视图 ────────────────────────────────────────────────────────
function switchView(v: ViewKey): void {
    view = v;
    for (const btn of document.querySelectorAll<HTMLElement>(".sb-nav-item[data-view]")) {
        btn.classList.toggle("on", btn.dataset.view === v);
    }
    for (const key of ["overview", "pages", "pool", "issues"] as ViewKey[]) {
        const sec = id("view-" + key);
        sec.hidden = key !== v;
        if (key === v) {
            sec.classList.remove("sb-reveal");
            void sec.offsetWidth;
            sec.classList.add("sb-reveal");
        }
    }
    id("view-title").textContent = VIEW_TITLE[v];
    id("scroll").scrollTop = 0;
    const q2 = id<HTMLInputElement>("q");
    q2.placeholder = v === "pool" ? "搜索池内关键词或备注" : "搜索关键词、标题或 URL";
    renderBulk();
}

function renderAll(): void {
    renderOverview({
        rows: ROWS,
        live: LIVE,
        targets: TARGETS,
        onIssue: key => {
            TS.issues.filter = key;
            TS.issues.type = "";
            switchView("issues");
            renderTable("issues");
        },
        onType: type => {
            TS.pages.type = type;
            TS.pages.filter = "live";
            switchView("pages");
            renderTable("pages");
        },
        onOpen: openByUrl,
    });
    id("nav-n-pages").textContent = String(ROWS.length);
    id("nav-n-pool").textContent = String(TARGETS.length);
    id("nav-n-issues").textContent = String(LIVE.filter(hasIssue).length);
    renderTable("pages");
    renderTable("issues");
    pool.render();
    renderBulk();
}

function openByUrl(url: string): void {
    const row = ROWS.find(r => r.url === url);
    if (!row) {
        toast("清单里没有这个页面，先同步一次", "warn");
        return;
    }
    openDrawer({
        row: row,
        rows: ROWS,
        overrides: OVERRIDES,
        saveOverride: saveOverride,
        onOpen: openByUrl,
    });
}

// ── 筛选 ────────────────────────────────────────────────────────
function filterDefs(which: TableKey): Array<{ key: string; label: string; n: number }> {
    if (which === "pages") {
        return [
            { key: "all", label: "全部", n: ROWS.length },
            { key: "live", label: "参与排名", n: LIVE.length },
            { key: "done", label: "已定词", n: LIVE.filter(r => !r.missK).length },
            { key: "todo", label: "待补词", n: LIVE.filter(r => r.missK).length },
            { key: "issue", label: "有问题", n: LIVE.filter(hasIssue).length },
            { key: "hidden", label: "刻意不收", n: ROWS.filter(r => r.noindex).length },
        ];
    }
    const defs = [{ key: "all", label: "全部问题", n: LIVE.filter(hasIssue).length }];
    for (const d of ISSUE_DEFS) {
        const n = LIVE.filter(r => (r as unknown as Record<string, boolean>)[d.key] === true).length;
        if (n > 0) defs.push({ key: d.key, label: d.label, n: n });
    }
    return defs;
}

function passFilter(r: Row, which: TableKey): boolean {
    const f = TS[which].filter;
    if (which === "issues") {
        if (!r.indexed || r.noindex) return false;
        if (f === "all") return hasIssue(r);
        return (r as unknown as Record<string, boolean>)[f] === true;
    }
    if (f === "all") return true;
    if (f === "live") return r.indexed && !r.noindex;
    if (f === "done") return r.indexed && !r.noindex && !r.missK;
    if (f === "todo") return r.indexed && !r.noindex && r.missK;
    if (f === "issue") return r.indexed && !r.noindex && hasIssue(r);
    if (f === "hidden") return r.noindex;
    return true;
}

function visibleRows(which: TableKey): Row[] {
    const st = TS[which];
    const q = query.trim().toLowerCase();
    const out = ROWS.filter(r => {
        if (!passFilter(r, which)) return false;
        if (st.type && r.type !== st.type) return false;
        if (!q) return true;
        return (r.kw + " " + r.allKw.join(" ") + " " + r.rendered + " " + r.desc + " " + r.url + " " + r.type)
            .toLowerCase().includes(q);
    });
    const k = st.sort;
    out.sort((a, b) => {
        const av = (a as unknown as Record<string, string | number>)[k];
        const bv = (b as unknown as Record<string, string | number>)[k];
        let c: number;
        if (typeof av === "number" && typeof bv === "number") c = av - bv;
        else c = String(av ?? "").localeCompare(String(bv ?? ""), "zh-CN");
        if (c === 0) c = a.url.localeCompare(b.url);
        return c * st.dir;
    });
    return out;
}

function loadSaved(): void {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        SAVED = raw ? (JSON.parse(raw) as SavedView[]) : [];
        if (!Array.isArray(SAVED)) SAVED = [];
    } catch {
        SAVED = [];
    }
}

function persistSaved(): void {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(SAVED));
    } catch {
        toast("浏览器拒绝了本地存储，视图无法保存", "warn");
    }
}

function renderFilters(which: TableKey): void {
    const box = id(which === "pages" ? "filters" : "filters2");
    clear(box);
    const st = TS[which];

    for (const d of filterDefs(which)) {
        const chip = el("button", "sb-chip" + (st.filter === d.key ? " on" : ""), d.label);
        chip.appendChild(el("span", "n", String(d.n)));
        chip.addEventListener("click", () => {
            st.filter = d.key;
            st.sel.clear();
            renderTable(which);
        });
        box.appendChild(chip);
    }

    const sep = el("span", "sb-tb-sep");
    box.appendChild(sep);

    const sel = el("select", "sb-select");
    const types = [...new Set(ROWS.map(r => r.type))].sort((a, b) => a.localeCompare(b, "zh-CN"));
    const opt0 = el("option", undefined, "全部类型");
    opt0.value = "";
    sel.appendChild(opt0);
    for (const t of types) {
        const o = el("option", undefined, t);
        o.value = t;
        sel.appendChild(o);
    }
    sel.value = st.type;
    sel.addEventListener("change", () => {
        st.type = sel.value;
        st.sel.clear();
        renderTable(which);
    });
    box.appendChild(sel);

    for (const v of SAVED.filter(x => x.view === which)) {
        const chip = el("span", "sb-chip sb-saved");
        const label = el("button", "sb-saved-name", "★ " + v.name);
        label.addEventListener("click", () => {
            st.filter = v.filter;
            st.type = v.type;
            st.sort = v.sort;
            st.dir = v.dir;
            query = v.q;
            id<HTMLInputElement>("q").value = v.q;
            st.sel.clear();
            renderTable(which);
            toast("已套用视图「" + v.name + "」", "info");
        });
        chip.appendChild(label);
        const x = el("button", "sb-saved-x", "✕");
        x.title = "删除这个视图";
        x.addEventListener("click", () => {
            const prev = SAVED.slice();
            SAVED = SAVED.filter(y => y.id !== v.id);
            persistSaved();
            renderTable(which);
            toast("已删除视图「" + v.name + "」", "info", {
                label: "撤销",
                run: () => {
                    SAVED = prev;
                    persistSaved();
                    renderTable(which);
                },
            });
        });
        chip.appendChild(x);
        box.appendChild(chip);
    }

    const add = el("button", "sb-chip sb-add-view", "＋ 保存当前视图");
    add.addEventListener("click", () => {
        const wrap = el("span", "sb-chip sb-view-form");
        const input = el("input");
        input.type = "text";
        input.placeholder = "视图名称";
        const def = filterDefs(which).find(d => d.key === st.filter);
        input.value = (def ? def.label : "自定义") + (st.type ? " · " + st.type : "");
        const ok = el("button", "sb-view-ok", "存");
        const commit = () => {
            const name = input.value.trim();
            if (!name) {
                input.focus();
                return;
            }
            SAVED.push({
                id: String(Date.now()),
                name: name,
                view: which,
                filter: st.filter,
                type: st.type,
                q: query,
                sort: st.sort,
                dir: st.dir,
            });
            persistSaved();
            renderTable(which);
            toast("视图「" + name + "」已保存在这台设备上", "ok");
        };
        ok.addEventListener("click", commit);
        input.addEventListener("keydown", e => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") renderTable(which);
        });
        wrap.appendChild(input);
        wrap.appendChild(ok);
        add.replaceWith(wrap);
        input.focus();
        input.select();
    });
    box.appendChild(add);

    const count = el("span", "sb-tb-count");
    count.id = which === "pages" ? "count-pages" : "count-issues";
    box.appendChild(count);
}

// ── 表格 ────────────────────────────────────────────────────────
function lenBar(len: number, max: number, min: number): HTMLElement {
    const wrap = el("div");
    const color = len === 0 ? "var(--red)" : len > max ? "var(--red)" : len < min ? "var(--amber)" : "var(--green)";
    const t = el("div", "sb-len", len === 0 ? "未填写" : len + " 字符");
    t.style.color = len === 0 || len > max ? "var(--red)" : "var(--txt-3)";
    wrap.appendChild(t);
    const bar = el("div", "sb-len-bar");
    const fill = el("i");
    fill.style.background = color;
    fill.style.width = Math.min(100, (len / max) * 100) + "%";
    bar.appendChild(fill);
    wrap.appendChild(bar);
    return wrap;
}

function scoreBadge(r: Row): HTMLElement {
    const c = r.score >= 90 ? "var(--green)" : r.score >= 60 ? "var(--amber)" : "var(--red)";
    const s = el("div", "sb-score");
    s.style.background = `conic-gradient(${c} ${r.score * 3.6}deg, #222a37 0deg)`;
    const inner = el("b", undefined, String(r.score));
    inner.style.color = c;
    s.appendChild(inner);
    s.title = "健康分 " + r.score + " / 100（关键词 30 · 标题 30 · 描述 30 · 不抢词 10）";
    return s;
}

function renderHead(which: TableKey): void {
    const tr = id(which === "pages" ? "thead" : "thead2");
    clear(tr);
    const st = TS[which];
    const th0 = el("th", "sb-th-check");
    const all = el("input");
    all.type = "checkbox";
    all.title = "全选当前结果";
    all.addEventListener("click", e => e.stopPropagation());
    all.addEventListener("change", () => {
        const rows = visibleRows(which);
        if (all.checked) for (const r of rows) st.sel.add(r.url);
        else st.sel.clear();
        renderTable(which);
    });
    th0.appendChild(all);
    tr.appendChild(th0);

    for (const c of COLS) {
        const th = el("th", st.sort === c.key ? "sorted" : "");
        th.appendChild(document.createTextNode(c.label));
        th.appendChild(el("span", "sb-sort", st.sort === c.key ? (st.dir > 0 ? "↑" : "↓") : "↕"));
        th.addEventListener("click", () => {
            if (st.sort === c.key) st.dir = -st.dir;
            else {
                st.sort = c.key;
                st.dir = 1;
            }
            renderTable(which);
        });
        tr.appendChild(th);
    }
}

function renderTable(which: TableKey): void {
    renderFilters(which);
    renderHead(which);
    const st = TS[which];
    const rows = visibleRows(which);
    const tb = id(which === "pages" ? "tbody" : "tbody2");
    clear(tb);

    const count = document.getElementById(which === "pages" ? "count-pages" : "count-issues");
    if (count) count.textContent = `${rows.length} 行 / 共 ${ROWS.length}`;

    const checkAll = document.querySelector<HTMLInputElement>(
        (which === "pages" ? "#thead" : "#thead2") + " input[type=checkbox]",
    );
    if (checkAll) {
        checkAll.checked = rows.length > 0 && rows.every(r => st.sel.has(r.url));
        checkAll.indeterminate = !checkAll.checked && rows.some(r => st.sel.has(r.url));
    }

    if (!ROWS.length) {
        const tr = el("tr");
        const td = el("td");
        td.colSpan = COLS.length + 1;
        td.appendChild(emptyBlock("还没有数据", "点右上角「同步数据」，从内容库与线上交付页面拉一份全表"));
        tr.appendChild(td);
        tb.appendChild(tr);
        renderBulk();
        return;
    }
    if (!rows.length) {
        const tr = el("tr");
        const td = el("td");
        td.colSpan = COLS.length + 1;
        td.appendChild(emptyBlock(
            which === "issues" ? "这个筛选下没有问题" : "没有匹配的页面",
            which === "issues" ? "换一个诊断项，或回到「全部问题」" : "换个筛选条件，或清空搜索框",
        ));
        tr.appendChild(td);
        tb.appendChild(tr);
        renderBulk();
        return;
    }

    for (const r of rows) {
        const tr = el("tr");
        if (st.sel.has(r.url)) tr.classList.add("picked");
        tr.addEventListener("click", () => openByUrl(r.url));

        const td0 = el("td", "sb-td-check");
        const cb = el("input");
        cb.type = "checkbox";
        cb.checked = st.sel.has(r.url);
        cb.addEventListener("click", e => e.stopPropagation());
        cb.addEventListener("change", () => {
            if (cb.checked) st.sel.add(r.url);
            else st.sel.delete(r.url);
            tr.classList.toggle("picked", cb.checked);
            renderBulk();
            const head = document.querySelector<HTMLInputElement>(
                (which === "pages" ? "#thead" : "#thead2") + " input[type=checkbox]",
            );
            if (head) {
                const vis = visibleRows(which);
                head.checked = vis.every(x => st.sel.has(x.url));
                head.indeterminate = !head.checked && vis.some(x => st.sel.has(x.url));
            }
        });
        td0.appendChild(cb);
        tr.appendChild(td0);

        // 核心关键词
        const tdK = el("td", "sb-c-kw");
        if (r.kw) {
            tdK.appendChild(el("div", undefined, r.kw));
            const ov = OVERRIDES[r.url];
            if (ov && ov.keyword && !r.allKw.length) {
                tdK.appendChild(el("span", "sb-pill p-info", "看板登记"));
            }
            if (r.allKw.length > 1) {
                tdK.appendChild(el("span", "sb-pill p-mute", "+" + (r.allKw.length - 1) + " 个副词"));
            }
        } else {
            tdK.appendChild(el("span", "sb-missing", "— 待补主攻词"));
        }
        tr.appendChild(tdK);

        // 描述
        const tdD = el("td", "sb-c-desc");
        tdD.appendChild(el("div", "sb-clamp2", r.desc || "（未填写 meta 描述）"));
        tdD.appendChild(lenBar(r.descLen, 160, 70));
        tr.appendChild(tdD);

        // 标题
        const tdT = el("td", "sb-c-title");
        tdT.appendChild(el("div", "sb-clamp2", r.rendered || "（无标题）"));
        tdT.appendChild(lenBar(r.titleLen, 60, 25));
        tr.appendChild(tdT);

        // 类型
        const tdTy = el("td", "sb-c-type");
        const pill = el("span", "sb-pill", r.type);
        const tc = typeColor(r.type);
        pill.style.color = tc;
        pill.style.borderColor = `color-mix(in srgb, ${tc} 34%, transparent)`;
        pill.style.background = `color-mix(in srgb, ${tc} 10%, transparent)`;
        tdTy.appendChild(pill);
        tr.appendChild(tdTy);

        // 状态
        const tdS = el("td", "sb-c-state");
        const line = el("div", "sb-state-line");
        line.appendChild(scoreBadge(r));
        const pills = el("div", "sb-state-pills");
        if (r.noindex) pills.appendChild(el("span", "sb-pill p-mute", "noindex"));
        else if (r.lang !== "en") pills.appendChild(el("span", "sb-pill p-mute", "停放翻译 " + r.lang));
        else if (!r.indexed) pills.appendChild(el("span", "sb-pill p-warn", "未进 sitemap"));
        if (r.clash) pills.appendChild(el("span", "sb-pill p-clash", "抢词"));
        if (r.missK) pills.appendChild(el("span", "sb-pill p-warn", "缺词"));
        if (r.missD) pills.appendChild(el("span", "sb-pill p-bad", "缺描述"));
        if (r.longT) pills.appendChild(el("span", "sb-pill p-warn", "标题超长"));
        if (r.longD) pills.appendChild(el("span", "sb-pill p-warn", "描述超长"));
        if (r.shortT) pills.appendChild(el("span", "sb-pill p-info", "标题偏短"));
        if (r.shortD) pills.appendChild(el("span", "sb-pill p-info", "描述偏短"));
        if (!pills.children.length) pills.appendChild(el("span", "sb-pill p-ok", "达标"));
        line.appendChild(pills);
        tdS.appendChild(line);
        tr.appendChild(tdS);

        // 地址
        const tdU = el("td", "sb-c-url");
        // 在每个 / 与 - 后插零宽空格，给断行一个合法落点；
        // 不插的话 break-all 会把 /interactive-guides/ 切成「/interactive-g uides/」。
        // 复制与导出用的是 r.url 原串，不会带上这些零宽字符。
        tdU.appendChild(el("div", undefined, r.url.replace(/([/-])/g, "$1\u200B")));
        tdU.title = ORIGIN + r.url;
        tr.appendChild(tdU);

        tb.appendChild(tr);
    }
    renderBulk();
}

// ── 批量操作条 ──────────────────────────────────────────────────
function renderBulk(): void {
    let bar = document.getElementById("bulk");
    const st = TS[view === "issues" ? "issues" : "pages"];
    const n = view === "pages" || view === "issues" ? st.sel.size : 0;
    if (!n) {
        if (bar) bar.remove();
        return;
    }
    if (!bar) {
        bar = el("div", "sb-bulk");
        bar.id = "bulk";
        document.body.appendChild(bar);
    }
    clear(bar);
    bar.appendChild(el("b", undefined, `已选 ${n} 个页面`));
    const ex = el("button", "sb-btn sb-btn-gold", "导出所选 CSV");
    ex.addEventListener("click", () => exportCsv(true));
    bar.appendChild(ex);
    const cp = el("button", "sb-btn", "复制 URL");
    cp.addEventListener("click", async () => {
        const urls = [...st.sel].map(u => ORIGIN + u).join("\n");
        const ok = await copyText(urls);
        toast(ok ? `已复制 ${n} 个地址` : "复制失败", ok ? "ok" : "bad");
    });
    bar.appendChild(cp);
    const kw = el("button", "sb-btn", "复制主攻词");
    kw.addEventListener("click", async () => {
        const list = ROWS.filter(r => st.sel.has(r.url) && r.kw).map(r => r.kw);
        if (!list.length) {
            toast("所选页面都还没有主攻词", "warn");
            return;
        }
        const ok = await copyText(list.join("\n"));
        toast(ok ? `已复制 ${list.length} 个词` : "复制失败", ok ? "ok" : "bad");
    });
    bar.appendChild(kw);
    const x = el("button", "sb-btn sb-btn-ghost", "取消选择");
    x.addEventListener("click", () => {
        st.sel.clear();
        renderTable(view === "issues" ? "issues" : "pages");
    });
    bar.appendChild(x);
}

function exportCsv(selected: boolean): void {
    if (!ROWS.length) {
        toast("还没有数据，先同步一次", "warn");
        return;
    }
    const st = TS[view === "issues" ? "issues" : "pages"];
    let list: Row[];
    if (selected && st.sel.size) list = ROWS.filter(r => st.sel.has(r.url));
    else if (view === "pages" || view === "issues") list = visibleRows(view);
    else list = ROWS;
    const head = ["核心关键词", "关键词描述", "SEO 标题（渲染后）", "标题字符数", "描述字符数",
        "页面类型", "页面地址", "全部关键词", "是否参与排名", "健康分", "问题"];
    const body = list.map(r => {
        const flags: string[] = [];
        for (const d of ISSUE_DEFS) {
            if ((r as unknown as Record<string, boolean>)[d.key]) flags.push(d.label);
        }
        return [r.kw, r.desc, r.rendered, r.titleLen, r.descLen, r.type, ORIGIN + r.url,
        r.allKw.join(" | "), r.indexed && !r.noindex ? "是" : "否", r.score, flags.join(" / ")];
    });
    download(`meiyu-seo-${selected ? "selected" : view}.csv`, toCsv(head, body), "text/csv;charset=utf-8");
    toast(`已导出 ${list.length} 行`, "ok");
}

// ── 关键词池 ────────────────────────────────────────────────────
const pool = initPool({
    getTargets: () => TARGETS,
    getRows: () => ROWS,
    getQuery: () => query,
    commit: async (next, msg) => {
        if (!(await putStore("targets", next))) return false;
        TARGETS = next;
        renderAll();
        if (msg) toast(msg, "ok");
        return true;
    },
    openRow: openByUrl,
});

// ── 事件 ────────────────────────────────────────────────────────
id("btn-login").addEventListener("click", () => void login());
id("pw").addEventListener("keydown", e => {
    if ((e as KeyboardEvent).key === "Enter") void login();
});
id("btn-logout").addEventListener("click", async () => {
    await fetch("/api/seo/session", { method: "DELETE", credentials: "same-origin" });
    setMode(false);
    toast("已退出，会话凭证已作废", "info");
});
id("btn-sync").addEventListener("click", () => void boot());
id("btn-csv").addEventListener("click", () => exportCsv(false));

for (const btn of document.querySelectorAll<HTMLElement>(".sb-nav-item[data-view]")) {
    btn.addEventListener("click", () => switchView(btn.dataset.view as ViewKey));
}

const onSearch = debounce(() => {
    if (view === "pool") pool.render();
    else if (view === "pages" || view === "issues") renderTable(view);
    else {
        // 总览下搜索直接跳到清单，否则输入框看着像坏了
        switchView("pages");
        renderTable("pages");
    }
}, 160);
id<HTMLInputElement>("q").addEventListener("input", e => {
    query = (e.target as HTMLInputElement).value;
    onSearch();
});

document.addEventListener("keydown", e => {
    const t = e.target as HTMLElement | null;
    const typing = !!t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if (e.key === "/" && !typing && authed) {
        e.preventDefault();
        id<HTMLInputElement>("q").focus();
        return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && authed) {
        e.preventDefault();
        id<HTMLInputElement>("q").focus();
        return;
    }
    if (e.key === "Escape") {
        if (drawerOpen()) {
            closeDrawer();
            return;
        }
        if (typing && t && t.id === "q") {
            (t as HTMLInputElement).value = "";
            query = "";
            onSearch();
            t.blur();
            return;
        }
        const st = TS[view === "issues" ? "issues" : "pages"];
        if (st.sel.size) {
            st.sel.clear();
            if (view === "pages" || view === "issues") renderTable(view);
            else renderBulk();
        }
    }
});

window.setInterval(() => {
    if (lastSync && authed) id("rail-sync").textContent = "上次同步 " + relTime(lastSync);
}, 30000);

// ── 启动 ────────────────────────────────────────────────────────
(async () => {
    loadSaved();
    renderHead("pages");
    renderHead("issues");
    switchView("overview");
    let ok = false;
    try {
        ok = await whoami();
    } catch {
        ok = false;
    }
    setMode(ok);
    if (ok) {
        status("已登录", "ok");
        await boot();
    }
})();