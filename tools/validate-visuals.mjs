#!/usr/bin/env node
/*
 * tools/validate-visuals.mjs: lint VISUAL_LESSONS (and LESSON_VIDEOS) against docs/VISUAL_CONTRACT.md.
 *
 * Usage:
 *   node tools/validate-visuals.mjs                    # all lessons + kit samples
 *   node tools/validate-visuals.mjs --lessons 1.1,1.2  # only these lessons
 *   node tools/validate-visuals.mjs --quiet            # hide warnings, show errors only
 *   node tools/validate-visuals.mjs --strict           # warnings also fail (exit 1)
 *
 * Loads the same files build.mjs bundles (icons, curriculum, visual_lessons/_init.js then m1..m10,
 * lesson_videos.js, visual_kit.js) into one node:vm context, so sim expressions are parsed with the
 * exact parser the site uses. ERRORS = structural problems that break or mislead the page (exit 1).
 * WARNINGS = style limits from the contract (word counts, counts of items).
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i > -1 && argv[i + 1] !== undefined && !argv[i + 1].startsWith("--") ? argv[i + 1] : def;
};
const flag = name => argv.includes(`--${name}`);
const QUIET = flag("quiet");
const STRICT = flag("strict");
const onlyLessons = (opt("lessons", "") || "").split(",").map(s => s.trim()).filter(Boolean);

/* ---------------------------------------------------------------- load */
const listDir = (rel, re) => {
  const dir = path.join(ROOT, rel);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => re.test(f)).sort((a, b) => {
    const na = a.startsWith("_") ? -1 : parseInt((a.match(/\d+/) || ["999"])[0], 10);
    const nb = b.startsWith("_") ? -1 : parseInt((b.match(/\d+/) || ["999"])[0], 10);
    return na - nb || a.localeCompare(b);
  }).map(f => `${rel}/${f}`);
};
const optional = rel => (fs.existsSync(path.join(ROOT, rel)) ? [rel] : []);
const files = [
  "src/icons.js",
  "src/data/curriculum_part1.js",
  "src/data/curriculum_part2.js",
  ...listDir("src/data/visual_lessons", /\.js$/),
  ...optional("src/data/lesson_videos.js"),
  ...optional("src/visual_kit.js")
];

const ctx = vm.createContext({ console: { log() {}, warn() {}, error() {} }, Math, JSON, Number, String, Object, Array, Set, Map });
const loadErrors = [];
for (const f of files) {
  const code = fs.readFileSync(path.join(ROOT, f), "utf8");
  try {
    new vm.Script(code, { filename: f }).runInContext(ctx, { timeout: 5000 });
  } catch (e) {
    loadErrors.push(`${f}: ${e.message}`);
  }
}
let G;
try {
  G = new vm.Script(`({
    ICONS: typeof ICONS !== "undefined" ? ICONS : {},
    MODULES: [...(typeof CURRICULUM_PART_1 !== "undefined" ? CURRICULUM_PART_1 : []), ...(typeof CURRICULUM_PART_2 !== "undefined" ? CURRICULUM_PART_2 : [])],
    VL: typeof VISUAL_LESSONS !== "undefined" ? VISUAL_LESSONS : null,
    VIDEOS: typeof LESSON_VIDEOS !== "undefined" ? LESSON_VIDEOS : null,
    KIT: typeof vkParseExpr === "function" ? { vkParseExpr, vkExprNames, vkEvalAst, VK_KINDS, VK_TONES, VK_INTERACTIVE_KINDS, VK_CODE_LANGS, VK_SAMPLES, VK_FUNCS } : null
  })`).runInContext(ctx);
} catch (e) {
  console.error("FATAL: could not read globals: " + e.message);
  process.exit(1);
}
if (loadErrors.length) {
  console.error("Load errors (fix these first):");
  loadErrors.forEach(e => console.error("  ERROR " + e));
}
if (!G.KIT) { console.error("FATAL: src/visual_kit.js did not load (vkParseExpr missing)."); process.exit(1); }
if (!G.VL) { console.error("FATAL: VISUAL_LESSONS is not defined (src/data/visual_lessons/_init.js missing?)."); process.exit(1); }

const { vkParseExpr, vkExprNames, vkEvalAst, VK_KINDS, VK_TONES, VK_INTERACTIVE_KINDS, VK_CODE_LANGS, VK_SAMPLES, VK_FUNCS } = G.KIT;
const ICON_NAMES = new Set(Object.keys(G.ICONS));
const LESSONS = {};
G.MODULES.forEach(m => (m.lessons || []).forEach(l => { LESSONS[l.id] = l; }));
const ALL_IDS = Object.keys(LESSONS);

/* ---------------------------------------------------------------- report */
class Report {
  constructor(id) { this.id = id; this.errors = []; this.warnings = []; this.kinds = {}; this.visuals = 0; this.interactive = 0; }
  err(p, m) { this.errors.push(`${p}: ${m}`); }
  warn(p, m) { this.warnings.push(`${p}: ${m}`); }
}

const words = s => String(s || "").trim().split(/\s+/).filter(Boolean).length;
const isObj = x => x && typeof x === "object" && !Array.isArray(x);
const isStr = x => typeof x === "string" && x.trim().length > 0;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}\u{FE0F}]/u;

