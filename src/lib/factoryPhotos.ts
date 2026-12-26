/**
 * factoryPhotos.ts — 工厂实拍（/factory/）的唯一数据源，46 张真实照片 × 2 档尺寸。
 *
 * ★ 本文件由 .tmp-work/factory_encode.py（源表：工序 / 语义名 / alt / 图注）与
 *   .tmp-work/factory-upload-result.json（R2 实际 URL）生成。要改图注 / alt / 语义名，
 *   改 factory_encode.py 再重跑本脚本——直接改本文件会在下次生成时被覆盖。
 *   要加图：先按同一套语义命名传 R2 的 factory/<工序>/，再往下加一条。
 *
 * 三条纪律：
 *   1. 这些是**真实照片**，不是 renders/ 里的 AI 图。R2 按来源分命名空间就是为了
 *      让业主一眼分得清哪些该换：factory/ 与 products/ 同源（实拍），renders/ 不是。
 *   2. 图注只写画面里真看得见的东西 + 附录 A 授权过的能力，不编数字、不写城市名
 *      （docs/stale-figure-gate.py 管表里的正文，管不到这里，所以这张表自己守）。
 *   3. 设备上的第三方铭牌（折弯机 / 开槽机 / 切割机品牌）不进 alt 也不进图注。
 */

export type FactoryProcessId =
    | "exterior"
    | "slitter"
    | "laser-cutting"
    | "grooving"
    | "press-brake"
    | "welding"
    | "grinding"
    | "coating"
    | "assembly"
    | "fabrication"
    | "packing"
    | "warehouse"
    | "laboratory";

export interface FactoryProcess {
    id: FactoryProcessId;
    label: string;
    blurb: string;
}

export interface FactoryPhoto {
    process: FactoryProcessId;
    /** 1600 宽档，用于内嵌大图与详情页主图。 */
    src: string;
    /** 800 宽档，网格默认加载它，大图 URL 直接换 src。 */
    thumb: string;
    alt: string;
    caption: string;
    /** src（1600 档）的固有尺寸，写进 img 防布局位移。 */
    w: number;
    h: number;
}

/** 顺序 = 真实工序流向（一卷料怎么变成一柜货），不是字母序。 */
export const FACTORY_PROCESSES: FactoryProcess[] = [
    { id: "exterior", label: "The plant", blurb: "Forming, perforation, coating and packing all run on this one site." },
    { id: "slitter", label: "Coil slitting", blurb: "Master coils from certified mills are slit to the widths a job needs." },
    { id: "laser-cutting", label: "Laser cutting", blurb: "Sheet and cut-outs come off the same drawing the panel is formed from." },
    { id: "grooving", label: "Grooving", blurb: "The fold line is cut before bending so the arris stays crisp." },
    { id: "press-brake", label: "CNC press braking", blurb: "Panel edges, cassettes and folded sections are formed here." },
    { id: "welding", label: "Laser welding", blurb: "Seams, studs and stiffeners are welded before finishing." },
    { id: "grinding", label: "Weld grinding", blurb: "The weld ridge is ground out so the coated surface reads as one plane." },
    { id: "coating", label: "Coating line", blurb: "Panels are hung, sprayed and cured without being handled twice between coats." },
    { id: "assembly", label: "Assembly and inspection", blurb: "Geometry is checked against the drawing set, not just colour." },
    { id: "fabrication", label: "Workshop staging", blurb: "Work moves between stations on trolleys, kept identified per order." },
    { id: "packing", label: "Export packing", blurb: "Panels are wrapped, corner-protected and stacked for a container." },
    { id: "warehouse", label: "Finished-goods store", blurb: "Packed stock held on site until the container is loaded." },
    { id: "laboratory", label: "In-house testing", blurb: "Coating adhesion, salt-spray and sag resistance are checked here." },
];

