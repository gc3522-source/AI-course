/* Module 3 visual lessons: RAG, hybrid search and contextual retrieval.
 * Schema: docs/VISUAL_CONTRACT.md. Validate: node tools/validate-visuals.mjs --lessons 3.1,3.2,3.3
 * Facts checked against Anthropic's "Introducing Contextual Retrieval" post (top-20 failure rates
 * 5.7% -> 3.7% -> 2.9% -> 1.9%; 150 retrieved, top 20 kept after reranking; 50-100 token contexts;
 * ~$1.02 per million document tokens with prompt caching; "under 200K tokens, about 500 pages" rule). */

/* ---------- 3.1 svg: three routes for one question ---------- */
const M3_SVG_ROUTER = `<svg viewBox='0 0 720 314' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-primary vk-s-primary' x='12' y='10' width='330' height='58' rx='29' stroke-width='2'/>
  <text class='vk-t-primary' x='40' y='35' font-size='18' font-weight='700'>Your question</text>
  <text class='vk-t-muted' x='40' y='57' font-size='15'>What does the answer need?</text>
  <path class='vk-line' d='M44 68 V 268' fill='none' stroke-width='2'/>
  <path class='vk-arrow' d='M44 106 H 72'/>
  <path class='vk-arrow' d='M44 187 H 72'/>
  <path class='vk-arrow' d='M44 268 H 72'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='78' y='74' width='630' height='66' rx='14' stroke-width='1.5'/>
  <text class='vk-t-teal' x='96' y='102' font-size='19' font-weight='700'>Paste it all</text>
  <text class='vk-t-teal' x='96' y='126' font-size='14' font-weight='600'>long context + cache</text>
  <path class='vk-line' d='M312 88 V 126' fill='none' stroke-width='1'/>
  <text class='vk-t' x='330' y='102' font-size='16'>Small, stable docs (under ~500 pages)</text>
  <text class='vk-t-muted' x='330' y='126' font-size='14'>e.g. "Do trial users count as active?"</text>
  <rect class='vk-f-soft-info vk-s-info' x='78' y='155' width='630' height='66' rx='14' stroke-width='1.5'/>
  <text class='vk-t-info' x='96' y='183' font-size='19' font-weight='700'>Search, then read</text>
  <text class='vk-t-info' x='96' y='207' font-size='14' font-weight='600'>RAG</text>
  <path class='vk-line' d='M312 169 V 207' fill='none' stroke-width='1'/>
  <text class='vk-t' x='330' y='183' font-size='16'>A big library: thousands of documents</text>
  <text class='vk-t-muted' x='330' y='207' font-size='14'>e.g. "Which contracts mention force majeure?"</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='78' y='236' width='630' height='66' rx='14' stroke-width='1.5'/>
  <text class='vk-t-violet' x='96' y='264' font-size='19' font-weight='700'>Query, then explain</text>
  <text class='vk-t-violet' x='96' y='288' font-size='14' font-weight='600'>Text-to-SQL</text>
  <path class='vk-line' d='M312 250 V 288' fill='none' stroke-width='1'/>
  <text class='vk-t' x='330' y='264' font-size='16'>Numbers across many rows</text>
  <text class='vk-t-muted' x='330' y='288' font-size='14'>e.g. "Total Q3 revenue over 2M orders?"</text>
</svg>`;

/* Phone version: the three routes stacked, each with what it is for and an example question. */
const M3_SVG_ROUTER_N = (() => {
  const card = (y, tone, name, sub, what, eg) => `
  <path class='vk-arrow' d='M24 ${y + 54} H 36'/>
  <rect class='vk-f-soft-${tone} vk-s-${tone}' x='40' y='${y}' width='310' height='108' rx='14' stroke-width='1.5'/>
  <text class='vk-t-${tone}' x='56' y='${y + 28}' font-size='18' font-weight='700'>${name}</text>
  <text class='vk-t-${tone}' x='56' y='${y + 48}' font-size='13' font-weight='600'>${sub}</text>
  <text class='vk-t' x='56' y='${y + 74}' font-size='14'>${what}</text>
  <text class='vk-t-muted' x='56' y='${y + 96}' font-size='14'>${eg}</text>`;
  return `<svg viewBox='0 0 360 452' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-primary vk-s-primary' x='10' y='8' width='340' height='56' rx='28' stroke-width='2'/>
  <text class='vk-t-primary' x='36' y='32' font-size='18' font-weight='700'>Your question</text>
  <text class='vk-t-muted' x='36' y='53' font-size='14'>What does the answer need?</text>
  <path class='vk-line' d='M24 64 V 386' fill='none' stroke-width='2'/>
  ${card(84, "teal", "Paste it all", "LONG CONTEXT + CACHE", "Small, stable docs: up to ~500 pages", "e.g. \"Do trial users count as active?\"")}
  ${card(208, "info", "Search, then read", "RAG", "A big library: thousands of documents", "e.g. \"Find force majeure clauses\"")}
  ${card(332, "violet", "Query, then explain", "TEXT-TO-SQL", "Numbers across many rows", "e.g. \"Total Q3 revenue over 2M orders?\"")}
</svg>`;
})();

/* ---------- 3.1 svg: an embedding "meaning map" ---------- */
const M3_SVG_MEANING_MAP = `<svg viewBox='0 0 720 330' xmlns='http://www.w3.org/2000/svg'>
  <ellipse class='vk-f-soft-violet vk-s-violet' cx='184' cy='160' rx='170' ry='114' stroke-width='1.5' stroke-dasharray='6 5'/>
  <text class='vk-t-violet' x='184' y='82' text-anchor='middle' font-size='16' font-weight='700'>About leaving</text>
  <text class='vk-t' x='244' y='127' text-anchor='end' font-size='15'>user canceled subscription</text>
  <circle class='vk-f-violet' cx='256' cy='122' r='6'/>
  <text class='vk-t' x='244' y='169' text-anchor='end' font-size='15'>account churn rose</text>
  <circle class='vk-f-violet' cx='256' cy='164' r='6'/>
  <text class='vk-t' x='244' y='211' text-anchor='end' font-size='15'>did not renew</text>
  <circle class='vk-f-violet' cx='256' cy='206' r='6'/>
  <path class='vk-s-primary' d='M263 124 L 306 162 M264 164 H 304 M263 204 L 306 168' fill='none' stroke-width='2' stroke-dasharray='4 3'/>
  <circle class='vk-f-primary' cx='316' cy='164' r='11'/>
  <path class='vk-s-primary' d='M316 178 V 292' fill='none' stroke-width='1.5'/>
  <text class='vk-t-primary' x='334' y='314' text-anchor='end' font-size='16' font-weight='700'>query: "customers who quit"</text>
  <ellipse class='vk-f-soft-teal vk-s-teal' cx='556' cy='88' rx='152' ry='70' stroke-width='1.5' stroke-dasharray='6 5'/>
  <text class='vk-t-teal' x='556' y='46' text-anchor='middle' font-size='16' font-weight='700'>About billing</text>
  <circle class='vk-f-teal' cx='436' cy='82' r='6'/>
  <text class='vk-t' x='448' y='87' font-size='15'>refund issued</text>
  <circle class='vk-f-teal' cx='574' cy='82' r='6'/>
  <text class='vk-t' x='586' y='87' font-size='15'>chargeback</text>
  <circle class='vk-f-teal' cx='478' cy='120' r='6'/>
  <text class='vk-t' x='490' y='125' font-size='15'>money back request</text>
  <ellipse class='vk-f-soft-info vk-s-info' cx='556' cy='252' rx='152' ry='66' stroke-width='1.5' stroke-dasharray='6 5'/>
  <text class='vk-t-info' x='556' y='212' text-anchor='middle' font-size='16' font-weight='700'>About logging in</text>
  <circle class='vk-f-info' cx='436' cy='246' r='6'/>
  <text class='vk-t' x='448' y='251' font-size='15'>password reset</text>
  <circle class='vk-f-info' cx='576' cy='246' r='6'/>
  <text class='vk-t' x='588' y='251' font-size='15'>can't sign in</text>
  <circle class='vk-f-info' cx='478' cy='284' r='6'/>
  <text class='vk-t' x='490' y='289' font-size='15'>2FA code expired</text>
</svg>`;

