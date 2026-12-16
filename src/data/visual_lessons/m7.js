/* Module 7 visual lessons: Hooks, MCP primitives, subagents, plugins (7.1, 7.2, 7.3).
 * Schema: docs/VISUAL_CONTRACT.md. Facts checked against code.claude.com/docs (hooks, mcp, sub-agents,
 * plugins, cli-reference), December 2026. */

/* ---------- 7.1 svg: where the three hook events sit in one turn ---------- */
const VL71_MOMENTS_SVG = `<svg viewBox='0 0 720 290' xmlns='http://www.w3.org/2000/svg'>
  <path class='vk-arrow' d='M8 158 H 712'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='16' y='50' width='176' height='72' rx='14' stroke-width='2'/>
  <text class='vk-t-primary' x='104' y='82' text-anchor='middle' font-size='19' font-weight='700'>PreToolUse</text>
  <text class='vk-t-muted' x='104' y='106' text-anchor='middle' font-size='15'>before a tool runs</text>
  <path class='vk-line' d='M104 122 V 151'/>
  <circle class='vk-f-primary' cx='104' cy='158' r='7'/>
  <rect class='vk-paper' x='210' y='137' width='112' height='42' rx='21'/>
  <text class='vk-t' x='266' y='164' text-anchor='middle' font-size='16' font-weight='600'>Tool runs</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='340' y='50' width='168' height='72' rx='14' stroke-width='2'/>
  <text class='vk-t-teal' x='424' y='82' text-anchor='middle' font-size='19' font-weight='700'>PostToolUse</text>
  <text class='vk-t-muted' x='424' y='106' text-anchor='middle' font-size='15'>right after it runs</text>
  <path class='vk-line' d='M424 122 V 151'/>
  <circle class='vk-f-teal' cx='424' cy='158' r='7'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='532' y='50' width='168' height='72' rx='14' stroke-width='2'/>
  <text class='vk-t-violet' x='616' y='82' text-anchor='middle' font-size='19' font-weight='700'>Stop</text>
  <text class='vk-t-muted' x='616' y='106' text-anchor='middle' font-size='15'>Claude wants to stop</text>
  <path class='vk-line' d='M616 122 V 151'/>
  <circle class='vk-f-violet' cx='616' cy='158' r='7'/>
  <text class='vk-t' x='104' y='200' text-anchor='middle' font-size='17' font-weight='700'>Can block it</text>
  <text class='vk-t-muted' x='104' y='223' text-anchor='middle' font-size='15'>e.g. guard data/raw/</text>
  <text class='vk-t' x='424' y='200' text-anchor='middle' font-size='17' font-weight='700'>Too late to block</text>
  <text class='vk-t-muted' x='424' y='223' text-anchor='middle' font-size='15'>e.g. lint the edited file</text>
  <text class='vk-t' x='616' y='200' text-anchor='middle' font-size='17' font-weight='700'>Can send it back</text>
  <text class='vk-t-muted' x='616' y='223' text-anchor='middle' font-size='15'>e.g. run pytest</text>
  <rect class='vk-f-soft-primary' x='19' y='240' width='170' height='34' rx='17'/>
  <text class='vk-t-primary' x='104' y='262' text-anchor='middle' font-size='15' font-weight='700'>exit 2: blocked</text>
  <rect class='vk-f-soft-teal' x='339' y='240' width='170' height='34' rx='17'/>
  <text class='vk-t-teal' x='424' y='262' text-anchor='middle' font-size='15' font-weight='700'>exit 2: Claude is told</text>
  <rect class='vk-f-soft-violet' x='531' y='240' width='170' height='34' rx='17'/>
  <text class='vk-t-violet' x='616' y='262' text-anchor='middle' font-size='15' font-weight='700'>exit 2: keeps working</text>
</svg>`;

const VL71_MOMENTS_NARROW = `<svg viewBox='0 0 360 600' xmlns='http://www.w3.org/2000/svg'>
  <path class='vk-arrow' d='M28 12 V 596'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='52' y='12' width='296' height='160' rx='14' stroke-width='2'/>
  <path class='vk-line' d='M35 42 H 52'/>
  <circle class='vk-f-primary' cx='28' cy='42' r='7'/>
  <text class='vk-t-primary' x='72' y='46' font-size='19' font-weight='700'>PreToolUse</text>
  <text class='vk-t-muted' x='72' y='69' font-size='15'>before a tool runs</text>
  <text class='vk-t' x='72' y='100' font-size='17' font-weight='700'>Can block it</text>
  <text class='vk-t-muted' x='72' y='122' font-size='15'>e.g. guard data/raw/</text>
  <rect class='vk-paper' x='68' y='132' width='200' height='30' rx='15'/>
  <text class='vk-t-primary' x='168' y='152' text-anchor='middle' font-size='15' font-weight='700'>exit 2: blocked</text>
  <rect class='vk-paper' x='52' y='186' width='130' height='40' rx='20'/>
  <text class='vk-t' x='117' y='212' text-anchor='middle' font-size='16' font-weight='700'>Tool runs</text>
  <path class='vk-line' d='M35 206 H 52'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='52' y='246' width='296' height='160' rx='14' stroke-width='2'/>
  <path class='vk-line' d='M35 276 H 52'/>
  <circle class='vk-f-teal' cx='28' cy='276' r='7'/>
  <text class='vk-t-teal' x='72' y='280' font-size='19' font-weight='700'>PostToolUse</text>
  <text class='vk-t-muted' x='72' y='303' font-size='15'>right after it runs</text>
  <text class='vk-t' x='72' y='334' font-size='17' font-weight='700'>Too late to block</text>
  <text class='vk-t-muted' x='72' y='356' font-size='15'>e.g. lint the edited file</text>
  <rect class='vk-paper' x='68' y='366' width='200' height='30' rx='15'/>
  <text class='vk-t-teal' x='168' y='386' text-anchor='middle' font-size='15' font-weight='700'>exit 2: Claude is told</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='52' y='428' width='296' height='160' rx='14' stroke-width='2'/>
  <path class='vk-line' d='M35 458 H 52'/>
  <circle class='vk-f-violet' cx='28' cy='458' r='7'/>
  <text class='vk-t-violet' x='72' y='462' font-size='19' font-weight='700'>Stop</text>
  <text class='vk-t-muted' x='72' y='485' font-size='15'>Claude wants to stop</text>
  <text class='vk-t' x='72' y='516' font-size='17' font-weight='700'>Can send it back</text>
  <text class='vk-t-muted' x='72' y='538' font-size='15'>e.g. run pytest</text>
  <rect class='vk-paper' x='68' y='548' width='200' height='30' rx='15'/>
  <text class='vk-t-violet' x='168' y='568' text-anchor='middle' font-size='15' font-weight='700'>exit 2: keeps working</text>
</svg>`;

