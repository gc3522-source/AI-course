/* Visual Kit (v1): renderers for every Visual kind in docs/VISUAL_CONTRACT.md.
 *
 * Public API (global functions, bundled into index.html by build.mjs):
 *   renderVisual(v, key, opts?)  -> HTML string for one Visual. `key` must be unique on the page
 *                                    (e.g. "4.1/c0/visual"); interactive state is stored under it.
 *   vkMount(root)                -> call after inserting kit HTML (draws flow connectors, observes resize).
 *   vkRenderTerms(terms, key) · vkRenderRecap(items, key) · vkRenderVideo(lessonId) · vkFold(opts)
 *   vkRenderGallery()            -> the hidden #view=kit page.
 *   vkParseExpr / vkEval         -> the safe sim expression parser (also used by tools/validate-visuals.mjs).
 *
 * State: VK_STATE[key] keeps flow steps, sim values, classify answers and scenario tabs; VK_OPEN keeps
 * <details> folds. The app re-renders whole pages with innerHTML, so renderers always draw from this state.
 * Events: one delegated listener set on document (click / input / keydown). Kit interactions patch the DOM
 * locally and never force an app re-render. No eval, no Function, no inline handlers.
 */

const VK_KINDS = ["flow", "compare", "table", "transform", "cards", "layers", "bars", "code", "io", "sim", "scenarios", "classify", "text", "svg"];
const VK_TONES = ["primary", "good", "bad", "warn", "info", "violet", "teal", "pink", "neutral"];
const VK_INTERACTIVE_KINDS = ["flow", "sim", "scenarios", "classify"];
const VK_CODE_LANGS = ["sql", "python", "json", "bash", "yaml", "markdown", "text"];

const VK_STATE = {};
const VK_SPECS = {};
const VK_OPTS = {};
const VK_OPEN = {};
const VK_TIMERS = {};

/* ---------------------------------------------------------------- helpers */

function vkEsc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
/* Short inline code without spaces (IDs like `ERR-884`) never breaks across lines. */
function vkCodeChip(_, c) {
  // IDs (ERR-884) and short commands with a space (`claude -p`, `exit 2`) never split across lines
  if ((!/\s/.test(c) && c.length <= 32) || c.length <= 16) return `<code class="nw">${c}</code>`;
  // long paths and URLs get break points after "/" so they wrap inside narrow cards
  return `<code>${/\s/.test(c) ? c : c.replace(/\//g, "/<wbr>")}</code>`;
}
function vkInline(s) {
  return vkEsc(s).replace(/`([^`]+)`/g, vkCodeChip);
}
function vkAttr(s) {
  return vkEsc(s).replace(/'/g, "&#39;").replace(/`/g, "").replace(/\n/g, " ");
}
function vkId(key) {
  return "vk-" + String(key || "x").replace(/[^A-Za-z0-9_-]/g, "-");
}
function vkTone(t, fallback = "primary") {
  return VK_TONES.includes(t) ? t : fallback;
}
function vkNum(x, fallback = 0) {
  const n = Number(x);
  return Number.isFinite(n) ? n : fallback;
}
function vkClamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}
function vkWords(s) {
  return String(s || "").trim().split(/\s+/).filter(Boolean).length;
}
function vkIcon(name, extraCls = "") {
  if (typeof ICONS === "undefined" || !name || !ICONS[name]) return "";
  return ICONS[name]
    .replace(/\sstyle="[^"]*"/, "")
    .replace('class="svg-icon"', `class="svg-icon vk-i${extraCls ? " " + extraCls : ""}"`);
}
function vkState(key, init) {
  if (!VK_STATE[key]) VK_STATE[key] = typeof init === "function" ? init() : init;
  return VK_STATE[key];
}
function vkFind(key) {
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return null;
  const all = document.querySelectorAll("[data-vk-key]");
  for (const el of all) if (el.getAttribute("data-vk-key") === key) return el;
  return null;
}
/* One persistent, visually hidden live region for the whole page. Feedback that sits inside markup the app
   re-renders (classify answers, quiz answers) is announced through it, because a live region inserted
   already filled is usually not read out. */
