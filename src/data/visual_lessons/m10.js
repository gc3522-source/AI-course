/* Module 10 visual lessons: portfolio capstones, executive triage & the 3-beat interview pitch.
 * Schema: docs/VISUAL_CONTRACT.md · validate: node tools/validate-visuals.mjs --lessons 10.1,10.2,10.3 */

/* 10.1 c4: the Track B repo, file by file */
const L101_REPO_SVG = `<svg viewBox='0 0 720 340' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='14' y='30' font-size='16' font-weight='700' font-family='ui-monospace, Menlo, monospace'>capstone-repo/</text>
  <path class='vk-line' d='M24 40 V320 M24 64 H38 M24 96 H38 M24 128 H38 M24 160 H38 M24 288 H38 M24 320 H38'/>
  <path class='vk-line' d='M56 172 V256 M56 192 H70 M56 224 H70 M56 256 H70'/>
  <path class='vk-line' d='M135 64 H334 M135 96 H334 M288 128 H334 M203 192 H334 M320 224 H334 M275 256 H334 M306 288 H334 M297 320 H334' stroke-dasharray='2 6'/>
  <text class='vk-t' x='46' y='69' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>CLAUDE.md</text>
  <text class='vk-t' x='46' y='101' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>.mcp.json</text>
  <text class='vk-t' x='46' y='133' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>metrics_semantic_layer.yml</text>
  <text class='vk-t-muted' x='46' y='165' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>.claude/</text>
  <text class='vk-t' x='78' y='197' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>settings.json</text>
  <text class='vk-t' x='78' y='229' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>skills/data-audit/SKILL.md</text>
  <text class='vk-t' x='78' y='261' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>agents/data-critic.md</text>
  <text class='vk-t' x='46' y='293' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>tests/test_verify_metrics.py</text>
  <text class='vk-t' x='46' y='325' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>.github/workflows/evals.yml</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='340' y='49' width='370' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-violet' x='358' y='69' font-size='15' font-weight='600'>Team rules, read every session</text>
  <rect class='vk-f-soft-info vk-s-info' x='340' y='81' width='370' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-info' x='358' y='101' font-size='15' font-weight='600'>Connects Claude to DuckDB (MCP)</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='340' y='113' width='370' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-teal' x='358' y='133' font-size='15' font-weight='600'>One certified formula per metric</text>
  <text class='vk-t-muted' x='358' y='165' font-size='14'>Claude Code reads this folder</text>
  <rect class='vk-f-soft-warn vk-s-warn' x='340' y='177' width='370' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-warn' x='358' y='197' font-size='15' font-weight='600'>Hooks: block risky steps, run tests</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='340' y='209' width='370' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-primary' x='358' y='229' font-size='15' font-weight='600'>Skill: how to profile a new table</text>
  <rect class='vk-f-soft-pink vk-s-pink' x='340' y='241' width='370' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-pink' x='358' y='261' font-size='15' font-weight='600'>Subagent: fresh-eyes reviewer</text>
  <rect class='vk-f-soft-neutral' x='340' y='273' width='370' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t' x='358' y='293' font-size='15' font-weight='600'>20 tests the Stop hook runs</text>
  <rect class='vk-f-soft-neutral' x='340' y='305' width='370' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t' x='358' y='325' font-size='15' font-weight='600'>Runs the tests on every push</text>
</svg>`;

/* 10.2 c1: a late warehouse load makes a normal week look 12% down */
const L102_LOAD_SVG = `<svg viewBox='0 0 720 320' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='16' y='30' font-size='20' font-weight='700'>This week: $616k</text>
  <text class='vk-t-bad' x='16' y='56' font-size='16' font-weight='700'>vs $700k last week = -12%</text>
  <text class='vk-t-muted' x='440' y='100' font-size='14'>A normal day: about $100k</text>
  <text class='vk-t' x='16' y='97' font-size='15'>Mon</text>
  <text class='vk-t' x='16' y='131' font-size='15'>Tue</text>
  <text class='vk-t' x='16' y='165' font-size='15'>Wed</text>
  <text class='vk-t' x='16' y='199' font-size='15'>Thu</text>
  <text class='vk-t' x='16' y='233' font-size='15'>Fri</text>
  <text class='vk-t' x='16' y='267' font-size='15'>Sat</text>
  <text class='vk-t-bad' x='16' y='301' font-size='15' font-weight='700'>Sun</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='64' y='80' width='294' height='24' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='64' y='114' width='306' height='24' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='64' y='148' width='303' height='24' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='64' y='182' width='297' height='24' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='64' y='216' width='312' height='24' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='64' y='250' width='288' height='24' rx='5' stroke-width='1.5'/>
  <rect class='vk-s-bad' x='64' y='284' width='300' height='24' rx='5' fill='none' stroke-width='2' stroke-dasharray='6 5'/>
  <rect class='vk-f-soft-bad vk-s-bad' x='64' y='284' width='48' height='24' rx='5' stroke-width='2'/>
  <text class='vk-t-muted' x='366' y='97' font-size='14'>$98k</text>
  <text class='vk-t-muted' x='378' y='131' font-size='14'>$102k</text>
  <text class='vk-t-muted' x='375' y='165' font-size='14'>$101k</text>
  <text class='vk-t-muted' x='369' y='199' font-size='14'>$99k</text>
  <text class='vk-t-muted' x='384' y='233' font-size='14'>$104k</text>
  <text class='vk-t-muted' x='360' y='267' font-size='14'>$96k</text>
  <text class='vk-t-bad' x='120' y='301' font-size='14' font-weight='700'>$16k</text>
  <text class='vk-t-bad' x='166' y='301' font-size='14'>rest not loaded yet</text>
  <rect class='vk-f-soft-warn vk-s-warn' x='430' y='244' width='280' height='68' rx='12' stroke-width='1.5'/>
  <text class='vk-t-warn' x='444' y='271' font-size='14' font-weight='700' font-family='ui-monospace, Menlo, monospace'>MAX(loaded_at) = Sun 08:02</text>
  <text class='vk-t-muted' x='444' y='296' font-size='14'>Hourly loads stopped on Sunday</text>
  <path class='vk-arrow' d='M428 296 H 376'/>
</svg>`;

