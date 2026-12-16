/* Module 5: Python Automation, Synthetic Data & Experimentation Rigor (lessons 5.1, 5.2, 5.3).
 * Visual-first lesson data. Schema: docs/VISUAL_CONTRACT.md · validate: node tools/validate-visuals.mjs --lessons 5.1,5.2,5.3
 * Numbers checked: pandas MergeError text, z-scores (pandas rolling, ddof=1), SRM chi-square (scipy.stats.chisquare),
 * two-proportion p-values, peeking false-positive rates (Armitage et al. 1969 / simulation), seed-42 numpy output.
 * Phone-first: tables stay at 2-4 short columns, code lines at about 36 characters, and side-by-side drawings use
 * compare panels with narrow (340-wide) svgs so they never scroll sideways on a phone. */

/* 5.1 · Same data, two baselines. Days 1-7: 1000, 1020, 980, 1010, 990, 1000, 1000; today (day 8): 1600.
 * y = 210 - (v - 900) * 0.18889, x = 30 + 40 * day_index. */
const VL_SVG_51_INWIN = `<svg viewBox='0 0 340 256' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-bad' x='14' y='46' width='316' height='164' rx='6'/>
  <path class='vk-s-bad' d='M14 46 H330' fill='none' stroke-width='2' stroke-dasharray='6 5'/>
  <text class='vk-t-bad' x='24' y='70' font-size='15' font-weight='700'>Normal zone: up to 1,767</text>
  <text class='vk-t-muted' x='310' y='36' text-anchor='middle' font-size='13' font-weight='600'>today</text>
  <path class='vk-line' d='M10 210 H334'/>
  <polyline class='vk-line' points='30,191 70,187 110,195 150,189 190,193 230,191 270,191 310,78' fill='none' stroke-width='2.5'/>
  <g class='vk-f-neutral'>
    <circle cx='30' cy='191' r='4.5'/><circle cx='70' cy='187' r='4.5'/><circle cx='110' cy='195' r='4.5'/><circle cx='150' cy='189' r='4.5'/>
    <circle cx='190' cy='193' r='4.5'/><circle cx='230' cy='191' r='4.5'/><circle cx='270' cy='191' r='4.5'/>
  </g>
  <circle class='vk-f-bad' cx='310' cy='78' r='7.5'/>
  <text class='vk-t-bad' x='286' y='108' text-anchor='end' font-size='16' font-weight='700'>1,600 looks normal</text>
  <path class='vk-s-bad' d='M70 218 V226 H310 V218' fill='none' stroke-width='2'/>
  <text class='vk-t-muted' x='190' y='247' text-anchor='middle' font-size='14'>7-day window includes today</text>
</svg>`;

const VL_SVG_51_PRIOR = `<svg viewBox='0 0 340 256' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-good' x='14' y='183.5' width='316' height='15' rx='4'/>
  <path class='vk-s-good' d='M14 183.5 H330' fill='none' stroke-width='2' stroke-dasharray='6 5'/>
  <text class='vk-t-good' x='24' y='172' font-size='15' font-weight='700'>Normal zone: 961 to 1,039</text>
  <text class='vk-t-muted' x='310' y='36' text-anchor='middle' font-size='13' font-weight='600'>today</text>
  <path class='vk-line' d='M10 210 H334'/>
  <polyline class='vk-line' points='30,191 70,187 110,195 150,189 190,193 230,191 270,191 310,78' fill='none' stroke-width='2.5'/>
  <g class='vk-f-neutral'>
    <circle cx='30' cy='191' r='4.5'/><circle cx='70' cy='187' r='4.5'/><circle cx='110' cy='195' r='4.5'/><circle cx='150' cy='189' r='4.5'/>
    <circle cx='190' cy='193' r='4.5'/><circle cx='230' cy='191' r='4.5'/><circle cx='270' cy='191' r='4.5'/>
  </g>
  <circle class='vk-f-good' cx='310' cy='78' r='7.5'/>
  <text class='vk-t-good' x='286' y='108' text-anchor='end' font-size='16' font-weight='700'>1,600 is an alarm</text>
  <path class='vk-s-good' d='M30 218 V226 H270 V218' fill='none' stroke-width='2'/>
  <text class='vk-t-muted' x='150' y='247' text-anchor='middle' font-size='14'>the 7 days before today</text>
</svg>`;