function vkAnnounce(text) {
  if (typeof document === "undefined" || !document.body || typeof document.createElement !== "function") return;
  let el = document.getElementById("vk-announcer");
  if (!el) {
    el = document.createElement("p");
    el.id = "vk-announcer";
    el.className = "vk-sr";
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-atomic", "true");
    document.body.appendChild(el);
  }
  const msg = String(text || "").replace(/`/g, "").replace(/\s+/g, " ").trim();
  el.textContent = "";
  clearTimeout(VK_TIMERS.announce);
  VK_TIMERS.announce = setTimeout(() => { el.textContent = msg; }, 60);
}
function vkReducedMotion() {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (_) { return false; }
}

/* ------------------------------------------------- safe expression parser */
/* Grammar (contract "sim"): numbers, identifiers, + - * / ^ ( ), comparisons < <= > >= == != (yield 1/0),
   cond ? a : b, and functions min max abs round floor ceil sqrt pow log exp. No eval / Function. */

const VK_FUNCS = {
  min: (...a) => Math.min(...a),
  max: (...a) => Math.max(...a),
  abs: x => Math.abs(x),
  round: (x, d) => {
    if (d === undefined) return Math.round(x);
    const f = Math.pow(10, Math.round(d));
    return Math.round(x * f) / f;
  },
  floor: x => Math.floor(x),
  ceil: x => Math.ceil(x),
  sqrt: x => Math.sqrt(x),
  pow: (a, b) => Math.pow(a, b),
  log: x => Math.log(x),
  exp: x => Math.exp(x)
};
const VK_FUNC_ARITY = { min: [1, 20], max: [1, 20], abs: [1, 1], round: [1, 2], floor: [1, 1], ceil: [1, 1], sqrt: [1, 1], pow: [2, 2], log: [1, 1], exp: [1, 1] };
const VK_CMP_OPS = ["<", "<=", ">", ">=", "==", "!="];

function vkTokenize(src) {
  const s = String(src ?? "");
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === " " || c === "\t" || c === "\n" || c === "\r") { i++; continue; }
    if ((c >= "0" && c <= "9") || c === ".") {
      const m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i));
      if (!m) throw new Error(`bad number at position ${i}`);
      out.push({ t: "num", v: parseFloat(m[0]), p: i });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
      out.push({ t: "id", v: m[0], p: i });
      i += m[0].length;
      continue;
    }
    const two = s.slice(i, i + 2);
    if (two === "<=" || two === ">=" || two === "==" || two === "!=") {
      out.push({ t: "op", v: two, p: i });
      i += 2;
      continue;
    }
    if ("+-*/^()<>?:,".includes(c)) {
      out.push({ t: "op", v: c, p: i });
      i++;
      continue;
    }
    throw new Error(`unexpected character "${c}" at position ${i}`);
  }
  return out;
}

function vkParseExpr(src) {
  const toks = vkTokenize(src);
  let k = 0;
  const isOp = v => !!toks[k] && toks[k].t === "op" && toks[k].v === v;
  const expect = v => {
    if (!isOp(v)) throw new Error(`expected "${v}"${toks[k] ? ` at position ${toks[k].p}` : " before the end"}`);
    k++;
  };
  function ternary() {
    const c = comparison();
    if (isOp("?")) {
      k++;
      const a = ternary();
      expect(":");
      const b = ternary();
      return { n: "tern", c, a, b };
    }
    return c;
  }
  function comparison() {
    let a = additive();
    while (toks[k] && toks[k].t === "op" && VK_CMP_OPS.includes(toks[k].v)) {
      const op = toks[k++].v;
      a = { n: "bin", op, a, b: additive() };
    }
    return a;
  }
  function additive() {
    let a = multiplicative();
    while (isOp("+") || isOp("-")) {
      const op = toks[k++].v;
      a = { n: "bin", op, a, b: multiplicative() };
    }
    return a;
  }
  function multiplicative() {
    let a = unary();
    while (isOp("*") || isOp("/")) {
      const op = toks[k++].v;
      a = { n: "bin", op, a, b: unary() };
    }
    return a;
  }
  function unary() {
    if (isOp("-")) { k++; return { n: "neg", a: unary() }; }
    if (isOp("+")) { k++; return unary(); }
    return power();
  }
  function power() {
    const base = primary();
    if (isOp("^")) { k++; return { n: "bin", op: "^", a: base, b: unary() }; }
    return base;
  }
  function primary() {
    const t = toks[k];
    if (!t) throw new Error("unexpected end of expression");
    if (t.t === "num") { k++; return { n: "num", v: t.v }; }
    if (t.t === "id") {
      k++;
      if (isOp("(")) {
        if (!Object.prototype.hasOwnProperty.call(VK_FUNCS, t.v)) throw new Error(`unknown function "${t.v}"`);
        k++;
        const args = [];
        if (!isOp(")")) {
          args.push(ternary());
          while (isOp(",")) { k++; args.push(ternary()); }
        }
        expect(")");
        const [lo, hi] = VK_FUNC_ARITY[t.v];
        if (args.length < lo || args.length > hi) throw new Error(`${t.v}() takes ${lo === hi ? lo : `${lo}-${hi}`} argument(s), got ${args.length}`);
        return { n: "call", f: t.v, args };
      }
      if (Object.prototype.hasOwnProperty.call(VK_FUNCS, t.v)) throw new Error(`"${t.v}" is a function: write ${t.v}(...)`);
      return { n: "var", name: t.v };
    }
    if (isOp("(")) {
      k++;
      const e = ternary();
      expect(")");
      return e;
    }
    throw new Error(`unexpected "${t.v}" at position ${t.p}`);
  }
  if (!toks.length) throw new Error("empty expression");
  const ast = ternary();
  if (k < toks.length) throw new Error(`unexpected "${toks[k].v}" at position ${toks[k].p}`);
  return ast;
}

function vkEvalAst(n, env) {
  switch (n.n) {
    case "num": return n.v;
    case "var":
      if (!env || !Object.prototype.hasOwnProperty.call(env, n.name)) throw new Error(`unknown name "${n.name}"`);
      return Number(env[n.name]);
    case "neg": return -vkEvalAst(n.a, env);
    case "call": return VK_FUNCS[n.f](...n.args.map(a => vkEvalAst(a, env)));
    case "tern": {
      const c = vkEvalAst(n.c, env);
      return (c && !Number.isNaN(c)) ? vkEvalAst(n.a, env) : vkEvalAst(n.b, env);
    }
    case "bin": {
      const a = vkEvalAst(n.a, env);
      const b = vkEvalAst(n.b, env);
      switch (n.op) {
        case "+": return a + b;
        case "-": return a - b;
        case "*": return a * b;
        case "/": return a / b;
        case "^": return Math.pow(a, b);
        case "<": return a < b ? 1 : 0;
        case "<=": return a <= b + 1e-9 ? 1 : 0;
        case ">": return a > b ? 1 : 0;
        case ">=": return a >= b - 1e-9 ? 1 : 0;
        case "==": return Math.abs(a - b) < 1e-9 ? 1 : 0;
        case "!=": return Math.abs(a - b) >= 1e-9 ? 1 : 0;
      }
    }
  }
  throw new Error("bad expression");
}

function vkExprNames(ast, set = new Set()) {
  if (!ast) return set;
  if (ast.n === "var") set.add(ast.name);
  ["a", "b", "c"].forEach(p => { if (ast[p]) vkExprNames(ast[p], set); });
  if (ast.args) ast.args.forEach(x => vkExprNames(x, set));
  return set;
}

const VK_AST_CACHE = new Map();
function vkCompile(src) {
  const s = String(src ?? "");
  if (!VK_AST_CACHE.has(s)) VK_AST_CACHE.set(s, vkParseExpr(s));
  return VK_AST_CACHE.get(s);
}
function vkEval(src, env) {
  return vkEvalAst(vkCompile(src), env);
}
/* goodIf / badIf are comparison suffixes such as "< 5" or ">= budget" applied to the output value. */
function vkCondAst(cond) {
  return vkCompile("__v " + String(cond ?? ""));
}

/* ------------------------------------------------------------ formatting */

function vkFmtNum(v, decimals) {
  if (typeof v !== "number" || !Number.isFinite(v)) return "n/a";
  const auto = decimals === undefined || decimals === null;
  const a = Math.abs(v);
  const d = auto ? (a >= 100 ? 0 : a >= 10 ? 1 : 2) : vkClamp(Math.round(decimals), 0, 6);
  return v.toLocaleString("en-US", { minimumFractionDigits: auto ? 0 : d, maximumFractionDigits: d });
}
function vkFmtVal(v, o = {}) {
  const s = vkFmtNum(v, o.decimals);
  if (s === "n/a") return s;
  const unit = o.unit ? String(o.unit) : "";
  const sep = /^[A-Za-z]/.test(unit) ? " " : "";
  /* A positive value that rounds to zero reads as "exactly zero": show "< 0.001" instead. */
  const fixed = o.decimals !== undefined && o.decimals !== null;
  if (fixed && v > 0 && Number(s.replace(/,/g, "")) === 0) {
    const d = vkClamp(Math.round(o.decimals), 0, 6);
    return `< ${o.prefix ? String(o.prefix) : ""}${(Math.pow(10, -d)).toFixed(d)}${unit ? sep + unit : ""}`;
  }
  return `${o.prefix ? String(o.prefix) : ""}${s}${unit ? sep + unit : ""}`;
}
function vkMoneyUnit(unit) {
  return ["$", "€", "£", "¥"].includes(String(unit || "").trim());
}

/* -------------------------------------------------------------- code view */

function vkEscCode(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function vkHighlightLite(code, lang) {
  const src = String(code ?? "");
  const re = lang === "yaml"
    ? /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'[^'\n]*')|(^[ \t-]*[A-Za-z0-9_.-]+(?=[ \t]*:))|\b(\d+(?:\.\d+)?|true|false|null)\b/gm
    : /((?:^|(?<=\s))#[^\n]*)|("(?:\\.|[^"\\])*"|'[^'\n]*')|((?:^|(?<=[|&;]\s?))[ \t]*[a-z][\w.-]*)|((?<=\s)--?[A-Za-z][\w-]*)/gm;
  const cls = ["", "tok-com", "tok-str", "tok-kw", "tok-num"];
  let out = "";
  let last = 0;
  let m;
  while ((m = re.exec(src)) !== null) {
    if (!m[0]) { re.lastIndex++; continue; }
    out += vkEscCode(src.slice(last, m.index));
    const g = [1, 2, 3, 4].find(i => m[i] !== undefined);
    out += `<span class="${cls[g]}">${vkEscCode(m[0])}</span>`;
    last = re.lastIndex;
  }
  return out + vkEscCode(src.slice(last));
}
function vkSplitHighlighted(html) {
  const lines = String(html).split("\n");
  const out = [];
  let open = null;
  for (const ln of lines) {
    let s = (open ? `<span class="${open}">` : "") + ln;
    const re = /<span class="([^"]+)">|<\/span>/g;
    let m;
    let cur = open;
    while ((m = re.exec(ln)) !== null) cur = m[1] ? m[1] : null;
    if (cur) s += "</span>";
    open = cur;
    out.push(s);
  }
  return out;
}
function vkHighlightLines(code, lang) {
  const L = String(lang || "text").toLowerCase();
  let html;
  if ((L === "sql" || L === "python" || L === "json") && typeof highlightSyntax === "function") html = highlightSyntax(code);
  else if (L === "bash" || L === "yaml") html = vkHighlightLite(code, L);
  else html = vkEscCode(code);
  return vkSplitHighlighted(html);
}

/* ============================================================ renderers */

function renderVisual(v, key, opts = {}) {
  if (!v || typeof v !== "object") return "";
  const kind = v.kind;
  const r = VK_RENDERERS[kind];
  if (!r) return `<div class="vk vk-unknown" role="note">Visual kind "${vkEsc(kind)}" is not supported.</div>`;
  VK_SPECS[key] = v;
  VK_OPTS[key] = opts;
  let inner;
  try {
    inner = r(v, key, opts);
  } catch (err) {
    if (typeof console !== "undefined") console.warn("[visual kit] could not render", key, err);
    inner = `<p class="vk-fallback">${vkInline(v.alt || v.caption || "This picture could not be drawn.")}</p>`;
  }
  const title = !opts.hideTitle && v.title ? `<figcaption class="vk-title">${vkInline(v.title)}</figcaption>` : "";
  const cap = v.caption && !opts.hideCaption ? `<p class="vk-caption">${vkInline(v.caption)}</p>` : "";
  const extra = opts.cls ? " " + opts.cls : "";
  return `<figure class="vk vk-k-${kind}${extra}" data-vk-key="${vkAttr(key)}" data-vk-kind="${kind}">${title}${inner}${cap}</figure>`;
}

/* ---------------------------------------------------------------- flow */

function vkFlowModel(v) {
  const nodes = (Array.isArray(v.nodes) ? v.nodes : []).filter(n => n && n.id !== undefined && n.id !== null);
  const ids = nodes.map(n => String(n.id));
  const layout = ["row", "loop", "stack"].includes(v.layout) ? v.layout : "row";
  let edges;
  if (Array.isArray(v.edges) && v.edges.length) {
    edges = v.edges.filter(e => e && ids.includes(String(e.from)) && ids.includes(String(e.to)))
      .map(e => ({ from: String(e.from), to: String(e.to), label: e.label }));
  } else {
    edges = [];
    for (let i = 0; i < ids.length - 1; i++) edges.push({ from: ids[i], to: ids[i + 1] });
    if (layout === "loop" && ids.length > 2) edges.push({ from: ids[ids.length - 1], to: ids[0] });
  }
  const steps = (Array.isArray(v.steps) && v.steps.length ? v.steps : [{ focus: ids, say: "" }]).filter(Boolean);
  return { nodes, ids, layout, edges, steps };
}

function vkFlowFocus(m, i) {
  const s = m.steps[i] || {};
  const f = new Set((Array.isArray(s.focus) ? s.focus : []).map(String).filter(id => m.ids.includes(id)));
  const partial = f.size > 0 && f.size < m.ids.length;
  return { f, partial };
}

function vkFlowNarr(m, i) {
  const s = m.steps[i] || {};
  const n = m.steps.length;
  return `<span class="vk-step-badge">${n > 1 ? `Step ${i + 1} of ${n}` : "Overview"}</span>
    <p class="vk-say">${vkInline(s.say || "")}</p>${s.detail ? `<p class="vk-detail">${vkInline(s.detail)}</p>` : ""}`;
}

function vkRenderFlow(v, key) {
  const m = vkFlowModel(v);
  const st = vkState(key, { step: 0, playing: false });
  st.step = vkClamp(Math.round(vkNum(st.step)), 0, m.steps.length - 1);
  const n = m.nodes.length;
  const pos = {};
  m.ids.forEach((id, i) => { pos[id] = i; });
  const hasBack = m.edges.some(e => pos[e.to] !== pos[e.from] + 1) && !(m.layout === "loop");
  const hasLabels = m.edges.some(e => e.label);
  const { f, partial } = vkFlowFocus(m, st.step);
  const cols = m.layout === "row" ? (n <= 5 ? n : Math.ceil(n / 2)) : 1;
  const ar = n <= 4 ? 1.75 : n <= 6 ? 1.6 : 1.45;
  const nw = n <= 4 ? 23 : n <= 6 ? 21 : 18;
  const nodesHtml = m.nodes.map((nd, i) => {
    const id = String(nd.id);
    let style = "";
    if (m.layout === "loop") {
      const th = (2 * Math.PI * i) / Math.max(1, n);
      style = ` style="--x:${(50 + 37 * Math.sin(th)).toFixed(2)}%;--y:${(50 - 35 * Math.cos(th)).toFixed(2)}%"`;
    }
    const on = partial && f.has(id);
    const dim = partial && !f.has(id);
    return `<li class="vk-node-wrap"${style}><button type="button" class="vk-node vk-tone-${vkTone(nd.tone)}${on ? " is-on" : ""}${dim ? " is-dim" : ""}" data-node="${vkAttr(id)}" data-vk-act="flow-node" data-focus-key="${vkAttr(`vk:${key}:n:${id}`)}"${on ? ' aria-current="step"' : ""}>
      ${nd.icon && vkIcon(nd.icon) ? `<span class="vk-node-ico">${vkIcon(nd.icon)}</span>` : ""}
      <span class="vk-node-text"><span class="vk-node-label">${vkInline(nd.label)}</span>${nd.sub ? `<span class="vk-node-sub">${vkInline(nd.sub)}</span>` : ""}</span>
    </button></li>`;
  }).join("");
  const total = m.steps.length;
  const last = st.step >= total - 1;
  const ctrl = total > 1 ? `
    <div class="vk-flow-ctrl">
      <button type="button" class="vk-btn vk-btn-ghost" data-vk-act="flow-prev" data-focus-key="${vkAttr(`vk:${key}:prev`)}" aria-label="Previous step"${st.step === 0 ? " disabled" : ""}>${vkIcon("chevronLeft")}<span class="vk-btn-txt">Back</span></button>
      <button type="button" class="vk-btn vk-btn-ghost vk-play" data-vk-act="flow-play" data-focus-key="${vkAttr(`vk:${key}:play`)}" aria-label="${st.playing ? "Pause" : "Play all steps"}">${st.playing ? vkIcon("pause") : vkIcon("play")}<span class="vk-btn-txt">${st.playing ? "Pause" : "Play"}</span></button>
      <div class="vk-dots" role="group" aria-label="Jump to step">
        ${m.steps.map((_, i) => `<button type="button" class="vk-dot${i === st.step ? " is-cur" : ""}" data-vk-act="flow-dot" data-i="${i}" data-focus-key="${vkAttr(`vk:${key}:d${i}`)}" aria-label="Step ${i + 1}"${i === st.step ? ' aria-current="step"' : ""}></button>`).join("")}
      </div>
      <button type="button" class="vk-btn vk-btn-primary vk-next" data-vk-act="flow-next" data-focus-key="${vkAttr(`vk:${key}:next`)}" aria-label="${last ? "Start over" : "Next step"}"><span class="vk-btn-txt">${last ? "Start over" : "Next"}</span>${last ? vkIcon("undo") : vkIcon("chevronRight")}</button>
    </div>` : "";
  const cls = [`vk-flow--${m.layout}`, hasBack ? "has-back" : "", hasLabels ? "has-labels" : "", m.layout === "row" && cols >= 5 ? "is-dense" : ""].filter(Boolean).join(" ");
  return `
    <div class="vk-flow-body ${cls}" style="--cols:${cols};--ar:${ar};--nw:${nw}%">
      <div class="vk-flow-stage">
        <svg class="vk-flow-svg" aria-hidden="true" focusable="false"></svg>
        ${m.layout === "loop" ? `<span class="vk-flow-hub" aria-hidden="true">${vkIcon("loop")}</span>` : ""}
        <ol class="vk-flow-nodes" aria-label="Diagram parts">${nodesHtml}</ol>
        <div class="vk-flow-elabels" aria-hidden="true"></div>
      </div>
      <div class="vk-flow-narr" aria-live="polite">${vkFlowNarr(m, st.step)}</div>
      ${ctrl}
    </div>`;
}

function vkFlowApply(fig, key, edgesOnly) {
  const v = VK_SPECS[key];
  if (!fig || !v) return;
  const m = vkFlowModel(v);
  const st = vkState(key, { step: 0, playing: false });
  st.step = vkClamp(Math.round(vkNum(st.step)), 0, m.steps.length - 1);
  const { f, partial } = vkFlowFocus(m, st.step);
  const mark = (el, on, dim) => { el.classList.toggle("is-on", on); el.classList.toggle("is-dim", dim); };
  fig.querySelectorAll(".vk-edge, .vk-elabel").forEach(el => {
    const on = partial && f.has(el.getAttribute("data-from")) && f.has(el.getAttribute("data-to"));
    mark(el, on, partial && !on);
  });
  if (edgesOnly) return;
  fig.querySelectorAll(".vk-node[data-node]").forEach(el => {
    const id = el.getAttribute("data-node");
    mark(el, partial && f.has(id), partial && !f.has(id));
    if (partial && f.has(id)) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  });
  const narr = fig.querySelector(".vk-flow-narr");
  if (narr) {
    narr.innerHTML = vkFlowNarr(m, st.step);
    if (!vkReducedMotion()) {
      narr.classList.remove("vk-anim-in");
      void narr.offsetWidth;
      narr.classList.add("vk-anim-in");
    }
  }
  fig.querySelectorAll(".vk-dot").forEach(d => {
    const cur = +d.getAttribute("data-i") === st.step;
    d.classList.toggle("is-cur", cur);
    if (cur) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current");
  });
  const prev = fig.querySelector('[data-vk-act="flow-prev"]');
  if (prev) prev.disabled = st.step === 0;
  const next = fig.querySelector('[data-vk-act="flow-next"]');
  if (next) {
    const last = st.step >= m.steps.length - 1;
    next.innerHTML = `<span class="vk-btn-txt">${last ? "Start over" : "Next"}</span>${last ? vkIcon("undo") : vkIcon("chevronRight")}`;
    next.setAttribute("aria-label", last ? "Start over" : "Next step");
  }
  const play = fig.querySelector('[data-vk-act="flow-play"]');
  if (play) {
    play.setAttribute("aria-label", st.playing ? "Pause" : "Play all steps");
    play.innerHTML = `${st.playing ? vkIcon("pause") : vkIcon("play")}<span class="vk-btn-txt">${st.playing ? "Pause" : "Play"}</span>`;
  }
}

function vkFlowGo(key, i) {
  const v = VK_SPECS[key];
  if (!v) return;
  const m = vkFlowModel(v);
  const st = vkState(key, { step: 0, playing: false });
  st.step = ((i % m.steps.length) + m.steps.length) % m.steps.length;
  vkFlowApply(vkFind(key), key);
}

function vkFlowStop(key) {
  if (VK_TIMERS[key]) { clearInterval(VK_TIMERS[key]); delete VK_TIMERS[key]; }
  const st = VK_STATE[key];
  if (st) st.playing = false;
}

function vkFlowTogglePlay(key) {
  const st = vkState(key, { step: 0, playing: false });
  if (st.playing) {
    vkFlowStop(key);
    vkFlowApply(vkFind(key), key);
    return;
  }
  const m = vkFlowModel(VK_SPECS[key] || {});
  if (st.step >= m.steps.length - 1) st.step = 0;
  else st.step += 1;
  st.playing = true;
  vkFlowApply(vkFind(key), key);
  if (typeof setInterval !== "function") return;
  VK_TIMERS[key] = setInterval(() => {
    const el = vkFind(key);
    const s = VK_STATE[key];
    if (!el || !s || !s.playing) { vkFlowStop(key); if (el) vkFlowApply(el, key); return; }
    if (s.step >= m.steps.length - 1) { vkFlowStop(key); vkFlowApply(el, key); return; }
    s.step += 1;
    vkFlowApply(el, key);
    if (s.step >= m.steps.length - 1) { vkFlowStop(key); vkFlowApply(el, key); }
  }, 2800);
}

/* connectors: measured after layout so they follow the CSS layout (row / snake / ring / vertical on phones) */
function vkRectExit(r, tx, ty, gap) {
  const dx = tx - r.cx;
  const dy = ty - r.cy;
  if (!dx && !dy) return { x: r.cx, y: r.cy };
  const sx = dx ? (r.w / 2) / Math.abs(dx) : Infinity;
  const sy = dy ? (r.h / 2) / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  const len = Math.hypot(dx, dy);
  return { x: r.cx + dx * s + (dx / len) * gap, y: r.cy + dy * s + (dy / len) * gap };
}
function vkElbow(p, r) {
  const f = x => Math.round(x * 10) / 10;
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [x0, y0] = p[i - 1];
    const [x1, y1] = p[i];
    const [x2, y2] = p[i + 1];
    const l1 = Math.hypot(x1 - x0, y1 - y0);
    const l2 = Math.hypot(x2 - x1, y2 - y1);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    if (rr < 0.5) { d += ` L${f(x1)} ${f(y1)}`; continue; }
    d += ` L${f(x1 - ((x1 - x0) / l1) * rr)} ${f(y1 - ((y1 - y0) / l1) * rr)} Q${f(x1)} ${f(y1)} ${f(x1 + ((x2 - x1) / l2) * rr)} ${f(y1 + ((y2 - y1) / l2) * rr)}`;
  }
  const z = p[p.length - 1];
  return d + ` L${f(z[0])} ${f(z[1])}`;
}
function vkRoute(a, b, ctx) {
  const G1 = 4;
  const G2 = 6;
  const f = x => Math.round(x * 10) / 10;
  if (ctx.ring) {
    const s = vkRectExit(a, b.cx, b.cy, G1);
    const t = vkRectExit(b, a.cx, a.cy, G2);
    const mx = (s.x + t.x) / 2;
    const my = (s.y + t.y) / 2;
    const nx = mx - ctx.center.x;
    const ny = my - ctx.center.y;
    const nl = Math.hypot(nx, ny) || 1;
    const bend = Math.min(34, Math.hypot(t.x - s.x, t.y - s.y) * 0.2);
    const c = { x: mx + (nx / nl) * bend, y: my + (ny / nl) * bend };
    return {
      d: `M${f(s.x)} ${f(s.y)} Q${f(c.x)} ${f(c.y)} ${f(t.x)} ${f(t.y)}`,
      lx: 0.25 * s.x + 0.5 * c.x + 0.25 * t.x + (nx / nl) * 14,
      ly: 0.25 * s.y + 0.5 * c.y + 0.25 * t.y + (ny / nl) * 10,
      lp: "is-mid"
    };
  }
  const sameRow = Math.abs(a.cy - b.cy) < Math.min(a.h, b.h) / 2;
  const sameCol = Math.abs(a.cx - b.cx) < Math.min(a.w, b.w) / 2;
  const blocked = axis => ctx.nodes.some(n => n !== a && n !== b && (axis === "x"
    ? Math.abs(n.cy - a.cy) < a.h / 2 && n.cx > Math.min(a.cx, b.cx) && n.cx < Math.max(a.cx, b.cx)
    : Math.abs(n.cx - a.cx) < a.w / 2 && n.cy > Math.min(a.cy, b.cy) && n.cy < Math.max(a.cy, b.cy)));
  if (sameRow) {
    if (b.cx > a.cx && !blocked("x")) {
      const y = (a.cy + b.cy) / 2;
      return { d: `M${f(a.r + G1)} ${f(y)} L${f(b.x - G2)} ${f(y)}`, lx: (a.r + b.x) / 2, ly: y - 4, lp: "is-above" };
    }
    // arcs: forward skips prefer the top, backward edges the bottom; flip when another row sits on that side
    const rowAbove = ctx.nodes.some(n => n.b < Math.min(a.y, b.y));
    const rowBelow = ctx.nodes.some(n => n.y > Math.max(a.b, b.b));
    let up = b.cx > a.cx ? !rowAbove || rowBelow : rowBelow && !rowAbove;
    const lo = Math.min(a.cx, b.cx);
    const hi = Math.max(a.cx, b.cx);
    if (up) {
      const k = ctx.lane("above", lo, hi);
      const top = Math.min(a.y, b.y) - 28 - k * 14;
      return { d: `M${f(a.cx)} ${f(a.y - G1)} C${f(a.cx)} ${f(top)} ${f(b.cx)} ${f(top)} ${f(b.cx)} ${f(b.y - G2)}`, lx: (a.cx + b.cx) / 2, ly: top + 6, lp: "is-mid" };
    }
    const k = ctx.lane("below", lo, hi);
    const bot = Math.max(a.b, b.b) + 28 + k * 14;
    return { d: `M${f(a.cx)} ${f(a.b + G1)} C${f(a.cx)} ${f(bot)} ${f(b.cx)} ${f(bot)} ${f(b.cx)} ${f(b.b + G2)}`, lx: (a.cx + b.cx) / 2, ly: bot - 6, lp: "is-mid" };
  }
  if (sameCol) {
    if (b.cy > a.cy && !blocked("y")) {
      const x = (a.cx + b.cx) / 2;
      return { d: `M${f(x)} ${f(a.b + G1)} L${f(x)} ${f(b.y - G2)}`, lx: x + 12, ly: (a.b + b.y) / 2, lp: "is-right" };
    }
    const xr = ctx.maxRight + 14 + ctx.lane("right", Math.min(a.cy, b.cy), Math.max(a.cy, b.cy)) * 12;
    return {
      d: vkElbow([[a.r + G1, a.cy], [xr, a.cy], [xr, b.cy], [b.r + G2, b.cy]], 10),
      lx: xr + 3, ly: (a.cy + b.cy) / 2, lp: "is-vert"
    };
  }
  if (b.cy > a.cy) {
    const midY = (a.b + b.y) / 2;
    return { d: vkElbow([[a.cx, a.b + G1], [a.cx, midY], [b.cx, midY], [b.cx, b.y - G2]], 12), lx: (a.cx + b.cx) / 2, ly: midY, lp: "is-mid" };
  }
  const midY = (b.b + a.y) / 2;
  return { d: vkElbow([[a.cx, a.y - G1], [a.cx, midY], [b.cx, midY], [b.cx, b.b + G2]], 12), lx: (a.cx + b.cx) / 2, ly: midY, lp: "is-mid" };
}

function vkDrawFlow(fig) {
  if (!fig || typeof fig.querySelector !== "function") return;
  const key = fig.getAttribute("data-vk-key");
  const v = VK_SPECS[key];
  const stage = fig.querySelector(".vk-flow-stage");
  if (!v || !stage || typeof stage.getBoundingClientRect !== "function") return;
  const svg = stage.querySelector(".vk-flow-svg");
  const lab = stage.querySelector(".vk-flow-elabels");
  const sr = stage.getBoundingClientRect();
  if (!svg || sr.width < 20 || sr.height < 20) return;
  const m = vkFlowModel(v);
  const R = {};
  stage.querySelectorAll(".vk-node[data-node]").forEach(nd => {
    const r = nd.getBoundingClientRect();
    const x = r.left - sr.left;
    const y = r.top - sr.top;
    R[nd.getAttribute("data-node")] = { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2, r: x + r.width, b: y + r.height };
  });
  const list = Object.values(R);
  if (!list.length) return;
  const wrap = stage.querySelector(".vk-node-wrap");
  const ring = m.layout === "loop" && !!wrap && typeof getComputedStyle === "function" && getComputedStyle(wrap).position === "absolute";
  fig.classList.toggle("is-ring", ring);
  const lanes = { above: [], below: [], right: [] };
  const ctx = {
    ring,
    lane(kind, lo, hi) {
      const L = lanes[kind];
      let k = L.findIndex(spans => spans.every(([x, y]) => hi < x - 4 || lo > y + 4));
      if (k < 0) { L.push([]); k = L.length - 1; }
      L[k].push([lo, hi]);
      return k;
    },
    nodes: list,
    maxRight: Math.max(...list.map(r => r.r)),
    center: { x: list.reduce((s, r) => s + r.cx, 0) / list.length, y: list.reduce((s, r) => s + r.cy, 0) / list.length }
  };
  let paths = "";
  let labels = "";
  m.edges.forEach(e => {
    const a = R[e.from];
    const b = R[e.to];
    if (!a || !b || a === b) return;
    const g = vkRoute(a, b, ctx);
    paths += `<path class="vk-edge" data-from="${vkAttr(e.from)}" data-to="${vkAttr(e.to)}" d="${g.d}"/>`;
    if (e.label) labels += `<span class="vk-elabel ${g.lp}" data-from="${vkAttr(e.from)}" data-to="${vkAttr(e.to)}" style="left:${Math.round(g.lx)}px;top:${Math.round(g.ly)}px">${vkInline(e.label)}</span>`;
  });
  svg.setAttribute("viewBox", `0 0 ${Math.round(sr.width)} ${Math.round(sr.height)}`);
  svg.innerHTML = paths;
  if (lab) lab.innerHTML = labels;
  fig.classList.add("is-drawn");
  vkFlowApply(fig, key, true);
}

/* --------------------------------------------------------------- compare */

function vkRenderCompare(v, key) {
  const side = (s, which) => {
    const o = s || {};
    const tone = vkTone(o.tone, which === "l" ? "bad" : "good");
    const label = o.label || (which === "l" ? "Avoid" : "Do this");
    const ico = tone === "bad" ? vkIcon("x") : tone === "good" ? vkIcon("check") : "";
    return `<section class="vk-cmp vk-tone-${tone}">
      <header class="vk-cmp-head"><span class="vk-badge">${ico}${vkInline(label)}</span>${o.title ? `<h4 class="vk-cmp-title">${vkInline(o.title)}</h4>` : ""}</header>
      <div class="vk-cmp-body">${o.body ? renderVisual(o.body, `${key}/${which}`, { nested: true }) : ""}</div>
      ${o.note ? `<p class="vk-cmp-note">${vkInline(o.note)}</p>` : ""}
    </section>`;
  };
  return `<div class="vk-cmp-grid">${side(v.left, "l")}<span class="vk-cmp-vs" aria-hidden="true">vs</span>${side(v.right, "r")}</div>
    ${v.verdict ? `<p class="vk-verdict">${vkIcon("target")}<span>${vkInline(v.verdict)}</span></p>` : ""}`;
}

/* ----------------------------------------------------------------- table */

function vkIsNumericCell(c) {
  return typeof c === "number" || /^\s*[-+]?[$€£]?\s?-?[\d,]*\.?\d+\s?(%|x|×|ms|s|k|K|M|B)?\s*$/.test(String(c ?? ""));
}
function vkRenderTable(v) {
  const cols = Array.isArray(v.columns) ? v.columns : [];
  const rows = Array.isArray(v.rows) ? v.rows : [];
  const numeric = cols.map((_, ci) => rows.length > 0 && rows.every(r => Array.isArray(r) && (r[ci] === "" || r[ci] === null || r[ci] === undefined || vkIsNumericCell(r[ci]))));
  // short text columns (every cell under 12 characters) stay on one line; longer text wraps
  const short = cols.map((c, ci) => rows.every(r => !Array.isArray(r) || String(r[ci] ?? "").replace(/`/g, "").length < 12));
  const hl = Array.isArray(v.highlight) ? v.highlight : [];
  const rowHl = {};
  const cellHl = {};
  hl.forEach(h => {
    if (!h || typeof h.row !== "number") return;
    if (typeof h.col === "number") cellHl[`${h.row}:${h.col}`] = h;
    else rowHl[h.row] = h;
  });
  // row tags get their own trailing column so numbers stay aligned
  const tagCol = Object.values(rowHl).some(h => h && h.tag);
  const body = rows.map((r, ri) => {
    const rh = rowHl[ri];
    const cells = (Array.isArray(r) ? r : []).map((c, ci) => {
      const ch = cellHl[`${ri}:${ci}`];
      const tag = ch && ch.tag ? `<span class="vk-tag vk-tone-${vkTone(ch.tone, "warn")}">${vkInline(ch.tag)}</span>` : "";
      // long snake_case values (`competitor_switch`) may break after "_" in a narrow text column
      const inner = !numeric[ci] && !short[ci] ? vkInline(c).replace(/([A-Za-z0-9])_(?=[A-Za-z0-9])/g, "$1_<wbr>") : vkInline(c);
      const cell = `<span class="vk-cell">${inner}</span>`;
      const cls = [numeric[ci] ? "is-num" : short[ci] ? "is-short" : "is-text", ch ? `vk-cell-hl vk-tone-${vkTone(ch.tone, "warn")}` : ""].filter(Boolean).join(" ");
      // on narrow screens the row tag moves under the first cell (its own column would push the table sideways)
      const rowTag = ci === 0 && rh && rh.tag ? `<span class="vk-tag vk-tag-row-inline vk-tone-${vkTone(rh.tone, "warn")}">${vkInline(rh.tag)}</span>` : "";
      return `<td class="${cls}">${numeric[ci] ? tag + cell : cell + tag}${rowTag}</td>`;
    }).join("");
    const tcell = tagCol ? `<td class="vk-td-tag">${rh && rh.tag ? `<span class="vk-tag vk-tone-${vkTone(rh.tone, "warn")}">${vkInline(rh.tag)}</span>` : ""}</td>` : "";
    return `<tr class="${rh ? `vk-row-hl vk-tone-${vkTone(rh.tone, "warn")}` : ""}">${cells}${tcell}</tr>`;
  }).join("");
  return `<div class="vk-table-outer"><div class="vk-table-wrap" role="region" aria-label="${vkAttr(v.title || "Data table")}" tabindex="0">
      <table class="vk-table" style="--cols:${cols.length}"><thead><tr>${cols.map((c, ci) => `<th class="${numeric[ci] ? "is-num" : ""}" scope="col">${vkInline(c)}</th>`).join("")}${tagCol ? `<th class="vk-td-tag" scope="col"><span class="vk-sr">Flag</span></th>` : ""}</tr></thead><tbody>${body}</tbody></table>
    </div><p class="vk-scroll-hint">${vkIcon("arrowRight")}<span class="vk-hint-touch">Swipe sideways to see every column</span><span class="vk-hint-mouse">Scroll sideways to see every column</span></p></div>${v.note ? `<p class="vk-note">${vkIcon("info")}<span>${vkInline(v.note)}</span></p>` : ""}`;
}

