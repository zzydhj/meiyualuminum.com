/**
 * seoBoard.ts — /seo-board/ 控制台的主控
 *
 * 分工：取数与判定在 seoBoardData，意图判定在 seoBoardIntent，总览图表在 seoBoardCharts，
 * 详情抽屉在 seoBoardDrawer，批量新增与导入导出在 seoBoardEdit，
 * 这里只管会话、视图状态、台账表格与事件。
 *
 * 页面清单是**统一台账**，也是唯一的编辑面：一行一个词，加号插一行直接打字，
 * 双击词就地改，勾选后批量删除——像 Excel 一样。已做内容的右侧显示真实标题与描述，
 * 待补的显示「待补充内容」，两者在同一张表里从上往下排，用底部分页条翻页。
 *
 * 为什么没有独立的关键词池：池子是清单还是「页面表」时的产物，那时没写页面的词
 * 没有行可放。合并成台账后它就成了同一份数据的第二个编辑入口：删池子里的词，
 * 台账那行也跟着没，还要多一步同步。一个表能做的事不要两个地方做。
 *
 * 打开不等于同步：先读 IndexedDB 快照零网络出全表，同步是显式动作。内容库长到
 * 几万行时，分页代理 + 真实进度条把「要等多久」变成看得见的数字，而不是一句「同步中」。
 *
 * 三条不能破的线：
 *   1. 客户端不出现 Supabase 地址与 key —— 那把 publishable key 对四张表有
 *      UPDATE/DELETE 权限，读库一律走 /api/seo/db 鉴权代理。
 *   2. 所有指标从真实行算出来，不编排名、不编搜索量、不编历史曲线。
 *   3. 看板不写业务表。删一个规划词 = 删 KV 里的一条；真实页面只能「收起」，
 *      不能删——否则一个多选删除就能把线上产品抹掉。
 */

import { clear, copyText, debounce, download, el, id, relTime, toCsv, toast } from "./seoBoardKit";
import {
    DEFAULT_SUFFIX, DESC_MAX, DESC_MIN, ISSUE_DEFS, ORIGIN, STATE_LABEL, STATE_ORDER,
    TITLE_MAX, TITLE_MIN, analyse, buildLedger, entryIssue, fetchSitemapPaths, hasIssue,
    liveRows, loadAll, normKw, typeColor,
} from "./seoBoardData";
import type { LedgerEntry, Overrides, Row, SyncMode, Target } from "./seoBoardData";
import { INTENTS, guessIntent, intentColor, intentHint, intentLabel, isIntentKey } from "./seoBoardIntent";
import { clearSnap, readSnap, writeSnap } from "./seoBoardCache";
import { emptyBlock, renderOverview, skeletonKpis, skeletonRows } from "./seoBoardCharts";
import { closeDrawer, drawerOpen, openDrawer } from "./seoBoardDrawer";
import { closeModal, initEdit, modalOpen } from "./seoBoardEdit";

type ViewKey = "overview" | "pages" | "issues";
type TableKey = "pages" | "issues";

type TableState = {
    filter: string;
    type: string;
    intent: string;
    sort: string;
    dir: number;
    page: number;
    sel: Set<string>;
    /** Shift 连选的锚点（上一次普通点击的条目 key），跟 Windows 资源管理器一样。 */
    anchor: string;
    /** 选区的活动端：Shift 点 / Shift+↑↓ 移动的是它，锚点不动。 */
    focus: string;
};

type SavedView = {
    id: string; name: string; view: TableKey;
    filter: string; type: string; intent: string; q: string; sort: string; dir: number;
};

const VIEW_TITLE: Record<ViewKey, string> = {
    overview: "总览",
    pages: "页面清单",
    issues: "问题诊断",
};

// 一行一条，全部单行省略。宽度用 colgroup 固定，表格永远铺满可用宽度。
// 关键词列拿最大份额：这张表的用途就是「一眼从上往下看完所有词」，
// 18% 时 aluminum honeycomb panel for curtain wall 这类长词会被截掉尾巴。
// 加了意图列后标题 / 描述各让出 3%，关键词列的 26% 不动。
const COLS: Array<{ key: string; label: string; w: string }> = [
    { key: "kw", label: "关键词", w: "26%" },
    { key: "state", label: "状态", w: "76px" },
    { key: "intent", label: "搜索意图", w: "86px" },
    { key: "title", label: "SEO 标题（渲染后）", w: "16%" },
    { key: "desc", label: "关键词描述", w: "16%" },
    { key: "type", label: "页面类型", w: "78px" },
    { key: "titleLen", label: "字符 T/D", w: "62px" },
    { key: "url", label: "页面地址", w: "auto" },
];
const NCOL = COLS.length + 2;

// 列宽拖动：每列的最小宽度，防止拖到连标题都放不下。
// 勾选 / 序号两列不参与拖动：冻结列的 left 偏移（0 / 32 / 72）依赖它们的固定像素宽。
const COL_MIN: Record<string, number> = {
    kw: 120, state: 60, intent: 70, title: 110, desc: 110, type: 60, titleLen: 52, url: 120,
};
/** 用户拖过的列宽（px），存偏好里，下次打开还在。没拖过的列用 COLS 默认值。 */
let COLW: Record<string, number> = {};

// 意图排序按「离下单多近」而不是中文拼音：询价 → 对比 → 指南 → 安装 → 规格 → 科普 → 维护 → 场景。
const INTENT_RANK: Record<string, number> = Object.fromEntries(INTENTS.map((d, i) => [d.key, i]));

let ROWS: Row[] = [];
let LIVE: Row[] = [];
let LEDGER: LedgerEntry[] = [];
let TARGETS: Target[] = [];
let OVERRIDES: Overrides = {};
let NOTICES: string[] = [];
let SUFFIX = DEFAULT_SUFFIX;
let SUFFIX_VERIFIED = false;
let INDEXED = new Set<string>();
/** 从台账里收起的页面 URL。只影响看板显示，不动线上页面，随时可恢复。 */
let HIDDEN = new Set<string>();
let showHidden = false;
/** 正在表里直接打字的新行 / 编辑行。null = 没有在编辑。 */
let DRAFT: { key: string; kw: string; note: string; intent: string } | null = null;
let lastSync = 0;
let lastMs = 0;
let lastMode: SyncMode = "full";
/** 当前表来自本地快照而不是本次同步——状态条与提示条都要如实说明 */
let cached = false;
let syncMode: SyncMode = "fast";
let syncing = false;
let authed = false;
let view: ViewKey = "overview";
let query = "";
let pageSize = 100;
let rowH = 32;

const TS: Record<TableKey, TableState> = {
    pages: { filter: "all", type: "", intent: "", sort: "state", dir: 1, page: 1, sel: new Set(), anchor: "", focus: "" },
    issues: { filter: "all", type: "", intent: "", sort: "titleLen", dir: -1, page: 1, sel: new Set(), anchor: "", focus: "" },
};

let SAVED: SavedView[] = [];
const SAVE_KEY = "seob.views.v1";
const PREF_KEY = "seob.prefs.v1";

// 构建标识由 seo-board.astro 在 frontmatter 里打在 #app 上。它是预渲染页，
// 所以这个值每次构建固定、每次部署变化——正好用来判断快照里的静态页行能不能信。
const BUILD = id("app").dataset.build || "dev";

// ── 会话 ────────────────────────────────────────────────────────
async function whoami(): Promise<boolean> {
    const r = await fetch("/api/seo/session", { credentials: "same-origin" });
    return (await r.json()).authed === true;
}

function setMode(ok: boolean): void {
    authed = ok;
    id("login").hidden = ok;
    id("app").hidden = !ok;
    if (!ok) {
        ROWS = []; LIVE = []; LEDGER = []; TARGETS = []; OVERRIDES = {}; NOTICES = [];
        HIDDEN = new Set();
        DRAFT = null;
        cached = false;
        lastSync = 0;
        TS.pages.sel.clear();
        TS.issues.sel.clear();
        TS.pages.anchor = TS.pages.focus = "";
        TS.issues.anchor = TS.issues.focus = "";
        closeDrawer();
        closeModal();
        id("pager").hidden = true;
        id("cache-bar").hidden = true;
        void loginStats();
        window.setTimeout(() => id<HTMLInputElement>("pw").focus(), 80);
    }
}

async function loginStats(): Promise<void> {
    // sitemap 是公开端点，未登录也能读，登录页那个数字因此是真的而不是占位
    try {
        id("lg-a").textContent = String((await fetchSitemapPaths()).size);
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
            method: "POST", credentials: "same-origin",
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
        toast("已登录", "ok");
        await openBoard();
    } catch (e) {
        err.textContent = "网络异常：" + (e as Error).message;
        err.hidden = false;
    } finally {
        btn.disabled = false;
        btn.textContent = "登录";
    }
}

