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
const ROOM_STORAGE_KEY = "ca_lms_room_sync_v1";

let COPY_STORE = [];
function resetCopyStore() { COPY_STORE = []; }
function regCopy(str) {
  const id = COPY_STORE.length;
  COPY_STORE.push(String(str ?? ""));
  return id;
}

function createDefaultState(pid = "p1") {
  return {
    view: "overview",
    lessonKey: "1.1",
    openModules: { m1: true },
    sidebarCollapsed: false,
    lens: "all",
    theme: "light",
    palette: "sunset",
    readingMode: "visual",
    heroCardIdx: 0,
    phaseFilter: "all",
    ivMode: "deck",
    ivCardIdx: 0,
    displayName: pid === "p2" ? "Builder" : "Analyst",
    dailyGoalMin: 25,
    dailySeconds: {},
    moduleSeconds: {},
    timerPaused: false,
    showPartnerPanel: false,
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
        ...createDefaultState(pid),
        ...parsed,
        displayName: parsed.displayName || (pid === "p2" ? "Builder" : "Analyst"),
        dailyGoalMin: Math.max(5, Math.min(240, Math.floor(Number(parsed.dailyGoalMin) || 25))),
        dailySeconds: parsed.dailySeconds || {},
        moduleSeconds: parsed.moduleSeconds || {},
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
  return createDefaultState(pid);
}

let STATE = loadStateFor(CURRENT_PLAYER);

const DEFAULT_SHARED_ROOM = "claude-ai-duo";

function loadRoomState() {
  let base = { roomCode: DEFAULT_SHARED_ROOM, players: { p1: null, p2: null }, lastSyncAt: 0, syncStatus: "syncing" };
  try {
    const raw = localStorage.getItem(ROOM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      base = { ...base, ...parsed, roomCode: parsed.roomCode || DEFAULT_SHARED_ROOM };
    }
  } catch (_) {}
  try {
    if (typeof window !== "undefined" && window.location && window.location.search) {
      const params = new URLSearchParams(window.location.search);
      const urlRoom = String(params.get("room") || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
      if (urlRoom.length >= 4 && urlRoom.length <= 48 && urlRoom !== base.roomCode) {
        base.roomCode = urlRoom;
        base.players = { p1: null, p2: null };
        base.lastSyncAt = 0;
        localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(base));
      }
    }
  } catch (_) {}
  return base;
}

let ROOM = loadRoomState();

function persistRoomState() {
  try {
    localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify({
      roomCode: ROOM.roomCode || "",
      players: ROOM.players || { p1: null, p2: null },
      lastSyncAt: ROOM.lastSyncAt || 0,
      syncStatus: ROOM.syncStatus || "local"
    }));
  } catch (_) {}
}

function getLocalDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatStudyTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
}

function formatRelativeAgo(ts) {
  if (!ts) return "Not synced yet";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function computeStreakDays(dailySeconds) {
  const map = dailySeconds || {};
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const k = getLocalDateKey(d);
    const sec = Number(map[k] || 0);
    if (sec >= 60) {
      streak++;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

function countCompletedModules(st) {
  return COURSE_MODULES.filter(mod => mod.lessons.every(l => !!(st.completedLessons && st.completedLessons[l.id]))).length;
}

function buildLocalSnapshot(pid, st) {
  const xp = calculateXP(st);
  const curEntry = FLAT_LESSONS.find(x => x.key === st.lessonKey) || FLAT_LESSONS[0];
  return {
    player: pid,
    displayName: st.displayName || (pid === "p2" ? "Builder" : "Analyst"),
    dailyGoalMin: Math.max(5, Math.min(240, Math.floor(Number(st.dailyGoalMin) || 25))),
    dailySeconds: st.dailySeconds || {},
    moduleSeconds: st.moduleSeconds || {},
    completedLessonsCount: FLAT_LESSONS.filter(x => st.completedLessons && st.completedLessons[x.key]).length,
    completedModulesCount: countCompletedModules(st),
    completedLabsCount: Object.keys(st.completedLabs || {}).filter(k => st.completedLabs[k]).length,
    completedInterviewsCount: Object.keys(st.completedInterviews || {}).filter(k => st.completedInterviews[k]).length,
    xp,
    tier: getTierName(xp),
    streakDays: computeStreakDays(st.dailySeconds),
    currentLesson: curEntry ? curEntry.key : "1.1",
    currentLessonTitle: curEntry ? curEntry.les.title : "",
    isStudyingNow: !st.timerPaused,
    updatedAt: Date.now()
  };
}

let SYNC_IN_FLIGHT = false;
async function syncWithCloud(pushSelf = true, quiet = true) {
  if (!ROOM.roomCode || typeof fetch !== "function" || SYNC_IN_FLIGHT) return false;
  SYNC_IN_FLIGHT = true;
  ROOM.syncStatus = "syncing";
  try {
    let resp;
    if (pushSelf) {
      resp = await fetch("/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          room: ROOM.roomCode,
          player: CURRENT_PLAYER,
          snapshot: buildLocalSnapshot(CURRENT_PLAYER, STATE)
        })
      });
    } else {
      resp = await fetch(`/api/sync?room=${encodeURIComponent(ROOM.roomCode)}`, { cache: "no-store" });
    }
    const data = await resp.json();
    if (!resp.ok || !data || !data.ok) throw new Error(data?.error || "Sync failed");
    ROOM.players = data.players || { p1: null, p2: null };
    ROOM.lastSyncAt = Date.now();
    ROOM.syncStatus = "synced";
    persistRoomState();
    if (STATE.view === "overview") {
      const mount = document.getElementById("accountabilityMount");
      if (mount) {
        mount.innerHTML = renderAccountabilityInner();
        bindAccountabilityEvents(mount);
      }
    }
    if (!quiet) notify(`Synced with room "${ROOM.roomCode}"`);
    return true;
  } catch (err) {
    ROOM.syncStatus = "error";
    persistRoomState();
    if (!quiet) notify("Cloud sync failed — saved locally");
    return false;
  } finally {
    SYNC_IN_FLIGHT = false;
  }
}

let LAST_ACTIVITY_AT = Date.now();
function isTimerActivelyCounting() {
  if (STATE.timerPaused) return false;
  if (typeof document !== "undefined" && document.visibilityState === "hidden") return false;
  return (Date.now() - LAST_ACTIVITY_AT) < 120000;
}

function updateTimerPill() {
  const txt = document.getElementById("studyTimerTxt");
  const dot = document.getElementById("studyTimerDot");
  const btn = document.getElementById("studyTimerBtn");
  if (!txt || !dot || !btn) return;
  const todaySec = Number((STATE.dailySeconds || {})[getLocalDateKey()] || 0);
  const goalMin = Math.max(5, Math.min(240, Math.floor(Number(STATE.dailyGoalMin) || 25)));
  const active = isTimerActivelyCounting();
  const goalHit = todaySec >= goalMin * 60;
  txt.textContent = `${formatStudyTime(todaySec)} / ${goalMin}m`;
  dot.className = `timer-dot ${STATE.timerPaused ? "is-paused" : active ? (goalHit ? "is-goal" : "is-live") : "is-idle"}`;
  btn.title = STATE.timerPaused
    ? "Study timer paused (click to resume)"
    : active
      ? `Tracking active study time · Goal: ${goalMin}m/day (click to pause)`
      : "Auto-paused while idle (move or click to resume)";
}