/* 5.2 · What the AI claims (feature causes loyalty) vs what is going on (keen users drive both). */
const VL_SVG_52_CLAIM = `<svg viewBox='0 0 340 230' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-info vk-s-info' x='70' y='12' width='200' height='56' rx='14' stroke-width='2'/>
  <text class='vk-t-info' x='170' y='46' text-anchor='middle' font-size='17' font-weight='700'>Use Bookmarks</text>
  <path class='vk-s-bad' d='M170 72 V146' fill='none' stroke-width='3' marker-end='url(#vk-arrow-bad)'/>
  <text class='vk-t-bad' x='184' y='106' font-size='16' font-weight='700'>causes</text>
  <text class='vk-t-bad' x='184' y='126' font-size='16' font-weight='700'>2.4× likelier?</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='70' y='158' width='200' height='56' rx='14' stroke-width='2'/>
  <text class='vk-t-teal' x='170' y='192' text-anchor='middle' font-size='17' font-weight='700'>Stay 90 days</text>
</svg>`;

const VL_SVG_52_REAL = `<svg viewBox='0 0 340 230' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-violet vk-s-violet' x='70' y='8' width='200' height='62' rx='14' stroke-width='2'/>
  <text class='vk-t-violet' x='170' y='35' text-anchor='middle' font-size='17' font-weight='700'>Keen users</text>
  <text class='vk-t-muted' x='170' y='56' text-anchor='middle' font-size='13'>active 10+ days a month</text>
  <path class='vk-arrow' d='M128 72 L92 150'/>
  <path class='vk-arrow' d='M212 72 L248 150'/>
  <text class='vk-t' x='100' y='112' text-anchor='end' font-size='14' font-weight='600'>try everything</text>
  <text class='vk-t' x='240' y='112' font-size='14' font-weight='600'>stay anyway</text>
  <rect class='vk-f-soft-info vk-s-info' x='8' y='158' width='152' height='56' rx='14' stroke-width='2'/>
  <text class='vk-t-info' x='84' y='192' text-anchor='middle' font-size='16' font-weight='700'>Use Bookmarks</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='180' y='158' width='152' height='56' rx='14' stroke-width='2'/>
  <text class='vk-t-teal' x='256' y='192' text-anchor='middle' font-size='16' font-weight='700'>Stay 90 days</text>
</svg>`;