/* Phone version: the three clusters stacked, far apart, with the query inside "About leaving". */
const M3_SVG_MEANING_MAP_N = `<svg viewBox='0 0 360 580' xmlns='http://www.w3.org/2000/svg'>
  <ellipse class='vk-f-soft-violet vk-s-violet' cx='180' cy='112' rx='170' ry='100' stroke-width='1.5' stroke-dasharray='6 5'/>
  <text class='vk-t-violet' x='180' y='40' text-anchor='middle' font-size='16' font-weight='700'>About leaving</text>
  <circle class='vk-f-violet' cx='42' cy='76' r='6'/>
  <text class='vk-t' x='54' y='81' font-size='15'>user canceled subscription</text>
  <circle class='vk-f-violet' cx='42' cy='108' r='6'/>
  <text class='vk-t' x='54' y='113' font-size='15'>account churn rose</text>
  <circle class='vk-f-violet' cx='42' cy='140' r='6'/>
  <text class='vk-t' x='54' y='145' font-size='15'>did not renew</text>
  <circle class='vk-f-primary' cx='262' cy='126' r='11'/>
  <path class='vk-s-primary' d='M255 116 L 248 88 M252 122 L 206 110 M252 130 L 168 140' fill='none' stroke-width='2' stroke-dasharray='4 3'/>
  <text class='vk-t-primary' x='180' y='186' text-anchor='middle' font-size='15' font-weight='700'>query: "customers who quit"</text>
  <path class='vk-line' d='M180 222 V 288 M172 230 L 180 222 L 188 230 M172 280 L 180 288 L 188 280' fill='none' stroke-width='1.5'/>
  <text class='vk-t-muted' x='196' y='252' font-size='14'>far apart =</text>
  <text class='vk-t-muted' x='196' y='270' font-size='14'>different meaning</text>
  <ellipse class='vk-f-soft-teal vk-s-teal' cx='180' cy='362' rx='162' ry='64' stroke-width='1.5' stroke-dasharray='6 5'/>
  <text class='vk-t-teal' x='180' y='324' text-anchor='middle' font-size='16' font-weight='700'>About billing</text>
  <circle class='vk-f-teal' cx='50' cy='354' r='6'/>
  <text class='vk-t' x='62' y='359' font-size='15'>refund issued</text>
  <circle class='vk-f-teal' cx='200' cy='354' r='6'/>
  <text class='vk-t' x='212' y='359' font-size='15'>chargeback</text>
  <circle class='vk-f-teal' cx='88' cy='388' r='6'/>
  <text class='vk-t' x='100' y='393' font-size='15'>money back request</text>
  <ellipse class='vk-f-soft-info vk-s-info' cx='180' cy='506' rx='162' ry='64' stroke-width='1.5' stroke-dasharray='6 5'/>
  <text class='vk-t-info' x='180' y='468' text-anchor='middle' font-size='16' font-weight='700'>About logging in</text>
  <circle class='vk-f-info' cx='50' cy='498' r='6'/>
  <text class='vk-t' x='62' y='503' font-size='15'>password reset</text>
  <circle class='vk-f-info' cx='200' cy='498' r='6'/>
  <text class='vk-t' x='212' y='503' font-size='15'>can't sign in</text>
  <circle class='vk-f-info' cx='88' cy='532' r='6'/>
  <text class='vk-t' x='100' y='537' font-size='15'>2FA code expired</text>
</svg>`;

/* ---------- 3.2 svg: the orphaned chunk ---------- */
const M3_SVG_ORPHAN = `<svg viewBox='0 0 720 316' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper vk-s-neutral' x='12' y='14' width='160' height='288' rx='12' stroke-width='1.5'/>
  <rect class='vk-f-soft-info' x='13' y='15' width='158' height='56' rx='11'/>
  <text class='vk-t-info' x='92' y='40' text-anchor='middle' font-size='16' font-weight='700'>ACME 10-Q</text>
  <text class='vk-t-muted' x='92' y='61' text-anchor='middle' font-size='14'>Q2 2023, revenue</text>
  <rect class='vk-f-soft-neutral' x='28' y='86' width='124' height='8' rx='4'/>
  <rect class='vk-f-soft-neutral' x='28' y='102' width='108' height='8' rx='4'/>
  <rect class='vk-f-soft-neutral' x='28' y='118' width='116' height='8' rx='4'/>
  <path class='vk-s-bad' d='M12 138 H 172' fill='none' stroke-width='2' stroke-dasharray='7 5'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='22' y='146' width='140' height='56' rx='8' stroke-width='2'/>
  <rect class='vk-f-warn' x='32' y='158' width='118' height='8' rx='4'/>
  <rect class='vk-f-warn' x='32' y='172' width='100' height='8' rx='4'/>
  <rect class='vk-f-warn' x='32' y='186' width='72' height='6' rx='3'/>
  <path class='vk-s-bad' d='M12 210 H 172' fill='none' stroke-width='2' stroke-dasharray='7 5'/>
  <rect class='vk-f-soft-neutral' x='28' y='226' width='120' height='8' rx='4'/>
  <rect class='vk-f-soft-neutral' x='28' y='242' width='96' height='8' rx='4'/>
  <rect class='vk-f-soft-neutral' x='28' y='258' width='112' height='8' rx='4'/>
  <rect class='vk-f-soft-neutral' x='28' y='274' width='80' height='6' rx='3'/>
  <path class='vk-arrow' d='M164 174 H 196'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='202' y='94' width='202' height='146' rx='14' stroke-width='2'/>
  <text class='vk-t-warn' x='220' y='120' font-size='14' font-weight='700'>Chunk #42, cut out</text>
  <text class='vk-t' x='220' y='152' font-size='16'>"The company's</text>
  <text class='vk-t' x='220' y='176' font-size='16'>revenue grew by 3%</text>
  <text class='vk-t' x='220' y='200' font-size='16'>over the previous</text>
  <text class='vk-t' x='220' y='224' font-size='16'>quarter."</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='202' y='252' width='202' height='54' rx='12' stroke-width='1.5'/>
  <text class='vk-t-bad' x='303' y='274' text-anchor='middle' font-size='15' font-weight='700'>Which company?</text>
  <text class='vk-t-bad' x='303' y='296' text-anchor='middle' font-size='15' font-weight='700'>Which quarter?</text>
  <rect class='vk-paper vk-s-neutral' x='436' y='94' width='272' height='62' rx='12' stroke-width='1.5'/>
  <text class='vk-t-muted' x='454' y='118' font-size='14'>Someone searches</text>
  <text class='vk-t' x='454' y='142' font-size='16' font-weight='600'>"ACME Q2 2023 revenue"</text>
  <path class='vk-s-bad' d='M406 168 H 432' fill='none' stroke-width='2' stroke-dasharray='5 4'/>
  <rect class='vk-f-soft-bad vk-s-bad' x='436' y='172' width='272' height='68' rx='12' stroke-width='1.5'/>
  <text class='vk-t-bad' x='454' y='198' font-size='15' font-weight='700'>Chunk #42 ranks low</text>
  <text class='vk-t' x='454' y='222' font-size='14'>No ACME, Q2 or 2023 in its text</text>
</svg>`;

