# UW Simulator: project status

Working notes kept while the game was being built, oldest first. Parts are out of date. For the current picture read [ARCHITECTURE.md](ARCHITECTURE.md).

Engine: Three.js r187 + TypeScript + Vite + Rapier. Units are metres. x = east, z = south, y = elevation (NAVD88). Origin UTM 10N (552140, 5278520).

## State on 2026-12-14
A multiplayer hangout game on central and north campus, up to 24 people per campus, with proximity voice chat. `npm run build` and `npm test` pass and the production build was played in a browser by two players at once and with 22 bots. How to run and host it, the limits and the settings are in [README.md](../README.md). Known gaps are in [docs/HANDOFF.md](HANDOFF.md).

Lemon scooter racing and drifting: `server/race.js` holds the course (`PATH`) and the rules and is used by both the server and the game, `src/game/race.ts` draws the course, arches and board, `src/vehicles/skid.ts` the skid marks, drifting is `driftStep` in `src/vehicles/vehicles.ts`.

Taken out for the first version: story and missions, all interiors and doors, the U District, University Village, the stadium, IMA and hospital areas. The map data for those areas is still there; `src/world/bounds.ts` draws the smaller border. The version with the story is in `archive/story-version-2026-12-14.tar.gz`.

- Server: `server/` (`index.js` web server, `lobby.js` matching, waiting line and limits, `campus.js` one campus, `sockets.js` messages, `validate.js` cleaning of everything players send, `config.js` settings).
- Client networking: `src/net` (`net.ts` connection and seat, `proto.ts` the 28 byte movement packet, `others.ts` other players, `voice.ts` voice chat). Gestures are in `src/npc/emotes.ts`, the people list, chat and campus picker in `src/ui/social.ts`.
- Only positions, movement, rides, tricks, gestures, looks, chat, voice, time and weather are shared. Students, traffic, chess, mog battles, S.S., Husk and Bob run on each player's own computer.
- Mog battles: four fictional rivals stand in Red Square. Code is in `src/mog` (`cast.ts` rivals and tuning, `face.ts` face shapes, `stage.ts` overlay, `mog.ts` director). Three rounds move one bar; a full bar wins, an empty bar or walking out loses. Aura and wins are kept in the save as `stats.aura`, `stats.mogs`, `stats.mogLost` and `stats[rival id]`.
- Chess: four tables on the Quad lawn. Code is in `src/chess` (`rules.ts` move rules, `worker.ts` opponent, `cast.ts` players, `lawn.ts` tables and pieces, `hand.ts` arms, `sheet.ts` panel, `chess.ts` the game). Sounds come from `tools/make_chess_sounds.py`.
- Resigning a chess game plays a 50 second film that Space skips: `rage.ts` directs it, `giant.ts` is the giant (bodies built by `tools/giant.py`), `space.ts` is the Earth, the planet and the explosion. The space part is a separate scene, drawn instead of the world while `rage.view` is set.
- Husk and Bob the Mongoose (O): two companions. Code is in `src/pals` (`pals.ts` behavior, menus and fetch, `walker.ts` how they follow, `dog.ts` Husk's body and gait, `bob.ts` Bob's costume, `lines.ts` what they say). Husk's model comes from `tools/husk_coat.py` and `tools/husk_mesh.mjs`, Bob's clothes from `tools/bob_cloth.py`, the barks from `tools/make_dog_sounds.py`. Favors have cooldowns, kept in the save as `stats.at_*`. They are not saved as present: press O again after loading.

## Data pipeline (run from the project folder, in this order)
1. Fetch, inside `data/raw`: `fetch_gis.py`, `fetch_lidar.py`, `fetch_imagery.py`
2. `tools/process.py` writes `public/data`
3. `tools/apply_looks.py` (facades checked against photos, from `tools/looks.json`)
4. `tools/apply_roofs.py`
5. `tools/apply_signals.py` (traffic lights)
6. `tools/clear_roads.py` (moves trees off roads)
7. `tools/clear_overlaps.py` (moves or drops trees, props and parked cars that overlap, stairs inside buildings, and footpaths through walls)
8. `tools/clear_clipping.py` (narrows tree crowns at walls, removes trees with trunks against a wall)
9. `tools/build_credits.py` after adding or removing any asset

