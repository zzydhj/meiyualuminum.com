/**
 * seoBoardEdit.ts — 台账里的「增」：批量粘贴、导入 / 导出 JSON
 *
 * 为什么没有独立的关键词池了：
 *   池子是页面清单还是「页面表」时的产物——那时没写页面的词没有行可放，只能另存。
 *   合并成统一台账之后，池子就变成同一份数据的第二个编辑入口：删池子里的词，
 *   台账那行也跟着没，还要多一步同步。业主的判断是对的，一个表能做的事不要两个地方做。
 *   现在增删改都在台账里：加号插一行直接打字，勾选后批量删除，双击词就地改。
 *
 * 这里只保留「一次贴几百个词」这一件事——那是表格逐行打字做不到的，
 * 而它是新增动作的一个入口，不是另一份需要维护的清单。
 */

import { download, el, id, toast } from "./seoBoardKit";
import { normKw } from "./seoBoardData";
import type { Target } from "./seoBoardData";
import { INTENTS, INTENT_BY_KEY, isIntentKey } from "./seoBoardIntent";

export type EditHandlers = {
    getTargets: () => Target[];
    commit: (next: Target[], msg: string) => Promise<boolean>;
};

/** 一行一个词，`|` 分隔备注，再一个 `|` 可以指定意图（中文名或英文 key）。 */
export function parseLines(text: string): Target[] {
    const out: Target[] = [];
    const seen = new Set<string>();
    for (const line of text.split(/\r?\n/)) {
        const s = line.trim();
        if (!s || s.startsWith("#")) continue;
        const parts = s.split("|").map(x => x.trim());
        const kw = parts[0];
        if (!kw) continue;
        const key = normKw(kw);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const t: Target = { kw: kw, note: parts[1] || "" };
        const raw = (parts[2] || "").toLowerCase();
        const hit = INTENTS.find(d => d.key === raw || d.label === parts[2]);
        if (hit) t.intent = hit.key;
        out.push(t);
    }
    return out;
}

export function targetsToText(list: Target[]): string {
    return list.map(t => {
        let s = t.kw;
        if (t.note || t.intent) s += " | " + (t.note || "");
        if (t.intent) s += " | " + (INTENT_BY_KEY[t.intent]?.label || t.intent);
        return s;
    }).join("\n");
}

let modal: HTMLElement | null = null;

export function closeModal(): void {
    if (!modal) return;
    modal.remove();
    modal = null;
}

export function modalOpen(): boolean {
    return !!modal;
}

function shell(title: string, sub: string): { root: HTMLElement; body: HTMLElement; foot: HTMLElement } {
    closeModal();
    const root = el("div", "sb-modal-root");
    const scrim = el("div", "sb-scrim");
    scrim.addEventListener("click", closeModal);
    root.appendChild(scrim);
    const box = el("div", "sb-modal");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    const h = el("div", "sb-modal-h");
    const ht = el("div");
    ht.appendChild(el("h3", undefined, title));
    ht.appendChild(el("p", undefined, sub));
    h.appendChild(ht);
    const x = el("button", "sb-x", "✕");
    x.setAttribute("aria-label", "关闭");
    x.addEventListener("click", closeModal);
    h.appendChild(x);
    box.appendChild(h);
    const body = el("div", "sb-modal-b");
    box.appendChild(body);
    const foot = el("div", "sb-modal-f");
    box.appendChild(foot);
    root.appendChild(box);
    document.body.appendChild(root);
    modal = root;
    return { root, body, foot };
}

