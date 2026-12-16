/* Module 4 visual lessons: verified SQL, query performance and spreadsheet/BI grain.
 * Schema: docs/VISUAL_CONTRACT.md. Validate: node tools/validate-visuals.mjs --lessons 4.1,4.2,4.3
 * Worked numbers are internally consistent: 1,604 orders / $96,240.00 baseline (fan-out x3 -> 4,812 rows,
 * $288,720); Simpson's example 1,200/40,000 = 3.0% -> 670/15,000 = 4.5% while both segments fall;
 * BigQuery on-demand price $6.25 per TiB scanned. */

/* ---------- 4.1 svg: reconcile like a balance scale (balanced or tipped; wide or phone) ---------- */
const M4_BALANCE = (opts) => {
  const { narrow, bad } = opts;
  const rows = bad ? "4,812 rows" : "1,604 rows";
  const rev = bad ? "$288,720.00" : "$96,240.00";
  const head = bad ? "Tipped: difference is not 0" : "Balanced: difference = 0";
  const tone = bad ? "bad" : "good";
  const rowMath = bad ? "4,812 − 1,604 = 3,208" : "1,604 − 1,604 = 0";
  const revMath = bad ? "$288,720 − $96,240" : "$96,240.00 − $96,240.00";
  const revDiff = bad ? "= $192,480.00" : "= $0.00";
  const verdict = bad ? "Not zero: stop and fix the join" : "Both zero: safe to share";
  /* geometry: wide = scale on the left, math panel on the right; narrow = scale on top, panel below */
  const g = narrow
    ? { W: 360, H: 512, cx: 180, bx0: 24, bx1: 336, by: 56, lx: 90, rx: 270, pw: 164, ph: 112, py: 112, post: 262, tilt: 22,
        panel: [12, 290, 336, 210], tx: 30, ty: 290 }
    : { W: 720, H: 300, cx: 206, bx0: 40, bx1: 372, by: 57, lx: 106, rx: 306, pw: 172, ph: 120, py: 116, post: 272, tilt: 22,
        panel: [432, 40, 272, 212], tx: 452, ty: 40 };
  const d = bad ? g.tilt : 0;
  const beamY = (x) => g.by + (bad ? (x - g.cx) / (g.bx1 - g.cx) * 16 : 0);
  const pan = (x, dy, cls, name, sub, label) => {
    const top = g.py + dy, x0 = x - g.pw / 2;
    return `
  <path class='vk-line' d='M${x} ${beamY(x).toFixed(1)} L ${x0 + 30} ${top} M${x} ${beamY(x).toFixed(1)} L ${x0 + g.pw - 30} ${top}' fill='none' stroke-width='1.5'/>
  <rect class='vk-f-soft-${cls} vk-s-${cls}' x='${x0}' y='${top}' width='${g.pw}' height='${g.ph}' rx='14' stroke-width='2'/>
  <text class='vk-t-${cls}' x='${x}' y='${top + 26}' text-anchor='middle' font-size='16' font-weight='700'>${name}</text>
  <text class='vk-t-muted' x='${x}' y='${top + 46}' text-anchor='middle' font-size='14'>${sub}</text>
  <text class='vk-t' x='${x}' y='${top + 74}' text-anchor='middle' font-size='18' font-weight='700'>${label[0]}</text>
  <text class='vk-t' x='${x}' y='${top + 100}' text-anchor='middle' font-size='18' font-weight='700'>${label[1]}</text>`;
  };
  const [px, py, pw, ph] = g.panel;
  return `<svg viewBox='0 0 ${g.W} ${g.H}' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t-${tone}' x='${g.cx}' y='28' text-anchor='middle' font-size='18' font-weight='700'>${head}</text>
  <rect class='vk-f-soft-neutral vk-s-neutral' x='${g.cx - 7}' y='${g.by + 6}' width='14' height='${g.post - g.by - 6}' rx='4' stroke-width='1.5'/>
  <rect class='vk-f-neutral' x='${g.cx - 40}' y='${g.post - 2}' width='80' height='14' rx='7'/>
  <path class='vk-s-neutral' d='M${g.bx0} ${beamY(g.bx0).toFixed(1)} L ${g.bx1} ${beamY(g.bx1).toFixed(1)}' fill='none' stroke-width='10' stroke-linecap='round'/>
  <circle class='vk-f-primary' cx='${g.cx}' cy='${g.by}' r='10'/>
  ${pan(g.lx, -d, "teal", "Baseline", "orders table", ["1,604 rows", "$96,240.00"])}
  ${pan(g.rx, d, "violet", "Final query", "after all joins", [rows, rev])}
  <rect class='vk-paper vk-s-${tone}' x='${px}' y='${py}' width='${pw}' height='${ph}' rx='14' stroke-width='2'/>
  <text class='vk-t-muted' x='${px + 20}' y='${py + 32}' font-size='14'>Rows: final − baseline</text>
  <text class='vk-t${bad ? "-bad" : ""}' x='${px + 20}' y='${py + 60}' font-size='20' font-weight='700'>${rowMath}</text>
  <text class='vk-t-muted' x='${px + 20}' y='${py + 100}' font-size='14'>Revenue: final − baseline</text>
  <text class='vk-t' x='${px + 20}' y='${py + 128}' font-size='17' font-weight='700'>${revMath}</text>
  <text class='vk-t-${tone}' x='${px + 20}' y='${py + 160}' font-size='22' font-weight='700'>${revDiff}</text>
  <text class='vk-t-${tone}' x='${px + 20}' y='${py + 192}' font-size='14' font-weight='700'>${verdict}</text>
</svg>`;
};
const M4_SVG_BALANCE = M4_BALANCE({ narrow: false, bad: false });
const M4_SVG_BALANCE_N = M4_BALANCE({ narrow: true, bad: false });
const M4_SVG_TIPPED = M4_BALANCE({ narrow: false, bad: true });
const M4_SVG_TIPPED_N = M4_BALANCE({ narrow: true, bad: true });

