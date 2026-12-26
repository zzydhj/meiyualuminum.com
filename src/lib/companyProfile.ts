/**
 * companyProfile.ts — 公司级事实与标准条款的唯一代码来源。
 *
 * 数据一律对齐 docs/blog-prompt-v5.md【附录 A · 公司事实】（公司数据的唯一权威）；
 * 附录 A 没有的项只写不含具体数字的能力陈述，绝不用「厂商典型值」凑数
 * （例：包装每箱片数来自第三方供应商公开资料，故此处不写）。
 *
 * 用途：产品详情页右栏「Ordering & Terms」、About 页数据条与徽章等共用，
 * 避免同一组公司数字在多个页面各自硬编码而漂移。
 * 注意：叙述性句子中出现的数字（About 的流程步骤、FAQ 等）仍是文字形式，
 * 修改时以本文件与附录 A 为准同步核对。
 */

export interface TermRow {
    label: string;
    value: string;
}

/** 公司基础数据（About 页 Hero 数据条、页脚等处共用） */
export const companyFacts = {
    // 2026-11-01 业主指令：对外全称按公司资料补上 Industry，本站长期用的是短版。
    // 2026-12-26 业主指令：对外凡写公司名一律用完整注册法人名，城市括号不能省——
    // 八份证书与检测报告原件上印的就是这个（MEIYU (DONGGUAN) ALUMINUM INDUSTRY CO., LTD. /
    // 镁域（东莞）铝业有限公司），而站内以前用的是少了 (Dongguan) 的残缺名，买家拿
    // 页脚署名去对证书会发现对不上（审计 P0「规范公司英文名称」抓的就是这个）。
    // ⚠ 这不推翻 2026-10-27 的城市名禁令：地址、正文、alt、标题仍不得写东莞/佛山；
    //   注册名里的城市是法人名称的一部分，不是厂址披露。例外只在这一整串里成立，
    //   docs/stale-figure-gate.py 按「必须紧跟 MEIYU ( … ) Aluminum Industry Co., Ltd. 全式」放行。
    name: "MEIYU (Dongguan) Aluminum Industry Co., Ltd.",
    brand: "MEIYU",
    // 站点名（og:site_name / WebSite 与 SearchAction 的 name）：不是法人名，不带城市括号。
    // 以前在 BaseLayout / index.astro / 3 个 3D 指南里各写一份，且有 Meiyu / MEIYU、
    // Aluminum / Aluminium 两种写法并存（线上 137 页 meta 写的是 Meiyu Aluminum），
    // 现在收在这里一个值：MEIYU 全大写与证书图上一致，Aluminum 与域名一致。
    siteName: "MEIYU Aluminum",
    // 2026-10-27 业主指令：对外**地址**不再写城市（东莞/佛山在地址与正文里禁用）。
    // 2026-12-26 补充：唯一例外是上面的注册法人名本身，那个括号是名字的一部分。
    // 2026-11-11 业主指令：成立年份 2011 → 2017，厂房 15,000 m² → 30,000–50,000 m²，产线 15 → 9。
    // 2026-12-23 业主指令：厂房面积改回单值 30,000 m²（实际就是三万平米左右；买家读区间会
    // 理解成「连自己厂房多大都不清楚」）。注意：仍不得拿面积当推算基数去推产能。
    // 注意：由此推出的“约 9 年经验”仍不得写成 “9+ Years Experience”（页脚历史注释里有此红线）。
    established: "2017",
    location: "Guangdong Province, China",
    // 厂房面积写单值（业主 2026-12-23 拍板，原区间作废，见附录 A v5.7.21）。
    plantArea: "30,000 m²",
    productionLines: "9",
    staff: "80",
    // 2026-11-01 业主指令：对外邮箱换成主联系人邮箱（原 info@ 不再出现在站上）。
    email: "william@meiyualuminum.com",
    // 号码字段：2026-11-01 曾拆为两个不同号（直拨 139… / WhatsApp 135…），
    // 2026-11-07 业主指令全站 WhatsApp 改回与直拨同一个号。
    // 两个字段仍分开保留（而不是合回一个）：当初拆分就是为了“改直拨号不要连带
    // 改掉全站 wa.me 链接”，合回一个就把那层保护拆了；以后两边再分叉只改本行。
    phone: "+86 139 2214 1133",
    whatsappPhone: "+86 139 2214 1133",
};

