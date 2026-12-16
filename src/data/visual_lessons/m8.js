/* Module 8 visual lessons: degrees of autonomy and agent patterns, production loop engineering (8.1, 8.2, 8.3).
 * Schema: docs/VISUAL_CONTRACT.md. Pattern names follow Anthropic's "Building effective agents"; CLI flags
 * (-p, -w, --max-turns, --max-budget-usd, --allowedTools) checked against code.claude.com/docs, December 2026. */

/* ---------- 8.1 svg: the complexity ladder ---------- */
const VL81_LADDER_SVG = `<svg viewBox='0 0 720 330' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='20' y='40' font-size='19' font-weight='700'>Climb one rung at a time</text>
  <text class='vk-t-muted' x='20' y='65' font-size='15'>Each rung up: more cost, more variance</text>
  <path class='vk-arrow' d='M40 196 L 512 40'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='16' y='214' width='168' height='102' rx='12' stroke-width='2'/>
  <text class='vk-t-teal' x='100' y='238' text-anchor='middle' font-size='13' font-weight='700'>LEVEL 0 · START HERE</text>
  <text class='vk-t' x='100' y='262' text-anchor='middle' font-size='18' font-weight='700'>Code / SQL</text>
  <text class='vk-t-muted' x='100' y='283' text-anchor='middle' font-size='14'>nightly revenue SQL</text>
  <text class='vk-t-teal' x='100' y='305' text-anchor='middle' font-size='14' font-weight='700'>0 model calls</text>
  <rect class='vk-f-soft-info vk-s-info' x='190' y='160' width='168' height='156' rx='12' stroke-width='2'/>
  <text class='vk-t-info' x='274' y='184' text-anchor='middle' font-size='13' font-weight='700'>LEVEL 1</text>
  <text class='vk-t' x='274' y='208' text-anchor='middle' font-size='18' font-weight='700'>One prompt</text>
  <text class='vk-t-muted' x='274' y='229' text-anchor='middle' font-size='14'>invoice PDF to JSON</text>
  <text class='vk-t-muted' x='274' y='249' text-anchor='middle' font-size='14'>one call or a skill</text>
  <text class='vk-t-info' x='274' y='305' text-anchor='middle' font-size='14' font-weight='700'>1 model call</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='364' y='106' width='168' height='210' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='448' y='130' text-anchor='middle' font-size='13' font-weight='700'>LEVEL 2</text>
  <text class='vk-t' x='448' y='154' text-anchor='middle' font-size='18' font-weight='700'>Workflow</text>
  <text class='vk-t-muted' x='448' y='175' text-anchor='middle' font-size='14'>extract, check, load</text>
  <text class='vk-t-violet' x='448' y='201' text-anchor='middle' font-size='14' font-weight='700'>all 5 patterns:</text>
  <text class='vk-t-muted' x='448' y='221' text-anchor='middle' font-size='14'>chain, route, parallel,</text>
  <text class='vk-t-muted' x='448' y='241' text-anchor='middle' font-size='14'>orchestrator, evaluator</text>
  <text class='vk-t-violet' x='448' y='305' text-anchor='middle' font-size='14' font-weight='700'>several calls</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='538' y='52' width='168' height='264' rx='12' stroke-width='2'/>
  <text class='vk-t-primary' x='622' y='76' text-anchor='middle' font-size='13' font-weight='700'>LEVEL 3</text>
  <text class='vk-t' x='622' y='100' text-anchor='middle' font-size='18' font-weight='700'>Agent loop</text>
  <text class='vk-t-muted' x='622' y='121' text-anchor='middle' font-size='14'>find why churn rose</text>
  <text class='vk-t-muted' x='622' y='147' text-anchor='middle' font-size='14'>model picks each</text>
  <text class='vk-t-muted' x='622' y='167' text-anchor='middle' font-size='14'>tool call, and</text>
  <text class='vk-t-muted' x='622' y='187' text-anchor='middle' font-size='14'>when to stop</text>
  <text class='vk-t-primary' x='622' y='305' text-anchor='middle' font-size='14' font-weight='700'>many calls, varies</text>
</svg>`;

const VL81_LADDER_NARROW = `<svg viewBox='0 0 360 540' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='16' y='30' font-size='19' font-weight='700'>Climb one rung at a time</text>
  <text class='vk-t-muted' x='16' y='52' font-size='14'>Each rung up: more cost, more variance</text>
  <path class='vk-arrow' d='M28 524 V 76'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='52' y='68' width='296' height='124' rx='12' stroke-width='2'/>
  <text class='vk-t-primary' x='68' y='94' font-size='13' font-weight='700'>LEVEL 3</text>
  <text class='vk-t-primary' x='332' y='94' text-anchor='end' font-size='14' font-weight='700'>many calls, varies</text>
  <text class='vk-t' x='68' y='120' font-size='18' font-weight='700'>Agent loop</text>
  <text class='vk-t-muted' x='68' y='143' font-size='14'>find why churn rose</text>
  <text class='vk-t-muted' x='68' y='163' font-size='14'>model picks each tool call</text>
  <text class='vk-t-muted' x='68' y='183' font-size='14'>and when to stop</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='52' y='200' width='296' height='124' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='68' y='226' font-size='13' font-weight='700'>LEVEL 2</text>
  <text class='vk-t-violet' x='332' y='226' text-anchor='end' font-size='14' font-weight='700'>several calls</text>
  <text class='vk-t' x='68' y='252' font-size='18' font-weight='700'>Workflow</text>
  <text class='vk-t-muted' x='68' y='275' font-size='14'>extract, check, load</text>
  <text class='vk-t-violet' x='68' y='295' font-size='14'>all 5 patterns: chain, route,</text>
  <text class='vk-t-violet' x='68' y='315' font-size='14'>parallel, orchestrator, evaluator</text>
  <rect class='vk-f-soft-info vk-s-info' x='52' y='332' width='296' height='104' rx='12' stroke-width='2'/>
  <text class='vk-t-info' x='68' y='358' font-size='13' font-weight='700'>LEVEL 1</text>
  <text class='vk-t-info' x='332' y='358' text-anchor='end' font-size='14' font-weight='700'>1 model call</text>
  <text class='vk-t' x='68' y='384' font-size='18' font-weight='700'>One prompt</text>
  <text class='vk-t-muted' x='68' y='407' font-size='14'>invoice PDF to JSON</text>
  <text class='vk-t-muted' x='68' y='427' font-size='14'>one call or a skill</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='52' y='444' width='296' height='84' rx='12' stroke-width='2'/>
  <text class='vk-t-teal' x='68' y='470' font-size='13' font-weight='700'>LEVEL 0 · START HERE</text>
  <text class='vk-t-teal' x='332' y='470' text-anchor='end' font-size='14' font-weight='700'>0 model calls</text>
  <text class='vk-t' x='68' y='496' font-size='18' font-weight='700'>Code / SQL</text>
  <text class='vk-t-muted' x='68' y='516' font-size='14'>nightly revenue SQL</text>
</svg>`;

