#!/usr/bin/env node
/*
 * tools/shoot.mjs — headless-Chrome screenshot + console-error harness for reviewing lessons.
 *
 * Usage:
 *   node tools/shoot.mjs --lessons 1.1,1.2 --out /tmp/shots
 *   node tools/shoot.mjs --lessons all --widths 1440,390 --themes light,dark --out DIR
 *   node tools/shoot.mjs --views overview --out DIR
 *   node tools/shoot.mjs --lessons 1.1 --eval "document.querySelector('.vk-next')?.click()" --out DIR
 *
 * Options:
 *   --lessons   comma list of lesson ids, or "all"          (default: none)
 *   --views     comma list of overview|interview|reference  (default: none)
 *   --widths    comma list of viewport widths                (default: 1440)
 *   --themes    comma list of light|dark                     (default: light)
 *   --out       output directory (required)
 *   --slice     viewport height per screenshot slice         (default: 1000 desktop / 844 mobile)
 *   --max-slices  cap on slices per page                     (default: 14)
 *   --eval      JS to run after load, before screenshots (e.g. click a button)
 *   --no-build  reuse <out>/site/index.html instead of rebuilding
 *
 * Output: <out>/<page>_<width>_<theme>_<NN>.png  (one PNG per viewport-height slice, top → bottom)
 *         <out>/report.json  (console errors / exceptions / slice list per page)
 * The site is built privately into <out>/site so parallel runs never collide.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i > -1 && argv[i + 1] !== undefined && !argv[i + 1].startsWith("--") ? argv[i + 1] : def;
};
const flag = name => argv.includes(`--${name}`);

const OUT = opt("out");
if (!OUT) { console.error("--out <dir> is required"); process.exit(2); }
const outDir = path.resolve(OUT);
fs.mkdirSync(outDir, { recursive: true });

const CHROME = process.env.CHROME_PATH || [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"
].find(p => fs.existsSync(p));
if (!CHROME) { console.error("Chrome not found (set CHROME_PATH)"); process.exit(2); }

// ---- build privately ----
const siteDir = path.join(outDir, "site");
if (!flag("no-build")) {
  const b = spawnSync(process.execPath, [path.join(ROOT, "build.mjs"), "--out", siteDir], { encoding: "utf8" });
  if (b.status !== 0) { console.error("BUILD FAILED\n" + b.stdout + b.stderr); process.exit(1); }
}
const siteUrl = "file://" + path.join(siteDir, "index.html");

// ---- page list ----
const ALL_LESSONS = [];
for (let m = 1; m <= 10; m++) for (let l = 1; l <= 3; l++) ALL_LESSONS.push(`${m}.${l}`);
const lessonsArg = opt("lessons", "");
const lessons = lessonsArg === "all" ? ALL_LESSONS : lessonsArg.split(",").map(s => s.trim()).filter(Boolean);
const views = opt("views", "").split(",").map(s => s.trim()).filter(Boolean);
const widths = opt("widths", "1440").split(",").map(Number).filter(Boolean);
const themes = opt("themes", "light").split(",").map(s => s.trim()).filter(Boolean);
const maxSlices = Number(opt("max-slices", "14"));
const evalJs = opt("eval", "");
const pages = [
  ...lessons.map(id => ({ name: `lesson-${id}`, hash: `lesson=${id}` })),
  ...views.map(v => ({ name: `view-${v}`, hash: `view=${v}` }))
];
if (!pages.length) { console.error("Nothing to shoot: pass --lessons and/or --views"); process.exit(2); }

// ---- launch chrome ----
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "shoot-prof-"));
const chrome = spawn(CHROME, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check",
  "--allow-file-access-from-files", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank"
], { stdio: ["ignore", "ignore", "pipe"] });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function devtoolsPort() {
  const f = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100; i++) {
    if (fs.existsSync(f)) {
      const port = fs.readFileSync(f, "utf8").split("\n")[0].trim();
      if (port) return port;
    }
    await sleep(100);
  }
  throw new Error("Chrome did not expose a DevTools port");
}

class Cdp {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); this.listeners = []; }
  open() {
    return new Promise((res, rej) => {
      this.ws.onopen = res; this.ws.onerror = rej;
      this.ws.onmessage = ev => {
        const msg = JSON.parse(ev.data);
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id); this.pending.delete(msg.id);
          msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
        } else if (msg.method) this.listeners.forEach(fn => fn(msg));
      };
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  on(fn) { this.listeners.push(fn); }
  close() { try { this.ws.close(); } catch (_) {} }
}

async function evaluate(cdp, expression) {
  const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return r.result ? r.result.value : undefined;
}

const report = { site: siteUrl, pages: [] };
let exitCode = 0;
try {
  const port = await devtoolsPort();
  for (const pg of pages) {
    for (const theme of themes) {
      for (const width of widths) {
        const mobile = width < 700;
        const sliceH = Number(opt("slice", mobile ? "844" : "1000"));
        const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
        const cdp = new Cdp(target.webSocketDebuggerUrl);
        await cdp.open();
        const errors = [];
        cdp.on(msg => {
          if (msg.method === "Runtime.exceptionThrown") {
            const d = msg.params.exceptionDetails;
            errors.push(`EXCEPTION: ${(d.exception && d.exception.description) || d.text} @${d.lineNumber}:${d.columnNumber}`);
          }
          if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
            errors.push("console.error: " + msg.params.args.map(a => a.value ?? a.description ?? "").join(" "));
          }
          if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
            const t = msg.params.entry.text || "";
            if (!/api\/sync|ERR_FILE_NOT_FOUND.*sync|fonts\.g|ytimg|youtube/i.test(t + (msg.params.entry.url || ""))) errors.push("log: " + t + " " + (msg.params.entry.url || ""));
          }
        });
        await cdp.send("Runtime.enable");
        await cdp.send("Log.enable");
        await cdp.send("Page.enable");
        await cdp.send("Emulation.setDeviceMetricsOverride", { width, height: sliceH, deviceScaleFactor: 1, mobile });
        await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
        // fresh state per page: clear storage, then navigate with deep-link hash
        await cdp.send("Page.navigate", { url: siteUrl });
        await sleep(600);
        await evaluate(cdp, "try{localStorage.clear()}catch(e){}");
        await cdp.send("Page.navigate", { url: `${siteUrl}#${pg.hash}&theme=${theme}` });
        await sleep(1400);
        await evaluate(cdp, `(()=>{const h=location.hash; location.hash=''; location.hash=h.slice(1);})()`);
        await sleep(700);
        if (evalJs) { await evaluate(cdp, `(async()=>{ ${evalJs} })()`); await sleep(800); }

        // find the real scroll container (window or an inner overflow element)
        const scrollInfo = await evaluate(cdp, `(() => {
          const se = document.scrollingElement;
          let best = se, bestH = se.scrollHeight - innerHeight;
          document.querySelectorAll('*').forEach(el => {
            const cs = getComputedStyle(el);
            if (!/(auto|scroll)/.test(cs.overflowY)) return;
            const extra = el.scrollHeight - el.clientHeight;
            if (extra > bestH + 50 && el.clientHeight > innerHeight * 0.5) { best = el; bestH = extra; }
          });
          window.__shootScroller = best;
          return { total: best.scrollHeight, view: best === se ? innerHeight : best.clientHeight };
        })()`);
        const step = Math.max(200, scrollInfo.view - 40);
        const n = Math.min(maxSlices, Math.max(1, Math.ceil((scrollInfo.total - scrollInfo.view) / step) + 1));
        const shots = [];
        for (let i = 0; i < n; i++) {
          await evaluate(cdp, `(() => { const s = window.__shootScroller; const y = ${i * step};
            if (s === document.scrollingElement) window.scrollTo(0, y); else s.scrollTop = y; })()`);
          await sleep(450);
          // force reveal-on-scroll cards visible so screenshots are not blank
          await evaluate(cdp, `document.querySelectorAll('.reveal-card').forEach(c=>c.classList.add('is-visible'))`);
          await sleep(120);
          const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
          const file = path.join(outDir, `${pg.name}_${width}_${theme}_${String(i + 1).padStart(2, "0")}.png`);
          fs.writeFileSync(file, Buffer.from(data, "base64"));
          shots.push(path.basename(file));
        }
        const truncated = n === maxSlices && (scrollInfo.total - scrollInfo.view) > (n - 1) * step;
        const overflowX = await evaluate(cdp, `document.documentElement.scrollWidth > innerWidth + 1 ? document.documentElement.scrollWidth : 0`);
        report.pages.push({ page: pg.name, width, theme, pageHeight: scrollInfo.total, slices: shots, truncated, horizontalOverflowPx: overflowX, errors });
        if (errors.length) exitCode = 1;
        console.log(`${pg.name} ${width}px ${theme}: ${shots.length} slice(s), height ${scrollInfo.total}px${truncated ? " (TRUNCATED, raise --max-slices)" : ""}${overflowX ? `, HORIZONTAL OVERFLOW ${overflowX}px` : ""}${errors.length ? `, ${errors.length} ERROR(S)` : ""}`);
        errors.forEach(e => console.log("   " + e));
        cdp.close();
        await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(() => {});
      }
    }
  }
} catch (e) {
  console.error("shoot failed:", e.message);
  exitCode = 1;
} finally {
  chrome.kill("SIGKILL");
  fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
  setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (_) {} process.exit(exitCode); }, 300);
}