/**
 * WhatsApp 链接的唯一构造入口。
 *
 * 号码取自 companyFacts.whatsappPhone（不是 phone：那是直拨号，两者自 2026-11-01 起不同）。
 * wa.me 只收纯数字，所以剔掉符号。
 * 以前页眉 / 页脚 / 悬浮按钮 / About / 采购须知 / 询盘区块各写一份，
 * 其中四处把号码硬写在代码里，而号码换过一次（旧号已作废，号码本身不写在注释里——
 * 本文件会随 SSR chunk 逐页下发，写上去就是把废号公开给每个看源码的人），
 * 再换一次就得改六个地方。
 *
 * 带 data-wa-source 的来源标记仍在新加链接时传入：GA 已于 2026-11-06 应业主要求整体
 * 移除（BaseLayout 的全局 wa.me 上报一并删掉），属性留着当来源标识，以后接任何
 * 统计都不用再回头补。
 */
export const WHATSAPP_NUMBER = companyFacts.whatsappPhone.replace(/[^\d]/g, "");
export const whatsappUrl = (message: string): string =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

/**
 * 认证与合规徽章：只写「标准名 + 合规状态」，证书/报告编号不公开（附录 A 红线）。
 * 2026-12-26 业主口径：防火只写标准名，不写等级。一个等级只在指名了具体构造的
 * 检测报告上成立，而页脚是全站通用位置，挂一个统一等级跟已公开的证书封面
 * 对不齐。描述裸铝用 non-combustible（材料属性），不用等级符号。
 * ⚠ 本注释会活到 SSR chunk 里（产品页与博客页全部 prerender=false，产物层只能扫
 * dist/server），所以它自己既不得写出被否决的等级字面量，也不得写成对自家
 * 资质的否定句——仓库与产物都是买家和同行看得到的地方。
 */
export const certBadges = [
    "ISO 9001",
    "CE",
    "EN 13501-1 fire classification",
    "OEM & ODM",
    "Factory-Direct",
];

/**
 * 标准商务条款（附录 A【MOQ/交期】【质保】原文口径）。
 * 数字必须带标准 offer 限定，见 termsNote。
 */
export const standardTerms: TermRow[] = [
    {
        label: "MOQ",
        // 业主 2026-10-28：口径就是「50 平就能做」，无法确认 item 的定义，
        // 所以对外不写 per item / 每项——一个说不清的限定词比不写更安全。
        value: "50 m² for standard panels; 1,000 m² for custom perforation or profiles (tooling dependent)",
    },
    {
        // 2026-10-27 业主指令取消原「标准 20–25 / 定制 30–40」双档：句式里不得再出现两档数字。
        // 2026-12-01 业主改口径（外部审计报告第 3 条「交期承诺过于激进」）：7–10 只绑标准件。
        // 非标（穿孔 / 成型 / 双曲 / 特殊表面处理）附录 A 没有档期，所以按规则写成
        // 不含数字的能力句，让报价去给日期 —— 这是收窄承诺，不是重新分档，
        // 因此不违反上面那条「不得出现两档数字」。报告建议的「阶梯延期赔付」不做：
        // 附录 A 无授权，且那是替厂里认下一项费用责任；改成下方 termsNote 里的主动通知。
        label: "Lead Time",
        value: "7–10 working days for standard orders, subject to order size and shop loading. Perforated, formed, curved and special-finish work is dated against the approved drawing at quotation — the figure on your proforma governs.",
    },
    {
        label: "Warranty",
        value: "10 years PE / 15 years PVDF coating under standard atmospheric exposure; 1 year against material and workmanship defects",
    },
    {
        // 附录 A 无样品政策条目 → 只写不含数字与费用承诺的能力陈述
        label: "Samples",
        value: "Sample panels available for colour, perforation and finish approval before production",
    },
];

/**
 * 条款限定语：附录 A 要求质保/MOQ/交期必须带此限定。
 * 2026-12-01 追加后半句：业主选了「主动通报进度」而不是审计报告建议的「阶梯延期赔付」——
 * 前者是一项我们自己能控制的动作，后者需要附录 A 先授权赔付比例、上限与触发条件。
 */