/* ---------- 8.1 svgs: routing and parallel workflows ---------- */
const VL81_ROUTE_SVG = `<svg viewBox='0 0 720 240' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='16' y='88' width='128' height='64' rx='12'/>
  <text class='vk-t' x='80' y='116' text-anchor='middle' font-size='17' font-weight='700'>Ticket</text>
  <text class='vk-t-muted' x='80' y='137' text-anchor='middle' font-size='14'>from a user</text>
  <path class='vk-arrow' d='M146 120 H 196'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='200' y='78' width='184' height='84' rx='14' stroke-width='2'/>
  <text class='vk-t-warn' x='292' y='114' text-anchor='middle' font-size='18' font-weight='700'>Classify</text>
  <text class='vk-t-muted' x='292' y='137' text-anchor='middle' font-size='14'>small, fast model</text>
  <path class='vk-arrow' d='M386 110 C 424 110, 430 46, 470 46'/>
  <path class='vk-arrow' d='M386 120 H 470'/>
  <path class='vk-arrow' d='M386 130 C 424 130, 430 194, 470 194'/>
  <rect class='vk-f-soft-info vk-s-info' x='476' y='18' width='228' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-info' x='590' y='42' text-anchor='middle' font-size='16' font-weight='700'>Billing prompt</text>
  <text class='vk-t-muted' x='590' y='62' text-anchor='middle' font-size='14'>refunds and invoices</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='476' y='92' width='228' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='590' y='116' text-anchor='middle' font-size='16' font-weight='700'>Bug-report prompt</text>
  <text class='vk-t-muted' x='590' y='136' text-anchor='middle' font-size='14'>asks for repro steps</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='476' y='166' width='228' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-teal' x='590' y='190' text-anchor='middle' font-size='16' font-weight='700'>How-to prompt</text>
  <text class='vk-t-muted' x='590' y='210' text-anchor='middle' font-size='14'>links the right doc</text>
</svg>`;

const VL81_PARALLEL_SVG = `<svg viewBox='0 0 720 250' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='16' y='88' width='144' height='64' rx='12'/>
  <text class='vk-t' x='88' y='116' text-anchor='middle' font-size='16' font-weight='700'>New SQL query</text>
  <text class='vk-t-muted' x='88' y='137' text-anchor='middle' font-size='14'>one input</text>
  <path class='vk-arrow' d='M162 110 C 200 110, 200 46, 232 46'/>
  <path class='vk-arrow' d='M162 120 H 232'/>
  <path class='vk-arrow' d='M162 130 C 200 130, 200 194, 232 194'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='236' y='18' width='230' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='351' y='42' text-anchor='middle' font-size='16' font-weight='700'>Grain check</text>
  <text class='vk-t-muted' x='351' y='62' text-anchor='middle' font-size='14'>one row per order?</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='236' y='92' width='230' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='351' y='116' text-anchor='middle' font-size='16' font-weight='700'>Join check</text>
  <text class='vk-t-muted' x='351' y='136' text-anchor='middle' font-size='14'>any row fan-out?</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='236' y='166' width='230' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='351' y='190' text-anchor='middle' font-size='16' font-weight='700'>Filter check</text>
  <text class='vk-t-muted' x='351' y='210' text-anchor='middle' font-size='14'>test accounts removed?</text>
  <path class='vk-arrow' d='M468 46 C 506 46, 506 110, 542 110'/>
  <path class='vk-arrow' d='M468 120 H 542'/>
  <path class='vk-arrow' d='M468 194 C 506 194, 506 130, 542 130'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='546' y='86' width='158' height='68' rx='14' stroke-width='2'/>
  <text class='vk-t-teal' x='625' y='115' text-anchor='middle' font-size='17' font-weight='700'>Merge</text>
  <text class='vk-t-muted' x='625' y='137' text-anchor='middle' font-size='14'>code combines</text>
  <text class='vk-t-muted' x='351' y='244' text-anchor='middle' font-size='14'>all three run at the same time</text>
</svg>`;

/* ---------- 8.1 svg: orchestrator-workers ---------- */
const VL81_ORCH_SVG = `<svg viewBox='0 0 720 290' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='366' y='28' text-anchor='middle' font-size='17' font-weight='700'>Why did weekly signups drop 18%?</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='16' y='110' width='174' height='84' rx='14' stroke-width='2'/>
  <text class='vk-t-primary' x='103' y='146' text-anchor='middle' font-size='18' font-weight='700'>Lead model</text>
  <text class='vk-t-muted' x='103' y='168' text-anchor='middle' font-size='14'>picks the subtasks</text>
  <path class='vk-arrow' d='M192 144 C 226 144, 224 76, 256 76'/>
  <path class='vk-arrow' d='M192 152 H 256'/>
  <path class='vk-arrow' d='M192 160 C 226 160, 224 230, 256 230'/>
  <rect class='vk-paper' x='262' y='48' width='208' height='56' rx='12'/>
  <text class='vk-t' x='366' y='72' text-anchor='middle' font-size='16' font-weight='700'>Traffic sources</text>
  <text class='vk-t-muted' x='366' y='92' text-anchor='middle' font-size='14'>normal, no change</text>
  <rect class='vk-f-soft-warn vk-s-warn' x='262' y='124' width='208' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-warn' x='366' y='148' text-anchor='middle' font-size='16' font-weight='700'>Signup form</text>
  <text class='vk-t-muted' x='366' y='168' text-anchor='middle' font-size='14'>mobile errors 31% since 4.2</text>
  <rect class='vk-paper' x='262' y='200' width='208' height='56' rx='12'/>
  <text class='vk-t' x='366' y='224' text-anchor='middle' font-size='16' font-weight='700'>Tracking pipeline</text>
  <text class='vk-t-muted' x='366' y='244' text-anchor='middle' font-size='14'>events arriving fine</text>
  <path class='vk-arrow' d='M472 76 C 506 76, 506 144, 536 144'/>
  <path class='vk-arrow' d='M472 152 H 536'/>
  <path class='vk-arrow' d='M472 228 C 506 228, 506 160, 536 160'/>
  <rect class='vk-f-soft-good vk-s-good' x='540' y='106' width='164' height='92' rx='14' stroke-width='2'/>
  <text class='vk-t-good' x='622' y='138' text-anchor='middle' font-size='18' font-weight='700'>Answer</text>
  <text class='vk-t-muted' x='622' y='160' text-anchor='middle' font-size='14'>mobile form broke</text>
  <text class='vk-t-muted' x='622' y='179' text-anchor='middle' font-size='14'>in release 4.2</text>
  <text class='vk-t-muted' x='366' y='280' text-anchor='middle' font-size='14'>workers picked from the question, not a fixed list</text>
</svg>`;

const VL81_ORCH_NARROW = `<svg viewBox='0 0 360 520' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='180' y='26' text-anchor='middle' font-size='16' font-weight='700'>Why did weekly signups drop 18%?</text>
  <rect class='vk-f-soft-primary vk-s-primary' x='70' y='42' width='220' height='66' rx='14' stroke-width='2'/>
  <text class='vk-t-primary' x='180' y='70' text-anchor='middle' font-size='18' font-weight='700'>Lead model</text>
  <text class='vk-t-muted' x='180' y='92' text-anchor='middle' font-size='14'>picks the subtasks</text>
  <path class='vk-line' d='M70 75 H 24 V 310'/>
  <rect class='vk-paper' x='48' y='134' width='264' height='56' rx='12'/>
  <text class='vk-t' x='180' y='158' text-anchor='middle' font-size='16' font-weight='700'>Traffic sources</text>
  <text class='vk-t-muted' x='180' y='178' text-anchor='middle' font-size='14'>normal, no change</text>
  <path class='vk-arrow' d='M24 162 H 44'/>
  <path class='vk-line' d='M312 162 H 336'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='48' y='208' width='264' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-warn' x='180' y='232' text-anchor='middle' font-size='16' font-weight='700'>Signup form</text>
  <text class='vk-t-muted' x='180' y='252' text-anchor='middle' font-size='14'>mobile errors 31% since 4.2</text>
  <path class='vk-arrow' d='M24 236 H 44'/>
  <path class='vk-line' d='M312 236 H 336'/>
  <rect class='vk-paper' x='48' y='282' width='264' height='56' rx='12'/>
  <text class='vk-t' x='180' y='306' text-anchor='middle' font-size='16' font-weight='700'>Tracking pipeline</text>
  <text class='vk-t-muted' x='180' y='326' text-anchor='middle' font-size='14'>events arriving fine</text>
  <path class='vk-arrow' d='M24 310 H 44'/>
  <path class='vk-line' d='M312 310 H 336'/>
  <path class='vk-arrow' d='M336 162 V 412 H 294'/>
  <rect class='vk-f-soft-good vk-s-good' x='70' y='372' width='220' height='80' rx='14' stroke-width='2'/>
  <text class='vk-t-good' x='180' y='400' text-anchor='middle' font-size='18' font-weight='700'>Answer</text>
  <text class='vk-t-muted' x='180' y='421' text-anchor='middle' font-size='14'>mobile form broke</text>
  <text class='vk-t-muted' x='180' y='440' text-anchor='middle' font-size='14'>in release 4.2</text>
  <text class='vk-t-muted' x='180' y='484' text-anchor='middle' font-size='14'>workers picked from the question,</text>
  <text class='vk-t-muted' x='180' y='504' text-anchor='middle' font-size='14'>not from a fixed list</text>
</svg>`;

