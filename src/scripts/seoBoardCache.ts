/**
 * seoBoardCache.ts — 台账快照的本地缓存（IndexedDB）
 *
 * 回答业主的问题：「每次打开都要同步吗？几万条是不是要等几十分钟？」
 * 不。打开看板先读这份快照，零网络请求就出全表；同步是显式动作，不是每次打开的税。
 *
 * 为什么用 IndexedDB 而不是 localStorage：
 *   localStorage 单域约 5MB 且是同步 API，几万行台账（每行几百字节）会直接超限，
 *   写的时候还会卡住主线程。IndexedDB 配额是磁盘级别的，读写异步，结构化克隆
 *   直接存对象数组，不用 JSON.stringify 一遍再 parse 回来。
 *
 * 快照只存「从线上读到的事实」，不存人工登记的词与关键词池——那两份每次打开都
 * 从 KV 拉最新的，否则你在另一台机器上补的词在这台看不到。
 */

import type { Row } from "./seoBoardData";

export type Snapshot = {
    at: number;
    mode: "fast" | "full";
    /** 写入时的站点构建标识（seo-board.astro 在 frontmatter 里打的构建时间）。
     *  对不上 = 静态页可能已重新部署，快照里的 HTML 行不再可信，自动走一次完整同步。 */
    build: string;
    /** 上次同步耗时，缓存条要拿它告诉业主「上一次花了多久」 */
    ms: number;
    suffix: string;
    suffixVerified: boolean;
    rows: Row[];
    indexed: string[];
    notices: string[];
};

const DB_NAME = "seob";
const STORE = "snap";
const KEY = "ledger";

function open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("IndexedDB 打不开"));
        req.onblocked = () => reject(new Error("IndexedDB 被其它标签页占用"));
    });
}

export async function readSnap(): Promise<Snapshot | null> {
    try {
        const db = await open();
        return await new Promise<Snapshot | null>((resolve) => {
            const tx = db.transaction(STORE, "readonly");
            const req = tx.objectStore(STORE).get(KEY);
            req.onsuccess = () => {
                const v = req.result as Snapshot | undefined;
                db.close();
                // 形状不对就当没有，别让一份坏缓存把整页卡死
                if (!v || !Array.isArray(v.rows) || !Array.isArray(v.indexed)) resolve(null);
                else resolve(v);
            };
            req.onerror = () => { db.close(); resolve(null); };
        });
    } catch {
        // 隐私模式 / 配额禁用下 IndexedDB 会直接抛错，退回「每次同步」而不是白屏
        return null;
    }
}

export async function writeSnap(s: Snapshot): Promise<boolean> {
    try {
        const db = await open();
        return await new Promise<boolean>((resolve) => {
            const tx = db.transaction(STORE, "readwrite");
            tx.objectStore(STORE).put(s, KEY);
            tx.oncomplete = () => { db.close(); resolve(true); };
            tx.onerror = () => { db.close(); resolve(false); };
            tx.onabort = () => { db.close(); resolve(false); };
        });
    } catch {
        return false;
    }
}

export async function clearSnap(): Promise<void> {
    try {
        const db = await open();
        await new Promise<void>((resolve) => {
            const tx = db.transaction(STORE, "readwrite");
            tx.objectStore(STORE).delete(KEY);
            tx.oncomplete = () => { db.close(); resolve(); };
            tx.onerror = () => { db.close(); resolve(); };
        });
    } catch { /* 清不掉也不影响功能 */ }
}