VISUAL_LESSONS["7.1"] = {
  goal: "Make Claude Code obey a rule every single time by running your own check script at the right moment.",
  hook: "You wrote 'never touch data/raw/' in CLAUDE.md. Forty turns later, Claude overwrites orders.csv. A hook checks every write attempt and blocks it first.",
  terms: [
    { term: "hook", plain: "your script that Claude Code runs automatically at a set moment" },
    { term: "PreToolUse", plain: "the moment just before a tool runs; a hook here can block" },
    { term: "matcher", plain: "a pattern picking which tools trigger the hook, like Edit|Write" },
    { term: "exit code", plain: "the number a program returns when it ends; 0 means fine" },
    { term: "stderr", plain: "a script's error-message channel; on exit 2, Claude reads it" },
    { term: "fail closed", plain: "if the check itself breaks, block instead of allowing" }
  ],
  bigPicture: {
    kind: "flow", layout: "row", title: "One risky write, stopped by a hook",
    nodes: [
      { id: "req", label: "Tool request", sub: "Write to data/raw/", icon: "robot", tone: "info" },
      { id: "pre", label: "PreToolUse fires", sub: "JSON sent on stdin", icon: "hook", tone: "primary" },
      { id: "script", label: "Your script", sub: "checks the file path", icon: "terminal", tone: "teal" },
      { id: "code", label: "Exit code", sub: "0 = go, 2 = block", icon: "scale", tone: "violet" },
      { id: "out", label: "Blocked, told why", sub: "stderr goes to Claude", icon: "shield", tone: "good" }
    ],
    steps: [
      { focus: ["req", "pre", "script", "code", "out"], say: "A hook is your own script. Claude Code runs it at a fixed moment, every time, outside the model." },
      { focus: ["req"], say: "Claude decides to write `data/raw/orders.csv`. Before the write happens, Claude Code pauses." },
      { focus: ["req", "pre"], say: "The `PreToolUse` event fires, and Claude Code pipes the request to your script as JSON.", detail: "`{\"tool_name\": \"Write\", \"tool_input\": {\"file_path\": \"data/raw/orders.csv\"}}`" },
      { focus: ["pre", "script"], say: "Your script reads `tool_name` and `file_path`. The path starts with `data/raw/`, so it refuses." },
      { focus: ["script", "code"], say: "It prints a reason to stderr and exits with code 2, which means block.", detail: "`exit 0` = no objection. `exit 2` = block. Any other code is only logged as a hook error." },
      { focus: ["code", "out"], say: "The write never happens. Claude reads your reason and saves to `data/clean/` instead." }
    ]
  },
  concepts: [
    {
      title: "Advice versus a lock",
      headline: "A rule in CLAUDE.md is advice the model usually follows. A hook is code that runs on every matching action.",
      visual: {
        kind: "compare", title: "Same rule, two ways to set it",
        left: {
          label: "Advice", tone: "warn", title: "A line in CLAUDE.md",
          body: { kind: "code", lang: "markdown", code: "# Project rules\n- Never edit data/raw/\n- Save to data/clean/\n- Ask before deleting files\n- Use the certified KPI formulas\n- Run tests before done", notes: [] },
          note: "The model reads it and decides. Usually it obeys."
        },
        right: {
          label: "Lock", tone: "good", title: "A PreToolUse hook",
          body: { kind: "code", lang: "json", code: "\"PreToolUse\": [{\n  \"matcher\": \"Edit|Write|Bash\",\n  \"hooks\": [{\n    \"type\": \"command\",\n    \"command\":\n    \"python3 .claude/hooks/guard_raw.py\"\n  }]\n}]", notes: [] },
          note: "Code runs on every Edit, Write and Bash call."
        },
        verdict: "Use CLAUDE.md for preferences. Use a hook for any rule that must never break."
      },
      example: {
        kind: "table", title: "A long session, with and without the hook",
        columns: ["Claude wants to", "Rule only", "Hook"],
        rows: [
          ["Turn 3: edit raw/", "held back", "exit 2"],
          ["Turn 40: cp to raw/", "overwrote", "exit 2"],
          ["Turn 41: save to clean/", "allowed", "exit 0"]
        ],
        highlight: [
          { row: 1, col: 1, tone: "bad" },
          { row: 0, col: 2, tone: "good" },
          { row: 1, col: 2, tone: "good" },
          { row: 2, col: 2, tone: "good" }
        ],
        note: "Turn 3: Claude remembered the rule. Turn 40: it slipped and overwrote orders.csv. The hook checks every call: exit 2 blocks, exit 0 allows."
      },
      analogy: "A sign saying 'please buckle up' versus a car that will not start until the seatbelt clicks."
    },
    {
      title: "Exit codes are the verdict",
      headline: "When your hook finishes, its exit code is the verdict: 0 lets the action continue, 2 blocks it and tells Claude why.",
      visual: {
        kind: "cards", title: "What each exit code does",
        items: [
          { icon: "check", title: "exit 0", tag: "no objection", tone: "info", points: ["The action continues", "Normal permission checks still apply", "Claude never sees your stderr"] },
          { icon: "shield", title: "exit 2", tag: "block", tone: "primary", points: ["The action is stopped", "Your stderr is sent to Claude", "Claude changes its next step"] },
          { icon: "alert", title: "exit 1 (or other)", tag: "the trap", tone: "warn", points: ["Shown as 'hook failed' to you", "The action still runs", "Claude never sees the reason"] }
        ]
      },
      example: {
        kind: "io", title: "One blocked write, end to end",
        input: { label: "stdin from Claude Code", lang: "json", text: "{\n  \"tool_name\": \"Write\",\n  \"tool_input\": {\n    \"file_path\":\n      \"data/raw/orders.csv\"\n  }\n}" },
        process: { label: "guard_raw.py", icon: "shield" },
        output: { label: "What the hook returns", text: "exit code: 2\n\nstderr: BLOCKED. data/raw/ is read only. Write to data/clean/ instead.", tone: "good" },
        caption: "Claude reads the stderr and writes `data/clean/orders.csv` next. For Bash calls, the guard checks the path inside `tool_input.command`."
      },
      pitfall: "Using `exit 1` to block. It only logs a hook error; the action still runs and Claude never learns why.",
      sectionIdx: 0
    },
    {
      title: "Pick the right moment",
      headline: "Guard before a tool runs, check right after it runs, and gate the finish line with your full test suite.",
      visual: {
        kind: "svg", title: "Three moments in one Claude turn", svg: VL71_MOMENTS_SVG, svgNarrow: VL71_MOMENTS_NARROW,
        alt: "A timeline of one turn: PreToolUse before the tool runs can block it; PostToolUse right after can only warn Claude; Stop, when Claude tries to finish, can send it back to work."
      },
      example: {
        kind: "code", lang: "json", title: "The hooks block of .claude/settings.json",
        code: "\"PreToolUse\": [{\n  \"matcher\": \"Edit|Write|Bash\",\n  \"hooks\": [{\n    \"type\": \"command\",\n    \"command\":\n    \"python3 .claude/hooks/guard_raw.py\"\n  }]\n}],\n\"PostToolUse\": [{\n  \"matcher\": \"Edit|Write\",\n  \"hooks\": [{\n    \"type\": \"command\",\n    \"command\":\n    \"python3 .claude/hooks/lint_file.py\"\n  }]\n}],\n\"Stop\": [{\n  \"hooks\": [{\n    \"type\": \"command\",\n    \"command\":\n    \"python3 .claude/hooks/run_tests.py\"\n  }]\n}]",
        notes: [
          { line: 1, text: "Before the tool runs, guard_raw.py: the standard place to block a tool call.", tone: "primary" },
          { line: 2, text: "Exact tool names: only Edit, Write and Bash trigger it." },
          { line: 9, text: "After each file edit, lint_file.py: keep it fast, one file only.", tone: "info" },
          { line: 17, text: "When Claude tries to finish, run_tests.py runs the slow, full test suite.", tone: "good" }
        ],
        caption: "All three entries sit inside the file's top-level `\"hooks\": { }` object. The whole file is under 'Show the full code' below."
      },
      pitfall: "Putting a slow, full test suite in PostToolUse. It runs after every single edit. Save it for Stop.",
      sectionIdx: 1
    },
    {
      title: "Stop gates without endless loops",
      headline: "A Stop hook that exits 2 sends Claude back to work. Check `stop_hook_active` so an unfixable failure does not keep sending it back.",
      visual: {
        kind: "scenarios", title: "A test Claude cannot fix",
        prompt: "The failing test needs an API key that is missing. Compare the two Stop hooks.",
        options: [
          {
            label: "No guard", tone: "bad",
            visual: {
              kind: "table", columns: ["Stop try", "stop_hook_active", "Hook"],
              rows: [["1st", "false", "exit 2"], ["2nd", "true", "exit 2"], ["3rd", "true", "exit 2"], ["9th, 10th ...", "true", "exit 2"]],
              highlight: [{ row: 1, tone: "bad" }, { row: 2, tone: "bad" }, { row: 3, tone: "bad" }]
            },
            verdict: "Claude edits, tries to stop, and is sent back, again and again. Claude Code's 8-block cap resets after every edit, so tokens keep burning."
          },
          {
            label: "With guard", tone: "good",
            visual: {
              kind: "table", columns: ["Stop try", "stop_hook_active", "Hook"],
              rows: [["1st", "false", "exit 2"], ["2nd", "true", "exit 0"]],
              highlight: [{ row: 0, col: 2, tone: "info" }, { row: 1, col: 2, tone: "good" }]
            },
            verdict: "Claude gets one push to fix it, then stops and reports the failure to you."
          }
        ]
      },
      example: {
        kind: "code", lang: "python", title: "run_tests.py: a Stop gate with a breaker",
        code: "import json, subprocess, sys\n\ndata = json.load(sys.stdin)\n# Already sent back once? Let Claude stop.\nif data.get(\"stop_hook_active\"):\n    sys.exit(0)\n\nr = subprocess.run(\n    [\"python3\", \"-m\", \"pytest\",\n     \"-q\", \"--maxfail=2\"],\n    capture_output=True, text=True)\n\nif r.returncode != 0:\n    out = r.stdout[-2000:]\n    print(out, file=sys.stderr)\n    sys.exit(2)",
        notes: [
          { line: 5, text: "True when Claude is already continuing because of a Stop hook.", tone: "info" },
          { line: 10, text: "Run the real tests, stopping after 2 failures." },
          { line: 15, text: "Exit 2 sends the failures to Claude on stderr.", tone: "info" },
          { line: 16, text: "Claude must keep working and fix them.", tone: "good" }
        ]
      },
      pitfall: "Adding `|| true` to the test command. It forces exit 0, so failures never reach Claude."
    }
  ],
  tryIt: {
    kind: "classify", title: "Which hook event fits the job?",
    prompt: "Sort each job into the lifecycle event where it belongs.",
    buckets: [
      { id: "pre", label: "PreToolUse", tone: "primary" },
      { id: "post", label: "PostToolUse", tone: "teal" },
      { id: "stop", label: "Stop", tone: "violet" }
    ],
    items: [
      { text: "Block any Write into data/raw/", bucket: "pre", why: "It must be stopped before the file changes. PreToolUse runs before the tool, so it can block the call." },
      { text: "Run ruff format on the file Claude just edited", bucket: "post", why: "It needs the edit to exist first, and it is fast and limited to one file." },
      { text: "Run the full pytest suite before Claude says done", bucket: "stop", why: "Slow, multi-file tests belong at the finish line, not after every edit." },
      { text: "Refuse rm -rf inside any Bash command", bucket: "pre", why: "A destructive command must be caught before it runs." },
      { text: "Lint an edited .sql file with sqlfluff", bucket: "post", why: "A quick check on the one file that just changed." },
      { text: "Refuse to finish while revenue totals do not reconcile", bucket: "stop", why: "Exit 2 at Stop sends Claude back to fix the numbers." },
      { text: "Stop a DROP TABLE command before it reaches the database", bucket: "pre", why: "After the tool runs it is too late; the table is gone." }
    ]
  },
  tips: {
    analyst: "In interviews, describe a fail-closed PreToolUse guard on raw exports plus a Stop gate on reconciliation tests. It shows you can make AI safe around real data.",
    builder: "Make guards fail closed: wrap parsing in try/except and exit 2 on any error, so a crashing guard never waves everything through."
  },
  recap: [
    { icon: "lock", text: "CLAUDE.md is advice; a hook is code that runs on every matching action." },
    { icon: "shield", text: "Exit 2 blocks and sends stderr to Claude. Exit 1 only logs an error." },
    { icon: "check", text: "Stop hooks gate 'done' on tests; check `stop_hook_active` to avoid loops." }
  ]
};

