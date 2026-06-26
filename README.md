# FlexTrack Dashboard

**Live → [Kushal-Chandar.github.io/Flextrack-Aarush-Demo](https://Kushal-Chandar.github.io/Flextrack-Aarush-Demo)**

React 18 + Vite dashboard for the FlexTrack knee-angle system.

## Dev

```bash
nvm use lts/iron
npm install
npm run dev     # localhost:5173
npm test        # Vitest
```

## Deploy

Only `dashboard/` is pushed to GitHub via git subtree (see root README). From the repo root:

```bash
# push source code
git subtree push --prefix=dashboard origin master

# push built site to gh-pages branch
cd dashboard && npm run deploy
```

## Production build

`npm run build` uses `vite-plugin-singlefile` — outputs a single `index.html` with all JS/CSS inlined (<200 KB gzip). Suitable for direct flash to ESP32-S3 LittleFS.

## WebSocket protocol

Connect to `ws://flextrack.local/ws`. Expected packet:

```json
{ "t": 12345, "a": 87.3, "qt": [i, j, k, r], "qs": [i, j, k, r] }
```

- `t` — timestamp ms
- `a` — knee flexion angle °
- `qt` / `qs` — thigh / shank quaternion (GAME_ROTATION_VECTOR)

Toggle SIM ↔ LIVE in the top bar. LIVE mode activates the WebSocket; SIM runs a 50 Hz noise+spike simulator locally.