/* ------------------------------------------------------------- transform */

function vkRenderTransform(v, key) {
  const op = v.op || {};
  const ncols = b => (b && b.kind === "table" && Array.isArray(b.columns) ? b.columns.length : 0);
  // characters in the widest row (header included): a rough width estimate for a side-by-side pane (~300px)
  const rowChars = b => {
    if (!b || b.kind !== "table") return 0;
    const len = r => (Array.isArray(r) ? r : []).reduce((n, c) => n + String(c ?? "").replace(/`/g, "").length, 0);
    return Math.max(len(b.columns), ...(Array.isArray(b.rows) ? b.rows : []).map(len));
  };
  const wide = b => ncols(b) >= 4 || (ncols(b) >= 3 && rowChars(b) > 30);
  // a wide table needs the full width: stack before / op / after (vkFitCheck also stacks one that overflows)
  const stack = v.stack === true || (v.stack !== false && (wide(v.before) || wide(v.after) || VK_STATE[`${key}#stack`] === true));
  return `<div class="vk-tf${stack ? " vk-tf--stack" : ""}" data-vk-tf="${vkAttr(key)}">
    <div class="vk-tf-side"><span class="vk-tf-tag">Before</span>${renderVisual(v.before, `${key}/before`, { nested: true })}</div>
    <div class="vk-tf-op"><span class="vk-tf-pill">${op.icon ? vkIcon(op.icon) : ""}<span><strong>${vkInline(op.label || "Transform")}</strong>${op.sub ? `<small>${vkInline(op.sub)}</small>` : ""}</span></span><span class="vk-tf-arrow" aria-hidden="true">${vkIcon("arrowRight")}</span></div>
    <div class="vk-tf-side is-after"><span class="vk-tf-tag">After</span>${renderVisual(v.after, `${key}/after`, { nested: true })}</div>
  </div>`;
}

/* ----------------------------------------------------------------- cards */

function vkRenderCards(v) {
  const items = Array.isArray(v.items) ? v.items : [];
  return `<div class="vk-cards" style="--n:${Math.max(1, items.length)}">${items.map(it => {
    const tone = vkTone(it.tone, "primary");
    const meters = Array.isArray(it.meters) ? it.meters : [];
    return `<article class="vk-card vk-tone-${tone}">
      <div class="vk-card-top">${it.icon ? `<span class="vk-card-ico">${vkIcon(it.icon)}</span>` : ""}${it.tag ? `<span class="vk-tag vk-tone-${tone}">${vkInline(it.tag)}</span>` : ""}</div>
      <h4 class="vk-card-title">${vkInline(it.title)}</h4>
      ${meters.length ? `<dl class="vk-meters">${meters.map(mt => {
        const val = vkClamp(Math.round(vkNum(mt.value)), 0, 5);
        return `<div class="vk-meter"><dt>${vkInline(mt.label)}</dt><dd aria-label="${vkAttr(mt.label)}: ${val} of 5"><span class="vk-meter-bar">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= val ? "on" : ""}"></i>`).join("")}</span></dd></div>`;
      }).join("")}</dl>` : ""}
      ${Array.isArray(it.points) && it.points.length ? `<ul class="vk-points">${it.points.map(p => `<li>${vkInline(p)}</li>`).join("")}</ul>` : ""}
    </article>`;
  }).join("")}</div>`;
}

/* ---------------------------------------------------------------- layers */

function vkRenderLayers(v) {
  const items = Array.isArray(v.items) ? v.items : [];
  const br = (Array.isArray(v.brackets) ? v.brackets : []).filter(b => b && Number.isInteger(b.from) && Number.isInteger(b.to) && b.from >= 0 && b.to < items.length && b.from <= b.to);
  const size = it => vkClamp(vkNum(it.size, 1), 0.05, 1000);
  if (v.orientation === "horizontal") {
    const total = items.reduce((s, it) => s + size(it), 0) || 1;
    // every segment keeps a small minimum width so a tiny share (2K of 200K) never collapses to nothing
    const tmpl = items.map(it => `minmax(min(30px, ${Math.floor(90 / Math.max(1, items.length))}%), ${size(it)}fr)`).join(" ");
    return `<div class="vk-layers vk-layers--h">
      ${br.length ? `<div class="vk-hbrackets" style="grid-template-columns:${tmpl}">${br.map(b => `<span class="vk-hbracket vk-tone-${vkTone(b.tone, "primary")}" style="grid-column:${b.from + 1} / ${b.to + 2}"><span>${vkInline(b.label)}</span></span>`).join("")}</div>` : ""}
      <div class="vk-hbar" style="grid-template-columns:${tmpl}">${items.map((it, i) => {
        // the label shows only when it fits in full (measured by vkFitCheck after mount); the legend names every item
        // too narrow for the label: it falls back to `short` (if given), then to its number, which matches the legend
        return `<div class="vk-hseg vk-tone-${vkTone(it.tone, VK_TONES[(i % 7) + 1])}" title="${vkAttr(it.label)}${it.sub ? `: ${vkAttr(it.sub)}` : ""}" style="--share:${(size(it) / total).toFixed(3)}"><span class="vk-hseg-label" aria-hidden="true">${vkInline(it.label)}</span>${it.short ? `<span class="vk-hseg-short" aria-hidden="true">${vkInline(it.short)}</span>` : ""}<span class="vk-hseg-num" aria-hidden="true">${i + 1}</span></div>`;
      }).join("")}</div>
      <ul class="vk-legend">${items.map((it, i) => `<li class="vk-tone-${vkTone(it.tone, VK_TONES[(i % 7) + 1])}"><i class="vk-sw vk-sw--n" aria-hidden="true">${i + 1}</i><span><strong>${vkInline(it.label)}</strong>${it.sub ? ` <span class="vk-legend-sub">${vkInline(it.sub)}</span>` : ""}${it.tag ? ` <span class="vk-tag vk-tone-${vkTone(it.tone, "neutral")}">${vkInline(it.tag)}</span>` : ""}</span></li>`).join("")}</ul>
    </div>`;
  }
  const rows = items.map(it => `minmax(${Math.round(vkClamp(44 * size(it), 44, 200))}px, auto)`).join(" ");
  const lanes = [];
  const laneOf = br.map(b => {
    let li = lanes.findIndex(lane => lane.every(o => b.to < o.from || b.from > o.to));
    if (li < 0) { lanes.push([]); li = lanes.length - 1; }
    lanes[li].push(b);
    return li;
  });
  return `<div class="vk-layers vk-layers--v" style="grid-template-rows:${rows};grid-template-columns:minmax(0,1fr)${lanes.length ? ` repeat(${lanes.length}, auto)` : ""}">
    ${items.map((it, i) => `<div class="vk-layer vk-tone-${vkTone(it.tone, VK_TONES[(i % 7) + 1])}" style="grid-row:${i + 1};grid-column:1">
      <span class="vk-layer-idx">${i + 1}</span>
      <span class="vk-layer-text"><strong>${vkInline(it.label)}</strong>${it.sub ? `<span>${vkInline(it.sub)}</span>` : ""}</span>
      ${it.tag ? `<span class="vk-tag vk-tone-${vkTone(it.tone, "neutral")}">${vkInline(it.tag)}</span>` : ""}
    </div>`).join("")}
    ${br.map((b, bi) => `<div class="vk-vbracket vk-tone-${vkTone(b.tone, "primary")}" style="grid-row:${b.from + 1} / ${b.to + 2};grid-column:${laneOf[bi] + 2}"><span class="vk-vbracket-line"></span><span class="vk-vbracket-label">${vkInline(b.label)}</span></div>`).join("")}
  </div>`;
}

/* ------------------------------------------------------------------ bars */

function vkRenderBars(v) {
  const items = Array.isArray(v.items) ? v.items : [];
  const max = vkNum(v.max, 0) || Math.max(0, ...items.map(it => vkNum(it.value, 0))) || 1;
  const money = vkMoneyUnit(v.unit);
  const dec = v.decimals !== undefined ? v.decimals : (money && items.some(it => !Number.isInteger(vkNum(it.value, 0))) ? 2 : undefined);
  const fmt = x => vkFmtVal(vkNum(x, NaN), money ? { prefix: v.unit, decimals: dec } : { unit: v.unit, decimals: dec });
  return `<div class="vk-bars">${items.map((it, i) => {
    const pct = vkClamp((vkNum(it.value, 0) / max) * 100, 0, 100);
    return `<div class="vk-bar-row vk-tone-${vkTone(it.tone, i === 0 ? "primary" : VK_TONES[(i % 7) + 1])}">
      <div class="vk-bar-head"><span class="vk-bar-label">${vkInline(it.label)}</span><span class="vk-bar-val">${vkEsc(fmt(it.value))}</span></div>
      <div class="vk-bar-track"><span class="vk-bar-fill" style="width:${pct.toFixed(1)}%"></span></div>
      ${it.note ? `<span class="vk-bar-note">${vkInline(it.note)}</span>` : ""}
    </div>`;
  }).join("")}</div>`;
}

/* ------------------------------------------------------------------ code */

function vkRenderCode(v, key) {
  const lang = VK_CODE_LANGS.includes(String(v.lang || "").toLowerCase()) ? String(v.lang).toLowerCase() : "text";
  const raw = String(v.code ?? "").replace(/\s+$/, "");
  const lines = vkHighlightLines(raw, lang);
  // leading spaces per line: a long line wraps with a hanging indent under its own text
  const indents = raw.split("\n").map(l => { const m = /^[ \t]*/.exec(l)[0]; return Math.min(24, m.replace(/\t/g, "    ").length); });
  const notes = (Array.isArray(v.notes) ? v.notes : []).filter(n => n && Number.isInteger(n.line) && n.line >= 1 && n.line <= lines.length);
  const byLine = {};
  notes.forEach((n, i) => { (byLine[n.line] = byLine[n.line] || []).push({ ...n, num: i + 1 }); });
  const body = lines.map((ln, i) => {
    const ns = byLine[i + 1] || [];
    const tone = ns.length ? vkTone(ns[0].tone, "primary") : "";
    return `<span class="vk-ln${ns.length ? ` has-note vk-tone-${tone}` : ""}"><span class="vk-ln-no" aria-hidden="true">${i + 1}</span><span class="vk-ln-mk" aria-hidden="true">${ns.map(n => `<b>${n.num}</b>`).join("")}</span><span class="vk-ln-code"${indents[i] ? ` style="--ind:${indents[i]}"` : ""}>${ln || " "}</span></span>`;
  }).join("");
  return `<div class="vk-codebox${notes.length ? "" : " no-notes"}">
      <div class="vk-code-bar"><span class="vk-code-lang">${vkEsc(lang)}</span><button type="button" class="vk-code-copy" data-vk-act="code-copy" data-focus-key="${vkAttr(`vk:${key}:copy`)}">${vkIcon("copy")}<span>Copy</span></button></div>
      <pre class="vk-pre"><code>${body}</code></pre>
    </div>
    ${notes.length ? `<ol class="vk-notes">${notes.map((n, i) => `<li class="vk-tone-${vkTone(n.tone, "primary")}"><span class="vk-note-num">${i + 1}</span><span><span class="vk-note-line">Line ${n.line}</span> ${vkInline(n.text)}</span></li>`).join("")}</ol>` : ""}`;
}

/* -------------------------------------------------------------------- io */

function vkIoBox(b, cls) {
  const o = b || {};
  const lang = String(o.lang || "").toLowerCase();
  const isCode = !!lang && lang !== "text";
  const text = isCode ? vkHighlightLines(String(o.text ?? ""), lang).join("\n")
    : vkEscCode(o.text).replace(/`([^`\n]+)`/g, (_, c) => `<code class="vk-io-code">${c.split(" ").map(w => `<span>${w}</span>`).join(" ")}</code>`);
  return `<div class="vk-io-box ${cls}${o.tone ? ` vk-tone-${vkTone(o.tone)}` : ""}">
    <span class="vk-io-label">${cls === "is-in" ? vkIcon("document") : vkIcon("sparkle")}${vkInline(o.label || (cls === "is-in" ? "Input" : "Output"))}</span>
    <pre class="vk-io-text${isCode ? " is-code" : ""}">${text}</pre>
  </div>`;
}
function vkRenderIo(v) {
  const p = v.process;
  return `<div class="vk-io${p ? "" : " no-proc"}">
    ${vkIoBox(v.input, "is-in")}
    <div class="vk-io-proc" aria-hidden="${p ? "false" : "true"}"><span class="vk-io-arrow">${vkIcon("arrowRight")}</span>${p ? `<span class="vk-io-pill">${p.icon ? vkIcon(p.icon) : vkIcon("gear")}<span>${vkInline(p.label)}</span></span><span class="vk-io-arrow">${vkIcon("arrowRight")}</span>` : ""}</div>
    ${vkIoBox(v.output, "is-out")}
  </div>`;
}

