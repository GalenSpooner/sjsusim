# SJSU map accuracy plan

Date: 2026-12-21. Basis: commit `6f61c7f`. This plan covers the map itself: land, buildings, streets, objects, labels, and map screens. It does not cover game modes or UW cleanup except where they touch map data.

## 1. Goal and pass marks

Make the map a faithful copy of the real San Jose State campus and downtown San Jose, and make it pleasant to look at and to use.

| Area | Pass mark |
|---|---|
| Position fit | Control points (known points measured in the world and on a photo) line up within 1 m. Average error 0.75 m or less. |
| Buildings | Every main campus building in the official SJSU list is present, named, and has the right footprint. 95% of all play-box buildings have a real height source. Every height is within 0.5 m (measured) or 1 floor (counted). |
| Ground | Height from 1 m lidar (laser scan of ground and roofs). Campus terraces, steps, and building pads match the real place within 0.15 m. No floating or buried buildings, roads, or paths. |
| Streets | Every named street in the play box has its real name, width, lane count, and direction rules. All studied crossings have crosswalks. Every real traffic light in the core has a working signal. |
| Transit | VTA light rail tracks, platforms, stations, and catenary (overhead power line) match the real 1st and 2nd Street mall. |
| Map screen | Search finds every named building, place, and campus code. Map art is sharp at every zoom, matches the built world, shows the real campus boundary, and has a legend. |
| Look | A side-by-side real photo and game shot of any Tier 1 spot reads as the same place. No main campus view shows a generic box where a known building stands. |
| Speed and size | 60 fps on a desktop GPU, 30 fps on integrated graphics at medium. World data download stays under 16 MB before gzip. Map vector data under 1.5 MB. |

Two rules decide every trade-off:

1. **Truth first.** If a number is not measured or sourced, it is marked as a guess and put on the fix list. It does not hide in the data.
2. **Check with eyes and numbers.** A layer is done only when an overlay check passes and a fixed-camera screenshot is checked against a real photo.

## 2. What the map is today (measured)

| Layer | Today | Main fault |
|---|---|---|
| Frame | `tools/sjsu/common.py`: origin 37.3352, -121.8863, offset XOFF -562, ZOFF 226. Comment says it was "measured from OSM place nodes against building centroids". No record of points or error. | The fit is not proven. A 5-10 m shift makes every building sit off its photo footprint. |
| Seed | `data/source/sjsu-seed.json` (0.9 MB): 1,952 buildings, 3,109 road lines, 143 areas, 1,142 trees, 6 props, 36 places. Imported from old map chunks, not from a raw OSM extract. | All OSM tags are gone. Roads have no names, one-way flags, lanes, or surfaces. Buildings have no OSM ids, addresses, or real height tags. There are no rail lines, water, parking lots, plazas, or sidewalk areas. |
| Buildings | All 1,952 have a height, a floor count, and a style. 289 are named. Median height 6.85 m. Heights are old guesses. | Example errors: "South Hall" (id 10001, kind `tent`) is the McEnery Convention Center. The old Tower Hall box is 18 m tall. Campus Village B is listed at 50.5 m and 16 floors. Morris Dailey Auditorium and Spartan Complex have no footprint at all. |
| Campus shape | `world.json` `campus` is one rectangle, 840 x 500 m. | Not the real campus outline. Shows a wrong shape on the map and in checks. |
| Places | 36 entries. Duplicate "Tower Lawn". Old short names. | No campus codes (MLK, BBC, SRAC, PCUEC), no entrances, no categories. |
| Terrain | USGS 3DEP bare-earth grid, 2 m inner (1401 x 1101), 10 m outer (1001 x 1001). Heights 22.3 to 38.6 m under buildings. | Bare earth smooths campus terraces and steps. Each building is lifted at one centroid height, so edges float or sink on slopes. |
| Photos | USGS National Map imagery. `photo_a` 8 km at 4096 px (1.95 m/px). `aerial.jpg` 3.3 x 3.0 km (2.32 m/px). | Soft compared with the 0.3 m city ortho that exists. Fixed color tint in the shader. Near ground is still flat procedural texture. |
| Roads | 3,109 lines. 997 car edges in `nav.json`. No names. Widths come from a small set (2.2, 4.5, 5, 7, 9, 10, 12 m). | No lane marks, turn lanes, bike lanes, medians, parking, or curbs. No road names means no street signs. |
| Crossings and signals | `nav.json` `sig: []`. World has signal and crosswalk code, but no data feeds it. | Streets have no crossings or signals. |
| Objects | 6 props on the whole map. 1,142 trees in a 5-number form. | Empty streets. No lamps, benches, bins, racks, shelters, signs, banners, or art. Trees have no species. |
| Landmarks | 9 hand-built models (`src/world/sjsu.ts`), 9 boxes replaced (`REPLACED`). | Tier 1 list is not finished. `REPLACED` still holds two old UW ids (4377 and SAE). |
| Entrances and POIs | `registry.json` entrances: empty. `pois.json`: `[]`. | Doors, search-to-door, and phone map points have no data. |
| Map art | `map.jpg` 2240 x 1760 at 0.8 px/m, built from the seed. `map_city.jpg` 1000 px. | Stale: ignores the look table and lawn fix. Blurry at max zoom (UI allows up to 7 px/m). No labels, legend, campus outline, or rail. City map is blank past the play box. |
| Far view | 3DEP relief only. `farb.bin` and `roads_wide.json` are empty. | No outer roads or skyline blocks. |

