import React, { useEffect, useMemo, useRef, useState } from "react";

/* ============================================================
   RUNWAY — nutrition tracker for teen athletes who are bulking.
   Clean, light, funky direction inspired by Cronometer + Cal AI:
   white rounded cards, soft shadows, bold numerals, Cal-AI calorie
   ring, Cronometer-style "consumed / target" nutrient breakdown,
   plus a Grow tab (supplements, stretches, videos) and AI Coach.
   Single self-contained React component.
   ============================================================ */

/* ============================================================
   1. THEME
   ============================================================ */

const MODEL = "claude-sonnet-4-6";

const C = {
  bg: "#F6F6F1",
  card: "#FFFFFF",
  cardAlt: "#F0F1EA",
  ink: "#16170F",
  dim: "#6E7264",
  dimmer: "#A2A597",
  line: "#E8E9E1",
  lime: "#C3F53C",
  limeInk: "#1B2400",
  ring: "#1C1D17",
  ringTrack: "#ECEDE5",
  pro: "#FF6B5C",
  proSoft: "#FFEAE6",
  carb: "#F5A623",
  carbSoft: "#FDEFD2",
  fat: "#6C8BFF",
  fatSoft: "#E7ECFF",
  good: "#22C55E",
  goodSoft: "#DCFCE7",
  violet: "#A855F7",
  teal: "#14B8A6",
  shadow: "0 2px 16px rgba(20,22,15,.06)",
  shadowUp: "0 -3px 18px rgba(20,22,15,.06)",
};

const DISPLAY = { fontFamily: "'Gabarito Variable', system-ui, sans-serif" };

/* ============================================================
   2. NUTRIENT MODEL (19 nutrients, Cronometer-style)
   ============================================================ */

const NUTRIENTS = [
  { key: "calories", label: "Energy", unit: "kcal", dp: 0 },
  { key: "protein", label: "Protein", unit: "g", dp: 0 },
  { key: "carbs", label: "Carbs", unit: "g", dp: 0 },
  { key: "fat", label: "Fat", unit: "g", dp: 0 },
  { key: "fiber", label: "Fiber", unit: "g", dp: 0 },
  { key: "omega3", label: "Omega-3", unit: "g", dp: 1 },
  { key: "vitD", label: "Vitamin D", unit: "µg", dp: 0 },
  { key: "vitK", label: "Vitamin K", unit: "µg", dp: 0 },
  { key: "vitC", label: "Vitamin C", unit: "mg", dp: 0 },
  { key: "vitA", label: "Vitamin A", unit: "µg", dp: 0 },
  { key: "vitE", label: "Vitamin E", unit: "mg", dp: 0 },
  { key: "vitB12", label: "Vitamin B12", unit: "µg", dp: 1 },
  { key: "calcium", label: "Calcium", unit: "mg", dp: 0 },
  { key: "iron", label: "Iron", unit: "mg", dp: 0 },
  { key: "magnesium", label: "Magnesium", unit: "mg", dp: 0 },
  { key: "zinc", label: "Zinc", unit: "mg", dp: 0 },
  { key: "sodium", label: "Sodium", unit: "mg", dp: 0 },
  { key: "potassium", label: "Potassium", unit: "mg", dp: 0 },
  { key: "phosphorus", label: "Phosphorus", unit: "mg", dp: 0 },
];

const NUT_BY_KEY = Object.fromEntries(NUTRIENTS.map((n) => [n.key, n]));

const MACROS = [
  { key: "protein", label: "Protein", color: C.pro, soft: C.proSoft },
  { key: "carbs", label: "Carbs", color: C.carb, soft: C.carbSoft },
  { key: "fat", label: "Fat", color: C.fat, soft: C.fatSoft },
];

const NUT_COLOR = {
  calories: C.ink, protein: C.pro, carbs: C.carb, fat: C.fat, fiber: C.good, omega3: C.fat,
  vitD: C.violet, vitK: C.violet, vitC: C.violet, vitA: C.violet, vitE: C.violet, vitB12: C.violet,
  calcium: C.teal, iron: C.teal, magnesium: C.teal, zinc: C.teal, sodium: C.teal, potassium: C.teal, phosphorus: C.teal,
};

/* Cronometer-style display groups */
const NUT_GROUPS = [
  { title: "Energy & macros", keys: ["calories", "protein", "carbs", "fat", "fiber", "omega3"] },
  { title: "Vitamins", keys: ["vitD", "vitK", "vitC", "vitA", "vitE", "vitB12"] },
  { title: "Minerals", keys: ["calcium", "iron", "magnesium", "zinc", "sodium", "potassium", "phosphorus"] },
];

const SUPPLEMENTS = [
  { key: "d3", label: "Vitamin D3", sub: "25 µg", emoji: "☀️", add: { vitD: 25 } },
  { key: "fishoil", label: "Fish oil", sub: "0.6 g omega-3", emoji: "🐟", add: { omega3: 0.6 } },
  { key: "k2", label: "Vitamin K2", sub: "100 µg", emoji: "🦴", add: { vitK: 100 } },
];

const UNITS = ["g", "ml", "scoop", "item"];

/* ============================================================
   3. HELPERS
   ============================================================ */

const uid = (p) => p + "_" + Math.random().toString(36).slice(2, 9);

const localDateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const fmt = (n) => (Number.isFinite(n) ? Math.round(n).toLocaleString("en-US") : "0");

const toNum = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

function fmtNut(key, v) {
  const dp = NUT_BY_KEY[key]?.dp ?? 0;
  if (!Number.isFinite(v)) v = 0;
  return dp ? v.toFixed(dp) : Math.round(v).toLocaleString("en-US");
}

function mealLabel(hour) {
  if (hour < 11) return "Breakfast";
  if (hour < 16) return "Lunch";
  if (hour < 21) return "Dinner";
  return "Snack";
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function prettyDate(key) {
  const d = new Date(key + "T12:00:00");
  const today = localDateKey();
  if (key === today) return "Today";
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (key === localDateKey(y)) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/* nutrient-vector helpers */
const emptyN = () => Object.fromEntries(NUTRIENTS.map((n) => [n.key, 0]));
function addInto(target, src, f = 1) {
  NUTRIENTS.forEach((n) => (target[n.key] = (target[n.key] || 0) + toNum(src?.[n.key]) * f));
  return target;
}
const scaleN = (n, f) => {
  const o = {};
  NUTRIENTS.forEach((x) => (o[x.key] = toNum(n?.[x.key]) * f));
  return o;
};
function coerceN(obj) {
  const o = emptyN();
  if (obj && typeof obj === "object") NUTRIENTS.forEach((n) => (o[n.key] = toNum(obj[n.key])));
  return o;
}

/* ============================================================
   4. NUTRITION MATH (Mifflin–St Jeor → TDEE → surplus)
   ============================================================ */

const ACTIVITY = { moderate: 1.55, hard: 1.725, athlete: 1.9 };
const ACTIVITY_LABEL = { moderate: "Moderate", hard: "Hard", athlete: "Athlete" };

function bmr(p) {
  const base = 10 * toNum(p.weightKg) + 6.25 * toNum(p.heightCm) - 5 * toNum(p.age);
  return p.sex === "female" ? base - 161 : base + 5;
}

const MICRO_RDA = {
  male: { fiber: 38, omega3: 1.6, vitD: 15, vitK: 120, vitC: 90, vitA: 900, vitE: 15, vitB12: 2.4, calcium: 1300, iron: 11, magnesium: 410, zinc: 11, sodium: 1500, potassium: 3400, phosphorus: 1250 },
  female: { fiber: 26, omega3: 1.1, vitD: 15, vitK: 90, vitC: 75, vitA: 700, vitE: 15, vitB12: 2.4, calcium: 1300, iron: 15, magnesium: 360, zinc: 9, sodium: 1500, potassium: 2300, phosphorus: 1250 },
};

function planStats(p) {
  const b = bmr(p);
  const tdee = b * (ACTIVITY[p.load] || 1.55);
  const surplus = p.style === "dirty" ? 500 : 300;
  return { bmr: b, tdee, surplus };
}

function computeTargets(p) {
  const { tdee, surplus } = planStats(p);
  const kcal = Math.round((tdee + surplus) / 10) * 10;
  const protein = Math.round(2.0 * toNum(p.weightKg));
  const fat = Math.round((0.27 * kcal) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const micro = MICRO_RDA[p.sex === "female" ? "female" : "male"];
  return { calories: kcal, protein, carbs, fat, ...micro };
}

/* ---- Genetic height potential ----
   Blends maturation timing (bone/skeletal age), the % of adult
   height typically attained by that skeletal age, mid-parental
   height, and body proportions. The current (latest logged) height
   anchors the floor, so as the athlete actually grows the predicted
   potential climbs with them. */

const ADULT_FRAC = {
  male: { 10: 0.78, 11: 0.81, 12: 0.84, 13: 0.875, 14: 0.915, 15: 0.955, 16: 0.98, 17: 0.99, 18: 0.995, 19: 1, 20: 1 },
  female: { 10: 0.865, 11: 0.9, 12: 0.93, 13: 0.955, 14: 0.975, 15: 0.99, 16: 0.995, 17: 0.998, 18: 1, 19: 1, 20: 1 },
};

function adultFrac(sex, ageF) {
  const tbl = ADULT_FRAC[sex === "female" ? "female" : "male"];
  const a = Math.max(10, Math.min(20, ageF));
  const lo = Math.floor(a), hi = Math.ceil(a);
  const vlo = tbl[lo] ?? 1, vhi = tbl[hi] ?? 1;
  return vlo + (vhi - vlo) * (a - lo);
}

/* Estimate biological maturity as an offset (years) from chronological age,
   from concrete puberty signals — NOT a bone-age X-ray. Negative = body is
   "younger" than its age → more growth still ahead. This mirrors how
   Khamis–Roche uses weight/maturity as a proxy instead of skeletal imaging. */
function maturityOffset(p) {
  let off = 0, n = 0;
  const add = (v) => { off += v; n++; };
  // growth spurt — the strongest single signal
  if (p.spurt === "notyet") add(-2);
  else if (p.spurt === "inprogress") add(-0.6);
  else if (p.spurt === "done") add(1.8);
  if (p.sex === "female") {
    if (p.menarche === "no") add(-1.6);
    else if (p.menarche === "yes") add({ lt1: 0.6, "1to2": 1.6, gt2: 2.6 }[p.menarcheAgo] ?? 1.4);
  } else {
    if (p.voice === "none") add(-1.2);
    else if (p.voice === "cracking") add(-0.2);
    else if (p.voice === "deep") add(1.1);
    if (p.facialHair === "none") add(-0.5);
    else if (p.facialHair === "light") add(0.2);
    else if (p.facialHair === "full") add(1);
  }
  if (p.growthPace === "fast") add(-1.1);
  else if (p.growthPace === "slow") add(1.1);
  if (!n) return 0;
  return Math.max(-3.5, Math.min(3.5, off));
}

function maturationLabel(p) {
  const d = maturityOffset(p);
  if (d <= -1) return { label: "Late bloomer", tone: C.fat };
  if (d >= 1) return { label: "Early bloomer", tone: C.carb };
  return { label: "On time", tone: C.teal };
}

/* Predict the GENETIC CEILING — the realistic maximum adult height with great
   sleep, nutrition and training — blending the Khamis–Roche-style inputs:
   current height + maturity (from weight-free puberty signals) projected to
   adult, mid-parental height, and body proportions (leg length, foot size). */
function predictHeight(p, currentHeight) {
  const sex = p.sex === "female" ? "female" : "male";
  const age = toNum(p.age);
  const cur = currentHeight || toNum(p.heightCm);
  if (!cur) return null;

  const effAge = age + maturityOffset(p);
  const frac = adultFrac(sex, effAge);
  const trajectory = cur / frac; // current height projected to adult

  // mid-parental height (Tanner)
  const f = toNum(p.fatherCm), m = toNum(p.motherCm);
  const mph = f > 0 && m > 0 ? (f + m) / 2 + (sex === "female" ? -6.5 : 6.5) : null;

  let mid = mph != null ? 0.5 * mph + 0.5 * trajectory : trajectory;

  // proportions: leg length (inseam, or standing − sitting). Longer legs for
  // your height suggest more long-bone growth still to come.
  const inseam = toNum(p.inseamCm);
  const sit = toNum(p.sittingHeightCm);
  const legLen = inseam > 0 ? inseam : sit > 0 && cur > sit ? cur - sit : 0;
  if (legLen > 0 && cur > 0) {
    const legRatio = legLen / cur; // inseam ~0.47, (h−sit) ~0.48 typical
    mid += Math.max(-2.5, Math.min(2.5, (legRatio - 0.47) * 40));
  }
  // foot size: feet finish growing first, so big feet for your height young
  // hint at more height to come.
  const foot = toNum(p.footCm);
  if (foot > 0 && cur > 0) {
    mid += Math.max(-1.5, Math.min(1.5, (foot / cur - 0.152) * 60));
  }

  // genetic ceiling = best-case with everything dialed in
  const ceiling = Math.max(cur, Math.round(mid + 1.5));
  return {
    mid: ceiling, // headline number (the ceiling)
    remaining: Math.max(0, ceiling - cur),
    mph: mph != null ? Math.round(mph) : null,
    pctAttained: Math.round((cur / ceiling) * 100),
    maturity: maturityOffset(p),
  };
}

function heightVelocity(heights) {
  if (!heights || heights.length < 2) return null;
  const s = [...heights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const a = s[0], b = s[s.length - 1];
  const days = (new Date(b.date + "T12:00:00") - new Date(a.date + "T12:00:00")) / 86400000;
  if (days < 14) return null; // need a couple of weeks to mean anything
  return ((b.cm - a.cm) / days) * 365.25;
}

/* ============================================================
   5. DAY MATH
   ============================================================ */

function dayTotals(day) {
  const t = emptyN();
  (day?.entries || []).forEach((e) => addInto(t, e.n));
  SUPPLEMENTS.forEach((s) => {
    if (day?.supplements?.[s.key]) Object.entries(s.add).forEach(([k, v]) => (t[k] += v));
  });
  return t;
}

/* ============================================================
   6. STORAGE (localStorage + in-memory fallback)
   ============================================================ */

const storage = (() => {
  const mem = {};
  let ok = true;
  try {
    localStorage.setItem("__rw_test", "1");
    localStorage.removeItem("__rw_test");
  } catch {
    ok = false;
  }
  return {
    persistent: ok,
    get(k) {
      try {
        return ok ? localStorage.getItem(k) : mem[k] ?? null;
      } catch {
        return mem[k] ?? null;
      }
    },
    set(k, v) {
      mem[k] = v;
      if (ok) {
        try {
          localStorage.setItem(k, v);
        } catch {
          /* quota / revoked */
        }
      }
    },
  };
})();

const STORE_KEY = "runway.v1";

const DEFAULT_STORE = {
  apiKey: "",
  setup: false,
  profile: {
    name: "", age: 16, sex: "male",
    heightCm: 175, weightKg: 65,
    targetWeightKg: 75,
    // height-quiz inputs
    fatherCm: 0, motherCm: 0, footCm: 0, wingspanCm: 0, inseamCm: 0, sittingHeightCm: 0,
    spurt: "", voice: "", facialHair: "", menarche: "", menarcheAgo: "", peerHeight: "", growthPace: "normal", sleepHrs: 0,
    load: "hard", style: "lean", createdAt: null,
  },
  targets: computeTargets({ age: 16, sex: "male", heightCm: 175, weightKg: 65, load: "hard", style: "lean" }),
  heightDone: false,
  foods: [],
  logs: {},
  weights: [],
  heights: [],
  chat: [],
};

function loadStore() {
  try {
    const raw = storage.get(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return {
        ...DEFAULT_STORE, ...s,
        profile: { ...DEFAULT_STORE.profile, ...s.profile },
        targets: { ...DEFAULT_STORE.targets, ...s.targets },
        heightDone: !!s.heightDone,
        foods: Array.isArray(s.foods) ? s.foods : [],
        logs: s.logs || {},
        weights: Array.isArray(s.weights) ? s.weights : [],
        heights: Array.isArray(s.heights) ? s.heights : [],
        chat: Array.isArray(s.chat) ? s.chat : [],
      };
    }
  } catch {
    /* corrupt — fresh */
  }
  return JSON.parse(JSON.stringify(DEFAULT_STORE));
}

const saveStore = (s) => storage.set(STORE_KEY, JSON.stringify(s));

/* ============================================================
   7. CLAUDE API LAYER
   ============================================================ */

async function callClaude(apiKey, body) {
  let res;
  try {
    res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("No connection — check your network and try again.");
  }
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      msg = (await res.json())?.error?.message || msg;
    } catch {
      /* non-JSON */
    }
    throw new Error(
      res.status === 401
        ? "That API key doesn't look right — check it in Plan → API key."
        : res.status === 429
        ? "Hitting the rate limit — wait a few seconds and retry."
        : res.status === 529
        ? "Claude is busy right now — try again in a moment."
        : msg
    );
  }
  const data = await res.json();
  return (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
}

async function compressImage(file, maxDim = 1024) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, err) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => err(new Error("Couldn't read that image — try a JPEG or PNG."));
      i.src = url;
    });
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    let dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    if (dataUrl.length > 4_000_000) dataUrl = canvas.toDataURL("image/jpeg", 0.55);
    return dataUrl;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const SCAN_SYSTEM =
  "You are RUNWAY's food vision estimator for a teen athlete who is bulking to add muscle. " +
  "Estimate the nutrition of the whole visible food portion in the photo. " +
  "Respond with ONLY a JSON object — no markdown fences, no prose. Schema: " +
  '{"name":string,"serving":string,"match":number,"ingredients":[{"name":string,"kcal":number}],' +
  '"nutrients":{"calories":number,"protein":number,"carbs":number,"fat":number,"fiber":number,"omega3":number,' +
  '"vitD":number,"vitK":number,"vitC":number,"vitA":number,"vitE":number,"vitB12":number,"calcium":number,' +
  '"iron":number,"magnesium":number,"zinc":number,"sodium":number,"potassium":number,"phosphorus":number}}. ' +
  "Units: calories kcal; protein/carbs/fat/fiber/omega3 grams; vitD/vitK/vitA/vitB12 micrograms; " +
  "vitC/vitE/calcium/iron/magnesium/zinc/sodium/potassium/phosphorus milligrams. " +
  "match is your 0-100 confidence. ingredients lists 3-6 main components with calorie estimates. " +
  "Give best estimates even when unsure; use 0 only when a nutrient is genuinely absent.";