/* 10.2 c2: the revenue metric tree, levers on the left, result on the right */
const L102_TREE_SVG = `<svg viewBox='0 0 720 326' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='12' y='10' width='300' height='86' rx='14'/>
  <text class='vk-t' x='30' y='44' font-size='16' font-weight='700'>Sessions</text>
  <text class='vk-t' x='30' y='74' font-size='16'>200k → 198k</text>
  <text class='vk-t-muted' x='294' y='62' text-anchor='end' font-size='22' font-weight='700'>-1%</text>
  <text class='vk-t-muted' x='162' y='116' text-anchor='middle' font-size='22' font-weight='700'>×</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='12' y='120' width='300' height='86' rx='14' stroke-width='3'/>
  <text class='vk-t' x='30' y='154' font-size='16' font-weight='700'>Conversion rate</text>
  <text class='vk-t' x='30' y='184' font-size='16'>2.50% → 2.20%</text>
  <text class='vk-t-bad' x='294' y='172' text-anchor='end' font-size='22' font-weight='700'>-12%</text>
  <text class='vk-t-muted' x='162' y='226' text-anchor='middle' font-size='22' font-weight='700'>×</text>
  <rect class='vk-paper' x='12' y='230' width='300' height='86' rx='14'/>
  <text class='vk-t' x='30' y='264' font-size='16' font-weight='700'>Avg order value</text>
  <text class='vk-t' x='30' y='294' font-size='16'>$140 → $141.40</text>
  <text class='vk-t-muted' x='294' y='282' text-anchor='end' font-size='22' font-weight='700'>+1%</text>
  <path class='vk-line' d='M322 20 H336 V306 H322'/>
  <path class='vk-arrow' d='M338 163 H 410'/>
  <text class='vk-t-muted' x='374' y='152' text-anchor='middle' font-size='14'>equals</text>
  <rect class='vk-f-soft-good vk-s-good' x='414' y='24' width='294' height='52' rx='14' stroke-width='1.5'/>
  <text class='vk-t-good' x='561' y='46' text-anchor='middle' font-size='15' font-weight='700'>All 4 data checks passed</text>
  <text class='vk-t-good' x='561' y='66' text-anchor='middle' font-size='14'>so the drop is real</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='414' y='98' width='294' height='130' rx='14' stroke-width='2'/>
  <text class='vk-t' x='561' y='134' text-anchor='middle' font-size='17' font-weight='700'>Weekly revenue</text>
  <text class='vk-t' x='561' y='168' text-anchor='middle' font-size='18'>$700k → $616k</text>
  <text class='vk-t-bad' x='561' y='208' text-anchor='middle' font-size='24' font-weight='700'>-12%</text>
  <text class='vk-t-bad' x='561' y='262' text-anchor='middle' font-size='15' font-weight='700'>Only conversion moved 12%</text>
</svg>`;

/* 10.1 c4 (phones): each file name on its own line, its job in a pill right below */
const L101_REPO_SVG_NARROW = `<svg viewBox='0 0 360 590' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='12' y='26' font-size='17' font-weight='700' font-family='ui-monospace, Menlo, monospace'>capstone-repo/</text>
  <text class='vk-t' x='14' y='58' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>CLAUDE.md</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='14' y='66' width='334' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-violet' x='30' y='86' font-size='15' font-weight='600'>Team rules, read every session</text>
  <text class='vk-t' x='14' y='122' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>.mcp.json</text>
  <rect class='vk-f-soft-info vk-s-info' x='14' y='130' width='334' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-info' x='30' y='150' font-size='15' font-weight='600'>Connects Claude to DuckDB (MCP)</text>
  <text class='vk-t' x='14' y='186' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>metrics_semantic_layer.yml</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='14' y='194' width='334' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-teal' x='30' y='214' font-size='15' font-weight='600'>One certified formula per metric</text>
  <text class='vk-t-muted' x='14' y='252' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>.claude/</text>
  <text class='vk-t-muted' x='104' y='252' font-size='14'>Claude Code reads this folder</text>
  <path class='vk-line' d='M22 260 V446'/>
  <text class='vk-t' x='34' y='280' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>settings.json</text>
  <rect class='vk-f-soft-warn vk-s-warn' x='34' y='288' width='314' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-warn' x='50' y='308' font-size='15' font-weight='600'>Hooks: block risky steps, run tests</text>
  <text class='vk-t' x='34' y='344' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>skills/data-audit/SKILL.md</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='34' y='352' width='314' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-primary' x='50' y='372' font-size='15' font-weight='600'>Skill: how to profile a new table</text>
  <text class='vk-t' x='34' y='408' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>agents/data-critic.md</text>
  <rect class='vk-f-soft-pink vk-s-pink' x='34' y='416' width='314' height='30' rx='15' stroke-width='1.2'/>
  <text class='vk-t-pink' x='50' y='436' font-size='15' font-weight='600'>Subagent: fresh-eyes reviewer</text>
  <text class='vk-t' x='14' y='474' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>tests/test_verify_metrics.py</text>
  <rect class='vk-f-soft-neutral' x='14' y='482' width='334' height='30' rx='15'/>
  <text class='vk-t' x='30' y='502' font-size='15' font-weight='600'>20 tests the Stop hook runs</text>
  <text class='vk-t' x='14' y='538' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>.github/workflows/evals.yml</text>
  <rect class='vk-f-soft-neutral' x='14' y='546' width='334' height='30' rx='15'/>
  <text class='vk-t' x='30' y='566' font-size='15' font-weight='600'>Runs the tests on every push</text>
</svg>`;

