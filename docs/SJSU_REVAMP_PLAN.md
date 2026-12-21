# SJSU Simulator revamp plan

Date: 2026-12-20. Basis: commit `d34c98b`, `npm run check` passes, game not run in a browser for this audit.

The detailed plan for map accuracy (frame fit, full OSM tags, lidar heights, buildings, streets, map art) is in [SJSU_MAP_ACCURACY_PLAN.md](SJSU_MAP_ACCURACY_PLAN.md).

## 1. Goal

Make a browser game set at San Jose State University where the place is the real place.
A player who knows the campus should find Tower Hall, the library, the Student Union, Tower Lawn, and downtown in the right spots, at the right size, in the right colors.
A player who has never been there should see a clean, believable campus and have a few good things to do.

Two tests for "done":

- **Real:** a side-by-side photo of any main campus spot and the same view in the game look like the same place.
- **Good:** a new player sees 60 seconds of solid play with no UW name, no broken mode, and no dead button in any menu.

## 2. What this is today

The repository is the UW Simulator engine with an SJSU map file dropped into it.
The engine, physics, multiplayer, and build are strong.
The SJSU content is a thin layer on top, and old UW content shows through everywhere.

### What works and should stay

- Three.js + Rapier game loop, TypeScript, Vite build, Node server with Socket.IO. `tsc` passes.
- Player movement: walking, sprinting, wall run, skateboard tricks, scooter, bike, cars, ragdoll.
- Multiplayer, seats, chat, voice, movement checks on the server (`server/move.js`).
- Day/night, weather, sky, crowd, traffic systems.
- Build split (`tools/build.mjs`), compressed data files, phone and menu framework.
- OSM map extract: 1,952 building footprints, about 5,700 road lines, about 5,700 trees (counted per map chunk, so lines that cross chunks appear more than once), and 289 named buildings and places. The campus data itself is a fair start.

### What is wrong (evidence)

| # | Problem | Evidence | Effect on the player |
|---|---|---|---|
| 1 | Ground and far view are Seattle | `public/data/aerial.jpg` shows UW, Husky Stadium, Lake Washington. `photo_a.jpg` (4096 px) is the UW campus photo. `photo.json`, `photo_b..r.jpg`, `far.json`, `far.bin` are UW data. `src/world/materials.ts` blends the ground into `photo()` past 150 m, with UW coordinates typed into the shader (`-256, 1280`, size `11264`, `42367.9, 89023`). `src/world/far.ts` describes "relief out to Rainier and the Olympics". | From 150 m away the ground changes into Seattle. The skyline and mountains are wrong. 23 MB of the download is UW scenery. |
| 2 | Ground is flat | Every value in `terrain.bin` and `outer.bin` is `0`. Height is a constant 25 m. | No slopes, no hills, no skyline relief. The server ground check also sees a flat plane. |
| 3 | UW names sit on SJSU buildings | `tools/build_sjsu_world.py` adds 8 fake registry entries: Kane Hall, Odegaard Library, Husky Union Building, Mary Gates Hall, Paccar Hall, Allen Library, Communications Building, Gerberding Hall, each pointing at an SJSU building. | Map search and mission text send players to a UW name in a fake place. |
| 4 | Old UW content is still wired in | `src/game/data.ts` cast and spots (Suzzallo, Drumheller Fountain, Denny Yard, Husky Union Building, Kane Hall...). `server/courses.js` race loop sits at UW coordinates. `server/pizza.js` mats on The Ave. `src/world/site.ts` still loads the WSU campus (`wsu.bin`, `wsu_*.jpg`, x 30080, z -30080). `src/ui/menu.ts` has "Leave UW Royale". `src/ui/news.ts` shows UW pictures. | Players see UW names, places and modes in an SJSU game. |
| 5 | Buildings are plain boxes | 1,952 buildings, all with flat roofs (`r.t = "f"`). 1,348 share the `brickmod` style. Only 9 styles exist. 1,459 buildings (75%) are 9 m tall or less. No interiors, no doors. One hand-made landmark (`src/world/sjsu.ts`): a box tower with a tile cap at Tower Hall. | Campus does not look like SJSU. Landmarks are missing or wrong. |
| 6 | The world is empty | The generator places 6 props on the whole map. `nav.json` has no traffic signals (`sig: []`). No crosswalks, shelters, bike racks, banners, or storefronts were added for SJSU. | Streets feel like a model, not a campus. |
| 7 | Map art is a sketch | `map.jpg` is flat tan and brown rectangles with blank space at the edges. `map_city.jpg` is a 1120 px copy. No labels, paths, or SJSU layout. | The in-game map is not useful to find places. |
| 8 | Data cannot be rebuilt from the repo | `tools/build_sjsu_world.py` reads `../sjsu-sim/public/data/sjsu-map.json`, which is outside the repo. Every other tool in `tools/` (fetch, process, lidar, imagery, outer, far, looks) still points at Seattle. | No one can fix the map from a clean clone. |
| 9 | Docs describe another game | `README.md`, `SETUP.md`, `CHANGELOG.md`, `docs/GUIDEBOOK.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT_STATUS.md`, `docs/HANDOFF.md`, `docs/MAP_CHECKLIST.md`, `docs/BUILDINGS.md`, `docs/WSU_MISSION.md`, `render.yaml` (service name `uw-simulator`), and every picture in `docs/images/` are UW. | New players and helpers get the wrong picture. |
| 10 | Tests cover UW content | `tests/wsu.mjs`, `tests/sae.test.ts`, `tests/hero.test.ts`, `tests/pals.test.ts`, and parts of `tests/server.mjs` target UW places and modes. | Tests cannot protect the SJSU game. |