function parseScan(text) {
  let t = String(text || "").replace(/```(?:json)?/gi, "").trim();
  const a = t.indexOf("{");
  const z = t.lastIndexOf("}");
  if (a === -1 || z === -1 || z <= a) return null;
  let obj;
  try {
    obj = JSON.parse(t.slice(a, z + 1));
  } catch {
    return null;
  }
  const ingredients = Array.isArray(obj.ingredients)
    ? obj.ingredients.filter((x) => x && typeof x.name === "string").slice(0, 8).map((x) => ({ name: x.name.trim(), kcal: toNum(x.kcal) }))
    : [];
  return {
    name: typeof obj.name === "string" && obj.name.trim() ? obj.name.trim() : "Scanned meal",
    serving: typeof obj.serving === "string" && obj.serving.trim() ? obj.serving.trim() : "1 serving",
    match: Math.max(0, Math.min(100, Math.round(toNum(obj.match, 0)))) || null,
    ingredients,
    n: coerceN(obj.nutrients || obj),
  };
}

async function scanFood(apiKey, dataUrl) {
  const base64 = dataUrl.split(",")[1];
  const text = await callClaude(apiKey, {
    model: MODEL,
    max_tokens: 1200,
    system: SCAN_SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: base64 } },
          { type: "text", text: "Identify this food and estimate its full nutrition. JSON only." },
        ],
      },
    ],
  });
  return parseScan(text);
}

/* ----- Coach ----- */

function coachContext(store) {
  const p = store.profile;
  const t = store.targets;
  const lines = [];
  const curH = store.heights?.length ? [...store.heights].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-1)[0].cm : p.heightCm;
  const pot = predictHeight(p, curH);
  const vel = heightVelocity(store.heights);
  lines.push(
    `Athlete: ${p.name || "the athlete"}, age ${p.age}, ${p.sex}, ${maturationLabel(p).label}. ` +
      `Now ${curH}cm / ${p.weightKg}kg, target weight ${p.targetWeightKg}kg. ` +
      `Training: ${ACTIVITY_LABEL[p.load] || p.load}. Bulk style: ${p.style}.` +
      `${toNum(p.sleepHrs) > 0 ? ` Sleeps ~${p.sleepHrs}h.` : ""}`
  );
  if (pot)
    lines.push(
      `Genetic height ceiling: ~${pot.mid}cm (max with great sleep/nutrition/training), ~${pot.remaining}cm to go, ${pot.pctAttained}% there` +
        `${pot.mph ? `, mid-parental height ${pot.mph}cm` : ""}${vel ? `, currently growing ~${vel.toFixed(1)}cm/yr` : ""}.`
    );
  lines.push(`Daily targets — ${t.calories} kcal, protein ${t.protein}g, carbs ${t.carbs}g, fat ${t.fat}g, fiber ${t.fiber}g, omega-3 ${t.omega3}g.`);
  const today = new Date();
  const recent = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const k = localDateKey(d);
    const day = store.logs[k];
    if (!day || !(day.entries || []).length) continue;
    const tot = dayTotals(day);
    const supps = SUPPLEMENTS.filter((s) => day.supplements?.[s.key]).map((s) => s.label);
    recent.push(`${k}: ${fmt(tot.calories)} kcal, P${fmt(tot.protein)} C${fmt(tot.carbs)} F${fmt(tot.fat)}, ${(day.entries || []).length} items${supps.length ? `, supps: ${supps.join("/")}` : ""}`);
  }
  lines.push(recent.length ? `Recent logged days:\n${recent.join("\n")}` : "No meals logged in the last 7 days yet.");
  if (store.weights.length) {
    const w = [...store.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
    lines.push(`Weight log: ${w.map((x) => `${x.date} ${x.kg}kg`).join(", ")}.`);
  }
  return lines.join("\n");
}

const COACH_SYSTEM =
  "You are RUNWAY Coach — a supportive sports-nutrition coach for a teenage athlete bulking to build muscle and support healthy growth. " +
  "Be warm, practical and concise (usually 2-5 short sentences or a tight bullet list). " +
  "Your north star: help them EAT ENOUGH to fuel growth and training. " +
  "Never promote restriction, cutting, skipping meals, or megadosing supplements. " +
  "Frame targets as athletic guidelines, not medical prescriptions. " +
  "For anything medical, gently suggest checking with a doctor or sports dietitian. " +
  "You can also talk about their height growth: read the genetic height potential and growth pace below, encourage habits that support reaching it (sleep, protein, calcium/D3, hanging/mobility), and be honest that genetics set the ceiling — never promise height. " +
  "Use the athlete's profile, targets and recent logs (below) to give specific, actionable guidance. Speak directly to them.";

async function coachReply(store, history) {
  const text = await callClaude(store.apiKey, {
    model: MODEL,
    max_tokens: 700,
    system: `${COACH_SYSTEM}\n\n--- ATHLETE CONTEXT (live) ---\n${coachContext(store)}`,
    messages: history.map((m) => ({ role: m.role, content: m.content })),
  });
  return text.trim() || "I'm here — tell me a bit more about what you're working on.";
}

/* ============================================================
   8. UI PRIMITIVES
   ============================================================ */

function Btn({ children, variant = "lime", style, ...props }) {
  const variants = {
    lime: { background: C.lime, color: C.limeInk, fontWeight: 800, ...DISPLAY },
    dark: { background: C.ink, color: "#FFFFFF", fontWeight: 800, ...DISPLAY },
    ghost: { background: C.card, color: C.ink, border: `1.5px solid ${C.line}`, fontWeight: 700 },
    danger: { background: "transparent", color: C.pro, border: `1.5px solid ${C.pro}`, fontWeight: 700 },
  };
  return (
    <button
      className="tap"
      style={{ minHeight: 50, padding: "13px 18px", borderRadius: 16, fontSize: 15, transition: "transform .15s, opacity .15s", opacity: props.disabled ? 0.45 : 1, ...variants[variant], ...style }}
      {...props}
    >
      {children}
    </button>
  );
}

const inputStyle = {
  width: "100%",
  minHeight: 50,
  padding: "12px 15px",
  borderRadius: 14,
  border: `1.5px solid ${C.line}`,
  background: C.card,
  color: C.ink,
  fontSize: 16,
};

function Field({ label, children, hint }) {
  return (
    <label style={{ display: "block", marginBottom: 14 }}>
      <div style={{ fontSize: 13, color: C.dim, marginBottom: 6, fontWeight: 600 }}>
        {label}
        {hint && <span style={{ color: C.dimmer }}> · {hint}</span>}
      </div>
      {children}
    </label>
  );
}

function NumInput({ value, onChange, color = C.ink, ...rest }) {
  return <input style={{ ...inputStyle, ...DISPLAY, fontWeight: 700, color }} type="number" inputMode="decimal" value={value} onChange={onChange} {...rest} />;
}

function Card({ children, style, accent }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${accent || C.line}`, borderRadius: 22, padding: 18, boxShadow: C.shadow, ...style }}>
      {children}
    </div>
  );
}

function RadioCards({ value, onChange, options, columns }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns || options.length}, 1fr)`, gap: 10 }}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value} className="tap" onClick={() => onChange(o.value)} aria-pressed={active}
            style={{ padding: "14px 10px", borderRadius: 16, textAlign: "center", border: `1.5px solid ${active ? C.ink : C.line}`, background: active ? C.ink : C.card, minHeight: 56 }}
          >
            <div className="display" style={{ fontWeight: 800, fontSize: 14, color: active ? "#FFF" : C.ink }}>{o.label}</div>
            {o.sub && <div style={{ fontSize: 11, color: active ? "rgba(255,255,255,.7)" : C.dim, marginTop: 3 }}>{o.sub}</div>}
          </button>
        );
      })}
    </div>
  );
}

function Spinner({ color = C.ink, size = 28 }) {
  return <div className="spin" aria-label="Loading" style={{ width: size, height: size, border: `3px solid ${C.ringTrack}`, borderTopColor: color, borderRadius: "50%", margin: "0 auto" }} />;
}

function Sheet({ children, onClose, title }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(20,22,15,.4)", zIndex: 70, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 430, background: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: "14px 20px calc(22px + env(safe-area-inset-bottom))", maxHeight: "90dvh", overflowY: "auto" }}>
        <div style={{ width: 40, height: 4, borderRadius: 3, background: C.line, margin: "0 auto 14px" }} />
        {title && <div className="display" style={{ fontWeight: 900, fontSize: 21, marginBottom: 14 }}>{title}</div>}
        {children}
      </div>
    </div>
  );
}

function Ring({ frac, size = 60, sw = 8, color = C.ink, track = C.ringTrack, children }) {
  const r = 52;
  const circ = 2 * Math.PI * r;
  const dash = Math.max(0, Math.min(frac, 1)) * circ;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 120 120" style={{ display: "block" }}>
        <circle cx="60" cy="60" r={r} fill="none" stroke={track} strokeWidth={sw} />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${dash} ${circ}`} transform="rotate(-90 60 60)" style={{ transition: "stroke-dasharray .6s cubic-bezier(.2,.8,.2,1)" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>{children}</div>
    </div>
  );
}

