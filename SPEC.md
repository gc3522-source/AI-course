# Applied Agentic AI & Data Analytics with Claude — LMS Design & Curriculum Specification (v3)

## 1. Visual & Aesthetic Mandate (Strict Anti-"AI Slop" Contract)
The application MUST look and feel like an authentic, refined **Educative.io / Coursera text-first interactive learning platform**, styled with a **Pinterest soothing editorial palette** (Linen, Eucalyptus Sage, Muted Terracotta, Dusty Slate, Warm Charcoal).

### Hard Visual Rules (Reviewers Must Fail Any Violation)
1. **ZERO Emojis in UI Chrome, Headings, Navigation, Buttons, or Callouts**: Replace all decorative emojis with crisp 1.5px-stroke inline `<svg>` icons (feather/lucide aesthetic).
2. **True 3-Pane LMS Shell (Educative.io / Coursera Architecture)**:
   - **Top App Bar (56px)**: Clean geometric SVG mark + course title, primary view links (`Curriculum`, `Interview Prep`, `Templates & Glossary`, `Course Overview`), instant `⌘K` / `/`-focusable lesson & glossary search, subtle Learner Profile toggle (`Analyst Track` / `Builder Track`), overall completion indicator, and clean SVG theme switcher.
   - **Collapsible Left Syllabus Sidebar (300px)**: Persistent module & lesson tree (`10 Modules · 30 Lessons`), module progress counts, clean SVG completion circles (empty ring -> solid sage check circle), reading times, and active lesson highlight.
   - **Centered Editorial Reading Surface (`max-width: 780px` inside main workspace, plus `220px` sticky Right "On This Page & Lesson Meta" Rail on `>=1280px` screens)**: Generous whitespace, 1px hairline borders, calm prose rhythm (`16.5px / 1.74`), subtle left-accented callout blocks, multi-tab code viewers, crisp minimalist SVG architecture diagrams, inline Educative-style interactive playgrounds, and a clean bottom lesson pager (`Previous` / `Mark Lesson Complete & Continue`).
3. **Pinterest Soothing Color Palette (WCAG AA Verified)**:
   - **Light Mode**:
     - Canvas / Sidebar: Oat Linen `#F5F2EB` & Stone Linen `#EFECE4`
     - Reading Paper: Warm Alabaster `#FCFBF8`
     - Subtle Callout / Code Header: Sandstone `#F2EFE8`
     - Hairline Borders: `#E2DDD3` / `#CEC7B9`
     - Primary Ink: Espresso Charcoal `#262422`; Body Ink: `#3D3B38`; Muted Ink: `#6B665F`
     - Primary Brand / Active (Deep Eucalyptus Sage): `#46695B` (`#FFFFFF` text = `6.1:1`), Soft Sage Tint `#E5ECE8`
     - Secondary Accent / CTA (Warm Terracotta Clay): `#A85741` (`#FFFFFF` text = `4.9:1`), Soft Clay Tint `#F5EAE5`
     - Tertiary Highlight (Muted Ochre / Honey): `#946B2D`, Soft Tint `#F5EFE2`
     - Diagram Info Accent (Dusty Nordic Slate): `#4A6473`, Soft Tint `#E7EEF2`
   - **Dark Mode**: Warm Umber-Charcoal (`#171817` canvas, `#1F211F` paper, `#272A27` subtle, `#8AB0A0` sage, `#D88A73` terracotta, `#EAE6DF` parchment ink).
4. **Refined Gamification**: Subtle XP & Mastery Progress (`Foundation` -> `Practitioner` -> `Data Verifier` -> `Systems Builder` -> `Principal Architect`), interactive lab completion stamps, inline quiz checks, and 2 independent learner save profiles (`Learner 1: Data Analytics` / `Learner 2: Agentic Builder`) without loud cartoon banners.

---

