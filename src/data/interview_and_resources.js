/* 16 Research-Backed 2026 Interview Scenarios, 7 Production Templates & 30-Term Glossary */

const INTERVIEW_SCENARIOS = [
  {
    id: "iv-1",
    topic: "Architecture & Autonomy",
    track: "Both",
    title: "Deterministic Pipelines vs. Autonomous AI Data Agents",
    question: "When should an analytics team use a traditional deterministic SQL/dbt script versus deploying an AI agent?",
    warmupQ: "Select the strongest architectural thesis:",
    options: [
      "Use AI agents for all recurring dashboards so schema changes heal without code edits.",
      "Keep scheduled high-stakes KPI pipelines 100% deterministic (SQL/dbt + tests); reserve AI agents for open-ended root-cause investigations over a governed semantic layer.",
      "Avoid AI agents completely in data teams."
    ],
    answerIdx: 1,
    testing: "Judgment on the Degrees of Autonomy ladder—knowing when non-determinism is unacceptable.",
    pitfall: "Proposing an autonomous LLM prompt to compute recurring financial dashboards where zero variance is required.",
    modelAnswer: "Separate repeatable reporting from exploratory diagnosis. Scheduled revenue or retention dashboards belong at Level 0—deterministic, version-controlled SQL/dbt with automated assertions—because variance must be zero. Agentic workflows shine on open-ended questions like 'Why did EMEA enterprise churn rise Tuesday?', where Claude plans hypotheses, queries a certified semantic layer, checks unstructured incident docs, and presents reconciled numbers to an analyst.",
    code: `# Autonomy Routing Rule:
# Fixed steps + strict SLA  -> Deterministic dbt / SQL + pytest assertions
# Open-ended root-cause     -> Claude Agent + Semantic Layer + Human review`
  },
  {
    id: "iv-2",
    topic: "Unstructured Extraction",
    track: "Data",
    title: "Turning 10,000 Free-Text Churn Tickets into Quantifiable SQL Insights",
    question: "Product has 10,000 messy cancellation emails and wants to know which product gaps cost the most ARR. How do you design this pipeline with Claude?",
    warmupQ: "Which approach produces defensible executive numbers?",
    options: [
      "Paste 200 random emails into chat and ask for a 5-bullet summary.",
      "Extract each email into a strict JSON/Pydantic schema (closed reason enum + null escape hatch + verbatim evidence_quote), audit a stratified sample, and INNER JOIN to SQL ARR.",
      "Use word-cloud frequency counts."
    ],
    answerIdx: 1,
    testing: "Ability to bridge qualitative unstructured text with quantitative relational SQL.",
    pitfall: "Asking for prose summaries (impossible to join to revenue) or omitting an `'unspecified'` / `null` option so vague tickets get hallucinated labels.",
    modelAnswer: "I treat unstructured text as an ETL extraction problem, not a summarization chat. First, define a strict JSON Schema / Pydantic model with closed `primary_reason` enums, an explicit `'unspecified'` escape hatch, and a mandatory verbatim `evidence_quote` field. Second, batch-extract tickets using Haiku with a prompt-cached rubric. Third, audit a 100-row stratified sample against `evidence_quote` to verify >95% precision, load the table into SQL, and join on `account_id` to rank reasons by actual lost ARR.",
    code: `SELECT e.primary_reason, COUNT(*) AS tickets, SUM(s.arr_usd) AS lost_arr_usd
FROM extracted_churn_tickets e
INNER JOIN subscriptions s ON e.account_id = s.account_id
GROUP BY 1 ORDER BY lost_arr_usd DESC;`
  },
  {
    id: "iv-3",
    topic: "RAG & Retrieval",
    track: "Both",
    title: "Vector RAG vs. Long Context vs. Text-to-SQL (Plus Contextual Hybrid Search)",
    question: "Stakeholders complain an internal RAG chatbot fails on exact SKU codes ('SKU-8841') and confuses Q1 financial memos with Q3 memos, and someone suggests putting your orders table into the vector DB too. How do you fix the architecture?",
    warmupQ: "Identify the right three-part fix:",
    options: [
      "Keep tabular orders in SQL (never vector-chunk tables!), add BM25 hybrid search for exact SKUs, and prepend document/quarter headers at index time (Contextual Retrieval) + reranking.",
      "Make chunks smaller (50 words) and embed all CSV rows.",
      "Increase temperature to 0.8."
    ],
    answerIdx: 0,
    testing: "Deep understanding of retrieval failure modes across tabular data, lexical IDs, and orphaned chunks.",
    pitfall: "Embedding millions of CSV order rows into a vector database expecting top-10 chunks to compute sums.",
    modelAnswer: "Three distinct fixes: First, keep order transactions in SQL behind a Semantic Layer—top-K vector retrieval cannot aggregate millions of rows. Second, dense embeddings blur exact identifiers like `SKU-8841`, so combine Vector Search with BM25 lexical search via Reciprocal Rank Fusion plus a reranker. Third, fix Q1/Q3 confusion using Anthropic's Contextual Retrieval: prepend a concise `[Company, Doc Title, Quarter]` context header to each chunk before indexing so split passages aren't orphaned.",
    code: `# Contextual Hybrid Retrieval Stack:
enriched_chunk = f"[Context: {doc_title}, {fiscal_quarter}, {section}] {raw_chunk}"
# Index enriched_chunk in BOTH Vector DB + BM25 -> Fuse top-150 -> Rerank to top-12`
  },
  {
    id: "iv-4",
    topic: "Token Economics",
    track: "Systems",
    title: "Cutting Agent Latency & Cost by 90% with KV Prompt Caching",
    question: "Your team's Text-to-SQL assistant sends an 18,000-token warehouse schema on every request and costs $1,400/month with slow 6-second latency. On inspection, line 1 of the system prompt is `Current timestamp: ...`. What went wrong and how do you fix it?",
    warmupQ: "Why is line 1 costing thousands of dollars?",
    options: [
      "Timestamps use special expensive Unicode tokens.",
      "KV-cache Prompt Caching matches exact leading prefixes; mutating token #3 invalidates the cache across all 18,000 schema tokens on every call!",
      "Schemas must be written in XML instead of DDL."
    ],
    answerIdx: 1,
    testing: "Inference KV-cache awareness and production cost optimization.",
    pitfall: "Injecting per-request timestamps, user names, or dynamic state above large static instructions and tool schemas.",
    modelAnswer: "Prompt Caching reuses precomputed KV attention tensors only when the leading token prefix matches byte-for-byte. Putting a changing timestamp at line 1 busts the cache for all 18,000 tokens below it. Move all invariant blocks (`Tool Schemas -> System Rules -> 18k Warehouse Schema -> Few-Shot Examples`) to a fixed cached prefix with `cache_control`, and pass dynamic user metadata and timestamps in the final user message—cutting cached input cost by up to 90-95% (cache reads cost 0.05x-0.1x of normal input, depending on the model) and latency by up to 75%.",
    code: `# Optimal Prefix Ordering (Static -> Dynamic):
# [1. Tools] -> [2. System Rules + 18k Schema (CACHED)] -> [3. Dynamic User Turn + Date]`
  },
  {
    id: "iv-5",
    topic: "SQL Verification",
    track: "Data",
    title: "Diagnosing & Fixing 1-to-Many Join Fan-Out with Portable ANSI SQL",
    question: "An AI-drafted query joins `orders` ($1.2M baseline) with `marketing_touches` via `INNER JOIN` and reports $2.5M revenue. Explain both defects and write a portable SQL fix.",
    warmupQ: "What two errors occurred simultaneously?",
    options: [
      "Multi-touch orders duplicated `orders.revenue_usd` across touches (fan-out), while 0-touch organic orders were silently dropped by `INNER JOIN`.",
      "Floating-point overflow in SUM().",
      "GROUP BY doubled NULL keys."
    ],
    answerIdx: 0,
    testing: "Row grain discipline, key cardinality checks, and dialect-portable window functions.",
    pitfall: "Using `SELECT DISTINCT` on the outer sum or writing Postgres-only `DISTINCT ON` in a Snowflake/BigQuery screen.",
    modelAnswer: "First check key cardinality (`COUNT(*) vs COUNT(DISTINCT order_id)` in `marketing_touches`). Joining 1-to-many rows multiplied `orders.revenue_usd` for multi-touch buyers while `INNER JOIN` dropped organic buyers with zero touches. Collapse `marketing_touches` to 1 row per `order_id` inside a CTE using universal ANSI `ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY touched_at DESC)`, switch to `LEFT JOIN`, and verify `SUM(attributed_rev) == $1.2M`.",
    code: `WITH last_touch AS (
  SELECT order_id, channel
  FROM (
    SELECT order_id, channel,
           ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY touched_at DESC) AS rn
    FROM marketing_touches
  ) t WHERE rn = 1
)
SELECT COALESCE(lt.channel, 'Organic') AS channel, SUM(o.revenue_usd) AS rev_usd
FROM orders o
LEFT JOIN last_touch lt ON o.order_id = lt.order_id
GROUP BY 1;`
  },
  {
    id: "iv-6",
    topic: "SQL Verification",
    track: "Data",
    title: "Sparse Time-Series Retention & Missing Zero-Activity Months",
    question: "Write a Month-over-Month (MoM) active-user retention query that won't corrupt `LAG()` when a niche segment has zero active users in February.",
    warmupQ: "Why does naive `GROUP BY DATE_TRUNC('month', event_ts)` break `LAG()`?",
    options: [
      "Zero-event months produce no row at all, so March's `LAG(mau, 1)` reaches back to January instead of 0!",
      "LAG() crashes on integer columns.",
      "DATE_TRUNC skips leap years."
    ],
    answerIdx: 0,
    testing: "Defensive time-series SQL modeling.",
    pitfall: "Running window functions directly over sparse event groupings without a date spine.",
    modelAnswer: "Generate or join an unbroken calendar month spine first, `LEFT JOIN` monthly distinct user counts onto the spine, wrap counts in `COALESCE(m.mau, 0)`, and compute `LAG()` over the continuous spine.",
    code: `WITH RECURSIVE spine AS (
  SELECT CAST('2026-01-01' AS DATE) AS mnth
  UNION ALL
  SELECT CAST(mnth + INTERVAL '1 month' AS DATE) FROM spine WHERE mnth < CAST('2026-12-01' AS DATE)
),
usage AS (
  SELECT CAST(DATE_TRUNC('month', event_at) AS DATE) AS mnth, COUNT(DISTINCT user_id) AS mau
  FROM events GROUP BY 1
)
SELECT s.mnth, COALESCE(u.mau, 0) AS mau,
       LAG(COALESCE(u.mau, 0), 1) OVER (ORDER BY s.mnth) AS prev_mau
FROM spine s LEFT JOIN usage u ON s.mnth = u.mnth ORDER BY 1;`
  },
  {
    id: "iv-7",
    topic: "SQL Performance",
    track: "Data",
    title: "Optimizing a Slow AI-Generated Warehouse Query (SARGability & Pruning)",
    question: "An AI-generated query `SELECT * FROM events WHERE YEAR(event_ts) = 2026` scans 4 TB and takes 90 seconds on a date-partitioned table. How do you optimize it?",
    warmupQ: "What killed partition pruning?",
    options: [
      "Wrapping `event_ts` inside `YEAR(...)` prevented partition pruning, and `SELECT *` read every column across columnar storage.",
      "2026 should be written in Roman numerals.",
      "Missing `ORDER BY` slowed the scan."
    ],
    answerIdx: 0,
    testing: "Warehouse cost/performance literacy (`EXPLAIN`, partition pruning, columnar projection).",
    pitfall: "Leaving functions wrapped around indexed or partitioned timestamp columns.",
    modelAnswer: "Two fixes cut scanned bytes by >95%: First, restore SARGability and partition pruning by replacing `YEAR(event_ts) = 2026` with direct range bounds (`event_ts >= '2026-01-01' AND event_ts < '2027-01-01'`). Second, replace `SELECT *` with explicit required columns so columnar engines (Snowflake, BigQuery, Parquet) skip unneeded column blocks.",
    code: `SELECT user_id, event_name, event_ts
FROM analytics.events
WHERE event_ts >= TIMESTAMP '2026-01-01 00:00:00'
  AND event_ts <  TIMESTAMP '2027-01-01 00:00:00';`
  },
  {
    id: "iv-8",
    topic: "Experimentation & Stats",
    track: "Data",
    title: "Catching Sample Ratio Mismatch (SRM) & Day-4 Peeking in A/B Tests",
    question: "At Day 4 of a planned 14-day 50/50 A/B test, Control has 52,300 users (4.0% conv) and Treatment has 47,700 users (4.25% conv, p = 0.024). An AI summary recommends shipping immediately. Do you agree?",
    warmupQ: "Why must this launch be blocked?",
    options: [
      "No—ship immediately whenever p < 0.05.",
      "Block launch: 52,300 vs 47,700 fails a chi-square Sample Ratio Mismatch check (`p < 1e-40`, proving broken bucketing/telemetry!), plus Day-4 peeking misses weekly seasonality and guardrail checks.",
      "Wait until Control reaches 100,000 users while pausing Treatment."
    ],
    answerIdx: 1,
    testing: "Statistical experimentation integrity beyond naive p-value reading.",
    pitfall: "Trusting `p = 0.024` when the 52.3% / 47.7% split proves severe selection/logging bias.",
    modelAnswer: "Block shipping immediately. First, run a chi-square Sample Ratio Mismatch test on `[52300, 47700]` vs `[50000, 50000]`—`p < 1e-40` proves assignment or client event logging is broken (for example, slower Treatment code dropping mobile users), rendering conversion p-values invalid. Second, peeking at Day 4 inflates false positives and misses weekend behavior. Third, verify guardrail metrics (latency, crashes, refunds) before any ship decision.",
    code: `from scipy.stats import chisquare
_, p_srm = chisquare([52300, 47700], [50000, 50000])
assert p_srm >= 0.001, f"Invalid experiment — SRM detected (p={p_srm:.2e})"`
  },
  {
    id: "iv-9",
    topic: "KPI & Business Triage",
    track: "Data",
    title: "Simpson's Paradox & The 9:15 AM Executive Slack Revenue Drop",
    question: "At 9:15 AM, your VP messages: 'Weekly revenue is down 12%—ask AI why before my 10 AM meeting!' Walk through your exact 45-minute diagnostic workflow.",
    warmupQ: "What is Step 1 (Minutes 0–10)?",
    options: [
      "Ask an LLM to brainstorm 10 macroeconomic hypotheses.",
      "Verify data freshness (`MAX(loaded_at)`), apples-to-apples hour/day cutoffs, and tracking health first—then decompose `Revenue = Sessions * Conv% * AOV` and isolate segments.",
      "Rebuild the executive BI dashboard in a new tool."
    ],
    answerIdx: 1,
    testing: "Structured diagnostic calm under executive pressure.",
    pitfall: "Running open-ended correlation fishing on stale or partially loaded morning tables.",
    modelAnswer: "Minutes 0–10: Triage pipeline freshness, equal day-of-week cutoffs, and payment/tracking outages. Minutes 10–25: Run a grain-safe Metric Tree decomposition (`Revenue = Sessions * Conversion * AOV`, split by `New vs. Renewal`) to isolate which exact mathematical lever fell. Minutes 25–35: Slice that lever across channel, device, geo, and app version (checking for Simpson's Paradox mix shifts) to pinpoint the segment driving >80% of variance. Minutes 35–45: Deliver a reconciled 3-bullet Slack brief (Root Cause, Verified Numbers, Next Action).",
    code: `-- Decompose Revenue = Sessions * Conv% * AOV across equal weekday cutoffs:
SELECT week_start, COUNT(DISTINCT session_id) AS sessions,
       COUNT(DISTINCT order_id) * 1.0 / NULLIF(COUNT(DISTINCT session_id), 0) AS conv_rate,
       SUM(net_rev_usd) / NULLIF(COUNT(DISTINCT order_id), 0) AS aov_usd
FROM analytics_safe.v_funnel_daily
WHERE day_of_week <= EXTRACT(DOW FROM CURRENT_DATE - 1) GROUP BY 1;`
  },
  {
    id: "iv-10",
    topic: "Python & Assertions",
    track: "Data",
    title: "Programmatic Verification & Shifted Rolling Anomaly Z-Scores in Pandas",
    question: "How do you prevent AI-written Pandas scripts from silently corrupting data during merges or missing DAU anomalies on flat/spike days?",
    warmupQ: "Which combination provides real programmatic guarantees?",
    options: [
      "Visually inspect `df.head(10)` after running scripts.",
      "Enforce `pd.merge(..., validate='many_to_one')`, row/sum conservation assertions, `.shift(1)` prior-window baselines, and `np.where(std > 0, ...)` zero-variance guards.",
      "Convert all floats to strings."
    ],
    answerIdx: 1,
    testing: "Defensive Python data engineering habits.",
    pitfall: "Trusting `df.head()` or including today's huge outlier inside its own rolling mean/std window.",
    modelAnswer: "Embed assertions that fail loudly: pass `validate='many_to_one'` in `pd.merge()`, assert row conservation (`len(out) == len(left)`), and assert `np.isclose(out['rev'].sum(), raw_rev)`. For rolling Z-score anomaly detection, sort chronologically, `.shift(1)` so today is judged strictly against the prior 7 normal days, and guard `std == 0` with `np.where`.",
    code: `merged = orders.merge(users, on="user_id", how="left", validate="many_to_one")
assert len(merged) == len(orders) and np.isclose(merged["rev"].sum(), orders["rev"].sum())`
  },
  {
    id: "iv-11",
    topic: "Claude Code Systems",
    track: "Systems",
    title: "Routing Across CLAUDE.md, 3-Tier Skills, Hooks, Subagents & Rewind",
    question: "How do you decide what belongs in `CLAUDE.md`, `CLAUDE.local.md`, a `SKILL.md`, a `Hook`, or a `Subagent`—and how do you recover when an exploration goes wrong?",
    warmupQ: "Choose the accurate architectural mapping:",
    options: [
      "Put every rule, script, and safety check inside a 3,000-line CLAUDE.md.",
      "Lean team facts -> CLAUDE.md; personal paths -> CLAUDE.local.md; on-demand playbooks + scripts whose code never enters context -> 3-Tier SKILL.md; fail-closed mechanical checks -> exit-2 Hooks; isolated reviews -> Subagents; dead-end rollback -> /rewind.",
      "Hooks are only for documentation comments."
    ],
    answerIdx: 1,
    testing: "Practical command of Claude Code context budgets, determinism, and session steering.",
    pitfall: "Bloating `CLAUDE.md` with rare procedures or trusting prompt prose for critical file protection.",
    modelAnswer: "Route by context cost and determinism: `./CLAUDE.md` (~35 lines) holds universal team invariants while gitignored `./CLAUDE.local.md` holds personal DB paths. Repeatable procedures go in `.claude/skills/<name>/SKILL.md` so Tier-1 loads only ~50 tokens at boot and Tier-3 helper scripts execute outside the context window. Non-negotiable guardrails go in `.claude/settings.json` Hooks (`PreToolUse` on `Edit|Write|Bash` and `Stop` pytest gates using `exit 2` + `stderr` + `stop_hook_active`). Unbiased reviews run in isolated Subagents, and dead-end explorations are rolled back cleanly via `Esc+Esc` (`/rewind`).",
    code: `# Context & Determinism Routing:
# Always-true rule (<40 lines) -> ./CLAUDE.md (+ ./CLAUDE.local.md)
# On-demand SOP + CLI scripts  -> .claude/skills/<name>/SKILL.md
# Unbreakable mechanical lock  -> .claude/settings.json (exit 2 + stderr)`
  },
  {
    id: "iv-12",
    topic: "Claude Code Systems",
    track: "Systems",
    title: "Deep MCP: Tools vs. Resources vs. Prompts & Team .mcp.json",
    question: "Explain the three primitives of the Model Context Protocol (MCP) and how you share a governed warehouse MCP setup across a team without committing secrets.",
    warmupQ: "What are MCP's three primitives?",
    options: [
      "Tables, Columns, and Indexes.",
      "Tools (model-invoked functions), Resources (URI-addressed context data like schemas), and Prompts (standardized server workflow templates), shared via `--scope project` `.mcp.json` + `${ENV_VAR}`.",
      "GET, POST, and DELETE."
    ],
    answerIdx: 1,
    testing: "Complete MCP architectural literacy beyond basic tool wrappers.",
    pitfall: "Registering team servers in `--scope local` (`~/.claude.json`) or hardcoding DB passwords in `.mcp.json`.",
    modelAnswer: "MCP exposes three primitives: `Tools` (executable functions like `run_readonly_sql`), `Resources` (passive URI-addressed context like `warehouse://kpis`), and `Prompts` (reusable server templates like `/warehouse:kpi_drop_triage`). Test servers with MCP Inspector and register them using `claude mcp add --scope project` to write a git-shared `.mcp.json` referencing `${READONLY_DB_URL}` environment variables—while keeping connected servers minimal so idle tool schemas don't bloat context.",
    code: `claude mcp add --transport stdio --scope project warehouse \\
  -- uvx mcp-server-duckdb --db-path warehouse/analytics.duckdb --readonly`
  },
  {
    id: "iv-13",
    topic: "Loop Engineering",
    track: "Systems",
    title: "Designing Bounded Self-Correcting Loops & Parallel Worktrees",
    question: "How do you architect a multi-agent Evaluator–Optimizer loop that avoids confirmation bias, file/database lock collisions, and runaway overnight token bills?",
    warmupQ: "Which four safeguards are essential?",
    options: [
      "Upfront SPEC.md, fast deterministic test gate, fresh-context critic subagents, Git Worktrees (`claude -w`), and `--max-turns` / `--max-budget-usd` caps.",
      "One infinite `while true` loop inside a single shared directory.",
      "Asking the builder chat to grade itself 1–10."
    ],
    answerIdx: 0,
    testing: "Production loop reliability, concurrency isolation, and cost control.",
    pitfall: "Running concurrent agents in one working tree or omitting budget/turn caps on headless `claude -p`.",
    modelAnswer: "First lock `SPEC.md`. Second, run deterministic assertions (`pytest` grain & sum checks) before invoking LLM reviewers. Third, run parallel specialist reviewers in fresh isolated subagent contexts seeing only `SPEC.md` + output to prevent confirmation bias. Fourth, isolate concurrent builder variants in Git Worktrees (`claude -w`) so edits and DuckDB locks never collide, and cap headless CI runs with `--max-turns`, `--max-budget-usd`, and scoped `--allowedTools`.",
    code: `claude -p "Fix failing cohort spine tests" \\
  --allowedTools "Read,Edit,Bash(python3 -m pytest *)" \\
  --max-turns 8 --max-budget-usd 1.00 --output-format json`
  },
  {
    id: "iv-14",
    topic: "Evals & Error Analysis",
    track: "Both",
    title: "Trace-Driven Error Attribution, Dataframe SQL Evals & LLM-as-a-Judge",
    question: "Your 4-stage analytics agent fails 25% of user requests. How do you decide what to fix first, and how do you automate grading for both SQL queries and executive text summaries?",
    warmupQ: "How should SQL vs. prose be graded?",
    options: [
      "Grade SQL by exact text-string matching and ask an LLM to rate prose 1–10.",
      "Tally component failures across 40 execution traces to fix the top bottleneck first; grade SQL via executed dataframe equality (`assert_frame_equal`) and grade prose via a calibrated binary boolean LLM-as-a-Judge rubric.",
      "Eyeball 3 examples after each deploy."
    ],
    answerIdx: 1,
    testing: "Empirical evaluation discipline from Andrew Ng's Agentic AI methodology.",
    pitfall: "String-matching SQL queries (penalizing valid CTE variations) or tuning low-impact pipeline steps without trace attribution.",
    modelAnswer: "Start with trace error attribution: inspect ~40 failed execution traces in a simple frequency table to find which component fails most often (e.g., ambiguous metric lookup vs. SQL syntax) and attack the #1 bottleneck first. For automated regression evals, execute agent SQL against a deterministic test database and assert result-dataframe equality against golden SQL. For narrative summaries, use a separate LLM-as-a-Judge with binary yes/no criteria (numbers grounded in tool output, zero unverified causal claims) calibrated against human judgments.",
    code: `pd.testing.assert_frame_equal(con.execute(agent_sql).df(), con.execute(gold_sql).df(), check_dtype=False)`
  },
  {
    id: "iv-15",
    topic: "Security & Governance",
    track: "Both",
    title: "Semantic Layers, PII Masking & Stopping Indirect Prompt Injection",
    question: "An agent summarizes customer survey rows and queries warehouse metrics. How do you stop metric drift across departments AND prevent a malicious survey comment from exfiltrating customer PII?",
    warmupQ: "How do you break the 'Lethal Trifecta'?",
    options: [
      "Add 'Do not leak PII' to the system prompt on an admin DB role.",
      "Route metrics through a Semantic Layer (`metrics.yml`/dbt), expose only PII-stripped read-only views, wrap free-text in `<untrusted_row>` tags, and sandbox outbound network calls.",
      "Limit queries to 500 rows."
    ],
    answerIdx: 1,
    testing: "Enterprise data governance and AI security boundaries.",
    pitfall: "Giving an agent raw PII table access alongside untrusted CSV text and open outbound network/webhook tools.",
    modelAnswer: "Eliminate metric drift by requiring queries to use a certified Semantic Layer (`metrics.yml` / dbt MetricFlow) rather than raw tables. Eliminate exfiltration risk by breaking the Lethal Trifecta mechanically: connect via read-only credentials to sanitized views where raw emails/SSNs are omitted or hashed, quarantine free-text survey cells inside XML data tags, and block arbitrary outbound HTTP/shell egress in a sandbox.",
    code: `# Defense-in-Depth:
# 1. Semantic Layer (single KPI definition)
# 2. Sanitized read-only view (zero raw PII enters context)
# 3. Network egress sandbox (zero unapproved outbound URLs)`
  },
  {
    id: "iv-16",
    topic: "Behavioral & Non-CLI",
    track: "Data",
    title: "Spreadsheet / Tableau Grain Traps & The 'Framing -> Speed -> System' Pitch",
    question: "In a role centered on SQL, Excel, and Tableau (no CLI engineering), how do you use Claude safely—and what silent grain bugs do you check in Excel and Tableau?",
    warmupQ: "Which Excel & Tableau trap pair is critical to verify?",
    options: [
      "Excel `XLOOKUP` silently dropping 2nd/3rd partial refunds on 1-to-many keys (use `SUMIFS` + `SUBTOTAL(109)`), and Tableau visuals fanning out order revenue without `{ FIXED [order_id] : MIN([order_revenue]) }` LOD locks.",
      "Font choices on chart titles.",
      "Excel sheet tab colors."
    ],
    answerIdx: 0,
    testing: "Real-world spreadsheet/BI craftsmanship and confident ownership of AI-assisted workflows.",
    pitfall: "Claiming AI does your analysis automatically or overlooking 1-to-many grain bugs outside SQL.",
    modelAnswer: "I structure my workflow around Framing -> Speed -> System. I own business framing—locking schemas and KPI exclusions inside a `claude.ai` Project with XML tags. Claude accelerates SQL CTEs, unstructured text categorization, and complex formulas 3x. Then I enforce verification across every tool: in SQL, cardinality checks and calendar spines; in Excel, using `SUMIFS` rather than `XLOOKUP` on 1-to-many rows plus `SUBTOTAL(109)` and a `$0.00` `Reconcile_Check` tab; and in Tableau, `{ FIXED [order_id] : MIN([order_revenue]) }` LOD expressions so multi-item joins never inflate executive KPI cards.",
    code: `/* Excel Reconcile Gate: */ =ROUND(SUM(Summary!B2:B13) - SUBTOTAL(109, Raw_Orders!F2:F50000), 2)
/* Tableau Grain Lock:   */ { FIXED [order_id] : MIN([net_order_revenue_usd]) }`
  },
  {
    id: "iv-17",
    topic: "Causal Inference & Stats",
    track: "Data",
    title: "Self-Selection Bias When AI Narrates Feature Retention ('2.4x Higher Retention!')",
    question: "An AI analysis of product logs reports: 'Users who tried our new AI Bookmarks feature have 2.4x higher 90-day retention than non-users—we should force every new signup through Bookmarks during onboarding!' How do you audit this conclusion?",
    warmupQ: "What statistical flaw invalidates the causal claim?",
    options: [
      "Observational self-selection & survivorship bias: highly active power users naturally discover advanced features AND retain at high rates—correlation does not prove Bookmarks caused the retention lift.",
      "90 days is too long to measure retention.",
      "Multipliers above 2.0x are impossible in SaaS."
    ],
    answerIdx: 0,
    testing: "Causal reasoning vs. naive observational correlation in AI-generated product insights.",
    pitfall: "Recommending a disruptive onboarding mandate based on unconditioned observational feature usage.",
    modelAnswer: "That headline confuses observational selection with causation. Users who explore an advanced Bookmarks menu are disproportionately multi-week power users (survivorship and activity-level confounding). Before recommending an onboarding mandate, I do three checks: (1) condition on pre-adoption tenure and baseline activity deciles (comparing equally active users who adopted vs. didn't), (2) run a pre/post Difference-in-Differences (DiD) or propensity-matched check on within-user retention trajectory, and (3) validate causally with a randomized onboarding A/B experiment measuring overall cohort retention.",
    code: `-- Condition on pre-feature baseline engagement bucket first:
SELECT baseline_active_days_bucket, used_bookmarks,
       COUNT(DISTINCT user_id) AS users,
       ROUND(100.0 * AVG(CASE WHEN retained_d90 THEN 1.0 ELSE 0.0 END), 2) AS d90_ret_pct
FROM cohort_feature_study
GROUP BY 1, 2 ORDER BY 1, 2;`
  },
  {
    id: "iv-18",
    topic: "Unstructured Extraction",
    track: "Both",
    title: "Zero-Hallucination Financial PDF & Slide Chart Extraction Pipeline",
    question: "Finance wants Claude to extract quarterly line items and KPI charts across 400 multi-column vendor PDFs into Postgres. What multimodal extraction traps will corrupt numbers, and how do you guard against them?",
    warmupQ: "Which deterministic guardrail catches dropped rows and sign flips?",
    options: [
      "Ask Claude to double-check its own math inside the prompt.",
      "Schema fields capturing explicit period/header context + raw string alongside normalized signed float (handling `(1,420)` negatives & `$142¹` footnotes) + a hard Python assertion `sum(line_items) == stated_invoice_total` routing mismatches to review.",
      "Convert PDFs to plain Notepad text, stripping all table borders first."
    ],
    answerIdx: 1,
    testing: "Multimodal PDF/Vision document engineering and accounting control-total validation.",
    pitfall: "Parsing `(1,420)` as `+1420`, merging footnote digits (`$142¹` -> `$1,421`), or trusting multi-page tables without reconciling against stated totals.",
    modelAnswer: "Four safeguards make PDF financial extraction production-safe: First, pass native PDF pages (preserving visual grid alignment) into a Pydantic schema requiring explicit `column_header_path` per cell so spanning headers don't shift columns. Second, extract both `raw_display_text` and normalized `amount_usd`, explicitly stripping footnote superscripts and parsing accounting parentheses `(1,420)` as `-1420.00`. Third, for embedded charts, extract `y_axis_min`, `y_axis_max`, and dual-axis units before interpreting slopes. Fourth, run a deterministic Python control-sum gate (`assert np.isclose(sum(items), stated_total)`) and quarantine any mismatch for human review.",
    code: `assert np.isclose(sum(x.amount_usd for x in doc.line_items), doc.stated_total_usd, atol=0.02), (
    f"Control-sum mismatch on {doc.pdf_name}: quarantine for human review!"
)`
  },
  {
    id: "iv-19",
    topic: "Python & Assertions",
    track: "Data",
    title: "Dirty-Data Audits & Fuzzy Entity Resolution Across 40,000 Messy CRM Names",
    question: "You need to join 40,000 CRM records (`'Stripe, Inc.'`, `'STRIPE UK LTD'`, mixed `03/04/2026` dates) to billing logs (`'stripe.com'`) with no shared foreign key. Why shouldn't you paste the lists into an LLM chat, and how do you use Claude properly?",
    warmupQ: "What is the scalable, auditable workflow?",
    options: [
      "Paste 40,000 rows into 20 chat prompts and combine the pasted replies.",
      "Have Claude write a deterministic Python canonicalization + blocking/fuzzy-similarity script (`rapidfuzz`) that outputs a versioned `entity_bridge.csv` with confidence scores, auto-accepting >=0.95 and routing 0.80–0.94 to human/LLM tie-break.",
      "Join on `LEFT(company_name, 4)` in SQL."
    ],
    answerIdx: 1,
    testing: "Practical data-cleaning engineering when schemas lack clean join keys.",
    pitfall: "Blowing up token budgets with bulk row pasting or joining blindly on truncated prefixes.",
    modelAnswer: "Pasting 40,000 rows wastes hundreds of thousands of tokens and produces non-reproducible matches. Instead, inspect 30 representative dirty rows and have Claude write a deterministic Python script: (1) normalize timestamps explicitly by source locale, (2) canonicalize company strings (lowercase, strip punctuation and legal suffixes like `inc`, `ltd`, `llc`, `gmbh`), (3) block by first token/domain root and compute `rapidfuzz` similarity scores, and (4) emit an auditable `entity_bridge.csv` where high-confidence matches pass, medium-confidence pairs (`0.80–0.94`) get reviewed, and unmatched entities stay explicit.",
    code: `import re
LEGAL_SUFFIX = re.compile(r"\\b(inc|llc|ltd|corp|gmbh|co|plc|uk|us)\\b", re.I)
def canonical_org(name: str) -> str:
    s = re.sub(r"[^a-z0-9\\s]", " ", name.lower().split(".")[0])
    return re.sub(r"\\s+", " ", LEGAL_SUFFIX.sub("", s)).strip()`
  },
  {
    id: "iv-20",
    topic: "RAG & Retrieval",
    track: "Both",
    title: "Auditing BI Copilots (Average-of-Averages) & Designing Ergonomic Agent Tools",
    question: "A self-serve BI Copilot over raw warehouse tables gives executives wrong regional conversion rates AND crashes agent sessions by dumping 50,000 raw rows into context. How do you fix both the metric layer and the MCP tool design?",
    warmupQ: "What fixes both the ratio math and context overflow?",
    options: [
      "Define ratios as `SUM(orders) / NULLIF(SUM(sessions), 0)` in a Semantic Layer (preventing unweighted `AVG(conv_rate)`), cap MCP tool outputs to 100 rows + total count metadata, and return actionable column hints on SQL errors.",
      "Switch from bar charts to pie charts.",
      "Allow unlimited 500,000-row JSON tool responses."
    ],
    answerIdx: 0,
    testing: "BI Copilot governance and Anthropic's agent tool ergonomics principles.",
    pitfall: "Allowing `AVG(precomputed_ratio)` across unequal group sizes or returning unbounded query results into the context window.",
    modelAnswer: "Two architectural fixes: On the metric side, raw tables tempt BI Copilots to run `AVG(daily_conv_rate)`, weighting a 20-session Sunday equal to a 100,000-session Monday—so lock certified ratio formulas (`SUM(numerator) / NULLIF(SUM(denominator), 0)`) inside the Semantic Layer. On the MCP tool side, enforce hard output caps (`LIMIT 100` rows + a metadata line `'Showing 100 of 48,200 rows; aggregate in SQL'`), document exact ISO date formats in parameter docstrings, and return valid column names inside error messages so the agent self-corrects in one turn.",
    code: `# Agent-Ergonomic Tool Output Guard:
df = con.execute(sql).fetchdf()
preview = df.head(100).to_markdown(index=False)
return f"Total rows: {len(df)} (showing max 100)\\n{preview}"`
  }
];