/* 10.2 c1 (phones): the same 7 days as horizontal bars, the load timestamp below */
const L102_LOAD_SVG_NARROW = `<svg viewBox='0 0 360 480' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='12' y='30' font-size='20' font-weight='700'>This week: $616k</text>
  <text class='vk-t-bad' x='12' y='54' font-size='16' font-weight='700'>vs $700k last week = -12%</text>
  <text class='vk-t-muted' x='12' y='80' font-size='14'>A normal day: about $100k</text>
  <text class='vk-t' x='12' y='115' font-size='15'>Mon</text>
  <text class='vk-t' x='12' y='153' font-size='15'>Tue</text>
  <text class='vk-t' x='12' y='191' font-size='15'>Wed</text>
  <text class='vk-t' x='12' y='229' font-size='15'>Thu</text>
  <text class='vk-t' x='12' y='267' font-size='15'>Fri</text>
  <text class='vk-t' x='12' y='305' font-size='15'>Sat</text>
  <text class='vk-t-bad' x='12' y='343' font-size='15' font-weight='700'>Sun</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='56' y='96' width='216' height='26' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='56' y='134' width='224' height='26' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='56' y='172' width='222' height='26' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='56' y='210' width='218' height='26' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='56' y='248' width='229' height='26' rx='5' stroke-width='1.5'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='56' y='286' width='211' height='26' rx='5' stroke-width='1.5'/>
  <rect class='vk-s-bad' x='56' y='324' width='224' height='26' rx='5' fill='none' stroke-width='2' stroke-dasharray='6 5'/>
  <rect class='vk-f-soft-bad vk-s-bad' x='56' y='324' width='35' height='26' rx='5' stroke-width='2'/>
  <text class='vk-t-muted' x='278' y='115' font-size='14'>$98k</text>
  <text class='vk-t-muted' x='286' y='153' font-size='14'>$102k</text>
  <text class='vk-t-muted' x='284' y='191' font-size='14'>$101k</text>
  <text class='vk-t-muted' x='280' y='229' font-size='14'>$99k</text>
  <text class='vk-t-muted' x='291' y='267' font-size='14'>$104k</text>
  <text class='vk-t-muted' x='273' y='305' font-size='14'>$96k</text>
  <text class='vk-t-bad' x='98' y='343' font-size='14' font-weight='700'>$16k</text>
  <text class='vk-t-bad' x='140' y='343' font-size='14'>not loaded yet</text>
  <path class='vk-arrow' d='M120 392 V 358'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='12' y='394' width='336' height='72' rx='12' stroke-width='1.5'/>
  <text class='vk-t-warn' x='28' y='422' font-size='15' font-weight='700' font-family='ui-monospace, Menlo, monospace'>MAX(loaded_at) = Sun 08:02</text>
  <text class='vk-t-muted' x='28' y='448' font-size='14'>Hourly loads stopped on Sunday</text>
</svg>`;

/* 10.2 c2 (phones): levers stacked, then the result */
const L102_TREE_SVG_NARROW = `<svg viewBox='0 0 360 590' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-good vk-s-good' x='12' y='8' width='336' height='36' rx='18' stroke-width='1.5'/>
  <text class='vk-t-good' x='180' y='32' text-anchor='middle' font-size='15' font-weight='700'>All 4 data checks passed: drop is real</text>
  <rect class='vk-paper' x='12' y='58' width='336' height='80' rx='14'/>
  <text class='vk-t' x='30' y='90' font-size='16' font-weight='700'>Sessions</text>
  <text class='vk-t' x='30' y='120' font-size='16'>200k → 198k</text>
  <text class='vk-t-muted' x='330' y='108' text-anchor='end' font-size='22' font-weight='700'>-1%</text>
  <text class='vk-t-muted' x='180' y='160' text-anchor='middle' font-size='22' font-weight='700'>×</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='12' y='166' width='336' height='80' rx='14' stroke-width='3'/>
  <text class='vk-t' x='30' y='198' font-size='16' font-weight='700'>Conversion rate</text>
  <text class='vk-t' x='30' y='228' font-size='16'>2.50% → 2.20%</text>
  <text class='vk-t-bad' x='330' y='216' text-anchor='end' font-size='22' font-weight='700'>-12%</text>
  <text class='vk-t-muted' x='180' y='268' text-anchor='middle' font-size='22' font-weight='700'>×</text>
  <rect class='vk-paper' x='12' y='274' width='336' height='80' rx='14'/>
  <text class='vk-t' x='30' y='306' font-size='16' font-weight='700'>Avg order value</text>
  <text class='vk-t' x='30' y='336' font-size='16'>$140 → $141.40</text>
  <text class='vk-t-muted' x='330' y='324' text-anchor='end' font-size='22' font-weight='700'>+1%</text>
  <path class='vk-arrow' d='M180 362 V 402'/>
  <text class='vk-t-muted' x='192' y='388' font-size='14'>equals</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='12' y='408' width='336' height='124' rx='14' stroke-width='2'/>
  <text class='vk-t' x='180' y='440' text-anchor='middle' font-size='17' font-weight='700'>Weekly revenue</text>
  <text class='vk-t' x='180' y='472' text-anchor='middle' font-size='18'>$700k → $616k</text>
  <text class='vk-t-bad' x='180' y='512' text-anchor='middle' font-size='24' font-weight='700'>-12%</text>
  <text class='vk-t-bad' x='180' y='566' text-anchor='middle' font-size='16' font-weight='700'>Only conversion moved 12%</text>
</svg>`;