/* ---------- 4.2 svg: partition pruning, one block per day (18 drawn, the rest summarized) ---------- */
const M4_PARTS = (narrow) => {
  const n = narrow ? 10 : 18, step = narrow ? 24 : 22, bw = narrow ? 20 : 18, x0 = narrow ? 16 : 40;
  const row = (y, cls, hi, hiCls) => Array.from({ length: n }, (_, i) =>
    `<rect class='${i === hi ? hiCls : cls}' x='${x0 + i * step}' y='${y}' width='${bw}' height='36' rx='4' stroke-width='1.5'/>`).join("");
  const endX = x0 + n * step + 6, more = 730 - n;
  if (!narrow) return `<svg viewBox='0 0 720 278' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t-bad' x='40' y='30' font-size='16' font-weight='700' font-family='monospace'>WHERE DATE(event_ts) = '2026-11-01'</text>
  ${row(46, "vk-f-soft-bad vk-s-bad", -1, "")}
  <text class='vk-t-bad' x='${endX}' y='70' font-size='15' font-weight='700'>… + ${more} more days, all read</text>
  <text x='40' y='110' font-size='15'><tspan class='vk-t-bad' font-weight='700'>730 days read.</tspan><tspan class='vk-t'> Wrapped column: no pruning.</tspan></text>
  <text class='vk-t-good' x='40' y='150' font-size='16' font-weight='700' font-family='monospace'>WHERE event_ts &gt;= '2026-11-01'</text>
  <text class='vk-t-good' x='78' y='172' font-size='16' font-weight='700' font-family='monospace'>AND event_ts &lt; '2026-11-02'</text>
  ${row(188, "vk-f-soft-neutral", 0, "vk-f-good vk-s-good")}
  <text class='vk-t-muted' x='${endX}' y='212' font-size='15'>… + ${more} more days, all skipped</text>
  <text class='vk-t-good' x='49' y='244' text-anchor='middle' font-size='13' font-weight='700'>Nov 1</text>
  <text x='40' y='268' font-size='15'><tspan class='vk-t-good' font-weight='700'>1 day read.</tspan><tspan class='vk-t'> Raw range: the engine jumps to one day.</tspan></text>
</svg>`;
  return `<svg viewBox='0 0 360 352' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t-bad' x='16' y='24' font-size='15' font-weight='700' font-family='monospace'>WHERE DATE(event_ts)</text>
  <text class='vk-t-bad' x='34' y='44' font-size='15' font-weight='700' font-family='monospace'>= '2026-11-01'</text>
  ${row(58, "vk-f-soft-bad vk-s-bad", -1, "")}
  <text class='vk-t-bad' x='${endX}' y='75' font-size='14' font-weight='700'>+ ${more}</text>
  <text class='vk-t-bad' x='${endX}' y='92' font-size='14' font-weight='700'>more</text>
  <text class='vk-t-bad' x='16' y='122' font-size='15' font-weight='700'>730 days read.</text>
  <text class='vk-t' x='16' y='142' font-size='15'>Wrapped column: no pruning.</text>
  <text class='vk-t-good' x='16' y='184' font-size='15' font-weight='700' font-family='monospace'>WHERE event_ts &gt;= '2026-11-01'</text>
  <text class='vk-t-good' x='34' y='204' font-size='15' font-weight='700' font-family='monospace'>AND event_ts &lt; '2026-11-02'</text>
  ${row(218, "vk-f-soft-neutral", 0, "vk-f-good vk-s-good")}
  <text class='vk-t-muted' x='${endX}' y='235' font-size='14'>+ ${more}</text>
  <text class='vk-t-muted' x='${endX}' y='252' font-size='14'>skipped</text>
  <text class='vk-t-good' x='26' y='274' text-anchor='middle' font-size='13' font-weight='700'>Nov 1</text>
  <text class='vk-t-good' x='16' y='308' font-size='15' font-weight='700'>1 day read.</text>
  <text class='vk-t' x='16' y='328' font-size='15'>Raw range: the engine jumps to one day.</text>
</svg>`;
};
const M4_SVG_PARTITIONS = M4_PARTS(false);
const M4_SVG_PARTITIONS_N = M4_PARTS(true);

/* =====================================================================
 * 4.1 The 6-Step Verified Analytics Loop & Silent SQL Traps
 * ===================================================================== */