export const termsNote =
    "Figures above are our standard offer; final terms are confirmed with your quotation. If a production date moves, we tell you before you ask — with the reason and the revised date.";

/**
 * 服务边界与费用（附录 A【服务边界与费用】，业主 2026-11-12 口径）。
 *
 * 判定线不是逐项定价，而是「要不要我方人员到客户所在国家」：远程能做的不额外收费，
 * 要人到现场的单独协商。业主原话「有一些项目我们也不说明确收费」——所以两侧都只列
 * 点名的几项，不得扩写成「其余全部免费 / everything else is free」。
 *
 * 措辞红线：只用 included / no additional charge，不用 free / Free / 免费；
 * 样品至今无附录 A 授权，不得归进本条的任何一侧。
 *
 * 对外完整展开只允许出现在 /procurement-guide/#service-scope；产品页 Ordering & Terms
 * 与售后页只放链接指过来。同一清单写两遍，迟早变成两个答案。
 */
export const serviceScope = {
    rule: "If it can be done from our plant, it carries no additional charge. If it requires our people in your country, it is priced with the job.",
    included: [
        {
            name: "Shop drawing development",
            detail: "Your architect's set comes back as fabrication drawings — panel set-out, joint widths, edge and return details, fixing zones, and the perforation pattern marked against the elevation. Revisions that follow from reading it are part of the same pass.",
        },
        {
            name: "Basic technical adjustments",
            detail: "Moving a module split, a joint width, a panel boundary or a fixing detail once we have read your drawings — anything that does not change the alloy, the gauge or the finish system. Where a request does cross that line, we say so before it is drawn.",
        },
        {
            name: "Remote installation guidance",
            detail: "Sequence and method by video call, annotated drawings, and our panel-to-position schedule read against your plan while the job is up — the same support whatever time zone your crew is working in.",
        },
        {
            name: "Take-off and quotation documentation",
            detail: "A take-off from your drawing, a line-by-line offer with its assumptions written on the face of it, and the revision that follows when the drawing moves.",
        },
    ],
    quoted: [
        {
            name: "On-site installation supervision",
            detail: "Our engineer with your crew, setting out the first bay and holding the line on the rest. Quoted against the location, the duration and the travel.",
        },
        {
            name: "Site survey and dimensional verification",
            detail: "As-built measurement, checking the substrate and the setting-out lines before anything is cut. Quoted for the visit — the site, the extent and the date are what move it.",
        },
        {
            name: "Standing site attendance",
            detail: "An engineer resident on site for the installation. The largest of these — and the one most often replaced by remote guidance plus a competent local crew.",
        },
        {
            name: "Travel and accommodation",
            detail: "Airfare, local transport and lodging for any of the above, itemised on the quotation rather than folded into a unit rate, so you can see what the panel costs and what the trip costs.",
        },
    ],
};

/**
 * 产品卡片用的 MOQ 短句（附录 A【MOQ/交期】的半句，不是新口径）。
 * 卡片只有一行宽度，写不下 standardTerms 的完整双档句式；这里保留
 * “standard panels” 这个限定词，是为了不把定制（穿孔/异形）的 1,000 m²
 * 说成 50 m²。完整口径仍在产品页 Ordering & Terms 表与采购须知页。
 * 数字只此一处，改附录 A 时跟着改 standardTerms 与本行。
 */
export const moqCardLine = "50 m² (standard panels)";

/**
 * 询盘首次回复时效（附录 A【响应时效】，业主已确认属实）。
 *
 * 单独成字段而不是各处敲字：全站曾同时存在 “within 1 hour”（13 处）与
 * “within 24 hours”（博客与视频详情页各 1 处）两种口径 —— 客户在同一个站上
 * 看到两个承诺，等于两个都不信。改这一处即可全站同步。
 *
 * 注意：嵌在长句里的 “within 1 hour” 仍是文字形式（About / 采购指南的叙述段落），
 * 改值时需与本文件、附录 A 三处同步核对。
 */
export const responseTime = "1 hour";