## 3. Target state

**One sentence:** a walkable, realistic San Jose State campus and the downtown blocks next to it, with a small set of polished campus-life things to do, alone or with friends.

### Realism bar

- Ground height comes from real elevation data for San Jose.
- Aerial photos, map tiles, and the far horizon come from San Jose data only.
- The 12 main campus landmarks are hand-built models with real shape, color, windows, and roof.
- The next ~30 named campus buildings and the main downtown blocks get correct height, roof type, and facade from a look table checked against photos.
- Streets have curbs, crosswalks, signals, lamps, signs with real street names, bike racks, and trees at real sizes.
- The in-game map is redrawn from OSM with names, paths, buildings, and a clear campus outline.

### Play bar

- Spawn on Tower Lawn facing Tower Hall.
- Five headline things to do, all on the real campus and all playable start to finish from a new save:
  1. A campus tour with real facts about 10 landmarks.
  2. A job shift at a real campus spot (Student Union food court, library, Event Center).
  3. Gameday at the Event Center (Spartan Stadium only if it sits inside the play box).
  4. A scooter or bike run on real campus streets and the Paseo.
  5. The downtown loop by VTA light rail, with San Pedro Square and SoFA stops.
- Multiplayer hangout, chat, voice, day/night, weather, photo mode, and skateboard stay.
- No menu item opens a UW mode. No string in the built game names UW, Husky, Dawg, Husk, WSU, Rainier, or Seattle, except the credits and engine license.

### Area priority

1. **Core, high detail:** campus between San Carlos St, 4th St, 10th St, and San Salvador St. Includes Tower Lawn, Student Union, MLK Library, Event Center, Campus Village, Washington Square.
2. **Next ring, medium detail:** downtown San Jose (Market St to 4th St, St James Park to San Carlos St), plus the south campus up to Spartan Stadium if it fits in the play box.
3. **Background:** the rest of the play box. Correct ground, photos, roads, and building masses, no hand work.

## 4. Working principles

1. **Real place first.** If a feature needs a fake building or a UW place to work, cut it.
2. **One description of the site.** All site numbers live in data files, not in shaders or game code.
3. **Cut before you add.** The game already has more modes than SJSU content. Remove first.
4. **Everything reproducible and licensed.** Any file in `public/` must come from a script in `tools/sjsu/` or a listed public-domain source.
5. **Prove it with screenshots.** Each phase ends with photo and game views side by side.

## 5. The plan

Sizes assume one developer. A small team can run phases in parallel.