/* ---------- 7.2 svg: one MCP server, three kinds of offering ---------- */
const VL72_MCP_SVG = `<svg viewBox='0 0 720 284' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='16' y='60' width='160' height='170' rx='16'/>
  <text class='vk-t' x='96' y='140' text-anchor='middle' font-size='18' font-weight='700'>Claude Code</text>
  <text class='vk-t-muted' x='96' y='163' text-anchor='middle' font-size='14'>the host app</text>
  <text class='vk-t' x='330' y='40' text-anchor='middle' font-size='15' font-weight='700'>MCP: one standard plug</text>
  <path class='vk-line' d='M176 85 H 192 M176 145 H 192 M176 205 H 192 M468 85 H 484 M468 145 H 484 M468 205 H 484'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='192' y='62' width='276' height='46' rx='23' stroke-width='2'/>
  <text class='vk-t-violet' x='212' y='91' font-size='16' font-weight='700'>Tools</text>
  <text class='vk-t-muted' x='452' y='91' text-anchor='end' font-size='14'>Claude calls them</text>
  <rect class='vk-f-soft-info vk-s-info' x='192' y='122' width='276' height='46' rx='23' stroke-width='2'/>
  <text class='vk-t-info' x='212' y='151' font-size='16' font-weight='700'>Resources</text>
  <text class='vk-t-muted' x='452' y='151' text-anchor='end' font-size='14'>read as context</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='192' y='182' width='276' height='46' rx='23' stroke-width='2'/>
  <text class='vk-t-teal' x='212' y='211' font-size='16' font-weight='700'>Prompts</text>
  <text class='vk-t-muted' x='452' y='211' text-anchor='end' font-size='14'>you run as /command</text>
  <rect class='vk-paper' x='484' y='60' width='112' height='170' rx='16'/>
  <text class='vk-t' x='540' y='132' text-anchor='middle' font-size='17' font-weight='700'>MCP</text>
  <text class='vk-t' x='540' y='153' text-anchor='middle' font-size='17' font-weight='700'>server</text>
  <text class='vk-t-muted' x='540' y='176' text-anchor='middle' font-size='13'>"warehouse"</text>
  <path class='vk-line' d='M596 105 H 624 M596 196 H 632'/>
  <path class='vk-f-soft-info vk-s-info' d='M624 72 V 128 A 40 10 0 0 0 704 128 V 72' stroke-width='2'/>
  <ellipse class='vk-f-soft-info vk-s-info' cx='664' cy='72' rx='40' ry='10' stroke-width='2'/>
  <text class='vk-t' x='664' y='158' text-anchor='middle' font-size='14' font-weight='600'>DuckDB</text>
  <path class='vk-paper' d='M632 174 H 682 L 696 188 V 222 H 632 Z'/>
  <path class='vk-line' d='M682 174 V 188 H 696'/>
  <text class='vk-t' x='664' y='246' text-anchor='middle' font-size='14' font-weight='600'>kpis.yml</text>
</svg>`;

