/**
 * seoBoardData.ts — 看板的取数与判定
 *
 * 两份来源，缺一不可：
 *   1. 五张内容表 → /api/seo/db 鉴权代理（key 不进客户端，见该路由注释）；
 *   2. sitemap 里没被五表覆盖的 URL → 抓交付 HTML 的 title 与 meta description。
 *      /about/ /procurement-guide/ /tools/* 这些最值钱的着陆页 SEO 只活在 .astro
 *      源码里，pages 表根本没有行，只读表会得到一张漏掉核心页的假全表。
 *
 * 「已收录」以 sitemap.xml 为准，不在前端重算薄分类规则：sitemap 已经执行了
 * THIN_CATEGORY_MAX 的排除，重算等于把同一个判断写两处，迟早互相矛盾。
 *
 * 所有指标都从真实行算出来。这里没有、也不允许有「月搜索量」「当前排名」这类
 * 需要第三方数据源才成立的数字——那是编的，客户一眼能看穿。
 */

import { resolveIntent } from "./seoBoardIntent";

export type Row = {
    url: string;
    type: string;
    source: string;
    lang: string;
    status: string;
    kw: string;
    /** 来自内容库或页面源码的主攻词。人工登记只能补它的空，不能覆盖它，
     *  清除登记时要靠它还原——少了这份原值，取消登记后界面会留着旧词。 */
    srcKw: string;
    allKw: string[];
    desc: string;
    rawTitle: string;
    deliveredTitle?: string;
    noindex: boolean;
    titleSource: "DB" | "HTML";
    rendered: string;
    titleLen: number;
    descLen: number;
    indexed: boolean;
    missT: boolean;
    missD: boolean;
    missK: boolean;
    longT: boolean;
    shortT: boolean;
    longD: boolean;
    shortD: boolean;
    clash: boolean;
    clashWith: string[];
    score: number;
};

/** note 是中文备注；intent 是人工改判的搜索意图（空 = 走规则自动判定）。 */
export type Target = { kw: string; note: string; intent?: string };
export type Overrides = Record<string, { keyword?: string; note?: string; intent?: string }>;

export const ORIGIN = location.origin;

// 后缀本应从 BaseLayout 源码读（seo-audit.py 就是这么做的），浏览器读不到源码，
// 所以给常量 + 同步时拿真实页面反查校验，不一致就亮警告而不是静默算错。
export const DEFAULT_SUFFIX = " | MEIYU";
export const BRAND = /\bmeiyu\b|镁域/i;

export const TITLE_MAX = 60;
export const DESC_MAX = 160;
export const TITLE_MIN = 25;
export const DESC_MIN = 70;

export const TABLES: Record<string, { prefix: string; label: string; titleCol: string }> = {
    products: { prefix: "/products/", label: "产品页", titleCol: "title" },
    posts: { prefix: "/blog/", label: "博客文章", titleCol: "title" },
    pages: { prefix: "/", label: "CMS 单页", titleCol: "title" },
    videos: { prefix: "/videos/", label: "视频页", titleCol: "title" },
    categories: { prefix: "/categories/", label: "分类页", titleCol: "name" },
};

/** 每个类型一个色相，图例与表格 pill 共用，保证同一类型在整页都是同色。
 *  要盖全：漏一个类型就会退回默认灰，在一排彩色 pill 里看着像「未分类」。 */
export const TYPE_COLOR: Record<string, string> = {
    产品页: "var(--brass)",
    博客文章: "var(--blue)",
    分类页: "var(--violet)",
    视频页: "var(--teal)",
    "CMS 单页": "var(--green)",
    首页: "var(--brass-hi)",
    工具页: "var(--amber)",
    标签归档: "var(--blue-hi)",
    画廊归档: "var(--green)",
    "3D 指南": "var(--violet)",
    产品列表: "var(--brass)",
    博客列表: "var(--blue)",
    视频列表: "var(--teal)",
    分类列表: "var(--violet)",
    关于: "var(--teal)",
    采购须知: "var(--brass)",
    安装指南: "var(--blue)",
    对比页: "var(--amber)",
    售后政策: "var(--green)",
    认证合规: "var(--blue-hi)",
    灵感图库: "var(--violet)",
    制造能力: "var(--teal)",
    联系: "var(--green)",
    招聘: "var(--blue-hi)",
    政策页: "var(--ink-2)",
    转化页: "var(--ink-2)",
    其他单页: "var(--ink-2)",
};

