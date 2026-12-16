import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const template = fs.readFileSync(path.join(__dirname, "src/template.html"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "src/styles.css"), "utf8");

// Optional: `node build.mjs --out <dir>` writes <dir>/index.html (+ <dir>/visuals/*) only,
// leaving index.html and public/ untouched (used by tools/shoot.mjs so parallel builds never collide).
const outArgIdx = process.argv.indexOf("--out");
const customOut = outArgIdx > -1 ? path.resolve(process.argv[outArgIdx + 1]) : null;

const listDir = (rel, re) => {
  const dir = path.join(__dirname, rel);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => re.test(f)).sort((a, b) => {
    // _init.js first, then m1, m2 … m10 in numeric order
    const na = a.startsWith("_") ? -1 : parseInt((a.match(/\d+/) || ["999"])[0], 10);
    const nb = b.startsWith("_") ? -1 : parseInt((b.match(/\d+/) || ["999"])[0], 10);
    return na - nb || a.localeCompare(b);
  }).map(f => `${rel}/${f}`);
};

const optional = rel => (fs.existsSync(path.join(__dirname, rel)) ? [rel] : []);

const jsFiles = [
  "src/icons.js",
  "src/data/curriculum_part1.js",
  "src/data/curriculum_part2.js",
  "src/data/interview_and_resources.js",
  ...listDir("src/data/visual_lessons", /\.js$/),
  ...optional("src/data/lesson_videos.js"),
  ...optional("src/visual_kit.js"),
  "src/labs.js",
  "src/app.js"
];

const jsBundle = jsFiles
  .map(f => `// --- ${f} ---\n` + fs.readFileSync(path.join(__dirname, f), "utf8"))
  .join("\n\n");

const outHtml = template
  .replace("/*__INLINE_CSS__*/", () => css)
  .replace("/*__INLINE_JS__*/", () => jsBundle);

const outPath = customOut ? path.join(customOut, "index.html") : path.join(__dirname, "index.html");
if (customOut) fs.mkdirSync(customOut, { recursive: true });
if (!customOut) fs.writeFileSync(outPath, outHtml, "utf8");
const pubDir = customOut || path.join(__dirname, "public");
fs.mkdirSync(pubDir, { recursive: true });
fs.writeFileSync(path.join(pubDir, "index.html"), outHtml, "utf8");

const srcVisDir = path.join(__dirname, "assets", "visuals");
const pubVisDir = path.join(pubDir, "visuals");
if (fs.existsSync(srcVisDir)) {
  fs.mkdirSync(pubVisDir, { recursive: true });
  for (const fname of fs.readdirSync(srcVisDir)) {
    if (/\.(jpg|jpeg|png|webp|svg)$/i.test(fname)) {
      fs.copyFileSync(path.join(srcVisDir, fname), path.join(pubVisDir, fname));
    }
  }
}
console.log(customOut ? `Built ${path.join(pubDir, "index.html")} (${Buffer.byteLength(outHtml, "utf8")} bytes)` : `Built ${outPath} & public/index.html (${Buffer.byteLength(outHtml, "utf8")} bytes)`);