const VL72_MCP_NARROW = `<svg viewBox='0 0 360 500' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='80' y='12' width='200' height='62' rx='14'/>
  <text class='vk-t' x='180' y='40' text-anchor='middle' font-size='18' font-weight='700'>Claude Code</text>
  <text class='vk-t-muted' x='180' y='61' text-anchor='middle' font-size='14'>the host app</text>
  <path class='vk-line' d='M180 74 V 88 M180 110 V 124'/>
  <text class='vk-t' x='180' y='104' text-anchor='middle' font-size='15' font-weight='700'>MCP: one standard plug</text>
  <rect class='vk-paper' x='16' y='124' width='328' height='236' rx='16'/>
  <text class='vk-t' x='180' y='152' text-anchor='middle' font-size='16' font-weight='700'>MCP server &quot;warehouse&quot;</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='32' y='168' width='296' height='46' rx='23' stroke-width='2'/>
  <text class='vk-t-violet' x='52' y='197' font-size='16' font-weight='700'>Tools</text>
  <text class='vk-t-muted' x='312' y='197' text-anchor='end' font-size='14'>Claude calls them</text>
  <rect class='vk-f-soft-info vk-s-info' x='32' y='228' width='296' height='46' rx='23' stroke-width='2'/>
  <text class='vk-t-info' x='52' y='257' font-size='16' font-weight='700'>Resources</text>
  <text class='vk-t-muted' x='312' y='257' text-anchor='end' font-size='14'>read as context</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='32' y='288' width='296' height='46' rx='23' stroke-width='2'/>
  <text class='vk-t-teal' x='52' y='317' font-size='16' font-weight='700'>Prompts</text>
  <text class='vk-t-muted' x='312' y='317' text-anchor='end' font-size='14'>you run as /command</text>
  <path class='vk-line' d='M120 360 V 388 M241 360 V 390'/>
  <path class='vk-f-soft-info vk-s-info' d='M80 400 V 448 A 40 10 0 0 0 160 448 V 400' stroke-width='2'/>
  <ellipse class='vk-f-soft-info vk-s-info' cx='120' cy='400' rx='40' ry='10' stroke-width='2'/>
  <text class='vk-t' x='120' y='484' text-anchor='middle' font-size='14' font-weight='700'>DuckDB</text>
  <path class='vk-paper' d='M216 392 H 252 L 266 406 V 458 H 216 Z'/>
  <path class='vk-line' d='M252 392 V 406 H 266'/>
  <text class='vk-t' x='241' y='484' text-anchor='middle' font-size='14' font-weight='700'>kpis.yml</text>
</svg>`;