Root causes, in order of damage:

1. The seed throws away the OpenStreetMap tags. Most "accuracy" work is impossible until a full-tag extract exists in the repo.
2. The frame offset is not proven.
3. Heights, floors, and styles were guessed instead of measured.
4. Ground, streets, and map pictures are built from different, older inputs, so they drift apart.
5. Streets and open spaces have no data, so the map looks like a model, not a campus.

## 3. Data sources

| Need | Source | License | Notes |
|---|---|---|---|
| Map features | OpenStreetMap via Overpass or Geofabrik Santa Clara County extract | ODbL, credit | Fetch raw tags. Pin the date. Keep the extract in `data/source/osm/`. |
| Ground height | USGS 3DEP Seamless 1 m DEM or lidar bare-earth tiles | Public domain | 1 m over the play box. Keep 10 m or wider for outer and far. |
| Roof and tree heights | USGS 3DEP lidar point cloud (LAZ tiles) for San Jose | Public domain | Split ground and non-ground points. Gives 1 m surface grid (DSM) and roof height (DSM minus DEM). |
| Overhead photos | City of San Jose GIS imagery 2023 or newer (3 inch inside city) | Check terms; credit city if allowed | Use as the tracing and overlay truth. If terms block game use, use USGS NAIP 0.6 m imagery instead (public domain). |
| Regional photos | USGS NAIP 0.6 m ImageServer / USGS National Map | Public domain | Sharper base than today for outer tiles. |
| Campus references | SJSU printable campus maps, interactive map `map.sjsu.edu`, Campus Master Plan (building tables and codes), CSU capital planning building list | Reference only; link, do not copy | Names, codes, floors, built years, entrances. No SJSU artwork or map tiles copied into the game. |
| City open data | San Jose GIS: parcels, city limits, parks, street centerlines, tree data if published | Check each dataset | Use to cross-check OSM and fill gaps. |
| Transit | VTA system map and station list | Reference | Blue and Green lines. Stations near campus: Santa Clara, Paseo de San Antonio, Convention Center, San Fernando, St. James. |

Add every used source to `NOTICE.md` with license and link. Do not ship real business names or brand logos; campus building names are fine.

## 4. Phase 1: Lock the frame (2-3 days)

