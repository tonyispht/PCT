# CLAUDE.md: map of the PCT game

Pacific Crest Trail hiking game. Three.js, no framework, bundled by esbuild into ONE `index.html` that GitHub Pages serves from the repo root.
Owner: tonyispht. Repo: https://github.com/tonyispht/PCT Playable: https://tonyispht.github.io/PCT/ (always give both links after an update).

## Rules
- `npm install`, `npm run build`, then commit `index.html`, `sw.js`, `offline.json`, `manifest.webmanifest` and `dashboard.html`. `DEV=1 node build.mjs` = readable stack traces, never commit that build.
- **The engine is shared.** `src/` (all but `src/trail/`), `assets/`, `tools/` and `build.mjs` are the same files in the PCT and CDT repos. Change the engine in one, copy it to the other (CDT), rebuild both. Only `src/trail/*`, `data/*`, `worker/`, `assets/icon`, README and this file differ.
- `src/trails.js` (the Choose your trail screen) and `assets/trails/*.jpg` are the same in all FOUR trail games.
- New fields of the hike state `S` need a default in `fresh()` (main.js) or `|| 0` reads. Storage key `pct-hike-v1`; every key starts with `pct-`.
- A Real Hike is on foot; Peaceful Walk may go anywhere (`guideOk()`, `free()`). The leaderboard counts miles walked only.
- When a camp, creek, road or site comes or goes call `world.refresh(pads)`, never `world.reset()`. Anything planted must call `onPad`. Bridge pads stay last in `pads`. Tiny animals stand on `drawnH`.
- Big touch targets: the owner plays on an Android phone.
- Window glass in `build.js` is `K.pane` (or `K.box('pane', ...)`, which makes panes): a box with the pane material drew black squares.

## What makes this the PCT: src/trail/
| File | Holds |
| --- | --- |
| `config.js` | name, links, routes, start dates, warnings, tree line, fire rules, snowmelt, bugs, smoke, crowds, no-pet parks |
| `climate.js`, `country.js` | temperatures, snow line, storms, green-up; rock and soil colours and picture grading by mile |
| `towns.js`, `privies.js` | towns (keys = `towns` miles in data/logistics.json), treats, prices; toilets |
| `stops.js` | famous stops with choices (the fields are explained at the top) |
| `sites.js` | places modelled by hand (`SITES` = where, `BUILD` = how) |
| `fauna.js`, `sounds.js` | herds and small animals, bird calls and beds, by mile, month, hour and habitat |
| `folk.js`, `words.js`, `page.json` | hikers, register notes, talk; accidents, records, ending; title page and credits |
| `scenes.js` | the trailer (`?trailer`) |

## Engine files that differ from the A.T. game
`land.js` (streams `data/land` lidar sections, `data/far`, `data/hz` skyline), `habitat.js` (plants per vegetation class), `vista.js` (far country), `creeks.js` (size by stream order and season, `e.runs()`), `waterside.js` (taps, tanks, caches), `stores.js` (western shops, side streets for towns reached by trail), `shelter.js` (camps), `beast.js`/`small.js`/`tortoise.js` (animals), `sitekit.js` (modelling helpers).

## Data
Built by a pipeline outside the repo from the official line, USGS lidar, 3DEP, NHD, LANDFIRE and USFS species maps, canopy heights, NAIP, NIFC fires, Overture/OSM roads and GNIS names. `data/trail.json` (camps, landmarks, vistas), `logistics.json` (towns; water `[mile, name, source, creek, flow 0 dry 1 seasonal 2 sure, m off]`), `features.json` (bridges, creeks, tread), `roads.json`.

## Server
Live since 2026-12-23. Worker `pacific-crest-trail` (`worker/trail.js` rooms, talk, registers, tracker; `worker/stats.js` `/api/*` visits, pings, events, dashboard, leaderboard), D1 `pacific-crest-trail-db`, Durable Object `TrailRoom`, secret `SALT`, service binding `SHOWCASE` to `ai-showcase-api` (only checks the owner's admin key). Site id `pct`. `BACKEND` in `src/util.js` switches it all. Limits tied to the trail's length: `TRAIL` and `FASTEST` in stats.js, `m >` and the `5e6` metres in trail.js. Changing `worker/` needs a deploy. Never point this game at another game's worker or site id.
Owner tools need `adminKey` in localStorage (shared by all games on tonyispht.github.io): corner chip, dashboard (Shift+D), `dashboard.html`, animal mode, watch and spawn, reported talk.

## Test
`index.html?test` exposes `window.__game` (`at(mile,{hour,yaw,weather})`, `landIn()`, `run(sec)`, `walk(true)`, `trail.fire(point)`, `trail.openTown(e)`, `wildlife.force(yaw, kind)`, `smallWild.add(...)`); `&q=low|med|high|ultra`. `window.__cam = {eye, at}` overrides the camera. Headless Chrome with `--use-angle=swiftshader` renders it.