// ── 状态条与提示 ────────────────────────────────────────────────
function status(text: string, kind: "ok" | "busy" | "bad" = "ok"): void {
    id("status-t").textContent = text;
    id("status").title = text;
    const dot = document.querySelector("#status .sb-dot") as HTMLElement | null;
    if (dot) {
        const c = kind === "busy" ? "var(--amber)" : kind === "bad" ? "var(--red)" : "var(--green)";
        dot.style.background = c;
        dot.style.boxShadow = `0 0 0 3px color-mix(in srgb, ${c} 18%, transparent)`;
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
function rebuild(): void {
    // 必须从 srcKw 重算：只在 r.kw 为空时写入的话，「清除登记」后 KV 已空而
    // 内存里还留着旧词，表格与计数要等下一次同步才还原。
    for (const r of ROWS) {
        const o = OVERRIDES[r.url];
        r.kw = r.srcKw || (o && o.keyword ? o.keyword : "");
    }
    analyse(ROWS, INDEXED, SUFFIX);
    LIVE = liveRows(ROWS);
    LEDGER = buildLedger(ROWS, TARGETS, OVERRIDES);
    // 收起只影响台账显示。总览的口径跟着一起变，否则两处数字对不上账。
    if (!showHidden && HIDDEN.size) LEDGER = LEDGER.filter(e => !(e.row && HIDDEN.has(e.url)));
}

function setProgress(frac?: number): void {
    const bar = id("sync-prog");
    bar.hidden = false;
    const pct = typeof frac === "number" ? Math.max(0, Math.min(1, frac)) * 100 : 0;
    id("sync-prog-i").style.width = pct.toFixed(1) + "%";
}

function renderCacheBar(): void {
    const bar = id("cache-bar");
    if (!cached || !lastSync) {
        bar.hidden = true;
        return;
    }
    bar.hidden = false;
    id("cache-t").textContent = `本地缓存 · ${LEDGER.length} 条词 · 同步于 ${relTime(lastSync)}`;
    id("cache-s").textContent =
        `上次${lastMode === "fast" ? "快速" : "完整"}同步，用了 ${(lastMs / 1000).toFixed(1)} 秒。`
        + "这张表读的是本地缓存，不联网；内容有更新点「同步数据」，改过页面源码就选「完整」。";
}

/** 打开看板：有快照就零网络出全表，没快照才同步一次。 */
async function openBoard(): Promise<void> {
    status("读取本地缓存…", "busy");
    const snap = await readSnap();
    let storeNotes: string[] = [];
    try {
        storeNotes = await loadStore();
    } catch (e) {
        const msg = (e as Error).message || String(e);
        if (/会话已过期/.test(msg)) { setMode(false); return; }
        storeNotes = ["人工登记读取失败：" + msg + "，本次按空处理"];
    }
    if (snap) {
        ROWS = snap.rows;
        INDEXED = new Set(snap.indexed);
        SUFFIX = snap.suffix || DEFAULT_SUFFIX;
        SUFFIX_VERIFIED = snap.suffixVerified === true;
        NOTICES = [...(snap.notices || []), ...storeNotes];
        lastSync = snap.at;
        lastMs = snap.ms || 0;
        lastMode = snap.mode === "fast" ? "fast" : "full";
        cached = true;
        rebuild();
        renderAll();
        renderNotices();
        renderCacheBar();
        status(`本地缓存 · ${LEDGER.length} 条词 · ${relTime(lastSync)}`, "ok");
        id("rail-sync").textContent = "上次同步 " + relTime(lastSync);
        if (snap.build !== BUILD) {
            // 站点重新构建过：静态页的 title / description 可能变了，快照里那部分不可信。
            // 先把表铺出来再跑完整同步，业主不用对着空表等。
            toast("页面刚部署过，正在重读静态页", "info");
            await sync("full");
        }
        return;
    }
    // 第一次打开没快照，静态页必须真抓一遍，之后才有得复用
    await sync("full");
}

async function sync(mode: SyncMode): Promise<void> {
    if (syncing) return;
    syncing = true;
    const btn = id<HTMLButtonElement>("btn-sync");
    const btn2 = id<HTMLButtonElement>("btn-cache-sync");
    btn.disabled = true;
    btn2.disabled = true;
    id("sync-ic").classList.add("sb-spin");
    // 已有表就不打骨架：同步是在旧表上更新，不应该把业主正在看的东西抹掉
    if (!ROWS.length) {
        skeletonKpis();
        skeletonRows(id("tbody"), 12, NCOL);
        skeletonRows(id("tbody2"), 8, NCOL);
    }
    setProgress(0);
    status("同步中…", "busy");
    try {
        const storeNotes = await loadStore();
        const rep = await loadAll((s, f) => {
            status("同步中… " + s, "busy");
            setProgress(f);
        }, { mode: mode, prev: ROWS, suffix: SUFFIX, suffixVerified: SUFFIX_VERIFIED });
        ROWS = rep.rows;
        INDEXED = rep.indexed;
        SUFFIX = rep.suffix;
        SUFFIX_VERIFIED = rep.suffixVerified;
        NOTICES = [...storeNotes, ...rep.notices];
        lastSync = Date.now();
        lastMs = rep.ms;
        lastMode = rep.mode;
        cached = false;
        rebuild();
        const saved = await writeSnap({
            at: lastSync, mode: rep.mode, build: BUILD, ms: rep.ms,
            suffix: rep.suffix, suffixVerified: rep.suffixVerified,
            rows: ROWS, indexed: [...INDEXED], notices: rep.notices,
        });
        if (!saved) {
            NOTICES.push("本地缓存没存下（浏览器隐私模式或空间不够），下次打开会重新同步一次");
        }
        renderAll();
        renderNotices();
        renderCacheBar();
        status(`已同步 · ${LEDGER.length} 条词 · ${(rep.ms / 1000).toFixed(1)}s`, "ok");
        id("rail-sync").textContent = "上次同步 " + relTime(lastSync);
        const todo = LEDGER.filter(e => e.state === "todo").length;
        toast(
            `同步完成：${LEDGER.length} 条词（待补 ${todo}）· 内容库 ${rep.dbRows} 行`
            + ` · 线上页面抓 ${rep.htmlFetched} 复用 ${rep.htmlReused}`,
            "ok",
        );
    } catch (e) {
        const msg = (e as Error).message || String(e);
        status("同步失败", "bad");
        NOTICES = ["同步失败：" + msg + (ROWS.length ? "（表里仍是上一次的数据）" : "")];
        renderNotices();
        renderAll();
        toast("同步失败：" + msg, "bad");
        if (/会话已过期/.test(msg)) setMode(false);
    } finally {
        syncing = false;
        btn.disabled = false;
        btn2.disabled = false;
        id("sync-ic").classList.remove("sb-spin");
        id("sync-prog").hidden = true;
    }
}

async function loadStore(): Promise<string[]> {
    const notes: string[] = [];
    for (const key of ["targets", "overrides", "hidden"]) {
        // 重试一次：实测过 dev 重编译的瞬间 store 读失败，台账会少掉全部规划词，
        // 只留一条小 notice——三种状态缺一种对客户来说就是数据丢了。
        let r: Response | null = null;
        for (let i = 0; i < 2; i++) {
            r = await fetch("/api/seo/store?key=" + key, { credentials: "same-origin" });
            if (r.ok || r.status === 401) break;
            await new Promise(s => setTimeout(s, 350));
        }
        if (!r) continue;
        if (r.status === 401) throw new Error("会话已过期，请重新登录");
        if (!r.ok) {
            notes.push(`${key} 读取失败 HTTP ${r.status}，本次按空处理`);
            continue;
        }
        const j = await r.json();
        if (j.warning) notes.push(String(j.warning));
        if (key === "targets") TARGETS = Array.isArray(j.value) ? j.value : [];
        else if (key === "hidden") HIDDEN = new Set(Array.isArray(j.value) ? j.value.map(String) : []);
        else OVERRIDES = j.value && typeof j.value === "object" ? j.value : {};
    }
    return notes;
}

async function putStore(key: string, value: unknown): Promise<boolean> {
    try {
        const r = await fetch("/api/seo/store?key=" + key, {
            method: "PUT", credentials: "same-origin",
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
    // 必须合并而不是整个重写：同一个 URL 下还挂着人工改判的意图，
    // 直接 next[url] = { keyword } 会把意图静默抹掉。
    const cur = Object.assign({}, next[url]);
    if (keyword) cur.keyword = keyword;
    else delete cur.keyword;
    if (cur.keyword || cur.note || cur.intent) next[url] = cur;
    else delete next[url];
    if (!(await putStore("overrides", next))) return false;
    OVERRIDES = next;
    rebuild();
    renderAll();
    return true;
}

// ── 搜索意图改判 ──────────────────────────────────
// 有页面的词落 overrides[url].intent，还没页面的池词落 targets[i].intent。
// 两边都不动内容库，与「后台改了但线上没变」的错觉划清界限。
async function saveIntent(entries: LedgerEntry[], key: string): Promise<void> {
    if (!entries.length) return;
    const urls = new Set(entries.filter(e => e.row).map(e => e.row!.url));
    const words = new Set(entries.filter(e => !e.row).map(e => normKw(e.kw)));

    let okAll = true;
    if (urls.size) {
        const next: Overrides = Object.assign({}, OVERRIDES);
        for (const u of urls) {
            const cur = Object.assign({}, next[u]);
            if (key) cur.intent = key;
            else delete cur.intent;
            if (cur.keyword || cur.note || cur.intent) next[u] = cur;
            else delete next[u];
        }
        if (await putStore("overrides", next)) OVERRIDES = next;
        else okAll = false;
    }
    if (words.size) {
        const next = TARGETS.map(t => {
            if (!words.has(normKw(t.kw))) return t;
            const c: Target = Object.assign({}, t);
            if (key) c.intent = key;
            else delete c.intent;
            return c;
        });
        if (await putStore("targets", next)) TARGETS = next;
        else okAll = false;
    }
    if (!okAll) return;
    rebuild();
    renderAll();
    toast(
        (key ? `已改判为「${intentLabel(key)}」` : "已回到自动判定")
        + (entries.length > 1 ? ` · 共 ${entries.length} 条` : ""),
        "ok",
    );
}

let intentMenu: HTMLElement | null = null;

function closeIntentMenu(): void {
    if (!intentMenu) return;
    intentMenu.remove();
    intentMenu = null;
    document.removeEventListener("mousedown", onIntentOutside, true);
}

function onIntentOutside(ev: MouseEvent): void {
    if (intentMenu && !intentMenu.contains(ev.target as Node)) closeIntentMenu();
}

function openIntentMenu(anchor: HTMLElement, entries: LedgerEntry[]): void {
    closeIntentMenu();
    const first = entries[0];
    const m = el("div", "sb-imenu");
    m.appendChild(el("div", "sb-imenu-h",
        entries.length > 1 ? `批量改判 ${entries.length} 条` : "改判搜索意图"));
    if (entries.length === 1) {
        m.appendChild(el("div", "sb-imenu-why", first.intentWhy));
    }

    const add = (key: string, label: string, hint: string, color: string, on: boolean) => {
        const b = el("button", "sb-imenu-i" + (on ? " on" : ""));
        const dot = el("i");
        dot.style.background = color;
        b.appendChild(dot);
        const t = el("span");
        t.appendChild(el("b", undefined, label));
        t.appendChild(el("em", undefined, hint));
        b.appendChild(t);
        b.addEventListener("click", () => {
            closeIntentMenu();
            void saveIntent(entries, key);
        });
        m.appendChild(b);
    };

    const auto = guessIntent(first.kw, first.url);
    add("", "自动判定", "当前规则得出：" + intentLabel(auto.key), "var(--ink-3)",
        entries.length === 1 && !first.intentManual);
    for (const d of INTENTS) {
        add(d.key, d.label, d.hint, d.color,
            entries.length === 1 && first.intentManual && first.intent === d.key);
    }

    document.body.appendChild(m);
    // 贴边时翻到锚点上方，不让菜单被视口切掉
    const r = anchor.getBoundingClientRect();
    const mw = m.offsetWidth;
    const mh = m.offsetHeight;
    let top = r.bottom + 6;
    if (top + mh > window.innerHeight - 12) top = Math.max(12, r.top - mh - 6);
    m.style.left = Math.max(12, Math.min(r.left, window.innerWidth - mw - 12)) + "px";
    m.style.top = top + "px";
    intentMenu = m;
    // 下一拍再装外部点击监听，否则开菜单的那一下 mousedown 会立刻把它关掉
    window.setTimeout(() => document.addEventListener("mousedown", onIntentOutside, true), 0);
}

// ── 视图 ────────────────────────────────────────────────────────
function switchView(v: ViewKey): void {
    view = v;
    for (const btn of document.querySelectorAll<HTMLElement>(".sb-nav-item[data-view]")) {
        btn.classList.toggle("on", btn.dataset.view === v);
    }
    for (const key of ["overview", "pages", "issues"] as ViewKey[]) {
        const sec = id("view-" + key);
        sec.hidden = key !== v;
        if (key === v) {
            sec.classList.remove("sb-reveal");
            void sec.offsetWidth;
            sec.classList.add("sb-reveal");
        }
    }
    id("view-title").textContent = VIEW_TITLE[v];
    // 表视图把滚动交给表格面板，表头才能 sticky 住；总览仍然整页滚。
    id("scroll").classList.toggle("sb-scroll-table", v !== "overview");
    id("scroll").scrollTop = 0;
    if (v !== "overview") tableBox(v).scrollTop = 0;
    id<HTMLInputElement>("q").placeholder = "搜索关键词、标题、意图或 URL";
    id("pager").hidden = !(v === "pages" || v === "issues");
    // 切视图必须重渲染表体：搜索词是全局的，只刷分页条会让 #pg-info 的计数
    // 与 tbody 里上一次渲染的行对不上（实测过「共 1 条」配 28 行）。
    // renderLedger 末尾自己会调 renderPager / renderBulk，不重复调。
    if (v === "pages" || v === "issues") renderLedger(v);
    else {
        renderPager();
        renderBulk();
    }
}

// 从总览钻到清单：一律先清搜索词。总览讲的是全局，钻下去就该看到该组全部，
// 而不是被上一次在池里定位某个词留下的搜索框滤掉一半。
function clearQuery(): void {
    query = "";
    id<HTMLInputElement>("q").value = "";
}

function renderAll(): void {
    renderOverview({
        rows: ROWS, live: LIVE, targets: TARGETS, ledger: LEDGER,
        onIssue: key => {
            TS.issues.filter = key;
            TS.issues.type = "";
            TS.issues.intent = "";
            TS.issues.page = 1;
            clearQuery();
            switchView("issues");
        },
        onType: type => {
            TS.pages.type = type;
            TS.pages.filter = "all";
            TS.pages.intent = "";
            TS.pages.page = 1;
            clearQuery();
            switchView("pages");
        },
        onState: state => {
            TS.pages.filter = state;
            TS.pages.type = "";
            TS.pages.intent = "";
            TS.pages.page = 1;
            clearQuery();
            switchView("pages");
        },
        onIntent: key => {
            TS.pages.filter = "all";
            TS.pages.type = "";
            TS.pages.intent = key;
            TS.pages.sort = "state";
            TS.pages.dir = 1;
            TS.pages.page = 1;
            clearQuery();
            switchView("pages");
        },
        onOpen: openByUrl,
    });
    const todo = LEDGER.filter(e => e.state === "todo").length;
    id("nav-n-pages").textContent = String(LEDGER.length);
    id("nav-n-issues").textContent = String(LIVE.filter(hasIssue).length);
    id("nav-n-pages").title = `台账共 ${LEDGER.length} 条词，其中 ${todo} 条待补内容`;
    // 表里动过词之后台账总数会变，状态文字不能还停在同步那一刻的旧数
    if (lastSync && !syncing) {
        status(`${cached ? "本地缓存" : "已同步"} · ${LEDGER.length} 条词 · ${relTime(lastSync)}`, "ok");
    }
    renderLedger("pages");
    renderLedger("issues");
    renderPager();
    renderBulk();
}

function openByUrl(url: string): void {
    const row = ROWS.find(r => r.url === url);
    if (!row) {
        toast("清单里没有这个页面，先同步一次", "warn");
        return;
    }
    openDrawer({ row, rows: ROWS, overrides: OVERRIDES, saveOverride, onOpen: openByUrl });
}

function openEntry(e: LedgerEntry): void {
    if (e.row) {
        openDrawer({ row: e.row, rows: ROWS, overrides: OVERRIDES, saveOverride, onOpen: openByUrl });
        return;
    }
    // 规划词就在这一行就地改，不再跳到另一个地方
    startEdit(e);
}

// ── 筛选与排序 ──────────────────────────────────────────────────
function filterDefs(which: TableKey): Array<{ key: string; label: string; n: number }> {
    if (which === "pages") {
        return [
            { key: "all", label: "全部词", n: LEDGER.length },
            { key: "done", label: "已做内容", n: LEDGER.filter(e => e.state === "done").length },
            { key: "todo", label: "待补内容", n: LEDGER.filter(e => e.state === "todo").length },
            { key: "noword", label: "未定词页面", n: LEDGER.filter(e => e.state === "noword").length },
            { key: "issue", label: "有问题", n: LEDGER.filter(entryIssue).length },
            { key: "clash", label: "抢词", n: LEDGER.filter(e => e.clash).length },
        ];
    }
    const base = LEDGER.filter(e => !!e.row && e.row.indexed && !e.row.noindex);
    const defs = [{ key: "all", label: "全部问题", n: base.filter(e => hasIssue(e.row!)).length }];
    for (const d of ISSUE_DEFS) {
        const n = base.filter(e => (e.row as unknown as Record<string, boolean>)[d.key] === true).length;
        if (n > 0) defs.push({ key: d.key, label: d.label, n });
    }
    return defs;
}

function passFilter(e: LedgerEntry, which: TableKey): boolean {
    const f = TS[which].filter;
    if (which === "issues") {
        if (!e.row || !e.row.indexed || e.row.noindex) return false;
        if (f === "all") return hasIssue(e.row);
        return (e.row as unknown as Record<string, boolean>)[f] === true;
    }
    if (f === "all") return true;
    if (f === "issue") return entryIssue(e);
    if (f === "clash") return e.clash;
    return e.state === f;
}

function visibleEntries(which: TableKey): LedgerEntry[] {
    const st = TS[which];
    const q = query.trim().toLowerCase();
    const out = LEDGER.filter(e => {
        if (!passFilter(e, which)) return false;
        if (st.type && e.type !== st.type) return false;
        // "none" 是「未判定」的哨兵值：未判定的 intent 本身就是空串，
        // 直接用空串当筛选值会与「全部意图」撑不开。
        if (st.intent === "none") { if (e.intent) return false; }
        else if (st.intent && e.intent !== st.intent) return false;
        if (!q) return true;
        const extra = e.row ? e.row.allKw.join(" ") : "";
        return (e.kw + " " + extra + " " + e.title + " " + e.desc + " " + e.url + " " + e.type
            + " " + e.note + " " + intentLabel(e.intent)).toLowerCase().includes(q);
    });
    const k = st.sort;
    out.sort((a, b) => {
        let c: number;
        if (k === "state") c = STATE_ORDER[a.state] - STATE_ORDER[b.state];
        else if (k === "intent") {
            // 未判定永远沉底，不随升降序翻到最前
            if (!a.intent !== !b.intent) return a.intent ? -1 : 1;
            c = (INTENT_RANK[a.intent] ?? 99) - (INTENT_RANK[b.intent] ?? 99);
        } else if (k === "kw") {
            // 未定词的空行永远排在有词行之后（不随升降序翻到最前），
            // 否则按字母序看词表时开头先是一屏「— 未定词」
            if (!a.kw !== !b.kw) return a.kw ? -1 : 1;
            c = a.kw.localeCompare(b.kw, "en");
        } else {
            const av = (a as unknown as Record<string, string | number>)[k];
            const bv = (b as unknown as Record<string, string | number>)[k];
            if (typeof av === "number" && typeof bv === "number") c = av - bv;
            else c = String(av ?? "").localeCompare(String(bv ?? ""), "zh-CN");
        }
        if (c === 0) c = (a.kw || a.url).localeCompare(b.kw || b.url, "zh-CN");
        return c * st.dir;
    });
    return out;
}

function pageCount(total: number): number {
    return pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1;
}

function pageSlice(list: LedgerEntry[], which: TableKey): { rows: LedgerEntry[]; from: number; total: number } {
    const st = TS[which];
    const pages = pageCount(list.length);
    if (st.page > pages) st.page = pages;
    if (st.page < 1) st.page = 1;
    if (pageSize <= 0) return { rows: list, from: 0, total: list.length };
    const from = (st.page - 1) * pageSize;
    return { rows: list.slice(from, from + pageSize), from, total: list.length };
}

// ── 保存的视图 ──────────────────────────────────────────────────
function loadSaved(): void {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        SAVED = raw ? (JSON.parse(raw) as SavedView[]) : [];
        if (!Array.isArray(SAVED)) SAVED = [];
    } catch { SAVED = []; }
}

function persistSaved(): void {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVED)); }
    catch { toast("浏览器拒绝了本地存储，视图无法保存", "warn"); }
}

function loadPrefs(): void {
    try {
        const p = JSON.parse(localStorage.getItem(PREF_KEY) || "{}");
        if (typeof p.pageSize === "number") pageSize = p.pageSize;
        if (typeof p.rowH === "number") rowH = p.rowH;
        if (p.syncMode === "full" || p.syncMode === "fast") syncMode = p.syncMode;
        if (p.railMini) id("app").classList.add("rail-mini");
        if (p.colW && typeof p.colW === "object") {
            for (const c of COLS) {
                const v = (p.colW as Record<string, unknown>)[c.key];
                if (typeof v === "number" && Number.isFinite(v)) COLW[c.key] = clampColW(c.key, v);
            }
        }
    } catch { /* 首次访问没有偏好，用默认值 */ }
    applyPrefs();
}

function applyPrefs(): void {
    id("app").style.setProperty("--row-h", rowH + "px");
    id<HTMLSelectElement>("pg-size").value = String(pageSize);
    for (const b of document.querySelectorAll<HTMLElement>("#pg-density button")) {
        b.classList.toggle("on", Number(b.dataset.h) === rowH);
    }
    const mini = id("app").classList.contains("rail-mini");
    id("btn-rail").textContent = mini ? "›" : "‹";
    id("btn-rail").title = mini ? "展开侧栏" : "收起侧栏，让表格更宽";
    id<HTMLSelectElement>("sync-mode").value = syncMode;
    id("btn-sync").title = syncMode === "fast"
        ? "快速同步：内容库分页拉全，静态页用上次存的，只抓新增的页"
        : "完整同步：内容库 + 逐个重读静态页的标题和描述，改过页面源码后用这个";
    syncColwBtn();
}

function savePrefs(): void {
    try {
        localStorage.setItem(PREF_KEY, JSON.stringify({
            pageSize, rowH, syncMode, railMini: id("app").classList.contains("rail-mini"),
            colW: COLW,
        }));
    } catch { /* 存不了就只在这次会话生效 */ }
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
            st.page = 1;
            st.sel.clear();
            renderLedger(which);
        });
        box.appendChild(chip);
    }
    box.appendChild(el("span", "sb-tb-sep"));

    const sel = el("select", "sb-select");
    const types = [...new Set(LEDGER.map(e => e.type).filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-CN"));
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
        st.page = 1;
        st.sel.clear();
        renderLedger(which);
    });
    box.appendChild(sel);

    // 意图筛选：只列出真实出现过的类别 + 计数，不摆一堆零项
    const iCounts = new Map<string, number>();
    for (const e of LEDGER) iCounts.set(e.intent, (iCounts.get(e.intent) || 0) + 1);
    const isel = el("select", "sb-select sb-select-intent");
    isel.title = "按搜索意图 / 内容类型筛选";
    const i0 = el("option", undefined, "全部意图");
    i0.value = "";
    isel.appendChild(i0);
    for (const d of INTENTS) {
        const n = iCounts.get(d.key) || 0;
        if (!n) continue;
        const o = el("option", undefined, d.label + "（" + n + "）");
        o.value = d.key;
        isel.appendChild(o);
    }
    if (iCounts.get("")) {
        const o = el("option", undefined, "未判定（" + iCounts.get("") + "）");
        o.value = "none";
        isel.appendChild(o);
    }
    isel.value = st.intent;
    isel.addEventListener("change", () => {
        st.intent = isel.value;
        st.page = 1;
        st.sel.clear();
        renderLedger(which);
    });
    box.appendChild(isel);

    if (which === "pages") {
        box.appendChild(el("span", "sb-tb-sep"));
        const addRow = el("button", "sb-chip sb-act-add", "＋ 新增词条");
        addRow.title = "在表里插一行直接打字，回车保存并继续加下一行";
        addRow.addEventListener("click", startDraft);
        box.appendChild(addRow);
        const pasteBtn = el("button", "sb-chip sb-act", "批量粘贴");
        pasteBtn.title = "一次贴几百个词，一行一个，已存在的自动跳过";
        pasteBtn.addEventListener("click", () => edit.openPaste());
        box.appendChild(pasteBtn);
        const impBtn = el("button", "sb-chip sb-act", "导入 JSON");
        impBtn.title = "追加导入，不会覆盖台账里已有的词";
        impBtn.addEventListener("click", () => edit.importJson());
        box.appendChild(impBtn);
        const expBtn = el("button", "sb-chip sb-act", "导出规划词");
        expBtn.title = "导出还没写页面的规划词为 JSON";
        expBtn.addEventListener("click", () => edit.exportJson());
        box.appendChild(expBtn);
        if (HIDDEN.size) {
            const hb = el("button", "sb-chip sb-act-hide" + (showHidden ? " on" : ""),
                (showHidden ? "显示收起中 · " : "已收起 ") + HIDDEN.size);
            hb.title = showHidden
                ? "点击重新收起这些页面行"
                : "点击显示被收起的页面行，勾选后可恢复";
            hb.addEventListener("click", () => {
                showHidden = !showHidden;
                rebuild();
                renderAll();
            });
            box.appendChild(hb);
        }
    }

    for (const v of SAVED.filter(x => x.view === which)) {
        const chip = el("span", "sb-chip sb-saved");
        const label = el("button", "sb-saved-name", "★ " + v.name);
        label.addEventListener("click", () => {
            st.filter = v.filter; st.type = v.type; st.intent = v.intent || "";
            st.sort = v.sort; st.dir = v.dir; st.page = 1;
            query = v.q;
            id<HTMLInputElement>("q").value = v.q;
            st.sel.clear();
            renderLedger(which);
            toast("已套用视图「" + v.name + "」", "info");
        });
        chip.appendChild(label);
        const x = el("button", "sb-saved-x", "✕");
        x.title = "删除这个视图";
        x.addEventListener("click", () => {
            const prev = SAVED.slice();
            SAVED = SAVED.filter(y => y.id !== v.id);
            persistSaved();
            renderLedger(which);
            toast("已删除视图「" + v.name + "」", "info", {
                label: "撤销",
                run: () => { SAVED = prev; persistSaved(); renderLedger(which); },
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
        input.value = (def ? def.label : "自定义")
            + (st.type ? " · " + st.type : "")
            + (st.intent ? " · " + intentLabel(st.intent === "none" ? "" : st.intent) : "");
        const ok = el("button", "sb-view-ok", "存");
        const commit = () => {
            const name = input.value.trim();
            if (!name) { input.focus(); return; }
            SAVED.push({
                id: String(Date.now()), name, view: which,
                filter: st.filter, type: st.type, intent: st.intent,
                q: query, sort: st.sort, dir: st.dir,
            });
            persistSaved();
            renderLedger(which);
            toast("已保存视图「" + name + "」", "ok");
        };
        ok.addEventListener("click", commit);
        input.addEventListener("keydown", e => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") renderLedger(which);
        });
        wrap.appendChild(input);
        wrap.appendChild(ok);
        add.replaceWith(wrap);
        input.focus();
        input.select();
    });
    box.appendChild(add);

    const hint = el("span", "sb-tb-hint");
    hint.appendChild(el("b", undefined, "Shift"));
    hint.appendChild(document.createTextNode(" 点选连选一段 · "));
    hint.appendChild(el("b", undefined, "Ctrl"));
    hint.appendChild(document.createTextNode(" 点行单勾 · "));
    hint.appendChild(el("b", undefined, "Ctrl+A"));
    hint.appendChild(document.createTextNode(" 全选"));
    hint.title = "跟 Windows 资源管理器一样：先点一行定起点，再按住 Shift 点另一行，"
        + "两行之间全选中（跨页也算）。\nCtrl+Shift 点 = 把新的一段并进已选；"
        + "Shift+↑/↓ = 键盘伸缩选区；Shift 点表头勾选框 = 全选当前筛选下的全部。";
    box.appendChild(hint);

    // 计数靠 margin-left:auto 顶到最右，所以它得是最后一个
    const count = el("span", "sb-tb-count");
    count.id = which === "pages" ? "count-pages" : "count-issues";
    box.appendChild(count);
}

// ── 多选：跟 Windows 资源管理器一个手感 ─────────────────────────
/**
 * Shift 连选：在「当前筛选 + 当前排序」的完整顺序里取锚点到目标行的闭区间。
 * 跨页也照选——分页只是显示切片，不该把一段词切成两段。
 *
 * 与资源管理器对齐的三点：
 *   1. Shift 单独点 = 把选区重设为这一段；Ctrl+Shift 点 = 把这一段并进已选。
 *   2. 锚点不跟着 Shift 点走，所以再点别处是伸缩这一段，而不是接出新的一段。
 *   3. 只有普通点 / Ctrl 点才落新锚点。
 */
function selectRange(which: TableKey, ordered: LedgerEntry[], toKey: string, additive = false): void {
    const st = TS[which];
    const to = ordered.findIndex(x => x.key === toKey);
    if (to < 0) return;
    const from = ordered.findIndex(x => x.key === st.anchor);
    st.focus = toKey;
    if (from < 0) {
        // 还没有锚点（或锚点被筛掉了）：这一下就地成为起点，只勾它自己
        st.anchor = toKey;
        if (!additive) st.sel.clear();
        st.sel.add(toKey);
        renderLedger(which);
        revealRow(which, toKey);
        return;
    }
    const a = Math.min(from, to);
    const b = Math.max(from, to);
    if (!additive) st.sel.clear();
    for (let i = a; i <= b; i++) st.sel.add(ordered[i].key);
    // 目标行在别的页就把那一页翻出来，否则勾了却看不见，像没生效
    if (pageSize > 0) st.page = Math.floor(to / pageSize) + 1;
    renderLedger(which);
    revealRow(which, toKey);
    if (pageSize > 0 && Math.floor(a / pageSize) !== Math.floor(b / pageSize)) {
        toast(`已连选第 ${a + 1}–${b + 1} 条，共 ${b - a + 1} 条（跨页）`, "info");
    }
}

/** Shift+↑/↓：键盘版连选，活动端走一步，锚点不动。 */
function stepRange(which: TableKey, delta: number, additive: boolean): void {
    const st = TS[which];
    const list = visibleEntries(which);
    if (!list.length) return;
    const cur = list.findIndex(x => x.key === (st.focus || st.anchor));
    if (cur < 0) {
        st.anchor = list[0].key;
        selectRange(which, list, list[0].key, additive);
        return;
    }
    if (!st.anchor) st.anchor = list[cur].key;
    const next = Math.max(0, Math.min(list.length - 1, cur + delta));
    selectRange(which, list, list[next].key, additive);
}

/** 表格真正的滚动容器。表视图下是 .sb-table-wrap 自己（表头 sticky 就参它），
 *  拿不到时退回外层 #scroll，不让滚动逻辑因为布局变化就死掉。 */
function tableBox(which: TableKey): HTMLElement {
    return id(which === "pages" ? "tbody" : "tbody2").closest<HTMLElement>(".sb-table-wrap") || id("scroll");
}

/** 普通点一行时只落锚点、不重渲染（重渲染会把刚开的抽屉 / 编辑行搅乱），
 *  所以锚点标记直接改类，让「起点在哪」当场看得见。 */
function markAnchor(which: TableKey): void {
    const st = TS[which];
    const tb = id(which === "pages" ? "tbody" : "tbody2");
    for (const tr of Array.from(tb.querySelectorAll<HTMLElement>("tr[data-key]"))) {
        tr.classList.toggle("sb-tr-anchor", tr.dataset.key === st.anchor);
    }
}

/** 把活动端滚进可视区。表头是 sticky 的，往上滚要留出它的高度，否则行被压在表头底下。 */
function revealRow(which: TableKey, key: string): void {
    const tb = id(which === "pages" ? "tbody" : "tbody2");
    const tr = Array.from(tb.querySelectorAll<HTMLElement>("tr")).find(r => r.dataset.key === key);
    if (!tr) return;
    const box = tableBox(which);
    const head = document.querySelector<HTMLElement>(which === "pages" ? "#thead" : "#thead2");
    const hh = head ? head.getBoundingClientRect().height : 0;
    const r = tr.getBoundingClientRect();
    const c = box.getBoundingClientRect();
    if (r.top < c.top + hh) box.scrollTop -= c.top + hh - r.top + 8;
    else if (r.bottom > c.bottom) box.scrollTop += r.bottom - c.bottom + 8;
}

function selectAllVisible(which: TableKey): void {
    const st = TS[which];
    const list = visibleEntries(which);
    for (const x of list) st.sel.add(x.key);
    if (list.length && !st.anchor) { st.anchor = list[0].key; st.focus = list[0].key; }
    renderLedger(which);
    toast(`已全选当前筛选下的 ${list.length} 条`, "info");
}

// ── 台账表格 ────────────────────────────────────────────────────
function renderCols(which: TableKey): void {
    const g = id(which === "pages" ? "cols-pages" : "cols-issues");
    clear(g);
    const widths = ["32px", "40px"].concat(COLS.map(c => COLW[c.key] ? COLW[c.key] + "px" : c.w));
    for (const w of widths) {
        const c = document.createElement("col");
        if (w !== "auto") c.style.width = w;
        g.appendChild(c);
    }
    syncTableMinW(which);
}

/** 拖宽某一列时整张表跟着变宽（出横向滚动条），而不是把末列挤没。
 *  解一个一元一次方程：表宽 W = 固定列宽和 + 百分比列×W，
 *  所以 W = 固定和 / (1 - 百分比和)；auto 的地址列按名义 120px 计入——
 *  默认参数算出来是 1176，落在 1180 地板内，不拖列时布局与原来分毫不差；
 *  拖宽后它保证地址列无论别的列怎么拖都有立锥之地。 */
function syncTableMinW(which: TableKey): void {
    const g = id(which === "pages" ? "cols-pages" : "cols-issues");
    const table = g.closest<HTMLElement>("table");
    if (!table) return;
    let fixed = 72; // 勾选 32 + 序号 40
    let pct = 0;
    COLS.forEach((c, i) => {
        const col = g.children[i + 2] as HTMLElement | undefined;
        const w = (col && col.style.width) || c.w;
        if (w.endsWith("px")) fixed += parseFloat(w);
        else if (w.endsWith("%")) pct += parseFloat(w) / 100;
        else fixed += 120;
    });
    const need = pct < 1 ? fixed / (1 - pct) : fixed + 1180 * pct;
    table.style.minWidth = Math.max(1180, Math.ceil(need)) + "px";
}

function lenColor(len: number, max: number, min: number): string {
    if (len === 0) return "var(--red)";
    if (len > max) return "var(--red)";
    if (len < min) return "var(--amber)";
    return "var(--green)";
}

function renderHead(which: TableKey): void {
    const tr = id(which === "pages" ? "thead" : "thead2");
    clear(tr);
    const st = TS[which];
    const th0 = el("th", "sb-th-check");
    const all = el("input");
    all.type = "checkbox";
    all.title = "全选当前页 · Shift 点它全选当前筛选下的全部（含其他页）";
    all.addEventListener("mousedown", e => {
        if ((e as MouseEvent).shiftKey) e.preventDefault();
    });
    all.addEventListener("click", e => {
        e.stopPropagation();
        const me = e as MouseEvent;
        if (me.shiftKey) {
            // 取消 click 默认行为 = 不翻转勾选也不发 change，改由全选接管
            me.preventDefault();
            selectAllVisible(which);
        }
    });
    all.addEventListener("change", () => {
        const cur = pageSlice(visibleEntries(which), which).rows;
        if (all.checked) for (const e of cur) st.sel.add(e.key);
        else for (const e of cur) st.sel.delete(e.key);
        renderLedger(which);
    });
    th0.appendChild(all);
    tr.appendChild(th0);
    const thI = el("th", "sb-td-i", "#");
    thI.style.textAlign = "right";
    tr.appendChild(thI);

    for (const c of COLS) {
        const th = el("th", st.sort === c.key ? "sorted" : "");
        th.appendChild(document.createTextNode(c.label));
        th.appendChild(el("span", "sb-sort", st.sort === c.key ? (st.dir > 0 ? "↑" : "↓") : "↕"));
        th.addEventListener("click", () => {
            if (st.sort === c.key) st.dir = -st.dir;
            else { st.sort = c.key; st.dir = 1; }
            st.page = 1;
            renderLedger(which);
        });
        attachGrip(th, c.key, which);
        tr.appendChild(th);
    }
}

// ── 列宽拖动：跟 Excel 一样拉着列分隔线左右走 ───────────────────
function clampColW(key: string, w: number): number {
    return Math.max(COL_MIN[key] ?? 56, Math.min(1400, Math.round(w)));
}

/** 拖动中只改 col 元素的宽度，table-layout:fixed 会立刻重排，不重建表体。 */
function applyColPx(which: TableKey, key: string, w: number): void {
    const i = COLS.findIndex(c => c.key === key);
    if (i < 0) return;
    const g = id(which === "pages" ? "cols-pages" : "cols-issues");
    const col = g.children[i + 2] as HTMLElement | undefined;
    if (col) col.style.width = w + "px";
    syncTableMinW(which);
}

let colGuideEl: HTMLElement | null = null;
let colBadgeEl: HTMLElement | null = null;
function colGuide(): HTMLElement {
    if (!colGuideEl) {
        colGuideEl = el("div", "sb-col-guide");
        colGuideEl.hidden = true;
        document.body.appendChild(colGuideEl);
    }
    return colGuideEl;
}
function colBadge(): HTMLElement {
    if (!colBadgeEl) {
        colBadgeEl = el("div", "sb-col-badge");
        colBadgeEl.hidden = true;
        document.body.appendChild(colBadgeEl);
    }
    return colBadgeEl;
}

function syncColwBtn(): void {
    const b = id("pg-colw");
    const on = Object.keys(COLW).length > 0;
    b.classList.toggle("on", on);
    b.title = on
        ? "恢复全部列宽为默认（也可以双击某一列的分隔线只还原那一列）"
        : "列宽都是默认的；拖表头列分隔线可以调宽窄";
}

function resetColW(key?: string): void {
    if (key) delete COLW[key];
    else COLW = {};
    savePrefs();
    renderCols("pages");
    renderCols("issues");
    syncColwBtn();
    const label = key ? (COLS.find(c => c.key === key)?.label || key) : "";
    toast(key ? `「${label}」列宽已还原` : "全部列宽已还原为默认", "info");
}

/** 表头右缘的拖动手柄。pointer 事件一套兼顾鼠标与触屏；拖动时不重渲染，
 *  只改 col 宽 + 一条跟随光标的参考线与像素读数，松手才存偏好。 */
function attachGrip(th: HTMLElement, key: string, which: TableKey): void {
    const label = COLS.find(c => c.key === key)?.label || key;
    const grip = el("span", "sb-col-grip");
    grip.tabIndex = 0;
    grip.setAttribute("role", "separator");
    grip.setAttribute("aria-orientation", "vertical");
    grip.setAttribute("aria-label", `调整「${label}」列宽`);
    grip.title = "左右拖动调列宽 · 双击还原这一列 · 聚焦后 ←/→ 微调";
    // 手柄在 th 里，不拦住的话拖完那一下会冒到 th 上变成排序
    grip.addEventListener("click", e => e.stopPropagation());
    grip.addEventListener("dblclick", e => { e.stopPropagation(); resetColW(key); });
    grip.addEventListener("keydown", e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        e.stopPropagation();
        const step = e.shiftKey ? 32 : 8;
        const cur = COLW[key] ?? th.getBoundingClientRect().width;
        COLW[key] = clampColW(key, cur + (e.key === "ArrowRight" ? step : -step));
        savePrefs();
        renderCols("pages");
        renderCols("issues");
        syncColwBtn();
    });
    grip.addEventListener("pointerdown", ev => {
        if (ev.button !== 0) return;
        ev.preventDefault();
        ev.stopPropagation();
        const startX = ev.clientX;
        const startW = th.getBoundingClientRect().width;
        // 捕获失败（如合成事件）也不影响拖动：监听本来就装在 grip 自己身上
        try { grip.setPointerCapture(ev.pointerId); } catch { /* 降级：不捕获 */ }
        grip.classList.add("on");
        document.body.classList.add("sb-resizing");
        const guide = colGuide();
        const badge = colBadge();
        const box = tableBox(which).getBoundingClientRect();
        guide.style.top = box.top + "px";
        guide.style.height = box.height + "px";
        badge.style.top = box.top + 8 + "px";
        guide.hidden = false;
        badge.hidden = false;
        let w = startW;
        const paint = (x: number) => {
            guide.style.left = x + "px";
            badge.style.left = Math.min(x + 14, window.innerWidth - 70) + "px";
            badge.textContent = Math.round(w) + " px";
        };
        paint(startX);
        const move = (e: PointerEvent) => {
            w = clampColW(key, startW + (e.clientX - startX));
            applyColPx(which, key, w);
            paint(e.clientX);
        };
        const up = () => {
            grip.removeEventListener("pointermove", move);
            grip.removeEventListener("pointerup", up);
            grip.removeEventListener("pointercancel", up);
            grip.classList.remove("on");
            document.body.classList.remove("sb-resizing");
            guide.hidden = true;
            badge.hidden = true;
            COLW[key] = Math.round(w);
            savePrefs();
            renderCols("pages");
            renderCols("issues");
            syncColwBtn();
        };
        grip.addEventListener("pointermove", move);
        grip.addEventListener("pointerup", up);
        grip.addEventListener("pointercancel", up);
    });
    th.appendChild(grip);
}

