/**
 * /api/seo/db?table=<name> — 看板读库的鉴权代理
 *
 * 为什么不让浏览器直连 PostgREST：
 *   PUBLIC_SUPABASE_ANON_KEY 虽然名字里带 public，但 AGENTS.md 记着它对
 *   products / pages / categories / videos 有 UPDATE 与 DELETE 权限。放进客户端
 *   bundle 就等于把全站内容的写权限发给每一个查看源码的人——改动前 128 个 JS 文件
 *   里 0 个含这把 key，所以这个暴露完全是新代码引入的，必须在这里堵住。
 *
 * 为什么按表单次调用而不是服务端一次拉五表：
 *   Free 档 Worker 是 10ms CPU/调用，五表 ~300KB JSON 一次解析容易贴到上限。
 *   拆成五次，每次只解析几十 KB，稳在预算内；浏览器串行调用，多花的是墙钟时间，
 *   不是 CPU。这是内部页，慢半秒无所谓。
 *
 * 为什么还要分页（offset / limit）：
 *   业主的目标是几万条。一次 select 三万行，光是 JSON.parse 就远超 10ms，
 *   而且 PostgREST 默认还有行数上限。改成每页 1000 行（硬上限 2000），
 *   单次解析回到毫秒级，浏览器按 total 循环拉完。这样表长到几万也不会把
 *   Worker 打挂，进度还能真实地报「3000/34000」。
 *
 * ⚠ 排序必须是全序：只排 slug 不够。products 里已经有两行共用
 *   aluminum-wall-panels（一份是停放的 zh 翻译），Postgres 对并列行的返回顺序
 *   不保证稳定，offset 分页就会在页边界重复或漏行。五张表都有唯一 id，
 *   拿它做第二排序键才是确定的全序。
 */
export const prerender = false;

import type { APIRoute } from "astro";
import { supabase } from "../../../lib/supabase";
import { readToken, tokenValid } from "../../../lib/seoAuth";

// 表 → 看板需要的列。categories 用 name，且没有 status / lang 列（与其他四表不同）。
const SPECS: Record<string, { cols: string[]; label: string }> = {
    products: { cols: ["slug", "title", "seo_title", "seo_description", "keywords", "description", "status", "lang"], label: "产品页" },
    posts: { cols: ["slug", "title", "seo_title", "seo_description", "keywords", "description", "status", "lang"], label: "博客文章" },
    pages: { cols: ["slug", "title", "seo_title", "seo_description", "keywords", "status", "lang"], label: "CMS 单页" },
    videos: { cols: ["slug", "title", "seo_title", "seo_description", "keywords", "description", "status", "lang"], label: "视频页" },
    categories: { cols: ["slug", "name", "seo_title", "seo_description", "keywords", "description"], label: "分类页" },
};

const MAX_LIMIT = 2000;
const DEFAULT_LIMIT = 1000;

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });

export const GET: APIRoute = async ({ request, url }) => {
    // token 从原始 Cookie 头取：存在 SESSION KV 绑定会让 Astro 自动启用 session，
    // 而那种模式下 cookies.get() 返回的是对象而不是字符串（详见 seoAuth.readToken）。
    if (!(await tokenValid(readToken(request)))) {
        return json({ error: "未登录或会话已过期" }, 401);
    }

    const table = url.searchParams.get("table") || "";
    const spec = SPECS[table];
    if (!spec) return json({ error: "table 不在白名单内" }, 400);

    const rawLimit = Number(url.searchParams.get("limit"));
    const rawOffset = Number(url.searchParams.get("offset"));
    const limit = Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(MAX_LIMIT, Math.floor(rawLimit)) : DEFAULT_LIMIT;
    const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0;

    // count: "exact" 让浏览器知道总数，才能报真实进度并判断何时拉完；
    // 不靠「返回行数 < limit」猜结束，那在恰好整页时会多跑一次空请求。
    const res = await supabase
        .from(table)
        .select(spec.cols.join(","), { count: "exact" })
        .order("slug")
        .order("id")
        .range(offset, offset + limit - 1);

    // offset 越过表尾时 PostgREST 不是回空数组，而是回 PGRST103
    // 「Requested range not satisfiable」——直接当 502 抛出去的话，同步期间有人删了
    // 一行就会把整次同步弄失败。这里把它当成「没有下一页」，并单独取一次真实总数。
    if (res.error) {
        const code = (res.error as { code?: string }).code || "";
        if (code === "PGRST103" || /range/i.test(res.error.message)) {
            const head = await supabase.from(table).select("slug", { count: "exact", head: true });
            const total = typeof head.count === "number" ? head.count : offset;
            return json({ table, label: spec.label, rows: [], offset, limit, total, done: true });
        }
        return json({ error: res.error.message }, 502);
    }

    const rows = (res.data ?? []) as unknown as Array<Record<string, unknown>>;
    const total = typeof res.count === "number" ? res.count : offset + rows.length;
    return json({
        table,
        label: spec.label,
        rows,
        offset,
        limit,
        total,
        done: offset + rows.length >= total || rows.length === 0,
    });
};
