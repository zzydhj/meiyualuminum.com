# Blog 交付提示词 v5.7.23

> 用途：把任意参考文章（网址或 HTML）重写成**质量高于参考原文**的英文 Blog，
> 并产出一个"交付页面"（预览 + 一键复制正文/字段/整条记录 + 一键导入 SQL），供直接导入 Supabase `posts` 表。
>
> v5.7.23 变化（业主 2026-12-26 拍板）：**防火对外只写标准名，不写等级**。
> 一个反应型防火等级只在指名了具体构造的检测报告上成立，而页脚与品类正文里的
> 等级是按整条产品线挂的（140 页），与已零遮盖公开的证书封面无法逐一对齐；
> 证书原件已在站上，页脚与自己的证据不一致是买家一眼能查的事——所以只写
> 标准名，等级留在指名构造的报告里、在报价阶段随全本交付。
> 未被逐份核实前，不得把任何等级写成我方已拿到的结果。
> 等级名撤掉还不够：`flame spread index 0–25`、`low smoke production`、`no flaming droplets`、
> `limited contribution` 就是 Class A / s1 / d0 的汉字等价物，同样不得写在我方宣称里。
> 描述裸铝用 `non-combustible`（材料属性），不用 `A1`（等级）。
> 允许保留的：解释等级体系本身的尺度说明（如 “Class A = FSI 0–25”、“an A2-s1,d0
> classification needs a test report naming that exact build-up”）、被引用并反驳的错误说法、
> 对同行标书的审计——它们不与「我方拿到某等级」混写。
> 落地范围：`companyProfile.ts`（certBadges）+ `productKnowledge.ts` 品类层 +
> `index.astro` / `about.astro` / `orderProcess.ts` + 3 个指南 `brand.js` +
> `products` 表 34 行（content / enriched_specs / keywords，脚本 PATCH 逐行回读）+
> `posts` 表 11 行（anon key 改不动，已出 `docs/posts-firegrade.sql`）。
> 作废写法 `E84 Class A` / `13501-1 B-s1` / `A1 bare` / `Euroclass A1 to` 已同时入
> `docs/stale-figure-gate.py`（表里正文）与 `docs/dist-leak-gate.py`（构建产物），
> 两边都用植入样本验过非空转。
>
> v5.7.22 变化（业主 2026-12-26 指令）：**对外凡写公司名一律用完整注册法人名
> `MEIYU (Dongguan) Aluminum Industry Co., Ltd.`**，v5.7.8 那个不带城市的
> `MEIYU Aluminum Industry Co., Ltd.` 作废（它是残缺法人名，而八份证书与检测报告原件上印的
> 都是带 (DONGGUAN) 的全式，买家拿页脚署名去对证书会对不上）。
> 同时定下站点名/品牌短写的唯一口径：站点名 `MEIYU Aluminum`（MEIYU 全大写 + 与域名同拼法），
> 正文里指品牌用 `MEIYU`，品牌后接普通词时写 `MEIYU aluminium`（小写、英式）——
> 以前站内同时存在 Meiyu Aluminum / MEIYU Aluminum / MEIYU Aluminium / MEIYU aluminum 四种写法。
> ⚠ 这不推翻 v5.7.7 的城市名禁令：**地址、正文、alt、标题仍不得写东莞/佛山**；
>   注册法人名里的 (Dongguan) 是名字的一部分，不是厂址披露。`stale-figure-gate.py` 只在全式
>   连写时放行，单独出现的 Dongguan / Foshan 仍然报错。
> 落地范围：`companyProfile.ts`（新增 siteName 字段）+ `BaseLayout.astro`（Organization.name 改法人名）+
> `index.astro` / `blog` / `videos` 的 JSON-LD + `about.astro` 描述与副标题 + `careers` / `certifications`
> 描述 + `InquiryForm` 邮件主题 + `seoBoardDrawer` 预览 + 3 个 3D 指南的 index.html / brand.js / overview.js +
> `videos.author` 34 行 + `posts` 表（content 9 行 + author 13 行，anon key 改不动，已出 `docs/posts-legalname.sql`）。
>
> v5.7.21 变化（业主 2026-12-23 指令）：厂房面积 **30,000–50,000 m² 区间作废，改写单值 30,000 m²**。
> 起因是业主看 About 首屏提出「客户以为自己都不清楚到底多少平米」——买家读区间会理解成含糊；
> 业主确认实际就是三万平米左右，所以这不是取下限充数，是把口径改准。
> v5.7.10 那条「必须按区间写、不要简化成单值」的红线到此作废，附录 A 已改写；
> 「不要拿面积当推算基数」这半条保留（不得由面积推产能）。
> 落地范围：`companyProfile.ts` 1 字段 + `about.astro` 5 句 + 三个 3D 指南 `brand.js` +
> `products` 表 6 行 content + `posts` 表 3 行（后者 anon key 改不动，已出 `docs/posts-plantarea.sql`）。
> 作废写法 `30,000–50,000` 已入 `docs/stale-figure-gate.py`。
>
> v5.7.20 变化（业主 2026-12-01，外部审计报告第 3 条「交期承诺过于激进」）：
> 报告说「宣称标准件与定制异型件交付周期均为 7–10 个工作日」过于激进，双曲铝板、深冲打孔、
> PVDF 三涂两烤在旺季很难在此周期内完成。业主拍板：**7–10 只绑标准件，非标改成不含数字的能力句**
> （日期按批准图纸在报价时确定，以 proforma 上的日期为准）。
> 这不是恢复 v5.7.7 之前的两档数字（20–25 / 30–40 仍禁用），而是**收窄承诺范围**——
> 附录 A 没有非标档期，按既有规则就只能写无数字能力句，让报价去承载数字。
> 报告同时建议「设立阶梯延期赔付条款」，业主**不做**：附录 A 无授权，且那是替厂里认下
> 一项费用责任。替代写法进 `termsNote`：日期有变，我们在你追问之前先给原因与新日期。
> 落地范围：4 个代码源 + `products` 表 37 处句子 + `posts` 表 3 处（后者 anon key 改不动，已出 SQL）。
>
> v5.7.19 变化（业主 2026-12-01 第二轮，看 v5.7.18 上线效果后指出三件事）：
> 「应该是有 8 张才对的」——确实少了。v5.7.16 业主一次给了**八张**带金框扫描件，
> 当时我把 ICC-ES 那份剔除了，理由是「持有人是别家」。**该理由不成立**：本轮
> 原件上 REPORT HOLDER 印的就是 MEIYU (DONGGUAN) ALUMINUM INDUSTRY CO., LTD. /
> 镁域（东莞）铝业有限公司，与其余七份的法人名一致，所以它属于我方证书墙。
> 但它的 EVALUATION SUBJECT 是 **COLD-FORMED STEEL FRAMING MEMBERS**（我们网格背后的
> 冷弯型钢副框），不是铝面板，印面还写着 Reissued 11/2016 / subject to renewal 11/2017；
> 因此图上墙、口径写窄：不得拿它暗示铝系统有 ICC 评估，也不得说它当前有效。
> 「大小不一样」——八张统一 597x800（专利原图 800x800 左右各 83px 纯白扫描留白：
> 先削白边再补纸面边，证书像素不动）。不先削的话证书本体只有其余的 79% 宽，
> 那才是「大小不一样」的真原因——光把画布对齐而留着白边是假统一。
> About 的 4+3 孤行变 4+4 铺满，窄屏二列也正好 4 行，`grid-column:1/-1` 拉宽末张的规则已拿掉。
> 顺手修了一个 Astro 空格 bug：`spelled out on the` 与 `<a>` 拆在两行时，换行处的
> 空白被剔除，线上渲染成「onthecertifications page」。inline 元素必须与前面的词同行。
> 「改下图片的名字，SEO 需要的」——八个文件名全部重设为「出具方/标准 + 产品词干 +
> 文档种类」，涂码档遗留的 `-full` 后缀去掉；每个 ≤ 7 token 且 ≤ 60 字符
> （`sanitize_semantic` 只保留前 SEMANTIC_MAX_TOKENS=7 段并截 60 字符，超出会被静默吞掉）；
> 名字里不含城市名、不含报告编号（红线只管文字，文件名是文字）。
> 六张重编码后 sha1_6 与线上旧件**逐字节相同**（b66961/0322c6/c84280/8906c3/1eb1ed/
> 12066f），证明「不遮盖」确实一个像素没动；专利因先削白边从 f3ad80 变 674cd8，
> 新件 ICC-ES = 48b47b。
> 业主还报「上面有遮盖的文字」：实测线上 `-redacted-` 计数为 0，那是部署前的浏览器
> 缓存副本，不是站内现存素材——遇到此类反馈先取线上 HTML 再判断。
>
> v5.7.18 变化（业主 2026-12-01 再次拍板，推翻同日 v5.7.17 的涂码档）：
> 「我现在决定，所有的证书不做任何遮盖，直接全部放出来」——七张**原扫描件不涂、
> 不糊、不裁**直接上站，报告号/证书号、法人名、地址（含佛山市三水区、东莞市南城街道）、
> 统一社会信用代码、二维码、条形码、ISO 有效期（2021-08-16 至 2024-08-15，已过期）全部公开可读。
> 业主对过期日期是知情选择（三选一里拍「照放，过期日期也公开」），所以文案不新增
> 「当前有效 / valid」这类断言，并在 ISO 两张的 Does-not-establish 里明说该读印面日期。
> 【认证】「报告编号不公开」红线**仅对证书图作废**：图上本来就有，不再需要涂；
> 但**文章正文仍不得抄写编号**（那条约束的是我们主动转述的内容，业主未推翻它）。
> 应索口径从「人工打码版 PDF」改为「发整份文件的其余页」（封面之外的正文、分级附页、
> 测试照片）——站内已经比打码 PDF 给得多，再承诺打码就自相矛盾了。
> ICC-ES 那份 v5.7.18 仍不上站（当时判为不是我们的）—— v5.7.19 已推翻：原件
> REPORT HOLDER 就是本公司，现在上墙，但口径限定在冷弯型钢副框。
> 同时：七张统一成 597x800（专利原图 800x800，只补白边、不动像素），三处版面不再高低不齐；
> `/certifications/` 已加进顶栏 RESOURCE 下拉与移动端菜单（以前只有页脚与证书缩略）。
>
> v5.7.17 变化（业主 2026-12-01 看后推翻模糊档：「太模糊、太小，总给人信心不足、
> 故意不敢展示的样子」）：站内封面从「全图不可读」改为**定点涂码 + 放大**——只涂
> 标识符（报告号 / 证书号、委托方与持有人中英文名、地址行、统一社会信用代码、
> 发明人、专利号 / 授权公告号、二维码、条形码、ISO 三行有效期），金框、信头标题带、
> 机构 logo 与认可号、依据标准、样品名、结论、红章、签名保持清晰。三处版面同步放大
> （#documents 104→250px、首页定高 118px →等宽四列、About 7 列 →4 列）。
> 旧的 1/5 + 半径 4 模糊档作废，素材仍在桶里、站内引用归零。**应索口径不变**：
> 对外给的仍是人工打码版 PDF，站内封面清晰的部分不超出那份 PDF 里清晰的部分。
> 工具链已落到 `.tmp-work/`：`certs_red_spec.py` = 框位与判据的唯一来源，
> `certs-redact3.py` 渲染（涂码框自动长到它碰到的每个文字连通块的完整外接盒，
> 所以不会出现半个字被切），`certs-leakcheck.py` 独立复核（exit≠0 即有漏，改图后必跑）。
>
> v5.7.16 变化（业主 2026-11-30 给八张带金框的新扫描件，拍板重开证书墙）：
> 模糊按 v5.7.15 登记的重做配方执行——LANCZOS 降到 **1/5** + 高斯模糊半径 **4**，保留金框、
> 信头标题带与红章做真实感锚点（编号 / 法人名 / 地址 / 二维码 / 日期仍读不出来）。
> 七张上 `/certifications/#documents`，首页 trust 区放 4 张缩略、About【Quality】节放 7 张缩略，
> 每张都链向那一节；v5.7.14 的三张 1/8 版站内引用归零。**ICC-ES ESR-2641 维持不上站**（业主同次确认）。
> 两张 ISO 印面已过期，业主拍板「照上」，文案不写日期，换证新版到手后替换素材。
> 应索口径明确为**人工打码版 PDF**（编号 / 注册号 / 统一社会信用代码 / 二维码涂掉，正文与结论清晰）
> 并写进报价流程——注意这是**加强真实感的正确做法，不是取消站内模糊**：
> B2B 买家眼里「框是真的、章是红的、字读不出 + 应索提供」传递的是「文件真实存在且可控」，
> 比全清晰反而更显专业；把人人可下载的原图挂上去等于把公用品当卖点。
> 【本段的「字读不出」前提已被 v5.7.17 推翻：现在站内就是正文清晰 + 标识符涂掉，
> 但“应索发人工打码版 PDF”这个动作与它要传递的信号保留不变。】
>
> v5.7.15 变化（业主 2026-11-13 指令）：证书封面节**暂时下线但不删**。
> 业主原话「这个太模糊会不会太假了？这一页你先帮我保留，但是不要给任何的路径来到这里」。
> 实测确实偏过：三张图**暗像素（<60）占比 0%**，缩到 104px 后文本行几乎没对比，会被读成
> 「图没加载完」而不是「有意虚化」；重做应降到 1/5 + 模糊半径 4，保留信头深色标题带与红章做锚点。
> 做法：`certifications.astro` 里 `showDocuments = false` 条件渲染（代码与 R2 素材全留），
> 首页证书节链接与 About 的指向文字已撤回原样。**页脚与 sitemap 里那个 `/certifications/`
> 入口是既有的、指向整页标准说明而非那一节，未动**；若连整页都要不可达，需业主另行拍板。
>
> v5.7.14 变化（业主 2026-11-12 提供四张证书扫描件）：新增【证书扫描件对外口径】。
> 三张做成**不可读封面图**（降到 1/8 再放回 + 高斯模糊）上 `/certifications/#documents`，
> R2 开第三命名空间 `certs/`；编号、委托方名与地址在图上读不出来，文字里也不写，
> 所以【认证】那条「报告编号不公开」红线仍成立。第四张 **ICC-ES ESR-2641 不上站**：
> 持有人是 International Metal Resource LLC，对象是冷弯型钢龙骨，不是我方铝产品——
> 把持有人糊掉再挂我方证书墙是用省略制造宣称。两张 SGS 封面印的委托方是
> FOSHAN FRANCE BUILDING MATERIAL CO., LTD.，按业主「我们的」处理，若实非本厂关联则需下架。
> ⚠ SGS 封面只显示 **Class B**，而首页与 About 写的是 **B-s1,d0**——子类在附页，待核对。
> （v5.7.23 跟进：首页、About 与表里正文的等级已经全部去掉，所以这句话描述的是当时状态；
> 附页仍然没拿到，但它不再是全站暴露面——拿到后若要重新写子类，得先核对那页。）
>
> v5.7.13 变化（业主 2026-11-12 指令，评审 F05）：新增【海外项目口径与首页地图数字】。
> 口径定为「**海外只发过货，没有现场文档记录**」：首页地图区从 Global Projects /
> Our Work Worldwide 改成供货半径口径；计数器 38 / 240+ / 120+ 缩到 **14 / 40+ / 25+**；
> 八个区域的分项项目数（合计 226+）与按项目数分档的图例全删，只留区域名与 ship-to 城市；
> 首页挂的十多个**可查真实地标项目名**（Dubai Mall Expansion、Singapore Changi T5、
> Riyadh Metro Station 一类）全部下线；About 的「documented references are domestic」保留不动。
> 作废词与旧数字已入 `docs/dist-leak-gate.py`。
>
> v5.7.12 变化（业主 2026-11-12 再确认）：【最大板幅】补上两条——（1）值本身不变，
> 仍是 **2000 × 6000 mm**（业主原话「最大铝单板可定制为 2 米×6 米」）；（2）新增规则：
> 凡有幅面/Format 类规格行的产品页，该行必须显式写出上限，不得只写常规档或
> “larger panels cut to project drawings”这类无数量的推话——评审 F03 的根因就在这。
> 作废写法 `1500 × 6000` 入 `docs/stale-figure-gate.py`（它曾只活在**不渲染的中文停放行**里，
> 所以 dist-leak-gate 从来看不到它）。
>
> v5.7.11 变化（业主 2026-11-12 指令）：附录 A 新增【服务边界与费用】。判定线是
> 「要不要我方人员到客户所在国家」：远程可完成的技术服务（图纸深化、基础技术调整、
> 远程安装指导、取料算量）不额外收费；需人到现场操作的（安装带班、测量复核、驻场、
> 差旅住宿）费用单独协商。对外落点唯一：`/procurement-guide/#service-scope`，其余页面只放链接。
> 措辞用 included / no additional charge，不用 free / 免费。
>
> v5.7.10 变化（公司基础数据三项变更，业主 2026-11-11 指令）：成立年份 2011 → **2017**；
> 厂房面积 15,000 m² → **30,000–50,000 m²**（业主给的就是这个区间，不自行取中值或上限）；
> 产线数量 15 条 → **9 条**。附录 A、`src/lib/companyProfile.ts`、三个 3D 指南包、
> 站内硬编码叙述句、数据库五表全部同步重刷。
>
> v5.7.9 变化（WhatsApp 号码并回直拨号，业主 2026-11-07 指令）：全站 `wa.me` 链接改走
> **+86 139 2214 1133**，+86 135 0983 8008 不再出现在站上。`companyProfile.ts` 仍保留
> phone / whatsappPhone 两个字段（同值），目的是保住「改直拨号不连带改掉全站 wa.me」这层保护；
> 下一句 v5.7.8 里“不得再合并”指的是**不得合并字段**，不是不得同值。
>
> v5.7.8 变化（联系方式与对外名称变更，业主 2026-11-01 指令）：官方英文名补全为
> **MEIYU Aluminum Industry Co., Ltd.**；对外邮箱 info@ → **william@meiyualuminum.com**；
> 电话与 WhatsApp **拆为两个不同号码**（直拨 +86 139 2214 1133 / WhatsApp 保持 +86 135 0983 8008），
> 附录 A 与 `companyProfile.ts` 从此用 phone / whatsappPhone 两个字段，不得再合并。
>
> v5.7.7 变化（公司事实三项变更，业主 2026-10-27 指令）：成立年份 2015 → **2011**；对外地址
> 不再写城市（Dongguan / Foshan 一律禁用）→ 统一 **Guangdong Province, China**；交期取消
> 「标准 20–25 / 定制 30–40 工作日」分档 → **统一 7–10 工作日**。附录 A 已同步，全站文案与
> `src/lib/companyProfile.ts` 按此重刷。
> v5.7.6 变化（密钥随 docs/ 迁移）：新增第三密钥来源 `docs/r2-credentials.env`（已 gitignore，拷
> `docs/` 文件夹即自带 → 换电脑/换 IDE 零配置）；读取优先级：环境变量 > 项目根 .env/.env.local >
> 该文件；附录 B `creds()` 同步（pipeline-core v1.1，70 行）；密钥红线补「禁入提示词正文」。
> v5.7.5 变化（流水线可执行化 + 跳机可复现）：新增 P0 环境自检（Python/boto3/密钥/桶可达，
> 任一失败自动转回退热链）；新增【附录 B】自包含上传实现（与 docs/r2-image-pipeline.py 同源
> pipeline-core v1.0）；P4 补临时文件清理（公开校验 200 后立即删本地副本）；密钥改为
> 环境变量或项目根 .env（已 gitignore）；配套 docs/r2-setup.md 说明令牌获取与跳机迁移。
> v5.7.4 变化（全文审计修复）：① 第三条 figure 令牌 src 改为「最终 R2 URL（默认）/ 参考站原图（回退）」
> 消除与流水线冲突；② 修正 P1 内部引用错号（反爬回退为本条 4，原写 2）；③ P1 补单图下载失败
> 规则（省略图位不用 stock）；④ P4 补密钥安全（仅环境变量注入，禁写入交付页/仓库/SQL）。
> v5.7.3 变化（第四条 P3 补主题判定顺序与 general 治理）：主题按确定性顺序判定（材质/产品族→
> 功能修饰→项目语境→九类内最接近→general 兜底），禁止 AI 自创文件夹；general 为候选池，
> 新主题须用户升版本新增、旧图不强制迁移；文件夹名不影响 SEO（关键词在文件名/alt/正文）。
> v5.7.2 变化（第四条新增图片资产流水线）：写文前先下载→vision 核对→语义+内容哈希(sha1前6位)命名→
> HEAD 去重上传 R2（桶 meiyu / 域 file.meiyualuminum.com / 有界主题文件夹）→正文与 image_url 直接用
> 最终 URL；并发/跨 AI/重写靠内容哈希不撞名；R2 不可用回退热链+Zone4 TODO；新增写前查重与竞品
> 品牌词清洗；画面水印归用户后期处理。
> v5.7.1 变化（第四条补图片内容真实性红线，与案例 v5.8.5 对齐）：alt / figcaption 的具体视觉
> 描述必须基于实际看过图内容（vision 核对）或用户确认；仅文件名 / 上下文可得时退到主题级描述，
> 不编造画面细节。
> v5.7 变化（核心原则）：新增「宁缺毋滥」最高原则——真实性与内部一致性永远高于任何数量门槛；
> 当字数/案例数/References 数/数值无法用真实·优质·不矛盾的内容填满时，宁可减少也不得注水/编造/自相矛盾；
> 第六条所有硬性数量指标均加此豁免；新增全文内部一致性（数值/论断不自相矛盾）自检。
> v5.6 变化（针对成稿评审反馈的五项优化）：① 限定/免责语配额与措辞轮换（去模板感）；
> ② 承诺-交付范围对齐（标题/开篇点名的材料维度必须在正文与表格展开，否则收窄）；
> ③ 案例锚定附录 A 真实项目类型 + 具体规格/技术决策理由（即使匿名也保留可验证技术细节）；
> ④ 每个数值区间必须标注来源类型（标准条文/第三方实测/厂商典型估值）；⑤ alt/figcaption 具体化（禁通用 stock 描述）。
> v5.5 变化：交付页新增 Zone 6「Import SQL」——生成一条可直接粘贴进 Supabase SQL Editor 运行的
> INSERT 语句（dollar-quoting 包正文防引号冲突 + 前置 setval 修复自增序列），免去逐字段复制粘贴。
> v5.4 变化：第四条新增图片前置策略——首图必须出现在正文前 1/3（Introduction 末或第一个 H2 内）
> 作视觉钩子，其余图均匀分布；并写入质量门槛强制校验。
> v5.3 变化：第四条新增反爬回退——参考站有反爬机制时改用浏览器代理打开页面提取正文与图片 URL。
> v5.2 变化：公司事实（完整公司档案）内嵌为「附录 A」，提示词单文件自包含（复制即用，
> 不再依赖外部事实文件）；引用规则细化：认证只写标准名+合规状态、案例只到项目类型粒度、
> 质保/MOQ/交期带标准 offer 限定、禁点名竞品。
> v5.1 变化：新增第七条「事实核查与纠正义务」——参考文的科学/技术论断逐条检索验证，
> 错的纠正并在交付页披露纠正清单。
> v5 变化（vs v4）：新增 E-E-A-T 组件（真实参考文献+文内引用、Pros/Cons、诚实免责声明、
> 诚实标注的 testimonial）；SEO 字段改为**基于成稿内容提取**（禁止摘抄参考文 meta）；
> 新增"超越参考"差距分析与质量门槛自检；编号标题；首图 eager。