function persistState() {
  try {
    localStorage.setItem(ACTIVE_PLAYER_KEY, CURRENT_PLAYER);
    // the hidden #view=kit gallery is never remembered as the learner's last view
    const toSave = STATE.view === "kit" ? { ...STATE, view: "overview" } : STATE;
    localStorage.setItem(STATE_KEY_PREFIX + CURRENT_PLAYER, JSON.stringify(toSave));
  } catch (_) {}
}

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function fmtInline(s) {
  // short inline code without spaces (IDs like `ERR-884`) never breaks across lines
  return escHtml(s).replace(/`([^`]+)`/g, (_, c) => ((!/\s/.test(c) && c.length <= 32) || c.length <= 16 ? `<code class="nw">${c}</code>` : `<code>${c}</code>`));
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
    <div class="code-widget reveal-card" id="sec-code">
      <div class="code-tabbar">
        <div class="code-tabbar-left">
          <span class="win-dots" aria-hidden="true"><span></span><span></span><span></span></span>
          <div class="code-tabs" role="tablist">
            ${tabs.map((t, i) => `<button type="button" role="tab" aria-selected="${i === cur}" class="code-tab-btn ${i === cur ? "active" : ""}" data-focus-key="ctab-${lessonKey}-${i}" data-ctab="${i}">${escHtml(t.label)}</button>`).join("")}
          </div>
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
  const hideSidebarOnWide = STATE.view !== "lesson";
  layout.classList.toggle("sidebar-collapsed", !!STATE.sidebarCollapsed || hideSidebarOnWide);
  layout.classList.toggle("is-wide-view", hideSidebarOnWide);

  const doneCount = FLAT_LESSONS.filter(x => STATE.completedLessons[x.key]).length;
  const totalCount = FLAT_LESSONS.length;
  const pct = Math.round((doneCount / totalCount) * 100);
  const xp = calculateXP(STATE);

  document.getElementById("topBarFill").style.width = pct + "%";
  document.getElementById("topProgressTxt").textContent = `${pct}%`;
  updateTimerPill();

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
      if (STATE.openModules[id]) HAND_OPEN_MODULES.add(id); else HAND_OPEN_MODULES.delete(id);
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

  scrollSidebarToActiveLesson(tree);
}

/* Sidebar groups: opening a lesson shows only its own module, plus any module the learner opened by hand this visit. */
const HAND_OPEN_MODULES = new Set();
let SIDEBAR_SCROLLED_KEY = "";
function openOnlyModule(modId) {
  const next = { [modId]: true };
  HAND_OPEN_MODULES.forEach(id => { if (STATE.openModules && STATE.openModules[id]) next[id] = true; });
  STATE.openModules = next;
}
/* Keep the active lesson visible inside the sidebar's own scroller (never scrolls the page). Runs once per lesson. */
function scrollSidebarToActiveLesson(tree) {
  if (STATE.view !== "lesson" || STATE.lessonKey === SIDEBAR_SCROLLED_KEY) return;
  const act = tree && tree.querySelector(".lesson-nav-btn.active");
  const sc = document.getElementById("courseSidebar");
  if (!act || !sc || typeof act.getBoundingClientRect !== "function") return;
  SIDEBAR_SCROLLED_KEY = STATE.lessonKey;
  if (sc.scrollHeight <= sc.clientHeight) return;
  const r = act.getBoundingClientRect();
  const sr = sc.getBoundingClientRect();
  if (r.top < sr.top || r.bottom > sr.bottom) sc.scrollTop += r.top - sr.top - sr.height / 3;
}

function openLesson(lessonKey) {
  const found = FLAT_LESSONS.find(x => x.key === lessonKey) || FLAT_LESSONS[0];
  STATE.view = "lesson";
  STATE.lessonKey = found.key;
  openOnlyModule(found.mod.id);
  persistState();
  URL_PUSH_NEXT = true;
  renderAll();
  if (typeof window.scrollTo === "function") window.scrollTo({ top: 0, behavior: "smooth" });
  // Move keyboard / screen-reader focus to the new lesson's heading (the focus ring is hidden for tabindex=-1).
  const h1 = document.querySelector("#mainWorkspace .lesson-h1");
  if (h1 && typeof h1.focus === "function") {
    h1.setAttribute("tabindex", "-1");
    try { h1.focus({ preventScroll: true }); } catch (_) { /* older browsers */ }
  }
}

/* ---------- lesson page building blocks (shared by the visual-first layout and the fallback layout) ---------- */
function getVisualLesson(les) {
  if (typeof VISUAL_LESSONS === "undefined" || !VISUAL_LESSONS || !les) return null;
  const vl = VISUAL_LESSONS[les.id];
  return vl && typeof vl === "object" && typeof renderVisual === "function" ? vl : null;
}

function renderTextModeToggle(isFull) {
  return `<button type="button" class="vl-textswitch" id="textModeBtn" data-focus-key="rm-toggle" aria-pressed="${isFull ? "true" : "false"}" title="Open every folded explanation on this page">
    <span class="vl-switch-track" aria-hidden="true"></span><span>Show all text</span>
  </button>`;
}

function renderLensControl(labelledBy) {
  return `<div class="segmented-control" role="group" ${labelledBy ? `aria-labelledby="${labelledBy}"` : `aria-label="Show tips for"`}>
    <button type="button" class="seg-btn lens-opt ${STATE.lens === "all" ? "active" : ""}" data-focus-key="lens-all" data-lens="all">Both</button>
    <button type="button" class="seg-btn lens-opt ${STATE.lens === "analyst" ? "active" : ""}" data-focus-key="lens-an" data-lens="analyst">Analyst</button>
    <button type="button" class="seg-btn lens-opt ${STATE.lens === "builder" ? "active" : ""}" data-focus-key="lens-bu" data-lens="builder">Builder</button>
  </div>`;
}

/* Deterministic per-lesson shuffle of quiz options, so the right answer is not always in the same place.
   Returns display order as original indexes; picks are still stored as original indexes (old picks stay valid). */
function checkpointOrder(lessonId, n) {
  let h = 2166136261;
  const seed = `quiz:${lessonId}`;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  const rnd = () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x6D2B79F5) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}

function renderCheckpointHtml(les) {
  const pickedAns = STATE.checkPicks[les.id];
  const letterLabels = ["A", "B", "C", "D", "E"];
  const order = checkpointOrder(les.id, les.checkpoint.options.length);
  return `
    <section class="checkpoint-box reveal-card" id="sec-checkpoint">
      <div class="checkpoint-head">
        <span class="checkpoint-kicker">Knowledge Check</span>
        <span class="tag-subtle sage">+20 XP</span>
      </div>
      <div class="checkpoint-q">${fmtInline(les.checkpoint.question)}</div>
      <div class="checkpoint-options">
        ${order.map((oi, pos) => {
          const opt = les.checkpoint.options[oi];
          let cls = "radio-opt cp-opt";
          if (pickedAns === oi) cls += oi === les.checkpoint.answerIdx ? " is-correct" : " is-wrong";
          return `<button type="button" class="${cls}" data-focus-key="cp-${les.id}-${oi}" data-oi="${oi}">
            <span class="opt-letter">${letterLabels[pos] || pos + 1}</span>
            <span class="opt-text">${fmtInline(opt)}</span>
          </button>`;
        }).join("")}
      </div>
      ${pickedAns !== undefined ? `
        <div class="checkpoint-feedback ${pickedAns === les.checkpoint.answerIdx ? "" : "wrong"}">
          <strong>${pickedAns === les.checkpoint.answerIdx ? "Spot on." : "Not quite. Revisit the idea above."}</strong>
          ${fmtInline(les.checkpoint.explanation)}
        </div>` : ""}
    </section>`;
}

function renderPracticeHtml(les, extraCls = "") {
  if (!les.tryIt || !les.tryIt.length) return "";
  return `
    <section class="practice-card reveal-card ${extraCls}" id="sec-practice">
      <div class="checkpoint-head">
        <span class="checkpoint-kicker">Practice on your own · 10 min</span>
        <span class="tag-subtle">+10 XP each</span>
      </div>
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
    </section>`;
}

/* Module images whose baked-in heading no longer matches the module: a strip in the image's own paper colour
   covers the old heading (m5.jpg says "A/B Experimentation & Causal Inference"; the module is broader). */
const THUMB_RETITLE = { 5: "Python Automation & Experiment Rigor" };

function renderPagerHtml(prevEntry, nextEntry, isCompleted) {
  return `
    <footer class="lesson-pager-card">
      <div>
        ${prevEntry
          ? `<button type="button" class="pager-prev-btn" id="prevLesBtn">
              ${ICONS.chevronLeft}
              <span class="pager-prev-meta">
                <span class="pager-eyebrow">Previous · ${escHtml(prevEntry.les.id)}</span>
                <span class="pager-title">${escHtml(prevEntry.les.title)}</span>
              </span>
            </button>`
          : `<button type="button" class="pager-prev-btn" id="backHomeBtn">
              ${ICONS.chevronLeft}
              <span class="pager-prev-meta">
                <span class="pager-eyebrow">Studio Home</span>
                <span class="pager-title">All 10 Modules</span>
              </span>
            </button>`}
      </div>
      <div class="pager-next-wrap">
        <button type="button" class="${isCompleted ? "btn-outline" : "btn-sage"}" id="completeNextBtn">
          <span>${isCompleted
            ? (nextEntry ? `Next: Lesson ${escHtml(nextEntry.les.id)}` : "Open Interview Deck")
            : (nextEntry ? "Mark Complete & Continue" : "Complete Final Lesson")}</span>
          ${ICONS.arrowRight}
        </button>
      </div>
    </footer>`;
}

function renderLessonHeroTop(mod, les, isCompleted) {
  return `
    <div class="lesson-breadcrumb">
      <span class="crumb-path">Module ${String(mod.num).padStart(2, "0")} · ${escHtml(mod.title)}</span>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <span class="tag-subtle ${les.type === "Interactive Lab" ? "ochre" : "slate"}">${escHtml(les.type)}</span>
        <span class="tag-subtle">${escHtml(les.duration)} · +${les.xp} XP</span>
        ${isCompleted ? `<span class="tag-subtle ok">${ICONS.checkCircle} Completed</span>` : ""}
      </div>
    </div>
    <h1 class="lesson-h1"><span class="lesson-num-accent">${escHtml(les.id)}</span> ${escHtml(les.title)}</h1>`;
}

function estimateReadMin(html) {
  const words = String(html || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function renderProseSections(sections, idxs) {
  return `<div class="vl-prose">${idxs.map(i => `
    <div class="vl-prose-sec" id="sec-p-${i}">
      <h3>${escHtml(sections[i].heading)}</h3>
      ${sections[i].bodyHtml}
    </div>`).join("")}</div>`;
}

/* Visual-first lesson layout (docs/VISUAL_CONTRACT.md → "Lesson page layout") */
function renderVisualLessonArticle(ctx) {
  const { mod, les, vl, isCompleted, isFull, showAnalyst, showBuilder } = ctx;
  const K = les.id;
  const concepts = (Array.isArray(vl.concepts) ? vl.concepts : []).filter(Boolean);
  const sections = Array.isArray(les.sections) ? les.sections : [];
  const used = new Set();
  concepts.forEach(c => { if (Number.isInteger(c.sectionIdx) && sections[c.sectionIdx]) used.add(c.sectionIdx); });
  const leftovers = sections.map((_, i) => i).filter(i => !used.has(i));
  const tips = vl.tips && typeof vl.tips === "object" ? vl.tips : {};

  const mapPills = [
    ...concepts.map((c, i) => `<a class="vl-map-pill" href="#vl-c-${i}"><span class="vl-map-num">${i + 1}</span>${escHtml(c.title || `Idea ${i + 1}`)}</a>`),
    vl.tryIt ? `<a class="vl-map-pill is-extra" href="#vl-try">${ICONS.target || ""}Try it</a>` : "",
    les.labId ? `<a class="vl-map-pill is-extra" href="#sec-workbench">${ICONS.flask || ""}Lab</a>` : "",
    `<a class="vl-map-pill is-extra" href="#sec-checkpoint">${ICONS.question || ""}Quiz</a>`
  ].join("");

  const conceptCards = concepts.map((c, i) => {
    const sec = Number.isInteger(c.sectionIdx) ? sections[c.sectionIdx] : null;
    const chips = (c.analogy || c.pitfall) ? `
      <div class="vl-chips">
        ${c.analogy ? `<div class="vl-chip vk-tone-info"><span class="vl-chip-ico">${ICONS.lightbulb || ""}</span><span><strong>Think of it like</strong>${fmtInline(c.analogy)}</span></div>` : ""}
        ${c.pitfall ? `<div class="vl-chip vk-tone-warn"><span class="vl-chip-ico">${ICONS.alert || ""}</span><span><strong>Common mistake</strong>${fmtInline(c.pitfall)}</span></div>` : ""}
      </div>` : "";
    return `
      <section class="vl-card vl-concept reveal-card" id="vl-c-${i}">
        <div class="vl-concept-head">
          <span class="vl-concept-num">${i + 1}</span>
          <div><span class="vl-eyebrow">Idea ${i + 1} of ${concepts.length}</span><h2>${escHtml(c.title || "")}</h2></div>
        </div>
        ${c.headline ? `<p class="vl-headline">${fmtInline(c.headline)}</p>` : ""}
        ${c.visual ? renderVisual(c.visual, `${K}/c${i}/visual`) : ""}
        ${c.example ? `
          <div class="vl-example">
            <div class="vl-example-head"><span class="vl-example-tag">${ICONS.flask || ""}Example</span>${c.example.title ? `<span class="vl-example-title">${fmtInline(c.example.title)}</span>` : ""}</div>
            ${renderVisual(c.example, `${K}/c${i}/example`, { hideTitle: true })}
          </div>` : ""}
        ${chips}
        ${sec ? vkFold({ key: `${K}/c${i}/details`, summary: "Read the details", hint: `${estimateReadMin(sec.bodyHtml)} min read`, open: isFull, body: renderProseSections(sections, [c.sectionIdx]) }) : ""}
      </section>`;
  }).join("");

  const tipsRow = [
    showAnalyst && tips.analyst ? `<div class="vl-tip vk-tone-info"><span class="vl-tip-ico">${ICONS.database}</span><div><strong>Analyst tip</strong><p>${fmtInline(tips.analyst)}</p></div></div>` : "",
    showBuilder && tips.builder ? `<div class="vl-tip vk-tone-violet"><span class="vl-tip-ico">${ICONS.terminal}</span><div><strong>Builder tip</strong><p>${fmtInline(tips.builder)}</p></div></div>` : ""
  ].join("");
  const fullNotes = [
    showAnalyst && les.analystCallout ? `<div class="callout"><div class="callout-label">${ICONS.database} Data Analyst &amp; Interview Lens</div><p>${fmtInline(les.analystCallout)}</p></div>` : "",
    showBuilder && les.builderCallout ? `<div class="callout builder"><div class="callout-label">${ICONS.terminal} Systems &amp; Agentic Builder Lens</div><p>${fmtInline(les.builderCallout)}</p></div>` : ""
  ].join("");

  const hasTips = !!(tips.analyst || tips.builder || les.analystCallout || les.builderCallout);

  const codeFold = les.codeTabs && les.codeTabs.length ? vkFold({
    key: `${K}/code`, summary: "Show the full code", icon: "code", open: isFull,
    hint: `${les.codeTabs.length} ${les.codeTabs.length === 1 ? "file" : "files"}`,
    cls: "vl-code-fold", body: renderCodeWidget(les.id, les.codeTabs).replace("code-widget reveal-card", "code-widget")
  }) : "";

  return `
    <article class="lesson-flow vl-flow">
      <header class="lesson-hero-card">
        ${renderLessonHeroTop(mod, les, isCompleted)}
        ${vl.goal ? `<div class="vl-goal"><span class="vl-goal-ico">${ICONS.target || ""}</span><div><span class="vl-goal-lbl">Your goal</span><span class="vl-goal-text">${fmtInline(vl.goal)}</span></div></div>` : ""}
        ${isFull && les.lead ? `<p class="vl-lead-full">${fmtInline(les.lead)}</p>` : ""}
        <nav class="vl-map" aria-label="Lesson map">${mapPills}</nav>
        <div class="vl-controls">${renderTextModeToggle(isFull)}</div>
      </header>

      ${vl.hook || (vl.terms && vl.terms.length) ? `
        <div class="vl-section-gap">
          ${vl.hook ? `<div class="vl-hook"><span class="vl-hook-ico">${ICONS.question || ""}</span><p>${fmtInline(vl.hook)}</p></div>` : ""}
          ${vkRenderTerms(vl.terms, `${K}/terms`)}
        </div>` : ""}

      ${vl.bigPicture ? `
        <section class="vl-card vl-bigpic" id="vl-big">
          <span class="vl-eyebrow">${ICONS.map || ""}The big picture</span>
          ${renderVisual(vl.bigPicture, `${K}/big`)}
        </section>` : ""}

      ${conceptCards}

      ${leftovers.length ? vkFold({ key: `${K}/more`, summary: "More details from this lesson", icon: "book", hint: `${leftovers.length} ${leftovers.length === 1 ? "section" : "sections"}`, open: isFull, body: renderProseSections(sections, leftovers) }) : ""}

      ${vkRenderVideo(les.id)}

      ${codeFold}

      ${les.labId ? `<div id="sec-workbench" class="reveal-card"></div>` : ""}

      ${vl.tryIt ? `
        <section class="vl-card vl-tryit reveal-card" id="vl-try">
          <span class="vl-eyebrow">${ICONS.target || ""}Try it yourself</span>
          ${renderVisual(vl.tryIt, `${K}/try`)}
        </section>` : ""}

      ${hasTips ? `
        <div class="vl-section-gap" id="sec-tips">
          <div class="vl-tips-head"><span class="vl-tips-lbl" id="vl-tips-lbl">Tips for</span>${renderLensControl("vl-tips-lbl")}</div>
          ${tipsRow ? `<div class="vl-tips">${tipsRow}</div>` : ""}
          ${fullNotes ? vkFold({ key: `${K}/notes`, summary: "Full analyst &amp; builder notes", icon: "users", open: isFull, body: `<div class="perspective-grid">${fullNotes}</div>` }) : ""}
        </div>` : ""}

      ${renderCheckpointHtml(les)}
      ${renderPracticeHtml(les, "vl-practice")}
      ${vkRenderRecap(vl.recap, "vl-recap")}
      ${renderPagerHtml(ctx.prevEntry, ctx.nextEntry, isCompleted)}
    </article>

    <aside class="right-rail" aria-label="Lesson map and key words">
      <div class="rail-card">
        <div class="rail-heading">Lesson map</div>
        <ul class="toc-list">
          ${vl.bigPicture ? `<li><a href="#vl-big">Big picture</a></li>` : ""}
          ${concepts.map((c, i) => `<li><a href="#vl-c-${i}"><span class="toc-num">${i + 1}</span> ${escHtml(c.title || "")}</a></li>`).join("")}
          ${vl.tryIt ? `<li><a href="#vl-try">Try it</a></li>` : ""}
          ${les.labId ? `<li><a href="#sec-workbench">Lab</a></li>` : ""}
          <li><a href="#sec-checkpoint">Knowledge check</a></li>
          ${vl.recap ? `<li><a href="#vl-recap">Recap</a></li>` : ""}
        </ul>
      </div>
      ${Array.isArray(vl.terms) && vl.terms.filter(t => t && t.term).length ? `
        <div class="rail-card rail-terms${RAIL_TERMS_SHOWN[les.id] ? "" : " is-waiting"}" data-after-terms>
          <div class="rail-heading">Key words <span class="rail-heading-sub">(from above)</span></div>
          <dl class="rail-terms-list">${vl.terms.filter(t => t && t.term).slice(0, 6).map(t => `<div><dt>${railNoBreak(fmtInline(t.term))}</dt><dd>${railNoBreak(fmtInline(t.plain || ""))}</dd></div>`).join("")}</dl>
        </div>` : vl.goal ? `
        <div class="rail-card rail-terms">
          <div class="rail-heading">Your goal</div>
          <p class="rail-goal">${fmtInline(vl.goal)}</p>
        </div>` : ""}
    </aside>`;
}

/* short inline code in the narrow rail (`claude -p`, `ERR-884`) stays on one line; long paths may still wrap */
function railNoBreak(html) {
  return String(html).replace(/<code>([^<]{1,24})<\/code>/g, '<code class="nw">$1</code>');
}

/* Fallback layout for lessons without a VISUAL_LESSONS entry (the pre-kit page, minus the old mode switch) */
function renderClassicLessonArticle(ctx) {
  const { mod, les, isCompleted, isFull, showAnalyst, showBuilder } = ctx;
  const tocAnchors = [
    ...les.sections.map((s, si) => [`sec-p-${si}`, s.heading]),
    ...(les.diagram ? [["sec-diagram", "Architecture Diagram"]] : []),
    ...(les.codeTabs ? [["sec-code", "Implementation Code"]] : []),
    ...(les.labId ? [["sec-workbench", "Interactive Workbench"]] : []),
    ["sec-checkpoint", "Knowledge Check"]
  ];
  const renderSectionBody = (bodyHtml, idx) => {
    if (isFull) return bodyHtml;
    const pMatches = bodyHtml.match(/<p[\s\S]*?<\/p>/gi) || [];
    if (pMatches.length <= 1) return bodyHtml;
    const firstP = pMatches[0];
    const restHtml = bodyHtml.replace(firstP, "").trim();
    if (!restHtml) return bodyHtml;
    return `
      ${firstP}
      <details class="visual-deep-dive" data-sec-idx="${idx}">
        <summary><span>Read full deep-dive explanation</span><span class="vdd-hint">Expand</span></summary>
        <div class="visual-deep-dive-body">${restHtml}</div>
      </details>`;
  };
  const stepperRaw = [
    ["sec-p-0", "Concepts"],
    ...(les.diagram ? [["sec-diagram", "Visual Map"]] : []),
    ...(les.codeTabs ? [["sec-code", "Code Studio"]] : []),
    ...(les.labId ? [["sec-workbench", "Live Lab"]] : []),
    ["sec-checkpoint", "Checkpoint"]
  ];
  const stepperItems = stepperRaw.map(([aid, lbl], i) => [aid, String(i + 1).padStart(2, "0"), lbl]);

  return `
    <article class="lesson-flow">
      <header class="lesson-hero-card">
        ${renderLessonHeroTop(mod, les, isCompleted)}
        <p class="lesson-lead">${fmtInline(les.lead)}</p>
        <div class="lesson-hero-controls">
          <nav class="lesson-stepper" aria-label="Lesson sections">
            ${stepperItems.map(([aid, num, lbl]) => `<a href="#${aid}" class="stepper-pill"><span class="stepper-num">${num}</span><span>${escHtml(lbl)}</span></a>`).join("")}
          </nav>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            ${renderTextModeToggle(isFull)}
            ${renderLensControl()}
          </div>
        </div>
      </header>

      <div class="prose-section">
        ${les.sections.map((sec, si) => `
          <section class="concept-card reveal-card" id="sec-p-${si}">
            <div class="concept-card-head">
              <span class="concept-index">${String(si + 1).padStart(2, "0")}</span>
              <h2>${escHtml(sec.heading)}</h2>
            </div>
            <div class="concept-card-body">
              ${renderSectionBody(sec.bodyHtml, si)}
            </div>
          </section>`).join("")}

        ${les.diagram ? renderArchFigure(les.id, les.diagram) : ""}
        ${les.codeTabs ? renderCodeWidget(les.id, les.codeTabs) : ""}
        ${les.labId ? `<div id="sec-workbench" class="reveal-card"></div>` : ""}

        ${(showAnalyst && les.analystCallout) || (showBuilder && les.builderCallout) ? `
          <div class="perspective-grid reveal-card">
            ${showAnalyst && les.analystCallout ? `
              <div class="callout">
                <div class="callout-label">${ICONS.database} Data Analyst &amp; Interview Lens</div>
                <p>${fmtInline(les.analystCallout)}</p>
              </div>` : ""}
            ${showBuilder && les.builderCallout ? `
              <div class="callout builder">
                <div class="callout-label">${ICONS.terminal} Systems &amp; Agentic Builder Lens</div>
                <p>${fmtInline(les.builderCallout)}</p>
              </div>` : ""}
          </div>` : ""}
      </div>

      ${renderCheckpointHtml(les)}
      ${renderPracticeHtml(les)}
      ${renderPagerHtml(ctx.prevEntry, ctx.nextEntry, isCompleted)}
    </article>

    <aside class="right-rail" aria-label="Lesson outline and summary">
      <div class="rail-card">
        <div class="rail-heading">On This Page</div>
        <ul class="toc-list">
          ${tocAnchors.map(([aid, label], ti) => `<li><a href="#${aid}" class="${ti === 0 ? "active" : ""}">${escHtml(label)}</a></li>`).join("")}
        </ul>
      </div>
      <div class="rail-card rail-takeaway">
        <div class="rail-heading">Key Takeaway</div>
        <p style="margin:0;color:var(--ink-body);line-height:1.54">${fmtInline(les.takeaway)}</p>
      </div>
      <div class="rail-card">
        <div class="rail-heading">Curriculum Basis</div>
        <p style="margin:0;color:var(--ink-muted);line-height:1.48">${escHtml(mod.sourceBasis)}</p>
      </div>
    </aside>`;
}

function renderLessonWorkspace(main) {
  const idx = FLAT_LESSONS.findIndex(x => x.key === STATE.lessonKey);
  const entry = FLAT_LESSONS[idx >= 0 ? idx : 0];
  const { mod, les } = entry;
  const vl = getVisualLesson(les);
  const ctx = {
    mod, les, vl,
    prevEntry: idx > 0 ? FLAT_LESSONS[idx - 1] : null,
    nextEntry: idx < FLAT_LESSONS.length - 1 ? FLAT_LESSONS[idx + 1] : null,
    isCompleted: !!STATE.completedLessons[les.id],
    isFull: (STATE.readingMode || "visual") === "full",
    showAnalyst: STATE.lens === "all" || STATE.lens === "analyst",
    showBuilder: STATE.lens === "all" || STATE.lens === "builder"
  };
  const { prevEntry, nextEntry } = ctx;

  const lessonHtml = `
    <div class="lesson-stage${vl ? " is-visual" : ""}">
      ${vl ? renderVisualLessonArticle(ctx) : renderClassicLessonArticle(ctx)}
    </div>`;
  // keep a playing video alive across re-renders (quiz answers, practice ticks, lens changes)
  if (typeof vkSwapHtml === "function") vkSwapHtml(main, lessonHtml);
  else main.innerHTML = lessonHtml;

  const textBtn = main.querySelector("#textModeBtn");
  if (textBtn) {
    textBtn.onclick = () => {
      STATE.readingMode = STATE.readingMode === "full" ? "visual" : "full";
      persistState();
      preserveFocusScroll(() => renderAll());
      notify(STATE.readingMode === "full" ? "Showing all text: every explanation is open" : "Visual-first: explanations folded");
    };
  }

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
      // the feedback box is rebuilt with the page, so announce it through the persistent live region
      if (typeof vkAnnounce === "function") {
        const ok = oi === les.checkpoint.answerIdx;
        vkAnnounce(`${ok ? "Spot on." : "Not quite. Revisit the idea above."} ${String(les.checkpoint.explanation || "").replace(/<[^>]+>/g, "")}`);
      }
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
  const backHomeBtn = main.querySelector("#backHomeBtn");
  if (backHomeBtn) backHomeBtn.onclick = () => { STATE.view = "overview"; persistState(); renderAll(); };

  const nextBtn = main.querySelector("#completeNextBtn");
  if (nextBtn) {
    nextBtn.onclick = () => {
      if (!STATE.completedLessons[les.id]) {
        STATE.completedLessons[les.id] = true;
        persistState();
        notify(`Lesson ${les.id} completed (+30 XP)`);
        syncWithCloud(true, true);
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
  if (typeof vkMount === "function") vkMount(main);
  bindRailTerms(main, les.id);
  updateReadingSpy();
}

/* The right rail's "Key words" card repeats the inline jargon buster, so it stays hidden while that buster is on
   screen (or still below) and fades in once the learner has scrolled past it. */
const RAIL_TERMS_SHOWN = {};
let RAIL_IO = null;
function bindRailTerms(main, lessonId) {
  if (RAIL_IO) { RAIL_IO.disconnect(); RAIL_IO = null; }
  const card = main.querySelector(".rail-terms[data-after-terms]");
  if (!card) return;
  const terms = main.querySelector(".vl-flow .vk-terms");
  if (!terms || typeof IntersectionObserver !== "function") { card.classList.remove("is-waiting"); return; }
  RAIL_IO = new IntersectionObserver(entries => {
    const en = entries[entries.length - 1];
    const show = !en.isIntersecting && en.boundingClientRect.bottom < 0;
    RAIL_TERMS_SHOWN[lessonId] = show;
    card.classList.toggle("is-waiting", !show);
  });
  RAIL_IO.observe(terms);
}

/* Hidden Visual Kit gallery (#view=kit): one sample of every Visual kind, for content writers and reviewers */
function renderKitWorkspace(main) {
  main.innerHTML = `<div class="wide-stage">${typeof vkRenderGallery === "function" ? vkRenderGallery() : `<p>Visual kit is not loaded.</p>`}</div>`;
  bindCopyTriggers(main);
  if (typeof vkMount === "function") vkMount(main);
}


const COURSE_PHASES = [
  { id: "all", num: "ALL", title: "Full Path", sub: "All 10 Modules", mods: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  { id: "p1", num: "01", title: "Foundations", sub: "LLMs & Extraction", mods: [1, 2] },
  { id: "p2", num: "02", title: "Verified Analytics", sub: "RAG, SQL & Causal", mods: [3, 4, 5] },
  { id: "p3", num: "03", title: "Agentic Claude", sub: "Skills, Hooks & Loops", mods: [6, 7, 8] },
  { id: "p4", num: "04", title: "Production & Hiring", sub: "Evals & Capstone", mods: [9, 10] }
];

function renderAccountabilityInner() {
  const todayK = getLocalDateKey();
  const selfSnap = buildLocalSnapshot(CURRENT_PLAYER, STATE);
  const otherPid = CURRENT_PLAYER === "p1" ? "p2" : "p1";
  const remotePartner = ROOM.roomCode && ROOM.players ? ROOM.players[otherPid] : null;
  const partnerSnap = remotePartner || buildLocalSnapshot(otherPid, loadStateFor(otherPid));
  const partnerIsLiveRemote = !!remotePartner;
  const showPartner = !!STATE.showPartnerPanel;

  const todaySec = Number((STATE.dailySeconds || {})[todayK] || 0);
  const goalMin = selfSnap.dailyGoalMin;
  const goalSec = goalMin * 60;
  const todayPct = Math.min(100, Math.round((todaySec / goalSec) * 100));
  const selfCoursePct = Math.round(((selfSnap.completedLessonsCount || 0) / FLAT_LESSONS.length) * 100);

  const last14 = [];
  const now = new Date();
  let maxDaySec = goalSec;
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const k = getLocalDateKey(d);
    const sec = Number((STATE.dailySeconds || {})[k] || 0);
    if (sec > maxDaySec) maxDaySec = sec;
    last14.push({
      key: k,
      label: d.toLocaleDateString ? d.toLocaleDateString("en-US", { weekday: "narrow" }) : k.slice(-2),
      shortDate: k.slice(5),
      sec,
      hitGoal: sec >= goalSec,
      isToday: i === 0
    });
  }
  const goalLinePct = Math.min(96, Math.max(12, Math.round((goalSec / Math.max(1, maxDaySec)) * 100)));

  const totalWeekSec = last14.slice(-7).reduce((acc, x) => acc + x.sec, 0);
  const studiedMods = COURSE_MODULES
    .map(m => ({
      num: m.num,
      title: m.title,
      sec: Number((STATE.moduleSeconds || {})[m.id] || 0),
      done: m.lessons.filter(l => STATE.completedLessons[l.id]).length,
      total: m.lessons.length
    }))
    .filter(m => m.sec > 0 || m.done > 0)
    .sort((a, b) => b.sec - a.sec || b.done - a.done)
    .slice(0, 4);

  const pTodaySec = Number((partnerSnap.dailySeconds || {})[todayK] || 0);
  const pGoalMin = Math.max(5, Number(partnerSnap.dailyGoalMin) || 25);
  const pTimePct = Math.min(100, Math.round((pTodaySec / (pGoalMin * 60)) * 100));
  const pCoursePct = Math.round(((partnerSnap.completedLessonsCount || 0) / FLAT_LESSONS.length) * 100);
  const partnerStatusTxt = partnerIsLiveRemote
    ? `Synced ${formatRelativeAgo(partnerSnap.updatedAt)} · Lesson ${escHtml(partnerSnap.currentLesson || "1.1")}`
    : `Waiting for your friend to open the site as "${otherPid === "p1" ? "Analyst" : "Builder"}" — their progress will appear here automatically.`;

  const goalPresets = [15, 20, 30, 45, 60];

  return `
    <div class="accountability-grid ${showPartner ? "with-partner" : "solo-focus"}">
      <div class="acc-card">
        <div class="acc-card-head">
          <div>
            <span class="section-eyebrow">Your Daily Accountability</span>
            <h2 class="acc-card-h">Today: ${formatStudyTime(todaySec)} <span class="acc-goal-dim">/ ${goalMin}m goal</span></h2>
          </div>
          <div class="acc-head-badges">
            <span class="tag-subtle ${todayPct >= 100 ? "ok" : "sage"}">${todayPct}% of goal</span>
            <span class="tag-subtle">${selfSnap.streakDays}d Streak</span>
            <button type="button" class="btn-outline partner-toggle-btn ${showPartner ? "active" : ""}" id="togglePartnerPanelBtn" aria-expanded="${showPartner}">
              ${ROOM.roomCode ? `<span class="partner-live-dot" aria-hidden="true"></span>` : ""}
              <span>${showPartner ? "Hide Friend's Progress" : "Check Friend's Progress"}</span>
            </button>
          </div>
        </div>

        <div class="coop-metric-row">
          <div class="coop-metric-lbl">
            <span>Your Course Progress (${selfSnap.completedModulesCount}/10 Modules · ${selfSnap.completedLessonsCount}/30 Lessons)</span>
            <strong>${selfCoursePct}%</strong>
          </div>
          <div class="coop-bar-track"><div class="coop-bar-fill course" style="width:${selfCoursePct}%"></div></div>
        </div>

        <div class="acc-goal-editor">
          <span class="acc-goal-lbl">Daily Goal:</span>
          <div class="acc-goal-pills">
            ${goalPresets.map(m => `<button type="button" class="goal-preset-btn ${goalMin === m ? "active" : ""}" data-goal-min="${m}">${m}m</button>`).join("")}
          </div>
          <label class="acc-custom-goal">
            <input type="number" id="customGoalInput" min="5" max="240" step="5" value="${goalMin}" aria-label="Custom daily goal minutes">
            <span>min</span>
          </label>
        </div>

        <div class="acc-chart-wrap" aria-label="14-day daily study time chart">
          <div class="acc-chart-meta">
            <span>Last 14 Days</span>
            <span>7-day total: <strong>${formatStudyTime(totalWeekSec)}</strong></span>
          </div>
          <div class="acc-bars-stage">
            <div class="acc-goal-line" style="bottom:${goalLinePct}%" title="Daily goal: ${goalMin}m">
              <span>${goalMin}m goal</span>
            </div>
            ${last14.map(d => {
              const hPct = d.sec > 0 ? Math.max(8, Math.round((d.sec / Math.max(1, maxDaySec)) * 100)) : 3;
              return `
                <div class="acc-bar-col ${d.isToday ? "is-today" : ""}" title="${d.shortDate}: ${formatStudyTime(d.sec)}">
                  <div class="acc-bar-track">
                    <div class="acc-bar-fill ${d.hitGoal ? "hit" : (d.sec > 0 ? "partial" : "empty")}" style="height:${hPct}%"></div>
                  </div>
                  <span class="acc-bar-lbl">${escHtml(d.label)}</span>
                </div>`;
            }).join("")}
          </div>
        </div>

        ${studiedMods.length ? `
          <div class="acc-mod-list">
            <div class="acc-mod-list-hdr">Time &amp; Progress by Module</div>
            ${studiedMods.map(m => `
              <div class="acc-mod-row">
                <span class="acc-mod-name">M${String(m.num).padStart(2, "0")} · ${escHtml(m.title)}</span>
                <span class="acc-mod-stat">${formatStudyTime(m.sec)} · ${m.done}/${m.total}</span>
              </div>`).join("")}
          </div>` : `
          <div class="acc-mod-empty">Open any lesson to start logging per-module active study time automatically.</div>`}
      </div>

      ${showPartner ? `
        <div class="acc-card partner-drawer-card">
          <div class="acc-card-head">
            <div>
              <span class="section-eyebrow">Friend Accountability Check-In</span>
              <h2 class="acc-card-h">${escHtml(partnerSnap.displayName)}'s Progress</h2>
            </div>
            <span class="tag-subtle ${ROOM.syncStatus === "synced" ? "ok" : "slate"}">
              ${ROOM.syncStatus === "synced" ? "Live Cloud Sync" : ROOM.syncStatus === "error" ? "Reconnecting..." : "Syncing..."}
            </span>
          </div>

          <div class="coop-room-bar">
            <div class="coop-room-connected">
              <div class="coop-room-info">
                <span>Cloud Room: <code>${escHtml(ROOM.roomCode)}</code></span>
                <span class="coop-room-sub">You are <strong>${escHtml(selfSnap.displayName)}</strong> (${CURRENT_PLAYER === "p1" ? "Analyst" : "Builder"}) · Pick the other track on your friend's device</span>
              </div>
              <div class="coop-room-btns">
                <button type="button" class="btn-outline" id="copyRoomLinkBtn" style="padding:5px 10px;font-size:0.76rem">${ICONS.copy} Invite Link</button>
                <button type="button" class="btn-outline" id="syncNowBtn" style="padding:5px 10px;font-size:0.76rem">Refresh Now</button>
              </div>
            </div>
            <form class="coop-room-form" id="joinRoomForm" style="margin-top:10px">
              <input type="text" id="selfNameInput" class="coop-input" value="${escAttr(selfSnap.displayName)}" placeholder="Your display name" maxlength="28" aria-label="Your display name">
              <input type="text" id="roomCodeInput" class="coop-input" value="${escAttr(ROOM.roomCode)}" placeholder="Room code" minlength="4" maxlength="48" aria-label="Shared study room code">
              <button type="submit" class="btn-sage" style="padding:8px 14px;font-size:0.8rem">Save &amp; Sync</button>
            </form>
          </div>

          <div class="coop-person-card is-friend">
            <div class="coop-person-head">
              <div>
                <div class="coop-name-row">
                  <strong>${escHtml(partnerSnap.displayName)}</strong>
                  <span class="tag-subtle ${partnerIsLiveRemote ? "ok" : ""}">${partnerIsLiveRemote ? "Friend · Live" : "Partner Slot"}</span>
                </div>
                <div class="coop-status-line">${partnerStatusTxt}</div>
              </div>
              <div class="coop-streak-chip">
                <span class="coop-streak-num">${partnerSnap.streakDays || 0}d</span>
                <span class="coop-streak-lbl">Streak</span>
              </div>
            </div>

            <div class="coop-metric-row">
              <div class="coop-metric-lbl">
                <span>Course Progress (${partnerSnap.completedModulesCount || 0}/10 Modules · ${partnerSnap.completedLessonsCount || 0}/30 Lessons)</span>
                <strong>${pCoursePct}%</strong>
              </div>
              <div class="coop-bar-track"><div class="coop-bar-fill course" style="width:${pCoursePct}%"></div></div>
            </div>

            <div class="coop-metric-row">
              <div class="coop-metric-lbl">
                <span>Today's Study Time (${formatStudyTime(pTodaySec)} / ${pGoalMin}m goal)</span>
                <strong>${pTimePct}%</strong>
              </div>
              <div class="coop-bar-track"><div class="coop-bar-fill ${pTimePct >= 100 ? "goal-hit" : "daily"}" style="width:${pTimePct}%"></div></div>
            </div>

            <div class="partner-extra-pills">
              <span><strong>${partnerSnap.completedLabsCount || 0}</strong>/10 Labs</span>
              <span><strong>${partnerSnap.completedInterviewsCount || 0}</strong>/20 Cases</span>
              <span><strong>${partnerSnap.xp || 0}</strong> XP · ${escHtml(partnerSnap.tier || "Foundation")}</span>
            </div>
          </div>
        </div>` : ""}
    </div>`;
}

function bindAccountabilityEvents(root) {
  if (!root) return;
  const toggleBtn = root.querySelector("#togglePartnerPanelBtn");
  if (toggleBtn) {
    toggleBtn.onclick = () => {
      STATE.showPartnerPanel = !STATE.showPartnerPanel;
      persistState();
      root.innerHTML = renderAccountabilityInner();
      bindAccountabilityEvents(root);
      if (STATE.showPartnerPanel && ROOM.roomCode) {
        syncWithCloud(true, true);
      }
    };
  }
  const setGoal = mins => {
    const clean = Math.max(5, Math.min(240, Math.floor(Number(mins) || 25)));
    STATE.dailyGoalMin = clean;
    persistState();
    updateTimerPill();
    root.innerHTML = renderAccountabilityInner();
    bindAccountabilityEvents(root);
    syncWithCloud(true, true);
    notify(`Daily goal set to ${clean} min/day`);
  };

  root.querySelectorAll("[data-goal-min]").forEach(btn => {
    btn.onclick = () => setGoal(+btn.dataset.goalMin);
  });
  const customInp = root.querySelector("#customGoalInput");
  if (customInp) {
    customInp.onchange = () => setGoal(customInp.value);
  }

  const form = root.querySelector("#joinRoomForm");
  if (form) {
    form.onsubmit = async e => {
      e.preventDefault();
      const nameVal = (root.querySelector("#selfNameInput")?.value || "").trim().slice(0, 28);
      const rawCode = (root.querySelector("#roomCodeInput")?.value || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
      if (rawCode.length < 4) {
        notify("Room code must be at least 4 letters/numbers");
        return;
      }
      if (nameVal) STATE.displayName = nameVal;
      persistState();
      ROOM.roomCode = rawCode;
      ROOM.players = { p1: null, p2: null };
      persistRoomState();
      root.innerHTML = renderAccountabilityInner();
      bindAccountabilityEvents(root);
      await syncWithCloud(true, false);
    };
  }

  const copyInvite = root.querySelector("#copyRoomLinkBtn");
  if (copyInvite) {
    copyInvite.onclick = () => {
      const origin = (typeof window !== "undefined" && window.location && window.location.origin && window.location.origin !== "null")
        ? window.location.origin + window.location.pathname
        : "https://ai-course-nine.vercel.app/";
      const inviteUrl = `${origin}?room=${encodeURIComponent(ROOM.roomCode)}`;
      copyPayload(inviteUrl, copyInvite);
    };
  }
  const syncBtn = root.querySelector("#syncNowBtn");
  if (syncBtn) syncBtn.onclick = () => syncWithCloud(true, false);
  const leaveBtn = root.querySelector("#leaveRoomBtn");
  if (leaveBtn) {
    leaveBtn.onclick = () => {
      ROOM = { roomCode: "", players: { p1: null, p2: null }, lastSyncAt: 0, syncStatus: "local" };
      persistRoomState();
      root.innerHTML = renderAccountabilityInner();
      bindAccountabilityEvents(root);
      notify("Disconnected from Study Room");
    };
  }
}

function renderOverviewWorkspace(main) {
  const doneLessons = FLAT_LESSONS.filter(x => STATE.completedLessons[x.key]).length;
  const doneLabs = Object.keys(STATE.completedLabs).filter(k => STATE.completedLabs[k]).length;
  const doneIv = Object.keys(STATE.completedInterviews).filter(k => STATE.completedInterviews[k]).length;
  const xp = calculateXP(STATE);
  const pct = Math.round((doneLessons / FLAT_LESSONS.length) * 100);
  const resumeEntry = FLAT_LESSONS.find(x => !STATE.completedLessons[x.key]) || FLAT_LESSONS[0];
  const nextLabEntry = FLAT_LESSONS.find(x => x.les.labId && !STATE.completedLabs[x.les.labId]) || FLAT_LESSONS.find(x => x.les.labId);
  const ringCirc = 2 * Math.PI * 38;
  const ringOffset = ringCirc * (1 - pct / 100);

  const activePhase = COURSE_PHASES.find(p => p.id === (STATE.phaseFilter || "all")) || COURSE_PHASES[0];
  const visibleModules = COURSE_MODULES.filter(m => activePhase.mods.includes(m.num));
  const stackIdx = ((STATE.heroCardIdx || 0) % 3 + 3) % 3;

  const stackPos = idx => {
    const rel = (idx - stackIdx + 3) % 3;
    return rel === 0 ? "is-front" : rel === 1 ? "is-mid" : "is-back";
  };

  main.innerHTML = `
    <div class="studio-home">
      <section class="hero-stage">
        <div class="hero-copy">
          <div class="hero-eyebrow">
            <span class="pulse-dot" aria-hidden="true"></span>
            <span>Interactive Claude &amp; Data Analytics Studio</span>
          </div>
          <h1 class="hero-title">Master <span class="text-glow-grad">Agentic AI &amp; Data Analytics</span> from First Principles</h1>
          <p class="hero-sub">Built for two co-learners — pairing real-world Data Analytics &amp; 2026 hiring interviews with hands-on Claude Skills, Hooks, MCP, and Loop Engineering.</p>

          <div class="hero-actions">
            <button type="button" class="btn-sage btn-lg" id="heroResumeBtn">
              <span>${doneLessons > 0 ? `Resume Lesson ${escHtml(resumeEntry.les.id)}` : "Start Lesson 1.1"}</span>
              ${ICONS.arrowRight}
            </button>
            ${nextLabEntry ? `
              <button type="button" class="btn-outline btn-lg" id="heroLabBtn">
                <span>Launch Next Lab (${escHtml(nextLabEntry.les.id)})</span>
              </button>` : ""}
          </div>

          <div class="hero-track-bar">
            <span class="hero-track-lbl">Active Learner Track:</span>
            <div class="segmented-control" role="group" aria-label="Switch learner profile from home">
              <button type="button" class="seg-btn home-player-btn ${CURRENT_PLAYER === "p1" ? "active" : ""}" data-home-player="p1">Data Analyst</button>
              <button type="button" class="seg-btn home-player-btn ${CURRENT_PLAYER === "p2" ? "active" : ""}" data-home-player="p2">Systems Builder</button>
            </div>
          </div>
        </div>

        <div class="hero-stack-col">
          <div class="card-stack-stage" aria-label="Interactive feature preview stack">
            <div class="stack-card stack-card-progress ${stackPos(0)}" data-stack-pick="0" tabindex="0" role="button" aria-label="Show Mastery Progress card">
              <div class="stack-card-top">
                <span class="tag-subtle sage">Live Mastery</span>
                <span class="stack-xp-badge">${xp} XP</span>
              </div>
              <div class="ring-row">
                <svg class="mastery-ring" viewBox="0 0 96 96" aria-hidden="true">
                  <circle cx="48" cy="48" r="38" fill="none" stroke="var(--border)" stroke-width="7"/>
                  <circle cx="48" cy="48" r="38" fill="none" stroke="url(#ringGrad)" stroke-width="7" stroke-linecap="round"
                    stroke-dasharray="${ringCirc.toFixed(1)}" stroke-dashoffset="${ringOffset.toFixed(1)}" transform="rotate(-90 48 48)"/>
                  <defs>
                    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="var(--sage)"/>
                      <stop offset="100%" stop-color="var(--ochre)"/>
                    </linearGradient>
                  </defs>
                  <text x="48" y="53" text-anchor="middle" font-size="18" font-weight="800" fill="var(--ink-heading)">${pct}%</text>
                </svg>
                <div class="ring-meta">
                  <div class="ring-tier">${escHtml(getTierName(xp))}</div>
                  <div class="ring-sub">Next up: Lesson ${escHtml(resumeEntry.les.id)}</div>
                  <div class="ring-pills">
                    <span><strong>${doneLessons}</strong>/30 Lessons</span>
                    <span><strong>${doneLabs}</strong>/10 Labs</span>
                    <span><strong>${doneIv}</strong>/20 Cases</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="stack-card stack-card-lab ${stackPos(1)}" data-stack-pick="1" tabindex="0" role="button" aria-label="Show Interactive Lab Spotlight card">
              <div class="stack-card-top">
                <span class="tag-subtle ochre">Diagnostic Workbench</span>
                <span class="stack-xp-badge">+60 XP</span>
              </div>
              <h3 class="stack-card-h">${escHtml(nextLabEntry ? nextLabEntry.les.title : "Interactive Diagnostic Labs")}</h3>
              <p class="stack-card-p">${escHtml(nextLabEntry ? nextLabEntry.les.lead : "Practice real SQL fan-out traps, A/B SRM audits, and Claude hook guardrails interactively.")}</p>
              <div class="stack-card-foot">
                <span>10 Interactive Sandboxes</span>
                <button type="button" class="btn-outline stack-go-lab" data-les="${nextLabEntry ? nextLabEntry.key : "1.3"}">Open Lab ${ICONS.arrowRight}</button>
              </div>
            </div>

            <div class="stack-card stack-card-iv ${stackPos(2)}" data-stack-pick="2" tabindex="0" role="button" aria-label="Show 2026 Interview Deck card">
              <div class="stack-card-top">
                <span class="tag-subtle slate">2026 Hiring Loops</span>
                <span class="stack-xp-badge">20 Cases</span>
              </div>
              <h3 class="stack-card-h">Stacked Case-Study Interview Deck</h3>
              <p class="stack-card-p">Drill causal inference, fuzzy entity joins, PDF extraction schemas, and Claude agent eval rubrics with model spoken answers.</p>
              <div class="stack-card-foot">
                <span>${doneIv} / ${INTERVIEW_SCENARIOS.length} Prepared</span>
                <button type="button" class="btn-outline stack-go-iv">Open Deck ${ICONS.arrowRight}</button>
              </div>
            </div>
          </div>

          <div class="stack-controls" aria-label="Cycle preview cards">
            <button type="button" class="stack-nav-btn" id="stackPrevBtn" aria-label="Previous preview card">${ICONS.chevronLeft}</button>
            <div class="stack-dots">
              ${[0, 1, 2].map(i => `<button type="button" class="stack-dot ${stackIdx === i ? "active" : ""}" data-stack-dot="${i}" aria-label="Preview card ${i + 1}"></button>`).join("")}
            </div>
            <button type="button" class="stack-nav-btn" id="stackNextBtn" aria-label="Next preview card">${ICONS.chevronRight}</button>
            <span class="stack-hint">Click any card behind to bring it forward</span>
          </div>
        </div>
      </section>

      <section id="accountabilityMount" class="accountability-section" aria-label="Daily time logger and co-op accountability">
        ${renderAccountabilityInner()}
      </section>

      <section class="journey-section reveal-card" aria-label="Learning journey phases">
        <div class="section-header-row">
          <div>
            <span class="section-eyebrow">Structured Curriculum</span>
            <h2 class="section-h2">4-Phase Visual Learning Roadmap</h2>
          </div>
          <span class="tag-subtle">${visibleModules.length} of ${COURSE_MODULES.length} Modules Shown</span>
        </div>

        <div class="journey-rail">
          ${COURSE_PHASES.map(ph => {
            const act = activePhase.id === ph.id;
            return `
              <button type="button" class="journey-node ${act ? "active" : ""}" data-phase="${ph.id}">
                <span class="journey-num">${escHtml(ph.num)}</span>
                <span class="journey-title">${escHtml(ph.title)}</span>
                <span class="journey-sub">${escHtml(ph.sub)}</span>
              </button>`;
          }).join("")}
        </div>
      </section>

      <section class="bento-modules" aria-label="Course modules">
        ${visibleModules.map(mod => {
          const mDone = mod.lessons.filter(l => STATE.completedLessons[l.id]).length;
          const mPct = Math.round((mDone / mod.lessons.length) * 100);
          const nextModLes = mod.lessons.find(l => !STATE.completedLessons[l.id]) || mod.lessons[0];
          const ctaLbl = mDone === 0 ? "Start" : mDone === mod.lessons.length ? "Review" : "Continue";
          return `
            <article class="bento-mod-card reveal-card" data-mod-num="${mod.num}">
              <span class="ghost-num" aria-hidden="true">${String(mod.num).padStart(2, "0")}</span>
              <button type="button" class="bento-mod-thumb ov-open-btn" data-les="${nextModLes.id}" aria-label="Open Module ${mod.num}: ${escAttr(mod.title)}">
                <img src="./visuals/m${mod.num}.jpg" alt="Visual overview of Module ${mod.num}: ${escAttr(mod.title)}" loading="lazy" onerror="this.closest('button').style.display='none'">
                ${THUMB_RETITLE[mod.num] ? `<span class="bento-thumb-retitle" aria-hidden="true"><span>${escHtml(THUMB_RETITLE[mod.num])}</span></span>` : ""}
              </button>
              <div class="bento-mod-top">
                <div class="bento-mod-meta">
                  <span class="mod-num-pill">Module ${String(mod.num).padStart(2, "0")}</span>
                  <span class="tag-subtle ${mDone === mod.lessons.length ? "ok" : ""}">${mDone}/${mod.lessons.length} Done</span>
                </div>
                <h3 class="bento-mod-title">${escHtml(mod.title)}</h3>
                <p class="bento-mod-sub">${escHtml(mod.subtitle)}</p>
                <div class="bento-mod-bar"><div class="bento-mod-bar-fill" style="width:${mPct}%"></div></div>
              </div>

              <div class="bento-lesson-pills">
                ${mod.lessons.map(l => {
                  const lDone = !!STATE.completedLessons[l.id];
                  return `
                    <button type="button" class="lesson-jump-pill ${lDone ? "is-done" : ""} ${l.labId ? "is-lab" : ""}" data-les="${l.id}">
                      <span class="ljp-id">${escHtml(l.id)}</span>
                      <span class="ljp-title">${escHtml(l.title)}</span>
                      <span class="ljp-badge">${lDone ? ICONS.check : (l.labId ? "Lab" : escHtml(l.duration))}</span>
                    </button>`;
                }).join("")}
              </div>

              <div class="bento-mod-foot">
                <span class="bento-basis">${escHtml(mod.sourceBasis)}</span>
                <button type="button" class="btn-outline ov-open-btn" data-les="${nextModLes.id}" style="padding:6px 12px;font-size:0.79rem"><span>${ctaLbl}</span> ${ICONS.arrowRight}</button>
              </div>
            </article>`;
        }).join("")}
      </section>
    </div>`;

  const resumeBtn = main.querySelector("#heroResumeBtn");
  if (resumeBtn) resumeBtn.onclick = () => openLesson(resumeEntry.key);
  const labBtn = main.querySelector("#heroLabBtn");
  if (labBtn && nextLabEntry) labBtn.onclick = () => openLesson(nextLabEntry.key);

  main.querySelectorAll("[data-home-player]").forEach(btn => {
    btn.onclick = () => {
      const next = btn.dataset.homePlayer;
      if (next === CURRENT_PLAYER) return;
      persistState();
      CURRENT_PLAYER = next;
      STATE = loadStateFor(CURRENT_PLAYER);
      STATE.view = "overview";
      persistState();
      renderAll();
      notify(`Switched to ${CURRENT_PLAYER === "p1" ? "Data Analyst Track" : "Systems Builder Track"}`);
    };
  });

  const syncStackDom = nextIdx => {
    STATE.heroCardIdx = ((nextIdx % 3) + 3) % 3;
    persistState();
    const curIdx = STATE.heroCardIdx;
    main.querySelectorAll("[data-stack-pick]").forEach(card => {
      const i = +card.dataset.stackPick;
      const rel = (i - curIdx + 3) % 3;
      card.classList.remove("is-front", "is-mid", "is-back");
      card.classList.add(rel === 0 ? "is-front" : rel === 1 ? "is-mid" : "is-back");
      card.querySelectorAll("button").forEach(innerBtn => {
        innerBtn.tabIndex = rel === 0 ? 0 : -1;
      });
    });
    main.querySelectorAll("[data-stack-dot]").forEach(dot => {
      dot.classList.toggle("active", +dot.dataset.stackDot === curIdx);
    });
  };

  syncStackDom(stackIdx);

  main.querySelectorAll("[data-stack-pick]").forEach(card => {
    const activateCard = e => {
      if (e.target && e.target.closest && e.target.closest("button")) return;
      const idx = +card.dataset.stackPick;
      if (idx !== STATE.heroCardIdx) syncStackDom(idx);
    };
    card.onclick = activateCard;
    card.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target && e.target.closest && e.target.closest("button")) return;
        e.preventDefault();
        activateCard(e);
      }
    };
  });
  main.querySelectorAll("[data-stack-dot]").forEach(dot => {
    dot.onclick = () => syncStackDom(+dot.dataset.stackDot);
  });
  const sp = main.querySelector("#stackPrevBtn");
  if (sp) sp.onclick = () => syncStackDom((STATE.heroCardIdx || 0) - 1);
  const sn = main.querySelector("#stackNextBtn");
  if (sn) sn.onclick = () => syncStackDom((STATE.heroCardIdx || 0) + 1);

  main.querySelectorAll(".stack-go-lab, .ov-open-btn, .lesson-jump-pill").forEach(b => {
    b.onclick = () => openLesson(b.dataset.les);
  });
  const goIv = main.querySelector(".stack-go-iv");
  if (goIv) goIv.onclick = () => { STATE.view = "interview"; persistState(); renderAll(); };

  bindAccountabilityEvents(main.querySelector("#accountabilityMount"));

  main.querySelectorAll("[data-phase]").forEach(b => {
    b.onclick = () => {
      STATE.phaseFilter = b.dataset.phase;
      persistState();
      preserveFocusScroll(() => renderOverviewWorkspace(main));
    };
  });
}

function renderScenarioCardHtml(sc, idx) {
  const pk = STATE.ivPicks[sc.id];
  const open = !!STATE.ivExpanded[sc.id] || pk === sc.answerIdx;
  const ready = !!STATE.completedInterviews[sc.id];
  const cid = regCopy(sc.code);
  const letters = ["A", "B", "C", "D"];
  return `
    <article class="scenario-sheet">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <span class="tag-subtle slate">${escHtml(sc.topic)}</span>
          <span class="tag-subtle">Track: ${escHtml(sc.track)}</span>
        </div>
        <label class="ready-toggle-pill ${ready ? "is-ready" : ""}">
          <input type="checkbox" class="iv-ready-chk" data-focus-key="ivr-${sc.id}" data-id="${sc.id}" ${ready ? "checked" : ""}>
          <span>${ready ? "Prepared (+25 XP)" : "Mark Prepared (+25 XP)"}</span>
        </label>
      </div>
      <h3 style="font-size:1.12rem;margin-bottom:8px">${idx + 1}. ${escHtml(sc.title)}</h3>
      <p style="font-size:0.96rem;color:var(--ink-heading);margin-bottom:14px;line-height:1.62">${fmtInline(sc.question)}</p>

      <div style="margin-bottom:12px">
        <div style="font-size:0.78rem;font-weight:700;color:var(--ink-muted);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px">${fmtInline(sc.warmupQ)}</div>
        ${sc.options.map((o, oi) => {
          let cls = "radio-opt iv-opt";
          if (pk === oi) cls += oi === sc.answerIdx ? " is-correct" : " is-wrong";
          return `<button type="button" class="${cls}" data-focus-key="ivo-${sc.id}-${oi}" data-id="${sc.id}" data-oi="${oi}"><span class="opt-letter">${letters[oi] || oi + 1}</span><span class="opt-text">${fmtInline(o)}</span></button>`;
        }).join("")}
      </div>

      <button type="button" class="btn-outline iv-toggle-btn" data-focus-key="ivx-${sc.id}" data-id="${sc.id}" aria-expanded="${open}">
        ${open ? "Hide Evaluation Rubric & Model Answer" : "Reveal Evaluation Rubric & Model Answer"}
      </button>

      ${open ? `
        <div style="margin-top:16px">
          <div class="perspective-grid" style="margin-bottom:12px">
            <div class="callout" style="margin:0"><div class="callout-label">What Interviewers Evaluate</div><p>${fmtInline(sc.testing)}</p></div>
            <div class="callout warning" style="margin:0"><div class="callout-label">Common Rejection Pitfall</div><p>${fmtInline(sc.pitfall)}</p></div>
          </div>
          <div class="callout builder" style="margin:12px 0"><div class="callout-label">Standout Spoken Structure</div><p>${fmtInline(sc.modelAnswer)}</p></div>
          <div class="code-widget" style="margin:12px 0 0">
            <div class="code-tabbar">
              <div class="code-tabbar-left">
                <span class="win-dots" aria-hidden="true"><span></span><span></span><span></span></span>
                <span style="padding:7px 8px;font-size:0.76rem;color:var(--code-muted)">Reference Implementation</span>
              </div>
              <button type="button" class="code-copy-btn" data-copy-id="${cid}">${ICONS.copy} Copy</button>
            </div>
            <pre><code>${highlightSyntax(sc.code)}</code></pre>
          </div>
        </div>` : ""}
    </article>`;
}

function renderInterviewWorkspace(main) {
  const topics = ["All", ...new Set(INTERVIEW_SCENARIOS.map(x => x.topic))];
  const list = STATE.ivTopic === "All"
    ? INTERVIEW_SCENARIOS
    : INTERVIEW_SCENARIOS.filter(x => x.topic === STATE.ivTopic);
  const mode = STATE.ivMode || "deck";
  const safeIdx = Math.min(Math.max(0, STATE.ivCardIdx || 0), Math.max(0, list.length - 1));
  const activeSc = list[safeIdx];
  const nextSc1 = list[(safeIdx + 1) % list.length];
  const nextSc2 = list[(safeIdx + 2) % list.length];

  main.innerHTML = `
    <div class="studio-home ${mode === "deck" ? "iv-deck-aligned" : ""}">
      <section class="lesson-hero-card" style="margin-bottom:24px">
        <div class="lesson-breadcrumb">
          <span>2026 Technical &amp; Case Interview Simulator</span>
          <span class="tag-subtle sage">${INTERVIEW_SCENARIOS.length} Curated Scenarios · +25 XP Each</span>
        </div>
        <div class="section-header-row" style="align-items:flex-end">
          <div>
            <h1 class="lesson-h1">Data Analytics &amp; Agentic Interview Deck</h1>
            <p class="lesson-lead" style="margin-bottom:14px">Flip through real hiring-manager case cards, test your instinct first, then reveal the rubric, pitfall, spoken structure, and reference code.</p>
          </div>
          <div class="segmented-control" role="group" aria-label="Interview view mode">
            <button type="button" class="seg-btn iv-mode-btn ${mode === "deck" ? "active" : ""}" data-iv-mode="deck">Stacked Deck</button>
            <button type="button" class="seg-btn iv-mode-btn ${mode === "grid" ? "active" : ""}" data-iv-mode="grid">Browse All (${list.length})</button>
          </div>
        </div>
        <div class="wb-btn-row" style="margin-bottom:0">
          ${topics.map((t, ti) => `<button type="button" class="btn-outline iv-topic-btn ${STATE.ivTopic === t ? "active" : ""}" data-focus-key="ivt-${ti}" data-topic="${escAttr(t)}">${escHtml(t)}</button>`).join("")}
        </div>
      </section>

      ${mode === "deck" && activeSc ? `
        <div class="iv-deck-shell">
          <div class="iv-deck-bar">
            <button type="button" class="btn-outline" id="ivPrevCardBtn">${ICONS.chevronLeft} Previous Case</button>
            <span class="iv-deck-counter">Case <strong>${safeIdx + 1}</strong> of ${list.length}</span>
            <button type="button" class="btn-sage" id="ivNextCardBtn">Next Case ${ICONS.chevronRight}</button>
          </div>

          <div class="iv-deck-stage">
            ${list.length > 2 ? `<div class="iv-deck-peek peek-2" aria-hidden="true"><span>Up Next: ${escHtml(nextSc2.title)}</span></div>` : ""}
            ${list.length > 1 ? `<button type="button" class="iv-deck-peek peek-1" id="ivPeekNextBtn" title="Click to bring next card forward"><span>Next Card: ${escHtml(nextSc1.title)}</span></button>` : ""}
            <div class="iv-deck-active">
              ${renderScenarioCardHtml(activeSc, safeIdx)}
            </div>
          </div>
        </div>` : `
        <div style="display:grid;gap:20px">
          ${list.map((sc, idx) => renderScenarioCardHtml(sc, idx)).join("")}
        </div>`}
    </div>`;

  main.querySelectorAll(".iv-mode-btn").forEach(b => {
    b.onclick = () => { STATE.ivMode = b.dataset.ivMode; persistState(); renderAll(); };
  });
  main.querySelectorAll(".iv-topic-btn").forEach(b => {
    b.onclick = () => { STATE.ivTopic = b.dataset.topic; STATE.ivCardIdx = 0; persistState(); preserveFocusScroll(() => renderAll()); };
  });
  const stepDeck = delta => {
    STATE.ivCardIdx = ((safeIdx + delta) % list.length + list.length) % list.length;
    persistState();
    preserveFocusScroll(() => renderAll());
  };
  const pb = main.querySelector("#ivPrevCardBtn");
  if (pb) pb.onclick = () => stepDeck(-1);
  const nb = main.querySelector("#ivNextCardBtn");
  if (nb) nb.onclick = () => stepDeck(1);
  const peekBtn = main.querySelector("#ivPeekNextBtn");
  if (peekBtn) peekBtn.onclick = () => stepDeck(1);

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
    <div class="glossary-grid">
      ${rows.map(g => {
        const targetLesson = COURSE_MODULES[g.modIdx]?.lessons[0]?.id || "1.1";
        return `
          <article class="glossary-card">
            <div class="glossary-card-head">
              <div>
                <h3 class="glossary-term">${escHtml(g.term)}</h3>
                <span class="tag-subtle" style="margin-top:4px">${escHtml(g.cat)}</span>
              </div>
              <button type="button" class="btn-outline gloss-go" data-les="${targetLesson}" style="padding:4px 9px;font-size:0.75rem"><span>M${g.modIdx + 1}</span> ${ICONS.arrowRight}</button>
            </div>
            <p class="glossary-def">${fmtInline(g.def)}</p>
            <div class="glossary-analogy">
              <span class="glossary-analogy-lbl">Analyst Analogy</span>
              <span>${fmtInline(g.analogy)}</span>
            </div>
          </article>`;
      }).join("")}
    </div>`;
}