/* Phone version: the document on top, the cut-out chunk, then the failed search, one above the other. */
const M3_SVG_ORPHAN_N = `<svg viewBox='0 0 360 542' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper vk-s-neutral' x='12' y='10' width='336' height='150' rx='12' stroke-width='1.5'/>
  <rect class='vk-f-soft-info' x='13' y='11' width='334' height='40' rx='11'/>
  <text class='vk-t-info' x='28' y='37' font-size='16' font-weight='700'>ACME 10-Q</text>
  <text class='vk-t-muted' x='332' y='37' text-anchor='end' font-size='14'>Q2 2023, revenue</text>
  <rect class='vk-f-soft-neutral' x='28' y='62' width='280' height='8' rx='4'/>
  <rect class='vk-f-soft-neutral' x='28' y='76' width='240' height='8' rx='4'/>
  <path class='vk-s-bad' d='M12 92 H 348' fill='none' stroke-width='2' stroke-dasharray='7 5'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='22' y='98' width='316' height='34' rx='8' stroke-width='2'/>
  <rect class='vk-f-warn' x='34' y='106' width='260' height='7' rx='3.5'/>
  <rect class='vk-f-warn' x='34' y='118' width='190' height='7' rx='3.5'/>
  <path class='vk-s-bad' d='M12 138 H 348' fill='none' stroke-width='2' stroke-dasharray='7 5'/>
  <rect class='vk-f-soft-neutral' x='28' y='146' width='250' height='7' rx='3.5'/>
  <path class='vk-arrow' d='M180 162 V 186'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='12' y='190' width='336' height='116' rx='14' stroke-width='2'/>
  <text class='vk-t-warn' x='28' y='214' font-size='14' font-weight='700'>Chunk #42, cut out</text>
  <text class='vk-t' x='28' y='242' font-size='16'>"The company's revenue grew</text>
  <text class='vk-t' x='28' y='266' font-size='16'>by 3% over the previous</text>
  <text class='vk-t' x='28' y='290' font-size='16'>quarter."</text>
  <rect class='vk-f-soft-bad vk-s-bad' x='12' y='316' width='336' height='40' rx='12' stroke-width='1.5'/>
  <text class='vk-t-bad' x='180' y='341' text-anchor='middle' font-size='15' font-weight='700'>Which company? Which quarter?</text>
  <rect class='vk-paper vk-s-neutral' x='12' y='376' width='336' height='62' rx='12' stroke-width='1.5'/>
  <text class='vk-t-muted' x='28' y='400' font-size='14'>Someone searches</text>
  <text class='vk-t' x='28' y='426' font-size='16' font-weight='600'>"ACME Q2 2023 revenue"</text>
  <path class='vk-s-bad' d='M180 440 V 458' fill='none' stroke-width='2' stroke-dasharray='5 4'/>
  <rect class='vk-f-soft-bad vk-s-bad' x='12' y='462' width='336' height='68' rx='12' stroke-width='1.5'/>
  <text class='vk-t-bad' x='28' y='488' font-size='15' font-weight='700'>Chunk #42 ranks low</text>
  <text class='vk-t' x='28' y='514' font-size='14'>No ACME, Q2 or 2023 in its text</text>
</svg>`;

/* ---------- 3.2 svg: candidate funnel (150 in, 20 out) ---------- */
const M3_SVG_FUNNEL = `<svg viewBox='0 0 720 320' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-violet vk-s-violet' x='12' y='12' width='184' height='54' rx='12' stroke-width='1.5'/>
  <text class='vk-t-violet' x='104' y='35' text-anchor='middle' font-size='16' font-weight='700'>Embeddings</text>
  <text class='vk-t-muted' x='104' y='56' text-anchor='middle' font-size='14'>ranked by meaning</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='208' y='12' width='184' height='54' rx='12' stroke-width='1.5'/>
  <text class='vk-t-teal' x='300' y='35' text-anchor='middle' font-size='16' font-weight='700'>BM25</text>
  <text class='vk-t-muted' x='300' y='56' text-anchor='middle' font-size='14'>ranked by exact words</text>
  <path class='vk-arrow' d='M104 68 C 104 82, 140 84, 150 92'/>
  <path class='vk-arrow' d='M300 68 C 300 82, 264 84, 254 92'/>
  <path class='vk-f-soft-info vk-s-info' d='M16 98 H 388 L 352 164 H 52 Z' stroke-width='2'/>
  <text class='vk-t-info' x='202' y='126' text-anchor='middle' font-size='17' font-weight='700'>Top 150 candidates</text>
  <text class='vk-t-muted' x='202' y='150' text-anchor='middle' font-size='14'>from both lists</text>
  <path class='vk-f-soft-violet vk-s-violet' d='M56 172 H 348 L 316 236 H 88 Z' stroke-width='2'/>
  <text class='vk-t-violet' x='202' y='200' text-anchor='middle' font-size='17' font-weight='700'>Reranker</text>
  <text class='vk-t-muted' x='202' y='224' text-anchor='middle' font-size='14'>re-scores each one</text>
  <path class='vk-f-soft-good vk-s-good' d='M92 244 H 312 L 280 308 H 124 Z' stroke-width='2'/>
  <text class='vk-t-good' x='202' y='272' text-anchor='middle' font-size='17' font-weight='700'>Top 20</text>
  <text class='vk-t-muted' x='202' y='296' text-anchor='middle' font-size='14'>into the prompt</text>
  <text class='vk-t-muted' x='420' y='136' font-size='14'>Rank fusion merges both lists</text>
  <text class='vk-t-muted' x='420' y='210' font-size='14'>A second model judges each one</text>
  <path class='vk-arrow' d='M300 276 H 438'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='444' y='244' width='200' height='64' rx='14' stroke-width='2'/>
  <text class='vk-t-primary' x='544' y='271' text-anchor='middle' font-size='17' font-weight='700'>Claude</text>
  <text class='vk-t-muted' x='544' y='294' text-anchor='middle' font-size='14'>answers + cites</text>
</svg>`;