export const FACTORY_PHOTOS: FactoryPhoto[] = [
    { process: "exterior", src: "https://file.meiyualuminum.com/factory/exterior/aluminium-panel-plant-buildings-loading-yard-1600-ce7e6f.webp", thumb: "https://file.meiyualuminum.com/factory/exterior/aluminium-panel-plant-buildings-loading-yard-800-257523.webp", w: 1600, h: 900,
      alt: "MEIYU aluminium ceiling and facade plant exterior with loading yard",
      caption: "The plant where forming, perforation, coating and packing all take place — one site, not a trading office." },
    { process: "slitter", src: "https://file.meiyualuminum.com/factory/slitter/aluminium-coil-slitting-line-master-coils-1600-20d08f.webp", thumb: "https://file.meiyualuminum.com/factory/slitter/aluminium-coil-slitting-line-master-coils-800-7feae9.webp", w: 1600, h: 900,
      alt: "Master aluminium coils ready on the slitting line",
      caption: "Coil slitting: master coils from certified mills are slit to the widths a job actually needs." },
    { process: "slitter", src: "https://file.meiyualuminum.com/factory/slitter/aluminium-strip-slitting-rewinding-1600-cb8db3.webp", thumb: "https://file.meiyualuminum.com/factory/slitter/aluminium-strip-slitting-rewinding-800-cb9f3e.webp", w: 1600, h: 900,
      alt: "Slitted aluminium strip being rewound into narrow coils",
      caption: "Slit strip rewound into working coils for strip ceiling, baffle and panel lines." },
    { process: "slitter", src: "https://file.meiyualuminum.com/factory/slitter/coil-slitting-line-rollers-1600-b4cc00.webp", thumb: "https://file.meiyualuminum.com/factory/slitter/coil-slitting-line-rollers-800-3a526d.webp", w: 1600, h: 900,
      alt: "Roller section of the aluminium coil slitting line",
      caption: "The slitting line runs the same coil stock that later becomes tiles, strips and panels." },
    { process: "slitter", src: "https://file.meiyualuminum.com/factory/slitter/slitting-line-control-cabinet-1600-02f0e0.webp", thumb: "https://file.meiyualuminum.com/factory/slitter/slitting-line-control-cabinet-800-0a5528.webp", w: 1600, h: 900,
      alt: "Control panel of the coil slitting line",
      caption: "Web-guiding controllers sit on the line, so a slit strip keeps its edge position into the next station." },
    { process: "slitter", src: "https://file.meiyualuminum.com/factory/slitter/aluminium-strip-slitting-machine-detail-1600-2b6f89.webp", thumb: "https://file.meiyualuminum.com/factory/slitter/aluminium-strip-slitting-machine-detail-800-047914.webp", w: 1600, h: 900,
      alt: "Slitting blades and guide on the aluminium coil line",
      caption: "Slitting is the first stage of in-house coil-to-panel control." },
    { process: "slitter", src: "https://file.meiyualuminum.com/factory/slitter/slit-coil-loading-plant-1600-8d984f.webp", thumb: "https://file.meiyualuminum.com/factory/slitter/slit-coil-loading-plant-800-f375af.webp", w: 1600, h: 900,
      alt: "Operator loading a slit aluminium coil onto the line",
      caption: "Coil changes are done in-house, which is why a colour or alloy change does not stop the hall." },
    { process: "laser-cutting", src: "https://file.meiyualuminum.com/factory/laser-cutting/fibre-laser-cutting-machine-sheet-aluminium-1600-b8b5a6.webp", thumb: "https://file.meiyualuminum.com/factory/laser-cutting/fibre-laser-cutting-machine-sheet-aluminium-800-571154.webp", w: 1600, h: 900,
      alt: "Fibre laser cutting machine set up for aluminium sheet",
      caption: "Sheet is cut on the laser line, so hole patterns and cut-outs come from the same drawing the panel is formed from." },
    { process: "laser-cutting", src: "https://file.meiyualuminum.com/factory/laser-cutting/laser-cutting-table-aluminium-panels-1600-9a3855.webp", thumb: "https://file.meiyualuminum.com/factory/laser-cutting/laser-cutting-table-aluminium-panels-800-5668e9.webp", w: 1600, h: 900,
      alt: "Laser cutting table with cut aluminium panel blanks",
      caption: "Cut blanks leave the table ready for folding, perforation or welding." },
    { process: "laser-cutting", src: "https://file.meiyualuminum.com/factory/laser-cutting/laser-cutting-hall-wide-view-1600-8ef253.webp", thumb: "https://file.meiyualuminum.com/factory/laser-cutting/laser-cutting-hall-wide-view-800-96bc4c.webp", w: 1600, h: 900,
      alt: "Wide view of the laser cutting and fabrication hall",
      caption: "One hall holds the cutting, forming and welding stations a facade job passes through." },
    { process: "laser-cutting", src: "https://file.meiyualuminum.com/factory/laser-cutting/fabrication-hall-panel-staging-1600-9e1540.webp", thumb: "https://file.meiyualuminum.com/factory/laser-cutting/fabrication-hall-panel-staging-800-847fa4.webp", w: 1600, h: 900,
      alt: "Panel staging and work tables in the fabrication hall",
      caption: "Work tables and staging are laid out by process order, not by machine type." },
    { process: "grooving", src: "https://file.meiyualuminum.com/factory/grooving/panel-grooving-machine-aluminium-sheet-1600-185d34.webp", thumb: "https://file.meiyualuminum.com/factory/grooving/panel-grooving-machine-aluminium-sheet-800-f95136.webp", w: 1600, h: 900,
      alt: "Grooving machine set up for aluminium panel sheet",
      caption: "Grooving cuts the fold line before bending, so a large panel comes out with a crisp arris instead of a rounded one." },
    { process: "grooving", src: "https://file.meiyualuminum.com/factory/grooving/grooving-operators-aluminium-panel-1600-60303f.webp", thumb: "https://file.meiyualuminum.com/factory/grooving/grooving-operators-aluminium-panel-800-920289.webp", w: 1600, h: 900,
      alt: "Operators feeding aluminium sheet into the grooving machine",
      caption: "Grooving is its own machine and its own pass — the fold line is cut while the sheet is still flat." },
    { process: "press-brake", src: "https://file.meiyualuminum.com/factory/press-brake/cnc-press-brake-line-aluminium-panels-1600-b6ad5b.webp", thumb: "https://file.meiyualuminum.com/factory/press-brake/cnc-press-brake-line-aluminium-panels-800-46991e.webp", w: 1600, h: 900,
      alt: "CNC press brakes with aluminium panels waiting to be folded",
      caption: "CNC press braking forms panel edges, cassettes and folded sections to the setting-out drawing." },
    { process: "press-brake", src: "https://file.meiyualuminum.com/factory/press-brake/press-brake-folded-aluminium-panels-1600-0741e7.webp", thumb: "https://file.meiyualuminum.com/factory/press-brake/press-brake-folded-aluminium-panels-800-ef5da6.webp", w: 1600, h: 900,
      alt: "Folded aluminium panel blanks on a press brake table",
      caption: "Return flanges and stiffener folds are made here, then checked against the drawing." },
    { process: "press-brake", src: "https://file.meiyualuminum.com/factory/press-brake/folded-aluminium-panel-edge-detail-1600-48efd9.webp", thumb: "https://file.meiyualuminum.com/factory/press-brake/folded-aluminium-panel-edge-detail-800-865e87.webp", w: 1600, h: 900,
      alt: "Close view of folded edges on formed aluminium facade panels",
      caption: "Edge geometry is what a facade panel is judged on at site — it is set on the brake, not on site." },
    { process: "welding", src: "https://file.meiyualuminum.com/factory/welding/laser-welded-aluminium-formed-assembly-1600-08ec5f.webp", thumb: "https://file.meiyualuminum.com/factory/welding/laser-welded-aluminium-formed-assembly-800-36108f.webp", w: 1600, h: 900,
      alt: "Laser-welded aluminium formed assemblies on the welding bench",
      caption: "Handheld laser welding joins seams, studs and stiffeners with far less heat input than conventional TIG." },
    { process: "welding", src: "https://file.meiyualuminum.com/factory/welding/handheld-laser-welding-aluminium-panel-1600-69ac36.webp", thumb: "https://file.meiyualuminum.com/factory/welding/handheld-laser-welding-aluminium-panel-800-8b6959.webp", w: 1600, h: 900,
      alt: "Operator handheld laser welding an aluminium panel assembly",
      caption: "Welding is done in-house so an assembly arrives at coating already square." },
    { process: "welding", src: "https://file.meiyualuminum.com/factory/welding/aluminium-weld-seam-fabrication-1600-79a99e.webp", thumb: "https://file.meiyualuminum.com/factory/welding/aluminium-weld-seam-fabrication-800-b64d84.webp", w: 1600, h: 900,
      alt: "Weld seam being made on an aluminium fabrication",
      caption: "Where a detail needs a welded joint, the weld is ground before it is ever coated." },
    { process: "welding", src: "https://file.meiyualuminum.com/factory/welding/welding-hall-aluminium-ceiling-work-1600-88857b.webp", thumb: "https://file.meiyualuminum.com/factory/welding/welding-hall-aluminium-ceiling-work-800-355e9d.webp", w: 1600, h: 900,
      alt: "Welding hall with aluminium ceiling work on benches",
      caption: "The same hall carries ceiling grids, brackets and facade cassettes through to finishing." },
    { process: "grinding", src: "https://file.meiyualuminum.com/factory/grinding/weld-grinding-bench-aluminium-1600-1687c8.webp", thumb: "https://file.meiyualuminum.com/factory/grinding/weld-grinding-bench-aluminium-800-bfc2c9.webp", w: 1600, h: 900,
      alt: "Weld grinding bench with aluminium work pieces",
      caption: "Grinding removes the weld ridge so the finished surface reads as one plane." },
    { process: "grinding", src: "https://file.meiyualuminum.com/factory/grinding/aluminium-panel-grinding-finishing-1600-4e2af8.webp", thumb: "https://file.meiyualuminum.com/factory/grinding/aluminium-panel-grinding-finishing-800-c6e562.webp", w: 1600, h: 900,
      alt: "Operator grinding an aluminium panel before coating",
      caption: "Pre-coating finishing is the stage most factories skip; here it is a separate station." },
    { process: "grinding", src: "https://file.meiyualuminum.com/factory/grinding/curved-aluminium-form-grinding-1600-cdfbd8.webp", thumb: "https://file.meiyualuminum.com/factory/grinding/curved-aluminium-form-grinding-800-b23d26.webp", w: 1600, h: 900,
      alt: "Curved aluminium forms being ground and checked",
      caption: "Curved and tapered work is ground to the setting-out drawing, not to eye." },
    { process: "coating", src: "https://file.meiyualuminum.com/factory/coating/coating-line-hung-aluminium-panels-1600-b5c216.webp", thumb: "https://file.meiyualuminum.com/factory/coating/coating-line-hung-aluminium-panels-800-59b666.webp", w: 1600, h: 900,
      alt: "Aluminium panels hung on the coating line",
      caption: "Panels are hung, sprayed and cured in the same hall, so nothing is handled twice between coats." },
    { process: "coating", src: "https://file.meiyualuminum.com/factory/coating/spray-booth-aluminium-panel-coating-1600-524fd1.webp", thumb: "https://file.meiyualuminum.com/factory/coating/spray-booth-aluminium-panel-coating-800-945a38.webp", w: 1600, h: 900,
      alt: "Spray booth with aluminium panels on the coating line",
      caption: "Coating is applied to the fabricated panel — after forming, welding and grinding." },
    { process: "coating", src: "https://file.meiyualuminum.com/factory/coating/coating-line-recovery-equipment-1600-c7b40e.webp", thumb: "https://file.meiyualuminum.com/factory/coating/coating-line-recovery-equipment-800-71665c.webp", w: 1600, h: 900,
      alt: "Coating line recovery and curing equipment",
      caption: "The line runs both powder and liquid PVDF systems, with the coating chosen per project." },
    { process: "coating", src: "https://file.meiyualuminum.com/factory/coating/coated-aluminium-profiles-hung-1600-f1ed8e.webp", thumb: "https://file.meiyualuminum.com/factory/coating/coated-aluminium-profiles-hung-800-ce5407.webp", w: 1600, h: 900,
      alt: "Extruded aluminium profiles hung for coating",
      caption: "Profiles, baffles and tubes go through the same booth as flat panel." },
    { process: "coating", src: "https://file.meiyualuminum.com/factory/coating/curved-aluminium-panel-spray-coating-1600-3b62c0.webp", thumb: "https://file.meiyualuminum.com/factory/coating/curved-aluminium-panel-spray-coating-800-c7c785.webp", w: 1600, h: 900,
      alt: "Large curved aluminium panel being coated on the line",
      caption: "Curved panels hang on the line and go through the booth already formed, so the coating follows the arc instead of being sprayed onto flat sheet." },
    { process: "coating", src: "https://file.meiyualuminum.com/factory/coating/curved-aluminium-panels-before-coating-1600-206dca.webp", thumb: "https://file.meiyualuminum.com/factory/coating/curved-aluminium-panels-before-coating-800-3b54ee.webp", w: 1600, h: 900,
      alt: "Curved aluminium panels hung before coating",
      caption: "Bare formed panels waiting on the line — the metal is aluminium throughout, no steel substrate." },
    { process: "coating", src: "https://file.meiyualuminum.com/factory/coating/white-coated-formed-panels-hung-1600-28d0ef.webp", thumb: "https://file.meiyualuminum.com/factory/coating/white-coated-formed-panels-hung-800-f80d80.webp", w: 1600, h: 900,
      alt: "White coated formed panels hanging after curing",
      caption: "Colour and gloss are checked against the approved sample before a batch leaves the booth." },
    { process: "assembly", src: "https://file.meiyualuminum.com/factory/assembly/curved-aluminium-panel-inspection-1600-9deb06.webp", thumb: "https://file.meiyualuminum.com/factory/assembly/curved-aluminium-panel-inspection-800-b3d8ce.webp", w: 1600, h: 900,
      alt: "Curved aluminium facade panels being inspected in the assembly hall",
      caption: "Formed curved panels are checked flat and in profile before packing — the geometry, not just the colour." },
    { process: "assembly", src: "https://file.meiyualuminum.com/factory/assembly/curved-aluminium-panel-rows-1600-6fa0ac.webp", thumb: "https://file.meiyualuminum.com/factory/assembly/curved-aluminium-panel-rows-800-c00dec.webp", w: 1600, h: 900,
      alt: "Rows of curved aluminium facade panels in the assembly hall",
      caption: "Curved panels are produced in batches and kept in rows, so a curved facade arrives with the sequence intact." },
    { process: "assembly", src: "https://file.meiyualuminum.com/factory/assembly/assembly-hall-panel-stacks-1600-8b093b.webp", thumb: "https://file.meiyualuminum.com/factory/assembly/assembly-hall-panel-stacks-800-e68a72.webp", w: 1600, h: 900,
      alt: "Stacked finished aluminium panels in the assembly hall",
      caption: "Panels are stacked and protected between coating and packing." },
    { process: "assembly", src: "https://file.meiyualuminum.com/factory/assembly/assembly-hall-hydraulic-press-1600-7a06fe.webp", thumb: "https://file.meiyualuminum.com/factory/assembly/assembly-hall-hydraulic-press-800-3d90f5.webp", w: 1600, h: 900,
      alt: "Hydraulic press in the assembly hall",
      caption: "Forming stations sit inside the same hall as assembly, so a correction is hours not weeks." },
    { process: "assembly", src: "https://file.meiyualuminum.com/factory/assembly/final-assembly-curved-panel-line-1600-2c6bf6.webp", thumb: "https://file.meiyualuminum.com/factory/assembly/final-assembly-curved-panel-line-800-342fe6.webp", w: 1600, h: 900,
      alt: "Final assembly line for curved aluminium panels",
      caption: "Final assembly before packing: subframes, edges and panel sequence checked together." },
    { process: "assembly", src: "https://file.meiyualuminum.com/factory/assembly/final-assembly-panel-verification-1600-29cde6.webp", thumb: "https://file.meiyualuminum.com/factory/assembly/final-assembly-panel-verification-800-1fa0d0.webp", w: 1600, h: 900,
      alt: "Finished aluminium panels being verified before packing",
      caption: "Every panel is verified against the drawing set it was made from." },
    { process: "assembly", src: "https://file.meiyualuminum.com/factory/assembly/finished-aluminium-panel-stacks-1600-db1078.webp", thumb: "https://file.meiyualuminum.com/factory/assembly/finished-aluminium-panel-stacks-800-dbb5ff.webp", w: 1600, h: 900,
      alt: "Finished aluminium panels stacked in the assembly hall",
      caption: "Finished stock for one order kept together until the container is loaded." },
    { process: "assembly", src: "https://file.meiyualuminum.com/factory/assembly/cassette-panel-final-assembly-1600-bb43bf.webp", thumb: "https://file.meiyualuminum.com/factory/assembly/cassette-panel-final-assembly-800-c7128c.webp", w: 1600, h: 900,
      alt: "Cassette format aluminium panels in final assembly",
      caption: "Cassette and clip-in formats are assembled and square-checked before they are wrapped." },
    { process: "fabrication", src: "https://file.meiyualuminum.com/factory/fabrication/fabrication-workshop-profile-racks-1600-7f5715.webp", thumb: "https://file.meiyualuminum.com/factory/fabrication/fabrication-workshop-profile-racks-800-98ee55.webp", w: 1600, h: 900,
      alt: "Fabrication workshop with racks of aluminium profiles and panels",
      caption: "The fabrication hall between forming and finishing." },
    { process: "fabrication", src: "https://file.meiyualuminum.com/factory/fabrication/aluminium-panel-and-profile-staging-1600-1b694d.webp", thumb: "https://file.meiyualuminum.com/factory/fabrication/aluminium-panel-and-profile-staging-800-1e07af.webp", w: 1600, h: 900,
      alt: "Aluminium panels and profiles staged on trolleys in the workshop",
      caption: "Work moves on trolleys between stations, and each order stays identified as it goes." },
    { process: "packing", src: "https://file.meiyualuminum.com/factory/packing/export-packing-wrapped-panel-pallet-1600-dddaa3.webp", thumb: "https://file.meiyualuminum.com/factory/packing/export-packing-wrapped-panel-pallet-800-801e49.webp", w: 1600, h: 900,
      alt: "Aluminium panels wrapped and corner-protected on an export pallet",
      caption: "Export packing: panels wrapped, corner-protected and banded, sized for a container rather than a truck." },
    { process: "packing", src: "https://file.meiyualuminum.com/factory/packing/boxed-aluminium-ceiling-panels-stacked-1600-7b37de.webp", thumb: "https://file.meiyualuminum.com/factory/packing/boxed-aluminium-ceiling-panels-stacked-800-6a38e2.webp", w: 1600, h: 900,
      alt: "Boxed aluminium ceiling panels stacked ready for shipment",
      caption: "Ceiling tiles are boxed by room or zone so a site crew opens what it needs first." },
    { process: "packing", src: "https://file.meiyualuminum.com/factory/packing/packing-line-profile-bundles-1600-5d5354.webp", thumb: "https://file.meiyualuminum.com/factory/packing/packing-line-profile-bundles-800-d21720.webp", w: 1600, h: 900,
      alt: "Bundled aluminium profiles on the packing line",
      caption: "Profiles and tubes are bundled with spacers so coating is not scratched in transit." },
    { process: "warehouse", src: "https://file.meiyualuminum.com/factory/warehouse/finished-goods-store-palletised-panels-1600-bc4520.webp", thumb: "https://file.meiyualuminum.com/factory/warehouse/finished-goods-store-palletised-panels-800-e29304.webp", w: 1600, h: 1200,
      alt: "Palletised finished aluminium ceiling panels waiting for container loading",
      caption: "Finished-goods store: packed panels and tiles staged by order before the container is booked." },
    { process: "warehouse", src: "https://file.meiyualuminum.com/factory/warehouse/aluminium-profile-stock-racks-1600-bcb086.webp", thumb: "https://file.meiyualuminum.com/factory/warehouse/aluminium-profile-stock-racks-800-c02561.webp", w: 1600, h: 1200,
      alt: "Racks of extruded aluminium ceiling profiles and tube stock in the warehouse",
      caption: "Extruded profile and tube stock kept racked, so a repeat order starts from material on hand." },
    { process: "laboratory", src: "https://file.meiyualuminum.com/factory/laboratory/in-house-quality-testing-building-1600-0ffa5e.webp", thumb: "https://file.meiyualuminum.com/factory/laboratory/in-house-quality-testing-building-800-1895a2.webp", w: 1600, h: 900,
      alt: "MEIYU in-house testing building on the plant site",
      caption: "Our own testing building on site. Coating adhesion, salt-spray and sag resistance are checked here." },
];

/** 按工序取图（Manufacturing 内嵌与 About 照片带都走这个，不各自 filter 一遍）。 */
export function factoryPhotosOf(id: FactoryProcessId): FactoryPhoto[] {
    return FACTORY_PHOTOS.filter((p) => p.process === id);
}