VISUAL_LESSONS["7.2"] = {
  goal: "Connect Claude to company data the right way: MCP's three building blocks, focused subagents, and plugins your team installs once.",
  hook: "Your team wants Claude to query the warehouse safely, use the official KPI definitions, and follow one triage routine. One MCP server covers all three.",
  terms: [
    { term: "MCP", plain: "Model Context Protocol: an open standard for plugging Claude into systems" },
    { term: "MCP server", plain: "a small program that offers tools, data and templates" },
    { term: "URI", plain: "an address for a piece of data, like warehouse://kpis" },
    { term: "subagent", plain: "a helper with its own fresh context and limited tools" },
    { term: "plugin", plain: "one installable bundle of skills, agents, hooks and MCP servers" }
  ],
  bigPicture: {
    kind: "svg", title: "One MCP server, three kinds of offering", svg: VL72_MCP_SVG, svgNarrow: VL72_MCP_NARROW,
    alt: "Claude Code connects through MCP to a warehouse server. The server offers Tools that Claude calls, Resources read as context, and Prompts you run as slash commands. Behind it sit a DuckDB database and a kpis.yml file.",
    caption: "The server sits between Claude and your systems, so you decide exactly what Claude can do and see."
  },
  concepts: [
    {
      title: "Tools, Resources, Prompts",
      headline: "An MCP server offers three things: Tools Claude decides to call, Resources attached as read-only context, and Prompts you run as commands.",
      visual: {
        kind: "cards", title: "Who is in control of each",
        items: [
          { icon: "bolt", title: "Tool", tag: "model decides", tone: "violet", points: ["An action Claude calls mid-task", "Runs code, returns a result", "e.g. run a read-only SQL query"] },
          { icon: "document", title: "Resource", tag: "you attach", tone: "info", points: ["Read-only data at a URI", "Pulled in as context", "e.g. certified KPI definitions"] },
          { icon: "message", title: "Prompt", tag: "you trigger", tone: "teal", points: ["A reusable workflow template", "Shows up as a slash command", "e.g. a KPI-drop triage routine"] }
        ]
      },
      example: {
        kind: "code", lang: "python", title: "One server, all three (Python FastMCP)",
        code: "from mcp.server.fastmcp import FastMCP\nimport duckdb\n\nmcp = FastMCP(\"warehouse\")\n\n@mcp.resource(\"warehouse://kpis\")\ndef kpi_definitions() -> str:\n    return open(\"kpis.yml\").read()\n\n@mcp.tool()\ndef run_readonly_sql(sql: str) -> str:\n    con = duckdb.connect(\"wh.duckdb\", read_only=True)\n    df = con.execute(sql).fetchdf()\n    return df.head(100).to_markdown(index=False)\n\n@mcp.prompt()\ndef kpi_drop_triage(metric: str) -> str:\n    return f\"Use warehouse://kpis to explain the {metric} drop.\"\n\nif __name__ == \"__main__\":\n    mcp.run()",
        notes: [
          { line: 6, text: "Resource: read-only data at a URI. In Claude Code you attach it with @.", tone: "info" },
          { line: 10, text: "Tool: Claude calls this whenever it needs live numbers.", tone: "violet" },
          { line: 14, text: "Cap the rows so one call cannot flood the context." },
          { line: 16, text: "Prompt: appears in Claude Code as a slash command.", tone: "teal" }
        ],
        caption: "In Claude Code: attach `@warehouse:warehouse://kpis`. The prompt is listed as `/warehouse:kpi_drop_triage`; typing `/mcp__warehouse__kpi_drop_triage` also works."
      },
      analogy: "A kitchen: Tools are appliances Claude switches on, Resources are recipe books on the shelf, Prompts are set menus you order by name.",
      pitfall: "Making everything a Tool. Static reference docs fit a Resource; a repeatable routine fits a Prompt.",
      sectionIdx: 0
    },
    {
      title: "Tools agents do not misuse",
      headline: "Design each tool for an agent: cap the rows, spell out input formats, and make errors say how to fix the call.",
      visual: {
        kind: "compare", title: "The same tool, designed two ways",
        left: {
          label: "Avoid", tone: "bad", title: "Vague tool",
          body: { kind: "code", lang: "text", code: "query(q, date)\n\nreturns: all 40,000 rows\n\nerror: \"400 Bad query\"", notes: [] },
          note: "Claude guesses formats and drowns in rows."
        },
        right: {
          label: "Do this", tone: "good", title: "Agent-friendly tool",
          body: { kind: "code", lang: "text", code: "query(sql, start_date_iso)\n# start_date_iso: YYYY-MM-DD\n\nreturns: first 100 of 14,820\n  + \"use SQL for totals\"\n\nerror: \"No column rev.\n  Try: net_rev_usd\"", notes: [] },
          note: "Clear inputs, small outputs, fixable errors."
        },
        verdict: "Write tools for a smart new hire who cannot ask you any questions."
      },
      example: {
        kind: "sim", title: "How big is one tool result?",
        inputs: [
          { key: "rows", label: "Rows the tool returns", min: 50, max: 3000, step: 50, value: 2000 },
          { key: "tpr", label: "Tokens per row", min: 10, max: 60, step: 5, value: 30 }
        ],
        outputs: [
          { key: "tok", label: "Result size", expr: "rows * tpr", decimals: 0, unit: "tokens", goodIf: "< 10000", badIf: ">= 25000" },
          { label: "Share of a 200K window", expr: "tok / 200000 * 100", unit: "%", decimals: 1, goodIf: "< 5", badIf: ">= 12.5" }
        ],
        presets: [{ label: "2,000 raw rows", values: { rows: 2000 } }, { label: "Cap at 100 rows", values: { rows: 100 } }],
        explain: "Claude Code warns above 10,000 tokens. Results over 25,000 tokens (or 50,000 characters) are saved to a file, so Claude must read them back in pieces."
      },
      pitfall: "Raising the output limit instead of fixing the tool. Aggregate in SQL and return a small summary.",
      sectionIdx: 2
    },
    {
      title: "Subagents keep context clean",
      headline: "A subagent works in its own fresh context window with only the tools you allow, then hands back a short summary.",
      visual: {
        kind: "scenarios", title: "Search 40 files for every revenue definition",
        prompt: "Same job, two places to run it. Watch your main context window.",
        options: [
          {
            label: "In main chat", tone: "bad",
            visual: {
              kind: "layers", orientation: "horizontal",
              items: [
                { label: "System + tools", short: "Sys", sub: "15K", size: 15, tone: "violet" },
                { label: "Your chat", short: "Chat", sub: "25K", size: 25, tone: "info" },
                { label: "40 files read", sub: "120K", size: 120, tone: "warn" },
                { label: "Free", sub: "40K", size: 40, tone: "neutral" }
              ],
              caption: "Illustrative token counts in a 200K-token window."
            },
            verdict: "Your main window is 80% full of search results before the real work starts."
          },
          {
            label: "In a subagent", tone: "good",
            visual: {
              kind: "layers", orientation: "horizontal",
              items: [
                { label: "System + tools", short: "Sys", sub: "15K", size: 15, tone: "violet" },
                { label: "Your chat", short: "Chat", sub: "25K", size: 25, tone: "info" },
                { label: "Summary", short: "2K", sub: "2K", size: 2, tone: "teal" },
                { label: "Free", sub: "158K", size: 158, tone: "neutral" }
              ],
              caption: "The 120K of file reading happened in the subagent's own window."
            },
            verdict: "The subagent read the 40 files in its own window. You get back a 2K-token summary."
          }
        ]
      },
      example: {
        kind: "code", lang: "markdown", title: ".claude/agents/data-critic.md",
        code: "---\nname: data-critic\ndescription: Reviews SQL and stats. Use after metric queries.\ntools: Read, Grep, Glob\nmodel: sonnet\nmaxTurns: 10\n---\nYou review analytics work with fresh eyes.\nCheck grain, joins, filters and date ranges.\nReport at most 5 issues, most severe first.",
        notes: [
          { line: 3, text: "Tells Claude when to hand work to this helper." },
          { line: 4, text: "Only these tools: it can read and search, never edit.", tone: "good" },
          { line: 5, text: "Each subagent can use its own model." },
          { line: 6, text: "A hard cap on its agentic turns.", tone: "warn" }
        ]
      },
      analogy: "Sending an intern to the archive: they dig through 40 boxes and bring back one page of notes, not the boxes.",
      sectionIdx: 1
    },
    {
      title: "Share it with your team",
      headline: "Add servers with `--scope project` so they land in a committed `.mcp.json`. Bundle everything into a plugin for one-command installs.",
      visual: {
        kind: "compare", title: "Where `claude mcp add` saves the server",
        left: {
          label: "Only you", tone: "warn", title: "Default: local scope",
          body: { kind: "code", lang: "bash", code: "claude mcp add \\\n  --transport stdio \\\n  warehouse \\\n  -- python3 srv.py\n\n# saved in ~/.claude.json\n# teammates get nothing", notes: [] },
          note: "Private to you, in this one project."
        },
        right: {
          label: "Whole team", tone: "good", title: "Project scope",
          body: { kind: "code", lang: "bash", code: "claude mcp add \\\n  --transport stdio \\\n  --scope project \\\n  warehouse \\\n  -- python3 srv.py\n\n# writes ./.mcp.json\n# commit it to git", notes: [] },
          note: "Teammates approve it once, then it just works."
        },
        verdict: "Keep secrets out of git: `.mcp.json` can read `${WAREHOUSE_TOKEN}` from each person's own environment."
      },
      example: {
        kind: "io", title: "A new teammate runs one command",
        input: { label: "Fresh clone, no setup", text: "No warehouse server, no raw-data guard, no reviewer agent.\n\nThey type one command:\n`/plugin install analytics-kit@team-tools`" },
        process: { label: "Plugin loads", icon: "package" },
        output: { label: "Ready to use", tone: "good", text: "Skill: /analytics-kit:sql-audit\nAgent: data-critic reviewer\nHook: the data/raw/ guard\nMCP: the warehouse server" },
        caption: "A plugin is a folder with a `.claude-plugin/plugin.json` manifest plus skills/, agents/, hooks/hooks.json and .mcp.json."
      },
      pitfall: "Pasting an API key into `.mcp.json`. Use a `${VAR}` reference so each person's secret stays on their machine."
    }
  ],
  tryIt: {
    kind: "classify", title: "Tool, Resource or Prompt?",
    prompt: "You are designing a warehouse MCP server. Which primitive fits each item?",
    buckets: [
      { id: "tool", label: "Tool", tone: "violet" },
      { id: "res", label: "Resource", tone: "info" },
      { id: "prompt", label: "Prompt", tone: "teal" }
    ],
    items: [
      { text: "Run a read-only SELECT on the warehouse", bucket: "tool", why: "An action Claude decides to take mid-task, returning fresh results." },
      { text: "The certified KPI definitions file", bucket: "res", why: "Static, read-only reference data with an address. Nothing runs." },
      { text: "A weekly revenue review you start as a slash command", bucket: "prompt", why: "A reusable template that you, the user, trigger." },
      { text: "Create a Jira ticket for a broken dashboard", bucket: "tool", why: "It changes something in another system, so it is an action." },
      { text: "The orders table schema, attached with @", bucket: "res", why: "Context you attach so Claude writes correct SQL." },
      { text: "An incident-triage template that asks for the metric name", bucket: "prompt", why: "A server-provided workflow template with an argument." }
    ]
  },
  tips: {
    analyst: "Asked how AI connects safely to a warehouse? Resources for certified definitions, read-only Tools for queries, Prompts for the standard triage routine.",
    builder: "Run `/context` to see what MCP costs you. Tool search keeps idle tool definitions out until needed, but every result still lands in context."
  },
  recap: [
    { icon: "plug", text: "Tools act, Resources inform, Prompts are routines you trigger." },
    { icon: "users", text: "Subagents work in a fresh context and return a short summary." },
    { icon: "package", text: "Share with a project-scoped `.mcp.json`, or bundle everything as a plugin." }
  ]
};