export const FALLBACK_COLORS = [
    "var(--brass)", "var(--blue)", "var(--violet)", "var(--teal)",
    "var(--green)", "var(--amber)", "var(--blue-hi)", "var(--brass-hi)",
];

export function typeColor(t: string): string {
    return TYPE_COLOR[t] || "var(--ink-2)";
}

export const ISSUE_DEFS = [
    { key: "missK", glyph: "K", label: "缺主攻关键词", hint: "没有主攻词，搜索时页面排不上去", color: "var(--amber)" },
    { key: "missD", glyph: "D", label: "缺 meta 描述", hint: "Google 会自己截一段正文当摘要", color: "var(--red)" },
    { key: "longT", glyph: "T", label: "标题超 60 字符", hint: "搜索结果里标题会被截断", color: "var(--amber)" },
    { key: "longD", glyph: "D", label: "描述超 160 字符", hint: "超出部分不展示，写了等于没写", color: "var(--amber)" },
    { key: "shortT", glyph: "T", label: "标题短于 25 字符", hint: "太短，还有位置放限定词", color: "var(--blue)" },
    { key: "shortD", glyph: "D", label: "描述短于 70 字符", hint: "摘要太短，说明不了卖点", color: "var(--blue)" },
    { key: "clash", glyph: "!", label: "多页争同一主攻词", hint: "几个页面抢同一个词，排名互相抵消，要合并或分词", color: "var(--violet)" },
    { key: "missT", glyph: "T", label: "缺 SEO 标题", hint: "标题是空的", color: "var(--red)" },
];

export type IssueKey =
    | "missK" | "missD" | "longT" | "longD" | "shortT" | "shortD" | "clash" | "missT";

const TYPE_BY_HEAD: Array<[string, string]> = [
    ["/", "首页"], ["/about/", "关于"], ["/contact/", "联系"], ["/blog/", "博客列表"],
    ["/products/", "产品列表"], ["/videos/", "视频列表"], ["/categories/", "分类列表"],
    ["/tools/", "工具页"], ["/tags/", "标签归档"], ["/video-tags/", "标签归档"],
    ["/project-gallery/", "画廊归档"], ["/procurement-guide/", "采购须知"],
    ["/installation-guides/", "安装指南"], ["/interactive-guides/", "3D 指南"],
    ["/surface-treatment-comparison/", "对比页"], ["/after-sales/", "售后政策"],
    ["/certifications/", "认证合规"], ["/inspiration/", "灵感图库"],
    ["/manufacturing/", "制造能力"], ["/careers/", "招聘"],
    ["/privacy-policy/", "政策页"], ["/terms-of-use/", "政策页"], ["/thank-you/", "转化页"],
];

export function typeFor(p: string): string {
    for (const pair of TYPE_BY_HEAD) {
        if (p === pair[0]) return pair[1];
    }
    if (p.startsWith("/tools/")) return "工具页";
    if (p.startsWith("/tags/")) return "标签归档";
    if (p.startsWith("/video-tags/")) return "标签归档";
    if (p.startsWith("/project-gallery/")) return "画廊归档";
    if (p.startsWith("/interactive-guides/")) return "3D 指南";
    return "其他单页";
}

export function pathOf(u: string): string {
    try {
        return new URL(u, ORIGIN).pathname.replace(/\/+$/, "") + "/";
    } catch {
        return u;
    }
}

export type SyncMode = "fast" | "full";

/** 同步进度：frac 是 0–1 的真实完成比例，拿不到分母时不传，界面就只显示文字。 */
export type Progress = (label: string, frac?: number) => void;