1. Write `tools/sjsu/frame.json` as the one place for origin, offset, rotation, and scale. Make `common.py`, the data builders, and `src/world/photo.gen.ts` read it.
2. Pick 25-30 control points across the play box. Good points: street corner curbs, VTA station corners (for example Santa Clara station at 37.335901, -121.889608), and clear building corners that show on the ortho.
3. For each point: record lat/lon from OSM or GPS, game x/z from the current transform, and pixel x/y on the ortho.
4. Fit a 4-parameter transform (shift x, shift z, rotation, scale) by least squares. Keep rotation only if it cuts the error. Keep scale at 1 if the error is under 0.3%.
5. Write `tools/sjsu/check_frame.py`. It prints residuals per point, RMS, and max error. Fail if RMS > 0.75 m or max > 1.5 m.
6. Write `tools/sjsu/check_overlay.py`. It draws OSM roads and building outlines over the ortho into 8 tiles, plus a zoom set at 4th and San Fernando, Tower Lawn, and the Paseo. Use it after every data change.

**Done when:** residuals pass, road centerlines sit in the middle of the photo roads at every tile, and the same overlay is used as a test fixture.

## 5. Phase 2: Rebuild the source data with full tags (4-5 days)

Replace the lossy seed with a real extract.

1. **Fetch.** Add `tools/sjsu/fetch_osm.py`. Query Overpass for the play box plus a 10 km ring (or clip a Geofabrik extract). Save `data/source/osm/sjsu-full.json` with a fixed snapshot date and a sha256 in `tools/sjsu/sources.json`. Commit the normalized extract so a clean clone can rebuild without the network.
2. **Keep everything that matters.**
   - Buildings: OSM id, polygon (with holes from multipolygons), name, alt name, ref, building, amenity, levels, height, min height, roof shape, roof colour, roof material, building material, building colour, start date, address, wheelchair. Entrance nodes and building parts (keep as parts, not extra houses).
   - Roads and paths: every highway class, name, lanes, width, oneway, surface, sidewalk, cycleway, maxspeed, turn lanes, bridge, tunnel, layer, crossing, traffic signals, stop, kerb, steps. Keep relations for routes.
   - Rail: VTA light rail tracks, platforms, stations, and power poles from OSM, checked against the VTA map.
   - Areas: landuse, leisure, natural, amenity, surface, parking. Water, sports fields, plazas, parking lots, construction, campus land.
   - Points: amenity, tourism, leisure, historic, shop, transit stops, parking entrances, bike racks.
   - Trees: species, genus, height, trunk size, leaf type.
3. **Report every tag.** `build_world.py` prints counts by class and lists any feature with a tag that was dropped. Unknown is not silently skipped. A `--strict` run fails if a required class has zero items.
4. **Campus boundary.** Build it from OSM `amenity=university` / `landuse=university` polygons (multi-polygon), cross-checked with the SJSU map. Replace the rectangle in `world.json`.
5. **Names.** Build names from OSM tags, checked against the official SJSU map and building list. Fix known errors:
   - id 10001 "South Hall" is McEnery Convention Center. Remove it from SJSU data or restore its real name from the raw extract.
   - Add real footprints for Morris Dailey Auditorium and Spartan Complex from the ortho and SJSU map into `data/source/survey/extra-buildings.json`.
   - Remove duplicate places. Add campus codes as aliases (`MLK`, `BBC`, `BT`, `SRAC`, `PCUEC`, `HTC`, `CCB`, `DBH`, `DMH`, `HGH`, `ISB`, `WSQ`, `YUH`, `CVC/A/B`, `CV2`, `JWH`, `JWH` etc.).
6. **Places and entrances.** Put `entrances` in `registry.json` from OSM entrance nodes plus one main entrance per campus building chosen on the ortho. Populate `pois.json` from OSM points and SJSU services (parking, transit, food, services, landmarks). Set `main: 1` on one entrance per building.
7. **Schema version.** Add `schema: 2` to `world.json`. Update `src/world/types.ts` for new fields: road names and lanes, area holes, rail, building source flags (`hsrc`), and landmark id list.