function SectionTitle({ children, right, style }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "24px 4px 12px", ...style }}>
      <div className="display" style={{ fontWeight: 800, fontSize: 18 }}>{children}</div>
      {right}
    </div>
  );
}

/* ============================================================
   9. CALORIE HERO + MACROS (Cal AI style)
   ============================================================ */

function CalorieHero({ eaten, goal }) {
  const left = goal - eaten;
  const over = left < 0;
  const frac = goal > 0 ? eaten / goal : 0;
  return (
    <Card style={{ padding: "26px 22px 24px", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <Ring frac={frac} size={208} sw={10} color={over ? C.pro : C.ring}>
        <div className="display" style={{ fontWeight: 900, fontSize: 50, lineHeight: 1, letterSpacing: "-.02em", color: over ? C.pro : C.ink }}>
          {fmt(Math.abs(left))}
        </div>
        <div style={{ color: C.dim, fontSize: 13.5, fontWeight: 600, marginTop: 4 }}>{over ? "calories over" : "calories left"}</div>
      </Ring>
      <div style={{ display: "flex", gap: 18, marginTop: 18 }}>
        <MiniStat label="Goal" value={fmt(goal)} />
        <div style={{ width: 1, background: C.line }} />
        <MiniStat label="Eaten" value={fmt(eaten)} />
        <div style={{ width: 1, background: C.line }} />
        <MiniStat label="Left" value={fmt(Math.max(0, left))} accent={over ? C.pro : C.ink} />
      </div>
    </Card>
  );
}

function MiniStat({ label, value, accent = C.ink }) {
  return (
    <div style={{ textAlign: "center", minWidth: 56 }}>
      <div className="display" style={{ fontWeight: 800, fontSize: 18, color: accent }}>{value}</div>
      <div style={{ fontSize: 11.5, color: C.dim, fontWeight: 600, marginTop: 2 }}>{label}</div>
    </div>
  );
}

function MacroRings({ totals, targets }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
      {MACROS.map((m) => {
        const v = totals[m.key];
        const g = targets[m.key] || 1;
        const left = Math.max(0, g - v);
        return (
          <Card key={m.key} style={{ padding: 14, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <Ring frac={v / g} size={64} sw={9} color={m.color} track={m.soft}>
              <div className="display" style={{ fontWeight: 800, fontSize: 15 }}>{fmt(left)}</div>
            </Ring>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: m.color, marginTop: 9 }}>{m.label}</div>
            <div className="display" style={{ fontSize: 12, color: C.dim, fontWeight: 600, marginTop: 1 }}>
              {fmt(v)} / {fmt(g)}g
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* ============================================================
   10. NUTRIENT BREAKDOWN (Cronometer style: consumed / target)
   ============================================================ */

function NutrientBreakdown({ totals, targets, skip = [] }) {
  return (
    <Card style={{ padding: "8px 16px 14px" }}>
      {NUT_GROUPS.map((grp, gi) => (
        <div key={grp.title}>
          <div className="display" style={{ fontWeight: 800, fontSize: 13, color: C.dim, letterSpacing: ".04em", textTransform: "uppercase", margin: gi ? "18px 0 6px" : "12px 0 6px" }}>
            {grp.title}
          </div>
          {grp.keys.filter((k) => !skip.includes(k)).map((key, i) => {
            const meta = NUT_BY_KEY[key];
            const v = totals[key];
            const g = targets[key] || 0;
            const pct = g > 0 ? Math.round((v / g) * 100) : 0;
            const col = pct >= 100 ? C.good : NUT_COLOR[key];
            return (
              <div key={key} style={{ padding: "9px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                  <span style={{ fontSize: 14, fontWeight: key === "calories" ? 800 : 600, color: C.ink }}>{meta.label}</span>
                  <span className="display" style={{ fontSize: 13.5, fontWeight: 700 }}>
                    <span style={{ color: C.ink }}>{fmtNut(key, v)}</span>
                    <span style={{ color: C.dimmer }}> / {fmtNut(key, g)} {meta.unit}</span>
                    <span style={{ color: col, marginLeft: 8, fontSize: 12 }}>{pct}%</span>
                  </span>
                </div>
                <div style={{ height: 6, borderRadius: 4, background: C.ringTrack, overflow: "hidden" }}>
                  <div style={{ width: `${Math.min(pct, 100)}%`, height: "100%", background: col, borderRadius: 4, transition: "width .5s cubic-bezier(.2,.8,.2,1)" }} />
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </Card>
  );
}

function SupplementStack({ day, onToggle }) {
  return (
    <div style={{ display: "flex", gap: 10 }}>
      {SUPPLEMENTS.map((s) => {
        const on = !!day?.supplements?.[s.key];
        return (
          <button
            key={s.key} className="tap" onClick={() => onToggle(s.key)} aria-pressed={on}
            style={{ flex: 1, background: on ? C.ink : C.card, border: `1.5px solid ${on ? C.ink : C.line}`, borderRadius: 18, padding: "14px 8px", textAlign: "center", boxShadow: on ? "none" : C.shadow }}
          >
            <div style={{ fontSize: 22 }}>{s.emoji}</div>
            <div style={{ fontWeight: 700, fontSize: 12.5, marginTop: 6, color: on ? "#FFF" : C.ink }}>{s.label}</div>
            <div style={{ fontSize: 10.5, color: on ? C.lime : C.dim, marginTop: 2, fontWeight: 600 }}>{on ? "✓ taken" : s.sub}</div>
          </button>
        );
      })}
    </div>
  );
}

/* compact macro + expandable micro editor */
function NutrientEditor({ n, onChange, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const set = (k) => (e) => onChange({ ...n, [k]: toNum(e.target.value) });
  const micros = NUTRIENTS.filter((m) => !["calories", "protein", "carbs", "fat"].includes(m.key));
  return (
    <div>
      <Field label="Calories" hint="kcal">
        <NumInput value={n.calories} onChange={set("calories")} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        {MACROS.map((m) => (
          <Field key={m.key} label={m.label} hint="g">
            <NumInput value={n[m.key]} onChange={set(m.key)} color={m.color} />
          </Field>
        ))}
      </div>
      <button className="tap" onClick={() => setOpen((o) => !o)} style={{ width: "100%", padding: 12, borderRadius: 14, background: C.cardAlt, color: C.dim, fontWeight: 700, fontSize: 13.5, marginBottom: open ? 14 : 4 }}>
        {open ? "Hide micronutrients" : "Add micronutrients (optional)"}
      </button>
      {open && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {micros.map((m) => (
            <Field key={m.key} label={m.label} hint={m.unit}>
              <NumInput value={n[m.key]} onChange={set(m.key)} />
            </Field>
          ))}
        </div>
      )}
    </div>
  );
}

function PhotoStripe({ photo, height = 230, children }) {
  return (
    <div style={{ position: "relative", height, background: photo ? `center/cover no-repeat url(${photo})` : C.cardAlt, display: "flex", alignItems: "flex-end" }}>
      {!photo && <div style={{ position: "absolute", left: 0, right: 0, top: "44%", textAlign: "center", color: C.dimmer, fontFamily: "ui-monospace, monospace", fontSize: 11 }}>[ food photo ]</div>}
      {children}
    </div>
  );
}

/* ============================================================
   11. ONBOARDING
   ============================================================ */

function QuizShell({ title, sub, step, steps, canNext, onBack, onNext, nextLabel, children, onClose }) {
  return (
    <div style={{ maxWidth: 430, margin: "0 auto", minHeight: "100dvh", padding: "40px 22px 28px", display: "flex", flexDirection: "column", background: C.bg }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div className="display" style={{ fontWeight: 900, fontSize: 26, letterSpacing: ".06em" }}>RUNWAY</div>
        {onClose && <button className="tap" onClick={onClose} aria-label="Close" style={{ width: 36, height: 36, borderRadius: "50%", background: C.card, border: `1px solid ${C.line}`, color: C.dim, fontSize: 16 }}>✕</button>}
      </div>
      {sub && <div style={{ color: C.dim, fontSize: 14, marginTop: 6 }}>{sub}</div>}
      <div style={{ display: "flex", gap: 5, margin: "18px 0 20px" }}>
        {steps.map((_, i) => <div key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: i <= step ? C.ink : C.line, transition: "background .3s" }} />)}
      </div>
      <div className="display" style={{ fontWeight: 800, fontSize: 21, marginBottom: 16 }}>{title}</div>
      <div style={{ flex: 1 }}>{children}</div>
      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        {step > 0 && <Btn variant="ghost" style={{ flex: 1 }} onClick={onBack}>Back</Btn>}
        <Btn variant="dark" style={{ flex: 2 }} disabled={!canNext} onClick={onNext}>{nextLabel}</Btn>
      </div>
    </div>
  );
}

/* ----- Onboarding: nutrition basics + weight-gain plan ----- */
function Onboarding({ onDone }) {
  const [step, setStep] = useState(0);
  const [p, setP] = useState({ name: "", age: "16", sex: "male", heightCm: "175", weightKg: "65", targetWeightKg: "75", load: "hard", style: "lean" });
  const upd = (k, v) => setP((s) => ({ ...s, [k]: v }));
  const set = (k) => (e) => upd(k, e.target.value);
  const numeric = { age: toNum(p.age), sex: p.sex, heightCm: toNum(p.heightCm), weightKg: toNum(p.weightKg), targetWeightKg: toNum(p.targetWeightKg), load: p.load, style: p.style };
  const preview = useMemo(() => computeTargets(numeric), [p]);
  const deltaKg = numeric.targetWeightKg - numeric.weightKg;
  const weeksMin = deltaKg > 0 ? Math.ceil(deltaKg / 0.5) : 0;
  const weeksMax = deltaKg > 0 ? Math.ceil(deltaKg / 0.25) : 0;

  const steps = ["About you", "Your body", "Your goal", "Your plan"];
  const last = steps.length - 1;
  const canNext = [numeric.age >= 10 && numeric.age <= 100, numeric.heightCm >= 120 && numeric.weightKg >= 30, true, true][step];

  const finish = () => onDone({ name: p.name.trim(), age: numeric.age, sex: p.sex, heightCm: numeric.heightCm, weightKg: numeric.weightKg, targetWeightKg: numeric.targetWeightKg, load: p.load, style: p.style });

  return (
    <QuizShell
      title={steps[step]} sub="First, a quick weight-gain plan. Next we'll predict your height." step={step} steps={steps}
      canNext={canNext} onBack={() => setStep((s) => s - 1)} onNext={() => (step < last ? setStep((s) => s + 1) : finish())} nextLabel={step < last ? "Continue" : "Next: height quiz"}
    >
      {step === 0 && (
        <>
          <Field label="Your name" hint="optional"><input style={inputStyle} value={p.name} onChange={set("name")} placeholder="Sam" autoComplete="off" /></Field>
          <Field label="Age" hint="years"><NumInput value={p.age} onChange={set("age")} /></Field>
          <Field label="Sex" hint="for nutrient & height targets">
            <RadioCards value={p.sex} onChange={(v) => upd("sex", v)} options={[{ value: "male", label: "Male" }, { value: "female", label: "Female" }]} />
          </Field>
        </>
      )}
      {step === 1 && (
        <>
          <Field label="Current height" hint="cm"><NumInput value={p.heightCm} onChange={set("heightCm")} /></Field>
          <Field label="Current weight" hint="kg"><NumInput value={p.weightKg} onChange={set("weightKg")} /></Field>
          <div style={{ fontSize: 12.5, color: C.dimmer, lineHeight: 1.5 }}>These set your baseline energy needs (Mifflin–St Jeor).</div>
        </>
      )}
      {step === 2 && (
        <>
          <Field label="Target weight" hint="kg — your bulk goal"><NumInput value={p.targetWeightKg} onChange={set("targetWeightKg")} /></Field>
          <Field label="Training load">
            <RadioCards value={p.load} onChange={(v) => upd("load", v)} columns={3}
              options={[{ value: "moderate", label: "Moderate", sub: "3–4×/wk" }, { value: "hard", label: "Hard", sub: "5–6×/wk" }, { value: "athlete", label: "Athlete", sub: "2×/day" }]} />
          </Field>
          <Field label="Bulk style">
            <RadioCards value={p.style} onChange={(v) => upd("style", v)} options={[{ value: "lean", label: "Lean", sub: "+300 kcal" }, { value: "dirty", label: "Dirty", sub: "+500 kcal" }]} />
          </Field>
        </>
      )}
      {step === 3 && (
        <>
          <Card accent={C.ink} style={{ background: C.ink, marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,.6)", fontWeight: 700, letterSpacing: ".04em" }}>WEIGHT-GAIN PLAN</div>
            <div className="display" style={{ fontWeight: 900, fontSize: 40, color: C.lime, marginTop: 4, lineHeight: 1 }}>
              {fmt(preview.calories)} <span style={{ fontSize: 16, color: "rgba(255,255,255,.6)" }}>kcal / day</span>
            </div>
            <div style={{ display: "flex", gap: 18, marginTop: 12 }}>
              {MACROS.map((m) => (
                <div key={m.key}>
                  <div style={{ fontSize: 11, color: m.color, fontWeight: 700 }}>{m.label}</div>
                  <div className="display" style={{ fontWeight: 800, fontSize: 18, color: "#FFF" }}>{fmt(preview[m.key])}g</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,.7)", marginTop: 12, lineHeight: 1.5 }}>
              {deltaKg > 0 ? `~${weeksMin}–${weeksMax} weeks to ${numeric.targetWeightKg} kg at a healthy 0.25–0.5 kg/week.` : "You're already at your target weight — update it anytime to keep climbing."}
            </div>
          </Card>
          <div style={{ fontSize: 12.5, color: C.dim, lineHeight: 1.5 }}>Next: a short quiz to estimate your <b style={{ color: C.ink }}>genetic height ceiling</b> — your max potential height.</div>
        </>
      )}
    </QuizShell>
  );
}

/* ----- Dedicated full-screen HEIGHT QUIZ → genetic ceiling ----- */
function HeightQuiz({ profile, onComplete, onClose, firstRun }) {
  const [step, setStep] = useState(0);
  const init = (k, d = "") => (profile[k] ? String(profile[k]) : d);
  const [p, setP] = useState({
    heightCm: init("heightCm"), weightKg: init("weightKg"),
    footCm: init("footCm"), wingspanCm: init("wingspanCm"), inseamCm: init("inseamCm"), sittingHeightCm: init("sittingHeightCm"),
    fatherCm: init("fatherCm"), motherCm: init("motherCm"),
    spurt: profile.spurt || "", voice: profile.voice || "", facialHair: profile.facialHair || "",
    menarche: profile.menarche || "", menarcheAgo: profile.menarcheAgo || "", peerHeight: profile.peerHeight || "",
    growthPace: profile.growthPace || "normal", sleepHrs: init("sleepHrs"),
  });
  const upd = (k, v) => setP((s) => ({ ...s, [k]: v }));
  const set = (k) => (e) => upd(k, e.target.value);
  const male = profile.sex !== "female";

  const merged = {
    ...profile, sex: profile.sex, age: toNum(profile.age),
    heightCm: toNum(p.heightCm), weightKg: toNum(p.weightKg), footCm: toNum(p.footCm), wingspanCm: toNum(p.wingspanCm),
    inseamCm: toNum(p.inseamCm), sittingHeightCm: toNum(p.sittingHeightCm), fatherCm: toNum(p.fatherCm), motherCm: toNum(p.motherCm),
    spurt: p.spurt, voice: p.voice, facialHair: p.facialHair, menarche: p.menarche, menarcheAgo: p.menarcheAgo, peerHeight: p.peerHeight, growthPace: p.growthPace,
  };
  const pot = useMemo(() => predictHeight(merged, toNum(p.heightCm)), [p]);
  const mat = useMemo(() => maturationLabel(merged), [p]);

  const steps = ["Your frame", "Legs & proportions", "Family", "Puberty signs", "Growth & sleep", "Your ceiling"];
  const last = steps.length - 1;
  const canNext = [toNum(p.heightCm) >= 120 && toNum(p.weightKg) >= 30, true, true, true, true, true][step];

  const complete = () => onComplete({
    heightCm: toNum(p.heightCm, profile.heightCm), weightKg: toNum(p.weightKg, profile.weightKg),
    footCm: toNum(p.footCm), wingspanCm: toNum(p.wingspanCm), inseamCm: toNum(p.inseamCm), sittingHeightCm: toNum(p.sittingHeightCm),
    fatherCm: toNum(p.fatherCm), motherCm: toNum(p.motherCm),
    spurt: p.spurt, voice: p.voice, facialHair: p.facialHair, menarche: p.menarche, menarcheAgo: p.menarcheAgo, peerHeight: p.peerHeight,
    growthPace: p.growthPace, sleepHrs: toNum(p.sleepHrs),
  });

  return (
    <QuizShell
      title={steps[step]} sub={firstRun ? "Now let's estimate how tall you can grow." : "Update your answers to refine your ceiling."}
      step={step} steps={steps} canNext={canNext} onClose={firstRun ? null : onClose}
      onBack={() => setStep((s) => s - 1)} onNext={() => (step < last ? setStep((s) => s + 1) : complete())} nextLabel={step < last ? "Continue" : firstRun ? "Enter RUNWAY" : "Save ceiling"}
    >
      {step === 0 && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Height" hint="cm"><NumInput value={p.heightCm} onChange={set("heightCm")} /></Field>
            <Field label="Weight" hint="kg"><NumInput value={p.weightKg} onChange={set("weightKg")} /></Field>
          </div>
          <Field label="Foot length" hint="cm — sole length, optional"><NumInput value={p.footCm} onChange={set("footCm")} placeholder="—" /></Field>
          <Field label="Wingspan" hint="cm — fingertip to fingertip, optional"><NumInput value={p.wingspanCm} onChange={set("wingspanCm")} placeholder="—" /></Field>
          <div style={{ fontSize: 11.5, color: C.dimmer, lineHeight: 1.5 }}>Feet finish growing before the rest of you — big feet for your height can mean more growth is coming.</div>
        </>
      )}
      {step === 1 && (
        <>
          <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.5, marginBottom: 14 }}>
            Not everything grows at once — long legs for your height usually mean more long-bone growth still to come.
          </div>
          <Field label="Leg length / inseam" hint="cm — floor to crotch, standing"><NumInput value={p.inseamCm} onChange={set("inseamCm")} placeholder="—" /></Field>
          <Field label="Sitting height" hint="cm — seat to crown, sitting tall"><NumInput value={p.sittingHeightCm} onChange={set("sittingHeightCm")} placeholder="—" /></Field>
          {pot && <HeightPreviewCard pot={pot} mat={mat} />}
        </>
      )}
      {step === 2 && (
        <>
          <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.5, marginBottom: 14 }}>Your height is mostly inherited — parents' heights are the single strongest predictor.</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Father's height" hint="cm"><NumInput value={p.fatherCm} onChange={set("fatherCm")} placeholder="—" /></Field>
            <Field label="Mother's height" hint="cm"><NumInput value={p.motherCm} onChange={set("motherCm")} placeholder="—" /></Field>
          </div>
          {pot?.mph && (
            <Card style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.dim, fontWeight: 600 }}>Mid-parental height</span>
              <span className="display" style={{ fontWeight: 800 }}>{pot.mph} cm</span>
            </Card>
          )}
        </>
      )}
      {step === 3 && (
        <>
          <Field label="Your big growth spurt?" hint="the clearest signal">
            <RadioCards value={p.spurt} onChange={(v) => upd("spurt", v)} columns={3}
              options={[{ value: "notyet", label: "Not yet", sub: "haven't shot up" }, { value: "inprogress", label: "Right now", sub: "growing fast" }, { value: "done", label: "Finished", sub: "slowed down" }]} />
          </Field>
          {male ? (
            <>
              <Field label="Has your voice deepened?">
                <RadioCards value={p.voice} onChange={(v) => upd("voice", v)} columns={3}
                  options={[{ value: "none", label: "Not yet" }, { value: "cracking", label: "Cracking" }, { value: "deep", label: "Fully deep" }]} />
              </Field>
              <Field label="Facial hair?">
                <RadioCards value={p.facialHair} onChange={(v) => upd("facialHair", v)} columns={3}
                  options={[{ value: "none", label: "None" }, { value: "light", label: "Light fuzz" }, { value: "full", label: "Shaving" }]} />
              </Field>
            </>
          ) : (
            <>
              <Field label="Have you started your period?">
                <RadioCards value={p.menarche} onChange={(v) => upd("menarche", v)} columns={2}
                  options={[{ value: "no", label: "Not yet" }, { value: "yes", label: "Yes" }]} />
              </Field>
              {p.menarche === "yes" && (
                <Field label="How long ago?">
                  <RadioCards value={p.menarcheAgo} onChange={(v) => upd("menarcheAgo", v)} columns={3}
                    options={[{ value: "lt1", label: "< 1 yr" }, { value: "1to2", label: "1–2 yrs" }, { value: "gt2", label: "2+ yrs" }]} />
                </Field>
              )}
            </>
          )}
          {pot && <HeightPreviewCard pot={pot} mat={mat} />}
        </>
      )}
      {step === 4 && (
        <>
          <Field label="Compared to friends your age, you're…">
            <RadioCards value={p.peerHeight} onChange={(v) => upd("peerHeight", v)} columns={3}
              options={[{ value: "taller", label: "Taller" }, { value: "same", label: "About same" }, { value: "shorter", label: "Shorter" }]} />
          </Field>
          <Field label="Clothes & shoes getting small?">
            <RadioCards value={p.growthPace} onChange={(v) => upd("growthPace", v)} columns={3}
              options={[{ value: "fast", label: "Yes, fast" }, { value: "normal", label: "A little" }, { value: "slow", label: "Barely" }]} />
          </Field>
          <Field label="Average sleep" hint="hours / night"><NumInput value={p.sleepHrs} onChange={set("sleepHrs")} placeholder="9" /></Field>
          <div style={{ fontSize: 11.5, color: C.dimmer, lineHeight: 1.5 }}>
            Sleep doesn't change your genetic ceiling, but it's when you actually grow — 8–10 hrs helps you reach it.
          </div>
          {pot && <HeightPreviewCard pot={pot} mat={mat} />}
        </>
      )}
      {step === 5 && pot && (
        <>
          <Card accent={C.ink} style={{ background: C.ink, marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,.6)", fontWeight: 700, letterSpacing: ".04em" }}>GENETIC HEIGHT CEILING</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, flexWrap: "wrap" }}>
              <div className="display" style={{ fontWeight: 900, fontSize: 48, color: C.lime, lineHeight: 1 }}>{pot.mid} <span style={{ fontSize: 17, color: "rgba(255,255,255,.6)" }}>cm</span></div>
              <span style={{ background: `${mat.tone}33`, color: mat.tone, fontWeight: 800, fontSize: 12.5, padding: "6px 12px", borderRadius: 999 }}>{mat.label}</span>
            </div>
            <div style={{ fontSize: 12.5, color: "rgba(255,255,255,.7)", marginTop: 10, lineHeight: 1.55 }}>
              Your realistic maximum with great sleep, nutrition & training. You're at {toNum(p.heightCm)} cm now — about {pot.pctAttained}% there, ~{pot.remaining} cm to go{pot.mph ? ` · parents avg ${pot.mph} cm` : ""}.
            </div>
          </Card>
          {sleepNote(toNum(p.sleepHrs))}
          <div style={{ fontSize: 11.5, color: C.dimmer, lineHeight: 1.5, marginTop: 10 }}>
            An estimate from your proportions, puberty stage and family — not a medical prediction. A bone-age X-ray read by a doctor is the precise version. Log your height in RUNWAY and this sharpens as you grow.
          </div>
        </>
      )}
    </QuizShell>
  );
}

function sleepNote(hrs) {
  if (!hrs) return null;
  const ok = hrs >= 8;
  return (
    <Card style={{ display: "flex", alignItems: "center", gap: 12, border: `1px solid ${ok ? C.line : C.carb}` }}>
      <div style={{ fontSize: 22 }}>{ok ? "😴" : "⚠️"}</div>
      <div style={{ fontSize: 12.5, color: C.dim, lineHeight: 1.5 }}>
        {ok ? `${hrs} hrs is solid — keep it up to reach your ceiling.` : `${hrs} hrs is low. Teens grow best on 8–10 hrs — more sleep is the easiest height win you've got.`}
      </div>
    </Card>
  );
}

function HeightPreviewCard({ pot, mat }) {
  return (
    <Card style={{ marginTop: 4 }}>
      <div style={{ fontSize: 11.5, color: C.dim, fontWeight: 700, letterSpacing: ".03em" }}>CEILING SO FAR</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4, flexWrap: "wrap" }}>
        <div className="display" style={{ fontWeight: 900, fontSize: 30 }}>{pot.mid} <span style={{ fontSize: 15, color: C.dim }}>cm</span></div>
        {mat && <span style={{ background: `${mat.tone}22`, color: mat.tone, fontWeight: 800, fontSize: 12, padding: "5px 11px", borderRadius: 999 }}>{mat.label}</span>}
      </div>
      <div style={{ fontSize: 12, color: C.dim, marginTop: 6 }}>~{pot.remaining} cm to go · {pot.pctAttained}% there</div>
    </Card>
  );
}

/* ============================================================
   12. TODAY SCREEN
   ============================================================ */

function Today({ store, todayKey, onDelete, onOpenEntry, onToggleSupp }) {
  const day = store.logs[todayKey] || { entries: [], supplements: {} };
  const entries = day.entries || [];
  const totals = useMemo(() => dayTotals(day), [day]);
  const t = store.targets;
  const name = store.profile.name || "athlete";

  return (
    <div style={{ padding: "14px 18px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 4px" }}>
        <div>
          <div style={{ color: C.dim, fontSize: 13, fontWeight: 600 }}>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</div>
          <div className="display" style={{ fontWeight: 800, fontSize: 23, marginTop: 2 }}>{greeting()}, {name}</div>
        </div>
        <div className="display" style={{ width: 44, height: 44, borderRadius: "50%", background: C.lime, color: C.limeInk, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 17 }}>
          {(name[0] || "?").toUpperCase()}
        </div>
      </div>

      <div style={{ marginTop: 16 }}><CalorieHero eaten={totals.calories} goal={t.calories} /></div>

      <div style={{ marginTop: 12 }}><MacroRings totals={totals} targets={t} /></div>

      <SectionTitle right={<span style={{ fontSize: 12, color: C.dim, fontWeight: 700 }}>tap to take</span>}>Supplements</SectionTitle>
      <SupplementStack day={day} onToggle={onToggleSupp} />

      <SectionTitle>Nutrition</SectionTitle>
      <NutrientBreakdown totals={totals} targets={t} />

      <SectionTitle right={<span style={{ fontSize: 13, color: C.dim, fontWeight: 700 }}>{entries.length} {entries.length === 1 ? "item" : "items"}</span>}>Today's food</SectionTitle>
      {!entries.length ? (
        <Card style={{ padding: 24, textAlign: "center", color: C.dim, fontSize: 14 }}>
          Nothing logged yet — tap <span className="display" style={{ color: C.ink, fontWeight: 800 }}>＋</span> to scan, enter, or pick a saved food.
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingBottom: 8 }}>
          {entries.map((e) => <LogRow key={e.id} entry={e} onClick={() => onOpenEntry(e)} onDelete={() => onDelete(e.id)} />)}
        </div>
      )}
    </div>
  );
}

function LogRow({ entry, onClick, onDelete }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, background: C.card, borderRadius: 18, padding: 12, boxShadow: C.shadow, border: `1px solid ${C.line}` }}>
      <button className="tap" onClick={onClick} style={{ width: 48, height: 48, borderRadius: 13, flexShrink: 0, background: entry.photo ? `center/cover no-repeat url(${entry.photo})` : C.cardAlt, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }} aria-label={`View ${entry.name}`}>
        {!entry.photo && "🍽️"}
      </button>
      <button className="tap" onClick={onClick} style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
        <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{entry.name}</div>
        <div style={{ fontSize: 12, color: C.dim, fontWeight: 600 }}>{entry.meal} · {entry.at} · P{fmt(entry.n?.protein)} C{fmt(entry.n?.carbs)} F{fmt(entry.n?.fat)}</div>
      </button>
      <div className="display" style={{ fontWeight: 800, fontSize: 15 }}>{fmt(entry.n?.calories)}</div>
      <button className="tap" onClick={onDelete} aria-label={`Delete ${entry.name}`} style={{ width: 32, height: 32, borderRadius: 10, flexShrink: 0, background: C.cardAlt, color: C.pro, fontSize: 12 }}>✕</button>
    </div>
  );
}

/* ============================================================
   13. RESULT SCREEN (scan / manual review + detail)
   ============================================================ */

function ResultScreen({ draft, eatenToday, goal, onBack, onAdd, onUpdate, onSaveFood, readOnly }) {
  const [editing, setEditing] = useState(false);
  const n = draft.n;
  const leftAfter = goal - (readOnly ? eatenToday : eatenToday + toNum(n.calories));

  return (
    <div style={{ minHeight: "100dvh", background: C.bg, display: "flex", flexDirection: "column" }}>
      <PhotoStripe photo={draft.photo}>
        <div style={{ position: "absolute", top: 16, left: 18, right: 18, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button className="tap" onClick={onBack} aria-label="Back" style={{ width: 38, height: 38, borderRadius: "50%", background: "rgba(255,255,255,.92)", color: C.ink, fontSize: 18, fontWeight: 800, ...DISPLAY, boxShadow: C.shadow }}>‹</button>
          {draft.match != null && (
            <div style={{ background: "rgba(255,255,255,.92)", color: C.ink, fontWeight: 800, fontSize: 12, padding: "8px 12px", borderRadius: 999, boxShadow: C.shadow }}>{draft.match}% match</div>
          )}
        </div>
      </PhotoStripe>

      <div style={{ padding: "18px 20px", flex: 1, background: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -22, position: "relative" }}>
        {editing ? (
          <>
            <Field label="Name"><input style={{ ...inputStyle, ...DISPLAY, fontWeight: 800, fontSize: 18 }} value={draft.name} onChange={(e) => onUpdate({ ...draft, name: e.target.value })} /></Field>
            <Field label="Serving"><input style={inputStyle} value={draft.serving} onChange={(e) => onUpdate({ ...draft, serving: e.target.value })} /></Field>
            <NutrientEditor n={n} onChange={(nn) => onUpdate({ ...draft, n: nn })} />
          </>
        ) : (
          <>
            <div className="display" style={{ fontWeight: 900, fontSize: 24 }}>{draft.name}</div>
            <div style={{ fontSize: 13, color: C.dim, fontWeight: 600, marginTop: 4 }}>{draft.serving}</div>

            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 14 }}>
              <div className="display" style={{ fontWeight: 900, fontSize: 52, letterSpacing: "-.03em", lineHeight: 1 }}>{fmt(n.calories)}</div>
              <div style={{ fontSize: 15, color: C.dim, fontWeight: 700 }}>kcal</div>
            </div>
            <div style={{ display: "inline-block", fontSize: 13, color: leftAfter >= 0 ? C.good : C.pro, fontWeight: 700, marginTop: 8, background: leftAfter >= 0 ? C.goodSoft : C.proSoft, padding: "7px 12px", borderRadius: 999 }}>
              {fmt(Math.abs(leftAfter))} {leftAfter >= 0 ? "left" : "over"} {readOnly ? "today" : "after you add this"}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 18 }}>
              {MACROS.map((m) => (
                <Card key={m.key} style={{ padding: 13, textAlign: "center" }}>
                  <div className="display" style={{ fontWeight: 900, fontSize: 22, color: m.color }}>{fmt(n[m.key])}g</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.dim, marginTop: 2 }}>{m.label}</div>
                </Card>
              ))}
            </div>

            <div className="display" style={{ margin: "22px 2px 10px", fontWeight: 800, fontSize: 16 }}>Full nutrition</div>
            <Card style={{ padding: "4px 14px 10px" }}>
              {NUTRIENTS.filter((m) => !["calories", "protein", "carbs", "fat"].includes(m.key)).map((m, i) => (
                <div key={m.key} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
                  <span style={{ fontSize: 13.5, color: C.dim }}>{m.label}</span>
                  <span className="display" style={{ fontSize: 13.5, fontWeight: 700 }}>{fmtNut(m.key, n[m.key])} {m.unit}</span>
                </div>
              ))}
            </Card>

            {draft.ingredients?.length > 0 && (
              <>
                <div className="display" style={{ margin: "20px 2px 10px", fontWeight: 800, fontSize: 16 }}>Ingredients</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {draft.ingredients.map((ing, i) => (
                    <Card key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 15px" }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{ing.name}</span>
                      <span className="display" style={{ fontWeight: 800, fontSize: 14, color: C.dim }}>{fmt(ing.kcal)}</span>
                    </Card>
                  ))}
                </div>
              </>
            )}

            {!readOnly && onSaveFood && (
              <button className="tap" onClick={() => onSaveFood(draft)} style={{ width: "100%", marginTop: 14, padding: 14, borderRadius: 16, background: C.card, color: C.ink, fontWeight: 800, fontSize: 14, border: `1.5px solid ${C.line}`, boxShadow: C.shadow }}>
                ＋ Save as reusable food
              </button>
            )}
          </>
        )}
      </div>

      <div style={{ padding: "12px 18px calc(20px + env(safe-area-inset-bottom))", background: C.card, borderTop: `1px solid ${C.line}`, display: "flex", gap: 10, boxShadow: C.shadowUp }}>
        {!readOnly && <Btn variant="ghost" style={{ minHeight: 54, padding: "0 18px" }} onClick={() => setEditing((v) => !v)}>{editing ? "Done" : "Adjust"}</Btn>}
        {readOnly ? (
          <Btn variant="dark" style={{ flex: 1, minHeight: 54, fontSize: 16 }} onClick={onBack}>Done</Btn>
        ) : (
          <Btn variant="dark" style={{ flex: 1, minHeight: 54, fontSize: 16 }} onClick={() => onAdd(draft)}>Add to today</Btn>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   14. ADD SCREEN (Scan / Manual / Saved)
   ============================================================ */

function AddScreen({ store, onResult, onLogFood }) {
  const [tab, setTab] = useState("scan");
  return (
    <div style={{ padding: "14px 18px 0" }}>
      <div className="display" style={{ fontWeight: 900, fontSize: 26, marginBottom: 14, padding: "0 4px" }}>Add food</div>
      <div style={{ display: "flex", gap: 6, background: C.cardAlt, padding: 5, borderRadius: 16, marginBottom: 18 }}>
        {[{ id: "scan", label: "Scan" }, { id: "manual", label: "Manual" }, { id: "saved", label: "Saved" }].map((t) => {
          const active = tab === t.id;
          return (
            <button key={t.id} className="tap" onClick={() => setTab(t.id)} style={{ flex: 1, padding: "11px 0", borderRadius: 12, fontWeight: 800, fontSize: 14, ...DISPLAY, background: active ? C.ink : "transparent", color: active ? "#FFF" : C.dim }}>
              {t.label}
            </button>
          );
        })}
      </div>
      {tab === "scan" && <ScanTab store={store} onResult={onResult} />}
      {tab === "manual" && <ManualForm onResult={onResult} />}
      {tab === "saved" && <SavedTab store={store} onLogFood={onLogFood} />}
    </div>
  );
}

function ScanTab({ store, onResult }) {
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  async function handleFile(file) {
    if (!file) return;
    setState("scanning");
    try {
      const dataUrl = await compressImage(file);
      const parsed = await scanFood(store.apiKey, dataUrl);
      if (!parsed) {
        setError("I couldn't read that one — try another photo, or enter it manually.");
        setState("error");
        return;
      }
      onResult({ ...parsed, photo: dataUrl });
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setState("error");
    }
  }

  if (state === "scanning")
    return (
      <div style={{ textAlign: "center", padding: "70px 0" }}>
        <Spinner />
        <div className="display" style={{ fontWeight: 800, fontSize: 18, marginTop: 18 }}>Analyzing your plate…</div>
        <div style={{ color: C.dim, fontSize: 13, marginTop: 6 }}>Estimating calories, macros & micros</div>
      </div>
    );

  return (
    <div style={{ paddingBottom: 20 }}>
      {state === "error" && <Card style={{ border: `1.5px solid ${C.pro}`, marginBottom: 14, fontSize: 14 }}>{error}</Card>}
      {!store.apiKey ? (
        <Card style={{ textAlign: "center", padding: 26 }}>
          <div style={{ fontSize: 30, marginBottom: 10 }}>🔑</div>
          <div className="display" style={{ fontWeight: 800, fontSize: 17, marginBottom: 6 }}>Add an API key to scan photos</div>
          <div style={{ color: C.dim, fontSize: 13.5, lineHeight: 1.55 }}>Photo analysis runs through Claude. Add your key in Plan → API key. You can always log meals manually.</div>
        </Card>
      ) : (
        <button className="tap" onClick={() => fileRef.current?.click()} style={{ width: "100%", padding: "46px 20px", borderRadius: 24, border: `2px dashed ${C.dimmer}`, background: C.card, textAlign: "center", boxShadow: C.shadow }}>
          <div style={{ fontSize: 38, marginBottom: 12 }}>📸</div>
          <div className="display" style={{ fontWeight: 800, fontSize: 18 }}>Snap or upload a meal</div>
          <div style={{ fontSize: 13, color: C.dim, marginTop: 6 }}>Claude estimates the full nutrient panel</div>
        </button>
      )}
      <input ref={fileRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}

function ManualForm({ onResult }) {
  const [name, setName] = useState("");
  const [serving, setServing] = useState("");
  const [n, setN] = useState(emptyN());
  const valid = name.trim() && toNum(n.calories) > 0;
  return (
    <div style={{ paddingBottom: 20 }}>
      <Field label="Food name"><input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Chicken burrito bowl" /></Field>
      <Field label="Serving" hint="optional"><input style={inputStyle} value={serving} onChange={(e) => setServing(e.target.value)} placeholder="1 bowl · ~420g" /></Field>
      <NutrientEditor n={n} onChange={setN} />
      <Btn variant="dark" style={{ width: "100%", marginTop: 4 }} disabled={!valid} onClick={() => onResult({ name: name.trim(), serving: serving.trim() || "1 serving", match: null, ingredients: [], photo: null, n: coerceN(n) })}>
        Review
      </Btn>
    </div>
  );
}

function SavedTab({ store, onLogFood }) {
  if (!store.foods.length)
    return <Card style={{ padding: 24, textAlign: "center", color: C.dim, fontSize: 14 }}>No saved foods yet. Save a scan or manual entry as a reusable food, then log it in one tap here.</Card>;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingBottom: 20 }}>
      {store.foods.map((food) => (
        <button key={food.id} className="tap" onClick={() => onLogFood(food)} style={{ display: "flex", alignItems: "center", gap: 12, textAlign: "left", background: C.card, borderRadius: 18, padding: 14, boxShadow: C.shadow, border: `1px solid ${C.line}` }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>{food.name}</div>
            <div style={{ fontSize: 12, color: C.dim }}>{food.serving} · {fmt(food.n.calories)} kcal · P{fmt(food.n.protein)}</div>
          </div>
          <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, background: C.lime, color: C.limeInk, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 900, ...DISPLAY }}>＋</div>
        </button>
      ))}
    </div>
  );
}

function LogFoodSheet({ food, onClose, onLog }) {
  const [count, setCount] = useState("1");
  const c = Math.max(0, toNum(count, 0));
  const scaled = scaleN(food.n, c);
  return (
    <Sheet title={food.name} onClose={onClose}>
      <div style={{ fontSize: 13, color: C.dim, marginBottom: 16 }}>{food.serving} per serving</div>
      <Field label={`Servings (${food.unit})`}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button className="tap" onClick={() => setCount((v) => String(Math.max(0, toNum(v) - 0.5)))} style={{ width: 50, height: 50, borderRadius: 14, background: C.card, border: `1.5px solid ${C.line}`, fontSize: 22, ...DISPLAY }}>−</button>
          <NumInput value={count} onChange={(e) => setCount(e.target.value)} style={{ ...inputStyle, ...DISPLAY, fontWeight: 800, textAlign: "center" }} />
          <button className="tap" onClick={() => setCount((v) => String(toNum(v) + 0.5))} style={{ width: 50, height: 50, borderRadius: 14, background: C.card, border: `1.5px solid ${C.line}`, fontSize: 22, ...DISPLAY }}>+</button>
        </div>
      </Field>
      <Card style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <span style={{ color: C.dim, fontWeight: 600 }}>This logs</span>
        <span className="display" style={{ fontWeight: 800 }}>{fmt(scaled.calories)} kcal · P{fmt(scaled.protein)} C{fmt(scaled.carbs)} F{fmt(scaled.fat)}</span>
      </Card>
      <Btn variant="dark" style={{ width: "100%" }} disabled={c <= 0} onClick={() => onLog(food, c)}>Log it</Btn>
    </Sheet>
  );
}

/* ============================================================
   15. FOODS LIBRARY (managed inside Plan)
   ============================================================ */

function FoodForm({ food, onClose, onSave }) {
  const [name, setName] = useState(food?.name || "");
  const [serving, setServing] = useState(food?.serving || "");
  const [unit, setUnit] = useState(food?.unit || "item");
  const [n, setN] = useState(food ? { ...emptyN(), ...food.n } : emptyN());
  const valid = name.trim() && toNum(n.calories) > 0;
  return (
    <Sheet title={food ? "Edit food" : "New food"} onClose={onClose}>
      <Field label="Name"><input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Whey shake" /></Field>
      <Field label="Serving description" hint="per 1 serving"><input style={inputStyle} value={serving} onChange={(e) => setServing(e.target.value)} placeholder="1 scoop · 30g" /></Field>
      <Field label="Serving unit"><RadioCards value={unit} onChange={setUnit} columns={4} options={UNITS.map((u) => ({ value: u, label: u }))} /></Field>
      <div style={{ fontSize: 12.5, color: C.dimmer, marginBottom: 14, lineHeight: 1.5 }}>Enter the nutrition for one serving. Logging lets you scale by serving count.</div>
      <NutrientEditor n={n} onChange={setN} defaultOpen={!!food} />
      <Btn variant="dark" style={{ width: "100%" }} disabled={!valid} onClick={() => onSave({ id: food?.id || uid("f"), name: name.trim(), serving: serving.trim() || "1 serving", unit, n: coerceN(n) })}>
        {food ? "Save changes" : "Save food"}
      </Btn>
    </Sheet>
  );
}

/* ============================================================
   16. PLAN SCREEN (stats, targets, timeline, weight, foods, settings)
   ============================================================ */

function Plan({ store, onLogWeight, onLogHeight, onSaveKey, onEditProfile, onRecalcHeight, onReset, onSaveFood, onDeleteFood }) {
  const p = store.profile;
  const t = store.targets;
  const { bmr: b, tdee, surplus } = planStats(p);
  const wSorted = [...store.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const hSorted = [...store.heights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const currentWeight = wSorted.length ? wSorted[wSorted.length - 1].kg : p.weightKg;
  const currentHeight = hSorted.length ? hSorted[hSorted.length - 1].cm : p.heightCm;
  const pot = predictHeight(p, currentHeight);
  const mat = maturationLabel(p);
  const vel = heightVelocity(store.heights);
  const deltaKg = p.targetWeightKg - currentWeight;
  const weeksMin = deltaKg > 0 ? Math.ceil(deltaKg / 0.5) : 0;
  const weeksMax = deltaKg > 0 ? Math.ceil(deltaKg / 0.25) : 0;

  const [progTab, setProgTab] = useState("height");
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [key, setKey] = useState(store.apiKey);
  const [editFood, setEditFood] = useState(null);

  const velNote = vel == null ? null : vel >= 5 ? "great pace 🚀" : vel >= 2 ? "steady climb" : "slow — lean on sleep, protein & calories";

  return (
    <div style={{ padding: "14px 18px 0" }}>
      <div className="display" style={{ fontWeight: 900, fontSize: 26, marginBottom: 4, padding: "0 4px" }}>Plan</div>
      <div style={{ color: C.dim, fontSize: 13.5, marginBottom: 18, padding: "0 4px" }}>Your athletic guidelines — not medical prescriptions.</div>

      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="display" style={{ fontWeight: 800, fontSize: 16 }}>{p.name || "Athlete"}</div>
          <button className="tap" onClick={onEditProfile} style={{ color: C.ink, fontSize: 13, fontWeight: 800, background: C.cardAlt, padding: "7px 12px", borderRadius: 10 }}>Edit profile</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
          <Stat label="Height now" value={`${currentHeight} cm`} sub={mat.label} />
          <Stat label="Weight now → goal" value={`${currentWeight} kg`} sub={`goal ${p.targetWeightKg} kg`} />
          <Stat label="BMR" value={fmt(b)} sub="kcal at rest" />
          <Stat label="TDEE + surplus" value={`${fmt(tdee)} +${surplus}`} sub={`${ACTIVITY_LABEL[p.load]} · ${p.style}`} />
        </div>
      </Card>

      {/* Genetic height ceiling */}
      <Card accent={C.ink} style={{ background: C.ink, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,.6)", fontWeight: 700, letterSpacing: ".04em" }}>GENETIC HEIGHT CEILING</div>
          <button className="tap" onClick={onRecalcHeight} style={{ color: C.limeInk, background: C.lime, fontSize: 12, fontWeight: 800, padding: "6px 11px", borderRadius: 9, ...DISPLAY }}>Recalculate</button>
        </div>
        {pot ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
              <div className="display" style={{ fontWeight: 900, fontSize: 46, color: C.lime, lineHeight: 1 }}>
                {pot.mid} <span style={{ fontSize: 17, color: "rgba(255,255,255,.6)" }}>cm</span>
              </div>
              <span style={{ background: `${mat.tone}33`, color: mat.tone, fontWeight: 800, fontSize: 12.5, padding: "6px 12px", borderRadius: 999 }}>{mat.label}</span>
            </div>
            <div style={{ fontSize: 12.5, color: "rgba(255,255,255,.7)", marginTop: 6 }}>
              your max with great sleep, food & training · ~{pot.remaining} cm to go{pot.mph ? ` · parents avg ${pot.mph} cm` : ""}
            </div>
            <div style={{ height: 7, borderRadius: 4, background: "rgba(255,255,255,.14)", overflow: "hidden", margin: "12px 0 6px" }}>
              <div style={{ width: `${Math.min(pot.pctAttained, 100)}%`, height: "100%", background: C.lime, borderRadius: 4, transition: "width .6s" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "rgba(255,255,255,.6)" }}>
              <span>{pot.pctAttained}% there</span>
              {velNote && <span style={{ color: C.lime, fontWeight: 700 }}>↑ {vel.toFixed(1)} cm/yr · {velNote}</span>}
            </div>
            <div style={{ fontSize: 11.5, color: "rgba(255,255,255,.5)", marginTop: 12, lineHeight: 1.5 }}>
              Log your height as you grow — keep a good pace and the ceiling climbs with you. Genetics set the max; sleep, protein, calcium & D3 help you reach it.
            </div>
          </>
        ) : (
          <div style={{ fontSize: 14, color: "rgba(255,255,255,.7)", marginTop: 6 }}>Tap Recalculate to estimate your ceiling.</div>
        )}
      </Card>

      {/* Progress: height & weight tracking */}
      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 6, background: C.cardAlt, padding: 4, borderRadius: 13, marginBottom: 14 }}>
          {[{ id: "height", label: "Height" }, { id: "weight", label: "Weight" }].map((tb) => {
            const active = progTab === tb.id;
            return (
              <button key={tb.id} className="tap" onClick={() => setProgTab(tb.id)} style={{ flex: 1, padding: "9px 0", borderRadius: 10, fontWeight: 800, fontSize: 13.5, ...DISPLAY, background: active ? C.ink : "transparent", color: active ? "#FFF" : C.dim }}>
                {tb.label}
              </button>
            );
          })}
        </div>
        {progTab === "height" ? (
          <>
            <TrendChart points={hSorted.map((x) => ({ date: x.date, val: x.cm }))} target={pot?.mid} targetLabel={pot ? `ceiling ${pot.mid}cm` : ""} unit="cm" />
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <NumInput value={h} onChange={(e) => setH(e.target.value)} placeholder={`${currentHeight}`} style={{ ...inputStyle, ...DISPLAY, fontWeight: 700, flex: 1 }} />
              <Btn variant="dark" style={{ padding: "0 20px" }} disabled={toNum(h) < 100} onClick={() => { onLogHeight(toNum(h)); setH(""); }}>Log height</Btn>
            </div>
            <div style={{ fontSize: 11.5, color: C.dimmer, marginTop: 8, lineHeight: 1.5 }}>Measure first thing in the morning, shoes off, for the most consistent reading.</div>
          </>
        ) : (
          <>
            <TrendChart points={wSorted.map((x) => ({ date: x.date, val: x.kg }))} target={p.targetWeightKg} targetLabel={`target ${p.targetWeightKg}kg`} unit="kg" />
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <NumInput value={w} onChange={(e) => setW(e.target.value)} placeholder={`${currentWeight}`} style={{ ...inputStyle, ...DISPLAY, fontWeight: 700, flex: 1 }} />
              <Btn variant="dark" style={{ padding: "0 20px" }} disabled={toNum(w) < 30} onClick={() => { onLogWeight(toNum(w)); setW(""); }}>Log weight</Btn>
            </div>
            <div style={{ fontSize: 11.5, color: C.dimmer, marginTop: 8, lineHeight: 1.5 }}>
              {deltaKg > 0 ? `~${weeksMin}–${weeksMax} weeks to ${p.targetWeightKg}kg at a healthy 0.25–0.5 kg/week.` : "You're at or above your target weight — update it in Edit profile to keep climbing."}
            </div>
          </>
        )}
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <div className="display" style={{ fontWeight: 800, fontSize: 16, marginBottom: 10 }}>Daily targets</div>
        {NUTRIENTS.map((m, i) => (
          <div key={m.key} style={{ display: "flex", justifyContent: "space-between", padding: "10px 2px", borderTop: i ? `1px solid ${C.line}` : "none" }}>
            <span style={{ fontSize: 13.5, color: ["calories", "protein", "carbs", "fat"].includes(m.key) ? C.ink : C.dim, fontWeight: ["calories", "protein", "carbs", "fat"].includes(m.key) ? 700 : 500 }}>{m.label}</span>
            <span className="display" style={{ fontSize: 13.5, fontWeight: 700 }}>{fmtNut(m.key, t[m.key])} {m.unit}</span>
          </div>
        ))}
      </Card>

      {/* Saved foods manager */}
      <Card style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: store.foods.length ? 12 : 4 }}>
          <div className="display" style={{ fontWeight: 800, fontSize: 16 }}>Saved foods</div>
          <button className="tap" onClick={() => setEditFood("new")} style={{ color: C.limeInk, background: C.lime, fontSize: 13, fontWeight: 800, padding: "7px 12px", borderRadius: 10, ...DISPLAY }}>＋ New</button>
        </div>
        {!store.foods.length ? (
          <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.5 }}>Reusable products you log in one tap — perfect for repeat items like your daily whey shake.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {store.foods.map((food) => (
              <div key={food.id} style={{ display: "flex", alignItems: "center", gap: 10, background: C.cardAlt, borderRadius: 14, padding: "10px 12px" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{food.name}</div>
                  <div style={{ fontSize: 11.5, color: C.dim }}>{food.serving} · {fmt(food.n.calories)} kcal</div>
                </div>
                <button className="tap" onClick={() => setEditFood(food)} aria-label="Edit" style={{ width: 32, height: 32, borderRadius: 9, background: C.card, color: C.dim, fontSize: 14 }}>✎</button>
                <button className="tap" onClick={() => onDeleteFood(food.id)} aria-label="Delete" style={{ width: 32, height: 32, borderRadius: 9, background: C.card, color: C.pro, fontSize: 12 }}>✕</button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <div className="display" style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>API key</div>
        <div style={{ fontSize: 12.5, color: C.dim, lineHeight: 1.55, marginBottom: 14 }}>Powers photo scanning and the AI Coach. Stored only on this device, sent only to Anthropic. Get one at console.anthropic.com.</div>
        <Field label="Anthropic API key"><input style={inputStyle} type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="sk-ant-…" autoComplete="off" /></Field>
        <Btn variant="ghost" style={{ width: "100%" }} onClick={() => onSaveKey(key.trim())}>Save key</Btn>
      </Card>

      <Card style={{ marginBottom: 4 }}>
        <div className="display" style={{ fontWeight: 800, fontSize: 16, color: C.pro, marginBottom: 10 }}>Reset</div>
        <Btn variant="danger" style={{ width: "100%" }} onClick={() => { if (window.confirm("Reset everything? Profile, foods, logs, weights and chat will be wiped.")) onReset(); }}>Reset all data</Btn>
      </Card>

      <div style={{ fontSize: 11.5, color: C.dimmer, textAlign: "center", margin: "16px 0 8px", lineHeight: 1.5 }}>RUNWAY is for fueling growth and performance. For anything medical, check with a doctor or sports dietitian.</div>

      {editFood && <FoodForm food={editFood === "new" ? null : editFood} onClose={() => setEditFood(null)} onSave={(f) => { onSaveFood(f); setEditFood(null); }} />}
    </div>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div style={{ background: C.cardAlt, borderRadius: 14, padding: 12 }}>
      <div style={{ fontSize: 11, color: C.dim, fontWeight: 600 }}>{label}</div>
      <div className="display" style={{ fontWeight: 800, fontSize: 18, marginTop: 2 }}>{value}</div>
      <div style={{ fontSize: 11, color: C.dimmer, marginTop: 1 }}>{sub}</div>
    </div>
  );
}

function TrendChart({ points, target, targetLabel, unit }) {
  const W = 320, H = 150, PAD = { l: 6, r: 6, t: 12, b: 18 };
  if (!points.length) return <div style={{ color: C.dim, fontSize: 13, textAlign: "center", padding: "24px 0" }}>Log your {unit === "cm" ? "height" : "weight"} to see the trend.</div>;
  const vals = points.map((x) => x.val);
  const refs = target ? [target] : [];
  const lo = Math.min(...vals, ...refs) - 1;
  const hi = Math.max(...vals, ...refs) + 1;
  const X = (i) => PAD.l + (points.length === 1 ? 0.5 : i / (points.length - 1)) * (W - PAD.l - PAD.r);
  const Y = (v) => PAD.t + (1 - (v - lo) / (hi - lo || 1)) * (H - PAD.t - PAD.b);
  const pts = points.map((x, i) => `${X(i)},${Y(x.val)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
      {target ? (
        <>
          <line x1={PAD.l} x2={W - PAD.r} y1={Y(target)} y2={Y(target)} stroke={C.teal} strokeWidth="1.5" strokeDasharray="5 4" opacity="0.9" />
          <text x={W - PAD.r} y={Y(target) - 5} textAnchor="end" fill={C.teal} style={{ ...DISPLAY, fontSize: 9, fontWeight: 700 }}>{targetLabel}</text>
        </>
      ) : null}
      {points.length > 1 && <polyline points={pts} fill="none" stroke={C.ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
      {points.map((x, i) => <circle key={i} cx={X(i)} cy={Y(x.val)} r="3.5" fill={C.ink} />)}
    </svg>
  );
}

function EditProfile({ profile, onClose, onSave }) {
  const [p, setP] = useState({
    name: profile.name, age: String(profile.age), sex: profile.sex,
    heightCm: String(profile.heightCm), weightKg: String(profile.weightKg), targetWeightKg: String(profile.targetWeightKg),
    load: profile.load, style: profile.style,
  });
  const upd = (k, v) => setP((s) => ({ ...s, [k]: v }));
  const set = (k) => (e) => upd(k, e.target.value);
  const num = { ...profile, age: toNum(p.age), sex: p.sex, heightCm: toNum(p.heightCm), weightKg: toNum(p.weightKg), load: p.load, style: p.style };
  const preview = useMemo(() => computeTargets(num), [p]);
  return (
    <Sheet title="Edit profile" onClose={onClose}>
      <Field label="Name" hint="optional"><input style={inputStyle} value={p.name} onChange={set("name")} /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Age" hint="yrs"><NumInput value={p.age} onChange={set("age")} /></Field>
        <Field label="Sex"><RadioCards value={p.sex} onChange={(v) => upd("sex", v)} options={[{ value: "male", label: "M" }, { value: "female", label: "F" }]} /></Field>
        <Field label="Height" hint="cm"><NumInput value={p.heightCm} onChange={set("heightCm")} /></Field>
        <Field label="Weight" hint="kg"><NumInput value={p.weightKg} onChange={set("weightKg")} /></Field>
        <Field label="Target weight" hint="kg"><NumInput value={p.targetWeightKg} onChange={set("targetWeightKg")} /></Field>
      </div>
      <Field label="Training load"><RadioCards value={p.load} onChange={(v) => upd("load", v)} columns={3} options={[{ value: "moderate", label: "Moderate" }, { value: "hard", label: "Hard" }, { value: "athlete", label: "Athlete" }]} /></Field>
      <Field label="Bulk style"><RadioCards value={p.style} onChange={(v) => upd("style", v)} options={[{ value: "lean", label: "Lean", sub: "+300" }, { value: "dirty", label: "Dirty", sub: "+500" }]} /></Field>
      <div style={{ fontSize: 12, color: C.dimmer, lineHeight: 1.5, marginBottom: 12 }}>Height questions live in Plan → Genetic ceiling → Recalculate.</div>
      <Card style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "4px 0 14px" }}>
        <span style={{ color: C.dim, fontWeight: 600 }}>New plan</span>
        <span className="display" style={{ fontWeight: 800 }}>{fmt(preview.calories)} kcal</span>
      </Card>
      <Btn variant="dark" style={{ width: "100%" }} onClick={() => onSave({ name: p.name.trim(), age: toNum(p.age, 16), sex: p.sex, heightCm: toNum(p.heightCm, 175), weightKg: toNum(p.weightKg, 65), targetWeightKg: toNum(p.targetWeightKg, 75), load: p.load, style: p.style })}>
        Save & recompute
      </Btn>
    </Sheet>
  );
}

/* ============================================================
   17. GROW SCREEN (tips: supplements, stretches, videos)
   ============================================================ */

const GROW_BASICS = [
  { emoji: "🛌", title: "Sleep 8–10 hrs", text: "Most of your growth hormone is released in deep sleep. Sleep is when you actually grow." },
  { emoji: "🍽️", title: "Eat in a surplus daily", text: "Hit your calorie and protein target every day — consistency beats perfect single days." },
  { emoji: "🏋️", title: "Train with progressive overload", text: "Add a little weight or a rep over time, 3–6× per week. Push, then recover." },
  { emoji: "💧", title: "Hydrate & de-stress", text: "Water, sunlight and lower stress all help recovery and appetite." },
];

const GROW_SUPPS = [
  { emoji: "☀️", name: "Vitamin D3", dose: "1,000–2,000 IU / day", why: "Bone growth, immune health and testosterone support — most teens run low, especially in winter." },
  { emoji: "🐟", name: "Omega-3 (fish oil)", dose: "1–2 g EPA+DHA / day", why: "Speeds recovery and supports joints and brain — great if you don't eat oily fish twice a week." },
  { emoji: "🦴", name: "Vitamin K2", dose: "90–120 µg / day", why: "Directs calcium into your bones rather than arteries. Pairs perfectly with D3." },
  { emoji: "⚡", name: "Creatine monohydrate", dose: "3–5 g / day", why: "The most researched supplement for strength and muscle. Take any time — consistency matters most." },
  { emoji: "🥛", name: "Whey or plant protein", dose: "1 scoop as needed", why: "The easiest way to top up protein toward your daily target, especially after training." },
  { emoji: "🌙", name: "Magnesium glycinate", dose: "200–400 mg evening", why: "Supports deeper sleep and muscle recovery — and you grow while you sleep." },
];

const GROW_STRETCHES = [
  { emoji: "🤸", name: "Bar hang", hold: "3 × 30 sec", why: "Decompresses the spine and stretches the lats and shoulders." },
  { emoji: "🐈", name: "Cat–Cow", hold: "10 slow reps", why: "Mobilises the whole spine and warms up the back." },
  { emoji: "🐍", name: "Cobra / upward dog", hold: "3 × 20 sec", why: "Opens the chest and extends the spine after a day of sitting." },
  { emoji: "🦵", name: "Hip-flexor lunge", hold: "30 sec / side", why: "Counters sitting so your hips and lower back can sit tall." },
  { emoji: "🐕", name: "Downward dog", hold: "3 × 30 sec", why: "Full-body decompression — hamstrings, calves, spine and shoulders." },
  { emoji: "🧘", name: "Child's pose", hold: "60 sec", why: "Relaxes the spine and lower back — great just before sleep." },
];

const GROW_VIDEOS = [
  { title: "10-min full-body mobility", sub: "Daily stretch routine", q: "10 minute full body mobility stretch routine for athletes", color: C.pro },
  { title: "Posture & decompression drills", sub: "Stand taller", q: "posture exercises to stand taller decompress spine", color: C.fat },
  { title: "Creatine, explained simply", sub: "Supplements 101", q: "creatine for teen athletes explained safe", color: C.carb },
  { title: "Eat to grow: bulking meals", sub: "High-calorie meals", q: "high calorie healthy meals for teen athletes bulking", color: C.good },
];

function Grow() {
  const openVideo = (q) => window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, "_blank", "noopener,noreferrer");
  return (
    <div style={{ padding: "14px 18px 0" }}>
      <div className="display" style={{ fontWeight: 900, fontSize: 26, padding: "0 4px" }}>Grow</div>
      <div style={{ color: C.dim, fontSize: 13.5, marginBottom: 4, padding: "0 4px" }}>Food is half of it. Here's the rest of the playbook.</div>

      <SectionTitle>Growth basics</SectionTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {GROW_BASICS.map((g) => (
          <Card key={g.title} style={{ display: "flex", gap: 13, alignItems: "flex-start" }}>
            <div style={{ fontSize: 26, lineHeight: 1 }}>{g.emoji}</div>
            <div>
              <div className="display" style={{ fontWeight: 800, fontSize: 15 }}>{g.title}</div>
              <div style={{ fontSize: 13, color: C.dim, marginTop: 3, lineHeight: 1.5 }}>{g.text}</div>
            </div>
          </Card>
        ))}
      </div>

      <SectionTitle>Supplements worth taking</SectionTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {GROW_SUPPS.map((s) => (
          <Card key={s.name} style={{ display: "flex", gap: 13, alignItems: "flex-start" }}>
            <div style={{ fontSize: 26, lineHeight: 1 }}>{s.emoji}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <span className="display" style={{ fontWeight: 800, fontSize: 15 }}>{s.name}</span>
                <span className="display" style={{ fontSize: 12, fontWeight: 700, color: C.teal, whiteSpace: "nowrap" }}>{s.dose}</span>
              </div>
              <div style={{ fontSize: 13, color: C.dim, marginTop: 4, lineHeight: 1.5 }}>{s.why}</div>
            </div>
          </Card>
        ))}
      </div>
      <div style={{ fontSize: 11.5, color: C.dimmer, lineHeight: 1.5, margin: "10px 4px 0" }}>
        Supplements support a good diet — they don't replace it. Check with a doctor or sports dietitian before starting anything new.
      </div>

      <SectionTitle>Stretches & mobility</SectionTitle>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {GROW_STRETCHES.map((s) => (
          <Card key={s.name} style={{ display: "flex", gap: 13, alignItems: "flex-start" }}>
            <div style={{ fontSize: 26, lineHeight: 1 }}>{s.emoji}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <span className="display" style={{ fontWeight: 800, fontSize: 15 }}>{s.name}</span>
                <span className="display" style={{ fontSize: 12, fontWeight: 700, color: C.dim, whiteSpace: "nowrap" }}>{s.hold}</span>
              </div>
              <div style={{ fontSize: 13, color: C.dim, marginTop: 4, lineHeight: 1.5 }}>{s.why}</div>
            </div>
          </Card>
        ))}
      </div>

      <SectionTitle>Watch & learn</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, paddingBottom: 8 }}>
        {GROW_VIDEOS.map((v) => (
          <button key={v.title} className="tap" onClick={() => openVideo(v.q)} style={{ textAlign: "left", background: C.card, borderRadius: 18, overflow: "hidden", boxShadow: C.shadow, border: `1px solid ${C.line}` }}>
            <div style={{ height: 86, background: v.color, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
              <div style={{ width: 38, height: 38, borderRadius: "50%", background: "rgba(255,255,255,.92)", display: "flex", alignItems: "center", justifyContent: "center", color: C.ink, fontSize: 15, paddingLeft: 3 }}>▶</div>
            </div>
            <div style={{ padding: "10px 12px 12px" }}>
              <div className="display" style={{ fontWeight: 800, fontSize: 13.5, lineHeight: 1.25 }}>{v.title}</div>
              <div style={{ fontSize: 11.5, color: C.dim, marginTop: 3 }}>{v.sub} · YouTube</div>
            </div>
          </button>
        ))}
      </div>
      <div style={{ height: 8 }} />
    </div>
  );
}

/* ============================================================
   18. COACH (multi-turn chatbot)
   ============================================================ */

const QUICK_PROMPTS = ["Review my last few days", "How's my protein looking?", "Ideas for a high-calorie snack", "Am I eating enough to grow?"];

function Coach({ store, onSend, onClear, busy }) {
  const chat = store.chat;
  const scrollRef = useRef(null);
  const [text, setText] = useState("");

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [chat.length, busy]);

  const send = (msg) => {
    const m = (msg ?? text).trim();
    if (!m || busy) return;
    setText("");
    onSend(m);
  };

  if (!store.apiKey)
    return (
      <div style={{ padding: "14px 18px 0" }}>
        <div className="display" style={{ fontWeight: 900, fontSize: 26, marginBottom: 14, padding: "0 4px" }}>AI Coach</div>
        <Card style={{ textAlign: "center", padding: 28 }}>
          <div style={{ fontSize: 30, marginBottom: 10 }}>🔑</div>
          <div className="display" style={{ fontWeight: 800, fontSize: 17, marginBottom: 6 }}>Add an API key to chat</div>
          <div style={{ color: C.dim, fontSize: 13.5, lineHeight: 1.55 }}>The coach reads your profile and logs and chats through Claude. Add your key in Plan → API key.</div>
        </Card>
      </div>
    );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div style={{ padding: "14px 22px 10px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${C.line}` }}>
        <div>
          <div className="display" style={{ fontWeight: 900, fontSize: 22 }}>AI Coach</div>
          <div style={{ fontSize: 12, color: C.dim }}>Knows your plan & logs · supportive, never restrictive</div>
        </div>
        {chat.length > 0 && <button className="tap" onClick={onClear} style={{ color: C.dim, fontSize: 12.5, fontWeight: 700 }}>Clear</button>}
      </div>

      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "10px 18px 8px", minHeight: 0 }}>
        {!chat.length && (
          <div style={{ padding: "8px 0" }}>
            <Card style={{ fontSize: 14, color: C.ink, lineHeight: 1.55 }}>
              Hey 👋 I'm your RUNWAY coach. I can see your targets, recent meals, supplements and weight trend. Ask me anything about hitting your numbers and fueling growth.
            </Card>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
              {QUICK_PROMPTS.map((q) => (
                <button key={q} className="tap" onClick={() => send(q)} style={{ background: C.card, border: `1.5px solid ${C.line}`, color: C.ink, borderRadius: 999, padding: "9px 14px", fontSize: 13, fontWeight: 600, boxShadow: C.shadow }}>{q}</button>
              ))}
            </div>
          </div>
        )}
        {chat.map((m, i) => <Bubble key={i} role={m.role} content={m.content} />)}
        {busy && (
          <div style={{ display: "flex", justifyContent: "flex-start", margin: "8px 0" }}>
            <div style={{ background: C.card, borderRadius: 18, borderBottomLeftRadius: 6, padding: "14px 18px", boxShadow: C.shadow }}>
              <span className="dots" style={{ color: C.dim, fontSize: 20, letterSpacing: 2 }}>•••</span>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: "10px 16px calc(12px + env(safe-area-inset-bottom))", borderTop: `1px solid ${C.line}`, background: C.card, display: "flex", gap: 10, alignItems: "flex-end" }}>
        <textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Ask your coach…" style={{ ...inputStyle, minHeight: 50, maxHeight: 120, resize: "none", lineHeight: 1.4, paddingTop: 14 }} />
        <button className="tap" onClick={() => send()} disabled={!text.trim() || busy} aria-label="Send" style={{ width: 50, height: 50, borderRadius: 14, flexShrink: 0, background: C.ink, color: "#FFF", fontSize: 20, fontWeight: 900, opacity: !text.trim() || busy ? 0.4 : 1, ...DISPLAY }}>↑</button>
      </div>
    </div>
  );
}

function Bubble({ role, content }) {
  const me = role === "user";
  return (
    <div style={{ display: "flex", justifyContent: me ? "flex-end" : "flex-start", margin: "8px 0" }}>
      <div style={{ maxWidth: "82%", background: me ? C.ink : C.card, color: me ? "#FFF" : C.ink, borderRadius: 18, borderBottomRightRadius: me ? 6 : 18, borderBottomLeftRadius: me ? 18 : 6, padding: "12px 15px", fontSize: 14.5, lineHeight: 1.5, whiteSpace: "pre-wrap", boxShadow: me ? "none" : C.shadow, border: me ? "none" : `1px solid ${C.line}` }}>
        {content}
      </div>
    </div>
  );
}

/* ============================================================
   19. BOTTOM NAV
   ============================================================ */

function BottomNav({ tab, setTab }) {
  const item = (id, label, icon) => {
    const active = tab === id;
    return (
      <button key={id} className="tap" onClick={() => setTab(id)} aria-current={active ? "page" : undefined} style={{ flex: 1, minHeight: 56, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, color: active ? C.ink : C.dimmer }}>
        <span aria-hidden style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 20 }}>{icon(active)}</span>
        <span style={{ fontSize: 10, fontWeight: 700 }}>{label}</span>
      </button>
    );
  };
  return (
    <nav aria-label="Main navigation" style={{ flexShrink: 0, width: "100%", display: "flex", alignItems: "center", justifyContent: "space-around", background: C.card, borderTop: `1px solid ${C.line}`, padding: "8px 8px calc(14px + env(safe-area-inset-bottom))", zIndex: 40, boxShadow: C.shadowUp }}>
      {item("today", "Today", (a) => <span style={{ width: 18, height: 18, borderRadius: 6, background: a ? C.ink : "transparent", border: `2px solid ${a ? C.ink : C.dimmer}` }} />)}
      {item("grow", "Grow", (a) => <span style={{ fontSize: 17, filter: a ? "none" : "grayscale(1) opacity(.5)" }}>🌱</span>)}
      <button className="tap" onClick={() => setTab("add")} aria-label="Add food" style={{ width: 56, height: 56, borderRadius: "50%", background: C.lime, display: "flex", alignItems: "center", justifyContent: "center", marginTop: -24, flexShrink: 0, boxShadow: "0 6px 18px rgba(195,245,60,.55)" }}>
        <span style={{ color: C.limeInk, fontSize: 30, fontWeight: 900, lineHeight: 1, ...DISPLAY, marginTop: -2 }}>＋</span>
      </button>
      {item("coach", "Coach", (a) => <span style={{ width: 18, height: 16, borderRadius: "8px 8px 8px 3px", border: `2.2px solid ${a ? C.ink : C.dimmer}` }} />)}
      {item("plan", "Plan", (a) => (
        <span style={{ display: "flex", gap: 2, alignItems: "flex-end", height: 18 }}>
          {[9, 15, 12].map((h, i) => <span key={i} style={{ width: 3.5, height: h, borderRadius: 2, background: a ? C.ink : C.dimmer }} />)}
        </span>
      ))}
    </nav>
  );
}