function renderReferenceWorkspace(main) {
  const tpl = STARTER_TEMPLATES[STATE.tplIdx] || STARTER_TEMPLATES[0];
  const cid = regCopy(tpl.code);

  main.innerHTML = `
    <div class="studio-home">
      <section class="lesson-hero-card" style="margin-bottom:24px">
        <div class="lesson-breadcrumb">
          <span>Template Vault &amp; Concept Translator</span>
          <span class="tag-subtle sage">${STARTER_TEMPLATES.length} Production Templates · ${COURSE_GLOSSARY.length} Glossary Cards</span>
        </div>
        <h1 class="lesson-h1">Starter Repository Kit &amp; Visual Glossary</h1>
        <p class="lesson-lead" style="margin-bottom:0">Drop-in configuration files for Claude Code &amp; data analytics repos, paired with a searchable first-principles glossary.</p>
      </section>

      <section class="vault-split reveal-card" aria-label="Production starter templates">
        <div class="vault-file-list">
          <div class="rail-heading" style="padding:4px 6px 8px">Starter Files</div>
          ${STARTER_TEMPLATES.map((t, i) => `
            <button type="button" class="vault-file-btn tpl-tab ${i === STATE.tplIdx ? "active" : ""}" data-focus-key="tpl-${i}" data-i="${i}">
              <span class="vault-file-name">${escHtml(t.filename)}</span>
              <span class="vault-file-cat">${escHtml(t.category)}</span>
            </button>`).join("")}
        </div>

        <div class="vault-preview-col">
          <div class="vault-preview-head">
            <div>
              <span class="tag-subtle slate">${escHtml(tpl.category)}</span>
              <p style="margin:6px 0 0;font-size:0.88rem;color:var(--ink-muted)">${fmtInline(tpl.summary)}</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn-outline" id="dlTemplateBtn">${ICONS.download} Download</button>
              <button type="button" class="btn-sage" data-copy-id="${cid}">${ICONS.copy} Copy File</button>
            </div>
          </div>
          <div class="code-widget" style="margin:0">
            <div class="code-tabbar">
              <div class="code-tabbar-left">
                <span class="win-dots" aria-hidden="true"><span></span><span></span><span></span></span>
                <span style="padding:8px 8px;font-size:0.78rem;color:var(--code-muted)">${escHtml(tpl.filename)}</span>
              </div>
            </div>
            <pre><code>${highlightSyntax(tpl.code)}</code></pre>
          </div>
        </div>
      </section>

      <section class="glossary-section reveal-card" aria-label="Searchable first-principles glossary">
        <div class="section-header-row" style="margin-bottom:14px">
          <div>
            <span class="section-eyebrow">Concept Translator</span>
            <h2 class="section-h2">First-Principles Glossary (${COURSE_GLOSSARY.length} Terms)</h2>
          </div>
        </div>
        <input type="search" class="search-modal-input" id="refGlossaryInput" aria-label="Filter glossary concepts" placeholder="Filter concepts (e.g., Contextual Retrieval, Prompt Caching, SRM, Causal, Fuzzy, SARGability, Hooks)..." value="${escAttr(STATE.glossaryFilter || "")}">
        <div id="refGlossaryMount">
          ${renderGlossaryRows(STATE.glossaryFilter)}
        </div>
      </section>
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

let REVEAL_OBS = null;
let LAST_REVEAL_KEY = "";
function initScrollReveals() {
  if (typeof IntersectionObserver !== "function") return;
  const routeKey = `${STATE.view}:${STATE.lessonKey}:${STATE.phaseFilter || "all"}`;
  if (routeKey === LAST_REVEAL_KEY) return;
  LAST_REVEAL_KEY = routeKey;
  if (REVEAL_OBS && typeof REVEAL_OBS.disconnect === "function") REVEAL_OBS.disconnect();
  const cards = Array.from(document.querySelectorAll(".reveal-card"));
  if (!cards.length) return;
  const vh = typeof window.innerHeight === "number" ? window.innerHeight : 900;
  REVEAL_OBS = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add("is-visible");
        REVEAL_OBS.unobserve(en.target);
      }
    });
  }, { rootMargin: "0px 0px -16px 0px", threshold: 0.02 });
  let stagger = 0;
  cards.forEach(c => {
    const rect = typeof c.getBoundingClientRect === "function" ? c.getBoundingClientRect() : null;
    if (rect && rect.top < vh * 0.94) return;
    c.style.setProperty("--reveal-delay", `${Math.min(stagger++, 5) * 40}ms`);
    c.classList.add("reveal-armed");
    REVEAL_OBS.observe(c);
  });
}

/* The address bar follows the page: #lesson=1.3 or #view=overview (theme= is applied once and then dropped, so a
   stale theme in a bookmark never overrides the learner's own toggle). Lesson changes push a history entry so
   Back steps between lessons; everything else replaces the current entry. */
let URL_PUSH_NEXT = false;
let URL_LAST_HASH = null;
function currentHash() {
  return STATE.view === "lesson" ? `#lesson=${STATE.lessonKey}` : `#view=${STATE.view || "overview"}`;
}
function syncUrlHash() {
  const push = URL_PUSH_NEXT;
  URL_PUSH_NEXT = false;
  if (typeof window === "undefined" || !window.history || typeof window.history.replaceState !== "function") return;
  const want = currentHash();
  URL_LAST_HASH = want;
  if (window.location.hash === want) return;
  try {
    if (push && window.location.hash) window.history.pushState(null, "", want);
    else window.history.replaceState(null, "", want);
  } catch (_) { /* some file:// setups refuse history writes; the page still works */ }
}

