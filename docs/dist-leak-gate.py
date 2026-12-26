"""交付文本闸门：扫 dist 产物，确认访客 view-source 看不到内部判断和无来源断言。

用法（在仓库根）：
    python docs/dist-leak-gate.py             # 检查，有问题退出码 1
    python docs/dist-leak-gate.py --extra "per item" --extra "..."

查三类东西：
1) 中文模板注释与中文可见文本。Astro 会把模板里的 <!-- --> 原样写进 HTML，
   所以「Distributor：删项」这类内部判断是会被竞对看到的（AGENTS.md 红线）；
   维护注释必须写 `{/* */}`（编译期，永不输出）。public/ 下的文件原样下发，
   没有编译期注释形式，所以那里的注释只能写英文。
2) 已被业主口径否决的措辞。这类词一旦回潮就说明某处改动把旧文案带回来了。
3) 客户端产物里的 Supabase 写权限钥匙，以及内部 SEO 看板的隔离（noindex、
   不被任何前台页链接）。这两项都是「静默回归」型：页面照常工作，只有
   view-source 才看得出来，所以必须常驻闸门而不是靠一次性脚本。

注意：CSS/JS 里的注释是另一回事——那两个包是业主自己维护的源码，注释留中文
便于他读，所以本闸门只把「HTML 里的注释与可见文本」算作泄漏，JS/CSS 注释仅报告。
"""
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

# 业主口径已否决的措辞（2026-10-28 一轮）。新增否决项时往这里加，别靠记忆。
BANNED = [
    "per item",                    # MOQ 基数：业主无法确认 item 定义，改为 per order
    "A2 fire rating",              # 无测试报告的防火裸断言
    "A2-s1,d0</td>",               # 规格表里的裸分级
    "person/day",                  # 无来源的施工效率
    "5 years (exterior)",          # 无来源的室外色保
    "virtually indistinguishable", # 木纹转印的过度承诺
    "standard suspended ceiling grid",  # U 型方通走龙骨，不是 T 型格栅
    "1500mm × 6000mm",             # 板幅上限已统一 2000 × 6000
    # 2026-11-12 海外口径：只发过货、无现场文档记录。业主当次授权 14 / 40+ / 25+。
    # 前三条是「完成工程」说法；后三条是旧计数器值，它们在 JS 里，本闸门也扫 JS。
    "Our Work, Worldwide",
    "Global Projects",              # 地图区标题，已改 Global Delivery
    "View All Case Studies",
    "Our Global Portfolio",
    # 计数器旧值 38 / 240 / 120 不在这里：压缩后 `anim("meiyu-sC", 38)` 会变成
    # `A(`meiyu-sC`,14)`——函数名被改、双引号变反引号、空格被删，
    # 字符串字面量匹配不到。它们移到下面 BANNED_RE 用正则查。
    # 可查的真实地标写成我方项目——全站最危的一类假参考，已全部下线。
    # 注释里也不许出现这些词，所以本列表就是它们在这一仓里唯一的存活处。
    "Dubai Mall Expansion", "Singapore Changi", "Riyadh Metro",
    "Amsterdam Arena", "Sydney Convention", "Shanghai Bund Plaza",
    "Guangzhou Finance Center", "Toronto Mixed-Use", "Lagos Business Hub",
    "São Paulo Tower", "KL Tower Renovation", "Abu Dhabi Cultural Hub",
]
for i, a in enumerate(sys.argv):
    if a == "--extra" and i + 1 < len(sys.argv):
        BANNED.append(sys.argv[i + 1])

