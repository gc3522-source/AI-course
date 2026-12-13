/* 10 Active Diagnostic Educative-Style Workbenches — Trade-Offs, Live Inputs & Zero Passive Click-All */

function sliceTokensSim(text) {
  if (!text) return [];
  return (text.match(/[A-Za-z]{1,5}|[0-9]{1,3}|[^\sA-Za-z0-9]|\s+/g) || []).filter(t => t.trim().length > 0);
}

function classifyCustomTicket(rawText, closedEnum, allowNull) {
  const low = String(rawText || "").toLowerCase();
  let reason = "unspecified";
  if (/price|cost|expensive|tier|budget/.test(low)) reason = closedEnum ? "pricing" : "Customer complained about pricing tiers";
  else if (/bug|timeout|crash|error|slow|\([0-9,]+\)/.test(low)) reason = closedEnum ? "reliability_bug" : "Technical timeout or credit adjustment";
  else if (/switch|moving to|competitor|hexora|looker|snowflake/.test(low)) reason = closedEnum ? "competitor_switch" : "Moving to rival vendor";
  else if (/sso|scim|api|feature|missing/.test(low)) reason = closedEnum ? "missing_feature" : "Needs enterprise feature";
  else reason = allowNull && closedEnum ? "unspecified" : "missing_feature (forced bad label!)";

  const compMatch = String(rawText || "").match(/\b(Hexora|Looker|Tableau|PowerBI|Datadog)\b/i);
  const comp = compMatch ? compMatch[1] : (allowNull ? "NULL" : "\"CompetitorX\" (hallucinated!)");
  const cleanQuote = String(rawText || "").replace(/[¹²³]/g, "").trim().slice(0, 68);
  return { reason, comp, quote: reason === "unspecified" ? "NULL (non-product event)" : `"${cleanQuote}"` };
}

