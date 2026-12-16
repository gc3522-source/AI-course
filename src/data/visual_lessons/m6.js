/* Module 6: Claude Code session steering, CLAUDE.md and Skills (lessons 6.1, 6.2, 6.3).
 * Visual-first lesson data. Schema: docs/VISUAL_CONTRACT.md · validate: node tools/validate-visuals.mjs --lessons 6.1,6.2,6.3
 * Facts checked against code.claude.com docs (Dec 2026): permission-modes, checkpointing, commands, memory, skills, context-window. */

/* 6.1 · Arguing vs rewinding, drawn as two chat logs. Claude's turns sit left, yours sit right.
 * Rows: y = 10 + 46 * i, height 36. */
const VL_SVG_61_ARGUE = `<svg viewBox='0 0 340 288' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-teal vk-s-teal' x='8' y='10' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t-teal' x='22' y='33' font-size='15' font-weight='700'>Adds tests</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='8' y='56' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t-bad' x='22' y='79' font-size='15' font-weight='700'>Edits 3 files, wrong key</text>
  <rect class='vk-f-soft-neutral vk-s-neutral' x='100' y='102' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t' x='114' y='125' font-size='15' font-weight='600'>You: no, join on order_id</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='8' y='148' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t-bad' x='22' y='171' font-size='15' font-weight='700'>Patches the patch</text>
  <rect class='vk-f-soft-neutral vk-s-neutral' x='100' y='194' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t' x='114' y='217' font-size='15' font-weight='600'>You: still wrong, fix it!</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='8' y='240' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t-bad' x='22' y='263' font-size='15' font-weight='700'>Patches again</text>
</svg>`;

const VL_SVG_61_REWIND = `<svg viewBox='0 0 340 288' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-teal vk-s-teal' x='8' y='10' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t-teal' x='22' y='33' font-size='15' font-weight='700'>Adds tests</text>
  <circle class='vk-f-primary' cx='254' cy='28' r='5'/>
  <text class='vk-t-primary' x='264' y='33' font-size='13' font-weight='700'>checkpoint</text>
  <rect class='vk-s-bad' x='8' y='56' width='232' height='36' rx='12' fill='none' stroke-width='1.5' stroke-dasharray='6 5'/>
  <text class='vk-t-muted' x='22' y='79' font-size='15' font-weight='600'>Edits 3 files, wrong key</text>
  <path class='vk-s-bad' d='M20 74 H206' fill='none' stroke-width='2'/>
  <text class='vk-t-bad' x='254' y='79' font-size='13' font-weight='700'>removed</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='38' y='102' width='264' height='36' rx='18' stroke-width='2'/>
  <text class='vk-t-primary' x='170' y='125' text-anchor='middle' font-size='15' font-weight='700'>Esc Esc: back to checkpoint</text>
  <rect class='vk-f-soft-neutral vk-s-neutral' x='100' y='148' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t' x='114' y='171' font-size='15' font-weight='600'>You: join on order_id</text>
  <rect class='vk-f-soft-good vk-s-good' x='8' y='194' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t-good' x='22' y='217' font-size='15' font-weight='700'>Edits 1 file correctly</text>
  <rect class='vk-f-soft-good vk-s-good' x='8' y='240' width='232' height='36' rx='12' stroke-width='1.5'/>
  <text class='vk-t-good' x='22' y='263' font-size='15' font-weight='700'>Tests pass</text>
</svg>`;