VISUAL_LESSONS["4.1"] = {
  goal: "Catch the three SQL bugs that run without errors but report wrong numbers, and prove totals before you share.",
  hook: "The query ran in 2 seconds with no errors. It says revenue is $288,720. Finance says $96,240. Who is right?",
  terms: [
    { term: "grain", plain: "what one row means: one order, one item, one day" },
    { term: "fan-out", plain: "rows multiplying after a join to a many-row table" },
    { term: "CTE", plain: "a named sub-query step, written WITH name AS (...)" },
    { term: "calendar spine", plain: "a table with every date, so empty periods still appear" },
    { term: "Simpson's paradox", plain: "every group gets worse, yet the total looks better" },
    { term: "reconcile", plain: "prove your result matches a trusted total, to the cent" }
  ],
  bigPicture: {
    kind: "flow",
    layout: "row",
    title: "Six habits before you share a number",
    nodes: [
      { id: "p", label: "Profile", sub: "rows, keys, dates, nulls", icon: "search", tone: "info" },
      { id: "b", label: "Lock baseline", sub: "totals before any join", icon: "lock", tone: "teal" },
      { id: "a", label: "Pre-aggregate", sub: "children to 1 row/key", icon: "compress", tone: "violet" },
      { id: "r", label: "Reconcile", sub: "difference must be 0", icon: "scale", tone: "warn" },
      { id: "d", label: "Decompose", sub: "split by segment", icon: "split", tone: "pink" },
      { id: "n", label: "Narrate", sub: "short decision brief", icon: "message", tone: "good" }
    ],
    steps: [
      { focus: ["p", "b", "a", "r", "d", "n"], say: "Six habits turn a fast, AI-written query into a number you can defend." },
      { focus: ["p"], say: "Profile `orders`: 1,604 rows, 1,604 distinct order IDs, dates Jan 1 to Mar 31, no null totals." },
      { focus: ["b"], say: "Lock the baseline before any join: revenue = $96,240.00. Write it down." },
      { focus: ["a"], say: "Collapse child tables (items, promos) to one row per order in a CTE, then LEFT JOIN." },
      { focus: ["r"], say: "Reconcile: still 1,604 rows and $96,240.00 after the joins. The difference must be exactly 0." },
      { focus: ["d"], say: "Decompose: split by channel and device to see which segment drives the change." },
      { focus: ["n"], say: "Narrate: the number, how you checked it, and the decision it supports, in a few lines." }
    ]
  },
  concepts: [
    {
      title: "Join fan-out",
      headline: "Joining one order to its 3 promo codes copies the order 3 times, so `SUM` counts its revenue 3 times.",
      visual: {
        kind: "transform",
        title: "What an INNER JOIN does to orders",
        before: {
          kind: "table", columns: ["order", "revenue"],
          rows: [["A-7", "$80"], ["B-2", "$40"]]
        },
        op: { label: "INNER JOIN promos", sub: "A-7 has 3 codes, B-2 none", icon: "merge" },
        after: {
          kind: "table", columns: ["order", "promo", "revenue"],
          rows: [["A-7", "SPRING", "$80"], ["A-7", "FREESHIP", "$80"], ["A-7", "VIP5", "$80"], ["B-2", "none", "dropped"]],
          highlight: [
            { row: 0, col: 2, tone: "bad" }, { row: 1, col: 2, tone: "bad" }, { row: 2, col: 2, tone: "bad" },
            { row: 3, tone: "warn" }
          ]
        },
        caption: "True revenue: $120. After the join, SUM gives $240: A-7 counted 3 times, B-2 dropped."
      },
      example: {
        kind: "sim",
        title: "Try it: fan-out with your numbers",
        inputs: [
          { key: "orders", label: "Orders (each worth $50)", min: 100, max: 5000, step: 100, value: 1000 },
          { key: "promos", label: "Promo codes per promo order", min: 1, max: 4, step: 1, value: 2 },
          { key: "zero", label: "Orders with no promo", min: 0, max: 80, step: 10, value: 30, unit: "%" }
        ],
        outputs: [
          { key: "actual", label: "True revenue", expr: "orders * 50", prefix: "$", decimals: 0, tone: "neutral" },
          { key: "joined", label: "SUM after join", expr: "round(orders * (100 - zero) / 100 * promos * 50)", prefix: "$", decimals: 0, badIf: "!= actual" },
          { label: "Rows after join", expr: "round(orders * (100 - zero) / 100 * promos)", decimals: 0, badIf: "!= orders" },
          { label: "Distinct orders", expr: "round(orders * (100 - zero) / 100)", decimals: 0, goodIf: "== orders", badIf: "< orders" }
        ],
        presets: [
          { label: "1 promo each", values: { promos: 1, zero: 0 } },
          { label: "Typical mix", values: { promos: 2, zero: 30 } },
          { label: "Bugs cancel out", values: { promos: 2, zero: 50 } }
        ],
        explain: "Promo orders are copied once per code; no-promo orders vanish. Try \"Bugs cancel out\": revenue and row count both match, yet distinct orders show half are gone."
      },
      analogy: "Like photocopying an $80 receipt once for every coupon stapled to it, then adding up all the copies.",
      pitfall: "Checking only that the query runs. Compare `COUNT(*)` with `COUNT(DISTINCT order_id)` after every join.",
      sectionIdx: 0
    },
    {
      title: "Missing months break LAG",
      headline: "If October had zero events, `GROUP BY month` skips it, and `LAG` quietly compares November with September.",
      visual: {
        kind: "compare",
        title: "Monthly active users, with a quiet October",
        left: {
          label: "Avoid", tone: "bad", title: "GROUP BY the events table",
          body: {
            kind: "table", columns: ["month", "active", "LAG"],
            rows: [["Sep", "1,200", "null"], ["Nov", "900", "1,200"]],
            highlight: [{ row: 1, col: 2, tone: "bad", tag: "that's Sep" }]
          },
          note: "October had no events, so its row vanished."
        },
        right: {
          label: "Do this", tone: "good", title: "Calendar spine first",
          body: {
            kind: "table", columns: ["month", "active", "LAG"],
            rows: [["Sep", "1,200", "null"], ["Oct", "0", "1,200"], ["Nov", "900", "0"]],
            highlight: [{ row: 1, col: 1, tone: "good", tag: "kept" }]
          },
          note: "Every month exists, so LAG compares true neighbors."
        },
        verdict: "Build the list of months first, then LEFT JOIN your counts onto it."
      },
      example: {
        kind: "code",
        title: "The calendar-spine pattern (Postgres, DuckDB)",
        lang: "sql",
        code: "WITH months AS (\n  SELECT m::date AS month\n  FROM generate_series(\n    DATE '2026-09-01',\n    DATE '2026-11-01',\n    INTERVAL '1 month') t(m)\n),\ncounts AS (\n  SELECT\n    DATE_TRUNC('month', ts)\n      ::date AS month,\n    COUNT(DISTINCT user_id)\n      AS mau\n  FROM events\n  GROUP BY 1\n)\nSELECT s.month,\n  COALESCE(c.mau, 0) AS mau,\n  LAG(COALESCE(c.mau, 0))\n    OVER (ORDER BY s.month)\n    AS prev\nFROM months s\nLEFT JOIN counts c\n  ON c.month = s.month\nORDER BY s.month;",
        notes: [
          { line: 1, text: "The spine: one row for every month, even empty ones.", tone: "info" },
          { line: 18, text: "COALESCE turns a missing month into 0 (mau = monthly active users)." },
          { line: 19, text: "LAG now compares true neighbors: Oct with Sep, Nov with Oct.", tone: "good" },
          { line: 23, text: "LEFT JOIN keeps every spine row, even with no events." }
        ]
      },
      analogy: "Like a diary that skips blank days: reading it back, Wednesday seems to come right after Monday.",
      pitfall: "Running `LAG` or growth rates straight on a `GROUP BY`. Empty periods disappear without any warning."
    },
    {
      title: "Simpson's paradox",
      headline: "Desktop and mobile conversion both fell, yet the blended rate rose, because the low-converting traffic shrank.",
      visual: {
        kind: "table",
        title: "Both segments down, total up",
        columns: ["Segment", "Week 1", "Week 2", "Trend"],
        rows: [
          ["Desktop", "6.0%", "5.8%", "down"],
          ["Mobile", "2.0%", "1.8%", "down"],
          ["Blended", "3.0%", "4.5%", "up"]
        ],
        highlight: [
          { row: 0, col: 3, tone: "bad" },
          { row: 1, col: 3, tone: "bad" },
          { row: 2, col: 2, tone: "warn" }, { row: 2, col: 3, tone: "warn" }
        ],
        note: "Blended = all orders / all visits: 1,200 / 40,000 in week 1, 670 / 15,000 in week 2. Orders actually fell 44%."
      },
      example: {
        kind: "scenarios",
        title: "Why: the traffic mix changed",
        prompt: "Switch weeks and watch mobile's share of visits shrink.",
        options: [
          {
            label: "Week 1", tone: "info",
            visual: {
              kind: "layers", orientation: "horizontal",
              items: [
                { label: "Desktop", sub: "10,000 visits at 6.0%", size: 10, tone: "info" },
                { label: "Mobile", sub: "30,000 visits at 2.0%", size: 30, tone: "pink" }
              ]
            },
            verdict: "Mobile is 75% of visits, so the blend sits near mobile's low rate: 1,200 / 40,000 = 3.0%."
          },
          {
            label: "Week 2", tone: "warn",
            visual: {
              kind: "layers", orientation: "horizontal",
              items: [
                { label: "Desktop", sub: "10,000 visits at 5.8%", size: 10, tone: "info" },
                { label: "Mobile", sub: "5,000 visits at 1.8%", size: 5, tone: "pink" }
              ]
            },
            verdict: "Mobile ads paused: mobile drops to 33% of visits, so the blend jumps to 670 / 15,000 = 4.5%, though both rates fell."
          }
        ]
      },
      analogy: "Like a class average rising after the weakest students transfer out, even though every remaining student scored lower.",
      pitfall: "Reporting only the blended rate. Always show each segment's rate and its share of traffic."
    },
    {
      title: "Reconcile to $0.00",
      headline: "Before sharing, prove two numbers match the untouched table: the row count and the revenue. The difference must be exactly zero.",
      visual: {
        kind: "scenarios",
        title: "Balance the books",
        prompt: "Same baseline, two versions of the final query. Which one can you share?",
        options: [
          {
            label: "Buggy join", tone: "bad",
            visual: {
              kind: "svg",
              svg: M4_SVG_TIPPED,
              svgNarrow: M4_SVG_TIPPED_N,
              alt: "A tipped balance scale. Left pan: baseline orders table, 1,604 rows and $96,240.00. Right pan, sinking: the final query, 4,812 rows and $288,720.00. Rows: 4,812 minus 1,604 is 3,208. Revenue: $288,720 minus $96,240 is $192,480. Not zero: stop and fix the join."
            },
            verdict: "3,208 extra rows and $192,480 extra revenue: the INNER JOIN fanned out. Stop and fix."
          },
          {
            label: "Fixed join", tone: "good",
            visual: {
              kind: "svg",
              svg: M4_SVG_BALANCE,
              svgNarrow: M4_SVG_BALANCE_N,
              alt: "A balanced scale. Left pan: baseline orders table, 1,604 rows and $96,240.00. Right pan: the final query after all joins, 1,604 rows and $96,240.00. Rows: 1,604 minus 1,604 is 0. Revenue difference: $0.00, so it is safe to share."
            },
            verdict: "Pre-aggregated promos, then LEFT JOIN: both differences are exactly zero. Safe to share."
          }
        ]
      },
      example: {
        kind: "code",
        title: "The reconciliation check",
        lang: "sql",
        code: "-- promo_counts: 1 row per order\n-- (order_id, n_promos)\nWITH joined AS (\n  SELECT o.order_id, o.revenue,\n    p.n_promos\n  FROM orders o\n  LEFT JOIN promo_counts p\n    ON p.order_id = o.order_id\n),\nbase AS (\n  SELECT COUNT(*) AS n,\n    SUM(revenue) AS rev\n  FROM orders),\npost AS (\n  SELECT COUNT(*) AS n,\n    SUM(revenue) AS rev\n  FROM joined)\nSELECT\n  post.n - base.n AS row_diff,\n  post.rev - base.rev\n    AS rev_diff\nFROM base, post;\n-- Both must be 0, or stop.",
        notes: [
          { line: 5, text: "The promo count rides along as one number per order, not as copied rows." },
          { line: 7, text: "LEFT JOIN onto one-row-per-order data keeps every order exactly once.", tone: "info" },
          { line: 19, text: "Row difference: 0 means no fan-out and no dropped orders." },
          { line: 20, text: "Revenue difference: must be $0.00, to the cent.", tone: "good" }
        ]
      },
      analogy: "Like balancing a checkbook: if your total is off by even a cent, you find out why before you spend.",
      pitfall: "Trusting a total because it \"looks about right\". A tripled number can still look plausible.",
      sectionIdx: 1
    }
  ],
  tryIt: {
    kind: "classify",
    title: "Name that trap",
    prompt: "Each line is a symptom from a real report. Which silent bug caused it?",
    buckets: [
      { id: "join", label: "Bad join", tone: "primary" },
      { id: "gap", label: "Missing periods", tone: "teal" },
      { id: "mix", label: "Mix shift", tone: "violet" }
    ],
    items: [
      { text: "Revenue doubled right after joining the shipments table", bucket: "join", why: "Orders with 2 shipments were copied twice. Aggregate shipments per order first." },
      { text: "`COUNT(*)` is 4,812 but distinct order IDs are 1,604", bucket: "join", why: "3 rows per order: the join fanned out, so every order is counted 3 times." },
      { text: "Every region's margin fell, yet company margin rose", bucket: "mix", why: "Sales shifted toward higher-margin regions. Check each region's share, not just the blend." },
      { text: "Weekly chart has no row for the outage week", bucket: "gap", why: "Zero-event weeks vanish from GROUP BY. Join to a calendar spine and COALESCE to 0." },
      { text: "LAG says March fell 50%, but February had no sales", bucket: "gap", why: "February's row is missing, so LAG compared March with January." },
      { text: "Conversion rose right after a weak ad channel paused", bucket: "mix", why: "Fewer low-converting visits lift the blended rate even if no segment improved." },
      { text: "Customer count after the join is lower than before", bucket: "join", why: "An INNER JOIN dropped customers with no matching rows. Use LEFT JOIN." }
    ]
  },
  tips: {
    analyst: "Run `COUNT(*)` and `COUNT(DISTINCT key)` before and after every join. If they differ, you have fan-out; if the key count drops, rows vanished.",
    builder: "Make the agent prove totals: block the final answer unless row and revenue differences are both 0."
  },
  recap: [
    { icon: "merge", text: "Pre-aggregate child tables, then LEFT JOIN. Never sum across fan-out." },
    { icon: "calendar", text: "Join counts onto a calendar spine so empty periods show up as 0." },
    { icon: "scale", text: "Reconcile rows and revenue to the baseline before you share." }
  ]
};

