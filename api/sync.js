import crypto from "node:crypto";
import { get, put } from "@vercel/blob";

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store, max-age=0"
};

function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function normalizeRoom(raw) {
  const cleaned = String(raw || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  if (cleaned.length < 4 || cleaned.length > 48) return null;
  return cleaned;
}

function roomHash(room) {
  return crypto.createHash("sha256").update(`ai-course-room:${room}`).digest("hex").slice(0, 24);
}

async function readPlayerSlot(hash, pid) {
  const pathname = `rooms/${hash}/${pid}.json`;
  try {
    const result = await get(pathname, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const text = await new Response(result.stream).text();
    return JSON.parse(text);
  } catch (err) {
    if (err && (err.status === 404 || /not found|BlobNotFound/i.test(String(err.message || "")))) {
      return null;
    }
    throw err;
  }
}

function sanitizeDailyMap(obj) {
  const out = {};
  if (!obj || typeof obj !== "object") return out;
  const keys = Object.keys(obj).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-90);
  for (const k of keys) {
    const v = Math.max(0, Math.min(86400, Math.floor(Number(obj[k]) || 0)));
    if (v > 0) out[k] = v;
  }
  return out;
}

function sanitizeModuleMap(obj) {
  const out = {};
  if (!obj || typeof obj !== "object") return out;
  for (const k of Object.keys(obj).slice(0, 20)) {
    if (!/^m\d{1,2}$/.test(k)) continue;
    const v = Math.max(0, Math.min(3600000, Math.floor(Number(obj[k]) || 0)));
    if (v > 0) out[k] = v;
  }
  return out;
}

function sanitizeSnapshot(raw, pid) {
  const s = raw && typeof raw === "object" ? raw : {};
  const defaultName = pid === "p1" ? "Analyst" : "Builder";
  const displayName = String(s.displayName || defaultName).trim().slice(0, 28) || defaultName;
  const dailyGoalMin = Math.max(5, Math.min(240, Math.floor(Number(s.dailyGoalMin) || 25)));
  return {
    player: pid,
    displayName,
    dailyGoalMin,
    dailySeconds: sanitizeDailyMap(s.dailySeconds),
    moduleSeconds: sanitizeModuleMap(s.moduleSeconds),
    completedLessonsCount: Math.max(0, Math.min(30, Math.floor(Number(s.completedLessonsCount) || 0))),
    completedModulesCount: Math.max(0, Math.min(10, Math.floor(Number(s.completedModulesCount) || 0))),
    completedLabsCount: Math.max(0, Math.min(10, Math.floor(Number(s.completedLabsCount) || 0))),
    completedInterviewsCount: Math.max(0, Math.min(20, Math.floor(Number(s.completedInterviewsCount) || 0))),
    xp: Math.max(0, Math.min(50000, Math.floor(Number(s.xp) || 0))),
    tier: String(s.tier || "Foundation").slice(0, 32),
    streakDays: Math.max(0, Math.min(3650, Math.floor(Number(s.streakDays) || 0))),
    currentLesson: String(s.currentLesson || "1.1").slice(0, 16),
    currentLessonTitle: String(s.currentLessonTitle || "").slice(0, 80),
    isStudyingNow: !!s.isStudyingNow,
    updatedAt: Date.now()
  };
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const room = normalizeRoom(url.searchParams.get("room"));
    if (!room) {
      return jsonRes({ ok: false, error: "Room code must be 4-48 letters, numbers, dashes, or underscores." }, 400);
    }
    const hash = roomHash(room);
    const [p1, p2] = await Promise.all([
      readPlayerSlot(hash, "p1"),
      readPlayerSlot(hash, "p2")
    ]);
    return jsonRes({ ok: true, players: { p1, p2 }, serverTime: Date.now() });
  } catch (err) {
    return jsonRes({ ok: false, error: "Sync storage unavailable", detail: String(err?.message || err) }, 500);
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const room = normalizeRoom(body?.room);
    const pid = body?.player === "p1" || body?.player === "p2" ? body.player : null;
    if (!room || !pid) {
      return jsonRes({ ok: false, error: "Valid room code and player slot (p1 or p2) required." }, 400);
    }

    const record = sanitizeSnapshot(body.snapshot, pid);
    const payload = JSON.stringify(record);
    if (payload.length > 65536) {
      return jsonRes({ ok: false, error: "Payload too large." }, 413);
    }

    const hash = roomHash(room);
    const pathname = `rooms/${hash}/${pid}.json`;
    await put(pathname, payload, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json"
    });

    const otherPid = pid === "p1" ? "p2" : "p1";
    const otherRecord = await readPlayerSlot(hash, otherPid);
    const players = pid === "p1"
      ? { p1: record, p2: otherRecord }
      : { p1: otherRecord, p2: record };

    return jsonRes({ ok: true, players, serverTime: Date.now() });
  } catch (err) {
    return jsonRes({ ok: false, error: "Failed to save sync snapshot", detail: String(err?.message || err) }, 500);
  }
}