`tools/make_far.py` builds the view beyond the map (Rainier, downtown, Lake Washington).

## Facts already established
- OSM Overpass, Seattle Building Outlines 2023, USGS 3DEP DTM, USGS lidar EPT `WA_KingCo_1_2021` and USGS Imagery tiles (max zoom 16) all work. NAIPPlus exportImage returns 504.
- Lidar has no building class, so heights are DSM minus DTM inside footprints. Lidar is from 2021; newer buildings fall back to OSM levels.
- Development machine: integrated AMD GPU, 14 GB RAM, little free disk.

## Commands
See [README.md](../README.md). `npm test` takes about a minute and a half. `npm run check` only checks types. Add `?mute` to the address to silence the game and `?debug` to expose `G` and `D` in a build.

## Trailer
`trailer/uw-simulator-teaser.mp4`. How to film and cut it again: `docs/HANDOFF.md`, "Teaser trailer".

## The Tumbling (2026-12-14)
Side mission in `src/titan/`. Arena is open water at x -11500 (the far view's real sound, water plane at y 2). Giants: `Giant.make()` (red, hornless, male, 130 m), walk east, lose line 300 m east of start. Gear persists as `G.s.stats.odm`; Z toggles on campus. Checked in browser: Zoke prompt and dialogue, red sky cutscene, giants rising, bus ride, hook and boost toward a nape, slash kill, all-giants-dead finale start. Not checked end to end by hand: dying by swat, Oron takedown frames, gear use on campus buildings.

## Jimmy, undead865 on Instadawg (2026-12-15)

Done and checked in the browser, playing alone: his jacket, hood, hair and glasses, the tripod, all seven dances, joining with E, the recorded clip in the Instadawg feed, the clip after a reload, and the larger emote wheel. Not checked: the dance music by ear (tests run muted), and other players seeing the new dances online.

## Ragdoll (2026-12-15)
Harmless ragdoll for pedestrians and the player. No damage, no blood, always a get-up. Triggers: scooter or bike runs into a pedestrian, player crashes a ride at over 7.5 m/s, player sprints into a wall, player falls faster than 11 m/s. Tested in the browser (muted): scooter and bike hits on pedestrians, three at once, ride crash, sprint bump, 14 m drop, 4 m drop (no tumble). Not tested: other players do not see the tumble (not replicated online), skateboards do not hit pedestrians, no sound beyond one soft thud. A physics panic ("recursive use of an object") showed up twice in early test sessions and was not reproduced in about 60 later runs.

## Challenges to other players (2026-12-15)
Chess and mog battles between two real players on a shared campus. Server relay `server/duel.js` (asks, answers, move and sync messages, rematch, ends on leave or disconnect) with two new server tests (17 total). Client: `src/net/duel.ts` (`G.duel`), "Challenge <name>" prompt, `Chess.online` (open fifth table on the lawn, moves checked locally, rematch swaps colors, PvP stats kept apart from the NPC rating) and `Mog.online` (both browsers run the scene, barrier syncs, score swap, sudden death by press error). Tested in the browser (muted) against a live local server, with a second socket client driven from the same page: ask and accept, chess moves both ways, an illegal move forfeiting, resign, rematch with swapped colors, standing up, mog rounds with score swap, opponent leaving mid-battle, walking out, the incoming-challenge dialog. Not tested: two real browsers at once, voice or audio during a game, a slow or lossy connection, a game while the other player is far away or has the other's avatar hidden by distance, and mog button-mashing rounds by a human against a human. Known gaps: other players on the campus see the two players' avatars at their normal spots (chess) or hidden (mog) but not the game itself; a mid-game move that arrives while the receiver is still animating their own move waits in a queue.
