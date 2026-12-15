import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const template = fs.readFileSync(path.join(__dirname, "src/template.html"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "src/styles.css"), "utf8");

const jsFiles = [
  "src/icons.js",
  "src/data/curriculum_part1.js",
  "src/data/curriculum_part2.js",
  "src/data/interview_and_resources.js",
  "src/data/visual_guides.js",
  "src/labs.js",
  "src/app.js"
];

const jsBundle = jsFiles
  .map(f => `// --- ${f} ---\n` + fs.readFileSync(path.join(__dirname, f), "utf8"))
  .join("\n\n");

const outHtml = template
  .replace("/*__INLINE_CSS__*/", () => css)
  .replace("/*__INLINE_JS__*/", () => jsBundle);

const outPath = path.join(__dirname, "index.html");
fs.writeFileSync(outPath, outHtml, "utf8");
const pubDir = path.join(__dirname, "public");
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
console.log(`Built ${outPath} & public/index.html (${Buffer.byteLength(outHtml, "utf8")} bytes)`);
