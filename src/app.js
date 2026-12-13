/* Educative / Coursera LMS Controller — Applied Agentic AI & Data Analytics (v3.2 Refined) */

const COURSE_MODULES = [...CURRICULUM_PART_1, ...CURRICULUM_PART_2];
const FLAT_LESSONS = [];
COURSE_MODULES.forEach((mod, mIdx) => {
  mod.lessons.forEach((les, lIdx) => {
    FLAT_LESSONS.push({ modIdx: mIdx, lesIdx: lIdx, mod, les, key: les.id });
  });
});

const MASTERY_TIERS = [
  [0, "Foundation"],
  [350, "Practitioner"],
  [750, "Data Verifier"],
  [1200, "Systems Builder"],
  [1700, "Principal Architect"]
];

const ACTIVE_PLAYER_KEY = "ca_lms_active_player_v3";
const STATE_KEY_PREFIX = "ca_lms_state_v3_";

let COPY_STORE = [];
function resetCopyStore() { COPY_STORE = []; }
function regCopy(str) {
  const id = COPY_STORE.length;
  COPY_STORE.push(String(str ?? ""));
  return id;
}

function createDefaultState() {
  return {
    view: "lesson",
    lessonKey: "1.1",
    openModules: { m1: true },
    sidebarCollapsed: false,
    lens: "all",
    theme: "light",
    palette: "sunset",
    completedLessons: {},
    completedLabs: {},
    completedChecks: {},
    completedTryIt: {},
    completedInterviews: {},
    checkPicks: {},
    codeTabIdx: {},
    diagStageIdx: {},
    ivTopic: "All",
    ivPicks: {},
    ivExpanded: {},
    tplIdx: 0,
    glossaryFilter: "",
    wbState: {}
  };
}

let CURRENT_PLAYER = "p1";
try {
  const p = localStorage.getItem(ACTIVE_PLAYER_KEY);
  if (p === "p1" || p === "p2") CURRENT_PLAYER = p;
} catch (_) {}

function loadStateFor(pid) {
  try {
    const raw = localStorage.getItem(STATE_KEY_PREFIX + pid);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultState(),
        ...parsed,
        openModules: parsed.openModules || { m1: true },
        completedLessons: parsed.completedLessons || {},
        completedLabs: parsed.completedLabs || {},
        completedChecks: parsed.completedChecks || {},
        completedTryIt: parsed.completedTryIt || {},
        completedInterviews: parsed.completedInterviews || {},
        wbState: parsed.wbState || {}
      };
    }
  } catch (_) {}
  return createDefaultState();
}

let STATE = loadStateFor(CURRENT_PLAYER);