/* ------------------------------------------------------------------- sim */

function vkSimInputs(v) {
  return (Array.isArray(v.inputs) ? v.inputs : []).filter(i => i && i.key);
}
function vkSimState(v, key) {
  const inputs = vkSimInputs(v);
  const st = vkState(key, () => ({ vals: {} }));
  inputs.forEach(i => {
    const lo = vkNum(i.min, 0);
    const hi = vkNum(i.max, 100);
    if (!Number.isFinite(st.vals[i.key])) st.vals[i.key] = vkClamp(vkNum(i.value, lo), lo, hi);
  });
  return st;
}
function vkSimCompute(v, vals) {
  const env = { ...vals };
  const outs = (Array.isArray(v.outputs) ? v.outputs : []).map(o => {
    let val = NaN;
    try { val = vkEval(o.expr, env); } catch (_) {}
    if (o.key) env[o.key] = val;
    let state = "";
    const cenv = { ...env, __v: val };
    try { if (o.badIf && vkEvalAst(vkCondAst(o.badIf), cenv)) state = "bad"; } catch (_) {}
    try { if (!state && o.goodIf && vkEvalAst(vkCondAst(o.goodIf), cenv)) state = "good"; } catch (_) {}
    return { val, state };
  });
  /* Sim bars take goodIf / badIf like outputs. A bar without either whose expr is just an output key
     (e.g. expr: "cached") inherits that output's good/bad state, so bar and card never disagree. */
  const outByKey = {};
  (Array.isArray(v.outputs) ? v.outputs : []).forEach((o, i) => { if (o && o.key) outByKey[o.key] = outs[i]; });
  const bars = (Array.isArray(v.bars) ? v.bars : []).map(b => {
    let val = NaN;
    try { val = vkEval(b.expr, env); } catch (_) {}
    let state = "";
    if (b.goodIf || b.badIf) {
      const cenv = { ...env, __v: val };
      try { if (b.badIf && vkEvalAst(vkCondAst(b.badIf), cenv)) state = "bad"; } catch (_) {}
      try { if (!state && b.goodIf && vkEvalAst(vkCondAst(b.goodIf), cenv)) state = "good"; } catch (_) {}
    } else {
      const k = String(b.expr ?? "").trim();
      if (outByKey[k]) state = outByKey[k].state;
    }
    return { val, state };
  });
  return { env, outs, bars };
}
/* Bars are scaled to the largest current bar (a live comparison). Optional `barMax` (number or expression)
   pins a fixed scale instead, e.g. barMax: "budget" or barMax: 100. */