| Phase | Priority | Size | Depends on | Result |
|---|---|---|---|---|
| 0. Freeze, audit, and strip UW | P0 | 3-5 days | - | No UW content visible or loaded |
| 1. Real ground, photos, horizon | P0 | 1-2 weeks | 0 | San Jose ground and skyline |
| 2. Real campus landmarks and looks | P0 | 3-5 weeks | 1 | Campus looks like SJSU |
| 3. Street and campus dressing | P1 | 1-2 weeks | 2 | Streets and plazas look lived in |
| 4. SJSU activities | P1 | 3-4 weeks | 2 | Five polished things to do |
| 5. Brands, cast, phone, copy | P2 | 1 week | 0, 4 | One voice everywhere |
| 6. Docs, credits, tests, release | P0 | 1 week | all | Clean repo and release |

### Phase 0 - Freeze, audit, and strip (P0, 3-5 days)

Goal: remove everything that is not San Jose, so every later step builds on clean ground.

1. Tag the current commit `pre-revamp`. Record the baseline: title screen and 6 in-game screenshots, frame time, download size, `npm test` result.
2. Move UW-only content out of the build. Delete the files, do not leave them "for later":
   - `public/data/wsu.bin`, `wsu.json`, `wsu_near.jpg`, `wsu_far.jpg`, `wsu_hills.bin`, and `src/world/site.ts` usage in `world.ts`.
   - `public/assets/models/husk.glb`, `husk.webp`, `husk_fur.webp`, and other UW-only models.
   - UW missions (`src/mission/rainier.ts`, `gubby.ts`, `wsu.ts`, `fleet.ts`, `secret.ts`, `plume.ts`, `rocks.ts`, `saucer.ts`, `storm.ts`, `scenes.ts`, `src/hero/`, `src/titan/`, `src/undead/`), `src/world/sae.ts`, `src/world/avedata.ts`.
   - `src/game/royale.ts` and `server/royale.js`, `src/game/trials.ts`, `src/game/neighbors.ts`, `src/game/thieves.ts`, `src/game/errands.ts` unless a later phase reuses the file.
   - Simplest safe method: remove the imports and calls in `src/main.ts`, `src/game/game.ts`, `src/ui/menu.ts`, `src/ui/phone.ts`, and delete the module. Do it one module per commit so `npm run check` stays green.
3. Remove the 8 fake registry aliases from the world builder and `public/data/registry.json` (`Kane Hall` ... `Gerberding Hall`).
4. Turn off old wire-in points in `server/`: `pizza.js`, `wsu.js`, `royale.js`, `mission.js`, and the UW courses in `courses.js`. Keep `lobby.js`, `campus.js`, `sockets.js`, `validate.js`, `move.js`, `football.js` (rework later), `kitchen.js` (rework later), `duel.js` (chess and mog only if kept).
5. Replace title and menu copy: title `SJSU Simulator`, news panel with SJSU items, no "UW Royale" string, "Play alone" and "Play with others" only until new modes exist.
6. Delete UW pictures from `docs/images/` and `public/news/`. New pictures come from the game after Phase 2.
7. Write `tools/sjsu/audit.py` to scan `src/`, `server/`, `public/data/`, and `public/assets/` for UW words and UW coordinates outside the San Jose box. Run it in CI.

**Done when:** a fresh build loads no UW file (check the network tab), the audit finds only allowed hits (credits, license, engine comments), `npm run check` and the build pass, and the title screen shows SJSU only.

### Phase 1 - Real ground, photos, horizon (P0, 1-2 weeks)

Goal: the land under the campus and the view past it are San Jose.

1. **Pick sources and record licenses.**
   - Map: OpenStreetMap via Overpass (ODbL, credit required). Bring the current extract under version control as `data/source/sjsu-osm.json` or a fetch script that rebuilds it.
   - Aerial photos: USDA NAIP (public domain, about 0.6 m per pixel) or USGS imagery.
   - Elevation: USGS 3DEP (public domain), 1/3 arc-second grid, plus lidar where available for campus.
   - City limits, parks, campus outline: San Jose open data or OSM.