const VL81_ROUTE_NARROW = `<svg viewBox='0 0 360 444' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='100' y='12' width='160' height='58' rx='12'/>
  <text class='vk-t' x='180' y='38' text-anchor='middle' font-size='17' font-weight='700'>Ticket</text>
  <text class='vk-t-muted' x='180' y='59' text-anchor='middle' font-size='14'>from a user</text>
  <path class='vk-arrow' d='M180 72 V 94'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='80' y='98' width='200' height='70' rx='14' stroke-width='2'/>
  <text class='vk-t-warn' x='180' y='128' text-anchor='middle' font-size='18' font-weight='700'>Classify</text>
  <text class='vk-t-muted' x='180' y='150' text-anchor='middle' font-size='14'>small, fast model</text>
  <path class='vk-line' d='M80 133 H 24 V 392'/>
  <rect class='vk-f-soft-info vk-s-info' x='48' y='200' width='296' height='60' rx='12' stroke-width='2'/>
  <text class='vk-t-info' x='196' y='226' text-anchor='middle' font-size='16' font-weight='700'>Billing prompt</text>
  <text class='vk-t-muted' x='196' y='247' text-anchor='middle' font-size='14'>refunds and invoices</text>
  <path class='vk-arrow' d='M24 230 H 44'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='48' y='280' width='296' height='60' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='196' y='306' text-anchor='middle' font-size='16' font-weight='700'>Bug-report prompt</text>
  <text class='vk-t-muted' x='196' y='327' text-anchor='middle' font-size='14'>asks for repro steps</text>
  <path class='vk-arrow' d='M24 310 H 44'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='48' y='360' width='296' height='60' rx='12' stroke-width='2'/>
  <text class='vk-t-teal' x='196' y='386' text-anchor='middle' font-size='16' font-weight='700'>How-to prompt</text>
  <text class='vk-t-muted' x='196' y='407' text-anchor='middle' font-size='14'>links the right doc</text>
  <path class='vk-arrow' d='M24 390 H 44'/>
</svg>`;

const VL81_PARALLEL_NARROW = `<svg viewBox='0 0 360 440' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='90' y='12' width='180' height='60' rx='12'/>
  <text class='vk-t' x='180' y='38' text-anchor='middle' font-size='16' font-weight='700'>New SQL query</text>
  <text class='vk-t-muted' x='180' y='60' text-anchor='middle' font-size='14'>one input</text>
  <path class='vk-line' d='M90 42 H 24 V 286'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='48' y='100' width='264' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='180' y='124' text-anchor='middle' font-size='16' font-weight='700'>Grain check</text>
  <text class='vk-t-muted' x='180' y='144' text-anchor='middle' font-size='14'>one row per order?</text>
  <path class='vk-arrow' d='M24 128 H 44'/>
  <path class='vk-line' d='M312 128 H 336'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='48' y='174' width='264' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='180' y='198' text-anchor='middle' font-size='16' font-weight='700'>Join check</text>
  <text class='vk-t-muted' x='180' y='218' text-anchor='middle' font-size='14'>any row fan-out?</text>
  <path class='vk-arrow' d='M24 202 H 44'/>
  <path class='vk-line' d='M312 202 H 336'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='48' y='248' width='264' height='56' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='180' y='272' text-anchor='middle' font-size='16' font-weight='700'>Filter check</text>
  <text class='vk-t-muted' x='180' y='292' text-anchor='middle' font-size='14'>test accounts removed?</text>
  <path class='vk-arrow' d='M24 276 H 44'/>
  <path class='vk-line' d='M312 276 H 336'/>
  <path class='vk-arrow' d='M336 128 V 362 H 274'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='86' y='330' width='184' height='64' rx='14' stroke-width='2'/>
  <text class='vk-t-teal' x='178' y='357' text-anchor='middle' font-size='17' font-weight='700'>Merge</text>
  <text class='vk-t-muted' x='178' y='380' text-anchor='middle' font-size='14'>code combines</text>
  <text class='vk-t-muted' x='180' y='424' text-anchor='middle' font-size='14'>all three run at the same time</text>
</svg>`;