function issueTitle(e: LedgerEntry): string {
    const head = (e.kw || e.url) + (e.url ? "  " + ORIGIN + e.url : "");
    const line = "意图：" + intentLabel(e.intent) + "（" + e.intentWhy + "）";
    if (!e.row) return head + "\n" + line + "\n待补充内容：还没有为这个词写页面";
    const flags: string[] = [];
    for (const d of ISSUE_DEFS) {
        if ((e.row as unknown as Record<string, boolean>)[d.key]) flags.push(d.label);
    }
    return head + "\n" + line + (flags.length ? "\n问题：" + flags.join(" / ") : "\n无待处理问题");
}

/** 表里直接打字的一行。新增与编辑共用，只是索引格与提示文案不同。 */
function draftCells(tr: HTMLElement, isNew: boolean): void {
    const d = DRAFT!;
    const td0 = el("td", "sb-td-check");
    td0.appendChild(el("span", "sb-td-new", isNew ? "＋" : "✎"));
    tr.appendChild(td0);
    tr.appendChild(el("td", "sb-td-i", isNew ? "新" : "改"));

    const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Enter") { ev.preventDefault(); void commitDraft(); }
        if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); cancelDraft(); }
    };

    const tdK = el("td");
    const kwIn = el("input", "sb-cell-in");
    kwIn.type = "text";
    kwIn.value = d.kw;
    kwIn.placeholder = "输入关键词，回车保存";
    kwIn.addEventListener("input", () => { d.kw = kwIn.value; });
    kwIn.addEventListener("keydown", onKey);
    tdK.appendChild(kwIn);
    tr.appendChild(tdK);

    const tdS = el("td");
    tdS.appendChild(el("span", "sb-pill p-warn", "待补内容"));
    tr.appendChild(tdS);

    const tdI = el("td", "sb-td-intent");
    const sel = el("select", "sb-cell-sel");
    const o0 = el("option", undefined, "自动判定");
    o0.value = "";
    sel.appendChild(o0);
    for (const def of INTENTS) {
        const o = el("option", undefined, def.label);
        o.value = def.key;
        sel.appendChild(o);
    }
    sel.value = d.intent;
    sel.addEventListener("change", () => { d.intent = sel.value; });
    sel.addEventListener("keydown", onKey);
    tdI.appendChild(sel);
    tr.appendChild(tdI);

    const tdT = el("td");
    tdT.appendChild(el("span", "sb-td-hint", isNew ? "回车保存并继续 · Esc 结束" : "回车保存 · Esc 取消"));
    tr.appendChild(tdT);

    const tdD = el("td");
    const noteIn = el("input", "sb-cell-in");
    noteIn.type = "text";
    noteIn.value = d.note;
    noteIn.placeholder = "中文备注（可选）";
    noteIn.addEventListener("input", () => { d.note = noteIn.value; });
    noteIn.addEventListener("keydown", onKey);
    tdD.appendChild(noteIn);
    tr.appendChild(tdD);

    const tdTy = el("td");
    tdTy.appendChild(el("span", "sb-pill p-info", "规划词"));
    tr.appendChild(tdTy);
    tr.appendChild(el("td", "sb-td-len", "—"));

    const tdU = el("td", "sb-td-acts");
    const ok = el("button", "sb-mini sb-mini-ok", "保存");
    ok.addEventListener("click", ev => { ev.stopPropagation(); void commitDraft(); });
    const no = el("button", "sb-mini", "取消");
    no.addEventListener("click", ev => { ev.stopPropagation(); cancelDraft(); });
    tdU.appendChild(ok);
    tdU.appendChild(no);
    tr.appendChild(tdU);
}