function renderAll() {
  resetCopyStore();
  if (typeof vkEnterLesson === "function") vkEnterLesson(STATE.view === "lesson" ? STATE.lessonKey : "");
  renderChromeAndSidebar();
  const main = document.getElementById("mainWorkspace");
  if (STATE.view === "lesson") renderLessonWorkspace(main);
  else if (STATE.view === "overview") renderOverviewWorkspace(main);
  else if (STATE.view === "interview") renderInterviewWorkspace(main);
  else if (STATE.view === "reference") renderReferenceWorkspace(main);
  else if (STATE.view === "kit") renderKitWorkspace(main);
  initScrollReveals();
  updateReadingSpy();
  syncUrlHash();
  if (!renderAll.baseTitle) renderAll.baseTitle = document.title || "Claude AI Studio";
  const curLes = STATE.view === "lesson" ? FLAT_LESSONS.find(x => x.key === STATE.lessonKey) : null;
  document.title = curLes && curLes.les ? `${curLes.les.id} ${curLes.les.title} · Claude AI Studio` : renderAll.baseTitle;
}

/* Skip link: jump past the header and sidebar to the page heading without touching the #lesson=… hash. */
(function bindSkipLink() {
  const skip = typeof document.querySelector === "function" ? document.querySelector(".skip-link") : null;
  if (!skip) return;
  skip.addEventListener("click", e => {
    e.preventDefault();
    const main = document.getElementById("mainWorkspace");
    const target = (main && main.querySelector("h1")) || main;
    if (!target) return;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus();
  });
})();

