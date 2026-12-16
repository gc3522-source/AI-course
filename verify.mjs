import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(__dirname, "index.html");

let failures = 0;
function check(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    failures++;
  } else {
    console.log(`PASS: ${msg}`);
  }
}

check(fs.existsSync(htmlPath), "index.html exists");
const html = fs.readFileSync(htmlPath, "utf8");

check(!html.includes("/*__INLINE_CSS__*/") && !html.includes("/*__INLINE_JS__*/"), "All build placeholders replaced");
check(!html.includes("<pre class=\"mermaid\">"), "Zero unrendered mermaid pre blocks");

const emojiMatch = html.match(/[\u{1F300}-\u{1FAFF}\u{26A1}\u{2728}]/u);
check(!emojiMatch, `Zero decorative color emojis in UI or content${emojiMatch ? ` (found: ${emojiMatch[0]})` : ""}`);

check(html.includes("#F5F2EB") && html.includes("#46695B") && html.includes("#A85741") && html.includes("--ochre-ink"), "Pinterest Linen, Eucalyptus Sage, Terracotta & AA Ochre tokens active");
check(html.includes("stroke=\"var(--bg-paper)\""), "Dark-mode safe checkCircle stroke active");
check(html.includes("class=\"sidebar-backdrop\""), "Mobile sidebar drawer backdrop present");
check(html.includes("class=\"reading-hairline\""), "Topbar lesson reading-progress hairline present");
check(html.includes("// --- src/visual_kit.js ---") && html.includes("// --- src/data/visual_lessons/_init.js ---"), "Visual Kit and VISUAL_LESSONS data are bundled");
const stripPre = s => s.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/g, "");

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
check(!!scriptMatch, "Inline script bundle found");

