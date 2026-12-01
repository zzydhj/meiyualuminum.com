/**
 * productVideos.ts — 产品页 → 实拍视频 的映射表（2026-12-01）
 *
 * 为什么是代码里的一张表，而不是数据库字段：`videos` 表没有产品外键，它的
 * `tags` 是给 /video-tags/ 分类页用的受控词表（Factory Tour / Product Showcase
 * / …），把产品 slug 塞进 tags 会凭空造出一批 /video-tags/aluminum-strip-ceiling/
 * 这类页面，把分类导航搞脏。所以这里只放「哪条视频真的拍了这个产品」，
 * 与 videoCovers.ts / interactiveGuides.ts 同一套注册表惯例。
 *
 * 三条约束：
 * 1) 键必须是 `products` 表里真实存在的英文 slug；值必须是 `videos` 表里真实
 *    存在的 slug。组件按交集渲染，表里写了但库里查不到的条目会自动不出现，
 *    所以这里不会造出空卡片或死链。
 * 2) 只登记「画面里就是这个产品」的视频。认不准的一律不上产品页，
 *    宁可让它只出现在 /videos/ 列表里。
 * 3) 顺序 = 买家该先看到哪条。
 *
 * 本表由 .tmp-work/vid-naming.py 的命名表逐条核对画面后人工确认，勿凭文件名改。
 */

export const PRODUCT_VIDEOS: Record<string, string[]> = {
    "aluminum-wall-panels": [
        "special-shaped-aluminum-panel-two-colors",
        "special-shaped-aluminum-panel-pressed-hole",
    ],
    "double-curved-aluminum-panel": [
        "double-curved-aluminum-panel-full-size",
        "double-curved-aluminum-panel-shop-batch",
    ],
    "aluminum-strip-ceiling": [
        "aluminum-strip-ceiling-c-shape-colors",
        "perforated-aluminum-strip-ceiling-hook-on",
    ],
    "interior-fluted-wall-panel": [
        "fluted-aluminum-panel-profiles-and-film",
        "fluted-aluminum-panel-outdoor-custom",
    ],
    "exterior-fluted-facade-panel": [
        "fluted-aluminum-panel-profiles-and-film",
        "fluted-aluminum-panel-outdoor-custom",
    ],
    "flat-aluminum-veneer-panel": [
        "marble-pattern-aluminum-veneer-wall",
        "aluminum-veneer-panel-custom-holes-and-hangers",
    ],
    "perforated-aluminum-panel": [
        "aluminum-veneer-panel-custom-holes-and-hangers",
        "perforated-aluminum-panel-hole-patterns",
    ],
    "curved-aluminum-veneer-panel": ["curved-aluminum-veneer-two-shades"],
    "clip-in-aluminum-ceiling": ["clip-in-aluminum-ceiling-tile-colors"],
    "powder-coated-u-baffle-ceiling": ["u-shaped-aluminum-baffle-ceiling-samples"],
    "wood-grain-u-baffle-ceiling": ["u-shaped-aluminum-baffle-ceiling-samples"],
    "standard-honeycomb-facade-panel": ["aluminum-honeycomb-panel-light-weight-sizes"],
    "aluminum-honeycomb-ceiling": ["aluminum-honeycomb-panel-light-weight-sizes"],
};

/** 取某产品页要展示的视频 slug；没有登记就返回空数组（该区块整块不渲染）。 */
export function videoSlugsFor(productSlug: string | null | undefined): string[] {
    if (!productSlug) return [];
    return PRODUCT_VIDEOS[productSlug] ?? [];
}
