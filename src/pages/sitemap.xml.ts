/**
 * sitemap.xml — 动态多语言 sitemap（SSR 端点）
 *
 * 自动为每个页面生成 11 种语言的 hreflang 条目。
 * 内容来源：静态路径 + Supabase 数据库（posts/products/pages/videos）。
 */
export const prerender = false;

import type { APIRoute } from "astro";
import { supabase } from "../lib/supabase";
import { interactiveGuides, guidePath } from "../lib/interactiveGuides";
import { ACTIVE_LANGS, loc, type Lang } from "../lib/i18n";
import { fetchAllTagPosts, groupPostsByTag } from "../lib/tagPosts";
import {
    thinCategoryIds,
    type CategoryNode,
    type CategoryProductRow,
} from "../lib/categoryPath";
import { fetchAllVideos, groupVideosByTag } from "../lib/videoTags";
import {
    CATEGORY_MAP,
    fetchAllProjects,
    groupProjectsByCategory,
} from "../lib/projectGallery";
import { FACTORY_PHOTOS } from "../lib/factoryPhotos";

export const GET: APIRoute = async ({ site }) => {
    const SITE = site?.toString().replace(/\/$/, "") || "https://www.meiyualuminum.com";

    // 图片条目要转义：图注里有 & 或尖括号就会把整个 sitemap 弄成非法 XML，
    // 那是一整站失收，不是少收几张图。
    const xmlEsc = (s: string) =>
        s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    // 辅助：拼一条 <url>。lastmod 不传则整个省略。
    // 给静态页统一填「今天」会让 lastmod 每次请求都在变，Google 一旦判定它不可信
    // 就会整体忽略这个字段（连真正可信的内容页也一起废掉），所以宁可不写。
    // images 非空 → 按 Google 的 sitemap image 扩展内嵌 <image:image>，
    // 这是把「工厂实拍确实存在」交给图片检索与抓取器的主通道（图注与页面文字一致）。
    function urlEntry(
        basePath: string,
        lastmod?: string | null,
        images: Array<{ loc: string; title: string; caption: string }> = [],
    ): string {
        let altBlock = "";
        if (ACTIVE_LANGS.length > 1) {
            const hrefs = (ACTIVE_LANGS as readonly Lang[]).map(lang => {
                const href = loc(lang, basePath);
                return `    <xhtml:link rel="alternate" hreflang="${lang}" href="${SITE}${href}" />`;
            });
            // x-default 指向英语（根路径）
            hrefs.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${basePath}" />`);
            altBlock = "\n" + hrefs.join("\n");
        }
        const modBlock = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
        const imgBlock = images.length
            ? "\n" + images
                .map(
                    (im) => `    <image:image>
      <image:loc>${im.loc}</image:loc>
      <image:title>${xmlEsc(im.title)}</image:title>
      <image:caption>${xmlEsc(im.caption)}</image:caption>
    </image:image>`,
                )
                .join("\n")
            : "";
        return `  <url>
    <loc>${SITE}${basePath}</loc>${modBlock}${altBlock}${imgBlock}
  </url>`;
    }

    // 按路径去重：staticPaths 和 pages 表都含 /contact/，之前会原样输出两条。
    const seen = new Map<string, string>();
    function addEntry(
        basePath: string,
        lastmod?: string | null,
        images?: Array<{ loc: string; title: string; caption: string }>,
    ) {
        if (!seen.has(basePath)) seen.set(basePath, urlEntry(basePath, lastmod, images));
    }

    // 静态路径（始终存在）
    const staticPaths = [
        "/",
        "/blog/",
        "/products/",
        "/videos/",
        "/categories/",
        "/tags/",
        "/video-tags/",
        "/contact/",
        // /about/ 与 /contact/ 必须写在这里：两者都有各自的页面组件
        // （about.astro 是 SSR，contact.astro 是预渲染），Astro 的字面路由优先于
        // [page].astro 这个单段通配路由，所以 pages 表里的同名记录从来不渲染。
        // 但它们以前正是靠那两行 DB 记录才被收进 sitemap 的——行已删，不收进来就直接漏页。
        "/about/",
        // /thank-you/ 故意不收：询盘成功页，无内容价值；页面已标 robots 禁止编录，
        // 再列进清单就是自相矛盾。
        "/installation-guides/",
        "/interactive-guides/",
        "/procurement-guide/",
        "/manufacturing/",
        "/certifications/",
        "/careers/",
        "/tools/",
        "/tools/ceiling-take-off/",
        "/tools/aluminum-weight/",
        "/tools/perforation-open-area/",
        "/surface-treatment-comparison/",
        // /after-sales/ 要收：它是买家会主动搜的页面（aluminum ceiling warranty / after sales），
        // 与下面那两个没人搜的政策页不同类。
        "/after-sales/",
        // /inspiration/ 要收：这页是给人逛的，也是「aluminium ceiling design ideas」
        // 那一类搜索词唯一真正对得上的着陆页。
        "/inspiration/",
        // 赣州方特深度案例页：字面路由，盖在 project-gallery/[category].astro 动态段
        // 之上（CATEGORY_MAP 里没有这个 slug，不会撞车）；画廊主页精选横幅链向它。
        "/project-gallery/ganzhou-fantawild/",
        // /privacy-policy/ 与 /terms-of-use/ 故意不收：它们要能被抓到（页脚全页都有链），
        // 但没人会搜索一个厂商的隐私条款，列进清单只是把抓取配额花在无竞争价值的页面上。
    ];

    for (const p of staticPaths) {
        addEntry(p);
    }

    // /factory/ 单独走：它除了自身条目还要带 image 扩展（loc 用 1600 大图，缩略档
    // 不进清单，避免同一内容两个 URL 争一个图位），title/caption 与页面上完全
    // 一致——图片扩展最忌两套说法。不要把它同时放进 staticPaths：addEntry 先到先得，
    // 循环里那条无图的会把带图的那条顶掉。
    addEntry("/factory/", null, FACTORY_PHOTOS.map((p) => ({
        loc: p.src,
        title: p.alt,
        caption: p.caption,
    })));

    // 3D 装配指南：public/interactive-guides/<slug>/ 下的独立应用，不走 Astro 路由，
    // 只能从注册表显式登记。地址不带 #step —— 深链是站内跳转用的，不是给抓取器的。
    for (const g of interactiveGuides) {
        addEntry(guidePath(g.slug));
    }

    // 数据库查询：所有已发布的英语内容
    // 各表日期列不一致：posts/products 有 created_at；videos 用 pub_date；pages 无日期列。
    // supabase-js 出错不抛异常只返回 error，故逐表独立查询并记日志，避免单表问题拖垮整个 sitemap。
    async function collect(table: string, pathPrefix: string, dateCol: string | null) {
        try {
            const cols = dateCol ? `slug, ${dateCol}` : "slug";
            const res = await supabase
                .from(table)
                .select(cols)
                .eq("lang", "en")
                .eq("status", "published");
            if (res.error) {
                console.error(`[sitemap] ${table} query error:`, res.error.message);
                return;
            }
            const rows = (res.data ?? []) as unknown as Array<Record<string, string | null>>;
            for (const row of rows) {
                const raw = dateCol ? row[dateCol] : null;
                addEntry(`${pathPrefix}${row.slug}/`, raw ? raw.split("T")[0] : null);
            }
        } catch (e) {
            console.error(`[sitemap] ${table} query failed:`, e);
        }
    }

    await collect("posts", "/blog/", "created_at");
    await collect("products", "/products/", "created_at");
    await collect("pages", "/", null);
    await collect("videos", "/videos/", "pub_date");

    // 分类页：/categories/<slug>/ 全部 200 且是关键词价值最高的着陆页，
    // 之前一条都没进 sitemap。注意 categories 表没有 status / lang 列，不能套 collect()。
    // 但薄分类不收：子树里只剩一个产品的那几页自己标了 noindex，再列进清单就是
    // 一边递清单一边叫 Google 别收（与 /thank-you/ 同一做法）。判定与
    // categories/[slug].astro 共用 lib/categoryPath 一份：往这一类分类里补上第二个产品，
    // 它下一请求就自动回到清单里，不需要改代码。
    try {
        const [catRes, prodRes] = await Promise.all([
            supabase.from("categories").select("id, name, slug, parent_id"),
            supabase
                .from("products")
                .select("slug, category_ids")
                .eq("lang", "en")
                .eq("status", "published"),
        ]);
        if (catRes.error || prodRes.error) {
            console.error(
                "[sitemap] categories query error:",
                catRes.error?.message ?? prodRes.error?.message,
            );
        } else {
            const cats = (catRes.data ?? []) as CategoryNode[];
            const prods = (prodRes.data ?? []) as CategoryProductRow[];
            const thin = thinCategoryIds(cats, prods);
            for (const row of cats) {
                if (!thin.has(row.id)) addEntry(`/categories/${row.slug}/`);
            }
        }
    } catch (e) {
        console.error("[sitemap] categories query failed:", e);
    }

    // 归档页：博客标签 / 视频标签 / 项目画廊分类。
    // 这里刻意复用各路由自己的取数与分组函数，而不是自己再拼一遍 slug 规则：
    // 两套规则一旦漂移，sitemap 就会输出一堆 404，比漏收严重得多。
    // 标签值带空格与 &（如 "Quality & Certifications"、"How It's Made"），必须
    // encodeURIComponent：既避开 URL 非法字符，也顺带不会在 XML 里落下裸 &。
    try {
        for (const tag of groupPostsByTag(await fetchAllTagPosts()).keys()) {
            addEntry(`/tags/${encodeURIComponent(tag)}/`);
        }
    } catch (e) {
        console.error("[sitemap] tags query failed:", e);
    }

    try {
        for (const tag of groupVideosByTag(await fetchAllVideos()).keys()) {
            addEntry(`/video-tags/${encodeURIComponent(tag)}/`);
        }
    } catch (e) {
        console.error("[sitemap] video tags query failed:", e);
    }

    try {
        // 与 [category].astro 的 getStaticPaths 同口径：只收 CATEGORY_MAP 内的分类
        for (const category of groupProjectsByCategory(await fetchAllProjects()).keys()) {
            if (CATEGORY_MAP[category]) {
                addEntry(`/project-gallery/${encodeURIComponent(category)}/`);
            }
        }
    } catch (e) {
        console.error("[sitemap] project gallery query failed:", e);
    }

    // 分页页 /…/page/N/ 故意不收：它们只是同一份列表的第 2~N 页，
    // 收进去等于叫 Google 去爬 N 遍近似重复内容。只放第 1 页，分页靠页内链接自然发现。

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[...seen.values()].join("\n")}
</urlset>`;

    return new Response(xml, {
        headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
        },
    });
};