if (scriptMatch) {
  const jsCode = scriptMatch[1];
  try {
    new vm.Script(jsCode, { filename: "index.html#js" });
    check(true, "JavaScript compiles with zero syntax errors");
  } catch (e) {
    check(false, `JS syntax error: ${e.message}`);
  }

  const els = {};
  const makeEl = (id = "") => ({
    id,
    textContent: "",
    innerHTML: "",
    hidden: false,
    value: "",
    title: "",
    dataset: {},
    style: {},
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {},
    removeAttribute() {},
    getAttribute() { return null; },
    addEventListener() {},
    getBoundingClientRect() { return { top: 0 }; },
    scrollIntoView() {},
    querySelector() { return makeEl(); },
    querySelectorAll() { return []; },
    showModal() {},
    close() {},
    focus() {},
    setSelectionRange() {},
    select() {},
    remove() {},
    click() {}
  });

  const sandbox = {
    console,
    setTimeout: () => 1,
    clearTimeout: () => {},
    CSS: { escape: s => s },
    localStorage: {
      store: {},
      getItem(k) { return this.store[k] || null; },
      setItem(k, v) { this.store[k] = String(v); }
    },
    navigator: { clipboard: { writeText: async () => {} } },
    window: { scrollTo() {}, scrollY: 0, innerHeight: 900, innerWidth: 1366, addEventListener() {}, matchMedia: () => ({ matches: false }) },
    URL: { createObjectURL: () => "blob:1", revokeObjectURL: () => {} },
    Blob: class {},
    document: {
      activeElement: null,
      documentElement: { ...makeEl("html"), scrollHeight: 2400 },
      body: { appendChild() {} },
      createElement: t => makeEl(t),
      execCommand: () => true,
      getElementById(id) {
        if (!els[id]) els[id] = makeEl(id);
        return els[id];
      },
      querySelector() { return null; },
      querySelectorAll() { return []; }
    }
  };

  try {
    vm.runInNewContext(
      jsCode + "\n;globalThis.__EXP = { COURSE_MODULES, FLAT_LESSONS, INTERVIEW_SCENARIOS, STARTER_TEMPLATES, COURSE_GLOSSARY, STATE, renderAll, renderWorkbench, openLesson, VISUAL_LESSONS: typeof VISUAL_LESSONS !== 'undefined' ? VISUAL_LESSONS : null, KIT: typeof renderVisual === 'function' ? { renderVisual, vkEval, vkParseExpr, VK_KINDS, VK_SAMPLES } : null, checkpointOrder: typeof checkpointOrder === 'function' ? checkpointOrder : null };",
      sandbox
    );
    const exp = sandbox.__EXP;
    check(exp.COURSE_MODULES.length === 10, `10 research-backed modules present (got ${exp.COURSE_MODULES.length})`);
    check(exp.FLAT_LESSONS.length === 30, `30 individual lessons present (got ${exp.FLAT_LESSONS.length})`);

    let labCount = 0;
    let rawBacktickLeaks = 0;
    let proseTablesCount = 0;
    for (const item of exp.FLAT_LESSONS) {
      exp.openLesson(item.key);
      const dom = els["mainWorkspace"].innerHTML;
      check(dom.length > 1200, `Lesson ${item.key} renders complete editorial page`);
      // Strip <pre>...</pre> blocks and check that zero raw markdown backticks leaked into prose!
      const proseOnly = stripPre(dom);
      if (proseOnly.includes("`")) {
        console.error(`Raw backtick leak in Lesson ${item.key}`);
        rawBacktickLeaks++;
      }
      if (item.les.sections.some(s => s.bodyHtml.includes("clean-table"))) {
        proseTablesCount++;
      }
      if (item.les.labId) {
        labCount++;
        const wb = exp.renderWorkbench(item.les.labId, { completedLabs: {}, wbState: {} }, () => 0);
        check(wb.includes("workbench"), `Workbench '${item.les.labId}' renders valid diagnostic widget`);
      }
    }
    check(rawBacktickLeaks === 0, `Zero raw Markdown backtick leaks across all 30 rendered lesson pages (leaks: ${rawBacktickLeaks})`);
    check(proseTablesCount >= 7, `7+ lessons include visual prose comparison tables (got ${proseTablesCount})`);
    check(labCount === 10, `All 10 diagnostic module workbenches verified (got ${labCount})`);
    /* ---------- Visual Kit + visual-first lesson layout ---------- */
    const KIT = exp.KIT;
    check(!!KIT && !!exp.VISUAL_LESSONS, "Visual Kit loaded (renderVisual, safe parser) and VISUAL_LESSONS defined");
    const contractIcons = "document table database bolt brain clock dollar user users robot shield lock key search filter merge split chart bug check x alert loop gear terminal file folder branch play eye target scale flask cpu plug hook message list layers book sparkle cache compress trash undo map flag".split(" ");
    const iconSrc = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "src/icons.js"), "utf8") + ";ICONS");
    const missingIcons = contractIcons.filter(n => !iconSrc[n]);
    check(missingIcons.length === 0, `All ${contractIcons.length} contract icons exist in src/icons.js${missingIcons.length ? ` (missing: ${missingIcons.join(", ")})` : ""}`);
    if (KIT && exp.VISUAL_LESSONS) {
      const ev = (src, env = {}) => KIT.vkEval(src, env);
      const parserOk =
        ev("1 + 2 * 3") === 7 && ev("(1 + 2) * 3") === 9 && ev("2 ^ 3 ^ 2") === 512 && ev("-2 ^ 2") === -4 &&
        ev("a > 2 ? 10 : 20", { a: 3 }) === 10 && ev("min(4, b, 9) + max(1, 2)", { b: 1 }) === 3 &&
        ev("round(3.14159, 2)") === 3.14 && ev("x >= 5", { x: 5 }) === 1 && ev("x != 5", { x: 5 }) === 0 &&
        Math.abs(ev("log(exp(2))") - 2) < 1e-9 && ev("sqrt(16) + abs(-1) + floor(2.7) + ceil(0.2) + pow(2, 3)") === 16;
      check(parserOk, "Sim expression parser: precedence, ternary, comparisons and functions evaluate correctly");
      const rejects = ["alert(1)", "constructor", "a.b", "this", "1 +", "x = 2", "`1`", "a[0]", "1,000"].every(src => {
        try { ev(src, {}); return false; } catch (_) { return true; }
      });
      check(rejects, "Sim expression parser rejects code, property access and unknown names (no eval)");

      exp.STATE.view = "kit";
      exp.renderAll();
      const kitDom = els["mainWorkspace"].innerHTML;
      const missingKinds = KIT.VK_KINDS.filter(k => !kitDom.includes(`vk-k-${k}`));
      check(missingKinds.length === 0, `Kit gallery (#view=kit) renders every Visual kind${missingKinds.length ? ` (missing: ${missingKinds.join(", ")})` : ""}`);
      check(!stripPre(kitDom).includes("`"), "Zero raw backtick leaks in the kit gallery");
      check(kitDom.includes("vk-recap") && kitDom.includes("vk-terms") && kitDom.includes("vk-fold"), "Kit gallery shows recap tiles, jargon buster and details fold");

      // the visual-first layout must work even before content lands: borrow a lesson without an entry
      const VL = exp.VISUAL_LESSONS;
      const probe = exp.FLAT_LESSONS.find(x => !VL[x.key]);
      const sample = id => KIT.VK_SAMPLES.find(s => s.id === id).visual;
      if (probe) {
        VL[probe.key] = {
          goal: "Probe goal", hook: "Probe hook", bigPicture: sample("flow-row"),
          concepts: [
            { title: "A", headline: "Probe A", visual: sample("layers-v"), example: { ...sample("table"), title: "Rows" }, analogy: "Like a probe.", pitfall: "Probe pitfall.", sectionIdx: 0 },
            { title: "B", headline: "Probe B", visual: sample("sim-rich"), example: { ...sample("code"), title: "Code" } }
          ],
          tryIt: sample("classify"), terms: [{ term: "probe", plain: "a test" }, { term: "kit", plain: "renderers" }],
          tips: { analyst: "Probe analyst tip.", builder: "Probe builder tip." },
          recap: [{ icon: "check", text: "One" }, { icon: "brain", text: "Two" }, { icon: "flag", text: "Three" }]
        };
      }
      exp.STATE.readingMode = "visual";
      exp.STATE.lens = "all";
      let vlPages = 0;
      let vlProblems = [];
      for (const item of exp.FLAT_LESSONS) {
        exp.openLesson(item.key);
        const dom = els["mainWorkspace"].innerHTML;
        if (!dom.includes('id="textModeBtn"') || /Visual Mode|Full Read/.test(dom)) vlProblems.push(`${item.key}: missing "Show all text" toggle or old mode switch present`);
        if (VL[item.key]) {
          vlPages++;
          const entry = VL[item.key];
          const nConcepts = (entry.concepts || []).length;
          const cards = (dom.match(/class="vl-card vl-concept/g) || []).length;
          if (cards !== nConcepts) vlProblems.push(`${item.key}: ${cards} concept cards for ${nConcepts} concepts`);
          if (/visual-brief-card|visual-flow-strip|before-after-grid|visuals\/m\d+\.jpg|arch-figure/.test(dom)) vlProblems.push(`${item.key}: old visual card / JPG / diagram still rendered`);
          if (!dom.includes("vk-recap") || !dom.includes("vl-goal")) vlProblems.push(`${item.key}: goal or recap missing`);
          if (stripPre(dom).includes("`")) vlProblems.push(`${item.key}: raw backtick leak`);
          if (item.les.codeTabs && !dom.includes("Show the full code")) vlProblems.push(`${item.key}: code tabs are not folded behind "Show the full code"`);
          if (item.les.labId && !dom.includes('id="sec-workbench"')) vlProblems.push(`${item.key}: lab workbench slot missing`);
          if (!dom.includes('id="sec-checkpoint"')) vlProblems.push(`${item.key}: knowledge check missing`);
        }
      }
      check(vlPages > 0 && vlProblems.length === 0, `Visual-first layout renders for ${vlPages} lesson(s); fallback + toggle OK on all 30${vlProblems.length ? `\n   ${vlProblems.slice(0, 8).join("\n   ")}` : ""}`);

      const fullKey = probe ? probe.key : exp.FLAT_LESSONS.find(x => VL[x.key]).key;
      exp.STATE.readingMode = "full";
      exp.openLesson(fullKey);
      const fullDom = els["mainWorkspace"].innerHTML;
      const folds = (fullDom.match(/<details class="vk-fold[^"]*" data-vk-fold="[^"]*"( open)?/g) || []);
      check(folds.length > 0 && folds.every(f => f.endsWith(" open")), `"Show all text" opens every details fold (${folds.length} folds)`);
      exp.STATE.readingMode = "visual";
      exp.openLesson(fullKey);
      const visDom = els["mainWorkspace"].innerHTML;
      check(/data-vk-fold="[^"]*\/c0\/details"(?! open)/.test(visDom), "Visual-first mode keeps \"Read the details\" folded");
      if (probe) delete VL[probe.key];
    }

    // Fix round 3 gates: quiz shuffle, lab/lesson consistency, kit layout rules
    {
      const order = exp.checkpointOrder;
      const posCount = {};
      const shuffleProblems = [];
      if (!order) shuffleProblems.push("checkpointOrder() missing");
      else for (const item of exp.FLAT_LESSONS) {
        const cp = item.les.checkpoint;
        if (!cp || !Array.isArray(cp.options)) continue;
        const o1 = order(item.les.id, cp.options.length);
        const o2 = order(item.les.id, cp.options.length);
        if (o1.join() !== o2.join() || [...o1].sort().join() !== cp.options.map((_, i) => i).join()) shuffleProblems.push(`${item.key}: order is not a stable permutation`);
        exp.openLesson(item.key);
        const shown = (els["mainWorkspace"].innerHTML.match(/class="radio-opt cp-opt[^"]*" data-focus-key="[^"]*" data-oi="(\d+)"/g) || []).map(m => Number(m.match(/data-oi="(\d+)"/)[1]));
        if (shown.join() !== o1.join()) shuffleProblems.push(`${item.key}: rendered options ${shown.join()} do not follow ${o1.join()}`);
        const pos = o1.indexOf(cp.answerIdx);
        posCount[pos] = (posCount[pos] || 0) + 1;
      }
      const maxShare = Math.max(0, ...Object.values(posCount)) / Math.max(1, exp.FLAT_LESSONS.length);
      check(shuffleProblems.length === 0 && maxShare <= 0.6, `Knowledge-check options use a stable per-lesson shuffle and the right answer is spread out (positions ${JSON.stringify(posCount)})${shuffleProblems.length ? "\n   " + shuffleProblems.slice(0, 6).join("\n   ") : ""}`);

      const wb2 = exp.renderWorkbench("wb-unstructured-extract", { completedLabs: {}, wbState: {} }, () => 0);
      const tck403 = "Our office is closing next month, so we will not renew.";
      const vl22 = exp.VISUAL_LESSONS ? JSON.stringify(exp.VISUAL_LESSONS["2.2"] || {}) : "";
      check(wb2.includes(tck403) && vl22.includes(tck403), "Lab 2.3 and lesson 2.2 show the same TCK-403 ticket text");
      const toks = m6 => {
        const html = exp.renderWorkbench("wb-context-steering", { completedLabs: {}, wbState: { m6 } }, () => 0);
        const m = html.match(/([\d,]+) \/ 200,000 tok/);
        return m ? Number(m[1].replace(/,/g, "")) : NaN;
      };
      const base = { tier3Skills: true, trimMcp: true, rewindDeadEnd: true, stripRulesTrap: false };
      const dTok = toks({ ...base, directedCompact: true, bareCompactTrap: false });
      const bTok = toks({ ...base, directedCompact: false, bareCompactTrap: true });
      check(Number.isFinite(dTok) && dTok === bTok && dTok <= 10000, `Lab 6.3: directed and bare /compact free the same space (${dTok} vs ${bTok} tokens), and the best path meets the 5% target`);

      if (KIT) {
        const tbl = (cols, rows) => ({ kind: "table", columns: cols, rows });
        const tf = KIT.renderVisual({ kind: "transform", before: tbl(["account", "reason"], [["A-22", "pricing"]]), op: { label: "JOIN" }, after: tbl(["reason", "accounts", "lost ARR"], [["competitor_switch", "A-17 + A-31", "$48,000"]]) }, "verify/tf");
        const code = KIT.renderVisual({ kind: "code", lang: "python", code: "def f():\n    return 1" }, "verify/code");
        check(tf.includes("vk-tf--stack") && tf.includes("competitor_<wbr>switch") && code.includes("--ind:4"), "Kit: 3-column wide transforms stack, snake_case cells can wrap, code lines carry a hanging indent");
      }
    }

    const vres = spawnSync(process.execPath, [path.join(__dirname, "tools/validate-visuals.mjs"), "--quiet"], { encoding: "utf8" });
    check(vres.status === 0, `tools/validate-visuals.mjs passes (no schema errors in VISUAL_LESSONS / LESSON_VIDEOS / kit samples)${vres.status === 0 ? "" : "\n" + (vres.stdout + vres.stderr).split("\n").filter(l => /ERROR|FATAL/.test(l)).slice(0, 12).join("\n")}`);

    check(exp.INTERVIEW_SCENARIOS.length === 20, `20 interview scenarios present including Causal, PDF, Fuzzy & BI Copilot (got ${exp.INTERVIEW_SCENARIOS.length})`);
    check(exp.STARTER_TEMPLATES.length === 7, `7 starter templates present`);
    check(exp.COURSE_GLOSSARY.length >= 34, `34+ glossary terms present (got ${exp.COURSE_GLOSSARY.length})`);

    const hooksTpl = exp.STARTER_TEMPLATES.find(t => t.id === "st-hooks-json");
    const parsedHooks = JSON.parse(hooksTpl.code);
    check(!!(parsedHooks.hooks?.PreToolUse && parsedHooks.hooks?.Stop), "Starter .claude/settings.json parses as valid JSON");

    for (const vw of ["lesson", "overview", "interview", "reference", "kit"]) {
      exp.STATE.view = vw;
      exp.renderAll();
      const vDom = els["mainWorkspace"].innerHTML;
      check(vDom.length > 1500, `Top-level view '${vw}' renders cleanly`);
      const vProse = stripPre(vDom);
      check(!vProse.includes("`"), `Zero raw backtick leaks in top-level view '${vw}'`);
    }
  } catch (err) {
    check(false, `Runtime error: ${err.stack || err.message}`);
  }
}

if (failures > 0) {
  console.error(`\nVerification FAILED with ${failures} error(s).`);
  process.exit(1);
} else {
  console.log(`\nALL DETERMINISTIC GATES PASSED!`);
}
