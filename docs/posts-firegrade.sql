-- posts 表：撤掉防火等级（ASTM E84 Class A / EN 13501-1 B-s1,d0 及等级定义语）
-- 业主口径 2026-12-26：只留标准名，不写等级。products 表与代码层同一把尺。
-- 为什么走 SQL：anon key 对 posts 的 UPDATE 返回 2xx 但 0 行生效，写不进去。
-- 幂等：每条模式的匹配串里都含等级 token，跑完就不再匹配，重复执行不会二次改写。

-- 改前计数（应 > 0）
SELECT count(*) AS before_hits FROM public.posts
WHERE content ~* 'E84\s+Class\s*A' OR content ~* 'B\s*-\s*s1';

BEGIN;
-- E84 的 Class A 与紧跟的 flame-spread 定义括号
UPDATE public.posts
   SET content = regexp_replace(content, 'ASTM(?:\s|&nbsp;|&#160;| )+E84(?:\s|&nbsp;|&#160;| )+Class(?:\s|&nbsp;|&#160;| )+A(?:(?:\s|&nbsp;|&#160;| )+\((?:[Ff]lame[- ][Ss]pread|FSI)[^)]{0,90}\))?', 'ASTM E84', 'gi')
 WHERE content ~* 'ASTM(?:\s|&nbsp;|&#160;| )+E84(?:\s|&nbsp;|&#160;| )+Class(?:\s|&nbsp;|&#160;| )+A(?:(?:\s|&nbsp;|&#160;| )+\((?:[Ff]lame[- ][Ss]pread|FSI)[^)]{0,90}\))?';

-- EN 13501-1 的 B-s1[,d0] 子类
UPDATE public.posts
   SET content = regexp_replace(content, 'EN(?:\s|&nbsp;|&#160;| )+13501-1(?:\s|&nbsp;|&#160;| )+(?:Class(?:\s|&nbsp;|&#160;| )+)?B(?:\s|&nbsp;|&#160;| )*-\s*s1(?:,\s*d0)?', 'EN 13501-1', 'gi')
 WHERE content ~* 'EN(?:\s|&nbsp;|&#160;| )+13501-1(?:\s|&nbsp;|&#160;| )+(?:Class(?:\s|&nbsp;|&#160;| )+)?B(?:\s|&nbsp;|&#160;| )*-\s*s1(?:,\s*d0)?';

-- 残留的裸 B-s1,d0
UPDATE public.posts
   SET content = regexp_replace(content, 'B(?:\s|&nbsp;|&#160;| )*-\s*s1(?:,\s*d0)?', 'the coated build-up', 'gi')
 WHERE content ~* 'B(?:\s|&nbsp;|&#160;| )*-\s*s1(?:,\s*d0)?';

-- E84 后面的裸 (FSI 0–25)
UPDATE public.posts
   SET content = regexp_replace(content, '(?:\s|&nbsp;|&#160;| )+\((?:FSI|flame[- ][Ss]pread[- ][Ii]ndex)[^)]{0,60}\)', '', 'gi')
 WHERE content ~* '(?:\s|&nbsp;|&#160;| )+\((?:FSI|flame[- ][Ss]pread[- ][Ii]ndex)[^)]{0,60}\)';

-- are certified to 降级为 are documented against
UPDATE public.posts
   SET content = regexp_replace(content, 'are certified to ASTM E84', 'are documented against ASTM E84', 'gi')
 WHERE content ~* 'are certified to ASTM E84';

-- is certified to 降级为 is documented against
UPDATE public.posts
   SET content = regexp_replace(content, 'is certified to ASTM E84', 'is documented against ASTM E84', 'gi')
 WHERE content ~* 'is certified to ASTM E84';

-- offered to 改 offered against
UPDATE public.posts
   SET content = regexp_replace(content, 'are offered to ASTM E84', 'are offered against ASTM E84', 'gi')
 WHERE content ~* 'are offered to ASTM E84';

-- holds … on the coated assembly 改成按标准出文件
UPDATE public.posts
   SET content = regexp_replace(content, 'MEIYU holds ASTM E84 and EN 13501-1 on the coated assembly', 'MEIYU documents the coated assembly against ASTM E84 and EN 13501-1', 'gi')
 WHERE content ~* 'MEIYU holds ASTM E84 and EN 13501-1 on the coated assembly';

-- an ASTM E84 classification for the tested assembly
UPDATE public.posts
   SET content = regexp_replace(content, 'an ASTM E84 classification for the tested assembly', 'a surface-burning assessment to ASTM E84 for the tested assembly', 'gi')
 WHERE content ~* 'an ASTM E84 classification for the tested assembly';

-- rated Class A by ASTM E84
UPDATE public.posts
   SET content = regexp_replace(content, 'rated Class(?:\s|&nbsp;|&#160;| )+A by ASTM(?:\s|&nbsp;|&#160;| )+E84', 'tested to ASTM E84', 'gi')
 WHERE content ~* 'rated Class(?:\s|&nbsp;|&#160;| )+A by ASTM(?:\s|&nbsp;|&#160;| )+E84';

COMMIT;

-- 改后计数（应为 0）
SELECT count(*) AS after_hits FROM public.posts
WHERE content ~* 'E84\s+Class\s*A' OR content ~* 'EN\s+13501-1\s+(Class\s*)?B\s*-\s*s1';

-- 仍然保留、且应当保留的等级写法（这三类是刻意留下的，不是漏网）：
SELECT id, slug FROM public.posts
WHERE content ~* 'The face is Class A, so the ceiling is Class A'
   OR content ~* 'Class A covering 0'
   OR content ~* 'A2-s1,d0 \(stone wool\)';
