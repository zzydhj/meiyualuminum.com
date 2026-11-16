/**
 * seoBoardIntent.ts — 每个词的搜索意图 / 内容类型判定
 *
 * 业主口径：这个词到底该配什么内容——采购询价、选型对比、购买指南、安装施工、
 * 技术规格、知识科普、维护保养，还是产品与场景词。台账里多一列，一眼看出
 * 「这个词我们要写的是哪一种文章」。
 *
 * 判定是**规则**不是猜测：按关键词里的动作信号顺序匹配，第一条命中即定性，
 * 并把命中的理由一起返回，抽屉里如实展示「为什么判成这一类」。
 * 没有任何信号时不硬套——退到产品场景词；连页面家族都认不出的（政策页、
 * 招聘页）留空为「未判定」，不编一个类别糊上去。
 *
 * 人工改判优先于规则：业主比规则更懂自己的词。改判只落 KV，不动内容库。
 */

export type IntentKey =
    | "buy" | "compare" | "guide" | "install" | "tech" | "learn" | "care" | "scene";

export type IntentDef = {
    key: IntentKey;
    label: string;
    /** 一句话说明这类词要配什么内容，抽屉与图例都用它 */
    hint: string;
    color: string;
};

/** 八类，八个可分辨色相。色板与页面 :root 一致，图例 / pill / 分布条共用。 */
export const INTENTS: IntentDef[] = [
    { key: "buy", label: "采购询价", hint: "找供应商、厂家、价格、起订量——离下单最近，配报价与产能页", color: "var(--brass)" },
    { key: "compare", label: "选型对比", hint: "A 还是 B、哪个更好——配对比表与取舍说明，别只夸自己", color: "var(--violet)" },
    { key: "guide", label: "购买指南", hint: "怎么挑、怎么问、怎么避坑——配采购清单与验收要点", color: "var(--blue)" },
    { key: "install", label: "安装施工", hint: "怎么装、龙骨与节点——配分步图解与现场注意事项", color: "var(--green)" },
    { key: "tech", label: "技术规格", hint: "合金、厚度、公差、标准、检测——配规格表与试验依据", color: "var(--teal)" },
    { key: "learn", label: "知识科普", hint: "是什么、为什么、有哪些——配概念讲解类内容", color: "var(--berry)" },
    { key: "care", label: "维护保养", hint: "清洁、维护、更换、寿命——配售后与保养说明", color: "var(--rust)" },
    { key: "scene", label: "产品场景", hint: "品类词与「用在哪儿」——配产品页与应用场景图", color: "var(--steel)" },
];

export const INTENT_BY_KEY: Record<string, IntentDef> = Object.fromEntries(
    INTENTS.map(d => [d.key, d]),
);

export const INTENT_KEYS: IntentKey[] = INTENTS.map(d => d.key);

export function isIntentKey(v: unknown): v is IntentKey {
    return typeof v === "string" && Object.prototype.hasOwnProperty.call(INTENT_BY_KEY, v);
}

export function intentLabel(k: string): string {
    return INTENT_BY_KEY[k]?.label || "未判定";
}

export function intentColor(k: string): string {
    return INTENT_BY_KEY[k]?.color || "var(--ink-3)";
}

export function intentHint(k: string): string {
    return INTENT_BY_KEY[k]?.hint || "还没有足够信号判定这个词要配什么内容";
}

// ── 关键词规则 ──────────────────────────────────────────────
// 顺序即优先级，第一条命中即定性。几个刻意的先后：
//   · install 在 guide 前：installation guide 该算安装，不是泛泛的指南；
//   · buy 里不放 buying / purchasing：buying guide 是指南不是询价；
//   · tech 里不放表面处理词：powder coated / anodized 是产品变体，属产品场景，
//     只有问到厚度、标准、检测时才算技术规格；同理 acoustic 单独出现是品类属性，
//     只有 NRC / STC / 吸声性能这种参数才是规格；
//   · care 里的 clean 要排除 clean room：「洁净车间」是场所不是清洁动作，
//     实测把 aluminum ceiling tiles for clean room 判成了维护保养；
//   · care 在 tech 后：corrosion resistance test 先被 tech 接住。
const RULES: Array<{ key: IntentKey; re: RegExp; why: string }> = [
    {
        key: "buy",
        re: /\b(suppliers?|manufacturers?|factory|factories|exporters?|wholesalers?|distributors?|vendors?|prices?|pricing|costs?|quotes?|quotation|buy|purchase|order|moq|oem|odm|for sale|cheap|discount|bulk|lead time)\b/,
        why: "词里带供应商 / 厂家 / 价格 / 起订量等采购信号",
    },
    {
        key: "compare",
        re: /\b(vs|versus|compare|comparison|compared|difference|differences|better|best|top \d+|which|alternatives?|reviews?|pros and cons|or)\b/,
        why: "词里带 vs / 对比 / 哪个更好等比较信号",
    },
    {
        key: "install",
        re: /\b(install|installs|installation|installing|mounting|fixing|fixings|assembly|assemble|assembling|fitting|retrofit|subframe|sub-frame)\b|how to (mount|fit|assemble)/,
        why: "词里带安装 / 固定 / 龙骨等施工信号",
    },
    {
        key: "guide",
        re: /\b(guides?|guidance|choosing|selecting|selection|buying|purchasing|checklist|check list|tips|mistakes|avoid|buyers?|procurement|sourcing)\b|how to (choose|select|buy)|what to look for/,
        why: "词里带指南 / 怎么挑 / 采购清单等选型信号",
    },
    {
        key: "tech",
        re: /\b(specs?|specifications?|thickness|gauge|tolerance|alloys?|6061|6063|5052|3003|1100|temper|t5|t6|astm|iso|standards?|codes?|compliance|certifications?|certificates?|tests?|tested|testing|reports?|ratings?|loads?|span|deflection|nrc|stc|thermal|u-value|density|weight|perforation|open area)\b|en \d{3,}|fire (rated|rating|resistance|performance|class)|acoustic (performance|absorption|rating)/,
        why: "词里带合金 / 厚度 / 标准 / 检测等技术参数信号",
    },
    {
        key: "care",
        re: /\b(cleaning|maintenance|maintain|repair|repairs|replace|replacement|removal|remove|restore|refinish|repaint|care|lifespan|durability|corrosion|scratch|stain|fade|fading|warranty)\b|\bclean\b(?! ?room)|life expectancy/,
        why: "词里带清洁 / 维护 / 更换 / 寿命等售后信号",
    },
    {
        key: "learn",
        re: /\b(meaning|definition|define|explains?|explained|introduction|intro|basics|basic|understand|why|principles?|benefits|advantages|disadvantages|myths?|faq|questions?)\b|what (is|are)|how (does|do)|types of|kinds of/,
        why: "词里带是什么 / 为什么 / 有哪些等认知信号",
    },
];

