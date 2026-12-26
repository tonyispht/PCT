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
| `gods.js` | the Bridge of the Gods (2026-12-25, from the owner's photos and its real measures): trusses, grate deck, gate, piers, signs, slow cars. `bridges.js` gives only its walkable level (type 12 + deck 2 = modelled by hand); the deck line here must match the one there (+0.145). See-through parts draw after the river (renderOrder 8, 9) |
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

## Hiker wardrobe (2026-12-23)
- Hair, beards, brows, lashes, clothes, shoes, hats, glasses, jewellery and photo skins come from the **MakeHuman asset packs** (CC0 / CC-BY; credits in `CREDITS-PEOPLE.md`, `assets/people/credits.json` and in the creator on the Hikers tab). **Keep those credits**: CC-BY needs them.
- `src/people/wardrobe.json` = the catalogue (id = slot letter + key: `h-` hair, `b-` beard, `t-` top, `p-` bottoms, `s-` shoes, `c-` hat, `g-` glasses, `j-` jewellery, `e-` brows, `l-` lashes; the part after the dash is what a look stores, e.g. `top.kind = 'work'`). `src/people/wardrobe.js` loads `assets/people/<id>.bin` + webp on demand and places them: every vertex follows up to 4 body vertices, so an item fits any body, age and face. `FROM` = items made by trimming or stretching another one. `GROWN` = plainer cousin worn under 18 instead of tight or short things.
- `src/people/dress.js`: `Layers.fit` lays clothes over each other (thickness per body vertex), trims (`trimOf`), second colours (`twoTone`), printed patterns, `clothMat` (**one shader for every garment**; features are uniforms, so a new hiker never compiles anything), `fitHair`/`fitBeard` (lies on head, shoulders, collar; cut under hats by `hatLine`). `src/people/skin.js` = photo skins in any tone, eyes, stubble, make-up.
- `person.js` builds from what has loaded and falls back to the older clothes cut from the body (`classic()` in looks.js) for what has not; `dressLater` rebuilds the same Person in place when the files arrive (`p.onbuild` is called after). Wait for clothes first with `prepare(look)` / `ready(look)`; `opts.div` 1/2/4 = picture size (main player 1, others 2), `opts.skinDiv` the same for skin, `opts.once` = never rebuild (crowd photographs).
- Old saves, exports and other players' looks: `modernise(look)` in looks.js turns old names into the nearest new ones; `importBuild` checks every field, so **a new look field must be added there**.
- The creator shows pictures from `assets/people/thumbs.webp` + `src/people/thumbs.json`. After adding an item or a preset: `tools/wardrobe/lab/thumbs.sh` (needs Chrome and playwright, about 2 minutes), then `npm run build`.
- Add an item: a line in `tools/wardrobe/items.py`, then `python3 -I tools/wardrobe/build.py <makehuman/data> <unpacked packs> . <folder with node_modules/meshoptimizer> <id>`, `credits.py`, thumbs, build. `lab/` is a photo studio for looking at hikers without the game (`lab/shot.py`, `looks.js`, `fuzz.js` = random mixes, must report `bad: []`).
- The same files serve all four trail games (Appalachian, Florida, PCT, CDT): change them here first, then copy `src/people/`, `assets/people/`, `tools/wardrobe/` and `CREDITS-PEOPLE.md`.

## One hiker for all four trails (2026-12-23)
- `src/myhiker.js` (same file in all four games) keeps `localStorage['trails-hiker'] = { look, name, from, t }`. `wearHiker` runs at boot (and on `storage` / `pageshow`) and puts on the newest one; `shareHiker` runs after the creator and the quick-start picker. `S.lookT` = version worn, `S.ownHiker` = 1 when the player unticked "Same hiker on all four trails" in the creator. Weight loss in a Real Hike is never shared.
- Keep `src/people/` the same in every game (only `anim.js` differs in the A.T. game), or the shared hiker looks different from trail to trail.
- Change trail: anything with `data-trails` opens the picker (`pickTrail` in main.js). It is on the title page, at the top of the ☰ menu, on the map and on the plan sheet.

## Plants: how they come and go without popping (2026-12-23)
This replaces anything older above about plant levels, `lod`, `ground` and automatic graphics.
- One plant is grown mesh level 0, then level 1, then a picture (card). **Level 1 is cut from level 0** (`thinned()` in `flora.js`, attribute `aGrow`: root xyz, w = how much a kept spray grows, negative = this one shrinks away), so the change is a slow morph. Never model a separate level 1.
- `aLod.y`: positive = next level takes over, negative = the picture takes over, 1000+ = shrinks away at the edge, 2000+ = ground cover that shrinks at the edge of the ground ring (`LOD_V` in `materials.js`). Every plant has its own hand-over distance from its stagger hash (`WS` = 7 numbers per plant, the last is the hash).
- Pictures (`bakeTrees`, `impostorMaterial`): premultiplied, normal in rg, crown shade in b, wood flag in a. `iB.w` = that plant's hand-over distance; negative = far woods. Every tree and shrub needs a picture, or it vanishes at the edge. Snow on a card turns off its leaf glow (`snw`).
- `world.js`: `OUT` = 3 rings of picture-only chunks outside the grown ones (`buildOuter`, `cards`). They use the same positions as the grown chunks, so a picture and its tree are the same tree. Distant land and far woods are built in slices (`midJob`, `work(ms)`); do not build them in one go.
- Automatic graphics: `watchPerf` lowers resolution first, then the level; `climb` raises the level at the **next start** only (`cfg.nextQ`), and `cfg.tooMuch` keeps a level that failed away for a week. `cfg.gfx = 2` = this device has been judged with the new plants.
- Checking: film a slow straight walk at fixed steps and compare neighbouring frames; look at Low as well as High, and at snow and autumn.

## Backup: a code or a file that moves a hiker to another device (2026-12-23)
- `src/backup.js` (same file in all four games): `gather` collects `trails-hiker`, `trails-done` and each `<id>-hike-v1` (plus the leaderboard's `<id>-visitor`, because the board ignores a hiker that comes from another browser); `toCode` / `read` / `load`. Opened by anything with `data-backup` (title page, ☰). No server.
- **`read()` trusts nothing**: looks go through `importBuild`, strings lose `<`, `>` and `"`, photos must be real image data. A new kind of text shown with innerHTML is covered as long as it lives in `S`. **Never put `adminKey` in a backup.** Graphics settings (`DEVICE`) stay with the device.
- While a backup is being loaded `frozen` in main.js stops `save()`, then the page reloads; other open tabs reload too (`BACKUP_KEY`). What was replaced waits in `trails-undo`.
- Format changes: raise `v` and keep reading the old one, since players keep old codes.

## Camping anywhere (same `src/wildcamp.js` and `src/bed.js` in all four games)
- ⛺ (`makeCamp` in main.js) shows off the trail, and on it in the evening or when tired; also in the menu. `tentSpot` wants level, dry ground clear of trunks, roads and the path; `hammockSpot` wants two live trunks 2.9 to 8.5 m apart (shallow water under it is fine). Refusals say why, and point to the nearest hammock trees.
- The camp is an `active` object like a shelter, with `wild: true`; the shelter that was standing waits in `kept`. `strikeCamp` packs up and brings it back. `clears` (world.js) keeps brush away without moving the ground or the trees.
- `bed.js`: kinds (tent, hammock, tarp, bivy, cowboy), styles, colours, models, the picker with its preview (drawn by the game's own renderer into a canvas) and `bedNight` (rain, cold). Saved in `S.bed` and in localStorage `trail-camp-style`, shared by all trails. Peaceful Walk: any kind. Real Hike: the shelter in the pack, or cowboy camping.
- Test: `__game.probe.makeCamp()`, `probe.camp()`, `probe.spot(kind, metres)`, `probe.trees(x, z, r)`.

## Miles or kilometres, pounds or kilograms (2026-12-24)
- `src/units.js` (same file in all four games; the choice is shared in `localStorage['trails-units']`, set in ☰). The game always thinks, saves and posts in miles, feet, lb, oz and °F: **never store a converted number**. `watchUnits()` rewrites every text on the page as it appears (`say()`), so write new texts in US units with number and unit in one string: `12.3 mi`, `mile 812.4`, `8 lb`, `1,200 ft`, `70°F`.
- Needs a hand only where number and unit are apart: pictures (`say(...)` in `fillText`), headings with bare numbers (`per('mi')`, `unit('mi')`, `pair(v, 'miles walked')`), inputs (convert in and out, see `gearui.js`, planner). "Mile 5 Camp" is a name and stays. `data-raw` on an element = leave alone. Signs in the world stay in miles.
- First visit: metric outside the United States by time zone, then language.
- **Clock**: time of day, length of a day and time standing still can be set on a Peaceful Walk only (`clockFree()` in main.js). On a Real Hike the clock runs in real time (times the viewing speed) standing as well as walking (`DAY_LEN` = 1440, 2026-12-26, a player's report; it used to run a 24-minute day while standing). Time passes faster only by camping, resting, eating and other choices that skip hours.

## Birds and the flying stick (2026-12-24, from the A.T. game)
- Same files as the A.T. game: `src/birds.js` (11 birds), `src/flight.js` (ground, fly, land, perch), `tools/foundry/birdcalls.py` and the calls `assets/snd/{aeagle,aredtail,aperegrine,agreathorn,abarnowl,acardinal}.mp3` (synthesised). The A.T. repo's CLAUDE.md ("Birds") explains them. Fix one there first, then copy.
- main.js: `flight`, `flyTick`, `takeOff`, `backToPath`, `farOut`. A bird goes anywhere on the map; `S.s` is always the nearest point of the trail, and the frame is laid again round it (`D.setFrameAt`).
- **Flying stick** (`stick`, `#stick`; owner's wish): comes up under the thumb beside or below the round buttons, never above the highest one (`stickTop()`, 2026-12-25, owner's wish): above that line is for looking round and tapping branches, and the ring never climbs over it. Up climbs, down dives. A quick tap there still picks a branch.
- Branches: `perch` points in `flora.js`, placed by `world.perches(x, z, r)`. A new tree shape needs its own `perch` list on its first Builder, or no bird can land on it.
- No worker change: height travels as `v`, poses 5 fly, 6 soar, 7 perch.
- Wild birds: `src/raptors.js`; which ones, where and when is `BIRDS_SKY`, `BIRDS_TREE`, `BIRD_FACT` in `src/trail/fauna.js`.
- Beyond the 22 m land data a bird sees the 110 m map: `farHab`, `farCanopy` and `rgbFar` (colour from the aerial picture) in `land.js`, used by `landColor`, `wild` and `buildChunk0`.

## Saving when storage is full, and hiking partners (2026-12-24, same as in the Appalachian game)
- `src/store.js`: map copies (`osm1:*`) are capped, and anything that matters is written through `keep()`, which makes room when the storage shared by all four games is full. Never `setItem` inside an empty catch. `save()` warns when it fails and also runs when the page is hidden.
- Partners (`moments.js`): keep pace by moving as far as you do; tap them, or 🎒 > 🤝 Hiking partners, to part ways.

## Hikers from Born To Live (2026-12-24, live)
- The owner's character game (repo tonyispht/BornToLive) and this game share the MakeHuman body, so its characters, sliders, skin, clothes and codes work here. Left out on purpose: its horns and its backpacks. The trail walk, poles and packs stay this game's own.
- `look` fields (all optional, checked in `importBuild`): `sculpt` (180 sliders, `sculpt.js`, `data/sculpt.bin`), `body` (exact build), `lines`, `sk` (finer skin, `cleanSkin`), `pose`/`phys` (`pose.js`), `nails`, `hip`, and on clothes `amt` (dye strength), `gloss`, `loose`, `ps` (print size); hair `tip tipAt streakC streakA shine wide deep up`. Hikers without them look exactly as before.
- `fineskin.js`: skin painted in a small WebGL studio of its own into two pictures (three with glow or metal), only for the hiker you look at closely (`div` 1, `skinRes` >= 1024, 18+); Low and other people use the old skin. `refine.js` rounds the body off on High and Ultra.
- `borncloth.js`: that game's cloth shader (prints, denim, zips, frayed hems) from `aRE` = place on the neutral body in decimetres + distance to the hem. Used by items with `born` or `fine`, and for `b-*` prints on anything. Clothes cut from the body: `tools/wardrobe/cutset.py` + `cuts.json`, then `build.py`; `dress.js` pulls them taut on each body.
- `ITEMS[id].whole` = no bottoms under it, `under` = swimwear and underwear, `skirt`, `cover` 1/2 = hides hair / hair and beard. `GROWN` swaps every close-fitting piece for a plain one under 18, and `wants()` never leaves anyone undressed. Keep both.
- `fromBornToLive` reads a character code (creator > Hikers > paste). Presets in `bornlooks.json`: Tony, Solar Flare and six starting looks.
- Creator layout: ready-made hikers, import/export and credits are the **Hikers tab** (`.ready`). Never put a fixed-height block above the sliders: it squeezed them to a sliver on phones. Head, tabs and foot are `flex:none`; only `.body`/`.ready` give way.
- **Backpacks** (`dressPack` in pack.js): `look.pack` = `model` (`PACK_MODELS`), `size`, `pat`/`pat2` (`PACK_PATS`), `color accent strap net roll bottle pole`. Looks only; weight and room stay with the gear list. The pictures in the Pack tab are taken live (`packPic`). "No poles" also unticks the poles in the gear list (`look.pack.poles = 'none'` tells other players).
- The headlamp is worn only while it is lit (`player.lampOn`).
- **Black square on the screen = one not-a-number pixel spread by the glow.** Sources: a zero normal (`normals()` in wardrobe.js now borrows from its neighbours), `pow()` of a negative number in a shader (write x*x). `sane()` in post.js keeps any that slip through out of the blurs.
- **Buttons** (2026-12-24): ⛺ `#tentBtn` shows at any time of day, on and off the trail (hidden only while swimming, watching or being an animal). `#lastBeast` beside the developer's mile buttons (needs `adminKey`): one tap becomes the last animal chosen (`localStorage['trails-last-animal']`, shared by all four games), one more tap is yourself again; `quickBeast`/`paintQuick` in hikers.js.
- **New version notice** (2026-12-24): `src/newver.js` (same file in all four games). An open game reads the version in `sw.js` a minute after start, every 5 minutes and when the player comes back to it; if it is newer than its own `<meta name="game-version">`, `#newVer` offers Refresh (saves, fetches the new page, then reloads) or ✕ (asks again in 30 minutes). It never reloads by itself. Nothing to do on a release: `npm run build` stamps both.
- **Walking is ◀ ▶ and the Walk / Run buttons. A touch stick for walking was tried on 2026-12-24 and the owner had it taken out the same evening: do not bring it back.** The stick is for flying birds only; it comes up only below the top of the round buttons (`stickTop()`), and rests in the middle.
- **Two fingers**: phones send no click for a second finger while the first is down; the `second` block in main.js clicks the button instead (a bird's call while steering, 📷 while holding ◀). Test touch with CDP `Input.dispatchTouchEvent`, where `touchEnd` lists the fingers that lift.
- **Lower half of the screen**: one block of page.html ("where things are on the lower half") with `--b`, `--up`, `--r`, `--a`. Check foot, woods, animal and bird, upright and sideways, for overlaps when adding a button.
- Walk: feet match the ground at walking speeds (1.0 +- 0.05); short legs take a slightly longer stride (`sqrt(0.96 / leg)` in anim.js). A frame may be up to 0.1 s long, so down to 10 frames a second nothing goes into slow motion.
- **Speed on slopes** (2026-12-24): `tobler(g)` in main.js is gentler than the textbook (10% up = 83% of flat speed, 20% = 68%, 30% = 57%); the owner found climbs too slow. Running loses less uphill too.
- **Hair and cloth movement** (`people/physics.js`, 2026-12-24): wardrobe hair is weighted by its distance from the skull (what lies on the head is held, what hangs is free), ripples with speed and swings only a little towards the body. `flag` = loose hanging pieces such as the hip bandana. Measure and film it before changing gains: about 5-9 cm at the tips.
- **Start hiking / Done stay in sight**: `.gobar` in `#sheet` (and a `.choices` with a single button at the end) sticks to the bottom of the panel. The way on must never need scrolling: use it for any new long panel.
- **Keep the middle of the screen clear in flight**: name pill and height tag sit at the top, ↩ Trail above the left buttons (`body.air` rules at the end of page.html). Never put anything over the bird.
- **`s` is not evenly spaced on the ground** (2026-12-24): use `D.stretchAt(s)` (real metres per metre of `s`, 0.12 to 3) when moving anything along the trail; `D.gradeAt` already allows for it. Without it the hiker shot off Springer at 3.6 m/s and then crawled.
- **You sleep in what you carry** (2026-12-25, owner's wish; replaces "Peaceful Walk: any kind" above): `Gear.shelters(S)` = the shelter on the list + `gear.shelter.more` (carried too, weight counts). The camp menu offers only those; cowboy camping only with none, or where none will go up. Real Hike: locked after the start, changed in any town through `src/sheltershop.js` (same file in all four games; outfitter or mail, swap / carry both / send home). Peaceful Walk: change it in the pack any time.
- **Camp camera** (2026-12-25): `campCam()` in main.js looks at the whole camp from outside (`active.orbit` = centre, half width, best side; made by wildcamp.js, or by `campOrbit()` for shelters). Drag goes round, pinch or wheel zooms (`ccam.zoom`). `SEE.uSee` 3.4 opens a wide hole in the leaves in between. You are drawn at camp until you lie down (`campSeat()` at a shelter's fire).
- **Alpha in the scene picture marks water** (`s0.a` above 1.95 in post.js = reflection). Additive things that overlap (flames, glows) must write alpha 0 with `premultipliedAlpha: true`, or a square of reflection shows up in them.
- **Sitting at camp** (2026-12-25): `src/sitting.js` (same file in all four games) = `seatLog`, `holdMug`. At camp `player.stow(true)` takes off pack, straps and poles; in mode `camp` you sit on the log (`active.seat` at a wild camp, `campSeat()` at a shelter), with a mug while eating. Most hikers round a shelter fire sit too (`o.sits` in social.js). People are reused as passers-by, so `dispose()` must give them their packs back.

## Trail names and problem reports (2026-12-25, same files in all four games)
- **Every hiker needs a trail name typed by the player** (owner's rule): `src/trailname.js`. No random names, no dice, no "Wanderer". `nameProblem` also turns down the names the games used to hand out (`OLD`), so an old hiker called Marmot is asked for a new name at the next Continue (`named`). Never fill in a name for a player. `?test` skips this; add `&names` to test it.
- **Report a problem** (`src/report.js`): 🐞 on the title page and in ☰ (anything with `data-report`). The picture is taken as the menu opens (`report.snap()`), the player can circle something, use a picture of their own, or send none. `info()` in main.js = the facts that go along: **anything added there must also be listed under "What gets sent"** in report.js. Reports that cannot be sent wait in IndexedDB `trails-reports`.
- Server: `POST /api/report` and owner-only `/api/admin/reports`, `/reports/image`, `/reports/set`; tables `gp_reports`, `gp_report_img` make themselves. In `worker/stats.js` (`submitReport`, `ownerReports`). Limits: 10 a day per address, 200 a day per game, newest 400 pictures kept, 10 alerts an hour. The same block of code is in all four servers. Phone alerts all go through the AI Showcase worker (ntfy); the other three ask it over the service binding with the host name `alert.internal`.
- Inbox: all-trails dashboard (AppalachianTrail repo, `src/alltrails/`). "Go there" opens the game with `#report=mile,hour,weather,label`: a sandbox visit for the owner, also from a Real Hike (`visit(..., owner)` in hikers.js).
- Test: `?test&names&net=http://127.0.0.1:<port>` sends reports to a local server.

## Donor rewards: a patch and the birds (2026-12-25, same files in all four games)
- Owner's wish: **anyone who donates any amount** gets a supporter patch (on the pack, 💛 by the name; can be turned off) and may be any of the 11 birds. Others see the bird with the donor's trail name. Works from a Real Hike too: it is a sandbox visit (`S.visit.beast`), so the hike never moves. Everything else in animal mode stays owner-only (`may()` in hikers.js).
- `src/donor.js` (same file in all four): panel (anything with `data-donor`), key in `localStorage['trails-donor']`, `sewPatch(person, on)`, `patchArt()`. A rebuilt hiker loses the patch: sew it again in `onbuild`. **Never put the donor key in a backup or a report.**
- Server: AI Showcase worker. `POST /api/bmc` = Buy Me a Coffee webhook (HMAC in `x-signature-sha256`; the secret is typed by the owner in the all-trails dashboard, table `gp_settings`). `POST /api/donor {email|code}` gives a key, `/api/donor/check {key}`, owner-only `/api/admin/donors` and `/donors/set`. Tables `gp_donors`, `gp_donor_pay`, `gp_donor_keys`: emails, codes and keys as hashes only. A full refund turns the reward off, unless the owner added the donor by hand. Six browsers per donor.
- Rooms (`worker/trail.js`): `hi` with `dk` (key) = patch, `b` + `dk` = bird; checked over the service binding with host `donor.internal`. Player rows carry `[11] = 1` for a donor. The list of birds a donor may be is `BIRDS` there: **a new bird must be added to it**, and needs a deploy.
- Dashboard: section Donors in `all-trails.html` (add by email, make a code, turn off, connect Buy Me a Coffee).
- Test: `?test&net=<room server>&donor=http://127.0.0.1:<port>`.
- **Bird button and flying lesson** (2026-12-25, owner's wish): 🦅 `#birdGo` above ⛺, only for donors and the owner; one tap = the last bird (`localStorage['trails-last-bird']`), the first time the choice (`goBird()` in hikers.js). The lesson is `FLYING()` in `tutorial.js` (steps with `free` keep the whole screen live, `hold()` = done for so many seconds): offered once (`trails-fly-tour`), always in ☰ > 🪽 How to fly. **When a flying button changes, update its step.**
- **Fingers are counted from `e.touches`** (main.js, above the `view` handlers): iPhones sometimes never report a finger as lifted, and one forgotten finger made a single finger zoom instead of turning the view. Do not rely on pointerup alone.
- **The main screen never scrolls** (2026-12-25, owner's wish): last CSS block of page.html. Continue on top, short cards, small buttons in one row, less text on short screens. Anything new there must fit 320x480 to 412x690 and 844x340. While it shows, the bird and walking buttons are hidden.

## Free Cloudflare allowance (2026-12-25)
The account must stay on the free plan: D1 allows 5 million rows read and 100,000 written a day for ALL games together, and every database call fails once that is used up (until midnight UTC). On 2026-12-25 the owner dashboard recounting all history on every refresh used it up.
- Never recount old rows in anything that repeats. In `worker/stats.js`, `limit()` keeps one counter row per visitor and day (`gp_limits`), and `remember()` keeps worked-out numbers in `gp_cache` (history 10 minutes, today 2 minutes, activity list until something happens; over 150,000 rows a day per number it slows to every 30 minutes).
- `recordPing` writes every second ping only (online = seen in the last 2 minutes).
- The same block is in all four servers (aishowcase `worker/worker.js` for the Appalachian Trail): change them together.
- **Trail map zoom** (2026-12-25, owner's wish): `src/mapzoom.js` (the same file in all four trail games) holds the view `{z, x, y}`, the gestures (tap, pinch, wheel, drag; fingers from `e.targetTouches`) and the ＋ － 📍 ⤢ buttons; `openTrailMap` in `trailmap.js` redraws for that view: finer bends, then names of landmarks, towns and shelters and mile/km marks as there is room (`labeller`).

## Eating anywhere and washing clothes (2026-12-25, owner's wish; `src/breaks.js`, the same file in all four games)
- 🥪 `#lunchBtn` (above ⛺) and ☰ > Eat something here: `breaks.lunch()` finds a level dry seat beside the path, sits you on a log with the pack off, and uses `MEALS`. It runs on the bathroom engine (`bathStart`, `bathWalk`, `bathWait`, `bathSpot` with `sit`, `hold`, `off` = pack off); button ids start with `br:`.
- Washing: a row in the water menu (`G.washRow`) at streams, rivers, lakes and any drawn creek that has water; 💧 now shows at the small unnamed creeks too (`waterHere(reach, true)`). Needs the spare set (`gear.clothes` = `set`); without one a soiled hiker can only rinse and walk wet.
- State: `S.soil` (worn, 0/1 pee/2 worse, set by `accident`), `S.dirty` (the bagged set, after 🧻 > Change into your spare clothes), `S.damp` (hours until the washed set is dry; it hangs on the pack, `hang()`, sewn on again in `onbuild`). Soiled: smell, a slower walk, remarks from hikers, and you stop at water by yourself even with full bottles. **Anything that sets `S.smell = 0` (shower, laundry, a long swim) also clears both.**
- **Drinking hurries nature** (2026-12-25, a player's report): in `needsTick()` a buzz (up to 4 drinks' worth) speeds up both meters, the bladder most, and the HUD then shows both from 0% up instead of from 60%.
- **Choosing when to wake up** (2026-12-26, owner's wish): `src/wake.js` (the same file in all four trail games). `wakeRow` = alarm on the "A night at" card (− / +, four presets that follow the sunrise), kept in `cfg.wake`; it sets `camp.hours`, 3 to 27. `restOf`: on a Real Hike under 7 hours gives only part of a night's rest. Town beds ask with `getUp` in trailui.js (`BED_TIMES`), always a full rest.
- **Go to any mile** (2026-12-26, owner's wish; Peaceful Walk only, `guideOk()`): `src/anymile.js` (the same file in all four trail games), ☰ and the trail map. `goMile` in main.js moves the hike for good through `moveHike`: `S.tp` (signed progress gained, left out of `trailDay`), `S.tpMi`, `S.tpFrom` (the ↩ button), `S.tpAt` + `S.tpLegs` (green stretches on the map). The leaderboard still counts `S.hiked` only, and a finish after more than 5 jumped miles is not counted in the statistics. While visiting or scouting only the visit moves. **Any other jump of the real hike must go through `moveHike` or `S.yellow`.**
