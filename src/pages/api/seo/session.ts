/**
 * /api/seo/session — 后台登录与会话
 *
 * POST   {password}  → 校验通过则发 httpOnly cookie，token 落 KV（8h）
 * GET                → 当前会话是否有效（面板首屏用它决定显示登录卡还是表格）
 * DELETE             → 撤销 token 并清 cookie
 *
 * 只有这三个动作跑在 Worker 里，每次一两个 KV 操作，CPU 远低于 Free 档 10ms/调用
 * 的预算。数据本身不在这里代理——见 targets.ts 顶部说明。
 */
export const prerender = false;

import type { APIRoute } from "astro";
import {
    COOKIE,
    TTL_SECONDS,
    MAX_FAILS,
    bumpFails,
    checkPassword,
    clearFails,
    failsFor,
    issueToken,
    newToken,
    readToken,
    revokeToken,
    tokenValid,
} from "../../../lib/seoAuth";

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });

export const GET: APIRoute = async ({ request }) => {
    const authed = await tokenValid(readToken(request));
    return json({ authed, ttl: authed ? TTL_SECONDS : 0 });
};

export const POST: APIRoute = async ({ request, cookies, clientAddress }) => {
    const ip = clientAddress || "";
    const prior = await failsFor(ip);
    if (prior >= MAX_FAILS) {
        return json({ error: "失败次数过多，请 15 分钟后再试" }, 429);
    }

    let password = "";
    try {
        password = String((await request.json()).password ?? "");
    } catch {
        return json({ error: "请求体不是合法 JSON" }, 400);
    }

    try {
        if (!(await checkPassword(password))) {
            const n = await bumpFails(ip);
            return json(
                { error: n >= MAX_FAILS ? "失败次数过多，已临时锁定" : "密码不对" },
                n >= MAX_FAILS ? 429 : 401,
            );
        }
    } catch (e) {
        // secret 没配时是运维状态，不是密码错：把真实原因回给页面，否则只会看到 401
        return json({ error: (e as Error).message }, 500);
    }

    await clearFails(ip);
    const token = newToken();
    await issueToken(token, { ip });
    cookies.set(COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: true,
        path: "/",
        maxAge: TTL_SECONDS,
    });
    return json({ authed: true, ttl: TTL_SECONDS });
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
    // 读用原始 Cookie 头（见 seoAuth.readToken），写仍用 cookies API：
    // 它输出的 Set-Cookie 实测就是对的，只有 get() 被 session 模式改了语义
    await revokeToken(readToken(request));
    cookies.delete(COOKIE, { path: "/" });
    return json({ authed: false });
};