**Done when:** the new extract builds, the overlay passes, every road in the core has a name, every building has an OSM id, and all main campus buildings appear once with an official name and code.

## 6. Phase 3: Heights, roofs, and ground (1.5-2 weeks)

### 6.1 Real building heights

Use this order, and store the source on each building:

1. OSM `height` tag.
2. USGS lidar roof grid (DSM minus DEM): take the median of roof pixels inside the footprint, remove edge pixels and tree hits. Expected error under 0.3 m on flat roofs. This is the main source for nearly every building in the play box.
3. OSM `building:levels` × floor height (3.5 m for campus and offices, 3.0 m for houses, 4.5 m for the first floor of shops), checked against window rows in the ortho.
4. SJSU Master Plan and building list for campus buildings.
5. Guess only when all four fail; mark `hsrc: "guess"` and list it.

Also record roof shape (`flat`, `gable`, `hip`, `pyramid`, `shed`, `dome`) from tags and the lidar slope, and roof colour from the ortho.

**Done when:** at least 95% of play-box buildings and 100% of campus buildings have a measured or tagged height. The 15 tallest buildings match the lidar within 0.5 m. Real heights replace the old guesses in `looks.py` (do not keep stale overrides).

### 6.2 Ground

1. Add `tools/sjsu/fetch_lidar.py`: download lidar tiles, make a 1 m bare-earth grid over the play box and a 1 m surface grid. Keep the 2 m grid only if memory or size forces it; add `hs` resolution cell 0.01 m for 2 m cells (range about 0-400 m).
2. Make the inner grid 1 m (2801 x 2201). Check size: 6.2M values. At 16-bit that is 12.4 MB; pack or encode on two grids if needed. Better: 1 m over the campus core (x -600..400, z -80..700) and 2 m elsewhere, with a blend strip.
3. Flatten each building pad to the lowest door-side slab height, remove lidar tree smudges inside pads, and keep real campus walls, terraces, and steps. Add a retaining edge where two pads meet at different heights.
4. Lift every building to the pad height. For large sloped footprints, give vertices their own base so walls reach the ground everywhere (`b.g`, `b.gm` today are one value for the whole building).
5. Make roads, paths, and area meshes follow the terrain grid (sample height along the line, not a flat plane). Add curb strips where a sidewalk sits above the road (10-15 cm).
6. Add a ground sync test: client `Terrain.at` and server `server/grid.js` must agree within 1 cm at 200 points, including pads, road edges, and the outer blend.

### 6.3 Ground pictures and near surface

1. Add a sharp campus tile: use City of San Jose 0.3 m ortho (if license allows) or NAIP 0.6 m for a 1.6 x 1.4 km box around campus, about 4096 x 4096 px, as `photo_campus.jpg` (WebP in build). Keep `photo_a..d` for nested wider tiles.
2. In `materials.ts`, use the sharp tile inside its rectangle, and tune the fixed photo tint. Do not force a yellow cast.
3. Near the player, add vector ground surfaces from real areas: brick in Tower Lawn paths and plazas, concrete walks, asphalt parking, lawn, redwood duff, sand, water. Crosswalks and road markings sit on the road surface.
4. Add water and sports surfaces to the area shader (today only gravel, turf, soil, asphalt, concrete).

**Done when:** Tower Lawn brick path and lawn edges line up with the ortho within 0.5 m, the central campus view has sharp ground detail, and no building or road edge floats.

## 7. Phase 4: Buildings that look real (3-4 weeks)

### 7.1 Work order

