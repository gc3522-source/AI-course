/* Lesson videos (media curator). One optional, short YouTube clip per lesson, shown as a click-to-play facade.
 * Every id below was checked on 2026-12-14 with
 *   https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json
 * and title/channel are copied verbatim from that response. All are embeddable (playableInEmbed: true).
 * start = seconds; only set when the chapter timestamp is listed in the video's own description.
 * minutes = how long the learner should watch from start. "why" only claims what the title/description support.
 * Lessons without an entry had no clip that fits well (mostly the X.3 labs, plus 2.2).
 */

const LESSON_VIDEOS = {
  // 1.1 | verified 2026-12-14 via oEmbed | 3Blue1Brown animated LLM primer (pretraining, transformers); supports the 'raw text to token vectors' section.
  "1.1": { id: "LPZh9BOjkQs", title: "Large Language Models explained briefly", channel: "3Blue1Brown",
    start: 0, minutes: 8, why: "Animated, beginner-friendly intro: what a large language model is, how pretraining works, and the transformer idea inside it." },
  // 1.2 | verified 2026-12-14 via oEmbed | IBM explainer of prompt caching via stored key-value pairs, the KV-cache mechanism this lesson prices out.
  "1.2": { id: "u57EnkQaUTY", title: "What is Prompt Caching? Optimize LLM Latency with AI Transformers", channel: "IBM Technology",
    start: 0, minutes: 9, why: "IBM whiteboard on prompt caching: the model stores key-value pairs from a prompt so repeat requests run faster and cost less." },
  // 2.1 | verified 2026-12-14 via oEmbed | Description names working, semantic, procedural and episodic memory, the exact four types taught here.
  "2.1": { id: "BacJ6sEhqMo", title: "The Four Types of Memory Every AI Agent Needs", channel: "IBM Technology",
    start: 0, minutes: 11, why: "Martin Keen walks through the same four agent memory types this lesson uses: working, semantic, procedural and episodic." },
  // 3.1 | verified 2026-12-14 via oEmbed | IBM comparison of RAG vs long context with embeddings and vector search, matching the retrieval decision matrix.
  "3.1": { id: "UabBYexBD4k", title: "Is RAG Still Needed? Choosing the Best Approach for LLMs", channel: "IBM Technology",
    start: 0, minutes: 11, why: "RAG versus giant context windows: where embeddings, vector databases and semantic search fit, and how to choose between them." },
  // 3.2 | verified 2026-12-14 via oEmbed | Explains Anthropic's Contextual Retrieval (contextual embeddings + BM25 + re-ranking); chapter 1:44 verified in description, code starts 12:48.
  "3.2": { id: "tmiBae2goJM", title: "The Best RAG Technique Yet? Anthropic’s Contextual Retrieval Explained!", channel: "Prompt Engineering",
    start: 104, minutes: 11, why: "Start at 1:44: the problems with standard RAG chunks, then Anthropic's fix: contextual embeddings, BM25 keyword search and re-ranking." },
  // 4.1 | verified 2026-12-14 via oEmbed | minutephysics animation of Simpson's paradox, one of the three silent SQL traps in this lesson.
  "4.1": { id: "ebEkn-BiW5k", title: "Simpson's Paradox", channel: "minutephysics",
    start: 0, minutes: 5, why: "Simpson's paradox animated: the same data tells opposite stories depending on how it is grouped. One of this lesson's silent traps." },
  // 4.2 | verified 2026-12-14 via oEmbed | Hussein Nasser on reading PostgreSQL EXPLAIN query plans, the output this lesson hands to Claude for slow queries.
  "4.2": { id: "P7EUFtjeAmI", title: "Postgres Explain Explained - How Databases Prepare Optimal Query Plans to Execute SQL", channel: "Hussein Nasser",
    start: 0, minutes: 10, why: "Hussein Nasser shows what PostgreSQL EXPLAIN reveals: the plan the database will follow to run your SQL, before you tune it." },
  // 5.1 | verified 2026-12-14 via oEmbed | codebasics demo of pandas merge() join types and the indicator flag, the call this lesson guards with validate=.
  "5.1": { id: "h4hOPGo4UVU", title: "Python Pandas Tutorial 9. Merge Dataframes", channel: "codebasics",
    start: 0, minutes: 8, why: "See pandas merge() work on real DataFrames: inner, left and outer joins on a key column, plus the indicator flag." },
  // 5.2 | verified 2026-12-15 via oEmbed | Emma Ding chapters (in description): 0:56 Sample Ratio Mismatch, 3:48 Debug SRM, 6:03 SUTVA. Matches the 'Check the split first' idea.
  "5.2": { id: "VvcFb4lP2vQ", title: "A/B Testing Mistakes and Solutions: How to Excel in Your Data Science Interview!", channel: "Emma Ding",
    start: 56, end: 363, minutes: 5, why: "Watch 0:56 to 6:03: what a sample ratio mismatch is, why it voids a test, and how to debug its cause." },
  // 5.3 | verified 2026-12-15 via oEmbed | Emma Ding chapter 'Data Peeking' (1:48 to 3:40, listed in description) matches the 'Peeking fakes wins' idea.
  "5.3": { id: "dLwH1kp03kE", title: "A/B Testing Mistakes to Avoid in Your Data Science Interview: Tips and Tricks!", channel: "Emma Ding",
    start: 108, end: 220, minutes: 2, why: "Watch the 'Data Peeking' chapter (1:48 to 3:40): why stopping a test the moment p dips below 0.05 fakes wins." },
  // 6.1 | verified 2026-12-14 via oEmbed | Official Claude Code 101 clip covering the agentic loop, context window, tools and permission modes.
  "6.1": { id: "6bs5b4FltCU", title: "How Claude Code Works", channel: "Claude",
    start: 0, minutes: 3, why: "Official 3-minute tour of Claude Code: the loop of gather context, act, verify, plus the context window, tools and permission modes." },
  // 6.2 | verified 2026-12-14 via oEmbed | Anthropic explainer with chapters on how Skills work and Skills vs CLAUDE.md, MCP servers and subagents.
  "6.2": { id: "fOxC44g8vig", title: "Claude Agent Skills Explained", channel: "Anthropic",
    start: 0, minutes: 3, why: "Anthropic shows how Agent Skills package expertise Claude invokes automatically when relevant, and how they differ from CLAUDE.md, MCP and subagents." },
  // 6.3 | verified 2026-12-14 via oEmbed | Official clip on /compact vs /clear and keeping the context window lean, the budget this lab simulates.
  "6.3": { id: "eW3oTyfeWZ0", title: "Context Management in Claude Code", channel: "Claude",
    start: 0, minutes: 4, why: "Official tips for keeping the context window lean, including when to use /compact versus /clear in a long Claude Code session." },
  // 7.1 | verified 2026-12-14 via oEmbed | Official Claude Code 101 clip on hooks as deterministic lifecycle controls, this lesson's core idea.
  "7.1": { id: "IkaPHiMDazM", title: "Hooks in Claude Code", channel: "Claude",
    start: 0, minutes: 3, why: "Official demo of hooks as deterministic controls at lifecycle events: auto-format after edits, block dangerous operations, share hooks with your team." },
  // 7.2 | verified 2026-12-14 via oEmbed | Official clip on adding MCP servers, scoping them for a team and managing context cost in Claude Code.
  "7.2": { id: "kkBFmwkDzdo", title: "MCP in Claude Code", channel: "Claude",
    start: 0, minutes: 4, why: "Official walkthrough: add MCP servers to Claude Code, scope them for your whole team, and keep their context cost under control." },
  // 8.1 | verified 2026-12-14 via oEmbed | Talk by Anthropic's Barry Zhang; official transcript page (linked in description) covers workflows vs agents and 'do not build agents for everything'.
  "8.1": { id: "D7_ipDqhtwk", title: "How We Build Effective Agents: Barry Zhang, Anthropic", channel: "AI Engineer",
    start: 0, minutes: 15, why: "Anthropic's Barry Zhang on when an agent is worth it, workflows versus agents, and keeping agent loops as simple as possible." },
  // 8.2 | verified 2026-12-14 via oEmbed | Official workflow clip: research first, define success criteria, subagent reviewers before pushing (spec + fresh-context critic).
  "8.2": { id: "xJQuF02NAK8", title: "The Explore → Plan → Code → Commit workflow in Claude Code", channel: "Claude",
    start: 0, minutes: 3, why: "Official workflow: let Claude explore first, plan with clear success criteria, then code and use subagent reviewers before you push." },
  // 8.3 | verified 2026-12-14 via oEmbed | Official clip on verification loops (codify checks so Claude verifies its own work), the loop this lab steers.
  "8.3": { id: "mQZB0l-rhxE", title: "Building verification loops in Claude Code", channel: "Claude",
    start: 0, minutes: 3, why: "Official clip on giving Claude Code more ways to verify its own work, so each loop gets further with fewer back-and-forth rounds." },
  // 9.1 | verified 2026-12-14 via oEmbed | Hamel Husain eval primer; description chapters verified: 1:53 Traces, 2:57 Error analysis, 6:55 Automated evals, 10:18 Eval traps.
  "9.1": { id: "3rlYBCDK0K4", title: "AI Eval Concepts Explained in 15 Minutes", channel: "Hamel Husain",
    start: 113, minutes: 13, why: "Start at 1:53: Hamel Husain on reading traces, error analysis, sampling traces, automated evals, and common eval traps to avoid." },
  // 9.2 | verified 2026-12-14 via oEmbed | Box CTO explainer of Simon Willison's lethal trifecta, the exact framing of this lesson's prompt-injection section.
  "9.2": { id: "7smr-cyosbs", title: "The lethal trifecta: the AI agent security risk you need to know", channel: "Box",
    start: 0, minutes: 2, why: "Box CTO Ben Kus explains the lethal trifecta: sensitive data, untrusted input and outside communication together. The ending covers Box's own controls." },
  // 10.1 | verified 2026-12-14 via oEmbed | Former data hiring manager on portfolio do's and don'ts; chapter 1:41 verified in description.
  "10.1": { id: "csRK636TALQ", title: "Hiring Manager Explains: Data Portfolio Do’s and Don’ts", channel: "Christine Jiang",
    start: 101, minutes: 10, why: "Start at 1:41: a former data hiring manager's portfolio do's and don'ts, a standout project example, and how to put it on your resume." },
  // 10.2 | verified 2026-12-14 via oEmbed | Emma Ding's 'Diagnose a problem' chapter (4:17 to 8:01, verified in description) fits the metric-drop triage.
  "10.2": { id: "nPJKFWMiIC8", title: "Crack Metric/Business Case/Product Sense Problems for Data Scientists | Data Science Interviews", channel: "Emma Ding",
    start: 257, end: 481, minutes: 4, why: "Watch the 'Diagnose a problem' chapter (4:17 to 8:01): a framework for metric-drop questions like this lesson's revenue panic." }
};