2. **Make the data build reproducible.** New folder `tools/sjsu/`:
   - `fetch_osm.py`, `fetch_imagery.py`, `fetch_dem.py` write into `data/source/`.
   - `build_world.py` is the cleaned copy of `build_sjsu_world.py`. It reads only files inside the repo.
   - `build_terrain.py` resamples the elevation data into `terrain.bin` and `outer.bin` at the game cell size, fills `hmin` and `hs`.
   - `build_photos.py` cuts the aerial photo tiles and writes `photo.json` with a rectangle for each tile (name, center x and z, size).
   - `build_far.py` builds the far layer from San Jose elevation and roads.
3. **Remove hard-coded photo numbers.** `src/world/materials.ts` (lines 12-14) and `src/world/far.ts` must take tile rectangles from `photo.json`. The far name markers must come from a data list.
4. **Build the horizon.** Real ridgelines from the elevation data for about 30 km around campus: Santa Cruz Mountains to the west, Mount Hamilton and the Diablo Range to the east. Downtown towers as low-poly blocks. No snow peak. No Seattle roads.
5. **Match the server.** `server/ground.js` reads `terrain.bin` and `outer.bin`. Run a ground sync test so the server and client agree on height at 200 sample points.
6. **Check the fit.** With OSM roads over the NAIP photo, check that roads sit on the real roads near 4th St and San Fernando St. Fix the offset `DX, DZ = -100, 228` if it is off.

**Done when:** standing at Tower Lawn, the horizon matches a real photo of that direction; ground past 150 m shows San Jose, not Seattle; `terrain.bin` is not constant; the far layer draws with no UW names; the download drops by at least 15 MB after Phase 0 and 1.

### Phase 2 - Real campus landmarks and looks (P0, 3-5 weeks)

Goal: the campus looks like SJSU from the ground and from the title screen.

1. **Reference pack first.** In `docs/sjsu/landmarks/`, one sheet per landmark: 2-4 public photos (links only, do not copy), footprint, height, roof, wall material, colors, and notes. Check each against the real building, not memory.
2. **Tier 1 landmarks, hand-built in `src/world/sjsu/`:**
   Tower Hall (full building with its tower, not just a shaft), South Hall, Washington Square Hall, Dr. Martin Luther King Jr. Library, Diaz Compean Student Union, Boccardo Business Center and Business Tower, Spartan Complex / Yoshihiro Uchida Hall, Provident Credit Union Event Center, Hammer Theatre, Morris Dailey Auditorium, Science Building, Charles W. Davidson College of Engineering, Campus Village, Spartan Memorial and Tower Lawn, the Victory Salute statue, Spartan Rose Garden.
   Each landmark: a builder function, a collider, and the generic OSM box removed or hidden under it. Reuse the `Kit` mesh helper in `src/world/kit.ts`.
3. **Tier 2, look table.** `tools/sjsu/looks.json` with style, wall color, roof color, roof type, and floor height for the ~30 next campus buildings and the named downtown buildings. Use the existing `apply_looks` and `apply_roofs` logic on the new data, or port them into `tools/sjsu/`.
4. **Roofs and Parapets.** The engine already supports pitched roofs for UW (`r.t` other than `"f"`). Use them: tile roofs on the old buildings (Tower Hall, South Hall, Washington Square), flat roofs with parapets and rooftop units on modern ones.
5. **Fix wrong heights and footprints.** Compare the 289 named buildings and places with the reference sheets. Add missing campus buildings if OSM is incomplete.
6. **Title screen.** Keep the camera circle on Tower Hall. Check the view in day, night, and rain.

**Done when:** side-by-side photo and game shots exist for each Tier 1 landmark from two angles; no Tier 1 landmark shows the old box; title screen shows the rebuilt Tower Hall and the real horizon; Tier 2 buildings have a look entry, and every named university building belongs to a style in the table.

### Phase 3 - Street and campus dressing (P1, 1-2 weeks)

Goal: the space between buildings feels like a campus.