VISUAL_LESSONS["8.1"] = {
  goal: "Choose the simplest setup that does the job: plain code, one prompt, a workflow, or an agent loop.",
  hook: "A teammate built a five-agent system for a nightly revenue total. A 30-line SQL query would cost nothing and never vary.",
  terms: [
    { term: "autonomy", plain: "how much the model decides, instead of your code" },
    { term: "workflow", plain: "model calls wired together and run by your code" },
    { term: "agent", plain: "a model picking its own tools and next step, in a loop" },
    { term: "gate", plain: "a plain code check between steps that stops bad output" },
    { term: "orchestrator", plain: "a lead model that splits work and hands it out" },
    { term: "evaluator", plain: "a checker that grades output and asks for fixes" }
  ],
  bigPicture: {
    kind: "svg", title: "The complexity ladder", svg: VL81_LADDER_SVG, svgNarrow: VL81_LADDER_NARROW,
    alt: "A four-step staircase. Level 0 code or SQL with zero model calls. Level 1 one prompt with one call. Level 2 workflows, which hold all five Anthropic patterns: chain, route, parallel, orchestrator-workers and evaluator-optimizer. Level 3 an agent loop where the model picks each tool call and when to stop. Each rung up adds cost and variance.",
    caption: "Anthropic and Andrew Ng teach the same rule: autonomy is a dial, so turn it up only when the lower rung fails."
  },
  concepts: [
    {
      title: "Lowest rung that works",
      headline: "Each rung up adds model calls, cost and unpredictability. Use the lowest rung that reliably solves the job.",
      visual: {
        kind: "cards", title: "Four rungs, side by side",
        items: [
          { icon: "database", title: "Code / SQL", tag: "Level 0", tone: "teal", meters: [{ label: "Predictable", value: 5 }, { label: "Low cost", value: 5 }, { label: "Flexible", value: 1 }], points: ["Known steps, exact answers", "e.g. nightly revenue rollup"] },
          { icon: "message", title: "One prompt", tag: "Level 1", tone: "info", meters: [{ label: "Predictable", value: 4 }, { label: "Low cost", value: 4 }, { label: "Flexible", value: 2 }], points: ["One clear task, one call", "e.g. invoice PDF to JSON"] },
          { icon: "branch", title: "Workflow", tag: "Level 2", tone: "violet", meters: [{ label: "Predictable", value: 3 }, { label: "Low cost", value: 3 }, { label: "Flexible", value: 3 }], points: ["Your code runs the steps", "e.g. extract, check, then load"] },
          { icon: "loop", title: "Agent loop", tag: "Level 3", tone: "primary", meters: [{ label: "Predictable", value: 2 }, { label: "Low cost", value: 1 }, { label: "Flexible", value: 5 }], points: ["The model picks each tool call", "e.g. find why churn rose"] }
        ]
      },
      example: {
        kind: "sim", title: "One nightly job, priced per month",
        inputs: [
          { key: "cpc", label: "Cost per model call ($)", min: 0.01, max: 0.2, step: 0.01, value: 0.05 },
          { key: "steps", label: "Calls per agent run", min: 5, max: 60, step: 5, value: 25 },
          { key: "runs", label: "Runs per month", min: 1, max: 60, step: 1, value: 30 }
        ],
        outputs: [
          { key: "wf", label: "3-step workflow", expr: "runs * cpc * 3", prefix: "$", decimals: 2, tone: "violet" },
          { key: "ag", label: "Agent loop", expr: "runs * cpc * steps", prefix: "$", decimals: 2, goodIf: "<= 10", badIf: "> 25" },
          { label: "Agent vs workflow cost", expr: "ag / wf", unit: "×", decimals: 1 }
        ],
        bars: [
          { label: "Level 0: SQL", expr: "0", tone: "teal", prefix: "$", decimals: 2 },
          { label: "Level 1: one prompt", expr: "runs * cpc", tone: "info", prefix: "$", decimals: 2 },
          { label: "Level 2: 3-step workflow", expr: "wf", tone: "violet", prefix: "$", decimals: 2 },
          { label: "Level 3: agent loop", expr: "ag", tone: "primary", prefix: "$", decimals: 2 }
        ],
        presets: [{ label: "Short agent run", values: { steps: 10 } }, { label: "Long agent run", values: { steps: 60 } }],
        explain: "Illustrative prices. The SQL version costs $0 in model calls and gives the same answer every night."
      },
      analogy: "You would not hire a project manager to flip a light switch. Match the machinery to the job.",
      pitfall: "Starting with an agent because it sounds advanced. First prove the simpler rung cannot do it.",
      sectionIdx: 0
    },
    {
      title: "Fixed workflows: your code steers",
      headline: "In the three simplest workflows your code fixes the path: chain steps with checks, route each input, or run parts in parallel.",
      visual: {
        kind: "scenarios", title: "Three workflow patterns",
        prompt: "Pick a pattern to see its shape.",
        options: [
          {
            label: "Chain",
            visual: {
              kind: "flow", layout: "row",
              nodes: [
                { id: "x", label: "Extract JSON", sub: "from invoice PDF", icon: "document", tone: "info" },
                { id: "g", label: "Gate", sub: "items sum to total?", icon: "scale", tone: "warn" },
                { id: "s", label: "Write SQL", sub: "insert the rows", icon: "database", tone: "violet" },
                { id: "b", label: "Brief", sub: "2-line summary", icon: "message", tone: "teal" }
              ],
              steps: [
                { focus: ["x", "g", "s", "b"], say: "Fixed steps, one after another, with a plain code check between them." },
                { focus: ["x"], say: "Call 1: the model pulls the fields out of an invoice PDF as JSON." },
                { focus: ["x", "g"], say: "A few lines of code check that the line items add up to the total." },
                { focus: ["g", "s"], say: "Only checked data moves on. Call 2 writes the SQL insert." },
                { focus: ["s", "b"], say: "Call 3 writes a short brief from the loaded data." }
              ]
            },
            verdict: "Prompt chaining: best when you can list the steps in advance."
          },
          {
            label: "Route",
            visual: { kind: "svg", svg: VL81_ROUTE_SVG, svgNarrow: VL81_ROUTE_NARROW, alt: "A ticket goes to a small, fast classifier model, which sends it to one of three specialist prompts: billing, bug report or how-to." },
            verdict: "Routing: each type gets a specialist prompt, and easy ones can go to a smaller, cheaper model."
          },
          {
            label: "Parallel",
            visual: { kind: "svg", svg: VL81_PARALLEL_SVG, svgNarrow: VL81_PARALLEL_NARROW, alt: "One SQL query fans out to three focused checks that run at the same time: grain, join and filter. Code merges their findings." },
            verdict: "Parallelization: independent checks run at once, so it is faster and each stays focused."
          }
        ]
      },
      example: {
        kind: "table", title: "A gated chain on one invoice",
        columns: ["Step", "Output", "Check"],
        rows: [
          ["Extract", "total $1,280", "-"],
          ["Gate", "items $1,180 ≠ $1,280", "retry"],
          ["Extract again", "$400+$600+$280", "-"],
          ["Gate", "items $1,280 = $1,280", "pass"],
          ["Write SQL", "INSERT 3 rows", "-"],
          ["Brief", "2 lines", "-"]
        ],
        highlight: [{ row: 1, tone: "bad" }, { row: 3, col: 2, tone: "good" }],
        note: "The gate is plain code, not a model. It caught $280 misread as $180 before the bad total reached the database."
      },
      pitfall: "Skipping the gate. Without a code check between steps, one bad extraction flows straight into your tables."
    },
    {
      title: "Orchestrator and workers",
      headline: "When the subtasks depend on the question, a lead model picks them, hands each to a worker, and combines what they find.",
      visual: {
        kind: "svg", title: "One lead, three workers", svg: VL81_ORCH_SVG, svgNarrow: VL81_ORCH_NARROW,
        alt: "A lead model splits the question why signups dropped 18% into three worker tasks: traffic sources (normal), signup form (mobile errors 31% since release 4.2) and tracking pipeline (fine). The answer: the mobile form broke in release 4.2.",
        caption: "Still a workflow: your code runs the loop; the lead only picks subtasks. A true agent also picks its tools and when to stop."
      },
      example: {
        kind: "io", title: "What the lead decided, step by step",
        input: { label: "Question", text: "Weekly signups dropped 18%. Why?" },
        process: { label: "Lead model plans", icon: "brain" },
        output: { label: "Its plan and result", text: "1. Check traffic by source: normal\n2. Check form errors by device: mobile 31% since release 4.2\n3. Rule out tracking: events fine\n\nAnswer: the mobile signup form broke in release 4.2.", tone: "good" },
        caption: "The lead chose these three checks from this question. A revenue question would get different workers; no fixed list covers every question."
      },
      pitfall: "Jumping to a full agent. If a lead model picking subtasks is enough, keep your code in charge of the loop."
    },
    {
      title: "Evaluator loops",
      headline: "Pair a builder with a checker: the builder drafts, tests and a reviewer grade it, and fixes repeat until everything passes.",
      visual: {
        kind: "flow", layout: "loop", title: "Evaluator and optimizer",
        caption: "Anthropic files this under workflows too: your code runs the rounds and enforces the round limit.",
        nodes: [
          { id: "build", label: "Builder drafts", sub: "against a written spec", icon: "pencil", tone: "primary" },
          { id: "check", label: "Checker grades", sub: "tests + reviewer", icon: "scale", tone: "warn" },
          { id: "fb", label: "Feedback", sub: "exact failures", icon: "message", tone: "violet" }
        ],
        edges: [
          { from: "build", to: "check", label: "draft" },
          { from: "check", to: "fb", label: "fails" },
          { from: "fb", to: "build", label: "fix" }
        ],
        steps: [
          { focus: ["build", "check", "fb"], say: "One model builds, another checks, and the loop runs until checks pass or a round limit hits." },
          { focus: ["build"], say: "The builder writes a first draft against a written spec." },
          { focus: ["build", "check"], say: "The checker runs the tests and compares the draft to the spec." },
          { focus: ["check", "fb"], say: "Each failure becomes specific feedback: which test, which line, what was expected." },
          { focus: ["fb", "build"], say: "The builder fixes only those issues, and the loop goes round again." },
          { focus: ["check"], say: "Stop when everything passes, or after a fixed number of rounds." }
        ]
      },
      example: {
        kind: "table", title: "Three rounds on a retention query",
        columns: ["Loop", "Tests", "Issues", "Next"],
        rows: [[1, "9/12", 3, "fix"], [2, "12/12", 1, "fix"], [3, "12/12", 0, "ship"]],
        highlight: [{ row: 0, col: 1, tone: "bad" }, { row: 2, tone: "good", tag: "done" }],
        note: "Tests = passing unit tests; issues = reviewer findings. Andrew Ng's tip: reflection works best with hard signals like test results, not just opinions."
      },
      pitfall: "A loop with no round limit. If a check can never pass, the loop keeps spending money."
    }
  ],
  tryIt: {
    kind: "classify", title: "Which rung fits?",
    prompt: "Put each job on the lowest rung that solves it reliably.",
    buckets: [
      { id: "code", label: "Code or SQL", tone: "teal" },
      { id: "wf", label: "Prompt or workflow", tone: "violet" },
      { id: "agent", label: "Agent loop", tone: "primary" }
    ],
    items: [
      { text: "Nightly revenue total for the CFO dashboard", bucket: "code", why: "Fixed steps and one exact answer: SQL does it for $0, the same every night." },
      { text: "Dedupe 2 million customer rows on email", bucket: "code", why: "A deterministic rule. pandas or SQL does it exactly." },
      { text: "Turn 500 invoice PDFs into JSON, with a sum check", bucket: "wf", why: "Known steps: extract, then a code gate. A chain is enough." },
      { text: "Send each support ticket to billing, bugs or how-to", bucket: "wf", why: "Routing: classify, then a fixed handler for each type." },
      { text: "Summarize one meeting transcript", bucket: "wf", why: "One well-specified prompt does it." },
      { text: "Find why churn rose, choosing each query as you go", bucket: "agent", why: "Nobody can script it: each next query and tool depends on what the last one revealed." },
      { text: "Refactor a data pipeline spread across 12 files", bucket: "agent", why: "Which files must change is only known while working." }
    ]
  },
  tips: {
    analyst: "Asked 'agent or dbt script?': recurring KPIs stay as SQL or dbt; open-ended root-cause questions can use an agent over certified views.",
    builder: "Reflection pays off most when the checker sees hard signals: failing tests, reconciliation diffs, schema errors. Opinion-only critique helps far less."
  },
  recap: [
    { icon: "target", text: "Use the lowest rung that solves the job reliably." },
    { icon: "branch", text: "Workflows: your code runs the steps. Agents: the model picks each tool call." },
    { icon: "loop", text: "Evaluator loops need hard checks and a round limit." }
  ]
};