## 2. Research-Backed 10-Module, 30-Lesson Syllabus
Synthesized from **Anthropic Academy** (*Claude Code in Action*, *Building with the Claude API*, *MCP*, *AI Fluency*), **DeepLearning.AI** (*Andrew Ng's Agentic AI*), **Coursera / DataCamp** (*Generative AI for Data Analysts*), and **Educative.io** (*Context Engineering & Agentic System Design*).

Each Module is divided into **3 focused lessons** (~6–8 min each):
- **Lesson X.1**: First-Principles Concept, Architecture Diagram & Mental Models
- **Lesson X.2**: Applied Data & Engineering Walkthrough (Tabbed Real-World Code/Configs + Dual Track Notes)
- **Lesson X.3**: Hands-On Interactive Playground + Formative Knowledge Check + 10-Min Try-It Checklist

### Module Breakdown
1. **Module 1: LLM Mechanics, Token Economics & Prompt Caching**
   - *1.1:* Tokens, Attention, Sampling vs. Extended Thinking & The Tool-Use Turn
   - *1.2:* Token Economics, Model Routing (Haiku/Sonnet/Opus), KV-Cache **Prompt Caching** (90% cost cut via static-first prefix ordering) & Anthropic's **4D Fluency Framework**
   - *1.3:* **Interactive Playground:** Token Slicer, Prefix Cache-Hit Calculator & Tool-Grounding Simulator
2. **Module 2: Context Engineering, Memory & Unstructured Data Extraction**
   - *2.1:* Context Rot, XML Structural Boundaries, Claude Projects/Artifacts & Agent Memory Types (*Working, Episodic, Semantic, Procedural*)
   - *2.2:* **Unstructured-to-Structured Analytics Pipelines**: Turning messy PDFs, invoices, and churn support tickets into validated SQL rows via JSON Schema / Pydantic
   - *2.3:* **Interactive Playground:** Unstructured Support Ticket & PDF-to-SQL Schema Extractor
3. **Module 3: RAG, Hybrid Search & Anthropic's Contextual Retrieval**
   - *3.1:* The Retrieval Decision Matrix (*Long Context vs. RAG vs. Text-to-SQL*), Embeddings vs. **BM25** Keyword Search
   - *3.2:* **Contextual Retrieval** (fixing orphaned document chunks + Hybrid Search + Reranking for 67% fewer failures) & **Agentic RAG** self-correcting search loops
   - *3.3:* **Interactive Playground:** Vector vs. BM25 vs. Contextual Hybrid Retrieval Debugger
4. **Module 4: Verified SQL, Query Optimization & Spreadsheet/BI Grain**
   - *4.1:* The 6-Step Verified Analytics Loop & Silent SQL Killers (Join Fan-Out, Sparse Calendar Spines, Simpson's Paradox)
   - *4.2:* **Query Optimization (`EXPLAIN ANALYZE`, SARGability, Partition Pruning)** + Non-CLI **Excel (`XLOOKUP` vs `SUMIFS`, `SUBTOTAL`) & Tableau (`{ FIXED }` LOD)** Verification
   - *4.3:* **Interactive Playground:** Visual Data Grain X-Ray (Live Broken vs. Reconciled Table Inspector)
5. **Module 5: Python Automation, Synthetic Data & Experimentation Rigor**
   - *5.1:* Defensive Pandas & DuckDB Pipelines (`validate="many_to_one"`, programmatic assertions, rolling anomaly Z-scores)
   - *5.2:* **Privacy-Safe Synthetic Data Generation** (testing pipelines without PII) & A/B Testing Pitfalls AI Misses (**Sample Ratio Mismatch / SRM**, peeking, whale skew, guardrails)
   - *5.3:* **Interactive Playground:** A/B Experiment SRM & Statistical Validity Auditor
6. **Module 6: Claude Code — Session Steering, `/rewind` & 3-Tier Skills**
   - *6.1:* VS Code, Desktop & CLI Setup, Permission Modes (`Shift+Tab` / `/plan`), **Checkpoints & `/rewind` (`Esc+Esc`)**, and Directed `/compact`
   - *6.2:* 4-Tier `CLAUDE.md` (`CLAUDE.local.md` + lazy subfolders) & **3-Tier Progressive Disclosure Skills (`SKILL.md` + zero-RAM CLI scripts)**
   - *6.3:* **Interactive Playground:** 200k Context Budget & Session Steering Simulator
7. **Module 7: Mechanical Hooks, Subagents, Plugins & Deep MCP**
   - *7.1:* Fail-Closed Lifecycle Hooks (`.claude/settings.json`): `PreToolUse` (`Edit|Write|Bash`), `PostToolUse` linters, and `Stop` Gate `pytest` (`exit 2` + `stderr` + `stop_hook_active`)
   - *7.2:* **MCP's 3 Primitives (`Tools`, `Resources`, `Prompts`)**, MCP Inspector, `.mcp.json`, Isolated Subagents & Shareable **Claude Plugins**
   - *7.3:* **Interactive Playground:** Hook Firewall & MCP Primitive Architecture Lab
8. **Module 8: Agentic Design Patterns & Spec-Driven Loop Development**
   - *8.1:* **Andrew Ng's Degrees of Autonomy**, Complexity Escalation Ladder & Anthropic's 5 Patterns (*Chaining, Routing, Parallelization, Orchestrator-Workers, Reflection / Evaluator-Optimizer*)
   - *8.2:* **Loop Engineering in Production**: `SPEC.md` -> Git Worktree Isolation (`claude -w`) -> Deterministic Harness -> Fresh-Context Critics -> Bounded Headless CI (`claude -p --max-turns --max-budget-usd` & GitHub Actions)
   - *8.3:* **Interactive Playground:** Multi-Iteration Spec-to-Critic Loop Execution Simulator
9. **Module 9: Evals, Trace Error Analysis, Semantic Layers & Security**
   - *9.1:* **Trace-Driven Error Analysis** (finding highest-ROI pipeline bottlenecks), Component vs. End-to-End Evals, Result-Dataframe SQL Grading & **LLM-as-a-Judge**
   - *9.2:* **Semantic Layers (`metrics.yml` / dbt)**, Least-Privilege Sanitized Views & Defending Against **Indirect Prompt Injection**
   - *9.3:* **Interactive Playground:** Agent Execution Trace Analyzer & 5-Case Red-Team Eval Suite
10. **Module 10: Capstones & 2026 Interview Simulator**
    - *10.1:* Two Portfolio Capstones (**Track A: Non-CLI Unstructured + SQL + Excel/Tableau**; **Track B: DuckDB + `.claude` Loop + Eval Harness**)
    - *10.2:* 2026 Interview Strategy (*Speed -> Skepticism -> System*, Executive Slack Triage, Live SQL/Experimentation Screens)
    - *10.3:* **Interactive Playground:** Custom Portfolio Scaffolder + Direct Launch into the 16-Question Interview Simulator