/* 6.2 · Rules, recipes and machines: CLAUDE.md as sticky notes, Skills as a binder shelf, scripts as a machine. */
const VL_SVG_62_DESK = `<svg viewBox='0 0 720 280' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='40' y='44' width='160' height='108' rx='10'/>
  <rect class='vk-f-soft-info' x='50' y='54' width='140' height='88' rx='5'/>
  <rect class='vk-f-soft-neutral' x='110' y='152' width='20' height='16'/>
  <rect class='vk-f-soft-neutral' x='82' y='166' width='76' height='9' rx='4'/>
  <g transform='rotate(-8 52 52)'>
    <rect class='vk-f-soft-warn vk-s-warn' x='28' y='28' width='48' height='48' rx='3' stroke-width='1.5'/>
    <path class='vk-s-warn' d='M36 42 H68 M36 52 H64 M36 62 H58' fill='none' stroke-width='2'/>
  </g>
  <g transform='rotate(7 186 62)'>
    <rect class='vk-f-soft-pink vk-s-pink' x='162' y='38' width='48' height='48' rx='3' stroke-width='1.5'/>
    <path class='vk-s-pink' d='M170 52 H202 M170 62 H198 M170 72 H192' fill='none' stroke-width='2'/>
  </g>
  <g transform='rotate(-3 120 118)'>
    <rect class='vk-f-soft-good vk-s-good' x='96' y='96' width='48' height='44' rx='3' stroke-width='1.5'/>
    <path class='vk-s-good' d='M104 110 H136 M104 120 H130 M104 130 H124' fill='none' stroke-width='2'/>
  </g>
  <path class='vk-s-neutral' d='M262 172 H458' fill='none' stroke-width='5' stroke-linecap='round'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='276' y='84' width='28' height='86' rx='4' stroke-width='2'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='308' y='92' width='28' height='78' rx='4' stroke-width='2'/>
  <rect class='vk-f-soft-info vk-s-info' x='340' y='80' width='28' height='90' rx='4' stroke-width='2'/>
  <rect class='vk-s-neutral' x='372' y='90' width='28' height='80' rx='4' fill='none' stroke-width='1.5' stroke-dasharray='4 4'/>
  <rect class='vk-f-soft-pink vk-s-pink' x='404' y='86' width='28' height='84' rx='4' stroke-width='2'/>
  <rect class='vk-paper' x='281' y='96' width='18' height='26' rx='2'/>
  <rect class='vk-paper' x='313' y='104' width='18' height='26' rx='2'/>
  <rect class='vk-paper' x='345' y='92' width='18' height='26' rx='2'/>
  <rect class='vk-paper' x='409' y='98' width='18' height='26' rx='2'/>
  <path class='vk-arrow' d='M386 84 V 66'/>
  <g transform='rotate(-6 400 34)'>
    <rect class='vk-f-soft-primary vk-s-primary' x='350' y='8' width='100' height='52' rx='6' stroke-width='2'/>
    <path class='vk-s-primary' d='M400 12 V56' fill='none' stroke-width='1.5'/>
    <path class='vk-s-primary' d='M358 22 H392 M358 32 H388 M358 42 H392 M408 22 H442 M408 32 H436 M408 42 H442' fill='none' stroke-width='2'/>
  </g>
  <rect class='vk-paper' x='492' y='80' width='36' height='46' rx='4'/>
  <text class='vk-t-muted' x='510' y='108' text-anchor='middle' font-size='13' font-weight='600'>csv</text>
  <path class='vk-arrow' d='M532 103 H546'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='552' y='58' width='96' height='94' rx='14' stroke-width='2'/>
  <text class='vk-t-teal' x='600' y='80' text-anchor='middle' font-size='13' font-weight='700'>script.py</text>
  <circle class='vk-s-teal' cx='600' cy='116' r='19' fill='none' stroke-width='6' stroke-dasharray='6 4'/>
  <circle class='vk-f-teal' cx='600' cy='116' r='7'/>
  <path class='vk-arrow' d='M652 103 H662'/>
  <rect class='vk-f-soft-good vk-s-good' x='668' y='78' width='42' height='52' rx='4' stroke-width='2'/>
  <path class='vk-s-good' d='M676 92 H702 M676 102 H698 M676 112 H702 M676 122 H694' fill='none' stroke-width='2'/>
  <text class='vk-t' x='120' y='214' text-anchor='middle' font-size='19' font-weight='700'>CLAUDE.md</text>
  <text class='vk-t-muted' x='120' y='238' text-anchor='middle' font-size='15'>sticky notes, always seen</text>
  <text class='vk-t-warn' x='120' y='262' text-anchor='middle' font-size='15' font-weight='700'>keep them short</text>
  <text class='vk-t' x='360' y='214' text-anchor='middle' font-size='19' font-weight='700'>Skills</text>
  <text class='vk-t-muted' x='360' y='238' text-anchor='middle' font-size='15'>spines always, pages when used</text>
  <text class='vk-t-violet' x='360' y='262' text-anchor='middle' font-size='15' font-weight='700'>load on demand</text>
  <text class='vk-t' x='600' y='214' text-anchor='middle' font-size='19' font-weight='700'>Scripts</text>
  <text class='vk-t-muted' x='600' y='238' text-anchor='middle' font-size='15'>run, code never read</text>
  <text class='vk-t-good' x='600' y='262' text-anchor='middle' font-size='15' font-weight='700'>only output enters</text>
</svg>`;