function persistState() {
  try {
    localStorage.setItem(ACTIVE_PLAYER_KEY, CURRENT_PLAYER);
    localStorage.setItem(STATE_KEY_PREFIX + CURRENT_PLAYER, JSON.stringify(STATE));
  } catch (_) {}
}

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function fmtInline(s) {
  return escHtml(s).replace(/`([^`]+)`/g, "<code>$1</code>");
}

function escAttr(s) {
  return escHtml(s)
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\n/g, "&#10;")
    .replace(/\r/g, "&#13;");
}

/* Single-Pass Deterministic Warm Pinterest Syntax Highlighter */
const SYNTAX_RE = /((?:#|--|\/\/)[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(SELECT|FROM|WHERE|WITH|RECURSIVE|AS|JOIN|LEFT|INNER|ON|GROUP|BY|ORDER|DESC|ASC|UNION|ALL|CAST|DATE_TRUNC|COALESCE|NULLIF|LAG|OVER|PARTITION|ROW_NUMBER|COUNT|DISTINCT|SUM|AVG|ROUND|AND|OR|NOT|IN|CASE|WHEN|THEN|ELSE|END|CREATE|VIEW|EXTRACT|INTERVAL|def|return|import|from|class|if|elif|else|for|while|try|except|raise|assert|with|True|False|None)\b|\b(\d+(?:\.\d+)?)\b/g;

function highlightSyntax(rawCode) {
  const src = String(rawCode ?? "");
  let out = "";
  let last = 0;
  SYNTAX_RE.lastIndex = 0;
  let m;
  while ((m = SYNTAX_RE.exec(src)) !== null) {
    if (m.index > last) out += escHtml(src.slice(last, m.index));
    const tok = escHtml(m[0]);
    if (m[1]) out += `<span class="tok-com">${tok}</span>`;
    else if (m[2]) out += `<span class="tok-str">${tok}</span>`;
    else if (m[3]) out += `<span class="tok-kw">${tok}</span>`;
    else if (m[4]) out += `<span class="tok-num">${tok}</span>`;
    else out += tok;
    last = SYNTAX_RE.lastIndex;
  }
  if (last < src.length) out += escHtml(src.slice(last));
  return out;
}

function calculateXP(st) {
  let xp = 0;
  for (const item of FLAT_LESSONS) {
    if (st.completedLessons[item.key]) xp += 30;
  }
  xp += Object.keys(st.completedLabs || {}).filter(k => st.completedLabs[k]).length * 60;
  xp += Object.keys(st.completedChecks || {}).filter(k => st.completedChecks[k]).length * 20;
  xp += Object.keys(st.completedTryIt || {}).filter(k => st.completedTryIt[k]).length * 10;
  xp += Object.keys(st.completedInterviews || {}).filter(k => st.completedInterviews[k]).length * 25;
  return xp;
}

function getTierName(xp) {
  let name = MASTERY_TIERS[0][1];
  for (const [minXp, label] of MASTERY_TIERS) {
    if (xp >= minXp) name = label;
  }
  return name;
}

let toastHandle = null;
function notify(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => el.classList.remove("show"), 2300);
}

function preserveFocusScroll(fn) {
  const active = document.activeElement;
  const fKey = active && active.getAttribute ? active.getAttribute("data-focus-key") : null;
  const sy = typeof window.scrollY === "number" ? window.scrollY : 0;
  fn();
  if (typeof window.scrollTo === "function") window.scrollTo(0, sy);
  if (fKey) {
    const sel = `[data-focus-key="${CSS && CSS.escape ? CSS.escape(fKey) : fKey}"]`;
    const next = document.querySelector(sel);
    if (next && next.focus) next.focus({ preventScroll: true });
  }
}

function copyPayload(text, btn) {
  const onDone = () => {
    if (btn) {
      const prev = btn.dataset.prevHtml || btn.innerHTML;
      btn.dataset.prevHtml = prev;
      btn.innerHTML = `${ICONS.check} Copied`;
      btn.classList.add("copied");
      setTimeout(() => {
        btn.innerHTML = prev;
        btn.classList.remove("copied");
      }, 1300);
    }
    notify("Copied to clipboard");
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(onDone, () => legacyCopy(text, onDone));
  } else {
    legacyCopy(text, onDone);
  }
}

function legacyCopy(text, onDone) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    if (onDone) onDone();
  } catch (_) {
    notify("Copy manually from block");
  }
  ta.remove();
}

function triggerDownload(filename, content) {
  const base = filename.split("/").pop();
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = base;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  notify(`Downloaded ${base}`);
}

function bindCopyTriggers(root) {
  root.querySelectorAll("[data-copy-id]").forEach(btn => {
    btn.onclick = () => {
      const id = +btn.getAttribute("data-copy-id");
      copyPayload(COPY_STORE[id] || "", btn);
    };
  });
}

function syncThemeUI() {
  const root = document.documentElement;
  if (STATE.theme === "light" || STATE.theme === "dark") {
    root.setAttribute("data-theme", STATE.theme);
  } else {
    root.removeAttribute("data-theme");
  }
  const pal = STATE.palette || "sunset";
  root.setAttribute("data-palette", pal);
  document.querySelectorAll(".palette-dot").forEach(dot => {
    const isAct = dot.dataset.palette === pal;
    dot.classList.toggle("active", isAct);
    dot.setAttribute("aria-pressed", String(isAct));
  });
  const btn = document.getElementById("themeToggleBtn");
  if (btn) {
    const isDark = STATE.theme === "dark" ||
      (STATE.theme === "auto" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    btn.innerHTML = isDark ? ICONS.sun : ICONS.moon;
    btn.title = isDark ? "Switch to light glow mode" : "Switch to dark mode";
  }
}

function wrapSvgText(str, limit) {
  const words = String(str || "").split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= limit) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

/* 1:1 Native-Scale Architectural SVG Figure (664px max for 5 stages — zero desktop horizontal scrollbar) */
function renderArchFigure(lessonKey, diag) {
  if (!diag || !diag.stages || !diag.stages.length) return "";
  const sel = STATE.diagStageIdx[lessonKey] || 0;
  const stg = diag.stages[sel] || diag.stages[0];
  const n = diag.stages.length;
  const bw = n <= 4 ? 148 : 120;
  const bh = 76;
  const gap = n <= 4 ? 16 : 13;
  const totalW = n * bw + (n - 1) * gap + 12;

  const toneMap = {
    sage: ["var(--sage-soft)", "var(--sage)"],
    clay: ["var(--clay-soft)", "var(--clay)"],
    slate: ["var(--slate-soft)", "var(--slate)"],
    ochre: ["var(--ochre-soft)", "var(--ochre)"]
  };

  const nodes = diag.stages.map((s, i) => {
    const x = 6 + i * (bw + gap);
    const y = 8;
    const [fill, stroke] = toneMap[s.tone] || toneMap.slate;
    const active = i === sel;
    const tLines = wrapSvgText(s.label, n <= 4 ? 19 : 16);
    const sLines = wrapSvgText(s.sub, n <= 4 ? 23 : 20);
    const ty = tLines.length > 1 ? y + 23 : y + 29;
    const sy = tLines.length > 1 ? y + 52 : y + 48;
    const arrow = i < n - 1
      ? `<path d="M ${x + bw + 2} ${y + bh / 2} L ${x + bw + gap - 4} ${y + bh / 2}" stroke="var(--border-strong)" stroke-width="1.4" marker-end="url(#archArr)"/>`
      : "";
    return `
      <g class="arch-node" role="button" tabindex="0" style="cursor:pointer" data-focus-key="arch-${lessonKey}-${i}" data-ni="${i}" aria-pressed="${active}" aria-label="${escAttr(s.label)}">
        <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 2.2 : 1.1}"/>
        <text x="${x + bw / 2}" y="${ty}" text-anchor="middle" font-size="11.4" font-weight="700" fill="var(--ink-heading)">
          ${tLines.map((ln, li) => `<tspan x="${x + bw / 2}" dy="${li === 0 ? 0 : 13}">${escHtml(ln)}</tspan>`).join("")}
        </text>
        <text x="${x + bw / 2}" y="${sy}" text-anchor="middle" font-size="10" fill="var(--ink-muted)">
          ${sLines.map((ln, li) => `<tspan x="${x + bw / 2}" dy="${li === 0 ? 0 : 11}">${escHtml(ln)}</tspan>`).join("")}
        </text>
      </g>${arrow}`;
  }).join("");

  return `
    <figure class="arch-figure" id="sec-diagram">
      <div class="arch-fig-head">
        <span>${escHtml(diag.caption)}</span>
        <span>Interactive</span>
      </div>
      <div class="arch-svg-wrap">
        <svg viewBox="0 0 ${totalW} 92" style="min-width:${Math.min(totalW, 560)}px;max-width:${totalW}px;width:100%;height:auto;display:block;margin:0 auto">
          <defs>
            <marker id="archArr" markerWidth="6" markerHeight="6" refX="4.5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--ink-muted)"/>
            </marker>
          </defs>
          ${nodes}
        </svg>
      </div>
      <figcaption class="arch-caption" aria-live="polite">
        <strong>Stage ${sel + 1} — ${escHtml(stg.label)}:</strong> ${fmtInline(stg.detail)}
      </figcaption>
    </figure>`;
}

function renderCodeWidget(lessonKey, tabs) {
  if (!tabs || !tabs.length) return "";
  const cur = STATE.codeTabIdx[lessonKey] || 0;
  const activeTab = tabs[cur] || tabs[0];
  const cid = regCopy(activeTab.code);

  return `
    <div class="code-widget" id="sec-code">
      <div class="code-tabbar">
        <div class="code-tabs" role="tablist">
          ${tabs.map((t, i) => `<button type="button" role="tab" aria-selected="${i === cur}" class="code-tab-btn ${i === cur ? "active" : ""}" data-focus-key="ctab-${lessonKey}-${i}" data-ctab="${i}">${escHtml(t.label)}</button>`).join("")}
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-size:0.72rem;color:var(--code-muted);font-family:'JetBrains Mono',monospace">${escHtml(activeTab.lang)}</span>
          <button type="button" class="code-copy-btn" data-copy-id="${cid}">${ICONS.copy} Copy</button>
        </div>
      </div>
      <pre><code>${highlightSyntax(activeTab.code)}</code></pre>
    </div>`;
}

function updateReadingSpy() {
  const hairline = document.getElementById("readingHairline");
  if (STATE.view !== "lesson") {
    if (hairline) hairline.style.width = "0%";
    return;
  }
  if (hairline && typeof document.documentElement.scrollHeight === "number") {
    const docEl = document.documentElement;
    const maxScroll = Math.max(1, (docEl.scrollHeight || 1) - (window.innerHeight || 1));
    const pct = Math.min(100, Math.max(0, ((window.scrollY || 0) / maxScroll) * 100));
    hairline.style.width = pct.toFixed(1) + "%";
  }
  const tocLinks = Array.from(document.querySelectorAll(".toc-list a"));
  if (!tocLinks.length) return;
  let activeId = tocLinks[0].getAttribute("href")?.slice(1) || "";
  for (const link of tocLinks) {
    const id = (link.getAttribute("href") || "").slice(1);
    const sec = id ? document.getElementById(id) : null;
    if (sec && typeof sec.getBoundingClientRect === "function") {
      if (sec.getBoundingClientRect().top <= 130) activeId = id;
    }
  }
  tocLinks.forEach(a => {
    a.classList.toggle("active", a.getAttribute("href") === "#" + activeId);
  });
}

function renderChromeAndSidebar() {
  document.getElementById("sidebarToggleBtn").innerHTML = ICONS.sidebar;
  document.getElementById("searchIconSlot").innerHTML = ICONS.search;
  syncThemeUI();

  const layout = document.getElementById("lmsLayout");
  layout.classList.toggle("sidebar-collapsed", !!STATE.sidebarCollapsed);

  const doneCount = FLAT_LESSONS.filter(x => STATE.completedLessons[x.key]).length;
  const totalCount = FLAT_LESSONS.length;
  const pct = Math.round((doneCount / totalCount) * 100);
  const xp = calculateXP(STATE);

  document.getElementById("topBarFill").style.width = pct + "%";
  document.getElementById("topProgressTxt").textContent = `${pct}%`;

  document.getElementById("sideTierName").textContent = getTierName(xp);
  document.getElementById("sideXpTxt").textContent = `${xp} XP · ${doneCount}/${totalCount}`;
  document.getElementById("sideBarFill").style.width = pct + "%";
  document.getElementById("sideProgress").setAttribute("aria-valuenow", String(doneCount));

  document.querySelectorAll(".topnav-link").forEach(btn => {
    const act = btn.dataset.view === STATE.view;
    btn.classList.toggle("active", act);
    if (act) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });

  document.querySelectorAll("[data-player]").forEach(btn => {
    const act = btn.dataset.player === CURRENT_PLAYER;
    btn.classList.toggle("active", act);
    btn.setAttribute("aria-pressed", String(act));
  });

  const tree = document.getElementById("sidebarTree");
  tree.innerHTML = COURSE_MODULES.map(mod => {
    const isOpen = !!STATE.openModules[mod.id];
    const modDone = mod.lessons.filter(l => STATE.completedLessons[l.id]).length;
    return `
      <div class="mod-group">
        <button type="button" class="mod-group-btn" data-focus-key="sb-mod-${mod.id}" data-mod-toggle="${mod.id}" aria-expanded="${isOpen}">
          <div>
            <span class="mod-eyebrow">Module ${String(mod.num).padStart(2, "0")}</span>
            <span class="mod-group-title">${escHtml(mod.title)}</span>
          </div>
          <span class="mod-group-meta">
            <span>${modDone}/${mod.lessons.length}</span>
            ${isOpen ? ICONS.chevronDown : ICONS.chevronRight}
          </span>
        </button>
        ${isOpen ? `
          <ul class="lesson-list">
            ${mod.lessons.map(les => {
              const isAct = STATE.view === "lesson" && STATE.lessonKey === les.id;
              const isDone = !!STATE.completedLessons[les.id];
              const icon = isDone ? ICONS.checkCircle : isAct ? ICONS.activeCircle : ICONS.emptyCircle;
              return `
                <li>
                  <button type="button" class="lesson-nav-btn ${isAct ? "active" : ""}" data-focus-key="sb-les-${les.id}" data-les-nav="${les.id}">
                    <span class="lesson-status-icon ${isDone ? "done" : ""}">${icon}</span>
                    <span>${escHtml(les.id)} ${escHtml(les.title)}</span>
                    <span class="lesson-dur">${les.type === "Interactive Lab" ? "Lab" : escHtml(les.duration)}</span>
                  </button>
                </li>`;
            }).join("")}
          </ul>` : ""}
      </div>`;
  }).join("");

  tree.querySelectorAll("[data-mod-toggle]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.modToggle;
      STATE.openModules[id] = !STATE.openModules[id];
      persistState();
      preserveFocusScroll(() => renderChromeAndSidebar());
    };
  });

  tree.querySelectorAll("[data-les-nav]").forEach(btn => {
    btn.onclick = () => {
      openLesson(btn.dataset.lesNav);
      document.getElementById("lmsLayout").classList.remove("mobile-sidebar-open");
    };
  });
}

function openLesson(lessonKey) {
  const found = FLAT_LESSONS.find(x => x.key === lessonKey) || FLAT_LESSONS[0];
  STATE.view = "lesson";
  STATE.lessonKey = found.key;
  STATE.openModules[found.mod.id] = true;
  persistState();
  renderAll();
  if (typeof window.scrollTo === "function") window.scrollTo({ top: 0, behavior: "smooth" });
  const activeSideEl = document.querySelector(".lesson-nav-btn.active");
  if (activeSideEl && typeof activeSideEl.scrollIntoView === "function") {
    activeSideEl.scrollIntoView({ block: "nearest" });
  }
}

function renderLessonWorkspace(main) {
  const idx = FLAT_LESSONS.findIndex(x => x.key === STATE.lessonKey);
  const entry = FLAT_LESSONS[idx >= 0 ? idx : 0];
  const { mod, les } = entry;
  const prevEntry = idx > 0 ? FLAT_LESSONS[idx - 1] : null;
  const nextEntry = idx < FLAT_LESSONS.length - 1 ? FLAT_LESSONS[idx + 1] : null;
  const isCompleted = !!STATE.completedLessons[les.id];
  const pickedAns = STATE.checkPicks[les.id];

  const showAnalyst = STATE.lens === "all" || STATE.lens === "analyst";
  const showBuilder = STATE.lens === "all" || STATE.lens === "builder";

  const tocAnchors = [
    ...les.sections.map((s, si) => [`sec-p-${si}`, s.heading]),
    ...(les.diagram ? [["sec-diagram", "Architecture Diagram"]] : []),
    ...(les.codeTabs ? [["sec-code", "Implementation Code"]] : []),
    ...(les.labId ? [["sec-workbench", "Interactive Workbench"]] : []),
    ["sec-checkpoint", "Knowledge Check"]
  ];

  main.innerHTML = `
    <div class="lesson-stage">
      <article class="reading-sheet">
        <div class="lesson-breadcrumb">
          <span>Module ${mod.num}: ${escHtml(mod.title)} &nbsp;/&nbsp; Lesson ${escHtml(les.id)}</span>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <span class="tag-subtle ${les.type === "Interactive Lab" ? "ochre" : "slate"}">${escHtml(les.type)}</span>
            <span class="tag-subtle">${escHtml(les.duration)} · +${les.xp} XP</span>
            ${isCompleted ? `<span class="tag-subtle sage">${ICONS.checkCircle} Completed</span>` : ""}
          </div>
        </div>

        <h1 class="lesson-h1">${escHtml(les.id)} — ${escHtml(les.title)}</h1>
        <div class="lesson-lead-bar">
          <p class="lesson-lead">${fmtInline(les.lead)}</p>
          <div class="lesson-lens-bar">
            <span>Role Callouts:</span>
            <div class="segmented-control" role="group" aria-label="Filter role perspective notes">
              <button type="button" class="seg-btn lens-opt ${STATE.lens === "all" ? "active" : ""}" data-focus-key="lens-all" data-lens="all">Both Tracks</button>
              <button type="button" class="seg-btn lens-opt ${STATE.lens === "analyst" ? "active" : ""}" data-focus-key="lens-an" data-lens="analyst">Data Analyst</button>
              <button type="button" class="seg-btn lens-opt ${STATE.lens === "builder" ? "active" : ""}" data-focus-key="lens-bu" data-lens="builder">Systems Builder</button>
            </div>
          </div>
        </div>

        <div class="prose-section">
          ${les.sections.map((sec, si) => `
            <div id="sec-p-${si}">
              <h2>${escHtml(sec.heading)}</h2>
              ${sec.bodyHtml}
            </div>`).join("")}

          ${les.diagram ? renderArchFigure(les.id, les.diagram) : ""}
          ${les.codeTabs ? renderCodeWidget(les.id, les.codeTabs) : ""}

          ${les.labId ? `<div id="sec-workbench"></div>` : ""}

          ${showAnalyst && les.analystCallout ? `
            <div class="callout">
              <div class="callout-label">${ICONS.database} Data Analyst &amp; Interview Perspective</div>
              <p>${fmtInline(les.analystCallout)}</p>
            </div>` : ""}

          ${showBuilder && les.builderCallout ? `
            <div class="callout builder">
              <div class="callout-label">${ICONS.terminal} Systems &amp; Agentic Builder Perspective</div>
              <p>${fmtInline(les.builderCallout)}</p>
            </div>` : ""}
        </div>

        <section class="checkpoint-box" id="sec-checkpoint">
          <div class="checkpoint-kicker">Formative Knowledge Check · +20 XP</div>
          <div class="checkpoint-q">${fmtInline(les.checkpoint.question)}</div>
          <div>
            ${les.checkpoint.options.map((opt, oi) => {
              let cls = "radio-opt cp-opt";
              if (pickedAns === oi) {
                cls += oi === les.checkpoint.answerIdx ? " is-correct" : " is-wrong";
              }
              return `<button type="button" class="${cls}" data-focus-key="cp-${les.id}-${oi}" data-oi="${oi}">
                <span class="radio-dot"></span>
                <span>${fmtInline(opt)}</span>
              </button>`;
            }).join("")}
          </div>
          ${pickedAns !== undefined ? `
            <div class="checkpoint-feedback ${pickedAns === les.checkpoint.answerIdx ? "" : "wrong"}">
              <strong>${pickedAns === les.checkpoint.answerIdx ? "Correct." : "Revisit the mechanism above."}</strong>
              ${fmtInline(les.checkpoint.explanation)}
            </div>` : ""}
        </section>

        ${les.tryIt && les.tryIt.length ? `
          <section style="margin-top:22px">
            <h3 style="font-size:0.95rem;margin-bottom:6px">10-Minute Applied Practice (+10 XP each)</h3>
            <ul class="practice-checklist">
              ${les.tryIt.map((item, ti) => {
                const tk = `${les.id}:${ti}`;
                return `
                  <li class="practice-row">
                    <label>
                      <input type="checkbox" class="tryit-chk" data-focus-key="try-${tk}" data-tk="${tk}" ${STATE.completedTryIt[tk] ? "checked" : ""}>
                      <span>${fmtInline(item)}</span>
                    </label>
                  </li>`;
              }).join("")}
            </ul>
          </section>` : ""}

        <footer class="lesson-pager">
          <div>
            ${prevEntry
              ? `<button type="button" class="pager-prev-btn" id="prevLesBtn">
                  ${ICONS.chevronLeft}
                  <span class="pager-prev-meta">
                    <span class="pager-eyebrow">Previous · ${escHtml(prevEntry.les.id)}</span>
                    <span class="pager-title">${escHtml(prevEntry.les.title)}</span>
                  </span>
                </button>`
              : `<span></span>`}
          </div>
          <div style="display:flex;gap:8px;align-items:center;justify-content:flex-end">
            <button type="button" class="${isCompleted ? "btn-outline" : "btn-sage"}" id="completeNextBtn">
              <span>${isCompleted
                ? (nextEntry ? `Next: Lesson ${escHtml(nextEntry.les.id)}` : "Open Interview Simulator")
                : (nextEntry ? "Mark Complete & Continue" : "Complete Final Lesson")}</span>
              ${ICONS.arrowRight}
            </button>
          </div>
        </footer>
      </article>

      <aside class="right-rail" aria-label="Lesson outline and summary">
        <div class="rail-card">
          <div class="rail-heading">On This Page</div>
          <ul class="toc-list">
            ${tocAnchors.map(([aid, label], ti) => `<li><a href="#${aid}" class="${ti === 0 ? "active" : ""}">${escHtml(label)}</a></li>`).join("")}
          </ul>
        </div>
        <div class="rail-card" style="border-left:3px solid var(--sage)">
          <div class="rail-heading">Key Takeaway</div>
          <p style="margin:0;color:var(--ink-body);line-height:1.52">${fmtInline(les.takeaway)}</p>
        </div>
        <div class="rail-card">
          <div class="rail-heading">Curriculum Basis</div>
          <p style="margin:0;color:var(--ink-muted);line-height:1.45">${escHtml(mod.sourceBasis)}</p>
        </div>
      </aside>
    </div>`;

  main.querySelectorAll(".lens-opt").forEach(b => {
    b.onclick = () => {
      STATE.lens = b.dataset.lens;
      persistState();
      preserveFocusScroll(() => renderAll());
    };
  });

  if (les.labId) {
    const mountWb = () => {
      const slot = main.querySelector("#sec-workbench");
      if (!slot) return;
      slot.innerHTML = renderWorkbench(les.labId, STATE, regCopy);
      bindWorkbenchEvents(
        slot,
        les.labId,
        STATE,
        lid => {
          if (!STATE.completedLabs[lid]) {
            STATE.completedLabs[lid] = true;
            persistState();
            notify("Diagnostic Lab completed (+60 XP)");
            renderChromeAndSidebar();
          }
        },
        () => {
          persistState();
          preserveFocusScroll(() => {
            mountWb();
            bindCopyTriggers(slot);
          });
        }
      );
      bindCopyTriggers(slot);
    };
    mountWb();
  }

  main.querySelectorAll(".arch-node").forEach(g => {
    const pick = () => {
      STATE.diagStageIdx[les.id] = +g.dataset.ni;
      persistState();
      preserveFocusScroll(() => renderAll());
    };
    g.onclick = pick;
    g.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
    };
  });

  main.querySelectorAll("[data-ctab]").forEach(b => {
    b.onclick = () => {
      STATE.codeTabIdx[les.id] = +b.dataset.ctab;
      persistState();
      preserveFocusScroll(() => renderAll());
    };
  });

  main.querySelectorAll(".cp-opt").forEach(b => {
    b.onclick = () => {
      const oi = +b.dataset.oi;
      STATE.checkPicks[les.id] = oi;
      if (oi === les.checkpoint.answerIdx && !STATE.completedChecks[les.id]) {
        STATE.completedChecks[les.id] = true;
        notify("Knowledge check passed (+20 XP)");
      }
      persistState();
      preserveFocusScroll(() => renderAll());
    };
  });

  main.querySelectorAll(".tryit-chk").forEach(chk => {
    chk.onchange = () => {
      STATE.completedTryIt[chk.dataset.tk] = chk.checked;
      persistState();
      if (chk.checked) notify("Applied exercise recorded (+10 XP)");
      preserveFocusScroll(() => renderChromeAndSidebar());
    };
  });

  const prevBtn = main.querySelector("#prevLesBtn");
  if (prevBtn && prevEntry) prevBtn.onclick = () => openLesson(prevEntry.key);

  const nextBtn = main.querySelector("#completeNextBtn");
  if (nextBtn) {
    nextBtn.onclick = () => {
      if (!STATE.completedLessons[les.id]) {
        STATE.completedLessons[les.id] = true;
        persistState();
        notify(`Lesson ${les.id} completed (+30 XP)`);
      }
      if (nextEntry) {
        openLesson(nextEntry.key);
      } else {
        STATE.view = "interview";
        persistState();
        renderAll();
        if (typeof window.scrollTo === "function") window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
  }

  bindCopyTriggers(main);
  updateReadingSpy();
}

function renderOverviewWorkspace(main) {
  const doneLessons = FLAT_LESSONS.filter(x => STATE.completedLessons[x.key]).length;
  const doneLabs = Object.keys(STATE.completedLabs).filter(k => STATE.completedLabs[k]).length;
  const doneIv = Object.keys(STATE.completedInterviews).filter(k => STATE.completedInterviews[k]).length;

  main.innerHTML = `
    <div class="wide-stage">
      <div class="reading-sheet" style="margin-bottom:20px">
        <div class="lesson-breadcrumb">
          <span>Course Overview &amp; Syllabus</span>
          <span class="tag-subtle sage">10 Modules · 30 Lessons · 10 Diagnostic Labs</span>
        </div>
        <h1 class="lesson-h1">Applied Agentic AI &amp; Data Analytics with Claude</h1>
        <p class="lesson-lead" style="margin-bottom:18px">A structured specialization synthesized from Anthropic Academy, DeepLearning.AI's Agentic AI curriculum, Coursera &amp; DataCamp's GenAI Analytics tracks, and Educative's Context Engineering systems design—built for first-principles intuition and 2026 hiring loops.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px">
          <div style="padding:12px 14px;border:1px solid var(--border);border-radius:6px;background:var(--bg-subtle)">
            <div style="font-size:0.73rem;color:var(--ink-muted);text-transform:uppercase;font-weight:700">Lessons Completed</div>
            <div style="font-size:1.28rem;font-weight:700;color:var(--ink-heading)">${doneLessons} / ${FLAT_LESSONS.length}</div>
          </div>
          <div style="padding:12px 14px;border:1px solid var(--border);border-radius:6px;background:var(--bg-subtle)">
            <div style="font-size:0.73rem;color:var(--ink-muted);text-transform:uppercase;font-weight:700">Diagnostic Labs</div>
            <div style="font-size:1.28rem;font-weight:700;color:var(--ink-heading)">${doneLabs} / 10</div>
          </div>
          <div style="padding:12px 14px;border:1px solid var(--border);border-radius:6px;background:var(--bg-subtle)">
            <div style="font-size:0.73rem;color:var(--ink-muted);text-transform:uppercase;font-weight:700">Interview Scenarios</div>
            <div style="font-size:1.28rem;font-weight:700;color:var(--ink-heading)">${doneIv} / ${INTERVIEW_SCENARIOS.length}</div>
          </div>
        </div>
      </div>

      <div class="overview-grid">
        ${COURSE_MODULES.map(mod => {
          const mDone = mod.lessons.filter(l => STATE.completedLessons[l.id]).length;
          return `
            <div class="syllabus-card">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                  <span class="mod-eyebrow" style="margin:0">Module ${String(mod.num).padStart(2, "0")}</span>
                  <span class="tag-subtle ${mDone === mod.lessons.length ? "sage" : ""}">${mDone}/${mod.lessons.length} Complete</span>
                </div>
                <h3 style="font-size:1.02rem;margin-bottom:6px">${escHtml(mod.title)}</h3>
                <p style="font-size:0.85rem;color:var(--ink-muted);margin-bottom:10px">${escHtml(mod.subtitle)}</p>
                <ul style="margin:0;padding-left:18px;font-size:0.825rem;color:var(--ink-body)">
                  ${mod.lessons.map(l => `<li style="margin-bottom:4px">${escHtml(l.id)} ${escHtml(l.title)}</li>`).join("")}
                </ul>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border)">
                <span style="font-size:0.73rem;color:var(--ink-muted)">${escHtml(mod.sourceBasis)}</span>
                <button type="button" class="btn-outline ov-open-btn" data-les="${mod.lessons[0].id}" style="padding:5px 10px;font-size:0.79rem"><span>Open</span> ${ICONS.arrowRight}</button>
              </div>
            </div>`;
        }).join("")}
      </div>
    </div>`;

  main.querySelectorAll(".ov-open-btn").forEach(b => {
    b.onclick = () => openLesson(b.dataset.les);
  });
}

function renderInterviewWorkspace(main) {
  const topics = ["All", ...new Set(INTERVIEW_SCENARIOS.map(x => x.topic))];
  const list = STATE.ivTopic === "All"
    ? INTERVIEW_SCENARIOS
    : INTERVIEW_SCENARIOS.filter(x => x.topic === STATE.ivTopic);

  main.innerHTML = `
    <div class="wide-stage">
      <div class="reading-sheet" style="margin-bottom:20px">
        <div class="lesson-breadcrumb">
          <span>2026 Technical &amp; Case Interview Simulator</span>
          <span class="tag-subtle sage">${INTERVIEW_SCENARIOS.length} Curated Scenarios · +25 XP Each</span>
        </div>
        <h1 class="lesson-h1">Data Analytics &amp; Agentic Systems Interview Prep</h1>
        <p class="lesson-lead" style="margin-bottom:16px">Test your approach on each scenario, then inspect what hiring managers evaluate, common pitfalls, model spoken answers, and reference code.</p>
        <div class="wb-btn-row" style="margin-bottom:0">
          ${topics.map((t, ti) => `<button type="button" class="btn-outline iv-topic-btn ${STATE.ivTopic === t ? "active" : ""}" data-focus-key="ivt-${ti}" data-topic="${escAttr(t)}">${escHtml(t)}</button>`).join("")}
        </div>
      </div>

      <div style="display:grid;gap:16px">
        ${list.map((sc, idx) => {
          const pk = STATE.ivPicks[sc.id];
          const open = !!STATE.ivExpanded[sc.id] || pk === sc.answerIdx;
          const ready = !!STATE.completedInterviews[sc.id];
          const cid = regCopy(sc.code);
          return `
            <article class="scenario-sheet">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <span class="tag-subtle slate">${escHtml(sc.topic)}</span>
                  <span class="tag-subtle">Track: ${escHtml(sc.track)}</span>
                </div>
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.82rem;font-weight:600;cursor:pointer">
                  <input type="checkbox" class="iv-ready-chk" data-focus-key="ivr-${sc.id}" data-id="${sc.id}" ${ready ? "checked" : ""} style="accent-color:var(--sage)">
                  <span>${ready ? "Prepared (+25 XP)" : "Mark Prepared (+25 XP)"}</span>
                </label>
              </div>
              <h3 style="font-size:1.06rem;margin-bottom:6px">${idx + 1}. ${escHtml(sc.title)}</h3>
              <p style="font-size:0.94rem;color:var(--ink-heading);margin-bottom:12px">${fmtInline(sc.question)}</p>

              <div style="margin-bottom:10px">
                <div style="font-size:0.78rem;font-weight:600;color:var(--ink-muted);margin-bottom:6px">${fmtInline(sc.warmupQ)}</div>
                ${sc.options.map((o, oi) => {
                  let cls = "radio-opt iv-opt";
                  if (pk === oi) cls += oi === sc.answerIdx ? " is-correct" : " is-wrong";
                  return `<button type="button" class="${cls}" data-focus-key="ivo-${sc.id}-${oi}" data-id="${sc.id}" data-oi="${oi}"><span class="radio-dot"></span><span>${fmtInline(o)}</span></button>`;
                }).join("")}
              </div>

              <button type="button" class="btn-outline iv-toggle-btn" data-focus-key="ivx-${sc.id}" data-id="${sc.id}" aria-expanded="${open}">
                ${open ? "Hide Evaluation Rubric & Model Answer" : "Show Evaluation Rubric & Model Answer"}
              </button>

              ${open ? `
                <div style="margin-top:14px">
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px">
                    <div class="callout" style="margin:0"><div class="callout-label">What Interviewers Evaluate</div><p>${fmtInline(sc.testing)}</p></div>
                    <div class="callout warning" style="margin:0"><div class="callout-label">Common Rejection Pitfall</div><p>${fmtInline(sc.pitfall)}</p></div>
                  </div>
                  <div class="callout builder" style="margin:10px 0"><div class="callout-label">Standout Spoken Structure</div><p>${fmtInline(sc.modelAnswer)}</p></div>
                  <div class="code-widget" style="margin:0">
                    <div class="code-tabbar">
                      <span style="padding:7px 12px;font-size:0.76rem;color:var(--code-muted)">Reference Implementation</span>
                      <button type="button" class="code-copy-btn" data-copy-id="${cid}">${ICONS.copy} Copy</button>
                    </div>
                    <pre><code>${highlightSyntax(sc.code)}</code></pre>
                  </div>
                </div>` : ""}
            </article>`;
        }).join("")}
      </div>
    </div>`;

  main.querySelectorAll(".iv-topic-btn").forEach(b => {
    b.onclick = () => { STATE.ivTopic = b.dataset.topic; persistState(); preserveFocusScroll(() => renderAll()); };
  });
  main.querySelectorAll(".iv-opt").forEach(b => {
    b.onclick = () => {
      const id = b.dataset.id;
      const oi = +b.dataset.oi;
      STATE.ivPicks[id] = oi;
      const sc = INTERVIEW_SCENARIOS.find(x => x.id === id);
      if (sc && oi === sc.answerIdx) STATE.ivExpanded[id] = true;
      persistState();
      preserveFocusScroll(() => renderAll());
    };
  });
  main.querySelectorAll(".iv-toggle-btn").forEach(b => {
    b.onclick = () => {
      const id = b.dataset.id;
      STATE.ivExpanded[id] = !STATE.ivExpanded[id];
      persistState();
      preserveFocusScroll(() => renderAll());
    };
  });
  main.querySelectorAll(".iv-ready-chk").forEach(chk => {
    chk.onchange = () => {
      STATE.completedInterviews[chk.dataset.id] = chk.checked;
      persistState();
      if (chk.checked) notify("Scenario marked prepared (+25 XP)");
      preserveFocusScroll(() => renderAll());
    };
  });
  bindCopyTriggers(main);
}

function renderGlossaryRows(filterText) {
  const q = String(filterText || "").trim().toLowerCase();
  const rows = !q
    ? COURSE_GLOSSARY
    : COURSE_GLOSSARY.filter(g =>
        g.term.toLowerCase().includes(q) ||
        g.cat.toLowerCase().includes(q) ||
        g.def.toLowerCase().includes(q) ||
        g.analogy.toLowerCase().includes(q)
      );

  if (!rows.length) {
    return `<p style="color:var(--ink-muted);font-size:0.9rem">No matching terms found for "${escHtml(filterText)}".</p>`;
  }

  return `
    <div class="data-table-wrap">
      <table class="clean-table">
        <thead><tr><th style="width:20%">Concept</th><th style="width:41%">First-Principles Definition</th><th style="width:30%">Analyst / Spreadsheet Analogy</th><th style="width:9%">Module</th></tr></thead>
        <tbody>
          ${rows.map(g => {
            const targetLesson = COURSE_MODULES[g.modIdx]?.lessons[0]?.id || "1.1";
            return `<tr>
              <td><strong>${escHtml(g.term)}</strong><br><span class="tag-subtle" style="margin-top:4px">${escHtml(g.cat)}</span></td>
              <td>${fmtInline(g.def)}</td>
              <td style="color:var(--ink-muted)">${fmtInline(g.analogy)}</td>
              <td><button type="button" class="btn-outline gloss-go" data-les="${targetLesson}" style="padding:4px 8px;font-size:0.75rem"><span>M${g.modIdx + 1}</span> ${ICONS.arrowRight}</button></td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>`;
}

function renderReferenceWorkspace(main) {
  const tpl = STARTER_TEMPLATES[STATE.tplIdx] || STARTER_TEMPLATES[0];
  const cid = regCopy(tpl.code);

  main.innerHTML = `
    <div class="wide-stage">
      <div class="reading-sheet">
        <div class="lesson-breadcrumb">
          <span>Reference Hub</span>
          <span class="tag-subtle">${STARTER_TEMPLATES.length} Production Templates · ${COURSE_GLOSSARY.length} Glossary Concepts</span>
        </div>
        <h1 class="lesson-h1">Starter Repository Templates &amp; Concept Translator</h1>
        <p class="lesson-lead" style="padding-bottom:18px;border-bottom:1px solid var(--border);margin-bottom:24px">Copy or download drop-in configuration files for your analytics and Claude Code repositories, or search the first-principles glossary below.</p>

        <h2 style="font-size:1.15rem;margin-bottom:10px">1. Production Starter Kit</h2>
        <div class="wb-btn-row">
          ${STARTER_TEMPLATES.map((t, i) => `<button type="button" class="btn-outline tpl-tab ${i === STATE.tplIdx ? "active" : ""}" data-focus-key="tpl-${i}" data-i="${i}">${escHtml(t.filename)}</button>`).join("")}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <div style="font-size:0.87rem;color:var(--ink-muted)"><strong>${escHtml(tpl.category)}:</strong> ${fmtInline(tpl.summary)}</div>
          <div style="display:flex;gap:8px">
            <button type="button" class="btn-outline" id="dlTemplateBtn">${ICONS.download} Download</button>
            <button type="button" class="btn-sage" data-copy-id="${cid}">${ICONS.copy} Copy File</button>
          </div>
        </div>
        <div class="code-widget" style="margin-top:0;margin-bottom:34px">
          <div class="code-tabbar"><span style="padding:8px 12px;font-size:0.78rem;color:var(--code-muted)">${escHtml(tpl.filename)}</span></div>
          <pre><code>${highlightSyntax(tpl.code)}</code></pre>
        </div>

        <h2 style="font-size:1.15rem;margin-bottom:10px">2. Searchable First-Principles Glossary (${COURSE_GLOSSARY.length} Terms)</h2>
        <input type="search" class="search-modal-input" id="refGlossaryInput" aria-label="Filter glossary concepts" placeholder="Filter concepts (e.g., Contextual Retrieval, Prompt Caching, SRM, Causal, Fuzzy, SARGability, Hooks)..." value="${escAttr(STATE.glossaryFilter || "")}">
        <div id="refGlossaryMount">
          ${renderGlossaryRows(STATE.glossaryFilter)}
        </div>
      </div>
    </div>`;

  main.querySelectorAll(".tpl-tab").forEach(b => {
    b.onclick = () => { STATE.tplIdx = +b.dataset.i; persistState(); preserveFocusScroll(() => renderAll()); };
  });
  const dl = main.querySelector("#dlTemplateBtn");
  if (dl) dl.onclick = () => triggerDownload(tpl.filename, tpl.code);

  const bindGlossNav = root => {
    root.querySelectorAll(".gloss-go").forEach(b => {
      b.onclick = () => openLesson(b.dataset.les);
    });
  };
  bindGlossNav(main);

  const gInp = main.querySelector("#refGlossaryInput");
  if (gInp) {
    gInp.oninput = () => {
      STATE.glossaryFilter = gInp.value;
      persistState();
      const mount = main.querySelector("#refGlossaryMount");
      if (mount) {
        mount.innerHTML = renderGlossaryRows(STATE.glossaryFilter);
        bindGlossNav(mount);
      }
    };
  }

  bindCopyTriggers(main);
}

function renderAll() {
  resetCopyStore();
  renderChromeAndSidebar();
  const main = document.getElementById("mainWorkspace");
  if (STATE.view === "lesson") renderLessonWorkspace(main);
  else if (STATE.view === "overview") renderOverviewWorkspace(main);
  else if (STATE.view === "interview") renderInterviewWorkspace(main);
  else if (STATE.view === "reference") renderReferenceWorkspace(main);
  updateReadingSpy();
}

/* Global Topbar, Sidebar Backdrop, Search & Profile Dialog Bindings */
document.getElementById("sidebarToggleBtn").onclick = () => {
  const layout = document.getElementById("lmsLayout");
  if (typeof window.innerWidth === "number" && window.innerWidth <= 960) {
    layout.classList.toggle("mobile-sidebar-open");
  } else {
    STATE.sidebarCollapsed = !STATE.sidebarCollapsed;
    persistState();
    renderChromeAndSidebar();
  }
};

document.getElementById("sidebarBackdrop").onclick = () => {
  document.getElementById("lmsLayout").classList.remove("mobile-sidebar-open");
};

document.getElementById("brandHomeLink").onclick = e => {
  e.preventDefault();
  STATE.view = "overview";
  persistState();
  renderAll();
};

document.querySelectorAll(".topnav-link").forEach(btn => {
  btn.onclick = () => {
    STATE.view = btn.dataset.view;
    persistState();
    renderAll();
    if (typeof window.scrollTo === "function") window.scrollTo({ top: 0, behavior: "smooth" });
  };
});

document.querySelectorAll("[data-player]").forEach(btn => {
  btn.onclick = () => {
    const next = btn.dataset.player;
    if (next === CURRENT_PLAYER) return;
    persistState();
    CURRENT_PLAYER = next;
    STATE = loadStateFor(CURRENT_PLAYER);
    persistState();
    renderAll();
    notify(`Active profile: ${CURRENT_PLAYER === "p1" ? "Analyst Track" : "Systems Builder Track"}`);
  };
});

document.getElementById("themeToggleBtn").onclick = () => {
  const isDark = STATE.theme === "dark" ||
    (STATE.theme === "auto" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  STATE.theme = isDark ? "light" : "dark";
  persistState();
  syncThemeUI();
  notify(STATE.theme === "dark" ? "Dark mode enabled" : "Light glow mode enabled");
};

const PALETTE_LABELS = {
  sunset: "Sunset Glow (White & Orange)",
  blossom: "Peach & Lavender",
  sky: "Nordic Sky",
  sage: "Sage & Linen"
};

document.querySelectorAll(".palette-dot").forEach(dot => {
  dot.onclick = () => {
    STATE.palette = dot.dataset.palette || "sunset";
    if (STATE.theme === "dark") STATE.theme = "light";
    persistState();
    syncThemeUI();
    notify(`Palette: ${PALETTE_LABELS[STATE.palette] || STATE.palette}`);
  };
});

/* Search Modal */
const searchModal = document.getElementById("searchModal");
function renderGlobalSearchResults(qRaw) {
  const box = document.getElementById("globalSearchResults");
  const q = String(qRaw || "").trim().toLowerCase();
  const lessonHits = FLAT_LESSONS.filter(x =>
    !q ||
    x.les.title.toLowerCase().includes(q) ||
    x.les.lead.toLowerCase().includes(q) ||
    x.mod.title.toLowerCase().includes(q)
  ).slice(0, 8);
  const glossHits = q
    ? COURSE_GLOSSARY.filter(g => g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q)).slice(0, 5)
    : [];

  box.innerHTML = [
    ...lessonHits.map(x => `
      <button type="button" class="radio-opt gs-les" data-les="${x.key}" style="margin:0;justify-content:space-between;align-items:center">
        <span><strong>Lesson ${escHtml(x.les.id)}: ${escHtml(x.les.title)}</strong><br><span style="font-size:0.78rem;color:var(--ink-muted)">Module ${x.mod.num} · ${escHtml(x.les.type)}</span></span>
        <span class="tag-subtle">${escHtml(x.les.duration)}</span>
      </button>`),
    ...glossHits.map(g => `
      <button type="button" class="radio-opt gs-gloss" data-term="${escAttr(g.term)}" style="margin:0">
        <span><strong>Glossary: ${escHtml(g.term)}</strong><br><span style="font-size:0.78rem;color:var(--ink-muted)">${fmtInline(g.def)}</span></span>
      </button>`)
  ].join("") || `<p style="color:var(--ink-muted);font-size:0.88rem;margin:8px 0">No matching lessons or glossary terms.</p>`;

  box.querySelectorAll(".gs-les").forEach(b => {
    b.onclick = () => {
      if (searchModal.close) searchModal.close();
      openLesson(b.dataset.les);
    };
  });
  box.querySelectorAll(".gs-gloss").forEach(b => {
    b.onclick = () => {
      if (searchModal.close) searchModal.close();
      STATE.view = "reference";
      STATE.glossaryFilter = b.dataset.term;
      persistState();
      renderAll();
    };
  });
}

function openSearchDialog() {
  renderGlobalSearchResults("");
  document.getElementById("globalSearchInput").value = "";
  if (searchModal.showModal) searchModal.showModal();
  else searchModal.setAttribute("open", "");
  document.getElementById("globalSearchInput").focus();
}

document.getElementById("openSearchBtn").onclick = openSearchDialog;
document.getElementById("closeSearchBtn").onclick = () => searchModal.close && searchModal.close();
document.getElementById("globalSearchInput").oninput = e => renderGlobalSearchResults(e.target.value);

/* Profile & Co-Op Progress Modal */
const profileModal = document.getElementById("profileModal");
function renderProfileComparison() {
  const p1 = CURRENT_PLAYER === "p1" ? STATE : loadStateFor("p1");
  const p2 = CURRENT_PLAYER === "p2" ? STATE : loadStateFor("p2");
  const entries = [["p1", "Learner 1 · Data Analytics", p1], ["p2", "Learner 2 · Systems Builder", p2]];
  document.getElementById("profileCardsMount").innerHTML = entries.map(([pid, label, st]) => {
    const xp = calculateXP(st);
    const lCnt = FLAT_LESSONS.filter(x => st.completedLessons[x.key]).length;
    const wCnt = Object.keys(st.completedLabs || {}).filter(k => st.completedLabs[k]).length;
    const act = pid === CURRENT_PLAYER;
    return `
      <div style="padding:12px 14px;border-radius:8px;border:1px solid ${act ? "var(--sage)" : "var(--border)"};background:${act ? "var(--sage-soft)" : "var(--bg-subtle)"}">
        <div style="font-size:0.84rem;font-weight:700;color:var(--ink-heading)">${label} ${act ? "(Active)" : ""}</div>
        <div style="font-size:0.8rem;color:var(--ink-muted);margin-top:4px">${getTierName(xp)} · <strong>${xp} XP</strong></div>
        <div style="font-size:0.78rem;color:var(--ink-body);margin-top:2px">${lCnt}/30 Lessons · ${wCnt}/10 Labs</div>
      </div>`;
  }).join("");
}

document.getElementById("openProfileBtn").onclick = () => {
  document.getElementById("importBox").hidden = true;
  document.getElementById("resetConfirmBox").hidden = true;
  renderProfileComparison();
  if (profileModal.showModal) profileModal.showModal();
  else profileModal.setAttribute("open", "");
};
document.getElementById("closeProfileBtn").onclick = () => profileModal.close && profileModal.close();
document.getElementById("exportJsonBtn").onclick = e => {
  copyPayload(JSON.stringify(STATE), e.currentTarget);
};
document.getElementById("toggleImportBtn").onclick = () => {
  const b = document.getElementById("importBox");
  b.hidden = !b.hidden;
};
document.getElementById("applyImportBtn").onclick = () => {
  try {
    const parsed = JSON.parse(document.getElementById("importTextarea").value || "{}");
    STATE = { ...createDefaultState(), ...parsed };
    persistState();
    renderProfileComparison();
    renderAll();
    notify("Progress restored");
    if (profileModal.close) profileModal.close();
  } catch (_) {
    notify("Invalid JSON format");
  }
};
document.getElementById("initResetBtn").onclick = () => {
  document.getElementById("resetConfirmBox").hidden = false;
};
document.getElementById("cancelResetBtn").onclick = () => {
  document.getElementById("resetConfirmBox").hidden = true;
};
document.getElementById("confirmResetBtn").onclick = () => {
  const th = STATE.theme;
  const pal = STATE.palette;
  STATE = createDefaultState();
  STATE.theme = th;
  STATE.palette = pal;
  persistState();
  renderProfileComparison();
  renderAll();
  notify("Active profile progress cleared");
  if (profileModal.close) profileModal.close();
};

[searchModal, profileModal].forEach(dlg => {
  if (dlg && typeof dlg.addEventListener === "function") {
    dlg.addEventListener("click", e => {
      if (e.target !== dlg || !dlg.close || typeof dlg.getBoundingClientRect !== "function") return;
      const r = dlg.getBoundingClientRect();
      const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (outside) dlg.close();
    });
  }
});

if (typeof window.addEventListener === "function") {
  window.addEventListener("scroll", updateReadingSpy, { passive: true });
  window.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      document.getElementById("lmsLayout").classList.remove("mobile-sidebar-open");
      return;
    }
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const inInput = tag === "input" || tag === "textarea" || tag === "select";
    if ((e.key === "/" && !inInput) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault();
      openSearchDialog();
    }
  });
}

renderAll();
