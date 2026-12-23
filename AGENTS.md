# ThreeJSASCIIDesertDunes Repository Instructions

## Scope

ThreeJSASCIIDesertDunes is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The simulation lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIIDesertDunesTerminal/desert_dunes.py`) is a line-for-line port with the same constants, `rng`, `hash2`, `vnoise`, `ridge`, emitters, step order and order of random draws; keep the two in step.
- The view is `WORLD_H` = 60 units tall with y up from the bottom edge and the horizon at `HORIZON` = 30; x runs across and the view is `Wu` = 60 × aspect wide. The dunes keep their size, so a wider view shows more of them. A resize that changes the aspect starts the desert again.
- Dunes: four overlapping rows in `LAYERS`, far to near (the far ones low, small and pale in the haze), each `[base, height, wavelength, phase, depth scale, fade into the sky, share of the wind haze]`. `ridge(i, x)` is a wave whose spacing is bent by value noise, with its crest at `CREST` = 0.72 of each wave: a long windward slope that rolls over into a sharp brink (`s²(3 - 2s)(0.75 + 0.25s)`, s = p / C) and a steep slip face that eases out at its foot (`(1 - (p - C) / (1 - C))^1.7`). Each dune's height comes from noise on its wave number, between 0.45 and 1.25 times the row's height. `makeSim` fills ridge tables every `RSTEP` = 0.1 units from `RX0` = -12, read through `rAt`. Crests (`sim.crests`, `[row, x, y]`) are local high points of the tables that no nearer row hides.
- Time of day: `day` (default), `sunset` or `night`. `sim.tod` eases toward the chosen time and `todW` turns it into three weights that always add up to 1; every colour (`SKY_T`, `SKY_M`, `SKY_H`, `SAND_LIT`, `SAND_SHADE`, `LIGHT`, `HAZEC`) is blended by them. `skyBodies` gives the sun (high and drifting on a 300 s cycle by day, low and large at sunset, below the dunes at night) and the moon (up at night). Heat shimmer (`SHIMMER` = 0.45 units) shifts rows near the horizon by day only.
- Wind: `calm`, `breeze` (default) or `sandstorm` (`WIND` = wind speed, haze, fine sand: 1.2 / 0.04 / 0, 4.5 / 0.16 / 160, 13 / 0.88 / 900). Wind, haze and the amount of fine sand ease toward the mode, and the wind gusts on its own. Grains leave random crests at `PLUME_RATE` × (wind − `PLUME_MIN`) a second, at most `MAX_GRAINS` = 1600 in the air. Fine sand starts low, drifts with the wind and comes back in at the left; it is drawn only below a height that rises with the wind.
- A click is `poke(x, y)`: `GUST_GRAINS` = 160 grains burst out at the click, and for `GUST_T` = 3 s the crests within `GUST_R` = 16 units lift extra plumes at up to `GUST_RATE` = 60 grains a second. It returns "a gust lifts sand off the crests" or, with no crest near, "a gust sweeps the sand".
- The caravan: a guide on foot with a lantern and `CAMELS` = 5 camels joined by sagging ropes, riders on camels 1, 3 and 5 (`RIDERS`) and loads on the others, drawn at `CAR_S` = 1.15 times base size. It walks along the top of row `CAR_LAYER` = 2 at `CAR_SPEED` = 2.2 units a second with a pacing gait. The first sets off after 6-12 s (`CAR_FIRST`); after one has gone the next is due in 40-60 s (`CAR_GAP`). `sendCaravan` (C, or the panel button) sends one now and returns "a caravan sets off", or "the caravan is already crossing" and changes nothing. Points behind a nearer dune are skipped. At night the lantern glows.
- Rendering is two passes, like the ASCII koi pond. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: the dune shader (sky, sun and moon, the four rows with lit and shaded faces, crest lines, troughs, contact shadows, ripples `RIP`, fade into the sky, heat shimmer, wind haze), then six point layers: 0 stars, 1 dry grass, 2 the caravan, 3 sand grains (round), 4 fine flying sand (round), 5 additive glow. All six are rebuilt every frame (`emitDynamic`). Every layer must fit its `LAYER_MAX` buffer; `sim-check` checks this. The shader uses a GLSL port of `hash2`, `vnoise` and `ridge` with unsigned 32-bit maths, and `faceX`. Below the skyline, a point d units down is shaded from the skyline at `faceX(i, x, d)`, an offset that grows with d along a curve whose slant and bend come from noise, so crest lines and slip-face shadows curve down each dune instead of running as straight diagonals. `faceX` sits in the SIM block so the terminal version can share it. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- The shaders are GLSL ES 3.00 (three.js r170 prepends `#version 300 es` to a `ShaderMaterial`). Do not name a variable `half` or another reserved word.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours.
- Keys: `T` day / sunset / night, `W` calm / breeze / sandstorm, `C` send a caravan, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Keys and the panel (Time of day, Wind, Send a caravan, Cell size, Capture) change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL options `time` (`day`, `sunset`, `night`) and `wind` (`calm`, `breeze`, `sandstorm`) pick the start.
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel` and `.nogl` set `display: grid`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__dunes` test hook (`state`, `sim`, `setTime`, `setWind`, `poke`, `sendCaravan`, `grid`, `drawAt`). `drawAt(t)` restarts the desert, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `desertdunes`, localStorage key `desertdunes-visit-day`) and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciidesertdunes-check.mjs && node --check /tmp/asciidesertdunes-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, dune ridges and crests, time of day, wind modes, gusts, caravan crossing, drawing fits LAYER_MAX, status
node control-sim.mjs    # exit 1: same check with the caravan button broken so sending a caravan never brings it sooner
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
