-- posts 表厂房面积口径：30,000–50,000 m² → 30,000 m² 单值
-- ✅ 已于 2026-12-26 由业主在 Supabase Dashboard 执行完毕，三行均已逐行回读确认
--    （区间 0 / 单值 1 / 无 U+FFFD 编码损伤），docs/stale-figure-gate.py 里
--    对应的三条「待业主 SQL」ALLOW 例外已删除。本文件保留作为变更凭证，
--    不要重复执行（replace() 已不匹配，重跑是 0 行，不会写坏数据）。
-- （anon key 对 posts 无 UPDATE 权限：PATCH 返回 204 但什么都不改，所以请在
--   Supabase Dashboard 的 SQL Editor 里执行本文件）
-- 生成时间 2026-12-23 · 依据 附录 A v5.7.21（业主指令：买家读区间会理解成
-- 「连自己厂房多大都不清楚」，实际就是三万平米左右）
-- products 表那 6 行已用 anon key 改完并逐行回读，不在此文件内。
--
-- 写法说明：用 replace() 只替换那一处，不整篇覆盖 content。
--   为什么不整篇覆盖：上一轮交期改动就出过整篇写回把 id=25 的 CRLF 变成 LF，
--   而且如果业主在我们生成之后编辑过这三篇，覆盖会把他的修改一起回滚。
-- position() 守卫让本脚本天然幂等：旧句已不存在时该行不受影响，重复执行安全。
-- 破折号是 U+2013（en dash）、单位是字面 m² 而不是 m&sup2;，已按库里实际字节核对
-- （见 .tmp-work/plantarea-posts-exact.txt）——差一个字符 replace() 就静默不生效。
--
-- ⚠ 三行里只有 id=25 是 published，即线上真的在发旧区间的只有一篇：
--   /blog/office-building-facade-design-project/（已实测拿到 1 处区间）。
--   id=18 与 id=19 是 status=draft，/blog/<slug>/ 会回退到列表页，买家看不到；
--   但它们一旦发布就会把旧区间带上去，所以一并改掉，不是凑数。

-- id=18  slug=acoustic-ceiling-tiles-vs-acoustic-panels  status=draft  已执行
update public.posts
   set content = replace(content,
        $old$30,000–50,000 m²$old$,
        $new$30,000 m²$new$)
 where id = 18
   and position($old$30,000–50,000 m²$old$ in content) > 0;

-- id=19  slug=2x2-vs-2x4-acoustic-ceiling-tiles  status=draft  已执行
update public.posts
   set content = replace(content,
        $old$30,000–50,000 m²$old$,
        $new$30,000 m²$new$)
 where id = 19
   and position($old$30,000–50,000 m²$old$ in content) > 0;

-- id=25  slug=office-building-facade-design-project  status=published  已执行（线上已确认为单值）
update public.posts
   set content = replace(content,
        $old$30,000–50,000 m²$old$,
        $new$30,000 m²$new$)
 where id = 25
   and position($old$30,000–50,000 m²$old$ in content) > 0;

-- ── 执行完跑这条验证旧口径已消失，期望返回 0 行 ──
-- 两种破折号都列：库里这三行是 U+2013，但手写编辑可能敲成普通连字符。
select id, slug
  from public.posts
 where content like '%30,000–50,000%'
    or content like '%30,000-50,000%'
    or content like '%30000–50000%'
    or content like '%30000-50000%';

-- ── 再跑这条确认新句已经进去，期望返回 3 行 ──
select id, slug
  from public.posts
 where content like '%30,000 m² plant%';

-- ── 两条形如「0 行 / 3 行」的结果都拿到后，请顺手做一件事 ──
-- 删掉 docs/stale-figure-gate.py 的 ALLOW 里那三条
-- 「业主 SQL 待执行」例外（键是 posts 的 18 / 19 / 25 三行）。
-- 留着它们，闸门就对这三行的面积口径永久失明。
-- ✅ 2026-12-26 已删，删后闸门重跑 exit=0。