function vkSimBarMax(v, env, current) {
  if (v.barMax !== undefined && v.barMax !== null && v.barMax !== "") {
    let m = NaN;
    try { m = typeof v.barMax === "number" ? v.barMax : vkEval(v.barMax, env); } catch (_) {}
    if (Number.isFinite(m) && m > 0) return m;
  }
  return current;
}
function vkSimBarTone(b, i, state) {
  if (state === "bad") return "bad";
  if (state === "good") return "good";
  return vkTone(b.tone, VK_TONES[(i % 7) + 1]);
}
function vkSimOutTone(o, state) {
  if (state === "bad") return "bad";
  if (state === "good") return "good";
  return vkTone(o.tone, "primary");
}
function vkRenderSim(v, key) {
  const inputs = vkSimInputs(v);
  const st = vkSimState(v, key);
  const res = vkSimCompute(v, st.vals);
  const outs = Array.isArray(v.outputs) ? v.outputs : [];
  const bars = Array.isArray(v.bars) ? v.bars : [];
  const bmax = bars.length ? vkSimBarMax(v, res.env, Math.max(0, ...res.bars.map(b => Number.isFinite(b.val) ? b.val : 0))) || 1 : 1;
  const presets = Array.isArray(v.presets) ? v.presets : [];
  const presetOn = p => p && p.values && Object.keys(p.values).every(k => Math.abs(vkNum(p.values[k], NaN) - vkNum(st.vals[k], NaN)) < 1e-9);
  const id = vkId(key);
  const inputsHtml = inputs.map((inp, i) => {
    const lo = vkNum(inp.min, 0);
    const hi = vkNum(inp.max, 100);
    const val = st.vals[inp.key];
    const pct = hi > lo ? ((val - lo) / (hi - lo)) * 100 : 0;
    const shown = vkFmtVal(val, { unit: inp.unit, decimals: inp.decimals });
    return `<div class="vk-slider vk-tone-${vkTone(inp.tone, "primary")}">
      <div class="vk-slider-top"><label for="${id}-in${i}">${vkInline(inp.label || inp.key)}</label><output class="vk-slider-val" for="${id}-in${i}" data-in="${vkAttr(inp.key)}">${vkEsc(shown)}</output></div>
      <input type="range" class="vk-range" id="${id}-in${i}" min="${lo}" max="${hi}" step="${vkNum(inp.step, 1) || 1}" value="${val}" data-vk-act="sim-input" data-k="${vkAttr(inp.key)}" data-focus-key="${vkAttr(`vk:${key}:in:${inp.key}`)}" style="--p:${pct.toFixed(1)}%" aria-valuetext="${vkAttr(shown)}">
      <div class="vk-slider-scale" aria-hidden="true"><span>${vkEsc(vkFmtVal(lo, { unit: inp.unit }))}</span><span>${vkEsc(vkFmtVal(hi, { unit: inp.unit }))}</span></div>
    </div>`;
  }).join("");
  const outsHtml = outs.map((o, i) => {
    const r = res.outs[i] || { val: NaN, state: "" };
    const tone = vkSimOutTone(o, r.state);
    // an output with no goodIf/badIf never shows a Good / Watch out line, so it drops the empty status row
    const noFlag = !o.goodIf && !o.badIf ? " no-flag" : "";
    return `<div class="vk-out vk-tone-${tone}${noFlag}${r.state ? ` is-${r.state}` : ""}" data-o="${i}">
      <span class="vk-out-label">${vkInline(o.label)}</span>
      <span class="vk-out-val">${vkEsc(vkFmtVal(r.val, o))}</span>
      <span class="vk-out-flag">${r.state === "good" ? `${vkIcon("check")}<span>Good</span>` : r.state === "bad" ? `${vkIcon("alert")}<span>Watch out</span>` : ""}</span>
    </div>`;
  }).join("");
  const barsHtml = bars.length ? `<div class="vk-sim-bars">${bars.map((b, i) => {
    const r = res.bars[i] || { val: NaN, state: "" };
    const pct = Number.isFinite(r.val) ? vkClamp((r.val / bmax) * 100, 0, 100) : 0;
    return `<div class="vk-bar-row vk-tone-${vkSimBarTone(b, i, r.state)}${r.state ? ` is-${r.state}` : ""}" data-b="${i}">
      <div class="vk-bar-head"><span class="vk-bar-label">${vkInline(b.label)}</span><span class="vk-bar-val">${vkEsc(vkFmtVal(r.val, b))}</span></div>
      <div class="vk-bar-track"><span class="vk-bar-fill" style="width:${pct.toFixed(1)}%"></span></div>
    </div>`;
  }).join("")}</div>` : "";
  return `<div class="vk-sim-panel">
    <div class="vk-sim-body">
      <div class="vk-sim-inputs">
        <span class="vk-mini-head">${vkIcon("sliders")}Move the sliders</span>
        ${inputsHtml}
        ${presets.length ? `<div class="vk-presets" role="group" aria-label="Presets"><span class="vk-presets-lbl">Try:</span>${presets.map((p, i) => `<button type="button" class="vk-chip-btn" data-vk-act="sim-preset" data-i="${i}" data-focus-key="${vkAttr(`vk:${key}:pre${i}`)}" aria-pressed="${presetOn(p) ? "true" : "false"}">${vkInline(p.label)}</button>`).join("")}</div>` : ""}
      </div>
      <div class="vk-sim-outs">
        <span class="vk-mini-head">${vkIcon("chart")}Live result</span>
        <div class="vk-out-grid" data-n="${outs.length}">${outsHtml}</div>
        ${barsHtml}
      </div>
    </div>
    ${v.explain ? `<p class="vk-explain">${vkIcon("info")}<span>${vkInline(v.explain)}</span></p>` : ""}
    <p class="vk-sr" aria-live="polite" data-sim-live></p>
  </div>`;
}
/* One short screen-reader sentence, e.g. "With cache_control: $9.45. You save: 84%". */
function vkSimSummary(v, res) {
  return (Array.isArray(v.outputs) ? v.outputs : []).map((o, i) => {
    const r = res.outs[i] || { val: NaN, state: "" };
    return `${String(o.label || "Result").replace(/`/g, "")}: ${vkFmtVal(r.val, o)}${r.state === "bad" ? " (watch out)" : r.state === "good" ? " (good)" : ""}`;
  }).join(". ");
}
function vkSimAnnounce(key) {
  clearTimeout(VK_TIMERS[`live:${key}`]);
  VK_TIMERS[`live:${key}`] = setTimeout(() => {
    const el = vkFind(key);
    const v = VK_SPECS[key];
    const live = el && el.querySelector("[data-sim-live]");
    if (!live || !v) return;
    live.textContent = vkSimSummary(v, vkSimCompute(v, vkSimState(v, key).vals));
  }, 400);
}
function vkSimPatch(key) {
  const el = vkFind(key);
  const v = VK_SPECS[key];
  if (!el || !v) return;
  const st = vkSimState(v, key);
  const res = vkSimCompute(v, st.vals);
  const outs = Array.isArray(v.outputs) ? v.outputs : [];
  outs.forEach((o, i) => {
    const box = el.querySelector(`.vk-out[data-o="${i}"]`);
    if (!box) return;
    const r = res.outs[i];
    VK_TONES.forEach(t => box.classList.remove(`vk-tone-${t}`));
    box.classList.add(`vk-tone-${vkSimOutTone(o, r.state)}`);
    box.classList.toggle("is-good", r.state === "good");
    box.classList.toggle("is-bad", r.state === "bad");
    box.querySelector(".vk-out-val").textContent = vkFmtVal(r.val, o);
    box.querySelector(".vk-out-flag").innerHTML = r.state === "good" ? `${vkIcon("check")}<span>Good</span>` : r.state === "bad" ? `${vkIcon("alert")}<span>Watch out</span>` : "";
  });
  const bars = Array.isArray(v.bars) ? v.bars : [];
  if (bars.length) {
    const bmax = vkSimBarMax(v, res.env, Math.max(0, ...res.bars.map(b => Number.isFinite(b.val) ? b.val : 0))) || 1;
    bars.forEach((b, i) => {
      const row = el.querySelector(`.vk-sim-bars .vk-bar-row[data-b="${i}"]`);
      if (!row) return;
      const val = res.bars[i].val;
      const bst = res.bars[i].state;
      VK_TONES.forEach(t => row.classList.remove(`vk-tone-${t}`));
      row.classList.add(`vk-tone-${vkSimBarTone(b, i, bst)}`);
      row.classList.toggle("is-good", bst === "good");
      row.classList.toggle("is-bad", bst === "bad");
      row.querySelector(".vk-bar-val").textContent = vkFmtVal(val, b);
      row.querySelector(".vk-bar-fill").style.width = (Number.isFinite(val) ? vkClamp((val / bmax) * 100, 0, 100) : 0).toFixed(1) + "%";
    });
  }
  vkSimInputs(v).forEach(inp => {
    const lo = vkNum(inp.min, 0);
    const hi = vkNum(inp.max, 100);
    const val = st.vals[inp.key];
    const shown = vkFmtVal(val, { unit: inp.unit, decimals: inp.decimals });
    el.querySelectorAll(`[data-k]`).forEach(r => {
      if (r.getAttribute("data-k") !== inp.key) return;
      if (Number(r.value) !== val) r.value = String(val);
      r.style.setProperty("--p", (hi > lo ? ((val - lo) / (hi - lo)) * 100 : 0).toFixed(1) + "%");
      r.setAttribute("aria-valuetext", shown);
    });
    el.querySelectorAll(".vk-slider-val").forEach(o => { if (o.getAttribute("data-in") === inp.key) o.textContent = shown; });
  });
  (Array.isArray(v.presets) ? v.presets : []).forEach((p, i) => {
    const b = el.querySelector(`[data-vk-act="sim-preset"][data-i="${i}"]`);
    const on = p && p.values && Object.keys(p.values).every(k => Math.abs(vkNum(p.values[k], NaN) - vkNum(st.vals[k], NaN)) < 1e-9);
    if (b) b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  vkSimAnnounce(key);
}

/* ------------------------------------------------------------- scenarios */

function vkRenderScenarios(v, key) {
  const opts = Array.isArray(v.options) ? v.options.filter(Boolean) : [];
  if (!opts.length) return "";
  const st = vkState(key, { i: 0 });
  st.i = vkClamp(Math.round(vkNum(st.i)), 0, opts.length - 1);
  const cur = opts[st.i];
  const id = vkId(key);
  const tone = vkTone(cur.tone, "primary");
  const vico = tone === "good" ? vkIcon("check") : tone === "bad" ? vkIcon("alert") : vkIcon("info");
  return `${v.prompt ? `<p class="vk-prompt">${vkInline(v.prompt)}</p>` : ""}
    <div class="vk-tabs" role="tablist" aria-label="${vkAttr(v.prompt || v.title || "Scenarios")}">
      ${opts.map((o, i) => `<button type="button" role="tab" id="${id}-t${i}" class="vk-tab vk-tone-${vkTone(o.tone, "primary")}" aria-selected="${i === st.i}" aria-controls="${id}-p" tabindex="${i === st.i ? 0 : -1}" data-vk-act="sc-tab" data-i="${i}" data-focus-key="${vkAttr(`vk:${key}:t${i}`)}"><i class="vk-tab-dot"></i>${vkInline(o.label)}</button>`).join("")}
    </div>
    <div class="vk-tabpanel vk-tone-${tone}" role="tabpanel" id="${id}-p" aria-labelledby="${id}-t${st.i}">
      ${renderVisual(cur.visual, `${key}/o${st.i}`, { nested: true })}
      ${cur.verdict ? `<p class="vk-verdict vk-tone-${tone}">${vico}<span>${vkInline(cur.verdict)}</span></p>` : ""}
    </div>`;
}

/* -------------------------------------------------------------- classify */

function vkRenderClassify(v, key) {
  const buckets = (Array.isArray(v.buckets) ? v.buckets : []).filter(b => b && b.id !== undefined);
  const items = (Array.isArray(v.items) ? v.items : []).filter(Boolean);
  const st = vkState(key, () => ({ placed: {}, sel: null, last: null }));
  const unplaced = items.map((_, i) => i).filter(i => st.placed[i] === undefined);
  if (st.sel === null || st.placed[st.sel] !== undefined || st.sel >= items.length) st.sel = unplaced.length ? unplaced[0] : null;
  const bLabel = id => { const b = buckets.find(x => String(x.id) === String(id)); return b ? b.label : String(id); };
  const done = items.length - unplaced.length;
  const right = items.filter((it, i) => st.placed[i] !== undefined && String(st.placed[i]) === String(it.bucket)).length;
  const cur = st.sel !== null ? items[st.sel] : null;
  const last = st.last !== null && st.last !== undefined && items[st.last] ? items[st.last] : null;
  const lastOk = last ? String(st.placed[st.last]) === String(last.bucket) : false;
  return `${v.prompt ? `<p class="vk-prompt">${vkInline(v.prompt)}</p>` : ""}
    <div class="vk-cls-stage">
      ${cur ? `<div class="vk-cls-current">
          <span class="vk-mini-head">${vkIcon("target")}Where does this go?</span>
          <p class="vk-cls-item-text">${vkInline(cur.text)}</p>
          <div class="vk-cls-choices" role="group" aria-label="Choose a group">
            ${buckets.map(b => `<button type="button" class="vk-choice vk-tone-${vkTone(b.tone, "primary")}" data-vk-act="cls-drop" data-b="${vkAttr(b.id)}" data-focus-key="${vkAttr(`vk:${key}:b:${b.id}`)}">${vkInline(b.label)}</button>`).join("")}
          </div>
          ${unplaced.length > 1 ? `<div class="vk-cls-queue"><span>Up next</span>${unplaced.filter(i => i !== st.sel).map(i => `<button type="button" class="vk-chip-btn" data-vk-act="cls-pick" data-i="${i}" data-focus-key="${vkAttr(`vk:${key}:i${i}`)}">${vkInline(items[i].text)}</button>`).join("")}</div>` : ""}
        </div>` : `<div class="vk-cls-current is-done"><span class="vk-mini-head">${vkIcon("flag")}All sorted</span><p class="vk-cls-score-big">${right} of ${items.length} correct</p></div>`}
      <p class="vk-cls-feedback${last ? (lastOk ? " is-right" : " is-wrong") : ""}">${last
        ? `${lastOk ? vkIcon("check") : vkIcon("x")}<span><strong>${lastOk ? "Right." : `Not quite: it belongs in "${vkInline(bLabel(last.bucket))}".`}</strong> ${vkInline(last.why || "")}</span>`
        : `${vkIcon("info")}<span>Pick a group for each item. You get instant feedback.</span>`}</p>
    </div>
    <div class="vk-buckets" style="--n:${Math.max(1, buckets.length)}">
      ${buckets.map(b => {
        const mine = items.map((it, i) => ({ it, i })).filter(x => st.placed[x.i] !== undefined && String(st.placed[x.i]) === String(b.id));
        return `<section class="vk-bucket vk-tone-${vkTone(b.tone, "primary")}">
          <header class="vk-bucket-head"><span>${vkInline(b.label)}</span><span class="vk-bucket-count">${mine.length}</span></header>
          <ul class="vk-bucket-list">${mine.length ? mine.map(({ it }) => {
            const ok = String(it.bucket) === String(b.id);
            return `<li class="vk-placed ${ok ? "is-right" : "is-wrong"}"><span class="vk-placed-ico">${ok ? vkIcon("check") : vkIcon("x")}</span><span><span class="vk-placed-text">${vkInline(it.text)}</span>${ok ? "" : `<span class="vk-placed-fix">Belongs in: ${vkInline(bLabel(it.bucket))}</span>`}${it.why ? `<span class="vk-placed-why">${vkInline(it.why)}</span>` : ""}</span></li>`;
          }).join("") : `<li class="vk-bucket-empty">Nothing here yet</li>`}</ul>
        </section>`;
      }).join("")}
    </div>
    <div class="vk-cls-foot"><span class="vk-cls-score">${done} of ${items.length} sorted · ${right} correct</span>${done ? `<button type="button" class="vk-btn vk-btn-ghost" data-vk-act="cls-reset" data-focus-key="${vkAttr(`vk:${key}:reset`)}">${vkIcon("undo")}<span class="vk-btn-txt">Start over</span></button>` : ""}</div>`;
}

/* ------------------------------------------------------------------ text */

function vkRenderText(v) {
  const tone = vkTone(v.tone, "neutral");
  const ico = { good: "check", bad: "x", warn: "alert", info: "info" }[tone];
  return `<div class="vk-textbox vk-tone-${tone}">${ico ? `<span class="vk-textbox-ico">${vkIcon(ico)}</span>` : ""}<p>${vkInline(v.text)}</p></div>`;
}

/* ------------------------------------------------------------------- svg */

const VK_SVG_TAGS = ["svg", "g", "defs", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan", "title", "desc", "marker", "lineargradient", "radialgradient", "stop", "clippath", "mask", "pattern", "use", "symbol", "textpath"];

function vkSanitizeSvg(src, alt) {
  const s = String(src || "").trim();
  if (!/^<svg[\s>]/i.test(s)) return "";
  if (typeof DOMParser === "function" && typeof XMLSerializer === "function") {
    const doc = new DOMParser().parseFromString(s, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.getElementsByTagName("parsererror").length) return "";
    const walk = el => {
      Array.from(el.childNodes).forEach(ch => {
        // drop processing instructions (7), comments (8) and CDATA (4): their text can escape the SVG
        // once the serialized markup is re-parsed as HTML
        if (ch.nodeType === 7 || ch.nodeType === 8 || ch.nodeType === 4) { ch.remove(); return; }
        if (ch.nodeType !== 1) return;
        if (!VK_SVG_TAGS.includes(ch.nodeName.toLowerCase())) { ch.remove(); return; }
        walk(ch);
      });
      Array.from(el.attributes).forEach(a => {
        const n = a.name.toLowerCase();
        const val = String(a.value || "");
        if (n.startsWith("on") || /javascript:/i.test(val)) el.removeAttribute(a.name);
        else if ((n === "href" || n === "xlink:href") && !val.startsWith("#")) el.removeAttribute(a.name);
        else if (/url\(\s*['"]?(?!#)/i.test(val)) el.removeAttribute(a.name);
        else if (n === "style" && /expression|@import/i.test(val)) el.removeAttribute(a.name);
      });
    };
    walk(root);
    root.removeAttribute("width");
    root.removeAttribute("height");
    root.setAttribute("class", `${root.getAttribute("class") || ""} vk-svg`.trim());
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", String(alt || "Illustration").replace(/`/g, ""));
    root.setAttribute("focusable", "false");
    const out = new XMLSerializer().serializeToString(root);
    // belt and braces: the HTML parser must see nothing but SVG elements
    if (typeof document !== "undefined" && document.createElement) {
      const probe = document.createElement("template"); // inert: nothing loads or runs
      probe.innerHTML = out;
      const bad = Array.from(probe.content.querySelectorAll("*")).some(n => n.namespaceURI !== "http://www.w3.org/2000/svg");
      if (bad) return "";
    }
    return out;
  }
  return s
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "")
    .replace(/<script[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject\s*>/gi, "")
    .replace(/<style[\s\S]*?<\/style\s*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*')/gi, "")
    .replace(/^<svg\b/i, `<svg class="vk-svg" role="img" aria-label="${vkAttr(alt || "Illustration")}" focusable="false"`);
}
function vkViewBox(src) {
  const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(String(src || ""));
  return vb ? { w: +vb[1], h: +vb[2] } : null;
}
/* Wide drawings (>= 560 wide, landscape) fit the width on phones and get a "Tap to enlarge" button that opens a
   full-screen, zoomable view. Narrow drawings are capped at 1.25x their viewBox width on desktop.
   Optional `svgNarrow` (a phone-first drawing, e.g. viewBox 0 0 360 620) replaces `svg` below 520px. */
function vkRenderSvg(v, key) {
  const clean = vkSanitizeSvg(v.svg, v.alt);
  if (!clean) return `<p class="vk-fallback">${vkInline(v.alt || "Illustration unavailable.")}</p>`;
  const box = vkViewBox(v.svg);
  const wide = !!box && box.w >= 560 && box.w / Math.max(1, box.h) > 1.25;
  const narrow = v.svgNarrow ? vkSanitizeSvg(v.svgNarrow, v.alt) : "";
  const nbox = narrow ? vkViewBox(v.svgNarrow) : null;
  const cap = b => (b && b.w < 560 ? ` style="--vk-svg-max:${Math.round(b.w * 1.25)}px"` : "");
  const zoom = wide && !narrow
    ? `<button type="button" class="vk-svg-zoom" data-vk-act="svg-zoom" data-focus-key="${vkAttr(`vk:${key}:zoom`)}" aria-haspopup="dialog">${vkIcon("search")}<span>Tap to enlarge</span></button>`
    : "";
  return `<div class="vk-svg-wrap${wide ? " is-wide" : ""}${narrow ? " has-narrow" : ""}"${cap(box)}${zoom ? ' data-vk-act="svg-zoom"' : ""}>${clean}</div>${narrow ? `<div class="vk-svg-wrap vk-svg-narrow"${cap(nbox)}>${narrow}</div>` : ""}${zoom}`;
}
/* Full-screen zoom view for a wide drawing (phones). Native <dialog>: Esc and the Close button dismiss it. */
function vkOpenSvgZoom(key, opener) {
  if (typeof document === "undefined" || !document.createElement) return;
  const v = VK_SPECS[key];
  const clean = v ? vkSanitizeSvg(v.svg, v.alt) : "";
  if (!clean) return;
  const old = document.getElementById("vk-zoom");
  if (old) old.remove();
  const dlg = document.createElement("dialog");
  dlg.id = "vk-zoom";
  dlg.className = "vk-zoom";
  dlg.setAttribute("aria-label", v.title ? String(v.title).replace(/`/g, "") : "Enlarged picture");
  const levels = [1, 1.6, 2.4];
  let li = 1;
  dlg.innerHTML = `<div class="vk-zoom-bar">
      <span class="vk-zoom-title">${vkInline(v.title || v.alt || "Picture")}</span>
      <span class="vk-zoom-tools">
        <button type="button" class="vk-zoom-btn" data-z="-1" aria-label="Zoom out">${vkIcon("minus")}</button>
        <button type="button" class="vk-zoom-btn" data-z="1" aria-label="Zoom in">${vkIcon("plus")}</button>
        <button type="button" class="vk-zoom-btn is-close" data-z="close">${vkIcon("x")}<span>Close</span></button>
      </span>
    </div>
    <div class="vk-zoom-body" tabindex="0"><div class="vk-zoom-canvas" style="--z:${levels[li]}">${clean}</div></div>
    <p class="vk-zoom-hint">Drag to move around. Turn your phone sideways for a bigger view.</p>`;
  document.body.appendChild(dlg);
  const canvas = dlg.querySelector(".vk-zoom-canvas");
  dlg.addEventListener("click", e => {
    const b = e.target && e.target.closest ? e.target.closest("[data-z]") : null;
    if (!b) { if (e.target === dlg) dlg.close(); return; }
    const z = b.getAttribute("data-z");
    if (z === "close") { dlg.close(); return; }
    li = vkClamp(li + Number(z), 0, levels.length - 1);
    canvas.style.setProperty("--z", String(levels[li]));
  });
  dlg.addEventListener("close", () => {
    dlg.remove();
    if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true });
  });
  if (typeof dlg.showModal === "function") dlg.showModal();
  else dlg.setAttribute("open", "");
  const body = dlg.querySelector(".vk-zoom-body");
  const box = vkViewBox(v.svg);
  if (body && box && body.clientWidth > 0) {
    // portrait phones: add the level where the drawing fills the screen height (wide drawings leave empty
    // bands otherwise), then centre the view so the middle of the drawing (and its legend) is on screen
    const fitH = (body.clientHeight - 32) / ((body.clientWidth - 32) * (box.h / box.w));
    if (fitH > levels[levels.length - 1] + 0.2) levels.push(Math.min(4, Math.round(fitH * 10) / 10));
    const centre = () => {
      body.scrollLeft = Math.max(0, (body.scrollWidth - body.clientWidth) / 2);
      body.scrollTop = Math.max(0, (body.scrollHeight - body.clientHeight) / 2);
    };
    centre();
    dlg.addEventListener("click", e => { if (e.target && e.target.closest && e.target.closest("[data-z]")) requestAnimationFrame(centre); });
  }
  const closeBtn = dlg.querySelector(".is-close");
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}

const VK_RENDERERS = {
  flow: vkRenderFlow,
  compare: vkRenderCompare,
  table: vkRenderTable,
  transform: vkRenderTransform,
  cards: vkRenderCards,
  layers: vkRenderLayers,
  bars: vkRenderBars,
  code: vkRenderCode,
  io: vkRenderIo,
  sim: vkRenderSim,
  scenarios: vkRenderScenarios,
  classify: vkRenderClassify,
  text: vkRenderText,
  svg: vkRenderSvg
};

/* ================================================== lesson-level pieces */

function vkIsOpen(key, force) {
  return !!force || !!VK_OPEN[key];
}
function vkFold({ key, summary, body, open, cls = "", icon = "book", hint = "" }) {
  return `<details class="vk-fold ${cls}" data-vk-fold="${vkAttr(key)}"${vkIsOpen(key, open) ? " open" : ""}>
    <summary><span class="vk-fold-ico">${vkIcon(icon)}</span><span class="vk-fold-sum">${summary}</span>${hint ? `<span class="vk-fold-hint">${vkEsc(hint)}</span>` : ""}<span class="vk-fold-chev">${vkIcon("chevronDown")}</span></summary>
    <div class="vk-fold-body">${body}</div>
  </details>`;
}

function vkRenderTerms(terms, key) {
  const list = (Array.isArray(terms) ? terms : []).filter(t => t && t.term);
  if (!list.length) return "";
  return `<div class="vk-terms" role="group" aria-label="Jargon buster">
    <span class="vk-terms-lbl">${vkIcon("book")}Jargon buster <small>tap a word</small></span>
    ${list.map((t, i) => `<details class="vk-term" data-vk-fold="${vkAttr(`${key}/t${i}`)}"${VK_OPEN[`${key}/t${i}`] ? " open" : ""}><summary>${vkInline(t.term)}</summary><span class="vk-term-def">${vkInline(t.plain)}</span></details>`).join("")}
  </div>`;
}

function vkRenderRecap(items, key) {
  const list = (Array.isArray(items) ? items : []).filter(Boolean).slice(0, 3);
  if (!list.length) return "";
  const tones = ["primary", "teal", "violet"];
  return `<section class="vk-recap" id="${vkAttr(key || "vk-recap")}">
    <div class="vk-recap-head">${vkIcon("flag")}<span>Recap: ${list.length === 3 ? "3 things" : "things"} to remember</span></div>
    <ol class="vk-recap-grid">${list.map((r, i) => `<li class="vk-recap-tile vk-tone-${tones[i % 3]}"><span class="vk-recap-ico">${vkIcon(r.icon) || vkIcon("check")}</span><span class="vk-recap-text">${vkInline(r.text)}</span></li>`).join("")}</ol>
  </section>`;
}

function vkVideoFor(lessonId) {
  if (typeof LESSON_VIDEOS === "undefined" || !LESSON_VIDEOS) return null;
  const v = LESSON_VIDEOS[lessonId];
  return v && /^[A-Za-z0-9_-]{11}$/.test(String(v.id || "")) ? v : null;
}
function vkVideoStart(v) {
  return Math.max(0, Math.floor(vkNum(v.start, 0)));
}
function vkVideoEnd(v) {
  const end = Math.floor(vkNum(v.end, 0));
  return end > vkVideoStart(v) ? end : 0;
}
function vkVideoClock(sec) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
function vkVideoWatchUrl(v) {
  const start = vkVideoStart(v);
  return `https://www.youtube.com/watch?v=${v.id}${start ? `&t=${start}s` : ""}`;
}
function vkVideoIframe(v) {
  const start = vkVideoStart(v);
  const end = vkVideoEnd(v);
  return `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?start=${start}${end ? `&end=${end}` : ""}&autoplay=1&rel=0" title="${vkAttr(v.title || "Video")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
}
/* YouTube embeds need a referrer, which a page opened from disk (file://) cannot send: play on youtube.com instead. */
function vkVideoCanEmbed() {
  return !(typeof location !== "undefined" && location.protocol === "file:");
}
function vkRenderVideo(lessonId, video) {
  const v = video || vkVideoFor(lessonId);
  if (!v) return "";
  const key = `video/${lessonId}`;
  VK_SPECS[key] = v;
  // a video plays only after a click on this visit; vkSwapHtml keeps a playing one alive across re-renders
  const st = VK_STATE[key];
  const start = vkVideoStart(v);
  const end = vkVideoEnd(v);
  const mins = vkNum(v.minutes, 0);
  const watch = mins > 0 ? `${vkEsc(mins)} min${start ? ` from ${vkVideoClock(start)}` : ""}` : start ? `from ${vkVideoClock(start)}` : "";
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const url = vkVideoWatchUrl(v);
  const embed = vkVideoCanEmbed();
  return `<section class="vk-video" data-vk-key="${vkAttr(key)}" id="sec-video">
    <div class="vk-video-frame">${st && st.playing && embed ? vkVideoIframe(v) : `
      <button type="button" class="vk-video-facade${offline ? " is-broken" : ""}" data-vk-act="video-play" data-focus-key="${vkAttr(`vk:${key}:play`)}" aria-label="${embed ? "Play video" : "Open video on YouTube (new tab)"}: ${vkAttr(v.title)} (${vkAttr(v.channel)})">
        <span class="vk-video-fallback" aria-hidden="true"><strong>${vkEsc(v.title)}</strong><span>${vkEsc(v.channel)}</span></span>
        ${offline ? "" : `<img class="vk-video-thumb" src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`}
        <span class="vk-video-play">${vkIcon("play")}</span>
        ${watch ? `<span class="vk-video-dur">${watch}</span>` : ""}
      </button>`}
    </div>
    <div class="vk-video-meta">
      <span class="vk-eyebrow">${vkIcon("video")}Watch${watch ? ` · ${watch}` : ""}${end ? ` to ${vkVideoClock(end)}` : ""}</span>
      <h3 class="vk-video-title">${vkEsc(v.title)}</h3>
      <p class="vk-video-ch">${vkEsc(v.channel)} · YouTube</p>
      ${v.why ? `<p class="vk-video-why">${vkInline(v.why)}</p>` : ""}
      <p class="vk-video-note"><a class="vk-video-link" href="${vkAttr(url)}" target="_blank" rel="noopener noreferrer">${vkIcon("external")}Open on YouTube</a><span>${embed ? "The player loads only when you press play." : "Opens in a new tab (videos cannot play inside a page opened from a file)."}</span></p>
    </div>
  </section>`;
}
/* Call when the page shows a lesson. Moving to another lesson forgets "playing" videos, so coming back shows the
   play button again instead of auto-starting the clip with sound. */
let VK_CUR_LESSON = null;
function vkEnterLesson(lessonId) {
  const id = String(lessonId ?? "");
  if (id === VK_CUR_LESSON) return;
  VK_CUR_LESSON = id;
  Object.keys(VK_STATE).forEach(k => { if (k.startsWith("video/")) delete VK_STATE[k]; });
}
/* Thumbnail failed to load (offline, blocked): show the neutral title card instead. */
function vkOnImgError(e) {
  const t = e.target;
  if (!t || !t.classList || !t.classList.contains("vk-video-thumb")) return;
  const btn = t.closest(".vk-video-facade");
  if (btn) btn.classList.add("is-broken");
  t.remove();
}

/* Swap new page HTML into `container` without destroying a playing video. Moving an <iframe> in the DOM reloads
   it, so instead of moving the live player we keep it in place and rebuild everything around it. Falls back to a
   plain innerHTML swap when no video is playing or the page structure changed. */
function vkSwapHtml(container, html) {
  if (!container) return;
  const live = container.querySelector ? container.querySelector(".vk-video iframe") : null;
  const oldSec = live && typeof live.closest === "function" ? live.closest(".vk-video") : null;
  if (!oldSec || typeof document === "undefined" || !document.createElement) { container.innerHTML = html; return; }
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  if (!tpl.content) { container.innerHTML = html; return; }
  const key = oldSec.getAttribute("data-vk-key");
  const newSec = Array.from(tpl.content.querySelectorAll(".vk-video")).find(n => n.getAttribute("data-vk-key") === key);
  const chain = (top, leaf) => { const c = []; for (let n = leaf; n && n !== top; n = n.parentNode) c.unshift(n); return c; };
  const oldChain = newSec ? chain(container, oldSec) : [];
  const newChain = newSec ? chain(tpl.content, newSec) : [];
  const same = newSec && oldChain.length === newChain.length && oldChain.every((n, i) => n.nodeName === newChain[i].nodeName);
  if (!same) { container.innerHTML = html; return; }
  let oldParent = container;
  let newParent = tpl.content;
  for (let i = 0; i < oldChain.length; i++) {
    const keepOld = oldChain[i];
    const keepNew = newChain[i];
    Array.from(oldParent.childNodes).forEach(n => { if (n !== keepOld) n.remove(); });
    const kids = Array.from(newParent.childNodes);
    const at = kids.indexOf(keepNew);
    kids.slice(0, at).forEach(n => oldParent.insertBefore(n, keepOld));
    kids.slice(at + 1).forEach(n => oldParent.appendChild(n));
    if (i < oldChain.length - 1 && keepOld.attributes && keepNew.attributes) {
      Array.from(keepOld.attributes).forEach(a => { if (!keepNew.hasAttribute(a.name)) keepOld.removeAttribute(a.name); });
      Array.from(keepNew.attributes).forEach(a => keepOld.setAttribute(a.name, a.value));
    }
    oldParent = keepOld;
    newParent = keepNew;
  }
}

/* ====================================================== events & mount */

let VK_RO = null;
const VK_OBSERVED = new Set();
let VK_FIT_RO = null;
const VK_FIT_OBSERVED = new Set();

/* Layout checks that need real sizes: a table that overflows its frame gets a right-edge fade + swipe hint;
   a horizontal-layers segment shows its label only when the whole label fits. */
function vkFitCheck(el) {
  if (!el || !el.classList) return;
  if (el.classList.contains("vk-table-wrap")) {
    const outer = el.parentElement;
    if (!outer) return;
    const over = el.scrollWidth > el.clientWidth + 2;
    const tf = over && el.closest ? el.closest(".vk-tf:not(.vk-tf--stack)") : null;
    if (tf && tf.offsetWidth > 0 && getComputedStyle(tf).gridTemplateColumns.split(" ").length > 1) {
      // side by side and clipped: stack this transform (remembered across re-renders) and measure again
      tf.classList.add("vk-tf--stack");
      const k = tf.getAttribute("data-vk-tf");
      if (k) VK_STATE[`${k}#stack`] = true;
      vkFitCheck(el);
      return;
    }
    outer.classList.toggle("is-scroll", over);
    outer.classList.toggle("at-end", !over || el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    outer.classList.toggle("at-start", el.scrollLeft <= 2);
  } else if (el.classList.contains("vk-hbar")) {
    el.querySelectorAll(".vk-hseg").forEach(seg => {
      seg.classList.remove("is-short", "is-num");
      const lb = seg.querySelector(".vk-hseg-label");
      if (!lb || !(lb.scrollWidth > lb.clientWidth + 1 || lb.clientWidth < 24)) return;
      const sh = seg.querySelector(".vk-hseg-short");
      if (sh) {
        seg.classList.add("is-short");
        if (!(sh.scrollWidth > sh.clientWidth + 1 || sh.clientWidth < 16)) return;
        seg.classList.remove("is-short");
      }
      seg.classList.add("is-num");
    });
  }
}
function vkFitAll(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  if (!VK_FIT_RO && typeof ResizeObserver === "function") {
    VK_FIT_RO = new ResizeObserver(entries => entries.forEach(en => vkFitCheck(en.target)));
  }
  if (VK_FIT_RO) VK_FIT_OBSERVED.forEach(el => { if (!el.isConnected) { VK_FIT_RO.unobserve(el); VK_FIT_OBSERVED.delete(el); } });
  root.querySelectorAll(".vk-table-wrap, .vk-hbar").forEach(el => {
    vkFitCheck(el);
    if (VK_FIT_RO && !VK_FIT_OBSERVED.has(el)) { VK_FIT_RO.observe(el); VK_FIT_OBSERVED.add(el); }
  });
}

function vkEnsureDefs() {
  if (typeof document === "undefined" || typeof document.getElementById !== "function" || !document.body || typeof document.body.insertAdjacentHTML !== "function") return;
  if (document.getElementById("vk-defs")) return;
  const mk = (id, cls) => `<marker id="${id}" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="vk-mk ${cls}" d="M0.6 0.9 L9.4 5 L0.6 9.1 Z"/></marker>`;
  const big = (id, cls) => `<marker id="${id}" viewBox="0 0 10 10" refX="8.4" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="vk-mk ${cls}" d="M0.6 0.9 L9.4 5 L0.6 9.1 Z"/></marker>`;
  document.body.insertAdjacentHTML("beforeend", `<svg id="vk-defs" aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs>
    ${mk("vk-arrow", "vk-mk-line")}${big("vk-arrow-on", "vk-mk-primary")}
    ${VK_TONES.map(t => mk(`vk-arrow-${t}`, `vk-mk-${t}`)).join("")}
  </defs></svg>`);
}

function vkMount(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  vkEnsureDefs();
  if (!VK_RO && typeof ResizeObserver === "function") {
    VK_RO = new ResizeObserver(entries => {
      entries.forEach(en => {
        const fig = en.target.closest ? en.target.closest(".vk-k-flow") : null;
        if (fig && fig.isConnected) vkDrawFlow(fig);
      });
    });
  }
  if (VK_RO) {
    VK_OBSERVED.forEach(el => { if (!el.isConnected) { VK_RO.unobserve(el); VK_OBSERVED.delete(el); } });
  }
  const flows = [];
  if (typeof root.matches === "function" && root.matches(".vk-k-flow")) flows.push(root);
  root.querySelectorAll(".vk-k-flow").forEach(f => flows.push(f));
  flows.forEach(f => {
    vkDrawFlow(f);
    const stage = f.querySelector(".vk-flow-stage");
    if (VK_RO && stage && !VK_OBSERVED.has(stage)) { VK_RO.observe(stage); VK_OBSERVED.add(stage); }
  });
  vkFitAll(root.parentElement || root);
}

function vkRerender(key) {
  const el = vkFind(key);
  const v = VK_SPECS[key];
  if (!el || !v || typeof el.insertAdjacentHTML !== "function") return;
  const active = document.activeElement;
  const fk = active && active.getAttribute ? active.getAttribute("data-focus-key") : null;
  const parent = el.parentElement;
  el.insertAdjacentHTML("afterend", renderVisual(v, key, VK_OPTS[key] || {}));
  const fresh = el.nextElementSibling;
  el.remove();
  vkMount(fresh || parent);
  if (fk) {
    const all = document.querySelectorAll("[data-focus-key]");
    for (const n of all) if (n.getAttribute("data-focus-key") === fk) { n.focus({ preventScroll: true }); break; }
  }
}

function vkCopy(text, btn) {
  if (typeof copyPayload === "function") { copyPayload(text, btn); return; }
  if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
}

function vkOnClick(e) {
  const t = e.target;
  if (!t || typeof t.closest !== "function") return;
  const sum = t.closest("summary");
  if (sum && sum.parentElement && sum.parentElement.hasAttribute("data-vk-fold")) {
    const d = sum.parentElement;
    VK_OPEN[d.getAttribute("data-vk-fold")] = !d.open;
  }
  const btn = t.closest("[data-vk-act]");
  if (!btn || btn.disabled) return;
  const act = btn.getAttribute("data-vk-act");
  if (act === "sim-input") return;
  const host = btn.closest("[data-vk-key]");
  const key = host ? host.getAttribute("data-vk-key") : null;
  if (!key) return;
  const st = VK_STATE[key];
  switch (act) {
    case "flow-prev": vkFlowStop(key); vkFlowGo(key, ((st && st.step) || 0) - 1); break;
    case "flow-next": {
      vkFlowStop(key);
      const m = vkFlowModel(VK_SPECS[key] || {});
      const cur = (st && st.step) || 0;
      vkFlowGo(key, cur >= m.steps.length - 1 ? 0 : cur + 1);
      break;
    }
    case "flow-dot": vkFlowStop(key); vkFlowGo(key, +btn.getAttribute("data-i")); break;
    case "flow-play": vkFlowTogglePlay(key); break;
    case "flow-node": {
      const m = vkFlowModel(VK_SPECS[key] || {});
      const id = btn.getAttribute("data-node");
      let best = -1;
      let bestSize = Infinity;
      m.steps.forEach((s, i) => {
        const f = Array.isArray(s.focus) ? s.focus.map(String) : [];
        if (f.includes(id) && f.length < m.ids.length && f.length < bestSize) { best = i; bestSize = f.length; }
      });
      if (best >= 0) { vkFlowStop(key); vkFlowGo(key, best); }
      break;
    }
    case "sim-preset": {
      const v = VK_SPECS[key];
      const p = v && Array.isArray(v.presets) ? v.presets[+btn.getAttribute("data-i")] : null;
      if (!p || !p.values) break;
      const s = vkSimState(v, key);
      vkSimInputs(v).forEach(inp => {
        if (p.values[inp.key] !== undefined) s.vals[inp.key] = vkClamp(vkNum(p.values[inp.key], s.vals[inp.key]), vkNum(inp.min, 0), vkNum(inp.max, 100));
      });
      vkSimPatch(key);
      break;
    }
    case "sc-tab": {
      const s = vkState(key, { i: 0 });
      s.i = +btn.getAttribute("data-i");
      vkRerender(key);
      break;
    }
    case "cls-pick": {
      const s = vkState(key, () => ({ placed: {}, sel: null, last: null }));
      s.sel = +btn.getAttribute("data-i");
      vkRerender(key);
      const cur = vkFind(key);
      const first = cur && cur.querySelector(".vk-choice");
      if (first) first.focus({ preventScroll: true });
      break;
    }
    case "cls-drop": {
      const s = vkState(key, () => ({ placed: {}, sel: null, last: null }));
      if (s.sel === null || s.sel === undefined) break;
      s.placed[s.sel] = btn.getAttribute("data-b");
      s.last = s.sel;
      s.sel = null;
      vkRerender(key);
      {
        const v = VK_SPECS[key] || {};
        const it = Array.isArray(v.items) ? v.items[s.last] : null;
        const b = (Array.isArray(v.buckets) ? v.buckets : []).find(x => it && String(x.id) === String(it.bucket));
        if (it) vkAnnounce(`${String(s.placed[s.last]) === String(it.bucket) ? "Right." : `Not quite: it belongs in ${b ? b.label : it.bucket}.`} ${it.why || ""}`);
      }
      const cur = vkFind(key);
      const first = cur && (cur.querySelector(".vk-choice") || cur.querySelector('[data-vk-act="cls-reset"]'));
      if (first) first.focus({ preventScroll: true });
      break;
    }
    case "cls-reset":
      VK_STATE[key] = { placed: {}, sel: null, last: null };
      vkRerender(key);
      break;
    case "video-play": {
      const v = VK_SPECS[key];
      const frame = host.querySelector(".vk-video-frame");
      if (!v || !frame) break;
      if (!vkVideoCanEmbed()) {
        if (typeof window !== "undefined" && window.open) window.open(vkVideoWatchUrl(v), "_blank", "noopener");
        break;
      }
      VK_STATE[key] = { playing: true };
      frame.innerHTML = vkVideoIframe(v);
      break;
    }
    case "svg-zoom": {
      // only on small screens, where the "Tap to enlarge" button is visible
      const fig = btn.closest(".vk-k-svg") || host;
      const zb = fig && fig.querySelector(".vk-svg-zoom");
      if (!zb || zb.offsetParent === null) break;
      vkOpenSvgZoom(key, zb);
      break;
    }
    case "code-copy": {
      const v = VK_SPECS[key];
      if (v) vkCopy(String(v.code ?? ""), btn);
      break;
    }
  }
}

function vkOnInput(e) {
  const t = e.target;
  if (!t || typeof t.getAttribute !== "function" || t.getAttribute("data-vk-act") !== "sim-input") return;
  const host = t.closest("[data-vk-key]");
  const key = host && host.getAttribute("data-vk-key");
  const v = key && VK_SPECS[key];
  if (!v) return;
  const st = vkSimState(v, key);
  st.vals[t.getAttribute("data-k")] = Number(t.value);
  vkSimPatch(key);
}

function vkOnKey(e) {
  const t = e.target;
  if (!t || typeof t.closest !== "function") return;
  const isTab = t.getAttribute && t.getAttribute("role") === "tab";
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && !(isTab && (e.key === "Home" || e.key === "End"))) return;
  if (t.matches && t.matches('input, textarea, select, [role="tab"] ~ input')) return;
  if (t.getAttribute("role") === "tab") {
    const host = t.closest("[data-vk-key]");
    const key = host && host.getAttribute("data-vk-key");
    const v = key && VK_SPECS[key];
    if (!v || !Array.isArray(v.options)) return;
    e.preventDefault();
    const s = vkState(key, { i: 0 });
    const n = v.options.length;
    s.i = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (s.i + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
    vkRerender(key);
    const fresh = vkFind(key);
    const tab = fresh && fresh.querySelector(`[role="tab"][data-i="${s.i}"]`);
    if (tab) tab.focus({ preventScroll: true });
    return;
  }
  const ctrl = t.closest(".vk-flow-ctrl, .vk-flow-nodes");
  if (!ctrl) return;
  const host = ctrl.closest("[data-vk-key]");
  const key = host && host.getAttribute("data-vk-key");
  if (!key) return;
  e.preventDefault();
  vkFlowStop(key);
  vkFlowGo(key, ((VK_STATE[key] && VK_STATE[key].step) || 0) + (e.key === "ArrowRight" ? 1 : -1));
}

if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("click", vkOnClick);
  document.addEventListener("input", vkOnInput);
  document.addEventListener("keydown", vkOnKey);
  document.addEventListener("error", vkOnImgError, true);
  document.addEventListener("scroll", e => {
    const t = e.target;
    if (t && t.classList && t.classList.contains("vk-table-wrap")) vkFitCheck(t);
  }, true);
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
    document.fonts.ready.then(() => { if (document.body) vkMount(document.body); });
  }
}