function renderLedger(which: TableKey): void {
    renderFilters(which);
    renderCols(which);
    renderHead(which);
    const st = TS[which];
    const all = visibleEntries(which);
    // 筛选 / 排序变了之后锚点可能已不在表里，不清掉会让下一次 Shift 点选退化成单选
    if (st.anchor && !all.some(x => x.key === st.anchor)) st.anchor = "";
    if (st.focus && !all.some(x => x.key === st.focus)) st.focus = "";
    const slice = pageSlice(all, which);
    const tb = id(which === "pages" ? "tbody" : "tbody2");
    clear(tb);

    const count = document.getElementById(which === "pages" ? "count-pages" : "count-issues");
    if (count) count.textContent = `${all.length} 条 / 台账共 ${LEDGER.length}`;

    const checkAll = document.querySelector<HTMLInputElement>(
        (which === "pages" ? "#thead" : "#thead2") + " input[type=checkbox]",
    );
    if (checkAll) {
        checkAll.checked = slice.rows.length > 0 && slice.rows.every(e => st.sel.has(e.key));
        checkAll.indeterminate = !checkAll.checked && slice.rows.some(e => st.sel.has(e.key));
    }

    const showDraft = which === "pages" && !!DRAFT;
    if (!LEDGER.length && !showDraft) {
        emptyRow(tb, "还没有数据", "点右上角「同步数据」拉一份全表，或直接点「＋ 新增词条」开始登记");
        renderPager();
        renderBulk();
        return;
    }
    if (!slice.rows.length && !showDraft) {
        emptyRow(tb, which === "issues" ? "这个筛选下没有问题" : "没有匹配的词条",
            which === "issues" ? "换一个诊断项，或回到「全部问题」" : "换个筛选条件，或清空搜索框");
        renderPager();
        renderBulk();
        return;
    }

    if (showDraft && DRAFT!.key === "__new__") {
        const tr = el("tr", "sb-tr-draft");
        draftCells(tr, true);
        tb.appendChild(tr);
    }

    slice.rows.forEach((e, i) => {
        if (showDraft && DRAFT!.key === e.key) {
            const tr = el("tr", "sb-tr-draft");
            draftCells(tr, false);
            tb.appendChild(tr);
            return;
        }
        const tr = el("tr");
        tr.dataset.key = e.key;
        tr.title = issueTitle(e) + (e.row ? "" : "\n点击这一行就地编辑关键词与备注");
        if (!e.row) tr.classList.add("sb-tr-plan");
        if (e.row && HIDDEN.has(e.url)) tr.classList.add("sb-tr-hidden");
        if (st.sel.has(e.key)) tr.classList.add("picked");
        if (st.anchor === e.key) {
            tr.classList.add("sb-tr-anchor");
            tr.title += "\n⚓ 连选起点：Shift 点另一行就选中这两行之间的全部";
        }
        tr.addEventListener("mousedown", ev => {
            // Shift 点选时浏览器默认会拉蓝一片文字，先按住
            if ((ev as MouseEvent).shiftKey) ev.preventDefault();
        });
        tr.addEventListener("click", ev => {
            const me = ev as MouseEvent;
            if (me.shiftKey) {
                me.preventDefault();
                selectRange(which, all, e.key, me.ctrlKey || me.metaKey);
                return;
            }
            st.anchor = e.key;
            st.focus = e.key;
            if (me.ctrlKey || me.metaKey) {
                // Ctrl / ⌘ 点 = 只勾选，不开抽屉也不进编辑，跟资源管理器一样
                if (st.sel.has(e.key)) st.sel.delete(e.key);
                else st.sel.add(e.key);
                renderLedger(which);
                return;
            }
            markAnchor(which);
            openEntry(e);
        });

        const td0 = el("td", "sb-td-check");
        const cb = el("input");
        cb.type = "checkbox";
        cb.checked = st.sel.has(e.key);
        cb.title = "点击勾选 · Shift 点选连选一段 · Ctrl+Shift 并进已选";
        cb.addEventListener("mousedown", ev => {
            if ((ev as MouseEvent).shiftKey) ev.preventDefault();
        });
        cb.addEventListener("click", ev => {
            ev.stopPropagation();
            const me = ev as MouseEvent;
            if (me.shiftKey) {
                // 取消 click 默认行为 = 不翻转勾选也不发 change，改由连选接管
                me.preventDefault();
                selectRange(which, all, e.key, me.ctrlKey || me.metaKey);
                return;
            }
            st.anchor = e.key;
            st.focus = e.key;
            markAnchor(which);
        });
        cb.addEventListener("change", () => {
            if (cb.checked) st.sel.add(e.key);
            else st.sel.delete(e.key);
            tr.classList.toggle("picked", cb.checked);
            renderBulk();
            const head = document.querySelector<HTMLInputElement>(
                (which === "pages" ? "#thead" : "#thead2") + " input[type=checkbox]",
            );
            if (head) {
                head.checked = slice.rows.every(x => st.sel.has(x.key));
                head.indeterminate = !head.checked && slice.rows.some(x => st.sel.has(x.key));
            }
        });
        td0.appendChild(cb);
        tr.appendChild(td0);

        tr.appendChild(el("td", "sb-td-i", String(slice.from + i + 1)));

        // 关键词
        const tdK = el("td");
        const kwCls = "sb-ell sb-td-kw" + (e.state === "todo" ? " todo" : e.state === "noword" ? " none" : "");
        const kwTxt = e.kw || "— 未定词";
        tdK.appendChild(el("div", kwCls, e.note ? kwTxt + "  · " + e.note : kwTxt));
        tr.appendChild(tdK);

        // 状态
        const tdS = el("td");
        const pillCls = e.state === "done" ? "p-ok" : e.state === "todo" ? "p-warn" : "p-mute";
        tdS.appendChild(el("span", "sb-pill " + pillCls, STATE_LABEL[e.state]));
        tr.appendChild(tdS);

        // 搜索意图：点一下就开改判菜单，stopPropagation 免得顺手开了抽屉
        const tdI = el("td", "sb-td-intent");
        const ip = el("button", "sb-intent" + (e.intentManual ? " manual" : ""), intentLabel(e.intent));
        const ic = intentColor(e.intent);
        ip.style.color = ic;
        ip.style.borderColor = `color-mix(in srgb, ${ic} 34%, transparent)`;
        ip.style.background = `color-mix(in srgb, ${ic} 10%, #ffffff)`;
        ip.title = e.intentWhy + "\n" + intentHint(e.intent) + "\n点击可人工改判";
        ip.addEventListener("click", ev => {
            const me = ev as MouseEvent;
            // 按住 Shift / Ctrl 时这一下是选行，不是改判——不调 stopPropagation，让它冒到行上
            if (me.shiftKey || me.ctrlKey || me.metaKey) return;
            ev.stopPropagation();
            openIntentMenu(ip, [e]);
        });
        tdI.appendChild(ip);
        tr.appendChild(tdI);

        // 标题 / 描述：没做内容的明写「待补充内容」
        for (const val of [e.title, e.desc]) {
            const td = el("td");
            if (val) td.appendChild(el("div", "sb-ell sb-td-sub", val));
            else td.appendChild(el("span", "sb-td-todo", "待补充内容"));
            tr.appendChild(td);
        }

        // 类型
        const tdT = el("td");
        if (e.type) {
            const pill = el("span", "sb-pill", e.type);
            const tc = typeColor(e.type);
            pill.style.color = tc;
            pill.style.borderColor = `color-mix(in srgb, ${tc} 32%, transparent)`;
            pill.style.background = `color-mix(in srgb, ${tc} 9%, #ffffff)`;
            tdT.appendChild(pill);
        } else {
            tdT.appendChild(el("span", "sb-td-i", "—"));
        }
        tr.appendChild(tdT);

        // 字符数 T/D，各自按达标与否着色
        const tdL = el("td", "sb-td-len");
        if (e.row) {
            const t = el("b", undefined, String(e.titleLen));
            t.style.color = lenColor(e.titleLen, TITLE_MAX, TITLE_MIN);
            const d = el("b", undefined, String(e.descLen));
            d.style.color = lenColor(e.descLen, DESC_MAX, DESC_MIN);
            tdL.appendChild(t);
            tdL.appendChild(document.createTextNode(" / "));
            tdL.appendChild(d);
        } else {
            tdL.appendChild(el("span", undefined, "—"));
        }
        tr.appendChild(tdL);

        // 地址
        const tdU = el("td");
        if (e.url) tdU.appendChild(el("div", "sb-ell sb-td-url", e.url));
        else tdU.appendChild(el("span", "sb-td-edit", "✎ 点击编辑"));
        tr.appendChild(tdU);

        tb.appendChild(tr);
    });
    renderPager();
    renderBulk();
}