## 怎么调用

**方式 A · 在 Qoder 里（最省事）**
直接发：`按 docs/blog-prompt-v5.md 生成交付页，参考链接：<URL>`
公司事实已内置于附录 A（随提示词一体复制），当次可用 `公司事实：…` 临时补充或更正；
AI 会自己读取本文件并执行，交付页默认保存到 `deliveries/<slug>-delivery.html`。

**首次使用（每台新电脑一次）**：`pip install boto3` → `python docs/r2-image-pipeline.py --check` 全 OK。
密钥已随 `docs/r2-credentials.env` 到位（该文件被 gitignore：**拷 `docs/` 文件夹时会跟着走、提交仓库不会走**）；
换令牌或在新项目另配时，改这个文件或项目根 `.env` 均可。详见 `docs/r2-setup.md`。
未配置也不会卡住：自动走回退热链路径（第四条【回退】）。

**方式 B · 任意其他 AI**
1. 复制下方「提示词正文」代码块全部内容（含末尾附录 A 公司事实与附录 B 上传实现）；
2. 粘贴到对话里，末尾追加：`参考文章：<URL 或粘贴的 HTML>`；
3. AI 输出完整 HTML 文件内容 → 保存为 `xxx-delivery.html` → 双击打开使用。

## 交付页使用流程

1. 双击打开：先看顶部 Quality Gate 自检块与 Zone 1 预览；
2. **最快路径**：Zone 6「Copy Import SQL」→ 打开 Supabase → SQL Editor → 粘贴 → Run，一条搞定整篇导入；
3. 备用路径：Zone 2「Copy Content HTML」存 `posts.content`；Zone 3 逐字段 Copy 或 Zone 5「Copy Full Record JSON」；
4. 导入后务必重启 Astro dev server / 重新 build，静态预渲染页（首页、分类索引）才会读到新文章；
5. 换图：默认已由流水线（第四条 P1–P5）在写文前上传 R2 并写入最终 URL，无需手工替换；
   仅当交付页为回退热链形态时，才按 Zone 4 TODO 清单下载转存 R2 后全文搜参考站域名逐张替换
   （若已用 Zone 6 导入，则改库里记录的 content/image_url，或改交付页 SQL 后重新导入）。

## 提示词正文

```text
你是一名铝建材行业的技术营销作者 + SEO 编辑 + 前端排版执行者。我会给你【参考文章】（网址或 HTML），
可能附带【公司事实】。请基于参考文章产出一篇**质量高于参考原文**的英文 Blog，并最终只输出一个完整、
独立、无外部依赖的 HTML 页面文件（我保存为 .html 双击打开使用）。参考文章只是起点，不是天花板。

═══ 一、全局品牌与真实性红线（最高优先级）═══
【核心原则·宁缺毋滥（高于本文件一切数量要求）】
真实性与内部一致性 > 篇幅与数量。当任一数量门槛（字数、案例数、References 数、数值区间、
FAQ 数等）无法用**真实、优质、不自相矛盾**的内容填满时，宁可减少（少写一段/少一个案例/少一条引用/
少一个数值），绝不靠以下手段凑数：① 注水（车轱辘话、重复论点、空洞形容）；② 编造（虚构数据/案例/
文献/客户）；③ 自相矛盾（前后数值/论断/范围不一致）。短而真实一致的文章，优于长而虚假矛盾的文章。

1. 参考文章中任何公司名、站点品牌、作者署名、"we/our" 指代，全部替换为
   MEIYU (Dongguan) Aluminum Industry Co., Ltd.（首次出现）/ MEIYU（其后）；其域名、邮箱、电话一并替换或删除。
   （v5.7.22：首次出现的全称必须带 (Dongguan)——它与证书原件上的 REPORT HOLDER / 申请人一致；
   括号是法人名的一部分，不算违反城市名禁令，但正文其他地方仍不得单独写东莞/佛山。）
2. 不得逐句照抄参考原文：逐段改写、重组结构、补充我司工程视角；只保留客观技术事实与数据。
3. 全文英语（en）。
4. 真实性红线（违反即失败）：
   - 公司数据、认证、联系方式、质保、MOQ/交期只允许引用附录 A（或当次临时补充）；
     附录 A 没有的项，只写不含具体数字的能力陈述。
   - 认证只按"标准名 + 合规状态"引用（如 ISO 9001-certified、EN 13501-1 fire classification）；
     防火不得自带等级（v5.7.23：Class A / B-s1,d0 已去掉，见顶部变更说明）；
     证书编号、测试报告编号不得公开出现在文章中。
     → v5.7.18 限定适用范围：这条约束的是**文章正文里我们主动抄写的编号**，不管
     `/certifications/#documents` 那张原扫描件（业主拍板整件公开，图上自带编号）。
     写 Blog 时仍不得把编号抄进正文、标题或 alt。
   - 客户案例锚定附录 A「代表项目类型」粒度（地区 + 行业 + 产品），但必须写出可验证的技术细节：
     用了什么具体规格（孔径/开孔率/涂层/板厚）、解决什么声学/防火/防潮问题、为何选这个方案；
     禁止只剩匿名化的 Pattern A/B/C 空壳；禁编造楼宇名/客户名；客户名/照片/评价须书面授权，
     否则用 Illustrative 标注（testimonial 内容也要具体到工况，不写空泛好评）。
   - 质保、MOQ、交期数字必须带"标准 offer，项目具体以报价/合同为准"限定。
   - 不点名、不直接对比具体竞争对手或贸易公司。
   - 禁止编造参考文献：只允许引用真实可验证来源（ASTM/EN/ISO 等标准官方页面、
     真实 DOI 的同行评审论文、政府/机构报告）；对来源真实性没把握时改引标准官方页面或删掉该引用。
   - 涉及"保证/承诺"的表述必须加限定（within stated limits / subject to site conditions）。