1. **Crossings and signals.** Add crosswalks and traffic signals from OSM tags (or hand list for the campus edge streets: 4th, 7th, 10th, San Carlos, San Fernando, Santa Clara). `nav.json` `sig` is empty today.
2. **Street furniture.** Bike racks, benches, lamps, trash cans, parking signs, campus banners, bus shelters, scooter parking. Use real spots on the core campus. Keep an order-of-magnitude budget: about 30-60 props per block in the core, not 6 on the map.
3. **Surfaces.** Brick on Tower Lawn and plazas, asphalt on streets, concrete on walks, lawn in the quad. Use the existing surface tools on OSM tags.
4. **Trees.** Real species and size for Tower Lawn and the core: redwoods, palms, sycamores, plum and cherry trees. Keep OSM trees for the rest.
5. **Street signs and storefronts.** Real street names on signs. Ground-floor shop fronts on 4th St, San Fernando St, and around San Pedro Square; invented names, same rule as now.
6. **Map redraw.** New `map.jpg` and `map_city.jpg` from OSM with roads, buildings, green areas, campus boundary, and labels. Check it opens clean in the phone map and the full map.

**Done when:** screenshots of Tower Lawn, 4th St, Student Union plaza, and Paseo de San Antonio read as real places; the in-game map has labels and fits the play box.

### Phase 4 - SJSU activities (P1, 3-4 weeks)

Goal: a small set of finished things to do. Pick five, ship five.

| Old UW feature | Decision | SJSU version |
|---|---|---|
| Walking, biking, scooter, skateboard, cars, ragdoll | Keep | Unchanged. Add scooters and bike racks at real campus spots. |
| Multiplayer, voice, chat, photo mode, day/night, weather | Keep | Unchanged. |
| Errands with waypoints | Rework | **Spartan Tour.** Ten landmarks, short real facts, a stamp on the phone for each visit. Start at Tower Lawn. |
| Jobs and shift minigames | Rework | **Campus jobs.** Three shifts at real spots: Student Union food court, MLK Library, Event Center crew. Reuse the shift screen and three easy games. |
| Football at Husky Stadium | Rework | **Gameday.** Move to the Event Center, or Spartan Stadium if it fits the play box. Blue and gold kit, Spartan band, campus crowd. Keep the server match. |
| Route 45 bus | Rework | **VTA light rail and the campus loop.** A light rail line down 1st/2nd St with downtown stops; one shuttle loop around campus. Riders sit inside as today. |
| Street races and time trials | Rework | **Campus runs.** Four courses on real streets (4th St, San Fernando St, Paseo, Campus Village loop). New `server/courses.js` paths. |
| Neighbors and shops | Rework | **San Pedro Square and SoFA.** Food stalls at San Pedro Square Market, galleries on SoFA, one neighborhood cast. |
| Chess and mog battles | Keep if cheap | Move tables to the Student Union or Tower Lawn. Fix the location list. Cut if it cannot be done in two days. |
| Pets, barbershop, statue, chaos events | Re-theme | Keep only if the location is real and the text is SJSU. Pets and barber are low priority. |
| UW Royale, The Tumbling, Rainier Erupts, Gubby, WSU mission, Siddarth, Husk and Bob, undead Jimmy, SAE | Cut | Out of scope for this revamp. Remove the code and assets in Phase 0. |
| Thief geese and seagulls | Optional | Keep as generic campus wildlife only if it needs no UW spot or name. |

Rules for Phase 4:

1. One activity at a time, finished: location, art, sound, reward, failure case, and a test.
2. Every location comes from `src/world/sjsu/places.ts` (one file with named positions on the real campus).
3. Rewards and levels stay in `src/game/econ.data.ts`, with SJSU names.
4. The first session must show one clear thing to do on screen, not a menu of ten.

**Done when:** each of the five headline activities is played start to finish in a production build from a new save; the phone apps list only live activities; no activity points outside the play box.

### Phase 5 - Brands, cast, phone, copy (P2, 1 week)

1. **Palette and type.** Take SJSU blue and gold from the official brand page. Keep the current layout and font if it still reads well after the color change.
2. **Invented brands only.** Rename Dawgmart, Dawg Metro, OtterPay, Instadawg and the rest. Use campus names: Spartan Market, Tower Pay, Spartan Line. Do not use real bank or transit logos.
3. **Cast.** Rewrite `src/game/data.ts` with 10-12 people on real campus spots. Remove every line that names Suzzallo, Kane, Odegaard, Red Square, or The Ave.
4. **Phone and HUD.** Check every app fits; remove apps with no activity behind them.
5. **README, SETUP, CHANGELOG, GUIDEBOOK, ARCHITECTURE.** Rewrite to match the revamped game. Delete `WSU_MISSION.md`, `MAP_CHECKLIST.md`, `BUILDINGS.md`, `HANDOFF.md`, `PROJECT_STATUS.md` or replace them with `docs/sjsu/` notes. Update `render.yaml` service name and `.env.example` comments.
6. **Credits.** `NOTICE.md` and the in-game credits list only assets that are still shipped. Keep the MIT license and engine credit. Add OSM, NAIP/USGS, and any new model sources.