/* ---------- 7.3 svg: defense in depth, three independent guards ---------- */
const VL73_LAYERS_SVG = `<svg viewBox='0 0 720 300' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t-info' x='330' y='40' text-anchor='middle' font-size='15' font-weight='700'>Read-only DB</text>
  <text class='vk-t-primary' x='460' y='40' text-anchor='middle' font-size='15' font-weight='700'>PreToolUse</text>
  <text class='vk-t-violet' x='590' y='40' text-anchor='middle' font-size='15' font-weight='700'>Stop gate</text>
  <rect class='vk-f-soft-info vk-s-info' x='319' y='56' width='22' height='214' rx='8' stroke-width='2'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='449' y='56' width='22' height='214' rx='8' stroke-width='2'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='579' y='56' width='22' height='214' rx='8' stroke-width='2'/>
  <text class='vk-t-muted' x='330' y='290' text-anchor='middle' font-size='13'>refuses writes</text>
  <text class='vk-t-muted' x='460' y='290' text-anchor='middle' font-size='13'>exit 2 blocks</text>
  <text class='vk-t-muted' x='590' y='290' text-anchor='middle' font-size='13'>pytest must pass</text>
  <text class='vk-t' x='20' y='100' font-size='15' font-weight='600'>Writes to the database</text>
  <text class='vk-t' x='20' y='150' font-size='15' font-weight='600'>Overwrites raw files</text>
  <text class='vk-t' x='20' y='200' font-size='15' font-weight='600'>Ships a wrong number</text>
  <text class='vk-t' x='20' y='250' font-size='15' font-weight='600'>Correct, tested work</text>
  <path class='vk-s-bad' d='M205 95 H 300' fill='none' stroke-width='2.5'/>
  <path class='vk-s-bad' d='M302 87 L 316 103 M316 87 L 302 103' fill='none' stroke-width='3'/>
  <path class='vk-s-bad' d='M205 145 H 430' fill='none' stroke-width='2.5'/>
  <path class='vk-s-bad' d='M432 137 L 446 153 M446 137 L 432 153' fill='none' stroke-width='3'/>
  <path class='vk-s-bad' d='M205 195 H 560' fill='none' stroke-width='2.5'/>
  <path class='vk-s-bad' d='M562 187 L 576 203 M576 187 L 562 203' fill='none' stroke-width='3'/>
  <path class='vk-s-good' d='M205 245 H 640' fill='none' stroke-width='2.5' marker-end='url(#vk-arrow-good)'/>
  <circle class='vk-f-soft-good vk-s-good' cx='670' cy='245' r='18' stroke-width='2'/>
  <path class='vk-s-good' d='M661 245 L 668 252 L 680 238' fill='none' stroke-width='3'/>
</svg>`;