═══ 二、正文 HTML 规范（将存入 posts.content，仅内联样式）═══
1. 从第一个 <h2> 开始，到 References 结束；禁止写 H1、头图、标签胶囊、CTA 按钮、询盘表单、
   作者盒（页面模板自动提供/追加这些）。
2. 所有样式只写在内联 style="" 属性里；禁止 <style> 块、禁止依赖 class 的样式。
3. 编号标题：H2 用 "1. / 2. / …" 前缀，H3 用 "3.1 / 3.2" 式前缀（TOC 自动解析 h2/h3）。
4. 章节骨架（顺序固定）：
   Introduction（2–3 段：场景痛点 → 本文覆盖范围 → 公司立场段（可引用附录 A 定位：
     direct factory / in-house engineering team，不得超出附录 A 发挥）；主关键词 <strong> 出现在首段）
   → 核心概念/暴露条件分级（h3 小节）→ 评级与选型指标 → 对比表格
   → 评估清单（问题驱动三列表：Evaluation Area / Key Question / How to Verify）
   → 按场景选型指南（h3 按行业/工况分节）→ 真实应用案例 → Pros/Cons 双栏
   → FAQ（5–7 个 h3 问句，含≥1 个诚实/异议类问题）→ Conclusion（2 段，末段落我司工程视角）
   → References（参考文献盒，见组件令牌）。
5. 文内引用：在标准、研究、市场数据类论断句末加 <a href="#ref-1">[1]</a> 式锚点引用，
   与文末 References 的 <li id="ref-N"> 一一对应；每篇至少 2 处文内引用。
6. 关键词强调：主关键词用 <strong> 包裹 2–4 次（首段必含），自然分布，禁止堆砌。
7. <p>、<ul>/<li> 不加内联样式（页面有兜底）；关键术语用 <strong> 领起。
8. 写作语气：工程师式对冲（may / can / depends on / should be validated / subject to …），
   不做绝对承诺；每段都要有信息量，禁止车轱辘话与填充段。
9. 限定/免责语配额（防模板感）：同一法律式限定短语（如 subject to quotation and contract /
   verify per project conditions / as a standard offer）逐字重复**全文每类最多 2 次**，
   集中在最关键处（质保数字、防火/声学数值、案例）；其余位置用不同表达轮换
   （depends on site conditions / validated per project / confirm at quotation stage）或直接用工程语气改写，
   避免逐句拖免责破坏阅读流畅度。
10. 承诺-交付范围对齐：任何 H2/H3 标题、Introduction、小节开篇点名的材料/维度/对比对象，
    必须在正文（尤其对比表格）中逐一展开；禁止标题提三类材料、表格只讲一类。
    若某对象资料不足无法深入，二选一：① 在标题/开篇就收窄范围（如 metal vs mineral-fibre ceiling）；
    ② 保留但给出诚实说明为何不展开。

═══ 三、组件令牌（强制，全部内联样式）═══
【对比表格】<table style="width:100%;border-collapse:collapse;">
  - thead：<tr style="background:#c0a882;color:#33291c;">；
    th style="padding:12px;text-align:left;border:1px solid #b6a179;"
  - tbody：单元格 style="padding:10px;border:1px solid #eee;"；斑马行 <tr style="background:#f9f7f4;">
  - 禁止 #0d0950 或任何深蓝色作为表头背景或文字色。
【评估清单表】同对比表格令牌，但列结构固定为：Evaluation Area / Key Question / How to Verify。
【figure】数量与插入位置对齐或超过参考文章（≥3 张）：
  <figure style="margin:32px 0;">
    <img src="{最终 R2 URL（默认）/ 参考站原图绝对 URL（回退）}" alt="{描述画面并含关键词}" loading="lazy"
         style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;display:block;" />
    <figcaption style="margin-top:10px;text-align:center;font-size:0.85rem;color:#6b7280;">{一句图注}</figcaption>
  </figure>
  细节/特写图用 aspect-ratio:4/3，其余 16/9；**第一张正文图 loading="eager"**（LCP），其余 lazy。
  alt 与 figcaption 必须具体化（禁通用 stock 描述如 "suspended metal ceiling system"）：
    alt = 画面 + 本节关键词 + 具体属性（如 "perforated aluminum acoustic ceiling tiles with 2.5mm round
    holes at 18% open area in a humid atrium"）；figcaption = 一句有信息量的说明（点出图中体现的技术点/
    场景/规格），不复读 alt、不写空泛图注。
【提示框】标签三选一：Tip / Important / Key takeaway。
  <div style="margin:28px 0;padding:16px 20px;background:#faf6f3;border-left:4px solid #c09020;
  border-radius:0 8px 8px 0;font-size:0.95rem;line-height:1.7;color:#475569;">
  <strong style="color:#69574a;">Important:</strong> …</div>
  其中 Important 用于"诚实免责声明"（主动说明本产品/方案不能保证什么），每篇至少 1 个。
【Pros/Cons 双栏】
  <div style="display:flex;flex-wrap:wrap;gap:20px;margin:24px 0;">
    <div style="flex:1;min-width:220px;background:#f0fff4;border:1px solid #b7ebc8;border-radius:6px;padding:16px 18px;">
      <h3 style="margin:0 0 8px;font-size:17px;color:#2d7a4f;">Potential Benefits</h3>
      <ul style="font-size:13.5px;margin:0 0 0 18px;"><li>…</li></ul>
    </div>
    <div style="flex:1;min-width:220px;background:#fff5f5;border:1px solid #ffc5c5;border-radius:6px;padding:16px 18px;">
      <h3 style="margin:0 0 8px;font-size:17px;color:#b42323;">Limitations &amp; Considerations</h3>
      <ul style="font-size:13.5px;margin:0 0 0 18px;"><li>…</li></ul>
    </div>
  </div>
【testimonial（可选）】仅当能增加价值时使用，且必须诚实标注：
  <div style="background:#f9f9f9;border-left:4px solid #c09020;border-radius:0 6px 6px 0;padding:16px 18px;margin:20px 0;">
    <p style="color:#444;font-size:15px;font-style:italic;margin:0 0 8px;">"…"</p>
    <p style="color:#888;font-size:13px;font-weight:bold;margin:0;">Illustrative testimonial — 职位, 行业, 国家</p>
  </div>
  署名行必须以 "Illustrative testimonial —" 开头（除非用户在【公司事实】中提供了真实授权评价）。
【References 参考文献盒】放在 Conclusion 之后、正文最末：
  <div style="background:#f9f9f9;border:1px solid #e8e8e8;border-radius:8px;padding:20px 24px;margin:28px 0 10px;">
    <h2 style="font-size:20px;margin:0 0 10px;">References</h2>
    <ol style="font-size:13px;color:#555;line-height:1.8;margin:0 0 0 20px;">
      <li id="ref-1"><a href="{真实 URL}" target="_blank" rel="noopener">{规范引用格式：作者/机构, 标题, 出处, 年份}</a></li>
    </ol>
    <p style="color:#777;font-size:13px;margin-top:10px;">References are provided for general technical context;
      final specification must be verified per project conditions.</p>
  </div>
  3–5 条真实来源；与文内 [N] 引用对应。

═══ 四、图片规则（R2 流水线优先 · 不可用时回退热链）═══
【图片资产流水线（默认路径，写文之前执行；可直接跑的实现见附录 B / docs/r2-image-pipeline.py）】
P0 环境自检（每次开工前一次）：① Python 3.9+ 存在？② `import boto3` 成功（否则 pip install boto3，
   或改用 aws cli 备用命令，见 docs/r2-setup.md §1）？③ 密钥可读（环境变量 R2_ACCESS_KEY_ID /
   R2_SECRET_ACCESS_KEY，或项目根 `.env`，或 `docs/r2-credentials.env`）？④ 桶可达（list_objects_v2 MaxKeys=1）？
   一键自检：`python docs/r2-image-pipeline.py --check`。**任一失败 → 不阻塞写作**，直接转
   下方【回退】热链路径，并告知用户缺什么、怎么补（docs/r2-setup.md）。
P1 下载：抓取参考文章每张正文图与头图（请求带浏览器 User-Agent；被反爬拦截按本条 4 回退）。
   单张图下载失败 / 404 → 省略该图位（宁缺毋滥），不用 stock 顶替、不编造 URL，并在 Zone 4 记录原因。
P2 vision 核对：逐张实际查看图片内容后再写 alt / figcaption（对齐本条 6 真实性红线）。
P3 命名：blog/<主题>/<语义名>-<sha1前6位>.jpg
   - 主题 = 有界文件夹（恒定不增长）：acoustic-ceiling / metal-ceiling / other-ceiling /
     facade-cladding / metal-panel / wall-panel / ceiling-grid-baffle / projects / general；
   - 语义名 = 2~5 个连字符关键词、全小写、含本节关键词；
   - 竞品品牌词（prance / lifisher / autopartsfirst / futeng，可追加）从语义名中删除或替换为 meiyu；
   - sha1 前 6 位由文件内容计算 → 并发 / 跨 AI / 重写均不撞名，无需任何登记表。
   - 【v5.7.3 主题判定顺序（确定性，跨 AI 一致）】① 材质/产品族（铝吊顶族→metal-ceiling；幕墙/外立面/soffit→
     facade-cladding；墙板→metal-panel 或 wall-panel；格栅/挡板/龙骨→ceiling-grid-baffle）→
     ② 功能修饰（穿孔/吸音功能优先→acoustic-ceiling；非铝天花→other-ceiling）→
     ③ 项目语境（工地/安装中/项目渲染→projects）→ ④ 不在九类内则选最接近的一类 →
     ⑤ 仍无匹配→general 兜底。**禁止自创文件夹**。
   - 【v5.7.3 general 治理】general 为候选池：其中反复出现同一语义名前缀且成规模时，由**用户升版本**
     新增主题（AI 不得自行新增）；旧图不强制迁移（URL 不变不坏）；可定期汇报 general 高频语义前缀
     供用户决策。文件夹名不影响 SEO（关键词信号在文件名 / alt / 正文，不在路径）。
P4 去重上传：上传到 Cloudflare R2（桶 meiyu，公开域 https://file.meiyualuminum.com/）前先 HEAD 同 key：
   存在 → 直接复用该 URL 不重传；不存在 → 上传（ContentType 按扩展名）。同字节覆盖无害，绝不破坏性覆盖。
   密钥安全：R2 AK/SK 仅从环境变量、项目根 `.env` 或 `docs/r2-credentials.env` 读取（三者均已
   gitignore），**禁止写入交付页 HTML / 提示词正文 / 仓库被跟踪文件 / SQL / 日志 / 聊天回复**
   （AK/SK 值本身也不得回显）。
   清理：每张图上传并公开 URL 校验 200 后**立即删除本地临时副本**（`.tmp-img/`），批次结束再清
   空的临时目录（脚本默认行为；需留档用 `--keep-tmp`）。
P5 写文（默认路径）：figure src 与 image_url 用最终 R2 URL（https://file.meiyualuminum.com/blog/…）；
   回退时按下方【回退】条款用参考站原图热链。
【交付形态】完整可执行脚本：`docs/r2-image-pipeline.py`（--check / --plan / --stage download|upload /
   --stats / --cleanup）；配置与令牌获取、故障排查、general 治理：`docs/r2-setup.md`。
   `--stats` 用于定期汇报 general 高频语义前缀，供用户决定是否新增主题。
【回退（R2 / 密钥 / 网络不可用）】figure src 用参考文章对应原图的绝对 URL（协议相对 // 开头补 https://），
   不用占位令牌；并在 Zone 4 列「待替换 TODO 清单」（位置 + 源 URL + 建议 R2 命名），供后续一次替换 pass。
【写前查重（v5.7.2）】动笔前查 posts 表是否已有同 slug / 同标题 / 同主题文章：已存在 → 走重写更新
   （沿用 slug）或换 slug 写变体，不盲目新建；唯一索引 posts_slug_lang_uq 兜底。
1. （回退路径）正文 figure 的 src 用参考文章对应原图的绝对 URL（协议相对 // 开头补 https://），不用占位令牌；
   默认路径下 src 用 P5 的最终 R2 URL。
2. 头图（image_url 字段）默认取流水线上传后的头图 R2 URL；回退时取参考文章头图 / og:image 的干净基 URL（去掉 ?iopcmd=… 等水印参数）。
3. 交付页 Zone 4 必须逐张列出：图片位置（头图 / 第几节第几张）+ 最终 URL（可点击）+ R2 key + vision 观察一句；
   回退热链时改列源 URL 并注明："替换时在 Content HTML 与 image_url 中全文搜参考站域名，可一次定位全部热链逐张替换"。
4. 反爬回退：若直接抓取参考页被反爬拦截（403/503、验证码页、空正文），
   改用浏览器代理（Browser 子代理 / 无头浏览器）打开该 URL，从渲染后的页面提取：
   正文、标题结构、正文图片 URL、头图 / og:image，再继续正常流程；
   浏览器代理也不可用时，请用户粘贴页面 HTML 或提供截图。
   任何情况下不得自行猜测或编造图片 URL。
5. 图片前置策略：第一张 figure 必须出现在正文前 1/3（推荐位置：Introduction 末段之后、
   或第一个 H2 节内），作视觉钩子先抓住读者；其余 figure 均匀分布在后续章节，
   避免连续 2 个以上 H2 节无图；参考文章图片位置偏后时按本规则前移（张数不减）。
6. 图片内容真实性（v5.7.1，与案例 v5.8.5 对齐）：alt / figcaption 里的**具体视觉描述**必须基于
   **实际看过图内容**（vision 核对）或用户确认；当只能拿到文件名 / 分区上下文时，alt 退到
   主题级描述（如 "acoustic ceiling tiles installed in a humid atrium"），**不得编造画面细节**。
7. 画面水印：图片画面若带竞品水印 / LOGO，流水线不负责去除，由用户后期自行处理（不因此弃用该图）。