/* Phone version: the funnel with its side notes moved inside each layer, Claude underneath. */
const M3_SVG_FUNNEL_N = `<svg viewBox='0 0 360 432' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-violet vk-s-violet' x='12' y='12' width='164' height='54' rx='12' stroke-width='1.5'/>
  <text class='vk-t-violet' x='94' y='35' text-anchor='middle' font-size='16' font-weight='700'>Embeddings</text>
  <text class='vk-t-muted' x='94' y='55' text-anchor='middle' font-size='13'>ranked by meaning</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='184' y='12' width='164' height='54' rx='12' stroke-width='1.5'/>
  <text class='vk-t-teal' x='266' y='35' text-anchor='middle' font-size='16' font-weight='700'>BM25</text>
  <text class='vk-t-muted' x='266' y='55' text-anchor='middle' font-size='13'>ranked by exact words</text>
  <path class='vk-arrow' d='M94 68 C 94 80, 130 84, 140 92'/>
  <path class='vk-arrow' d='M266 68 C 266 80, 230 84, 220 92'/>
  <path class='vk-f-soft-info vk-s-info' d='M12 98 H 348 L 318 168 H 42 Z' stroke-width='2'/>
  <text class='vk-t-info' x='180' y='126' text-anchor='middle' font-size='17' font-weight='700'>Top 150 candidates</text>
  <text class='vk-t-muted' x='180' y='150' text-anchor='middle' font-size='14'>rank fusion merges both lists</text>
  <path class='vk-f-soft-violet vk-s-violet' d='M46 176 H 314 L 286 246 H 74 Z' stroke-width='2'/>
  <text class='vk-t-violet' x='180' y='204' text-anchor='middle' font-size='17' font-weight='700'>Reranker</text>
  <text class='vk-t-muted' x='180' y='228' text-anchor='middle' font-size='14'>a second model re-scores each</text>
  <path class='vk-f-soft-good vk-s-good' d='M78 254 H 282 L 254 324 H 106 Z' stroke-width='2'/>
  <text class='vk-t-good' x='180' y='282' text-anchor='middle' font-size='17' font-weight='700'>Top 20</text>
  <text class='vk-t-muted' x='180' y='306' text-anchor='middle' font-size='14'>into the prompt</text>
  <path class='vk-arrow' d='M180 326 V 350'/>
  <rect class='vk-f-soft-primary vk-s-primary' x='80' y='354' width='200' height='64' rx='14' stroke-width='2'/>
  <text class='vk-t-primary' x='180' y='381' text-anchor='middle' font-size='17' font-weight='700'>Claude</text>
  <text class='vk-t-muted' x='180' y='404' text-anchor='middle' font-size='14'>answers + cites</text>
</svg>`;

/* ---------- 3.3 svg: three questions pick the route ---------- */
const M3_SVG_DECISION = `<svg viewBox='0 0 720 312' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper vk-s-primary' x='16' y='12' width='380' height='60' rx='14' stroke-width='2'/>
  <text class='vk-t' x='34' y='37' font-size='17' font-weight='700'>1. Is the answer a number</text>
  <text class='vk-t' x='34' y='61' font-size='17' font-weight='700'>computed over many rows?</text>
  <path class='vk-arrow' d='M38 72 V 100 H 56'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='60' y='82' width='280' height='36' rx='18' stroke-width='2'/>
  <text class='vk-t-violet' x='200' y='106' text-anchor='middle' font-size='16' font-weight='700'>Yes → Governed SQL</text>
  <text class='vk-t-muted' x='370' y='106' text-anchor='end' font-size='14' font-weight='700'>no</text>
  <path class='vk-arrow' d='M378 72 V 132'/>
  <rect class='vk-paper vk-s-primary' x='16' y='136' width='380' height='60' rx='14' stroke-width='2'/>
  <text class='vk-t' x='34' y='161' font-size='17' font-weight='700'>2. Does all the text fit in</text>
  <text class='vk-t' x='34' y='185' font-size='17' font-weight='700'>the prompt (~500 pages max)?</text>
  <path class='vk-arrow' d='M38 196 V 224 H 56'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='60' y='206' width='280' height='36' rx='18' stroke-width='2'/>
  <text class='vk-t-teal' x='200' y='230' text-anchor='middle' font-size='16' font-weight='700'>Yes → Cached long context</text>
  <text class='vk-t-muted' x='370' y='230' text-anchor='end' font-size='14' font-weight='700'>no</text>
  <path class='vk-arrow' d='M378 196 V 256'/>
  <rect class='vk-f-soft-info vk-s-info' x='16' y='260' width='380' height='40' rx='20' stroke-width='2'/>
  <text class='vk-t-info' x='206' y='286' text-anchor='middle' font-size='16' font-weight='700'>Otherwise → Contextual hybrid RAG</text>
  <text class='vk-t-muted' x='430' y='106' font-size='14'>A database adds every row exactly</text>
  <text class='vk-t-muted' x='430' y='230' font-size='14'>Claude reads it all; nothing is split</text>
  <text class='vk-t-muted' x='430' y='286' font-size='14'>Search finds the few passages needed</text>
</svg>`;

/* Phone version: each question with its "yes" answer under it, and the "no" path running down the left. */
const M3_SVG_DECISION_N = `<svg viewBox='0 0 360 430' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper vk-s-primary' x='12' y='12' width='336' height='64' rx='14' stroke-width='2'/>
  <text class='vk-t' x='28' y='38' font-size='17' font-weight='700'>1. Is the answer a number</text>
  <text class='vk-t' x='28' y='62' font-size='17' font-weight='700'>computed over many rows?</text>
  <path class='vk-arrow' d='M200 78 V 96'/>
  <text class='vk-t-muted' x='210' y='92' font-size='14' font-weight='700'>yes</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='60' y='100' width='288' height='58' rx='16' stroke-width='2'/>
  <text class='vk-t-violet' x='204' y='124' text-anchor='middle' font-size='16' font-weight='700'>Governed SQL</text>
  <text class='vk-t-muted' x='204' y='146' text-anchor='middle' font-size='13'>A database adds every row exactly</text>
  <path class='vk-arrow' d='M30 78 V 182'/>
  <text class='vk-t-muted' x='38' y='134' font-size='14' font-weight='700'>no</text>
  <rect class='vk-paper vk-s-primary' x='12' y='186' width='336' height='64' rx='14' stroke-width='2'/>
  <text class='vk-t' x='28' y='212' font-size='17' font-weight='700'>2. Does all the text fit in</text>
  <text class='vk-t' x='28' y='236' font-size='17' font-weight='700'>the prompt (~500 pages max)?</text>
  <path class='vk-arrow' d='M200 252 V 270'/>
  <text class='vk-t-muted' x='210' y='266' font-size='14' font-weight='700'>yes</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='60' y='274' width='288' height='58' rx='16' stroke-width='2'/>
  <text class='vk-t-teal' x='204' y='298' text-anchor='middle' font-size='16' font-weight='700'>Cached long context</text>
  <text class='vk-t-muted' x='204' y='320' text-anchor='middle' font-size='13'>Claude reads it all; nothing is split</text>
  <path class='vk-arrow' d='M30 252 V 356'/>
  <text class='vk-t-muted' x='38' y='308' font-size='14' font-weight='700'>no</text>
  <rect class='vk-f-soft-info vk-s-info' x='12' y='360' width='336' height='58' rx='16' stroke-width='2'/>
  <text class='vk-t-info' x='180' y='384' text-anchor='middle' font-size='16' font-weight='700'>Otherwise → Contextual hybrid RAG</text>
  <text class='vk-t-muted' x='180' y='406' text-anchor='middle' font-size='13'>Search finds the few passages needed</text>
</svg>`;

/* =====================================================================
 * 3.1 Long Context vs. RAG vs. Text-to-SQL & How Embeddings Work
 * ===================================================================== */