**Done when:** `tools/sjsu/audit.py` passes with the allow list; a reader of the README can clone, build, and host without meeting a UW name.

### Phase 6 - Docs, credits, tests, release (P0, 1 week)

1. **Tests.**
   - Delete UW tests (`wsu.mjs`, `sae.test.ts`, `hero.test.ts`, `pals.test.ts`) with the code they test.
   - Keep and retarget: `chess.test.ts`, `cuts.test.ts`, `cars.test.ts`, `kitchen.mjs`, `football.mjs`, `server.mjs` (remove UW parts).
   - Add `tests/sjsu.test.ts`: every Tier 1 landmark exists with a collider; every named university building has a look entry; all activities, races, and spawns sit inside the play box; `terrain.bin` is not constant; ground sync client vs server; every photo tile in `photo.json` covers the play box; the audit script passes.
2. **Checks.** `npm run check`, `npm test`, `npm run build`, production smoke run in a browser at 1920x1080: title, spawn, one tour step, one job shift, one race, one online join.
3. **Perf.** Record frame time at 6 spots on integrated graphics, as in `docs/HANDOFF.md`. Budget: 30 fps average at medium on integrated graphics.
4. **Release notes.** A short CHANGELOG entry for the revamp. Keep old builds on the server as today.

**Done when:** all checks pass, smoke run passes, and the release notes list what is in, what is cut, and what is not checked.

## 6. Timeline and order

Critical path: Phase 0 -> Phase 1 -> Phase 2 -> Phase 4 -> Phase 6.

- One developer: about 8-11 weeks for the full plan.
- Two to three people: about 5-6 weeks. Split as: world and data (Phases 1-3), gameplay (Phase 4), copy, docs, tests (Phases 0, 5, 6).

### If you only have one week

Do Phase 0 fully, then the shortest useful part of Phase 1:

1. Strip all UW content and assets from the build and docs.
2. Remove the UW photo tiles and far layer, and replace them with flat San Jose ground color and a simple San Jose horizon from 3DEP so nothing shows Seattle.
3. Keep `aerial.jpg` only if a San Jose NAIP tile replaces it; else hide it.
4. Rebuild Tower Hall properly with its full body.
5. Rebuild the title screen and README.

That removes the worst problems in five working days. Landmarks and activities come after.

## 7. Risks and how to handle them

| Risk | Fix |
|---|---|
| The OSM source file (`sjsu-map.json`) is not in the repo and may be lost. | First action in Phase 0: check the old `sjsu-sim` folder. If missing, refetch from Overpass with the bounding box in `tools/build_sjsu_world.py` and commit the fetch script. |
| Image or data license problems. | Use only public-domain USGS/NAIP and ODbL OSM. Record every source in `NOTICE.md` with its license. Do not copy campus photos, only link them as references. |
| Landmark work takes longer than planned. | Build the top 6 landmarks first (Tower Hall, MLK Library, Student Union, Washington Square Hall, South Hall, Event Center). Ship after 6 if time runs out. |
| Hard-coded UW numbers hide in shaders and courses. | Move all site numbers into data files in Phase 1. The audit script fails the build on stray large coordinates. |
| Server ground check breaks when terrain changes. | `server/ground.js` reads the same `terrain.bin`; the ground sync test in Phase 1 blocks the change if they differ. |
| Scope creep from old modes. | Section 4 rule 3: cut first. The old features are listed in `docs/HANDOFF.md` if someone wants to port one later. |
| The game looks worse during the change. | Work on a branch, keep the old build deployed until Phase 2 is checked with screenshots. |

## 8. Not checked for this plan