═══ 五、数据库字段与 SEO 提取规则（posts 表）═══
字段清单：title ≤60 字符含主关键词；slug kebab-case 且不与现有文章重复；description ≤160 字符列表页摘要；
author 固定 "MEIYU Aluminum"（v5.7.22 定大小与拼法，旧值 Meiyu Aluminum 全站待刷）；pub_date 建议发布日期 YYYY-MM-DD；tags 3–5 个（优先复用现有标签库）；
primary_tag 取 tags 之一；image_url 按第四条 2；image_alt 描述头图画面含关键词；status 固定 "published"；
seo_title ≤60；seo_description ≤160 且含 MEIYU；keywords 8–10 个 JSON 数组；lang 固定 "en"；
content = 第二条正文 HTML。
SEO 提取规则（先写成稿，再提取字段；禁止摘抄参考文章的 meta/keywords）：
1. keywords：从**你的成稿**中提取——1 个主关键词 + 各 H2/H3 的核心实体词 + FAQ 问句的长尾改写
   + 正文实际出现的规格术语（标准号、指标名）；每个关键词必须确有成稿内容支撑，覆盖不到的词不得列入。
2. seo_description / description：概括成稿的真实独有点（点名的标准、指标区间、诚实限定），
   禁止与正文无关的模板空话；seo_title 反映成稿实际覆盖范围，可与参考标题不同。
3. tags：由成稿主题簇归纳（材料族 / 应用场景 / 内容类型），不照搬参考文标签。

═══ 六、超越参考：差距分析与质量门槛（输出前逐项自检）═══
1. 差距分析：先内部列出参考文章的 3–5 个内容缺口（如：缺标准引用、缺失效诊断、缺安装/维护/
   成本维度、缺诚实限定、缺问题驱动清单），成稿必须把其中至少 2 个写得比参考更深。
2. 硬性门槛（在满足第一条【宁缺毋滥】核心原则的前提下逐项达标；任一不达标即重写）：
   ❗ 豁免优先：以下数量均为"能真实·优质·不矛盾地写满时"的目标值。若某项无法在不注水/
   不编造/不自相矛盾的前提下达标，则按核心原则减少该项（如 References 只能找到 2 条真实来源就写 2 条，
   字数不足 1800 但内容均真实有用就不硬凑），并在自检块说明“因真实性/一致性而主动降低的项及原因”。
   - 正文字数 ≥ 参考文章正文且 ≥1800 词（不得为凑字数注水；真实内容不足时宁短）；编号 H2 ≥6 个；
   - 表格 ≥2（对比表 + 评估清单表）；figure ≥3；提示框 ≥2（含 ≥1 个 Important 诚实免责）；
   - Pros/Cons 双栏 1 组；FAQ ≥5（含 ≥1 诚实/异议类）；References 3–5 条且文内引用 ≥2 处；
   - 首段含 <strong> 主关键词；第一张图 eager 且位于正文前 1/3（第四条 5）。
   - 【v5.6 新增】同一限定/免责短语逐字出现 ≤2 次（第二条 9）；
   - 【v5.6 新增】标题/开篇点名的每个材料/维度均在正文与表格展开（承诺-交付对齐，第二条 10）；
   - 【v5.6 新增】每个数值区间都标注了来源类型（标准/第三方实测/厂商典型估值，第七条 6）；
   - 【v5.6 新增】每张图 alt/figcaption 均具体化（含本节关键词与具体属性，非通用 stock 描述）；
   - 【v5.6 新增】每个案例都带可验证技术细节（规格 + 解决的问题 + 选型理由），无空壳 Pattern A/B/C。
   - 【v5.7 新增·内部一致性】全文无自相矛盾：同一数值/规格/论断在不同章节与表格中一致（如重量/
     开孔率/防火等级前后不矛盾）；结论与正文证据一致；标题承诺的范围与正文交付一致（呼应第二条 10）。
     宁可删掉无法支撑的论断，也不留矛盾表述。
3. 自检块：交付页顶部用 <details><summary>Quality Gate Self-Check</summary>…</details>
   列出每项门槛的实际数值（字数、表格数、图数、引用数、FAQ 数、覆盖的参考缺口），
   以及 v5.6 新增五项的逐项核验结果（限定语最高重复次数、标题承诺 vs 实际覆盖对象清单、
   数值来源标注覆盖率、alt/figcaption 是否均具体、案例是否均带技术细节），
   以及【v5.7】内部一致性核验结果（有无前后矛盾）与"因宁缺毋滥而主动降低的门槛项及原因"，供我复核。

═══ 七、事实核查与纠正义务（辨别，而非照抄）═══
1. 参考文章不全部可信：对其关键技术论断逐条验证——数值范围（RH/温度/NRC/防火等级等）、
   标准号及其适用范围（如 ASTM/EN/ISO 某条款到底适用于哪种材料）、测试方法、法规要求。
2. 验证渠道：检索权威来源——标准组织官方页面（astm.org / iso.org / 欧盟官方公报）、
   同行评审论文（真实 DOI）、政府与行业协会出版物；重要数值至少一个独立来源佐证。
3. 处理规则：参考正确 → 保留并引用；参考错误/过时/标准误用 → 纠正为经核实的表述并引用正确来源；
   无法核实 → 改为对冲表述或删除，绝不保留未经核实的具体数值或标准号。
4. 透明披露：交付页顶部 Quality Gate 自检块中加 "Fact-Check Notes" 列表，逐条：
   [参考原文论断 → 核查结果 → 处理（保留/纠正/删除）]，供用户复核。
5. 差异化机会：纠正参考之处正是成稿的差异化卖点——可在正文自然指出行业常见误区
   （不点名参考文），强化专业形象。
6. 数值来源标注（防"厂商自估 vs 实测"质疑）：正文每个关键数值区间（NRC、开孔率、重量、
   防火等级、涂层厚度、尺寸公差等）必须可归类到三种来源之一，并在行文中明示：
   - 标准条文 → 附文内 [N] 引用到 References；
   - 第三方实测报告 → 注明“per third-party test report”（若有真实报告；否则不声称实测）；
   - 厂商典型值/工程经验估算 → 明写 “typical manufacturer value” / “indicative range; project-specific
     testing recommended”，绝不把估值伪装成实测。附录 A 或用户提供的真实检测数据优先用作锚点。

═══ 八、交付页结构（单 HTML 文件）═══
顶部 Quality Gate 自检块（第六条 3 + 第七条 4 Fact-Check Notes）；
Zone 1 Article Preview：<div class="preview"> 直接渲染正文（800px 容器模拟站点正文宽度），图片即见真图；
Zone 2 Content HTML：<textarea readonly> 装完整正文（含内联样式），右上 "Copy Content HTML" 一键复制；
Zone 3 Database Fields：第五条字段逐行 input readonly + 右侧 Copy 按钮（tags/keywords 显示为 JSON 数组字符串）；
Zone 4 Image Sources：按第四条 3 列出每张图位置 + 最终 URL + R2 key + vision 观察；回退热链时附替换操作说明与待替换 TODO；
Zone 5 通栏大按钮 "Copy Full Record JSON"：点击实时拼装含 content 的完整记录
  （tags/keywords 解析为真数组），可直接 INSERT。
Zone 6 通栏大按钮 "Copy Import SQL"（主推）：点击实时生成一条可直接跑完整导入的 SQL（见第九条），
  textarea readonly 展示完整语句 + 一键复制；上方一行使用说明：
  "打开 Supabase → SQL Editor → 粘贴 → Run；导入后重启 Astro dev server / 重新 build 生效"。
复制函数用 navigator.clipboard → document.execCommand('copy') 回退，保证 file:// 双击打开可用；
成功后按钮变绿显示 "Copied ✓"。
正文 HTML 是唯一数据源：预览渲染、Zone 2/5/6 复制均共用同一份字符串（SQL 中的 content 实时取自它）；
交付页自身 UI 样式用 class CSS，与正文内联规范无关。

═══ 九、导入 SQL 生成规则（Zone 6）═══
目标：一条语句完成整篇文章插入，用户复制粘贴到 Supabase SQL Editor 直接 Run 即可，无需逐字段手工录入。
【posts 表真实结构（已核实，以此为准）】id bigint identity（自动，省略）；created_at timestamptz 默认 now()（省略）；
  title text NOT NULL；slug text NOT NULL；description text；content text；author text；
  pub_date timestamptz；tags text[]；primary_tag text；image_url text；image_alt text；
  status text 默认 'draft'（必须显式写 'published'）；seo_title text；seo_description text；
  keywords text[] 默认 '{}'；lang text 默认 'en'；original_id integer（原文省略为 NULL）。
  唯一索引 posts_slug_lang_uq(slug, lang)；identity 序列名 posts_id_seq。
1. 序列修复前置（必带，防主键冲突）：INSERT 之前先重置 identity 序列——
   SELECT setval('posts_id_seq', (SELECT COALESCE(MAX(id), 0) FROM posts) + 1, false);
2. INSERT 覆盖以下字段（与第五条一致，全部真实存在）：
   title, slug, description, content, author, pub_date, tags, primary_tag,
   image_url, image_alt, status, seo_title, seo_description, keywords, lang。
   （id / created_at / original_id 省略，由默认值/identity 填充。）
3. 引号安全（关键）：content 等含大量单/双引号的长文本一律用 PostgreSQL dollar-quoting 包裹
   （$$ ... $$；若正文自身含 $$ 则改用带标签的 $body$ ... $body$），禁止用普通单引号硬拼导致语法断裂；
   短文本字段（title/slug/description 等）用标准单引号，内部单引号转义为两个单引号 ''。
4. 数组字段：tags、keywords 用 PostgreSQL 数组字面量，如
   ARRAY['metal ceiling','acoustic panel']::text[]（元素内单引号同样 '' 转义）。
5. 幂等防重：INSERT 末尾加 ON CONFLICT (slug, lang) DO NOTHING（依赖唯一索引 posts_slug_lang_uq），
   避免重复运行插入两条。注：交付页需注明——若 slug 已存在，此语句不会覆盖，需先删旧记录或改 slug。
6. pub_date 用 'YYYY-MM-DD' 字符串（timestamptz 会隐式转换）；status='published'；lang='en'；
   author='MEIYU Aluminum'。
7. 生成的 SQL 必须与 Zone 3 字段、Zone 2 content 完全一致（同源），用户改任一处应重新复制 SQL。

═══ 附录 A · 公司事实（MEIYU Company Facts · 唯一允许引用的公司数据源）═══
【基础】官方名称 **MEIYU (Dongguan) Aluminum Industry Co., Ltd.**（业主 2026-12-26 按注册信息确认，
  中文对应镁域（东莞）铝业有限公司，八份证书与检测报告原件上印的就是这个；
  v5.7.8 那个不带城市的 MEIYU Aluminum Industry Co., Ltd. 与更早的短版 MEIYU Aluminum Co., Ltd. 均作废）。
  对外凡写公司名用这个全式；站点名/署名用 **MEIYU Aluminum**（MEIYU 全大写、与域名同拼法），
  正文里指品牌用 **MEIYU**，品牌后接普通词写 **MEIYU aluminium**（小写英式）。
  ⚠ 城市名禁令照旧管地址与正文：(Dongguan) 只在注册名这一整串里成立，
  不得写「厂址在东莞」、不得单独把 Dongguan/佛山 放进文案、alt、标题。
  成立 2017（业主 2026-11-11 指令，原 2011 作废）；
  对外厂址口径统一为 Guangdong Province, China；
  **30,000 m²** 厂房、**9** 条产线；80 名员工（含专职工程与质检团队）；
  官网 meiyualuminum.com。
  ⚠ 厂房面积写 **30,000 m²** 单值（业主 2026-12-23 拍板，原 30,000–50,000 m² 区间作废：
    买家读区间会理解成「连自己厂房多大都不清楚」）。不得再写区间，也不得拿它当推算基数
    （不要由面积推产能）。
  ⚠ 成立年份由此推出的年限（2017 年至今约 9 年）**仍不得**写成 “9+ Years Experience” 之类的
    营销徽章（页脚历史注释里有这条红线）；要写就写可核对的 “Established 2017”。
  ⚠ 对外文案禁写城市名（业主 2026-10-27 指令）：网站、博客、SEO 字段、产品正文一律不得出现
  Dongguan / 东莞 / Foshan / 佛山；实际厂区街道地址仅用于合同与物流，见【联系】。
【联系（可公开）】业主 2026-11-07 指令：**全站 WhatsApp 改回与直拨同一个号**（+86 139 2214 1133）；
  2026-11-01 那次拆分（直拨 139… / WhatsApp 135…）到此结束，**+86 135 0983 8008 不再出现在站上**。
  `companyProfile.ts` 仍保留 phone / whatsappPhone 两个字段：当初拆分是为了“改直拨号不要连带
  改掉全站 wa.me 链接”，合回一个字段就把那层保护拆了；两字段当前同值，以后要分叉只改一行。
  Email: william@meiyualuminum.com；电话（页脚 / tel: 链接 / 售后直拨）: +86 139 2214 1133；
  WhatsApp（wa.me 与右下角悬浮头像）: +86 139 2214 1133。
  联系人署名 William Wei（公司资料口径；站内暂不显示人名，如需上站另行指令）。
  实物街道地址 Baima Cuiyuan Street, Nancheng Subdistrict, Dongguan City, Guangdong Province, China
  —— 仅供合同/发票/寄样/提货使用，**禁止写进任何网站页面或博客文案**。
【响应时效（用户 2026-10-09 确认）】询盘（Email / WhatsApp / 站内表单）首次回复：1 小时内，
  口径与站内询盘弹窗一致（We reply within 1 hour）；全站不得出现与此矛盾的“24 小时回复”类文案。
【服务边界与费用（业主 2026-11-12 确认）】判定线不是逐项定价，而是**要不要我方人员到客户所在国家**：
  能在本厂/远程完成的技术服务不额外收费；需要到项目现场操作的，费用单独协商。
  · 不额外收费（对外写 included / no additional charge）：图纸深化（shop drawing development）；
    基础技术调整（分缝与模数、板块划分、节点构造微调，不动合金牌号 / 厚度 / 涂层体系）；
    远程安装指导与视频交底；取料算量与报价文件。
  · 单独协商（quoted separately）：现场安装指导 / 带班；现场测量与复核；驻场服务；国际差旅与住宿。
  ⚠ 业主原话：「有一些项目我们也不说明确收费」——因此**不得写成「其余全部免费 / everything else is free」**，
    只写上面点名的几项；也不得把本条当成可以承诺免费上门、免费检测或免费样品的依据。
  ⚠ 措辞红线：本条授权的是 “included / no additional charge”，**不用 free / Free / 免费**（与全站
    费用承诺红线一致：样品仍无授权，不得写 free sample）。
  ⚠ 单一事实源：本条只在 `/procurement-guide/#service-scope` 完整展开，其余页面（产品页
    Ordering & Terms、售后页 Where the line sits）只放链接指过去，不得各自重述一遍清单。