/* 6.2 · Phone version of the desk: the same three pictures stacked, each with its label on the right. Rows are 195 tall. */
const VL_SVG_62_DESK_NARROW = `<svg viewBox='0 0 360 585' xmlns='http://www.w3.org/2000/svg'>
  <g transform='translate(-11 11) scale(0.85)'>
    <rect class='vk-paper' x='40' y='44' width='160' height='108' rx='10'/>
    <rect class='vk-f-soft-info' x='50' y='54' width='140' height='88' rx='5'/>
    <rect class='vk-f-soft-neutral' x='110' y='152' width='20' height='16'/>
    <rect class='vk-f-soft-neutral' x='82' y='166' width='76' height='9' rx='4'/>
    <g transform='rotate(-8 52 52)'>
      <rect class='vk-f-soft-warn vk-s-warn' x='28' y='28' width='48' height='48' rx='3' stroke-width='1.5'/>
      <path class='vk-s-warn' d='M36 42 H68 M36 52 H64 M36 62 H58' fill='none' stroke-width='2'/>
    </g>
    <g transform='rotate(7 186 62)'>
      <rect class='vk-f-soft-pink vk-s-pink' x='162' y='38' width='48' height='48' rx='3' stroke-width='1.5'/>
      <path class='vk-s-pink' d='M170 52 H202 M170 62 H198 M170 72 H192' fill='none' stroke-width='2'/>
    </g>
    <g transform='rotate(-3 120 118)'>
      <rect class='vk-f-soft-good vk-s-good' x='96' y='96' width='48' height='44' rx='3' stroke-width='1.5'/>
      <path class='vk-s-good' d='M104 110 H136 M104 120 H130 M104 130 H124' fill='none' stroke-width='2'/>
    </g>
  </g>
  <text class='vk-t' x='188' y='64' font-size='19' font-weight='700'>CLAUDE.md</text>
  <text class='vk-t-muted' x='188' y='90' font-size='15'>sticky notes,</text>
  <text class='vk-t-muted' x='188' y='110' font-size='15'>always seen</text>
  <text class='vk-t-warn' x='188' y='138' font-size='15' font-weight='700'>keep them short</text>
  <path class='vk-line' d='M16 195 H344' fill='none' stroke-dasharray='4 6'/>
  <g transform='translate(-191 222) scale(0.78)'>
    <path class='vk-s-neutral' d='M262 172 H458' fill='none' stroke-width='5' stroke-linecap='round'/>
    <rect class='vk-f-soft-violet vk-s-violet' x='276' y='84' width='28' height='86' rx='4' stroke-width='2'/>
    <rect class='vk-f-soft-teal vk-s-teal' x='308' y='92' width='28' height='78' rx='4' stroke-width='2'/>
    <rect class='vk-f-soft-info vk-s-info' x='340' y='80' width='28' height='90' rx='4' stroke-width='2'/>
    <rect class='vk-s-neutral' x='372' y='90' width='28' height='80' rx='4' fill='none' stroke-width='1.5' stroke-dasharray='4 4'/>
    <rect class='vk-f-soft-pink vk-s-pink' x='404' y='86' width='28' height='84' rx='4' stroke-width='2'/>
    <rect class='vk-paper' x='281' y='96' width='18' height='26' rx='2'/>
    <rect class='vk-paper' x='313' y='104' width='18' height='26' rx='2'/>
    <rect class='vk-paper' x='345' y='92' width='18' height='26' rx='2'/>
    <rect class='vk-paper' x='409' y='98' width='18' height='26' rx='2'/>
    <path class='vk-arrow' d='M386 84 V 66'/>
    <g transform='rotate(-6 400 34)'>
      <rect class='vk-f-soft-primary vk-s-primary' x='350' y='8' width='100' height='52' rx='6' stroke-width='2'/>
      <path class='vk-s-primary' d='M400 12 V56' fill='none' stroke-width='1.5'/>
      <path class='vk-s-primary' d='M358 22 H392 M358 32 H388 M358 42 H392 M408 22 H442 M408 32 H436 M408 42 H442' fill='none' stroke-width='2'/>
    </g>
  </g>
  <text class='vk-t' x='188' y='259' font-size='19' font-weight='700'>Skills</text>
  <text class='vk-t-muted' x='188' y='285' font-size='15'>spines always,</text>
  <text class='vk-t-muted' x='188' y='305' font-size='15'>pages when used</text>
  <text class='vk-t-violet' x='188' y='333' font-size='15' font-weight='700'>load on demand</text>
  <path class='vk-line' d='M16 390 H344' fill='none' stroke-dasharray='4 6'/>
  <rect class='vk-paper' x='8' y='466' width='34' height='44' rx='4'/>
  <text class='vk-t-muted' x='25' y='493' text-anchor='middle' font-size='13' font-weight='600'>csv</text>
  <path class='vk-arrow' d='M44 488 H54'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='58' y='442' width='80' height='92' rx='12' stroke-width='2'/>
  <text class='vk-t-teal' x='98' y='464' text-anchor='middle' font-size='13' font-weight='700'>script.py</text>
  <circle class='vk-s-teal' cx='98' cy='500' r='17' fill='none' stroke-width='6' stroke-dasharray='6 4'/>
  <circle class='vk-f-teal' cx='98' cy='500' r='6'/>
  <path class='vk-arrow' d='M140 488 H148'/>
  <rect class='vk-f-soft-good vk-s-good' x='152' y='464' width='26' height='48' rx='3' stroke-width='2'/>
  <path class='vk-s-good' d='M157 476 H173 M157 486 H170 M157 496 H173 M157 506 H168' fill='none' stroke-width='2'/>
  <text class='vk-t' x='188' y='454' font-size='19' font-weight='700'>Scripts</text>
  <text class='vk-t-muted' x='188' y='480' font-size='15'>run, code</text>
  <text class='vk-t-muted' x='188' y='500' font-size='15'>never read</text>
  <text class='vk-t-good' x='188' y='528' font-size='15' font-weight='700'>only output enters</text>
</svg>`;