/* =====================================================================
 * 4.2 SQL Performance (EXPLAIN ANALYZE) & Non-CLI Excel/BI Verification
 * ===================================================================== */
VISUAL_LESSONS["4.2"] = {
  goal: "Make slow queries fast by filtering raw columns, and catch the same grain bugs in Excel and BI tools.",
  hook: "In Postgres, two queries return the same rows: one checks 730 days of data, the other one day. Only the WHERE clause differs.",
  terms: [
    { term: "SARGable", plain: "a filter the database can answer using an index or partitions" },
    { term: "partition pruning", plain: "skipping whole chunks of a table that cannot match" },
    { term: "EXPLAIN", plain: "asks the database to show its plan for a query" },
    { term: "LOD expression", plain: "a Tableau formula that fixes a value at a chosen level" },
    { term: "SUBTOTAL(109, ...)", plain: "a sum that skips hidden and filtered-out rows" }
  ],
  bigPicture: {
    kind: "flow",
    layout: "row",
    title: "The journey of one number",
    nodes: [
      { id: "w", label: "Warehouse SQL", sub: "fast and grain-safe", icon: "database", tone: "info" },
      { id: "x", label: "Excel sheet", sub: "SUMIFS, SUBTOTAL", icon: "table", tone: "teal" },
      { id: "b", label: "BI dashboard", sub: "LOD locks grain", icon: "chart", tone: "violet" },
      { id: "s", label: "S.P.O.T. check", sub: "four quick tests", icon: "shield", tone: "warn" },
      { id: "d", label: "Decision", sub: "a number you trust", icon: "flag", tone: "good" }
    ],
    steps: [
      { focus: ["w", "x", "b", "s", "d"], say: "A number travels from the warehouse to a spreadsheet to a dashboard. A bug at any hop reaches the decision." },
      { focus: ["w"], say: "In SQL, filter raw columns so the scan stays small, and keep joins at the right grain." },
      { focus: ["x"], say: "In Excel, `XLOOKUP` grabs one row. Use `SUMIFS` when a key has many rows." },
      { focus: ["b"], say: "In Tableau or Power BI, lock order-level values with an LOD so item rows can't multiply them." },
      { focus: ["s"], say: "Before sending, run S.P.O.T.: Sample IDs, Peer check, Order of magnitude, Test boundary dates." },
      { focus: ["d"], say: "Now the decision rests on a number you can defend." }
    ]
  },
  concepts: [
    {
      title: "Filter the raw column",
      headline: "In Postgres, wrapping the column in a function like `DATE(event_ts)` hides it from both the index and partition pruning, so every day gets checked.",
      visual: {
        kind: "svg",
        title: "Which days does Postgres read?",
        svg: M4_SVG_PARTITIONS,
        svgNarrow: M4_SVG_PARTITIONS_N,
        alt: "Day-blocks of a Postgres table partitioned by day, newest first, with 730 days in total. With WHERE DATE(event_ts) = '2026-11-01', every one of the 730 days is read. With a range on event_ts from Nov 1 to Nov 2, only the Nov 1 block is read and the rest are skipped.",
        caption: "Each block is one day; 730 days in total, newest first. BigQuery can prune `DATE()`, but a raw range prunes everywhere."
      },
      example: {
        kind: "compare",
        title: "Same rows back, very different work",
        left: {
          label: "Avoid", tone: "bad", title: "Function on the column, SELECT *",
          body: { kind: "code", lang: "sql", code: "SELECT *\nFROM analytics.events\nWHERE DATE(event_ts)\n  = '2026-11-01';", notes: [] },
          note: "Postgres checks every row; all columns come back."
        },
        right: {
          label: "Do this", tone: "good", title: "Range on the raw column",
          body: { kind: "code", lang: "sql", code: "SELECT user_id, event_ts\nFROM analytics.events\nWHERE event_ts\n  >= '2026-11-01'\n  AND event_ts\n  < '2026-11-02';", notes: [] },
          note: "Jumps to one day; only two columns."
        },
        verdict: "Same rows. The raw range works in every engine, and naming columns cuts the bytes a columnar warehouse reads."
      },
      analogy: "Like a phone book: finding \"Smith\" is instant, but finding names whose third letter is \"i\" means reading every page.",
      pitfall: "Wrapping the column, as in `YEAR(created_at) = 2026`. Use a range: from Jan 1, 2026 up to, not including, Jan 1, 2027.",
      sectionIdx: 0
    },
    {
      title: "Let Claude read the plan",
      headline: "Paste the slow query and its `EXPLAIN` plan (never customer rows). Claude spots the full scan and rewrites the filter.",
      visual: {
        kind: "io",
        title: "A plan, read by Claude",
        input: { label: "EXPLAIN, indexed table", lang: "sql", text: "EXPLAIN SELECT * FROM events\nWHERE DATE(event_ts)\n  = '2026-11-01';\n\nSeq Scan on events\n  rows=250000 width=64\n  Filter: date(event_ts)\n    = '2026-11-01'::date" },
        process: { label: "Claude reads the plan", icon: "search" },
        output: { label: "Diagnosis + fix", lang: "text", tone: "good", text: "Seq Scan: every row is checked, because date() hides event_ts from its index.\n\nFix:\nWHERE event_ts >= '2026-11-01'\n  AND event_ts <  '2026-11-02'\n\nRe-run EXPLAIN: the plan should now use the event_ts index." }
      },
      example: {
        kind: "code",
        title: "A prompt that works",
        lang: "text",
        code: "Here is a slow Postgres\nquery and its EXPLAIN output.\n1. Where does index use or\n   partition pruning break?\n2. Rewrite the filters so\n   they are SARGable.\n3. Keep the output columns\n   and row grain identical.\nDo not run anything. Return\nthe SQL and a short reason.\n\n<query>\n...paste the SQL...\n</query>\n<plan>\n...paste the EXPLAIN output...\n</plan>",
        notes: [
          { line: 1, text: "Share the SQL and the plan only, never customer rows.", tone: "warn" },
          { line: 5, text: "Name the fix you want: SARGable filters." },
          { line: 7, text: "Guard the result: same columns, same grain.", tone: "good" }
        ]
      },
      analogy: "Like asking a GPS for the route before driving: `EXPLAIN` shows the plan without making the trip.",
      pitfall: "`EXPLAIN ANALYZE` really runs the query. On a huge table, start with plain `EXPLAIN`."
    },
    {
      title: "Lookups grab only one row",
      headline: "`XLOOKUP` returns only the first matching row. If order A-7 has 3 refunds, you see 1. `SUMIFS` adds them all.",
      visual: {
        kind: "transform",
        title: "Pulling refunds into the Orders tab",
        before: {
          kind: "table", columns: ["order", "date", "refund"],
          rows: [["A-7", "Mar 2", "$10"], ["A-7", "Mar 9", "$15"], ["A-7", "Mar 20", "$5"], ["B-2", "Mar 4", "$20"]]
        },
        op: { label: "Look up by order", sub: "one row per order", icon: "search" },
        after: {
          kind: "table", columns: ["order", "XLOOKUP", "SUMIFS"],
          rows: [["A-7", "$10", "$30"], ["B-2", "$20", "$20"], ["Total", "$30", "$50"]],
          highlight: [
            { row: 0, col: 1, tone: "bad" }, { row: 0, col: 2, tone: "good" },
            { row: 2, col: 1, tone: "bad" }, { row: 2, col: 2, tone: "good" }
          ]
        },
        caption: "XLOOKUP stops at the first A-7 row and misses $20 of refunds; SUMIFS adds all three."
      },
      example: {
        kind: "code",
        title: "Formulas that respect grain",
        lang: "text",
        code: "Refunds: A = order, C = refund\n\n=XLOOKUP(\"A-7\", Refunds!A:A,\n         Refunds!C:C)\n  -> $10\n=SUMIFS(Refunds!C:C,\n        Refunds!A:A, \"A-7\")\n  -> $30\n\nTable filtered to one region:\n=SUM(F2:F500)\n  -> includes hidden rows\n=SUBTOTAL(109, F2:F500)\n  -> visible rows only\n\nTableau: one revenue per order\n{ FIXED [order_id] :\n  MIN([order_revenue]) }",
        notes: [
          { line: 3, text: "Returns only the first match: $10.", tone: "bad" },
          { line: 6, text: "Adds every matching row: $30.", tone: "good" },
          { line: 13, text: "109 = SUM that skips hidden and filtered-out rows." },
          { line: 17, text: "Fixes revenue at order level, so item rows cannot multiply it.", tone: "info" }
        ]
      },
      analogy: "Like asking \"what was A-7 refunded?\" and accepting the first receipt from a stack of three.",
      pitfall: "Using `XLOOKUP` or `VLOOKUP` on a tab with several rows per key. Aggregate with `SUMIFS` or a pivot.",
      sectionIdx: 1
    },
    {
      title: "Run S.P.O.T. before sending",
      headline: "An AI-built chart can average the averages. Before sending, run S.P.O.T.: Sample IDs, Peer check, Order of magnitude, Test boundaries.",
      visual: {
        kind: "cards",
        title: "The S.P.O.T. pre-send check",
        items: [
          { icon: "search", title: "Sample 3 IDs", tag: "S", tone: "info", points: ["Trace 3 order IDs to raw rows", "Do their values match the chart?"] },
          { icon: "users", title: "Peer check", tag: "P", tone: "violet", points: ["Paste the query into a fresh chat", "Ask: what could be wrong here?"] },
          { icon: "scale", title: "Order of magnitude", tag: "O", tone: "warn", points: ["$48M revenue at a $5M company?", "Compare with last month's report"] },
          { icon: "calendar", title: "Test boundaries", tag: "T", tone: "teal", points: ["Check the first and last dates", "Are month-end rows included?"] }
        ]
      },
      example: {
        kind: "bars",
        title: "Caught by the O check: average of averages",
        unit: "%",
        decimals: 1,
        items: [
          { label: "North, 50 visits", value: 20, tone: "neutral", note: "10 orders / 50 visits" },
          { label: "South, 500,000 visits", value: 2, tone: "neutral", note: "10,000 orders / 500,000 visits" },
          { label: "AI chart: average of rates", value: 11, tone: "bad", note: "(20% + 2%) / 2: wrong" },
          { label: "All orders / all visits", value: 2, tone: "good", note: "10,010 / 500,050: right" }
        ],
        caption: "Averaging two rates lets 50 visits weigh as much as 500,000. Divide total orders by total visits."
      },
      analogy: "Like a pilot's pre-flight checklist: four quick checks every time, because the one you skip is the one that fails.",
      pitfall: "Trusting an AI-generated chart because its query runs. Valid syntax can still average averages or fan out revenue.",
      sectionIdx: 2
    }
  ],
  tryIt: {
    kind: "sim",
    title: "What does a full scan cost in BigQuery?",
    inputs: [
      { key: "days", label: "Days of history in the table", min: 30, max: 1825, step: 5, value: 730 },
      { key: "gb", label: "Data per day (GiB)", min: 1, max: 200, step: 1, value: 20 },
      { key: "cols", label: "Columns you select (of 40)", min: 1, max: 40, step: 1, value: 3 }
    ],
    outputs: [
      { key: "slow", label: "No date filter, SELECT *", expr: "days * gb / 1024 * 6.25", prefix: "$", decimals: 2, tone: "bad" },
      { key: "fast", label: "One day, chosen columns", expr: "gb * cols / 40 / 1024 * 6.25", prefix: "$", decimals: 2, tone: "good" },
      { label: "Times more data read", expr: "slow / fast", unit: "×", decimals: 0, badIf: ">= 100" }
    ],
    bars: [
      { label: "Full scan", expr: "slow", tone: "bad", prefix: "$", decimals: 2 },
      { label: "Pruned scan", expr: "fast", tone: "good", prefix: "$", decimals: 2 }
    ],
    presets: [
      { label: "Small app", values: { days: 365, gb: 2, cols: 5 } },
      { label: "Busy product", values: { days: 1825, gb: 150, cols: 3 } },
      { label: "SELECT * anyway", values: { cols: 40 } }
    ],
    explain: "BigQuery on-demand pricing: $6.25 per TiB scanned (1 TiB = 1,024 GiB). 'Full scan' means no usable date filter, so every daily partition is read. Assumes 40 equal-size columns."
  },
  tips: {
    analyst: "Paste slow SQL plus its `EXPLAIN` output (never raw customer rows) and ask Claude where pruning or index use breaks.",
    builder: "Wrap warehouse tools with a dry run (BigQuery `bq query --dry_run`) and block any query estimated above a byte limit."
  },
  recap: [
    { icon: "filter", text: "Filter the raw column with a range: it prunes in every engine." },
    { icon: "table", text: "Many rows per key: `SUMIFS`, not `XLOOKUP`. Filtered tables: `SUBTOTAL(109)`." },
    { icon: "chart", text: "Rates are sums divided by sums. S.P.O.T.-check every AI chart." }
  ]
};