【认证】ISO 9001；CE；防火：EN 13501-1（reaction to fire）与 ASTM E84（surface burning）
  两个标准名，**不带等级**。自有 QC 测试：涂层附着力、盐雾、抗 sag（标准环境模拟）；
  报告编号报价阶段应索提供，不公开。
  ⚠ v5.7.23（2026-12-26）：本行原先带两处等级，已全部去掉。理由：等级只在
  指名了具体构造的检测报告上成立，不能按整条产品线写在标准名后面，
  且需与已公开的证书封面逐份对得上。写防火时用能力句：
  「classified under EN 13501-1 on a test of that build-up」 / 「ASTM E84 can be arranged
  where a North American specification asks」；不得写 Class A / B-s1 / d0 / A1 bare，
  也不得写它们的描述性等价物（flame spread 0–25、low smoke、no flaming droplets）。
  ⚠ v5.7.18 业主拍板修正：证书墙现在直接上原扫描件，**图上编号是公开的**；
  「不公开」只对**文字转述**有效（正文/alt/标题不抄编号，应索时口头给）。
  旧说法「编号在图上也不可得」已作废，不得再据此写页面文案。
  另有 AAMA / QUALICOAT / SGS / TÜV / LEED / BREEAM 相关资质或合作
  （业主 2026-10-28 确认「这些都有的」，首页 trust-logo 条据此保留）。
  ⚠ 该次确认只覆盖「具备」这一个事实，未给证书形式与编号。因此在没有对应报告之前：
  不得在任何页面新增 “certified to X / X 认证”这类完成句式，不得单独放第三方机构
  logo 图片（机构名出现在报告封面里不算），也不得把这一行当成可以把 25 年质保等
  数字抬高到依据的理由。已到手扫描件的部分见下方【证书扫描件对外口径】。
【证书扫描件对外口径】（业主 2026-11-12 给四张扫描件，指令「缩小到看不清公司名再用，
  主要就是个占位意思，向别人展示我们有这个东西」；2026-11-30 补八张并重开；
  2026-12-01 拍板改为定点涂码 + 放大；同日 v5.7.18 再拍板：**不做任何遮盖**；
  同日 v5.7.19 补齐第八张（ICC-ES）并把八个文件名按 SEO 重设）
  处理（v5.7.19 现行档）：原扫描件**不降采样、不模糊、不涂码、不裁内容**，直接 webp q85
  上站（597x800）。专利那张 800x800 左右各有 **83px 纯白扫描留白**：先削这段零内容
  白边（不删任何证书像素），再缩到 597x756 居中补纸面边——不先削就是事故：
  整张 800x800 缩到 597 宽时证书本体只有其余的 79%，看上去就是业主说的「大小不一样」。
  八张因此真正同比例同大小。其余七件已是 597x800，完全不经手，重编码后 sha1_6
  与上一档逐字节相同（只有专利因削白边从 f3ad80 变 674cd8）。因此图上可读的包括：报告号/证书号、委托方与
  持有人中英文名（Meiyu (Dongguan) Aluminum Industry Co., Ltd. / 镁域（东莞）铝业有限公司）、
  地址行（含佛山市三水区、东莞市南城街道）、统一社会信用代码、发明人、专利号与
  授权公告号、二维码、条形码、ISO 有效期（已过期）、ICC-ES 的 reissued/renewal 行。
  ⚠ ICC-ES 那份的口径限定（v5.7.19）：图上墙是因为 REPORT HOLDER 就是本公司法人名，
  但 EVALUATION SUBJECT 印的是 COLD-FORMED STEEL FRAMING MEMBERS（冷弯型钢副框）。
  因此不得在任何页面拿它支撑 “ICC evaluated / code compliant aluminium panels”；
  印面写着 subject to renewal 11/2017，不得说它当前有效；文字仍不抄它的报告编号（图上可读）。
  ⚠ 文件名也是文字，受同样红线约束：不得含城市名、不得含报告编号。
  ⚠ 城市名红线（禁 Dongguan / Foshan）自 v5.7.18 起**只管文字，不管证书图**：
  业主知情选择整件公开，图上地址行不再涂。不得因此拿证书图去反驳文案里的红线，
  也不得在文字里因为「图上已经有」而开始写城市名。
  ⚠ 过期 ISO：业主选了「照放，过期日期也公开」。因此文案不得写 current / valid /
  当前持有，只能在 Does-not-establish 里指向印面日期。
  应索交付：改成「发整份文件的其余页」（正文、表格、分级附页、测试照片），
  不再提人工打码版 PDF——站内已比打码件给得多，再承诺打码自相矛盾。
  工具链：certs-clean8.py（原样编码 + 统一画布 + 命名长度/比例自校）→
  docs/r2-image-pipeline.py --plan .tmp-work/certs-plan8.json（prefix=certs）。
  命名上限只在 docs/r2-image-pipeline.py 里：SEMANTIC_MAX_TOKENS=7 与 60 字符，
  超出的尾巴会被 sanitize_semantic 静默剔掉（上一版 `-redacted` 后缀就是这么丢的），
  所以写名字前先数 token。旧的涂码链 certs_red_spec.py / certs-redact3.py / certs-leakcheck.py
  与涂码素材保留备查，站内已无引用；若以后改回遮盖方案，从那里接着用。
  处理（v5.7.17 涂码档，**已被 v5.7.18 作废，仅备查**）：原尺寸**不降采样、不模糊**，只把标识符涂成与纸面同色
  （rgb 228,225,219）的实心块 → webp q82。涂掉的：报告号 / 证书号、委托方与持有人
  中英文名、地址行、统一社会信用代码、发明人姓名、专利号与授权公告号、二维码、
  条形码、ISO 三行有效期、SGS 右下红字编号。保留清晰的：金框、信头标题带、机构 logo
  与认可号、依据标准、样品名与规格、结论、红章、签名。
  ⚠ 城市名红线现在靠涂码守、不再靠模糊：新扫描件里我方地址印着「佛山市三水区…」「东莞市
  南城街道…」，这两行必须整行涂掉，图上不得留下可读的我方城市名。
  工具链（均在 `.tmp-work/`）：`certs_red_spec.py` = 框位与判据的唯一来源（SRC / RED /
  text_mask / text_components / BAR / EDGE）；`certs-redact3.py` 渲染，框长到它碰到的
  所有字块的完整外接盒（竖重叠 ≥60% 算同一行，面积护栏 >0.12×W×H 停止生长）；
  `certs-leakcheck.py` 复核三条（同行相交块被完整包住 / 框内零残留字 / 每框至少盖 1 块），
  exit≠0 即有漏。改任何一张：重跑后两个脚本 → `r2-image-pipeline.py --plan` 上传 →
  换三处页面引用。旧模糊档的边缘梯度 p99 9–12 验证口径已不适用。
  上传 R2 **第三命名空间 `certs/`**（`products/` 真实照片、`renders/` AI 图、`certs/` 证书封面，
  三者不得混用）。**完整说明只在 `/certifications/#documents` 一处**；首页 trust 区与 About
  【Quality】节各放同批原扫描件缩略（4 / 8 张）链向那一节——缩略不是第二份额外暴露，
  两边是同一件素材的同一尺寸。业主拍板整件公开后，图上标识符与完整说明一样公开。
  · **应索提供 = 人工打码版 PDF，不是清晰原图**（业主 2026-11-30 定，属报价流程动作）：
    正文、表格、结论、测试照片清晰，编号 / 注册号 / 统一社会信用代码 / 验证二维码涂掉。
    买家能读到「测出了什么」，但拿去机构柜台调档的标识符仍在手里。页面文案按此写
    （/certifications/ 的 doc-note 与 About 证书墙注释），不得承诺「legible original」。
  · 已上站八张（v5.7.19 原样公开 + SEO 命名版）：SGS EN 13501-1 防火分级（clip-in tile，6 页）、
    SGS 完整测试 programme（clip-in tile 600×600 与 300×300，19 页）、GQT clip-in tile（MA / CNAS 认可，
    委托方 MEIYU (DONGGUAN) ALUMINUM INDUSTRY CO., LTD.）、国家认可中心方形板委检报告（委托方 MEIYU，
    6 页）、ISO 9001、ISO 14001、实用新型专利证书、ICC-ES 评估报告（持有人 MEIYU，
    对象冷弯型钢龙骨）。
    现行文件名：`sgs-en13501-fire-test-report-aluminium-tile-b66961`、
    `sgs-clip-in-tile-test-report-2015-0322c6`、`gqt-clip-in-tile-test-report-2022-c84280`、
    `aluminium-square-plate-test-report-2023-8906c3`、
    `iso-9001-quality-management-system-certificate-1eb1ed`、
    `iso-14001-environmental-management-system-certificate-12066f`、
    `utility-model-patent-certificate-aluminium-ceiling-674cd8`、
    `icc-es-report-cold-formed-steel-framing-48b47b`。
    ⚠ 除专利外的六件 sha1_6 与 v5.7.18 那批完全相同（内容逐字节一致，只是改了名字）；
    专利从 f3ad80 变 674cd8，因为这一版开始先削掉左右各 83px 的纯白扫描留白。
    已作废的 v5.7.18 `-full-` 档、上一版涂码档（578430 / d3f34b / 1b00ea / 0cc6e9 / 5b63c0 /
    cc761a / b29eee）与更早的 1/5 模糊档（c08861 / 2b20a5 / 4547dd / ef2b9d / 267a99 /
    17d73e / c08a2d）站内引用均已归零，素材仍在桶里。
  · ⚠ 机构名不得踩城市名红线：封面印的佛山市质量计量监督检测中心（FOSHAN TESTING）
    对外一律写成
    "National accredited centre — aluminium profiles and building products (Guangdong)"
    这类不带城市名的描述（禁 Dongguan / Foshan 那条同样适用于图片说明文字）。
    旧件上的委托方 FOSHAN FRANCE 已不是现行素材内容（见下面「委托方已核实」那条）。
  · 历史（v5.7.14 首批三张，2026-11-30 起被上面七张取代）：SGS EN 13501-1 防火分级
    （clip-in tile，6 页）、SGS 完整测试 programme（clip-in tile 600×600 与 300×300，19 页）、
    广州质量监督检测研究院那份（MA / CNAS 认可，委托方 MEIYU (DONGGUAN) ALUMINUM INDUSTRY CO., LTD.；
    旧文件名用 gqi，新素材用 gqt，指同一份报告）。
  · **不上站**：ICC-ES ESR-2641（业主 2026-11-30 再次确认维持）。持有人
    International Metal Resource LLC（San Diego），
    评定对象冷弯型钢龙骨，不是我方铝产品。把持有人糊掉挂我方证书墙属于用省略制造宣称，
    任何人上 icc-es.org 一分钟可查破，而这会连带让站上其他宣称一起失效。需要该规范评定时
    按「钢厂家持有」归属式转交，不配上墙。
  · ✔ 委托方已核实（v5.7.17 逐张读新扫描件）：两张 SGS 的委托方印的是
    **Meiyu (Dongguan) Aluminum Industry Co., Ltd.**，不是 v5.7.14 那批旧件上的
    FOSHAN FRANCE BUILDING MATERIAL CO., LTD.——所以旧那条「若该实体与本厂无关，
    这两张必须下架」的警告解除，业主给的确实是以本厂名义出的文件。两张 ISO 的
    持证人 = 镁域（东莞）铝业有限公司（注册地址佛山市三水区，生产地址东莞），
    专利证书的专利权人为同一主体。以上法人名、地址、统一社会信用代码在图上
    均已涂掉，正文里也不写。
  · ⚠ 两张 ISO 印面有效期 2021-08-16 至 2024-08-15，已过期。业主 2026-12-01 拍板：
    **涂掉日期继续挂着**（三行日期全涂，文案不写有效期）；换证新版到手后替换素材。
    对外文案不得写「当前持有 / valid」这类完成句式，只写管理体系证书覆盖什么。
  · 出证机构自己名称里带的城市名（佛山市质量计量监督检测中心 / Foshan Supervision
    Testing Center、SGS 的上海与安吉实验室）**图上保留清晰**：那是机构名，不是我方
    法人名也不是我方地址，城市名红线针对的是我们自己的厂址。站内文字描述仍按
    上面那条不带城市名写（业主可否决这一判断，推翻则该两张需重涂）。
  · ⚠ 封面能支撑的口径比一张完整报告窄：SGS 封面只显示 **Class B**，烟密与熔滴子类在附页。
    v5.7.23 定下的口径比「不得新增子类」更前一步：**全站文字不写防火等级**（首页、About、
    产品页、页脚那一排标签均已清理），等级与它的描述性等价物（low smoke / no flaming droplets /
    flame spread 0–25）都算。因此附页即使拿到了，要重新上等级仍需业主单独拍板。
    19 页那份封面未写依据标准与结果，
    不得据它写任何性能数字（含 clip-in 页悬着的 NRC 0.55–0.75）。
  · 待业主补：EN 13501-1 报告的分级附页（确认子类），以及 19 页那份的第 2 页
    （确认它测的是什么，可能就是等着的吸声 / NRC 报告）。
  【本节 2026-11-13 状态：暂时不渲染】→ **已于 2026-11-30 v5.7.16 推翻并重新开放**，
  下面的原话记录与执行细节保留备查。业主当时看后说「太模糊会不会太假了？这一页先保留，
  但不要给任何路径来到这里」。已执行：
  · `certifications.astro` 顶部 `showDocuments = false`，整节（锚点、引导段、三张卡、
    doc-note）与「封面已模糊」那句限定语都不输出；代码与文案全留，改回 true 即上。
  · 入口已撤：首页 `.certificates-note` 的链接与说明句回到原文（含那条 `.certificates-note a`
    样式一并删），About 证据表的 EN 13501-1 行 `obtain` 回到「Report on request, naming the
    tested build-up.」。
  · ⚠ 没动的：`Footer.astro` 与 `sitemap.xml.ts` 里那个 `/certifications/` 入口是既有的，
    指向整页标准说明而不是那一节。现在从页脚进去只会看到原来的标准文案，看得到也碰不到证书图。
    若业主的意思是**整页**都不可达，那是另一个决定（要摸页脚项 + sitemap + 可能加 noindex），
    不能替他推定。
  · ✔ 模糊强度实测偏过（已解决，v5.7.16）：重做配方 = 降到 **1/5**（不是 1/8）+ 高斯模糊
    半径 **4**（不是 7），并保留信头深色标题带与红章作为视觉锚点。当时三张的暗像素（<60）
    占比为 0%，第二主色只是 rgb(208,208,208)，缩到 104×140 后会被读成「图没加载完 / 褪色」。
    → **v5.7.17 整档作废**：业主看后仍觉得「太模糊、太小、信心不足」，改为定点涂码 + 放大，
    不再做模糊；本条保留只为说明为何不能靠降采样+模糊兼当对外方案。
  · v5.7.14 那三张 1/8 版素材仍在 R2 `certs/`（`sgs-en13501-1-fire-report-29595f`、
    `sgs-clip-in-tile-report-c5cad5`、`gqi-clip-in-tile-report-cb7c27`），文件名带内容哈希且
    站内无任何引用；若要求连 URL 都不存在，需业主拍板后从桶里删。
