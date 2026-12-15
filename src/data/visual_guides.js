/* Visual Learning Guides — Concrete Before/After Examples, Analogies & Visual Flow Strips for All 30 Lessons */

const LESSON_VISUAL_GUIDES = {
  "1.1": {
    tldr: "LLMs predict one token chunk at a time — they read pieces of words, not whole spreadsheets.",
    analogy: "Think of an LLM like an ultra-fast autocomplete on steroids that reads 3-4 letter puzzle pieces (tokens) and guesses the most likely next piece.",
    flow: [
      { label: "Your Prompt", sub: "Words + SQL", tone: "slate" },
      { label: "Tokenizer", sub: "Splits into chunks", tone: "orange" },
      { label: "Attention", sub: "Weighs context", tone: "amber" },
      { label: "Next Token", sub: "Streams answer", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Naive Mental Model (Causes Hallucinations)",
      badExample: "Ask Claude: 'Count exact rows in this 40-page pasted CSV and compute average revenue.'",
      badWhy: "Next-token prediction estimates numbers like text — it does not run a calculator inside its weights.",
      goodTitle: "First-Principles Mental Model",
      goodExample: "Ask Claude to write Python/SQL to compute the exact count and revenue, then run it deterministically.",
      goodWhy: "Claude is phenomenal at writing exact logic; your runtime engine handles the exact arithmetic."
    }
  },
  "1.2": {
    tldr: "Keep static rules and schemas at the top of your prompt so Claude caches them for 90% lower cost.",
    analogy: "Prompt Caching is like keeping a reference binder open on your desk instead of re-reading the entire manual before every single question.",
    flow: [
      { label: "Static Prefix", sub: "Rules + Schema", tone: "ok" },
      { label: "Cache Breakpoint", sub: "Locked memory", tone: "orange" },
      { label: "Dynamic Query", sub: "Only new question", tone: "slate" },
      { label: "90% Cheaper", sub: "2x faster reply", tone: "amber" }
    ],
    beforeAfter: {
      badTitle: "Cache Miss Every Turn ($1.00)",
      badExample: "[Timestamp: 10:04:12] + [User Question] + [50KB Database Schema]",
      badWhy: "Putting a changing timestamp at line 1 breaks the prefix hash, forcing Claude to re-read 50KB every call.",
      goodTitle: "Cache Hit Every Turn ($0.10)",
      goodExample: "[50KB Database Schema + Rules (Cached)] + [User Question at Bottom]",
      goodWhy: "Byte-identical prefix stays cached in memory — you only pay full price for the 2-line question."
    }
  },
  "1.3": {
    tldr: "Design prompts like clean API contracts: Role, Schema, Constraints, and Output Format in fixed order.",
    analogy: "Think of a prompt structure like an Excel template with locked header rows — anyone can drop new data at the bottom and get consistent output.",
    flow: [
      { label: "1. System Role", sub: "Who Claude is", tone: "slate" },
      { label: "2. Schema/Rules", sub: "Cached prefix", tone: "ok" },
      { label: "3. Few-Shot", sub: "2 concrete examples", tone: "amber" },
      { label: "4. Task Input", sub: "Dynamic bottom", tone: "orange" }
    ],
    beforeAfter: {
      badTitle: "Vague Chat Prompt",
      badExample: "'Hey analyze this churn data and tell me anything interesting you see.'",
      badWhy: "Unbounded prompts produce generic bullet points that vary wildly every time you run them.",
      goodTitle: "Structured Contract Prompt",
      goodExample: "'Return JSON with {segment, churn_rate_pct, sample_n, sql_check}. Flag any segment with n < 30.'",
      goodWhy: "Deterministic structure makes outputs testable, repeatable, and ready for dashboards or interviews."
    }
  },
  "2.1": {
    tldr: "Turn messy PDFs, emails, and call notes into strict, typed JSON before touching SQL or BI.",
    analogy: "Think of structured extraction like a smart customs scanner that turns messy cardboard boxes into neatly labeled, barcode-verified bins.",
    flow: [
      { label: "Messy Doc", sub: "PDF / Email / Note", tone: "slate" },
      { label: "JSON Schema", sub: "Strict field types", tone: "orange" },
      { label: "Null Policy", sub: "Explicit nulls", tone: "amber" },
      { label: "Clean Row", sub: "Ready for SQL", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Free-Text Extraction (Breaks Pipelines)",
      badExample: "'The invoice from Acme seems to be around $4,200, maybe due next Friday.'",
      badWhy: "You cannot SUM() or GROUP BY prose sentences, and 'maybe' silently corrupts finance reports.",
      goodTitle: "Strict Schema + Nullable Fields",
      goodExample: "{ \"vendor\": \"Acme Corp\", \"amount_usd\": 4200.00, \"due_date\": null, \"confidence\": \"high\" }",
      goodWhy: "Missing dates become clean SQL NULLs instead of hallucinated guesses."
    }
  },
  "2.2": {
    tldr: "Pair every extracted value with a verbatim quote and bounding/page source so humans can audit in 3 seconds.",
    analogy: "Evidence quotes work like Excel cell comments showing the exact receipt line behind every number on a financial statement.",
    flow: [
      { label: "Extract Value", sub: "$14,500", tone: "orange" },
      { label: "Attach Quote", sub: "Exact PDF phrase", tone: "slate" },
      { label: "Verify Match", sub: "Code checks string", tone: "amber" },
      { label: "Audit-Ready", sub: "Zero blind trust", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Unverified Extraction",
      badExample: "{ \"renewal_clause\": \"auto-renews 12 months\" }",
      badWhy: "If a stakeholder asks 'Where did it say that?', you have to re-read a 40-page contract manually.",
      goodTitle: "Evidence-Anchored Extraction",
      goodExample: "{ \"renewal_months\": 12, \"quote\": \"Section 8.2: automatically renews for successive 12-month terms\", \"page\": 11 }",
      goodWhy: "A 1-line Python substring check verifies the quote actually exists in the PDF."
    }
  },
  "2.3": {
    tldr: "Never join messy vendor names with exact '=' — normalize, fuzzy-match, and route borderline scores to review.",
    analogy: "Entity resolution is like deduplicating phone contacts ('IBM', 'I.B.M. Inc', 'IBM Corp') using a confidence threshold instead of blind merging.",
    flow: [
      { label: "Raw Names", sub: "Acme LLC / ACME", tone: "slate" },
      { label: "Normalize", sub: "Lower + strip Inc", tone: "amber" },
      { label: "Score Match", sub: "0.00 to 1.00", tone: "orange" },
      { label: "3-Band Route", sub: "Auto / Review / New", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Exact Join Drops 38% of Revenue",
      badExample: "JOIN crm ON invoice.vendor = crm.name  --> 'Stripe Inc.' != 'Stripe'",
      badWhy: "Tiny punctuation differences silently vanish from your dashboard totals.",
      goodTitle: "3-Tier Threshold Routing",
      goodExample: "Score >= 0.92: Auto-merge | 0.75-0.91: Human review queue | < 0.75: New vendor",
      goodWhy: "Captures real matches automatically while protecting against false merges like 'Delta Air' vs 'Delta Dental'."
    }
  },
  "3.1": {
    tldr: "Naive chunking strips away document context; Contextual Retrieval prepends a 1-sentence summary to each chunk.",
    analogy: "Cutting a textbook into loose pages loses the chapter title — Contextual Retrieval stamps the book, chapter, and date onto the top of every page.",
    flow: [
      { label: "Raw Chunk", sub: "'Revenue grew 3%'", tone: "slate" },
      { label: "Add Context", sub: "Company + Q3 2025", tone: "orange" },
      { label: "Embed + Index", sub: "Richer meaning", tone: "amber" },
      { label: "-49% Errors", sub: "Exact retrieval", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Orphaned Chunk (Search Fails)",
      badExample: "'Revenue grew 3% over the prior quarter due to enterprise renewals.'",
      badWhy: "Which company? Which quarter? Vector search cannot match a query for 'Acme Q3 2025 revenue'.",
      goodTitle: "Contextualized Chunk",
      goodExample: "[Acme Corp Q3 2025 10-Q, Financial Summary] Revenue grew 3% over the prior quarter...",
      goodWhy: "Both semantic search and keyword search immediately find the exact right chunk."
    }
  },
  "3.2": {
    tldr: "Combine Vector Search (meaning) + BM25 (exact IDs/codes) + Reranking so neither paraphrases nor SKUs slip through.",
    analogy: "Vector search is like asking a librarian for 'books about customer loyalty'; BM25 is Ctrl+F for exact error code 'ERR_4092'. Hybrid uses both.",
    flow: [
      { label: "Vector Search", sub: "Finds meaning", tone: "slate" },
      { label: "BM25 Keyword", sub: "Finds exact IDs", tone: "orange" },
      { label: "RRF Merge", sub: "Combines lists", tone: "amber" },
      { label: "Reranker", sub: "Top 5 precision", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Vector-Only Search Misses Exact Codes",
      badExample: "Query: 'Policy SKU-8841 refund rule' --> Returns generic refund FAQ instead of SKU-8841.",
      badWhy: "Embeddings smooth out rare alphanumeric IDs and product codes.",
      goodTitle: "Hybrid (Vector + BM25) + Rerank",
      goodExample: "BM25 locks onto 'SKU-8841', Vector captures 'refund rule', Reranker puts exact clause #1.",
      goodWhy: "High recall on both human phrasing and exact business identifiers."
    }
  },
  "3.3": {
    tldr: "Measure RAG in two separate halves: did Retriever fetch the right page, and did Generator stay faithful to it?",
    analogy: "Debugging RAG is like an open-book exam: first check if you brought the right textbook page (Retrieval), then check if you copied the answer accurately (Faithfulness).",
    flow: [
      { label: "Gold Questions", sub: "30 real queries", tone: "slate" },
      { label: "Recall@5", sub: "Right chunk found?", tone: "orange" },
      { label: "Faithfulness", sub: "No invented facts?", tone: "amber" },
      { label: "Ship Gate", sub: "Pass >= 90%", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Vibe-Checking 2 Prompts",
      badExample: "'Looks good to me!' --> Ships to stakeholders --> Hallucinates Q2 guidance.",
      badWhy: "Without separating retrieval vs generation, you tweak prompts when the real bug is missing chunks.",
      goodTitle: "Two-Stage RAG Scorecard",
      goodExample: "Recall@5 = 94% (chunks found) | Groundedness = 98% (every claim cites a chunk ID).",
      goodWhy: "Pinpoints whether to fix chunking/search or tighten the system prompt."
    }
  },
  "4.1": {
    tldr: "Joining a 1-row table to a many-row table multiplies your sums — always pre-aggregate in a CTE first.",
    analogy: "If 1 order ($100) has 3 shipping updates, joining them creates 3 rows of $100 — making your boss think revenue is $300.",
    flow: [
      { label: "Check Grain", sub: "1 row = what?", tone: "slate" },
      { label: "Pre-Agg CTE", sub: "Collapse to 1:1", tone: "orange" },
      { label: "Safe Join", sub: "Row count stable", tone: "amber" },
      { label: "Verified Sum", sub: "Matches source", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Fan-Out Bug (3x Fake Revenue)",
      badExample: "SELECT SUM(o.total) FROM orders o JOIN line_items li ON o.id = li.order_id",
      badWhy: "An order with 3 items repeats o.total 3 times — silently tripling reported revenue!",
      goodTitle: "Grain-Safe Pre-Aggregated CTE",
      goodExample: "WITH item_agg AS (SELECT order_id, COUNT(*) items FROM line_items GROUP BY 1) SELECT SUM(o.total) FROM orders o LEFT JOIN item_agg ...",
      goodWhy: "Row count before join === row count after join; revenue matches finance to the penny."
    }
  },
  "4.2": {
    tldr: "Keep WHERE columns unwrapped (SARGable) so the database uses indexes instead of scanning millions of rows.",
    analogy: "Wrapping a column in YEAR(created_at) = 2026 is like tearing the index out of a phonebook and reading every single page from A to Z.",
    flow: [
      { label: "Raw Column", sub: "No function wrap", tone: "ok" },
      { label: "Range Filter", sub: ">= Jan 1 AND < Jan 1", tone: "orange" },
      { label: "Index Seek", sub: "Jumps straight there", tone: "slate" },
      { label: "100x Faster", sub: "Tiny warehouse bill", tone: "amber" }
    ],
    beforeAfter: {
      badTitle: "Non-SARGable Full Table Scan (42 sec)",
      badExample: "WHERE DATE_TRUNC('month', order_date) = '2026-03-01'",
      badWhy: "Applying a function to order_date disables B-tree/partition pruning across 80M rows.",
      goodTitle: "SARGable Index Range Seek (0.2 sec)",
      goodExample: "WHERE order_date >= '2026-03-01' AND order_date < '2026-04-01'",
      goodWhy: "Database jumps directly to March partitions — same exact result, 200x faster."
    }
  },
  "4.3": {
    tldr: "Never trust AI-generated SQL blindly — run 3 automatic checks: row-count invariant, NULL audit, and reconciliation.",
    analogy: "Treat AI SQL like a junior analyst's spreadsheet: before presenting to the VP, check the grand total against the official ledger.",
    flow: [
      { label: "Claude Writes SQL", sub: "Fast draft", tone: "slate" },
      { label: "Row Count Check", sub: "No silent fan-out", tone: "orange" },
      { label: "NULL & Edge Audit", sub: "COALESCE / NULLIF", tone: "amber" },
      { label: "Reconcile Total", sub: "Matches ledger", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Copy-Paste AI SQL Into Deck",
      badExample: "Claude writes AVG(price) without filtering refunded/test orders or NULLs.",
      badWhy: "Looks syntactically clean and runs without errors, yet reports an inflated KPI in an interview.",
      goodTitle: "Verified 3-Assertion SQL Workflow",
      goodExample: "Assert: count(distinct order_id) == count(*), sum(rev) within 0.01% of finance_mart, zero divide-by-zero.",
      goodWhy: "Turns AI speed into senior-analyst reliability."
    }
  },
  "5.1": {
    tldr: "Always check Sample Ratio Mismatch (SRM) BEFORE reading A/B lift — if 50/50 split skewed to 48/52, the test is broken.",
    analogy: "If you flip a coin 10,000 times and get 5,300 heads, stop betting on the game — the coin itself is rigged.",
    flow: [
      { label: "Check Split", sub: "Expected 50/50", tone: "orange" },
      { label: "Chi-Square Test", sub: "p < 0.001 = SRM!", tone: "amber" },
      { label: "Fix Logging", sub: "Bot/redirect bug", tone: "slate" },
      { label: "Read Lift", sub: "Only if valid", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Shipping a Broken Winner",
      badExample: "Variant B shows +8% conversion (p = 0.01), but split was 47,200 vs 52,800 users.",
      badWhy: "SRM means slower mobile users dropped out of Variant B before logging — the '+8% lift' is fake.",
      goodTitle: "SRM Gate First",
      goodExample: "Run chi-square on traffic counts first. Flag SRM -> debug instrumentation -> re-run clean test.",
      goodWhy: "Instant senior-level signal in every 2026 product analytics interview."
    }
  },
  "5.2": {
    tldr: "When you can't run an A/B test, draw a Causal DAG to spot confounders and use Difference-in-Differences.",
    analogy: "Ice cream sales and sunburns rise together not because ice cream burns skin, but because Summer (the confounder) drives both.",
    flow: [
      { label: "Draw DAG", sub: "Spot confounders", tone: "slate" },
      { label: "Parallel Trends", sub: "Check pre-period", tone: "orange" },
      { label: "Diff-in-Diff", sub: "(T_post-T_pre)-(C_post-C_pre)", tone: "amber" },
      { label: "True Effect", sub: "Isolates impact", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Naive Before-vs-After Claim",
      badExample: "'We launched Feature X in November and sales jumped +22%!'",
      badWhy: "Holiday seasonality boosted every region — even cities without Feature X grew +20%.",
      goodTitle: "Difference-in-Differences Estimate",
      goodExample: "Treatment cities (+22%) minus Control cities (+20%) = +2% true incremental lift.",
      goodWhy: "Strips out macro trends so leadership invests in what actually moves the needle."
    }
  },
  "5.3": {
    tldr: "Guardrail metrics and peeking discipline stop you from winning one click metric while secretly hurting retention.",
    analogy: "Turning up ad popups might boost clicks today (primary metric) while making users uninstall tomorrow (guardrail metric).",
    flow: [
      { label: "Primary KPI", sub: "Checkout rate", tone: "slate" },
      { label: "Guardrails", sub: "Latency + Refunds", tone: "orange" },
      { label: "Fixed Horizon", sub: "No early peeking", tone: "amber" },
      { label: "Balanced Call", sub: "Ship or iterate", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Peeking Daily & Stopping on Day 3",
      badExample: "Day 3 hits p = 0.04 --> Team celebrates and stops the 14-day test early.",
      badWhy: "Peeking inflates false-positive rate from 5% to ~25% and misses weekend user behavior.",
      goodTitle: "Pre-Committed Sample Size + Guardrails",
      goodExample: "Run full 14-day power window; ship only if Primary KPI wins AND latency/refund guardrails stay flat.",
      goodWhy: "Protects long-term revenue and prevents noisy false launches."
    }
  },
  "6.1": {
    tldr: "Context degrades as conversations bloat — put durable project rules in CLAUDE.md so every session starts sharp.",
    analogy: "CLAUDE.md is your onboarding cheat-sheet pinned to the monitor; without it, you re-explain your database conventions every morning.",
    flow: [
      { label: "CLAUDE.md", sub: "Pinned rules", tone: "ok" },
      { label: "Focused Task", sub: "Clean context", tone: "orange" },
      { label: "Verify Output", sub: "Fast checks", tone: "slate" },
      { label: "High Precision", sub: "Zero drift", tone: "amber" }
    ],
    beforeAfter: {
      badTitle: "120-Turn Bloated Chat Thread",
      badExample: "Mixes 5 unrelated SQL bugs, old error logs, and random brainstorms in one thread.",
      badWhy: "Attention dilutes across stale mistakes ('Context Rot'), making Claude repeat old errors.",
      goodTitle: "Lean CLAUDE.md + Fresh Task Threads",
      goodExample: "60-line CLAUDE.md with schema/style rules + 1 clean thread per feature or analysis.",
      goodWhy: "Keeps context under 40% utilization where reasoning quality stays at its peak."
    }
  },
  "6.2": {
    tldr: "Use /compact to summarize progress mid-task, /clear between unrelated tasks, and Rewind when Claude takes a wrong turn.",
    analogy: "/compact is tidying your desk into a 1-page summary; Rewind is Ctrl+Z for an entire mistaken conversation branch.",
    flow: [
      { label: "Notice Drift", sub: "Context > 65%", tone: "amber" },
      { label: "/compact", sub: "Keep key state", tone: "orange" },
      { label: "Rewind", sub: "Undo bad branch", tone: "slate" },
      { label: "Sharp Focus", sub: "Back on track", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Arguing With a Confused Session",
      badExample: "Spend 8 turns saying 'No, don't touch that table, revert back!'",
      badWhy: "Every failed attempt stays in the prompt history and biases the next reply.",
      goodTitle: "Rewind + Better Constraint",
      goodExample: "Rewind to the turn before the mistake, add the exact constraint, and regenerate cleanly.",
      goodWhy: "Removes the polluted branch completely in 2 seconds."
    }
  },
  "6.3": {
    tldr: "For complex tasks, separate Plan Mode (read-only thinking) from Execution Mode (editing files) so you catch design flaws early.",
    analogy: "Architects approve the blueprint before pouring concrete — Plan Mode costs 30 seconds and saves 30 minutes of rework.",
    flow: [
      { label: "Plan Mode", sub: "Read & design", tone: "slate" },
      { label: "Review Plan", sub: "Approve 4 steps", tone: "orange" },
      { label: "Execute", sub: "Write & test", tone: "amber" },
      { label: "Clean Diff", sub: "Zero surprises", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Blindly Saying 'Fix Everything'",
      badExample: "Claude edits 11 files, rewrites your schema, and breaks unrelated reports.",
      badWhy: "Without a plan checkpoint, small misunderstandings compound across multiple files.",
      goodTitle: "Plan -> Confirm -> Execute",
      goodExample: "'Inspect the repo and propose a 4-step plan with exact files to touch. Wait for my OK.'",
      goodWhy: "You steer the architecture upfront before a single line of code changes."
    }
  },
  "7.1": {
    tldr: "Skills are reusable playbooks (SKILL.md) that Claude loads on demand — giving it your exact workflow every time.",
    analogy: "A Skill is like a chef's laminated recipe card: Claude only pulls it off the shelf when you order that exact dish.",
    flow: [
      { label: "User Request", sub: "'Audit this A/B'", tone: "slate" },
      { label: "Skill Trigger", sub: "Loads SKILL.md", tone: "orange" },
      { label: "Step Playbook", sub: "SRM -> Power -> Lift", tone: "amber" },
      { label: "Consistent Output", sub: "Team standard", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Copy-Pasting Long Prompts From Notes",
      badExample: "Every Friday you hunt through Notion to paste your 40-line SQL audit checklist.",
      badWhy: "Slow, inconsistent across teammates, and clutters your base context when not needed.",
      goodTitle: "Modular .claude/skills/sql-audit/SKILL.md",
      goodExample: "Short trigger description + exact verification steps loaded automatically only for SQL audits.",
      goodWhy: "Zero wasted tokens when unused; 100% repeatable team quality when triggered."
    }
  },
  "7.2": {
    tldr: "Hooks are deterministic shell guardrails (PreToolUse / PostToolUse / Stop) that enforce rules Claude can never forget.",
    analogy: "Prompts are polite signs saying 'Please wear a seatbelt'; Hooks are the interlock that won't let the car start until it clicks.",
    flow: [
      { label: "Claude Calls Tool", sub: "Run SQL / Edit", tone: "slate" },
      { label: "PreToolUse Hook", sub: "Deterministic check", tone: "orange" },
      { label: "Block or Allow", sub: "Exit 2 blocks!", tone: "amber" },
      { label: "Safe Execution", sub: "Zero prod drops", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Prompt-Only Safety ('Please don't run DROP')",
      badExample: "System prompt says 'Never run DELETE or DROP TABLE' — no runtime check.",
      badWhy: "Under long context or tricky edge cases, probabilistic instructions can still be overlooked.",
      goodTitle: "Deterministic PreToolUse Hook",
      goodExample: "Hook script inspects command; if regex matches DROP|TRUNCATE|DELETE, exits code 2 and blocks it.",
      goodWhy: "100% deterministic enforcement — impossible to accidentally drop a production table."
    }
  },
  "7.3": {
    tldr: "MCP (Model Context Protocol) is the universal USB-C port connecting Claude safely to Postgres, GitHub, Slack, and BI tools.",
    analogy: "Instead of downloading CSVs and pasting them into chat, MCP plugs Claude directly into a read-only database socket.",
    flow: [
      { label: "Claude Client", sub: "Needs live schema", tone: "slate" },
      { label: "MCP Protocol", sub: "Standard JSON-RPC", tone: "orange" },
      { label: "MCP Server", sub: "Read-only Postgres", tone: "amber" },
      { label: "Live Grounded Data", sub: "Zero copy-paste", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Manual CSV Export & Paste Loop",
      badExample: "Export 5 tables to CSV -> paste headers -> ask Claude -> copy SQL -> paste back -> repeat.",
      badWhy: "Stale schemas, human copy errors, and zero live verification.",
      goodTitle: "Read-Only MCP Database Connection",
      goodExample: "Claude inspects real column types via MCP, runs EXPLAIN + LIMIT 10 checks, and verifies counts live.",
      goodWhy: "Eliminates hallucinated column names and slashes analysis turnaround time."
    }
  },
  "8.1": {
    tldr: "Never ship first-draft agent output — wrap generation in a Spec -> Build -> Verify -> Critique loop.",
    analogy: "One-shot prompting is submitting an essay without proofreading; Loop Engineering is writing, running spellcheck, and having a sharp editor review it.",
    flow: [
      { label: "1. Spec", sub: "Define 'done'", tone: "slate" },
      { label: "2. Build", sub: "Generate artifact", tone: "orange" },
      { label: "3. Verify", sub: "Automated checks", tone: "amber" },
      { label: "4. Critic Loop", sub: "Fix & re-verify", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "One-Shot 'Build Me a Dashboard'",
      badExample: "Single prompt -> pretty-looking page with broken edge cases and silent math bugs.",
      badWhy: "LLMs optimize for plausible appearance unless forced through deterministic verification gates.",
      goodTitle: "Bounded 2-Round Verification Loop",
      goodExample: "Run verify.mjs (66 checks) + independent Critic review -> fix all P0/P1 findings -> re-verify.",
      goodWhy: "Catches subtle layout, logic, and data bugs before users ever see them."
    }
  },
  "8.2": {
    tldr: "Use isolated subagents with fresh context for research and independent critique so confirmation bias never creeps in.",
    analogy: "Asking the same agent to grade its own homework is biased; a fresh subagent with only the rubric catches what the author overlooked.",
    flow: [
      { label: "Main Builder", sub: "Writes code/SQL", tone: "orange" },
      { label: "Fresh Subagent", sub: "Clean context", tone: "slate" },
      { label: "Ruthless Rubric", sub: "Finds real bugs", tone: "amber" },
      { label: "Targeted Fix", sub: "Higher quality", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Same-Thread Self-Review",
      badExample: "Ask in the same chat: 'Does this look good?' --> 'Yes, everything looks great!'",
      badWhy: "The model already justified its choices in context and agrees with itself.",
      goodTitle: "Independent Subagent Critic",
      goodExample: "Spawn read-only Critic subagent with only the files + checklist -> returns 6 concrete defects.",
      goodWhy: "Fresh eyes dramatically raise bug detection and UX craft."
    }
  },
  "8.3": {
    tldr: "Always cap agent loops with max-iterations and deterministic exit criteria so agents never spin burning tokens.",
    analogy: "A good thermostat turns off when the room hits 72F — without an exit condition and breaker, an agent loop runs forever.",
    flow: [
      { label: "Exit Criteria", sub: "All tests pass", tone: "ok" },
      { label: "Iteration Cap", sub: "Max 3 retries", tone: "orange" },
      { label: "Diff Check", sub: "Progress made?", tone: "amber" },
      { label: "Escalate Cleanly", sub: "Ask human if stuck", tone: "slate" }
    ],
    beforeAfter: {
      badTitle: "Unbounded 'Keep Trying Until Fixed'",
      badExample: "Agent hits a missing credential and retries the same failing API call 40 times.",
      badWhy: "Wastes $5 in tokens and stalls for 20 minutes on an unfixable blocker.",
      goodTitle: "Circuit-Breaker Loop Policy",
      goodExample: "Max 3 rounds; if the same error repeats twice, stop immediately and report exact root cause.",
      goodWhy: "Predictable cost, fast feedback, and zero runaway loops."
    }
  },
  "9.1": {
    tldr: "Log full agent traces (every prompt, tool call, SQL query, latency, and token cost) — you can't improve what you can't see.",
    analogy: "An agent trace is like a flight black box: when an answer goes wrong, you replay the exact step where it veered off course.",
    flow: [
      { label: "User Query", sub: "Trace ID #491", tone: "slate" },
      { label: "Tool Calls", sub: "SQL + Python logs", tone: "orange" },
      { label: "Token & Latency", sub: "1.8s · $0.014", tone: "amber" },
      { label: "Root Cause", sub: "Fix exact step", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Only Logging Final Output Text",
      badExample: "User reports: 'The bot gave the wrong Q4 churn number.' Team has no idea why.",
      badWhy: "Was it a bad SQL join, wrong table, stale cache, or misread prompt? Impossible to tell.",
      goodTitle: "Structured Step-by-Step Trace",
      goodExample: "Trace shows Step 2 picked table 'users_old' instead of 'dim_users' -> 1-line schema description fix.",
      goodWhy: "Turns mysterious AI failures into 5-minute engineering fixes."
    }
  },
  "9.2": {
    tldr: "Build a 25-case Golden Eval Set using deterministic code graders first, and LLM-as-a-Judge only for open-ended tone/clarity.",
    analogy: "Use a ruler (code assertions) to measure exact numbers and JSON validity; save human/LLM judges for writing quality.",
    flow: [
      { label: "25 Gold Cases", sub: "Real past bugs", tone: "slate" },
      { label: "Code Graders", sub: "Exact math/JSON", tone: "ok" },
      { label: "LLM Judge", sub: "Rubric clarity", tone: "orange" },
      { label: "CI Gate", sub: "Block regressions", tone: "amber" }
    ],
    beforeAfter: {
      badTitle: "Changing Prompts & Hoping Nothing Broke",
      badExample: "Fix one edge case in the system prompt -> accidentally break 4 other SQL patterns.",
      badWhy: "Prompt edits have non-local side effects without an automated regression suite.",
      goodTitle: "Automated Golden Eval Suite",
      goodExample: "Every prompt/skill PR runs 25 gold cases: 25/25 JSON valid, 24/25 exact SQL match -> safe to ship.",
      goodWhy: "Gives you the same confidence for AI workflows as unit tests give for backend code."
    }
  },
  "9.3": {
    tldr: "Route easy tasks to fast/cheap models (Haiku), complex analysis to Sonnet/Opus, and cache shared context to cut spend 70-85%.",
    analogy: "You don't hire a Chief Architect to sort mail — model routing sends simple classification to a fast model and deep reasoning to the frontier model.",
    flow: [
      { label: "Classify Task", sub: "Simple vs Deep", tone: "slate" },
      { label: "Model Router", sub: "Haiku / Sonnet", tone: "orange" },
      { label: "Prompt Cache", sub: "Reuse prefix", tone: "ok" },
      { label: "-80% Spend", sub: "Same accuracy", tone: "amber" }
    ],
    beforeAfter: {
      badTitle: "Sending Everything to Flagship Model Uncached",
      badExample: "10,000 daily ticket tags sent to Opus with uncached 15K-token instructions = $450/day.",
      badWhy: "Overpaying 15x for trivial classification tasks blows through team budgets.",
      goodTitle: "Tiered Routing + Prompt Caching",
      goodExample: "Haiku + cached rubric tags 90% of tickets ($12/day); Sonnet handles only ambiguous 10%.",
      goodWhy: "Production-grade unit economics that hiring managers love hearing about."
    }
  },
  "10.1": {
    tldr: "A standout 2026 portfolio project proves end-to-end verification: messy data -> guarded Claude workflow -> auditable business decision.",
    analogy: "Hiring managers skip toy 'chat with PDF' demos; they hire builders who show a verified pipeline with real eval scores and failure catches.",
    flow: [
      { label: "Messy Dataset", sub: "Real domain data", tone: "slate" },
      { label: "Claude Pipeline", sub: "Skills + Hooks", tone: "orange" },
      { label: "Eval Scorecard", sub: "Accuracy & Cost", tone: "amber" },
      { label: "Exec Brief", sub: "Clear business ROI", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Generic 'AI Chatbot' Portfolio Repo",
      badExample: "A thin wrapper around an API key with no tests, no error handling, and no business metric.",
      badWhy: "Hundreds of applicants submit the exact same tutorial clone — zero hiring signal.",
      goodTitle: "Verified Analytics Copilot Capstone",
      goodExample: "Includes CLAUDE.md, SQL fan-out guardrail hook, 20-case eval report (96% pass), and 1-page exec memo.",
      goodWhy: "Proves you can ship reliable, cost-controlled AI analytics on Day 1."
    }
  },
  "10.2": {
    tldr: "Structure every interview answer in 4 crisp beats: Clarify Grain -> Name the Trap -> Show Verification -> State Business Action.",
    analogy: "Think of it like a 60-second executive pitch: instead of rambling through SQL syntax, lead with the exact trap you are preventing.",
    flow: [
      { label: "1. Clarify", sub: "Grain & goal", tone: "slate" },
      { label: "2. Spot Trap", sub: "Fan-out / SRM", tone: "orange" },
      { label: "3. Verify", sub: "Assertion check", tone: "amber" },
      { label: "4. Action", sub: "Decision impact", tone: "ok" }
    ],
    beforeAfter: {
      badTitle: "Rambling Tool-First Answer",
      badExample: "'I would paste the schema into ChatGPT, run the query, and put the chart in Tableau.'",
      badWhy: "Signals blind reliance on AI without statistical or data-engineering rigor.",
      goodTitle: "4-Beat Senior Answer",
      goodExample: "'First I verify order grain to prevent 1:N fan-out, draft the CTE with Claude, assert row-count parity, and quantify revenue impact.'",
      goodWhy: "Demonstrates first-principles mastery AND modern AI leverage simultaneously."
    }
  },
  "10.3": {
    tldr: "Package your Capstone repo with a clean README, live demo link, architecture diagram, and reproducible eval command.",
    analogy: "Your GitHub README is the storefront window — a recruiter should understand what you built and why it works in under 20 seconds.",
    flow: [
      { label: "Visual Diagram", sub: "Top of README", tone: "orange" },
      { label: "1-Cmd Run", sub: "Reproducible", tone: "slate" },
      { label: "Eval Table", sub: "Proof it works", tone: "ok" },
      { label: "Interview Story", sub: "Ready to demo", tone: "amber" }
    ],
    beforeAfter: {
      badTitle: "Empty Repo With Just notebook.ipynb",
      badExample: "No README, hardcoded local file paths, no explanation of tradeoffs or results.",
      badWhy: "Hiring managers spend 30 seconds scanning repos — unpolished repos get closed immediately.",
      goodTitle: "Production-Ready Capstone Package",
      goodExample: "Clear architecture diagram + Before/After accuracy table + `.claude/` config + 2-min walkthrough.",
      goodWhy: "Turns your coursework directly into interview callbacks and offer leverage."
    }
  }
};
