/* Modules 1–5 (15 Complete Lessons) — Research-Backed Curriculum */

const CURRICULUM_PART_1 = [
  {
    id: "m1",
    num: 1,
    title: "LLM Mechanics, Token Economics & Prompt Caching",
    subtitle: "How language models process tokens, delegate deterministic math to tools, route across model tiers, and reuse KV-caches to cut cost by up to 90-95%.",
    sourceBasis: "Anthropic API Curriculum & AI Fluency 4D Framework",
    lessons: [
      {
        id: "1.1",
        title: "Tokens, Attention, Extended Thinking & The Tool-Use Loop",
        type: "Concept",
        duration: "6 min",
        xp: 30,
        lead: "Before writing prompts or building agents, you need an accurate mental model of why a language model excels at writing SQL yet fails when summing a pasted column of numbers in plain text.",
        sections: [
          {
            heading: "From Raw Text to Token Vectors",
            bodyHtml: `<p>Claude never reads words or spreadsheets directly. A <strong>tokenizer</strong> slices input text into sub-word chunks called <em>tokens</em> (roughly three-quarters of an English word, whereas numbers, timestamps, and CSV commas split into many small fragments). Each token ID maps to a learned numeric vector, and a stack of <strong>Transformer self-attention layers</strong> lets every token inspect earlier tokens in the window to connect related ideas—such as linking a pronoun to a table alias twenty lines above.</p>
            <p>At the end of the network, the model assigns a probability to every token in its vocabulary and <strong>samples</strong> the next token. Because pretraining rewarded <em>plausible text continuation</em> across trillions of documents, bare token generation has no built-in calculator or truth lookup. Turning randomness down does not change this: older models let you set <code>temperature: 0</code>, while newer Claude models (and the <code>2026-10-21</code> API version) no longer accept sampling settings at all. Either way, predicting a 7-digit division token-by-token is still statistical estimation, not computation.</p>`
          },
          {
            heading: "Extended Thinking and Deterministic Tool Grounding",
            bodyHtml: `<p>Two mechanisms bridge the gap between probabilistic text and reliable engineering:</p>
            <ul>
              <li><strong>Extended Thinking:</strong> Allocates dedicated reasoning tokens before the visible response (on current models this is <em>adaptive</em>: Claude decides how much to think, and an <code>effort</code> setting controls depth) so Claude can plan edge cases—such as checking whether net revenue excludes refunds or test accounts—prior to generating code.</li>
              <li><strong>Tool Use (Function Calling):</strong> Instead of guessing an answer, Claude pauses prose generation and emits a structured JSON payload requesting an external tool (such as a Python code sandbox, DuckDB/Postgres SQL engine, or search API). The host application executes that tool deterministically, appends the exact result into Claude's <strong>context window</strong> (its active working RAM), and lets Claude synthesize verified facts.</li>
            </ul>`
          }
        ],
        diagram: {
          caption: "Figure 1.1 — Select any stage in a single agentic turn to inspect how deterministic tools ground probabilistic models.",
          stages: [
            { label: "Input + Schema", sub: "Tokenized into context", tone: "slate", detail: "System instructions, conversation turns, and table schemas are sliced into token IDs inside the active context window." },
            { label: "Extended Thinking", sub: "Plans edge cases", tone: "ochre", detail: "Internal reasoning tokens evaluate ambiguity, join cardinality, and required filters before choosing an action." },
            { label: "Tool Call JSON", sub: "Requests SQL / Python", tone: "clay", detail: "Claude emits a typed JSON request (for example, `execute_sql`) rather than estimating arithmetic in prose." },
            { label: "Deterministic Run", sub: "Exact engine output", tone: "sage", detail: "The database or Python runtime computes exact results (or returns an error traceback) and appends them to context." },
            { label: "Grounded Reply", sub: "Verified synthesis", tone: "sage", detail: "Claude reads the deterministic tool output—looping to fix errors if needed—and reports verifiable numbers." }
          ]
        },
        analystCallout: "In interviews, explain clearly: language models predict tokens probabilistically, so you never ask AI to do mental math on pasted rows. Instead, you use Claude's code execution sandbox or ask it to generate SQL, Python, or Excel formulas that run in a deterministic engine.",
        builderCallout: "An agent is not a mysterious new model architecture—it is a standard LLM running inside an execution loop: send context + tool schemas, execute any emitted `tool_use` block, append the `tool_result`, and repeat until the stop condition is met.",
        checkpoint: {
          question: "A stakeholder pastes 1,200 invoice rows into a chat window with code execution disabled and asks for the median and standard deviation. Why is the response unsafe to report?",
          options: [
            "The 1,200 rows overflow the context window, so Claude silently drops most rows before it calculates.",
            "Claude computes the statistics exactly, but rounds the results, so only the decimals are unreliable.",
            "With no code or SQL tool, the model predicts plausible digits instead of computing the statistics."
          ],
          answerIdx: 2,
          explanation: "Without tool execution, every digit in the reply is predicted probabilistically from text patterns rather than computed by a math runtime."
        },
        tryIt: [
          "Upload a 25-row CSV to claude.ai with Code execution turned on (Settings > Capabilities) and inspect the Python Claude runs instead of calculating in text.",
          "Give Claude a 1-paragraph policy wrapped in <policy> tags and ask a question whose answer is intentionally absent, instructing it to return INSUFFICIENT_DATA rather than guessing."
        ],
        takeaway: "Never use token prediction as a calculator; pair Extended Thinking for edge-case planning with Tool Use for deterministic computation."
      },
      {
        id: "1.2",
        title: "Token Economics, Model Routing & KV-Cache Prompt Caching",
        type: "Applied",
        duration: "7 min",
        xp: 30,
        lead: "Top industry courses teach two operational skills most self-taught users miss: routing workloads across model tiers and ordering prompts so KV-cache reuse slashes API costs by up to 90-95%.",
        sections: [
          {
            heading: "Prompt Caching and Prefix Ordering",
            bodyHtml: `<p>Every time you send a 40-page database schema or documentation bundle to an LLM API, the model computes key-value attention matrices (<strong>KV-cache</strong>) across those tokens. If you place dynamic text (such as the current timestamp or the user's question) at the <em>top</em> of your prompt and static instructions below it, the cache invalidates on every single request—forcing you to pay full price and full latency repeatedly.</p>
            <p>Anthropic's <strong>Prompt Caching</strong> caches matching static prefixes across requests—think of it like keeping your reference textbook open to Chapter 4 on your desk instead of re-reading Chapters 1–4 from scratch before every question. By structuring prompts strictly from <strong>most static to most dynamic</strong> (<code>Tools -&gt; System Rules -&gt; Database Schema -&gt; Few-Shot Examples -&gt; User Query</code>), cached input tokens are billed at <strong>0.1x</strong> the normal input price (<strong>90% less</strong>; the newest Opus and Sonnet models bill cache reads at 0.05x), and Anthropic reports up to <strong>85%</strong> lower latency on long prompts. The first request pays a small premium to write the cache (1.25x for the default 5-minute lifetime, 2x for 1 hour), and every cache hit resets the timer.</p>`
          },
          {
            heading: "Model Tiering & Anthropic's 4D Fluency Framework",
            bodyHtml: `<p>Production teams route workloads across model tiers and execution modes rather than sending every task to one configuration:</p>
            <div class="data-table-wrap"><table class="clean-table">
              <thead><tr><th>Tier / Mechanism</th><th>Latency &amp; Cost</th><th>Best Analytics &amp; Agentic Fit</th></tr></thead>
              <tbody>
                <tr><td><strong>Haiku</strong></td><td>Sub-second · Lowest</td><td>Bulk tagging 50k tickets, intent routing, Contextual Retrieval chunk headers</td></tr>
                <tr><td><strong>Sonnet</strong></td><td>Fast · Moderate</td><td>Daily SQL/Pandas generation, 3-Tier Skills, multi-step coding &amp; data loops</td></tr>
                <tr><td><strong>Opus</strong></td><td>Deeper · Premium</td><td>Ambiguous root-cause architecture, causal critique, thorny multi-table audits</td></tr>
                <tr><td><strong>Extended Thinking</strong></td><td>+Reasoning tokens</td><td>Planning join grain, exclusions, and edge traps before emitting SQL/code</td></tr>
                <tr><td><strong>SQL / Python Tool</strong></td><td>Deterministic engine</td><td>100% of arithmetic, aggregations, merges, and statistical p-values</td></tr>
              </tbody>
            </table></div>
            <p>Pair technical routing with Anthropic's <strong>4D AI Fluency Framework</strong>: <strong>Delegation</strong> (deciding what humans vs. AI vs. deterministic scripts own), <strong>Description</strong> (specifying unambiguous context), <strong>Discernment</strong> (critically auditing outputs), and <strong>Diligence</strong> (governing privacy, attribution, and verification).</p>`
          }
        ],
        codeTabs: [
          {
            label: "Anti-Pattern (Breaks Cache)",
            lang: "Python",
            code: `# BAD: Putting a changing timestamp or user query BEFORE the static 15,000-token schema
# invalidates the KV prefix cache on every single call (0% cache hit!).
prompt = f"""Current timestamp: {datetime.now().isoformat()}
User question: {user_question}

Database Schema (15,000 tokens):
{LARGE_WAREHOUSE_DDL}
"""`
          },
          {
            label: "Cache-Optimal Prefix Order",
            lang: "Python",
            code: `# GOOD: Static system rules + 15,000-token schema sit in a fixed cached prefix.
# Subsequent team queries reuse the KV cache -> ~95% cheaper input on Sonnet 5.5
# (90% on older models), faster first token.
response = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=16000,
    system=[
        {
            "type": "text",
            "text": STATIC_ANALYST_RULES + "\\n<schema>\\n" + LARGE_WAREHOUSE_DDL + "\\n</schema>",
            "cache_control": {"type": "ephemeral"}
        }
    ],
    messages=[{"role": "user", "content": user_question}]
)`
          }
        ],
        analystCallout: "When your team asks how to classify 100,000 free-text NPS survey rows without a massive cloud bill, propose batching them through Haiku with a cached system rubric and validating a 200-row sample with Sonnet/Opus + human review.",
        builderCallout: "Never inject `datetime.now()`, random request UUIDs, or per-user metadata at line 1 of a system prompt. Keep the entire prefix identical across requests and pass dynamic session variables in the final user turn.",
        checkpoint: {
          question: "Why does placing `Current time: 09:42:17` at the very top of a 20,000-token system prompt hurt production agent performance?",
          options: [
            "Claude treats the first line as most important, so the timestamp pushes the schema rules down.",
            "The cache matches from the first token, so a new timestamp makes all 20,000 tokens a miss.",
            "A cached prefix expires every second when it contains a clock time, so it is always rebuilt."
          ],
          answerIdx: 1,
          explanation: "KV-cache reuse depends on an identical leading token prefix. Dynamic values belong at the end of the prompt or in user messages."
        },
        tryIt: [
          "Audit ten tasks from your weekly workflow using the 4D Delegation lens: sort them into Deterministic Script, AI Draft + Human Verify, and Human-Only.",
          "Compare token density by pasting a 10-row JSON payload vs. a compact 10-row Markdown/CSV schema summary."
        ],
        takeaway: "Order prompts from static to dynamic to unlock up to 90-95% Prompt Caching savings, and route bulk classification to Haiku while keeping complex synthesis on Sonnet/Opus."
      },
      {
        id: "1.3",
        title: "Interactive Lab: Token Density, Cache Economics & Grounding",
        type: "Interactive Lab",
        duration: "10 min",
        xp: 60,
        lead: "Experiment directly with how raw CSVs inflate token counts, how prefix ordering impacts 1,000-query API budgets, and how tool grounding eliminates hallucinated metrics.",
        sections: [
          {
            heading: "Workbench Objectives",
            bodyHtml: `<p>Use the interactive workbench below to test three core operational behaviors:</p>
            <ol>
              <li>Compare token fragmentation across natural English prose versus raw CSV exports.</li>
              <li>Toggle <strong>Static-First Prefix Caching</strong> and <strong>Model Tier</strong> across a 1,000-query analytics workload to observe real cost impacts.</li>
              <li>Execute a simulated analytical turn with <strong>Deterministic Tool Grounding</strong> active to complete the lab.</li>
            </ol>`
          }
        ],
        labId: "wb-tokens-cache",
        analystCallout: "Notice in the workbench how sending schema headers + a Python/SQL tool query uses over 99% fewer tokens (about 200 vs 50,000) than pasting raw CSV extracts into chat.",
        builderCallout: "In multi-turn agents, tool definitions sit at the very front of the KV prefix—avoid dynamically adding or shuffling tool lists mid-session so the tool cache stays warm.",
        checkpoint: {
          question: "You need to categorize 40,000 short support tickets into 8 churn reasons using a 4,000-token rubric. Which setup offers the best accuracy-to-cost ratio?",
          options: [
            "Cache the rubric as a static prefix, run tickets through Haiku with JSON output, audit a sample.",
            "Paste all 40,000 tickets into one Opus prompt so the strongest model sees every ticket at once.",
            "Send each ticket to Opus with the full rubric and no caching, because accuracy beats cost."
          ],
          answerIdx: 0,
          explanation: "Static prefix caching eliminates 90% of rubric input cost, Haiku handles high-volume classification rapidly, and sample auditing ensures quality."
        },
        tryIt: [
          "Complete the workbench simulation above by enabling Static Prefix Caching and SQL/Python Tool Grounding, then clicking Run Simulation."
        ],
        takeaway: "Schema-only context + tool execution + static prefix caching is the foundational triad of cost-effective, accurate AI engineering."
      }
    ]
  },
  {
    id: "m2",
    num: 2,
    title: "Context Engineering, Memory & Unstructured Data Extraction",
    subtitle: "Structure high-signal context, understand the 4 agent memory types, and convert messy PDFs, emails, and support tickets into queryable SQL tables.",
    sourceBasis: "Educative Context Engineering & Coursera GenAI for Data Analysts",
    lessons: [
      {
        id: "2.1",
        title: "Context Rot, XML Boundaries & The 4 Agent Memory Types",
        type: "Concept",
        duration: "7 min",
        xp: 30,
        lead: "Modern AI reliability rarely comes from clever phrasing—it comes from curating exactly what enters working memory and separating rules from raw data.",
        sections: [
          {
            heading: "Preventing Context Rot with Structural XML Tags",
            bodyHtml: `<p>Even with large 200k–1M token context windows, stuffing twenty marginally relevant documents into a conversation causes <strong>Context Rot</strong>: as the window fills, the model recalls any single detail less reliably, attention spreads thinly across noise, and subtle constraints get missed. A close cousin is the <em>lost-in-the-middle</em> effect, where facts buried mid-prompt are used less than facts near the start or end. High signal-to-noise always beats brute-force dumping.</p>
            <p>Within a prompt, Claude responds particularly well to semantic <strong>XML tags</strong> such as <code>&lt;schema&gt;</code>, <code>&lt;metric_definitions&gt;</code>, and <code>&lt;untrusted_ticket&gt;</code>. Think of XML tags like separate named tabs in a spreadsheet workbook—they draw unambiguous boundaries between standing instructions, database column lists (<strong>DDL</strong>), and raw user text.</p>`
          },
          {
            heading: "The Four Memory Architectures in Agentic Systems",
            bodyHtml: `<p>System design courses distinguish four distinct kinds of memory so agents don't forget rules across sessions:</p>
            <ul>
              <li><strong>Working Memory (Short-Term):</strong> The active context window of the current task (recent turns, active file snippets, latest tool outputs).</li>
              <li><strong>Semantic Memory (Facts &amp; Standards):</strong> Persistent domain facts—such as a Claude Project's reference docs, <code>CLAUDE.md</code>, or a data dictionary defining that <code>mrr_cents</code> is stored in integer cents.</li>
              <li><strong>Procedural Memory (How-To Playbooks):</strong> Reusable step-by-step instructions and few-shot examples loaded when performing a specific workflow (such as a Claude <code>SKILL.md</code>).</li>
              <li><strong>Episodic Memory (Past Experiences):</strong> Logs or vector-indexed summaries of prior investigations, resolved incidents, or user preferences recalled across weeks.</li>
            </ul>`
          }
        ],
        diagram: {
          caption: "Figure 2.1 — How modern context engineering separates persistent memory tiers from active working RAM.",
          stages: [
            { label: "Semantic Memory", sub: "CLAUDE.md / Dictionary", tone: "sage", detail: "Always-available domain invariants: table grain, cent-to-dollar rules, and internal test-account filters." },
            { label: "Procedural Memory", sub: "Skills & Few-Shots", tone: "ochre", detail: "Loaded on demand when a matching task starts—teaching exact workflow steps without cluttering unrelated chats." },
            { label: "Episodic Recall", sub: "Prior incident notes", tone: "slate", detail: "Retrieved summaries of past root-cause investigations ('Last Q3 dip was caused by EU VAT migration')." },
            { label: "Working Context", sub: "XML-bounded active turn", tone: "clay", detail: "Combines only the relevant memory slices + current tool observations inside clean `<schema>` and `<task>` tags." }
          ]
        },
        analystCallout: "In claude.ai, set up a dedicated Project for your analytics domain containing your table schemas and KPI definitions (Semantic Memory). Every chat inside that Project inherits those exact definitions automatically.",
        builderCallout: "Never store procedural checklists, historical logs, and schema facts in one monolithic prompt string. Separate them so procedural instructions load conditionally and episodic records retrieve by relevance.",
        checkpoint: {
          question: "Storing a reusable 6-step SQL data-cleaning playbook that loads only when a user asks to audit a dataset is an example of which memory type?",
          options: [
            "Semantic memory",
            "Episodic memory",
            "Procedural memory"
          ],
          answerIdx: 2,
          explanation: "Procedural memory captures 'how to execute a repeatable skill,' distinct from semantic facts ('what our columns mean') and episodic history ('what happened last Tuesday')."
        },
        tryIt: [
          "Refactor one vague work prompt into 4 XML blocks: <role>, <schema>, <business_rules>, and <output_contract>.",
          "Create a reusable Claude Project holding a 3-table schema and verify that a 1-sentence question inside it respects your exclusions."
        ],
        takeaway: "Curate focused context inside XML boundaries and separate Working, Semantic, Procedural, and Episodic memory instead of dumping everything into one chat."
      },
      {
        id: "2.2",
        title: "Unstructured-to-Structured Analytics: Turning PDFs & Text into SQL",
        type: "Applied",
        duration: "8 min",
        xp: 30,
        lead: "One of the highest-ROI skills in modern data analytics courses isn't writing faster SELECT statements—it's turning chaotic unstructured PDFs, invoices, and support tickets into clean relational tables.",
        sections: [
          {
            heading: "Unlocking the 80% of Company Data Trapped Outside Tables",
            bodyHtml: `<p>Traditional analytics could only count what already lived in neat columns. Yet the real answer to <em>"Why are customers canceling?"</em> often sits buried inside 8,000 free-text cancellation tickets, sales call transcripts, or vendor PDF contracts. If you ask an LLM to "summarize these 500 tickets," you get vague prose you cannot join to revenue or plot over time.</p>
            <p>The production pattern is <strong>Schema-Enforced Structured Extraction</strong>: define a strict JSON Schema (or Python <strong>Pydantic</strong> model) with constrained enums, nullable fields, and an <code>evidence_quote</code> column. Run each unstructured document through Claude's structured output / tool-schema mode, validate types deterministically in Python, and load the resulting rows straight into DuckDB, Postgres, or Pandas—where you can <code>JOIN</code> unstructured churn reasons directly against actual ARR lost!</p>`
          },
          {
            heading: "Three Rules for Hallucination-Free Extraction",
            bodyHtml: `<ol>
              <li><strong>Use Closed Enums + an Explicit <code>"other"</code> / <code>null</code> Escape Hatch:</strong> Never force the model to pick a category when the text doesn't mention one; allow <code>null</code> or <code>"unspecified"</code> so missing data isn't fabricated.</li>
              <li><strong>Require a Verbatim <code>evidence_quote</code> Field:</strong> Making the schema output the exact substring supporting the classification drops hallucination dramatically and lets analysts audit 20 random rows in 2 minutes.</li>
              <li><strong>Validate Programmatically &amp; Quarantine Failures:</strong> Parse outputs through Pydantic; route validation errors or low-confidence items to a human review queue.</li>
            </ol>`
          },
          {
            heading: "Multimodal Vision: PDF Financial Tables & Slide Chart Traps",
            bodyHtml: `<p>Claude natively processes multi-page PDFs and slide deck images, but visual document extraction introduces four failure modes that deterministic validation must guard against:</p>
            <div class="data-table-wrap"><table class="clean-table">
              <thead><tr><th>Document Artifact</th><th>Silent Extraction Failure</th><th>Production Guardrail</th></tr></thead>
              <tbody>
                <tr><td><strong>Merged Multi-Level Headers</strong></td><td>Sub-columns under spanning headers (<code>Q3 Plan | Q3 Actual</code>) shift one column left</td><td>Require explicit <code>period_label</code> + <code>scenario_type</code> keys per cell object</td></tr>
                <tr><td><strong>Accounting Negatives &amp; Footnotes</strong></td><td>Parentheses <code>(1,420)</code> parsed as <code>+1420</code>; superscript <code>$142&sup1;</code> parsed as <code>$1,421</code></td><td>Extract raw string + normalized signed float; strip footnote markers first</td></tr>
                <tr><td><strong>Dual-Axis / Truncated Charts</strong></td><td>Visual slope exaggerated by baseline starting at 94% or mismatched left/right scales</td><td>Extract <code>y_axis_min</code>, <code>y_axis_max</code>, and left/right units before interpreting</td></tr>
                <tr><td><strong>Line-Item Drift</strong></td><td>Missed page-break row causes extracted table to under-sum true invoice total</td><td>Enforce deterministic control check: <code>assert sum(line_items) == stated_total</code></td></tr>
              </tbody>
            </table></div>`
          }
        ],
        codeTabs: [
          {
            label: "Pydantic Extraction Schema",
            lang: "Python",
            code: `from typing import Literal, Optional
from pydantic import BaseModel, Field

class ChurnTicketExtract(BaseModel):
    ticket_id: str
    primary_reason: Literal[
        "pricing", "missing_feature", "reliability_bug",
        "competitor_switch", "budget_cut", "unspecified"
    ]
    competitor_named: Optional[str] = Field(
        default=None, description="Exact competitor name if mentioned, else null"
    )
    mentions_Export_or_API: bool
    evidence_quote: Optional[str] = Field(
        default=None, description="Verbatim 1-sentence quote from ticket proving primary_reason"
    )`
          },
          {
            label: "Join Extracted JSON to SQL ARR",
            lang: "SQL",
            code: `-- Once unstructured tickets are extracted into structured_tickets,
-- you can quantify exact ARR impact instead of guessing from anecdotes!
-- Assumes one extracted ticket per account; dedupe first if an account
-- has several, or SUM(mrr_cents) counts its revenue more than once.
SELECT
  t.primary_reason,
  COUNT(DISTINCT t.account_id) AS churned_accounts,
  ROUND(SUM(s.mrr_cents) * 12 / 100.0, 2) AS lost_arr_usd
FROM structured_tickets t
INNER JOIN subscriptions s ON t.account_id = s.account_id
WHERE s.status = 'canceled'
GROUP BY 1
ORDER BY lost_arr_usd DESC;`
          }
        ],
        analystCallout: "Bringing this up in a Data Analyst interview sets you apart immediately: instead of reading 50 random survey responses manually, show how you extract structured enum categories + verbatim evidence quotes so qualitative text can be joined directly to financial ARR tables!",
        builderCallout: "Claude natively ingests multi-page PDFs (analyzing both text and visual charts/tables). Combine native PDF input + strict JSON Schema + Haiku/Sonnet batch processing (50% batch API discount!) for large document backlogs.",
        checkpoint: {
          question: "When extracting structured columns from messy customer emails into a SQL table, why should every enum schema include `'unspecified'` / `null` AND a verbatim `evidence_quote` column?",
          options: [
            "Together they guarantee valid JSON, and valid JSON proves every extracted label is correct.",
            "So the model never has to invent a label, and humans can check each label against the source.",
            "They let Claude skip hard emails, and skipped emails are not billed, so extraction costs less."
          ],
          answerIdx: 1,
          explanation: "Forced classification without an escape hatch guarantees fabricated labels on vague emails; verbatim quotes make spot-auditing effortless."
        },
        tryIt: [
          "Paste 5 messy sample product reviews into Claude with a strict 4-key JSON schema (category enum, sentiment, null-safe feature_request, verbatim quote) and inspect how cleanly it converts into a table."
        ],
        takeaway: "Turn unstructured PDFs, emails, and tickets into SQL-joinable rows using closed enums, explicit null escape hatches, and verbatim evidence quotes."
      },
      {
        id: "2.3",
        title: "Interactive Lab: Unstructured Ticket-to-SQL Extraction Pipeline",
        type: "Interactive Lab",
        duration: "10 min",
        xp: 60,
        lead: "Configure a schema extraction pipeline over raw customer cancellation messages and join the structured output to account ARR.",
        sections: [
          {
            heading: "Workbench Objectives",
            bodyHtml: `<p>In the workbench below, inspect three raw free-text cancellation tickets. Toggle schema guardrails (<strong>Closed Enum</strong>, <strong>Nullable Escape Hatch</strong>, and <strong>Verbatim Quote Grounding</strong>) to eliminate fabricated competitor names and unlock the joined ARR summary table.</p>`
          }
        ],
        labId: "wb-unstructured-extract",
        analystCallout: "Notice Ticket #3 ('Our office is closing next month, so we will not renew.') mentions zero product complaints—without a nullable/unspecified escape hatch, naive classifiers force a product label like missing_feature onto it!",
        builderCallout: "In production pipelines, store a hash of the extraction prompt + schema version alongside every extracted row so you know which rows to backfill when taxonomy enums evolve.",
        checkpoint: {
          question: "After extracting 10,000 support tickets into a structured table with Haiku, what is the fastest way to verify extraction quality before presenting to executives?",
          options: [
            "Sample about 10 rows per category and compare each label with its quote and the raw text.",
            "Trust the table: all 10,000 rows parsed as valid JSON with zero schema errors.",
            "Run the same prompt a second time and accept the labels if both runs mostly agree."
          ],
          answerIdx: 0,
          explanation: "Valid JSON syntax only proves structural compliance, not semantic truth; stratified sample auditing against `evidence_quote` measures real classification precision."
        },
        tryIt: [
          "Enable all three schema safeguards in the extraction workbench above and inspect the resulting Lost ARR by Reason SQL rollup."
        ],
        takeaway: "Structured extraction turns qualitative chaos into quantitative SQL joins—provided schemas allow null/unspecified values and capture evidence quotes."
      }
    ]
  },
  {
    id: "m3",
    num: 3,
    title: "RAG, Hybrid Search & Anthropic's Contextual Retrieval",
    subtitle: "Know when to use Long Context vs. RAG vs. Text-to-SQL, why pure vector search misses exact IDs, and how Contextual Hybrid Search cuts retrieval failures by 67%.",
    sourceBasis: "Anthropic Contextual Retrieval Research & Educative Agentic RAG",
    lessons: [
      {
        id: "3.1",
        title: "Long Context vs. RAG vs. Text-to-SQL & How Embeddings Work",
        type: "Concept",
        duration: "7 min",
        xp: 30,
        lead: "Beginners often try to force every data problem into 'RAG.' Knowing which retrieval architecture fits structured numbers versus unstructured corpora is a core 2026 system-design test.",
        sections: [
          {
            heading: "The Three-Way Retrieval Decision Matrix",
            bodyHtml: `<ul>
              <li><strong>Long Context + Prompt Caching (Under ~200K tokens, about 500 pages / stable corpus):</strong> If your entire handbook, schema, or quarterly report bundle fits comfortably in the context window, skip vector databases altogether! Load it directly with Prompt Caching for simpler architecture and zero chunk-splitting loss.</li>
              <li><strong>RAG — Retrieval-Augmented Generation (Thousands of unstructured docs):</strong> When searching across 50,000 wiki pages, contracts, or SEC filings, an index retrieves only the top 5–20 relevant passages per query and injects them into context with citations.</li>
              <li><strong>Text-to-SQL / Semantic Layer (Quantitative aggregations):</strong> <em>Never</em> use chunked vector RAG to answer "What was total Q3 revenue across 2 million orders?" Top-10 retrieved text chunks cannot sum 2 million rows—quantitative questions require SQL/Python over structured tables!</li>
            </ul>`
          },
          {
            heading: "Why Pure Vector Embeddings Miss Exact IDs (Enter BM25)",
            bodyHtml: `<p>An <strong>embedding model</strong> converts a passage of text into a coordinate vector so passages with similar meanings sit close together in geometric space (matching <em>"user canceled subscription"</em> to <em>"account churn"</em> even when zero words overlap). However, dense embeddings compress meaning and frequently fail on <strong>exact identifiers</strong> like SKU <code>SKU-9941-B</code>, error code <code>ERR_SSL_04</code>, or clause <code>Section 14.2(c)</code>. Combining semantic <strong>Vector Search</strong> with classic <strong>BM25 keyword search</strong> gives you both conceptual meaning and exact-token precision.</p>`
          }
        ],
        diagram: {
          caption: "Figure 3.1 — Routing user questions to the right data retrieval mechanism.",
          stages: [
            { label: "Small Corpus (<500p)", sub: "Cached Long Context", tone: "ochre", detail: "Skip vector DB complexity; place full docs in a cached prefix so Claude sees cross-page relationships intact." },
            { label: "Large Doc Library", sub: "Hybrid RAG Pipeline", tone: "slate", detail: "Combine dense vector embeddings (meaning) + BM25 (exact keywords/IDs) across thousands of unstructured files." },
            { label: "Structured Tables", sub: "Governed SQL / Python", tone: "sage", detail: "Totals, averages, joins, and trends across tabular records must execute via deterministic SQL or Pandas." },
            { label: "Mixed Investigation", sub: "Agentic Hybrid Loop", tone: "clay", detail: "An agent queries SQL to spot a Tuesday dip, then searches incident docs via RAG to find Tuesday's outage post-mortem." }
          ]
        },
        analystCallout: "Classic interview trap: 'Can we put our 5-million-row transactions CSV into a vector database so executives can ask revenue totals?' Answer: 'No—vector RAG retrieves top-K similar snippets and cannot aggregate millions of rows. Use governed SQL/Semantic Layers for metrics, and RAG for unstructured docs!'",
        builderCallout: "Start with Prompt-Cached Long Context before standing up a vector database. Only introduce RAG indexing once corpus size, update frequency, or latency exceeds single-window economics.",
        checkpoint: {
          question: "An executive asks an internal assistant: 'Calculate exact YoY gross margin across our 4.2 million order rows, and summarize any supplier contract clauses mentioning force majeure.' Which architecture works?",
          options: [
            "Embed the order rows and the contracts in one vector index, then let Claude total the top-ranked chunks.",
            "Paste the contracts and a CSV export of every order into one cached long-context prompt and ask for both.",
            "Send the margin math to SQL over the order table, and search the contracts with hybrid RAG (vector + BM25)."
          ],
          answerIdx: 2,
          explanation: "Quantitative full-table aggregations belong in SQL; unstructured clause lookup across contracts belongs in Hybrid RAG."
        },
        tryIt: [
          "Write down 3 questions stakeholders ask your team and classify each into Cached Long Context, Hybrid Document RAG, or Governed SQL."
        ],
        takeaway: "Use SQL for tabular math, Prompt-Cached Long Context for compact reference sets, and Hybrid RAG (Vector + BM25) for large unstructured document repositories."
      },
      {
        id: "3.2",
        title: "Anthropic's Contextual Retrieval & Agentic RAG Loops",
        type: "Applied",
        duration: "7 min",
        xp: 30,
        lead: "Naive RAG splits documents into blind 500-word chunks that lose who and when they refer to. Anthropic's Contextual Retrieval and Agentic RAG fix both problems.",
        sections: [
          {
            heading: "The Orphaned-Chunk Problem & Contextual Retrieval",
            bodyHtml: `<p>Suppose you split ten quarterly earnings PDFs into 400-token chunks. One chunk reads: <em>"Quarterly revenue grew by 3% over the previous period, driven by enterprise seats."</em> Notice what vanished when the page was sliced: <strong>which company</strong> and <strong>which quarter</strong>! When a user asks for <em>"ACME Corp Q2 2023 revenue growth,"</em> neither vector search nor BM25 knows that chunk belongs to ACME Corp Q2 2023.</p>
            <p>Anthropic's <strong>Contextual Retrieval</strong> solves this at indexing time: pass the full document in a <em>prompt-cached</em> prefix and have Haiku prepend a 1–2 sentence header to every chunk before indexing (e.g., <code>[Context: From ACME Corp Q2 2023 10-Q filing, Revenue section.]</code>). Indexing that enriched chunk in <strong>both Vector Embeddings and BM25</strong>, followed by a <strong>Reranker</strong> (scoring top-150 candidates down to the best 20), reduces top-20 retrieval failures by <strong>67%</strong> (5.7% &rarr; 1.9% in Anthropic's tests)!</p>`
          },
          {
            heading: "From Static RAG to Agentic RAG",
            bodyHtml: `<p>Static RAG runs one fixed search and hopes the answer was in the top 5 chunks. <strong>Agentic RAG</strong> treats search as a tool inside a reasoning loop: Claude inspects retrieved passages, recognizes if Q1 was returned instead of Q2 (or if an acronym needs expansion), rewrites a sharper query, and only answers once grounded evidence is verified.</p>
            <div class="data-table-wrap"><table class="clean-table">
              <thead><tr><th>Retrieval Layer</th><th>Plain-English Role</th><th>What Fails Without It</th></tr></thead>
              <tbody>
                <tr><td><strong>Vector Embeddings</strong></td><td>Finds passages in the same conceptual neighborhood</td><td>Misses synonyms if disabled (<em>"churn"</em> vs. <em>"account termination"</em>)</td></tr>
                <tr><td><strong>BM25 Keyword Index</strong></td><td>Smart <code>Ctrl+F</code> weighting rare exact tokens</td><td>Dense vectors blur exact SKUs, SQL column names, and error codes (<code>ERR-884</code>)</td></tr>
                <tr><td><strong>Contextual Headers</strong></td><td>Stamps <code>[Company, Doc, Quarter]</code> onto every split chunk</td><td>Orphaned paragraphs confuse Q1 2025 numbers with Q3 2026 numbers</td></tr>
                <tr><td><strong>RRF + Reranker</strong></td><td>Merges both lists, re-scores the shortlist carefully, and keeps the best</td><td>Relevant technical passage stays buried at rank #64 of 150, cut from the top 20</td></tr>
              </tbody>
            </table></div>`
          }
        ],
        codeTabs: [
          {
            label: "Orphaned Naive Chunk",
            lang: "Text",
            code: `# Raw Chunk #17 (Stripped of document title & section header!):
"Net retention fell 420 bps due to delayed renewals in the DACH region,
while self-serve signups remained flat."
# Fails query: "What happened to VeloCloud's Q3 2026 net retention?"`
          },
          {
            label: "Contextualized Chunk + Hybrid Search",
            lang: "Python",
            code: `# Step 1 (Index time, using Prompt Caching on full doc):
contextual_prefix = (
    "[Context: Excerpt from VeloCloud Inc. Q3 2026 Board Memo (Oct 2026), "
    "EMEA Enterprise Retention section.] "
)
enriched_chunk = contextual_prefix + raw_chunk

# Step 2 (Query time — Reciprocal Rank Fusion + Reranker):
vec_hits  = vector_index.search(query, top_k=75)   # Semantic meaning
bm25_hits = bm25_index.search(query, top_k=75)     # Exact terms ("VeloCloud", "Q3 2026", "420 bps")
fused     = reciprocal_rank_fusion(vec_hits, bm25_hits)
top_chunks = reranker.rerank(query, fused, top_n=20)  # keep the best 20 of up to 150`
          }
        ],
        analystCallout: "Whenever you use AI research tools or internal RAG bots, verify citations directly: check the date and entity header of the cited passage to confirm the bot didn't pull a 2023 policy chunk for a 2026 question.",
        builderCallout: "Because the full document stays identical while generating contextual headers for all 80 chunks in that file, Prompt Caching makes Contextual Retrieval indexing remarkably cheap (Anthropic estimated about $1.02 per million document tokens with Haiku, paid once).",
        checkpoint: {
          question: "What problem does Anthropic's Contextual Retrieval specifically solve prior to embedding and BM25 indexing?",
          options: [
            "It re-sorts the retrieved chunks at question time, so the most relevant passage lands at the top of the prompt.",
            "It swaps embeddings for exact keyword matching, so product codes and error IDs stop being blurred together.",
            "It stamps each chunk with its source (company, date, section), so a lone sentence is no longer ambiguous."
          ],
          answerIdx: 2,
          explanation: "Prepending concise document-level context to each chunk prevents orphaned passages and dramatically boosts both semantic and BM25 recall."
        },
        tryIt: [
          "Look at any 20-page PDF report at work or school: pick a paragraph in the middle and test whether a stranger reading ONLY that paragraph could tell which company, product, and year it describes."
        ],
        takeaway: "Prepending document context + combining Vector Search, BM25, and Reranking fixes orphaned chunks and cuts RAG retrieval misses by two-thirds."
      },
      {
        id: "3.3",
        title: "Interactive Lab: 3-Scenario Retrieval Architecture Router",
        type: "Interactive Lab",
        duration: "10 min",
        xp: 60,
        lead: "Route three real enterprise workloads to the right architecture—Prompt-Cached Long Context, Governed SQL, or Contextual Hybrid RAG—without over-engineering or breaking tabular math.",
        sections: [
          {
            heading: "Workbench Objectives",
            bodyHtml: `<p>Evaluate all three workloads in the Retrieval Architecture Router below (a 22-page KPI handbook, a 1.8M-row settlement sum, and a 40,000-doc incident search for <code>ERR-884</code>) and select the optimal retrieval architecture for each.</p>`
          }
        ],
        labId: "wb-contextual-rag",
        analystCallout: "Understanding why company chatbots occasionally cite the wrong quarter's doc makes you the person in the room who knows how to diagnose and fix internal AI tools.",
        builderCallout: "Always evaluate retrieval recall (`Recall@10`) separately from generation quality—if the right chunk never entered the context window, no prompt engineering on Earth can save the final answer!",
        checkpoint: {
          question: "Your RAG assistant fails on queries containing exact product codes like `SKU-7741-X` even though semantic questions work well. What is the highest-leverage fix?",
          options: [
            "Switch to a larger embedding model with more dimensions so it can tell look-alike codes apart.",
            "Add BM25 keyword search next to the embeddings (hybrid search), merge both lists, then rerank.",
            "Tell Claude in the answer prompt to double-check every product code before it responds."
          ],
          answerIdx: 1,
          explanation: "BM25 matches exact rare identifier tokens (`SKU-7741-X`) that dense embedding compression blurs."
        },
        tryIt: [
          "Match all three enterprise workloads in the Retrieval Architecture Router above (Long Context vs. Governed SQL vs. Contextual Hybrid RAG)."
        ],
        takeaway: "Debug retrieval before generation: hybridize vectors with BM25 for exact IDs, prepend chunk context for entity/time disambiguation, and rerank."
      }
    ]
  },
  {
    id: "m4",
    num: 4,
    title: "Verified SQL, Query Optimization & Spreadsheet/BI Grain",
    subtitle: "Catch silent join fan-out and sparse-date bugs, optimize slow queries with EXPLAIN ANALYZE, and lock row grain in Excel and Tableau/Power BI.",
    sourceBasis: "DataCamp GenAI SQL Track & 2026 Senior Analytics Hiring Rubrics",
    lessons: [
      {
        id: "4.1",
        title: "The 6-Step Verified Analytics Loop & Silent SQL Traps",
        type: "Concept",
        duration: "7 min",
        xp: 30,
        lead: "Syntax errors crash loudly; logical grain bugs run cleanly and hand you a polished chart with double the true revenue.",
        sections: [
          {
            heading: "The Three Silent Killers in AI-Generated SQL",
            bodyHtml: `<p>Language models default to common textbook SQL patterns that silently corrupt metrics on real production tables:</p>
            <ol>
              <li><strong>One-to-Many Join Fan-Out:</strong> Joining <code>orders</code> (1 row per order, <em>grain</em> = order) to <code>order_items</code> or <code>promo_touches</code> (multiple rows per order) and running <code>SUM(orders.total_usd)</code> multiplies an order's value once per child row—while an <code>INNER JOIN</code> simultaneously drops orders with zero promos! Always check <strong>cardinality</strong> (<code>COUNT(*) vs COUNT(DISTINCT key)</code>) and pre-aggregate child tables inside a CTE (<code>WITH ... AS</code> step) before joining.</li>
              <li><strong>Missing Zero-Activity Periods in Time-Series:</strong> Grouping directly on an events table omits quiet months where zero events occurred, causing <code>LAG(mau, 1)</code> to silently compare March against January instead of February! Always <code>LEFT JOIN</code> onto an unbroken <strong>Calendar Spine</strong> with <code>COALESCE(val, 0)</code>.</li>
              <li><strong>Simpson's Paradox (Denominator Mix Shift):</strong> Blended conversion jumps from 3.0% to 4.5% even while Desktop and Mobile conversion both drop—because a low-converting paid-ad channel paused and shrank the visitor denominator!</li>
            </ol>`
          },
          {
            heading: "The 6-Step Reconciliation Protocol",
            bodyHtml: `<p>Enforce one habit across every analysis: <strong>1. Profile</strong> (row count, PK uniqueness, date bounds, nulls) &rarr; <strong>2. Lock Unjoined Baseline Totals</strong> &rarr; <strong>3. Pre-Aggregate Child Grain</strong> &rarr; <strong>4. Reconcile Post-Join Sums ($0.00 diff)</strong> &rarr; <strong>5. Decompose Segments</strong> &rarr; <strong>6. Narrate Decision Brief</strong>.</p>`
          }
        ],
        codeTabs: [
          {
            label: "Buggy AI SQL (Fan-Out)",
            lang: "SQL",
            code: `-- DANGER: Orders with 3 promo codes get summed 3 times;
-- organic orders with 0 promo codes get dropped by INNER JOIN!
SELECT
  DATE_TRUNC('month', o.created_at) AS mnth,
  SUM(o.net_revenue_usd) AS reported_revenue
FROM orders o
INNER JOIN promo_redemptions p ON o.order_id = p.order_id
GROUP BY 1;`
          },
          {
            label: "Portable ANSI Grain-Safe SQL",
            lang: "SQL",
            code: `-- Works across Snowflake, BigQuery, Postgres, DuckDB, and MySQL 8+:
WITH latest_promo_per_order AS (
  SELECT order_id, promo_campaign
  FROM (
    SELECT order_id, promo_campaign,
           ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY redeemed_at DESC) AS rn
    FROM promo_redemptions
  ) ranked
  WHERE rn = 1
),
joined AS (
  SELECT o.order_id, o.created_at, o.net_revenue_usd,
         COALESCE(lp.promo_campaign, 'Organic') AS campaign
  FROM orders o
  LEFT JOIN latest_promo_per_order lp ON o.order_id = lp.order_id
)
-- Mandatory Reconciliation Assertion (both diffs MUST equal 0):
SELECT
  (SELECT COUNT(*) FROM joined) - (SELECT COUNT(*) FROM orders) AS row_diff,
  (SELECT SUM(net_revenue_usd) FROM joined) - (SELECT SUM(net_revenue_usd) FROM orders) AS rev_diff;`
          }
        ],
        analystCallout: "Notice we used standard `ROW_NUMBER() OVER (PARTITION BY ...)` instead of Postgres-only `DISTINCT ON`. Using portable ANSI SQL ensures your habits work in every live Snowflake, BigQuery, or SQL Server interview screen.",
        builderCallout: "Automate reconciliation checks so an agent never presents a query result unless `ABS(post_join_sum - raw_table_sum) < 0.01` evaluates true.",
        checkpoint: {
          question: "After joining `accounts` ($2.0M total ARR) to `support_tickets` via `INNER JOIN`, your query reports $5.1M ARR. Which two defects occurred?",
          options: [
            "The tickets table's own amount column was summed into ARR, and accounts without tickets were counted twice.",
            "Accounts with several tickets had ARR multiplied (fan-out), and accounts with zero tickets were dropped.",
            "Accounts with several tickets had ARR multiplied (fan-out), while INNER JOIN kept every ticketless account."
          ],
          answerIdx: 1,
          explanation: "1-to-many join fan-out inflates multi-ticket accounts while INNER JOIN silently erases healthy zero-ticket customers."
        },
        tryIt: [
          "Write a 6-line SQL check query that compares `COUNT(*)` vs `COUNT(DISTINCT primary_key)` before performing any join."
        ],
        takeaway: "Never sum a parent-table metric across an unaggregated child join, and never run LAG() without a LEFT JOIN onto a continuous calendar spine."
      },
      {
        id: "4.2",
        title: "SQL Performance (EXPLAIN ANALYZE) & Non-CLI Excel/BI Verification",
        type: "Applied",
        duration: "8 min",
        xp: 30,
        lead: "Beyond correctness, online SQL & BI courses emphasize two workplace realities: using AI to fix slow full-table-scan queries, and catching grain bugs inside Excel and Tableau/Power BI.",
        sections: [
          {
            heading: "Using Claude with EXPLAIN ANALYZE to Fix Slow Queries",
            bodyHtml: `<p>AI-generated queries often work on a 500-row sample yet time out (or rack up a $400 BigQuery/Snowflake scan bill!) on a 500-million-row production table. Two classic performance anti-patterns to have Claude audit via <code>EXPLAIN ANALYZE</code>:</p>
            <ul>
              <li><strong>Broken SARGability / Partition Pruning:</strong> Writing <code>WHERE YEAR(created_at) = 2026</code> or <code>WHERE DATE(event_ts) = '2026-11-01'</code> wraps the indexed/partitioned column in a function—in Postgres or MySQL that hides the column from its index and partition pruning, forcing a scan of <em>every row in history</em>! (BigQuery can still prune a few simple wrappers such as <code>DATE()</code>, but a raw range prunes in every engine.) Rewrite as a clean range: <code>WHERE event_ts >= '2026-11-01' AND event_ts < '2026-11-02'</code>.</li>
              <li><strong>Late Filtering &amp; <code>SELECT *</code> on Columnar Warehouses:</strong> In columnar engines (Snowflake, BigQuery, Parquet/DuckDB), I/O scales with the columns read, and BigQuery on-demand pricing bills by bytes scanned. Project only required columns and push date filters into the earliest CTE.</li>
            </ul>`
          },
          {
            heading: "Non-CLI Parity: Catching Silent Traps in Excel & Tableau / Power BI",
            bodyHtml: `<p>Over half of Data Analyst roles operate primarily in spreadsheets and BI tools alongside <code>claude.ai</code>. The exact same grain traps appear in visual tools:</p>
            <ul>
              <li><strong>Excel / Google Sheets:</strong> <code>XLOOKUP</code> and <code>VLOOKUP</code> return only the <em>first</em> matching row—if an order has 3 partial refunds in a Refunds tab, <code>XLOOKUP</code> silently drops refunds #2 and #3 (use <code>SUMIFS</code> to aggregate 1-to-many rows!). Also use <code>SUBTOTAL(109, range)</code> instead of <code>SUM(range)</code> when filtering tables, so hidden and filtered-out rows aren't silently included.</li>
              <li><strong>Tableau &amp; Power BI:</strong> Dragging an order-level metric onto an item-category visual fans out revenue unless locked to order grain via a Tableau Level-of-Detail expression (<code>{ FIXED [order_id] : MIN([order_rev_usd]) }</code>) or Power BI <code>SUMX(VALUES(Orders[order_id]), ...)</code>.</li>
            </ul>`
          },
          {
            heading: "Auditing BI Copilots, AI Charts & The S.P.O.T. Gate",
            bodyHtml: `<p>Self-serve BI Copilots (Tableau Pulse, Power BI Copilot, and generated chart Artifacts) frequently plot mathematically valid syntax with misleading aggregation logic. Apply the <strong>S.P.O.T. pre-send check</strong> (<strong>S</strong>ample-and-trace 3 raw IDs, <strong>P</strong>eer/fresh-chat critique, <strong>O</strong>rder-of-magnitude check, <strong>T</strong>est boundary dates) alongside these chart audits:</p>
            <div class="data-table-wrap"><table class="clean-table">
              <thead><tr><th>BI Copilot / Chart Trap</th><th>Why It Misleads Executives</th><th>Verified Fix</th></tr></thead>
              <tbody>
                <tr><td><strong>Average of Averages</strong></td><td><code>AVG(region_conv_rate)</code> weights a 50-visit region equal to a 500k-visit region</td><td>Always aggregate components first: <code>SUM(orders) / NULLIF(SUM(sessions), 0)</code></td></tr>
                <tr><td><strong>Unnormalized Cohort Counts</strong></td><td>Plotting raw churned users makes fast-growing months look worse by volume</td><td>Normalize by starting cohort denominator (<code>churned / active_day_1</code>)</td></tr>
                <tr><td><strong>Truncated / Dual Y-Axes</strong></td><td>Cropping axis to <code>96%–98%</code> turns normal noise into a visual cliff</td><td>Start bar charts at zero; label axis bounds and denominator <code>n</code> explicitly</td></tr>
              </tbody>
            </table></div>`
          }
        ],
        codeTabs: [
          {
            label: "Query Optimization (SARGable)",
            lang: "SQL",
            code: `-- SLOW (function on the partition column blocks pruning in Postgres/MySQL; SELECT * reads every column):
SELECT * FROM analytics.events
WHERE EXTRACT(YEAR FROM event_ts) = 2026 AND LOWER(country) = 'us';

-- FAST (raw range prunes in every engine + only 3 columns read):
SELECT user_id, event_name, event_ts
FROM analytics.events
WHERE event_ts >= TIMESTAMP '2026-01-01 00:00:00'
  AND event_ts <  TIMESTAMP '2027-01-01 00:00:00'
  AND country = 'US';`
          },
          {
            label: "Excel & Tableau Grain Locks",
            lang: "Formulas",
            code: `/* 1. Excel: Aggregate 1-to-many child refunds safely (never XLOOKUP 1-to-many!) */
=SUMIFS(Refunds!$C:$C, Refunds!$A:$A, Orders!A2)

/* 2. Excel: Reconcile_Check cell (must equal $0.00 before sharing deck) */
=ROUND(SUM(Pivot_Summary!B2:B13) - SUBTOTAL(109, Raw_Orders!F2:F50000), 2)

/* 3. Tableau LOD: Lock order revenue against item-row fan-out */
{ FIXED [order_id] : MIN([net_order_revenue_usd]) }`
          }
        ],
        analystCallout: "Paste slow legacy SQL + its `EXPLAIN` output (never raw customer rows!) into Claude and ask: 'Identify where partition pruning or index usage breaks and rewrite into SARGable CTEs with identical output grain.'",
        builderCallout: "On BigQuery or Snowflake MCP servers, run a dry-run byte-estimate check (`--dry_run` / `EXPLAIN`) inside a pre-execution wrapper to block accidental multi-terabyte scans.",
        checkpoint: {
          question: "Why does replacing `WHERE DATE(created_at) = '2026-10-15'` with `WHERE created_at >= '2026-10-15' AND created_at < '2026-10-16'` speed up a large Postgres query on an indexed, day-partitioned table by 10–100x?",
          options: [
            "The range returns fewer rows than `DATE()` does, so less data travels back from the database to you.",
            "`DATE()` must turn every timestamp into text first, and that string conversion is what makes it slow.",
            "`DATE()` hides the column from its index and partition pruning; a raw range lets Postgres read one day."
          ],
          answerIdx: 2,
          explanation: "Direct range predicates preserve SARGability and partition pruning so the engine reads only one day's storage blocks."
        },
        tryIt: [
          "Add a `Reconcile_Check` formula (`Dashboard_Total - Raw_Baseline = 0.00`) to your next spreadsheet or BI workbook."
        ],
        takeaway: "Keep date filters SARGable for fast partition pruning, and enforce 1-to-many grain safety in Excel (`SUMIFS`) and BI (a Tableau FIXED LOD such as `{ FIXED [order_id] : MIN([order_revenue]) }`) just as strictly as in SQL."
      },
      {
        id: "4.3",
        title: "Interactive Lab: Visual Data Grain & X-Ray Workbench",
        type: "Interactive Lab",
        duration: "10 min",
        xp: 60,
        lead: "Inspect live row-level tables side by side to see how join fan-out, missing zero-activity months, and Simpson's Paradox distort business decisions.",
        sections: [
          {
            heading: "Workbench Objectives",
            bodyHtml: `<p>Select each of the three live data audits below. Compare the naive output rows against the reconciled grain-safe table, and diagnose all three root causes to earn lab mastery.</p>`
          }
        ],
        labId: "wb-sql-xray",
        analystCallout: "Being able to sketch a 2-row toy example on a whiteboard showing why `ORD-101 ($100)` turns into `$300` across 3 promo tags instantly proves senior SQL intuition.",
        builderCallout: "Every trap in this workbench maps directly to an automated `pytest` assertion you can drop into your repository's CI or Claude `Stop` hook.",
        checkpoint: {
          question: "In Audit Case 3 (Simpson's Paradox), blended conversion rose from 3.0% to 4.76% even though Desktop and Mobile conversion rates each declined. What actually changed?",
          options: [
            "Orders grew faster than visits overall, so the blend rose even though each segment's own rate slipped.",
            "Low-converting mobile ad visits fell from 40,000 to 1,000, so the blend leans on Desktop; orders fell 44%.",
            "The segment rates come from samples too small to trust, so the blended 4.76% is the more accurate figure."
          ],
          answerIdx: 1,
          explanation: "Traffic mix shifts alter blended ratios even when every underlying cohort moves in the opposite direction."
        },
        tryIt: [
          "Diagnose all three Data X-Ray cases in the workbench above."
        ],
        takeaway: "Visualizing 3-row toy counterexamples makes join fan-out, sparse time-series offsets, and denominator mix shifts obvious in seconds."
      }
    ]
  },
  {
    id: "m5",
    num: 5,
    title: "Python Automation, Synthetic Data & Experimentation Rigor",
    subtitle: "Write defensive Pandas/DuckDB transformations, generate privacy-safe synthetic test datasets, and catch A/B testing flaws like Sample Ratio Mismatch.",
    sourceBasis: "DeepLearning.AI Python Analytics & Experimentation Best Practices",
    lessons: [
      {
        id: "5.1",
        title: "Defensive Pandas & DuckDB Pipelines with Programmatic Assertions",
        type: "Concept",
        duration: "7 min",
        xp: 30,
        lead: "Checking `df.head(5)` will never reveal that row 4,812 duplicated during a merge or that flat variance caused a division-by-zero NaN.",
        sections: [
          {
            heading: "Four Non-Negotiable Guards in AI-Written Python",
            bodyHtml: `<p>When using Claude's code interpreter or local Python scripts to wrangle datasets, embed deterministic assertions directly into the pipeline so silent corruption crashes immediately:</p>
            <ul>
              <li><strong>Merge Cardinality Validation:</strong> Always pass <code>validate="many_to_one"</code> or <code>validate="one_to_one"</code> to <code>pd.merge()</code>. If a lookup table unexpectedly contains duplicate keys, Pandas raises a <code>MergeError</code> immediately instead of multiplying rows!</li>
              <li><strong>Row &amp; Metric Conservation:</strong> Assert <code>len(df_merged) == len(df_left)</code> on left joins and <code>np.isclose(df_merged["rev"].sum(), raw_rev_sum)</code>.</li>
              <li><strong>Shifted Baseline Anomaly Detection:</strong> When flagging Daily Active User (DAU) spikes with a rolling Z-score, sort by date, <code>.shift(1)</code> so today's outlier doesn't inflate its own 7-day baseline mean, and guard against <code>rolling_std == 0</code> using <code>np.where</code>.</li>
              <li><strong>Local DuckDB Speed:</strong> Use <code>duckdb.sql("SELECT ... FROM 'orders.parquet'")</code> inside Python to query multi-million-row CSV/Parquet files in milliseconds without loading gigabytes into Pandas memory.</li>
            </ul>`
          },
          {
            heading: "Dirty-Data Cleaning & Deterministic Entity Resolution",
            bodyHtml: `<p>Real enterprise exports rarely hand you clean foreign keys across systems: CRM records say <code>"Stripe, Inc."</code> and <code>"STRIPE UK LTD"</code> while billing logs say <code>"stripe.com"</code>, alongside mixed <code>03/04/2026</code> US/EU dates. Never paste 40,000 messy names into a chat window hoping the LLM matches them by memory! Instead, have Claude write a <strong>deterministic Python canonicalization + blocking/fuzzy-similarity script</strong> (stripping legal suffixes, normalizing case/punctuation, scoring candidates via <code>rapidfuzz</code>, and outputting an auditable <code>entity_bridge.csv</code> with confidence scores where borderline <code>0.80–0.92</code> matches route to human review).</p>`
          }
        ],
        codeTabs: [
          {
            label: "Defensive Pandas Merge",
            lang: "Python",
            code: `import numpy as np
import pandas as pd

def enrich_orders_safely(orders: pd.DataFrame, customers: pd.DataFrame) -> pd.DataFrame:
    baseline_rows = len(orders)
    baseline_rev  = orders["net_rev_usd"].sum()

    # Crashes loudly if customers has duplicate user_id rows!
    out = orders.merge(customers, on="user_id", how="left", validate="many_to_one")

    assert len(out) == baseline_rows, f"Row drift: {len(out)} != {baseline_rows}"
    unmatched = out["name"].isna().sum()  # name comes from customers
    assert unmatched == 0, f"{unmatched} orders found no customer!"
    assert np.isclose(out["net_rev_usd"].sum(), baseline_rev), "Revenue total drifted!"
    return out`
          },
          {
            label: "Zero-Safe Rolling Z-Score",
            lang: "Python",
            code: `def flag_dau_anomalies(df: pd.DataFrame, window: int = 7, z_thresh: float = 3.0) -> pd.DataFrame:
    out = df.sort_values("date").copy()
    prior = out["dau"].shift(1)  # Evaluate today strictly against PRIOR 7 days
    mean  = prior.rolling(window=window, min_periods=3).mean()
    std   = prior.rolling(window=window, min_periods=3).std()

    out["z_score"] = np.where((std > 0) & std.notna(), (out["dau"] - mean) / std, 0.0)
    out["is_anomaly"] = out["z_score"].abs() >= z_thresh
    return out`
          }
        ],
        analystCallout: "Mentioning `pd.merge(..., validate='many_to_one')` and `.shift(1)` on rolling anomaly baselines during a Python technical screen signals real production experience.",
        builderCallout: "Combine DuckDB for fast SQL aggregations over Parquet files with Pytest fixtures so data transformation tests run in under 200 milliseconds inside agent loops.",
        checkpoint: {
          question: "Why should a 7-day rolling Z-score anomaly detector apply `.shift(1)` before `.rolling(7).mean()` and `.std()`?",
          options: [
            "So today is scored against the 7 days before it, instead of a mean and std that today's own spike has already inflated.",
            "So the window covers 8 days instead of 7, which smooths weekday swings out of the baseline and gives fewer false alarms.",
            "So each day is compared with yesterday's value, turning the z-score into a day-over-day change instead of a level."
          ],
          answerIdx: 0,
          explanation: "Including an extreme outlier inside its own 7-day baseline dramatically inflates `rolling_std`, masking the very anomaly you want to detect."
        },
        tryIt: [
          "Test `pd.merge(..., validate='one_to_one')` on a toy DataFrame containing one duplicate key to see the exact exception Pandas raises."
        ],
        takeaway: "Replace visual `df.head()` spot-checks with `validate='many_to_one'`, sum conservation assertions, and shifted zero-safe rolling baselines."
      },
      {
        id: "5.2",
        title: "Privacy-Safe Synthetic Data & A/B Testing Pitfalls AI Misses",
        type: "Applied",
        duration: "8 min",
        xp: 30,
        lead: "Two superpowers taught in modern data courses: generating realistic synthetic data so PII never touches external prompts, and catching broken A/B experiments where naive AI celebrates p < 0.05.",
        sections: [
          {
            heading: "Synthetic Data Generation for Safe Debugging & Portfolios",
            bodyHtml: `<p>Never paste sensitive customer PII or proprietary financial tables into unapproved external tools. Instead, share only <strong>column names, data types, and summary distributions</strong>, and ask Claude to write a Python generator (using <code>numpy</code> / <code>Faker</code>) that produces a 10,000-row <strong>synthetic twin dataset</strong>—intentionally seeded with realistic edge cases (duplicate promo rows, null dates, 0-activity February, skewed enterprise whales). You can debug complex pipelines and publish public GitHub portfolio projects with zero privacy risk!</p>`
          },
          {
            heading: "Four Experimentation Traps Naive AI Prompts Miss",
            bodyHtml: `<p>If you paste A/B test summary numbers into an LLM—<em>"Control: 52,300 users (4.0% conv); Treatment: 47,700 users (4.25% conv, p = 0.047) at Day 4"</em>—a naive prompt will say <em>"Statistically significant! Ship Treatment!"</em> A trained analyst immediately blocks the launch:</p>
            <ol>
              <li><strong>Sample Ratio Mismatch (SRM):</strong> On a planned 50/50 split of 100,000 users, landing at 52,300 vs. 47,700 has a chi-square probability below <code>10^-40</code>! Randomization or telemetry is broken (e.g., slower Treatment JS dropped mobile users before logging), making every p-value invalid.</li>
              <li><strong>Mid-Cycle Peeking:</strong> Stopping at Day 4 inflates false-positive rates and misses full 7-day weekday/weekend seasonality.</li>
              <li><strong>Revenue Whale Skew:</strong> Two $90,000 enterprise renewals landing in Treatment by chance skew mean revenue—compare skew-resistant estimators (table below).</li>
              <li><strong>Guardrail Metrics:</strong> Conversion up +4% means nothing if refund rate, crash rate, or support tickets jumped +18%!</li>
            </ol>
            <div class="data-table-wrap"><table class="clean-table">
              <thead><tr><th>Estimator</th><th>Plain-English Mechanism</th><th>When to Use</th></tr></thead>
              <tbody>
                <tr><td><strong>Raw Mean (t-test)</strong></td><td>Total dollars divided by users</td><td>Clean low-skew metrics; easily distorted by 1–2 enterprise whales</td></tr>
                <tr><td><strong>Median / Trimmed / Rank Test</strong></td><td>Compares typical middle user or caps top 1% outliers</td><td>Heavy right-skewed B2B order values or session durations</td></tr>
                <tr><td><strong>Pre-Experiment Adjustment (CUPED)</strong></td><td>Subtracts each user's pre-test baseline spend noise</td><td>Cuts variance 30–50% so experiments reach statistical power faster</td></tr>
              </tbody>
            </table></div>`
          },
          {
            heading: "Causal Inference vs. Observational Correlation When AI Narrates 'Why'",
            bodyHtml: `<p>One of the most common analytical mistakes occurs when an AI summarizes observational product data: <em>"Users who tried our new AI Bookmarks feature have 2.4&times; higher 90-day retention—we should force every new user through Bookmarks!"</em> Pause immediately: <strong>highly engaged power users try every new feature</strong> (<em>self-selection &amp; survivorship bias</em>). Before claiming causation without a randomized A/B holdout, condition on prior engagement cohorts (comparing 10-day-active power users who used Bookmarks vs. equally active power users who did not) or run a pre/post <strong>Difference-in-Differences (DiD)</strong> check.</p>`
          }
        ],
        codeTabs: [
          {
            label: "Chi-Square SRM Gate",
            lang: "Python",
            code: `from scipy.stats import chisquare

def validate_ab_experiment_split(n_control: int, n_treatment: int, expected_ratio=(0.5, 0.5)):
    total = n_control + n_treatment
    expected = [total * expected_ratio[0], total * expected_ratio[1]]
    stat, p_srm = chisquare(f_obs=[n_control, n_treatment], f_exp=expected)

    if p_srm < 0.001:
        raise ValueError(
            f"BLOCKED — Sample Ratio Mismatch (p={p_srm:.2e})! "
            "Assignment or telemetry is biased; conversion p-values are invalid."
        )
    return p_srm`
          },
          {
            label: "Synthetic Edge-Case Generator",
            lang: "Python",
            code: `import numpy as np, pandas as pd

# Generate privacy-safe synthetic SaaS data seeded with real test traps:
rng = np.random.default_rng(42)
n = 1000
synth_subs = pd.DataFrame({
    "sub_id": [f"SUB-{i:04d}" for i in range(n)],
    "plan_tier": rng.choice(["smb", "mid", "enterprise"], size=n, p=[0.7, 0.25, 0.05]),
    "mrr_cents": rng.lognormal(mean=9.2, sigma=1.1, size=n).astype(int),  # Right-skewed!
    "is_internal_test": rng.choice([False, True], size=n, p=[0.97, 0.03]),
})`
          }
        ],
        analystCallout: "Always run a chi-square SRM check BEFORE calculating lift or p-values in any A/B test case interview. Catching SRM is one of the strongest signals in product analytics hiring.",
        builderCallout: "Include a synthetic data generator script (`scripts/make_fixtures.py`) in every data repo so CI tests and Claude Code agents can verify transformations locally with zero warehouse credentials.",
        checkpoint: {
          question: "In a 50/50 A/B test after 4 days, Control has 52,300 users and Treatment has 47,700 users, with Treatment conversion showing `p = 0.047`. What is the correct decision?",
          options: [
            "Ship Treatment: `p = 0.047` is below 0.05, and with 100,000 users the sample is large enough to trust the lift.",
            "Stop and debug the split first: 52.3% / 47.7% is a sample ratio mismatch, so the conversion p-value can't be trusted.",
            "Randomly drop 4,600 Control users so both groups have 47,700, then recompute the p-value on the balanced groups."
          ],
          answerIdx: 1,
          explanation: "SRM indicates systematic missing users (such as slower page loads or crash loops in one variant); trimming rows post-hoc does not remove selection bias."
        },
        tryIt: [
          "Ask Claude to write a 25-line Python script generating synthetic e-commerce orders + promo codes that intentionally includes a 1-to-many join fan-out trap for practice."
        ],
        takeaway: "Use synthetic twin datasets for zero-PII development, and gate every A/B test analysis on Sample Ratio Mismatch, full 7-day cycles, and guardrail metrics."
      },
      {
        id: "5.3",
        title: "Interactive Lab: A/B Experiment & Statistical Validity Auditor",
        type: "Interactive Lab",
        duration: "10 min",
        xp: 60,
        lead: "Audit three AI-summarized product experiments and determine which experiment is genuinely safe to launch.",
        sections: [
          {
            heading: "Workbench Objectives",
            bodyHtml: `<p>Inspect each experiment readout below—checking <strong>SRM Split p-value</strong>, <strong>Runtime Duration</strong>, <strong>Outlier Skew</strong>, and <strong>Guardrail Metrics</strong>—and select the right launch decision for all three experiments.</p>`
          }
        ],
        labId: "wb-ab-auditor",
        analystCallout: "Notice how Experiment C passes SRM (`p = 0.72`), runs a full 14 days (2 weekly cycles), improves median & conversion metrics, and keeps refund/latency guardrails flat—that is what a real shippable win looks like!",
        builderCallout: "Wrap `validate_ab_experiment_split()` inside a reusable Claude Skill script (`scripts/audit_experiment.py`) so the agent refuses to summarize lift whenever `p_srm < 0.001`.",
        checkpoint: {
          question: "Why is mean revenue per user dangerous to evaluate without checking median or trimmed metrics in a B2B A/B test?",
          options: [
            "One $150,000 enterprise renewal landing in one group by chance can swing the mean of 10,000 users with no real effect.",
            "It isn't risky at 10,000 users per group: the law of large numbers averages away any single big account.",
            "It is only risky when groups differ in size; with an even 50/50 split, mean revenue is safe to compare."
          ],
          answerIdx: 0,
          explanation: "Heavy-tailed revenue distributions allow 1–2 whale accounts to swing group means despite zero true treatment effect."
        },
        tryIt: [
          "Classify all three experiments accurately in the Statistical Validity Auditor above."
        ],
        takeaway: "Statistical p-values are meaningless if randomization failed (SRM), runtime skipped weekly seasonality, or guardrail metrics degraded."
      }
    ]
  }
];
