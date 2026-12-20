# ThreeJSASCIIDesertDunes

**Live demo:** https://desertdunes-three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> Rolling sand dunes drawn in coloured ASCII letters and rendered live with three.js. The wind blows plumes of sand off the crests, the air shimmers in the heat, and now and then a camel caravan walks across the sand.

ThreeJSASCIIDesertDunes is a single-page WebGL piece. Four rows of long, overlapping dunes run back to the horizon. Each dune has a long lit windward slope that rolls over into a sharp crest and a short steep slip face in shadow, and its crest line and shadow curve down toward you. Switch between day, sunset and night: the sun moves across the sky and sinks behind the dunes, and at night the stars come out and the moon lights the sand blue. Switch the wind between calm, a breeze and a sandstorm that hides the far dunes in haze. Click the sand for a gust of wind, or send a caravan of camels with their riders and guide. Every pixel on screen is a letter from a 17-step ASCII ramp.

## Screenshots

![ThreeJSASCIIDesertDunes screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIIDesertDunes screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIIDesertDunes screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIIDesertDunes screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSASCIIDesertDunes screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The sky, the sun, the moon and the dunes are painted by one fragment shader into a small off-screen image with two by three and a half texels per character cell. The stars, the dry grass, the caravan and the flying sand are drawn over it as points in six layers. A full-screen shader then reads each cell's colour, picks a letter by its brightness and draws that letter in the cell's colour. Everything that moves comes from a seeded simulation in plain JavaScript, shared line for line with the terminal version, [PythonASCIIDesertDunesTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIIDesertDunesTerminal), so both show the same desert. There is no model, no texture file, no npm install and no build step.

## Features

- **Dunes**: four overlapping rows, from low pale ones at the horizon to big ones in front, every dune its own width and height. The crest lines and slip-face shadows curve down each dune. The windward slopes are lit, the crests are picked out in bright sand, the lee faces fall into shadow, the troughs are darker, and the nearer dunes carry wind ripples. Far rows fade into the sky.
- **Time of day**: day (the default), sunset and night, blending smoothly from one to the next. By day the sun is high and drifts slowly. At sunset it is low and large, the sky turns orange and purple and the light comes from the side. At night the sun is below the dunes, stars come out and the moon lights the sand blue.
- **Heat shimmer** near the horizon by day, fading out at sunset and night.
- **Wind** in three strengths: calm, a breeze (the default) and a sandstorm. The stronger the wind, the more sand blows off the crests in plumes and the more fine sand flies through the air. In a sandstorm a thick haze hides the far dunes and the sky.
- **Gusts**: click the sand and a gust throws up a cloud of grains there. Near the crests it also lifts plumes of sand off them for a few seconds.
- **The caravan**: a guide on foot with a lantern leads five camels joined by ropes, three with riders and two loaded with a rolled carpet and sacks. They pace across the dunes, and at night the guide's lantern glows. The first caravan sets off after 6 to 12 seconds, then one every 40 to 60 seconds after the last has gone. **Send a caravan** (or `C`) sends one now.
- Tufts of dry grass along the tops of the two nearest rows of dunes, shaded like the sand around them.
- A status line such as `desert dunes · day · breeze · caravan in 12 s · 93 grains in the air`.
- A cell size slider from 4 to 10 pixels: small cells give fine detail, big cells give chunky letters.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- A hamburger button opens the settings: **Time of day**, **Wind**, **Send a caravan**, **Cell size** and **Capture**.
- Keyboard shortcuts: `T` day / sunset / night, `W` calm / breeze / sandstorm, `C` send a caravan, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL options: `?time=sunset` (or `day`, `night`) and `?wind=sandstorm` (or `calm`, `breeze`).
- Reduced-motion support: with `prefers-reduced-motion`, the desert starts paused. Clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIIDesertDunes.git
cd ThreeJSASCIIDesertDunes
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Two passes.** The desert renders into an off-screen target with 2 texels per character cell across and 3.5 down, so a texel is square on screen and round grains stay round. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`. The letter comes from a glyph atlas drawn on a 2D canvas and is tinted with the cell's colour.
- **The dunes.** The view is 60 units tall with the horizon at 30. Each row of dunes is a wave with its own base, height, wavelength and phase, its spacing bent by value noise and each dune's height picked by noise, so no two dunes match. Within each wave the crest sits 72% of the way along: a long windward slope that rolls over into a sharp brink, then a short steep slip face that eases out at its foot. The dunes keep their size, so a wider window shows more of them.
- **Shading.** The shader works out each face's slope a little to either side, so it can tell lit slopes from shaded ones and draw a crest line where the slope changes sign. Below the skyline, each point is shaded from a spot on the skyline that moves sideways with depth along a curve, and the curve's slant and bend change from dune to dune. So the crest lines and slip-face shadows run down toward you in long curves rather than straight bands. Troughs get darker, a nearer dune casts a soft contact shadow on the one behind it, ripples run along the near faces, and the far rows fade into the sky.
- **Time of day.** Every colour (sky, sand, light direction, haze) has a day, a sunset and a night value. The scene blends them by three weights that ease toward the chosen time, so a switch fades over a few seconds. The sun's path and the moon's rise follow the same blend.
- **Six point layers.** Back to front: stars, dry grass, the caravan, sand grains off the crests, fine flying sand, and a soft additive glow for the lantern. All six are rebuilt every frame.
- **Wind and sand.** The wind eases toward its mode and gusts on its own. Grains leave random crests at a rate that grows with the wind, fly downwind and fall back. Fine sand drifts across the whole view, kept low except in a sandstorm.
- **The caravan.** It walks at 2.2 units a second along the top of the middle row of dunes, each foot following the sand, with a pacing gait and ropes that sag between the camels. Any part of it behind a nearer dune is hidden.
- **Heat shimmer.** By day the shader shifts each row near the horizon sideways by a small wave that moves with time.
- **Shared maths.** The shader uses a GLSL port of the simulation's integer hash, value noise and dune ridge, with unsigned 32-bit maths, so the dunes match the terminal version.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the code reach the screen unchanged.
- **Same desert every time.** All placement and every random choice use a seeded generator (mulberry32), so the dunes, the stars and the timings start the same on every load.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2 and GLSL ES 3.00
- `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://desertdunes-three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner; while a recording is running the `● REC` line shares that corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `desertdunes`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
