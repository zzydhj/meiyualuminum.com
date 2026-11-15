/**
 * seoBoardPool.ts — 待做关键词池
 *
 * 这是「3000 个词做了 100 个」那件事的落地处：粘贴进来的是还没做的词，
 * 每次同步后自动比对全站已有关键词，命中的自动划掉并标出是哪个页面接走了它。
 * 所以进度不是手填的，是从真实页面算出来的——客户看到的百分比可核对。
 *
 * 池只存关键词，不存 URL。页面缺词是「问题诊断」里的事，两件事混进一个列表
 * 会让导出文件没法直接交给写手。
 */

import { clear, copyText, download, el, id, pct, toast } from "./seoBoardKit";
import { normKw, poolCoverage } from "./seoBoardData";
import type { Row, Target } from "./seoBoardData";
import { emptyBlock } from "./seoBoardCharts";

export type PoolHandlers = {
    getTargets: () => Target[];
    getRows: () => Row[];
    getQuery: () => string;
    commit: (next: Target[], msg: string) => Promise<boolean>;
    openRow: (url: string) => void;
};

export function parsePool(text: string): Target[] {
    const out: Target[] = [];
    const seen = new Set<string>();
    for (const line of text.split(/\r?\n/)) {
        const s = line.trim();
        if (!s || s.startsWith("#")) continue;
        const i = s.indexOf("|");
        const kw = (i > 0 ? s.slice(0, i) : s).trim();
        const note = i > 0 ? s.slice(i + 1).trim() : "";
        if (!kw) continue;
        const key = normKw(kw);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ kw: kw, note: note });
    }
    return out;
}

export function poolToText(list: Target[]): string {
    return list.map(t => (t.note ? t.kw + " | " + t.note : t.kw)).join("\n");
}