VISUAL_LESSONS["5.1"] = {
  goal: "Make your Python data pipeline crash loudly the moment numbers go wrong, instead of quietly reporting them.",
  hook: "`df.head()` shows five perfect rows. Row 4,812 was copied by a merge. Would you ever spot it?",
  terms: [
    { term: "DataFrame", plain: "a table in Python's pandas library, like a spreadsheet tab" },
    { term: "merge", plain: "pandas' word for a SQL join: match rows on a key" },
    { term: "assert", plain: "a line that stops the script if a fact is false" },
    { term: "z-score", plain: "how many typical wiggles (std devs) away from normal" },
    { term: "entity resolution", plain: "deciding which differently spelled records are one company" },
    { term: "DuckDB", plain: "a SQL engine that runs inside Python, no server needed" }
  ],
  bigPicture: {
    kind: "flow", layout: "row", title: "A pipeline with tripwires",
    nodes: [
      { id: "load", label: "Load data", sub: "orders + customers", icon: "file", tone: "info" },
      { id: "merge", label: "Guarded merge", sub: "validate= checks keys", icon: "merge", tone: "violet" },
      { id: "totals", label: "Totals check", sub: "rows and $ unchanged", icon: "scale", tone: "teal" },
      { id: "spike", label: "Spike check", sub: "vs the prior week", icon: "chart", tone: "warn" },
      { id: "ship", label: "Report", sub: "only if all pass", icon: "flag", tone: "good" }
    ],
    steps: [
      { focus: ["load", "merge", "totals", "spike", "ship"], say: "Every step has a tripwire. Bad data crashes the script instead of reaching your dashboard." },
      { focus: ["load"], say: "Load 50,000 orders worth $1.20M, plus a customer lookup table." },
      { focus: ["load", "merge"], say: "Attach customer names. `validate=` refuses the merge if any customer appears twice." },
      { focus: ["merge", "totals"], say: "Re-count: still 50,000 rows and still $1.20M? If not, crash and print both numbers." },
      { focus: ["totals", "spike"], say: "Score today's active users against the 7 days before today, never including today." },
      { focus: ["spike", "ship"], say: "Only data that passed every tripwire reaches the report." }
    ]
  },
  concepts: [
    {
      title: "Guard every merge",
      headline: "Tell pandas how many matches to expect. If the lookup table repeats a key, it stops instead of copying rows.",
      visual: {
        kind: "transform", title: "One duplicate key, one silent copy",
        before: { kind: "table", columns: ["order_id", "user_id", "amount"], rows: [["A-1001", "u7", "$80"], ["A-1002", "u9", "$120"], ["A-1003", "u7", "$40"]] },
        op: { label: "merge customers", sub: "u9 is listed twice there", icon: "merge" },
        after: {
          kind: "table", columns: ["order_id", "name", "amount"],
          rows: [["A-1001", "Acme", "$80"], ["A-1002", "Beta", "$120"], ["A-1002", "Beta Inc", "$120"], ["A-1003", "Acme", "$40"]],
          highlight: [{ row: 1, tone: "bad" }, { row: 2, tone: "bad", tag: "copy" }]
        },
        caption: "3 orders in, 4 rows out. Revenue jumps from $240 to $360 and nothing warns you."
      },
      example: {
        kind: "code", lang: "python", title: "The one-word fix, and what it prints",
        code: "out = orders.merge(\n    customers,\n    on=\"user_id\",\n    how=\"left\",\n    validate=\"many_to_one\",\n)\n# pandas MergeError:\n# Merge keys are not unique\n# in right dataset; not a\n# many-to-one merge",
        notes: [
          { line: 5, text: "Many orders may share one customer. A customer may not appear twice.", tone: "info" },
          { line: 7, text: "pandas stops before a single row is copied.", tone: "good" }
        ]
      },
      analogy: "Like a seating plan with one chair per guest: if a name appears twice, the host stops instead of quietly adding a chair.",
      pitfall: "Leaving out `validate=`. pandas then multiplies rows without a single warning.",
      sectionIdx: 0
    },
    {
      title: "Re-count after every join",
      headline: "After each join, check the row count and the revenue total are unchanged. If not, crash with both numbers.",
      visual: {
        kind: "compare", title: "Glance, or check the totals?",
        left: {
          label: "Avoid", tone: "bad", title: "Eyeball `df.head()`",
          body: { kind: "table", columns: ["order_id", "user_id", "net_rev_usd"], rows: [["A-0001", "u101", "42.50"], ["A-0002", "u208", "18.00"], ["A-0003", "u101", "96.20"]] },
          note: "Looks fine. The copy is row 4,812."
        },
        right: {
          label: "Do this", tone: "good", title: "Compare totals, every run",
          body: {
            kind: "table", columns: ["check", "before", "after"],
            rows: [["rows", "50,000", "50,212"], ["revenue", "$1,200,000", "$1,206,360"], ["unmatched orders", "0", "0"]],
            highlight: [{ row: 0, col: 2, tone: "bad" }, { row: 1, col: 2, tone: "bad" }, { row: 2, col: 2, tone: "good" }]
          },
          note: "Two checks fail, so the script stops."
        },
        verdict: "A check that runs every time beats a glance you have to remember."
      },
      example: {
        kind: "code", lang: "python", title: "Three asserts, one loud crash",
        code: "import numpy as np\ncol = \"net_rev_usd\"\nn0 = len(orders)\nrev0 = orders[col].sum()\n\nout = orders.merge(\n    customers, on=\"user_id\",\n    how=\"left\")\n\nrows = len(out)\nassert rows == n0, \\\n  f\"Rows {rows:,} != {n0:,}\"\nassert np.isclose(\n    out[col].sum(), rev0)\nmiss = out[\"name\"].isna().sum()\nassert miss == 0, \\\n  f\"{miss} orders unmatched\"\n\n# AssertionError:\n#   Rows 50,212 != 50,000",
        notes: [
          { line: 3, text: "Save the row count and revenue before the join.", tone: "info" },
          { line: 11, text: "Same rows after a left join? If not, print both counts." },
          { line: 13, text: "Revenue must not change. `isclose` allows float rounding.", tone: "info" },
          { line: 16, text: "`name` comes from customers. No blanks: every order found its customer.", tone: "info" },
          { line: 20, text: "212 copied rows caught on the spot.", tone: "bad" }
        ]
      },
      analogy: "Like a cashier counting the drawer at closing: 212 extra receipts or $6,360 too much shows up tonight, not at the year-end audit.",
      pitfall: "Checking only the row count. A sum check also catches values that changed without adding rows."
    },
    {
      title: "Judge today by last week",
      headline: "Score today against the 7 days before it. If today sits inside its own average, a spike hides itself.",
      visual: {
        kind: "compare", title: "Same spike, two baselines",
        left: {
          label: "Avoid", tone: "bad", title: "Today inside its own window",
          body: {
            kind: "svg", svg: VL_SVG_51_INWIN,
            alt: "Daily active users: about 1,000 a day for 7 days, then 1,600 today. The 7-day window includes today, so the normal zone stretches up to 1,767 and the spike looks normal."
          },
          note: "z = 2.26, so the alarm (z of 3 or more) stays silent."
        },
        right: {
          label: "Do this", tone: "good", title: "Compare with the 7 days before",
          body: {
            kind: "svg", svg: VL_SVG_51_PRIOR,
            alt: "The same data scored against the 7 days before today only: the normal zone is 961 to 1,039, so 1,600 is far outside it and the alarm fires."
          },
          note: "z = 46.5, so the alarm fires."
        },
        verdict: "`.shift(1)` moves the window back one day, so today never grades itself."
      },
      example: {
        kind: "sim", title: "Move today's spike and watch both detectors",
        inputs: [{ key: "today", label: "Today's active users", min: 1100, max: 20000, step: 100, value: 1600 }],
        outputs: [
          { label: "z with `.shift(1)`", expr: "(today - 1000) / 12.91", decimals: 1, goodIf: ">= 3" },
          { label: "z, today in window", expr: "(6 * (today - 1000) / 7) / sqrt((1000 + 6 * (today - 1000) ^ 2 / 7) / 6)", decimals: 2, badIf: "< 3", goodIf: ">= 3" }
        ],
        explain: "The prior 7 days average 1,000 (std 12.91). The alarm needs z of 3 or more. With today inside its own window, z never passes 2.27."
      },
      analogy: "Like asking if today is unusually hot by comparing it with last week, not with an average that already includes today's heatwave.",
      pitfall: "Flat history: 7 identical days give std 0, so z divides by zero. Guard with `np.where(std > 0, ...)`."
    },
    {
      title: "Match names with code",
      headline: "Systems spell the same company differently. A script cleans names, scores each match, and sends unsure ones to a person.",
      visual: {
        kind: "transform", title: "Step 1: clean the names",
        before: { kind: "table", columns: ["source", "raw name"], rows: [["CRM", "Stripe, Inc."], ["CRM", "STRIPE UK LTD"], ["Billing", "stripe.com"], ["CRM", "Northwind Traders LLC"]] },
        op: { label: "Clean names", sub: "lowercase; drop Inc/Ltd/LLC/.com", icon: "filter" },
        after: {
          kind: "table", columns: ["clean key"], rows: [["stripe"], ["stripe uk"], ["stripe"], ["northwind traders"]],
          highlight: [{ row: 0, tone: "good", tag: "same" }, { row: 2, tone: "good", tag: "same" }]
        },
        caption: "Cleaning makes obvious matches identical. Everything else gets a similarity score."
      },
      example: {
        kind: "bars", title: "Step 2: score each pair, then route it", unit: "%", max: 100,
        items: [
          { label: "Stripe, Inc. vs stripe.com", value: 100, tone: "good", note: "auto-match" },
          { label: "Northwind Traders LLC vs northwindtraders.com", value: 97, tone: "good", note: "auto-match" },
          { label: "Umbrella Health vs umbrellahealthcare.com", value: 85, tone: "warn", note: "a person reviews it" },
          { label: "Initech vs initrode.com", value: 67, tone: "neutral", note: "no match" }
        ],
        caption: "Score = rapidfuzz `fuzz.ratio` on the cleaned names. 92+ auto-match, 80 to 92 human review, under 80 no match."
      },
      analogy: "Like a post office: clear addresses go straight through, smudged ones go to a person, unreadable ones go back.",
      pitfall: "Pasting 40,000 names into chat to match them. No scores, no audit trail, and a different answer each run.",
      sectionIdx: 1
    }
  ],
  tryIt: {
    kind: "classify", title: "Which tripwire catches it?",
    prompt: "Each line is a real bug. Pick the tripwire that catches it first.",
    buckets: [
      { id: "merge", label: "Guarded merge", tone: "violet" },
      { id: "totals", label: "Totals check", tone: "teal" },
      { id: "spike", label: "Spike check", tone: "warn" }
    ],
    items: [
      { text: "The customers table lists user u9 twice", bucket: "merge", why: "`validate='many_to_one'` raises a MergeError before any order is copied." },
      { text: "A cleanup step silently dropped 212 of 50,000 orders", bucket: "totals", why: "`assert len(out) == n0` fails: 49,788 != 50,000." },
      { text: "A logging bug tripled today's active users to 3,000", bucket: "spike", why: "Against the prior week (1,000, std 12.91), z = 155. The alarm fires." },
      { text: "A region lookup lists EU twice, doubling EU orders", bucket: "merge", why: "A duplicate key in a lookup table is exactly what `validate=` refuses." },
      { text: "Rows unchanged, but revenue drifted from $1.20M to $1.31M", bucket: "totals", why: "Only the sum check sees values that changed without adding rows." },
      { text: "A bot attack doubled today's sign-ups to 2,000", bucket: "spike", why: "Last week averaged about 1,000 a day, so z is near 77. The alarm fires." }
    ]
  },
  tips: {
    analyst: "In a Python screen, say `validate='many_to_one'` and `.shift(1)` out loud. Interviewers hear production experience.",
    builder: "Query big Parquet files in place with `duckdb.sql(\"SELECT ... FROM 'orders.parquet'\")`, and pull only the small result into pandas."
  },
  recap: [
    { icon: "merge", text: "Pass `validate=` to every merge so duplicate keys crash, not multiply." },
    { icon: "scale", text: "Assert row count and revenue total are unchanged after each join." },
    { icon: "chart", text: "Score today against the prior 7 days: `.shift(1)` before `.rolling(7)`." }
  ]
};