# 需要正则才能拦住的那些：只锚住「不会变的部分」（元素 id + 数字），
# 引号、函数名、空格都按可能变形处理。实测压缩后形态：A(`meiyu-sC`,14)
BANNED_RE = [
    (re.compile(r"meiyu-sC[`\"]?,\s*38"), "Countries 计数器回潮 38（已改 14）"),
    (re.compile(r"meiyu-sP[`\"]?,\s*240"), "Projects 计数器回潮 240（已改 40）"),
    (re.compile(r"meiyu-sK[`\"]?,\s*120"), "Cities 计数器回潮 120（已改 25）"),
    # 2026-11-12 证书扫描件。编号、委托方法人名、持有人名、地址——都是「决定不上站」
    # 的东西，封面已经糊到读不出，所以它们唯一可能被泄出的地方就是正文字句。
    # 用正则不用字面量：编号大小写、连字符、空格都可能变形。
    (re.compile(r"AJFS\d+", re.I), "SGS 6 页报告编号被公开（应只口头提供）"),
    (re.compile(r"SHDC\d+", re.I), "SGS 19 页报告编号被公开（应只口头提供）"),
    (re.compile(r"2022-11-0677", re.I), "GQI 报告编号被公开（应只口头提供）"),
    (re.compile(r"ESR[\s-]?2641", re.I), "ICC-ES 报告编号被公开，而且该报告不是我方持有"),
    (re.compile(r"International Metal Resource", re.I),
     "第三方持有人名（ESR-2641 属 IMR，不配上我方证书墙）"),
    (re.compile(r"FRANCE BUILDING MATERIAL", re.I),
     "两张 SGS 封面的委托方法人名，不得公开"),
    (re.compile(r"BAINI SANSHUI|WORLDWIDE COMPLEX|RONSON ROAD", re.I),
     "证书封面里的委托方地址，不得公开"),
    # 2026-12-26 外部审计报出一条：询盘表单的 WhatsApp/Phone 占位符写着
    # +86 138 0000 0000——一个能拨出去的假号码。买家会把它当成我方号码抄进
    # 通讯录（真号是 139 2214 1133），而全站 19 个开表单的按钮 + 产品/博客/视频
    # 页底部区块用的都是同一个 InquiryForm。这类缺陷不影响构建、不影响功能，
    # 只有人眼会发现，所以必须在这里钉住：占位符只写格式说明，不给可拨数字。
    # 手机号是 11 位 3-4-4 分组（138 0000 0000 / 138-0000-0000 / 13800000000），
    # 分隔符可选；上一版正则按 3-3-4 拼，对真实写法完全不匹配，已改。
    (re.compile(r"""placeholder=["'][^"']*\+?86[\s.-]?1[3-9]\d[\s.-]?\d{4}[\s.-]?\d{4}"""),
     "表单占位符里出现可拨打的完整手机号（应只写格式说明）"),
    # 2026-12-26 复核审计 P0「规范联系电话」时扫出：companyProfile.ts 的注释里写着一个
    # 已作废的号码。说清风险在哪一层（本文件下面自己就写着「服务端 chunk 不下发给
    # 浏览器」，不要把这条写成买家可见）：仓库是公开的，提交上去就等于公开；
    # 而这个号码目前落在 Worker 侧 chunk 里，一旦哪天 companyProfile 被客户端脚本
    # import，它就会跟着进 /_astro/*.js 真正下发给买家。注释只留「号码换过一次」，不留数字。
    (re.compile(r"1767[\s.-]?172[\s.-]?8821"), "作废号码又回到产物里（仓库公开 + 一旦进客户端包就下发）"),
    # 2026-12-26 业主定下：对外凡写公司名一律用完整注册法人名
    # MEIYU (Dongguan) Aluminum Industry Co., Ltd.（与八份证书原件上印的一致）。
    # 少了 (Dongguan) 的旧全称从「现行口径」变成泄漏面：买家拿页脚署名去对证书
    # 会看成两家不相关的公司。stale-figure-gate 只读数据库，管不到预渲染页与
    # public/ 静态页，所以构建产物这一层必须自己钉住（新串不含本子串，不会自撞）。
    (re.compile(r"MEIYU Aluminum Industry Co\.?,?\s*Ltd\."),
     "公司名少了注册名里的 (Dongguan)，应为 MEIYU (Dongguan) Aluminum Industry Co., Ltd."),
    # 2026-12-26 业主定下：防火只写标准名，不写等级。原先两枚等级标签挂在每一页
    # 页脚（140 页）+ 品类知识层 + 三个指南页的 brand.js。等级只在指名了具体
    # 构造的检测报告上成立，全站共用一个等级与已公开的证书封面无法对齐——
    # 页脚与自己的证据不一致，是买家一眼就能查的事。这一层钉的是代码与构建
    # 产物；表里的正文归 stale-figure-gate。
    # 用正则不用字面量：实体、&nbsp;、U+00A0、Class 与等级之间的空格都会变形。
    # 保留的写法（不报）：描述等级体系本身的尺度说明（如 “Class A = FSI 0–25”）、
    # “Euroclasses A1 through F” 这类枚举——它们不与 E84/13501-1 相邻，也不写我方拿到。
    (re.compile(r"E84(?:\s|&nbsp;|&#160;| )+Class(?:\s|&nbsp;|&#160;| )+A(?![a-z])"),
     "ASTM E84 又带上等级（2026-12-26 口径：只写标准名）"),
    (re.compile(r"13501-1(?:\s|&nbsp;|&#160;| )+(?:Class(?:\s|&nbsp;|&#160;| )+)?B\s*-\s*s1"),
     "EN 13501-1 又带上 B-s1,d0 子类（子类属于指名构造的报告，不是全站通用标签）"),
    (re.compile(r"(?:is|classifies|classified)\s+(?:(?:as|to|under)\s+)?A1"
                r"\s*(?:(?:to|under)\s+)?EN\s*13501-1"),
     "我方产品又按 A1 宣称（描述裸铝用 non-combustible，那是材料属性不是等级）"),
    (re.compile(r"Euroclass\s+A1\b"),
     "Euroclass A1 又写在我方页面上（裸铝只说 non-combustible）"),
    (re.compile(r"\bA1\s*(?:\(bare\)|bare)"),
     "规格表/内联文本里又出现 A1 bare 的等级写法"),
    (re.compile(r"rated\s+Class\s*A\s+by\s+ASTM"),
     "“rated Class A by ASTM E84” 回潮（只写标准名）"),
    # 2026-12-26 第二轮：库里一批等级串把等级写成规格值 / 小标题 / meta 描述，
    # 上面按「标准号 + 等级」邻接的规则全部放行（.tmp-work/fire-fix-products6.py 已改）。
    # 代码层同一形状也要钉住：产品页与博客页全部 prerender=false，这些串只活在 dist/server。
    (re.compile(r"\bbare(?:\s+\w+){0,2}\s+A1\b"),
     "又写 bare … A1（裸铝只说 non-combustible，那是材料属性不是等级）"),
    (re.compile(r"\bA1\s*[;,]\s*(?:finished|coated|panel)"),
     "规格值串里又拿 A1 开头（写成能力句：Bare … ; finished classified …）"),
    (re.compile(r"the\s+A1\s+fire\s+route"),
     "meta / 标题里又出现 “the A1 fire route”"),
    (re.compile(r"(?:lands|reaches)\s+(?:at\s+)?(?:<strong>\s*)?A2[\s,-]*s1"),
     "“lands/reaches A2-s1,d0” 回潮（主语是我方成品板时就是一个等级宣称）"),
    (re.compile(r"declared\s+classes[^<\n]{0,80}(?:ASTM\s*E84|EN\s*13501)"),
     "“declared classes …: ASTM E84 / EN 13501-1”（标准名不是等级，措辞要分开）"),
]