VISUAL_LESSONS["3.1"] = {
  goal: "Pick the right way to give Claude your data: paste it all, search it, or query it with SQL.",
  hook: "A VP asks: \"Load our 2-million-row orders CSV into the chatbot so it can total revenue.\" Why will that fail?",
  terms: [
    { term: "context window", plain: "everything the model can read in one request" },
    { term: "RAG", plain: "search your docs first, then paste only the best passages in" },
    { term: "embedding", plain: "a list of numbers that captures what a text means" },
    { term: "BM25", plain: "classic keyword search that rewards rare, exact words" },
    { term: "Text-to-SQL", plain: "Claude writes a database query; the database does the math" }
  ],
  bigPicture: {
    kind: "svg",
    title: "One question, three possible routes",
    svg: M3_SVG_ROUTER,
    svgNarrow: M3_SVG_ROUTER_N,
    alt: "A question branches to three routes: paste small stable docs into a cached long context, search a big library with RAG, or query many rows with Text-to-SQL.",
    caption: "Ask what the answer needs: a few pages read closely, the right passages from a big library, or exact math over rows."
  },
  concepts: [
    {
      title: "Small docs: paste them all",
      headline: "If everything fits in the prompt (rule of thumb: under ~200K tokens, about 500 pages), skip search and paste it all.",
      visual: {
        kind: "sim",
        title: "Does your document set fit?",
        inputs: [
          { key: "docs", label: "Number of documents", min: 1, max: 5000, step: 1, value: 1 },
          { key: "pages", label: "Pages per document", min: 1, max: 100, step: 1, value: 22 }
        ],
        outputs: [
          { key: "tokens", label: "Approximate tokens", expr: "docs * pages * 400", decimals: 0, tone: "info" },
          { label: "Share of 200K budget", expr: "tokens / 200000 * 100", unit: "%", decimals: 0, goodIf: "<= 100", badIf: "> 100" }
        ],
        bars: [
          { label: "Your documents", expr: "tokens", tone: "info", unit: "tokens", decimals: 0 },
          { label: "200K-token budget", expr: "200000", tone: "good", unit: "tokens", decimals: 0 }
        ],
        presets: [
          { label: "One handbook", values: { docs: 1, pages: 22 } },
          { label: "Policy binder", values: { docs: 12, pages: 35 } },
          { label: "Company wiki", values: { docs: 5000, pages: 10 } }
        ],
        explain: "Anthropic's rule of thumb: under ~200K tokens (about 500 pages), skip retrieval and put everything in the prompt. Assumes ~400 tokens per page."
      },
      example: {
        kind: "io",
        title: "One cached handbook, a cross-page answer",
        input: { label: "Prompt", text: "[System] Full KPI handbook, 22 pages (cached prefix)\n\n[User] Do free-trial users count as active users?" },
        process: { label: "Reads every page", icon: "book" },
        output: { label: "Answer", tone: "good", text: "No. Active means 1+ paid event in the last 28 days (page 4), and trial accounts are excluded from every KPI (page 17)." },
        caption: "The answer joins page 4 and page 17. A chunked search might fetch only one of them."
      },
      analogy: "Like handing a colleague the whole binder instead of a few photocopied pages: they can cross-check page 4 against page 17.",
      pitfall: "Building a vector database for a 30-page handbook: more moving parts, and chunks split rules from their exceptions.",
      sectionIdx: 0
    },
    {
      title: "Totals need SQL, not search",
      headline: "Search returns a handful of passages, so it can never add up millions of rows. Let Claude write SQL and let the database count.",
      visual: {
        kind: "bars",
        title: "What a search actually hands Claude",
        items: [
          { label: "Rows in the orders table", value: 2000000, tone: "neutral" },
          { label: "Rows in top 10 chunks", value: 500, tone: "bad", note: "0.025% of the data" }
        ],
        caption: "10 retrieved chunks of about 50 rows each: any 'total' Claude reports is built from 500 of 2,000,000 rows."
      },
      example: {
        kind: "compare",
        title: "Q3 revenue, two ways",
        left: {
          label: "Avoid", tone: "bad", title: "Vector search over the CSV",
          body: { kind: "text", tone: "bad", text: "Top 10 chunks = 500 rows. Answer: \"Q3 revenue was about $1.2M.\" That is a guess from 0.025% of the data." },
          note: "Sounds confident. It is not a total."
        },
        right: {
          label: "Do this", tone: "good", title: "Claude writes SQL, the database adds",
          body: { kind: "code", lang: "sql", code: "SELECT SUM(amount_usd)\n  AS q3_revenue\nFROM orders\nWHERE quarter = '2026-Q3';", notes: [] },
          note: "Reads all 2,000,000 rows. Exact to the cent."
        },
        verdict: "Search finds passages. SQL computes totals. Never ask a search index to do math."
      },
      analogy: "Asking search for a total is like estimating a store's yearly sales from ten receipts pulled out of a drawer.",
      pitfall: "Loading a big CSV into a vector database and expecting it to sum, count or average."
    },
    {
      title: "Embeddings: search by meaning",
      headline: "An embedding turns text into numbers; texts with similar meaning land close together, even when they share no words.",
      visual: {
        kind: "svg",
        title: "A map of meaning",
        svg: M3_SVG_MEANING_MAP,
        svgNarrow: M3_SVG_MEANING_MAP_N,
        alt: "A map where texts about leaving, billing and logging in form three clusters. The query 'customers who quit' lands inside the leaving cluster, next to 'user canceled subscription'.",
        caption: "Each dot is one text, placed by its embedding. Close together means similar meaning."
      },
      example: {
        kind: "table",
        title: "\"customers who quit\": zero shared words",
        columns: ["Passage", "Meaning score"],
        rows: [
          ["User canceled subscription", "0.82"],
          ["Account churn rose", "0.79"],
          ["Chargeback filed", "0.31"],
          ["Reset your password", "0.08"]
        ],
        highlight: [
          { row: 0, tone: "good" },
          { row: 1, tone: "good" }
        ],
        note: "None of these share a word with the query, yet the top two match by meaning. Scores are illustrative (1.0 = same meaning)."
      },
      analogy: "Like a supermarket: you find pasta by walking to the aisle where similar foods sit, not by reading every label.",
      pitfall: "Expecting embeddings to tell look-alike codes apart: `SKU-9941-B` and `SKU-9914-B` sit almost on top of each other."
    },
    {
      title: "Exact codes need keyword search",
      headline: "Embeddings blur exact IDs like `SKU-9941-B`. BM25 keyword search matches them exactly. Hybrid search runs both and merges the lists.",
      visual: {
        kind: "scenarios",
        title: "Search: money back for SKU-9941-B",
        prompt: "Same query, three search methods. Where does the right page land?",
        options: [
          {
            label: "Vector only", tone: "warn",
            visual: {
              kind: "table", columns: ["#", "Page found", "Found by"],
              rows: [[1, "Refund policy", "meaning"], [2, "SKU-9914-B refunds", "meaning"], [3, "Getting money back", "meaning"]],
              highlight: [{ row: 1, col: 1, tone: "bad" }]
            },
            verdict: "Gets the topic (refunds) but blurs the code: look-alike SKU-9914-B ranks #2 and the right page is missing."
          },
          {
            label: "BM25 only", tone: "warn",
            visual: {
              kind: "table", columns: ["#", "Page found", "Found by"],
              rows: [[1, "SKU-9941-B specs", "exact code"], [2, "SKU-9941-B shipping", "exact code"], [3, "Money-back FAQ", "exact words"]],
              highlight: [{ row: 0, col: 1, tone: "warn" }, { row: 1, col: 1, tone: "warn" }]
            },
            verdict: "Locks onto the exact code, but its top hits are specs and shipping: it does not know \"money back\" means refund."
          },
          {
            label: "Hybrid", tone: "good",
            visual: {
              kind: "table", columns: ["#", "Page found", "Found by"],
              rows: [[1, "SKU-9941-B refunds", "both"], [2, "Refund policy", "meaning"], [3, "SKU-9941-B specs", "exact code"]],
              highlight: [{ row: 0, col: 1, tone: "good" }, { row: 0, col: 2, tone: "good" }]
            },
            verdict: "Merging both lists puts the SKU-9941-B refund page, which matches meaning and exact code, at #1."
          }
        ]
      },
      example: {
        kind: "cards",
        title: "Who catches what (0-5)",
        items: [
          { icon: "users", title: "customers who quit", tag: "meaning", tone: "violet", meters: [{ label: "Vector", value: 5 }, { label: "BM25", value: 0 }], points: ["No shared words with the answer", "Only meaning can find it"] },
          { icon: "bug", title: "ERR_SSL_04 fix", tag: "exact code", tone: "teal", meters: [{ label: "Vector", value: 1 }, { label: "BM25", value: 5 }], points: ["One rare, exact token", "Keyword match nails it"] },
          { icon: "book", title: "Section 14.2(c)", tag: "clause number", tone: "info", meters: [{ label: "Vector", value: 2 }, { label: "BM25", value: 5 }], points: ["Embeddings blur 14.2 and 12.4", "BM25 matches it exactly"] },
          { icon: "dollar", title: "annual plan refunds", tag: "plain words", tone: "primary", meters: [{ label: "Vector", value: 4 }, { label: "BM25", value: 4 }], points: ["Common words, clear meaning", "Both methods find it"] }
        ],
        caption: "Typical behavior. Each method covers the other's blind spot, so hybrid search runs both."
      },
      analogy: "Vector search is a librarian who understands what you mean; BM25 is Ctrl+F for the exact code. Hybrid asks both.",
      pitfall: "Assuming semantic search handles product codes, error IDs and clause numbers. It often ranks a near-miss first.",
      sectionIdx: 1
    }
  ],
  tryIt: {
    kind: "classify",
    title: "Route the question",
    prompt: "Where should each question go? Think: math over rows, a small doc set, or a big library of text?",
    buckets: [
      { id: "long", label: "Long context", tone: "teal" },
      { id: "rag", label: "RAG search", tone: "info" },
      { id: "sql", label: "Text-to-SQL", tone: "violet" }
    ],
    items: [
      { text: "Average order value by region, last 12 months", bucket: "sql", why: "An average over many rows must be computed: Claude writes the SQL, the database does the math." },
      { text: "Summarize our 18-page travel policy", bucket: "long", why: "Small and stable: paste the whole policy and cache it. No index needed." },
      { text: "Find force majeure clauses across 12,000 contracts", bucket: "rag", why: "Far too much text to paste. Search pulls out just the relevant clauses." },
      { text: "Count support tickets mentioning 'refund' per week", bucket: "sql", why: "Counting is math. A SQL filter on the tickets table counts every row exactly." },
      { text: "Q&A on this quarter's 40-page board deck", bucket: "long", why: "40 pages is roughly 16K tokens, far under the budget. Paste it, cache it, ask away." },
      { text: "Which of 9,000 help articles explain 2FA resets?", bucket: "rag", why: "A big library of text: retrieve the few relevant articles and cite them." },
      { text: "Total refunds issued in Q3 across 2.4M transactions", bucket: "sql", why: "A total over millions of rows: only a database can add them exactly." }
    ]
  },
  tips: {
    analyst: "When someone asks to \"put the CSV in a chatbot\", ask: is the answer a number or a passage? Numbers go to SQL; passages go to search.",
    builder: "Start with cached long context. Add a RAG index only when documents outgrow the prompt, change daily, or latency demands it."
  },
  recap: [
    { icon: "layers", text: "Fits in the prompt (about 500 pages)? Paste it all and cache it." },
    { icon: "database", text: "Totals, counts and averages go to SQL, never to document search." },
    { icon: "search", text: "Hybrid search: embeddings for meaning, BM25 for exact codes." }
  ]
};