VISUAL_LESSONS["5.2"] = {
  goal: "Build and test on fake-but-realistic data, and spot the traps that make an A/B test win fake.",
  hook: "Treatment converts 4.25% vs 4.0%, p = 0.047. An AI says ship it. But the groups are 52,300 vs 47,700 users.",
  terms: [
    { term: "PII", plain: "personal details that identify someone: names, emails, card numbers" },
    { term: "synthetic data", plain: "fake rows generated to mimic a real table's shape" },
    { term: "A/B test", plain: "half see the old version (A), half the new (B)" },
    { term: "p-value", plain: "how surprising the gap is if B truly changed nothing" },
    { term: "SRM", plain: "group sizes drift from the planned split, so randomizing broke" },
    { term: "confounder", plain: "a hidden third factor that drives both things you compare" }
  ],
  bigPicture: {
    kind: "cards", title: "Three habits in this lesson",
    items: [
      { icon: "shield", title: "Fake data, real shape", tag: "privacy", tone: "teal", points: ["Share columns and stats, not customers", "Claude writes a generator", "Seed it with tricky cases"] },
      { icon: "scale", title: "Audit before you ship", tag: "A/B tests", tone: "primary", points: ["Check the group split first", "Beware a few huge accounts", "Compare medians with means"] },
      { icon: "branch", title: "Cause or coincidence?", tag: "why", tone: "violet", points: ["Keen users try everything", "Compare like with like", "Prefer a randomized holdout"] }
    ]
  },
  concepts: [
    {
      title: "Synthetic twin data",
      headline: "Give Claude only column names, types and rough stats. It writes code that makes fake rows shaped like yours.",
      visual: {
        kind: "compare", title: "What leaves your laptop?",
        left: {
          label: "Avoid", tone: "bad", title: "Paste real rows",
          body: { kind: "table", columns: ["name", "email", "mrr"], rows: [["Dana R.", "dana.r@...", "$1,240"], ["Omar H.", "omar.h@...", "$310"], ["Li W.", "li.w@...", "$95"]] },
          note: "Real customers just left the company."
        },
        right: {
          label: "Do this", tone: "good", title: "Share the shape only",
          body: { kind: "table", columns: ["column", "shape shared"], rows: [["plan_tier", "category 70/25/5%"], ["mrr_cents", "int, right-skewed"], ["is_internal_test", "bool, ~3% True"]] },
          note: "No customer is named anywhere."
        },
        verdict: "Claude needs the shape of your data, not the people in it."
      },
      example: {
        kind: "transform", title: "Shape in, fake rows out (seed 42)",
        before: { kind: "text", tone: "info", text: "Fake subscriptions table, 1,000 rows, seed 42. plan_tier: smb 70%, mid 25%, enterprise 5%. mrr_cents: right-skewed, median near $95. is_internal_test: about 3% True." },
        op: { label: "Claude writes numpy code", sub: "you run it locally", icon: "terminal" },
        after: {
          kind: "table", columns: ["sub_id", "tier", "mrr_cents", "test"],
          rows: [["SUB-0000", "mid", "4,374", "False"], ["SUB-0001", "smb", "27,358", "False"], ["SUB-0002", "mid", "10,281", "False"]],
          note: "Actual output: median $94.80, mean $166.21, 3.4% test rows."
        }
      },
      analogy: "Like a crash-test dummy: same size and weight as a person, so you can test the car without hurting anyone.",
      pitfall: "Fake data that is too clean. Seed nulls, duplicates and whale accounts, or your tests prove nothing.",
      sectionIdx: 0
    },
    {
      title: "Check the split first",
      headline: "Before reading any result, check the group sizes. A 50/50 test should land very close to 50/50.",
      visual: {
        kind: "sim", title: "Is this split believable?",
        inputs: [
          { key: "ctrl", label: "Control users", min: 45000, max: 55000, step: 100, value: 52300 },
          { key: "treat", label: "Treatment users", min: 45000, max: 55000, step: 100, value: 47700 }
        ],
        outputs: [
          { key: "share", label: "Control share", expr: "ctrl / (ctrl + treat) * 100", unit: "%", decimals: 1, tone: "info" },
          { key: "chi", label: "Chi-square score", expr: "(ctrl - treat) ^ 2 / (ctrl + treat)", decimals: 1, tone: "neutral" },
          { label: "Chance if truly 50/50", expr: "100 * (1 / (1 + 0.3275911 * sqrt(chi / 2))) * (0.254829592 + (1 / (1 + 0.3275911 * sqrt(chi / 2))) * ((1 / (1 + 0.3275911 * sqrt(chi / 2))) * (1.421413741 + (1 / (1 + 0.3275911 * sqrt(chi / 2))) * ((1 / (1 + 0.3275911 * sqrt(chi / 2))) * 1.061405429 - 1.453152027)) - 0.284496736)) * exp(0 - chi / 2)", unit: "%", decimals: 3, badIf: "< 0.1", goodIf: ">= 0.1" }
        ],
        presets: [
          { label: "Lesson example", values: { ctrl: 52300, treat: 47700 } },
          { label: "Looks fine?", values: { ctrl: 50600, treat: 49400 } },
          { label: "Healthy", values: { ctrl: 50100, treat: 49900 } }
        ],
        explain: "That is the SRM p-value: how often a fair 50/50 coin gives a split this lopsided. Below 0.1%, tracking is broken: fix it first."
      },
      example: {
        kind: "table", title: "The lesson example, by the numbers",
        columns: ["group", "users", "vs plan"],
        rows: [["Control", "52,300", "+2,300"], ["Treatment", "47,700", "-2,300"]],
        highlight: [{ row: 0, col: 2, tone: "bad" }, { row: 1, col: 2, tone: "bad" }],
        note: "Plan: 50,000 each. Chi-square 211.6, p about 6 × 10⁻⁴⁸. Likely cause: a slower Treatment page lost users before logging."
      },
      analogy: "Flip a coin 100,000 times and get 52,300 heads? Don't study the bets. The coin is rigged.",
      pitfall: "Deleting rows to force 50/50. The missing users are not random, so the bias stays.",
      sectionIdx: 1
    },
    {
      title: "Whales fake a win",
      headline: "Two huge accounts can fake a revenue win. Check the median, not just the average.",
      visual: {
        kind: "scenarios", title: "Same test, two summaries",
        prompt: "10,000 users per group. Two $90,000 renewals landed in Treatment by chance.",
        options: [
          {
            label: "Compare means", tone: "bad",
            visual: { kind: "bars", unit: "$", decimals: 2, items: [{ label: "Control mean", value: 40, tone: "neutral" }, { label: "Treatment mean", value: 58, tone: "warn", note: "includes the two whales" }] },
            verdict: "+45%! But two renewals made that jump, not the feature."
          },
          {
            label: "Compare medians", tone: "good",
            visual: { kind: "bars", unit: "$", decimals: 2, items: [{ label: "Control median", value: 25, tone: "neutral" }, { label: "Treatment median", value: 25.1, tone: "teal", note: "+0.4%" }] },
            verdict: "The typical user spent the same. There is no real lift."
          }
        ]
      },
      example: {
        kind: "table", title: "Where the +45% came from",
        columns: ["group", "mean", "median"],
        rows: [["Control", "$40.00", "$25.00"], ["Treatment", "$58.00", "$25.10"], ["Change", "+45%", "+0.4%"]],
        highlight: [{ row: 2, col: 1, tone: "bad" }, { row: 2, col: 2, tone: "good" }],
        note: "2 × $90,000 spread over 10,000 users adds $18 each. Drop the two whales and Treatment's mean is $40.01."
      },
      analogy: "A billionaire walks into a cafe: the average wealth soars, but the typical customer is no richer.",
      pitfall: "Celebrating a mean-revenue lift without checking whether one or two accounts produced it."
    },
    {
      title: "Correlation is not cause",
      headline: "Bookmark users are 2.4× as likely to still be active at 90 days. That doesn't mean the feature caused it: keen users try everything.",
      visual: {
        kind: "compare", title: "The hidden third factor",
        left: {
          label: "AI claims", tone: "bad", title: "The feature creates loyalty",
          body: {
            kind: "svg", svg: VL_SVG_52_CLAIM,
            alt: "The AI's story: using Bookmarks makes users 2.4 times as likely to stay 90 days."
          },
          note: "A pattern read as a cause."
        },
        right: {
          label: "Reality", tone: "good", title: "Keen users do both",
          body: {
            kind: "svg", svg: VL_SVG_52_REAL,
            alt: "What is really going on: already-keen users, active 10 or more days a month, both try Bookmarks and stay 90 days anyway."
          },
          note: "Engagement drives both the feature use and the loyalty."
        },
        verdict: "The 2.4× mostly reflects who the users are, not what the feature does."
      },
      example: {
        kind: "scenarios", title: "Two honest ways to check",
        options: [
          {
            label: "Like with like", tone: "info",
            visual: {
              kind: "bars", unit: "%", max: 100, caption: "Share of users still active after 90 days.",
              items: [
                { label: "All users: used Bookmarks", value: 62, tone: "violet" },
                { label: "All users: did not", value: 26, tone: "neutral", note: "gap 2.4×" },
                { label: "Power users: used Bookmarks", value: 71, tone: "violet" },
                { label: "Power users: did not", value: 68, tone: "neutral", note: "gap only 1.04×" }
              ]
            },
            verdict: "Compare equally active users and most of the gap disappears."
          },
          {
            label: "Control group", tone: "violet",
            visual: {
              kind: "bars", unit: "%", caption: "Diff-in-diff: subtract the growth of similar cities without the feature. Growth is in % of starting users.",
              items: [
                { label: "Cities with the feature", value: 22, tone: "violet", note: "1,000 → 1,220" },
                { label: "Cities without it", value: 20, tone: "neutral", note: "1,000 → 1,200, holiday lift" },
                { label: "Feature's real effect", value: 2, tone: "good", note: "the gap: 22 − 20 = 2 points" }
              ]
            },
            verdict: "The holidays lifted every city 20%. The feature added about 2 points."
          }
        ]
      },
      analogy: "Ice cream sales and sunburns rise together. Summer causes both; ice cream does not burn skin.",
      pitfall: "Forcing every user through a feature because its fans retain better. The fans were already loyal.",
      sectionIdx: 2
    }
  ],
  tryIt: {
    kind: "classify", title: "Trust it or block it?",
    prompt: "An AI summary reports each finding below. Would you trust it, or block it?",
    buckets: [
      { id: "trust", label: "Trust it", tone: "good" },
      { id: "block", label: "Block it", tone: "bad" }
    ],
    items: [
      { text: "A 50/50 test ended with 52,300 vs 47,700 users", bucket: "block", why: "The split is 52.3/47.7 (SRM p about 6e-48): tracking is broken." },
      { text: "Split 50,080 vs 49,920; mean and median both +3%", bucket: "trust", why: "SRM p = 0.61 and the median agrees with the mean. Read the lift." },
      { text: "Treatment median order +0.1%, but mean +38%", bucket: "block", why: "One $120,000 renewal landed in Treatment. The typical order did not move." },
      { text: "Tests passed on 1,000 fake rows, no nulls or outliers", bucket: "block", why: "Too-clean fake data proves nothing. Seed nulls, duplicates and whale accounts." },
      { text: "Bookmark users are 2.4× likelier to stay: make it mandatory", bucket: "block", why: "Keen users self-select. Compare like with like, or run a real test." },
      { text: "Median order value +2.8%, SRM p = 0.72", bucket: "trust", why: "A whale-proof metric and a clean split: this is what a real win looks like." }
    ]
  },
  tips: {
    analyst: "In A/B case interviews, check the split (SRM) before computing any lift. It is one of the strongest signals you can send.",
    builder: "Commit `scripts/make_fixtures.py` so CI and Claude Code can test transforms on synthetic data, with no warehouse login."
  },
  recap: [
    { icon: "shield", text: "Share schema and stats, never rows; let code make fake twins." },
    { icon: "scale", text: "Check the group split (SRM) before reading any A/B result." },
    { icon: "users", text: "Check medians for whales; compare like with like before claiming cause." }
  ]
};

