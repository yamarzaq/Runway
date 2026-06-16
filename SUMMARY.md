# RUNWAY Development Summary

## Phase 1: Original Build (RUNWAY v1)

**Goal**: Build a nutrition tracker for teenage athletes who are bulking to add muscle and support growth.

**Delivered**:
- Single self-contained React component with 16 commented sections
- **Onboarding flow**: name, age, sex, current/target height/weight, training load (moderate/hard/athlete), bulk style (lean +300 kcal / dirty +500 kcal)
- **Daily plan generation**: Mifflin–St Jeor BMR → TDEE (activity factor) → surplus → macro targets (2.0 g/kg protein, 27% fat floor, carbs fill remainder) → 15 per-sex micronutrient targets
- **Photo logging**: Claude `claude-sonnet-4-6` vision → JSON-only response → defensive parse → editable pre-fill form
- **Manual entry & saved foods**: reusable product library (g/ml/scoop/item serving units), one-tap logging with adjustable servings
- **19-nutrient tracking**: calories, macros (P/C/F), fiber, omega-3, vitamins (D/K/C/A/E/B12), minerals (Ca/Fe/Mg/Zn/Na/K/P)
- **Supplement stack**: Vitamin D3 (25 µg), fish oil (0.6g omega-3), Vitamin K2 (100 µg) — tap checklist, contributions added to daily totals
- **Five screens**:
  - **Today**: tachometer gauge (animated needle, amber→teal at 100%), macro bars, micro grid (% of target, colored by threshold), supplement checklist, daily food log with delete
  - **Add**: Scan (photo) / Manual (blank form) / Saved (one-tap products)
  - **Foods**: saved-product library (edit/delete; past logs unaffected)
  - **Plan**: profile stats, full targets table, timeline to target weight (0.25–0.5 kg/week), weight chart (SVG line + dashed target + trend)
  - **Settings**: API key paste, reset all data