const VL73_LAYERS_NARROW = `<svg viewBox='0 0 360 436' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t-info' x='110' y='22' text-anchor='middle' font-size='14' font-weight='700'>Read-only DB</text>
  <text class='vk-t-muted' x='110' y='41' text-anchor='middle' font-size='13'>refuses writes</text>
  <text class='vk-t-primary' x='210' y='22' text-anchor='middle' font-size='14' font-weight='700'>PreToolUse</text>
  <text class='vk-t-muted' x='210' y='41' text-anchor='middle' font-size='13'>exit 2 blocks</text>
  <text class='vk-t-violet' x='310' y='22' text-anchor='middle' font-size='14' font-weight='700'>Stop gate</text>
  <text class='vk-t-muted' x='310' y='41' text-anchor='middle' font-size='13'>tests must pass</text>
  <text class='vk-t' x='16' y='80' font-size='15' font-weight='700'>Writes to the database</text>
  <rect class='vk-f-soft-info vk-s-info' x='102' y='94' width='16' height='40' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='202' y='94' width='16' height='40' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='302' y='94' width='16' height='40' rx='6' stroke-width='2'/>
  <path class='vk-s-bad' d='M16 114 H 82' fill='none' stroke-width='2.5'/>
  <path class='vk-s-bad' d='M84 106 L 98 122 M98 106 L 84 122' fill='none' stroke-width='3'/>
  <text class='vk-t' x='16' y='176' font-size='15' font-weight='700'>Overwrites raw files</text>
  <rect class='vk-f-soft-info vk-s-info' x='102' y='190' width='16' height='40' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='202' y='190' width='16' height='40' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='302' y='190' width='16' height='40' rx='6' stroke-width='2'/>
  <path class='vk-s-bad' d='M16 210 H 182' fill='none' stroke-width='2.5'/>
  <path class='vk-s-bad' d='M184 202 L 198 218 M198 202 L 184 218' fill='none' stroke-width='3'/>
  <text class='vk-t' x='16' y='272' font-size='15' font-weight='700'>Ships a wrong number</text>
  <rect class='vk-f-soft-info vk-s-info' x='102' y='286' width='16' height='40' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='202' y='286' width='16' height='40' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='302' y='286' width='16' height='40' rx='6' stroke-width='2'/>
  <path class='vk-s-bad' d='M16 306 H 282' fill='none' stroke-width='2.5'/>
  <path class='vk-s-bad' d='M284 298 L 298 314 M298 298 L 284 314' fill='none' stroke-width='3'/>
  <text class='vk-t' x='16' y='368' font-size='15' font-weight='700'>Correct, tested work</text>
  <rect class='vk-f-soft-info vk-s-info' x='102' y='382' width='16' height='40' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='202' y='382' width='16' height='40' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='302' y='382' width='16' height='40' rx='6' stroke-width='2'/>
  <path class='vk-s-good' d='M16 402 H 322' fill='none' stroke-width='2.5' marker-end='url(#vk-arrow-good)'/>
  <circle class='vk-f-soft-good vk-s-good' cx='342' cy='402' r='13' stroke-width='2'/>
  <path class='vk-s-good' d='M336 402 L 341 407 L 349 397' fill='none' stroke-width='2.5'/>
</svg>`;