// 品类名词：词里出现这些就是产品 / 应用词，即使它挂在博客下。
// 必须排在 URL 家族前面：否则 hotel facade design 会因为 URL 是 /blog/ 而被判成科普，
// 而它实际上讲的是「酒店立面用铝板」——那是场景。
const PRODUCT_NOUN = /\b(panels?|ceilings?|facades?|cladding|louvers?|louvres?|mesh|screens?|baffles?|honeycomb|skirting|soffits?|veneer|tiles?|grilles?|profiles?|curtain wall|sunshade|canopy|canopies)\b/;

// ── 页面家族兜底 ────────────────────────────────────────────
// 未定词的页面没有关键词可判，只能按它在线上承担的角色定性。
// 认不出的（隐私政策、条款、招聘）故意留空——它们本来就不是获客词。
const URL_RULES: Array<[RegExp, IntentKey, string]> = [
    [/^\/tools\//, "tech", "工具页：算厚度 / 开孔率 / 用量，属技术计算"],
    [/^\/(installation-guides|interactive-guides)\//, "install", "安装与构造指南目录"],
    [/^\/procurement-guide\//, "guide", "采购须知页"],
    [/^\/surface-treatment-comparison\//, "compare", "表面处理对比页"],
    [/^\/after-sales\//, "care", "售后与维护政策页"],
    [/^\/(certifications|technical-documentation)\//, "tech", "认证合规 / 技术文档页"],
    [/^\/faq\//, "learn", "常见问答页"],
    // 视频标签是人工命名的，先按名字分流，剩下的才归到通用归档。
    // 实测：不写这几条时 17 个标签归档页全部落到「未判定」。
    [/^\/video-tags\/installation/i, "install", "视频标签归档：安装指南"],
    [/^\/video-tags\/quality/i, "tech", "视频标签归档：质量与认证"],
    [/^\/video-tags\/(how|factory)/i, "learn", "视频标签归档：制造过程与工厂参观"],
    [/^\/(tags|video-tags)\//, "scene", "标签归档：按品类 / 场景聚合"],
    [/^\/blog\//, "learn", "博客文章，且词里没有品类名词，按知识科普"],
    [/^\/(products|categories|videos|inspiration|project-gallery)\//, "scene", "产品 / 分类 / 案例目录"],
    [/^\/(about|manufacturing)\//, "learn", "企业与制造能力介绍"],
    [/^\/(contact|thank-you)\//, "buy", "询盘与转化页"],
    [/^\/$/, "scene", "首页：品牌与品类总入口"],
];

export type IntentGuess = { key: IntentKey | ""; why: string };

/** 只按规则判定，不含人工改判。导出它以便测试与抽屉展示原始判定。 */
export function guessIntent(kw: string, url: string): IntentGuess {
    const k = (kw || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff ]/g, " ").replace(/\s+/g, " ").trim();
    // 标签归档的 URL 是百分号编码的（/video-tags/How%20It's%20Made/），
    // 不先解码就匹配不到人工取的名字。
    let u = url || "";
    try { u = decodeURIComponent(u); } catch { /* 非法编码就用原串 */ }
    if (k) {
        for (const r of RULES) {
            const m = k.match(r.re);
            if (m) return { key: r.key, why: r.why + "（命中「" + m[0].trim() + "」）" };
        }
        const p = k.match(PRODUCT_NOUN);
        if (p) {
            return {
                key: "scene",
                why: /\bfor\b/.test(k)
                    ? "「for + 场所」的应用词，按产品场景处理"
                    : "词里是品类名词「" + p[0] + "」，没有动作信号，按产品场景处理",
            };
        }
    }
    for (const [re, key, why] of URL_RULES) {
        if (re.test(u)) return { key, why: (k ? "词里没有动作信号，" : "该页未定词，") + "按页面角色判定：" + why };
    }
    if (k) {
        return { key: "scene", why: "没有动作信号也认不出品类，暂归产品场景，建议人工确认" };
    }
    return { key: "", why: "未定词，且页面不属于任何获客家族（政策 / 转化 / 招聘等）" };
}

export type IntentResult = { key: IntentKey | ""; why: string; manual: boolean };

/** 人工改判优先。manual 传空串表示「回到自动判定」。 */
export function resolveIntent(kw: string, url: string, manual?: string): IntentResult {
    if (isIntentKey(manual)) {
        return { key: manual, why: "人工指定为「" + intentLabel(manual) + "」，已覆盖规则判定", manual: true };
    }
    const g = guessIntent(kw, url);
    return { key: g.key, why: g.why, manual: false };
}