VISUAL_LESSONS["6.1"] = {
  goal: "Steer a long Claude Code session: plan before editing, rewind dead ends, and compact without losing key numbers.",
  hook: "Claude just edited 3 files using the wrong join key. Argue for 5 turns, or rewind with 2 keystrokes?",
  terms: [
    { term: "permission mode", plain: "how much Claude may do before asking you" },
    { term: "Plan mode", plain: "Claude researches and proposes; file edits wait for your OK" },
    { term: "checkpoint", plain: "an automatic restore point saved at each prompt you send" },
    { term: "/rewind", plain: "menu to roll back code, chat, or both (Esc Esc)" },
    { term: "context window", plain: "everything Claude can see right now, measured in tokens" },
    { term: "/compact", plain: "swap old chat for a shorter summary to free space" }
  ],
  bigPicture: {
    kind: "flow", layout: "row", title: "Four habits for a clean session",
    nodes: [
      { id: "plan", label: "Plan first", sub: "Shift+Tab or /plan", icon: "map", tone: "info" },
      { id: "edit", label: "Edit and test", sub: "checkpoint every prompt", icon: "pencil", tone: "teal" },
      { id: "rewind", label: "Rewind dead ends", sub: "Esc Esc or /rewind", icon: "undo", tone: "warn" },
      { id: "compact", label: "Compact with focus", sub: "say what to keep", icon: "compress", tone: "violet" }
    ],
    steps: [
      { focus: ["plan", "edit", "rewind", "compact"], say: "Four habits keep a long Claude Code session clean and on track." },
      { focus: ["plan"], say: "Start unclear or multi-file work in Plan mode. Claude researches and proposes before editing files." },
      { focus: ["plan", "edit"], say: "You approve the plan, Claude edits. Every prompt you send saves a restore point." },
      { focus: ["edit", "rewind"], say: "Wrong turn? Press `Esc` twice and restore code and chat to before the mistake." },
      { focus: ["rewind", "compact"], say: "Long session? `/compact` with instructions keeps exact numbers in the summary." }
    ]
  },
  concepts: [
    {
      title: "Permission modes",
      headline: "A permission mode sets how much Claude can do before asking you. `Shift+Tab` moves to the next one.",
      visual: {
        kind: "flow", layout: "loop", title: "The Shift+Tab ring",
        nodes: [
          { id: "auto", label: "Auto", sub: "classifier checks actions", icon: "shield", tone: "violet" },
          { id: "manual", label: "Manual", sub: "asks before acting", icon: "user", tone: "info" },
          { id: "accept", label: "Accept edits", sub: "edits without asking", icon: "pencil", tone: "teal" },
          { id: "plan", label: "Plan", sub: "research, then propose", icon: "map", tone: "primary" }
        ],
        edges: [
          { from: "auto", to: "manual", label: "Shift+Tab" },
          { from: "manual", to: "accept", label: "Shift+Tab" },
          { from: "accept", to: "plan", label: "Shift+Tab" },
          { from: "plan", to: "auto", label: "Shift+Tab" }
        ],
        steps: [
          { focus: ["auto", "manual", "accept", "plan"], say: "Press `Shift+Tab` to step around the ring. The status bar shows which mode is on." },
          { focus: ["auto"], say: "Auto: a second model screens each action and blocks risky ones, so you get fewer prompts.", detail: "The built-in starting mode in recent terminal and VS Code versions, on supported models." },
          { focus: ["manual"], say: "Manual: Claude asks before editing files or running most commands.", detail: "Its config value is `default`." },
          { focus: ["accept"], say: "Accept edits: file edits and simple file commands like `mkdir` or `mv` run without asking." },
          { focus: ["plan"], say: "Plan: Claude reads and explores, then shows a plan. File edits wait for your approval.", detail: "Or prefix one prompt with `/plan`." }
        ]
      },
      example: {
        kind: "io", title: "One prompt in Plan mode",
        input: { label: "You type", text: "/plan Fix double-counted revenue in reports/monthly.sql" },
        process: { label: "Claude explores", icon: "search" },
        output: { label: "Claude proposes", tone: "good", text: "1. Read orders and order_items schemas\n2. Sum items per order in a CTE first\n3. Add a test: total = $398,100.00\n4. Edit reports/monthly.sql only\n\nYou pick:\nYes, and use auto mode\nYes, manually approve edits\nNo, keep planning" }
      },
      analogy: "Like a new hire: first they shadow and propose (Plan), then you review their edits (Manual), then they work with spot checks (Auto).",
      pitfall: "Skipping Plan mode on a multi-file change. One wrong assumption then spreads into every file.",
      sectionIdx: 0
    },
    {
      title: "Rewind, don't argue",
      headline: "When Claude heads the wrong way, don't argue. Press `Esc` twice and roll back to before the mistake.",
      visual: {
        kind: "compare", title: "A dead end: argue or rewind?",
        left: {
          label: "Avoid", tone: "bad", title: "Argue for 5 turns",
          body: {
            kind: "svg", svg: VL_SVG_61_ARGUE,
            alt: "A chat log: Claude adds tests, then edits 3 files with the wrong join key. You say no, join on order_id. Claude patches the patch. You say still wrong. Claude patches again."
          },
          note: "The broken turns, about 15,000 tokens in all, stay in context."
        },
        right: {
          label: "Do this", tone: "good", title: "Rewind, then retry",
          body: {
            kind: "svg", svg: VL_SVG_61_REWIND,
            alt: "The same session rewound: Claude adds tests at a checkpoint. The wrong-key edit is crossed out and removed. Esc Esc goes back to the checkpoint. You say join on order_id, Claude edits 1 file correctly, and tests pass."
          },
          note: "The mistake is gone from both the code and the chat."
        },
        verdict: "Rewinding removes the dead end. Arguing piles more broken turns on top of it."
      },
      example: {
        kind: "table", title: "What each rewind choice undoes",
        columns: ["restore", "files", "chat"],
        rows: [
          ["Code + chat", "undone", "undone"],
          ["Chat only", "kept", "undone"],
          ["Code only", "undone", "kept"],
          ["Summarize from here", "kept", "later turns shortened"],
          ["Summarize up to here", "kept", "earlier turns shortened"]
        ],
        highlight: [{ row: 0, tone: "good" }],
        note: "The sixth choice, Never mind, changes nothing. A file changed only by a shell command, like `rm`, is not undone."
      },
      analogy: "Like a video game save point: walk into a trap and you reload the save instead of limping on.",
      pitfall: "Assuming rewind undoes everything. Files changed only by shell commands stay changed.",
      sectionIdx: 1
    },
    {
      title: "Compact with a focus",
      headline: "`/compact` swaps old chat for a summary. Tell it what to keep, or exact numbers can vanish.",
      visual: {
        kind: "scenarios", title: "Bare or directed?",
        prompt: "Same 120-turn session, two ways to compact it.",
        options: [
          {
            label: "Bare /compact", tone: "bad",
            visual: { kind: "io", input: { label: "You type", text: "/compact", lang: "bash" }, process: { label: "Summarize", icon: "compress" }, output: { label: "Summary keeps", tone: "bad", text: "Worked on the revenue report.\nFixed a join issue.\nSome tests still failing." } },
            verdict: "Which baseline? Which tests? The exact figures are gone."
          },
          {
            label: "Directed /compact", tone: "good",
            visual: { kind: "io", input: { label: "You type", text: "/compact Keep baseline revenue $398,100.00, 50,000 rows, join key order_id, failing tests" }, process: { label: "Summarize", icon: "compress" }, output: { label: "Summary keeps", tone: "good", text: "Baseline revenue: $398,100.00\nRows before join: 50,000\nJoin key: order_id\nFailing: test_monthly_total" } },
            verdict: "Same space saved, and every number you need survives."
          }
        ]
      },
      example: {
        kind: "table", title: "What survives a compaction",
        columns: ["item", "after /compact"],
        rows: [
          ["Root CLAUDE.md", "reloaded"],
          ["Plan-mode plan", "reloaded"],
          ["Subfolder CLAUDE.md", "on demand"],
          ["Chat-only numbers", "summarized"]
        ],
        highlight: [{ row: 0, col: 1, tone: "good" }, { row: 1, col: 1, tone: "good" }, { row: 3, col: 1, tone: "bad" }],
        note: "Facts that must survive belong in a file, such as CLAUDE.md or a facts file Claude can re-read, not only in chat."
      },
      analogy: "Like asking a colleague to summarize a meeting: say keep the exact budget figures, or you'll get we discussed the budget.",
      pitfall: "Running a bare `/compact` mid-analysis, then reusing a baseline the summary rounded or dropped."
    }
  ],
  tryIt: {
    kind: "classify", title: "Which move fits?",
    prompt: "Pick the best steering move for each moment in a session.",
    buckets: [
      { id: "plan", label: "Plan first", tone: "info" },
      { id: "rewind", label: "Rewind", tone: "warn" },
      { id: "compact", label: "Compact with focus", tone: "violet" }
    ],
    items: [
      { text: "A refactor touching 8 SQL files, schema unclear", bucket: "plan", why: "Let Claude explore and propose first, so you catch wrong assumptions before any edit." },
      { text: "Claude edited 3 scripts using the wrong join key", bucket: "rewind", why: "Restore code and conversation to before the mistake, then state the right key." },
      { text: "Long session, and you need the $398,100.00 baseline later", bucket: "compact", why: "`/compact Keep baseline revenue $398,100.00` keeps the exact figure in the summary." },
      { text: "Five turns of arguing left broken code behind", bucket: "rewind", why: "Rewinding deletes the broken turns from context instead of piling on more." },
      { text: "A vague new request: speed up the dashboard queries", bucket: "plan", why: "A plan turns a vague goal into concrete steps you can approve or fix." },
      { text: "Context almost full; failing tests must not be forgotten", bucket: "compact", why: "Name the failing tests in the compact instructions so they survive." }
    ]
  },
  tips: {
    analyst: "If Claude built a 5-CTE query on a misread join key, rewind and restate the key. Don't patch patches.",
    builder: "Run `/context` now and then to see what fills the window: system prompt, tools, memory files and chat."
  },
  recap: [
    { icon: "map", text: "Start unclear, multi-file work in Plan mode (`Shift+Tab` or `/plan`)." },
    { icon: "undo", text: "Dead end? `Esc Esc` or `/rewind` instead of arguing." },
    { icon: "compress", text: "Tell `/compact` exactly which numbers and decisions to keep." }
  ]
};