CJK = re.compile(r"[\u4e00-\u9fff]")

# 中文例外的唯一合法范围：内部 SEO 看板。
# 这条红线是为了阻止维护笔记漏给买家与竞品（首页 HTML 里曾出现过中文注释），
# 而 /seo-board/ 是预渲染外壳 + noindex,nofollow + 不进 sitemap + 不被任何页链接 +
# 数据接口全部鉴权，中文界面是给业主自己看的。
# 只允许这一个路径，而且必须在输出里点名——静默放行的例外会变成后门。
CJK_EXEMPT = {"dist/client/seo-board/index.html"}

root = Path("dist")
if not root.exists():
    raise SystemExit("dist/ 不存在，先 npx astro build")
# 必须连 .mjs 一起扫：产品页与博客页都是 SSR（prerender=false），它们的 HTML 根本不
# 落在 dist/client 里，页面文案活在 dist/server/*.mjs 的 chunk 里（实测本仓 62 个）。
# 只 glob *.js 的话，上面那几条防火断言对产品/博客层永远不命中——闸门绿得假的。
# 中文可见文本检查仍只管 .html（服务端 chunk 不下发给浏览器）。
files = (list(root.rglob("*.html")) + list(root.rglob("*.css"))
         + list(root.rglob("*.js")) + list(root.rglob("*.mjs")))