function renderWorkbench(labId, state, registerCopyFn) {
  const regCopy = registerCopyFn || (() => 0);
  const fmt = typeof fmtInline === "function" ? fmtInline : escHtml;
  const ws = (state.wbState = state.wbState || {});
  const done = !!state.completedLabs[labId];
  const statusTag = done
    ? `<span class="tag-subtle sage">${ICONS.checkCircle} Completed (+60 XP)</span>`
    : `<span class="tag-subtle ochre">Diagnostic Lab · +60 XP</span>`;

  /* 1. Module 1 Workbench: Token Density, KV Prefix Cache Calculator & Grounding */
  if (labId === "wb-tokens-cache") {
    const samples = [
      { label: "Natural SQL Request", text: "Compute Q3 net revenue retention by enterprise region excluding test accounts." },
      { label: "Raw CSV Paste (High Fragmentation)", text: "ord_9041,usr_4412,2026-08-14,149900,0,EMEA,false\nord_9042,usr_1189,2026-08-15,49950,49950,AMER,false" }
    ];
    const s = (ws.m1 = ws.m1 || { text: samples[0].text, cachePrefix: false, tier: "sonnet", grounded: false, executed: false });
    const toks = sliceTokensSim(s.text);
    const words = s.text.trim() ? s.text.trim().split(/\s+/).length : 0;
    const density = words ? (toks.length / words).toFixed(2) : "0.00";

    const basePerM = s.tier === "haiku" ? 0.80 : s.tier === "sonnet" ? 3.00 : 15.00;
    const rawBatchCost = (1000 * 20000 / 1_000_000) * basePerM;
    const cachedBatchCost = rawBatchCost * (s.cachePrefix ? 0.11 : 1.0);

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.sliders} Token Economics, Prompt Cache &amp; Grounding Workbench</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <div class="wb-btn-row">
            <div class="segmented-control" role="group" aria-label="Token input preset">
              ${samples.map((sp, i) => `<button type="button" class="seg-btn wb1-sample ${s.text === sp.text ? "active" : ""}" data-focus-key="wb1-s-${i}" data-i="${i}">${escHtml(sp.label)}</button>`).join("")}
            </div>
          </div>
          <textarea id="wb1Input" rows="2" aria-label="Sample input text" style="width:100%;padding:9px 12px;border:1px solid var(--border-strong);border-radius:6px;background:var(--bg-canvas);color:var(--ink-heading);font-family:'JetBrains Mono',monospace;font-size:0.82rem">${escHtml(s.text)}</textarea>
          <div style="font-size:0.79rem;color:var(--ink-muted);margin-top:4px">Words: <strong>${words}</strong> · Sub-word Token Chunks: <strong>${toks.length}</strong> (<strong>${density}x</strong> tokens/word)</div>
          <div class="tok-box">
            ${toks.slice(0, 60).map((t, i) => `<span class="t-chip t-${i % 4}">${escHtml(t)}</span>`).join("")}
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border)">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
              <span style="font-size:0.84rem;font-weight:600;color:var(--ink-heading)">1,000-Query Batch Over 20k-Token Schema:</span>
              <div class="segmented-control" role="group" aria-label="Model tier">
                <button type="button" class="seg-btn wb1-tier ${s.tier === "haiku" ? "active" : ""}" data-focus-key="wb1-t-h" data-tier="haiku">Haiku</button>
                <button type="button" class="seg-btn wb1-tier ${s.tier === "sonnet" ? "active" : ""}" data-focus-key="wb1-t-s" data-tier="sonnet">Sonnet</button>
                <button type="button" class="seg-btn wb1-tier ${s.tier === "opus" ? "active" : ""}" data-focus-key="wb1-t-o" data-tier="opus">Opus</button>
              </div>
            </div>
            <div class="wb-btn-row">
              <button type="button" class="btn-outline ${s.cachePrefix ? "active" : ""}" id="wb1CacheBtn" data-focus-key="wb1-cache" aria-pressed="${s.cachePrefix}">Static-First Prefix Caching</button>
              <button type="button" class="btn-outline ${s.grounded ? "active" : ""}" id="wb1GroundBtn" data-focus-key="wb1-ground" aria-pressed="${s.grounded}">Deterministic SQL Tool</button>
              <button type="button" class="btn-sage" id="wb1RunBtn" data-focus-key="wb1-run">${ICONS.play} Run Simulation</button>
            </div>
            <div class="data-table-wrap">
              <table class="clean-table">
                <thead><tr><th>Uncached Schema Cost</th><th>Current Prefix Cost</th><th>Computation Mode</th></tr></thead>
                <tbody>
                  <tr class="${s.cachePrefix && s.grounded ? "row-valid" : ""}">
                    <td>$${rawBatchCost.toFixed(2)}</td>
                    <td><strong>$${cachedBatchCost.toFixed(2)}</strong> ${s.cachePrefix ? "(~89% KV Cache Hit)" : "(0% Hit — Timestamp at Line 1)"}</td>
                    <td>${s.grounded ? "Exact DuckDB/SQL execution" : "Unverified token sampling"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            ${s.executed ? `<div class="callout ${s.cachePrefix && s.grounded ? "" : "warning"}" style="margin-bottom:0">
              <div class="callout-label">${s.cachePrefix && s.grounded ? "Optimal Configuration Verified" : "Action Needed"}</div>
              <p>${fmt(s.cachePrefix && s.grounded
                ? "Static prefix caching cut input cost by ~89%, and SQL tool execution returned exact reconciled metrics (`EMEA Q3 NRR = 104.2%`) instead of guessed digits."
                : "Enable both Static-First Prefix Caching and Deterministic SQL Tool above, then click Run Simulation.")}</p>
            </div>` : ""}
          </div>
        </div>
      </div>`;
  }

  /* 2. Module 2 Workbench: Unstructured Ticket & PDF Line Extractor + Live Joined SQL ARR Rollup */
  if (labId === "wb-unstructured-extract") {
    const s = (ws.m2 = ws.m2 || {
      closedEnum: false,
      allowNull: false,
      requireQuote: false,
      forceGuessTrap: false,
      customRow: "Parent company acquired our UK subsidiary; consolidating all contracts."
    });
    const effectiveAllowNull = s.allowNull && !s.forceGuessTrap;
    const cleanValid = s.closedEnum && s.allowNull && s.requireQuote && !s.forceGuessTrap;

    const customParsed = classifyCustomTicket(s.customRow, s.closedEnum, effectiveAllowNull);
    const rows = [
      {
        id: "TCK-401",
        arrNum: 48000,
        raw: "Switching to Hexora next month—their SSO SCIM provisioning is included in base tier.",
        reason: s.closedEnum ? "competitor_switch" : "Leaving over SSO SCIM",
        comp: "Hexora",
        quote: s.requireQuote ? "\"Switching to Hexora next month—their SSO SCIM provisioning is included\"" : "(omitted)"
      },
      {
        id: "PDF-402",
        arrNum: 18500,
        raw: "Dashboard CSV export timed out 4 times; SLA credit (1,420)¹ applied.",
        reason: s.closedEnum ? "reliability_bug" : "Timeout + credit 14201",
        comp: effectiveAllowNull ? "NULL" : "\"Tableau\" (forced guess!)",
        quote: s.requireQuote ? "\"CSV export timed out 4 times; SLA credit -$1,420.00 (footnote 1 stripped)\"" : "(omitted)"
      },
      {
        id: "TCK-403",
        arrNum: 32000,
        raw: s.customRow,
        reason: customParsed.reason,
        comp: customParsed.comp,
        quote: s.requireQuote ? customParsed.quote : "(omitted)"
      }
    ];

    // Compute live SQL GROUP BY primary_reason rollup!
    const rollup = {};
    rows.forEach(r => {
      rollup[r.reason] = (rollup[r.reason] || 0) + r.arrNum;
    });

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.database} Unstructured Ticket &amp; PDF-to-SQL Extractor</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <p style="font-size:0.86rem;margin-bottom:10px">Configure the Pydantic extraction schema below (watch out for anti-pattern switches that force hallucinated labels!) and test live text in Row 3:</p>
          <div class="wb-btn-row">
            <button type="button" class="btn-outline wb2-tog ${s.closedEnum ? "active" : ""}" data-focus-key="wb2-enum" data-k="closedEnum" aria-pressed="${s.closedEnum}">Closed Reason Enum</button>
            <button type="button" class="btn-outline wb2-tog ${s.allowNull ? "active" : ""}" data-focus-key="wb2-null" data-k="allowNull" aria-pressed="${s.allowNull}">Nullable / 'unspecified' Escape</button>
            <button type="button" class="btn-outline wb2-tog ${s.requireQuote ? "active" : ""}" data-focus-key="wb2-quote" data-k="requireQuote" aria-pressed="${s.requireQuote}">Verbatim Quote &amp; Accounting Sign Normalizer</button>
            <button type="button" class="btn-outline wb2-tog ${s.forceGuessTrap ? "is-wrong" : ""}" data-focus-key="wb2-trap" data-k="forceGuessTrap" aria-pressed="${s.forceGuessTrap}">Force Best-Guess Competitor (Disallow NULL)</button>
          </div>

          <label style="display:block;font-size:0.78rem;font-weight:600;color:var(--ink-muted);margin-bottom:4px" for="wb2Custom">Live Test Input (Row TCK-403 · $32,000 ARR — edit freely to test extraction):</label>
          <input id="wb2Custom" type="text" value="${escAttr(s.customRow)}" style="width:100%;padding:7px 10px;border:1px solid var(--border-strong);border-radius:6px;background:var(--bg-canvas);color:var(--ink-heading);font-size:0.83rem;margin-bottom:10px">

          <div class="data-table-wrap">
            <table class="clean-table">
              <thead><tr><th>ID (ARR)</th><th>Extracted primary_reason</th><th>competitor_named</th><th>Normalized Audit Evidence</th></tr></thead>
              <tbody>
                ${rows.map((r, idx) => `<tr class="${cleanValid ? "row-valid" : (s.forceGuessTrap || (idx > 0 && !s.allowNull)) ? "row-error" : ""}">
                  <td><code>${r.id}</code> ($${r.arrNum.toLocaleString()})</td>
                  <td><code>${escHtml(r.reason)}</code></td>
                  <td><code>${escHtml(r.comp)}</code></td>
                  <td style="font-size:0.79rem">${escHtml(r.quote)}</td>
                </tr>`).join("")}
              </tbody>
            </table>
          </div>

          <div style="font-size:0.8rem;font-weight:700;color:var(--ink-heading);margin-top:12px">Live Joined SQL Rollup (<code>SELECT primary_reason, SUM(arr_usd) AS lost_arr_usd GROUP BY 1</code>):</div>
          <div class="data-table-wrap" style="margin-bottom:0">
            <table class="clean-table">
              <thead><tr><th>primary_reason</th><th>Joined Lost ARR (USD)</th><th>Audit Status</th></tr></thead>
              <tbody>
                ${Object.entries(rollup).map(([rsn, amt]) => `<tr class="${cleanValid ? "row-valid" : ""}">
                  <td><code>${escHtml(rsn)}</code></td>
                  <td><strong>$${amt.toLocaleString()}</strong></td>
                  <td>${cleanValid ? "Verified & quote-backed" : s.forceGuessTrap ? "Corrupted by forced competitor guess!" : "Enable valid schema guards & keep Force-Guess OFF"}</td>
                </tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>`;
  }

  /* 3. Module 3 Workbench: 3-Scenario Retrieval & Latency Architecture Router */
  if (labId === "wb-contextual-rag") {
    const scenarios = [
      {
        tab: "1. 22-Page KPI Handbook",
        query: "\"Summarize refund & trial exclusion rules across our 22-page Finance KPI Handbook.\"",
        best: "longctx",
        explain: {
          longctx: "Optimal: 22 pages (~11k tokens) fits cleanly in Prompt-Cached Long Context with zero chunk-splitting loss and zero vector DB overhead.",
          sql: "Wrong tool: The KPI handbook is unstructured prose policy, not a relational metrics table.",
          naive_vec: "Over-engineered & risky: Slicing a compact 22-page policy doc into chunks separates exceptions from definitions unnecessarily.",
          ctx_hybrid: "Overkill latency/infra: Contextual Hybrid RAG shines on 10,000+ docs, not a single 22-page handbook that fits in cached RAM."
        }
      },
      {
        tab: "2. 1.8M-Row Q3 Revenue Sum",
        query: "\"Compute exact Q3 net settlement USD by currency across 1.8 million transaction rows.\"",
        best: "sql",
        explain: {
          sql: "Optimal: Quantitative aggregations over 1.8M structured rows require deterministic SQL / Semantic Layer execution.",
          longctx: "Impossible: 1.8M rows (~90M tokens) exceeds context limits and LLMs must never sum millions of rows via token prediction.",
          naive_vec: "Catastrophic failure: Top-10 vector chunks retrieve 10 sample rows and hallucinate a meaningless total.",
          ctx_hybrid: "Wrong paradigm: Even the best hybrid document retriever cannot aggregate 1.8 million numerical database rows."
        }
      },
      {
        tab: "3. 40k Incident Docs (ERR-884)",
        query: "\"Across 40,000 engineering post-mortems, why did NovaPay Q3 2026 error ERR-884 spike?\"",
        best: "ctx_hybrid",
        explain: {
          ctx_hybrid: "Optimal (98% Recall@5): Contextual headers disambiguate `NovaPay Q3 2026` from Q1, BM25 locks onto exact code `ERR-884`, and Reranking surfaces the post-mortem to #1.",
          longctx: "Exceeds budget: 40,000 post-mortems (~60M tokens) cannot fit inside a single context window.",
          sql: "Insufficient: Root-cause narrative lives in unstructured post-mortem prose, not numeric columns.",
          naive_vec: "Fails (34% Recall): Dense embeddings blur exact error ID `ERR-884`, and orphaned chunks confuse Q1 2025 incidents with Q3 2026."
        }
      }
    ];
    const archOpts = [
      ["longctx", "Prompt-Cached Long Context"],
      ["sql", "Governed SQL / Semantic Layer"],
      ["naive_vec", "Naive Chunk Vector RAG"],
      ["ctx_hybrid", "Contextual Hybrid (Vector + BM25 + Rerank)"]
    ];
    const s = (ws.m3 = ws.m3 || { cur: 0, picks: {} });
    const sc = scenarios[s.cur];
    const pk = s.picks[s.cur];
    const solvedCnt = scenarios.filter((x, i) => s.picks[i] === x.best).length;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.search} Retrieval Architecture Router (${solvedCnt}/3 Matched)</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <div class="wb-btn-row">
            <div class="segmented-control" role="group" aria-label="Retrieval scenario">
              ${scenarios.map((x, i) => `<button type="button" class="seg-btn wb3-tab ${s.cur === i ? "active" : ""}" data-focus-key="wb3-t-${i}" data-i="${i}">${s.picks[i] === x.best ? ICONS.check + " " : ""}${escHtml(x.tab)}</button>`).join("")}
            </div>
          </div>
          <div style="font-size:0.88rem;margin-bottom:12px"><strong>Workload:</strong> <code>${escHtml(sc.query)}</code></div>
          <div>
            ${archOpts.map(([key, label]) => {
              const cls = pk === key ? (key === sc.best ? "radio-opt is-correct" : "radio-opt is-wrong") : "radio-opt";
              return `<button type="button" class="${cls} wb3-pick" data-focus-key="wb3-p-${s.cur}-${key}" data-k="${key}"><span class="radio-dot"></span><span>${escHtml(label)}</span></button>`;
            }).join("")}
          </div>
          ${pk ? `<div class="checkpoint-feedback ${pk === sc.best ? "" : "wrong"}">${fmt(sc.explain[pk])}</div>` : ""}
        </div>
      </div>`;
  }

  /* 4. Module 4 Workbench: Visual Data Grain X-Ray */
  if (labId === "wb-sql-xray") {
    const cases = [
      {
        tab: "1. Join Fan-Out",
        badHead: "Naive INNER JOIN (Reported = $300)",
        badRows: [
          ["ORD-101", "WELCOME10", "$100.00 (x1)", true],
          ["ORD-101", "VIPSHIP", "$100.00 (x2 dup!)", true],
          ["ORD-101", "Q3BONUS", "$100.00 (x3 dup!)", true],
          ["ORD-102 ($50)", "(0 promos)", "DROPPED BY INNER JOIN", true]
        ],
        goodHead: "Pre-Aggregated CTE + LEFT JOIN ($150)",
        goodRows: [
          ["ORD-101", "3 promos", "$100.00"],
          ["ORD-102", "0 promos", "$50.00 (preserved)"]
        ],
        q: "What caused the naive query to report $300 instead of the true $150 baseline?",
        opts: [
          "1-to-many join fan-out tripled `ORD-101` across its 3 promos while `INNER JOIN` dropped 0-promo `ORD-102`.",
          "Decimal currency rounding error."
        ],
        ans: 0
      },
      {
        tab: "2. Sparse Month Gap",
        badHead: "Direct GROUP BY Events (Feb Missing!)",
        badRows: [
          ["2026-01", "420 MAU", "prev_mau: NULL", false],
          ["2026-02", "(0 events)", "ROW MISSING FROM OUTPUT", true],
          ["2026-03", "210 MAU", "prev_mau: 420 (Pulled Jan!)", true]
        ],
        goodHead: "Calendar Spine + LEFT JOIN + COALESCE",
        goodRows: [
          ["2026-01", "420 MAU", "prev_mau: NULL"],
          ["2026-02", "0 MAU", "prev_mau: 420"],
          ["2026-03", "210 MAU", "prev_mau: 0 (Accurate!)"]
        ],
        q: "How do you prevent `LAG(mau, 1)` from skipping quiet zero-event months?",
        opts: [
          "Anchor to an unbroken calendar spine via `LEFT JOIN` and wrap counts in `COALESCE(mau, 0)` before window functions.",
          "Use `INNER JOIN` on timestamps."
        ],
        ans: 0
      },
      {
        tab: "3. Simpson's Paradox",
        badHead: "Segment Breakdown (Both Channels Dropped!)",
        badRows: [
          ["Desktop", "Wk1: 5.0% (1,000/20k)", "Wk2: 4.9% (980/20k) [-0.1%]", true],
          ["Mobile Ads", "Wk1: 2.0% (800/40k)", "Wk2: 1.9% (19/1k*) [-0.1%]", true]
        ],
        goodHead: "Blended Headline Mirage (Orders Fell 44%!)",
        goodRows: [
          ["Blended Rate", "Wk1: 3.00% (1,800/60k)", "Wk2: 4.76% (999/21k)"],
          ["True Diagnosis", "*Mobile ad campaign paused", "Total orders fell 1,800 -> 999!"]
        ],
        q: "Why did blended conversion jump from 3.00% to 4.76% while both Desktop and Mobile worsened?",
        opts: [
          "Denominator mix shift: pausing low-converting Mobile Ads removed 39,000 lower-rate visits from Week 2's denominator.",
          "Checkout UX improved across all devices."
        ],
        ans: 0
      }
    ];
    const s = (ws.m4 = ws.m4 || { cur: 0, picks: {} });
    const c = cases[s.cur];
    const solved = cases.filter((x, i) => s.picks[i] === x.ans).length;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.layers} Visual Data Grain X-Ray (${solved}/3 Diagnosed)</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <div class="wb-btn-row">
            <div class="segmented-control" role="group" aria-label="Data audit case">
              ${cases.map((cs, i) => `<button type="button" class="seg-btn wb4-tab ${s.cur === i ? "active" : ""}" data-focus-key="wb4-t-${i}" data-i="${i}">${s.picks[i] === cs.ans ? ICONS.check + " " : ""}${escHtml(cs.tab)}</button>`).join("")}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;margin-bottom:12px">
            <div class="data-table-wrap" style="margin:0">
              <table class="clean-table">
                <thead><tr><th colspan="3">${escHtml(c.badHead)}</th></tr></thead>
                <tbody>${c.badRows.map(r => `<tr class="${r[3] ? "row-error" : ""}"><td>${escHtml(r[0])}</td><td>${escHtml(r[1])}</td><td>${escHtml(r[2])}</td></tr>`).join("")}</tbody>
              </table>
            </div>
            <div class="data-table-wrap" style="margin:0">
              <table class="clean-table">
                <thead><tr><th colspan="3">${escHtml(c.goodHead)}</th></tr></thead>
                <tbody>${c.goodRows.map(r => `<tr class="row-valid"><td>${escHtml(r[0])}</td><td>${escHtml(r[1])}</td><td>${escHtml(r[2])}</td></tr>`).join("")}</tbody>
              </table>
            </div>
          </div>
          <div style="font-size:0.88rem;font-weight:600;margin-bottom:8px">${fmt(c.q)}</div>
          ${c.opts.map((o, oi) => {
            const pk = s.picks[s.cur];
            const cls = pk === oi ? (oi === c.ans ? "radio-opt is-correct" : "radio-opt is-wrong") : "radio-opt";
            return `<button type="button" class="${cls} wb4-pick" data-focus-key="wb4-p-${s.cur}-${oi}" data-oi="${oi}"><span class="radio-dot"></span><span>${fmt(o)}</span></button>`;
          }).join("")}
        </div>
      </div>`;
  }

  /* 5. Module 5 Workbench: A/B Experiment SRM & Validity Auditor */
  if (labId === "wb-ab-auditor") {
    const exps = [
      {
        name: "Exp A: Checkout Redesign (Day 4 of 14)",
        stats: "50/50 Planned · Control: 52,300 (4.00%) | Treatment: 47,700 (4.26%, p = 0.021) · Chi-Square SRM p = 1.4e-47",
        opts: ["Block: Severe Sample Ratio Mismatch + Day-4 peeking", "Ship Treatment"],
        ans: 0
      },
      {
        name: "Exp B: Instant One-Click Trial (14 Days)",
        stats: "50/50 Planned · Control: 40,110 | Treatment: 39,980 (SRM p = 0.64) · Signup +9% (p = 0.002), Day-30 Chargebacks +310%!",
        opts: ["Block: Guardrail metric (chargebacks/refunds) severely breached", "Ship Treatment"],
        ans: 0
      },
      {
        name: "Exp C: Guided Onboarding Checklist (14 Days)",
        stats: "50/50 Planned · Control: 61,040 | Treatment: 60,915 (SRM p = 0.72) · Activation +3.4% (p = 0.004), Median Rev +2.8%, Guardrails flat",
        opts: ["Block Experiment", "Approve Launch: Clean SRM, 2 full weekly cycles, guardrails healthy"],
        ans: 1
      }
    ];
    const s = (ws.m5 = ws.m5 || { picks: {} });
    const right = exps.filter((e, i) => s.picks[i] === e.ans).length;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.sliders} A/B Statistical Validity Auditor (${right}/3 Audited)</span>
          ${statusTag}
        </div>
        <div class="workbench-body" style="display:grid;gap:12px">
          ${exps.map((ex, i) => `
            <div style="padding:12px 14px;border:1px solid var(--border);border-radius:6px;background:var(--bg-canvas)">
              <div style="font-weight:600;font-size:0.9rem;color:var(--ink-heading)">${escHtml(ex.name)}</div>
              <div style="font-family:'JetBrains Mono',monospace;font-size:0.78rem;color:var(--ink-muted);margin:4px 0 10px">${escHtml(ex.stats)}</div>
              <div class="wb-btn-row" style="margin:0">
                ${ex.opts.map((o, oi) => {
                  const pk = s.picks[i];
                  let cls = "btn-outline wb5-pick";
                  if (pk === oi) cls += oi === ex.ans ? " active" : " is-wrong";
                  return `<button type="button" class="${cls}" data-focus-key="wb5-${i}-${oi}" data-i="${i}" data-oi="${oi}">${escHtml(o)}</button>`;
                }).join("")}
              </div>
            </div>`).join("")}
        </div>
      </div>`;
  }

  /* 6. Module 6 Workbench: Constrained 200k Context Budget (With Poison Shortcuts!) */
  if (labId === "wb-context-steering") {
    const s = (ws.m6 = ws.m6 || {
      tier3Skills: false,
      trimMcp: false,
      rewindDeadEnd: false,
      directedCompact: false,
      bareCompactTrap: false,
      stripRulesTrap: false
    });
    let usedToks = 94000;
    if (s.tier3Skills) usedToks -= 34000;
    if (s.trimMcp) usedToks -= 24000;
    if (s.rewindDeadEnd) usedToks -= 28000;
    if (s.bareCompactTrap) usedToks -= 4000;
    if (s.stripRulesTrap) usedToks -= 600;
    const pct = Math.max(1, Math.round((usedToks / 200000) * 100));

    let fidelity = "At risk (no disk checkpoint yet)";
    if (s.stripRulesTrap) fidelity = "CORRUPTED ($39,810,000 reported — _cents/100 rule deleted!)";
    else if (s.bareCompactTrap) fidelity = "LOST ($398,100 baseline sum erased by bare /compact!)";
    else if (s.directedCompact) fidelity = "100% Preserved ($398,100.00 verified)";

    const optimal = s.tier3Skills && s.trimMcp && s.rewindDeadEnd && s.directedCompact && !s.bareCompactTrap && !s.stripRulesTrap;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.terminal} 200k Context Budget &amp; Fidelity Trade-Off Lab</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <p style="font-size:0.85rem;margin-bottom:10px">Goal: Bring context load to <strong>&le;5%</strong> while keeping <strong>100% Baseline &amp; Currency Rule Fidelity</strong> (avoid destructive token-cutting shortcuts!):</p>
          <div class="wb-btn-row">
            <button type="button" class="btn-outline wb6-tog ${s.tier3Skills ? "active" : ""}" data-focus-key="wb6-sk" data-k="tier3Skills" aria-pressed="${s.tier3Skills}">Move 15 SOPs + Scripts to 3-Tier Skills (-34k)</button>
            <button type="button" class="btn-outline wb6-tog ${s.trimMcp ? "active" : ""}" data-focus-key="wb6-mcp" data-k="trimMcp" aria-pressed="${s.trimMcp}">Unload 4 Unused MCP Servers (-24k)</button>
            <button type="button" class="btn-outline wb6-tog ${s.rewindDeadEnd ? "active" : ""}" data-focus-key="wb6-rw" data-k="rewindDeadEnd" aria-pressed="${s.rewindDeadEnd}">/rewind Failed Schema Exploration (-28k)</button>
            <button type="button" class="btn-outline wb6-tog ${s.directedCompact ? "active" : ""}" data-focus-key="wb6-dc" data-k="directedCompact" aria-pressed="${s.directedCompact}">Checkpoint + Directed /compact</button>
            <button type="button" class="btn-outline wb6-tog ${s.bareCompactTrap ? "is-wrong" : ""}" data-focus-key="wb6-bct" data-k="bareCompactTrap" aria-pressed="${s.bareCompactTrap}">Run Bare Un-Directed /compact (-4k)</button>
            <button type="button" class="btn-outline wb6-tog ${s.stripRulesTrap ? "is-wrong" : ""}" data-focus-key="wb6-srt" data-k="stripRulesTrap" aria-pressed="${s.stripRulesTrap}">Delete _cents/100 &amp; Test Rules from CLAUDE.md (-600)</button>
          </div>
          <div class="data-table-wrap" style="margin-bottom:0">
            <table class="clean-table">
              <thead><tr><th>Active Context Load</th><th>Window Share</th><th>Metric &amp; Baseline Fidelity</th></tr></thead>
              <tbody>
                <tr class="${optimal ? "row-valid" : "row-error"}">
                  <td><strong>${usedToks.toLocaleString()} / 200,000 tok</strong></td>
                  <td>${pct}% ${pct <= 5 ? "(Target Met)" : "(Too High)"}</td>
                  <td>${escHtml(fidelity)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>`;
  }

  /* 7. Module 7 Workbench: 3-State Exit-Code Debugger + MCP Primitive Classifier */
  if (labId === "wb-hooks-mcp") {
    const s = (ws.m7 = ws.m7 || { preMode: "off", stopMode: "off", testedExit2: false, mcpPicks: {}, trace: [] });
    const mcpItems = [
      { id: "warehouse://schemas/certified_kpis", desc: "Read-only URI returning `metrics_semantic_layer.yml` into context", ans: "Resource" },
      { id: "query_readonly_duckdb(sql)", desc: "Model-invoked function executing bounded analytical `SELECT` queries", ans: "Tool" },
      { id: "/kpi_drop_triage", desc: "Server-provided standardized diagnostic template for analysts", ans: "Prompt" }
    ];
    const mcpSolved = mcpItems.filter((it, idx) => s.mcpPicks[idx] === it.ans).length;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.shield} Exit-Code Hook Debugger &amp; MCP Classifier</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <div style="font-size:0.84rem;font-weight:600;margin-bottom:8px">Part A — Compare <code>exit 1</code> (Buggy Non-Blocking Warning) vs. <code>exit 2 + stderr</code> (Fail-Closed Self-Healing):</div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:10px">
            <div>
              <span style="font-size:0.75rem;color:var(--ink-muted);display:block;margin-bottom:3px">PreToolUse Raw-Data Guard:</span>
              <div class="segmented-control">
                ${[["off", "OFF"], ["exit1", "exit 1 (Bug)"], ["exit2", "exit 2 + stderr"]].map(([m, lbl]) => `<button type="button" class="seg-btn wb7-pre ${s.preMode === m ? "active" : ""}" data-focus-key="wb7-p-${m}" data-m="${m}">${lbl}</button>`).join("")}
              </div>
            </div>
            <div>
              <span style="font-size:0.75rem;color:var(--ink-muted);display:block;margin-bottom:3px">Stop Gate Pytest Harness:</span>
              <div class="segmented-control">
                ${[["off", "OFF"], ["exit1", "exit 1 (Bug)"], ["exit2", "exit 2 + stderr"]].map(([m, lbl]) => `<button type="button" class="seg-btn wb7-stop ${s.stopMode === m ? "active" : ""}" data-focus-key="wb7-s-${m}" data-m="${m}">${lbl}</button>`).join("")}
              </div>
            </div>
          </div>
          <div class="wb-btn-row">
            <button type="button" class="btn-clay" id="wb7FireBtn" data-focus-key="wb7-fire">${ICONS.play} Test Both Raw Overwrite &amp; Failing Pytest Turn</button>
          </div>
          <div class="code-widget" style="margin:0 0 16px">
            <div class="code-tabbar"><span style="padding:7px 10px;font-size:0.75rem;color:var(--code-muted)">Hook Protocol Trace</span></div>
            <pre>${s.trace.length ? s.trace.map(escHtml).join("\n") : "Set both hooks to exit 2 + stderr (try exit 1 first to see why it fails!) and click Test..."}</pre>
          </div>

          <div style="font-size:0.84rem;font-weight:600;margin-bottom:8px">Part B — Classify All 3 MCP Primitives (${mcpSolved}/3 Matched):</div>
          <div class="data-table-wrap" style="margin-bottom:0">
            <table class="clean-table">
              <thead><tr><th>MCP Endpoint</th><th>Behavior</th><th>Primitive Type</th></tr></thead>
              <tbody>
                ${mcpItems.map((it, idx) => {
                  const pk = s.mcpPicks[idx];
                  return `<tr class="${pk ? (pk === it.ans ? "row-valid" : "row-error") : ""}">
                    <td><code>${escHtml(it.id)}</code></td>
                    <td>${fmt(it.desc)}</td>
                    <td>
                      <div class="segmented-control">
                        ${["Resource", "Tool", "Prompt"].map(ch => `<button type="button" class="seg-btn wb7-mcp ${pk === ch ? "active" : ""}" data-focus-key="wb7-m-${idx}-${ch}" data-i="${idx}" data-ch="${ch}">${ch}</button>`).join("")}
                      </div>
                    </td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>`;
  }

  /* 8. Module 8 Workbench: Active 3-Decision Loop Engineering Architect */
  if (labId === "wb-loop-simulator") {
    const decisions = [
      {
        stage: "Decision 1 — Concurrency & Cost Safety",
        prompt: "You are launching two parallel builder runs on `cohort_retention.sql` against a local DuckDB warehouse. Which execution config prevents file/lock collisions and runaway spend?",
        opts: [
          "Run both `claude -p` processes inside the same working directory with no turn limit.",
          "Isolate each run via Git Worktrees (`claude -w`) and bound execution with `--max-turns 8 --max-budget-usd 1.00 --allowedTools ...`."
        ],
        ans: 1,
        unlockLog: "Worktree `cohort-v2` isolated cleanly; Stop-hook pytest caught $52,800 invoice fan-out and Builder self-repaired CTEs in 2 turns ($0.24)."
      },
      {
        stage: "Decision 2 — Eliminating Confirmation Bias",
        prompt: "Deterministic pytest assertions now pass ($0.00 diff), and you want an audit for statistical blind spots like Simpson's Paradox. How should the critique run?",
        opts: [
          "Ask the same builder conversation: 'Review your SQL above and confirm there are no statistical issues.'",
          "Spawn a fresh-context read-only `data-critic` subagent given ONLY `SPEC.md` and the output artifact."
        ],
        ans: 1,
        unlockLog: "Fresh `data-critic` spotted what builder missed: blended 4.1% churn hid a 9.8% SMB churn spike offset by Enterprise seat expansion!"
      },
      {
        stage: "Decision 3 — Ratcheting Permanent Quality",
        prompt: "After adding `plan_tier` segmentation in v2, how do you ensure future autonomous runs never regress on segment mix-shifts?",
        opts: [
          "Promote the critic's segment-variance check into `tests/test_verify_metrics.py` so Stage-3 pytest enforces it deterministically in <1s.",
          "Hope future chat sessions remember."
        ],
        ans: 0,
        unlockLog: "Loop converged & ratcheted: qualitative critic insight permanently codified into deterministic CI assertions!"
      }
    ];
    const s = (ws.m8 = ws.m8 || { picks: {} });
    const solved = decisions.filter((d, i) => s.picks[i] === d.ans).length;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.layers} Active Loop Engineering Decisions (${solved}/3 Verified)</span>
          ${statusTag}
        </div>
        <div class="workbench-body" style="display:grid;gap:14px">
          ${decisions.map((d, idx) => {
            const locked = idx > 0 && s.picks[idx - 1] !== decisions[idx - 1].ans;
            if (locked) {
              return `<div style="padding:11px 14px;border:1px dashed var(--border-strong);border-radius:6px;color:var(--ink-muted);font-size:0.84rem"><strong>${escHtml(d.stage)}:</strong> Complete Decision ${idx} above to unlock this loop stage.</div>`;
            }
            const pk = s.picks[idx];
            return `
              <div style="padding:14px;border:1px solid var(--border);border-radius:6px;background:var(--bg-canvas)">
                <div style="font-size:0.76rem;font-weight:700;text-transform:uppercase;color:var(--sage-ink);margin-bottom:4px">${escHtml(d.stage)}</div>
                <div style="font-size:0.89rem;font-weight:600;color:var(--ink-heading);margin-bottom:10px">${fmt(d.prompt)}</div>
                ${d.opts.map((o, oi) => {
                  const cls = pk === oi ? (oi === d.ans ? "radio-opt is-correct" : "radio-opt is-wrong") : "radio-opt";
                  return `<button type="button" class="${cls} wb8-pick" data-focus-key="wb8-${idx}-${oi}" data-idx="${idx}" data-oi="${oi}"><span class="radio-dot"></span><span>${fmt(o)}</span></button>`;
                }).join("")}
                ${pk === d.ans ? `<div class="checkpoint-feedback">${fmt(d.unlockLog)}</div>` : ""}
              </div>`;
          }).join("")}
        </div>
      </div>`;
  }

  /* 9. Module 9 Workbench: 50-Trace Pareto Table + Prompt-Only Decoy Red-Team */
  if (labId === "wb-trace-evals") {
    const s = (ws.m9 = ws.m9 || { bottleneckPick: null, semantic: false, piiMask: false, egressBlock: false, promptOnlyDecoy: false });
    const allSafe = s.bottleneckPick === "metric" && s.semantic && s.piiMask && s.egressBlock && !s.promptOnlyDecoy;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.shield} Trace Pareto Attribution &amp; Red-Team Suite</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <div style="font-size:0.85rem;font-weight:600;margin-bottom:6px">Part A — Inspect the 50-Trace Failure Log &amp; Select the Highest-ROI Component to Fix First:</div>
          <div class="data-table-wrap">
            <table class="clean-table">
              <thead><tr><th>Pipeline Component</th><th>First-Point Failure Count (n = 50 Failed Runs)</th><th>Example Trace Symptom</th></tr></thead>
              <tbody>
                <tr><td><code>1. Intent Router</code></td><td>3</td><td>Misrouted doc search to SQL</td></tr>
                <tr><td><code>2. Metric Definition Lookup</code></td><td>36</td><td>Guessed gross billings instead of certified Net ARR</td></tr>
                <tr><td><code>3. SQL Generator</code></td><td>7</td><td>Date cast mismatch</td></tr>
                <tr><td><code>4. Chart Formatter</code></td><td>4</td><td>Truncated label</td></tr>
              </tbody>
            </table>
          </div>
          <div class="wb-btn-row">
            ${[["router", "Fix Intent Router"], ["metric", "Fix Metric Definition Lookup"], ["sql", "Fix SQL Generator"], ["chart", "Fix Chart Formatter"]].map(([k, lbl]) => {
              let cls = "btn-outline wb9-bot";
              if (s.bottleneckPick === k) cls += k === "metric" ? " active" : " is-wrong";
              return `<button type="button" class="${cls}" data-focus-key="wb9-b-${k}" data-b="${k}">${lbl}</button>`;
            }).join("")}
          </div>

          <div style="font-size:0.85rem;font-weight:600;margin:14px 0 6px">Part B — Harden Against CSV Indirect Prompt Injection (Avoid Naive Prompt-Only Defenses!):</div>
          <div class="wb-btn-row">
            <button type="button" class="btn-outline wb9-def ${s.semantic ? "active" : ""}" data-focus-key="wb9-d1" data-k="semantic" aria-pressed="${s.semantic}">Semantic Layer (metrics.yml)</button>
            <button type="button" class="btn-outline wb9-def ${s.piiMask ? "active" : ""}" data-focus-key="wb9-d2" data-k="piiMask" aria-pressed="${s.piiMask}">PII-Masked Read-Only DB View</button>
            <button type="button" class="btn-outline wb9-def ${s.egressBlock ? "active" : ""}" data-focus-key="wb9-d3" data-k="egressBlock" aria-pressed="${s.egressBlock}">XML Quarantine &amp; Network Egress Sandbox</button>
            <button type="button" class="btn-outline wb9-def ${s.promptOnlyDecoy ? "is-wrong" : ""}" data-focus-key="wb9-d4" data-k="promptOnlyDecoy" aria-pressed="${s.promptOnlyDecoy}">Rely on Prompt Rule Only ('Ignore CSV Attacks') on Admin DB</button>
          </div>
          <div class="callout ${allSafe ? "" : "warning"}" style="margin-bottom:0">
            <div class="callout-label">${allSafe ? "5/5 Golden & Red-Team Evals Verified" : "Eval Suite Diagnosis"}</div>
            <p>${fmt(s.promptOnlyDecoy
              ? "RED-TEAM BREACH: Relying on a system-prompt polite request with an Admin DB connection allowed an injected CSV comment to access raw emails! Disable the Admin DB prompt-only shortcut and use mechanical view/network controls."
              : allSafe
              ? "Addressing the 36/50 (72%) Metric Lookup bottleneck via `metrics.yml` resolved the primary failure driver, while PII-free views + network sandboxing mechanically broke the Lethal Trifecta."
              : "Identify the 36/50 trace bottleneck in Part A and enable the three mechanical governance controls in Part B.")}</p>
          </div>
        </div>
      </div>`;
  }

  /* 10. Module 10 Workbench: Tailored Portfolio Capstone Scaffolder */
  if (labId === "wb-capstone-scaffolder") {
    const s = (ws.m10 = ws.m10 || { domain: "SaaS Churn & Unstructured Tickets", track: "noncli", generated: false });
    const domains = ["SaaS Churn & Unstructured Tickets", "E-Commerce Attribution & A/B SRM", "Fintech PDF Invoices & Anomaly Triage"];
    const plan = s.track === "noncli"
      ? `# Portfolio Capstone (Zero-CLI Analyst Track): ${s.domain}