- **Tier 1, hand-built (14 buildings):** Tower Hall, MLK Library, Diaz Compean Student Union, Washington Square Hall, Event Center, Boccardo Business Center, Business Tower, Hammer Theatre, Spartan Memorial (built), plus Clark Hall, MacQuarrie Hall, Duncan Hall, Science Building, and Interdisciplinary Science Building (ISB). Rebuild or tune the existing 9 against reference sheets, then add the 5.
- **Tier 2, hand-built or high-detail tables (about 20):** South/central group: Administration, Dwight Bentel, Central Classroom, Hugh Gillis, Dudley Moorhead, Faculty Offices, Morris Dailey Auditorium, Sweeney Hall, Health Building, Music Building and Concert Hall, Art Building, Industrial Studies, Engineering Building, Spartan Complex / Uchida Hall, Student Services Center, Spartan Recreation and Aquatic Center, Campus Village A/B/C, Campus Village 2, Joe West Hall, Dining Commons, Washburn Hall, Associated Students House, Information Center, Corporation Yard, South and West garages.
- **Tier 3, look table plus roof detail (everything else):** style, wall colour, roof colour, roof shape, signs at the ground floor. Every named building gets a checked entry. Unknown buildings get the varied default palette.

### 7.2 Reference pack first

For every Tier 1 and Tier 2 building, write `docs/sjsu/landmarks/<osm-id>.md`:

- 2-4 links to public photos (links only, never copy photos).
- Footprint source and OSM id. Height and floors with source.
- Roof shape, wall material and colour, trim colour, window layout, and signage.
- Main entrances (side of building) and any bridges, arcades, or covered walks.
- One measured width and depth to check scale.

### 7.3 Build rules for each model

1. A builder function in `src/world/sjsu/` (split `sjsu.ts` by building or keep shared helpers in `kit.ts`). Use world position and angle from the footprint's long side. Save the numbers in a small data file, not in code comments only.
2. Use the measured footprint. Match the outline first, then height, then major masses, then windows and doors, then signs. Do not invent towers or wings.
3. Colliders match the visible walls within 0.2 m. Steps and low walls get real collision. No invisible walls. Remove the matching OSM box through a data list `LANDMARK_REPLACED` keyed by OSM id. Delete the stale ids 4377 and `SAE_ID` from `REPLACED`.
4. Windows and doors: reuse the existing materials where they fit. Add new styles only where the kit cannot do it (for example SJSU precast bands, red brick with stone trim, Spanish Revival arcade and tile, curtain wall).
5. Signs: canvas signs only for names that exist on the real building. Put the text and position in the registry so the same name shows on the map.
6. Add a far proxy for each Tier 1 model (simple box mass with main colour) so distant views stay cheap.

### 7.4 Roofs

- Use the engine's gable/hip roofs where the lidar confirms them, not only on rectangles. For L-shaped and U-shaped buildings, use building parts or roof `k`/`f` records.
- Flat roofs: parapet, roof deck colour, skylights, and mechanical units placed from lidar or photo for every Tier 1 and Tier 2 building. The engine already draws random units; real placement is better.
- Solar panels, helipads, and railings only where real.

**Done when:** every Tier 1 has two matched camera angles with a real photo side by side; every Tier 2 has a look entry, correct height, correct roof, and main entrance; the title screen and the walk from Tower Lawn to the Student Union, MLK, and Washington Square have no plain grey or brown placeholder where a known building stands.

## 8. Phase 5: Streets, crossings, signals, transit, and objects (2-3 weeks)

### 8.1 Road geometry and markings

1. Derive width from real lanes: car lane 3.3-3.5 m, bike lane 1.5-2 m, parking lane 2.4 m, median as tagged. Fall back to class only when untagged. Drop the old quantized widths.
2. Build one mesh style per road class with: center line (double yellow on two-way), dashed white lane lines, turn arrows from `turn:lanes`, bike lane lines or sharrows, parking Ts, and edge lines. One-way streets get the right marks.
3. Make one-way rules and turn bans drive the traffic graph, not only paint. Fix junctions so all touching OSM ways share nodes and no car cuts across a sidewalk or plaza.
4. Keep car-free zones car-free: Paseo de San Antonio and Paseo de César Chávez, Tower Lawn paths, campus malls. Traffic must not spawn there.
5. Bridges and underpasses: model decks and walls for I-280 and SR-87 edges in the play box. No car drives off a bridge.