const STARTER_TEMPLATES = [
  {
    id: "st-claude-md",
    filename: "CLAUDE.md",
    category: "4-Tier Team Constitution",
    summary: "Shared git-committed project rules (<35 lines). Pair with gitignored `CLAUDE.local.md` for personal local database paths.",
    code: `# Project Constitution — Analytics & Agentic Engineering
# Note: Personal machine overrides belong in ./CLAUDE.local.md (gitignored)

## 1. Runtime & Verification Gate
- Local warehouse: DuckDB (warehouse/analytics.duckdb) | Portable ANSI SQL
- Mandatory verification suite: python3 -m pytest -q tests/test_verify_metrics.py

## 2. Data Governance Boundaries
- data/raw/ is IMMUTABLE. Never edit, overwrite, or delete raw source exports.
- Write cleaned datasets to data/clean/ and verified briefs to reports/.
- Never query or print raw PII (email, phone, ssn); use analytics_safe.* views.

## 3. Analytical & Statistical Standards
- Monetary columns ending in _cents are integers: divide by 100.0 for USD.
- Exclude internal test accounts everywhere: WHERE is_internal_test = FALSE.
- Pre-aggregate 1-to-many child CTEs before joining; check COUNT(*) vs COUNT(DISTINCT key).
- Anchor all time-series and LAG() retention metrics to a continuous calendar spine.
- Check Sample Ratio Mismatch (chisquare p >= 0.001) before evaluating any A/B test.
- Write baseline totals to reports/facts.md before running directed /compact.`
  },
  {
    id: "st-skill-audit",
    filename: ".claude/skills/data-audit/SKILL.md",
    category: "3-Tier Progressive Skill",
    summary: "Costs ~50 tokens at startup; loads full checklist on match; runs Tier-3 profiling scripts via CLI outside the context window.",
    code: `---
name: data-audit
description: Profiles datasets, checks primary-key cardinality, prevents join fan-out and sparse-date gaps, checks A/B SRM, and verifies $0.00 baseline reconciliation. Use when inspecting, cleaning, analyzing, or validating CSV, Parquet, or SQL tables.
argument-hint: "[file-or-table-name]"
allowed-tools: Read, Grep, Glob, Bash(python3 .claude/skills/data-audit/scripts/*), Bash(python3 -m pytest *)
---

# Verified Data Audit Playbook
Target dataset or view: **$ARGUMENTS**

## Step 1: Tier-3 Read-Only Profile (Zero Script-Code Context Tax)
- Execute \`python3 .claude/skills/data-audit/scripts/profile_table.py "$ARGUMENTS"\` (or query row count, types, date bounds, null %, and PK duplicates).
- Save exact unjoined baseline row count and revenue total to \`reports/facts.md\`.

## Step 2: Grain-Safe Transformation
- Collapse 1-to-many child tables inside CTEs using \`GROUP BY\` or ANSI \`ROW_NUMBER() OVER (PARTITION BY ...)\`.
- In Pandas, pass \`validate="many_to_one"\` or \`"one_to_one"\` to every \`.merge()\`.
- Anchor monthly/daily trends to an unbroken calendar spine (\`LEFT JOIN\` + \`COALESCE(val, 0)\`).

## Step 3: Automated Reconciliation & Segment Check
- Run \`python3 -m pytest -q tests/test_verify_metrics.py\`. Post-join totals must match raw baseline ($0.00 diff).
- Decompose headline rate changes across >=2 dimensions (tier, channel, device) to rule out Simpson's Paradox.

## Step 4: Executive Decision Brief
- Deliver: (1) Verified Finding, (2) Reconciled Numbers & Caveats, (3) Recommended Action.`
  },
  {
    id: "st-hooks-json",
    filename: ".claude/settings.json",
    category: "Fail-Closed Hooks (Exit 2)",
    summary: "Blocks `data/raw/` mutations across `Edit|Write|Bash` and gates turn completion on passing `pytest` assertions with `stop_hook_active` protection.",
    code: `{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write|Bash",
        "hooks": [
          {
            "type": "command",
            "command": "python3 -c \\"import sys, json, re\\ntry:\\n d = json.load(sys.stdin); nm = d.get('tool_name', ''); ti = d.get('tool_input', {})\\n fp = ti.get('file_path', ''); cmd = ti.get('command', '')\\n raw_edit = nm in ('Edit', 'Write') and 'data/raw' in fp\\n raw_bash = nm == 'Bash' and 'data/raw' in cmd and bool(re.search(r'(>|tee|mv|cp|rm|sed\\\\s+-i)', cmd))\\n if raw_edit or raw_bash:\\n  sys.stderr.write('GUARDRAIL BLOCKED: data/raw/ is immutable! Write outputs to data/clean/.\\\\n'); sys.exit(2)\\nexcept Exception as e:\\n sys.stderr.write(f'Hook fail-closed error: {e}\\\\n'); sys.exit(2)\\""
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "python3 -c \\"import sys, json, subprocess\\nd = json.load(sys.stdin)\\nif d.get('stop_hook_active'): sys.exit(0)\\nr = subprocess.run(['python3', '-m', 'pytest', '-q', 'tests/test_verify_metrics.py', '--maxfail=2'], capture_output=True, text=True)\\nif r.returncode != 0:\\n sys.stderr.write('RECONCILIATION FAILED — fix before completing turn:\\\\n' + r.stdout + r.stderr); sys.exit(2)\\""
          }
        ]
      }
    ]
  }
}`
  },
  {
    id: "st-pytest-verify",
    filename: "tests/test_verify_metrics.py",
    category: "Deterministic Pytest Harness",
    summary: "Automated assertion suite testing join fan-out revenue conservation, calendar spine continuity, and A/B Sample Ratio Mismatch.",
    code: `"""Deterministic Verification Harness — enforces grain, spine continuity, and SRM validity."""
import numpy as np
import pandas as pd
from scipy.stats import chisquare


def rollup_orders_grain_safe(orders: pd.DataFrame, promos: pd.DataFrame) -> pd.DataFrame:
    promo_agg = promos.groupby("order_id", as_index=False).agg(promo_cnt=("promo_code", "count"))
    out = orders.merge(promo_agg, on="order_id", how="left", validate="one_to_one")
    out["promo_cnt"] = out["promo_cnt"].fillna(0).astype(int)
    return out


def test_zero_join_fanout_and_revenue_conservation():
    orders = pd.DataFrame({"order_id": ["O-1", "O-2"], "net_rev_usd": [100.0, 50.0]})
    promos = pd.DataFrame({"order_id": ["O-1", "O-1", "O-1"], "promo_code": ["A", "B", "C"]})
    clean = rollup_orders_grain_safe(orders, promos)
    assert clean["order_id"].is_unique
    assert len(clean) == len(orders)
    assert np.isclose(clean["net_rev_usd"].sum(), orders["net_rev_usd"].sum())


def test_calendar_spine_preserves_quiet_months():
    spine = pd.DataFrame({"mnth": pd.date_range("2026-01-01", "2026-03-01", freq="MS")})
    events = pd.DataFrame({"mnth": pd.to_datetime(["2026-01-01", "2026-03-01"]), "mau": [420, 210]})
    out = spine.merge(events, on="mnth", how="left")
    out["mau"] = out["mau"].fillna(0).astype(int)
    out["prev_mau"] = out["mau"].shift(1)
    assert out.loc[out["mnth"] == "2026-03-01", "prev_mau"].iloc[0] == 0


def test_ab_split_has_no_srm():
    _, p_srm = chisquare(f_obs=[50120, 49880], f_exp=[50000, 50000])
    assert p_srm >= 0.001`
  },
  {
    id: "st-pydantic-extract",
    filename: "pipelines/extract_tickets.py",
    category: "Unstructured-to-SQL Extractor",
    summary: "Pydantic schema & prompt-cached batch template for turning unstructured churn emails/PDFs into validated SQL rows.",
    code: `from typing import Literal, Optional
from pydantic import BaseModel, Field

class SupportTicketRow(BaseModel):
    ticket_id: str
    account_id: str
    churn_driver: Literal[
        "pricing", "missing_feature", "reliability_bug",
        "competitor_switch", "business_closed", "unspecified"
    ]
    competitor: Optional[str] = Field(default=None, description="Competitor named verbatim, else null")
    evidence_quote: Optional[str] = Field(
        default=None, description="Exact 1-sentence substring from ticket proving churn_driver"
    )

SYSTEM_EXTRACTION_RUBRIC = """Extract customer cancellation tickets strictly into SupportTicketRow JSON.
- If no product complaint or reason is stated, set churn_driver='unspecified' and evidence_quote=null.
- Never infer or fabricate competitor names not explicitly written in <ticket_text>."""`
  },
  {
    id: "st-subagent-critic",
    filename: ".claude/agents/data-critic.md",
    category: "Fresh-Context Subagent",
    summary: "Isolated read-only reviewer subagent for Spec-to-Critic Loop Development.",
    code: `---
name: data-critic
description: Fresh-context read-only SQL, experimentation, and governance auditor.
tools: Read, Grep, Glob
disallowedTools: Write, Edit
model: sonnet
maxTurns: 10
---

Audit the target files independently against SPEC.md and these 6 defect classes:
1. Join Fan-Out & ANSI Portability (ROW_NUMBER() over DISTINCT ON; pre-aggregated child CTEs)
2. Sparse Time-Series Continuity (calendar spine + LEFT JOIN + COALESCE before LAG)
3. SARGability & Column Projection (no functions wrapping partitioned timestamp columns)
4. Simpson's Paradox & Denominator Mix Shifts (segment breakdown verified)
5. Experimentation Validity (Sample Ratio Mismatch chi-square p >= 0.001, >=7-day cycle, guardrails)
6. PII & Semantic Compliance (sanitized views only; definitions match metrics_semantic_layer.yml)

Return STATUS: PASS or STATUS: NEEDS_FIX with exact file:line findings.`
  },
  {
    id: "st-semantic-mcp",
    filename: "metrics_semantic_layer.yml",
    category: "Semantic Layer & .mcp.json",
    summary: "Single-source-of-truth metric definitions paired with git-shared `.mcp.json` configuration.",
    code: `version: 1
entities:
  - name: subscription
    primary_key: sub_id
    sanitized_view: analytics_safe.v_subscriptions
    global_filter: "is_internal_test = FALSE"

metrics:
  - name: net_mrr_usd
    description: "Active monthly recurring revenue net of discounts in USD"
    grain: [calendar_month, sub_id]
    sql: "SUM(CASE WHEN status = 'active' THEN (gross_mrr_cents - discount_cents) / 100.0 ELSE 0 END)"

  - name: net_revenue_retention_pct
    description: "Cohort NRR = Ending Cohort MRR / Starting Cohort MRR"
    requires_calendar_spine: true
    sql: "100.0 * SUM(ending_cohort_mrr_usd) / NULLIF(SUM(starting_cohort_mrr_usd), 0)"`
  }
];