export type SyncReport = {
    rows: Row[];
    indexed: Set<string>;
    notices: string[];
    suffix: string;
    suffixVerified: boolean;
    failed: string[];
    ms: number;
    mode: SyncMode;
    /** 内容库行数（分页累加）与静态页的抓/复用数，用来向业主解释时间花在哪 */
    dbRows: number;
    htmlFetched: number;
    htmlReused: number;
};

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const arr = (v: unknown): string[] =>
    Array.isArray(v) ? v.map(x => String(x ?? "").trim()).filter(Boolean) : [];

function blankRow(p: Partial<Row>): Row {
    const base: Row = {
        url: "", type: "其他单页", source: "html", lang: "en", status: "published",
        kw: "", srcKw: "", allKw: [], desc: "", rawTitle: "", noindex: false, titleSource: "HTML",
        rendered: "", titleLen: 0, descLen: 0, indexed: false,
        missT: false, missD: false, missK: false,
        longT: false, shortT: false, longD: false, shortD: false,
        clash: false, clashWith: [], score: 0,
    };
    return Object.assign(base, p);
}

async function getJSON(url: string, tries = 3): Promise<Record<string, unknown>> {
    let last: unknown = new Error("请求失败");
    for (let i = 0; i < tries; i++) {
        try {
            const r = await fetch(url, { credentials: "same-origin" });
            if (r.status === 401) {
                throw Object.assign(new Error("会话已过期，请重新登录"), { fatal: true });
            }
            if (!r.ok) throw new Error("HTTP " + r.status);
            return (await r.json()) as Record<string, unknown>;
        } catch (e) {
            if ((e as { fatal?: boolean }).fatal) throw e;
            last = e;
            await new Promise(s => setTimeout(s, 400 * (i + 1)));
        }
    }
    throw last;
}

/** sitemap 是公开端点，登录页也能读，用来显示真实的收录 URL 数。 */
export async function fetchSitemapPaths(): Promise<Set<string>> {
    const r = await fetch("/sitemap.xml?fresh=1", { cache: "no-store" });
    if (!r.ok) throw new Error("sitemap HTTP " + r.status);
    const t = await r.text();
    const set = new Set<string>();
    const re = /<loc>([^<]+)<\/loc>/g;
    let m = re.exec(t);
    while (m) {
        const p = pathOf(m[1]);
        if (!p.startsWith("/zh") && !p.startsWith("/de")) set.add(p);
        m = re.exec(t);
    }
    return set;
}

// 每页 1000 行：Free 档 Worker 10ms CPU/调用，一次 select 三万行光 JSON.parse 就超预算。
// 代理侧硬上限 2000，这里取 1000 留一倍余量。
const DB_PAGE = 1000;
// 死循环止损：total 若异常（例如代理返回了一个天文数字），最多拉 40 万行就停并说明。
const DB_MAX_PAGES = 400;

export async function fetchDbRows(
    onProgress: Progress,
): Promise<{ rows: Row[]; notices: string[] }> {
    const out: Row[] = [];
    const notices: string[] = [];
    const names = Object.keys(TABLES);
    for (let ti = 0; ti < names.length; ti++) {
        const table = names[ti];
        const cfg = TABLES[table];
        let offset = 0;
        let total = 0;
        for (let page = 0; page < DB_MAX_PAGES; page++) {
            const j = await getJSON(
                "/api/seo/db?table=" + table + "&offset=" + offset + "&limit=" + DB_PAGE,
            );
            if (j.error) throw new Error(table + " 读取失败：" + String(j.error));
            const rows = (j.rows || []) as Array<Record<string, unknown>>;
            total = typeof j.total === "number" ? j.total : offset + rows.length;
            const got = Math.min(offset + rows.length, total);
            // 进度按「第几张表 + 表内比例」折算，五张表平权。表内比例是真的，
            // 表间权重是估的——所以只用来画进度条，不当百分比数字显示。
            onProgress(
                `读内容库 ${table} ${got}/${total}`,
                (ti + (total ? got / total : 1)) / names.length,
            );
            for (const r of rows) {
                const lang = str(r.lang) || "en";
                const prefix = lang === "en" ? cfg.prefix : "/" + lang + cfg.prefix;
                const kws = arr(r.keywords);
                out.push(blankRow({
                    url: pathOf(prefix + str(r.slug) + "/"),
                    type: cfg.label,
                    source: table,
                    lang: lang,
                    status: str(r.status) || "published",
                    kw: kws[0] || "",
                    srcKw: kws[0] || "",
                    allKw: kws,
                    desc: str(r.seo_description).trim() || str(r.description).trim(),
                    rawTitle: str(r.seo_title).trim() || str(r[cfg.titleCol]),
                    titleSource: "DB",
                }));
            }
            offset += rows.length;
            if (j.done === true || rows.length === 0 || offset >= total) break;
            if (page === DB_MAX_PAGES - 1) {
                notices.push(`${table} 表超过 ${DB_MAX_PAGES * DB_PAGE} 行，本次只读到前 ${offset} 行`);
            }
        }
    }
    return { rows: out, notices: notices };
}