### 8.2 Crossings and signals

1. For every intersection in the core (4th, 7th, 10th, San Carlos, San Fernando, Santa Clara, San Salvador, Market, 1st, 2nd), read real controls from OSM and the ortho, then fill a hand list `data/source/survey/junctions.json`: signal or stop or yield, crosswalk style (ladder, two lines, none), curb ramps, median refuge, bike crossing.
2. Draw crosswalk bars, stop bars, and curb ramps from that list. Put pedestrian crossing edges in `nav.json` so people and cars respect them.
3. Signals: place poles, heads, pedestrian signals, and push buttons. Feed `nav.json` `sig` entries `[x, z, phase list]` so traffic stops at red. Time phases with simple fixed cycles that match observed real timing ranges (for example 12-20 s green on small streets).
4. Stop and yield signs at the right corners, facing the right way.
5. Street name signs at every core intersection, two blades per corner with the real names and block direction. Signs use the existing sign texture sheet or a new street-sign atlas.

### 8.3 VTA light rail

- Tracks down the 1st/2nd Street transit mall as one-way pairs, with rails, concrete slab, overhead poles and wires, platforms, shelters, ticket machines, and station signs.
- Stations in or near the play box: Santa Clara, Paseo de San Antonio, Convention Center, San Fernando, St. James. Use real platform positions from OSM and VTA.
- Trains: at least a simple two-car light rail vehicle that moves on the tracks and stops at platforms. Riders can board at a platform. Keep it local to each player like traffic if the server does not need it.
- Crossings: gates or flashing lights where rail crosses streets.

### 8.4 Street furniture and campus dressing

Place objects from data plus rules, not six hand points:

- Street lamps every 25-35 m along roads (staggered sides) and along campus paths, with the right campus lamp shape.
- Benches, bins, recycling bins, bollards, hydrants, bike racks, bike-share and scooter corrals, EV chargers, newspaper racks, mailboxes, vending machines, picnic tables.
- Bus shelters at VTA stops with route signs.
- Campus banners on light poles down Tower Lawn, 4th Street, and the Paseo. Banners use SJSU blue and gold text only; no copied seal artwork.
- Directory boards, wayfinding signs, parking signs and pay stations, emergency phones, art and statues (Victory Salute, Spartan statue, fountains, public art listed on the SJSU map).
- Storefronts: awnings, shop signs with invented names, sandwich boards, and outdoor tables on 4th, San Fernando, and San Pedro Square. Never use real logos or chain names.
- Hard limits to keep walking clean: no prop on a path center, no prop inside a building or tree, minimum 1.2 m clear walk width, no prop within 0.5 m of a door.

Budget: 3,000-6,000 placed objects in the core, all instanced by type. Add any missing prop meshes to the existing pool system (`src/world/world.ts`).

### 8.5 Trees

- Use OSM trees with species and height where tagged.
- Add a real tree layer for Tower Lawn, the Paseo, Library Lawn, Washington Square, and downtown parks from the ortho and SJSU landscaping references (redwoods, palms, sycamores, magnolias, plums, crape myrtles, oaks). Mark hand-placed trees in `data/source/survey/trees.json`.
- For empty blocks only, scatter background street trees with rules (species mix, spacing, setback), never in roads, buildings, or paths.
- Canopy size and height per species. Remove trees that clip walls.

**Done when:** a car follows one-way streets and stops at red lights; all core intersections have crosswalks and signs; the 1st/2nd Street mall has tracks, platforms, and wires; street-level shots of 4th Street, the Paseo, and the Student Union plaza have the same density of lamps, signs, trees, and people-scale detail as the real place. Check sign text and placement in the browser.