VISUAL_LESSONS["7.3"] = {
  goal: "See for yourself why exit 2 blocks and exit 1 does not, then sort MCP endpoints into Tool, Resource or Prompt.",
  hook: "Flip two switches, fire one test, and watch which bad actions slip through.",
  terms: [
    { term: "defense in depth", plain: "several independent guards, so one failure is not fatal" },
    { term: "endpoint", plain: "one thing an MCP server exposes: a tool, resource or prompt" }
  ],
  bigPicture: {
    kind: "flow", layout: "row", title: "What you will do in this lab",
    nodes: [
      { id: "a", label: "Set the guard", sub: "PreToolUse: exit 1 or 2", icon: "shield", tone: "primary" },
      { id: "b", label: "Set the gate", sub: "Stop: exit 1 or 2", icon: "flag", tone: "violet" },
      { id: "c", label: "Run the test", sub: "overwrite + failing tests", icon: "play", tone: "info" },
      { id: "d", label: "Read the trace", sub: "what got through?", icon: "search", tone: "warn" },
      { id: "e", label: "Sort 3 endpoints", sub: "Tool, Resource, Prompt", icon: "list", tone: "teal" }
    ],
    steps: [
      { focus: ["a", "b", "c", "d", "e"], say: "Part A tests two hooks against two bad events. Part B checks your MCP vocabulary." },
      { focus: ["a"], say: "Set the raw-data guard to `exit 1` first and see what happens. Then switch it to `exit 2`." },
      { focus: ["b"], say: "Do the same for the Stop gate that runs pytest before Claude may finish." },
      { focus: ["c"], say: "Fire the test: Claude tries to overwrite a raw file and to finish with failing tests." },
      { focus: ["c", "d"], say: "Read the trace. Only `exit 2` stops the action and hands the reason to Claude." },
      { focus: ["e"], say: "In Part B, label each endpoint. There is exactly one of each type." }
    ]
  },
  concepts: [
    {
      title: "Defense in depth",
      headline: "No single guard catches everything. Stack a read-only data connection, a PreToolUse lock, and a Stop gate that runs tests.",
      visual: {
        kind: "svg", title: "Three guards, three kinds of mistake", svg: VL73_LAYERS_SVG, svgNarrow: VL73_LAYERS_NARROW,
        alt: "Four agent actions move right through three walls. A database write is refused by the read-only connection, a raw-file overwrite is blocked by the PreToolUse hook, a wrong number is caught by the Stop gate, and correct tested work passes all three."
      },
      example: {
        kind: "table", title: "Real actions, and which guard stops them",
        columns: ["Claude tries", "Stopped by"],
        rows: [
          ["DELETE FROM orders", "read-only DB"],
          ["cp fix.csv data/raw/", "PreToolUse"],
          ["Finish with revenue tripled by a bad join", "Stop gate"],
          ["Write data/clean/", "nothing"]
        ],
        highlight: [{ row: 0, col: 1, tone: "info" }, { row: 1, col: 1, tone: "primary" }, { row: 2, col: 1, tone: "violet" }, { row: 3, col: 1, tone: "good", tag: "allowed" }],
        note: "The database refuses the write, exit 2 blocks the raw copy, and failing pytest blocks the finish. Each guard covers a gap."
      },
      sectionIdx: 0
    },
    {
      title: "Test a hook by hand",
      headline: "Before you trust a hook, pipe a fake event into it and check the exit code yourself. 2 means blocked.",
      visual: {
        kind: "code", lang: "bash", title: "Two terminal tests for guard_raw.py",
        code: "# 1. A write into data/raw/ should be blocked\necho '{\"tool_name\": \"Write\",\n  \"tool_input\": {\"file_path\": \"data/raw/orders.csv\"}}' \\\n  | python3 .claude/hooks/guard_raw.py\necho $?   # expect 2\n\n# 2. A write into data/clean/ should pass\necho '{\"tool_name\": \"Write\",\n  \"tool_input\": {\"file_path\": \"data/clean/orders.csv\"}}' \\\n  | python3 .claude/hooks/guard_raw.py\necho $?   # expect 0",
        notes: [
          { line: 2, text: "Fake the JSON that Claude Code would send on stdin." },
          { line: 5, text: "`$?` holds the exit code of the last command.", tone: "primary" },
          { line: 11, text: "A safe path must still exit 0, or the guard blocks good work.", tone: "good" }
        ]
      },
      example: {
        kind: "table", title: "What a correct guard returns",
        columns: ["Fake input", "Exit code"],
        rows: [
          ["Write data/raw/a.csv", 2],
          ["Write data/clean/a.csv", 0],
          ["cat data/raw/a.csv", 0],
          ["cp a.csv data/raw/", 2],
          ["Garbled JSON", 2]
        ],
        highlight: [
          { row: 0, col: 1, tone: "primary", tag: "blocked" }, { row: 1, col: 1, tone: "good", tag: "allowed" },
          { row: 2, col: 1, tone: "good", tag: "allowed" }, { row: 3, col: 1, tone: "primary", tag: "blocked" },
          { row: 4, col: 1, tone: "primary", tag: "fail closed" }
        ],
        note: "If garbled input returned 0, a broken hook would silently let everything through."
      },
      pitfall: "Never testing the hook. A path typo can block every call (python3 exits 2) or allow every call (missing ./script exits 127)."
    }
  ],
  tips: {
    analyst: "Regulated teams stack read-only data views, PreToolUse file locks and Stop-hook reconciliation tests. Naming all three in an interview shows real-world judgment.",
    builder: "Test hooks from the terminal: `echo '{...}' | python3 hook.py; echo $?`. Expect 2 for anything that must be blocked."
  },
  recap: [
    { icon: "layers", text: "Stack guards: read-only data, PreToolUse locks, and Stop gates." },
    { icon: "shield", text: "Only exit 2 blocks the action and tells Claude why." },
    { icon: "terminal", text: "Test every hook by piping in fake JSON and checking `echo $?`." }
  ]
};