function emptyRow(tb: HTMLElement, title: string, sub: string): void {
    const tr = el("tr");
    const td = el("td");
    td.colSpan = NCOL;
    td.style.height = "auto";
    td.appendChild(emptyBlock(title, sub));
    tr.appendChild(td);
    tb.appendChild(tr);
}

// ── 分页条 ──────────────────────────────────────────────────────
function renderPager(): void {
    const bar = id("pager");
    if (view !== "pages" && view !== "issues") {
        bar.hidden = true;
        return;
    }
    bar.hidden = false;
    const which: TableKey = view;
    const st = TS[which];
    const total = visibleEntries(which).length;
    const pages = pageCount(total);
    const from = pageSize > 0 ? (st.page - 1) * pageSize + 1 : 1;
    const to = pageSize > 0 ? Math.min(total, st.page * pageSize) : total;
    const info = id("pg-info");
    clear(info);
    info.appendChild(document.createTextNode(total ? `第 ${from}–${to} 条 / 共 ` : "共 "));
    info.appendChild(el("b", undefined, String(total)));
    info.appendChild(document.createTextNode(` 条 · 第 ${st.page}/${pages} 页`));
    id<HTMLButtonElement>("pg-first").disabled = st.page <= 1;
    id<HTMLButtonElement>("pg-prev").disabled = st.page <= 1;
    id<HTMLButtonElement>("pg-next").disabled = st.page >= pages;
    id<HTMLButtonElement>("pg-last").disabled = st.page >= pages;
    const jump = id<HTMLInputElement>("pg-jump");
    jump.max = String(pages);
    jump.value = String(st.page);
}

