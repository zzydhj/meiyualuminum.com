/**
 * seoBoardKit.ts — 看板的 DOM / 反馈 / 格式化原语
 *
 * 单独一个文件的原因：图表、抽屉、关键词池三块都要用同一套 toast 与节点构造，
 * 复制三份的话「撤销」按钮的样式迟早会在其中一处走形。
 *
 * 这里没有业务状态，只有纯函数与副作用明确的 UI 原语，方便任何一块单独调用。
 */

export type ToastKind = "ok" | "warn" | "bad" | "info";

const TOAST_COLOR: Record<ToastKind, string> = {
    ok: "var(--green)",
    warn: "var(--amber)",
    bad: "var(--red)",
    info: "var(--blue)",
};

/** 按 id 取节点。缺节点直接抛错——静默返回 null 会让整块 UI 悄悄不渲染。 */
export function id<T extends HTMLElement = HTMLElement>(name: string): T {
    const n = document.getElementById(name);
    if (!n) throw new Error(`看板缺少节点 #${name}`);
    return n as T;
}

export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    cls?: string,
    txt?: string,
): HTMLElementTagNameMap[K] {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined) n.textContent = txt;
    return n;
}

export function clear(n: HTMLElement): void {
    n.replaceChildren();
}

export function pct(a: number, b: number): number {
    return b > 0 ? Math.round((a / b) * 100) : 0;
}

/** 带「撤销」的 toast。销毁性操作一律走它，别用 confirm 弹窗打断节奏。 */
export function toast(
    msg: string,
    kind: ToastKind = "info",
    action?: { label: string; run: () => void },
): void {
    const box = document.getElementById("toasts");
    if (!box) return;
    const t = el("div", "sb-toast");
    const dot = el("i");
    dot.style.background = TOAST_COLOR[kind];
    dot.style.boxShadow = `0 0 9px ${TOAST_COLOR[kind]}`;
    t.appendChild(dot);
    t.appendChild(el("span", "sb-toast-msg", msg));
    let timer = 0;
    const kill = () => {
        window.clearTimeout(timer);
        t.style.transition = "opacity .2s, transform .2s";
        t.style.opacity = "0";
        t.style.transform = "translateY(8px)";
        window.setTimeout(() => t.remove(), 220);
    };
    if (action) {
        const b = el("button", "sb-toast-act", action.label);
        b.addEventListener("click", () => {
            action.run();
            kill();
        });
        t.appendChild(b);
    }
    box.appendChild(t);
    // 带撤销的停留久一些：1.8 秒内找不到按钮等于没有撤销
    timer = window.setTimeout(kill, action ? 7000 : 3200);
    // 同时最多 4 条，否则连点导出会把右下角堆满
    while (box.children.length > 4) box.firstElementChild?.remove();
}

const RAF = new WeakMap<HTMLElement, number>();

/**
 * “下一帧再落终值”的入场动画助手。
 *
 * 不能无条件用 requestAnimationFrame：后台标签页里 rAF 被暂停，先置 0
 * 再等下一帧的写法会让图表永远停在 0（实测截图里环形弧、条形图、
 * 直方图全部空白）。隐藏或要求减少动画时直接落终值。
 */
export function nextFrame(fn: () => void): void {
    if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        fn();
        return;
    }
    requestAnimationFrame(fn);
}

/** 数字滚动。同一节点重复调用会先取消上一轮，避免两次同步的数字互相打架。 */
export function countUp(
    node: HTMLElement,
    to: number,
    fmt: (v: number) => string = v => String(v),
    ms = 850,
): void {
    const prev = RAF.get(node);
    if (prev) cancelAnimationFrame(prev);
    const from = Number(node.dataset.v || 0);
    node.dataset.v = String(to);
    // 后台标签页里 rAF 被暂停，动画永远不会跑完，数字会一直停在旧值。
    // 隐藏时直接落终值，回到前台看到的就已经是对的。
    if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches || from === to) {
        node.textContent = fmt(to);
        return;
    }
    const t0 = performance.now();
    const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        const e = 1 - Math.pow(1 - k, 3);
        node.textContent = fmt(Math.round(from + (to - from) * e));
        if (k < 1) RAF.set(node, requestAnimationFrame(step));
        else RAF.delete(node);
    };
    RAF.set(node, requestAnimationFrame(step));
}

/** KPI 卡右下角的迷你占比环。只画真实比例，不编造历史曲线。 */
export function miniRing(ratio: number, color: string, size = 34): string {
    const r = (size - 6) / 2;
    const c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(1, ratio)));
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
<g transform="rotate(-90 ${size / 2} ${size / 2})">
<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#e4e9f2" stroke-width="4"/>
<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="4"
 stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
</g></svg>`;
}

export function download(name: string, text: string, type: string): void {
    const a = el("a");
    const url = URL.createObjectURL(new Blob([text], { type }));
    a.href = url;
    a.download = name;
    a.click();
    // 立刻 revoke 在部分浏览器会掐断下载，给一拍
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function csvCell(v: unknown): string {
    const s = String(v ?? "").replace(/\r?\n/g, " ");
    return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function toCsv(head: string[], rows: unknown[][]): string {
    const lines = [head.map(csvCell).join(",")];
    for (const r of rows) lines.push(r.map(csvCell).join(","));
    // BOM：不加 Excel 会把中文列读成乱码
    return "\uFEFF" + lines.join("\r\n");
}

export async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        // 非安全上下文或用户拒权时退回旧 API，别让「复制」按钮变成一个死键
        const ta = el("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
            ok = document.execCommand("copy");
        } catch {
            ok = false;
        }
        ta.remove();
        return ok;
    }
}

export function debounce<A extends unknown[]>(fn: (...a: A) => void, ms: number): (...a: A) => void {
    let t = 0;
    return (...a: A) => {
        window.clearTimeout(t);
        t = window.setTimeout(() => fn(...a), ms);
    };
}

/** 按字符数截断并标出被切掉的部分——SERP 预览要让人看见「这里开始没了」。 */
export function cutAt(s: string, max: number): { head: string; tail: string } {
    if (s.length <= max) return { head: s, tail: "" };
    // 尽量断在词边界，跟 Google 的行为一致
    let i = max;
    const sp = s.lastIndexOf(" ", max);
    if (sp > max - 14) i = sp;
    return { head: s.slice(0, i).replace(/\s+$/, ""), tail: s.slice(i) };
}

export function relTime(ts: number): string {
    const s = Math.round((Date.now() - ts) / 1000);
    if (s < 60) return "刚刚";
    if (s < 3600) return `${Math.floor(s / 60)} 分钟前`;
    if (s < 86400) return `${Math.floor(s / 3600)} 小时前`;
    return `${Math.floor(s / 86400)} 天前`;
}