export function initPool(h: PoolHandlers): { render: () => void } {
    const ta = id<HTMLTextAreaElement>("pool-in");
    const saveBtn = id<HTMLButtonElement>("btn-pool-save");
    let dragFrom = -1;

    const markDirty = () => {
        const dirty = ta.value !== poolToText(h.getTargets());
        saveBtn.textContent = dirty ? "保存改动 ●" : "保存";
        saveBtn.classList.toggle("sb-dirty", dirty);
    };

    const save = async () => {
        const next = parsePool(ta.value);
        const before = h.getTargets().length;
        const ok = await h.commit(next, `关键词池已保存 ${next.length} 条`);
        if (ok) {
            const dropped = before - next.length;
            if (dropped > 0) toast(`已移除 ${dropped} 条重复或空行`, "info");
            markDirty();
        }
    };

    saveBtn.addEventListener("click", () => void save());
    ta.addEventListener("input", markDirty);
    ta.addEventListener("keydown", e => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            void save();
        }
    });

    id("btn-pool-export").addEventListener("click", () => {
        const list = h.getTargets();
        if (!list.length) {
            toast("池是空的，没有可导出的内容", "warn");
            return;
        }
        download("meiyu-seo-targets.json", JSON.stringify(list, null, 2), "application/json");
        toast(`已导出 ${list.length} 条关键词`, "ok");
    });

    id("btn-pool-copy").addEventListener("click", async () => {
        const list = h.getTargets();
        if (!list.length) {
            toast("池是空的", "warn");
            return;
        }
        const ok = await copyText(list.map(t => t.kw).join("\n"));
        toast(ok ? `已复制 ${list.length} 个词` : "复制失败，请手动选择", ok ? "ok" : "bad");
    });

    const file = id<HTMLInputElement>("pool-file");
    id("btn-pool-import").addEventListener("click", () => file.click());
    file.addEventListener("change", async () => {
        const f = file.files && file.files[0];
        if (!f) return;
        try {
            const data = JSON.parse(await f.text());
            if (!Array.isArray(data)) throw new Error("文件内容不是数组");
            const list: Target[] = [];
            const seen = new Set<string>();
            for (const item of data) {
                const raw = typeof item === "string" ? item : String(item?.kw ?? item?.keyword ?? "");
                const kw = raw.trim();
                if (!kw || seen.has(normKw(kw))) continue;
                seen.add(normKw(kw));
                list.push({ kw: kw, note: String(item?.note ?? "").trim() });
            }
            if (!list.length) throw new Error("没有解析出任何关键词");
            const prev = h.getTargets();
            const ok = await h.commit(list, `已导入 ${list.length} 条关键词`);
            if (ok) {
                toast(`导入完成，替换了原有 ${prev.length} 条`, "ok", {
                    label: "撤销导入",
                    run: () => void h.commit(prev, `已还原为导入前的 ${prev.length} 条`),
                });
            }
        } catch (err) {
            toast("导入失败：" + (err as Error).message, "bad");
        } finally {
            file.value = "";
        }
    });

    function render(): void {
        const list = h.getTargets();
        const rows = h.getRows();
        const cov = poolCoverage(list, rows);
        const donePct = pct(cov.done, list.length);

        id("pool-n").textContent = String(list.length);
        id("pool-hint").textContent = list.length
            ? `${cov.done} / ${list.length} 已被页面接走 · ${donePct}%`
            : "粘贴关键词后点保存";

        const prog = id("pool-progress");
        clear(prog);
        const a = el("i");
        a.style.background = "linear-gradient(90deg, var(--green), #7ff0c6)";
        a.style.width = "0%";
        const b = el("i");
        b.style.background = "linear-gradient(90deg, var(--brass-dim), var(--brass))";
        b.style.width = "0%";
        prog.appendChild(a);
        prog.appendChild(b);
        requestAnimationFrame(() => {
            a.style.width = donePct + "%";
            b.style.width = (list.length ? 100 - donePct : 0) + "%";
        });

        const legend = id("pool-legend");
        clear(legend);
        const liveDone = rows.filter(r => r.indexed && !r.noindex && !r.missK).length;
        for (const item of [
            ["var(--green)", `池内已落地 ${cov.done}`],
            ["var(--brass)", `池内待做 ${list.length - cov.done}`],
            ["var(--blue)", `全站已定主攻词 ${liveDone}`],
        ] as const) {
            const s = el("span", "sb-pool-lg");
            const i = el("i");
            i.style.background = item[0];
            s.appendChild(i);
            s.appendChild(document.createTextNode(item[1]));
            legend.appendChild(s);
        }

        if (document.activeElement !== ta) ta.value = poolToText(list);
        markDirty();

        const box = id("pool-list");
        clear(box);
        const q = h.getQuery().trim().toLowerCase();
        const shown = list
            .map((t, i) => ({ t: t, i: i }))
            .filter(x => !q || x.t.kw.toLowerCase().includes(q) || x.t.note.toLowerCase().includes(q));

        if (!list.length) {
            box.appendChild(emptyBlock("池还是空的", "把待做的关键词一行一个粘进左边，点保存"));
            return;
        }
        if (!shown.length) {
            box.appendChild(emptyBlock("没有匹配的词", "换个搜索词，或清空右上角的搜索框"));
            return;
        }

        for (const item of shown) {
            const t = item.t;
            const owner = cov.owner[t.kw];
            const row = el("div", "sb-pool-item");
            row.draggable = !q;
            row.dataset.i = String(item.i);

            const grip = el("span", "sb-grip", "⠿");
            grip.title = q ? "搜索状态下不能拖动排序" : "拖动调整优先顺序";
            row.appendChild(grip);

            const k = el("div", "k");
            k.appendChild(el("b", undefined, t.kw));
            if (t.note) k.appendChild(el("span", undefined, t.note));
            row.appendChild(k);

            if (owner) {
                const pill = el("button", "sb-pill p-ok sb-pool-owner", "已落地");
                pill.title = "由 " + owner + " 接走，点击查看";
                pill.addEventListener("click", () => h.openRow(owner));
                row.appendChild(pill);
            } else {
                row.appendChild(el("span", "sb-pill p-mute", "待做"));
            }

            const del = el("button", "sb-pool-del", "✕");
            del.title = "从池里移除";
            del.addEventListener("click", () => {
                const cur = h.getTargets();
                const at = cur.findIndex(x => normKw(x.kw) === normKw(t.kw));
                if (at < 0) return;
                const removed = cur[at];
                const next = cur.slice(0, at).concat(cur.slice(at + 1));
                void h.commit(next, "").then(ok => {
                    if (!ok) return;
                    toast(`已移除「${removed.kw}」`, "info", {
                        label: "撤销",
                        run: () => {
                            const now = h.getTargets();
                            void h.commit(now.slice(0, at).concat([removed], now.slice(at)), "已撤销移除");
                        },
                    });
                });
            });
            row.appendChild(del);

            if (!q) {
                row.addEventListener("dragstart", e => {
                    dragFrom = item.i;
                    row.classList.add("dragging");
                    e.dataTransfer?.setData("text/plain", String(item.i));
                    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
                });
                row.addEventListener("dragend", () => {
                    row.classList.remove("dragging");
                    dragFrom = -1;
                    for (const n of box.querySelectorAll(".drop-at")) n.classList.remove("drop-at");
                });
                row.addEventListener("dragover", e => {
                    if (dragFrom < 0) return;
                    e.preventDefault();
                    row.classList.add("drop-at");
                });
                row.addEventListener("dragleave", () => row.classList.remove("drop-at"));
                row.addEventListener("drop", e => {
                    e.preventDefault();
                    row.classList.remove("drop-at");
                    const to = item.i;
                    if (dragFrom < 0 || dragFrom === to) return;
                    const cur = h.getTargets().slice();
                    const moved = cur.splice(dragFrom, 1)[0];
                    cur.splice(to, 0, moved);
                    dragFrom = -1;
                    void h.commit(cur, "顺序已保存");
                });
            }
            box.appendChild(row);
        }
    }

    return { render: render };
}