- The game was not run in a browser. Visual claims about Seattle imagery come from the image files and the shader source. The plan's Phase 0 baseline will show the exact in-game result.
- `npm test` was not run. `npm run check` (type check) passes.
- Official SJSU brand colors were not looked up. Sample them from the SJSU brand page in Phase 5.

## 9. Progress log

### 2026-12-20: first pass started

Done in this pass:

- **Phase 1 data (done):**
  - `terrain.bin` and `outer.bin` now come from USGS 3DEP elevation (public domain). Inner grid: 18.0-43.6 m. Outer grid: 3.8-161.3 m. All 1,952 buildings sit on the real ground height under them.
  - Ground photos replaced with USGS National Map imagery of San Jose: `photo_a.jpg` 4096 px over 8 km centered (-100, 200), `photo_b/c/d.jpg` 2048 px over 25.6 / 80 / 260 km, `photo_r.jpg` unused placeholder. `src/world/photo.gen.ts` holds the tile rectangles; `src/world/materials.ts` reads them instead of hardcoded UW numbers.
  - Far layer rebuilt from real elevation: `far.json` has 720 bearings, 28 rings out to 50 km, plus a 230x230 x 30 km grid. `farb.bin` is empty. The Seattle needle mesh and the Puget Sound water test are gone from `src/world/far.ts`.
  - `map.jpg`, `map_city.jpg`, `aerial.jpg` redrawn from San Jose data.
  - Deleted `wsu.bin`, `wsu.json`, `wsu_near.jpg`, `wsu_far.jpg`, `wsu_hills.bin`. Removed the 8 fake UW building aliases from `registry.json`.
  - New pipeline in `tools/sjsu/` (fetch_dem, fetch_imagery, build_world, build_terrain, build_photos, build_far, build_map) with seed `data/source/sjsu-seed.json`. `tools/build_sjsu_world.py` is now a wrapper. Needs Pillow and NumPy.