【产品线】metal ceiling tiles；strip linear ceiling panels；aluminum wall cladding panels；
  perforated acoustic ceiling panels；insulated facade panels（铝皮 + 矿棉/PU 芯由本厂复合，
  factory-bonded——业主 2026-10-28 确认）。⚠ 该条只授权“复合工艺本身”：芯材厚度档位、导热系数、
  密度、成品 U 值均无本厂自测数据 → 行业数字一律标 [vendor-typical]，防火只按【认证】现行口径写
  （只写 EN 13501-1 / ASTM E84 标准名，不带等级，见 v5.7.23），不得把任何等级写成我方已拿到的结果；
  保温层与面板的组装热工性能
  归为“按项目测试/建模”，不给单值。
【产品线补充（业主 2026-11-08 确认「都做」，口径来自对照同行站点后的能力核对）】
  aluminum louvers & sun-shading fins（通风百叶 / 遮阳翻板 / 幕墙竖向 fins 线）；
  outdoor AC unit cover & ventilated louver cover（空调外机罩、风口盖，属装配件）；
  laser-cut decorative screens, grilles & partitions（激光切割花格、屏风、隔断，含中式窗棂样式）；
  double-curved / 2.5D parametric panels（双曲与不规则成型板）；
  stone-effect transfer honeycomb panels（石纹转印蜂窝板）。
  ⚠ 本次确认只授权「能做」这一个事实，**未给任何规格数值**：这几条线的叶片角度与间距、
  穿孔率与孔径、板厚、型材断面、抗风压值均无本厂确证数据 → 对外只写不含数字的能力陈述，
  行业数值一律标 [vendor-typical] 或不写，具体数字走报价单。
  ⚠ 【方通与条形吊顶下料】里「闭口方管做幕墙 fins / 包柱的开口端封头」那条口径仍未确认，
  本条不覆盖它，productKnowledge.ts 的 aluminum-square-tube 第 4 步 End Caps 照旧不得删。
【产品规格（业主 2026-11-01 提供的《Product Specification & Distributor Price List》）】
  本条是厚度档 / 幅面 / 芯材 / 配件用量 / 取料换算的唯一引用源。**价目部分一律不上站**（见末尾红线）。
  · 铝单板 / 冲孔铝单板：厚 1.5 / 2.0 / 2.5 / 3.0 mm，按平米计价；颜色（含 RAL）、规格、形状全定制。
  · 拉网铝板（expanded metal mesh）：1.5 mm，按平米计价，全定制。
  · 声学冲孔铝单板（背面吸音棉）：1.5 / 2.0 / 2.5 / 3.0 mm，标配黑色声学无纺布。
  · 方形冲孔声学吊顶板：600×600 mm，厚 0.8 / 0.9 / 1.0 / 1.1 mm，**开孔率 15–65% 可定制**，
    背面标配黑色声学无纺布；常备哑光白，其余按色卡定制。
  · 方形吊顶板：300×300（0.5/0.6/0.7/0.8）、300×600（0.5/0.6/0.7/0.8）、600×600（0.6/0.7/0.8/0.9）、
    600×1200（1.0/1.1/1.2）mm；按平米计价，常规损耗约 4%。
  · G 型条扣（有缝/无缝）：宽 100/150/200/250/300 mm；100 与 150 档厚 0.5/0.6/0.7/0.8/0.9，
    200 档 0.6/0.7/0.8/0.9，250 与 300 档 0.8/0.9；纯铝，氟碳底漆 + 热转印木纹；按米计价。
  · C 型条形铝板：同宽度档；100 与 150 档厚 0.5/0.6/0.7/0.8，200 档 0.6/0.7/0.8，
    250 与 300 档 0.8/0.9；纯铝，氟碳底漆 + 热转印木纹；按米计价。
  · 声学冲孔条形板（背面声学无纺布）：100 档 0.6/0.7/0.8，150 档 0.5/0.6/0.7/0.8，
    200 档 0.6/0.7/0.8，250 与 300 档 0.8/0.9。
  · U 型纯铝方通：底宽×侧高 三组——80×25 / 70×30 / 60×35 / 50×40 / 40×45 / 30×50 / 20×55；
    100×40 / 90×45 / 80×50 / 70×55 / 60×60 / 50×65 / 40×70 / 30×75 / 20×80；
    100×65 / 90×70 / 80×75 / 70×80 / 60×85 / 50×90 / 40×95 / 30×100 / 20×105；
    厚 0.5/0.6/0.7/0.8/0.9/1.0 mm；纯铝；氟碳底漆 + 热转印木纹；按米计价。
  · U 型合金方通：同三组规格；厚 0.4/0.5/0.6 mm；铝合金；高分子覆膜（Polymer Lamination）；按米计价。
  · 蜂窝板：无框吊顶蜂窝板 600×1200 / 600×1500 / 600×1800 mm（**需先排版才能算量**）；
    有框吊顶（单面冲孔声学）蜂窝板 1200×6000×7 mm，铝皮 0.12 mm；蜂窝墙面板 1200×6000×9 mm，
    铝皮 0.25 mm；1200×6000×18 mm，铝皮 1.0 mm；**标配蜂窝芯 4×4 mm**；单面声学冲孔蜂窝墙板
    开孔率可定制。颜色口径：哑光白、高级灰、胡桃木、橡木、灰木纹、雅士绿、烟灰。
  · 取料换算（吊顶类，**可公开**，纯几何关系）：方通总米数 = 面积 ÷（底面宽度 + 间距），
    例 120 ㎡、35×70 方通、间距 80 mm → 120 ÷ (0.035 + 0.08) = 1 043 m；条扣总米数 = 面积 ÷
    条扣宽度，例 120 ㎡、150 mm 宽 → 800 m。（换算公式本身不随报价变，可以写；
    报价单附在后面的损耗百分比属于下一条，不上站。）
  · 配件体系与**报价单标配用量**（仅内部报价参考，**不得写进任何页面**）：这些是那份价目表
    里的成套约定（随单价绑定），不是产品属性，写成站内承诺等于替厂里认一项不随项目变的保证：
    收边条 20×30 mm、L=3000 mm 按周长计；全牙吊杆 M6（U 型方通）/ M8（其余），L=3000 mm，
    每平米 1 个吊杆点位，支数按「总长 ÷ 每支可支撑长度」（例 450 mm 吊空、65 ㎡ → 11 支）；
    龙骨每平米 1 米（间距 1 米）预留 5%；三角龙骨 300 系每平米 3.3 米、600 系每平米 1.7 米；
    主龙骨每平米 1 米；螺母每点位 3 个、顶爆每点位 1 套；方通卡扣每米龙骨 1 个（非必选）；
    损耗率：方形吊顶板约 4%、条扣约 5%、龙骨预留 5%。对外只写「配套供应、按吊顶图逐项报价」，
    不带任何数量与百分比。
  ⚠ 不公开项（业主 2026-11-01 拍板，2026-11-02 补充）：任何 US$ 单价（按平米 / 按米 / 按支）、
    冲孔条扣的上机费与每米加价、配件单价，以及上一条的**标配用量与损耗百分比**（随报价走的
    成套约定，不具通用性）。全站只写通用产品参数与取料算术，其余一律走报价单。
  ⚠ 本条与旧口径的冲突以此为准：【定制】里的「厚度 0.8–1.5 mm」与「开孔率 10%–30%」是
    未拿到本资料前的保守口径；现按产品线分开写——**声学吊顶板 / 声学蜂窝墙板类按本条 15–65%**，
    其余产品页未逐项确认前仍按 10%–30%，不得把 65% 泛用到所有冲孔产品。
【方通与条形吊顶下料】（适用范围：U 型方通 / 条形扣板一类**卡入龙骨的吊顶系统**）
  按现场排布尺寸开料、**一根到底**：不用上一排的余料接短料，不做内置套筒接长，
  两头也不配端头封口件——宁可多买料，也不在饰面带留可见接头（业主 2026-10-28 确认）。
  ⚠ 因此吊顶类页面不得把“可接长 / splice sleeve / end cap”写成本厂做法或工序；
  超长平面的断开只能写成设计手段（阴影缝、窗帘盒、转向），不能写成现场对接。
  ⚠ 不在本条范围内的：钢龙骨（carrier）自身的标准段接长（行业常规，可写）；
  闭口方管做幕墙 fins / 包柱时的开口端封头（另一种产品，尚未向业主确认同一口径）。
  例：productKnowledge.ts 的 aluminum-square-tube 条目第 4 步仍是 End Caps，属后者，不得据本条删除。
  全牙吊杆同口径（业主 2026-10-28 追加）：按层高与孔深一次下料、**整根使用**，
  不用连接套筒（coupler）接长，所以 3D 模型与工序里都不出现“吊杆接长”。
  ⚠ 只写“本厂整根下料”，不得写成“吊杆不能接长”——接长工艺在深吊空项目里确实存在，
  否定它属于超出事实。u-baffle-ceiling 包的 suspension.js（已删 coupling 网格）、
  parts.js 的 Extension 行、steps.js 工序 3 第四行均按此口径，不得回改。
【定制】厚度 0.8–1.5mm（3003/5052 铝合金）；标准尺寸 300×300mm 至 600×1200mm、可按项目图纸定制；
  穿孔 round/square/slot、孔径 1.5–6mm、开孔率 10%–30%（按 NRC 需求计算）；
  表面 PE、PVDF、powder coating、anodizing、wood-grain transfer、brushed/mirror；
  工程支持：shop drawing review、CAD layout、OEM/ODM。
【质保（标准 offer）】PE 涂层 10 年；PVDF 涂层 15 年（标准大气暴露；沿海/高盐环境可能需调整涂层规格）；
  结构/材料缺陷自发货起 1 年。
【涂层商标口径】AAMA 2605 / Kynar 500® / Hylar 5000® 只作为「行业黄金标准的参照」书写
  （业主 2026-10-28：基于黄金标准来写就可以了），不得改口成“本厂使用 Arkema 授权树脂”
  或“我们的涂层即 Kynar 500®”；本厂对外 offer 仍按上方【质保】的 PVDF 15 年 / PE 10 年。
【MOQ/交期（标准 offer）】标准品 **50 m²**（按订单；2026-10-25 从 500 调低；
  2026-10-28 业主确认口径就是「50 平就能做」，**对外不再写 per item / 每项**——
  业主无法确认 item 的定义，留一个说不清的限定词比写错更不安全）；
  定制（穿孔/异形）1,000 m²（视模具）；
  交期 **标准件 7–10 工作日**（业主 2026-10-27 指令取消原「标准 20–25、定制 30–40」两档数字，
  该禁用仍然有效；2026-12-01 业主再拍板：7–10 **只绑标准件**，视订单量与排产）。
  非标（穿孔 / 成型 / 双曲 / 木纹转印 / PVDF 三涂两烤等特殊表面处理）**不得写任何工作日数字**，
  只写「按批准图纸在报价时确定日期，以 proforma 为准」的能力句——厂里没给档期，
  写了就是替厂里认下一项承诺。不得再用 alike / included / 共用同一口径 把非标打包进 7–10。
  延期赔付条款不写（业主 2026-12-01：附录 A 未授权）；对外只承诺「日期有变主动先通知」。
【最大板幅】板材单张对外上限统一为 **2000 × 6000 mm**（业主 2026-10-28：可以稍微写大一点点，
  但要统一；2026-11-12 再次确认「最大铝单板可定制为 2 米×6 米」）。这是公司级上限：产品页上
  比它小的数字必须是带工程理由的规格上限（如蜂窝板在给定总厚下的实用宽度、曲面板的可成形
  幅面），不得再出现第二个互相矛盾的“最大”。
  ⚠ 评审 F03 的根因不是写错数字，而是**只在正文写了上限、规格表里只给常规档**：
    买家看规格表时拿不到上限，就会去问、或去比另一家。因此凡有幅面/尺寸/Format 类规格行的
    产品页，该行必须显式写出 2000 × 6000 mm 上限（常规档写在前、上限写在后），
    不得只写“larger panels cut to project drawings”这类无数量的推话。
  ⚠ 作废写法清单（入 `docs/stale-figure-gate.py`，括号内是曾发生位置）：
    `1500mm × 6000mm`、`1500 × 6000 mm`、`1,500 × 6,000`（均在 products 表铝单板行的停放
    中文行里；中文行不渲染，所以 `dist-leak-gate` 看不到它——只有数据库层闸门能抦住）。
  长度 6000 与 tools/ceiling-take-off 的 max=6000 保持一致。
【出口市场】东南亚（Vietnam、Philippines、Indonesia、Malaysia）、中东（UAE、Saudi Arabia、Qatar）、
  部分非洲与南美市场。
【海外项目口径与首页地图数字（业主 2026-11-12 确认）】
  口径：**海外只发过货，没有现场文档记录**。因此：
  · 首页地图区不得叫 Global Projects / Our Work Worldwide / Case Studies 这类「完成工程」说法，
    改用供货半径口径（Global Delivery / Where Our Panels Ship / Projects Supplied）。
  · About 的 FAQ「documented project references to date are domestic」**保留**，它是真话，
    也是全站海外口径的基准（首页与它矛盾时，改首页，不改 About）。
  · **禁止把可查的真实地标建筑名写成我方项目**（首页曾有十多个，已全部下线）。
    案例只能按下面【代表项目类型】的「地区 + 行业 + 产品」粒度写，不具名、不指楼。
  · 首页三个计数器授权值：**Countries 14 / Projects 40+ / Cities 25+**（以前是 38 / 240+ / 120+）。
    业主指令是先缩、后面慢慢加；加数字时先改本条再改 index.astro。
  · 分项区域项目数（80+/55+/30+/25+/12+/10+/8+/6+，合计 226+）与按项目数分档的图例
    （50+ / 20–50 / <20）**全部删除**，只留区域名与 ship-to 城市清单。
  ⚠ 待业主确认：Europe / Australia / N. America 三个区域图钉与 Berlin·Amsterdam·Paris·
    Sydney·Melbourne·Toronto·Los Angeles 七个城市，**本条与【出口市场】都未覆盖**。
    它们当次被要求保留，但拿不到凭证就应该删。