/* ================================================== kit gallery (#view=kit) */

const VK_SAMPLE_SVG_SIMPLE = `<svg viewBox='0 0 720 220' xmlns='http://www.w3.org/2000/svg'>
  <rect class='vk-paper' x='24' y='56' width='196' height='108' rx='16'/>
  <text class='vk-t' x='122' y='102' text-anchor='middle' font-size='18' font-weight='700'>Question</text>
  <text class='vk-t-muted' x='122' y='128' text-anchor='middle' font-size='14'>Revenue last month?</text>
  <path class='vk-arrow' d='M228 110 H 292'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='300' y='50' width='150' height='120' rx='60' stroke-width='2'/>
  <text class='vk-t-violet' x='375' y='104' text-anchor='middle' font-size='18' font-weight='700'>Claude</text>
  <text class='vk-t-muted' x='375' y='128' text-anchor='middle' font-size='14'>writes SQL</text>
  <path class='vk-arrow' d='M458 110 H 522'/>
  <rect class='vk-f-soft-good vk-s-good' x='530' y='56' width='166' height='108' rx='16' stroke-width='2'/>
  <text class='vk-t-good' x='613' y='102' text-anchor='middle' font-size='18' font-weight='700'>$412,300</text>
  <text class='vk-t-muted' x='613' y='128' text-anchor='middle' font-size='14'>computed by DB</text>
</svg>`;