- **Phase 2 landmarks (first pass):** `src/world/sjsu.ts` builds 7 hand-made models: Tower Hall (full building and clock tower), MLK Library, Student Union, Washington Square Hall, Event Center, Boccardo Business Center, Business Tower. `world.ts` streams them through the landmark list and skips their OSM boxes (`REPLACED`). Not looked at close up in a browser yet.
- **Phase 0/5 client cleanup:**
  - `world.ts`: WSU site loading removed (small no-op stub kept for old mission code that still compiles against it), Ave shop data detached.
  - SJSU palette (#0055A2 blue, #E5A823 gold) across the UI styles and code markers.
  - Title news rewritten (no pictures). Phone apps renamed: Spartan Market, Tower Pay, SpartanGram, Spartify, SJ Ride. "Call Siddarth" app removed. Feed and Gigs text cleaned; Gigs lists only jobs and the garage until the old UW activities are reworked.
  - Cast, duck spots and photo spots moved to real SJSU places (`src/game/data.ts`). Random lines say Spartans, not Dawgs.
  - Credits updated to USGS, OSM and SJSU. Pause menu no longer shows "Leave UW Royale".
- **Docs:** README, SETUP, CHANGELOG, CONTRIBUTING, NOTICE, `render.yaml` and a short `docs/ARCHITECTURE.md` rewritten. Stale UW docs and all old pictures in `docs/images/`, `docs/map/` and `public/news/` deleted.

Checked this pass:

- `npm run check` passes. `npm run build` passes. Production server starts and answers `/health`.
- Title screen in a cloud browser (software graphics): SJSU title, new Tower Hall model with clock tower, real San Jose hills on the horizon, blue and gold palette, new news panel. No failed data requests except `favicon.ico`.
- Play flow in the same cloud browser (software graphics, slow): one crash found in `roads_wide.json` (missing `n` array) and fixed in the data file and `build_far.py`. After the fix the game finished loading and reached play: solo HUD, 9:30 am, $60, level 1, player spawned on Tower Lawn at (-303, 26.2, 278), minimap with Tower Lawn labels, a duck found banner, a landmark building and a student on a bench in view. Tile downloads and `npm run check` were clean. Only console noise: `favicon.ico` 404 and a Canvas2D readback warning. Not checked: the other six landmarks up close, downtown, night, rain, multiplayer, and frame rate on a real GPU.

Still open for the next pass:

- Remove the legacy UW modules and their strings (198 matches left in `src/` and `server/`): Royale, The Tumbling, WSU mission (stubbed, not deleted), Rainier and Gubby missions, hero/Siddarth, Husk and Bob, undead, SAE, U District neighbors, thieves, old trials, pizza runs, errands, jobs at old Ave coordinates, football at the old stadium, transit route 45, old race courses. Their phone, map and server hooks need to go with them.
- Tier 2 building looks, street furniture, crossings, signals.
- SJSU activities (Phase 4) and mobile/touch controls.
- Look at the landmarks close up in a real browser and tune proportions and colors.

### 2026-12-21: buildings pass

Problem found: every building in the streamed map used one of nine styles with a fixed colour and a flat roof. 1,348 of 1,952 buildings were the same brown brick box (`brickmod`, `#a9795f`), all 1,952 had flat roofs, and only 11 wall colours existed in total. The 7 hand-made landmarks left the rest of campus as plain grey or brown boxes. The Tower Hall clock tower roof cone was also built upside down (`CylinderGeometry` radii swapped), and OSM grass/park areas were sent to the shader through the code that draws gravel, so Tower Lawn was tan.

Done in this pass:

- **Look table and palette (`tools/sjsu/looks.py`, called by `build_world.py`):**
  - Real look entries for 35 SJSU campus buildings (wall style, wall colour, roof colour, roof type, corrected floors and height) and 6 other named places. Example: Duncan Hall now an 8-storey pale precast block at 25.5 m, Joe West Hall 12 storeys at 36.9 m, Campus Village A/B/C brick-toned with grey roofs, Clark Hall precast, ISB and the Rec Center concrete bands with cool roofs, Spartan Memorial and Dwight Bentel Hall red brick with terracotta roofs.
  - Every other building gets a deterministic San Jose palette and style by height, floor count and id: stucco shops, brick and concrete mid-rises, panel and dark-glass towers, garages, metal sheds. Houses get stucco walls and shingle gable roofs.
  - Pitched roofs on rectangular footprints: hipped terracotta tile roofs for old brick halls and churches, gabled shingle roofs for houses (minimum fill ratio so L-shaped plans stay flat). Heights and ridge heights follow the engine's roof record (`rh` is absolute height above ground).
  - Result in the data: 102 wall colours (was 11), 160 pitched roofs (was 0), `brickmod` 359 (was 1,348), `store` 597, `house` 350, `concrete` 187, `precast` 166, `panel` 148, plus brickold, industrial, parking garages, dark glass, stone and concrete bands.
- **Lawns:** OSM grass and park areas ('G') are written as turf ('T') for San Jose, because the ground shader draws 'G' as gravel and 'T' as green turf. Tower Lawn, Library Lawn and downtown parks are green now.
- **Landmarks:** added Hammer Theatre Center (bright blue playhouse with glazed front, canopy and sign pylon; OSM id 10036) and Spartan Memorial (stucco chapel with hipped red tile roof, arched doorway and side bell tower; OSM id 10030); both OSM boxes are now in `REPLACED`. Fixed the inverted pyramid roof on the Tower Hall clock tower. 9 landmarks in total.
- **Data rebuild:** `python3 tools/sjsu/build_world.py` then `build_terrain.py` (data still lifts to real ground 22.30-38.60 m); `npm run check` and `npm run build` pass.

Checked in the cloud browser (software graphics, production build):

- Title screen: Tower Hall now has the correct pointed tile roof and finial, green lawn, and a varied skyline of brick, concrete and dark-glass buildings behind.
- In play: spawned on green Tower Lawn with the brick path, Tower Hall, benches and a student; HUD and minimap normal.
- Not checked: the new Hammer Theatre and Spartan Memorial models close up, the other campus buildings from the street, and frame rate on a real GPU.

Still open: close-up tuning of the remaining campus buildings (South Hall in OSM is the Convention Center, not an SJSU building; Morris Dailey Auditorium and the Spartan Complex have no separate OSM footprint), Tier 3 street furniture and signals, SJSU activities, removal of the legacy UW modes.
