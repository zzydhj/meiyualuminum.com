-- posts 表交期口径收窄（anon key 对 posts 无 UPDATE 权限，请在 Supabase Dashboard 执行）
-- 生成时间 2026-12-01 · 规则同 .tmp-work/leadtime-narrow.py 的 POST_RULES
--
-- 写法说明：用 replace() 只替换那一句，不整篇覆盖 content。
--   为什么不整篇覆盖：上一版把 id=25 正文的 CRLF 换成了 LF（首个差异位置=0），
--   而且如果业主在我们生成之后编辑过这三篇，整篇覆盖会把他的修改一起回滚。
-- position() 守卫让本脚本天然幂等：旧句已不存在时该行不受影响，重复执行安全。

-- id=23  slug=nigeria-hotel-resort-aluminum-glass-facade-design  当前状态：库里仍是旧句 → 需要执行
update public.posts
   set content = replace(content,
        $old$7–10 working days for standard items and for custom perforation and special finishes alike — confirm at quotation$old$,
        $new$7–10 working days for standard items; custom perforation and special finishes are dated against the approved drawing at quotation$new$)
 where id = 23
   and position($old$7–10 working days for standard items and for custom perforation and special finishes alike — confirm at quotation$old$ in content) > 0;

-- id=24  slug=hotel-lounge-curved-metal-ceiling-column-cladding  当前状态：库里仍是旧句 → 需要执行
update public.posts
   set content = replace(content,
        $old$7–10 working days for standard panels and for custom shapes and special finishes alike — confirm at quotation$old$,
        $new$7–10 working days for standard panels; custom shapes and special finishes are dated against the approved drawing at quotation$new$)
 where id = 24
   and position($old$7–10 working days for standard panels and for custom shapes and special finishes alike — confirm at quotation$old$ in content) > 0;

-- id=25  slug=office-building-facade-design-project  当前状态：库里仍是旧句 → 需要执行
update public.posts
   set content = replace(content,
        $old$7–10 working days standard and for special surfaces alike, subject to order volume and production queue$old$,
        $new$7–10 working days for standard work, subject to order volume and production queue; special surfaces are dated against the approved drawing at quotation$new$)
 where id = 25
   and position($old$7–10 working days standard and for special surfaces alike, subject to order volume and production queue$old$ in content) > 0;

-- ── 执行完跑这条验证旧口径是否已消失，期望返回 0 行 ──
-- 只列明确的交期打包短语，不用泛化的 %alike%，
-- 因为正文里可能另有 “no two alike”（每块都不一样）这种工程描述。
select id, slug
  from public.posts
 where content like '%special finishes alike%'
    or content like '%special surfaces alike%'
    or content like '%custom work alike%'
    or content like '%custom alike%'
    or content like '%custom orders alike%'
    or content like '%custom formats alike%';

-- ── 再跑这条确认新句已经进去，期望返回 3 行 ──
select id, slug
  from public.posts
 where content like '%are dated against the approved drawing at quotation%';