function goPage(n: number): void {
    if (view !== "pages" && view !== "issues") return;
    const st = TS[view];
    st.page = n;
    renderLedger(view);
    tableBox(view).scrollTop = 0;
}

// ── 批量操作条 ──────────────────────────────────────────────────
function renderBulk(): void {
    let bar = document.getElementById("bulk");
    const isTable = view === "pages" || view === "issues";
    const st = TS[view === "issues" ? "issues" : "pages"];
    const n = isTable ? st.sel.size : 0;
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
    const picked = LEDGER.filter(e => st.sel.has(e.key));
    const plans = picked.filter(e => !e.row);
    const pages = picked.filter(e => !!e.row);
    const hiddenPicked = pages.filter(e => HIDDEN.has(e.url));
    bar.appendChild(el("b", undefined, `已选 ${n} 条`));
    bar.appendChild(el("span", "sb-bulk-mix",
        `${plans.length} 规划词 / ${pages.length} 页面行`));

    if (plans.length) {
        const del = el("button", "sb-btn sb-btn-danger", `删除规划词 ${plans.length}`);
        del.title = "从台账里删掉这些还没写页面的词，删完可撤销";
        del.addEventListener("click", () => void deletePlans(plans));
        bar.appendChild(del);
    }
    if (pages.length) {
        const allHidden = hiddenPicked.length === pages.length;
        const hb = el("button", "sb-btn", allHidden ? `恢复显示 ${pages.length}` : `收起页面行 ${pages.length}`);
        hb.title = allHidden
            ? "把这些页面行重新放回台账"
            : "页面行来自内容库与线上页面，看板不能删它们；收起只影响本表显示，随时可恢复";
        hb.addEventListener("click", () => void setHidden(pages, !allHidden));
        bar.appendChild(hb);
    }

    const ci = el("button", "sb-btn", "改判意图");
    ci.title = "把所选词条统一归到同一个搜索意图";
    ci.addEventListener("click", () => { if (picked.length) openIntentMenu(ci, picked); });
    bar.appendChild(ci);

    const ex = el("button", "sb-btn", "导出所选 CSV");
    ex.addEventListener("click", () => exportCsv(true));
    bar.appendChild(ex);
    const cp = el("button", "sb-btn", "复制关键词");
    cp.addEventListener("click", async () => {
        const list = picked.filter(e => e.kw).map(e => e.kw);
        if (!list.length) { toast("所选条目都没有关键词", "warn"); return; }
        const ok = await copyText(list.join("\n"));
        toast(ok ? `已复制 ${list.length} 个词` : "复制失败", ok ? "ok" : "bad");
    });
    bar.appendChild(cp);
    const cu = el("button", "sb-btn", "复制 URL");
    cu.addEventListener("click", async () => {
        const list = picked.filter(e => e.url).map(e => ORIGIN + e.url);
        if (!list.length) { toast("所选条目都还没有页面", "warn"); return; }
        const ok = await copyText(list.join("\n"));
        toast(ok ? `已复制 ${list.length} 个地址` : "复制失败", ok ? "ok" : "bad");
    });
    bar.appendChild(cu);
    const x = el("button", "sb-btn sb-btn-ghost", "取消选择");
    x.addEventListener("click", () => {
        st.sel.clear();
        st.anchor = "";
        st.focus = "";
        if (isTable) renderLedger(view as TableKey);
        else renderBulk();
    });
    bar.appendChild(x);
}