type HtmlMeta = { title: string; desc: string; kws: string[]; noindex: boolean };

function unescape(s: string): string {
    return s
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;|&apos;/g, "'")
        .replace(/&#8211;/g, "–")
        .replace(/&#8212;/g, "—")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&");
}

async function fetchHtmlMeta(url: string): Promise<HtmlMeta | null> {
    const ctl = new AbortController();
    const timer = window.setTimeout(() => ctl.abort(), 25000);
    try {
        // 不加 no-cache：边缘缓存里那份恰好就是 Google 抓到的交付字节，而且快得多
        const r = await fetch(url, { signal: ctl.signal });
        if (!r.ok) return null;
        const t = await r.text();
        const pick = (re: RegExp): string => {
            const m = t.match(re);
            return m ? m[1].trim() : "";
        };
        const title = unescape(pick(/<title[^>]*>([\s\S]*?)<\/title>/i)).replace(/\s+/g, " ");
        const desc = unescape(pick(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i));
        const kws = unescape(pick(/<meta\s+name=["']keywords["']\s+content=["']([^"']*)["']/i));
        const noindex = /<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(t);
        if (!title && !desc) return null;
        return {
            title: title,
            desc: desc,
            kws: kws ? kws.split(",").map(s => s.trim()).filter(Boolean) : [],
            noindex: noindex,
        };
    } finally {
        window.clearTimeout(timer);
    }
}

/**
 * 两种同步口径，回答「几万条是不是每次都要等几十分钟」：
 *
 *   full：内容库分页拉全 + 逐个抓静态页 HTML。静态页（/about/ /tools/* …）的数量
 *         是 sitemap 减五表覆盖，大约四十个，**不随产品数增长**，所以它不是瓶颈。
 *   fast：内容库仍拉全（那是会变的部分），静态页直接复用上次快照里的行，
 *         只抓新增 URL。改了 .astro 源码并重新部署后要用 full；看板的快照带着
 *         build 标识，站点一旦重新构建会自动走一次 full，不靠人记得切。
 */
export async function loadAll(
    onProgress: Progress,
    opts: { mode?: SyncMode; prev?: Row[]; suffix?: string; suffixVerified?: boolean } = {},
): Promise<SyncReport> {
    const t0 = performance.now();
    const notices: string[] = [];
    const mode: SyncMode = opts.mode === "fast" ? "fast" : "full";

    onProgress("读取 sitemap", 0);
    const indexed = await fetchSitemapPaths();
    const db = await fetchDbRows((s, f) => onProgress(s, typeof f === "number" ? f * 0.7 : undefined));
    notices.push(...db.notices);

    const covered = new Set(db.rows.map(r => r.url));
    const rest = [...indexed].filter(p => !covered.has(p)).sort();
    const prevHtml = new Map<string, Row>();
    if (mode === "fast") {
        for (const r of opts.prev || []) {
            if (r.source === "html") prevHtml.set(r.url, r);
        }
    }
    const reuse = rest.filter(p => prevHtml.has(p));
    const need = rest.filter(p => !prevHtml.has(p));
    const htmlRows: Row[] = reuse.map(p => prevHtml.get(p)!);
    const failed: string[] = [];

    // 并发 6：冷缓存的 SSR 列表页可能要几秒，串行四十页会拖到一分钟以上
    const BATCH = 6;
    for (let i = 0; i < need.length; i += BATCH) {
        const batch = need.slice(i, i + BATCH);
        const done = Math.min(i + BATCH, need.length);
        onProgress(
            `读线上页面 ${done}/${need.length}` + (reuse.length ? `（复用 ${reuse.length}）` : ""),
            0.7 + (done / need.length) * 0.3,
        );
        const got = await Promise.all(batch.map(async p => {
            try {
                const m = await fetchHtmlMeta(p);
                return { p: p, m: m };
            } catch {
                return { p: p, m: null as HtmlMeta | null };
            }
        }));
        for (const item of got) {
            if (!item.m) {
                failed.push(item.p);
                continue;
            }
            htmlRows.push(blankRow({
                url: item.p,
                type: typeFor(item.p),
                source: "html",
                rawTitle: item.m.title,
                deliveredTitle: item.m.title,
                desc: item.m.desc,
                kw: item.m.kws[0] || "",
                srcKw: item.m.kws[0] || "",
                allKw: item.m.kws,
                noindex: item.m.noindex,
                titleSource: "HTML",
            }));
        }
    }
    if (failed.length) {
        notices.push(failed.length + " 个页面没抓到（404 或超时），已跳过，表里不含它们");
    }

    const rows = db.rows.concat(htmlRows);
    const check = verifySuffix(rows, DEFAULT_SUFFIX);
    let suffix = check.suffix;
    let verified = check.verified;
    if (!verified && opts.suffixVerified && opts.suffix) {
        // 快速同步没抓到任何静态页时沿用上次反查到的后缀，别报一个假警告
        suffix = opts.suffix;
        verified = true;
    } else if (!verified) {
        notices.push(
            "没能从线上页面确认标题后缀，内容库行的「渲染后长度」按「"
            + DEFAULT_SUFFIX + "」估算，可能和线上有出入",
        );
    }
    onProgress("完成", 1);

    return {
        rows: rows,
        indexed: indexed,
        notices: notices,
        suffix: suffix,
        suffixVerified: verified,
        failed: failed,
        ms: Math.round(performance.now() - t0),
        mode: mode,
        dbRows: db.rows.length,
        htmlFetched: need.length - failed.length,
        htmlReused: reuse.length,
    };
}

/** 反查真实标题后缀：拿一个确定不带品牌的静态页，它的标题就是渲染后的成品。 */
export function verifySuffix(rows: Row[], guess: string): { suffix: string; verified: boolean } {
    let probe = rows.find(r => r.url === "/certifications/" && !BRAND.test(r.rawTitle));
    if (!probe) probe = rows.find(r => r.titleSource === "HTML" && r.rawTitle.includes("|") && !BRAND.test(r.rawTitle.split("|")[0]));
    if (!probe) return { suffix: guess, verified: false };
    const i = probe.rawTitle.lastIndexOf("|");
    if (i <= 0) return { suffix: guess, verified: false };
    return { suffix: probe.rawTitle.slice(i), verified: true };
}

export function normKw(s: string): string {
    return (s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff ]/g, " ").replace(/\s+/g, " ").trim();
}

export function analyse(rows: Row[], indexed: Set<string>, suffix: string): void {
    // 第一遍：长度与收录判定。冲突判定必须等这一遍做完——只有「进了 sitemap
    // 且没标 noindex」的行才真的在 Google 上互相竞争。
    for (const r of rows) {
        r.rendered = (r.deliveredTitle || (BRAND.test(r.rawTitle) ? r.rawTitle : r.rawTitle + suffix)).trim();
        r.titleLen = r.rendered.length;
        r.descLen = (r.desc || "").length;
        r.indexed = indexed.has(r.url);
        // 未发布的草稿不该出现在排名清单里；HTML 行没有 status，一律按已发布
        if (r.source !== "html" && r.status !== "published") r.noindex = true;
        r.missT = !r.rawTitle.trim();
        r.missD = !r.desc.trim();
        r.missK = !r.kw.trim();
        // 薄分类刻意 noindex 是策略不是缺陷，长度类问题不对它计分
        r.longT = !r.noindex && r.titleLen > TITLE_MAX;
        r.shortT = !r.noindex && r.titleLen > 0 && r.titleLen < TITLE_MIN;
        r.longD = !r.noindex && r.descLen > DESC_MAX;
        r.shortD = !r.noindex && r.descLen > 0 && r.descLen < DESC_MIN;
    }
    // 第二遍：只在真正参与排名的行里找抢词。
    // 早先把停放的翻译行（/zh/…，未启用多语言所以不进 sitemap）也算进来，
    // 于是「冲突 7 组」与「抢词 8 页」两个数字对不上账——同一个词在两个口径下
    // 被数了两次。看板给客户看，数字必须自洽。
    const byKw = new Map<string, Row[]>();
    for (const r of rows) {
        if (!r.kw || r.noindex || !r.indexed) continue;
        const k = normKw(r.kw);
        if (!k) continue;
        const list = byKw.get(k) || [];
        list.push(r);
        byKw.set(k, list);
    }
    // 第三遍：冲突与健康分
    for (const r of rows) {
        const group = r.kw ? byKw.get(normKw(r.kw)) : undefined;
        r.clash = !!group && group.length > 1;
        r.clashWith = r.clash && group ? group.filter(x => x.url !== r.url).map(x => x.url) : [];
        let s = 0;
        if (!r.missK) s += 30;
        if (!r.missT) s += 10;
        if (!r.missT && !r.longT && !r.shortT) s += 20;
        if (!r.missD) s += 10;
        if (!r.missD && !r.longD && !r.shortD) s += 20;
        if (!r.clash) s += 10;
        r.score = s;
    }
}

/** 参与排名的行：进了 sitemap 且没标 noindex。覆盖率与问题数都以它为分母。 */
export function liveRows(rows: Row[]): Row[] {
    return rows.filter(r => r.indexed && !r.noindex);
}

export function clashGroups(rows: Row[]): Array<{ kw: string; urls: string[] }> {
    const m = new Map<string, Row[]>();
    for (const r of liveRows(rows)) {
        if (!r.kw || r.noindex) continue;
        const k = normKw(r.kw);
        if (!k) continue;
        const list = m.get(k) || [];
        list.push(r);
        m.set(k, list);
    }
    const out: Array<{ kw: string; urls: string[] }> = [];
    for (const list of m.values()) {
        if (list.length > 1) out.push({ kw: list[0].kw, urls: list.map(r => r.url) });
    }
    return out.sort((a, b) => b.urls.length - a.urls.length);
}

export function issueCount(rows: Row[], key: string): number {
    let n = 0;
    for (const r of rows) {
        if ((r as unknown as Record<string, boolean>)[key] === true) n++;
    }
    return n;
}

export function hasIssue(r: Row): boolean {
    return r.missK || r.missD || r.missT || r.longT || r.longD || r.shortT || r.shortD || r.clash;
}

/** 池内词条是否已被某个收录页面覆盖（按归一化后的全词匹配，不只是主攻词）。 */
export function poolCoverage(targets: Target[], rows: Row[]): { done: number; owner: Record<string, string> } {
    const have = new Map<string, string>();
    for (const r of liveRows(rows)) {
        const list = r.allKw.length ? r.allKw : (r.kw ? [r.kw] : []);
        for (const k of list) {
            const n = normKw(k);
            if (n && !have.has(n)) have.set(n, r.url);
        }
    }
    let done = 0;
    const owner: Record<string, string> = {};
    for (const t of targets) {
        const u = have.get(normKw(t.kw));
        if (u) {
            done++;
            owner[t.kw] = u;
        }
    }
    return { done: done, owner: owner };
}

// ── 统一台账 ────────────────────────────────────────────────
// 业主口径：所有词在同一张表里从上往下排，做过内容的右侧显示真实标题与
// 描述，没做过的显示「待补充内容」，不拆成两个页面。所以台账的行不是「页面」
// 而是「词条」：页面贡献它的主攻词，关键词池贡献还没落地的词。
export type LedgerState = "done" | "todo" | "noword";

export type LedgerEntry = {
    key: string;
    kw: string;
    state: LedgerState;
    note: string;
    url: string;
    type: string;
    title: string;
    desc: string;
    titleLen: number;
    descLen: number;
    score: number;
    clash: boolean;
    noindex: boolean;
    indexed: boolean;
    lang: string;
    /** 搜索意图 / 内容类型。空串 = 未判定，不硬套一个类别。 */
    intent: string;
    intentWhy: string;
    intentManual: boolean;
    /** 指向真实页面行；待补词条没有页面，为 undefined */
    row?: Row;
};

export const STATE_LABEL: Record<LedgerState, string> = {
    done: "已做内容",
    todo: "待补内容",
    noword: "未定词",
};

export const STATE_ORDER: Record<LedgerState, number> = { done: 0, noword: 1, todo: 2 };

/**
 * 页面行 + 池内未落地词 → 一张台账。
 *
 * 去重口径：页面先按 URL 入表（没定词的页面也要出现，否则那些页就从清单里
 * 消失了）；池内词只在「它不等于某页的主攻词」时补一行——否则同一个词会出现两次。
 * 池内词命中了某页的副词时仍补行，但标为已做并指向那页，因为那个词确实有内容了。
 */
export function buildLedger(rows: Row[], targets: Target[], overrides: Overrides = {}): LedgerEntry[] {
    const out: LedgerEntry[] = [];
    const primary = new Set<string>();
    const byUrl = new Map<string, Row>();
    for (const r of rows) {
        byUrl.set(r.url, r);
        if (r.kw) primary.add(normKw(r.kw));
        const it = resolveIntent(r.kw, r.url, overrides[r.url]?.intent);
        out.push({
            key: "p:" + r.url,
            kw: r.kw,
            state: r.kw ? "done" : "noword",
            note: "",
            url: r.url,
            type: r.type,
            title: r.rendered,
            desc: r.desc,
            titleLen: r.titleLen,
            descLen: r.descLen,
            score: r.score,
            clash: r.clash,
            noindex: r.noindex,
            indexed: r.indexed,
            lang: r.lang,
            intent: it.key,
            intentWhy: it.why,
            intentManual: it.manual,
            row: r,
        });
    }
    const cov = poolCoverage(targets, rows);
    for (const t of targets) {
        const n = normKw(t.kw);
        if (!n || primary.has(n)) continue;
        const ownerUrl = cov.owner[t.kw];
        const r = ownerUrl ? byUrl.get(ownerUrl) : undefined;
        // 池词命中了某页时，改判以页面为准（同一个词不应该在两处有两个意图）
        const it = resolveIntent(t.kw, r ? r.url : "", r ? overrides[r.url]?.intent : t.intent);
        out.push({
            key: "t:" + n,
            kw: t.kw,
            state: r ? "done" : "todo",
            note: t.note,
            url: r ? r.url : "",
            type: r ? r.type : "",
            title: r ? r.rendered : "",
            desc: r ? r.desc : "",
            titleLen: r ? r.titleLen : 0,
            descLen: r ? r.descLen : 0,
            score: r ? r.score : -1,
            clash: r ? r.clash : false,
            noindex: r ? r.noindex : false,
            indexed: r ? r.indexed : false,
            lang: r ? r.lang : "en",
            intent: it.key,
            intentWhy: it.why,
            intentManual: it.manual,
            row: r,
        });
    }
    return out;
}

export function entryIssue(e: LedgerEntry): boolean {
    return !!e.row && hasIssue(e.row);
}