/* ---------- 8.2 svg: git worktrees ---------- */
const VL82_WORKTREE_SVG = `<svg viewBox='0 0 720 300' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-neutral' x='150' y='12' width='420' height='58' rx='14'/>
  <text class='vk-t' x='360' y='38' text-anchor='middle' font-size='17' font-weight='700'>One repo, one shared git history</text>
  <text class='vk-t-muted' x='360' y='59' text-anchor='middle' font-size='14'>every folder commits here</text>
  <path class='vk-line' d='M360 70 V 90 M125 90 H 595 M125 90 V 112 M360 90 V 112 M595 90 V 112'/>
  <rect class='vk-paper' x='20' y='110' width='84' height='22' rx='6'/>
  <rect class='vk-paper' x='20' y='122' width='210' height='166' rx='12'/>
  <text class='vk-t' x='125' y='156' text-anchor='middle' font-size='17' font-weight='700'>Main folder</text>
  <text class='vk-t' x='125' y='178' text-anchor='middle' font-size='14'>the repo root (you)</text>
  <text class='vk-t-muted' x='125' y='198' text-anchor='middle' font-size='14'>branch main</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='255' y='110' width='84' height='22' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='255' y='122' width='210' height='166' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='360' y='156' text-anchor='middle' font-size='17' font-weight='700'>Agent 1</text>
  <text class='vk-t' x='360' y='178' text-anchor='middle' font-size='14'>.claude/worktrees/fix-sql</text>
  <text class='vk-t-muted' x='360' y='198' text-anchor='middle' font-size='14'>branch worktree-fix-sql</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='490' y='110' width='84' height='22' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='490' y='122' width='210' height='166' rx='12' stroke-width='2'/>
  <text class='vk-t-teal' x='595' y='156' text-anchor='middle' font-size='17' font-weight='700'>Agent 2</text>
  <text class='vk-t' x='595' y='178' text-anchor='middle' font-size='14'>.claude/worktrees/add-srm</text>
  <text class='vk-t-muted' x='595' y='198' text-anchor='middle' font-size='14'>branch worktree-add-srm</text>
  <rect class='vk-paper' x='32' y='222' width='88' height='34' rx='8'/>
  <text class='vk-t' x='76' y='244' text-anchor='middle' font-size='14'>report.sql</text>
  <rect class='vk-paper' x='130' y='222' width='88' height='34' rx='8'/>
  <text class='vk-t' x='174' y='244' text-anchor='middle' font-size='14'>dev.duckdb</text>
  <rect class='vk-paper' x='267' y='222' width='88' height='34' rx='8'/>
  <text class='vk-t' x='311' y='244' text-anchor='middle' font-size='14'>report.sql</text>
  <rect class='vk-paper' x='365' y='222' width='88' height='34' rx='8'/>
  <text class='vk-t' x='409' y='244' text-anchor='middle' font-size='14'>dev.duckdb</text>
  <rect class='vk-paper' x='502' y='222' width='88' height='34' rx='8'/>
  <text class='vk-t' x='546' y='244' text-anchor='middle' font-size='14'>report.sql</text>
  <rect class='vk-paper' x='600' y='222' width='88' height='34' rx='8'/>
  <text class='vk-t' x='644' y='244' text-anchor='middle' font-size='14'>dev.duckdb</text>
  <text class='vk-t-muted' x='125' y='276' text-anchor='middle' font-size='13'>its own files</text>
  <text class='vk-t-muted' x='360' y='276' text-anchor='middle' font-size='13'>its own files</text>
  <text class='vk-t-muted' x='595' y='276' text-anchor='middle' font-size='13'>its own files</text>
</svg>`;

const VL82_WORKTREE_NARROW = `<svg viewBox='0 0 360 524' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-neutral' x='20' y='12' width='320' height='58' rx='14'/>
  <text class='vk-t' x='180' y='38' text-anchor='middle' font-size='16' font-weight='700'>One repo, one shared git history</text>
  <text class='vk-t-muted' x='180' y='59' text-anchor='middle' font-size='14'>every folder commits here</text>
  <path class='vk-line' d='M36 70 V 447 M36 155 H 52 M36 301 H 52 M36 447 H 52'/>
  <rect class='vk-paper' x='52' y='78' width='84' height='22' rx='6'/>
  <rect class='vk-paper' x='52' y='90' width='292' height='130' rx='12'/>
  <text class='vk-t' x='198' y='118' text-anchor='middle' font-size='17' font-weight='700'>Main folder</text>
  <text class='vk-t' x='198' y='140' text-anchor='middle' font-size='14'>the repo root (you)</text>
  <text class='vk-t-muted' x='198' y='160' text-anchor='middle' font-size='14'>branch main</text>
  <rect class='vk-paper' x='78' y='174' width='112' height='32' rx='8'/>
  <text class='vk-t' x='134' y='195' text-anchor='middle' font-size='14'>report.sql</text>
  <rect class='vk-paper' x='206' y='174' width='112' height='32' rx='8'/>
  <text class='vk-t' x='262' y='195' text-anchor='middle' font-size='14'>dev.duckdb</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='52' y='224' width='84' height='22' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='52' y='236' width='292' height='130' rx='12' stroke-width='2'/>
  <text class='vk-t-violet' x='198' y='264' text-anchor='middle' font-size='17' font-weight='700'>Agent 1</text>
  <text class='vk-t' x='198' y='286' text-anchor='middle' font-size='14'>.claude/worktrees/fix-sql</text>
  <text class='vk-t-muted' x='198' y='306' text-anchor='middle' font-size='14'>branch worktree-fix-sql</text>
  <rect class='vk-paper' x='78' y='320' width='112' height='32' rx='8'/>
  <text class='vk-t' x='134' y='341' text-anchor='middle' font-size='14'>report.sql</text>
  <rect class='vk-paper' x='206' y='320' width='112' height='32' rx='8'/>
  <text class='vk-t' x='262' y='341' text-anchor='middle' font-size='14'>dev.duckdb</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='52' y='370' width='84' height='22' rx='6' stroke-width='2'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='52' y='382' width='292' height='130' rx='12' stroke-width='2'/>
  <text class='vk-t-teal' x='198' y='410' text-anchor='middle' font-size='17' font-weight='700'>Agent 2</text>
  <text class='vk-t' x='198' y='432' text-anchor='middle' font-size='14'>.claude/worktrees/add-srm</text>
  <text class='vk-t-muted' x='198' y='452' text-anchor='middle' font-size='14'>branch worktree-add-srm</text>
  <rect class='vk-paper' x='78' y='466' width='112' height='32' rx='8'/>
  <text class='vk-t' x='134' y='487' text-anchor='middle' font-size='14'>report.sql</text>
  <rect class='vk-paper' x='206' y='466' width='112' height='32' rx='8'/>
  <text class='vk-t' x='262' y='487' text-anchor='middle' font-size='14'>dev.duckdb</text>
</svg>`;