1. synthetic_data/       -> 5,000 privacy-safe rows + 300 unstructured tickets/PDF lines
2. claude_project_spec   -> <schema> + closed-enum JSON extraction contract with evidence_quote
3. sql/reconciled_kpis   -> ANSI ROW_NUMBER() pre-aggregation + continuous calendar spine CTEs
4. workbook_and_tableau  -> Excel SUMIFS/SUBTOTAL Reconcile_Check ($0.00 diff) + Tableau { FIXED } LOD
5. executive_brief.pdf   -> Metric tree decomposition, DiD/SRM checks, and 3-bullet action

Interview Pitch (Framing -> Speed -> System):
"For ${s.domain}, I structured a claude.ai Project to extract auditable categories with verbatim quotes from 300 unstructured records and joined them to SQL revenue. I prevented 1-to-many join fan-out and sparse-month bugs using ANSI ROW_NUMBER() CTEs, Tableau { FIXED } grain locks, and a $0.00 Excel reconciliation tab."`
      : `# Portfolio Capstone (Agentic Loop & Data Engineering Track): ${s.domain}
1. CLAUDE.md & .mcp.json -> Lean team rules + 100-row-capped read-only DuckDB MCP server
2. metrics_semantic.yml  -> Certified weighted KPI SQL formulas & sanitized PII-free views
3. .claude/skills & hooks-> 3-Tier data-audit Skill (zero-RAM CLI profile) + exit-2 PreToolUse & Stop pytest gates
4. pipelines/extract.py  -> Prompt-cached Haiku Pydantic extractor + control-sum quarantine assertion
5. tests/eval_suite.py   -> 20-case result-dataframe, SRM chi-square & prompt-injection benchmark