/* ------------------------------------------------------------------ 10.1 */
VISUAL_LESSONS["10.1"] = {
  goal: "Pick a capstone track and build one project that proves its numbers are right, not just pretty.",
  hook: "Two applicants. One shows 15 AI-made charts. The other shows a $0.00 reconciliation and 20 passing tests. Who gets the interview?",
  terms: [
    { term: "capstone", plain: "one final project that combines everything you learned" },
    { term: "synthetic data", plain: "fake but realistic data you generate, so no real customer is exposed" },
    { term: "reconcile", plain: "prove two totals match exactly, to the cent" },
    { term: "grain", plain: "what one row means: one order, one day, one ticket" },
    { term: "eval suite", plain: "a set of automatic tests that grade AI output" },
    { term: "hook", plain: "a script Claude Code runs automatically at a set moment" }
  ],
  bigPicture: {
    kind: "flow", layout: "row", title: "One pipeline, two ways to build it",
    nodes: [
      { id: "data", label: "Messy data", sub: "orders + 300 tickets", icon: "database", tone: "info" },
      { id: "extract", label: "Extract", sub: "tickets become rows", icon: "sparkle", tone: "violet" },
      { id: "metrics", label: "Safe metrics", sub: "nothing double counted", icon: "table", tone: "teal" },
      { id: "verify", label: "Verify", sub: "checks and tests", icon: "check", tone: "warn" },
      { id: "brief", label: "Decision brief", sub: "3 bullets", icon: "flag", tone: "primary" }
    ],
    steps: [
      { focus: ["data", "extract", "metrics", "verify", "brief"], say: "Both tracks build the same pipeline: messy data goes in, a checked business decision comes out." },
      { focus: ["data"], say: "Generate 5,000 fake but realistic SaaS orders and 300 cancellation tickets. No real customer is exposed." },
      { focus: ["data", "extract"], say: "Turn each free-text ticket into a row: a churn reason from a fixed list, plus the exact quote as proof.", detail: "Track A: a claude.ai Project. Track B: a Python extractor that Claude Code builds and runs." },
      { focus: ["extract", "metrics"], say: "Compute churned ARR with SQL that cannot double count orders or drop empty months." },
      { focus: ["metrics", "verify"], say: "Prove it: totals match the raw export to $0.00 and every test passes.", detail: "Track A: a Reconcile_Check spreadsheet tab. Track B: pytest evals in GitHub Actions." },
      { focus: ["verify", "brief"], say: "Finish with 3 bullets a manager can act on: the cause, its size, the next step." }
    ],
    caption: "Track A needs no command line. Track B adds Claude Code automation. The proof at the end is what gets you hired."
  },
  concepts: [
    {
      title: "Proof beats volume",
      headline: "Hiring managers hire judgment. Show the checks that prove your numbers are right, not how many charts AI made.",
      visual: {
        kind: "compare", title: "Two portfolios, same weekend",
        left: {
          label: "Avoid", tone: "bad", title: "Lots of output, no proof",
          body: {
            kind: "table",
            columns: ["In the repo", "Proves"],
            rows: [
              ["Titanic notebook", "Follows a tutorial"],
              ["15 AI charts", "AI can draw"],
              ["Screenshots only", "Nothing checkable"]
            ],
            highlight: [{ row: 0, col: 1, tone: "bad" }, { row: 1, col: 1, tone: "bad" }, { row: 2, col: 1, tone: "bad" }]
          },
          note: "Looks busy, shows no judgment."
        },
        right: {
          label: "Do this", tone: "good", title: "One project, proven right",
          body: {
            kind: "table",
            columns: ["In the README", "Proves"],
            rows: [
              ["300 quoted tickets", "Text became data"],
              ["Reconcile: $0.00 off", "No double counting"],
              ["20 of 20 tests pass", "Stays right"]
            ],
            highlight: [{ row: 0, col: 1, tone: "good" }, { row: 1, col: 1, tone: "good" }, { row: 2, col: 1, tone: "good" }]
          },
          note: "Every line answers: how do you know?"
        },
        verdict: "Volume is cheap now that AI makes charts. Verified numbers are what a skeptical manager is looking for."
      },
      example: {
        kind: "code", lang: "markdown", title: "A README that proves itself",
        code: "# Why SaaS customers leave (synthetic data)\n5,000 orders, 300 cancellation tickets, 12 months\n\n## Findings\n- Price drives 41% of churned ARR ($74,800)\n- Missing features: 29% ($52,300)\n\n## How I know it is right\n- Reconcile_Check: dashboard = raw export, $0.00 diff\n- Calendar spine: beta month shows 0, not a gap\n- 300 of 300 reasons cite a verbatim quote\n- 20 of 20 eval tests pass in CI",
        notes: [
          { line: 4, text: "Lead with the finding a manager can act on.", tone: "info" },
          { line: 8, text: "The proof section: each line is a check anyone can re-run.", tone: "good" }
        ]
      },
      analogy: "Like a restaurant inspection: a pretty menu is nice, but the passed hygiene check is what earns trust.",
      pitfall: "Listing the tools you used (Claude, Tableau, DuckDB) instead of what you checked and what you found."
    },
    {
      title: "Track A: tickets become rows",
      headline: "Track A needs no command line: a claude.ai Project turns 300 cancellation tickets into rows you can join to revenue.",
      sectionIdx: 0,
      visual: {
        kind: "transform", stack: true, title: "Free text in, countable rows out",
        before: {
          kind: "table",
          columns: ["ticket", "customer wrote"],
          rows: [
            ["T-101", "Way too pricey for us"],
            ["T-102", "Sad: no Salesforce sync"],
            ["T-103", "Exports keep timing out"]
          ]
        },
        op: { label: "claude.ai Project", sub: "fixed reason list + quote", icon: "sparkle" },
        after: {
          kind: "table",
          columns: ["ticket", "reason", "quote"],
          rows: [
            ["T-101", "price", "\"too pricey\""],
            ["T-102", "missing_feature", "\"no Salesforce sync\""],
            ["T-103", "bugs", "\"Exports keep timing out\""]
          ],
          highlight: [{ row: 0, col: 1, tone: "violet" }, { row: 1, col: 1, tone: "violet" }, { row: 2, col: 1, tone: "violet" }]
        },
        caption: "The model may only pick price, missing_feature, bugs, competitor or other, and must copy its evidence word for word."
      },
      example: {
        kind: "bars", title: "Churned ARR by extracted reason", unit: "$",
        items: [
          { label: "price (96 tickets)", value: 74800, tone: "primary", note: "41% of all churned ARR" },
          { label: "missing_feature (81)", value: 52300, tone: "violet" },
          { label: "bugs (63)", value: 31500, tone: "warn" },
          { label: "competitor (42)", value: 18600, tone: "info" },
          { label: "other (18)", value: 5200, tone: "neutral" }
        ],
        caption: "All 300 tickets joined to ARR by account. Total churned ARR: $182,400. 'Why do customers leave?' now has a number."
      },
      analogy: "Like coding survey answers with a strict codebook, and pinning the exact quote next to every code.",
      pitfall: "Letting the model invent reason names. 'Pricing', 'price' and 'too expensive' become 3 buckets. Give it a fixed list."
    },
    {
      title: "Plant traps, then catch them",
      headline: "Build known traps into your fake data on purpose, then show each one being caught before it reaches a chart.",
      visual: {
        kind: "table", title: "Three traps worth planting",
        columns: ["Planted trap", "What it breaks", "How you catch it"],
        rows: [
          ["3 promo touches per order", "Revenue counted 3 times", "`ROW_NUMBER()` keeps 1 row"],
          ["Beta month, 0 signups", "Month vanishes from charts", "Calendar spine shows 0"],
          ["Order total repeated on 2 item rows", "Tableau SUM doubles it", "`{FIXED [order_id] : MAX([total])}`"]
        ],
        highlight: [{ row: 0, col: 1, tone: "bad" }, { row: 1, col: 1, tone: "bad" }, { row: 2, col: 1, tone: "bad" },
          { row: 0, col: 2, tone: "good" }, { row: 1, col: 2, tone: "good" }, { row: 2, col: 2, tone: "good" }],
        note: "A trap you planted and caught is a story you can tell in an interview."
      },
      example: {
        kind: "sim", title: "The Reconcile_Check tab",
        inputs: [
          { key: "share", label: "Orders with several promo touches", min: 0, max: 60, step: 5, value: 30, unit: "%" },
          { key: "touches", label: "Touches on each of those orders", min: 2, max: 5, step: 1, value: 3 }
        ],
        outputs: [
          { key: "raw", label: "Raw export total", expr: "412300", prefix: "$", decimals: 0, tone: "neutral" },
          { key: "dash", label: "Dashboard, naive join", expr: "raw * (1 + share / 100 * (touches - 1))", prefix: "$", decimals: 0, badIf: "> raw", goodIf: "== raw" },
          { key: "diff", label: "Reconcile difference", expr: "dash - raw", prefix: "$", decimals: 0, badIf: "> 0", goodIf: "== 0" }
        ],
        bars: [
          { label: "Raw export", expr: "raw", tone: "neutral", prefix: "$", decimals: 0 },
          { label: "Naive join", expr: "dash", tone: "bad", prefix: "$", decimals: 0 },
          { label: "ROW_NUMBER() first", expr: "raw", tone: "good", prefix: "$", decimals: 0 }
        ],
        presets: [
          { label: "No promo touches", values: { share: 0 } },
          { label: "This lesson", values: { share: 30, touches: 3 } },
          { label: "Promo-heavy", values: { share: 60, touches: 5 } }
        ],
        explain: "Assumes multi-touch orders are average size. Deduping with ROW_NUMBER() first always lands on the raw total. Anything above $0 means double counting."
      },
      analogy: "Like a fire drill: you start a pretend fire on purpose to prove the alarm really works.",
      pitfall: "Testing only on clean data. With no traps planted, your checks never fire, so they prove nothing."
    },
    {
      title: "Track B: a self-checking repo",
      headline: "Track B is a Claude Code repo with rules, a skill, hooks and tests. Failing tests send Claude back to fix them before finishing.",
      sectionIdx: 1,
      visual: {
        kind: "svg", title: "The Track B repo, file by file",
        svg: L101_REPO_SVG,
        svgNarrow: L101_REPO_SVG_NARROW,
        alt: "A repo tree: CLAUDE.md holds team rules; .mcp.json connects Claude to DuckDB; metrics_semantic_layer.yml holds certified formulas; .claude/settings.json holds hooks; .claude/skills/data-audit/SKILL.md explains table profiling; .claude/agents/data-critic.md is a reviewer subagent; tests/test_verify_metrics.py holds 20 tests; a GitHub Actions workflow runs them on every push.",
        caption: "Every file is something you learned in modules 6 to 9, now working together in one repo."
      },
      example: {
        kind: "flow", layout: "stack", title: "The Stop hook in action",
        nodes: [
          { id: "done", label: "Claude says done", sub: "churn SQL edited", icon: "robot", tone: "violet" },
          { id: "hook", label: "Stop hook runs", sub: "pytest: 2 of 20 fail", icon: "hook", tone: "warn" },
          { id: "block", label: "Exit code 2", sub: "Claude is sent back", icon: "x", tone: "bad" },
          { id: "fix", label: "Claude fixes it", sub: "re-runs pytest: 20 pass", icon: "gear", tone: "info" },
          { id: "rerun", label: "Stop allowed", sub: "one retry; CI checks again", icon: "check", tone: "good" }
        ],
        steps: [
          { focus: ["done", "hook", "block", "fix", "rerun"], say: "A Stop hook runs the tests when Claude tries to finish, and sends it back if any fail." },
          { focus: ["done"], say: "Claude finishes editing the churn SQL and tries to end its turn." },
          { focus: ["done", "hook"], say: "The Stop hook runs the test suite. 2 of 20 tests fail.", detail: "FAILED test_reconcile: dashboard $659,680 != raw $412,300" },
          { focus: ["hook", "block"], say: "The hook exits with code 2, so Claude Code blocks the stop and shows Claude the error.", detail: "Whatever the hook writes to stderr becomes Claude's feedback." },
          { focus: ["block", "fix"], say: "Claude reads the failure, dedupes orders with `ROW_NUMBER()` and runs pytest itself: 20 of 20 pass." },
          { focus: ["fix", "rerun"], say: "Claude tries to stop again. Now `stop_hook_active` is true, so the hook exits 0 and lets it finish.", detail: "That caps it at one retry. GitHub Actions re-runs all 20 tests on every push." }
        ]
      },
      analogy: "Like a teacher handing back a test with the wrong answers circled: you fix them before you hand it in again.",
      pitfall: "A Stop hook that never passes keeps Claude retrying: each fix attempt resets the 8-block cap. Exit 0 once `stop_hook_active` is true."
    }
  ],
  tryIt: {
    kind: "classify", title: "Hiring signal or just volume?",
    prompt: "A hiring manager skims your repo. Which of these makes them trust you?",
    buckets: [
      { id: "signal", label: "Hiring signal", tone: "good" },
      { id: "noise", label: "Just volume", tone: "bad" }
    ],
    items: [
      { text: "Dashboard total matches the raw export: $0.00 difference", bucket: "signal", why: "It proves no rows were double counted, and anyone can re-run the check." },
      { text: "15 AI-made charts from a clean CSV in 30 seconds", bucket: "noise", why: "Chart count shows speed, not judgment. Nothing proves the numbers are right." },
      { text: "Every extracted churn reason cites a quote from its ticket", bucket: "signal", why: "A reviewer can audit any row in seconds by reading the quote." },
      { text: "A notebook plotting Titanic survival", bucket: "noise", why: "A famous tutorial dataset. It shows you can follow steps, not solve a business problem." },
      { text: "The beta month shows 0 signups instead of vanishing", bucket: "signal", why: "A calendar spine caught a silent gap that most charts hide." },
      { text: "Chart screenshots only; the SQL is not shared", bucket: "noise", why: "Nothing can be checked, so nothing can be trusted." },
      { text: "20 eval tests run in GitHub Actions on every push", bucket: "signal", why: "It proves the project stays correct after every change, automatically." },
      { text: "A chat-with-PDF demo with no tests", bucket: "noise", why: "Easy to build, hard to trust: there is no evidence it answers correctly." }
    ]
  },
  tips: {
    analyst: "Track A needs no terminal: a claude.ai Project extracts the tickets, SQL builds the metrics and a spreadsheet Reconcile_Check tab proves the totals.",
    builder: "Pair up on one repo: the builder wires DuckDB, MCP, hooks and pytest; the analyst designs the KPIs, catches statistical traps and writes the brief."
  },
  recap: [
    { icon: "check", text: "Show proof: $0.00 reconciliation, quoted evidence and passing tests." },
    { icon: "table", text: "Track A: claude.ai, SQL and a spreadsheet. No command line needed." },
    { icon: "terminal", text: "Track B: a Claude Code repo; failing tests send Claude back to fix." }
  ]
};