VISUAL_LESSONS["8.2"] = {
  goal: "Run Claude in loops you can trust: a written spec, fast tests, a fresh reviewer, separate folders, and hard limits.",
  hook: "You leave `claude -p \"fix the tests\"` in a loop overnight. Morning: hundreds of turns, $60 spent, tests still red.",
  terms: [
    { term: "SPEC.md", plain: "a short file that defines 'done' before any code is written" },
    { term: "test harness", plain: "the automatic checks that decide if the output is right" },
    { term: "fresh-context critic", plain: "a reviewer that sees only the spec and result" },
    { term: "git worktree", plain: "a second working folder of one repo, on its own branch" },
    { term: "headless", plain: "running Claude with `claude -p`, nobody at the keyboard" }
  ],
  bigPicture: {
    kind: "flow", layout: "stack", title: "A loop you can leave running",
    nodes: [
      { id: "spec", label: "Lock SPEC.md", sub: "define done first", icon: "document", tone: "info" },
      { id: "build", label: "Build", sub: "in its own worktree", icon: "pencil", tone: "primary" },
      { id: "test", label: "Fast tests", sub: "under 2 seconds", icon: "check", tone: "teal" },
      { id: "critic", label: "Fresh critic", sub: "sees spec + output only", icon: "eye", tone: "violet" },
      { id: "ship", label: "Merge", sub: "tests and review pass", icon: "flag", tone: "good" }
    ],
    edges: [
      { from: "spec", to: "build" },
      { from: "build", to: "test" },
      { from: "test", to: "critic", label: "pass" },
      { from: "critic", to: "ship", label: "clean" },
      { from: "test", to: "build", label: "fail" },
      { from: "critic", to: "build", label: "issues" }
    ],
    steps: [
      { focus: ["spec", "build", "test", "critic", "ship"], say: "Four rails make a loop trustworthy: a spec, fast tests, a fresh critic, and isolation with hard limits." },
      { focus: ["spec"], say: "Write down what 'done' means before any code: outputs, grain, edge cases, test commands." },
      { focus: ["spec", "build"], say: "Claude builds against the spec, in its own worktree, with turn and dollar caps." },
      { focus: ["build", "test"], say: "Run the fast tests first. A failure goes straight back to the builder." },
      { focus: ["test", "critic"], say: "Only when tests pass does a fresh reviewer read the spec and the output." },
      { focus: ["critic", "build"], say: "The critic's issues go back to the builder for another round." },
      { focus: ["critic", "ship"], say: "Clean tests and a clean review: merge it." }
    ]
  },
  concepts: [
    {
      title: "Spec first, tests first",
      headline: "Write SPEC.md before any code: what to produce, what one row means, edge cases, and the commands that prove it works.",
      visual: {
        kind: "code", lang: "markdown", title: "SPEC.md for a retention table",
        code: "# SPEC: monthly retention table\n\n## Output\nmodels/retention.sql -> retention_monthly\nGrain: one row per customer_id per month\n\n## Rules\n- Months with no orders still appear (0 orders)\n- Exclude test accounts (is_test = true)\n- Jan 2026 actives must equal finance: 1,284\n\n## Done when\n- python3 -m pytest tests/test_retention.py passes\n- the tests run in under 2 seconds",
        notes: [
          { line: 5, text: "Grain: what exactly one row stands for.", tone: "info" },
          { line: 8, text: "Edge cases written down before coding starts.", tone: "warn" },
          { line: 10, text: "A known number to reconcile against." },
          { line: 13, text: "The exact command that decides 'done'.", tone: "good" }
        ]
      },
      example: {
        kind: "table", title: "Each spec line becomes a test",
        columns: ["Spec line", "Test checks"],
        rows: [
          ["Grain: customer-month", "unique keys"],
          ["Empty months appear", "12 months each"],
          ["No test accounts", "0 is_test rows"],
          ["Jan actives 1,284", "count is 1,284"]
        ],
        note: "These checks run in under 2 seconds. Do not spend reviewer tokens until they pass."
      },
      pitfall: "Asking an AI reviewer to judge work that fails basic tests. Run the 2-second tests first."
    },
    {
      title: "Fresh-context critic",
      headline: "The chat that wrote the code tends to defend it. A new reviewer that sees only the spec and output spots what it missed.",
      visual: {
        kind: "compare", title: "What each reviewer can see",
        left: {
          label: "Same chat", tone: "bad", title: "Builder reviews itself",
          body: {
            kind: "layers",
            items: [
              { label: "Your request" },
              { label: "Its own reasoning", sub: "400 lines", tone: "warn", size: 2 },
              { label: "Its own code", tone: "warn" },
              { label: "'Any bugs?'", tone: "bad" }
            ]
          },
          note: "Typical answer: 'Looks correct to me.'"
        },
        right: {
          label: "Fresh critic", tone: "good", title: "New context, read-only",
          body: {
            kind: "layers",
            items: [
              { label: "SPEC.md", tone: "info" },
              { label: "The output", tone: "teal", size: 2 },
              { label: "'Find what tests miss'", tone: "violet" }
            ]
          },
          note: "Typical answer: 3 concrete issues."
        },
        verdict: "Give the reviewer the spec and the result, never the builder's chat history."
      },
      example: {
        kind: "io", title: "What the fresh critic found",
        input: { label: "Critic gets", text: "SPEC.md (14 lines)\nretention_monthly.csv\n(all 4 tests pass)\n\n\"Find up to 3 problems the tests would not catch.\"" },
        process: { label: "data-critic subagent", icon: "eye" },
        output: { label: "Findings", tone: "warn", text: "1. A customer gone in June, back in July, counts as retained in June.\n2. Months cut in UTC, finance uses US/Eastern: 41 orders from Mar 31 evening land in April.\n3. 19 customers whose only March order was refunded still count as active." },
        caption: "All 4 tests passed, yet none of them checks these. Tests check what you listed; the critic asks what the numbers mean."
      },
      analogy: "Proofreading your own essay, you read what you meant. A friend reads what you actually wrote.",
      pitfall: "Pasting the builder's whole chat into the reviewer. That copies the bias along with the context.",
      sectionIdx: 0
    },
    {
      title: "Worktrees for parallel agents",
      headline: "Two agents in one folder overwrite each other. `claude -w name` gives each agent its own folder and branch in the same repo.",
      visual: {
        kind: "svg", title: "One repo, three separate folders", svg: VL82_WORKTREE_SVG, svgNarrow: VL82_WORKTREE_NARROW,
        alt: "A shared git history at the top feeds three folders: your main folder on branch main, Agent 1 in .claude/worktrees/fix-sql on branch worktree-fix-sql, and Agent 2 in .claude/worktrees/add-srm on branch worktree-add-srm. Each has its own report.sql and dev.duckdb."
      },
      example: {
        kind: "code", lang: "bash", title: "Start two isolated agents",
        code: "# Once per repo\necho \".claude/worktrees/\" >> .gitignore\necho \"dev.duckdb\" >> .gitignore\necho \"dev.duckdb\" >> .worktreeinclude\n\n# Terminal 1\nclaude -w fix-sql\n# -> .claude/worktrees/fix-sql/\n#    on branch worktree-fix-sql\n\n# Terminal 2\nclaude -w add-srm\n# -> .claude/worktrees/add-srm/",
        notes: [
          { line: 2, text: "Keeps the worktree folders out of git status." },
          { line: 3, text: "Keeps the database out of git." },
          { line: 4, text: "Copies this gitignored file into each new worktree (it must be in .gitignore too).", tone: "info" },
          { line: 7, text: "Creates the folder and branch, then starts Claude inside it.", tone: "violet" },
          { line: 12, text: "A second agent with fully separate files.", tone: "teal" }
        ],
        caption: "For a subagent, put `isolation: worktree` in its frontmatter and it runs in its own temporary worktree."
      },
      analogy: "Two cooks sharing one cutting board collide. Give each cook a station; they still share one recipe book.",
      pitfall: "Two agents writing one DuckDB file. DuckDB allows one writing process at a time, so the second fails on the lock."
    },
    {
      title: "Hard limits for headless runs",
      headline: "With `claude -p` nobody is watching. Cap the turns, cap the dollars, and pre-approve only the tools the job needs.",
      visual: {
        kind: "sim", title: "Worst case for an overnight loop",
        inputs: [
          { key: "runs", label: "Runs overnight", min: 1, max: 30, step: 1, value: 10 },
          { key: "turns", label: "Turn cap per run (--max-turns)", min: 2, max: 60, step: 2, value: 60 },
          { key: "budget", label: "Dollar cap per run (--max-budget-usd)", min: 0.5, max: 20, step: 0.5, value: 20 }
        ],
        outputs: [
          { key: "per", label: "Worst case per run", expr: "min(turns * 0.15, budget)", prefix: "$", decimals: 2 },
          { label: "Worst case overnight", expr: "runs * per", prefix: "$", decimals: 2, goodIf: "<= 10", badIf: "> 25" }
        ],
        presets: [{ label: "Loose caps", values: { turns: 60, budget: 20 } }, { label: "Tight caps", values: { turns: 8, budget: 1 } }],
        explain: "Assumes about $0.15 per turn. The dollar cap uses Claude Code's cost estimate and can overshoot slightly, so leave headroom."
      },
      example: {
        kind: "code", lang: "bash", title: "A bounded headless run",
        code: "claude -p \"Fix failing tests in models/retention.sql\" \\\n  --allowedTools \"Read,Edit,Bash(python3 -m pytest *)\" \\\n  --max-turns 8 \\\n  --max-budget-usd 1.00 \\\n  --output-format json",
        notes: [
          { line: 2, text: "Pre-approves only these tools. Anything else needing approval is denied.", tone: "info" },
          { line: 3, text: "Stops after 8 agentic turns.", tone: "warn" },
          { line: 4, text: "Stops once estimated spend reaches $1.", tone: "warn" },
          { line: 5, text: "Machine-readable result for your CI script." }
        ]
      },
      pitfall: "Forgetting `--allowedTools`. In `-p` runs nobody can approve, so needed edits are denied and turns are wasted.",
      sectionIdx: 1
    }
  ],
  tryIt: {
    kind: "classify", title: "Which rail would have saved you?",
    prompt: "Each incident really happens. Pick the rail that prevents it.",
    buckets: [
      { id: "spec", label: "Spec + fast tests", tone: "info" },
      { id: "critic", label: "Fresh critic", tone: "violet" },
      { id: "iso", label: "Worktree or caps", tone: "teal" }
    ],
    items: [
      { text: "No agreed 'done', so the agent kept adding features", bucket: "spec", why: "A spec defines done before the work starts." },
      { text: "An AI reviewer debated style while 4 basic tests failed", bucket: "spec", why: "Run the 2-second tests before spending reviewer tokens." },
      { text: "Builder chat said 'no bugs'; refunds still counted as active", bucket: "critic", why: "A fresh reviewer holding the spec questions what active means." },
      { text: "The same chat approved its own double-counting join", bucket: "critic", why: "Self-review tends to defend its own choices." },
      { text: "Two agents edited report.sql at once; one's work vanished", bucket: "iso", why: "Separate worktrees give each agent its own files." },
      { text: "An overnight loop spent $74 retrying an unfixable test", bucket: "iso", why: "`--max-turns` and `--max-budget-usd` stop runaway spend." },
      { text: "The second agent crashed: the DuckDB file was locked", bucket: "iso", why: "In its own worktree, each agent uses its own database file." }
    ]
  },
  tips: {
    analyst: "No terminal? Use two chats. Chat 1 writes SPEC.md and the work; a brand-new Chat 2 sees only the spec and output, and lists flaws.",
    builder: "In CI, add a read-only Claude review step on every pull request that checks changed .sql and .py files against your CLAUDE.md checklist."
  },
  recap: [
    { icon: "document", text: "Lock SPEC.md first; run fast tests before any reviewer." },
    { icon: "eye", text: "Reviewers get only the spec and output, never the builder's chat." },
    { icon: "lock", text: "Isolate parallel agents in worktrees; cap turns, dollars and tools." }
  ]
};