## 9. Phase 6: Map pictures, search, and navigation (1 week)

### 9.1 Map data and art

1. Rewrite `tools/sjsu/build_map.py` to read the built world (`public/data/c/*.json`, `registry.json`, `world.json`, `mapvec` sources), never the seed. It must run after `build_world.py` and `build_terrain.py` every time.
2. Generate `public/data/mapvec.json`: simplified roads (by class, with names), building polygons (with height and look colour), areas, rail, campus outline, water, and labels anchor points. Simplify to 0.5 m at full view. Keep it under 1.5 MB raw and under 400 KB gzipped.
3. Redraw the map UI (`src/ui/map.ts`) to draw vehicles and vector map from that file:
   - Colors: soft cream blocks, building fill from the look palette with a slight height shade, roads white and yellow by class, paths dashed tan, campus fill light blue-gold tint with a strong outline, parks green, water blue, rail line and station dots.
   - Draw at device resolution so zoom up to 7 px/m stays crisp. Use `map.jpg` only for the far city picture if wanted.
4. Regenerate `map_city.jpg` with new outer data (see Phase 7) and the hillshade, with the play box marked.
5. Delete the hardcoded `NAMED` list and empty `FAR_NAMES`. Mark major places in data (`major: true`), and add real far names from a data list (Santa Cruz Mountains, Mount Hamilton, Diablo Range, downtown San Jose).
6. Minimap: use the same palette, show paths, campus edge, rail, named streets at near zoom, target route, other players, and the same arrow. Check north and player heading match.

### 9.2 Search and labels

1. Search covers every registry entry, alias, campus code, POI category, and named place. Results show category icon, code, floors, and built year when known.
2. Tapping a result must fly the map there and, when used for a route or phone app, set the waypoint to the main entrance (not the centroid).
3. Zoom-based labels: streets at high zoom, building names with collision-free placement, campus districts and major labels at low zoom. No overlapping text boxes.
4. Add a legend toggle, a "You are here" button, filters (landmarks, food, parking, transit, services), and scale bar. Keep the ODbL credit visible.
5. Phone map app reuses the same data and opens at the player or the selected job/place.

**Done when:** every named building and campus code is searchable, tapping a result goes to the right door, the map matches an ortho overlay, labels do not overlap at three test zooms, the map shows the real campus shape and rail line, and a data rebuild updates the map with no manual step.

## 10. Phase 7: Outer ring, skyline, and far view (3-5 days)

1. Fetch OSM for the outer 10 km square. Build `roads_wide.json` (major roads only), `nav_outer.json` if needed, and a light building layer for the skyline (`farb.bin` format or a simple extruded box layer) with real heights for tall buildings, drawn only past the play box.
2. Use the outer landuse, parks, water, and airport outline in `map_city.jpg` so it no longer looks blank outside the play box.
3. Keep the 3DEP far relief. Verify named ridges and peaks line up with real directions. Remove generic comments about other cities.
4. Check the skyline from Tower Lawn, the Paseo, and the 10th Street edge against a real photo. Downtown towers should sit in the right places.

**Done when:** the horizon and the city map around the play box show real San Jose shapes, major outer roads line up with `photo_b`/`photo_c`, and far buildings do not appear inside the play box.

## 11. Phase 8: Checks that keep it accurate (runs in CI)

Add these scripts in `tools/sjsu/` and `tests/`:

| Check | Script | Fails when |
|---|---|---|
| Frame residual | `check_frame.py` | RMS > 0.75 m or max > 1.5 m |
| Photo overlay | `check_overlay.py` | Writes tiles and a pixel offset report; review on change |
| Data audit | `audit_map.py` | Missing required classes, unnamed core roads, buildings without height source, campus building missing, duplicate names, entrance missing, props inside walls, trees on roads, play-box overflow |
| Ground sync | `tests/sjsu-ground.test.ts` | Client and server height differ by > 1 cm at 200 points |
| Collision fit | `audit_map.py` | Landmark collider bounds differ from mesh bounds by > 0.2 m, or an OSM box stays under a landmark |
| Map freshness | `audit_map.py` | `mapvec.json` or map pictures are older than `c/*.json` or registry |
| Budgets | `audit_map.py` | Map vector > 1.5 MB, world data total > 16 MB, chunk over limit |
| Runtime smoke | manual + fixed views | Title, spawn, 8 fixed views, map open, and one route |

