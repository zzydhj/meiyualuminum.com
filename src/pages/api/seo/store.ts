/**
 * /api/seo/store — 后台的两份私有数据，存 KV
 *
 *   ?key=targets    未做的关键词池（你说的那 3000 个词）
 *   ?key=overrides  静态页的核心关键词补充（源码里没有这个字段，只能人工填）
 *
 * 为什么这两份存 KV 而不是 Supabase：
 *   1. Supabase 的 anon key 是公开的，新表若不配 RLS 就等于把整份关键词规划挂在
 *      公网让人白读——那正是你花钱做排名想守住的东西。
 *   2. 配 RLS 要你在 Dashboard 跑 DDL，多一步就多一个出错面。
 *   3. KV 只有 Worker 能碰，公众与抓取器拿不到，天然私密。
 *
 * ⚠ key 必须走白名单。少了这道白名单，登录后的请求就能往 SESSION namespace
 *   里写任意 key，把借来的命名空间变成公共草稿纸。
 *
 * 数据本身（五表的 seo 字段）不在这里代理：它本来就由公开站点的 HTML 与
 * 公开 anon key 决定，代理一层只会把 CPU 花在一个伪装成隐私的东西上。
 */
export const prerender = false;

import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { readToken, tokenValid } from "../../../lib/seoAuth";

const ALLOWED: Record<string, { kv: string; max: number }> = {
    targets: { kv: "seob:targets", max: 20000 },
    overrides: { kv: "seob:overrides", max: 5000 },
};

const MAX_BYTES = 1_500_000;

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });

function store(): KVNamespace | null {
    return (env as unknown as { SESSION?: KVNamespace }).SESSION ?? null;
}

async function guard(request: Request): Promise<Response | null> {
    // 见 seoAuth.readToken：存在 SESSION KV 绑定后 cookies.get() 不再是字符串
    if (!(await tokenValid(readToken(request)))) {
        return json({ error: "未登录或会话已过期" }, 401);
    }
    return null;
}

export const GET: APIRoute = async ({ request, url }) => {
    const blocked = await guard(request);
    if (blocked) return blocked;

    const key = url.searchParams.get("key") || "";
    const cfg = ALLOWED[key];
    if (!cfg) return json({ error: "key 不在白名单内" }, 400);

    const s = store();
    if (!s) return json({ error: "KV 绑定 SESSION 不可用" }, 500);

    const raw = await s.get(cfg.kv);
    if (!raw) return json({ key, value: key === "targets" ? [] : {} });
    try {
        return json({ key, value: JSON.parse(raw) });
    } catch {
        // 存进去的东西读不出来时别 500 到底：回空值并说明，页面不至于整块打不开
        return json({ key, value: key === "targets" ? [] : {}, warning: "KV 里的内容不是合法 JSON，已按空处理" });
    }
};

export const PUT: APIRoute = async ({ request, url }) => {
    const blocked = await guard(request);
    if (blocked) return blocked;

    const key = url.searchParams.get("key") || "";
    const cfg = ALLOWED[key];
    if (!cfg) return json({ error: "key 不在白名单内" }, 400);

    const body = await request.text();
    if (body.length > MAX_BYTES) return json({ error: `内容过大（上限 ${MAX_BYTES / 1000} KB）` }, 413);

    let parsed: unknown;
    try {
        parsed = JSON.parse(body);
    } catch {
        return json({ error: "请求体不是合法 JSON" }, 400);
    }

    const n = Array.isArray(parsed) ? parsed.length : Object.keys(parsed as object).length;
    if (n > cfg.max) return json({ error: `条目过多（上限 ${cfg.max}）` }, 413);

    const s = store();
    if (!s) return json({ error: "KV 绑定 SESSION 不可用" }, 500);

    await s.put(cfg.kv, body);
    return json({ ok: true, key, count: n, bytes: body.length });
};