/* ---------- 8.3 svg: two nets catch different bugs ---------- */
const VL83_NETS_SVG = `<svg viewBox='0 0 720 260' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='16' y='66' width='130' height='128' rx='14'/>
  <text class='vk-t' x='81' y='110' text-anchor='middle' font-size='17' font-weight='700'>Draft v1</text>
  <text class='vk-t-muted' x='81' y='132' text-anchor='middle' font-size='14'>3 hidden bugs</text>
  <circle class='vk-f-bad' cx='57' cy='162' r='7'/>
  <circle class='vk-f-bad' cx='81' cy='162' r='7'/>
  <circle class='vk-f-bad' cx='105' cy='162' r='7'/>
  <path class='vk-arrow' d='M148 130 H 582'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='321' y='40' width='18' height='184' rx='8' stroke-width='2' stroke-dasharray='6 5'/>
  <text class='vk-t-teal' x='330' y='28' text-anchor='middle' font-size='17' font-weight='700'>pytest</text>
  <text class='vk-t-muted' x='330' y='248' text-anchor='middle' font-size='14'>known checks</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='551' y='40' width='18' height='184' rx='8' stroke-width='2' stroke-dasharray='6 5'/>
  <text class='vk-t-violet' x='560' y='28' text-anchor='middle' font-size='17' font-weight='700'>Fresh critic</text>
  <text class='vk-t-muted' x='560' y='248' text-anchor='middle' font-size='14'>unknown issues</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='156' y='72' width='158' height='34' rx='17' stroke-width='1.5'/>
  <text class='vk-t-bad' x='235' y='94' text-anchor='middle' font-size='15' font-weight='700'>+$52,800 fan-out</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='156' y='154' width='158' height='34' rx='17' stroke-width='1.5'/>
  <text class='vk-t-bad' x='235' y='176' text-anchor='middle' font-size='15' font-weight='700'>Feb row missing</text>
  <rect class='vk-paper' x='378' y='113' width='166' height='34' rx='17'/>
  <rect class='vk-f-soft-bad vk-s-bad' x='378' y='113' width='166' height='34' rx='17' stroke-width='1.5'/>
  <text class='vk-t-bad' x='461' y='135' text-anchor='middle' font-size='15' font-weight='700'>SMB churn hidden</text>
  <rect class='vk-f-soft-good vk-s-good' x='588' y='66' width='116' height='128' rx='14' stroke-width='2'/>
  <text class='vk-t-good' x='646' y='110' text-anchor='middle' font-size='16' font-weight='700'>Verified v2</text>
  <text class='vk-t-muted' x='646' y='132' text-anchor='middle' font-size='14'>passes both</text>
  <path class='vk-s-good' d='M631 160 L 641 170 L 661 148' fill='none' stroke-width='3.5'/>
</svg>`;