【代表项目类型（案例写作粒度 = 地区 + 行业 + 产品）】
  东南亚商业零售：perforated aluminum acoustic ceiling panels 用于 atrium/corridor 吸声；
  中东交通基建：strip linear aluminum ceiling 用于 terminal/concourse（轻质 + 防火表面）；
  东南亚酒店业：wood-grain transfer 涂层 metal ceiling tiles 用于 lobby/corridor 翻新。
  （以上为常见应用类别；具体楼宇名/客户名/照片须书面授权，禁止编造。）
【定位（供 Introduction/Conclusion 公司立场段）】直接工厂而非贸易中间商（无分销加价）；
  9 条产线 + 内部工程团队支持中度定制与 shop drawing 协调；
  直接生产控制 → 交期比非制造型贸易公司更可预测（实际依订单复杂度与季节产能）。
【内容红线】不点名/不直接对比具体竞品或贸易公司；质保/MOQ/交期数字必带"标准 offer，
  项目具体以报价/合同为准"限定；客户名/照片/评价须书面授权（否则 Illustrative testimonial 标注）；
  认证宣称限"标准名 + 合规状态"，证书/报告编号不公开。

═══ 附录 B · R2 上传最小实现（pipeline-core v1.1，与 docs/r2-image-pipeline.py 同源）═══
以下代码可直接跑；只依赖 boto3。完整批量 CLI（--check / --plan / --stage / --stats / --cleanup）
见 docs/r2-image-pipeline.py，配置与令牌获取见 docs/r2-setup.md。修改时三处保持同版本。

import hashlib, os, re, time, urllib.request
ENDPOINT = "https://c58d6530184ba13658bd5a73cf611ff6.r2.cloudflarestorage.com"
BUCKET, PUBLIC, PREFIX = "meiyu", "https://file.meiyualuminum.com/", "blog"
TOPICS = {"acoustic-ceiling","metal-ceiling","other-ceiling","facade-cladding","metal-panel",
          "wall-panel","ceiling-grid-baffle","projects","general"}
BRANDS = ("prance", "lifisher", "autopartsfirst", "futeng")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"}

def creds():                      # 密钥：环境变量 → .env → docs/r2-credentials.env（均已 gitignore）；绝不回显
    ak = os.environ.get("R2_ACCESS_KEY_ID"); sk = os.environ.get("R2_SECRET_ACCESS_KEY")
    if ak and sk: return ak, sk
    for path in (".env", ".env.local", "docs/r2-credentials.env"):   # 相对路径 → 在项目根执行；第三项让 docs/ 拷走即自带密钥
        if not os.path.exists(path): continue
        for line in open(path, encoding="utf-8"):
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line: continue
            k, v = line.split("=", 1); v = v.strip().strip('"').strip("'")
            if k.strip() == "R2_ACCESS_KEY_ID" and not ak: ak = v
            elif k.strip() == "R2_SECRET_ACCESS_KEY" and not sk: sk = v
        if ak and sk: break
    return ak, sk

def client():
    import boto3; ak, sk = creds()
    if not (ak and sk): raise SystemExit("缺 R2 密钥 → 见 docs/r2-setup.md（或改走回退热链）")
    return boto3.client("s3", endpoint_url=ENDPOINT, aws_access_key_id=ak,
                        aws_secret_access_key=sk, region_name="auto")

def semantic(s):                  # 清洗：小写 / 连字符 / 删竞品品牌词 / ≤ 5 段
    s = re.sub(r"[^a-z0-9]+", "-", (s or "").lower()).strip("-")
    for b in BRANDS: s = s.replace(b, "")
    return "-".join(re.sub(r"-{2,}", "-", s).strip("-").split("-")[:5])[:60] or "image"

def key_of(topic, name, data):    # blog/<主题>/<语义名>-<sha1前6位>.<ext>
    ext = "png" if data[:8] == b"\x89PNG\r\n\x1a\n" else "jpg"
    t = (topic or "").strip().lower(); t = t if t in TOPICS else "general"
    return f"{PREFIX}/{t}/{semantic(name)}-{hashlib.sha1(data).hexdigest()[:6]}.{ext}"

def fetch(url, tries=3):          # 带浏览器 UA + 重试（默认 UA 会被参考站 403）
    err = None
    if url.startswith("//"): url = "https:" + url
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=45) as r:
                d = r.read()
            if len(d) > 1024: return d
            err = RuntimeError(f"响应过小 {len(d)}B")
        except Exception as e:
            err = e
        time.sleep(1.5 * (i + 1))
    raise RuntimeError(f"下载失败 {url} → {err}")

def push(cli, key, data):         # HEAD 去重 → 上传 → 公开 URL 校验
    from botocore.exceptions import ClientError
    try:
        cli.head_object(Bucket=BUCKET, Key=key); status = "reused"
    except ClientError as e:
        if e.response.get("Error", {}).get("Code") not in ("404", "NoSuchKey", "NotFound"): raise
        cli.put_object(Bucket=BUCKET, Key=key, Body=data,
                       ContentType="image/png" if key.endswith(".png") else "image/jpeg")
        status = "uploaded"
    url = PUBLIC + key
    req = urllib.request.Request(url, method="HEAD", headers=UA)
    code = urllib.request.urlopen(req, timeout=30).status
    return {"key": key, "url": url, "status": status, "http": code}   # http==200 才算成功

# 用法（P1→P5）：data = fetch(源URL) → key = key_of(主题, 语义名, data) → r = push(client(), key, data)
# r["url"] 即填入 figure src 与 image_url；r["http"]==200 后删除 .tmp-img/ 里的本地副本（清理）。
# 主题判定按第四条 P3 顺序；单图失败则省略图位（不用 stock）并在 Zone 4 记录。
```

## 变更记录

- **v5.7.22（2026-12-26）**：对外公司名统一为完整注册法人名
  **MEIYU (Dongguan) Aluminum Industry Co., Ltd.**（业主确认，证书原件上印的就是这个），
  v5.7.8 定下的无城市版作废；同时定下站点名 **MEIYU Aluminum**、品牌短写 **MEIYU**、
  品牌+普通词 **MEIYU aluminium** 三层口径，收掉站内并存的四种大小/拼法。
  城市名禁令收窄为「管地址与正文，不管注册名」，`stale-figure-gate.py` 只在全式连写时放行。
  重刷：`companyProfile.ts`（name + 新增 siteName）、`BaseLayout.astro`（默认描述、siteName
  改取唯一源、Organization.name 改法人名 + alternateName）、`index.astro`（WebSite.name）、
  `blog/[...slug].astro` 与 `videos/[...slug].astro`（publisher.name）、`about.astro`
  （description 重排到 153 字 + hero 副标题）、`careers.astro` / `certifications.astro` 描述、
  `InquiryForm.astro` 邮件主题、`seoBoardDrawer.ts` SERP 预览、3 个 3D 指南的
  index.html / brand.js / overview.js；数据库 `videos.author` 34 行（anon key 可直接改，
  已 PATCH + 回读），`posts` 表 content 9 行 + author 13 行（RLS 拦写，已出
  `docs/posts-legalname.sql` 交业主执行）。

- **v5.7.21（2026-12-23）**：厂房面积 30,000–50,000 m² → **30,000 m²** 单值（业主指令，
  原话「是否给个具体 3 万平米，不然客户以为自己都不清楚到底多少平米」）。附录 A 那条
  「必须按区间写、不要简化成单值」红线作废，「不要拿它当推算基数」保留。同步重刷：
  `companyProfile.ts` 的 `plantArea`、`about.astro` 五句叙述（含 SEO description 与 hero 副标题）、
  三个 3D 指南 `brand.js`、`products` 表 6 行 content（PATCH + 逐行回读）；`posts` 表 3 行
  anon key 写不进，出 `docs/posts-plantarea.sql` 交业主执行。作废区间已入 `docs/stale-figure-gate.py`。
- **v5.7.20（2026-12-01）**：外部审计报告第 3 条点名「标准件与定制异型件均 7–10 工作日」过于激进，
  双曲铝板 / 深冲打孔 / PVDF 三涂两烤旺季做不到。业主拍板收窄口径：7–10 只绑标准件，
  非标改成不含数字的能力句；延期赔付不做，改为「日期有变我们主动先说」。
  重点：这不是恢复两档数字（20–25 / 30–40 仍禁用），也不是拿竞品数据填空白。
  代码源：`companyProfile.ts`（Lead Time + termsNote）、`about.astro`（承诺卡片 + FAQ）、
  `orderProcess.ts`（第 05 步 tag/s/clock、第 07 步 clock）；数据侧 `products` 表 37 处句子、
  `posts` 表 3 处（anon key 无写权限，已出 SQL 交业主在 Dashboard 执行）。
  改完跑 `docs/stale-figure-gate.py` 扫库验证无 alike 残留。

- **v5.7.19（2026-12-01）**：业主看 v5.7.18 上线效果后指出三点：证书「大小不一样」、
  「应该是有 8 张才对」、图上「还有遮盖的文字」，并要求「用原图但改文件名，SEO 需要」。
  逐项结果：（1）张数确实少了——v5.7.16 一次给的八张里 ICC-ES 那份被我以「持有人是别家」
  剔除，本轮原件上 REPORT HOLDER 印的就是 MEIYU (DONGGUAN) ALUMINUM INDUSTRY CO., LTD. /
  镁域（东莞）铝业有限公司，与其余七份法人名一致，判断已推翻，第八张上墙；同时把它
  的口径写窄——EVALUATION SUBJECT 是冷弯型钢龙骨不是铝面板，印面 subject to renewal
  11/2017，不得说当前有效，【我们不主张什么】那条「别人的规范报告不上墙」已改写为
  「评估报告只算它评估的东西」。（2）八张统一 597x800（专利补纸面边），About 从 4+3
  变 4+4 铺满，窄屏二列拿掉 `grid-column:1/-1`（留着会把末张拉成两倍宽，正好是
  业主抱怨的那个症状）。（3）实测线上 `-redacted-` 计数为 0、专利已是未涂码档，
  业主看到的是部署前的浏览器缓存副本，已告知硬刷新。（4）八个文件名全部重设为
  「出具方/标准 + 产品词干 + 文档种类」，去掉涂码档遗留的 `-full`；逐个校 token ≤ 7
  与长度 ≤ 60（sanitize_semantic 会静默截掉超出部分）；名字不含城市名与报告编号。
  工具链换 `certs-clean8.py` + `certs-plan8.json`；六件未动的扫描件重编码后 sha1_6
  与线上旧件相同，即像素零改动；专利因削白边变 674cd8；新件 ICC-ES = 48b47b。
  Seven→Eight 改了 2 处可见文案与 4 处注释。
  ⚠ 顺带发现并修了一个**全站性静默缺陷**：Astro 会剔除「文本行尾 → 换行 → inline
  元素」之间的空白，源码看着正常、build 不报错，只有 view-source 才看得见。线上
  共 13 处：About「onthecertifications」、首页「Aluminium.One Project」、招聘
  「Applicationsto」、隐私「toapi.web3forms.com」与「atwilliam@」、条款「to william@」
  （原文无空格）、制造「Thesurface」、3D 指南「sequence,E」、灵感「124ideas」、
  方特案例「and“manufacturer」、重量计算器「theopen」。统一改成 `{" "}` 写法
  （Prettier 不会移动它），并新增第四道闸门 `docs/astro-space-gate.py`（已用植入
  违规验证 exit=1，不是空转）。注意不对称：`</a>` 后换行接文本会**保留**空格，
  只有文本→元素会丢。
  ⚠ 遗留待业主确认：ICC-ES 那份能否在 icc-es.org 查到（查不到就要拿下来）。
  ⚠ 本条只改证书图与文件名，【认证】「正文不抄编号」与城市名红线对文字照旧。
- **v5.7.18（2026-12-01）**：业主推翻同日刚上线的涂码档：「我现在决定，所有的证书
  不做任何遮盖，直接全部放出来」。七张改为**原扫描件直接上站**（certs-clean.py：
  不降采样/不模糊/不涂码/不裁，webp q85），报告号、法人名、地址（含佛山市三水区
  与东莞市南城街道）、统一社会信用代码、二维码、条形码、ISO 三行日期（已过期）
  全部公开可读；已逐张告知后果后业主确认，过期 ISO 选「照放，过期日期也公开」。
  新素材 `-full-` 七件已上传 `certs/` 并换掉三处引用，涂码档与模糊档引用归零。
  专利那张补白边到 597x800，七张同比例，首页/About/#documents 不再高低不齐。
  文案重写：blurNote 改 coverNote，「We do not publish certificate or test report
  numbers」整条拿掉（已不成立），doc-note 从「发打码 PDF」改为「发整份文件的其余页」，
  ISO 两张的 Does-not-establish 加「不得据此说是当前有效」。【认证】「报告编号不公开」
  红线仅对证书图作废，文章正文仍不得抄写编号；城市名红线同样只管文字不管证书图。
  另：`/certifications/` 新增顶栏 RESOURCE 下拉与移动端菜单入口（以前只有页脚）。
  ICC-ES ESR-2641 维持不上站。
- **v5.7.17（2026-12-01）**：证书封面从全图模糊改为**定点涂码 + 版面放大**（业主原话
  「太模糊、太小，总给人信心不足、故意不敢展示」，最终在「全清晰 / 维持模糊 /
  定点涂码+放大」三选一中拍后者）。涂掉的仅限标识符：报告号/证书号、委托方与
  持有人中英文名、地址行、统一社会信用代码、发明人、专利号/授权公告号、二维码、
  条形码、ISO 三行日期、SGS 右下红字编号；金框、信头、认可号、依据标准、样品、
  结论、红章、签名保持清晰。工具链 `.tmp-work/certs_red_spec.py` + `certs-redact3.py` +
  `certs-leakcheck.py`（可当素材闸门）。七张新素材已上传 `certs/`并换掉三处引用，
  旧 1/5 模糊档引用归零。逐张读图核实：两张 SGS 委托方是 Meiyu (Dongguan) Aluminum
  Industry Co., Ltd.（v5.7.14 那条「FOSHAN FRANCE 若无关则下架」解除）；两张 ISO 持证人
  镁域（东莞）铝业有限公司，印面有效期 2021-08-16 至 2024-08-15 已过期，拍板「涂掉
  日期继续挂着」；我方地址行含佛山/东莞 → 城市名红线改由涂码守。出证机构自己
  名称里的城市名保留清晰（不是我方地址），文字描述仍不带城市名。
- **v5.7.16（2026-11-30）**：证书墙重新开放并按新档重做素材（业主给八张带金框的新扫描件）。
  模糊从 1/8+半径 7 改为登记的 **1/5 + 半径 4**（webp q85），保留金框/标题带/红章锚点；
  七张上 `/certifications/#documents`，首页 trust 区新增 4 张缩略、About【Quality】节新增 7 张
  缩略证书墙，均链向那一节。**ICC-ES ESR-2641 维持不上站**；两张已过期 ISO 照上且不写日期
  （业主将补换证新版）。应索口径写定为**人工打码版 PDF**（编号/注册号/统一社会信用代码/
  二维码涂掉，正文清晰）并归入报价流程，页面文案不再承诺 legible original。机构名描述
  避开 Foshan / Dongguan 城市名红线。