const VK_SAMPLE_SVG_RICH = `<svg viewBox='0 0 720 300' xmlns='http://www.w3.org/2000/svg'>
  <text class='vk-t' x='40' y='40' font-size='17' font-weight='700'>One request inside a 200K-token context window</text>
  <path class='vk-s-good' d='M44 84 V72 H 362 V84' fill='none' stroke-width='2.5'/>
  <text class='vk-t-good' x='203' y='64' text-anchor='middle' font-size='14' font-weight='700'>cached prefix (reused)</text>
  <rect class='vk-paper' x='36' y='92' width='648' height='72' rx='14'/>
  <rect class='vk-f-soft-violet vk-s-violet' x='44' y='100' width='70' height='56' rx='9'/>
  <rect class='vk-f-soft-teal vk-s-teal' x='118' y='100' width='60' height='56' rx='9'/>
  <rect class='vk-f-soft-info vk-s-info' x='182' y='100' width='180' height='56' rx='9'/>
  <rect class='vk-f-soft-warn vk-s-warn' x='366' y='100' width='120' height='56' rx='9'/>
  <rect class='vk-f-soft-neutral' x='490' y='100' width='186' height='56' rx='9' stroke-dasharray='5 5' stroke-width='1.5'/>
  <text class='vk-t-violet' x='79' y='133' text-anchor='middle' font-size='13' font-weight='700'>System</text>
  <text class='vk-t-teal' x='148' y='133' text-anchor='middle' font-size='13' font-weight='700'>Tools</text>
  <text class='vk-t-info' x='272' y='133' text-anchor='middle' font-size='14' font-weight='700'>Documents</text>
  <text class='vk-t-warn' x='426' y='133' text-anchor='middle' font-size='14' font-weight='700'>Chat so far</text>
  <text class='vk-t-muted' x='583' y='133' text-anchor='middle' font-size='14'>free space</text>
  <path class='vk-line' d='M426 164 V 200'/>
  <text class='vk-t' x='426' y='222' text-anchor='middle' font-size='14' font-weight='600'>Grows every turn</text>
  <text class='vk-t-muted' x='426' y='242' text-anchor='middle' font-size='13'>old turns crowd out room</text>
  <path class='vk-arrow' d='M640 236 C 640 206, 610 196, 600 172'/>
  <text class='vk-t-primary' x='640' y='262' text-anchor='middle' font-size='14' font-weight='700'>Room for the answer</text>
  <circle class='vk-f-primary' cx='60' cy='232' r='6'/>
  <text class='vk-t-muted' x='74' y='237' font-size='13'>Sizes are illustrative</text>
</svg>`;