html_leaks, phrase_hits, script_cjk, exempt_cjk = [], [], 0, 0
for f in files:
    src = f.read_text(encoding="utf-8", errors="replace")
    for w in BANNED:
        if w in src:
            phrase_hits.append((f.as_posix(), w))
    for pat, why in BANNED_RE:
        if pat.search(src):
            phrase_hits.append((f.as_posix(), why))
    if f.suffix != ".html":
        continue
    # 可见文本：先剔除 script/style（其中内容不是可见文字），再剥标签
    body = re.sub(r"<(script|style)\b[\s\S]*?</\1>", "", src, flags=re.I)
    if f.as_posix() in CJK_EXEMPT:
        # 例外页不送进 html_leaks，但计数要报出来，并且它仍受 BANNED 词表约束
        exempt_cjk += len(CJK.findall(re.sub(r"<[^>]*>", " ", body)))
        continue
    for m in CJK.finditer(re.sub(r"<[^>]*>", " ", body)):
        html_leaks.append((f.as_posix(), "可见中文", m.group(0)))
    for m in re.finditer(r"<!--([\s\S]{0,140}?)-->", src):
        if CJK.search(m.group(1)):
            html_leaks.append((f.as_posix(), "中文注释", m.group(1).strip()[:80]))

print("扫描 %d 个产物文件（HTML %d / CSS·JS·MJS %d）"
      % (len(files), sum(1 for f in files if f.suffix == ".html"),
         sum(1 for f in files if f.suffix != ".html")))

if html_leaks:
    print("\n❌ HTML 层泄漏 %d 处（应改为 {/* */} 或英文注释）" % len(html_leaks))
    for path, kind, txt in html_leaks[:12]:
        print("   · [%s] %s → %s" % (kind, path, txt))
    if len(html_leaks) > 12:
        print("   …另有 %d 处" % (len(html_leaks) - 12))
else:
    print("\n✅ HTML 层无中文注释、无中文可见文本")

if exempt_cjk:
    print("⚪ 已按例外放过 %d 个中文可见字符，来自：%s"
          % (exempt_cjk, ", ".join(sorted(CJK_EXEMPT))))
    print("   （该页是 noindex + 不进 sitemap + 不被链接的内部看板；例外只这一个路径）")

if phrase_hits:
    print("\n❌ 被否决的措辞回潮 %d 处：" % len(phrase_hits))
    for path, w in phrase_hits[:12]:
        print("   · %s 含 %r" % (path, w))
else:
    print("✅ %d 条否决措辞 + %d 条正则否决式在产物里全部归零"
          % (len(BANNED), len(BANNED_RE)))

ok = not html_leaks and not phrase_hits

# ── 第三类：客户端不得拿到有写权限的钥匙，内部看板不得被前台暴露 ────────
# PUBLIC_SUPABASE_ANON_KEY 名字里带 public，但它对 products / pages / categories /
# videos 有 UPDATE 与 DELETE。它进任何一个客户端文件，等于把全站内容写权限
# 发给每一个 view-source 的人。SEO 看板因此走 /api/seo/db 鉴权代理，
# 这条断言就是防止将来有人图省事又把 key 塞回浏览器。
key = ""
envfile = Path(".env")
if envfile.exists():
    for line in envfile.read_text(encoding="utf-8", errors="replace").splitlines():
        if line.strip().startswith("PUBLIC_SUPABASE_ANON_KEY="):
            key = line.split("=", 1)[1].strip().strip('"').strip("'")

client_dir = root / "client"
if not key:
    print("⚠ 读不到 PUBLIC_SUPABASE_ANON_KEY（.env 缺失或为空），钥匙泄漏检查本次未执行")
else:
    key_hits = [f.as_posix() for f in files
                if f.is_relative_to(client_dir) and key in f.read_text(encoding="utf-8", errors="replace")]
    if key_hits:
        print("\n❌ 写权限钥匙进了客户端产物 %d 处：" % len(key_hits))
        for p in key_hits[:8]:
            print("   · " + p)
        ok = False
    else:
        print("✅ 客户端产物无 Supabase 写权限钥匙")

board = client_dir / "seo-board" / "index.html"
if board.exists():
    shell = board.read_text(encoding="utf-8", errors="replace")
    problems = []
    if 'content="noindex, nofollow"' not in shell:
        problems.append("外壳缺 noindex, nofollow")
    for f in client_dir.rglob("*.html"):
        if f == board:
            continue
        if "/seo-board" in f.read_text(encoding="utf-8", errors="replace"):
            problems.append("前台页链接到看板：" + f.as_posix())
    if problems:
        print("\n❌ 内部看板隔离被破 %d 处：" % len(problems))
        for p in problems[:8]:
            print("   · " + p)
        ok = False
    else:
        print("✅ 内部看板：noindex 在位，且无任何前台页链接到它")

print("\n结论：%s" % ("闸门通过" if ok else "有项需修，勿部署"))
sys.exit(0 if ok else 1)