/* Global Topbar, Sidebar Backdrop, Search & Profile Dialog Bindings */
document.getElementById("sidebarToggleBtn").onclick = () => {
  const layout = document.getElementById("lmsLayout");
  const isWideDrawer = STATE.view !== "lesson" || (typeof window.innerWidth === "number" && window.innerWidth <= 960);
  if (isWideDrawer) {
    layout.classList.toggle("mobile-sidebar-open");
  } else {
    STATE.sidebarCollapsed = !STATE.sidebarCollapsed;
    persistState();
    renderChromeAndSidebar();
  }
};

/* In-page jumps (lesson map pills, right-rail map, section stepper) scroll without touching location.hash, so the
   #lesson=… deep link stays shareable and Back does not trigger a re-render. */
if (typeof document.addEventListener === "function") document.addEventListener("click", e => {
  const a = e.target && e.target.closest ? e.target.closest(".vl-map-pill, .toc-list a, .stepper-pill") : null;
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
  const href = a.getAttribute("href") || "";
  if (!href.startsWith("#") || href.includes("=")) return;
  const target = document.getElementById(href.slice(1));
  if (!target) return;
  e.preventDefault();
  const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
});

document.getElementById("sidebarBackdrop").onclick = () => {
  document.getElementById("lmsLayout").classList.remove("mobile-sidebar-open");
};