VISUAL_LESSONS["6.2"] = {
  goal: "Put each instruction in the right file, so Claude always knows your rules and loads bulky procedures only when needed.",
  hook: "Your team has 15 reporting procedures. Paste them all into CLAUDE.md and every session pays for all 15.",
  terms: [
    { term: "CLAUDE.md", plain: "a Markdown file of standing rules Claude reads automatically" },
    { term: ".gitignore", plain: "a list of files Git never commits; you add names yourself" },
    { term: "Skill", plain: "a folder with a SKILL.md recipe Claude loads when relevant" },
    { term: "frontmatter", plain: "the header between `---` lines: name and description" },
    { term: "token", plain: "a chunk of text, roughly three quarters of a word" }
  ],
  bigPicture: {
    kind: "svg", title: "Rules, recipes and machines", svg: VL_SVG_62_DESK, svgNarrow: VL_SVG_62_DESK_NARROW,
    alt: "Three pictures. CLAUDE.md as sticky notes on a monitor: always seen, keep them short. Skills as binders on a shelf with one pulled out and open: spines always visible, pages loaded when used. Scripts as a machine that turns a csv into a short printout: the code is run, never read, and only the output enters context.",
    caption: "Rules Claude always needs go on the sticky notes. Long procedures go on the shelf. Heavy lifting goes to scripts."
  },
  concepts: [
    {
      title: "Four CLAUDE.md files",
      headline: "Rules live in up to four files. Three load when a session starts; a subfolder's file loads only when Claude works there.",
      visual: {
        kind: "layers", title: "From broadest to most specific",
        items: [
          { label: "~/.claude/CLAUDE.md", sub: "you, every project", tone: "violet" },
          { label: "./CLAUDE.md", sub: "whole team, committed to Git", tone: "primary" },
          { label: "./CLAUDE.local.md", sub: "you only; add to .gitignore", tone: "teal" },
          { label: "models/finance/CLAUDE.md", sub: "team, one folder only", tone: "info", tag: "lazy" }
        ],
        brackets: [{ from: 0, to: 2, label: "load at launch", tone: "good" }, { from: 3, to: 3, label: "on demand", tone: "violet" }],
        caption: "Files are combined, not overwritten. The more specific ones are read last."
      },
      example: {
        kind: "scenarios", title: "What Claude has loaded so far",
        prompt: "Switch tasks and watch which files are in context.",
        options: [
          {
            label: "Editing app/main.py", tone: "info",
            visual: { kind: "layers", items: [{ label: "~/.claude/CLAUDE.md", tone: "violet" }, { label: "./CLAUDE.md", tone: "primary" }, { label: "./CLAUDE.local.md", tone: "teal" }] },
            verdict: "Finance rules are not loaded here, so they cost 0 tokens."
          },
          {
            label: "Editing models/finance/arr.sql", tone: "violet",
            visual: { kind: "layers", items: [{ label: "~/.claude/CLAUDE.md", tone: "violet" }, { label: "./CLAUDE.md", tone: "primary" }, { label: "./CLAUDE.local.md", tone: "teal" }, { label: "models/finance/CLAUDE.md", tone: "info", tag: "just loaded" }] },
            verdict: "Claude touched a file in models/finance/, so that folder's rules load now."
          }
        ]
      },
      analogy: "Like office rules: the company handbook (team file), your own notes (local file), and a sign that only matters inside the lab (subfolder file).",
      pitfall: "Putting your personal paths in `./CLAUDE.md`. Teammates then inherit your laptop's folders through Git.",
      sectionIdx: 0
    },
    {
      title: "Skills load in 3 tiers",
      headline: "A Skill shows Claude only its name and description. The recipe loads when needed; its scripts run without being read.",
      visual: {
        kind: "flow", layout: "stack", title: "One Skill, three tiers",
        nodes: [
          { id: "t1", label: "Description", sub: "always, ~50-100 tokens", icon: "list", tone: "teal" },
          { id: "t2", label: "SKILL.md body", sub: "loads when used", icon: "book", tone: "violet" },
          { id: "t3", label: "Scripts and refs", sub: "run or read on demand", icon: "terminal", tone: "primary" },
          { id: "out", label: "Short output", sub: "only this enters context", icon: "document", tone: "good" }
        ],
        steps: [
          { focus: ["t1", "t2", "t3", "out"], say: "A Skill is a folder. Claude pays for each part only when it needs it." },
          { focus: ["t1"], say: "At startup Claude sees just the `name` and `description`, like a book's spine." },
          { focus: ["t1", "t2"], say: "You type `/data-audit orders.csv`, or Claude spots a match. Now the full checklist loads.", detail: "`$ARGUMENTS` in the body becomes `orders.csv`." },
          { focus: ["t2", "t3"], say: "The checklist says: run `scripts/profile.py`. The script runs; its 250 lines are never read in." },
          { focus: ["t3", "out"], say: "Only the script's short printout enters context: a few lines of facts." }
        ]
      },
      example: {
        kind: "io", title: "Tier 3: run the script, read the result",
        input: { label: "Run in skill folder", lang: "bash", text: "python3 \\\n  scripts/profile.py \\\n  orders.csv" },
        process: { label: "250 lines, never read", icon: "terminal" },
        output: { label: "Enters context", tone: "good", text: "rows: 50,000\nduplicate order_id: 0\nnull ship_date: 212 (0.4%)\nrevenue: $398,100.00\ndates: 2026-01-01 to 2026-11-30" }
      },
      analogy: "Like a kitchen: you read the cookbook spines, open one book to cook, and use the blender without reading its wiring.",
      pitfall: "Writing the procedure into CLAUDE.md instead. Then every session pays for it, even when unused.",
      sectionIdx: 1
    },
    {
      title: "Rules vs recipes",
      headline: "Short, always-true rules go in CLAUDE.md. Long, sometimes-needed procedures become Skills.",
      visual: {
        kind: "compare", title: "Same knowledge, two setups",
        left: {
          label: "Avoid", tone: "bad", title: "15 procedures pasted in CLAUDE.md",
          body: { kind: "layers", items: [{ label: "Team rules", sub: "40 lines", tone: "primary" }, { label: "15 procedures", sub: "1,200 lines", tone: "warn", size: 4, tag: "every session" }] },
          note: "About 12,400 tokens before you type."
        },
        right: {
          label: "Do this", tone: "good", title: "Lean CLAUDE.md + 15 Skills",
          body: { kind: "layers", items: [{ label: "Team rules", sub: "40 lines", tone: "primary" }, { label: "15 descriptions", sub: "1 line each", tone: "teal", size: 1, tag: "~900 tokens" }] },
          note: "About 1,300 tokens before you type."
        },
        verdict: "Same procedures available, about 10× less startup cost."
      },
      example: {
        kind: "sim", title: "Your own startup cost",
        inputs: [
          { key: "n", label: "Procedures", min: 1, max: 30, step: 1, value: 15 },
          { key: "lines", label: "Lines per procedure", min: 5, max: 200, step: 5, value: 80 }
        ],
        outputs: [
          { key: "pasted", label: "Pasted: tokens each session", expr: "n * lines * 10 + 400", unit: "tokens", decimals: 0, tone: "warn" },
          { key: "skills", label: "As Skills: tokens", expr: "n * 60 + 400", unit: "tokens", decimals: 0, tone: "teal" },
          { label: "Saved by Skills", expr: "(1 - skills / pasted) * 100", unit: "%", decimals: 0, goodIf: ">= 50", badIf: "< 0" }
        ],
        bars: [
          { label: "Pasted in CLAUDE.md", expr: "pasted", tone: "warn", unit: "tokens", decimals: 0 },
          { label: "As Skills (descriptions)", expr: "skills", tone: "teal", unit: "tokens", decimals: 0, badIf: "> pasted" }
        ],
        presets: [
          { label: "Long procedures", values: { n: 15, lines: 80 } },
          { label: "Tiny rules", values: { n: 15, lines: 5 } }
        ],
        explain: "About 10 tokens per Markdown line, 60 per Skill description, plus 400 for the 40 team-rule lines in both. Tiny rules are cheaper left in CLAUDE.md."
      },
      analogy: "Like a fridge door versus a recipe box: the door holds the few notes you need daily; the box holds the rest.",
      pitfall: "Moving a must-always-apply rule into a Skill. If the Skill is not triggered, the rule is not read."
    }
  ],
  tryIt: {
    kind: "classify", title: "Where should it go?",
    prompt: "Sort each instruction into the file or Skill where it belongs.",
    buckets: [
      { id: "team", label: "./CLAUDE.md", tone: "primary" },
      { id: "local", label: "./CLAUDE.local.md", tone: "teal" },
      { id: "skill", label: "A Skill", tone: "violet" }
    ],
    items: [
      { text: "Columns ending in `_cents` are integers: divide by 100.0", bucket: "team", why: "A short rule every teammate and every session needs." },
      { text: "My sandbox database is at `~/dev/sandbox.duckdb`", bucket: "local", why: "Personal path for this project only. List `CLAUDE.local.md` in `.gitignore` so it stays off Git." },
      { text: "The 9-step month-end revenue reconciliation", bucket: "skill", why: "A long procedure used sometimes. Load it only when needed." },
      { text: "Never edit files in `data/raw/`", bucket: "team", why: "A shared, always-on safety rule for the whole team." },
      { text: "Profile any CSV: rows, duplicates, nulls, totals", bucket: "skill", why: "A repeatable workflow with a script: a perfect Skill." },
      { text: "Point tests at my local copy of the warehouse", bucket: "local", why: "Your machine only. Teammates have their own setup." },
      { text: "Post the weekly KPI summary to Slack", bucket: "skill", why: "Side effects: make it a Skill with `disable-model-invocation: true` so only you trigger it." }
    ]
  },
  tips: {
    analyst: "No terminal needed: drop a `data-audit` Skill folder into your repo and run `/data-audit orders.csv` from VS Code or Desktop.",
    builder: "For Skills with side effects, like Slack posts or deploys, add `disable-model-invocation: true` so only a person can trigger them."
  },
  recap: [
    { icon: "users", text: "Team rules in `./CLAUDE.md`; personal ones in `./CLAUDE.local.md`." },
    { icon: "folder", text: "A subfolder's CLAUDE.md loads only when Claude works there." },
    { icon: "book", text: "Skills: description always, recipe when used, scripts run unread." }
  ]
};

