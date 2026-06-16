# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What is RUNWAY?

**RUNWAY** is a mobile-responsive nutrition tracker for teenage athletes who are bulking (building muscle while growing). It uses a clean, light, "funky" aesthetic inspired by **Cronometer + Cal AI** (warm off-white `#F6F6F1` canvas, white rounded cards with soft shadows, near-black ink, lime `#C3F53C` CTA, Gabarito + Hanken Grotesk typography) with full-featured nutrient tracking:

- **Onboarding**: name, age, sex, current stats, **growth profile** (maturation timing, parents' heights, optional bone age & sitting height), target weight, training load, bulk style → daily plan via Mifflin–St Jeor BMR + TDEE surplus, plus a **genetic height potential** prediction
- **Genetic height potential**: `predictHeight()` blends skeletal age (bone age or maturation-timing nudge) × %-of-adult-height attained, mid-parental height, and leg/sitting-height proportions, floored at the latest logged height — so the predicted range climbs as the athlete actually grows. Height is **tracked** (not goal-set) alongside weight in Plan → Progress, with growth-velocity (cm/yr) feedback.
- **Photo logging**: take/upload food photos → Claude API estimates calories/macros/micros → editable form → log
- **Manual & saved foods**: reusable product library with exact numbers and serving units (g/ml/scoop/item)
- **Supplement tracking**: D3/fish oil/K2 checklist that adds to daily totals
- **Full nutrition model**: 19 nutrients (calories, protein, carbs, fat, fiber, omega-3, vitamins D/K/C/A/E/B12, minerals Ca/Fe/Mg/Zn/Na/K/P)
- **Six sections**: Today (Cal-AI calorie ring + macro rings, supplement stack, Cronometer-style nutrient breakdown showing **consumed / target** per nutrient, food log) · Add (Scan/Manual/Saved) · Grow (growth basics, supplements to take, stretches & mobility, video links) · Coach (interactive multi-turn AI chatbot) · Plan (stats, targets, weight timeline + chart, saved-foods manager, API key, reset). Bottom nav: Today · Grow · ＋Add · Coach · Plan.
- **Personalized advice**: Claude reads logs + profile, suggests practical guidance (e.g., "protein's 30g under target")

## Key Architecture

**Single React component** (`src/App.jsx`, ~2000+ lines) organized into sections:
1. **Constants & theme** — Midnight colors, mono numerals, Gabarito/Hanken stacks
2. **Nutrient model** — 19-item NUTRIENTS array (key, label, unit, group, decimal places), reused everywhere
3. **Nutrition math** — Mifflin–St Jeor BMR, ACTIVITY multipliers (1.55/1.725/1.9), surplus targets, per-sex micronutrient RDAs
4. **Storage** — localStorage wrapper with in-memory fallback (no key stored in code; user pastes in app)
5. **Claude API layer** — `callClaude()` for vision + advice, `scanFood()` defensive JSON parse, `getAdvice()` system prompt focused on "fuel growth, never restrict"
6. **UI primitives** — Btn, Card, Field, TextInput, NumInput, RadioCards, Sheet, Spinner, styled inline
7. **Visualizations** — SVG tachometer gauge, macro bars, micro grid (15 cells, % of target), weight trend chart (polyline + target dashed line)
8. **Screens** — Onboarding (4 steps, live preview), Today, Add (tabs), Foods, Plan, [Coach chat — pending]
9. **Storage model** — Single key `runway.v1` with profile, targets, foods[], logs{date→entries+supplements}, weights[]

**Data model**: entries embed nutrient snapshots; supplements are a per-day boolean map (never log entries, so toggling doesn't affect past logs). Dates use local time (`localDateKey()`), not UTC.

**No external dependencies beyond React + react-dom + Vite** (and font packages if using variable fonts). CSS is inline or in index.css only.

## Commands

```bash
npm install              # Install deps (React, react-dom, serve, fontsource packages)
npm run dev             # Vite dev server, hot reload, port 5173
npm run build           # Build to dist/ (192 KB JS, 61 KB gzipped)
npm start               # Serve dist/ on $PORT (used by Railway)
npm run preview         # Preview built app locally
```

## Fonts & Colors

**Typography**: Gabarito (display, weights 500–900) + Hanken Grotesk Variable (body, weights 400–800). Loaded via `@fontsource-variable/` packages in `src/main.jsx`.

**Light palette** (Cronometer/Cal-AI inspired, in the `C` token object at the top of `App.jsx`):
- Canvas: `#F6F6F1` (warm off-white) · Cards: `#FFFFFF` with `0 2px 16px rgba(20,22,15,.06)` shadow
- Ink (text/near-black rings): `#16170F` · Dim: `#6E7264`
- Lime CTA: `#C3F53C` on dark ink text (`#1B2400`)
- Protein `#FF6B5C` · Carbs `#F5A623` · Fat `#6C8BFF` · Good/teal `#22C55E`/`#14B8A6` · Vitamins violet `#A855F7`
- The calorie hero is a clean Cal-AI ring (remaining in center), **not** the old tachometer. The Cronometer breakdown (`NutrientBreakdown`) shows every nutrient as `consumed / target unit` + % with a colored bar, grouped Energy&Macros / Vitamins / Minerals.

## Claude API Integration

**Model**: `claude-sonnet-4-6` (one `const MODEL` at the top of App.jsx).

**Vision** (Scan tab): image → base64 JPEG (downscaled to 1024px max, compressed q0.8–0.55) → Claude estimates nutrition as JSON-only response → defensive parse (strip fences, slice first `{` to last `}`, Number coerce, zero missing) → pre-fill form.

**Advice** (Coach): reads profile + last 7 days of logs, asks Claude for 3–5 practical tips, system prompt explicitly forbids "restrict/cut/megadose" and defers medical concerns to doctor/dietitian.

**No hardcoded key**: app shows "add key in Settings" gate if empty; key stored in localStorage with other state; fetch headers include `x-api-key` + `anthropic-version: 2023-06-01` + `anthropic-dangerous-direct-browser-access: true`.

## AI Coach (done)

- **Coach screen** (`Coach` component): interactive multi-turn chat. Conversation history persists in `store.chat`. Each turn, `coachReply()` rebuilds a live context block (`coachContext()` — profile, targets, last 7 logged days, weight log) and prepends it to `COACH_SYSTEM` (supportive, never restrict/megadose, defer medical). Quick-prompt chips seed the first message; key-gate card when no API key. Enter-to-send (Shift+Enter newline).

## Deploy (Railway)

Build: `npm run build` outputs to `dist/`.  
Start: `npm start` → `serve -s dist` on `$PORT`.  
See [railway.json](railway.json).

The API key is entered in-browser (no env vars needed server-side). All state persists in localStorage client-side.

## Testing / Verification

1. **Math**: male/16/175cm/65kg/hard/lean onboarding should preview exactly 3,180 kcal / P130 / F95 / C451.
2. **Photo scan**: paste real Anthropic key in Settings, snap a photo, confirm editable prefill and parse robustness.
3. **Supplements**: toggle D3 and watch vitD micro cell jump to 167% (25/15 µg) → teal, then toggle back.
4. **One-tap logging**: Saved tab, pick a product, adjust serving count, Log button → back to Today with totals updated.
5. **Weight chart**: log weights on two days, confirm chart line + dashed target line + timeline weeks calculation.
6. **Mobile layout**: DevTools 375px or 430px max → no horizontal scroll, ≥44px touch targets, one-handed reachable.
7. **Storage fallback**: simulate localStorage.setItem throw → app boots with banner, works in-memory for session.