/* =====================================================================
 * 3.2 Anthropic's Contextual Retrieval & Agentic RAG Loops
 * ===================================================================== */
VISUAL_LESSONS["3.2"] = {
  goal: "Fix RAG's two big misses: chunks that forgot where they came from, and one search that gives up too early.",
  hook: "A chunk says \"Revenue grew 3%.\" Whose revenue? Which quarter? Your search engine has no idea either.",
  terms: [
    { term: "chunk", plain: "a small slice of a long document, a few hundred tokens" },
    { term: "orphaned chunk", plain: "a slice that lost its company, date or section" },
    { term: "contextual retrieval", plain: "adding a short \"where this came from\" note to every chunk" },
    { term: "reranker", plain: "a second model that re-scores the shortlist more carefully" },
    { term: "agentic RAG", plain: "Claude searches, checks the results, and searches again if needed" }
  ],
  bigPicture: {
    kind: "flow",
    layout: "row",
    title: "Contextual retrieval, end to end",
    nodes: [
      { id: "s", label: "Split", sub: "doc into chunks", icon: "scissors", tone: "neutral" },
      { id: "c", label: "Add context", sub: "a model writes a header", icon: "sparkle", tone: "primary" },
      { id: "i", label: "Index twice", sub: "embeddings + BM25", icon: "database", tone: "info" },
      { id: "r", label: "Fuse + rerank", sub: "150 in, top 20 out", icon: "filter", tone: "violet" },
      { id: "a", label: "Answer", sub: "Claude cites chunks", icon: "message", tone: "good" }
    ],
    steps: [
      { focus: ["s", "c", "i", "r", "a"], say: "Fix the chunks once at indexing time, then search them two ways and rerank before answering." },
      { focus: ["s"], say: "A quarterly filing is split into chunks of a few hundred tokens each." },
      { focus: ["c"], say: "For each chunk, a small model reads the whole filing and writes a 50-100 token note: company, period, section.", detail: "The full filing sits in a cached prompt prefix, so each extra chunk mostly pays for the chunk and its note." },
      { focus: ["c", "i"], say: "Each stamped chunk is indexed twice: as an embedding (meaning) and in a BM25 index (exact words)." },
      { focus: ["i", "r"], say: "At question time both indexes return candidates. They are merged, and a reranker keeps the best 20 of 150." },
      { focus: ["r", "a"], say: "Claude answers from those 20 chunks and cites them." }
    ],
    caption: "Anthropic measured 67% fewer retrieval failures with all of these steps combined."
  },
  concepts: [
    {
      title: "Orphaned chunks lose their source",
      headline: "Cutting a report into chunks strips the company and date, so \"revenue grew 3%\" no longer matches \"ACME Q2 2023\".",
      visual: {
        kind: "svg",
        title: "What splitting cuts off",
        svg: M3_SVG_ORPHAN,
        svgNarrow: M3_SVG_ORPHAN_N,
        alt: "An ACME 10-Q page for Q2 2023 is cut into chunks. Chunk 42 reads 'The company's revenue grew by 3% over the previous quarter' with no header, raising the questions which company and which quarter. A search for ACME Q2 2023 revenue ranks it low because none of those words are in it."
      },
      example: {
        kind: "table",
        title: "Why search ranks chunk #42 low",
        columns: ["Query word", "In chunk #42?"],
        rows: [["ACME", "no"], ["Q2", "no"], ["2023", "no"], ["revenue", "yes"]],
        highlight: [
          { row: 0, col: 1, tone: "bad" }, { row: 1, col: 1, tone: "bad" }, { row: 2, col: 1, tone: "bad" },
          { row: 3, col: 1, tone: "good" }
        ],
        note: "Embeddings see 'revenue' but can't tell ACME from any other company; BM25 finds no ACME, Q2 or 2023."
      },
      analogy: "Like a photocopied page with the header cut off: the numbers are right, but nobody knows which report they came from.",
      pitfall: "Tweaking the answer prompt when the real problem is that the chunk never mentioned the company or date."
    },
    {
      title: "Stamp context on every chunk",
      headline: "Before indexing, a small model reads the whole document and writes a 50-100 token note saying where each chunk came from.",
      visual: {
        kind: "transform",
        title: "Anthropic's own example",
        before: { kind: "text", tone: "bad", text: "The company's revenue grew by 3% over the previous quarter." },
        op: { label: "Add context", sub: "model reads the full filing", icon: "sparkle" },
        after: { kind: "text", tone: "good", text: "This chunk is from an SEC filing on ACME corp's performance in Q2 2023; the previous quarter's revenue was $314 million. The company's revenue grew by 3% over the previous quarter." },
        caption: "The stamped chunk now contains ACME, Q2 and 2023, so both embeddings and BM25 can match it."
      },
      example: {
        kind: "code",
        title: "The prompt Anthropic used",
        lang: "text",
        code: "<document>\n{{WHOLE_DOCUMENT}}\n</document>\nHere is the chunk we want to\nsituate within the whole\ndocument\n<chunk>\n{{CHUNK_CONTENT}}\n</chunk>\nPlease give a short succinct\ncontext to situate this chunk\nwithin the overall document\nfor the purposes of improving\nsearch retrieval of the chunk.\nAnswer only with the succinct\ncontext and nothing else.",
        notes: [
          { line: 2, text: "Cached for every chunk: after the first write, each re-read on Haiku costs 0.1x the normal input price.", tone: "info" },
          { line: 8, text: "Changes on every call: one chunk at a time." },
          { line: 10, text: "Output: 50-100 tokens, prepended to the chunk before indexing.", tone: "good" }
        ],
        caption: "Anthropic estimated about $1.02 per million document tokens, paid once at indexing time."
      },
      analogy: "Like stamping \"ACME 10-Q, Q2 2023, Revenue\" on top of every photocopied page before filing it.",
      pitfall: "Generating contexts without caching the document: you would pay for the full filing once per chunk.",
      sectionIdx: 0
    },
    {
      title: "Search two ways, then rerank",
      headline: "Search the stamped chunks by meaning and by exact words, merge the lists, then let a reranker pick the best 20.",
      visual: {
        kind: "svg",
        title: "From 150 candidates to 20",
        svg: M3_SVG_FUNNEL,
        svgNarrow: M3_SVG_FUNNEL_N,
        alt: "Embeddings rank chunks by meaning and BM25 ranks them by exact words. Rank fusion merges the two lists and keeps the top 150 candidates; a reranker re-scores each, and the top 20 go to Claude, which answers with citations."
      },
      example: {
        kind: "bars",
        title: "Anthropic's measured results",
        unit: "%",
        decimals: 1,
        items: [
          { label: "Standard embeddings", value: 5.7, tone: "neutral" },
          { label: "+ contextual embeddings", value: 3.7, tone: "info", note: "35% fewer failures" },
          { label: "+ contextual BM25", value: 2.9, tone: "violet", note: "49% fewer failures" },
          { label: "+ reranking", value: 1.9, tone: "good", note: "67% fewer failures" }
        ],
        caption: "Share of test questions whose right chunk was missing from the top 20 results. Lower is better."
      },
      analogy: "Two scouts search: one understands what you mean, one matches exact names. A judge then reviews their combined shortlist.",
      pitfall: "Dropping BM25 because embeddings \"understand meaning\". Exact codes like `ERR-884` need keyword matching."
    },
    {
      title: "Agentic RAG: search, check, retry",
      headline: "Instead of one search and hope, Claude reads what came back, notices a wrong quarter, and searches again.",
      visual: {
        kind: "flow",
        layout: "stack",
        title: "Search inside a loop",
        nodes: [
          { id: "q", label: "Search", sub: "Claude writes the query", icon: "search", tone: "info" },
          { id: "r", label: "Read top chunks", sub: "company, date, section", icon: "document", tone: "teal" },
          { id: "c", label: "Check the fit", sub: "right entity and period?", icon: "scale", tone: "warn" },
          { id: "a", label: "Answer + cite", sub: "only with matching evidence", icon: "check", tone: "good" }
        ],
        edges: [
          { from: "q", to: "r" }, { from: "r", to: "c" },
          { from: "c", to: "a", label: "fits" },
          { from: "c", to: "q", label: "mismatch" }
        ],
        steps: [
          { focus: ["q", "r", "c", "a"], say: "User asks: 'Why did VeloCloud's net retention drop in Q3 2026?' Agentic RAG searches, reads, checks, and answers only when the evidence fits." },
          { focus: ["q"], say: "Claude's first search is too vague: `net retention drop`." },
          { focus: ["r"], say: "The top hit is a Q1 2026 memo. Right company, wrong quarter." },
          { focus: ["c", "q"], say: "It spots the mismatch and rewrites the query: `VeloCloud net retention Q3 2026`." },
          { focus: ["q", "r"], say: "The second search returns the Q3 2026 board memo, EMEA retention section." },
          { focus: ["c", "a"], say: "Company and quarter match, so Claude answers and cites the memo." }
        ]
      },
      example: {
        kind: "transform",
        title: "Two tries, one grounded answer",
        before: { kind: "text", tone: "bad", text: "Question: VeloCloud Q3 2026 net retention. Try 1: `net retention drop` (too vague). Top hit: a Q1 2026 memo. Wrong quarter." },
        op: { label: "Rewrite the query", sub: "add the question's quarter, company", icon: "refresh" },
        after: { kind: "text", tone: "good", text: "Try 2: `VeloCloud net retention Q3 2026`. Top hit: the Q3 2026 board memo. Company and quarter match." },
        caption: "Answer: net retention fell 420 bps in Q3 2026 (delayed DACH renewals), citing the Q3 board memo."
      },
      analogy: "A good researcher does not stop at the first search result: they check the date, and search again if it is wrong.",
      pitfall: "Letting the loop run forever. Cap it at 2-3 searches, then answer with what was found or say \"not found\".",
      sectionIdx: 1
    }
  ],
  tryIt: {
    kind: "classify",
    title: "Which fix does it need?",
    prompt: "Each line is a real RAG failure. Pick the layer that fixes it.",
    buckets: [
      { id: "ctx", label: "Context headers", tone: "primary" },
      { id: "bm25", label: "BM25 keywords", tone: "teal" },
      { id: "rerank", label: "Reranker", tone: "violet" }
    ],
    items: [
      { text: "Bot quotes a 2023 policy for a 2026 question", bucket: "ctx", why: "The chunk never said which year. A context header stamps the date onto it." },
      { text: "Search for SKU-7741-X returns SKU-7714-X first", bucket: "bm25", why: "Embeddings blur look-alike codes. BM25 matches the exact token." },
      { text: "Right chunk found, but ranked 64 of 150", bucket: "rerank", why: "It was found but would be cut from the top 20. A reranker re-scores the shortlist and lifts it in." },
      { text: "Two companies' Q3 numbers get mixed up", bucket: "ctx", why: "The chunks lost their company names. Headers put them back." },
      { text: "Query 'ERR-884 root cause' returns generic SSL pages", bucket: "bm25", why: "The error code is rare and exact, which is exactly what keyword search catches." },
      { text: "Top 20 is generic intros; the fix is #37", bucket: "rerank", why: "Good candidates, bad order. The reranker reads query and passage together and moves the specific one up." }
    ]
  },
  tips: {
    analyst: "When a RAG bot cites a source, open it and check the company and date. A wrong-quarter citation is a common, easy-to-miss failure.",
    builder: "Generate chunk contexts with the full document cached. Anthropic estimated about $1.02 per million document tokens, paid once at indexing."
  },
  recap: [
    { icon: "scissors", text: "Chunks lose their source; stamp company, date and section on each one." },
    { icon: "search", text: "Search by meaning and exact words, then rerank 150 down to 20." },
    { icon: "loop", text: "Agentic RAG checks what it found and searches again if it is wrong." }
  ]
};