const VK_SAMPLES = [
  {
    id: "flow-row", label: "flow · row (simple)",
    about: "Step-through diagram. Next/Back/Play move a highlight across the nodes; the narration line explains each step. On phones the row turns vertical.",
    visual: {
      kind: "flow", layout: "row", title: "How a prompt becomes an answer",
      nodes: [
        { id: "p", label: "Your prompt", sub: "Plain text in", icon: "message", tone: "info" },
        { id: "t", label: "Tokens", sub: "Text cut into pieces", icon: "split", tone: "violet" },
        { id: "m", label: "Model", sub: "Scores next token", icon: "brain", tone: "primary" },
        { id: "a", label: "Answer", sub: "Streamed back out", icon: "sparkle", tone: "good" }
      ],
      steps: [
        { focus: ["p", "t", "m", "a"], say: "Text goes in, text comes out, built one token at a time." },
        { focus: ["p"], say: "You send a prompt, for example: `Total revenue by month?`" },
        { focus: ["p", "t"], say: "A tokenizer cuts the text into tokens: small chunks, often parts of words." },
        { focus: ["t", "m"], say: "The model reads every token so far and scores each possible next token." },
        { focus: ["m", "a"], say: "It picks one, adds it to the text, and repeats until the answer is finished." }
      ]
    }
  },
  {
    id: "flow-loop", label: "flow · loop (rich, labeled edges)",
    about: "layout:'loop' places nodes on a ring with curved arrows (last node returns to the first). Edge labels and a detail line per step.",
    visual: {
      kind: "flow", layout: "loop", title: "The tool-use loop",
      nodes: [
        { id: "ctx", label: "Read context", sub: "Messages + tool list", icon: "brain", tone: "primary" },
        { id: "call", label: "Request a tool", sub: "stop_reason: tool_use", icon: "bolt", tone: "violet" },
        { id: "run", label: "Your code runs it", sub: "SQL, Python, search", icon: "terminal", tone: "teal" },
        { id: "res", label: "Send the result", sub: "a tool_result block", icon: "document", tone: "info" }
      ],
      edges: [
        { from: "ctx", to: "call", label: "needs data" },
        { from: "call", to: "run", label: "JSON input" },
        { from: "run", to: "res", label: "exact output" },
        { from: "res", to: "ctx", label: "next turn" }
      ],
      steps: [
        { focus: ["ctx", "call", "run", "res"], say: "An agent is a model inside a loop: read, ask for a tool, get the result, repeat." },
        { focus: ["ctx"], say: "Claude reads the conversation plus the list of tools you described.", detail: "Each tool has a `name`, a `description` and an `input_schema`." },
        { focus: ["ctx", "call"], say: "Instead of guessing a number, it asks for a tool and pauses.", detail: "The response ends with `stop_reason: \"tool_use\"`." },
        { focus: ["call", "run"], say: "Your code, not the model, runs the query and gets the exact answer." },
        { focus: ["run", "res"], say: "You send the output back as a `tool_result` block that names the `tool_use_id`." },
        { focus: ["res", "ctx"], say: "Claude reads the result, then calls another tool or writes the final answer." }
      ],
      caption: "The loop ends when Claude replies without asking for a tool (stop_reason: end_turn)."
    }
  },
  {
    id: "flow-stack", label: "flow · stack (with a back edge)",
    about: "layout:'stack' is a vertical pipeline. Custom edges can point backwards; they are routed down the right side.",
    visual: {
      kind: "flow", layout: "stack", title: "Check before you report",
      nodes: [
        { id: "q", label: "Draft the query", sub: "Claude writes SQL", icon: "pencil", tone: "info" },
        { id: "r", label: "Run it", sub: "Database returns rows", icon: "database", tone: "teal" },
        { id: "c", label: "Check totals", sub: "Compare to a known number", icon: "scale", tone: "warn" },
        { id: "s", label: "Report", sub: "Only after checks pass", icon: "flag", tone: "good" }
      ],
      edges: [
        { from: "q", to: "r" }, { from: "r", to: "c" },
        { from: "c", to: "s", label: "match" },
        { from: "c", to: "q", label: "mismatch" }
      ],
      steps: [
        { focus: ["q", "r", "c", "s"], say: "Never ship a number you have not checked against something you trust." },
        { focus: ["q", "r"], say: "Claude drafts the SQL and the database runs it. The math is exact." },
        { focus: ["r", "c"], say: "Compare the result to a known total, such as last month's finance report." },
        { focus: ["c", "q"], say: "If it does not match, go back and fix the query (often a join problem)." },
        { focus: ["c", "s"], say: "Only when the check passes do you report the number." }
      ]
    }
  },
  {
    id: "compare", label: "compare",
    about: "Side-by-side bad vs good. Each side's body can be any non-interactive kind.",
    visual: {
      kind: "compare", title: "Ask for the math, or ask for code?",
      left: { label: "Avoid", tone: "bad", title: "Paste rows, ask for a median", body: { kind: "text", text: "Here are 1,200 invoice amounts: 1,204.50, 88.10, 3,410.00, ... What is the median?", tone: "bad" }, note: "The digits are predicted, not computed." },
      right: { label: "Do this", tone: "good", title: "Ask for code that computes it", body: { kind: "code", lang: "python", code: "import pandas as pd\ndf = pd.read_csv(\"invoices.csv\")\nprint(df[\"amount\"].median())", notes: [] }, note: "Exact answer, every time." },
      verdict: "Let Claude write the code. Let the computer do the math."
    }
  },
  {
    id: "table", label: "table",
    about: "Small data table (8 rows, 6 columns max). Highlight whole rows or single cells with a tone and a tag.",
    visual: {
      kind: "table", title: "One order, three copies",
      columns: ["order_id", "item", "order_total"],
      rows: [[1001, "Mug", "$50"], [1001, "Tea", "$50"], [1001, "Spoon", "$50"], [1002, "Pen", "$20"]],
      highlight: [{ row: 0, tone: "bad", tag: "copy 1" }, { row: 1, tone: "bad", tag: "copy 2" }, { row: 2, tone: "bad", tag: "copy 3" }, { row: 3, col: 2, tone: "good", tag: "counted once" }],
      note: "SUM(order_total) gives $170, but the real revenue is $50 + $20 = $70."
    }
  },
  {
    id: "transform", label: "transform",
    about: "Before, operation, after: data changing shape. Before/after can be table, io or text.",
    visual: {
      kind: "transform", title: "What a join does to your rows",
      before: { kind: "table", columns: ["order_id", "total"], rows: [[1001, "$50"], [1002, "$20"]] },
      op: { label: "JOIN order_items", sub: "1 order, many items", icon: "merge" },
      after: { kind: "table", columns: ["order_id", "item", "total"], rows: [[1001, "Mug", "$50"], [1001, "Tea", "$50"], [1001, "Spoon", "$50"], [1002, "Pen", "$20"]], highlight: [{ row: 0, col: 2, tone: "bad" }, { row: 1, col: 2, tone: "bad" }, { row: 2, col: 2, tone: "bad", tag: "3 copies" }] },
      caption: "2 rows went in, 4 rows came out. Summing total now double counts."
    }
  },
  {
    id: "cards", label: "cards",
    about: "2 to 5 picture cards with an icon, optional tag, 0-5 meters and up to 3 short points.",
    visual: {
      kind: "cards", title: "Pick the right model size",
      items: [
        { icon: "bolt", title: "Haiku", tag: "fast", tone: "teal", meters: [{ label: "Speed", value: 5 }, { label: "Low cost", value: 5 }, { label: "Depth", value: 2 }], points: ["Bulk tagging and routing", "Short, simple tasks"] },
        { icon: "scale", title: "Sonnet", tag: "balanced", tone: "primary", meters: [{ label: "Speed", value: 4 }, { label: "Low cost", value: 3 }, { label: "Depth", value: 4 }], points: ["Everyday coding and analysis", "Good default choice"] },
        { icon: "brain", title: "Opus", tag: "deepest", tone: "violet", meters: [{ label: "Speed", value: 2 }, { label: "Low cost", value: 1 }, { label: "Depth", value: 5 }], points: ["Hardest multi-step problems", "Worth it for big decisions"] }
      ]
    }
  },
  {
    id: "layers-v", label: "layers · vertical",
    about: "Stacked blocks (top to bottom). size = relative height. Brackets mark a range of layers.",
    visual: {
      kind: "layers", title: "Order your prompt for caching",
      items: [
        { label: "Tool definitions", sub: "Same every call", tone: "teal" },
        { label: "System prompt", sub: "Rules and role", tone: "violet" },
        { label: "Reference docs", sub: "Schema, policies", tone: "info", size: 2 },
        { label: "Examples", sub: "2-3 worked answers", tone: "primary" },
        { label: "User question", sub: "Different every time", tone: "warn", tag: "dynamic" }
      ],
      brackets: [{ from: 0, to: 3, label: "cached prefix", tone: "good" }, { from: 4, to: 4, label: "not cached", tone: "warn" }],
      caption: "Put what never changes first. Anything after the first change cannot be reused from cache."
    }
  },
  {
    id: "layers-h", label: "layers · horizontal",
    about: "orientation:'horizontal' draws one proportional bar (a budget) with a legend underneath.",
    visual: {
      kind: "layers", orientation: "horizontal", title: "Where a context window goes",
      items: [
        { label: "System", short: "Sys", sub: "4K", size: 4, tone: "violet" },
        { label: "Tools", short: "Tools", sub: "6K", size: 6, tone: "teal" },
        { label: "Documents", sub: "110K", size: 110, tone: "info" },
        { label: "Chat history", sub: "40K", size: 40, tone: "warn" },
        { label: "Free", sub: "40K left", size: 40, tone: "neutral", tag: "for the answer" }
      ],
      brackets: [{ from: 0, to: 2, label: "stable, cacheable", tone: "good" }],
      caption: "Example split of a 200K-token window."
    }
  },
  {
    id: "bars", label: "bars",
    about: "Quantitative bars. unit '$' (or another currency) is shown as a prefix; anything else as a suffix.",
    visual: {
      kind: "bars", unit: "$", title: "Input price per 1M tokens ($3 base)",
      items: [
        { label: "Normal input", value: 3, tone: "neutral" },
        { label: "Cache write (5 min)", value: 3.75, tone: "warn", note: "1.25x, paid once" },
        { label: "Cache read", value: 0.3, tone: "good", note: "0.1x, every reuse" }
      ],
      caption: "Cache writes (5-minute lifetime) cost 1.25x the base input price; cache reads cost 0.1x."
    }
  },
  {
    id: "code", label: "code",
    about: "Short annotated code (25 lines max). Numbered markers sit in the gutter; notes are listed below.",
    visual: {
      kind: "code", lang: "sql", title: "Revenue without the fan-out",
      code: "-- Revenue per month, safe from join fan-out\nWITH order_totals AS (\n  SELECT order_id, SUM(price * qty) AS revenue\n  FROM order_items\n  GROUP BY order_id\n)\nSELECT DATE_TRUNC('month', o.ordered_at) AS month,\n       SUM(t.revenue) AS revenue\nFROM orders o\nJOIN order_totals t ON t.order_id = o.order_id\nGROUP BY 1\nORDER BY 1;",
      notes: [
        { line: 2, text: "Collapse items to one row per order first.", tone: "info" },
        { line: 7, text: "Bucket each order by its month." },
        { line: 10, text: "One-to-one join, so nothing is counted twice.", tone: "good" }
      ]
    }
  },
  {
    id: "io", label: "io",
    about: "Input, process, output: a prompt and its answer, or a messy document and the JSON pulled from it.",
    visual: {
      kind: "io", title: "Messy text in, clean JSON out",
      input: { label: "Email text", text: "Hi team, invoice #4471 from Acme Corp is attached. Total due is $1,280.00, payable by March 3, 2025." },
      process: { label: "Extract fields", icon: "sparkle" },
      output: { label: "JSON", lang: "json", tone: "good", text: "{\n  \"invoice_id\": \"4471\",\n  \"vendor\": \"Acme Corp\",\n  \"total\": 1280.00,\n  \"due_date\": \"2025-03-03\"\n}" }
    }
  },
  {
    id: "sim-simple", label: "sim · simple",
    about: "Live calculator. Sliders feed safe expressions; outputs can turn good/bad with goodIf/badIf.",
    visual: {
      kind: "sim", title: "How a join inflates revenue",
      inputs: [
        { key: "orders", label: "Orders", min: 1, max: 20, step: 1, value: 10 },
        { key: "items", label: "Items per order", min: 1, max: 5, step: 1, value: 3 },
        { key: "price", label: "Order value ($)", min: 10, max: 200, step: 10, value: 50 }
      ],
      outputs: [
        { key: "actual", label: "True revenue", expr: "orders * price", prefix: "$", decimals: 0, tone: "good" },
        { key: "joined", label: "Sum after the join", expr: "orders * items * price", prefix: "$", decimals: 0, badIf: "> actual", goodIf: "== actual" },
        { label: "Overcounted by", expr: "joined / actual", unit: "×", decimals: 0, badIf: "> 1", goodIf: "== 1" }
      ],
      explain: "Each order is copied once per item, so its value is summed once per item."
    }
  },
  {
    id: "sim-rich", label: "sim · rich (presets + live bars)",
    about: "Outputs can reference earlier outputs by key, use ternaries and functions; bars and presets are optional.",
    visual: {
      kind: "sim", title: "Is prompt caching worth it?",
      inputs: [
        { key: "calls", label: "Calls that reuse the prefix", min: 1, max: 500, step: 1, value: 100 },
        { key: "prefix", label: "Prefix size", min: 2000, max: 100000, step: 1000, value: 20000, unit: "tokens" }
      ],
      outputs: [
        { key: "plain", label: "Without caching", expr: "calls * prefix / 1000000 * 3", prefix: "$", decimals: 2, tone: "neutral" },
        { key: "cached", label: "With caching", expr: "prefix / 1000000 * 3.75 + (calls - 1) * prefix / 1000000 * 0.3", prefix: "$", decimals: 2, tone: "teal" },
        { label: "You save", expr: "plain > 0 ? (1 - cached / plain) * 100 : 0", unit: "%", decimals: 0, goodIf: ">= 50", badIf: "< 0" }
      ],
      bars: [
        { label: "Without caching", expr: "plain", tone: "neutral", prefix: "$", decimals: 2 },
        { label: "With caching", expr: "cached", tone: "teal", prefix: "$", decimals: 2, badIf: "> plain" }
      ],
      presets: [{ label: "One-off call", values: { calls: 1 } }, { label: "Busy chatbot", values: { calls: 500, prefix: 50000 } }, { label: "Small doc", values: { calls: 20, prefix: 4000 } }],
      explain: "Uses a $3 per 1M-token input price. Cache writes cost 1.25x, cache reads 0.1x. Assumes every call lands inside the 5-minute cache window."
    }
  },
  {
    id: "scenarios", label: "scenarios",
    about: "Tabs that switch between 2-4 situations. Each option shows its own visual and verdict.",
    visual: {
      kind: "scenarios", title: "Where should the question go?", prompt: "Move the user's question and watch what gets cached.",
      options: [
        { label: "Question first", tone: "bad", verdict: "The prefix changes on every call, so nothing can be reused.", visual: { kind: "layers", items: [{ label: "User question", sub: "changes", tone: "warn" }, { label: "System prompt", tone: "violet" }, { label: "Reference docs", tone: "info", size: 2 }], brackets: [{ from: 0, to: 2, label: "cache miss", tone: "bad" }] } },
        { label: "Question last", tone: "good", verdict: "The stable part comes first, so it is read from cache at a tenth of the price.", visual: { kind: "layers", items: [{ label: "System prompt", tone: "violet" }, { label: "Reference docs", tone: "info", size: 2 }, { label: "User question", sub: "changes", tone: "warn" }], brackets: [{ from: 0, to: 1, label: "cache hit", tone: "good" }] } }
      ]
    }
  },
  {
    id: "classify", label: "classify",
    about: "Click-to-sort game. Each item shows instantly whether it landed in the right group, and why.",
    visual: {
      kind: "classify", title: "Model or tool?", prompt: "Who should do each job: the language model, or a deterministic tool?",
      buckets: [{ id: "model", label: "The model", tone: "violet" }, { id: "tool", label: "A tool or code", tone: "teal" }],
      items: [
        { text: "Sum 1,200 invoice amounts", bucket: "tool", why: "Exact arithmetic belongs in code or SQL." },
        { text: "Summarize a meeting transcript", bucket: "model", why: "Reading and condensing language is the model's strength." },
        { text: "Compute a median", bucket: "tool", why: "A statistic must be computed, not predicted." },
        { text: "Draft a SQL query", bucket: "model", why: "Writing code is language work; running it is the tool's job." },
        { text: "Count rows in a CSV", bucket: "tool", why: "Counting is deterministic; let pandas or SQL do it." },
        { text: "Rewrite an email politely", bucket: "model", why: "Tone and wording are language tasks." }
      ]
    }
  },
  {
    id: "text", label: "text",
    about: "A short callout, mostly used inside compare / transform bodies.",
    visual: { kind: "text", tone: "info", text: "A token is a small chunk of text. Common words are often one token; rare words split into several." }
  },
  {
    id: "svg-simple", label: "svg · simple",
    about: "Hand-drawn SVG using only kit classes, so it re-colors for dark mode and palettes.",
    visual: { kind: "svg", title: "Who does the math?", svg: VK_SAMPLE_SVG_SIMPLE, alt: "A question goes to Claude, which writes SQL; the database computes the exact total." }
  },
  {
    id: "svg-rich", label: "svg · rich",
    about: "Brackets, leader lines, a dashed area and an arrow with the global #vk-arrow marker.",
    visual: { kind: "svg", title: "Inside the context window", svg: VK_SAMPLE_SVG_RICH, alt: "A context window bar split into system, tools, documents, chat history and free space; the first three form a cached prefix." }
  }
];

function vkRenderGallery() {
  const toneSw = VK_TONES.map(t => `<div class="vk-gal-tone vk-tone-${t}"><span class="vk-gal-sw"><i class="s"></i><i class="f"></i></span><span class="vk-gal-tone-name">${t}</span><span class="vk-gal-tone-ink">Ink text</span></div>`).join("");
  const samples = VK_SAMPLES.map(s => `
    <section class="vk-gal-item" id="kit-${s.id}">
      <header class="vk-gal-head">
        <span class="vk-gal-kind">${vkEsc(s.label)}</span>
        ${VK_INTERACTIVE_KINDS.includes(s.visual.kind) ? `<span class="vk-tag vk-tone-primary">interactive</span>` : ""}
      </header>
      <p class="vk-gal-about">${vkInline(s.about)}</p>
      ${renderVisual(s.visual, `kit/${s.id}`)}
    </section>`).join("");
  const video = (typeof LESSON_VIDEOS !== "undefined" && LESSON_VIDEOS && Object.keys(LESSON_VIDEOS).length)
    ? (() => { const k = Object.keys(LESSON_VIDEOS)[0]; return vkRenderVideo(`kit-${k}`, LESSON_VIDEOS[k]); })()
    : `<p class="vk-gal-about">No LESSON_VIDEOS defined yet.</p>`;
  return `
    <div class="vk-gallery">
      <header class="vk-gal-hero">
        <span class="vk-eyebrow">${vkIcon("layers")}Internal · Visual Kit v1</span>
        <h1>Visual Kit gallery</h1>
        <p>Every Visual kind from <code>docs/VISUAL_CONTRACT.md</code>, rendered with real sample data. Toggle dark mode and palettes in the top bar to check colors. Lesson data lives in <code>src/data/visual_lessons/m1.js</code> and friends.</p>
        <nav class="vk-gal-index" aria-label="Kinds">${VK_SAMPLES.map(s => `<a href="#kit-${s.id}">${vkEsc(s.label.split(" · ")[0])}${s.label.includes(" · ") ? `<small>${vkEsc(s.label.split(" · ")[1])}</small>` : ""}</a>`).join("")}<a href="#kit-parts">lesson parts</a></nav>
      </header>
      <section class="vk-gal-item"><header class="vk-gal-head"><span class="vk-gal-kind">tones</span></header>
        <p class="vk-gal-about">The 9 semantic tones. <code>primary</code> follows the selected palette. Use <code>good</code>/<code>bad</code> only for right/wrong.</p>
        <div class="vk-gal-tones">${toneSw}</div>
      </section>
      ${samples}
      <section class="vk-gal-item" id="kit-parts">
        <header class="vk-gal-head"><span class="vk-gal-kind">lesson parts</span></header>
        <p class="vk-gal-about">Jargon buster (<code>terms</code>), the details fold, the video facade and the recap tiles.</p>
        ${vkRenderTerms([{ term: "token", plain: "a small chunk of text the model reads" }, { term: "context window", plain: "everything the model can see at once" }, { term: "tool call", plain: "the model asking your code to run something" }], "kit/terms")}
        <div style="height:16px"></div>
        ${vkFold({ key: "kit/fold", summary: "Read the details", hint: "2 min read", body: "<p>Original lesson prose appears here, folded, so the page stays visual-first. <strong>Show all text</strong> opens every fold.</p>" })}
        <div style="height:16px"></div>
        ${video}
        <div style="height:16px"></div>
        ${vkRenderRecap([{ icon: "brain", text: "Models predict tokens; they do not calculate." }, { icon: "terminal", text: "Send math to code or SQL tools." }, { icon: "check", text: "Check totals before you report them." }], "kit-recap")}
      </section>
    </div>`;
}