function exportCsv(selected: boolean): void {
    if (!LEDGER.length) {
        toast("还没有数据，先同步一次", "warn");
        return;
    }
    const isTable = view === "pages" || view === "issues";
    const st = TS[view === "issues" ? "issues" : "pages"];
    let list: LedgerEntry[];
    if (selected && st.sel.size) list = LEDGER.filter(e => st.sel.has(e.key));
    else if (isTable) list = visibleEntries(view as TableKey);
    else list = LEDGER;
    const head = ["关键词", "状态", "搜索意图", "意图判定依据", "SEO 标题（渲染后）", "关键词描述",
        "标题字符数", "描述字符数", "页面类型", "页面地址", "全部关键词", "健康分", "问题", "备注"];
    const body = list.map(e => {
        const flags: string[] = [];
        if (e.row) {
            for (const d of ISSUE_DEFS) {
                if ((e.row as unknown as Record<string, boolean>)[d.key]) flags.push(d.label);
            }
        }
        return [
            e.kw, STATE_LABEL[e.state],
            intentLabel(e.intent) + (e.intentManual ? "（人工）" : ""), e.intentWhy,
            e.title || "待补充内容", e.desc || "待补充内容",
            e.row ? e.titleLen : "", e.row ? e.descLen : "", e.type,
            e.url ? ORIGIN + e.url : "", e.row ? e.row.allKw.join(" | ") : "",
            e.row ? e.score : "", flags.join(" / "), e.note,
        ];
    });
    download(`meiyu-seo-${selected ? "selected" : view}.csv`, toCsv(head, body), "text/csv;charset=utf-8");
    toast(`已导出 ${list.length} 条`, "ok");
}

// ── 批量新增 / 导入导出 ──────────────────────────────────
const edit = initEdit({ getTargets: () => TARGETS, commit: commitTargets });

function focusDraft(): void {
    window.setTimeout(() => {
        const inp = document.querySelector<HTMLInputElement>("#tbody .sb-cell-in");
        if (inp) { inp.focus(); inp.select(); }
    }, 20);
}

function startDraft(): void {
    DRAFT = { key: "__new__", kw: "", note: "", intent: "" };
    TS.pages.filter = "all";
    TS.pages.type = "";
    TS.pages.intent = "";
    TS.pages.page = 1;
    clearQuery();
    if (view !== "pages") switchView("pages");
    else renderLedger("pages");
    focusDraft();
}

function startEdit(e: LedgerEntry): void {
    // 页面行的主攻词由 products.keywords 或页面源码决定，在表里改它不会改线上 meta，
    // 与其给一个改了没用的输入框，不如开抽屉明写它从哪来、该去哪改。
    if (e.row) {
        openDrawer({ row: e.row, rows: ROWS, overrides: OVERRIDES, saveOverride, onOpen: openByUrl });
        return;
    }
    DRAFT = { key: e.key, kw: e.kw, note: e.note, intent: e.intentManual ? e.intent : "" };
    renderLedger(view === "issues" ? "issues" : "pages");
    focusDraft();
}

function cancelDraft(): void {
    if (!DRAFT) return;
    DRAFT = null;
    renderLedger(view === "issues" ? "issues" : "pages");
}

