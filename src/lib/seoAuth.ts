/**
 * seoAuth.ts — /seo-board/ 后台的会话与限流原语
 *
 * 为什么走 KV 而不是签名 cookie：token 存 KV 才能一键登出、一键踢人，
 * 也免去在 Worker 里做 HMAC 与密钥轮换。SESSION 这个 namespace 已在 wrangler.jsonc
 * 里钉死（适配器自动开通会每次留一个孤儿），本项目此前没人用它，所以直接借用，
 * 但所有 key 都加 `seob:` 前缀——将来若启用 Astro 的 session API 也不会撞车。
 *
 * ⚠ Astro v6 起 `locals.runtime.env` 被移除，访问它会直接抛错（适配器里留的是报错用
 * 的 getter）。绑定一律从 `cloudflare:workers` 的 env 取。
 */
import { env } from "cloudflare:workers";

export const COOKIE = "seob_session";
export const TTL_SECONDS = 8 * 3600;          // 一个工作日，过期重新输密码
const KEY_PREFIX = "seob:tok:";
const FAIL_PREFIX = "seob:fail:";
export const MAX_FAILS = 5;
export const FAIL_WINDOW = 15 * 60;           // 15 分钟内 5 次错就拒

/**
 * 从原始 Cookie 头取 token，不要用 Astro 的 cookies.get()。
 *
 * 坑在这里：只要 Worker 上存在名为 SESSION 的 KV 绑定，Astro 就会自动启用 session
 * 功能（启动日志：“Enabling sessions with Cloudflare KV with the \"SESSION\" KV binding”），
 * 而 session 模式下的 cookies API 会把 get() 的返回从字符串换成 cookie 对象。
 * 实测拿到的就是 String(raw) === "[object Object]"（长 15），于是 token 永远校验
 * 不过、登录后所有接口始终 401。写侧（cookies.set）不受影响，所以只读侧自己解析。
 */
export function readToken(request: Request): string | undefined {
    const header = request.headers.get("cookie");
    if (!header) return undefined;
    for (const part of header.split(";")) {
        const i = part.indexOf("=");
        if (i < 0) continue;
        if (part.slice(0, i).trim() === COOKIE) {
            const v = part.slice(i + 1).trim();
            return v.startsWith("s:") ? v.slice(2) : v;   // Express 风格的 s: 前缀不在本项里，但防一手
        }
    }
    return undefined;
}

type KV = {
    get(k: string, o?: unknown): Promise<unknown>;
    put(k: string, v: string, o?: unknown): Promise<unknown>;
    delete(k: string): Promise<unknown>;
};

function kv(): KV {
    const store = (env as unknown as { SESSION?: KV }).SESSION;
    if (!store) throw new Error("KV 绑定 SESSION 不可用：检查 wrangler.jsonc 的 kv_namespaces");
    return store;
}

/** 摘要后比较，避免逐字符比较的时间差把密码长度和公共前缀泄露出去。 */
async function digest(s: string): Promise<string> {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function checkPassword(given: string): Promise<boolean> {
    const want = (env as unknown as { SEO_BOARD_PASSWORD?: string }).SEO_BOARD_PASSWORD;
    if (!want) {
        // 不静默失败成「密码错」——那会让人一直以为是密码问题而不是没配 secret
        throw new Error("SEO_BOARD_PASSWORD 未设置：在项目根执行 npx wrangler secret put SEO_BOARD_PASSWORD");
    }
    if (!given || given.length > 512) return false;
    const [a, b] = await Promise.all([digest(given), digest(want)]);
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

export function newToken(): string {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function issueToken(token: string, meta: Record<string, unknown>): Promise<void> {
    await kv().put(KEY_PREFIX + token, JSON.stringify({ ...meta, at: Date.now() }),
        { expirationTtl: TTL_SECONDS });
}

export async function revokeToken(token: string): Promise<void> {
    if (token) await kv().delete(KEY_PREFIX + token);
}

export async function tokenValid(token: string | undefined | null): Promise<boolean> {
    if (!token || !/^[0-9a-f]{48}$/.test(token)) return false;
    return (await kv().get(KEY_PREFIX + token)) !== null;
}

/** 失败计数：防在线猜密码。KV 写放大在这里可接受（只有失败才写）。 */
export async function failsFor(ip: string): Promise<number> {
    const raw = (await kv().get(FAIL_PREFIX + (ip || "unknown"))) as string | null;
    return raw ? Number(raw) || 0 : 0;
}

export async function bumpFails(ip: string): Promise<number> {
    const n = (await failsFor(ip)) + 1;
    await kv().put(FAIL_PREFIX + (ip || "unknown"), String(n), { expirationTtl: FAIL_WINDOW });
    return n;
}

export async function clearFails(ip: string): Promise<void> {
    // 必须与 bumpFails 用同一个 key：早先这里写了 `if (ip)`，而本地/无
    // cf-connecting-ip 时 ip 就是空串——计数照写、成功登录后却不清零，
    // 结清不了的人会被自己的历史失败锁在门外。
    await kv().delete(FAIL_PREFIX + (ip || "unknown"));
}