document.getElementById("brandHomeLink").onclick = e => {
  e.preventDefault();
  STATE.view = "overview";
  persistState();
  URL_PUSH_NEXT = true;
  renderAll();
};

document.querySelectorAll(".topnav-link").forEach(btn => {
  btn.onclick = () => {
    STATE.view = btn.dataset.view;
    persistState();
    document.getElementById("lmsLayout").classList.remove("mobile-sidebar-open");
    URL_PUSH_NEXT = true;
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
  // visual-first lessons are searchable by goal, idea titles / headlines and jargon terms too
  const vlHit = x => {
    const vl = typeof VISUAL_LESSONS !== "undefined" && VISUAL_LESSONS ? VISUAL_LESSONS[x.les.id] : null;
    if (!vl || !q) return "";
    const bits = [
      ...(Array.isArray(vl.terms) ? vl.terms : []).filter(t => t && t.term).map(t => [`Key word: ${t.term}`, `${t.term} ${t.plain || ""}`]),
      ...(Array.isArray(vl.concepts) ? vl.concepts : []).filter(Boolean).map((c, i) => [`Idea ${i + 1}: ${c.title || ""}`, `${c.title || ""} ${c.headline || ""}`]),
      ["Goal", String(vl.goal || "")]
    ];
    const hit = bits.find(([, text]) => text.toLowerCase().includes(q));
    return hit ? hit[0] : "";
  };
  const lessonHits = FLAT_LESSONS.map(x => ({ ...x, why: "" })).filter(x => {
    if (!q || x.les.title.toLowerCase().includes(q) || x.les.lead.toLowerCase().includes(q) || x.mod.title.toLowerCase().includes(q)) return true;
    x.why = vlHit(x);
    return !!x.why;
  }).slice(0, 8);
  const glossHits = q
    ? COURSE_GLOSSARY.filter(g => g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q)).slice(0, 5)
    : [];

  box.innerHTML = [
    ...lessonHits.map(x => `
      <button type="button" class="radio-opt gs-les" data-les="${x.key}" style="margin:0;justify-content:space-between;align-items:center">
        <span><strong>Lesson ${escHtml(x.les.id)}: ${escHtml(x.les.title)}</strong><br><span style="font-size:0.78rem;color:var(--ink-muted)">Module ${x.mod.num} · ${escHtml(x.les.type)}${x.why ? ` · ${fmtInline(x.why)}` : ""}</span></span>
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

const studyTimerBtn = document.getElementById("studyTimerBtn");
if (studyTimerBtn) {
  studyTimerBtn.onclick = () => {
    STATE.timerPaused = !STATE.timerPaused;
    LAST_ACTIVITY_AT = Date.now();
    persistState();
    updateTimerPill();
    if (STATE.view === "overview") {
      const m = document.getElementById("accountabilityMount");
      if (m) { m.innerHTML = renderAccountabilityInner(); bindAccountabilityEvents(m); }
    }
    notify(STATE.timerPaused ? "Study timer paused" : "Study timer resumed");
  };
}

let TICK_COUNTER = 0;
function startActiveTimeLogger() {
  if (typeof setInterval !== "function") return;
  const markActive = () => { LAST_ACTIVITY_AT = Date.now(); };
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    ["pointerdown", "keydown", "scroll", "mousemove", "touchstart"].forEach(ev => {
      window.addEventListener(ev, markActive, { passive: true });
    });
  }
  setInterval(() => {
    if (isTimerActivelyCounting()) {
      const k = getLocalDateKey();
      STATE.dailySeconds = STATE.dailySeconds || {};
      STATE.dailySeconds[k] = Number(STATE.dailySeconds[k] || 0) + 1;
      if (STATE.view === "lesson") {
        const entry = FLAT_LESSONS.find(x => x.key === STATE.lessonKey);
        if (entry && entry.mod && entry.mod.id) {
          STATE.moduleSeconds = STATE.moduleSeconds || {};
          STATE.moduleSeconds[entry.mod.id] = Number(STATE.moduleSeconds[entry.mod.id] || 0) + 1;
        }
      }
    }
    updateTimerPill();
    TICK_COUNTER++;
    if (TICK_COUNTER % 15 === 0) persistState();
    if (TICK_COUNTER % 45 === 0 && ROOM.roomCode) syncWithCloud(true, true);
  }, 1000);
}

/* Deep links: #lesson=1.1 · #view=overview|interview|reference|kit · #theme=light|dark
   (used for sharing a lesson and by tools/shoot.mjs for automated screenshots) */
function applyDeepLink() {
  try {
    const raw = String(window.location.hash || "").replace(/^#/, "");
    if (!/(^|&)(lesson|view|theme)=/.test(raw)) return false;
    const p = new URLSearchParams(raw);
    const les = p.get("lesson");
    const view = p.get("view");
    const th = p.get("theme");
    if (les && FLAT_LESSONS.some(x => x.key === les)) {
      STATE.view = "lesson";
      STATE.lessonKey = les;
      const entry = FLAT_LESSONS.find(x => x.key === les);
      if (entry) openOnlyModule(entry.mod.id);
    } else if (["overview", "interview", "reference", "kit"].includes(view)) {
      STATE.view = view;
    }
    if (th === "light" || th === "dark") STATE.theme = th;
    return true;
  } catch (_) { return false; }
}
applyDeepLink();
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  // Back / Forward and hand-edited links: re-apply only when the hash differs from what the page last wrote
  const onNav = () => {
    if (window.location.hash === URL_LAST_HASH) return;
    if (applyDeepLink()) { persistState(); syncThemeUI(); renderAll(); }
  };
  window.addEventListener("hashchange", onNav);
  window.addEventListener("popstate", onNav);
}

renderAll();
startActiveTimeLogger();
if (ROOM.roomCode) syncWithCloud(true, true);