VISUAL_LESSONS["6.3"] = {
  goal: "Shrink a bloated 94,000-token session below 5% of a 200K window without losing a single verified number.",
  hook: "Some cuts free tokens. Others quietly delete the rule that keeps your revenue right. Can you tell them apart?",
  terms: [
    { term: "context budget", plain: "the tokens available in the window; here 200,000" },
    { term: "MCP server", plain: "a connector that gives Claude extra tools" },
    { term: "facts file", plain: "verified numbers on disk: compaction can't blur them; Claude re-reads them" }
  ],
  bigPicture: {
    kind: "layers", orientation: "horizontal", title: "The lab's starting session",
    items: [
      { label: "Procedures", short: "34K", sub: "34K, pasted into CLAUDE.md", size: 34, tone: "warn" },
      { label: "Dead ends", short: "28K", sub: "28K of failed turns", size: 28, tone: "pink" },
      { label: "MCP", short: "24K", sub: "24K of idle tool schemas", size: 24, tone: "violet" },
      { label: "Core", short: "8K", sub: "8K of real work", size: 8, tone: "teal" },
      { label: "Free", short: "106K", sub: "106K left", size: 106, tone: "neutral" }
    ],
    brackets: [{ from: 0, to: 3, label: "94K used (47%)", tone: "warn" }],
    caption: "Goal: 10,000 tokens or fewer (5%), with the $398,100.00 baseline and every rule intact."
  },
  concepts: [
    {
      title: "Cut weight, keep facts",
      headline: "Good cuts remove tokens Claude doesn't need. Bad cuts delete a fact it does, and the numbers go wrong.",
      visual: {
        kind: "transform", title: "One deleted line, 100× wrong",
        before: { kind: "table", columns: ["column", "sum"], rows: [["revenue_cents", "39,810,000"]] },
        op: { label: "Cents rule deleted", sub: "no longer divides by 100", icon: "trash" },
        after: { kind: "text", tone: "bad", text: "Report says revenue is $39,810,000. The truth is $398,100.00, 100× smaller." },
        caption: "Deleting the cents rule saved about 600 tokens and broke every money figure."
      },
      example: {
        kind: "code", lang: "markdown", title: "Save facts to disk before you compact",
        code: "# reports/facts.md\n# verified 2026-12-15\nbaseline_rows: 50,000\nbaseline_usd: 398,100.00\njoin_key: order_id\nrule: _cents / 100.0 = USD\nfailing: test_monthly_total",
        notes: [
          { line: 4, text: "The exact figure, not about $400K.", tone: "good" },
          { line: 6, text: "Rules restated where a summary cannot blur them.", tone: "info" }
        ]
      },
      analogy: "Like packing for a flight: drop the extra shoes, never the passport.",
      pitfall: "Judging a cut only by tokens saved. Ask: does Claude still know every rule and number?",
      sectionIdx: 0
    },
    {
      title: "What fills the window",
      headline: "Before you type, system prompt, rules, memory and tool names load. In Anthropic's example that is 7,850 tokens.",
      visual: {
        kind: "bars", title: "Tokens loaded before you type",
        items: [
          { label: "System prompt", value: 4200, tone: "neutral" },
          { label: "Project CLAUDE.md", value: 1800, tone: "primary" },
          { label: "Auto memory (MEMORY.md)", value: 680, tone: "info" },
          { label: "Skill descriptions", value: 450, tone: "violet" },
          { label: "~/.claude/CLAUDE.md", value: 320, tone: "primary" },
          { label: "Environment info", value: 280, tone: "neutral" },
          { label: "MCP tool names", value: 120, tone: "teal" }
        ],
        caption: "Example session from the Claude Code docs. Your numbers vary: run `/context` to see yours."
      },
      example: {
        kind: "table", title: "The same session, later on",
        columns: ["moment", "tokens in use"],
        rows: [["Before you type", "7,850"], ["After the task", "22,225"], ["After /compact", "17,095"]],
        highlight: [{ row: 2, tone: "good" }],
        note: "/compact turned the chat into a 1,725-token summary. Startup files, recent files and the skill used were reloaded."
      },
      analogy: "Like a phone's storage: the system and apps take space before you take a single photo.",
      pitfall: "Guessing what fills context. Run `/context` and read the breakdown instead."
    }
  ],
  tips: {
    analyst: "A lean context also keeps rules like `WHERE is_internal_test = FALSE` from slipping out mid-analysis.",
    builder: "The lab assumes MCP tool search is off. With it on (the default), idle servers cost little more than tool names: check `/context`."
  },
  recap: [
    { icon: "layers", text: "Always-loaded tokens are paid every turn; keep startup lean." },
    { icon: "scissors", text: "Cut tokens Claude doesn't need, never facts it does." },
    { icon: "file", text: "Write key numbers to disk before any `/compact`." }
  ]
};
