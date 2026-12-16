# Visual Learning Contract (v1)

The shared interface between the **content** team (writes lesson visuals as data), the **website** team
(renders them with the Visual Kit), and the **reviewers**. Read this fully before touching anything.

## Who the learner is

A **novice, visual learner** who loses focus in walls of text. Every concept must be understood from a
picture + a concrete example first; prose is optional depth ("Read the details"), never the main path.
Effortless understanding beats completeness on screen. Balance: visual-first, not visual clutter.

**Rules of thumb for every lesson**
- One idea per card. Headline ≤ 20 words in plain English (define jargon the first time, or avoid it).
- Every concept gets a **concrete worked example** with real-looking numbers/data (e.g. "1 order × 3 items
  → revenue counted 3×: $50 becomes $150"), not an abstract description.
- Prefer showing a *change* (before → after, bad → good, step 1 → step 2) over a static picture.
- At least one thing per lesson the learner can **click, slide, toggle, or sort**.
- Text inside visuals is short: labels ≤ 4 words, sub-labels ≤ 6 words, narration ≤ 25 words.
- Accuracy is non-negotiable: every number, command, flag, API field and claim must be correct.
  If unsure, check the official docs (Anthropic docs, Claude Code docs, pandas/DuckDB docs) or remove it.
- No emojis anywhere (project rule). Use the kit's SVG icons.

## Files & ownership

| Path | Owner | Purpose |
|---|---|---|
| `src/data/visual_lessons/_init.js` | website | declares `const VISUAL_LESSONS = {};` (loaded first) |
| `src/data/visual_lessons/m1.js … m10.js` | content (one file per module) | `VISUAL_LESSONS["1.1"] = {…}` etc. |
| `src/data/lesson_videos.js` | media curator | `const LESSON_VIDEOS = {…}` verified YouTube clips |
| `src/visual_kit.js` | website | renderers for every Visual kind + `renderVisual(v, key)` + event binding |
| `src/app.js`, `src/styles.css`, `src/icons.js` | website | lesson layout, kit styling, icons |
| `tools/validate-visuals.mjs` | website | validates all `VISUAL_LESSONS` against this contract |
| `src/data/curriculum_part*.js` | content (small `Edit`s only, own lessons only) | original lesson text — fix factual errors only |
| `docs/VISUAL_CONTRACT.md` | orchestrator | this file; website may append a "Kit notes" section |

`build.mjs` already bundles `src/data/visual_lessons/*.js` (`_init.js` first, then m1…m10),
`src/data/lesson_videos.js` and `src/visual_kit.js` when they exist.

## Tooling

- `node build.mjs` → builds `index.html` + `public/index.html`.
- `node verify.mjs` → existing deterministic checks (must stay green; website may update outdated checks).
- `node tools/validate-visuals.mjs [--lessons 1.1,1.2]` → schema/lint check of visual data (exit 1 on errors).
- `node tools/shoot.mjs --lessons 1.1,1.2 --widths 1440,390 --themes light,dark --out <scratch dir>` →
  headless-Chrome screenshots (one PNG per screen-height slice, top→bottom) + `report.json` with console
  errors and horizontal-overflow detection. It builds privately into `<out>/site`, so parallel runs are safe.
  `--eval "<js>"` runs JS before shooting (e.g. click a Next button). `--views kit` shoots the Kit gallery.
- Deep links: `index.html#lesson=4.1&theme=dark`, `#view=overview`, `#view=kit` (gallery of every Visual kind).
- Always look at your screenshots with the Read tool. Put scratch output in your scratchpad, never in the repo.

## Lesson schema — `VISUAL_LESSONS["<id>"]`

```js
VISUAL_LESSONS["4.1"] = {
  goal: "Spot and fix the join bug that silently triples your revenue.",   // ≤ 22 words, outcome-focused
  hook: "Your dashboard says $1.2M. Finance says $400k. Who is right?",     // optional, ≤ 25 words
  bigPicture: <Visual>,          // ONE overview visual of the whole lesson (often kind "flow")
  concepts: [<Concept>, …],      // 2–4 concepts, in teaching order
  tryIt: <Visual>,               // optional; interactive kind (sim | scenarios | classify | flow). Strongly
                                 // recommended for X.1 / X.2 lessons. X.3 lessons keep their existing lab.
  terms: [ { term: "fan-out", plain: "rows multiplying after a join" } ],  // optional "jargon buster",
                                 // 2–6 key terms in ≤ 12 plain words each; shown as tap-to-reveal chips
  tips: { analyst: "…", builder: "…" },  // optional, each ≤ 30 words; short versions of the lens callouts
  recap: [ { icon: "check", text: "…" }, × 3 ]  // exactly 3, each ≤ 14 words
};

Concept = {
  title: "Join fan-out",                 // ≤ 6 words (shown as the card label and in the lesson map)
  headline: "Joining 1 order to 3 items copies the order 3 times — so its revenue is summed 3 times.", // ≤ 24 words
  visual: <Visual>,                      // the main picture for this idea
  example: <Visual>,                     // concrete worked example (real values). Give it a `title`.
  analogy: "…",                          // optional, ≤ 28 words, everyday comparison
  pitfall: "…",                          // optional, ≤ 22 words, the #1 mistake
  sectionIdx: 0                          // optional: index into the lesson's original `sections`; that prose
                                         // is shown folded under "Read the details" in this card.
};
```

Every original `sections[i]` should be referenced by some concept's `sectionIdx` so no depth is lost
(the renderer shows any unreferenced section in a final "More details" fold).
Inline text supports backticks for `code`. No HTML in text fields.

## Visual kinds

Every Visual may have `title` (≤ 8 words) and `caption` (≤ 24 words). Tones (colors) are semantic:
`primary`, `good`, `bad`, `warn`, `info`, `violet`, `teal`, `pink`, `neutral`.
Use `good`/`bad` only for right/wrong; use the other tones to tell parts apart.

1. **flow** — step-through diagram with Prev / Next / Play and a narration line.
   `{ kind:"flow", layout:"row"|"loop"|"stack", nodes:[{ id, label, sub?, icon?, tone? }],
      edges?:[{ from, to, label? }],   // default: sequential (loop: last → first)
      steps:[{ focus:["id",…], say:"≤ 25 words", detail?:"≤ 30 words or short code" }] }`
   Step 0 is shown first; make it a useful overview (focus all or the first node). 3–8 nodes, 3–9 steps.

2. **compare** — side-by-side bad vs good (or A vs B).
   `{ kind:"compare", left:{ label:"Avoid", tone:"bad", title, body:<Visual>, note? },
                      right:{ label:"Do this", tone:"good", title, body:<Visual>, note? }, verdict? }`
   `body` may be any non-interactive kind (table, code, io, layers, bars, text, svg).

3. **table** — small data table with highlighted cells/rows.
   `{ kind:"table", columns:["order_id","item","revenue"], rows:[[…],…],
      highlight?:[{ row:1, col?:2, tone:"bad", tag?:"duplicate" }], note? }`  ≤ 8 rows, ≤ 6 cols.

4. **transform** — before → operation → after (data changing shape).
   `{ kind:"transform", before:<table|io|text>, op:{ label:"LEFT JOIN items", sub?, icon? }, after:<table|io|text> }`

5. **cards** — 2–5 picture cards to compare options (replaces text tables).
   `{ kind:"cards", items:[{ icon, title, tag?, tone?, meters?:[{ label:"Speed", value:0-5 }], points:["≤ 8 words",…≤3] }] }`

6. **layers** — stacked blocks (prompt order, context window budget, config hierarchy).
   `{ kind:"layers", orientation?:"vertical"|"horizontal", items:[{ label, sub?, tone?, size?:number, tag? }],
      brackets?:[{ from:0, to:2, label:"cached", tone:"good" }] }`  (`size` = relative weight, default 1)

7. **bars** — quantitative comparison bars.
   `{ kind:"bars", unit?:"$", items:[{ label, value, tone?, note? }], max? }`

8. **code** — short annotated code (≤ 25 lines) with numbered note markers on key lines.
   `{ kind:"code", lang:"sql"|"python"|"json"|"bash"|"yaml"|"markdown"|"text", code:"…", notes:[{ line:3, text:"≤ 20 words", tone? }] }`

9. **io** — input → process → output (prompt → answer, messy doc → JSON).
   `{ kind:"io", input:{ label, text, lang? }, process?:{ label, icon? }, output:{ label, text, lang?, tone? } }`

10. **sim** — live calculator with sliders (no eval; safe expression parser).
    `{ kind:"sim", inputs:[{ key:"turns", label, min, max, step, value, unit? }],
       outputs:[{ key?, label, expr:"turns * 0.3 + 1", unit?, prefix?, decimals?, tone?,
                  goodIf?:"< 5", badIf?:">= 5" }],
       bars?:[{ label, expr, tone }],  presets?:[{ label, values:{ turns:10 } }], explain?:"≤ 30 words" }`
    Expression language: numbers, input keys, earlier output `key`s, `+ - * / ^ ( )`, comparison `< <= > >= == !=`,
    `cond ? a : b`, and functions `min max abs round floor ceil sqrt pow log exp`.

11. **scenarios** — toggle between 2–4 situations; each shows its own visual.
    `{ kind:"scenarios", prompt?, options:[{ label, tone?, visual:<Visual>, verdict? }] }`

12. **classify** — click-to-sort mini game with instant feedback.
    `{ kind:"classify", prompt, buckets:[{ id, label, tone? }], items:[{ text, bucket, why:"≤ 20 words" }] }` 4–8 items.

13. **text** — a short callout used inside compare/transform bodies. `{ kind:"text", text:"≤ 40 words", tone? }`

14. **svg** — hand-drawn illustration (diagram, metaphor, chart). `{ kind:"svg", svg:"<svg viewBox='0 0 720 300' …>…</svg>", alt:"…" }`
    Must have a `viewBox`, no width/height attributes, no `<script>`, no `on*=` attributes, no external refs,
    **no hard-coded colors** — use kit classes so it works in light & dark:
    fills `vk-f-<tone>` / `vk-f-soft-<tone>`, strokes `vk-s-<tone>`, text `vk-t` / `vk-t-muted` / `vk-t-<tone>`,
    plus `vk-line` (neutral connector), `vk-paper` (card background), `vk-arrow` (connector with arrowhead marker
    `url(#vk-arrow)` is provided globally by the kit). Text font-size ≥ 13 (viewBox units at 720 wide).

## Icons

Use names from `ICONS` (src/icons.js). Website must provide at least these (in addition to existing ones):
`document table database bolt brain clock dollar user users robot shield lock key search filter merge split
chart bug check x alert loop gear terminal file folder branch play eye target scale flask cpu plug hook
message list layers book sparkle cache compress trash undo map flag`.

## Videos — `src/data/lesson_videos.js`

```js
const LESSON_VIDEOS = {
  "1.1": { id: "<11-char YouTube id>", title: "<exact title from oEmbed>", channel: "<author_name from oEmbed>",
           start: 0, minutes: 8, why: "≤ 25 words: what to watch for" }
};
```
Only include a video whose id was verified via `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json`
(and the title/channel copied from that response). Rendered as a click-to-play facade (thumbnail first; the
`youtube-nocookie.com` iframe loads only on click). Optional per lesson; never more than one per lesson.

## Lesson page layout (website)

1. Hero: breadcrumb, title, **goal** in large type, chips (duration, XP), and a **lesson map** — clickable
   pills for each concept title. Small controls: "Show all text" toggle (expands every details fold), lens.
2. Hook (if any) as a single highlighted line, and the jargon-buster `terms` chips.
3. **Big Picture** card.
4. **Concept cards** (numbered): title → headline → visual → **Example** (visually distinct) → analogy/pitfall
   chips → collapsed "Read the details" (original section prose).
5. Video facade (if any).
6. Code tabs (if the lesson has `codeTabs`): collapsed by default behind a clear "Show the full code" toggle.
7. Lab workbench (X.3 lessons) — unchanged, visible.
8. **Try it** (interactive) if present.
9. Tips row (analyst / builder, short) — full callouts inside a fold.
10. Knowledge check (existing) → practice checklist (existing, compact) → **Recap** (3 icon tiles) → pager.

Remove from lesson pages: the old "Visual Mental Model" card (`LESSON_VISUAL_GUIDES`), flow strip,
before/after block and the per-module JPG. The old `diagram` is not shown when a `VISUAL_LESSONS` entry exists.
If a lesson has no `VISUAL_LESSONS` entry, fall back to the old layout (never crash).

All interactive kit components: keyboard accessible (buttons, not divs), visible focus, `aria-live` for narration
and sim outputs, work at 360px width (no horizontal page scroll), readable in dark mode, honor
`prefers-reduced-motion`, and keep their state across re-renders where the app re-renders the page.

## Kit notes (website, round 1)

See every kind live at `index.html#view=kit` (toggle dark mode and palettes in the top bar). The kit's own
samples (`VK_SAMPLES` in `src/visual_kit.js`) pass the validator and are good templates to copy.

**Workflow.** Write `src/data/visual_lessons/mN.js`, then `node build.mjs && node tools/validate-visuals.mjs
--lessons N.1,N.2,N.3` (fix every ERROR; treat warnings as "probably too long"), then shoot the lesson at
1440 and 390 in light and dark and read the PNGs. `--strict` makes warnings fail too.

**How the page uses your data.** Hero: `goal` in large type + a lesson map of concept titles. `hook` is one
violet banner; `terms` are tap-to-reveal chips under it. `bigPicture` sits in its own card. Each concept card:
number + title → `headline` → `visual` → a teal **Example** panel (the panel header shows `example.title`;
the title is not repeated inside) → analogy ("Think of it like") and pitfall ("Common mistake") chips →
"Read the details" fold with `sections[sectionIdx]`. Unreferenced sections land in one "More details" fold.
`tryIt` gets a "Try it yourself" card after the video/code/lab. `tips` follow the lens toggle. `recap` tiles are
colored primary / teal / violet automatically. The lesson's old `lead`, diagram, visual card and JPG are hidden.

**Sizes that look best.** The visual column is about 760px wide on desktop and 330-360px on phones. Every
visual adapts to its own width (container queries), so the same data works inside compare panels and tabs.
- `flow`: 3-6 nodes. `row` puts up to 5 nodes on one line; 6-8 nodes wrap into two rows with a Z-shaped
  connector. `loop` draws a ring on desktop (best with 3-6 nodes). `stack` is a vertical pipeline. Below 600px
  **every** flow becomes a vertical list; back or skip edges run down the right side in separate lanes.
  Node `label` 1-3 words (wraps at about 14 characters), `sub` up to 4 words. Edge labels 1-2 words.
  Step 0 should focus all nodes (nothing dims); later steps focusing 1-2 nodes dim the rest and animate the
  edges between focused nodes. Clicking a node jumps to the smallest step that focuses it. Add custom `edges`
  only when you need a retry/skip arrow; otherwise leave them out (sequential is the default).
- `sim`: 1-3 sliders and 1-3 outputs fit side by side; pick `step` so `value` lands on the slider grid. Outputs
  and bars may use `prefix` ("$"), `unit` (a unit starting with a letter gets a space: "20,000 tokens"; use "×"
  or "%" for no space) and `decimals`. An output `key` can be used by later outputs, bars and goodIf/badIf.
  `goodIf` / `badIf` are comparisons on the output value: `"< 5"`, `">= budget"`, `"== actual"`. Bars scale to
  the largest current bar (a live comparison); add `barMax: 100` (or an expression) for a fixed scale.
  Presets only change the keys they list. No `%` operator, no `&&`/`||` (use nested `? :`).
- `table`: numeric columns right-align and never wrap; text cells wrap (see round 2 notes). `highlight`
  row/col are zero-based; a row tag gets its own narrow column at the end of the row, a cell tag sits inside
  the cell (left of a number, right of text).
- `layers`: `size` is relative height (1 ≈ 44px, capped at 200px). Brackets that do not overlap share a lane.
  `orientation:"horizontal"` draws one budget bar; a segment shows its label only when the whole label fits
  (measured live), and the legend always lists every item.
- `compare`: side by side above about 620px, stacked below. Keep both bodies similar in size.
  Default tones are left `bad` / right `good`; set both tones for neutral A-vs-B comparisons.
- `code`: ≤ 25 lines and ≤ 60 characters per line avoid sideways scrolling on desktop. `notes[].line` is
  1-based; note tones color the gutter markers.
- `io`: `text` is shown verbatim (line breaks kept, backticks NOT converted); `lang:"json"` (etc.) styles it as
  code. Keep each box under about 60 words.
- `cards`: 3 per row on desktop, 1 per row on phones. Meters are 0-5.
- `classify`: 2-3 buckets, 4-8 items. Items are shown one at a time with the bucket buttons right under them;
  `why` appears after each answer, and wrong answers show the right bucket.
- `scenarios`: 2-3 tabs with 1-3 word labels. An option's visual may be any kind (even a sim or flow).
- `text`: tones good / bad / warn / info get an icon automatically.

**SVG canvas.** Use `viewBox="0 0 720 H"` with H between 200 and 360. Wide drawings (≥ 560 wide) fit the
width on phones (about 0.4x, so small) and get a "Tap to enlarge" button that opens a full-screen zoom view;
keep key labels at font-size ≥ 16 (13 is the hard minimum). Better: add `svgNarrow` (see round 2 notes). A
narrow viewBox (e.g. `0 0 420 480`) scales to full width on phones and is capped at 1.25x its viewBox width on
desktop. Classes: fills `vk-f-<tone>` / `vk-f-soft-<tone>`, strokes `vk-s-<tone>` (set
`stroke-width` yourself), text `vk-t` / `vk-t-muted` / `vk-t-<tone>`, `vk-line` (neutral connector), `vk-paper`
(card), `vk-arrow` (connector + arrowhead). Colored arrowheads: `marker-end="url(#vk-arrow-<tone>)"`.
Gradients: `<stop class="vk-stop-<tone>" offset="0"/>`. SVG must be well-formed XML (close every tag, only
`&amp; &lt; &gt; &quot; &apos;` entities), no `<style>`, `<image>`, `<a>`, scripts or external links. Ids must be
unique on the page, so prefix them with the lesson (`id='l41-grad'`). Text uses Inter; `text-anchor="middle"`
centers labels.

**Good data, by example.** Concrete numbers beat adjectives: "1 order × 3 items → $50 counted 3× = $150" not
"revenue gets inflated". A sim should change a verdict when a slider moves (e.g. savings turn from -25% to 89%).
A classify item should be a real task ("Sum 1,200 invoice amounts"), not a definition. Each flow step's `say`
should read like a caption under a frame of a comic: one action, present tense.

**Behaviour.** Interactive state (flow step, sim values, classify answers, scenario tab, open folds and terms)
survives the app's re-renders (lens toggle, quiz answers) and resets on page reload. "Show all text" opens every
fold. Kit-only icons beyond the contract list: `pause info lightbulb video pencil code calculator cloud server
globe calendar star link arrowDown plus minus inbox send image scissors coins trendUp trendDown question
package grid hash external refresh zap`.

## Kit notes (website, round 2)

New, optional, backward compatible. Existing data keeps working; `node tools/validate-visuals.mjs` checks all of it.

**`svgNarrow` on `svg` visuals (phones).** A second, phone-first drawing shown instead of `svg` when the visual
is under 520px wide. Same rules as `svg` (kit classes, no colors, well-formed XML), viewBox about 320-420 wide
and taller than wide; stack the parts vertically. Ids must differ from the ones in `svg` (both are in the page).
```js
{ kind: "svg", alt: "CLAUDE.md, Skills and Scripts, stacked",
  svg: "<svg viewBox='0 0 720 300' …>three panels side by side</svg>",
  svgNarrow: "<svg viewBox='0 0 360 620' …>the same three panels, one above the other</svg>" }
```
Without `svgNarrow`, a wide drawing fits the phone width and shows "Tap to enlarge" (full-screen, zoomable).

**Tables wrap text.** Text cells wrap at word boundaries; numbers, headers on desktop and short columns (every
cell under 12 characters) stay on one line. If a table is still wider than its frame, a right-edge fade and
"Swipe sideways to see every column" appear automatically. Keep text cells to about 6 words, and avoid long
unbroken tokens (`customer_lifetime_value_usd`) in narrow compare panels.

**Transform stacks for wide tables.** When `before` or `after` is a table with 4+ columns, the transform shows
before, then the operation, then after, each full width. Force it for any transform with `stack: true`.
```js
{ kind: "transform", stack: true, before: {…}, op: { label: "seed 42" }, after: { kind: "table", … } }
```

**Sim tiles follow comparisons.** `goodIf` / `badIf` work on every output and may compare with earlier output
keys, so a tile can turn red when one option costs more than another:
```js
outputs: [
  { key: "plain", label: "No cache", expr: "calls * prefix / 1000000 * 3", prefix: "$", decimals: 2, tone: "neutral" },
  { key: "cached", label: "With cache_control", expr: "…", prefix: "$", decimals: 2, tone: "teal", badIf: "> plain", goodIf: "< plain" }
]
```
Screen readers hear one short summary of all outputs about 0.4 s after the last slider move.
Big values never break mid-number; the tile font shrinks to fit. Use `decimals: 0` for dollar outputs that are
always above $1,000 (`$247,380` reads better than `$247,380.00`).

**Cards.** Four cards show as a 2 x 2 grid on desktop (calmer than four thin columns); meters shrink to fit.

**Inline code.** A backtick chip without spaces and up to 32 characters (`ERR-884`, `SKU-9914-B`) never breaks
across lines. Longer or spaced code may wrap.

**Videos (`src/data/lesson_videos.js`).** Required: `id` (11 chars), `title`, `channel`, `start` (whole seconds,
0 allowed), `minutes` (watch time from `start`), `why` (≤ 25 words). Optional `end` (seconds) stops the player:
```js
"10.2": { id: "…", title: "…", channel: "…", start: 257, end: 481, minutes: 4, why: "…" }
```
The facade reads "Watch · 4 min from 4:17 to 8:01" and links "Open on YouTube" (`watch?v=ID&t=257s`). Pages
opened from disk (`file://`) open YouTube in a new tab instead of embedding (embeds need an http(s) referrer).
Offline or a failed thumbnail shows a neutral title card. A playing video keeps playing when the page
re-renders (quiz answers, practice ticks, lens changes).

**Lesson page.** The right rail now shows the lesson's `terms` as "Key words" (or the `goal` if there are no
terms); the recap appears once, at the end. The Analyst / Builder lens sits above the tips it filters ("Tips
for"). Lesson-map pills scroll without changing the `#lesson=` link. Search also matches goals, idea titles,
headlines and jargon terms, so write terms the way a learner would type them.

## Kit notes (website, round 3)

All changes are automatic and backward compatible: no data has to change, and `node tools/validate-visuals.mjs`
stays green. What each one means for content, with the lessons that benefit most:

**Code wraps instead of scrolling.** Long code lines now soft-wrap with a hanging indent (the wrapped part sits under
the line's own text, two characters further in), on desktop and phones, in lesson visuals and compare panes (io
boxes wrap too, without the indent). The line number stays on the first part, so `notes[].line` still counts source lines. On a 390px phone
a code line shows about 32 characters before it wraps (about 30 on a line with a note marker), so a line of up to
about 30 characters stays on one line; longer lines are fine but read best when they break at a space. Keep
paths and commands on lines of their own (`python3 .claude/hooks/guard_raw.py`) rather than inside a long JSON line.
```js
{ kind: "code", lang: "json", code: "\"command\":\n  \"python3 .claude/hooks/guard_raw.py\"", notes: [{ line: 2, text: "The script that blocks the write" }] }
```

**Transforms stack when a table would be squeezed.** Before / op / after now stack (one column) when either side
is a table with 4+ columns, **or** 3 columns whose widest row is over about 30 characters, **or** when a table is
measured to overflow its pane on screen (checked live, remembered across re-renders). `stack: true` forces stacking;
`stack: false` asks for side by side but a clipped table still stacks. BEFORE and AFTER captions now line up at the
top; only the operation chip is vertically centred.

**Tables break snake_case.** In a wrapping text column, `competitor_switch` may break after the underscore
(`competitor_` / `switch`) on narrow screens instead of forcing a sideways scroll. Number columns never wrap. Below
about 520px a **row** tag (`highlight: [{ row: 0, tag: "fix first" }]`) moves under the row's first cell instead of
taking its own trailing column, so a 4-column table with a row tag fits a phone (9.3 "Reading it as numbers"). Five
columns still need a sideways scroll at 390px; keep phone-critical tables to 4 short columns. The
"Swipe sideways" hint is shown only on touch screens; mouse users see "Scroll sideways to see every column".

**Sim outputs.** Exactly 3 outputs: two tiles on top and the third full width, or 3 across when the output panel
is wider than about 480px (no empty slot). 4 outputs show as 2 x 2; keep each label to about 2 words then
(`Cost per run`, not `Total cost per run after caching`). `tone: "neutral"` now renders as a live result (paper
background, normal heading ink, clear border), so use it for a plain number that is neither good nor bad
(5.2 `Chi-square score`).

**Inline code paths.** A backtick chip longer than 32 characters breaks after each `/`
(`postgres://analytics_safe/schema.json`), so long URLs and paths no longer run off a phone screen.

**Knowledge checks are shuffled by the page.** Options are shown in a fixed per-lesson order computed from the
lesson id, so the correct answer lands on A, B or C without editing data. Keep writing `answerIdx` against the order
in the data file; you do not need to move right answers by hand any more. Write wrong options as believable
mistakes about the same length as the right one, because position no longer gives the answer away.

**Feedback is announced.** Classify answers, quiz answers and sim results are read out through one page-level live
region, so screen-reader users hear "Right. ..." or "Not quite. ..." after each pick. Nothing to do in data;
just keep `why` texts self-contained (they are read without the item text).

**Zoom view.** "Tap to enlarge" opens centred on the drawing, and portrait phones get an extra zoom step that fills
the screen height. Scenario tabs accept Arrow keys plus Home / End.

**Navigation.** The URL now follows the learner (`#lesson=4.2`), Back steps between lessons, and a `theme=` in a
link is applied once and then dropped. A video that was playing does not auto-start when the learner comes back to
the lesson; it shows its play button again.

**Right rail.** On wide screens the "Key words (from above)" rail card appears only after the inline jargon buster
has scrolled out of view, so the same words are never shown twice side by side.

## Kit notes (website, round 4)

Backward compatible: no data has to change, and the validator stays green. New optional keys are listed with the
lessons that should use them.

**Sim bars can turn red or green (`goodIf` / `badIf`).** A sim bar accepts the same comparison suffixes as an
output; the bar's value and fill switch to the good or bad colour. A bar without either whose `expr` is just an
output key (`expr: "cached"`) now inherits that output's state automatically, so a red "Watch out" card never sits
next to a green bar. Use explicit conditions when the bar is computed differently from any output.
```js
bars: [
  { label: "No caching", expr: "plain", tone: "neutral", prefix: "$", decimals: 2 },
  { label: "With cache_control", expr: "cached", tone: "teal", badIf: "> plain", prefix: "$", decimals: 2 }
]
```

**Horizontal layers never show an empty segment.** Every segment keeps a minimum width (about 30px, less only when
there are many segments on a phone). When the label does not fit, the segment shows its optional `short` text
(8 characters or fewer), otherwise its number; the legend under the bar now numbers every item, so "2" in the bar
matches "2 Summary" below. Give tiny shares a short label:
```js
{ kind: "layers", orientation: "horizontal", items: [
  { label: "System + tools", short: "Sys", sub: "15K", size: 15, tone: "violet" },
  { label: "Summary", short: "2K", sub: "2K", size: 2, tone: "teal" },
  { label: "Free", sub: "158K", size: 158, tone: "neutral" } ] }
```

**Flow node labels keep whole words.** Labels wrap only between words; a single word wider than its node
hyphenates (`Spread-sheet`) instead of splitting at a random letter. Rows of 5 nodes use a slightly smaller label
(0.84rem). Still keep labels to about 14 characters, and prefer two short words over one long one
(`Excel sheet`, not `Spreadsheet`) in 5-node rows.

**Short inline code never splits.** Any backtick chip of 16 characters or fewer stays on one line even when it has a
space (`claude -p`, `exit 2`, `--max-turns 8`). Longer chips with spaces wrap as before.

**Phones and tablets.** Below 1220px the right rail (lesson map + key words) is hidden; the hero's lesson-map
pills do that job, and the pager is the last thing on the page. On phones the pager stacks and the
"Mark Complete & Continue" button is full width.

## Kit notes (website, round 5)

Backward compatible; no data has to change and the validator stays green. Everything from round 4 (sim bar
`goodIf` / `badIf` and auto-inherit, horizontal-layer `short`, whole-word node labels, short code chips that never
split, hidden right rail below 1220px) is live and is used by the kit samples at `index.html#view=kit`.

**Full-width sim tiles carry their status inline.** When a sim tile has a row to itself (the third of 3 outputs on a
phone or narrow panel, or a sim with a single output), "Good" / "Watch out" sits to the right of the number instead
of on a reserved empty line, so the tile is only as tall as its content. An output with neither `goodIf` nor `badIf`
never reserves a status line at all. Nothing to change in data. Tip: when one output flags impossible inputs
(9.1 `rest` with `badIf: "< 0"`), make its siblings agree, so no tile says "Good" next to a "Watch out". A
condition's right-hand side may be any expression, including a ternary in parentheses:
```js
{ key: "rest", label: "Left for Router + Answer", expr: "100 - metric - sql", unit: "%", decimals: 0, tone: "neutral", badIf: "< 0" },
// bad when shares overflow 100%, otherwise bad above 75% of today's error rate
{ key: "afterSql", label: "If SQL writer were perfect", expr: "err * (1 - sql / 100)", unit: "%", decimals: 1,
  badIf: "> (metric + sql > 100 ? -1 : err * 0.75)", goodIf: "<= err * 0.5" }
```
(`badIf` is checked before `goodIf`, so the tile and any bar showing `afterSql` turn red together.)

**Pager on phones.** The previous-lesson title no longer widens the pager card at 360px; the "Mark Complete &
Continue" button now stays inside the card padding at every width.
