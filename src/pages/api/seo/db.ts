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

    // 一次拉满：默认 1000 行对这个体量够用，真超了就在响应里明说而不是静默截断，
    // 否则看板会给出一个「看起来完整」的少数结果——那比报错更糟。
    const res = await supabase.from(table).select(spec.cols.join(",")).order("slug")
        .range(0, 4999);
    if (res.error) return json({ error: res.error.message }, 502);

    const rows = (res.data ?? []) as unknown as Array<Record<string, unknown>>;
    if (rows.length >= 5000) {
        return json({
            table, label: spec.label, rows, truncated: true,
            warning: "该表行数达到 5000 上限，清单不完整"
        });
    }
    return json({ table, label: spec.label, rows, truncated: false });
};
