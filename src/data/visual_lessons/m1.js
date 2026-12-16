/* Module 1 visual lessons: LLM mechanics, token economics, prompt caching.
 * Schema: docs/VISUAL_CONTRACT.md. Prices verified against platform.claude.com pricing + prompt-caching docs (Dec 2026):
 * Sonnet 4.6 $3 / 1M input; cache write 1.25x (5 min) or 2x (1 hour); cache read 0.1x (0.05x on Opus 5.5 / Sonnet 5.5).
 * Haiku 5.5 $0.10 in / $0.50 out, Sonnet 5.5 $2 / $10, Opus 5.5 $4 / $20 (prompts up to 100K tokens for Haiku 5.5). */
(function () {
  /* 1.1 · text -> tokens -> ids -> vectors. Left-first layout: on phones the number split (x < 400) stays in view. */
  const SVG_TOKENS = `<svg viewBox='0 0 720 300' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t-muted' x='16' y='53' font-size='14' font-weight='700' letter-spacing='1'>TEXT</text>
  <text class='vk-t-muted' x='16' y='132' font-size='14' font-weight='700' letter-spacing='1'>TOKENS</text>
  <text class='vk-t-muted' x='16' y='219' font-size='14' font-weight='700' letter-spacing='1'>IDS</text>
  <text class='vk-t-muted' x='16' y='270' font-size='14' font-weight='700' letter-spacing='1'>VECTORS</text>
  <rect class='vk-paper' x='104' y='24' width='396' height='46' rx='12'/>
  <text class='vk-t' x='302' y='54' text-anchor='middle' font-size='20' font-weight='600'>Revenue was 149900 in May</text>
  <rect class='vk-f-soft-info vk-s-info' x='104' y='104' width='96' height='44' rx='9' stroke-width='1.5'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='208' y='104' width='56' height='44' rx='9' stroke-width='1.5'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='272' y='104' width='58' height='44' rx='9' stroke-width='2'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='334' y='104' width='58' height='44' rx='9' stroke-width='2'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='400' y='104' width='42' height='44' rx='9' stroke-width='1.5'/>
  <rect class='vk-f-soft-pink vk-s-pink' x='450' y='104' width='50' height='44' rx='9' stroke-width='1.5'/>
  <text class='vk-t-info' x='152' y='133' text-anchor='middle' font-size='18' font-weight='700'>Revenue</text>
  <text class='vk-t-violet' x='236' y='133' text-anchor='middle' font-size='18' font-weight='700'>was</text>
  <text class='vk-t-warn' x='301' y='133' text-anchor='middle' font-size='18' font-weight='700'>149</text>
  <text class='vk-t-warn' x='363' y='133' text-anchor='middle' font-size='18' font-weight='700'>900</text>
  <text class='vk-t-teal' x='421' y='133' text-anchor='middle' font-size='18' font-weight='700'>in</text>
  <text class='vk-t-pink' x='475' y='133' text-anchor='middle' font-size='18' font-weight='700'>May</text>
  <path class='vk-s-warn' d='M274 156 V 164 H 390 V 156' fill='none' stroke-width='2'/>
  <text class='vk-t-warn' x='332' y='186' text-anchor='middle' font-size='15' font-weight='700'>1 number = 2 tokens</text>
  <rect class='vk-paper' x='104' y='198' width='96' height='32' rx='8'/>
  <rect class='vk-paper' x='208' y='198' width='56' height='32' rx='8'/>
  <rect class='vk-paper' x='272' y='198' width='58' height='32' rx='8'/>
  <rect class='vk-paper' x='334' y='198' width='58' height='32' rx='8'/>
  <rect class='vk-paper' x='400' y='198' width='42' height='32' rx='8'/>
  <rect class='vk-paper' x='450' y='198' width='50' height='32' rx='8'/>
  <text class='vk-t' x='152' y='219' text-anchor='middle' font-size='15'>98317</text>
  <text class='vk-t' x='236' y='219' text-anchor='middle' font-size='15'>574</text>
  <text class='vk-t' x='301' y='219' text-anchor='middle' font-size='15'>16260</text>
  <text class='vk-t' x='363' y='219' text-anchor='middle' font-size='15'>7467</text>
  <text class='vk-t' x='421' y='219' text-anchor='middle' font-size='15'>304</text>
  <text class='vk-t' x='475' y='219' text-anchor='middle' font-size='15'>3297</text>
  <rect class='vk-f-info' x='129.5' y='252' width='9' height='26' rx='2' opacity='0.9'/>
  <rect class='vk-f-info' x='141.5' y='252' width='9' height='26' rx='2' opacity='0.35'/>
  <rect class='vk-f-info' x='153.5' y='252' width='9' height='26' rx='2' opacity='0.65'/>
  <rect class='vk-f-info' x='165.5' y='252' width='9' height='26' rx='2' opacity='0.2'/>
  <rect class='vk-f-violet' x='213.5' y='252' width='9' height='26' rx='2' opacity='0.3'/>
  <rect class='vk-f-violet' x='225.5' y='252' width='9' height='26' rx='2' opacity='0.85'/>
  <rect class='vk-f-violet' x='237.5' y='252' width='9' height='26' rx='2' opacity='0.5'/>
  <rect class='vk-f-violet' x='249.5' y='252' width='9' height='26' rx='2' opacity='0.7'/>
  <rect class='vk-f-warn' x='278.5' y='252' width='9' height='26' rx='2' opacity='0.75'/>
  <rect class='vk-f-warn' x='290.5' y='252' width='9' height='26' rx='2' opacity='0.4'/>
  <rect class='vk-f-warn' x='302.5' y='252' width='9' height='26' rx='2' opacity='0.2'/>
  <rect class='vk-f-warn' x='314.5' y='252' width='9' height='26' rx='2' opacity='0.9'/>
  <rect class='vk-f-warn' x='340.5' y='252' width='9' height='26' rx='2' opacity='0.45'/>
  <rect class='vk-f-warn' x='352.5' y='252' width='9' height='26' rx='2' opacity='0.8'/>
  <rect class='vk-f-warn' x='364.5' y='252' width='9' height='26' rx='2' opacity='0.3'/>
  <rect class='vk-f-warn' x='376.5' y='252' width='9' height='26' rx='2' opacity='0.6'/>
  <rect class='vk-f-teal' x='398.5' y='252' width='9' height='26' rx='2' opacity='0.6'/>
  <rect class='vk-f-teal' x='410.5' y='252' width='9' height='26' rx='2' opacity='0.25'/>
  <rect class='vk-f-teal' x='422.5' y='252' width='9' height='26' rx='2' opacity='0.9'/>
  <rect class='vk-f-teal' x='434.5' y='252' width='9' height='26' rx='2' opacity='0.4'/>
  <rect class='vk-f-pink' x='452.5' y='252' width='9' height='26' rx='2' opacity='0.35'/>
  <rect class='vk-f-pink' x='464.5' y='252' width='9' height='26' rx='2' opacity='0.7'/>
  <rect class='vk-f-pink' x='476.5' y='252' width='9' height='26' rx='2' opacity='0.55'/>
  <rect class='vk-f-pink' x='488.5' y='252' width='9' height='26' rx='2' opacity='0.85'/>
  <text class='vk-t-muted' x='530' y='53' font-size='15'>what you type</text>
  <text class='vk-t-muted' x='530' y='132' font-size='15'>what the model reads</text>
  <text class='vk-t-muted' x='530' y='219' font-size='15'>a lookup number each</text>
  <text class='vk-t-muted' x='530' y='270' font-size='15'>meaning, as numbers</text>
</svg>`;

  /* 1.1 · phone version: the same four rows, sized for a 360-wide screen */
  const SVG_TOKENS_NARROW = `<svg viewBox='0 0 360 346' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t-muted' x='14' y='22' font-size='14'><tspan font-weight='700' letter-spacing='1'>TEXT</tspan>  what you type</text>
  <rect class='vk-paper' x='14' y='32' width='332' height='44' rx='12'/>
  <text class='vk-t' x='180' y='61' text-anchor='middle' font-size='19' font-weight='600'>Revenue was 149900 in May</text>
  <text class='vk-t-muted' x='14' y='108' font-size='14'><tspan font-weight='700' letter-spacing='1'>TOKENS</tspan>  what the model reads</text>
  <rect class='vk-f-soft-info vk-s-info' x='14' y='118' width='80' height='42' rx='9' stroke-width='1.5'/>
  <text class='vk-t-info' x='54' y='145' text-anchor='middle' font-size='17' font-weight='700'>Revenue</text>
  <rect class='vk-f-soft-violet vk-s-violet' x='100' y='118' width='44' height='42' rx='9' stroke-width='1.5'/>
  <text class='vk-t-violet' x='122' y='145' text-anchor='middle' font-size='17' font-weight='700'>was</text>
  <rect class='vk-f-soft-warn vk-s-warn' x='150' y='118' width='50' height='42' rx='9' stroke-width='2'/>
  <text class='vk-t-warn' x='175' y='145' text-anchor='middle' font-size='17' font-weight='700'>149</text>
  <rect class='vk-f-soft-warn vk-s-warn' x='206' y='118' width='50' height='42' rx='9' stroke-width='2'/>
  <text class='vk-t-warn' x='231' y='145' text-anchor='middle' font-size='17' font-weight='700'>900</text>
  <rect class='vk-f-soft-teal vk-s-teal' x='262' y='118' width='34' height='42' rx='9' stroke-width='1.5'/>
  <text class='vk-t-teal' x='279' y='145' text-anchor='middle' font-size='17' font-weight='700'>in</text>
  <rect class='vk-f-soft-pink vk-s-pink' x='302' y='118' width='44' height='42' rx='9' stroke-width='1.5'/>
  <text class='vk-t-pink' x='324' y='145' text-anchor='middle' font-size='17' font-weight='700'>May</text>
  <path class='vk-s-warn' d='M152 166 V 174 H 254 V 166' fill='none' stroke-width='2'/>
  <text class='vk-t-warn' x='203' y='193' text-anchor='middle' font-size='15' font-weight='700'>1 number = 2 tokens</text>
  <text class='vk-t-muted' x='14' y='226' font-size='14'><tspan font-weight='700' letter-spacing='1'>IDS</tspan>  a lookup number each</text>
  <rect class='vk-paper' x='14' y='236' width='80' height='30' rx='8'/>
  <text class='vk-t' x='54' y='256' text-anchor='middle' font-size='14'>98317</text>
  <rect class='vk-paper' x='100' y='236' width='44' height='30' rx='8'/>
  <text class='vk-t' x='122' y='256' text-anchor='middle' font-size='14'>574</text>
  <rect class='vk-paper' x='150' y='236' width='50' height='30' rx='8'/>
  <text class='vk-t' x='175' y='256' text-anchor='middle' font-size='14'>16260</text>
  <rect class='vk-paper' x='206' y='236' width='50' height='30' rx='8'/>
  <text class='vk-t' x='231' y='256' text-anchor='middle' font-size='14'>7467</text>
  <rect class='vk-paper' x='262' y='236' width='34' height='30' rx='8'/>
  <text class='vk-t' x='279' y='256' text-anchor='middle' font-size='14'>304</text>
  <rect class='vk-paper' x='302' y='236' width='44' height='30' rx='8'/>
  <text class='vk-t' x='324' y='256' text-anchor='middle' font-size='14'>3297</text>
  <text class='vk-t-muted' x='14' y='298' font-size='14'><tspan font-weight='700' letter-spacing='1'>VECTORS</tspan>  meaning, as numbers</text>
  <rect class='vk-f-info' x='37' y='308' width='7' height='26' rx='2' opacity='0.9'/>
  <rect class='vk-f-info' x='46' y='308' width='7' height='26' rx='2' opacity='0.35'/>
  <rect class='vk-f-info' x='55' y='308' width='7' height='26' rx='2' opacity='0.65'/>
  <rect class='vk-f-info' x='64' y='308' width='7' height='26' rx='2' opacity='0.2'/>
  <rect class='vk-f-violet' x='105' y='308' width='7' height='26' rx='2' opacity='0.3'/>
  <rect class='vk-f-violet' x='114' y='308' width='7' height='26' rx='2' opacity='0.85'/>
  <rect class='vk-f-violet' x='123' y='308' width='7' height='26' rx='2' opacity='0.5'/>
  <rect class='vk-f-violet' x='132' y='308' width='7' height='26' rx='2' opacity='0.7'/>
  <rect class='vk-f-warn' x='158' y='308' width='7' height='26' rx='2' opacity='0.75'/>
  <rect class='vk-f-warn' x='167' y='308' width='7' height='26' rx='2' opacity='0.4'/>
  <rect class='vk-f-warn' x='176' y='308' width='7' height='26' rx='2' opacity='0.2'/>
  <rect class='vk-f-warn' x='185' y='308' width='7' height='26' rx='2' opacity='0.9'/>
  <rect class='vk-f-warn' x='214' y='308' width='7' height='26' rx='2' opacity='0.45'/>
  <rect class='vk-f-warn' x='223' y='308' width='7' height='26' rx='2' opacity='0.8'/>
  <rect class='vk-f-warn' x='232' y='308' width='7' height='26' rx='2' opacity='0.3'/>
  <rect class='vk-f-warn' x='241' y='308' width='7' height='26' rx='2' opacity='0.6'/>
  <rect class='vk-f-teal' x='262' y='308' width='7' height='26' rx='2' opacity='0.6'/>
  <rect class='vk-f-teal' x='271' y='308' width='7' height='26' rx='2' opacity='0.25'/>
  <rect class='vk-f-teal' x='280' y='308' width='7' height='26' rx='2' opacity='0.9'/>
  <rect class='vk-f-teal' x='289' y='308' width='7' height='26' rx='2' opacity='0.4'/>
  <rect class='vk-f-pink' x='307' y='308' width='7' height='26' rx='2' opacity='0.35'/>
  <rect class='vk-f-pink' x='316' y='308' width='7' height='26' rx='2' opacity='0.7'/>
  <rect class='vk-f-pink' x='325' y='308' width='7' height='26' rx='2' opacity='0.55'/>
  <rect class='vk-f-pink' x='334' y='308' width='7' height='26' rx='2' opacity='0.85'/>
</svg>`;

  /* 1.3 · the cost-accuracy triad as a three-legged stool (stool on the left so phones see it whole) */
  const SVG_STOOL = `<svg viewBox='0 0 720 300' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-good vk-s-good' x='36' y='34' width='340' height='62' rx='16' stroke-width='2.5'/>
  <text class='vk-t-good' x='206' y='73' text-anchor='middle' font-size='22' font-weight='700'>Cheap + correct</text>
  <polygon class='vk-f-soft-violet vk-s-violet' points='76,96 100,96 86,226 58,226' stroke-width='2'/>
  <polygon class='vk-f-soft-teal vk-s-teal' points='194,96 218,96 220,226 192,226' stroke-width='2'/>
  <polygon class='vk-f-soft-info vk-s-info' points='312,96 336,96 354,226 326,226' stroke-width='2'/>
  <path class='vk-line' d='M28 228 H 388' fill='none' stroke-width='2'/>
  <text class='vk-t-violet' x='72' y='255' text-anchor='middle' font-size='17' font-weight='700'>Schema</text>
  <text class='vk-t-teal' x='206' y='255' text-anchor='middle' font-size='17' font-weight='700'>Cache</text>
  <text class='vk-t-info' x='340' y='255' text-anchor='middle' font-size='17' font-weight='700'>Tool</text>
  <text class='vk-t-muted' x='72' y='277' text-anchor='middle' font-size='14'>not rows</text>
  <text class='vk-t-muted' x='206' y='277' text-anchor='middle' font-size='14'>static first</text>
  <text class='vk-t-muted' x='340' y='277' text-anchor='middle' font-size='14'>SQL / Python</text>
  <text class='vk-t' x='432' y='50' font-size='18' font-weight='700'>Pull out one leg</text>
  <rect class='vk-f-violet' x='432' y='74' width='6' height='50' rx='3'/>
  <text class='vk-t-violet' x='450' y='94' font-size='16' font-weight='700'>No schema</text>
  <text class='vk-t-muted' x='450' y='117' font-size='15'>a 50,000-token CSV paste</text>
  <rect class='vk-f-teal' x='432' y='144' width='6' height='50' rx='3'/>
  <text class='vk-t-teal' x='450' y='164' font-size='16' font-weight='700'>No cache</text>
  <text class='vk-t-muted' x='450' y='187' font-size='15'>full price on every call</text>
  <rect class='vk-f-info' x='432' y='214' width='6' height='50' rx='3'/>
  <text class='vk-t-info' x='450' y='234' font-size='16' font-weight='700'>No tool</text>
  <text class='vk-t-muted' x='450' y='257' font-size='15'>every digit is a guess</text>
</svg>`;

  /* 1.3 · phone version: the stool on top, the three "pull out a leg" results below it */
  const SVG_STOOL_NARROW = `<svg viewBox='0 0 360 464' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-f-soft-good vk-s-good' x='30' y='14' width='300' height='56' rx='14' stroke-width='2.5'/>
  <text class='vk-t-good' x='180' y='50' text-anchor='middle' font-size='21' font-weight='700'>Cheap + correct</text>
  <polygon class='vk-f-soft-violet vk-s-violet' points='62,70 86,70 74,190 46,190' stroke-width='2'/>
  <polygon class='vk-f-soft-teal vk-s-teal' points='168,70 192,70 194,190 166,190' stroke-width='2'/>
  <polygon class='vk-f-soft-info vk-s-info' points='274,70 298,70 316,190 288,190' stroke-width='2'/>
  <path class='vk-line' d='M20 192 H 340' fill='none' stroke-width='2'/>
  <text class='vk-t-violet' x='60' y='216' text-anchor='middle' font-size='17' font-weight='700'>Schema</text>
  <text class='vk-t-teal' x='180' y='216' text-anchor='middle' font-size='17' font-weight='700'>Cache</text>
  <text class='vk-t-info' x='302' y='216' text-anchor='middle' font-size='17' font-weight='700'>Tool</text>
  <text class='vk-t-muted' x='60' y='236' text-anchor='middle' font-size='14'>not rows</text>
  <text class='vk-t-muted' x='180' y='236' text-anchor='middle' font-size='14'>static first</text>
  <text class='vk-t-muted' x='302' y='236' text-anchor='middle' font-size='14'>SQL / Python</text>
  <text class='vk-t' x='14' y='280' font-size='18' font-weight='700'>Pull out one leg</text>
  <rect class='vk-f-violet' x='14' y='296' width='6' height='44' rx='3'/>
  <text class='vk-t-violet' x='32' y='314' font-size='16' font-weight='700'>No schema</text>
  <text class='vk-t-muted' x='32' y='334' font-size='15'>a 50,000-token CSV paste</text>
  <rect class='vk-f-teal' x='14' y='352' width='6' height='44' rx='3'/>
  <text class='vk-t-teal' x='32' y='370' font-size='16' font-weight='700'>No cache</text>
  <text class='vk-t-muted' x='32' y='390' font-size='15'>full price on every call</text>
  <rect class='vk-f-info' x='14' y='408' width='6' height='44' rx='3'/>
  <text class='vk-t-info' x='32' y='426' font-size='16' font-weight='700'>No tool</text>
  <text class='vk-t-muted' x='32' y='446' font-size='15'>every digit is a guess</text>
</svg>`;

  /* ------------------------------------------------------------ 1.1 */
  VISUAL_LESSONS["1.1"] = {
    goal: "See why Claude writes great SQL but should never do the math itself, and how tools fix that.",
    hook: "Paste 1,200 invoice amounts into a chat and ask for the median. You get a confident number. Should you trust it?",
    terms: [
      { term: "token", plain: "a small chunk of text, often part of a word" },
      { term: "attention", plain: "how each token looks back at earlier tokens for meaning" },
      { term: "context window", plain: "everything Claude can see at once: its working memory" },
      { term: "extended thinking", plain: "private reasoning Claude does before writing its answer" },
      { term: "tool use", plain: "Claude asks your code to run something and return the result" }
    ],
    bigPicture: {
      kind: "flow", layout: "row", title: "From question to trustworthy answer",
      nodes: [
        { id: "q", label: "Your question", sub: "EMEA revenue in Q3?", icon: "message", tone: "info" },
        { id: "tok", label: "Tokens", sub: "text cut into chunks", icon: "split", tone: "violet" },
        { id: "think", label: "Thinking", sub: "plan before answering", icon: "brain", tone: "primary" },
        { id: "tool", label: "Tool call", sub: "SQL runs exactly", icon: "database", tone: "teal" },
        { id: "ans", label: "Grounded answer", sub: "real number, checked", icon: "check", tone: "good" }
      ],
      steps: [
        { focus: ["q", "tok", "think", "tool", "ans"], say: "Five stops between your question and an answer you can trust. This lesson explains each one." },
        { focus: ["q", "tok"], say: "Your question is cut into tokens: the only thing the model actually reads." },
        { focus: ["tok", "think"], say: "The model writes one token at a time. With extended thinking, it first plans the approach." },
        { focus: ["think", "tool"], say: "For numbers, it asks a tool. The database computes the total instead of the model guessing." },
        { focus: ["tool", "ans"], say: "Claude writes the answer around the exact result: $1,284,530.75, not a plausible-looking guess." }
      ]
    },
    concepts: [
      {
        title: "Text becomes tokens",
        headline: "Claude reads text as tokens (small chunks), and attention lets each token look back at earlier ones for meaning.",
        visual: {
          kind: "svg", title: "What the model really receives", svg: SVG_TOKENS, svgNarrow: SVG_TOKENS_NARROW,
          alt: "The sentence 'Revenue was 149900 in May' is split into six tokens: Revenue, was, 149, 900, in, May. The single number 149900 becomes two tokens, 149 and 900. Each token maps to an ID number, and each ID to a vector: a list of numbers that carries meaning.",
          caption: "Illustrative split and IDs. Real tokenizers differ in the details, but long numbers usually break into several pieces."
        },
        example: {
          kind: "code", lang: "sql", title: "Attention links an alias to its table",
          code: "SELECT o.region,\n  SUM(o.amount) AS revenue\nFROM orders AS o\nJOIN accounts AS a\n  ON a.id = o.account_id\nWHERE a.is_test = FALSE\n  AND o.status = 'paid'\nGROUP BY o.region;",
          notes: [
            { line: 3, text: "`o` is defined here as a short name for `orders`.", tone: "info" },
            { line: 6, text: "Attention links `a` back to `accounts` on line 4.", tone: "violet" },
            { line: 7, text: "And this `o` back to line 3, so the model knows which table you mean.", tone: "good" }
          ]
        },
        analogy: "Like reading a sentence through a slot that shows only word pieces, while remembering every piece you have already seen.",
        pitfall: "Thinking the model sees `149900` as one number. It sees chunks of text that look like digits.",
        sectionIdx: 0
      },
      {
        title: "Predicting, not calculating",
        headline: "The model picks a likely next token, again and again. Great for writing SQL; risky for arithmetic, where every digit is a guess.",
        visual: {
          kind: "scenarios", title: "What comes next? The model votes",
          prompt: "Switch tabs to compare a language guess with a digit guess.",
          options: [
            {
              label: "Next word", tone: "good",
              visual: {
                kind: "bars", unit: "%", max: 100, title: "After `SELECT SUM(amount) FROM`",
                items: [
                  { label: "invoices", value: 71, tone: "good" },
                  { label: "orders", value: 18, tone: "neutral" },
                  { label: "payments", value: 7, tone: "neutral" },
                  { label: "sales", value: 4, tone: "neutral" }
                ],
                caption: "Illustrative probabilities."
              },
              verdict: "Language has strong patterns, so the top guess is usually what you meant."
            },
            {
              label: "Next digits", tone: "bad",
              visual: {
                kind: "bars", unit: "%", max: 100, title: "After `48,213 × 7,906 = 381,`",
                items: [
                  { label: "170", value: 29, tone: "bad" },
                  { label: "171 (correct)", value: 27, tone: "good" },
                  { label: "172", value: 18, tone: "neutral" },
                  { label: "168", value: 14, tone: "neutral" }
                ],
                caption: "Illustrative probabilities."
              },
              verdict: "Several digit chunks look equally plausible. A near-miss reads just as confidently as the truth."
            }
          ]
        },
        example: {
          kind: "compare", title: "48,213 × 7,906, two ways",
          left: {
            label: "Avoid", tone: "bad", title: "Ask in chat, no tool",
            body: { kind: "text", tone: "bad", text: "The reply is typed digit by digit from patterns. `381,170,958` looks just as plausible as the real answer." },
            note: "Right length, right start, wrong number."
          },
          right: {
            label: "Do this", tone: "good", title: "Ask for code, run it",
            body: { kind: "code", lang: "python", code: "print(48_213 * 7_906)\n# 381171978", notes: [] },
            note: "The computer does the math. Exact every time."
          },
          verdict: "Let Claude write the calculation. Let a computer run it."
        },
        analogy: "Like phone autocomplete: brilliant at the next likely word, but there is no calculator inside it.",
        pitfall: "Asking for a total, median or percent of pasted numbers in a chat with no code tool."
      },
      {
        title: "Think first, then use tools",
        headline: "Extended thinking lets Claude plan before answering. Tool use lets it hand exact work, like a SQL query, to your code.",
        visual: {
          kind: "flow", layout: "loop", title: "The tool-use loop",
          nodes: [
            { id: "think", label: "Think it through", sub: "plans filters, joins", icon: "brain", tone: "violet" },
            { id: "call", label: "Request a tool", sub: "stop_reason: tool_use", icon: "bolt", tone: "primary" },
            { id: "run", label: "Your code runs it", sub: "exact database math", icon: "database", tone: "teal" },
            { id: "res", label: "Read the result", sub: "a tool_result block", icon: "document", tone: "info" }
          ],
          edges: [
            { from: "think", to: "call", label: "needs data" },
            { from: "call", to: "run", label: "JSON input" },
            { from: "run", to: "res", label: "exact output" },
            { from: "res", to: "think", label: "next turn" }
          ],
          steps: [
            { focus: ["think", "call", "run", "res"], say: "An agent is Claude in a loop: think, ask for a tool, read the exact result, repeat." },
            { focus: ["think"], say: "Question: 'EMEA revenue in Q3?' Claude plans first: Q3 means July to September, and test accounts are excluded.", detail: "Extended thinking is reasoning before the visible answer. On current models it is adaptive: Claude decides how much to think." },
            { focus: ["think", "call"], say: "Instead of guessing a number, it asks for your `get_revenue` tool and pauses.", detail: "The response ends with `stop_reason: \"tool_use\"`." },
            { focus: ["call", "run"], say: "Your code, not the model, runs the query on the database." },
            { focus: ["run", "res"], say: "You send back the exact output, 1284530.75, in a `tool_result` block.", detail: "The block repeats the request's id as `tool_use_id`, so Claude knows which call it answers." },
            { focus: ["res", "think"], say: "Claude reads the real number, then writes the answer or asks for another tool." }
          ],
          caption: "The loop ends when Claude replies without requesting a tool (`stop_reason: \"end_turn\"`)."
        },
        example: {
          kind: "compare", title: "The two messages in one loop",
          left: {
            label: "Claude sends", tone: "violet", title: "A tool request",
            body: {
              kind: "code", lang: "json",
              code: "{\n  \"type\": \"tool_use\",\n  \"id\": \"toolu_7Q\",\n  \"name\": \"get_revenue\",\n  \"input\": {\n    \"region\": \"EMEA\",\n    \"quarter\": \"2026-Q3\"\n  }\n}",
              notes: [
                { line: 4, text: "A tool you described; Claude chose it.", tone: "violet" },
                { line: 5, text: "Arguments as JSON, matching your `input_schema`." }
              ]
            }
          },
          right: {
            label: "You send back", tone: "teal", title: "The exact result",
            body: {
              kind: "code", lang: "json",
              code: "{\n  \"type\": \"tool_result\",\n  \"tool_use_id\":\n    \"toolu_7Q\",\n  \"content\":\n    \"1284530.75\"\n}",
              notes: [
                { line: 4, text: "Must match the request's `id`.", tone: "teal" },
                { line: 6, text: "Computed by your database, not predicted.", tone: "good" }
              ]
            }
          },
          verdict: "Claude never computes 1,284,530.75. Your database does, and Claude reports it."
        },
        analogy: "Like a manager and an analyst: the manager plans and asks precise questions; the analyst runs the actual numbers.",
        pitfall: "Trusting a number in the reply that did not come from a tool result.",
        sectionIdx: 1
      }
    ],
    tryIt: {
      kind: "classify", title: "Claude writes it, or a tool computes it?",
      prompt: "For each job, decide who should do it: Claude (language and planning) or a tool (exact computation).",
      buckets: [
        { id: "claude", label: "Claude writes it", tone: "violet" },
        { id: "tool", label: "A tool computes it", tone: "teal" }
      ],
      items: [
        { text: "Draft SQL for monthly revenue", bucket: "claude", why: "Writing code is language work. Running it is the tool's job." },
        { text: "Median of 1,200 pasted invoice amounts", bucket: "tool", why: "A statistic must be computed. In chat, every digit would be a guess." },
        { text: "Explain a LEFT JOIN to a new teammate", bucket: "claude", why: "Explaining ideas in plain words is what language models do best." },
        { text: "Count rows where region is EMEA", bucket: "tool", why: "Counting is exact work for SQL or pandas." },
        { text: "Percent change from 41,210 to 43,987", bucket: "tool", why: "Even simple-looking math belongs in code: (43,987 - 41,210) / 41,210 = 6.74%." },
        { text: "Plan which filters a revenue query needs", bucket: "claude", why: "Spotting edge cases, like refunds or test accounts, is what thinking is for." },
        { text: "Summarize three customer complaints", bucket: "claude", why: "Reading and condensing text is a language task." }
      ]
    },
    tips: {
      analyst: "In interviews, say it plainly: models predict tokens, so you never ask for mental math. Claude writes the SQL or Python; the engine computes.",
      builder: "An agent is a normal model in a loop: send tools, run each `tool_use`, return a `tool_result`, and stop when the reply ends with `end_turn`."
    },
    recap: [
      { icon: "split", text: "Claude reads tokens: small text chunks. Long numbers arrive in pieces." },
      { icon: "brain", text: "It predicts likely next tokens, so digits in chat are guesses." },
      { icon: "database", text: "Thinking plans the work; tools like SQL compute the exact answer." }
    ]
  };

  /* ------------------------------------------------------------ 1.2 */
  VISUAL_LESSONS["1.2"] = {
    goal: "Pay far less for Claude by caching the repeated start of your prompt and matching model size to each job.",
    hook: "Same 20,000-token schema, 1,000 questions in an hour on Sonnet 5.5. Timestamp at the top: $50. Timestamp at the bottom: about $2.",
    terms: [
      { term: "MTok", plain: "one million tokens; API prices are quoted per MTok" },
      { term: "prompt prefix", plain: "the opening part of a prompt, read first" },
      { term: "prompt caching", plain: "reusing an already processed prefix for a fraction of the price" },
      { term: "cache hit", plain: "the prefix matched byte for byte, so it was reused" },
      { term: "TTL", plain: "how long a cached prefix lives: 5 minutes by default" },
      { term: "model tier", plain: "size class: Haiku small and fast, Opus large and deep" }
    ],
    bigPicture: {
      kind: "compare", title: "Two levers on your Claude bill",
      left: {
        label: "Lever 1", tone: "teal", title: "Cache the repeated start",
        body: {
          kind: "layers",
          items: [
            { label: "Tools", sub: "same every call", tone: "teal" },
            { label: "Rules + schema", sub: "20,000 tokens", tone: "info", size: 1.6 },
            { label: "Examples", sub: "same every call", tone: "violet" },
            { label: "New question", sub: "changes", tone: "warn" }
          ],
          brackets: [
            { from: 0, to: 2, label: "cached: 0.05x", tone: "good" },
            { from: 3, to: 3, label: "full price", tone: "warn" }
          ]
        },
        note: "Changes the price, never the answer."
      },
      right: {
        label: "Lever 2", tone: "violet", title: "Match the model to the job",
        body: {
          kind: "bars", unit: "$", title: "Input price per 1M tokens",
          items: [
            { label: "Haiku 5.5", value: 0.1, tone: "teal", note: "bulk tagging" },
            { label: "Sonnet 5.5", value: 2, tone: "primary", note: "daily SQL" },
            { label: "Opus 5.5", value: 4, tone: "violet", note: "hard audits" }
          ]
        },
        note: "A 40x price range: use the smallest model that does the job well."
      },
      verdict: "Use both: cache what repeats, and send each job to the right-sized model."
    },
    concepts: [
      {
        title: "Pay once, reuse cheaply",
        headline: "Claude can keep the processed start of a prompt for 5 minutes. On Sonnet 5.5, reusing it costs 5% of the normal price.",
        visual: {
          kind: "bars", unit: "$", title: "Sonnet 5.5 input price per 1M tokens",
          items: [
            { label: "Normal input", value: 2, tone: "neutral" },
            { label: "Cache write (5-minute TTL)", value: 2.5, tone: "warn", note: "1.25x, paid when the prefix is first stored" },
            { label: "Cache write (1-hour TTL)", value: 4, tone: "warn", note: "2x, for slower traffic" },
            { label: "Cache read", value: 0.1, tone: "good", note: "0.05x, every reuse (and the timer resets)" }
          ],
          caption: "Haiku 5.5 and older models like Sonnet 4.6 read cache at 0.1x: still only a tenth of the price."
        },
        example: {
          kind: "table", title: "1,000 calls in an hour, 20,000-token prefix",
          columns: ["Setup", "Per call", "1,000 calls"],
          rows: [
            ["No caching", "$0.040", "$40.00"],
            ["Prefix changes", "$0.050", "$50.00"],
            ["Static first", "$0.002", "$2.05"]
          ],
          highlight: [
            { row: 1, tone: "bad" },
            { row: 2, tone: "good" }
          ],
          note: "Sonnet 5.5: 20,000 tokens × $2 per 1M = $0.04 a call. Writes cost 1.25x, reads 0.05x. Static first: 1 write, 999 reads."
        },
        analogy: "Like keeping your textbook open at chapter 4 instead of rereading chapters 1 to 4 before every question.",
        pitfall: "Turning caching on while the prefix changes every call: you pay the 1.25x write price every time.",
        sectionIdx: 0
      },
      {
        title: "Static first, dynamic last",
        headline: "The cache only matches from the very first token. One changing detail near the top, like a timestamp, turns every call into a miss.",
        visual: {
          kind: "scenarios", title: "Where does the timestamp go?",
          prompt: "Move the changing parts and watch what can be reused.",
          options: [
            {
              label: "Timestamp first", tone: "bad",
              visual: {
                kind: "layers",
                items: [
                  { label: "Timestamp", sub: "09:42:17, changes", tone: "warn" },
                  { label: "User question", sub: "changes", tone: "warn" },
                  { label: "Rules + schema", sub: "20,000 tokens, never changes", tone: "info", size: 2.5 }
                ],
                brackets: [{ from: 0, to: 2, label: "miss: 1.25x write", tone: "bad" }]
              },
              verdict: "Token 1 changes every call, so all 20,000 schema tokens are rewritten to the cache at 1.25x: $50 instead of about $2."
            },
            {
              label: "Static first", tone: "good",
              visual: {
                kind: "layers",
                items: [
                  { label: "Tool definitions", sub: "never changes", tone: "teal" },
                  { label: "Rules + schema", sub: "20,000 tokens, never changes", tone: "info", size: 2.5 },
                  { label: "Timestamp + question", sub: "changes", tone: "warn" }
                ],
                brackets: [
                  { from: 0, to: 1, label: "cached: 0.05x", tone: "good" },
                  { from: 2, to: 2, label: "full price", tone: "warn" }
                ]
              },
              verdict: "Everything stable comes first and is read from cache. Only the short changing tail pays full price."
            }
          ]
        },
        example: {
          kind: "code", lang: "python", title: "A cache-friendly request",
          code: "system = [{\n    \"type\": \"text\",\n    \"text\": RULES + SCHEMA,\n    \"cache_control\":\n        {\"type\": \"ephemeral\"},\n}]\nmsg = f\"{now}\\n{question}\"\nr = client.messages.create(\n    model=\"claude-sonnet-5-5\",\n    max_tokens=16000,\n    system=system,\n    messages=[\n      {\"role\": \"user\",\n       \"content\": msg}],\n)\nprint(r.usage\n  .cache_read_input_tokens)",
          notes: [
            { line: 3, text: "Stable text first: the same bytes on every call.", tone: "info" },
            { line: 4, text: "Cache breakpoint: everything up to here is reused.", tone: "good" },
            { line: 7, text: "Changing parts (time, question) go last, in the user message.", tone: "warn" },
            { line: 17, text: "Above 0 means the cache was hit.", tone: "good" }
          ]
        },
        analogy: "Like a form letter: print the fixed letterhead once, and only handwrite the date and name at the bottom.",
        pitfall: "Putting `datetime.now()`, a request ID or the user's name at the top of the system prompt."
      },
      {
        title: "Right model for each job",
        headline: "Send bulk, simple work to a small fast model, everyday analysis to a mid-size one, and only the hardest problems to the largest.",
        visual: {
          kind: "cards", title: "Three tiers, three kinds of work",
          items: [
            { icon: "bolt", title: "Haiku", tag: "fast, cheapest", tone: "teal", meters: [{ label: "Speed", value: 5 }, { label: "Low cost", value: 5 }, { label: "Depth", value: 2 }], points: ["Tag 50,000 support tickets", "Route requests by intent", "Short chunk summaries"] },
            { icon: "scale", title: "Sonnet", tag: "everyday default", tone: "primary", meters: [{ label: "Speed", value: 4 }, { label: "Low cost", value: 3 }, { label: "Depth", value: 4 }], points: ["Daily SQL and pandas", "Multi-step coding loops"] },
            { icon: "brain", title: "Opus", tag: "deepest", tone: "violet", meters: [{ label: "Speed", value: 2 }, { label: "Low cost", value: 2 }, { label: "Depth", value: 5 }], points: ["Messy root-cause questions", "Thorny multi-table audits"] }
          ],
          caption: "Whatever the tier, arithmetic and aggregations still go to a SQL or Python tool."
        },
        example: {
          kind: "sim", title: "Tag support tickets: what does each tier cost?",
          inputs: [
            { key: "tickets", label: "Tickets to tag", min: 1000, max: 100000, step: 1000, value: 50000 },
            { key: "tin", label: "Input per ticket", min: 100, max: 2000, step: 100, value: 400, unit: "tokens" }
          ],
          outputs: [
            { key: "haiku", label: "Haiku 5.5 total", expr: "tickets * (tin * 0.10 + 20 * 0.50) / 1000000", prefix: "$", decimals: 2, tone: "teal" },
            { key: "opus", label: "Opus 5.5 total", expr: "tickets * (tin * 4 + 20 * 20) / 1000000", prefix: "$", decimals: 2, tone: "violet" },
            { label: "Opus vs Haiku cost", expr: "opus / haiku", unit: "×", decimals: 0, tone: "warn" }
          ],
          bars: [
            { label: "Haiku 5.5", expr: "haiku", tone: "teal", prefix: "$", decimals: 2 },
            { label: "Sonnet 5.5", expr: "tickets * (tin * 2 + 20 * 10) / 1000000", tone: "primary", prefix: "$", decimals: 2 },
            { label: "Opus 5.5", expr: "opus", tone: "violet", prefix: "$", decimals: 2 }
          ],
          explain: "List prices per 1M tokens (in / out): Haiku 5.5 $0.10 / $0.50, Sonnet 5.5 $2 / $10, Opus 5.5 $4 / $20. Assumes 20 output tokens per ticket."
        },
        analogy: "Like staffing a team: an intern sorts the mail, an analyst builds reports, and the senior expert sees only the hard cases.",
        pitfall: "Sending every task to the biggest model 'to be safe' and paying many times more for simple tagging.",
        sectionIdx: 1
      },
      {
        title: "Four Ds of AI fluency",
        headline: "Anthropic's AI Fluency framework asks four questions: what to hand off, how to describe it, how to judge it, how to stay responsible.",
        visual: {
          kind: "flow", layout: "row", title: "The 4D framework",
          nodes: [
            { id: "del", label: "Delegation", sub: "who owns the task?", icon: "users", tone: "teal" },
            { id: "desc", label: "Description", sub: "say exactly what you need", icon: "pencil", tone: "info" },
            { id: "disc", label: "Discernment", sub: "judge the output", icon: "eye", tone: "violet" },
            { id: "dil", label: "Diligence", sub: "own the result", icon: "shield", tone: "primary" }
          ],
          steps: [
            { focus: ["del", "desc", "disc", "dil"], say: "Four habits for working with AI well, from Anthropic's AI Fluency course." },
            { focus: ["del"], say: "Delegation: decide who owns each task: a script, AI with human review, or a human alone." },
            { focus: ["desc"], say: "Description: give clear context: the goal, the data, the rules and the output format." },
            { focus: ["disc"], say: "Discernment: check the output critically. Does the number reconcile? Is each claim supported?" },
            { focus: ["dil"], say: "Diligence: protect private data, say where AI helped, and verify before you share." }
          ]
        },
        example: {
          kind: "table", title: "One real case for each D",
          columns: ["Habit", "Instead of", "Do this"],
          rows: [
            ["Delegation", "Ask chat to sum Q3", "A SQL script sums Q3"],
            ["Description", "\"Analyze churn\"", "Monthly churn % by plan, Jan-Jun"],
            ["Discernment", "Paste \"EMEA = $1.28M\" as is", "Check it matches the SQL total"],
            ["Diligence", "Paste customer emails in", "Strip emails; note \"drafted with Claude\""]
          ],
          highlight: [
            { row: 0, col: 1, tone: "bad" }, { row: 0, col: 2, tone: "good" },
            { row: 1, col: 1, tone: "bad" }, { row: 1, col: 2, tone: "good" },
            { row: 2, col: 1, tone: "bad" }, { row: 2, col: 2, tone: "good" },
            { row: 3, col: 1, tone: "bad" }, { row: 3, col: 2, tone: "good" }
          ],
          note: "Description, in full: monthly churn % by plan, January to June, test accounts excluded, as a table."
        },
        analogy: "Like a pilot's checklist: four quick questions that catch most mistakes before take-off.",
        pitfall: "Skipping Discernment: copying an AI answer into a report without checking a single number."
      }
    ],
    tryIt: {
      kind: "sim", title: "Is your cache actually hitting?",
      inputs: [
        { key: "calls", label: "Calls in one hour", min: 100, max: 5000, step: 100, value: 1000 },
        { key: "prefix", label: "Prefix size", min: 1000, max: 50000, step: 1000, value: 20000, unit: "tokens" },
        { key: "hit", label: "Cache hit rate", min: 0, max: 100, step: 5, value: 95, unit: "%" }
      ],
      outputs: [
        { key: "plain", label: "No caching", expr: "calls * prefix / 1000000 * 2", prefix: "$", decimals: 2, tone: "neutral" },
        { key: "cached", label: "With cache_control", expr: "prefix / 1000000 * 2 * (1.25 + (calls - 1) * (hit / 100 * 0.05 + (1 - hit / 100) * 1.25))", prefix: "$", decimals: 2, tone: "teal", badIf: "> plain", goodIf: "< plain" },
        { label: "You save", expr: "plain > 0 ? (1 - cached / plain) * 100 : 0", unit: "%", decimals: 0, goodIf: ">= 50", badIf: "< 0" }
      ],
      bars: [
        { label: "No caching", expr: "plain", tone: "neutral", prefix: "$", decimals: 2 },
        { label: "With cache_control", expr: "cached", tone: "teal", badIf: "> plain", prefix: "$", decimals: 2 }
      ],
      presets: [
        { label: "Timestamp at the top", values: { hit: 0 } },
        { label: "Gaps over 5 minutes", values: { hit: 60 } },
        { label: "Static first, busy hour", values: { hit: 100 } }
      ],
      explain: "Sonnet 5.5, $2 per 1M input tokens. The first call always writes the cache at 1.25x; after that, hits read at 0.05x and misses rewrite at 1.25x."
    },
    tips: {
      analyst: "Classifying 100,000 survey rows? Batch them through Haiku with a cached rubric, then check a 200-row sample with a bigger model and a human.",
      builder: "Keep the prefix byte-identical: no timestamps, request IDs or user names at the top. Confirm hits with `usage.cache_read_input_tokens`."
    },
    recap: [
      { icon: "cache", text: "Caching reuses an identical prompt start at 5-10% of the normal price." },
      { icon: "layers", text: "Put stable text first and changing text last, or nothing is reused." },
      { icon: "scale", text: "Match the model to the job; arithmetic still goes to tools." }
    ]
  };

  /* ------------------------------------------------------------ 1.3 (lab) */
  VISUAL_LESSONS["1.3"] = {
    goal: "Run three experiments: see CSV pastes inflate tokens, caching shrink a 1,000-query bill, and a SQL tool replace guessed numbers.",
    terms: [
      { term: "token density", plain: "how many tokens a piece of text turns into" },
      { term: "grounding", plain: "basing an answer on real tool output instead of guesses" }
    ],
    bigPicture: {
      kind: "cards", title: "What you will do in the workbench",
      items: [
        { icon: "split", title: "1. Token density", tag: "two presets", tone: "violet", points: ["Compare a sentence with raw CSV rows", "Watch the chunk count per word"] },
        { icon: "cache", title: "2. Cache and tier", tag: "1,000 queries", tone: "teal", points: ["Turn on static-first prefix caching", "Switch between Haiku, Sonnet and Opus"] },
        { icon: "database", title: "3. Ground it", tag: "finishes the lab", tone: "good", points: ["Turn on the SQL tool", "Press Run Simulation"] }
      ]
    },
    concepts: [
      {
        title: "Why raw CSV costs more",
        headline: "Numbers, IDs and commas break into many tiny tokens, so a pasted CSV row costs far more than a sentence of the same length.",
        visual: {
          kind: "bars", title: "Token chunks per 100 characters",
          items: [
            { label: "Plain English request", value: 17, tone: "info", note: "78 characters became 13 chunks" },
            { label: "Two raw CSV rows", value: 51, tone: "warn", note: "100 characters became 51 chunks" }
          ],
          caption: "Counted by the workbench's simple tokenizer, using its two presets. Real tokenizers differ in detail but show the same pattern."
        },
        example: {
          kind: "compare", title: "5,000 order rows: paste them, or describe them?",
          left: {
            label: "Avoid", tone: "bad", title: "Paste the rows",
            body: {
              kind: "code", lang: "text",
              code: "id,region,amount,refund\n9041,EMEA,149900,0\n9042,AMER,49950,49950\n9043,APAC,12000,0\n9044,EMEA,88000,0\n9045,AMER,23500,0\n... 4,994 more rows",
              notes: [{ line: 7, text: "About 10 tokens a row: roughly 50,000 tokens in all.", tone: "bad" }]
            },
            note: "Huge prompt, and any total is predicted, not computed."
          },
          right: {
            label: "Do this", tone: "good", title: "Send the schema, run SQL",
            body: {
              kind: "code", lang: "sql",
              code: "-- Claude gets the schema:\n-- orders(id, region,\n--   amount, refund)\n-- amounts are in cents\nSELECT region,\n  SUM(amount - refund)\n    / 100.0 AS net_usd\nFROM orders\nGROUP BY region;",
              notes: [{ line: 6, text: "The database sums all 5,000 rows exactly.", tone: "good" }]
            },
            note: "About 200 tokens, and exact totals from the database."
          },
          verdict: "Describe the data to Claude; let the database read it."
        },
        sectionIdx: 0
      },
      {
        title: "The cost-accuracy triad",
        headline: "Three habits together make AI analytics cheap and correct: send the schema not the rows, cache the static prefix, compute with tools.",
        visual: {
          kind: "svg", title: "A stool needs all three legs", svg: SVG_STOOL, svgNarrow: SVG_STOOL_NARROW,
          alt: "A three-legged stool. The seat says cheap plus correct. The legs are schema not rows, a static-first cache, and a SQL or Python tool. Pull out any leg and it falls: no schema means a 50,000-token CSV paste, no cache means full price on every call, no tool means every digit is a guess."
        },
        example: {
          kind: "table", title: "The three legs, in numbers",
          columns: ["Leg", "Without it", "With it"],
          rows: [
            ["Schema", "50k tokens", "200 tokens"],
            ["Cache", "$40.00", "about $2"],
            ["Tool", "guessed", "exact"]
          ],
          highlight: [
            { row: 0, col: 1, tone: "bad" }, { row: 0, col: 2, tone: "good" },
            { row: 1, col: 1, tone: "bad" }, { row: 1, col: 2, tone: "good" },
            { row: 2, col: 1, tone: "bad" }, { row: 2, col: 2, tone: "good" }
          ],
          note: "Cache row: lesson 1.2's 1,000 questions over a 20,000-token schema on Sonnet 5.5. Pick Sonnet 5.5 in the workbench: $2.05, 95% saved."
        },
        analogy: "Like a three-legged stool: it stands only when all three legs are there.",
        pitfall: "Fixing one leg, like caching, while still pasting raw rows or trusting chat math."
      }
    ],
    tips: {
      analyst: "Sending schema headers plus a SQL tool uses a tiny fraction of the tokens that pasting raw CSV extracts does, and the numbers are exact.",
      builder: "Tool definitions sit at the very front of the cached prefix. Adding, removing or reordering tools mid-session resets the cache."
    },
    recap: [
      { icon: "split", text: "CSV text breaks into about three times as many tokens per character." },
      { icon: "cache", text: "Static-first caching cuts a repeated prefix's cost by 90-95%." },
      { icon: "database", text: "Tools turn guessed numbers into exact, checkable ones." }
    ]
  };
})();