/* =====================================================================
 * 3.3 Interactive Lab: 3-Scenario Retrieval Architecture Router
 * ===================================================================== */
VISUAL_LESSONS["3.3"] = {
  goal: "Route three real workloads to the right retrieval setup, and explain why the other setups fail.",
  hook: "Three workloads, four possible setups. Over-engineering counts as a wrong answer too.",
  terms: [
    { term: "governed SQL", plain: "queries on approved tables with agreed metric definitions" },
    { term: "naive vector RAG", plain: "blind chunks searched by meaning only, no context or keywords" },
    { term: "Recall@10", plain: "share of test questions whose right chunk lands in the top 10" }
  ],
  bigPicture: {
    kind: "cards",
    title: "The four setups in the router",
    items: [
      { icon: "layers", title: "Cached long context", tag: "small docs", tone: "teal", points: ["Paste whole documents, cache them", "Best when everything fits", "No index to maintain"] },
      { icon: "database", title: "Governed SQL", tag: "numbers", tone: "violet", points: ["Claude writes SQL, database computes", "Exact totals over millions of rows", "Needs structured tables"] },
      { icon: "search", title: "Naive vector RAG", tag: "baseline", tone: "neutral", points: ["Blind chunks, meaning-only search", "Misses exact codes and dates"] },
      { icon: "filter", title: "Contextual hybrid RAG", tag: "big libraries", tone: "info", points: ["Chunks stamped with their source", "Embeddings + BM25 + reranker", "For thousands of documents"] }
    ],
    caption: "In the lab below, match each workload to one of these four. More machinery is not automatically better."
  },
  concepts: [
    {
      title: "Three questions pick the route",
      headline: "Ask in order: is it math over rows? Does all the text fit? Otherwise it is a big library: use hybrid RAG.",
      visual: {
        kind: "svg",
        title: "The router in your head",
        svg: M3_SVG_DECISION,
        svgNarrow: M3_SVG_DECISION_N,
        alt: "A decision ladder. Question 1: is the answer a number computed over many rows? Yes: governed SQL, because a database adds every row exactly. No: question 2, does all the text fit in the prompt, about 500 pages at most? Yes: cached long context. Otherwise: contextual hybrid RAG, because search finds the few passages needed."
      },
      example: {
        kind: "table",
        title: "Three new workloads through the ladder",
        columns: ["Workload", "First yes"],
        rows: [
          ["Avg delivery, 3.4M rows", "Q1: SQL"],
          ["12-page guide Q&A", "Q2: Long context"],
          ["E-1043 in 25k tickets", "Otherwise: RAG"]
        ],
        highlight: [
          { row: 0, col: 1, tone: "violet" },
          { row: 1, col: 1, tone: "teal" },
          { row: 2, col: 1, tone: "info" }
        ],
        note: "Stop at the first \"yes\". Average delivery days by carrier is math; a 12-page guide fits; 25,000 support tickets need search."
      },
      analogy: "Like a doctor's triage: rule out the emergency first (math), then the simple case (it fits), then the specialist (big library).",
      pitfall: "Reaching for the fanciest setup first. A 15-page FAQ does not need a vector database.",
      sectionIdx: 0
    },
    {
      title: "Grade retrieval before answers",
      headline: "If the right chunk never reached the prompt, no prompt tweak can fix the answer. Measure retrieval and answers separately.",
      visual: {
        kind: "flow",
        layout: "row",
        title: "A two-stage RAG check",
        nodes: [
          { id: "g", label: "Gold questions", sub: "30 real questions", icon: "list", tone: "neutral" },
          { id: "r", label: "Retrieval check", sub: "right chunk in top 10?", icon: "search", tone: "info" },
          { id: "f", label: "Answer check", sub: "sticks to that chunk?", icon: "check", tone: "violet" },
          { id: "s", label: "Ship gate", sub: "both above your target", icon: "flag", tone: "good" }
        ],
        steps: [
          { focus: ["g", "r", "f", "s"], say: "Split the test in two: did search find the evidence, and did the answer stay faithful to it?" },
          { focus: ["g"], say: "Write about 30 real questions, each with the chunk that holds its answer." },
          { focus: ["r"], say: "Retrieval check: is that chunk in the top 10 results? The hit rate is Recall@10." },
          { focus: ["f"], say: "Answer check: does every claim come from the retrieved chunks, with nothing invented?" },
          { focus: ["s"], say: "Ship only when both pass. A low first score means fix search; a low second means fix the prompt." }
        ]
      },
      example: {
        kind: "table",
        title: "A tiny RAG scorecard",
        columns: ["Question", "In top 10?", "Answer", "Fix"],
        rows: [
          ["Refund rate", "yes", "pass", "none"],
          ["SKU-7741-X", "no", "not found", "search"],
          ["Travel cap", "yes", "made up", "prompt"],
          ["Churn cause", "yes", "pass", "none"]
        ],
        highlight: [
          { row: 0, col: 1, tone: "good" }, { row: 2, col: 1, tone: "good" }, { row: 3, col: 1, tone: "good" },
          { row: 1, col: 1, tone: "bad" },
          { row: 0, col: 2, tone: "good" }, { row: 3, col: 2, tone: "good" },
          { row: 1, col: 2, tone: "bad" }, { row: 2, col: 2, tone: "bad" },
          { row: 1, col: 3, tone: "warn" }, { row: 2, col: 3, tone: "warn" }
        ],
        note: "Recall@10 = 3 \"yes\" of 4 = 75%. Chunk missing: fix search (add BM25). Chunk found, answer made up: fix the prompt."
      },
      analogy: "An open-book exam: first check the student opened the right page, then check they copied the answer correctly.",
      pitfall: "Rewriting the system prompt for a week when the real bug is that search never found the chunk."
    }
  ],
  tips: {
    analyst: "When a company chatbot cites the wrong quarter, you now know where to look: the chunk's missing context, not the model.",
    builder: "Track Recall@10 separately from answer quality. If the right chunk never entered the context window, prompt engineering cannot save the answer."
  },
  recap: [
    { icon: "database", text: "A number computed over many rows always goes to SQL." },
    { icon: "layers", text: "Fits in the prompt: cached long context. Big library: contextual hybrid RAG." },
    { icon: "target", text: "Check retrieval recall before you tune the answer prompt." }
  ]
};