VISUAL_LESSONS["5.3"] = {
  goal: "Audit three AI-summarized A/B tests and pick the only one that is truly safe to ship.",
  hook: "An AI summary says all three experiments won. At most one really did. Which one?",
  terms: [
    { term: "readout", plain: "the results summary of an experiment" },
    { term: "peeking", plain: "checking results early and stopping when they look good" },
    { term: "guardrail metric", plain: "a must-not-get-worse number, like refunds or crashes" }
  ],
  bigPicture: {
    kind: "flow", layout: "stack", title: "The 4-gate audit",
    nodes: [
      { id: "srm", label: "Split check", sub: "SRM p at least 0.001", icon: "scale", tone: "info" },
      { id: "time", label: "Full weeks", sub: "planned runtime reached", icon: "calendar", tone: "violet" },
      { id: "skew", label: "Whale check", sub: "median agrees with mean", icon: "chart", tone: "teal" },
      { id: "guard", label: "Guardrails", sub: "nothing important worse", icon: "shield", tone: "warn" },
      { id: "ship", label: "Ship", sub: "only if all pass", icon: "flag", tone: "good" }
    ],
    steps: [
      { focus: ["srm", "time", "skew", "guard", "ship"], say: "Every readout must pass four gates in order. Fail any one and the answer is Block." },
      { focus: ["srm"], say: "Is the split close to plan? SRM p below 0.001 means broken tracking: stop here." },
      { focus: ["srm", "time"], say: "Did it run the planned full weeks? Day 4 of 14 is a peek, not a result." },
      { focus: ["time", "skew"], say: "Does the median move with the mean? If not, a few huge accounts made the win." },
      { focus: ["skew", "guard"], say: "Refunds, crashes, chargebacks flat? One breach vetoes the launch." },
      { focus: ["guard", "ship"], say: "Passed all four gates? Now the lift is worth believing." }
    ]
  },
  concepts: [
    {
      title: "Peeking fakes wins",
      headline: "Checking every day and stopping at the first p < 0.05 turns a 5% false-alarm rate into about 22%.",
      visual: {
        kind: "bars", unit: "%", title: "False wins when the change does nothing",
        items: [
          { label: "1 look (at the end)", value: 5, tone: "good" },
          { label: "5 looks", value: 14, tone: "warn" },
          { label: "10 looks", value: 19, tone: "warn" },
          { label: "14 looks (daily, 2 weeks)", value: 22, tone: "bad" },
          { label: "20 looks", value: 25, tone: "bad" }
        ],
        caption: "Stop at the first look with p < 0.05. Simulated with 200,000 tests where both groups were identical."
      },
      example: {
        kind: "table", title: "One simulated test where nothing changed",
        columns: ["day", "B vs A", "p", "call"],
        rows: [
          ["1", "+2.4%", "0.88", "wait"],
          ["3", "+20.3%", "0.036", "Ship B!"],
          ["7", "+2.5%", "0.67", "no effect"],
          ["14", "+3.5%", "0.40", "no effect"]
        ],
        highlight: [{ row: 1, tone: "bad" }, { row: 3, col: 3, tone: "good" }],
        note: "Both groups saw the identical page (2,000 users a day each). Day 3's +20% lift was pure noise."
      },
      analogy: "Like ending a basketball game the first minute your team leads and calling it a win.",
      pitfall: "Stopping early because p already dipped below 0.05. Fix the runtime before you start.",
      sectionIdx: 0
    },
    {
      title: "Guardrails can veto",
      headline: "A win on the main metric is cancelled if refunds, crashes or chargebacks get worse.",
      visual: {
        kind: "compare", title: "Main metric alone, or the whole picture?",
        left: {
          label: "Main metric only", tone: "bad", title: "Checkout redesign",
          body: {
            kind: "table", columns: ["metric", "change"],
            rows: [["Conversion", "+4%"], ["Refund rate", "not checked"], ["Crash rate", "not checked"], ["Support tickets", "not checked"]],
            highlight: [{ row: 0, col: 1, tone: "good" }]
          },
          note: "Looks like a clear win."
        },
        right: {
          label: "With guardrails", tone: "good", title: "Checkout redesign",
          body: {
            kind: "table", columns: ["metric", "change"],
            rows: [["Conversion", "+4%"], ["Refund rate", "+18%"], ["Crash rate", "flat"], ["Support tickets", "+2%"]],
            highlight: [{ row: 0, col: 1, tone: "good" }, { row: 1, tone: "bad", tag: "breach" }]
          },
          note: "Customers buy more, then send it back."
        },
        verdict: "One broken guardrail blocks the launch, however good the main metric looks."
      },
      example: {
        kind: "cards", title: "A guardrail sheet, agreed before launch",
        items: [
          { icon: "coins", title: "Refund rate", tag: "block at +5%", tone: "warn", points: ["Money flowing back out", "Block if up 5% or more"] },
          { icon: "bug", title: "Crash rate", tag: "block any rise", tone: "pink", points: ["A broken experience", "Block on any real rise"] },
          { icon: "clock", title: "Page load time", tag: "block at +10%", tone: "info", points: ["Slow pages lose users", "Block if up 10% or more"] }
        ],
        caption: "Thresholds are team choices. What matters is writing them down before you see any results."
      },
      analogy: "Like a diet that drops 5 kg while your blood pressure soars: the main number improved, the patient didn't.",
      pitfall: "Picking guardrail thresholds after seeing the results. Agree them before the test starts."
    }
  ],
  tips: {
    analyst: "Read every readout in the same order: split, runtime, skew, guardrails. Stop at the first failure.",
    builder: "Wrap the SRM check in a skill script (`scripts/audit_experiment.py`) so an agent refuses to report lift when `p_srm < 0.001`."
  },
  recap: [
    { icon: "scale", text: "Check the split first: SRM p below 0.001 blocks everything." },
    { icon: "calendar", text: "Peeking daily for 2 weeks raises false wins from 5% to about 22%." },
    { icon: "shield", text: "One breached guardrail vetoes any main-metric win." }
  ]
};
