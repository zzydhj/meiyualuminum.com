-- ══════════════════════════════════════════════════════════════════════════
-- posts 表：公司名统一为完整注册法人名（业主 2026-12-26 指令）
--
-- 为什么给你这份 SQL：anon key 对 posts 写得进读得出、但 UPDATE 返回 204 而 0 行
-- （RLS 挡着），这是本项目踩过四次的坑——所以 posts 只能由你在 Dashboard 执行。
-- 执行位置：Supabase → SQL Editor → 整段粘贴 → Run。
--
-- 改的是什么：
--   1) 正文里的旧全称 MEIYU Aluminum Industry Co., Ltd. → MEIYU (Dongguan) Aluminum
--      Industry Co., Ltd.（9 行 × 1 处，都在文末那句 "Document by …" 里；
--      其中 18–23 是草稿，草稿不上站，但发布时不该把残缺法人名带出去，所以一并改）。
--   2) author 字段 Meiyu Aluminum → MEIYU Aluminum（13 行；站点名的唯一口径见
--      src/lib/companyProfile.ts 的 companyFacts.siteName）。
--
-- 幂等性：replace() 找不到旧串就原样返回，而新串里 "MEIYU (Dongguan) Aluminum …"
-- 并不包含 "MEIYU Aluminum Industry Co., Ltd." 这个连续子串，所以重复执行不会
-- 叠成 "MEIYU (Dongguan) (Dongguan) …"。author 那条同理（where 已不匹配）。
--
-- 执行完请回来看下面的两条验证查询，期望：
--   第一条 9 行全部 still_old = false / has_new = true；
--   第二条 13 行 author 全部是 MEIYU Aluminum，且没有 U+FFFD（方框）——本次替换
--   不含 en-dash 之类易被码页吃掉的字符，但仍值得扫一眼。
-- 回读通过后，我会把 docs/stale-figure-gate.py 里那 9 条「待 SQL」例外删掉，
-- 让旧全称回潮直接报错。
-- ══════════════════════════════════════════════════════════════════════════

begin;

-- 1) 正文文末署名：补上注册名里的 (Dongguan)
update public.posts
   set content = replace(
         content,
         'MEIYU Aluminum Industry Co., Ltd.',
         'MEIYU (Dongguan) Aluminum Industry Co., Ltd.')
 where id in (18, 19, 20, 21, 22, 23, 24, 25, 26)
   and content like '%MEIYU Aluminum Industry Co., Ltd.%';

-- 2) 作者署名：统一到站点名口径
update public.posts
   set author = 'MEIYU Aluminum'
 where author = 'Meiyu Aluminum';

commit;

-- ── 验证 1：正文里旧全称应归零、新全称应各 1 处 ──────────────────────────
select id,
       slug,
       status,
       lang,
       position('MEIYU Aluminum Industry Co., Ltd.' in content) > 0        as still_old,
       position('MEIYU (Dongguan) Aluminum Industry Co., Ltd.' in content) > 0 as has_new,
       (length(content) - length(replace(content, '镁域', ''))) / 2        as cjk_mark
  from public.posts
 where id in (18, 19, 20, 21, 22, 23, 24, 25, 26)
 order by id;

-- ── 验证 2：author 全表分布（不该再有 Meiyu Aluminum）────────────────────
select author, count(*)
  from public.posts
 group by author
 order by count(*) desc;