export function initEdit(h: EditHandlers): {
    openPaste: () => void;
    importJson: () => void;
    exportJson: () => void;
} {
    function openPaste(): void {
        const { body, foot } = shell(
            "批量新增词条",
            "一行一个词。用 | 分隔中文备注，再一个 | 可以指定意图。已存在的词会自动跳过，不会覆盖。",
        );
        const ta = el("textarea", "sb-paste");
        ta.spellcheck = false;
        ta.placeholder = "aluminum ceiling panel for airport | 机场航站楼 | 产品场景\n"
            + "aluminum ceiling panel supplier | 采购词 | 采购询价\n"
            + "how to install aluminum baffle ceiling | 安装教程 | 安装施工";
        body.appendChild(ta);

        const legend = el("div", "sb-paste-legend");
        legend.appendChild(el("span", undefined, "意图可写："));
        for (const d of INTENTS) {
            const c = el("i", undefined, d.label);
            c.style.color = d.color;
            c.style.borderColor = `color-mix(in srgb, ${d.color} 32%, transparent)`;
            c.style.background = `color-mix(in srgb, ${d.color} 9%, #ffffff)`;
            legend.appendChild(c);
        }
        legend.appendChild(el("span", undefined, "留空则按规则自动判定"));
        body.appendChild(legend);

        const preview = el("div", "sb-paste-preview", "粘贴后这里会显示将新增多少条、跳过多少条");
        body.appendChild(preview);

        const ok = el("button", "sb-btn sb-btn-gold", "新增到台账");
        ok.disabled = true;
        const cancel = el("button", "sb-btn sb-btn-ghost", "取消");
        cancel.addEventListener("click", closeModal);

        let parsed: Target[] = [];
        const recount = () => {
            parsed = parseLines(ta.value);
            const have = new Set(h.getTargets().map(t => normKw(t.kw)));
            const fresh = parsed.filter(t => !have.has(normKw(t.kw)));
            const dup = parsed.length - fresh.length;
            preview.textContent = parsed.length
                ? `解析出 ${parsed.length} 条 · 将新增 ${fresh.length} 条`
                + (dup ? ` · 跳过已存在 ${dup} 条` : "")
                : "粘贴后这里会显示将新增多少条、跳过多少条";
            preview.classList.toggle("bad", parsed.length > 0 && fresh.length === 0);
            ok.disabled = fresh.length === 0;
            ok.textContent = fresh.length ? `新增 ${fresh.length} 条` : "新增到台账";
        };
        ta.addEventListener("input", recount);
        ok.addEventListener("click", async () => {
            const have = new Set(h.getTargets().map(t => normKw(t.kw)));
            const fresh = parsed.filter(t => !have.has(normKw(t.kw)));
            if (!fresh.length) return;
            ok.disabled = true;
            // 新词排在最前面：刚加的词要立刻看得见，不用翻到最后一页去找
            const next = fresh.concat(h.getTargets());
            if (await h.commit(next, `已新增 ${fresh.length} 条词条`)) closeModal();
            else ok.disabled = false;
        });
        foot.appendChild(cancel);
        foot.appendChild(ok);
        window.setTimeout(() => ta.focus(), 40);
    }

    const file = id<HTMLInputElement>("ledger-file");

    function importJson(): void {
        file.click();
    }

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
                const t: Target = { kw: kw, note: String(item?.note ?? "").trim() };
                if (isIntentKey(item?.intent)) t.intent = item.intent;
                list.push(t);
            }
            if (!list.length) throw new Error("没有解析出任何关键词");
            const prev = h.getTargets();
            const have = new Set(prev.map(t => normKw(t.kw)));
            const fresh = list.filter(t => !have.has(normKw(t.kw)));
            if (!fresh.length) {
                toast("文件里的词台账里都已经有了，没有新增", "info");
                return;
            }
            // 导入是追加不是替换：替换会把业主自己登记的词连带删掉，
            // 那正是「另一个地方一删就全没」的老毛病。
            if (await h.commit(fresh.concat(prev), `已导入 ${fresh.length} 条新词`)) {
                toast(`导入完成：新增 ${fresh.length} 条，跳过已存在 ${list.length - fresh.length} 条`, "ok");
            }
        } catch (err) {
            toast("导入失败：" + (err as Error).message, "bad");
        } finally {
            file.value = "";
        }
    });

    function exportJson(): void {
        const list = h.getTargets();
        if (!list.length) {
            toast("台账里还没有规划词，没有可导出的内容", "warn");
            return;
        }
        download("meiyu-seo-plan.json", JSON.stringify(list, null, 2), "application/json");
        toast(`已导出 ${list.length} 条规划词`, "ok");
    }

    return { openPaste, importJson, exportJson };
}