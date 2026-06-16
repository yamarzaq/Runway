# Plate

An AI calorie cam in the **Midnight** design direction — dark-mode-first, neon
lime accent, softly glowing rings. Snap a meal, get calories + macros instantly.

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:5173. A short first-run setup captures your name and daily
calorie / macro targets (editable any time in the **You** tab).

To test on your phone: `npm run dev -- --host` and open the LAN URL it prints.

## Photo scanning (optional)

The camera scan calls Claude (model `claude-sonnet-4-6`) directly from the
browser. Paste your Anthropic API key in **You → API key** — it's stored only on
your device and sent only to Anthropic. Get one at https://console.anthropic.com.
Manual logging works without a key.

## Screens

- **Home** — calories-left ring, macro bars, today's meal log
- **＋ (capture)** — snap/upload a photo → AI result (name, kcal, macros,
  ingredients, % match) → adjust → add to today; or enter manually
- **Diary** — full meal history grouped by day
- **Trends** — last 14 days of calories vs goal
- **You** — targets, API key, reset

## Layout

All app code is a single self-contained component:
[src/App.jsx](src/App.jsx), organized into commented sections (theme, storage
with in-memory fallback, Claude API layer, the five screens, capture overlay,
bottom nav). Type is Gabarito (display) + Hanken Grotesk (body).

## Deploy (Railway)

`npm run build` outputs static files to `dist/`; `npm start` serves them on
`$PORT` via `serve`. See [railway.json](railway.json). The API key is entered
in-browser, so no server env vars are needed.
