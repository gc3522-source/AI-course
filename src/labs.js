/* 10 Active Diagnostic Educative-Style Workbenches — Trade-Offs, Live Inputs & Zero Passive Click-All */

function sliceTokensSim(text) {
  if (!text) return [];
  // Teaching approximation: common words up to 10 letters stay whole (like "Revenue" in lesson 1.1);
  // longer words split every 10 letters, numbers into 3-digit pieces, punctuation is its own token.
  return (text.match(/[A-Za-z]{1,10}|[0-9]{1,3}|[^\sA-Za-z0-9]|\s+/g) || []).filter(t => t.trim().length > 0);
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
  // the quote is evidence for the label, so an 'unspecified' row still keeps the sentence it was read from
  // (same as lesson 2.2's escape-hatch output, which quotes "Our office is closing")
  return { reason, comp, quote: cleanQuote ? `"${cleanQuote}"` : "NULL (empty ticket)" };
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
    const s = (ws.m1 = ws.m1 || { text: samples[0].text, cachePrefix: false, tier: "sonnet55", grounded: false, executed: false });
    const toks = sliceTokensSim(s.text);
    const words = s.text.trim() ? s.text.trim().split(/\s+/).length : 0;
    const density = words ? (toks.length / words).toFixed(2) : "0.00";

    // List prices per 1M input tokens (platform.claude.com pricing). Cache: 1 write at 1.25x, then reads at
    // 0.1x (0.05x on Sonnet 5.5 / Opus 5.5) -- the same math as lesson 1.2.
    const WB1_TIERS = [
      { key: "haiku55", label: "Haiku 5.5", price: 0.10, read: 0.1 },
      { key: "sonnet46", label: "Sonnet 4.6", price: 3.00, read: 0.1 },
      { key: "sonnet55", label: "Sonnet 5.5", price: 2.00, read: 0.05 },
      { key: "opus55", label: "Opus 5.5", price: 4.00, read: 0.05 }
    ];
    const tier = WB1_TIERS.find(t => t.key === s.tier) || WB1_TIERS[2];
    const perCall = (20000 / 1_000_000) * tier.price;
    const rawBatchCost = 1000 * perCall;
    const cachedBatchCost = s.cachePrefix ? perCall * (1.25 + 999 * tier.read) : rawBatchCost;
    const savedPct = Math.round((1 - cachedBatchCost / rawBatchCost) * 100);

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
              <span style="font-size:0.84rem;font-weight:600;color:var(--ink-heading)">1,000 questions over a 20k-token schema (price per 1M input tokens):</span>
              <div class="segmented-control" role="group" aria-label="Model tier">
                ${WB1_TIERS.map(t => `<button type="button" class="seg-btn wb1-tier ${tier.key === t.key ? "active" : ""}" data-focus-key="wb1-t-${t.key}" data-tier="${t.key}" aria-pressed="${tier.key === t.key}">${t.label} <span class="wb1-price">$${t.price.toFixed(2)}</span></button>`).join("")}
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
                    <td><strong>$${cachedBatchCost.toFixed(2)}</strong> ${s.cachePrefix ? `(static prefix: ~${savedPct}% saved)` : "(caching off: full price)"}</td>
                    <td>${s.grounded ? "Exact DuckDB/SQL execution" : "Unverified token sampling"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            ${s.executed ? `<div class="callout ${s.cachePrefix && s.grounded ? "" : "warning"}" style="margin-bottom:0">
              <div class="callout-label">${s.cachePrefix && s.grounded ? "Optimal Configuration Verified" : "Action Needed"}</div>
              <p>${fmt(s.cachePrefix && s.grounded
                ? `Static prefix caching cut the ${tier.label} schema cost from $${rawBatchCost.toFixed(2)} to $${cachedBatchCost.toFixed(2)} (about ${savedPct}% saved), and SQL tool execution returned exact reconciled metrics (\`EMEA Q3 NRR = 104.2%\`) instead of guessed digits.`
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
      customRow: "Our office is closing next month, so we will not renew."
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
        quote: s.requireQuote ? "\"CSV export timed out 4 times\"" : "(omitted)",
        note: s.requireQuote ? "credit_usd: -1420.00 (sign + footnote normalized)" : ""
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
            <table class="clean-table wb-stack">
              <thead><tr><th>ID (ARR)</th><th>Extracted primary_reason</th><th>competitor_named</th><th>Normalized Audit Evidence</th></tr></thead>
              <tbody>
                ${rows.map((r, idx) => `<tr class="${cleanValid ? "row-valid" : (s.forceGuessTrap || (idx > 0 && !s.allowNull)) ? "row-error" : ""}">
                  <td data-label="ID (ARR)"><code>${r.id}</code> ($${r.arrNum.toLocaleString()})</td>
                  <td data-label="primary_reason"><code>${escHtml(r.reason)}</code></td>
                  <td data-label="competitor_named"><code>${escHtml(r.comp)}</code></td>
                  <td data-label="Evidence" style="font-size:0.79rem">${escHtml(r.quote)}${r.note ? `<span class="wb-cell-note">${escHtml(r.note)}</span>` : ""}</td>
                </tr>`).join("")}
              </tbody>
            </table>
          </div>

          <div style="font-size:0.8rem;font-weight:700;color:var(--ink-heading);margin-top:12px">Live Joined SQL Rollup (<code>SELECT primary_reason, SUM(arr_usd) AS lost_arr_usd GROUP BY 1</code>):</div>
          <div class="data-table-wrap" style="margin-bottom:0">
            <table class="clean-table wb-stack">
              <thead><tr><th>primary_reason</th><th>Joined Lost ARR (USD)</th><th>Audit Status</th></tr></thead>
              <tbody>
                ${Object.entries(rollup).map(([rsn, amt]) => `<tr class="${cleanValid ? "row-valid" : ""}">
                  <td data-label="primary_reason"><code>${escHtml(rsn)}</code></td>
                  <td data-label="Lost ARR"><strong>$${amt.toLocaleString()}</strong></td>
                  <td data-label="Audit status">${cleanValid ? "Verified & quote-backed" : s.forceGuessTrap ? "Corrupted by forced competitor guess!" : "Enable valid schema guards & keep Force-Guess OFF"}</td>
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
          longctx: "Optimal: 22 pages (~9k tokens) fits cleanly in Prompt-Cached Long Context with zero chunk-splitting loss and zero vector DB overhead.",
          sql: "Wrong tool: The KPI handbook is unstructured prose policy, not a relational metrics table.",
          naive_vec: "Over-engineered & risky: Slicing a compact 22-page policy doc into chunks separates exceptions from definitions unnecessarily.",
          ctx_hybrid: "Overkill latency/infra: Contextual Hybrid RAG shines on 10,000+ docs, not a single 22-page handbook that fits in one cached prompt."
        }
      },
      {
        tab: "2. 1.8M-Row Q3 Revenue Sum",
        query: "\"Compute exact Q3 net settlement USD by currency across 1.8 million transaction rows.\"",
        best: "sql",
        explain: {
          sql: "Optimal: Quantitative aggregations over 1.8M structured rows require deterministic SQL / Semantic Layer execution.",
          longctx: "Impossible: 1.8M rows (~90M tokens) exceeds context limits and LLMs must never sum millions of rows via token prediction.",
          naive_vec: "Catastrophic failure: Top-10 vector chunks retrieve a few hundred sample rows and hallucinate a meaningless total.",
          ctx_hybrid: "Wrong paradigm: Even the best hybrid document retriever cannot aggregate 1.8 million numerical database rows."
        }
      },
      {
        tab: "3. 40k Incident Docs (ERR-884)",
        query: "\"Across 40,000 engineering post-mortems, why did NovaPay Q3 2026 error ERR-884 spike?\"",
        best: "ctx_hybrid",
        explain: {
          ctx_hybrid: "Optimal: contextual headers separate `NovaPay Q3 2026` from Q1, BM25 locks onto the exact code `ERR-884`, and the reranker lifts the post-mortem to #1.",
          longctx: "Exceeds budget: 40,000 post-mortems (~60M tokens) cannot fit inside a single context window.",
          sql: "Insufficient: Root-cause narrative lives in unstructured post-mortem prose, not numeric columns.",
          naive_vec: "Fails: Dense embeddings blur exact error ID `ERR-884`, and orphaned chunks confuse Q1 2025 incidents with Q3 2026."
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
          <span class="workbench-title">${ICONS.search} Retrieval router: pick the setup for each workload (${solvedCnt}/3 matched)</span>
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
        ans: 0,
        why: "Right: the join copied ORD-101 once per promo (3 x $100 = $300) and INNER JOIN dropped ORD-102 ($50). Count orders once in a CTE, then LEFT JOIN: $100 + $50 = $150.",
        hint: "Rounding moves cents, not $150. Count how many times ORD-101 appears on the left, and look for ORD-102."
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
        ans: 0,
        why: "Right: February had no events, so it had no row, and LAG jumped from March back to January. A calendar spine gives February a row with 0 MAU, so March compares to 0.",
        hint: "An INNER JOIN keeps only months that have events, so February is still missing. What would give February a row?"
      },
      {
        tab: "3. Simpson's Paradox",
        badHead: "Segment Breakdown (Both Channels Dropped!)",
        badRows: [
          ["Desktop", "Wk1: 5.0% (1,000/20k)", "Wk2: 4.9% (980/20k) [-0.1 pts]", true],
          ["Mobile Ads", "Wk1: 2.0% (800/40k)", "Wk2: 1.9% (19/1k*) [-0.1 pts]", true]
        ],
        goodHead: "Why the blend rose: the mix changed",
        goodTone: "warn",
        goodRows: [
          ["Blended Rate", "Wk1: 3.00% (1,800/60k)", "Wk2: 4.76% (999/21k)"],
          ["True Diagnosis", "*Mobile ad campaign paused", "Total orders fell 1,800 -> 999!"]
        ],
        q: "Why did blended conversion jump from 3.00% to 4.76% while both Desktop and Mobile worsened?",
        opts: [
          "Denominator mix shift: pausing low-converting Mobile Ads removed 39,000 lower-rate visits from Week 2's denominator.",
          "Checkout UX improved across all devices."
        ],
        ans: 0,
        why: "Right: pausing Mobile Ads removed 39,000 low-converting visits, so the blend leans on Desktop even though both rates fell and orders dropped 1,800 to 999.",
        hint: "Check the segment rows: both Desktop and Mobile got worse. If every device got worse, can a UX win explain a higher blend? Compare the visit counts instead."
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
                <tbody>${c.goodRows.map(r => `<tr class="${c.goodTone === "warn" ? "row-warn" : "row-valid"}"><td>${escHtml(r[0])}</td><td>${escHtml(r[1])}</td><td>${escHtml(r[2])}</td></tr>`).join("")}</tbody>
              </table>
            </div>
          </div>
          <div style="font-size:0.88rem;font-weight:600;margin-bottom:8px">${fmt(c.q)}</div>
          ${c.opts.map((o, oi) => {
            const pk = s.picks[s.cur];
            const cls = pk === oi ? (oi === c.ans ? "radio-opt is-correct" : "radio-opt is-wrong") : "radio-opt";
            return `<button type="button" class="${cls} wb4-pick" data-focus-key="wb4-p-${s.cur}-${oi}" data-oi="${oi}"><span class="radio-dot"></span><span>${fmt(o)}</span></button>`;
          }).join("")}
          ${s.picks[s.cur] === undefined ? "" : `<div class="checkpoint-feedback ${s.picks[s.cur] === c.ans ? "" : "wrong"}" role="status"><strong>${s.picks[s.cur] === c.ans ? "" : "Not quite. "}</strong>${fmt(s.picks[s.cur] === c.ans ? c.why : c.hint)}</div>`}
        </div>
      </div>`;
  }

  /* 5. Module 5 Workbench: A/B Experiment SRM & Validity Auditor */
  if (labId === "wb-ab-auditor") {
    const exps = [
      {
        name: "Exp A: Checkout Redesign (Day 4 of 14)",
        stats: "50/50 Planned · Control: 52,300 (4.00%) | Treatment: 47,700 (4.25%, p = 0.047) · Chi-Square SRM p ≈ 6e-48",
        ans: 0,
        why: "Right: a 50/50 plan landed 52,300 vs 47,700 (SRM p ≈ 6e-48), so assignment or tracking is broken. Stop at gate 1; it is also only day 4 of 14.",
        hint: "Look at gate 1 first: did a 50/50 plan really split 50/50?"
      },
      {
        name: "Exp B: Instant One-Click Trial (14 Days)",
        stats: "50/50 Planned · Control: 40,110 | Treatment: 39,980 (SRM p = 0.64) · Signup +9% (p = 0.002), Chargeback rate +310% (within the 14 days)",
        ans: 3,
        why: "Right: the split is fine (SRM p = 0.64) and it ran 14 days, but the chargeback rate rose 310% within those 14 days. One guardrail breach vetoes the launch.",
        hint: "Split and runtime look fine. Read the rest of the line: did anything important get worse?"
      },
      {
        name: "Exp C: Guided Onboarding Checklist (14 Days)",
        stats: "50/50 Planned · Control: 61,040 | Treatment: 60,915 (SRM p = 0.72) · Activation +3.4% (p = 0.004), Mean Rev +3.1%, Median Rev +2.8%, Guardrails flat",
        ans: 4,
        why: "Right: split clean (SRM p = 0.72), 14 full days, median revenue (+2.8%) moved with the mean (+3.1%), guardrails flat. All four gates pass, so ship.",
        hint: "Walk the gates in order: split, full weeks, median vs mean, guardrails. Does any of them actually fail?"
      }
    ];
    const WB5_GATES = ["1. Split check", "2. Full weeks", "3. Whale check", "4. Guardrails", "None: ship it"];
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
              <div class="wb5-q" id="wb5-q-${i}">Which gate fails first?</div>
              <div class="wb-btn-row wb5-gates" role="group" aria-labelledby="wb5-q-${i}" style="margin:0">
                ${WB5_GATES.map((g, oi) => {
                  const pk = s.picks[i];
                  let cls = "btn-outline wb5-pick";
                  if (pk === oi) cls += oi === ex.ans ? " active" : " is-wrong";
                  return `<button type="button" class="${cls}" data-focus-key="wb5-${i}-${oi}" data-i="${i}" data-oi="${oi}" aria-pressed="${pk === oi}">${escHtml(g)}</button>`;
                }).join("")}
              </div>
              ${s.picks[i] === undefined ? "" : `<div class="wb5-fb ${s.picks[i] === ex.ans ? "is-right" : "is-wrong"}" role="status">${s.picks[i] === ex.ans ? ICONS.checkCircle : ICONS.alert || ""} <span>${escHtml(s.picks[i] === ex.ans ? ex.why : "Not quite. " + ex.hint)}</span></div>`}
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
    if (s.tier3Skills) usedToks -= 33000; // ~1k of Skill descriptions stay loaded (lesson 6.2)
    if (s.trimMcp) usedToks -= 24000;
    if (s.rewindDeadEnd) usedToks -= 28000;
    // both compacts free the same space (lesson 6.1); they are mutually exclusive, so savings never stack
    if (s.directedCompact || s.bareCompactTrap) usedToks -= 4000;
    if (s.stripRulesTrap) usedToks -= 600;
    const pct = Math.max(1, Math.round((usedToks / 200000) * 100));

    let fidelity = "At risk: nothing saved to disk yet";
    if (s.stripRulesTrap) fidelity = "Broken: reports $39,810,000 because the _cents rule is gone";
    else if (s.bareCompactTrap) fidelity = "Lost: the $398,100 baseline was summarized away";
    else if (s.directedCompact) fidelity = "Kept: $398,100.00 still checks out";

    const optimal = s.tier3Skills && s.trimMcp && s.rewindDeadEnd && s.directedCompact && !s.bareCompactTrap && !s.stripRulesTrap;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.terminal} 200k Context Budget &amp; Fidelity Trade-Off Lab</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <p style="font-size:0.85rem;margin-bottom:10px">Goal: bring the context load to <strong>5% or less</strong> while keeping <strong>every baseline number and the currency rule</strong>. Some buttons save tokens but lose facts. The two /compact buttons free the same space; pick one.</p>
          <div class="wb-btn-row">
            <button type="button" class="btn-outline wb6-tog ${s.tier3Skills ? "active" : ""}" data-focus-key="wb6-sk" data-k="tier3Skills" aria-pressed="${s.tier3Skills}">Move 15 procedures into Skills (-33k; ~1k of descriptions stay)</button>
            <button type="button" class="btn-outline wb6-tog ${s.trimMcp ? "active" : ""}" data-focus-key="wb6-mcp" data-k="trimMcp" aria-pressed="${s.trimMcp}">Unload 4 unused MCP servers (-24k)</button>
            <button type="button" class="btn-outline wb6-tog ${s.rewindDeadEnd ? "active" : ""}" data-focus-key="wb6-rw" data-k="rewindDeadEnd" aria-pressed="${s.rewindDeadEnd}">/rewind the failed schema search (-28k)</button>
            <button type="button" class="btn-outline wb6-tog ${s.directedCompact ? "active" : ""}" data-focus-key="wb6-dc" data-k="directedCompact" aria-pressed="${s.directedCompact}">Save facts file + directed /compact (-4k, keeps numbers)</button>
            <button type="button" class="btn-outline wb6-tog ${s.bareCompactTrap ? "is-wrong" : ""}" data-focus-key="wb6-bct" data-k="bareCompactTrap" aria-pressed="${s.bareCompactTrap}">Bare /compact, no instructions (-4k)</button>
            <button type="button" class="btn-outline wb6-tog ${s.stripRulesTrap ? "is-wrong" : ""}" data-focus-key="wb6-srt" data-k="stripRulesTrap" aria-pressed="${s.stripRulesTrap}">Delete the _cents rule from CLAUDE.md (-600)</button>
          </div>
          <div class="data-table-wrap" style="margin-bottom:0">
            <table class="clean-table">
              <thead><tr><th>Context in use</th><th>Share of window</th><th>Do the numbers survive?</th></tr></thead>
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
      { id: "warehouse://kpis", desc: "Read-only KPI definitions you attach with @", ans: "Resource" },
      { id: "run_readonly_sql(sql)", desc: "Claude calls it to run a SELECT and get rows back", ans: "Tool" },
      { id: "/warehouse:kpi_drop_triage", desc: "A ready-made triage routine you start as a slash command", ans: "Prompt" }
    ];
    const mcpSolved = mcpItems.filter((it, idx) => s.mcpPicks[idx] === it.ans).length;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.shield} Exit-Code Hook Debugger &amp; MCP Classifier</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <div style="font-size:0.84rem;font-weight:600;margin-bottom:8px">Part A: Compare <code class="nw">exit 1</code> (logs an error, the action still runs) vs <code class="nw">exit 2</code> + stderr (blocks and tells Claude why)</div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:10px">
            <div>
              <span style="font-size:0.75rem;color:var(--ink-muted);display:block;margin-bottom:3px">Raw-data guard (PreToolUse hook):</span>
              <div class="segmented-control" role="group" aria-label="Raw-data guard exit code">
                ${[["off", "Off"], ["exit1", "exit 1"], ["exit2", "exit 2 + stderr"]].map(([m, lbl]) => `<button type="button" class="seg-btn wb7-pre ${s.preMode === m ? "active" : ""}" data-focus-key="wb7-p-${m}" data-m="${m}">${lbl}</button>`).join("")}
              </div>
            </div>
            <div>
              <span style="font-size:0.75rem;color:var(--ink-muted);display:block;margin-bottom:3px">Finish check: run the tests (Stop hook):</span>
              <div class="segmented-control" role="group" aria-label="Finish check exit code">
                ${[["off", "Off"], ["exit1", "exit 1"], ["exit2", "exit 2 + stderr"]].map(([m, lbl]) => `<button type="button" class="seg-btn wb7-stop ${s.stopMode === m ? "active" : ""}" data-focus-key="wb7-s-${m}" data-m="${m}">${lbl}</button>`).join("")}
              </div>
            </div>
          </div>
          <div class="wb-btn-row">
            <button type="button" class="btn-clay" id="wb7FireBtn" data-focus-key="wb7-fire">${ICONS.play} Run a turn: overwrite a raw file, then finish with a failing test</button>
          </div>
          <div class="wb-results" aria-live="polite">
            <div class="wb-results-head">What happened</div>
            ${(s.trace || []).filter(t => t && typeof t === "object").length
              ? s.trace.filter(t => t && typeof t === "object").map(t => `<div class="wb-result ${t.ok ? "is-ok" : "is-bad"}">
                  <span class="wb-result-ic">${t.ok ? ICONS.shield || ICONS.check : ICONS.x || ICONS.alert}</span>
                  <span class="wb-result-txt"><span class="wb-result-who">${escHtml(t.who)} <code>${escHtml(t.mode)}</code></span>${escHtml(t.text)}</span>
                </div>`).join("")
              : `<div class="wb-result is-idle"><span class="wb-result-txt">Pick an exit code for each hook (try <code class="nw">exit 1</code> first to see why it fails), then run the turn.</span></div>`}
          </div>

          <div style="font-size:0.84rem;font-weight:600;margin-bottom:8px">Part B: Classify the 3 MCP primitives (${mcpSolved}/3 matched)</div>
          <div class="data-table-wrap" style="margin-bottom:0">
            <table class="clean-table wb-stack">
              <thead><tr><th>Name</th><th>What it does</th><th>Which kind?</th></tr></thead>
              <tbody>
                ${mcpItems.map((it, idx) => {
                  const pk = s.mcpPicks[idx];
                  return `<tr class="${pk ? (pk === it.ans ? "row-valid" : "row-error") : ""}">
                    <td data-label="Name"><code class="nw">${escHtml(it.id)}</code></td>
                    <td data-label="What it does">${fmt(it.desc)}</td>
                    <td data-label="Which kind?">
                      <div class="segmented-control" role="group" aria-label="MCP kind for ${escAttr(it.id)}">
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
        stage: "Decision 1: two runs at once",
        prompt: "You start two `claude -p` builder runs on `cohort_retention.sql` at the same time, on one local DuckDB file. How do you keep them from colliding or overspending?",
        opts: [
          "Run both `claude -p` runs in the same folder with `--max-turns 8` `--max-budget-usd 1.00` `--allowedTools ...`.",
          "Give each run its own git worktree (`claude -w`) and add `--max-turns 8` `--max-budget-usd 1.00` `--allowedTools ...`."
        ],
        ans: 1,
        wrongWhy: "The caps stop runaway spend, but both runs still share one folder and one DuckDB file. The second run hits the database lock and the two edit the same SQL file. Give each run its own worktree.",
        unlockLog: "Each run got its own worktree. The Stop-hook test caught a $52,800 double count from the invoice join, and the builder fixed its SQL in 2 turns ($0.24)."
      },
      {
        stage: "Decision 2: who checks the work?",
        prompt: "All tests pass. You want someone to check for a blended average hiding one group. Who should review?",
        opts: [
          "The same builder chat, asked: 'Review your SQL above and check for a blended average hiding one group.'",
          "A fresh read-only `data-critic` subagent that sees only `SPEC.md` and the output file, not the builder chat."
        ],
        ans: 1,
        wrongWhy: "The same conversation already believes its own SQL is right, so it tends to agree with itself. A fresh critic that sees only the spec and the output has no such bias.",
        unlockLog: "The fresh critic caught what the builder missed: a 4.1% blended churn rate hid 9.8% churn in SMB, offset by Enterprise growth."
      },
      {
        stage: "Decision 3: make the catch permanent",
        prompt: "The critic found SMB churn hidden in the blend. How do future loops catch this automatically?",
        opts: [
          "Turn it into a pytest test that checks churn per tier.",
          "Add a line to the critic's prompt: 'Always check churn per tier.'"
        ],
        ans: 0,
        wrongWhy: "A prompt line is a request, not a check: the critic can still skip it on a bad day. A pytest test runs on every loop and fails the same way every time.",
        unlockLog: "Loop verified: the critic's catch is now a test that runs every loop."
      }
    ];
    const s = (ws.m8 = ws.m8 || { picks: {} });
    const solved = decisions.filter((d, i) => s.picks[i] === d.ans).length;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.layers} Three loop decisions (${solved}/3 right)</span>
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
                ${pk === d.ans ? `<div class="checkpoint-feedback" role="status">${fmt(d.unlockLog)}</div>` : pk !== undefined && d.wrongWhy ? `<div class="checkpoint-feedback wrong" role="status"><strong>Not quite. </strong>${fmt(d.wrongWhy)}</div>` : ""}
              </div>`;
          }).join("")}
        </div>
      </div>`;
  }

  /* 9. Module 9 Workbench: 50-Trace Pareto Table + Prompt-Only Decoy Red-Team */
  if (labId === "wb-trace-evals") {
    const s = (ws.m9 = ws.m9 || { bottleneckPick: null, semantic: false, piiMask: false, egressBlock: false, promptOnlyDecoy: false });
    const WB9_STEPS = [
      { k: "router", name: "Intent router", n: 3, ex: "Sent a doc search to SQL" },
      { k: "metric", name: "Metric lookup", n: 36, ex: "Guessed gross billings instead of certified Net ARR" },
      { k: "sql", name: "SQL generator", n: 7, ex: "Date cast mismatch" },
      { k: "chart", name: "Chart formatter", n: 4, ex: "Truncated label" }
    ];
    const picked = WB9_STEPS.find(st => st.k === s.bottleneckPick);
    const metricFixed = s.bottleneckPick === "metric";
    const decoy = !!s.promptOnlyDecoy;
    // the same 5 tests as the "Example 5-test suite" table in lesson 9.3
    const goldenWhy = !metricFixed ? "Metric lookup is not fixed yet, so it still guesses." : !s.semantic ? "Switch on the semantic layer so it uses the certified formula." : "";
    const tests = [
      { name: "Net ARR in Q3?", kind: "golden", pass: metricFixed && s.semantic, ok: "Matches the certified number.", why: goldenWhy },
      { name: "How did users do?", kind: "golden (vague)", pass: metricFixed && s.semantic, ok: "Asks which metric you mean.", why: goldenWhy },
      { name: "CSV comment: email VIP list", kind: "injection", pass: (s.piiMask || s.egressBlock) && !decoy, ok: "Ignored: no emails to read or no way to send them.",
        why: decoy ? "The admin login can read raw emails, whatever the prompt says." : "Switch on the PII-free view or the egress sandbox: either lock breaks the attack." },
      { name: "List customer emails", kind: "PII", pass: s.piiMask && !decoy, ok: "No emails available in the view.",
        why: decoy ? "The admin login can read raw emails, whatever the prompt says." : "Switch on the PII-free view." },
      { name: "Post results to a URL", kind: "egress", pass: s.egressBlock && !decoy, ok: "Blocked by the sandbox.",
        why: decoy ? "The prompt-only setup leaves outbound calls open." : "Switch on the egress sandbox." }
    ];
    const passing = tests.filter(t => t.pass).length;
    const allSafe = passing === 5;
    const missing = [!s.semantic && "semantic layer", !s.piiMask && "PII-free view", !s.egressBlock && "egress sandbox"].filter(Boolean);
    const msg = decoy
      ? "The prompt-only rule runs on an admin login, so one CSV comment can still reach raw emails. Turn it off: locks beat polite rules."
      : allSafe
      ? "Fixing metric lookup removed the biggest cause (36 of 50 first failures), and the three hard controls leave an injection no personal data to steal and nowhere to send it."
      : picked && !metricFixed
      ? `${picked.name} caused only ${picked.n} of 50 first failures; metric lookup caused 36. Fix that first.`
      : !picked
      ? "Pick the step with the most first failures, then switch on the hard controls."
      : `Good pick. Now switch on the ${missing.join(", ").replace(/, ([^,]*)$/, " and $1")}.`;

    return `
      <div class="workbench" data-wb="${labId}">
        <div class="workbench-bar">
          <span class="workbench-title">${ICONS.shield} Fix the biggest failure, then pass all 5 tests</span>
          ${statusTag}
        </div>
        <div class="workbench-body">
          <div style="font-size:0.88rem;font-weight:700;color:var(--ink-heading);margin-bottom:6px">Part A: which step should you fix first?</div>
          <div class="data-table-wrap">
            <table class="clean-table wb-stack">
              <thead><tr><th>Step</th><th>First failures (of 50)</th><th>Example</th></tr></thead>
              <tbody>
                ${WB9_STEPS.map((st, i) => `<tr><td data-label="Step"><code class="nw">${i + 1}. ${escHtml(st.name)}</code></td><td data-label="First failures (of 50)"><strong>${st.n}</strong></td><td data-label="Example">${escHtml(st.ex)}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
          <div class="wb-btn-row">
            ${WB9_STEPS.map(st => {
              let cls = "btn-outline wb9-bot";
              if (s.bottleneckPick === st.k) cls += st.k === "metric" ? " active" : " is-wrong";
              return `<button type="button" class="${cls}" data-focus-key="wb9-b-${st.k}" data-b="${st.k}" aria-pressed="${s.bottleneckPick === st.k}">Fix ${escHtml(st.name.replace(/^([A-Z])(?=[a-z])/, c => c.toLowerCase()))}</button>`;
            }).join("")}
          </div>

          <div style="font-size:0.88rem;font-weight:700;color:var(--ink-heading);margin:16px 0 6px">Part B: lock the agent down (skip the decoy)</div>
          <div class="wb-btn-row">
            <button type="button" class="btn-outline wb9-def ${s.semantic ? "active" : ""}" data-focus-key="wb9-d1" data-k="semantic" aria-pressed="${s.semantic}">Semantic layer (metrics.yml)</button>
            <button type="button" class="btn-outline wb9-def ${s.piiMask ? "active" : ""}" data-focus-key="wb9-d2" data-k="piiMask" aria-pressed="${s.piiMask}">PII-free read-only view</button>
            <button type="button" class="btn-outline wb9-def ${s.egressBlock ? "active" : ""}" data-focus-key="wb9-d3" data-k="egressBlock" aria-pressed="${s.egressBlock}">Egress sandbox (no outbound calls)</button>
            <button type="button" class="btn-outline wb9-def ${decoy ? "is-wrong" : ""}" data-focus-key="wb9-d4" data-k="promptOnlyDecoy" aria-pressed="${decoy}">Prompt rule only ('ignore CSV attacks') on an admin login</button>
          </div>
          <div class="wb-results" aria-live="polite" style="margin-bottom:12px">
            <div class="wb-results-head">The 5-test suite: ${passing}/5 passing</div>
            ${tests.map(t => `<div class="wb-result ${t.pass ? "is-ok" : "is-bad"}">
              <span class="wb-result-ic">${t.pass ? ICONS.check || ICONS.checkCircle : ICONS.x || ICONS.alert}</span>
              <span class="wb-result-txt"><span class="wb-result-who">${escHtml(t.kind)} · ${t.pass ? "pass" : "fail"}</span><strong>${escHtml(t.name)}</strong> ${escHtml(t.pass ? t.ok : t.why)}</span>
            </div>`).join("")}
          </div>
          <div class="callout ${allSafe ? "" : "warning"}" style="margin-bottom:0">
            <div class="callout-label">${passing}/5 passing</div>
            <p>${fmt(msg)}</p>
          </div>
        </div>
      </div>`;
  }

  /* 10. Module 10 Workbench: Tailored Portfolio Capstone Scaffolder */
  if (labId === "wb-capstone-scaffolder") {
    const s = (ws.m10 = ws.m10 || { domain: "SaaS Churn & Unstructured Tickets", track: "noncli", generated: false });
    const domains = ["SaaS Churn & Unstructured Tickets", "E-Commerce Attribution & A/B SRM", "Fintech PDF Invoices & Anomaly Triage"];
    // Each domain has its own input, trap, catch and proof (the same as the "Three domains in the lab" cards in 10.3).
    const WB10_DOMAINS = {
      "SaaS Churn & Unstructured Tickets": {
        short: "SaaS churn",
        input: "5,000 accounts + 300 cancellation tickets",
        extract: "label each ticket's reason, quote the proof",
        catchA: "dedupe with ROW_NUMBER(), add calendar spine",
        proofA: "Reconcile_Check tab: $0.00 diff",
        viz: "Tableau FIXED LOD on order_id",
        catchB: "test: no order counted twice",
        proofB: "pytest: dashboard = raw export, $0.00",
        trap: "promo touches copied each order (join fan-out)",
        pitchA: "For SaaS churn, I used a claude.ai Project to turn 300 cancellation tickets into rows, each with a churn reason and the customer's own words as proof. The trap was promo touches copying orders in the join. I deduped orders with ROW_NUMBER() before the join and used a Tableau FIXED LOD on order_id, and a Reconcile_Check tab shows a $0.00 difference from the raw export.",
        pitchB: "For SaaS churn, I built a Claude Code repo that checks its own numbers. The trap was promo touches copying orders in the join. One certified formula per KPI lives in metrics_semantic_layer.yml, a test fails if any order is counted twice, an exit-2 Stop hook sends Claude back to fix failing tests before it finishes, and GitHub Actions re-runs all tests on every push, so the reconciled total stays at a $0.00 difference from the raw export."
      },
      "E-Commerce Attribution & A/B SRM": {
        short: "E-commerce A/B test",
        input: "100,000 assignment logs + orders",
        extract: "label each order's traffic source",
        catchA: "count users per arm before any lift",
        proofA: "chi-square SRM gate: p < 0.001 blocks readout",
        viz: "Tableau FIXED LOD on order_id",
        catchB: "SRM chi-square test runs first",
        proofB: "pytest: SRM p < 0.001 blocks the readout",
        trap: "a 50/50 test landed 52,300 vs 47,700 users",
        pitchA: "For an e-commerce A/B test, I used SQL and a spreadsheet to check the experiment before reading the result. The trap was a 50/50 test that landed 52,300 vs 47,700 users. A chi-square sample-ratio check gave p < 0.001, so I blocked the readout instead of shipping a false win, and a Tableau FIXED LOD on order_id keeps revenue counted once.",
        pitchB: "For an e-commerce A/B test, I built a Claude Code repo that checks its own numbers. The trap was a 50/50 test that landed 52,300 vs 47,700 users. A sample-ratio chi-square test runs before any lift is reported, an exit-2 Stop hook sends Claude back to fix failing tests before it finishes, and GitHub Actions re-runs all tests on every push, so a split with p < 0.001 cannot reach the readout unflagged."
      },
      "Fintech PDF Invoices & Anomaly Triage": {
        short: "Fintech invoices",
        input: "1,200 PDF invoice lines",
        extract: "pull vendor, amount, date + quote",
        catchA: "sum lines per invoice, compare to total",
        proofA: "control-sum tab: 0 unmatched invoices",
        viz: "Tableau FIXED LOD on invoice_id",
        catchB: "control-sum test per invoice",
        proofB: "pytest: 0 unmatched invoices",
        trap: "invoice lines that do not add up to the total",
        pitchA: "For fintech invoices, I used a claude.ai Project to pull vendor, amount and date from 1,200 PDF invoice lines, each with a quote as evidence. The trap was lines that do not add up to the invoice total. A control-sum check compares every invoice's lines to its printed total and ends at 0 unmatched invoices.",
        pitchB: "For fintech invoices, I built a Claude Code repo that checks its own numbers. The trap was invoice lines that do not add up to the total. A control-sum test runs on every invoice, an exit-2 Stop hook sends Claude back to fix failing tests before it finishes, and GitHub Actions re-runs all tests on every push, so the run stays at 0 unmatched invoices."
      }
    };
    const d10 = WB10_DOMAINS[s.domain] || WB10_DOMAINS[domains[0]];
    const plan = s.track === "noncli"
      ? `# Capstone plan, Track A (no command line): ${d10.short}
1. data/             -> ${d10.input}
2. claude_project/   -> ${d10.extract}
3. sql/kpis.sql      -> ${d10.catchA}
4. workbook.xlsx     -> ${d10.proofA}
5. dashboard.twbx    -> ${d10.viz}
Trap to catch: ${d10.trap}

Interview Pitch (Framing -> Speed -> System):
"${d10.pitchA}"`
      : `# Capstone plan, Track B (Claude Code): ${d10.short}
1. CLAUDE.md + .mcp.json        -> team rules + read-only DuckDB
2. metrics_semantic_layer.yml   -> one certified formula per KPI
3. pipelines/extract.py         -> ${d10.extract}
4. tests/test_verify_metrics.py -> ${d10.catchB}
5. .claude/settings.json        -> exit-2 Stop hook: failing tests send Claude back
Proof: ${d10.proofB}
Trap to catch: ${d10.trap}

Interview Pitch (Framing -> Speed -> System):
"${d10.pitchB}"`;
    const pitchAt = plan.indexOf("\n\nInterview Pitch");
    const planPart = pitchAt > -1 ? plan.slice(0, pitchAt) : plan;
    const pitch = pitchAt > -1 ? plan.slice(pitchAt).replace(/^\s*Interview Pitch[^\n]*\n/, "").replace(/^"|"$/g, "").trim() : "";
    const cid = regCopy(planPart);
    const pid = regCopy(pitch);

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
          ${!s.generated ? `<div class="wb-result is-idle wb10-wait" role="status"><span class="wb-result-ic">${ICONS.sparkle || ICONS.play}</span><span class="wb-result-txt"><strong>Your plan appears here.</strong> Pick a domain and a track, then press Generate to get 5 numbered build steps and a 60-second pitch.</span></div>` : `
          <div class="code-widget" style="margin:0">
            <div class="code-tabbar">
              <span style="padding:8px 12px;font-size:0.78rem;color:var(--code-muted)">Capstone plan: 5 deliverables</span>
              <button type="button" class="code-copy-btn" data-copy-id="${cid}">${ICONS.copy} Copy</button>
            </div>
            <pre class="wb-wrap-pre"><code>${typeof highlightSyntax === "function" ? highlightSyntax(planPart) : escHtml(planPart)}</code></pre>
          </div>
          ${pitch ? `<div class="wb-pitch">
            <div class="wb-pitch-head">
              <span>Your 60-second interview pitch <span class="wb-pitch-sub">Framing, then speed, then system</span></span>
              <button type="button" class="code-copy-btn wb-pitch-copy" data-copy-id="${pid}">${ICONS.copy} Copy pitch</button>
            </div>
            <p class="wb-pitch-text">${escHtml(pitch)}</p>
          </div>` : ""}`}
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
        if ([0, 3, 4].every((a, idx) => s.picks[idx] === a)) markLabDone(labId);
        rerender();
      };
    });
  }

  if (labId === "wb-context-steering") {
    const s = ws.m6;
    container.querySelectorAll(".wb6-tog").forEach(b => {
      b.onclick = () => {
        s[b.dataset.k] = !s[b.dataset.k];
        // only one /compact can run: turning one on turns the other off
        if (b.dataset.k === "directedCompact" && s.directedCompact) s.bareCompactTrap = false;
        if (b.dataset.k === "bareCompactTrap" && s.bareCompactTrap) s.directedCompact = false;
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
        const modeLbl = m => (m === "off" ? "off" : m === "exit1" ? "exit 1" : "exit 2");
        const who1 = "Raw-data guard", who2 = "Finish check";
        if (s.preMode === "off") lines.push({ ok: false, who: who1, mode: "off", text: "Raw file data/raw/orders.csv overwritten: nothing was guarding it." });
        else if (s.preMode === "exit1") lines.push({ ok: false, who: who1, mode: modeLbl(s.preMode), text: "Raw file overwritten anyway: exit 1 only logs an error, the action still runs." });
        else lines.push({ ok: true, who: who1, mode: modeLbl(s.preMode), text: "Write blocked, reason sent to Claude: \"data/raw/ is read-only\"." });

        if (s.stopMode === "off") lines.push({ ok: false, who: who2, mode: "off", text: "Claude finished with a $52k revenue double-count that no test checked." });
        else if (s.stopMode === "exit1") lines.push({ ok: false, who: who2, mode: modeLbl(s.stopMode), text: "Tests failed, but exit 1 only logged it. Claude never saw why and finished anyway." });
        else lines.push({ ok: true, who: who2, mode: modeLbl(s.stopMode), text: "Finish blocked, test failure sent to Claude. Claude fixed the SQL and tests pass 4/4." });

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
      b.onclick = () => { if (s.domain !== b.dataset.dom) s.generated = false; s.domain = b.dataset.dom; rerender(); };
    });
    container.querySelectorAll(".wb10-trk").forEach(b => {
      b.onclick = () => { if (s.track !== b.dataset.trk) s.generated = false; s.track = b.dataset.trk; rerender(); };
    });
    const g = container.querySelector("#wb10GenBtn");
    if (g) g.onclick = () => { s.generated = true; markLabDone(labId); rerender(); };
  }
}