- **Personalized advice**: Claude reads last 7 days + profile, suggests practical tips (never "restrict"), defers medical to doctor/dietitian
- **localStorage persistence**: one key `runway.v1` with in-memory fallback on quota/private-mode fail
- **Design**: dark sport-tech (amber #F5A623 primary, teal #2FD6C3 accent, mono numerals, bottom tab nav, smooth motion)
- **Verification**: onboarding math exact, supplement toggle, one-tap logging, weight re-log overwrites, photo scan error handling, no-key gates, desktop + mobile layouts all pass

---

## Phase 2: Design Direction Selection

**Input**: CalorieApp.zip — three visual directions for an "AI calorie cam":
1. **Crisp** — light, premium wellness (cream cards, soft green ring #10B981)
2. **Midnight** — dark neon lime (#BEF24A accent, glow rings, athletic energy)
3. **Pop** — playful color-blocked (oversized numerals, sticker chips, purple/orange/lime)

All three share: Protein #FF5D3B · Carbs #FFB020 · Fat #5B7CFA, Gabarito (display) + Hanken Grotesk (body).

**User choice**: **Midnight** design direction + match mockups exactly (simpler screens: Home dashboard + AI-result, drop bulking-specific framing).

---

## Phase 3: Design Handoff & Current Intention

The codebase **has been re-skinned to Midnight** (dark #0D0E0B bg, lime #CDFF4A focus, Gabarito/Hanken fonts, same shared protein/carbs/fat colors).

**Current user request** (latest message): 
- **Keep** the title as "RUNWAY" (not "Plate")
- **Keep** the Midnight design
- **Merge** the original RUNWAY feature set back in (bulking onboarding, supplement stack, full 19-nutrient tracking, Plan screen with weight timeline, personalized advice)
- **Add** an AI coach chatbot feature that users can interact with and that remembers conversation context

**Status**: 
- Midnight visual design is in place (colors, fonts, theme)
- Original RUNWAY features are present in the codebase
- **Coach chatbot**: Currently a simple Advice panel; needs to be upgraded to an interactive multi-turn chat where the user can ask follow-ups and the coach maintains context (profile + logs + conversation history)

---

## Architecture Summary

**Stack**: React 18 + Vite, plain JS, no component files — everything in `src/App.jsx`.

**State**: single localStorage key `runway.v1` with:
- `apiKey` (user-pasted, never hardcoded)
- `profile` (onboarding result + createdAt)
- `targets` (computed macros + micros)
- `foods[]` (saved products with snapshots)
- `logs{date → {entries[], supplements{}}}` (daily logs keyed by local date)
- `weights[]` (one per day, sorted, re-log overwrites)

**Storage helper**: try/catch wrap, in-memory fallback if throws (private mode, quota, etc.), `saveStore()` after every mutation.

**Claude integration**: 
- Model: `claude-sonnet-4-6`
- Vision: image downscale/compress → base64 → JSON-only prompt → defensive parse
- Advice: profile + last 7 days → system prompt forbids "restrict" → practical tips
- Gate cards: no key → friendly "add your API key" message for Scan + Advice features

**UI**: inline styles, primitives (Btn, Card, Field, NumInput, Sheet, Spinner), SVG gauge + chart, bottom tab nav, ≥44px touch targets, amber/lime transitions, `:focus-visible` lime outline.

---

## Files

- `package.json` — React 18, Vite, serve, fontsource packages
- `index.html` — viewport meta, Midnight theme-color, root div
- `src/main.jsx` — font imports, React 18 createRoot
- `src/index.css` — reset, dark body, Hanken/Gabarito stacks, lime focus outline, scrollbar hide
- `src/App.jsx` — entire app (2000+ lines, 16 sections)
- `railway.json` — Nixpacks build + start script for Railway deploy
- `.gitignore` — node_modules, dist, .vite, etc.
- `README.md` — quick start, screens overview, photo scanning, deploy notes
- `CLAUDE.md` — this file's sibling, architecture & commands for future Claude instances
- `SUMMARY.md` — this timeline/state document

---

## Next Steps

1. **Upgrade Advice panel → Coach chatbot**:
   - Add a conversation UI (message history, user input field)
   - Store chat messages in state (or localStorage)
   - Each user message → Claude reads profile + logs + **full message history** → responds
   - System prompt same as Advice (supportive, no restriction, defer medical)

2. **Verify all RUNWAY features still work** after any changes to the coach integration.

3. **Deploy to Railway** when ready:
   - `npm run build` → `dist/`
   - `npm start` → `serve -s dist` on `$PORT`
   - User pastes API key in-app (Settings or Coach tab)

---

## Key Decisions

- **Single component** over multiple files: keeps all state + logic in one place, easier to understand flow
- **Inline styles** over CSS modules: no build complexity, co-located with JSX
- **localStorage snapshot model**: entries embed nutrient numbers at log-time, so editing a saved product doesn't rewrite history
- **Local date keys**: never UTC, so user's "yesterday" is always yesterday in their timezone
- **No hardcoded API key**: user pastes, stored in localStorage like other state, never in code/git
- **Defensive JSON parse**: Claude often returns markdown-fenced JSON; slice + coerce robustly
- **Midnight over Crisp**: athlete/energy vibe, better for late-night logging, aligns with RUNWAY's target audience

---

## Verification Checklist (from original build)

- [x] Onboarding math (male/16/175/65/hard/lean → 3,180 kcal / P130 / F95 / C451)
- [x] Supplement toggle (D3 → vitD 125%)
- [x] One-tap logging (Saved tab → total updates)
- [x] Same-day weight re-log (overwrites)
- [x] No-key gate cards (friendly message)
- [x] 401 error (fake key → retry UI)
- [x] Console clean (no errors/warnings)
- [x] Mobile layout (375px, 430px shell, ≥44px inputs)
- [x] Desktop layout (centered, no horizontal scroll)
- [x] Keyboard focus (amber/lime outline on all buttons)
- [x] Storage fallback (in-memory on localStorage throw)
- [x] Persistence (hard refresh survives profile/logs/weights)
- [ ] **Coach chatbot** (pending: multi-turn interactive chat)