/* =====================================================================
 * 4.3 Interactive Lab: Visual Data Grain & X-Ray Workbench
 * ===================================================================== */
VISUAL_LESSONS["4.3"] = {
  goal: "Diagnose three live data audits: a join fan-out, a missing month, and Simpson's paradox.",
  hook: "Each case shows a naive table next to a fixed one. Your job: name what went wrong.",
  terms: [
    { term: "grain", plain: "what one row means: one order, one month, one visit" },
    { term: "mix shift", plain: "group shares changed, which moves the blended average" },
    { term: "Stop hook", plain: "a Claude Code script that runs when Claude tries to finish" }
  ],
  bigPicture: {
    kind: "flow",
    layout: "row",
    title: "Your three audits",
    nodes: [
      { id: "f", label: "Join fan-out", sub: "Case 1: revenue too high", icon: "merge", tone: "primary" },
      { id: "g", label: "Missing month", sub: "Case 2: LAG looks odd", icon: "calendar", tone: "teal" },
      { id: "m", label: "Simpson's paradox", sub: "Case 3: blend vs segments", icon: "split", tone: "violet" }
    ],
    steps: [
      { focus: ["f", "g", "m"], say: "Three cases, one method: put the naive table next to the fixed one and find what changed." },
      { focus: ["f"], say: "Case 1: count how often each order appears, and check whether any order vanished." },
      { focus: ["g"], say: "Case 2: list the months. Is one missing? Which month is LAG really comparing with?" },
      { focus: ["m"], say: "Case 3: compare each channel's rate week to week, then each channel's share of visits." }
    ]
  },
  concepts: [
    {
      title: "Ask: what is one row?",
      headline: "Every silent bug changes what a row means or how rows are weighted. Count rows at each step and compare.",
      visual: {
        kind: "cards",
        title: "Three traps, three checks",
        items: [
          { icon: "merge", title: "Join fan-out", tag: "rows multiply", tone: "primary", points: ["Symptom: total too high, or orders missing", "Check: COUNT(*) vs COUNT(DISTINCT id)", "Fix: aggregate children first, then LEFT JOIN"] },
          { icon: "calendar", title: "Missing period", tag: "rows vanish", tone: "teal", points: ["Symptom: odd growth after a quiet month", "Check: periods in output vs calendar", "Fix: calendar spine + COALESCE to 0"] },
          { icon: "split", title: "Mix shift", tag: "weights change", tone: "violet", points: ["Symptom: blend moves against every segment", "Check: each segment's share of traffic", "Fix: report segment rates and the mix"] }
        ]
      },
      example: {
        kind: "table",
        title: "A row-count ledger",
        columns: ["Step", "Rows", "Revenue"],
        rows: [
          ["orders (baseline)", "1,604", "$96,240"],
          ["INNER JOIN promos", "4,812", "$288,720"],
          ["CTE + LEFT JOIN", "1,604", "$96,240"]
        ],
        highlight: [
          { row: 1, col: 1, tone: "bad" }, { row: 1, col: 2, tone: "bad" },
          { row: 2, col: 1, tone: "good" }, { row: 2, col: 2, tone: "good" }
        ],
        note: "4,812 rows = 3 per order: fan-out. Log rows and revenue after every step; the first change shows where the bug lives."
      },
      analogy: "Like counting passengers at every stop: if 40 board and 120 arrive, something duplicated them on the way.",
      pitfall: "Checking only the final number. Two bugs can cancel out and leave a total that looks right.",
      sectionIdx: 0
    },
    {
      title: "Turn checks into tests",
      headline: "Turn each trap into a small automated test. Run it in CI or a Claude Code Stop hook, so no fanned-out number ships.",
      visual: {
        kind: "code",
        title: "Grain checks as pytest tests (DuckDB)",
        lang: "python",
        code: "import duckdb\ndb = duckdb.connect(\"shop.db\")\n\ndef totals(table):\n    q = \"SELECT COUNT(*), \"\n    q += \"SUM(revenue) \"\n    q += f\"FROM {table}\"\n    return db.sql(q).fetchone()\n\ndef test_join_keeps_grain():\n    n0, r0 = totals(\"orders\")\n    n, r = totals(\"report\")\n    # fan-out or dropped rows?\n    assert n == n0\n    # revenue, to the cent\n    assert abs(r - r0) < 0.01\n\ndef test_no_missing_months():\n    q = \"SELECT COUNT(*) \"\n    q += \"FROM mau\"\n    n = db.sql(q).fetchone()[0]\n    assert n == 12, f\"got {n}\"",
        notes: [
          { line: 11, text: "Baseline: rows (n0) and revenue (r0) of the untouched orders table.", tone: "info" },
          { line: 14, text: "Same row count, or the join fanned out or dropped rows.", tone: "bad" },
          { line: 16, text: "Revenue must match to the cent.", tone: "good" },
          { line: 22, text: "A year of months means exactly 12 rows." }
        ]
      },
      example: {
        kind: "io",
        title: "Wire it into a Stop hook",
        input: { label: "Stop hook command", lang: "bash", text: "pytest -q tests/test_grain.py >&2 || exit 2" },
        process: { label: "Claude tries to finish", icon: "hook" },
        output: { label: "Stop blocked", tone: "bad", text: "Claude reads:\nFAILED test_join_keeps_grain\nassert 4812 == 1604\n\nIt fixes the join, then tries to finish again." },
        caption: "Exit code 2 blocks the stop, and the hook's stderr becomes Claude's reason to keep working. `>&2` sends pytest's report there."
      },
      analogy: "Like a smoke detector: install it once, and it sounds every time the same mistake happens again.",
      pitfall: "An always-failing Stop hook wastes turns until Claude Code overrides it. Check `stop_hook_active` to allow a stop."
    }
  ],
  tips: {
    analyst: "Sketch a 3-row toy example on a whiteboard: one $100 order with 3 promo tags becomes $300. It proves the bug in seconds.",
    builder: "Every trap in this lab maps to a `pytest` assertion you can run in CI or a Claude Code `Stop` hook."
  },
  recap: [
    { icon: "table", text: "First ask: what does one row mean here?" },
    { icon: "merge", text: "Row count changed after a join? Fan-out or dropped rows." },
    { icon: "split", text: "Blend moves against every segment? Check the traffic mix." }
  ]
};