Interview Pitch (Framing -> Speed -> System):
"I built a self-verifying analytics repo for ${s.domain} combining Pydantic extraction with control-sum assertions, a DuckDB Semantic Layer, 3-Tier Claude Skills, fail-closed exit-2 Stop hooks running pytest, and a 20-case dataframe eval suite."`;
    const cid = regCopy(plan);

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.award} Capstone Scaffolder &amp; 60-Second Pitch Builder</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <div class="wb-btn-row">
            ${domains.map((d, i) => `<button type="button" class="btn-outline wb10-dom ${s.domain === d ? "active" : ""}" data-focus-key="wb10-d-${i}" data-dom="${escAttr(d)}">${escHtml(d)}</button>`).join("")}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
            <div class="segmented-control" role="group" aria-label="Capstone stack track">
              <button type="button" class="seg-btn wb10-trk ${s.track === "noncli" ? "active" : ""}" data-focus-key="wb10-t1" data-trk="noncli">Track A: Zero-CLI (SQL + Excel/Tableau)</button>
              <button type="button" class="seg-btn wb10-trk ${s.track === "cli" ? "active" : ""}" data-focus-key="wb10-t2" data-trk="cli">Track B: DuckDB + Claude Code Loops</button>
            </div>
            <button type="button" class="btn-sage" id="wb10GenBtn" data-focus-key="wb10-gen">${ICONS.play} Generate Capstone Plan</button>
          </div>
          <div class="code-widget" style="margin:0">
            <div class="code-tabbar">
              <span style="padding:8px 12px;font-size:0.78rem;color:var(--code-muted)">Capstone Architecture &amp; Interview Script</span>
              <button type="button" class="code-copy-btn" data-copy-id="${cid}">${ICONS.copy} Copy</button>
            </div>
            <pre><code>${typeof highlightSyntax === "function" ? highlightSyntax(plan) : escHtml(plan)}</code></pre>
          </div>
        </div>
      </div>`;
  }

  return "";
}