const COURSE_GLOSSARY = [
  { term: "Token", cat: "LLM Core", def: "Sub-word chunk (~0.75 English words; numbers and CSV commas fracture into multiple tokens) processed by a language model.", analogy: "Billing and memory measured by syllable rather than word—raw CSV dumps exhaust memory rapidly.", modIdx: 0 },
  { term: "Prompt Caching (KV-Cache)", cat: "Economics", def: "Reusing precomputed attention tensors across identical leading prompt prefixes to cut input token costs by up to 90-95% (cache reads cost 0.05x-0.1x of normal input, depending on the model) and latency by up to 75%.", analogy: "Keeping your textbook open to Chapter 4 on your desk instead of re-reading Chapters 1–4 from scratch before every question.", modIdx: 0 },
  { term: "Extended Thinking", cat: "LLM Core", def: "Dedicated internal reasoning tokens Claude spends planning edge cases and multi-step logic prior to emitting tool calls or visible text.", analogy: "Working through edge cases on scratch paper before writing the final spreadsheet formula.", modIdx: 0 },
  { term: "4D Fluency Framework", cat: "Strategy", def: "Anthropic's operational model: Delegation (who owns what), Description (clear context), Discernment (critical audit), and Diligence (governance).", analogy: "A pilot's pre-flight, autopilot monitoring, and manual landing checklist.", modIdx: 0 },
  { term: "Context Rot", cat: "Context", def: "Degradation in recall and instruction adherence when a context window is stuffed with noisy, irrelevant history or files.", analogy: "Burying a 1-page contract clause inside a 600-page binder of unrelated memos.", modIdx: 1 },
  { term: "Semantic vs. Procedural Memory", cat: "Memory", def: "Semantic memory stores domain facts (`CLAUDE.md`, data dictionaries); Procedural memory stores on-demand how-to workflows (`SKILL.md`).", analogy: "A company glossary (Semantic) versus a Friday closing checklist binder (Procedural).", modIdx: 1 },
  { term: "Structured Extraction (Pydantic)", cat: "Data Pipelines", def: "Converting unstructured PDFs, emails, and tickets into schema-validated rows with closed enums, null escape hatches, and verbatim evidence quotes.", analogy: "Turning a pile of handwritten customer comment cards into a clean, filterable SQL table.", modIdx: 1 },
  { term: "Embeddings & Vector Search", cat: "Retrieval", def: "Mapping text passages to numeric coordinates so conceptually similar passages retrieve even without shared keywords.", analogy: "Shelving library books by topic neighborhood rather than exact title spelling.", modIdx: 2 },
  { term: "BM25 Hybrid Search", cat: "Retrieval", def: "Combining exact lexical keyword matching (BM25) with semantic vector embeddings via Reciprocal Rank Fusion.", analogy: "Pairing a thematic librarian (Vectors) with an exact Ctrl+F part-number index (BM25).", modIdx: 2 },
  { term: "Contextual Retrieval", cat: "Retrieval", def: "Prepending concise document identity (`[Company, Doc, Quarter]`) to each chunk before indexing—cutting retrieval failures by 67% when paired with hybrid search & reranking.", analogy: "Stamping the report title and date at the top of every loose printed page before filing.", modIdx: 2 },
  { term: "Agentic RAG", cat: "Retrieval", def: "Iterative retrieval where the agent critiques initial search results, rewrites sharper queries when gaps remain, and synthesizes verified citations.", analogy: "A researcher checking a second archive when the first folder covers Q1 instead of Q3.", modIdx: 2 },
  { term: "Row Grain & Cardinality", cat: "SQL & BI", def: "Grain defines what 1 row represents; cardinality defines 1-to-1 vs 1-to-many join relationships.", analogy: "Knowing whether a sheet lists one row per receipt or one row per item scanned.", modIdx: 3 },
  { term: "Join Fan-Out", cat: "SQL & BI", def: "Row multiplication when joining a parent table to an unaggregated 1-to-many child table, inflating `SUM()` metrics.", analogy: "Copying a $100 receipt total onto 3 item lines and summing the column to $300.", modIdx: 3 },
  { term: "Calendar Spine", cat: "SQL & BI", def: "Continuous sequence of dates/months left-joined against sparse events with `COALESCE(val, 0)` so zero-activity periods stay intact for `LAG()`.", analogy: "Pre-filling all 12 months in column A of Excel before running SUMIFS.", modIdx: 3 },
  { term: "SARGability & Partition Pruning", cat: "SQL Performance", def: "Writing direct range predicates (`ts >= '2026-01-01'`) rather than wrapping columns in functions (`YEAR(ts) = 2026`) so warehouses skip unneeded storage blocks.", analogy: "Going straight to the 2026 filing cabinet instead of opening every folder since 2015.", modIdx: 3 },
  { term: "Tableau FIXED LOD / SUMIFS", cat: "Excel & BI", def: "Tableau Level-of-Detail expressions such as `{ FIXED [order_id] : MIN([order_revenue]) }` and Excel `SUMIFS` formulas that lock metric aggregation to clean parent grain.", analogy: "Ensuring an order's value is counted once even when sliced by multi-item categories.", modIdx: 3 },
  { term: "Simpson's Paradox", cat: "Statistics", def: "When every underlying segment moves in one direction (e.g. down -0.1%) while the blended total moves opposite (+1.7%) due to denominator volume shifts.", analogy: "Blended batting average rising only because 95% of this week's pitches came from rookies.", modIdx: 3 },
  { term: "Sample Ratio Mismatch (SRM)", cat: "Experimentation", def: "Statistically significant deviation from planned A/B traffic split (e.g. 52.3% vs 47.7% on 50/50, chi-square `p < 0.001`), proving assignment/logging bias.", analogy: "Discovering one side of a clinical trial dropped patients whenever they had a side effect.", modIdx: 4 },
  { term: "Synthetic Twin Data", cat: "Privacy", def: "Generated fake datasets mirroring production schemas, distributions, and edge cases while containing zero real customer PII.", analogy: "Crash-test dummies built to exact human dimensions so real passengers aren't put at risk.", modIdx: 4 },
  { term: "Rewind Checkpoints (/rewind)", cat: "Claude Code", def: "Rolling back native file edits, conversation turns, or both (`Esc+Esc`) when an agent exploration hits a dead end.", analogy: "Using Undo back to a clean save point instead of painting over wet smeared paint.", modIdx: 5 },
  { term: "4-Tier CLAUDE.md", cat: "Claude Code", def: "Global (`~/.claude/`), Team git-shared (`./CLAUDE.md`), Personal gitignored (`./CLAUDE.local.md`), and lazy subdirectory `CLAUDE.md` files.", analogy: "Company policy manual + team playbook + your personal desk sticky note + room-specific instructions.", modIdx: 5 },
  { term: "3-Tier Progressive Skills", cat: "Claude Code", def: "1) ~50-token YAML label at boot, 2) `SKILL.md` body on match, 3) bundled `scripts/` executing via CLI with no script code entering the context window.", analogy: "An index card on your desk that points to a binder and a pre-built calculator macro.", modIdx: 5 },
  { term: "Fail-Closed Hooks (exit 2)", cat: "Claude Code", def: "Deterministic lifecycle scripts (`PreToolUse`, `PostToolUse`, `Stop`) where `exit 2` + `stderr` blocks actions or halts completion and injects feedback to Claude.", analogy: "Spreadsheet cell protection locks + mandatory balance-check gates before saving.", modIdx: 6 },
  { term: "MCP (Tools, Resources, Prompts)", cat: "Protocols", def: "Model Context Protocol's three primitives: model-invoked Tools, URI-addressed context Resources, and server-defined Prompt templates.", analogy: "A standardized USB-C dock carrying actions, read-only reference manuals, and workflow shortcuts.", modIdx: 6 },
  { term: "Subagents & Plugins", cat: "Claude Code", def: "Subagents run subtasks in isolated context windows; Plugins bundle Skills, Hooks, Subagents, and MCP configs for 1-command team installation.", analogy: "Delegating an audit to an independent coworker, and sharing your team's starter toolkit in one zip.", modIdx: 6 },
  { term: "Git Worktree (claude -w)", cat: "Loop Dev", def: "Isolated linked repository directory allowing parallel agents to edit files and run local tests without colliding.", analogy: "Giving two editors separate sandbox workbooks tied to the same master version history.", modIdx: 7 },
  { term: "Evaluator–Optimizer Loop", cat: "Loop Dev", def: "Iterative architecture pairing an upfront `SPEC.md` with a generator, a deterministic test harness, and fresh-context critic agents.", analogy: "Drafting a financial model, running automated balance checks, and having a cold peer auditor review before CFO sign-off.", modIdx: 7 },
  { term: "Trace Error Attribution", cat: "Evals", def: "Counting which step in a multi-step agent trace caused end-to-end failures across 30–50 runs to prioritize the highest-ROI fix.", analogy: "A Pareto chart showing which station on an assembly line causes 72% of defects.", modIdx: 8 },
  { term: "LLM-as-a-Judge", cat: "Evals", def: "Grading qualitative text outputs using a separate model equipped with binary boolean criteria calibrated against human labels.", analogy: "A standardized yes/no QA grading rubric rather than subjective 1–10 impressions.", modIdx: 8 },
  { term: "Semantic Layer & Lethal Trifecta", cat: "Governance", def: "Semantic Layers (`metrics.yml`/dbt) unify KPI SQL; breaking the Lethal Trifecta (Private Data + Untrusted Text + Outbound Network) stops Indirect Prompt Injection.", analogy: "Certified finance formulas + read-only anonymized views + disconnected external mailroom.", modIdx: 8 },
  { term: "Survivorship & Self-Selection Bias", cat: "Causal Stats", def: "Mistaking power-user feature adoption for causal retention lift when active users naturally try more features.", analogy: "Concluding airport lounges cause frequent flying rather than frequent flyers visiting lounges.", modIdx: 4 },
  { term: "CUPED & Difference-in-Differences", cat: "Causal Stats", def: "CUPED subtracts pre-experiment baseline variance in A/B tests; DiD compares pre/post trajectories against a matched control cohort.", analogy: "Judging a runner's new shoes by improvement over their own prior lap times rather than raw finish order.", modIdx: 4 },
  { term: "Fuzzy Entity Resolution", cat: "Data Cleaning", def: "Canonicalizing messy text strings (`'Stripe, Inc.'` -> `'stripe'`) and scoring blocked pairs deterministically into an auditable bridge table.", analogy: "Standardizing nicknames onto one official guest-list ID before seating tables.", modIdx: 4 },
  { term: "S.P.O.T. & Tool Ergonomics", cat: "Verification", def: "Sample 3 IDs, Peer-critique, Order-of-magnitude check, Test boundaries; pair with 100-row tool caps and self-correcting error hints.", analogy: "Spot-checking three receipts by hand and limiting printer previews to 1 page.", modIdx: 3 }
];
