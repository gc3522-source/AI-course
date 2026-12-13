import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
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
      jsCode + "\n;globalThis.__EXP = { COURSE_MODULES, FLAT_LESSONS, INTERVIEW_SCENARIOS, STARTER_TEMPLATES, COURSE_GLOSSARY, STATE, renderAll, renderWorkbench, openLesson };",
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
      const proseOnly = dom.replace(/<pre>[\s\S]*?<\/pre>/g, "");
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
    check(exp.INTERVIEW_SCENARIOS.length === 20, `20 interview scenarios present including Causal, PDF, Fuzzy & BI Copilot (got ${exp.INTERVIEW_SCENARIOS.length})`);
    check(exp.STARTER_TEMPLATES.length === 7, `7 starter templates present`);
    check(exp.COURSE_GLOSSARY.length >= 34, `34+ glossary terms present (got ${exp.COURSE_GLOSSARY.length})`);

    const hooksTpl = exp.STARTER_TEMPLATES.find(t => t.id === "st-hooks-json");
    const parsedHooks = JSON.parse(hooksTpl.code);
    check(!!(parsedHooks.hooks?.PreToolUse && parsedHooks.hooks?.Stop), "Starter .claude/settings.json parses as valid JSON");

    for (const vw of ["lesson", "overview", "interview", "reference"]) {
      exp.STATE.view = vw;
      exp.renderAll();
      const vDom = els["mainWorkspace"].innerHTML;
      check(vDom.length > 1500, `Top-level view '${vw}' renders cleanly`);
      const vProse = vDom.replace(/<pre>[\s\S]*?<\/pre>/g, "");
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