const VL83_NETS_NARROW = `<svg viewBox='0 0 360 492' xmlns='http://www.w3.org/2000/svg'>
  <path class='vk-arrow' d='M180 100 V 374'/>
  <rect class='vk-paper' x='100' y='12' width='160' height='88' rx='14'/>
  <text class='vk-t' x='180' y='42' text-anchor='middle' font-size='17' font-weight='700'>Draft v1</text>
  <text class='vk-t-muted' x='180' y='63' text-anchor='middle' font-size='14'>3 hidden bugs</text>
  <circle class='vk-f-bad' cx='156' cy='82' r='7'/>
  <circle class='vk-f-bad' cx='180' cy='82' r='7'/>
  <circle class='vk-f-bad' cx='204' cy='82' r='7'/>
  <rect class='vk-f-soft-bad vk-s-bad' x='12' y='150' width='160' height='34' rx='17' stroke-width='1.5'/>
  <text class='vk-t-bad' x='92' y='172' text-anchor='middle' font-size='15' font-weight='700'>+$52,800 fan-out</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='188' y='150' width='160' height='34' rx='17' stroke-width='1.5'/>
  <text class='vk-t-bad' x='268' y='172' text-anchor='middle' font-size='15' font-weight='700'>Feb row missing</text>
  <text class='vk-t-teal' x='20' y='214' font-size='17' font-weight='700'>pytest</text>
  <text class='vk-t-muted' x='340' y='214' text-anchor='end' font-size='14'>known checks</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='16' y='222' width='328' height='18' rx='8' stroke-width='2' stroke-dasharray='6 5'/>
  <rect class='vk-paper' x='95' y='270' width='170' height='34' rx='17'/>
  <rect class='vk-f-soft-bad vk-s-bad' x='95' y='270' width='170' height='34' rx='17' stroke-width='1.5'/>
  <text class='vk-t-bad' x='180' y='292' text-anchor='middle' font-size='15' font-weight='700'>SMB churn hidden</text>
  <text class='vk-t-violet' x='20' y='334' font-size='17' font-weight='700'>Fresh critic</text>
  <text class='vk-t-muted' x='340' y='334' text-anchor='end' font-size='14'>unknown issues</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='16' y='342' width='328' height='18' rx='8' stroke-width='2' stroke-dasharray='6 5'/>
  <rect class='vk-f-soft-good vk-s-good' x='100' y='380' width='160' height='100' rx='14' stroke-width='2'/>
  <text class='vk-t-good' x='180' y='410' text-anchor='middle' font-size='16' font-weight='700'>Verified v2</text>
  <text class='vk-t-muted' x='180' y='432' text-anchor='middle' font-size='14'>passes both</text>
  <path class='vk-s-good' d='M168 452 L 177 461 L 194 442' fill='none' stroke-width='3.5'/>
</svg>`;

VISUAL_LESSONS["8.3"] = {
  goal: "Steer a self-correcting analytics loop through three decisions: isolate and bound it, critique it fresh, then lock in the lesson.",
  hook: "Three decisions stand between a buggy v1 and a verified v2. Each right answer unlocks the next stage.",
  terms: [
    { term: "ratchet", plain: "a change that locks in progress so quality cannot slip back" },
    { term: "blended metric", plain: "one average over all groups, which can hide one group" }
  ],
  bigPicture: {
    kind: "flow", layout: "row", title: "The loop you will steer",
    nodes: [
      { id: "d1", label: "Isolate + bound", sub: "worktree, turn and $ caps", icon: "lock", tone: "teal" },
      { id: "d2", label: "Fresh critique", sub: "spec + output only", icon: "eye", tone: "violet" },
      { id: "d3", label: "Ratchet", sub: "catch becomes a test", icon: "check", tone: "primary" },
      { id: "done", label: "Verified v2", sub: "loop converged", icon: "flag", tone: "good" }
    ],
    steps: [
      { focus: ["d1", "d2", "d3", "done"], say: "Three gated decisions. Each right answer unlocks the next stage of the loop." },
      { focus: ["d1"], say: "Two builder runs share one DuckDB warehouse. Pick the setup that avoids collisions and runaway cost." },
      { focus: ["d2"], say: "The tests pass. Choose who should audit the result for statistical blind spots." },
      { focus: ["d3"], say: "The critic found something new. Decide how future loops will catch it automatically." },
      { focus: ["d3", "done"], say: "All three right: the loop is verified, and permanently harder to break." }
    ]
  },
  concepts: [
    {
      title: "Two nets catch different bugs",
      headline: "Tests catch the failures you predicted. A fresh critic catches the ones you did not. A good loop uses both.",
      visual: {
        kind: "svg", title: "Two nets in a row", svg: VL83_NETS_SVG, svgNarrow: VL83_NETS_NARROW,
        alt: "Draft v1 carries three bugs to the right. The pytest net catches a $52,800 fan-out and a missing February row. The fresh-critic net catches hidden SMB churn. What reaches the end is a verified v2."
      },
      example: {
        kind: "table", title: "Who caught what in this loop",
        columns: ["Defect in v1", "pytest", "Critic"],
        rows: [
          ["Fan-out +$52,800", "caught", "-"],
          ["Feb row missing", "caught", "-"],
          ["SMB churn hidden", "passed", "caught"]
        ],
        highlight: [{ row: 0, col: 1, tone: "good" }, { row: 1, col: 1, tone: "good" }, { row: 2, col: 1, tone: "bad" }, { row: 2, col: 2, tone: "good" }],
        note: "Blended churn was 4.1% while SMB churn was 9.8%. Enterprise growth hid it, so every test passed."
      },
      sectionIdx: 0
    },
    {
      title: "The quality ratchet",
      headline: "When a critic catches a new kind of bug, turn it into a permanent test. Every later loop then catches it in seconds.",
      visual: {
        kind: "bars", title: "Checks in the test suite, loop by loop", unit: "checks",
        items: [
          { label: "Loop 1", value: 4, tone: "neutral", note: "grain, sums, nulls, every month present" },
          { label: "Loop 2", value: 5, tone: "teal", note: "+ no duplicate order_ids (after the fan-out fix)" },
          { label: "Loop 3", value: 6, tone: "primary", note: "+ churn per plan tier (critic catch)" }
        ],
        caption: "The suite only grows. Loop 3's test came from the critic's SMB churn catch: caught once by a reviewer, caught forever by code."
      },
      example: {
        kind: "compare", title: "From one review comment to a permanent test",
        left: {
          label: "Found once", tone: "warn", title: "Critic's note",
          body: { kind: "text", tone: "warn", text: "Blended churn is 4.1%, but SMB churn is 9.8%. Enterprise growth hides it. Report churn per tier." },
          note: "Helps this loop only."
        },
        right: {
          label: "Checked forever", tone: "good", title: "New pytest test",
          body: { kind: "code", lang: "python", code: "def test_by_tier(r):\n  # from a critic catch\n  tiers = set(r[\"tier\"])\n  assert tiers == {\n    \"SMB\", \"Mid\", \"Ent\"}", notes: [] },
          note: "Runs in under a second, every loop."
        },
        verdict: "Fix the bug, then add the test, so the same mistake can never ship quietly again."
      },
      analogy: "A ratchet wrench turns only one way. Each promoted test locks in a lesson so quality cannot slip back.",
      pitfall: "Fixing the bug but skipping the test. A later loop can quietly make the same mistake."
    }
  ],
  tips: {
    analyst: "Neither check is enough alone: pytest caught the $52,800 fan-out and the missing February row; only the critic caught the hidden SMB churn spike.",
    builder: "Keep a log of critic catches and turn each new kind into a pytest assertion the same day."
  },
  recap: [
    { icon: "check", text: "Tests catch known failures fast; fresh critics catch the unexpected." },
    { icon: "lock", text: "Isolate and bound every loop before it runs." },
    { icon: "trendUp", text: "Turn critic catches into tests, so quality only goes up." }
  ]
};