/* ============================================================
   20. APP ROOT
   ============================================================ */

export default function App() {
  const [store, setStore] = useState(loadStore);
  const [tab, setTab] = useState("today");
  const [todayKey, setTodayKey] = useState(localDateKey());
  const [result, setResult] = useState(null);
  const [logFood, setLogFood] = useState(null);
  const [editProfile, setEditProfile] = useState(false);
  const [heightQuiz, setHeightQuiz] = useState(false);
  const [coachBusy, setCoachBusy] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  useEffect(() => { saveStore(store); }, [store]);

  useEffect(() => {
    const check = () => { const k = localDateKey(); if (k !== todayKey) setTodayKey(k); };
    const t = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, [todayKey]);

  const dayOf = (s, k) => s.logs[k] || { entries: [], supplements: {} };

  const actions = {
    addEntry: (draft) => {
      const now = new Date();
      const entry = { id: uid("e"), name: draft.name, serving: draft.serving, n: coerceN(draft.n), match: draft.match ?? null, ingredients: draft.ingredients || [], photo: draft.photo || null, at: now.toTimeString().slice(0, 5), meal: mealLabel(now.getHours()) };
      setStore((s) => { const day = dayOf(s, todayKey); return { ...s, logs: { ...s.logs, [todayKey]: { ...day, entries: [...day.entries, entry] } } }; });
      setResult(null);
      setTab("today");
    },
    logSavedFood: (food, count) => {
      const now = new Date();
      const entry = { id: uid("e"), name: food.name, serving: count === 1 ? food.serving : `${count}× ${food.serving}`, n: scaleN(food.n, count), match: null, ingredients: [], photo: null, at: now.toTimeString().slice(0, 5), meal: mealLabel(now.getHours()) };
      setStore((s) => { const day = dayOf(s, todayKey); return { ...s, logs: { ...s.logs, [todayKey]: { ...day, entries: [...day.entries, entry] } } }; });
      setLogFood(null);
      setTab("today");
    },
    deleteEntry: (dateKey, id) =>
      setStore((s) => { const day = dayOf(s, dateKey); return { ...s, logs: { ...s.logs, [dateKey]: { ...day, entries: day.entries.filter((e) => e.id !== id) } } }; }),
    toggleSupp: (key) =>
      setStore((s) => { const day = dayOf(s, todayKey); return { ...s, logs: { ...s.logs, [todayKey]: { ...day, supplements: { ...day.supplements, [key]: !day.supplements?.[key] } } } }; }),
    saveFood: (food) =>
      setStore((s) => { const exists = s.foods.some((f) => f.id === food.id); return { ...s, foods: exists ? s.foods.map((f) => (f.id === food.id ? food : f)) : [...s.foods, food] }; }),
    deleteFood: (id) => setStore((s) => ({ ...s, foods: s.foods.filter((f) => f.id !== id) })),
    logWeight: (kg) => setStore((s) => { const rest = s.weights.filter((w) => w.date !== todayKey); return { ...s, weights: [...rest, { date: todayKey, kg }] }; }),
    logHeight: (cm) => setStore((s) => { const rest = s.heights.filter((h) => h.date !== todayKey); return { ...s, heights: [...rest, { date: todayKey, cm }] }; }),
    saveProfile: (profile) => setStore((s) => ({ ...s, profile: { ...s.profile, ...profile }, targets: computeTargets({ ...s.profile, ...profile }) })),
    saveHeight: (fields) => setStore((s) => ({ ...s, profile: { ...s.profile, ...fields }, heightDone: true })),
    saveKey: (apiKey) => setStore((s) => ({ ...s, apiKey })),
    reset: () => { setStore(JSON.parse(JSON.stringify(DEFAULT_STORE))); setTab("today"); setResult(null); },
    sendCoach: async (msg) => {
      const history = [...store.chat, { role: "user", content: msg }];
      setStore((s) => ({ ...s, chat: history }));
      setCoachBusy(true);
      try {
        const reply = await coachReply({ ...store, chat: history }, history);
        setStore((s) => ({ ...s, chat: [...history, { role: "assistant", content: reply }] }));
      } catch (err) {
        setStore((s) => ({ ...s, chat: [...history, { role: "assistant", content: `⚠️ ${err.message}` }] }));
      } finally {
        setCoachBusy(false);
      }
    },
    clearChat: () => setStore((s) => ({ ...s, chat: [] })),
  };

  const styleTag = (
    <style>{`
      @keyframes spinAnim { to { transform: rotate(360deg); } }
      .spin { animation: spinAnim .8s linear infinite; }
      .tap:active { transform: scale(.97); }
      @keyframes dotsAnim { 0%,80%,100% { opacity:.3 } 40% { opacity:1 } }
      .dots { animation: dotsAnim 1.2s infinite; }
    `}</style>
  );

  if (!store.setup) {
    return (
      <>
        {styleTag}
        <Onboarding onDone={(profile) => setStore((s) => ({ ...s, profile: { ...s.profile, ...profile, createdAt: localDateKey() }, targets: computeTargets(profile), setup: true }))} />
      </>
    );
  }

  // First-run: gate the app behind the height quiz (Taller-style)
  if (!store.heightDone) {
    return (
      <>
        {styleTag}
        <HeightQuiz profile={store.profile} firstRun onComplete={actions.saveHeight} />
      </>
    );
  }

  if (result) {
    const eatenToday = dayTotals(dayOf(store, result.dateKey || todayKey)).calories;
    return (
      <>
        {styleTag}
        <ResultScreen
          draft={result.draft}
          eatenToday={eatenToday}
          goal={store.targets.calories}
          readOnly={result.readOnly}
          onBack={() => setResult(null)}
          onUpdate={(d) => setResult((r) => ({ ...r, draft: d }))}
          onAdd={actions.addEntry}
          onSaveFood={(draft) => { actions.saveFood({ id: uid("f"), name: draft.name, serving: draft.serving, unit: "item", n: coerceN(draft.n) }); setResult(null); setTab("plan"); }}
        />
      </>
    );
  }

  const openEntry = (entry, dateKey) => setResult({ draft: entry, readOnly: true, dateKey: dateKey || todayKey });
  const coachTab = tab === "coach";

  return (
    <>
      {styleTag}
      <div style={{ maxWidth: 430, margin: "0 auto", height: "100dvh", display: "flex", flexDirection: "column", background: C.bg }}>
        {!storage.persistent && !bannerDismissed && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 16px", background: C.carbSoft, borderBottom: `1px solid ${C.line}`, fontSize: 12.5, color: "#92600A" }}>
            <span style={{ flex: 1 }}>Private mode? Your data won't survive closing this tab.</span>
            <button className="tap" onClick={() => setBannerDismissed(true)} aria-label="Dismiss" style={{ color: "#92600A", fontSize: 14, minWidth: 30, minHeight: 30 }}>✕</button>
          </div>
        )}

        <main style={{ flex: 1, minHeight: 0, overflowY: coachTab ? "hidden" : "auto", paddingBottom: coachTab ? 0 : 30, display: "flex", flexDirection: "column" }}>
          {tab === "today" && <Today store={store} todayKey={todayKey} onDelete={(id) => actions.deleteEntry(todayKey, id)} onOpenEntry={(e) => openEntry(e, todayKey)} onToggleSupp={actions.toggleSupp} />}
          {tab === "grow" && <Grow />}
          {tab === "add" && <AddScreen store={store} onResult={(draft) => setResult({ draft, readOnly: false, dateKey: todayKey })} onLogFood={(food) => setLogFood(food)} />}
          {tab === "plan" && <Plan store={store} onLogWeight={actions.logWeight} onLogHeight={actions.logHeight} onSaveKey={actions.saveKey} onEditProfile={() => setEditProfile(true)} onRecalcHeight={() => setHeightQuiz(true)} onReset={actions.reset} onSaveFood={actions.saveFood} onDeleteFood={actions.deleteFood} />}
          {coachTab && <Coach store={store} onSend={actions.sendCoach} onClear={actions.clearChat} busy={coachBusy} />}
        </main>

        <BottomNav tab={tab} setTab={setTab} />
      </div>

      {logFood && <LogFoodSheet food={logFood} onClose={() => setLogFood(null)} onLog={actions.logSavedFood} />}
      {editProfile && <EditProfile profile={store.profile} onClose={() => setEditProfile(false)} onSave={(p) => { actions.saveProfile(p); setEditProfile(false); }} />}
      {heightQuiz && (
        <div style={{ position: "fixed", inset: 0, zIndex: 80, overflowY: "auto", background: C.bg }}>
          <HeightQuiz profile={store.profile} onClose={() => setHeightQuiz(false)} onComplete={(f) => { actions.saveHeight(f); setHeightQuiz(false); }} />
        </div>
      )}
    </>
  );
}