Visual check kit: `tools/sjsu/views.json` lists camera position, look-at point, time of day, and field of view for: title screen, Tower Lawn to Tower Hall, Student Union plaza, MLK entrance, 4th and San Fernando, Paseo de San Antonio, Washington Square, Event Center, San Pedro Square, and the VTA station. Capture before/after shots for every building or street change and compare with the real photo. Do not commit screenshots.

Also fix the broken legacy tests in CI or scope CI to the new checks, so the auto-deploy workflow stops running tests that fail on removed UW code.

## 12. Order of work and schedule

One developer, about 7-9 weeks. With two people, split data/tools from game/UI and run in parallel.

| Week | Work | Result |
|---|---|---|
| 1 | Phase 1 frame fit; Phase 2 OSM refetch; names and campus outline | Full-tag data, proven alignment, correct names |
| 2 | Phase 3 lidar heights, 1 m ground, sharp campus photo | True heights and ground; no floating buildings |
| 3 | Phase 4 Tier 1 rebuilds (Clark, MacQuarrie, Duncan, Science, ISB) and tuning of existing 9 | Main campus skyline and tour stops look right |
| 4-5 | Phase 4 Tier 2 models and look table; entrances; roofs | All campus buildings named and styled |
| 6 | Phase 5 roads, crossings, signals, rail | Streets work and feel real |
| 7 | Phase 5 furniture, storefronts, trees; Phase 6 map UI | Dense, readable, usable map |
| 8 | Phase 7 outer ring; Phase 8 checks and budgets; cleanup | Verified release |

If only one week is available: do Phase 1, Phase 2, lidar heights for campus buildings, the map vector redraw, and core street names, crosswalks, and signals. That gives the largest gain in accuracy per day.

## 13. Risks

| Risk | Handle |
|---|---|
| City ortho license blocks game use. | Use NAIP 0.6 m (public domain). Use city ortho only for tracing and checks. |
| Lidar download is large or slow. | Fetch only tiles over the play box first (about 6 km²). Cache in `data/source/lidar/` (gitignored). Commit derived 1 m grids or the build script. |
| OSM data is wrong or missing (missing Morris Dailey, wrong "South Hall"). | Fixes go in `data/source/survey/*.json` with a note and source, never by editing generated chunks. |
| 1 m ground grid grows download too much. | 1 m in the core only (about 1 km² = 4 MB raw, less after packing), 2 m outside. Pack grids at build. |
| Map vector too big. | Simplify by zoom, quantize coordinates to 0.25 m, split by chunk or load by quadrant. |
| Props and trees block play or hurt speed. | Rule checks in `audit_map.py`; instancing by type; distance culling; frame time test at 6 fixed spots. |
| Hand modeling takes too long. | Tier 1 first. Ship after 9-10 solid models if time runs out; Tier 2 can use strong look-table entries with real roofs. |
| Rebuild changes ids used by code or saves. | Keep building ids stable across rebuilds where possible. Landmarks map to OSM ids; the list is data-driven. |

## 14. First day checklist

1. Create the frame control points and run `check_frame.py`.
2. Fetch the full-tag OSM extract and count road names, building height tags, crossings, signals, and rail lines.
3. Fetch the 1 m lidar grids and compare lidar roof heights with the current `e` values for the 30 tallest buildings and 35 campus buildings.
4. Add the exported coverage report to `docs/sjsu/` and update the progress log in `docs/SJSU_REVAMP_PLAN.md`.