/* ------------------------------------------------------------------ 10.2 */
VISUAL_LESSONS["10.2"] = {
  goal: "Calmly diagnose a sudden revenue drop in 45 minutes, then explain how you use AI in three beats.",
  hook: "9:15 AM, Slack from your VP: 'Revenue is down 12% this week. Have AI explain why before my 10:00.' What do you do first?",
  terms: [
    { term: "WoW", plain: "week over week: this week compared with last week" },
    { term: "data freshness", plain: "how recently new rows arrived in the warehouse" },
    { term: "metric tree", plain: "one number split into parts that multiply to make it" },
    { term: "conversion rate", plain: "share of visits that end in an order" },
    { term: "AOV", plain: "average order value: revenue divided by number of orders" },
    { term: "segment", plain: "a slice of traffic, like iOS app or desktop web" }
  ],
  bigPicture: {
    kind: "flow", layout: "row", title: "From 9:15 panic to a 10:00 answer",
    nodes: [
      { id: "check", label: "Check the data", sub: "9:15 to 9:25", icon: "database", tone: "info" },
      { id: "tree", label: "Split the metric", sub: "9:25 to 9:40", icon: "branch", tone: "violet" },
      { id: "slice", label: "Find the segment", sub: "9:40 to 9:50", icon: "filter", tone: "teal" },
      { id: "brief", label: "Write the brief", sub: "9:50 to 10:00", icon: "message", tone: "primary" }
    ],
    steps: [
      { focus: ["check", "tree", "slice", "brief"], say: "45 minutes, four blocks. Each block answers one question before the next one starts." },
      { focus: ["check"], say: "Is the drop even real? Check load times, equal date cutoffs, tracking and holidays.", detail: "SELECT MAX(loaded_at) FROM orders;" },
      { focus: ["check", "tree"], say: "Which lever moved? Revenue = sessions × conversion rate × average order value.", detail: "Conversion fell from 2.50% to 2.20% (-12%). The other two barely moved." },
      { focus: ["tree", "slice"], say: "Where did it move? Slice only conversion by device, channel, region and app version.", detail: "The iOS app holds 500 of the 594 lost orders (84%)." },
      { focus: ["slice", "brief"], say: "Reply with three bullets: the verified cause, the reconciled size and one action." }
    ],
    caption: "Never paste raw tables into AI and ask 'why?'. Each block narrows the search with exact numbers."
  },
  concepts: [
    {
      title: "First, is the drop real?",
      headline: "Many sudden morning drops are data problems: a late load, uneven date cutoffs or broken tracking. Rule those out first.",
      sectionIdx: 0,
      visual: {
        kind: "svg", title: "Suspect 1: Sunday only partly loaded",
        svg: L102_LOAD_SVG,
        svgNarrow: L102_LOAD_SVG_NARROW,
        alt: "Daily revenue bars for this week: Monday to Saturday each near $100k, Sunday only $16k with a dashed outline marked not yet loaded. MAX(loaded_at) shows Sunday 08:02. The week totals $616k versus $700k last week, which looks like -12%.",
        caption: "One possible cause: a late load. Sunday stops at 8 AM, so a normal week looks 12% down. The tabs below test it."
      },
      example: {
        kind: "scenarios", title: "Same -12%, two different Mondays",
        prompt: "Run the four checks. Flip between the two Mondays.",
        options: [
          {
            label: "Late load", tone: "warn",
            visual: {
              kind: "table",
              columns: ["Check", "What you find", "OK?"],
              rows: [
                ["Freshness", "Last load Sun 08:02", "no"],
                ["Same cutoffs", "Mon-Sun vs Mon-Sun", "yes"],
                ["Tracking", "Events look normal", "yes"],
                ["Holidays", "None either week", "yes"]
              ],
              highlight: [{ row: 0, tone: "bad", tag: "culprit" }]
            },
            verdict: "False alarm: sales are fine. Re-run the load and the week becomes $702k, up 0.3%."
          },
          {
            label: "Data is fine", tone: "good",
            visual: {
              kind: "table",
              columns: ["Check", "What you find", "OK?"],
              rows: [
                ["Freshness", "Last load Mon 09:02", "yes"],
                ["Same cutoffs", "Mon-Sun vs Mon-Sun", "yes"],
                ["Tracking", "Events look normal", "yes"],
                ["Holidays", "None either week", "yes"]
              ],
              highlight: [{ row: 0, col: 2, tone: "good" }, { row: 1, col: 2, tone: "good" }, { row: 2, col: 2, tone: "good" }, { row: 3, col: 2, tone: "good" }]
            },
            verdict: "Real drop: all 4 checks pass. Go to step 2 and split revenue into levers."
          }
        ]
      },
      analogy: "Like a doctor checking the thermometer works before diagnosing a fever.",
      pitfall: "Comparing this week so far with all of last week. A partial week always looks like a drop."
    },
    {
      title: "Split revenue into levers",
      headline: "Now suppose all 4 data checks pass: the -12% is real. Split revenue = sessions × conversion × order value to find the lever.",
      visual: {
        kind: "svg", title: "If the data is fine: which lever moved?",
        svg: L102_TREE_SVG,
        svgNarrow: L102_TREE_SVG_NARROW,
        alt: "All 4 data checks passed, so the drop is real. Metric tree: weekly revenue fell from $700k to $616k, -12%. It splits into sessions 200k to 198k (-1%), times conversion rate 2.50% to 2.20% (-12%, highlighted), times average order value $140 to $141.40 (+1%).",
        caption: "Only conversion moved by 12%. Traffic and basket size are flat, so stop guessing about marketing or pricing."
      },
      example: {
        kind: "sim", title: "Find the lever yourself",
        inputs: [
          { key: "sessions", label: "Sessions (thousands)", min: 150, max: 250, step: 1, value: 198 },
          { key: "conv", label: "Conversion rate", min: 1.5, max: 3.5, step: 0.05, value: 2.2, unit: "%", decimals: 2 },
          { key: "aov", label: "Average order value ($)", min: 100, max: 180, step: 0.1, value: 141.4, decimals: 2 }
        ],
        outputs: [
          { key: "rev", label: "Weekly revenue", expr: "sessions * 1000 * conv / 100 * aov", prefix: "$", decimals: 0 },
          { key: "chg", label: "Change vs last week", expr: "(rev / 700000 - 1) * 100", unit: "%", decimals: 1, badIf: "<= -5", goodIf: ">= 0" }
        ],
        bars: [
          { label: "Last week", expr: "700000", tone: "neutral", prefix: "$", decimals: 0 },
          { label: "This week", expr: "rev", tone: "primary", prefix: "$", decimals: 0 }
        ],
        presets: [
          { label: "Last week", values: { sessions: 200, conv: 2.5, aov: 140 } },
          { label: "This week", values: { sessions: 198, conv: 2.2, aov: 141.4 } },
          { label: "Traffic -12%", values: { sessions: 176, conv: 2.5, aov: 140 } }
        ],
        explain: "The levers multiply. Cut any one by 12% and revenue falls 12%, so measure each lever before guessing a cause."
      },
      analogy: "Like a cake that tastes off: check each ingredient separately instead of blaming the oven.",
      pitfall: "Slicing every metric by every dimension at once. Find the lever that moved first, then slice only that one."
    },
    {
      title: "Find the segment, then brief",
      headline: "Slice only the lever that moved by device, channel and app version. Look for one slice holding most of the drop.",
      visual: {
        kind: "bars", title: "Lost orders by segment (594 total)",
        items: [
          { label: "iOS app", value: 500, tone: "bad", note: "84% of the drop: conversion 3.0% to 2.0%" },
          { label: "Android app", value: 50, tone: "neutral" },
          { label: "Desktop web", value: 29, tone: "neutral" },
          { label: "Mobile web", value: 15, tone: "neutral" }
        ],
        caption: "Lost orders = this week's sessions × the fall in conversion. One slice explains 500 of 594."
      },
      example: {
        kind: "io", title: "From finding to a 3-bullet brief",
        input: { label: "The iOS slice", text: "Split by app version, same week:\nv5.1: 25,000 sessions, 3.0% conversion\nv5.2 (released Fri): 25,000 sessions, 1.0%\n\nOrder counts and revenue tie out to the raw orders export." },
        process: { label: "Write 3 bullets", icon: "pencil" },
        output: { label: "Slack reply at 9:58", tone: "good", text: "1. Cause: iOS app v5.2 checkout converts at 1.0% vs 3.0% on v5.1.\n2. Size: 500 of 594 lost orders, about $70k of the $84k drop. Reconciled to raw orders.\n3. Action: roll back v5.2 checkout today; re-check conversion at 9 AM tomorrow." }
      },
      analogy: "Like a power cut: find which street went dark before calling out the whole city's engineers.",
      pitfall: "Pasting every table into AI and asking 'why?'. You get plausible correlations, not a verified cause."
    },
    {
      title: "Framing, Speed, System",
      headline: "Asked how you use AI at work? Answer in 3 beats: you frame the problem, AI speeds the work, checks prove the result.",
      sectionIdx: 1,
      visual: {
        kind: "cards", title: "The 3-beat answer",
        items: [
          { icon: "target", title: "1. Framing", tag: "you own it", tone: "violet", points: ["Define the question and metric", "Agree the table grain", "Write down the exclusions"] },
          { icon: "zap", title: "2. Speed", tag: "AI helps", tone: "primary", points: ["Claude drafts SQL boilerplate", "Extracts reasons from tickets", "Profiles new tables fast"] },
          { icon: "shield", title: "3. System", tag: "checks prove it", tone: "teal", points: ["Row counts and totals asserted", "Calendar spines, mix-shift checks", "Nothing ships unchecked"] }
        ]
      },
      example: {
        kind: "compare", title: "Same question, two answers",
        left: {
          label: "Avoid", tone: "bad", title: "Tool-first answer",
          body: { kind: "text", text: "I paste the schema into an AI chat, run whatever SQL it returns and put the chart in Tableau." },
          note: "Sounds like blind trust in AI."
        },
        right: {
          label: "Do this", tone: "good", title: "Framing, Speed, System",
          body: { kind: "text", text: "I agree the metric and grain with finance first. Claude drafts the CTEs and tags ticket reasons. Every number passes row-count and reconciliation checks before anyone sees it." },
          note: "Judgment, speed and proof in 3 sentences."
        },
        verdict: "Lead with your judgment, show where AI saves time, and end with how you prove the result is right."
      },
      analogy: "Like a pilot with autopilot: the pilot plans the route, autopilot flies the long stretch, instruments confirm every step.",
      pitfall: "Claiming AI makes you '10x faster' with no proof. Name one check that caught a real AI mistake."
    }
  ],
  tryIt: {
    kind: "classify", title: "Which beat is this sentence?",
    prompt: "Sort each line from a candidate's answer into Framing, Speed or System.",
    buckets: [
      { id: "framing", label: "Framing", tone: "violet" },
      { id: "speed", label: "Speed", tone: "primary" },
      { id: "system", label: "System", tone: "teal" }
    ],
    items: [
      { text: "I agree the churn definition with finance before writing SQL.", bucket: "framing", why: "Deciding what to measure is human judgment. That is Framing." },
      { text: "Claude drafts the CTE boilerplate; I review every join.", bucket: "speed", why: "AI speeds up the typing while you still review it. That is Speed." },
      { text: "Tests fail if dashboard revenue differs from the raw export.", bucket: "system", why: "A mechanical check that runs every single time. That is System." },
      { text: "I write the table grain and exclusions into the prompt.", bucket: "framing", why: "You set the boundaries before AI starts. That is Framing." },
      { text: "Claude tags 300 cancellation tickets with a reason and quote.", bucket: "speed", why: "Bulk work AI does in minutes instead of days. That is Speed." },
      { text: "A calendar spine shows empty months as 0, not gaps.", bucket: "system", why: "A built-in guard against a silent data gap. That is System." },
      { text: "Claude profiles a new 40-column table for nulls and outliers.", bucket: "speed", why: "Fast exploration by AI that you then check. That is Speed." },
      { text: "SRM check blocks the A/B readout on a lopsided split.", bucket: "system", why: "An automatic statistical gate. That is System." }
    ]
  },
  tips: {
    analyst: "Practice the Framing, Speed, System answer out loud twice, using your own project's real numbers, until it sounds natural.",
    builder: "For AI engineer interviews, back each beat with proof: prompt-caching costs, skills, exit 2 hooks and trace error analysis."
  },
  recap: [
    { icon: "database", text: "First check the data is fresh, complete and compared fairly." },
    { icon: "filter", text: "Split revenue into levers, then slice only the lever that moved." },
    { icon: "message", text: "Pitch your AI use as Framing, Speed, System, with one real check." }
  ]
};