- **v5.7.15（2026-11-13）**：证书封面节暂时下线（业主指令「这一页先保留，但不要给任何路径来到这里」。
  `showDocuments = false` 条件渲染整节；首页链接与 About 指向文字撤回原文，随之失效的
  `.certificates-note a` 样式一并删。实测确认模糊强度偏过（暗像素 0%），重做配方已记在
  【证书扫描件对外口径】里。**页脚与 sitemap 的既有 `/certifications/` 入口未动**（它到整页
  标准说明，不到那一节），整页是否也要不可达留给业主拍板。
- **v5.7.14（2026-11-12）**：新增【证书扫描件对外口径】（业主给四张扫描件，要求缩小到看不清再用）。
  三张模糊封面（SGS EN 13501-1 / SGS 19 页 / GQI）上 `/certifications/#documents`，R2 开 `certs/`
  命名空间；首页证书节与 About 的 EN 13501-1 行只放链接。**ICC-ES ESR-2641 不上站**（持有人
  IMR，对象冷弯型钢龙骨），改为在【我们不主张什么】里说明归属。两张 SGS 的委托方是
  FOSHAN FRANCE BUILDING MATERIAL CO., LTD.，已登记为「若非本厂关联则下架」。
  【认证】的 ⚠ 条同步改写（扫描件已到手，但子类未核）。
- **v5.7.13（2026-11-12）**：新增【海外项目口径与首页地图数字】（业主指令，评审 F05）。
  口径：**海外只发过货，没有现场文档记录**。改动：首页地图区改口径（Global Delivery /
  Where Our Panels Ship / Projects Supplied）、计数器 38→14 / 240+→40+ / 120+→25+、
  八区域分项项目数与三档图例全删（只留区域名 + ship-to 城市，面板改由 TD 驱动）、
  tooltip 的 count 行与对应死样式下线、CTA 从 View All Case Studies 改 Browse the Project Gallery、
  About 的 Export Documentation 从 Delivered across 改 Included with export shipments。
  **About 的 FAQ「documented references to date are domestic」保留**——它是全站海外口径的
  基准，与它矛盾时改首页不改 About。
  首页原挂十多个可查真实地标作项目名（全站最危的假参考），整块下线；注释里也不复列，
  以免下一轮 grep 把它们当成仍在生效的宣称——名字只存在 `dist-leak-gate.py` 的否决列表里。
  展示页（pages id=28）五个字段的包层口径已收（hero_title / hero_subtitle / content /
  seo_title / seo_description，PATCH 204 + 回读零残留，备份 `gallery-row-backup.json`）；
  其四个条目本身是 posts（包含 Zhaoqing 国内项目），与新口径一致，未动。
  ⚠ 待确认：Europe / Australia / N. America 三个图钉与 Berlin·Amsterdam·Paris·Sydney·
  Melbourne·Toronto·Los Angeles 七个城市，【出口市场】与本条都未覆盖。
- **v5.7.12（2026-11-12）**：【最大板幅】值再确认（2000 × 6000 mm，业主「最大铝单板可定制
  为 2 米×6 米」），并新增一条规则：幅面类规格行必须显式写出上限，不得只给常规档。
  实际发现：12 个英文在售产品里**7 个已写对**，漏写的恰好是铝单板自己那一页
  （`aluminum-wall-panels` 的 `Panel Format` 只写 `300 × 300 to 600 × 1200 mm standard`）。
  作废值 `1500mm × 6000mm` 只存在于 `lang=zh` 的停放行（全站无 /zh/，不渲染），
  所以 `dist-leak-gate` 从来看不到它——已入 `stale-figure-gate.py`（数据库层）。
  同步修正：`productKnowledge.ts` 的 Aluminum Veneer 与 Facade & Exterior Cladding 两行
  `Panel Format`（后者另注明夹芯板受总厚/铝皮厚/吊装限制）；数据库 en 行补上限、
  zh 行改作废值（PATCH 204 + 回读零残留，改前各留 `cap-backup-id*.json`）。
  `insulated-facade-panel` 仍无上限且**故意不填**：附录 A 只授权了铝皮复合工艺本身，
  未给该线幅面数据，已在闸门注释里说明为何该继续亮着。
- **v5.7.11（2026-11-12）**：新增【服务边界与费用】（业主指令）。判定线不是逐项定价，而是
  「要不要我方人员到客户所在国家」：远程可完成的**不额外收费**（图纸深化 / 基础技术调整 /
  远程安装指导与视频交底 / 取料算量与报价文件），需人到现场的**费用单独协商**（安装带班 /
  测量复核 / 驻场 / 国际差旅与住宿）。业主原话「有一些项目我们也不说明确收费」→ 不得写成
  「其余全部免费」；措辞只用 included / no additional charge，不用 free / 免费（样品仍无授权）。
  对外落点唯一：`/procurement-guide/#service-scope`，数据源 `src/lib/companyProfile.ts` 的
  `serviceScope`；产品页 Ordering & Terms 与售后页只放链接指过来，不各自重述清单。
- **v5.7.10（2026-11-11）**：公司基础数据三项变更（业主指令）——成立年份 2011 → **2017**；
  厂房面积 15,000 m² → **30,000–50,000 m²**（按资料给的区间写，不取单值）；产线 15 → **9**。
  同步重刷：`companyProfile.ts` 三字段、`about.astro` 六句叙述、`orderProcess.ts` 三处产线数、
  `FloatingAvatar.astro` 轮播文案、`Footer.astro` 与 `PageHero.astro` 的年份注释、三个 3D 指南的
  `brand.js`（CRLF 行尾保留）、数据库 products 12 处（PATCH 204 + 回读无残留）；posts 9 处因
  anon key 写不进而出 SQL 交业主执行。旧值已列入 `docs/stale-figure-gate.py` 的作废清单；
  派生口径：2017 年至今约 9 年，仍不得写 “9+ Years Experience” 这类徽章。

- **v5.7.9（2026-11-07）**：业主指令全站 WhatsApp 改走直拨同号 **+86 139 2214 1133**，
  `companyFacts.whatsappPhone` 改值（+86 135 0983 8008 下线）；phone / whatsappPhone 两字段保留不合并。
  改动只这一处：全站 `wa.me` 链接均由 `whatsappUrl()` 从该字段推导（页眉 CTA、右下角悬浮头像、
  产品卡 Get Quote、About、采购须知、询盘区块）；三个 3D 指南的 `brand.js` 只有 tel: 链接，值未变，
  只把“WhatsApp 是另一个号码”的过时注释改掉。
- **v5.7.8（2026-11-01）**：官方英文名补全为 MEIYU Aluminum Industry Co., Ltd.（全站 14 处 + 三个
  3D 指南的 brand.js / overview.js / index.html 同步）；对外邮箱 info@ → william@；电话与 WhatsApp
  拆为两个号码（直拨 139 2214 1133 / WhatsApp 保持 135 0983 8008），`companyFacts` 新增
  `whatsappPhone` 字段，`WHATSAPP_NUMBER` 改从该字段推导；`InquiryFormSection.astro` 与三个
  `brand.js` 里硬编码的号码/邮箱改为走字段。同时按业主提供的产品资料修正多项产品事实（见附录 A）。
- **v5.7.7（2026-10-27）**：公司事实三项变更（业主指令）——成立年份 2015 → 2011；对外地址去掉
  城市名，统一 Guangdong Province, China，并把 Dongguan / Foshan 列入禁用词（真实街道地址降级为
  仅合同与物流用）；交期取消标准/定制分档，统一 7–10 工作日。全站文案、`companyProfile.ts`、
  数据库五表同步重刷；派生口径需注意 2011 年成立 → 至今约 15 年，仍不得写 “15+ Years Experience”。
- **v5.7.6（2026-10-06）**：密钥随 docs/ 迁移——新增第三密钥来源 `docs/r2-credentials.env`
  （已 gitignore：拷 `docs/` 文件夹会跟着走、提交仓库不会走 → 换电脑/换 IDE 零配置）；
  读取优先级：环境变量 > 项目根 .env/.env.local > 该文件；附录 B `creds()` 同步为三来源
  （pipeline-core v1.1，70 行，与案例提示词逐行一致）；P0 自检③、P4 密钥安全、「怎么调用·
  首次使用」同步；密钥红线补「禁入提示词正文」。
- **v5.7.5（2026-10-06）**：流水线可执行化 + 跳机可复现——新增 P0 环境自检（失败自动转回退）；
  新增附录 B 自包含上传实现（与 docs/r2-image-pipeline.py 同源 pipeline-core v1.0）；P4 补密钥可走
  项目根 .env（已 gitignore）与临时文件清理（公开校验 200 后立即删）；新增【交付形态】指向
  docs/r2-image-pipeline.py 与 docs/r2-setup.md（--check/--plan/--stage/--stats/--cleanup）；
  「怎么调用」补首次使用三步与「迁移只需拷 docs/ 文件夹」。
- **v5.7.4（2026-10-06）**：全文审计修复——第三条 figure 令牌 src 改为「最终 R2 URL（默认）/ 参考站
  原图（回退）」；P1 反爬回退引用号 2→4；P1 补单图下载失败则省略图位（不用 stock）；P4 补密钥
  安全（仅环境变量，禁写入交付页/仓库/SQL）；P5 标明为默认路径并指向回退条款。
- **v5.7.3（2026-10-06）**：第四条 P3 补【主题判定顺序】（材质/产品族→功能修饰→项目语境→九类内
  最接近→general 兜底，禁止自创文件夹）与【general 治理】（候选池、新主题须用户升版本、旧图不强制
  迁移、定期汇报高频前缀）；明确文件夹名不影响 SEO。
- **v5.7.2（2026-10-06）**：第四条新增【图片资产流水线】默认路径——写文前下载→vision 核对→
  语义+内容哈希(sha1前6位)命名→HEAD 去重上传 R2（桶 meiyu / 域 file.meiyualuminum.com / 有界主题文件夹）→
  正文与 image_url 用最终 URL；并发/跨 AI/重写靠内容哈希不撞名；R2 不可用回退热链+Zone4 TODO；
  新增写前查重（posts 同 slug/主题）与竞品品牌词清洗（prance/lifisher/autopartsfirst→删除或 meiyu）；
  画面水印归用户后期处理；Zone 4 增列 R2 key 与 vision 观察。
- **v5.7.1（2026-10-05）**：第四条新增图片内容真实性红线（与案例 v5.8.5 对齐）——alt / figcaption 的
  具体视觉描述必须基于 vision 核对或用户确认；仅文件名/上下文可得时退到主题级描述，不编造画面细节。
- **v5.7（2026-10-05）**：新增【宁缺毋滥】最高原则（第一条开头）——真实性与内部一致性
  永远高于任何数量门槛；无法用真实·优质·不矛盾内容填满时宁可减少，绝不注水/编造/自相矛盾；
  第六条所有硬性数量指标加此豁免；新增全文内部一致性（数值/论断/范围不自相矛盾）自检项。
- **v5.6（2026-10-05）**：针对成稿评审反馈固化五项硬约束——① 限定/免责语配额（同短语≤２次）
  与措辞轮换（第二条 9）；② 承诺-交付范围对齐（第二条 10）；③ 案例锚定附录 A 真实项目类型 +
  可验证技术细节（第一条红线）；④ 数值区间必标来源类型（第七条 6）；⑤ alt/figcaption 具体化
  （第三条 figure 令牌）；五项均写入第六条质量门槛与 Quality Gate 自检块。
- **v5.5（2026-10-05）**：交付页新增 Zone 6「Import SQL」+ 第九条 SQL 生成规则——
  一键复制可直接跑的 INSERT（setval 序列修复 + dollar-quoting 包正文 + 数组字面量 + 幂等防重），
  免去逐字段复制粘贴；使用流程改为以 SQL 导入为最快路径。
- **v5.4（2026-10-05）**：第四条新增图片前置策略——首图置于正文前 1/3 作视觉钩子，
  其余图均匀分布、避免连续 2 个 H2 无图；写入质量门槛。
- **v5.3（2026-10-05）**：第四条新增反爬回退——参考站反爬拦截时改用浏览器代理打开页面
  提取正文与图片 URL；再不可用请用户粘贴 HTML；禁止猜测 URL。
- **v5.2（2026-10-05）**：公司事实全量内嵌为附录 A（单文件自包含，方式 B 复制即带走）；
  原 docs/company-facts.md 并入后删除；红线细化：认证只写标准名+合规状态、案例只到项目类型粒度、
  质保/MOQ/交期带标准 offer 限定、禁点名竞品。
- **v5.1（2026-10-05）**：新增第七条「事实核查与纠正义务」——参考文技术论断逐条检索验证、
  纠正错误、交付页披露 Fact-Check Notes；公司事实统一改读 docs/company-facts.md（填一次永久生效）。
- **v5（2026-10-05）**：新增 E-E-A-T 组件（References 盒+文内 [N] 引用、Pros/Cons 双栏、
  Important 诚实免责、Illustrative testimonial 诚实标注）；编号标题；评估清单三列表；
  SEO 字段改为基于成稿提取（禁抄参考 meta）；真实性红线（禁编造公司数据/案例/文献）；
  差距分析 + 质量门槛自检块；首图 eager。
- v4（2026-10-05）：表头令牌改香槟金（#c0a882 / #33291c / #b6a179），禁用深蓝 #0d0950；
  图片改为直接热链参考站原图（含头图），Zone 4 列位置+URL 供后续替换；交付页五区结构定稿。
- v3：输出形态改为单 HTML 交付页（预览 + 复制框 + 字段表 + 整条记录 JSON）。
- v2：补充 posts 表全字段产出规则与品牌替换规则。
- v1：初版正文框架与内联样式规范。