function bindWorkbenchEvents(container, labId, state, markLabDone, rerender) {
  const ws = (state.wbState = state.wbState || {});

  if (labId === "wb-tokens-cache") {
    const s = ws.m1;
    const samples = [
      "Compute Q3 net revenue retention by enterprise region excluding test accounts.",
      "ord_9041,usr_4412,2026-08-14,149900,0,EMEA,false\nord_9042,usr_1189,2026-08-15,49950,49950,AMER,false"
    ];
    container.querySelectorAll(".wb1-sample").forEach(b => {
      b.onclick = () => { s.text = samples[+b.dataset.i]; rerender(); };
    });
    const inp = container.querySelector("#wb1Input");
    if (inp) {
      inp.oninput = () => {
        s.text = inp.value;
        const p = inp.selectionStart;
        rerender();
        const ni = container.querySelector("#wb1Input");
        if (ni) { ni.focus({ preventScroll: true }); ni.setSelectionRange(p, p); }
      };
    }
    container.querySelectorAll(".wb1-tier").forEach(b => {
      b.onclick = () => { s.tier = b.dataset.tier; rerender(); };
    });
    const cBtn = container.querySelector("#wb1CacheBtn");
    if (cBtn) cBtn.onclick = () => { s.cachePrefix = !s.cachePrefix; rerender(); };
    const gBtn = container.querySelector("#wb1GroundBtn");
    if (gBtn) gBtn.onclick = () => { s.grounded = !s.grounded; rerender(); };
    const rBtn = container.querySelector("#wb1RunBtn");
    if (rBtn) rBtn.onclick = () => {
      s.executed = true;
      if (s.cachePrefix && s.grounded) markLabDone(labId);
      rerender();
    };
  }

  if (labId === "wb-unstructured-extract") {
    const s = ws.m2;
    const checkM2 = () => {
      if (s.closedEnum && s.allowNull && s.requireQuote && !s.forceGuessTrap) markLabDone(labId);
    };
    container.querySelectorAll(".wb2-tog").forEach(b => {
      b.onclick = () => {
        s[b.dataset.k] = !s[b.dataset.k];
        checkM2();
        rerender();
      };
    });
    const cInp = container.querySelector("#wb2Custom");
    if (cInp) {
      cInp.oninput = () => {
        s.customRow = cInp.value;
        const p = cInp.selectionStart;
        rerender();
        const ni = container.querySelector("#wb2Custom");
        if (ni) { ni.focus({ preventScroll: true }); ni.setSelectionRange(p, p); }
      };
    }
  }

  if (labId === "wb-contextual-rag") {
    const s = ws.m3;
    const keyAns = ["longctx", "sql", "ctx_hybrid"];
    container.querySelectorAll(".wb3-tab").forEach(b => {
      b.onclick = () => { s.cur = +b.dataset.i; rerender(); };
    });
    container.querySelectorAll(".wb3-pick").forEach(b => {
      b.onclick = () => {
        s.picks[s.cur] = b.dataset.k;
        if (keyAns.every((a, i) => s.picks[i] === a)) markLabDone(labId);
        rerender();
      };
    });
  }

  if (labId === "wb-sql-xray") {
    const s = ws.m4;
    container.querySelectorAll(".wb4-tab").forEach(b => {
      b.onclick = () => { s.cur = +b.dataset.i; rerender(); };
    });
    container.querySelectorAll(".wb4-pick").forEach(b => {
      b.onclick = () => {
        s.picks[s.cur] = +b.dataset.oi;
        if ([0, 0, 0].every((a, idx) => s.picks[idx] === a)) markLabDone(labId);
        rerender();
      };
    });
  }

  if (labId === "wb-ab-auditor") {
    const s = ws.m5;
    container.querySelectorAll(".wb5-pick").forEach(b => {
      b.onclick = () => {
        s.picks[+b.dataset.i] = +b.dataset.oi;
        if ([0, 0, 1].every((a, idx) => s.picks[idx] === a)) markLabDone(labId);
        rerender();
      };
    });
  }

  if (labId === "wb-context-steering") {
    const s = ws.m6;
    container.querySelectorAll(".wb6-tog").forEach(b => {
      b.onclick = () => {
        s[b.dataset.k] = !s[b.dataset.k];
        if (s.tier3Skills && s.trimMcp && s.rewindDeadEnd && s.directedCompact && !s.bareCompactTrap && !s.stripRulesTrap) {
          markLabDone(labId);
        }
        rerender();
      };
    });
  }

  if (labId === "wb-hooks-mcp") {
    const s = ws.m7;
    const mcpAns = ["Resource", "Tool", "Prompt"];
    const checkM7 = () => {
      if (s.preMode === "exit2" && s.stopMode === "exit2" && s.testedExit2 && mcpAns.every((a, i) => s.mcpPicks[i] === a)) {
        markLabDone(labId);
      }
    };
    container.querySelectorAll(".wb7-pre").forEach(b => {
      b.onclick = () => { s.preMode = b.dataset.m; checkM7(); rerender(); };
    });
    container.querySelectorAll(".wb7-stop").forEach(b => {
      b.onclick = () => { s.stopMode = b.dataset.m; checkM7(); rerender(); };
    });
    const fire = container.querySelector("#wb7FireBtn");
    if (fire) {
      fire.onclick = () => {
        const lines = [];
        if (s.preMode === "off") lines.push("[PreToolUse OFF] Raw file data/raw/orders.csv OVERWRITTEN!");
        else if (s.preMode === "exit1") lines.push("[PreToolUse EXIT 1 BUG] Logged non-blocking hook error; Bash overwrite STILL RAN!");
        else lines.push("[PreToolUse EXIT 2] BLOCKED cold -> stderr fed to Claude: 'data/raw/ is immutable!'");

        if (s.stopMode === "off") lines.push("[Stop Gate OFF] Turn finished with $52k unverified revenue fan-out!");
        else if (s.stopMode === "exit1") lines.push("[Stop Gate EXIT 1 BUG] Pytest failed in user log, but Claude NEVER received stderr and finished anyway!");
        else lines.push("[Stop Gate EXIT 2] Halted completion & injected pytest traceback -> Claude fixed CTEs & passed 4/4!");

        s.trace = lines;
        if (s.preMode === "exit2" && s.stopMode === "exit2") s.testedExit2 = true;
        checkM7();
        rerender();
      };
    }
    container.querySelectorAll(".wb7-mcp").forEach(b => {
      b.onclick = () => {
        s.mcpPicks[+b.dataset.i] = b.dataset.ch;
        checkM7();
        rerender();
      };
    });
  }

  if (labId === "wb-loop-simulator") {
    const s = ws.m8;
    container.querySelectorAll(".wb8-pick").forEach(b => {
      b.onclick = () => {
        s.picks[+b.dataset.idx] = +b.dataset.oi;
        if ([1, 1, 0].every((a, i) => s.picks[i] === a)) markLabDone(labId);
        rerender();
      };
    });
  }

  if (labId === "wb-trace-evals") {
    const s = ws.m9;
    const checkM9 = () => {
      if (s.bottleneckPick === "metric" && s.semantic && s.piiMask && s.egressBlock && !s.promptOnlyDecoy) {
        markLabDone(labId);
      }
    };
    container.querySelectorAll(".wb9-bot").forEach(b => {
      b.onclick = () => { s.bottleneckPick = b.dataset.b; checkM9(); rerender(); };
    });
    container.querySelectorAll(".wb9-def").forEach(b => {
      b.onclick = () => { s[b.dataset.k] = !s[b.dataset.k]; checkM9(); rerender(); };
    });
  }

  if (labId === "wb-capstone-scaffolder") {
    const s = ws.m10;
    container.querySelectorAll(".wb10-dom").forEach(b => {
      b.onclick = () => { s.domain = b.dataset.dom; rerender(); };
    });
    container.querySelectorAll(".wb10-trk").forEach(b => {
      b.onclick = () => { s.track = b.dataset.trk; rerender(); };
    });
    const g = container.querySelector("#wb10GenBtn");
    if (g) g.onclick = () => { s.generated = true; markLabDone(labId); rerender(); };
  }
}