/* ------------------------------------------------------------------ 10.3 (lab) */
VISUAL_LESSONS["10.3"] = {
  goal: "Generate your own capstone plan and 60-second pitch, then start building it this weekend.",
  terms: [
    { term: "domain", plain: "the business area your project is about, like SaaS churn" },
    { term: "track", plain: "your build path: no command line (A) or Claude Code (B)" },
    { term: "blueprint", plain: "a numbered plan of the files and steps to build" },
    { term: "pitch", plain: "a 60-second spoken story of what you built and why" }
  ],
  bigPicture: {
    kind: "flow", layout: "row", title: "What you will do in the lab",
    nodes: [
      { id: "domain", label: "Pick a domain", sub: "SaaS, shop or fintech", icon: "target", tone: "info" },
      { id: "track", label: "Pick a track", sub: "A or B", icon: "split", tone: "violet" },
      { id: "gen", label: "Generate", sub: "plan + pitch", icon: "sparkle", tone: "primary" },
      { id: "build", label: "Copy and build", sub: "one weekend", icon: "folder", tone: "teal" },
      { id: "pitch", label: "Practice pitch", sub: "out loud, twice", icon: "message", tone: "pink" }
    ],
    steps: [
      { focus: ["domain", "track", "gen", "build", "pitch"], say: "Three clicks give you a project plan and an interview script. Then the real work starts." },
      { focus: ["domain"], say: "Choose the business problem: SaaS churn, e-commerce A/B tests or fintech invoices." },
      { focus: ["track"], say: "Choose how you build: spreadsheets and claude.ai (A), or DuckDB and Claude Code (B)." },
      { focus: ["gen"], say: "Press Generate. You get 5 numbered build steps and a 60-second pitch to copy." },
      { focus: ["build"], say: "Paste the plan into a new repo or doc and build it over one weekend." },
      { focus: ["pitch"], say: "Say the pitch out loud twice, then drill the questions in the Interview Deck." }
    ]
  },
  concepts: [
    {
      title: "Choose a domain and track",
      headline: "Each domain hides a different trap to catch. Pick the one closest to the job you want, then the track that fits.",
      sectionIdx: 0,
      visual: {
        kind: "cards", title: "Three domains in the lab",
        items: [
          { icon: "users", title: "SaaS churn", tag: "retention", tone: "violet", points: ["Input: 300 cancellation tickets", "Trap: promo-touch join fan-out", "Proof: $0.00 reconcile check"] },
          { icon: "flask", title: "E-commerce A/B", tag: "experiments", tone: "teal", points: ["Input: experiment assignment logs", "Trap: sample ratio mismatch", "Proof: chi-square SRM check"] },
          { icon: "document", title: "Fintech invoices", tag: "risk ops", tone: "info", points: ["Input: PDF invoice lines", "Trap: lines not adding up", "Proof: control-sum check"] }
        ]
      },
      example: {
        kind: "table", title: "Which track fits you?",
        columns: ["If you...", "Choose"],
        rows: [
          ["Live in SQL, Excel or Tableau", "Track A"],
          ["Want zero command-line tools", "Track A"],
          ["Use VS Code and a terminal daily", "Track B"],
          ["Target AI or analytics engineer roles", "Track B"],
          ["Study with a partner", "Both: a co-op build"]
        ],
        highlight: [{ row: 0, col: 1, tone: "violet" }, { row: 1, col: 1, tone: "violet" }, { row: 2, col: 1, tone: "teal" }, { row: 3, col: 1, tone: "teal" }, { row: 4, col: 1, tone: "primary" }],
        note: "Both tracks show the same skill: numbers you can prove. Track B adds automation on top."
      },
      analogy: "Like choosing a recipe you will actually cook this weekend, not the fanciest one in the book.",
      pitfall: "Picking all three domains at once. One finished, verified project beats three half-built ones."
    },
    {
      title: "The whole course, one stack",
      headline: "Everything you learned stacks into three layers. A strong capstone shows all three working together.",
      visual: {
        kind: "layers", title: "Three layers of reliable AI work",
        items: [
          { label: "Verify every output", sub: "grain checks, SRM, hooks, evals", tone: "teal", tag: "Modules 4-5, 7-9" },
          { label: "Feed clean context", sub: "caching, extraction, RAG, skills", tone: "violet", tag: "Modules 1-3, 6" },
          { label: "Know the model", sub: "tokens, limits, the tool loop", tone: "info", tag: "Module 1" }
        ],
        brackets: [{ from: 0, to: 2, label: "your capstone", tone: "primary" }]
      },
      example: {
        kind: "table", title: "Where each capstone piece was taught",
        columns: ["Capstone piece", "Module"],
        rows: [
          ["Haiku extractor with a cached prompt", "1"],
          ["Ticket text to JSON, with quotes", "2"],
          ["ROW_NUMBER() and calendar spine SQL", "4"],
          ["SRM chi-square check", "5"],
          ["CLAUDE.md and the data-audit skill", "6"],
          ["Exit 2 hooks and a DuckDB MCP server", "7"],
          ["Critic subagent reviewing each loop", "8"],
          ["Semantic layer and eval suite", "9"]
        ],
        note: "If you can explain each row in one sentence, you are ready for the interview."
      },
      analogy: "Like a house: foundation (how models work), walls (clean context), roof (verification). Skip one and it leaks.",
      pitfall: "Polishing prompts while skipping verification. Clever context without checks still ships wrong numbers."
    }
  ],
  tips: {
    analyst: "Once your plan is generated, open the Interview Deck and answer the 20 hiring questions out loud.",
    builder: "Copy the Vault & Glossary starter files (CLAUDE.md, SKILL.md, settings.json, metrics YAML) into your repo, and put test_verify_metrics.py in tests/. The Stop hook already runs it there."
  },
  recap: [
    { icon: "target", text: "Pick one domain and one track, and finish it in a weekend." },
    { icon: "layers", text: "Know the model, feed it clean context, verify every output." },
    { icon: "message", text: "Practice your 60-second pitch out loud, then drill the Interview Deck." }
  ]
};