function checkText(r, p, s, maxWords, { required = false, html = true } = {}) {
  if (s === undefined || s === null || s === "") {
    if (required) r.err(p, "is required");
    return;
  }
  if (typeof s !== "string") { r.err(p, `must be a string (got ${typeof s})`); return; }
  if (required && !s.trim()) r.err(p, "is empty");
  if (maxWords && words(s) > maxWords) r.warn(p, `${words(s)} words (limit ${maxWords})`);
  if ((s.match(/`/g) || []).length % 2) r.err(p, "has an unbalanced backtick (inline code must be `like this`)");
  if (html && /<\/?[a-z][a-z0-9]*(\s[^<>]*)?>/i.test(s.replace(/`[^`]*`/g, ""))) r.warn(p, "looks like it contains HTML; text fields are plain text (use backticks for code)");
  if (EMOJI.test(s)) r.err(p, "contains an emoji (project rule: no emojis; use kit icons)");
}
function checkTone(r, p, t) {
  if (t === undefined) return;
  if (!VK_TONES.includes(t)) r.err(p, `unknown tone "${t}" (use ${VK_TONES.join(", ")})`);
}
function checkIcon(r, p, name, required = false) {
  if (name === undefined || name === null || name === "") { if (required) r.err(p, "icon is required"); return; }
  if (!ICON_NAMES.has(name)) r.err(p, `unknown icon "${name}" (see src/icons.js)`);
}
function checkKeys(r, p, obj, allowed) {
  if (!isObj(obj)) return;
  Object.keys(obj).forEach(k => { if (!allowed.includes(k)) r.warn(p, `unknown field "${k}" (typo? allowed: ${allowed.join(", ")})`); });
}
function countRange(r, p, arr, lo, hi, what) {
  if (arr.length < lo || arr.length > hi) r.warn(p, `has ${arr.length} ${what} (contract: ${lo}-${hi})`);
}
function parseExpr(r, p, src, known, label = "expr", shown) {
  if (typeof src === "number") return null;
  if (!isStr(src)) { r.err(p, `${label} is required (a string such as "a * b")`); return null; }
  const disp = shown !== undefined ? shown : src;
  let ast;
  try { ast = vkParseExpr(src); } catch (e) { r.err(p, `${label} "${disp}" does not parse: ${e.message.replace(/position (\d+)/, (m, n) => `position ${Math.max(0, n - (src.length - String(disp).length))}`)}`); return null; }
  const unknown = [...vkExprNames(ast)].filter(n => !known.has(n));
  if (unknown.length) r.err(p, `${label} "${disp}" uses unknown name(s): ${unknown.join(", ")} (known: ${[...known].filter(k => k !== "__v").join(", ") || "none"})`);
  return ast;
}

/* ---------------------------------------------------------------- svg */
function checkSvg(r, p, v, field = "svg") {
  const s = v[field];
  if (!isStr(s)) { r.err(p, "svg string is required"); return; }
  const t = s.trim();
  if (!/^<svg[\s>]/i.test(t)) r.err(p, "svg must start with <svg");
  const root = (t.match(/^<svg\b[^>]*>/i) || [""])[0];
  if (!/\bviewBox\s*=/.test(root)) r.err(p, "root <svg> needs a viewBox");
  if (/\s(width|height)\s*=/.test(root)) r.err(p, "root <svg> must not have width/height attributes (the kit sizes it)");
  if (/<script/i.test(t)) r.err(p, "svg must not contain <script>");
  if (/<foreignObject/i.test(t)) r.err(p, "svg must not contain <foreignObject>");
  if (/<style/i.test(t)) r.err(p, "svg must not contain <style>; use kit classes");
  if (/<(image|iframe|object|embed|a)\b/i.test(t)) r.err(p, "svg must not contain <image>, <a>, <iframe>, <object> or <embed>");
  if (/\son[a-z]+\s*=/i.test(t)) r.err(p, "svg must not contain on* event attributes");
  const hrefs = [...t.matchAll(/\s(?:xlink:)?href\s*=\s*["']([^"']*)["']/gi)].map(m => m[1]);
  if (hrefs.some(h => !h.startsWith("#"))) r.err(p, "svg must not reference external URLs (only #ids)");
  if (/url\(\s*['"]?(?!#)/i.test(t)) r.err(p, "svg url() may only reference #ids");
  if (/#[0-9a-f]{3,8}\b/i.test(t.replace(/(?:xlink:)?href\s*=\s*["']#[^"']*["']/gi, "").replace(/url\(\s*['"]?#[^)]*\)/gi, ""))) r.err(p, "svg contains a hex color; use kit classes (vk-f-*, vk-s-*, vk-t-*) so dark mode works");
  if (/\b(rgba?|hsla?)\s*\(/i.test(t)) r.err(p, "svg contains rgb()/hsl() colors; use kit classes");
  const colorAttrs = [...t.matchAll(/\s(fill|stroke|stop-color|color|flood-color)\s*=\s*["']([^"']*)["']/gi)];
  colorAttrs.forEach(m => {
    const val = m[2].trim().toLowerCase();
    if (!["none", "currentcolor", "transparent", "inherit"].includes(val) && !val.startsWith("url(#")) r.err(p, `svg has hard-coded ${m[1]}="${m[2]}"; use kit classes`);
  });
  if (/style\s*=\s*["'][^"']*(fill|stroke|color)\s*:/i.test(t)) r.err(p, "svg style attribute sets a color; use kit classes");
  const small = [...t.matchAll(/font-size\s*[=:]\s*["']?\s*([\d.]+)/gi)].map(m => +m[1]).filter(n => n < 13);
  if (small.length) r.warn(p, `font-size ${Math.min(...small)} is below 13 (hard to read on phones)`);
  // well-formedness (the browser parses it as XML)
  const stack = [];
  const tagRe = /<\/?([A-Za-z][\w:-]*)\b[^>]*?(\/?)>|<!--[\s\S]*?-->/g;
  let m;
  let bad = "";
  while ((m = tagRe.exec(t)) && !bad) {
    if (m[0].startsWith("<!--")) continue;
    const name = m[1];
    if (m[0].startsWith("</")) {
      const top = stack.pop();
      if (top !== name) bad = `closing </${name}> does not match <${top || "nothing"}>`;
    } else if (!m[2]) stack.push(name);
  }
  if (!bad && stack.length) bad = `unclosed <${stack[stack.length - 1]}>`;
  if (bad) r.err(p, `svg is not well-formed XML: ${bad}`);
  const ents = [...t.matchAll(/&([A-Za-z0-9#]+);/g)].map(x => x[1]).filter(e => !/^(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+)$/i.test(e));
  if (ents.length) r.err(p, `svg uses HTML entities that are invalid in XML: &${ents[0]}; (use the character itself or &#...;)`);
  if (/&(?![A-Za-z0-9#]+;)/.test(t)) r.err(p, "svg has a bare & (write &amp;)");
  const texts = [...t.matchAll(/<text\b[^>]*>([^<]*)</g)].map(x => x[1].trim()).filter(Boolean);
  texts.forEach(tx => { if (EMOJI.test(tx)) r.err(p, "svg text contains an emoji"); });
  checkText(r, `${p}.alt`, v.alt, 0, { required: true });
}

/* ---------------------------------------------------------------- visuals */
const COMMON = ["kind", "title", "caption"];
const NON_INTERACTIVE = ["table", "code", "io", "layers", "bars", "text", "svg", "cards", "transform", "compare"];

function checkVisual(r, p, v, { allowKinds = null, nested = false } = {}) {
  if (!isObj(v)) { r.err(p, "must be a Visual object { kind: ... }"); return; }
  if (!VK_KINDS.includes(v.kind)) { r.err(p, `unknown kind "${v.kind}" (use ${VK_KINDS.join(", ")})`); return; }
  if (allowKinds && !allowKinds.includes(v.kind)) r.err(p, `kind "${v.kind}" is not allowed here (allowed: ${allowKinds.join(", ")})`);
  r.visuals++;
  r.kinds[v.kind] = (r.kinds[v.kind] || 0) + 1;
  if (VK_INTERACTIVE_KINDS.includes(v.kind)) r.interactive++;
  checkText(r, `${p}.title`, v.title, 8);
  checkText(r, `${p}.caption`, v.caption, 24);
  const K = (...extra) => checkKeys(r, p, v, [...COMMON, ...extra]);
  switch (v.kind) {
    case "flow": {
      K("layout", "nodes", "edges", "steps");
      if (v.layout !== undefined && !["row", "loop", "stack"].includes(v.layout)) r.err(`${p}.layout`, `must be row, loop or stack (got "${v.layout}")`);
      const nodes = Array.isArray(v.nodes) ? v.nodes : [];
      if (!nodes.length) { r.err(`${p}.nodes`, "needs at least 1 node"); break; }
      countRange(r, `${p}.nodes`, nodes, 3, 8, "nodes");
      const ids = new Set();
      nodes.forEach((n, i) => {
        const np = `${p}.nodes[${i}]`;
        if (!isObj(n)) { r.err(np, "must be an object"); return; }
        checkKeys(r, np, n, ["id", "label", "sub", "icon", "tone"]);
        if (n.id === undefined || n.id === null || n.id === "") r.err(np, "id is required");
        else if (ids.has(String(n.id))) r.err(np, `duplicate id "${n.id}"`);
        else ids.add(String(n.id));
        checkText(r, `${np}.label`, n.label, 4, { required: true });
        checkText(r, `${np}.sub`, n.sub, 6);
        checkIcon(r, `${np}.icon`, n.icon);
        checkTone(r, `${np}.tone`, n.tone);
      });
      if (v.edges !== undefined) {
        if (!Array.isArray(v.edges)) r.err(`${p}.edges`, "must be an array");
        else v.edges.forEach((e, i) => {
          const ep = `${p}.edges[${i}]`;
          if (!isObj(e)) { r.err(ep, "must be an object"); return; }
          checkKeys(r, ep, e, ["from", "to", "label"]);
          if (!ids.has(String(e.from))) r.err(ep, `from "${e.from}" is not a node id`);
          if (!ids.has(String(e.to))) r.err(ep, `to "${e.to}" is not a node id`);
          checkText(r, `${ep}.label`, e.label, 3);
        });
      }
      const steps = Array.isArray(v.steps) ? v.steps : [];
      if (!steps.length) { r.err(`${p}.steps`, "needs at least 1 step"); break; }
      countRange(r, `${p}.steps`, steps, 3, 9, "steps");
      steps.forEach((s, i) => {
        const sp = `${p}.steps[${i}]`;
        if (!isObj(s)) { r.err(sp, "must be an object"); return; }
        checkKeys(r, sp, s, ["focus", "say", "detail"]);
        if (!Array.isArray(s.focus) || !s.focus.length) r.err(`${sp}.focus`, "must be a non-empty array of node ids");
        else s.focus.forEach(f => { if (!ids.has(String(f))) r.err(`${sp}.focus`, `"${f}" is not a node id`); });
        checkText(r, `${sp}.say`, s.say, 25, { required: true });
        checkText(r, `${sp}.detail`, s.detail, 30);
      });
      break;
    }
    case "compare": {
      K("left", "right", "verdict");
      ["left", "right"].forEach(side => {
        const s = v[side];
        const sp = `${p}.${side}`;
        if (!isObj(s)) { r.err(sp, "is required ({ label, tone, title, body, note })"); return; }
        checkKeys(r, sp, s, ["label", "tone", "title", "body", "note"]);
        checkText(r, `${sp}.label`, s.label, 4);
        checkTone(r, `${sp}.tone`, s.tone);
        checkText(r, `${sp}.title`, s.title, 10);
        checkText(r, `${sp}.note`, s.note, 20);
        if (!s.body) r.err(`${sp}.body`, "is required (a non-interactive Visual)");
        else checkVisual(r, `${sp}.body`, s.body, { allowKinds: ["table", "code", "io", "layers", "bars", "text", "svg", "cards"], nested: true });
      });
      checkText(r, `${p}.verdict`, v.verdict, 24);
      break;
    }
    case "table": {
      K("columns", "rows", "highlight", "note");
      const cols = Array.isArray(v.columns) ? v.columns : null;
      const rows = Array.isArray(v.rows) ? v.rows : null;
      if (!cols || !cols.length) { r.err(`${p}.columns`, "must be a non-empty array"); break; }
      if (!rows || !rows.length) { r.err(`${p}.rows`, "must be a non-empty array of arrays"); break; }
      if (cols.length > 6) r.warn(`${p}.columns`, `${cols.length} columns (limit 6)`);
      if (rows.length > 8) r.warn(`${p}.rows`, `${rows.length} rows (limit 8)`);
      cols.forEach((c, i) => checkText(r, `${p}.columns[${i}]`, String(c), 4));
      rows.forEach((row, i) => {
        if (!Array.isArray(row)) { r.err(`${p}.rows[${i}]`, "must be an array"); return; }
        if (row.length !== cols.length) r.err(`${p}.rows[${i}]`, `has ${row.length} cells but there are ${cols.length} columns`);
        row.forEach((c, j) => { if (typeof c === "string") checkText(r, `${p}.rows[${i}][${j}]`, c, 8); else if (typeof c !== "number" && c !== null) r.err(`${p}.rows[${i}][${j}]`, "cells must be strings or numbers"); });
      });
      (Array.isArray(v.highlight) ? v.highlight : v.highlight === undefined ? [] : (r.err(`${p}.highlight`, "must be an array"), [])).forEach((h, i) => {
        const hp = `${p}.highlight[${i}]`;
        if (!isObj(h)) { r.err(hp, "must be an object"); return; }
        checkKeys(r, hp, h, ["row", "col", "tone", "tag"]);
        if (!Number.isInteger(h.row) || h.row < 0 || h.row >= rows.length) r.err(hp, `row ${h.row} is out of range (0-${rows.length - 1}, zero-based)`);
        if (h.col !== undefined && (!Number.isInteger(h.col) || h.col < 0 || h.col >= cols.length)) r.err(hp, `col ${h.col} is out of range (0-${cols.length - 1}, zero-based)`);
        checkTone(r, `${hp}.tone`, h.tone);
        checkText(r, `${hp}.tag`, h.tag, 3);
      });
      checkText(r, `${p}.note`, v.note, 24);
      break;
    }
    case "transform": {
      K("before", "op", "after", "stack");
      if (v.stack !== undefined && typeof v.stack !== "boolean") r.err(`${p}.stack`, "must be true or false");
      ["before", "after"].forEach(side => {
        if (!v[side]) r.err(`${p}.${side}`, "is required (table, io or text)");
        else checkVisual(r, `${p}.${side}`, v[side], { allowKinds: ["table", "io", "text"], nested: true });
      });
      if (!isObj(v.op)) r.err(`${p}.op`, "is required ({ label, sub?, icon? })");
      else {
        checkKeys(r, `${p}.op`, v.op, ["label", "sub", "icon"]);
        checkText(r, `${p}.op.label`, v.op.label, 4, { required: true });
        checkText(r, `${p}.op.sub`, v.op.sub, 6);
        checkIcon(r, `${p}.op.icon`, v.op.icon);
      }
      break;
    }
    case "cards": {
      K("items");
      const items = Array.isArray(v.items) ? v.items : [];
      if (!items.length) { r.err(`${p}.items`, "needs at least 1 card"); break; }
      countRange(r, `${p}.items`, items, 2, 5, "cards");
      items.forEach((it, i) => {
        const ip = `${p}.items[${i}]`;
        if (!isObj(it)) { r.err(ip, "must be an object"); return; }
        checkKeys(r, ip, it, ["icon", "title", "tag", "tone", "meters", "points"]);
        checkIcon(r, `${ip}.icon`, it.icon);
        checkText(r, `${ip}.title`, it.title, 5, { required: true });
        checkText(r, `${ip}.tag`, it.tag, 3);
        checkTone(r, `${ip}.tone`, it.tone);
        (Array.isArray(it.meters) ? it.meters : []).forEach((m, j) => {
          if (!isObj(m)) { r.err(`${ip}.meters[${j}]`, "must be { label, value }"); return; }
          checkText(r, `${ip}.meters[${j}].label`, m.label, 3, { required: true });
          if (typeof m.value !== "number" || m.value < 0 || m.value > 5) r.err(`${ip}.meters[${j}].value`, "must be a number 0-5");
        });
        const pts = Array.isArray(it.points) ? it.points : [];
        if (pts.length > 3) r.warn(`${ip}.points`, `${pts.length} points (limit 3)`);
        pts.forEach((pt, j) => checkText(r, `${ip}.points[${j}]`, pt, 8, { required: true }));
      });
      break;
    }
    case "layers": {
      K("orientation", "items", "brackets");
      if (v.orientation !== undefined && !["vertical", "horizontal"].includes(v.orientation)) r.err(`${p}.orientation`, "must be vertical or horizontal");
      const items = Array.isArray(v.items) ? v.items : [];
      if (!items.length) { r.err(`${p}.items`, "needs at least 1 layer"); break; }
      if (items.length > 8) r.warn(`${p}.items`, `${items.length} layers (8 or fewer reads best)`);
      items.forEach((it, i) => {
        const ip = `${p}.items[${i}]`;
        if (!isObj(it)) { r.err(ip, "must be an object"); return; }
        checkKeys(r, ip, it, ["label", "sub", "tone", "size", "tag", "short"]);
        checkText(r, `${ip}.label`, it.label, 4, { required: true });
        if (it.short !== undefined) {
          if (v.orientation !== "horizontal") r.warn(`${ip}.short`, "short is only used by horizontal layers");
          if (!isStr(it.short) || it.short.length > 8) r.err(`${ip}.short`, "must be a string of 8 characters or fewer (shown when the segment is too narrow for the label)");
        }
        checkText(r, `${ip}.sub`, it.sub, 6);
        checkText(r, `${ip}.tag`, it.tag, 3);
        checkTone(r, `${ip}.tone`, it.tone);
        if (it.size !== undefined && !(typeof it.size === "number" && it.size > 0)) r.err(`${ip}.size`, "must be a positive number");
      });
      (Array.isArray(v.brackets) ? v.brackets : []).forEach((b, i) => {
        const bp = `${p}.brackets[${i}]`;
        if (!isObj(b)) { r.err(bp, "must be an object"); return; }
        checkKeys(r, bp, b, ["from", "to", "label", "tone"]);
        if (!Number.isInteger(b.from) || !Number.isInteger(b.to) || b.from < 0 || b.to >= items.length || b.from > b.to) r.err(bp, `from/to must be item indexes 0-${items.length - 1} with from <= to`);
        checkText(r, `${bp}.label`, b.label, 4, { required: true });
        checkTone(r, `${bp}.tone`, b.tone);
      });
      break;
    }
    case "bars": {
      K("unit", "items", "max", "decimals");
      const items = Array.isArray(v.items) ? v.items : [];
      if (!items.length) { r.err(`${p}.items`, "needs at least 1 bar"); break; }
      if (items.length > 8) r.warn(`${p}.items`, `${items.length} bars (8 or fewer reads best)`);
      items.forEach((it, i) => {
        const ip = `${p}.items[${i}]`;
        if (!isObj(it)) { r.err(ip, "must be an object"); return; }
        checkKeys(r, ip, it, ["label", "value", "tone", "note"]);
        checkText(r, `${ip}.label`, it.label, 5, { required: true });
        if (typeof it.value !== "number" || !Number.isFinite(it.value)) r.err(`${ip}.value`, "must be a finite number");
        checkTone(r, `${ip}.tone`, it.tone);
        checkText(r, `${ip}.note`, it.note, 8);
      });
      if (v.max !== undefined && !(typeof v.max === "number" && v.max > 0)) r.err(`${p}.max`, "must be a positive number");
      break;
    }
    case "code": {
      K("lang", "code", "notes");
      if (!VK_CODE_LANGS.includes(v.lang)) r.err(`${p}.lang`, `must be one of ${VK_CODE_LANGS.join(", ")} (got "${v.lang}")`);
      if (typeof v.code !== "string" || !v.code.trim()) { r.err(`${p}.code`, "is required"); break; }
      if (EMOJI.test(v.code)) r.err(`${p}.code`, "contains an emoji");
      const lines = v.code.replace(/\s+$/, "").split("\n").length;
      if (lines > 25) r.warn(`${p}.code`, `${lines} lines (limit 25)`);
      (Array.isArray(v.notes) ? v.notes : []).forEach((n, i) => {
        const np = `${p}.notes[${i}]`;
        if (!isObj(n)) { r.err(np, "must be { line, text, tone? }"); return; }
        checkKeys(r, np, n, ["line", "text", "tone"]);
        if (!Number.isInteger(n.line) || n.line < 1 || n.line > lines) r.err(`${np}.line`, `must be 1-${lines} (1-based line number)`);
        checkText(r, `${np}.text`, n.text, 20, { required: true });
        checkTone(r, `${np}.tone`, n.tone);
      });
      break;
    }
    case "io": {
      K("input", "process", "output");
      ["input", "output"].forEach(side => {
        const b = v[side];
        const bp = `${p}.${side}`;
        if (!isObj(b)) { r.err(bp, "is required ({ label, text, lang? })"); return; }
        checkKeys(r, bp, b, ["label", "text", "lang", "tone"]);
        checkText(r, `${bp}.label`, b.label, 4, { required: true });
        if (typeof b.text !== "string" || !b.text.trim()) r.err(`${bp}.text`, "is required");
        else {
          if (words(b.text) > 80) r.warn(`${bp}.text`, `${words(b.text)} words (keep io boxes short, about 80 words max)`);
          if (EMOJI.test(b.text)) r.err(`${bp}.text`, "contains an emoji");
        }
        if (b.lang !== undefined && !VK_CODE_LANGS.includes(b.lang)) r.err(`${bp}.lang`, `must be one of ${VK_CODE_LANGS.join(", ")}`);
        checkTone(r, `${bp}.tone`, b.tone);
      });
      if (v.process !== undefined) {
        if (!isObj(v.process)) r.err(`${p}.process`, "must be { label, icon? }");
        else {
          checkKeys(r, `${p}.process`, v.process, ["label", "icon"]);
          checkText(r, `${p}.process.label`, v.process.label, 4, { required: true });
          checkIcon(r, `${p}.process.icon`, v.process.icon);
        }
      }
      break;
    }
    case "sim": {
      K("inputs", "outputs", "bars", "presets", "explain", "barMax");
      const inputs = Array.isArray(v.inputs) ? v.inputs : [];
      if (!inputs.length) { r.err(`${p}.inputs`, "needs at least 1 slider"); break; }
      if (inputs.length > 4) r.warn(`${p}.inputs`, `${inputs.length} sliders (3 or fewer is easier to follow)`);
      const known = new Set();
      const defaults = {};
      inputs.forEach((inp, i) => {
        const ip = `${p}.inputs[${i}]`;
        if (!isObj(inp)) { r.err(ip, "must be an object"); return; }
        checkKeys(r, ip, inp, ["key", "label", "min", "max", "step", "value", "unit", "decimals", "tone"]);
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(inp.key || ""))) r.err(`${ip}.key`, `must be an identifier like "turns" (got "${inp.key}")`);
        else if (Object.prototype.hasOwnProperty.call(VK_FUNCS, inp.key)) r.err(`${ip}.key`, `"${inp.key}" is a function name; pick another key`);
        else if (known.has(inp.key)) r.err(`${ip}.key`, `duplicate key "${inp.key}"`);
        checkText(r, `${ip}.label`, inp.label, 6, { required: true });
        ["min", "max", "step", "value"].forEach(f => { if (typeof inp[f] !== "number" || !Number.isFinite(inp[f])) r.err(`${ip}.${f}`, "must be a number"); });
        if (inp.min >= inp.max) r.err(ip, "min must be less than max");
        if (inp.step <= 0) r.err(`${ip}.step`, "must be greater than 0");
        if (inp.value < inp.min || inp.value > inp.max) r.err(`${ip}.value`, `${inp.value} is outside ${inp.min}-${inp.max}`);
        if (typeof inp.step === "number" && inp.step > 0 && typeof inp.min === "number" && typeof inp.value === "number") {
          const k = (inp.value - inp.min) / inp.step;
          if (Math.abs(k - Math.round(k)) > 1e-6) r.warn(`${ip}.value`, `${inp.value} is not on the slider grid (min ${inp.min} + n * step ${inp.step}); the browser will snap it`);
        }
        checkTone(r, `${ip}.tone`, inp.tone);
        if (inp.key) { known.add(inp.key); defaults[inp.key] = inp.value; }
      });
      const outputs = Array.isArray(v.outputs) ? v.outputs : [];
      if (!outputs.length) r.err(`${p}.outputs`, "needs at least 1 output");
      if (outputs.length > 4) r.warn(`${p}.outputs`, `${outputs.length} outputs (3 or fewer is easier to follow)`);
      const env = { ...defaults };
      outputs.forEach((o, i) => {
        const op = `${p}.outputs[${i}]`;
        if (!isObj(o)) { r.err(op, "must be an object"); return; }
        checkKeys(r, op, o, ["key", "label", "expr", "unit", "prefix", "decimals", "tone", "goodIf", "badIf"]);
        checkText(r, `${op}.label`, o.label, 5, { required: true });
        checkTone(r, `${op}.tone`, o.tone);
        const ast = parseExpr(r, op, o.expr, known);
        let val = NaN;
        if (ast) { try { val = vkEvalAst(ast, env); } catch (_) {} }
        if (ast && !Number.isFinite(val)) r.warn(op, `expr "${o.expr}" gives ${val} with the default slider values`);
        ["goodIf", "badIf"].forEach(c => {
          if (o[c] === undefined) return;
          if (!isStr(o[c])) { r.err(`${op}.${c}`, 'must be a string like "< 5" or ">= budget"'); return; }
          const kn = new Set([...known, "__v"]);
          if (o.key) kn.add(o.key);
          const cast = parseExpr(r, `${op}.${c}`, "__v " + o[c], kn, c, o[c]);
          if (cast && !(cast.n === "bin" && ["<", "<=", ">", ">=", "==", "!="].includes(cast.op))) r.err(`${op}.${c}`, `"${o[c]}" must start with a comparison (< <= > >= == !=)`);
        });
        if (o.key !== undefined) {
          if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(o.key))) r.err(`${op}.key`, `must be an identifier (got "${o.key}")`);
          else if (known.has(o.key)) r.err(`${op}.key`, `"${o.key}" is already used by an input or earlier output`);
          else { known.add(o.key); env[o.key] = val; }
        }
        if (o.decimals !== undefined && !(Number.isInteger(o.decimals) && o.decimals >= 0 && o.decimals <= 6)) r.err(`${op}.decimals`, "must be an integer 0-6");
      });
      (Array.isArray(v.bars) ? v.bars : []).forEach((b, i) => {
        const bp = `${p}.bars[${i}]`;
        if (!isObj(b)) { r.err(bp, "must be { label, expr, tone }"); return; }
        checkKeys(r, bp, b, ["label", "expr", "tone", "unit", "prefix", "decimals", "goodIf", "badIf"]);
        checkText(r, `${bp}.label`, b.label, 5, { required: true });
        checkTone(r, `${bp}.tone`, b.tone);
        parseExpr(r, bp, b.expr, known);
        ["goodIf", "badIf"].forEach(c => {
          if (b[c] === undefined) return;
          if (!isStr(b[c])) { r.err(`${bp}.${c}`, 'must be a string like "> plain"'); return; }
          const cast = parseExpr(r, `${bp}.${c}`, "__v " + b[c], new Set([...known, "__v"]), c, b[c]);
          if (cast && !(cast.n === "bin" && ["<", "<=", ">", ">=", "==", "!="].includes(cast.op))) r.err(`${bp}.${c}`, `"${b[c]}" must start with a comparison (< <= > >= == !=)`);
        });
      });
      if (v.barMax !== undefined && typeof v.barMax !== "number") parseExpr(r, `${p}.barMax`, v.barMax, known, "barMax");
      (Array.isArray(v.presets) ? v.presets : []).forEach((pr, i) => {
        const pp = `${p}.presets[${i}]`;
        if (!isObj(pr) || !isObj(pr.values)) { r.err(pp, "must be { label, values: { key: number } }"); return; }
        checkText(r, `${pp}.label`, pr.label, 4, { required: true });
        Object.entries(pr.values).forEach(([k, val]) => {
          const inp = inputs.find(x => x && x.key === k);
          if (!inp) r.err(`${pp}.values`, `"${k}" is not an input key`);
          else if (typeof val !== "number" || val < inp.min || val > inp.max) r.err(`${pp}.values.${k}`, `${val} is outside ${inp.min}-${inp.max}`);
        });
      });
      checkText(r, `${p}.explain`, v.explain, 30);
      break;
    }
    case "scenarios": {
      K("prompt", "options");
      checkText(r, `${p}.prompt`, v.prompt, 20);
      const opts = Array.isArray(v.options) ? v.options : [];
      if (!opts.length) { r.err(`${p}.options`, "needs at least 1 option"); break; }
      countRange(r, `${p}.options`, opts, 2, 4, "options");
      opts.forEach((o, i) => {
        const op = `${p}.options[${i}]`;
        if (!isObj(o)) { r.err(op, "must be an object"); return; }
        checkKeys(r, op, o, ["label", "tone", "visual", "verdict"]);
        checkText(r, `${op}.label`, o.label, 4, { required: true });
        checkTone(r, `${op}.tone`, o.tone);
        checkText(r, `${op}.verdict`, o.verdict, 24);
        if (!o.visual) r.err(`${op}.visual`, "is required");
        else checkVisual(r, `${op}.visual`, o.visual, { allowKinds: VK_KINDS.filter(k => k !== "scenarios"), nested: true });
      });
      break;
    }
    case "classify": {
      K("prompt", "buckets", "items");
      checkText(r, `${p}.prompt`, v.prompt, 24, { required: true });
      const buckets = Array.isArray(v.buckets) ? v.buckets : [];
      if (buckets.length < 2) r.err(`${p}.buckets`, "needs at least 2 buckets");
      if (buckets.length > 4) r.warn(`${p}.buckets`, `${buckets.length} buckets (2-3 read best on phones)`);
      const bids = new Set();
      buckets.forEach((b, i) => {
        const bp = `${p}.buckets[${i}]`;
        if (!isObj(b)) { r.err(bp, "must be { id, label, tone? }"); return; }
        checkKeys(r, bp, b, ["id", "label", "tone"]);
        if (b.id === undefined || b.id === "") r.err(bp, "id is required");
        else if (bids.has(String(b.id))) r.err(bp, `duplicate id "${b.id}"`);
        else bids.add(String(b.id));
        checkText(r, `${bp}.label`, b.label, 4, { required: true });
        checkTone(r, `${bp}.tone`, b.tone);
      });
      const items = Array.isArray(v.items) ? v.items : [];
      if (!items.length) { r.err(`${p}.items`, "needs items to sort"); break; }
      countRange(r, `${p}.items`, items, 4, 8, "items");
      items.forEach((it, i) => {
        const ip = `${p}.items[${i}]`;
        if (!isObj(it)) { r.err(ip, "must be { text, bucket, why }"); return; }
        checkKeys(r, ip, it, ["text", "bucket", "why"]);
        checkText(r, `${ip}.text`, it.text, 10, { required: true });
        if (!bids.has(String(it.bucket))) r.err(`${ip}.bucket`, `"${it.bucket}" is not a bucket id`);
        checkText(r, `${ip}.why`, it.why, 20);
        if (!isStr(it.why)) r.warn(`${ip}.why`, "missing: learners need the reason after they sort");
      });
      const used = new Set(items.map(it => it && String(it.bucket)));
      buckets.forEach(b => { if (b && !used.has(String(b.id))) r.warn(`${p}.buckets`, `bucket "${b.id}" has no items`); });
      break;
    }
    case "text": {
      K("text", "tone");
      checkText(r, `${p}.text`, v.text, 40, { required: true });
      checkTone(r, `${p}.tone`, v.tone);
      break;
    }
    case "svg": {
      K("svg", "alt", "svgNarrow");
      checkSvg(r, p, v);
      if (v.svgNarrow !== undefined) {
        checkSvg(r, `${p}.svgNarrow`, v, "svgNarrow");
        const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(String(v.svgNarrow || ""));
        if (vb && +vb[1] > 480) r.warn(`${p}.svgNarrow`, `viewBox is ${vb[1]} wide; a phone-first drawing should be about 320-420 wide`);
        const ids = t => new Set([...String(t || "").matchAll(/\sid\s*=\s*["']([^"']+)["']/g)].map(m => m[1]));
        const shared = [...ids(v.svg)].filter(x => ids(v.svgNarrow).has(x));
        if (shared.length) r.err(`${p}.svgNarrow`, `reuses id "${shared[0]}" from svg; ids must be unique on the page (both drawings are in the page)`);
      }
      break;
    }
  }
}

/* ---------------------------------------------------------------- lessons */
const TOP_KEYS = ["goal", "hook", "bigPicture", "concepts", "tryIt", "terms", "tips", "recap"];
const CONCEPT_KEYS = ["title", "headline", "visual", "example", "analogy", "pitfall", "sectionIdx"];

function checkLesson(id, d) {
  const r = new Report(id);
  const les = LESSONS[id];
  if (!les) { r.err(id, `lesson id "${id}" does not exist in the curriculum (valid: ${ALL_IDS.join(", ")})`); return r; }
  if (!isObj(d)) { r.err(id, "entry must be an object"); return r; }
  checkKeys(r, id, d, TOP_KEYS);
  checkText(r, "goal", d.goal, 22, { required: true });
  checkText(r, "hook", d.hook, 25);
  if (!d.bigPicture) r.err("bigPicture", "is required (one overview Visual, often a flow)");
  else checkVisual(r, "bigPicture", d.bigPicture);
  const concepts = Array.isArray(d.concepts) ? d.concepts : null;
  const nSec = Array.isArray(les.sections) ? les.sections.length : 0;
  const refd = new Map();
  if (!concepts || !concepts.length) r.err("concepts", "needs 2-4 concepts");
  else {
    countRange(r, "concepts", concepts, 2, 4, "concepts");
    concepts.forEach((c, i) => {
      const cp = `concepts[${i}]`;
      if (!isObj(c)) { r.err(cp, "must be an object"); return; }
      checkKeys(r, cp, c, CONCEPT_KEYS);
      checkText(r, `${cp}.title`, c.title, 6, { required: true });
      checkText(r, `${cp}.headline`, c.headline, 24, { required: true });
      if (!c.visual) r.err(`${cp}.visual`, "is required");
      else checkVisual(r, `${cp}.visual`, c.visual);
      if (!c.example) r.err(`${cp}.example`, "is required (a concrete worked example with real values)");
      else {
        checkVisual(r, `${cp}.example`, c.example);
        if (isObj(c.example) && !isStr(c.example.title)) r.warn(`${cp}.example.title`, "missing: the Example panel shows this title");
      }
      checkText(r, `${cp}.analogy`, c.analogy, 28);
      checkText(r, `${cp}.pitfall`, c.pitfall, 22);
      if (c.sectionIdx !== undefined) {
        if (!Number.isInteger(c.sectionIdx) || c.sectionIdx < 0 || c.sectionIdx >= nSec) r.err(`${cp}.sectionIdx`, `${c.sectionIdx} is out of range (lesson ${id} has sections 0-${nSec - 1})`);
        else {
          if (refd.has(c.sectionIdx)) r.warn(`${cp}.sectionIdx`, `section ${c.sectionIdx} is also used by concepts[${refd.get(c.sectionIdx)}] (its prose will show twice)`);
          refd.set(c.sectionIdx, i);
        }
      }
    });
  }
  const unref = [];
  for (let i = 0; i < nSec; i++) if (!refd.has(i)) unref.push(i);
  if (unref.length) r.warn("sections", `section(s) ${unref.join(", ")} ("${unref.map(i => les.sections[i].heading).join('", "')}") are not referenced by any concept; they fall into "More details"`);
  if (d.tryIt !== undefined) {
    if (!d.tryIt) r.err("tryIt", "must be a Visual");
    else checkVisual(r, "tryIt", d.tryIt, { allowKinds: VK_INTERACTIVE_KINDS });
  }
  if (d.terms !== undefined) {
    if (!Array.isArray(d.terms)) r.err("terms", "must be an array of { term, plain }");
    else {
      countRange(r, "terms", d.terms, 2, 6, "terms");
      d.terms.forEach((t, i) => {
        if (!isObj(t)) { r.err(`terms[${i}]`, "must be { term, plain }"); return; }
        checkKeys(r, `terms[${i}]`, t, ["term", "plain"]);
        checkText(r, `terms[${i}].term`, t.term, 4, { required: true });
        checkText(r, `terms[${i}].plain`, t.plain, 12, { required: true });
      });
    }
  }
  if (d.tips !== undefined) {
    if (!isObj(d.tips)) r.err("tips", "must be { analyst?, builder? }");
    else {
      checkKeys(r, "tips", d.tips, ["analyst", "builder"]);
      checkText(r, "tips.analyst", d.tips.analyst, 30);
      checkText(r, "tips.builder", d.tips.builder, 30);
    }
  }
  if (!Array.isArray(d.recap)) r.err("recap", "is required: exactly 3 { icon, text }");
  else {
    if (d.recap.length !== 3) r.err("recap", `must have exactly 3 items (has ${d.recap.length})`);
    d.recap.forEach((x, i) => {
      if (!isObj(x)) { r.err(`recap[${i}]`, "must be { icon, text }"); return; }
      checkKeys(r, `recap[${i}]`, x, ["icon", "text"]);
      checkIcon(r, `recap[${i}].icon`, x.icon, true);
      checkText(r, `recap[${i}].text`, x.text, 14, { required: true });
    });
  }
  const lessonNo = Number(String(id).split(".")[1]);
  if (lessonNo !== 3 && !r.interactive) r.warn("interactive", "no clickable visual (flow, sim, scenarios or classify); X.1/X.2 lessons should have at least one, ideally as tryIt");
  if (lessonNo !== 3 && !d.tryIt) r.warn("tryIt", "missing; strongly recommended for X.1/X.2 lessons");
  return r;
}

function checkVideos() {
  const r = new Report("videos");
  if (!G.VIDEOS) return r;
  if (!isObj(G.VIDEOS)) { r.err("LESSON_VIDEOS", "must be an object keyed by lesson id"); return r; }
  Object.entries(G.VIDEOS).forEach(([id, v]) => {
    const p = `LESSON_VIDEOS["${id}"]`;
    if (!LESSONS[id]) r.err(p, "lesson id does not exist");
    if (!isObj(v)) { r.err(p, "must be an object"); return; }
    checkKeys(r, p, v, ["id", "title", "channel", "start", "end", "minutes", "why"]);
    if (!/^[A-Za-z0-9_-]{11}$/.test(String(v.id || ""))) r.err(`${p}.id`, "must be an 11-character YouTube id");
    checkText(r, `${p}.title`, v.title, 0, { required: true, html: false });
    checkText(r, `${p}.channel`, v.channel, 0, { required: true, html: false });
    if (!(Number.isInteger(v.start) && v.start >= 0)) r.err(`${p}.start`, "is required: whole seconds >= 0");
    if (v.end !== undefined && !(Number.isInteger(v.end) && v.end > (Number.isInteger(v.start) ? v.start : 0))) r.err(`${p}.end`, "must be whole seconds after start");
    if (!(typeof v.minutes === "number" && v.minutes > 0)) r.err(`${p}.minutes`, "is required: watch time in minutes (> 0)");
    checkText(r, `${p}.why`, v.why, 25, { required: true });
  });
  return r;
}

/* ---------------------------------------------------------------- run */
const entries = Object.keys(G.VL);
const targets = onlyLessons.length ? onlyLessons : entries.slice().sort((a, b) => ALL_IDS.indexOf(a) - ALL_IDS.indexOf(b));
const reports = targets.map(id => {
  if (!Object.prototype.hasOwnProperty.call(G.VL, id)) {
    const r = new Report(id);
    if (!LESSONS[id]) r.err(id, "not a lesson id"); else r.warn(id, "has no VISUAL_LESSONS entry yet (page uses the fallback layout)");
    return r;
  }
  return checkLesson(id, G.VL[id]);
});

// kit samples are validated too, so the gallery stays a trustworthy reference
const kit = new Report("kit");
if (!onlyLessons.length && Array.isArray(VK_SAMPLES)) VK_SAMPLES.forEach(s => checkVisual(kit, `VK_SAMPLES[${s.id}]`, s.visual));
const videos = onlyLessons.length ? null : checkVideos();

let errs = loadErrors.length;
let warns = 0;
const print = r => {
  errs += r.errors.length;
  warns += r.warnings.length;
  const status = r.errors.length ? "FAIL" : r.warnings.length ? "WARN" : "OK  ";
  const kinds = Object.entries(r.kinds).map(([k, n]) => (n > 1 ? `${k}x${n}` : k)).join(" ");
  const meta = r.id === "videos" ? "" : `visuals:${r.visuals} interactive:${r.interactive}${kinds ? ` [${kinds}]` : ""}`;
  console.log(`${status} ${r.id.padEnd(6)} ${meta}  errors:${r.errors.length} warnings:${r.warnings.length}`);
  r.errors.forEach(e => console.log(`       ERROR ${e}`));
  if (!QUIET) r.warnings.forEach(w => console.log(`       warn  ${w}`));
};
console.log(`Visual lessons check (${targets.length} lesson${targets.length === 1 ? "" : "s"})`);
reports.forEach(print);
if (!onlyLessons.length) { print(kit); if (videos) print(videos); }

const covered = ALL_IDS.filter(id => Object.prototype.hasOwnProperty.call(G.VL, id));
const stray = entries.filter(id => !LESSONS[id]);
console.log(`\nCoverage: ${covered.length}/${ALL_IDS.length} lessons have VISUAL_LESSONS entries${covered.length < ALL_IDS.length ? ` (missing: ${ALL_IDS.filter(id => !covered.includes(id)).join(", ")})` : ""}`);
if (stray.length) console.log(`Unknown ids in VISUAL_LESSONS: ${stray.join(", ")}`);
if (G.VIDEOS) console.log(`Videos: ${Object.keys(G.VIDEOS).length} lesson clips defined`);
console.log(`Result: ${errs} error(s), ${warns} warning(s)${STRICT ? " (strict: warnings count as failures)" : ""}`);
process.exit(errs > 0 || (STRICT && warns > 0) ? 1 : 0);
