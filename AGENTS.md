## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Content & Company Facts

Two sources of truth — never hardcode company data in a page:

- `docs/blog-prompt-v5.md` 【附录 A】 = the only authority for company facts (founding year, plant
  size, certifications, MOQ, lead time, warranty, markets).
- `src/lib/companyProfile.ts` = the only code source for `companyFacts`, `certBadges`,
  `standardTerms`, `termsNote` (kept in sync with 附录 A).

Anything 附录 A does not state must be written as a capability sentence **without a number**.
Never borrow a number from a competitor's datasheet to fill a gap.

Fire performance has its own rule (owner's decision, 2026-12-26): **name the standard, never the
class**. A reaction-to-fire class is only valid for the tested build-up a specific report names, so
one class token repeated in the footer of all 140 pages cannot be reconciled with the certificate
scans we publish unaltered — and a footer that disagrees with its own evidence is the easiest claim
on the site to falsify. Drop the class token and leave the standard (`EN 13501-1 fire classification`,
`ASTM E84`); describe bare aluminium as `non-combustible`, which is a material property, not a grade.
Stripping the label is not enough — `flame spread index 0–25`, `low smoke production`, `no flaming
droplets`, `limited contribution` are the class written as prose, and they carry the same exposure.
Scale explanations may keep a class
(“Class A = FSI 0–25”, “an A2-s1,d0 classification needs a test report naming that exact build-up”)
as long as they are not stated as *our* result; `stale-figure-gate.py` and `dist-leak-gate.py` both
ban the class forms, and a kept explanation needs an ALLOW entry that says which category it is.

This repo is public on GitHub, so anything committed — a code comment included — is readable by any
buyer or competitor whether or not it ever reaches a browser. Mind which layer you are describing when
you write the reason: `dist/client/` (HTML, CSS, the `/js/` bundles) *is* delivered to every visitor and
a template `<!-- -->` note lands in the HTML of every page that renders it, whereas a comment that only
survives into a `dist/server/*.mjs` chunk stays on the Worker and is never sent to the browser — the
public repository has already published it, which is why the claim still cannot be written. So neither
a code comment nor a commit message may state that a certification or report is missing. Record the
rule (“standard name only”), not the confession — the same reasoning that keeps `<!-- -->` notes out
of Astro templates applies to the prose we write for future maintainers.

A class token does not always sit next to the standard, and that is where a first pass loses it. Six
rows still carried the class after the strip script reported clean, because the classes were written
as a spec-table value (`"Bare aluminium A1; finished panel EN 13501-1"`), as a heading (`Fire: Why the
Board Lands at A2, Not A1`), as a meta description (`the A1 fire route`), or as prose without a
standard in the sentence (`the achieved class is A2 — limited contribution to fire…`). Scan the bare
class tokens, not just `standard + class` adjacency, and check the fields a page renders but nobody
reads as prose: `enriched_specs`, `seo_description`, `<h2>` text. Two traps that made a first audit
look green: ripgrep silently returns nothing for a `(?!…)` lookahead (an unsupported feature, not a
clean file), and the edge cache holds a URL for `maxAge` plus `swr` — reuse a cache-busting query
string and the rescan reads its own stale copy.

Content lives in Supabase (`products`, `posts`, `pages`, `videos`, `categories`). Read/write via the
PostgREST endpoint using `PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY` from `.env`. Note that
`categories` uses `name` and has no `status` / `lang` column, unlike the other four tables.

Any query that lists `products` for an English page must filter `lang`. The table holds parked
translations, and `src/lib/i18n.ts` sets `MULTILINGUAL_ENABLED = false`, so there is no `/zh/` site —
an unfiltered list renders a Chinese card and inflates every count that reads it. Two category
routes had this bug before 2026-10-28; the visible symptom was `Products (2)` on a category with
one English product.

The anon key can UPDATE/DELETE `products`, `pages`, `categories` and `videos`, but **not** `posts`:
a PATCH on `posts` returns 204 and changes nothing. Generate SQL for the owner instead of assuming
a 2xx status means the write landed — always read the row back.

Superseded numbers do not delete themselves: they sit in body text and JSON columns across all five
tables. After any change to 附录 A or to product data, run the read-only
`python docs/stale-figure-gate.py`. It scans every row of the five tables for banned/stale figures
(retired contact details, competitor-derived profile formats, quotation-bundled accessory dosages,
any `US$`, banned city names, unreported fire or cost claims) and exits non-zero on an unexpected
hit. A hit is only silenced by an entry in its `ALLOW` dict, which must carry a *reason* — that map
is where "we deliberately kept 10–30% on the facade line" survives, so a later round does not
"fix" it. The same script also lists published English products whose own `enriched_specs.specs`
shadow the category layer in `src/lib/productKnowledge.ts`: editing the category changes nothing on
those pages, so the page must be updated in the table instead.

Only universal product parameters may come from a price list. Accessory dosages (hanger points per
m², grid metres per m², nuts per point) and waste percentages are bundled with that quotation, not
attributes of the product, so they stay off the site — write a capability sentence without a number
and let the quotation carry the figures (owner's rule, 2026-11-02).

Chinese inside a published English article is not automatically drift. A term quoted verbatim off the
customer's own shop drawing, with its English gloss in the same clause — `胶缝 (zero joint)`,
`如图加工 — manufacture as drawn`, `沉头角码 (countersunk angle brackets)` — is intentional
(owner's call, 2026-12-26, on `/blog/starlight-3d-aluminium-ceiling-zhaoqing/`: "that is not a bug,
it is an annotation"). Those are the words a fabricator reads off the sheet, so translating them out
removes the evidence the article is citing; all 54 Chinese characters on that page are glossed terms,
none is prose. Check every hit carries its gloss before "cleaning" a post. Bare Chinese prose is the
opposite case and was a real defect the same day: `/products/aluminum-wall-panels/` had its 18k-character
English body overwritten by the parked `lang=zh` row (the two rows were byte-identical), which rendered
820 Chinese characters to buyers while its title, `h1` and `lang` all stayed correct — a `lang` filter was
never the bug. Same symptom, opposite fix: restore the English, keep the glosses. No gate catches either,
because product and blog bodies are SSR and never appear in `dist/`; when auditing content, count CJK per
rendered page, not per build output.

## SEO

Run the read-only audit before touching SEO, and after any bulk change:

```
python docs/seo-audit.py --csv docs/seo-audit.csv
```

It reports missing `seo_title` / `seo_description` / `keywords`, titles over 60 or descriptions over
160 characters (Google truncates these), duplicate `seo_title`, primary-keyword collisions between
pages (cannibalisation) and heavily overlapping keyword sets. `keywords[0]` is the page's target
term by convention. Static pages keep their SEO in the `.astro` source, so they are not covered.

`<title>` is rendered as `{pageTitle} | {titleSuffix}` by `src/layouts/BaseLayout.astro`, and the
audit reads that suffix from the source so it measures the real length — comparing the DB field
against 60 by itself let every 44–52 character title pass while 54 of 109 pages were truncated.

Because `seo-audit.py` only reads the database, static pages were a blind spot: nothing ever
measured what they ship. `python docs/static-seo-len.py` (read-only, run after `astro build`)
measures the built output instead — every `<title>` and meta description under `dist/client/`, plus
the SSR chunks' constants with the suffix rule applied — and exits non-zero above 60 / 160. Two
traps it found on 2026-12-23: `&` in a `pageTitle` becomes `&amp;` in HTML, so a 51-character
source string renders at 63 and Google truncates it; and `about.astro` carried a comment claiming
the description was already inside 160 while it was 164. Do not trust a source-side character count
for these fields, and do not leave a comment asserting a limit nobody checks.

A category whose subtree (self + descendants) holds at most `THIN_CATEGORY_MAX` published English
products is a directory page for a single product that competes with that product for the same
target term, so it is `noindex, follow` and left out of the sitemap: the product page takes the
ranking. The threshold lives only in `src/lib/categoryPath.ts`, and the page, `sitemap.xml.ts` and
the audit all read it from there — add a second product and the category comes back to the index on
its own. Do not "fix" these collisions by rewriting category keywords.

## Images: real photos vs AI renders

Four separate R2 namespaces — never mix them, it is how the owner tells them apart:

- `products/<slug>/` — real photographs from the owner's material pack.
- `factory/<process>/` — real photographs of the plant itself (owner's material pack, 2026-12-26:
  46 frames across 13 processes, served at 800w and 1600w). Listed by `/factory/`, and embedded a
  process at a time on `/manufacturing/` and in the About band. Data lives in
  `src/lib/factoryPhotos.ts` (one row per photo: alt, caption, both sizes); the strips and the band
  read from it through `FactoryPhotoStrip` / `FactoryPhotoBand`, so a photo is never re-picked per
  page — the same process must show the same machine everywhere. Captions describe only what the
  frame actually shows plus 附录 A capability; machine nameplates (third-party makers) stay in the
  image but never enter alt, caption or structured data. The source table that generates the file is
  `.tmp-work/factory_encode.py` (gitignored, like the other scratch toolchains — `factoryPhotos.ts`
  is what ships), so edit it and re-run `.tmp-work/factory-emit.py` rather than editing the generated
  file. **Grouping by contact sheet is not verification**: the 46 frames were first bucketed from
  560px contact-sheet cells and a full-resolution re-read then found three over-reads — panels that
  are single-curved described as double-curved (a word a facade buyer takes as a capability claim),
  two machines described as sitting next to each other when only the groover is in frame, and a
  slitting-line screen described as width/tension setting when it shows web guiding. Read the
  original resolution before writing any shape, process or machine word, and note the reasoning in
  that table's header so a later round does not "fix" it back.
- `renders/<slug>/` — AI-generated imagery (cross-sections, exploded assemblies, installation-step
  diagrams, finish samples, packaging, scene renders). Everything here is a placeholder to be
  replaced; never let an AI render be described as a completed project.
- `certs/` — certificate and test-report cover pages, **published unaltered** (owner's decision,
  2026-12-01: "no covering of any kind, put them all out" — after a blurred generation and a
  selectively-redacted generation were both rejected as reading like a lack of confidence). Encode
  the scans as-is with `.tmp-work/certs-clean8.py` (no downscale, no blur, no ink, no crop of any
  content, webp q85). The patent scan is 800x800 and carries **83px of pure-white scanner margin on each
  side**: trim that blank band first (zero content is removed), then fit and pad onto the 597x800 paper
  canvas. Skipping the trim is the trap — scaling the whole 800x800 makes the certificate itself render
  at 79% of the others' width, which is exactly the "they are not the same size" complaint. Not one
  pixel of the certificate is touched, so all **eight** share one aspect ratio and the three layouts
  line up. Re-encoding the seven untouched scans reproduces their old `sha1_6` byte for byte, which is
  the cheapest proof that "unaltered" is true; if a hash moves, the pixels moved (the patent moved
  f3ad80 → 674cd8 precisely because of the trim).
  Filenames are the image-search signal, so name them `issuer/standard + product stem + document
  type` (`.tmp-work/certs-plan8.json`). `sanitize_semantic()` keeps only the first
  `SEMANTIC_MAX_TOKENS = 7` hyphen tokens and truncates at 60 characters, silently dropping the tail
  — that is how the `-redacted` suffix disappeared from an earlier batch. Count tokens before naming.
  A filename is text, so the two red lines below apply to it as well: no city name, no report number.
  What this now publishes: report and certificate numbers, the applicant and holder legal names,
  our own address lines (佛山市三水区 / 东莞市南城街道), the unified social credit code, QR codes,
  barcodes, the inventor, and the ISO validity dates **which have expired**. The owner was told each
  of those, item by item, and chose to publish anyway; the expired ISO pair was a separate explicit
  call ("leave them up, dates visible"). Two red lines therefore now govern **text only, not these
  images**: no report numbers and no city names may be written into copy, alt text, titles or blog
  articles — the images are not a licence to start typing them. The one exception to the city rule is
  the registered legal name itself: **`MEIYU (Dongguan) Aluminum Industry Co., Ltd.`** is what the eight
  certificate scans print as applicant/holder, and the owner ruled (2026-12-26) that every place we state
  the company name must use that full form — the site had been using a truncated `MEIYU Aluminum Industry
  Co., Ltd.`, so a buyer comparing the footer against a certificate saw two different companies. The
  parenthetical is part of the name, not an address disclosure: an address still stops at *Guangdong
  Province, China*, and a bare "Dongguan" anywhere else stays banned. `stale-figure-gate.py` encodes
  exactly that boundary (`LEGAL_NAME`) — it releases the city only inside the full string, and a
  standalone Dongguan still fails the gate; that non-vacuity was checked by feeding both shapes in.
  Site/brand naming now has one spelling each: `MEIYU Aluminum` (site name, from
  `companyFacts.siteName`), `MEIYU` (brand in prose), `MEIYU aluminium` (brand + common noun).
  Never write "current", "valid" or
  "currently certified" about the ISO scans; the captions point at the printed dates instead.
  The redaction toolchain (`certs_red_spec.py`, `certs-redact3.py`, `certs-leakcheck.py`) and its
  output stay in `.tmp-work/` and R2 with no site references, in case the call is reversed.
  The full write-up lives only on `/certifications/#documents`; the homepage trust strip (4 thumbs)
  and the About Quality wall (8 thumbs) reuse the same files and link there.
  A document held by somebody else must still not be added here. The eighth scan is an ICC-ES
  evaluation report, and an earlier note in this repo excluded it on the assumption that the holder
  was a steel manufacturer — the scan the owner supplied prints **MEIYU (DONGGUAN) ALUMINUM INDUSTRY
  CO., LTD.** as REPORT HOLDER, the same legal name as the other seven, so it is ours and it is up.
  Read the holder line before applying that rule in either direction; do not inherit the old
  exclusion as a fact. What keeps it honest is the caption, not the crop: its EVALUATION SUBJECT is
  cold-formed steel framing members (the subframe behind our grids), not the aluminium panels, and
  the cover states reissued 11/2016 / subject to renewal 11/2017 — so it may never be cited as an
  evaluation of an aluminium system or as currently listed, and its report number stays out of text.

Publishing the scans whole does not mean publishing the documents: a cover page defers its measured
values to later pages, so the enquiry-stage deliverable is now **the complete file as a PDF** — body,
tables, classification sheet and test photographs, the pages the cover points to — not a redacted one,
since the site already gives more than a redacted PDF would. Page copy says exactly that (see the
`doc-note` in `certifications.astro`); never describe a cover page as if it were the evidence.

Upload any of the three with `python docs/r2-image-pipeline.py --plan plan.json` (set `prefix` to the
namespace; it names files by content hash and verifies each public URL returns 200). **Never use that
pipeline for `.mp4`** — `sniff_ext()` tests `data[4:8] == b"ftyp"`, which is true for mp4 as well as
avif, so every video would be renamed `.avif` and served with an image Content-Type.

**Before generating any product image, do a reference study.** Use the Browser sub-agent to search
the product on alibaba.com first (fall back to made-in-china.com if Alibaba presents a slider
captcha — do not attempt to bypass it). Look only: never download files, never copy an image URL
into this project, save screenshots to the OS temp folder and delete them afterwards. Extract only
construction facts from what you see — profile shape, how members join, edge detail, carrier type,
joint width, hole size and perforation rate, typical panel format. Then cross-check those facts
against the researched specification before writing the prompt. Do not reproduce a specific
photograph's composition, angle or lighting, and do not draw a competitor's proprietary profile as
if it were ours.

**Every product on this site is aluminium.** For any bare-metal image the prompt must state
explicitly: soft light mid-grey, low-gloss satin, no galvanising spangle, no stainless-steel mirror
glint, no blue-grey steel tint, no rust. AI models default metal to galvanised steel or stainless
otherwise. (Real exceptions that must stay: galvanised steel subframes behind a facade, stainless
fasteners to avoid galvanic corrosion, and warnings to isolate aluminium from carbon steel.)

AI images arrive with a "Qoder AI 生成" watermark in the bottom-right corner. Post-process before
upload: crop to `(0, 0, 920, 920)`, resize back to 1024×1024, save webp q85. Prompts must always
request no text, labels, numbers or arrows — rendered lettering comes out garbled.

## Videos

Three R2 video namespaces, same reason as the image ones — the owner tells them apart by path:

- `home/video/` — the 12-step factory process series (slugs `factory-01…factory-12`).
- `video-project/` — project films shown in the homepage gallery.
- `video-product/` — product sample explainers (added 2026-12-01, 15 clips). Their cover cards go
  in `covers/` alongside the extracted first frames, named `<video stem>-cover.webp`.

A video filename is an image-search / transcript signal, so it follows the cert rule: product stem +
what the clip actually demonstrates, no city name, no report number, no Chinese. `11月9日-副本(6).mp4`
is unreadable to everything except the owner's file explorer.

Traps specific to this area, all measured 2026-12-01:

- The address column in `videos` is **`video_url`**, not `url`. Selecting `url` makes PostgREST return
  an error *object*, `len()` then reports the number of keys (4), and iterating it yields strings —
  which surfaces as `'str' object has no attribute 'get'` far away from the real cause.
- **`mediaVersions.ts` does not cover table-driven videos.** `video_url` is stored as a full absolute
  URL and components use it directly, so it never passes through `mediaUrl()`. Uploading a replacement
  under the same key means the edge keeps serving the old bytes for up to a year and nothing in the
  repo notices. To replace a video, change the filename and update the row, or put `?v=…` into the
  stored value. Do not add a `video-product/` entry to `VERSIONS` pre-emptively — that table is only
  read by `mediaUrl()`.
- Raw phone exports have `moov` at the **tail**, so playback waits for the whole download. Remux with
  `ffmpeg -c copy -movflags +faststart` (never re-encode). Prove the stream is untouched by comparing
  the MD5 of the `mdat` payload before and after — size alone also matches after a re-encode, which is
  exactly the failure this check catches. `.tmp-work/vid-faststart.py` does both.
- The anon key **can** INSERT `videos` (HTTP 201, verified row by row). `posts` is still the one table
  it cannot write.
- A cover card is the owner's *title*, not the video's content. Two of the 15 said "Aluminum Solid
  Panel" while the clip demonstrates custom perforation and corner hangers on a veneer. Extract frames
  and read them before writing `title` / `description`; the transcript and the buyer's expectation are
  both set by that text.
- `src/lib/productVideos.ts` is the product-page → video registry (`ProductVideoRail.astro` renders it
  as `<img>` cards only, never inline `<video>` — same 2026-11-06 performance decision as
  `FactoryTourRail`). Do not move this mapping into `tags`: `tags` feeds `/video-tags/`, so a product
  slug in there invents a category page. The component renders the intersection of registry and table,
  so a stale entry disappears instead of becoming a dead card.

Two traps that only ever show up in a browser — no gate catches them:

- **`src/scripts/watermark.js` reparents every `<img>` into a new `.img-watermark` div**
  (`position:relative`). An absolutely-positioned image therefore loses its containing block to that
  wrapper, and because the wrapper has no in-flow content it is 0×0 — so `width:100%` computes to 0 and
  the card silently collapses to a black box while `naturalWidth` still reads 450. Any cover image that
  is `position:absolute; inset:0` must carry `data-no-watermark` (the exclusion the script already
  supports). Video cover cards also already have the MEIYU logo burned in, so a tiled watermark on top
  would only cover the product name. Diagnose by reading the matched CSS rules off the live element —
  `.img-watermark > img` appearing in that list is the tell.
- **Store durations with `floor`, not `round`.** The card badge renders `videos.duration`, while the
  player's own `M:SS` is computed by the browser with `floor` — 131.6 s written as `02:12` sits next to
  a player reading `2:11`, in one screen. `.tmp-work/vid-duration-fix.py` checks ffprobe / floor / DB
  agree for all rows.

Every self-hosted video on this site is 9:16 portrait (measured 2026-12-01: 28/28 rows — the process
series is 1080×720 with SAR 3:8, so only the *display* ratio is 9:16; reading width/height alone makes
you think it is landscape). Cards and the detail player therefore size by 9:16 for self-hosted and keep
16:9/2:1 for YouTube. If a landscape self-hosted clip is ever added, this needs a per-row ratio, not a
global revert.

## Template comments

`<!-- ... -->` inside an Astro template is emitted into the delivered HTML — view-source on any
page shows it, in Chinese, to every buyer and competitor. Roughly 100 of these existed before
2026-10-28, including notes admitting that an unsupported "SGS Tested" badge had been removed.
Maintainer notes belong in `{/* ... */}` (compile-time, never emitted) or in the frontmatter `---`
block. Never write a literal `*/}` inside such a note — it closes the comment and breaks the
template. Files under `public/` are served verbatim and have no compile-time comment form.

`public/_redirects` is live and does real work: Workers static assets apply it **before** the
Worker runs (official docs: redirects are followed whether or not an asset matches the request),
so a 301 there costs no CPU, no Worker request and no cold-render. Its comments ship into
`dist/client` too — English only, exactly like `_headers`, or `dist-leak-gate.py` fails it.
Verify a new rule locally with `astro preview` (the log prints `Parsed N valid redirect rules`),
then probe the first hop without `-L` — `curl -w "%{http_code} %{redirect_url}"` — because
following the redirect turns a 301 into a false 200. It currently carries three 301s for the
`/resource/…` URLs an external AI audit invented: those routes never existed in git, in any
page source or in any database row, so there was no link to delete and the redirect exists only
so a re-audit of the same address cannot read 404. When an audit names a dead URL, prove it was
ours before "fixing" it — `git log --all -- <path>` and a `-S` search across the repo take two
minutes and are what turned that finding around.

## Template whitespace

Astro deletes the whitespace between **a text line's end and an inline element starting the next
line**. `...spelled out on the` ↵ `<a href="/certifications/">certifications page</a>` compiles to
`on the<a href=…>` and the buyer reads "onthecertifications page". The source looks fine,
`astro build` does not complain, and only view-source or a human eye shows it — 13 such joins were
live across About, the homepage, careers, privacy, terms, manufacturing, inspiration, the 3D guides,
the Fantawild case and a calculator before one certificate round happened to surface it. The
asymmetry matters: `</a>` → text on the next line keeps its space, only text → element loses it.

Write the space as an expression, which Prettier will not move:

```astro
out on the{" "}
<a href="/certifications/#documents">certifications page</a>;
```

`python docs/astro-space-gate.py` is the read-only check. It skips inline elements whose own text
begins with a space, content inside `{/* … */}` or `<!-- … -->`, and `®`/`™`/`©` marks (those must
touch the brand name). Verified non-vacuous: a planted violation exits 1.

## Internal Tools

`/seo-board/` — the owner's SEO keyword ledger: one table with every indexed URL and every
planned keyword, covering the three states the owner cares about (word + page, page without
word, word without page). Editing happens **in the table itself** (Excel-style insert row,
inline edit, shift-select for ranges, bulk delete with undo) — there is no separate keyword
pool module anymore, and none should be reintroduced: it became a second editing surface over
the same data and only created "I deleted it in the pool, where did my row go". Real pages
can only be hidden (`seob:hidden` KV), never deleted, from the board. It is prerendered
(the shell costs the Worker nothing), `noindex, nofollow`, absent from `sitemap.xml`, and
linked from no page. Data comes through `/api/seo/db?table=…` (paged proxy) and
`/api/seo/store?key=…` (whitelist: targets / overrides / hidden), both gated by a token in
the `SESSION` KV namespace; the password lives in the `SEO_BOARD_PASSWORD` Worker secret
(`npx wrangler secret put SEO_BOARD_PASSWORD`).

The client is split across `src/scripts/seoBoard*.ts` — `seoBoard.ts` (session, views, table,
selection, events), `seoBoardData.ts` (paged fetch + scoring + ledger), `seoBoardIntent.ts`
(rule-based search-intent classification, 8 buckets, never invents a category it cannot back
with a matched signal), `seoBoardCharts.ts` (overview), `seoBoardDrawer.ts` (per-page detail),
`seoBoardEdit.ts` (bulk paste / JSON import-export), `seoBoardCache.ts` (IndexedDB snapshot),
`seoBoardKit.ts` (DOM/toast/format primitives). Opening the board is **not** a sync: the table
renders from the IndexedDB snapshot with zero network reads, sync is an explicit action
(fast = reuse prerendered-page rows, full = re-read them; the snapshot's `build` stamp comes
from `#app[data-build]` and a stamp mismatch forces a full re-read). Every metric is derived
from real rows: there is no rank, search-volume or trend data anywhere, because no such
source exists and inventing it would be a lie the client can check. All board-visible copy is
plain Chinese house style ("密码存在 Cloudflare 里，不在代码里"), no SaaS-speak — the owner
asked for the AI flavour gone on 2026-11-16; keep new strings that way.

Traps specific to it:

- The `SESSION` KV binding makes Astro **enable sessions automatically**, and in session mode
  `cookies.get()` returns a cookie *object*, not a string — so `String(value)` yields
  `"[object Object]"` and every authenticated call 401s. Read the token from the raw `Cookie`
  header via `readToken()` in `src/lib/seoAuth.ts`; `cookies.set()` is unaffected.
- Never let the browser talk to PostgREST directly. `PUBLIC_SUPABASE_ANON_KEY` can
  UPDATE/DELETE `products`, `pages`, `categories` and `videos`; shipping it in a client bundle
  hands write access to the whole site to anyone who views source. That is why the board reads
  through the authenticated proxy even though the anon key is "public".
- Its styles must be `<style is:global>`. Almost every node is built with `createElement`, so
  those nodes never receive Astro's `data-astro-cid` attribute and scoped rules silently miss
  all of them. The page loads no shared front-end component, so nothing leaks outward.
- Inside that global block, prefer child selectors for text slots. `.sb-ring-c span` matched
  the dynamically inserted percentage `<span>` and turned a 38px number into 10.5px grey
  letter-spaced text on its own line. The number now lives in the template as `#ring-num`.
- A manually registered keyword only fills a gap; it never overwrites one that came from the
  content table or page source. `Row.srcKw` holds that original value and `applyOverrides()`
  recomputes `kw` from it every time — writing only into empty `kw` left the old word on screen
  after the registration was cleared, until the next sync.
- Keyword clashes are counted only among rows that are in `sitemap.xml` **and** not `noindex`.
  Counting parked translations (`/zh/…`, never in the sitemap while `MULTILINGUAL_ENABLED` is
  false) made "7 clash groups" disagree with "8 clashing pages".
- `/seo-board` is a single-segment path, so the `"/[page]": PAGE_CACHE` rule would otherwise
  cache it for 300s. `astro.config.mjs` pins `"/seo-board": { maxAge: 0 }`; Astro sorts literal
  segments ahead of `[page]`, verified with its own `compileCacheRoutes`/`matchCacheRoute`.
  `/api/seo/*` is three segments deep, matches no rule, and the adapter defaults unmatched
  routes to `Cloudflare-CDN-Cache-Control: no-store` — do not add a rule for it.
- The paged proxy needs a **total order**: `order=slug` alone is not one (products holds two
  rows sharing `aluminum-wall-panels`, a parked translation), and Postgres returns ties in an
  unstable order, which duplicates/drops rows at page boundaries. Order by `slug` **then `id`**.
  An offset past the end is not an empty array: PostgREST answers `PGRST103`, which must be
  turned into "empty last page + real head-count total", not a 502.
- The board table is a selection surface: `tbody tr` uses `user-select:none` and Shift-click
  calls `preventDefault` on mousedown/click so range-select never drags blue text. Inputs
  inside cells opt back in. Header is `sticky` inside `.sb-table-wrap` — that wrapper must
  stay the scroll container (`#scroll` gets `.sb-scroll-table` and stops scrolling in table
  views) or the frozen header silently stops working.
- In HTTP probes against dev: Python's cookiejar drops `Secure` cookies (browsers accept them
  on localhost) — grab `Set-Cookie` manually; and extensionless DELETE needs an `Origin` header
  for Astro's checkOrigin.
- rAF and CSS transitions are paused in hidden tabs, so the "set 0 then animate" pattern
  freezes rings at zero — `visibilitychange` toggles `.no-anim` and values land directly.

`docs/dist-leak-gate.py` exempts exactly one path from the no-Chinese rule
(`dist/client/seo-board/index.html`) and prints the exempted character count so the exception
stays visible. Do not widen that set, and do not assume the exemption disabled the check — it
was verified against a planted Chinese page.

The same gate also asserts two silent-regression properties, both verified by planting a
violation and confirming exit code 1: the Supabase write-capable key must appear in **no**
file under `dist/client/`, and the board shell must keep `noindex, nofollow` while no other
built HTML links to `/seo-board`. Both keep working while broken — only view-source shows it.

## Verification

- `astro build` must pass after any change.
- Full-bleed sections use one algorithm: `--bleed` and `--inner-w` in `src/styles/global.css`,
  where `src/scripts/innerWidth.js` writes `--inner-w` as `documentElement.clientWidth`. Never
  write `calc(50% - 50vw)`: `100vw` includes the vertical scrollbar while the centred
  `.container` does not, so the band overflows by half a scrollbar per side. That is invisible
  (`body{overflow-x:clip}` absorbs it) but it inflates `html.scrollWidth` by 8px, which
  misleads anything that measures.
- Run the read-only bleed gate after `astro build` and after any bulk style change:
  `python docs/bleed-gate.py`. It scans built CSS, the CSS/JS Astro inlines into HTML and the
  SSR chunks together: no `50vw` may survive, every bleed selector it lists must resolve
  through `--bleed`, and every bleeding page must load the writer. Both failure modes are
  silent, which is why the gate exists. Adding a bleed site → add its selector to `NEED` there.
- Four gates, four layers: `docs/bleed-gate.py` (measured geometry), `docs/dist-leak-gate.py`
  (what the delivered HTML/CSS/JS exposes), `docs/stale-figure-gate.py` (what the database
  asserts), `docs/astro-space-gate.py` (what the template's own line breaks do to the rendered
  sentence). Run all four after a bulk change; only the third reads the live tables, so it is
  the one that catches content drift.
- Product and blog pages are SSR (`prerender = false`) so database edits show on refresh.
  About is also SSR (its Factory Tour block reads `videos`), so its copy changes need a
  rebuild and redeploy — but a `pages`-table row is never used for it, because the literal
  route `about.astro` wins over the `[page]` catch-all. Same for `/contact/`, which is
  prerendered. Tools sub-pages, guides and the procurement page are prerendered.
- The dev server crashes on its own in this project. Check `astro dev status` before trusting any
  HTTP result, and use a fresh variable name when inspecting responses: a stale PowerShell variable
  from an earlier session has produced false "200" readings before.
- `DeleteFile` deletes text files but silently fails on images (`.webp` / `.jpg` / `.png`) while
  reporting success. Always re-list after deleting; to clear a whole scratch directory use
  `Remove-Item -LiteralPath <dir> -Recurse -Force` and confirm with `Test-Path`.
- Shell is PowerShell: separate statements with `;`, never `&&`.
