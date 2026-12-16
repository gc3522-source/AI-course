# Applied Agentic AI & Data Analytics with Claude

An interactive, visual-first learning platform ("Claude AI Studio") (Educative / Coursera style) built with a soothing Linen, Eucalyptus Sage, and Terracotta palette—combining first-principles LLM mechanics, Claude & Claude Code workflows, Loop Development, and 2026 Data Analytics interview preparation.

## What's Inside
- **10 Modules · 30 Structured Lessons** synthesized from Anthropic Academy, DeepLearning.AI (*Agentic AI*), Coursera / DataCamp (*GenAI for Data Analysts*), and Educative (*Context Engineering*)
- **10 Active Diagnostic Workbenches** (Token & Prompt Caching Economics, Unstructured Ticket/PDF-to-SQL Extraction, 3-Scenario Retrieval Router, Visual Data Grain X-Ray, A/B SRM Auditor, 200k Context Steering, Exit-2 Hook Debugger & MCP Classifier, Active Loop Engineering, Trace Pareto & Red-Team Suite, and Portfolio Capstone Scaffolder)
- **20 Realistic 2026 Interview Scenarios** with strategy warm-ups, evaluation rubrics, rejection pitfalls, spoken templates, and portable SQL/Python code
- **7 Drop-In Starter Repository Templates** (`CLAUDE.md`, 3-Tier `SKILL.md`, fail-closed `.claude/settings.json`, `test_verify_metrics.py`, Pydantic extractor, `data-critic.md`, and `metrics_semantic_layer.yml`) + **34-Term Searchable Glossary**
- **Two Independent Local Co-Op Profiles** (`Analyst` & `Builder`)
- **Visual-first lessons (all 30)**: every lesson opens with a goal, a jargon buster, one big-picture diagram, numbered idea cards (picture + worked example) and a hands-on "Try it"; the original prose is folded under "Read the details". Data lives in `src/data/visual_lessons/`, the renderer in `src/visual_kit.js`, the binding schema (plus "Kit notes") in `docs/VISUAL_CONTRACT.md`. Every visual kind (flow, compare, table, transform, cards, layers, bars, code, io, sim, scenarios, classify, text, svg) has a live sample at `#view=kit`. A lesson without a `VISUAL_LESSONS` entry falls back to the classic prose page.
- **Short lesson videos** (`src/data/lesson_videos.js`): a thumbnail first; the YouTube player loads only when you press play. When the page is opened from disk (`file://`), the video opens on youtube.com in a new tab, because YouTube embeds need an http(s) page.

## Local Development & Verification
```bash
node build.mjs    # Compiles src/* into standalone zero-dependency index.html (+ public/index.html for Vercel)
node verify.mjs   # Runs the deterministic DOM, syntax, contrast & content checks
node tools/validate-visuals.mjs [--lessons 1.1,7.2]   # Lints visual lesson data + videos against docs/VISUAL_CONTRACT.md
node tools/shoot.mjs --lessons 1.1 --widths 1440,390 --themes light,dark --out /tmp/shots   # headless-Chrome screenshots
node tools/shoot.mjs --lessons all --views overview,kit --max-slices 1 --out /tmp/shots    # quick console-error / overflow sweep
```

`tools/shoot.mjs` writes one PNG per screen-height slice plus `report.json` (console errors, exceptions and horizontal
overflow per page); read the header of the script for all options (`--eval`, `--slice`, `--no-build`).

Deep links: `index.html#lesson=4.1&theme=dark`, `#view=overview`, `#view=interview`, `#view=reference`, `#view=kit`
(gallery of every visual kind).
The address bar follows you: opening a lesson or view rewrites the hash to `#lesson=<id>` or `#view=<name>`, so
refresh, bookmarks and the browser Back button work. A `theme=` in a link is applied once and then dropped, so it
never overrides the theme you pick later. Knowledge-check options are shuffled per lesson (the same order on every
visit), so the right answer is not always option A.

Open `index.html` directly in any browser, or deploy the root directory directly to Vercel / GitHub Pages.