async function commitDraft(): Promise<void> {
    if (!DRAFT) return;
    const kw = DRAFT.kw.trim();
    const note = DRAFT.note.trim();
    const intent = DRAFT.intent;
    const isNew = DRAFT.key === "__new__";
    if (!kw) { cancelDraft(); return; }
    const n = normKw(kw);
    const orig = isNew ? "" : DRAFT.key.slice(2);
    const dup = TARGETS.find(t => normKw(t.kw) === n && normKw(t.kw) !== orig);
    if (dup) {
        toast(isNew ? "这个词台账里已经有了" : "改后的词与另一条重复", "warn");
        focusDraft();
        return;
    }
    const make = (): Target => {
        const c: Target = { kw: kw, note: note };
        if (isIntentKey(intent)) c.intent = intent;
        return c;
    };
    const next = isNew
        ? [make()].concat(TARGETS)
        : TARGETS.map(t => (normKw(t.kw) === orig ? make() : t));
    if (!(await commitTargets(next, isNew ? `已新增「${kw}」` : `已更新「${kw}」`))) return;
    // 新增后留一个空行接着打字，Esc 结束——跟 Excel 里往下敲一样
    DRAFT = isNew ? { key: "__new__", kw: "", note: "", intent: "" } : null;
    renderLedger("pages");
    if (isNew) focusDraft();
}

async function deletePlans(entries: LedgerEntry[]): Promise<void> {
    const keys = new Set(entries.filter(e => !e.row).map(e => normKw(e.kw)));
    if (!keys.size) return;
    const prev = TARGETS;
    const next = TARGETS.filter(t => !keys.has(normKw(t.kw)));
    if (!(await commitTargets(next, ""))) return;
    TS.pages.sel.clear();
    TS.issues.sel.clear();
    renderAll();
    toast(`已删除 ${keys.size} 条规划词`, "info", {
        label: "撤销删除",
        run: () => void commitTargets(prev, `已还原 ${keys.size} 条`),
    });
}

async function setHidden(entries: LedgerEntry[], hide: boolean): Promise<void> {
    const urls = entries.filter(e => e.row).map(e => e.row!.url);
    if (!urls.length) return;
    const prev = [...HIDDEN];
    const next = new Set(HIDDEN);
    for (const u of urls) {
        if (hide) next.add(u);
        else next.delete(u);
    }
    if (!(await putStore("hidden", [...next]))) return;
    HIDDEN = next;
    TS.pages.sel.clear();
    rebuild();
    renderAll();
    toast(
        hide ? `已收起 ${urls.length} 个页面行（线上页面不受影响）` : `已恢复 ${urls.length} 个页面行`,
        "info",
        {
            label: "撤销",
            run: async () => {
                if (!(await putStore("hidden", prev))) return;
                HIDDEN = new Set(prev);
                rebuild();
                renderAll();
            },
        },
    );
}

// ── 台账直接增删改 ──────────────────────────────────
// 全部落在这一张表里，没有第二个需要维护的地方。
// 规划词（没页面的）可增可删可改；页面行的词来自内容库，只能看与收起。
async function commitTargets(next: Target[], msg: string): Promise<boolean> {
    if (!(await putStore("targets", next))) return false;
    TARGETS = next;
    rebuild();
    renderAll();
    if (msg) toast(msg, "ok");
    return true;
}

// ── 事件 ────────────────────────────────────────────────────────
id("btn-login").addEventListener("click", () => void login());
id("pw").addEventListener("keydown", e => {
    if ((e as KeyboardEvent).key === "Enter") void login();
});
id("btn-logout").addEventListener("click", async () => {
    await fetch("/api/seo/session", { method: "DELETE", credentials: "same-origin" });
    setMode(false);
    toast("已退出登录", "info");
});
id("btn-sync").addEventListener("click", () => void sync(syncMode));
id<HTMLSelectElement>("sync-mode").addEventListener("change", e => {
    syncMode = (e.target as HTMLSelectElement).value === "full" ? "full" : "fast";
    applyPrefs();
    savePrefs();
});
id("btn-cache-sync").addEventListener("click", () => void sync(syncMode));
id("btn-cache-drop").addEventListener("click", async () => {
    await clearSnap();
    // 只删持久份，不动眼前这张表——数据本身仍是真的，只是不再落在本地
    cached = false;
    renderCacheBar();
    renderAll();
    toast("已清除本地缓存，下次打开重新完整同步", "info");
});
id("btn-csv").addEventListener("click", () => exportCsv(false));
id("btn-rail").addEventListener("click", () => {
    id("app").classList.toggle("rail-mini");
    applyPrefs();
    savePrefs();
});

for (const btn of document.querySelectorAll<HTMLElement>(".sb-nav-item[data-view]")) {
    btn.addEventListener("click", () => switchView(btn.dataset.view as ViewKey));
}

id<HTMLSelectElement>("pg-size").addEventListener("change", e => {
    pageSize = Number((e.target as HTMLSelectElement).value);
    TS.pages.page = 1;
    TS.issues.page = 1;
    savePrefs();
    if (view === "pages" || view === "issues") renderLedger(view);
    else renderPager();
});
id("pg-colw").addEventListener("click", () => resetColW());
for (const b of document.querySelectorAll<HTMLElement>("#pg-density button")) {
    b.addEventListener("click", () => {
        rowH = Number(b.dataset.h);
        applyPrefs();
        savePrefs();
    });
}
id("pg-first").addEventListener("click", () => goPage(1));
id("pg-prev").addEventListener("click", () => goPage(TS[view as TableKey].page - 1));
id("pg-next").addEventListener("click", () => goPage(TS[view as TableKey].page + 1));
id("pg-last").addEventListener("click", () => goPage(pageCount(visibleEntries(view as TableKey).length)));
id("pg-jump").addEventListener("change", e => {
    const n = Number((e.target as HTMLInputElement).value);
    if (Number.isFinite(n)) goPage(Math.max(1, Math.round(n)));
});

const onSearch = debounce(() => {
    if (view === "pages" || view === "issues") {
        TS[view].page = 1;
        renderLedger(view);
    } else {
        TS.pages.page = 1;
        switchView("pages");
    }
}, 150);
id<HTMLInputElement>("q").addEventListener("input", e => {
    query = (e.target as HTMLInputElement).value;
    onSearch();
});

document.addEventListener("keydown", e => {
    const t = e.target as HTMLElement | null;
    // 勾选框不算「在打字」：点完勾选框焦点就在它上，若把它当输入框，
    // 接下来的 Shift+↑↓ 与 Ctrl+A 就全没了反应。
    const typing = !!t && (/^(TEXTAREA|SELECT)$/.test(t.tagName)
        || (t.tagName === "INPUT" && (t as HTMLInputElement).type !== "checkbox"));
    if (!authed) return;
    // 在表里打字时不抢快捷键：新增一个带 / 的词不应该跳去搜索框
    if (DRAFT && typing && t && t.closest(".sb-tr-draft")) return;
    if (e.key === "/" && !typing) {
        e.preventDefault();
        id<HTMLInputElement>("q").focus();
        return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        id<HTMLInputElement>("q").focus();
        return;
    }
    if (e.key === "Escape") {
        if (modalOpen()) { closeModal(); return; }
        if (intentMenu) { closeIntentMenu(); return; }
        if (DRAFT) { cancelDraft(); return; }
        if (drawerOpen()) { closeDrawer(); return; }
        if (typing && t && t.id === "q") {
            const inp = t as HTMLInputElement;
            inp.blur();
            // 只有真的有词要清时才吃掉这次 Escape。关抽屉后焦点会被还回 #q，
            // 空框再吃一次的话「再按一下清选区」就得按两下。
            if (inp.value) {
                inp.value = "";
                query = "";
                onSearch();
                return;
            }
        }
        const st = TS[view === "issues" ? "issues" : "pages"];
        if (st.sel.size) {
            st.sel.clear();
            st.anchor = "";
            st.focus = "";
            if (view === "pages" || view === "issues") renderLedger(view);
            else renderBulk();
        }
        return;
    }
    // 键盘多选：Ctrl+A 全选当前筛选，Shift+↑/↓ 从锚点伸缩选区。
    // 只在表视图且没在打字时接，不然会把输入框里的全选与光标移动抢走。
    if ((view === "pages" || view === "issues") && !typing && !DRAFT && !drawerOpen() && !modalOpen()) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
            e.preventDefault();
            selectAllVisible(view);
            return;
        }
        if (e.shiftKey && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            stepRange(view, e.key === "ArrowDown" ? 1 : -1, e.ctrlKey || e.metaKey);
            return;
        }
    }
    // 台账翻页：Alt+←/→，不与浏览器历史冲突
    if (e.altKey && (view === "pages" || view === "issues")) {
        if (e.key === "ArrowLeft") { e.preventDefault(); goPage(TS[view].page - 1); }
        if (e.key === "ArrowRight") { e.preventDefault(); goPage(TS[view].page + 1); }
    }
});

window.setInterval(() => {
    if (lastSync && authed) {
        id("rail-sync").textContent = "上次同步 " + relTime(lastSync);
        renderCacheBar();
    }
}, 30000);

// 隐藏标签页里 rAF 与 CSS transition 都被暂停，先置 0 再落终值的写法会让图表
// 永远停在起点（圆环实测冻在 dashoffset 452.4）。隐藏时全局禁动画，值就直接到位。
function applyMotion(): void {
    document.documentElement.classList.toggle("no-anim", document.hidden);
}
document.addEventListener("visibilitychange", applyMotion);
applyMotion();

// logo 跟前台 Header 用同一个 R2 地址。它拉不到时不能留一个碎图占着品牌位，
// 改显文字厂名——看板本身的功能不依赖这张图。
for (const img of document.querySelectorAll<HTMLImageElement>(".sb-logo")) {
    const fail = () => img.parentElement?.classList.add("logo-failed");
    img.addEventListener("error", fail);
    // 脚本在 body 末尾，图可能已经失败完了——那一声 error 没人接，得自己补判
    if (img.complete && img.naturalWidth === 0) fail();
}

// ── 启动 ────────────────────────────────────────────────────────
(async () => {
    loadSaved();
    loadPrefs();
    renderCols("pages");
    renderCols("issues");
    renderHead("pages");
    renderHead("issues");
    switchView("overview");
    let ok = false;
    try { ok = await whoami(); } catch { ok = false; }
    setMode(ok);
    if (ok) {
        status("已登录", "ok");
        await openBoard();
    }
})();