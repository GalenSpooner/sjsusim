# Handoff (2026-12-14)

## Scooter racing and drifting

Checked in the dev server, alone:
- Joining, the countdown, a full lap steered by a script through the ordinary keys (all checkpoints, about 2:00, never stuck), the finish and the results.
- Drifting and skid marks, the course on the minimap and the full map.
- Two players in one race, on the real server with real sockets (`tests/server.mjs`): slots, start, walking and short cuts not counting, finishing, ending.

Not checked:
- Two game windows racing each other: another player's drift pose and skid marks have not been seen on screen.
- A person driving the loop, drifting with a controller, and the screech sound (never listened to).


## Multiplayer version

Checked, production build unless noted:
- Two browser tabs on one campus: joining by Play and by invite link, names, tags, bubbles, chat, walking, skateboard, scooter, bike, sitting, all 8 gestures, flying, kickflip, backflip and wall run as seen by the other player.
- A full campus: 24 of 24 with 22 walking bots (`tests/bots.mjs`). With everybody close by, a frame took 21 ms against 16 ms alone, measured with the graphics card forced to finish each frame.
- The waiting line on a two seat server: shown on screen, then seated automatically when a seat came free.
- Losing the server: "Reconnecting" is shown and play goes on; after a restart both players were put back on the same campus. With no server at all the title says so and Play alone works.
- A player whose tab is in the background stays in the world and is marked as away.
- Voice with generated tones between two tabs on one computer: full close by, quieter with distance, silent past 100 feet, reconnecting on return, and the detour through the server.
- The phone: all apps fit without scrolling at 1920x1080 and 1280x720.
- Overlaps: scripted scans of stairs, trees, props, parked cars and footpaths against buildings came back clean after `tools/clear_overlaps.py`.
- A clean copy installed, built and started with the commands in `render.yaml`.

Not checked:
- Voice with real microphones, between different networks, and with a TURN server. Connections that cannot go direct use the detour through the server, which was only tried on one computer.
- A real host. `render.yaml` has not been run on Render.
- Firefox, Safari, phones and controllers.

Measured at 1920x1080 in the test pane on integrated AMD graphics, alone on campus (frame ms, draw calls):

| Place | Before | After |
|---|---|---|
| Quad | 20.3, 498 | 13.2, 321 |
| Red Square | 15.2, 518 | 13.1, 349 |
| Fountain | 17.9, 390 | 11.5, 310 |
| North campus | 23.2, 481 | 10.8, 336 |
| The W | 18.4, 517 | 10.4, 367 |

The before numbers come from the normal loop and the after numbers from frames run back to back with the graphics card forced to finish, so read the frame times as approximate. A first visit downloads about 23 MB.

# Earlier notes, from the story version

Everything below about missions, interiors, doors and the Ave describes the version in `archive/`.

## Checked by playing or measuring
- Title, character creation, new game, continue, credits, settings.
- All 22 missions finished by a test script that teleports between goals.
- Riding a scooter to the west and east map edges: warning, countdown, return to spawn. On foot at six more places.
- Backflips (jump + X) on foot, scooter and bike: in the open, against a wall, under an awning, indoors, and a double from a 22 m drop. `Flip` is in `src/vehicles/ride.ts`; door and shop awnings now have colliders so flips stay under them.
- S.S. (M calls him, the map moved to N). Viewed frame by frame: the landing, getting up, carrying the player, a short flight, two long flights (day and night), the view from 490 feet, car lift, heat vision, speed laps, double backflip, dance, food delivery, following on foot and on a bike, and leaving. Also checked: calling him from a scooter, indoors (he refuses) and at night; picking water or the map edge (he refuses); homework, money, energy, fines, weather and time favors; skipping the landing; leaving on his own past 150 m. Code is in `src/hero`; the model comes from `tools/hero.py`. `tests/hero.test.ts` covers the typed requests.
- Fixed along the way: grass on brick along 128 m chunk borders; `blockedAt` missed buildings that cross a chunk border; Campus Safety could still catch you after your heat was cleared; getting off a bike or scooter left you standing in it.
- Minigames won by script: row, dance, lab, focus, hoop, tape.
- Wallrun (sprint and jump beside a wall, jump again to kick off): run with the wall on the left and on the right, outdoors. The torso leans away from the wall on both sides (head 0.71 to 0.80 m from it, feet 0.10 to 0.46 m). Code: `wallrun` in `src/player/player.ts`, pose: `wallPose` in `src/vehicles/ride.ts`, test helper: `trailer/wall.js`.
- Fixed along the way: the player slowly sank into lawns while standing (feet vanished); long hair was tied to the head alone and passed through the chest.
- Doors walked through at Denny, Kane, Odegaard, Suzzallo, ECE, Physics, Gates Center, HUB and Gerberding.
- `npm test`: every one of 395 UW buildings has a reachable interior; no furniture overlaps furniture, walls, doors or windows.
- Mog battles, at 1920x1080 with a scripted player pressing keys: full wins against Kyle and Thorne, a full loss, the locked rival, rematch, Esc and walking out, and the return to normal play. Every kind of shot was viewed. About 40 frames per second in a battle, 51 in the square outside one.
- Chess, at 1920x1080: selecting, moving, capturing, castling, en passant, promotion, check, winning by checkmate, both colors, keyboard, taking back, resigning, playing again, resuming, all four tables by day and by night.
- Chess resignation film: watched in still frames from start to end by day and night, partly in rain, with the female and the male giant and in an 860x955 window; skipped with Space in the middle; play again and stand up afterward. Typical frame 16.7 ms, worst 100 ms.
- Husk and Bob, at 1920x1080: calling, following on foot, on a bike up to 26 mph, through Odegaard and up one flight of stairs; fetch, petting, shaking, lying down, staying, calling back, going home; leading the player 420 feet to a rubber duck; Bob's menu, the club question, the daily money; S.S. arriving, the laps, the faint, a flight and the reunion; the food, directions, trouble and hype favors; a skateboard; a night walk; a chess game beside them and its resignation film (they are hidden during it and come back). They cost about 2.5 ms of script time a frame in the test pane.
- Fixed along the way: walking up indoor stairs almost stood still, because the player was pressed into the slope while on the ground (`src/player/player.ts`).

## Not checked
- S.S. on a controller (he has no button there), his sounds, and his fit with every player body type.
- Sound was confirmed by signal only. Nobody has listened to the mix.
- Wallrun indoors, with a controller, and a backflip out of a wall kick.
- Frame rate in a normal browser window (only the test pane was measured).
- Skateboard and night bike races were not finished by steering, only by the teleporting script.
- Safari, Firefox, phones and game controllers.
- Chess and the resignation film: the sounds were never listened to, only measured. A controller, the low quality setting, and the texts for losing by checkmate and for a draw were not tried.
- Mog battles: the music and effects were never listened to, the difficulty was not tried by a person, and sudden death (a near tie after three rounds), a controller and the low quality setting were not run.
- Husk and Bob: the barks were never listened to. Cars, heavy rain, a mog battle with them present, a controller, the homework favor with homework due, and paying off fines were not tried.

## Known gaps
- Facade colours and materials for 86 buildings were set by hand from photos or descriptions. The other buildings use outline, height and a style guessed from their type.
- Brotman Baty and George F. Russell Jr. Hall are still unchecked against a photo.
- Trolley wires on 15th, 45th and Campus Parkway are missing.
- 111 buildings newer than the lidar use OSM levels or defaults. Six UW structures have no mapped entrance and use a fallback door.
- Mog battle close-ups show a small dark gap between neck and collar on some outfits (Thorne's suit, the default player shirt).

## Teaser trailer
`trailer/uw-simulator-teaser.mp4` (49 s, 1920x1080, 60 fps). Every shot is game footage stepped at exactly 60 fps.
1. `npm run build`, `npm run preview`, then `node trailer/receive.mjs <clips dir> <ffmpeg path>`.
2. Open the preview with `?mute&debug` at 1920x1080, import `rec.js` and `shots.js` from the receiver and call `R.rec(S, ['bike'])` for a shot.
3. `python trailer/build.py <song> <clips dir> <work dir> <out.mp4>` cuts it to the beat.

A clip can open with leftover frames from an earlier take. The start times in `EDL` skip them; check these again after filming a shot.

The song is a commercial recording supplied by the project owner. It is not in this repository and no licence for it is recorded, so a public upload may be claimed or muted.

## Testing tools
In a build opened with `?mute&debug`, or in the dev server: `await D.pump(ms)` runs frames, `await D.step(seconds)` steps at a fixed rate, `G` is the game state.

Test helpers used for screenshots and scripted play are in `tools/dev`. Copy them into `public/` to use them with the dev server, and remove them before a build.

## Last measurements
Frame time, AMD Ryzen 7 7730U with integrated graphics, 1920x1080, medium, full render resolution, every frame waited out (average / p95 in ms). Other programs were running.

| Place | Before | After |
|---|---|---|
| Red Square | 36.9 / 38.4 | 24.9 / 26.3 |
| Quad | 46.1 / 48.1 | 29.8 / 31.3 |
| The Ave, day | 45.0 / 49.8 | 30.0 / 31.0 |
| The Ave, night | 38.2 / 40.0 | 29.5 / 30.9 |
| Fountain | 42.6 / 46.5 | 28.2 / 33.7 |

In the normal game loop with automatic resolution on, after the last round of changes: 56.9, 58.9, 53.7, 50.8 and 59.0 fps in the same order. Render resolution fell to 65% at the first four and 85% at the fountain.

What changed: simpler far crowd and tree meshes, shadow-only stand-ins (`src/core/lod.ts`), culling outside the view, the distant land and houses cut into sectors and drawn after the local world (`SPLIT` in `src/core/post.ts`), a packed color buffer, fewer ambient occlusion samples and sun shadows every second frame below high quality, and automatic resolution that aims for 60 (`adapt` in `src/main.ts`). Measure again with `tools/dev/perf.js`.

Traffic lights near 45th and 15th: 119 crossings, 2 on red (both about half a metre over the line as the light changed), 3 on amber.

## Visual pass, 2026-12-14
- UW Royale uses downloaded bus, balloon and ram-air parachute models in purple and gold. Credits are in `public/assets/credits.json`.
- The salute emote and the one-arm flying pose are gone.
- UI text was cut across the game and colors limited to purple, gold and neutrals.
- Roofs: pitched roofs have a ceiling over the footprint, roofs are solid, parapets have an inner face.
- Trees were pulled out of walls (`tools/clear_clipping.py`).

Checked: `tsc`, `npm test`, `npm run build`; screenshots of the title, settings, bus, several roofs; standing on four roofs.
Not checked: online match after this pass, victory cutscene after this pass, most individual buildings.

## The Tumbling, 2026-12-14
New folder `src/titan/`. `Tumbling` is created in main.ts (`G.titan`), updated after royale, owns the camera during cutscenes and flight. `Gear` is the ODM controller (works with a `Field`: sea field in the mission, campus field after). Sky has `red` (0 to 1) uniform. Swords: `public/assets/models/blade.glb`, CC0, held via the hand bone matrix with blade axis hand-local (0,-1,.2). Edge teleport, autosave and fast-travel are blocked while `G.titan.air` or `.on`.

## Jimmy (undead865), 2026-12-15
Players see `NAME` in the world and `USER` on Instadawg, both at the top of `undead.ts`. The code still calls him Undead.
New folder `src/undead/`. `Undead` is created in main.ts (`G.undead`), updated right after the player on the same time step so both dancers stay in step, and owns the camera while `on`.
- `puffer.ts` grows the jacket from the sweater mesh of outfit 8 at load (welded, split once, pushed out into rows) and builds the hood, glasses and tripod in code. No outside assets. The hood is sized by `HOOD`, `RX`, `RY`, `RZ`; `a0` sets how much of the face shows.
- `dances.ts` holds seven original eight-beat loops, each a function from beat to pose, baked into shared clips. A new dance needs an entry in `DANCES`, in `EMOTES`, and at the end of `CLIPS` in `net/proto.ts` (the order is the wire format).
- The clip is 32 square frames on one JPEG sheet (`Post.clip`, about 600 KB), taken from the canvas with `G.ui.grab` and played with CSS steps. Only the newest Undead post is kept.

## Ragdoll, 2026-12-15
`src/ragdoll/ragdoll.ts`. `Rags` is created in main.ts as `G.rag` and updated at the end of the `!hold` block. A `Doll` is eleven capsule bodies on spherical joints, built from the current bone poses, so it starts from any animation. Collision group 64 touches terrain, buildings, props and cars only, so dolls ignore each other and the player capsule. Each frame the bodies drive the bones. When the doll settles (or after 4.5 s for NPCs and 7 s for the player) the bodies are removed and the pose blends to the idle animation over 0.7 s.
Pedestrians: `G.rag.hit(npc, velocity)`; the Npc is set to idle while down and its position follows the doll. The player: `G.rag.tumble(velocity)` or `G.rag.crash(forward, speed)`; `Player.rag` blocks input and the capsule is disabled. Triggers are in `vehicles.ts` (`small`) and `player.ts` (`bump`, fall check in `Rags.update`). Knee and elbow limits are soft corrective torques, not hard joint limits.

## Challenges, 2026-12-15
Server: `server/duel.js` (`Duels`, one per campus, created in `Campus`). One socket event `duel` with `op`: `ask`, `yes`, `no`, `msg` (`t: 'mv'` with a move number, or `t: 'sy'` with a short key and a number), `again`, `end`. Server to client: `ask`, `no`, `start` (with slot, white, a shared seed), `msg`, `end`. It validates shapes and sizes only, never chess rules. Disconnect and leave call `Duels.leave`.
Client: `src/net/duel.ts`. `Duels` is `G.duel`; `Match` is the line between two browsers, with `move`, `note`, `sync(key, number)` (a two-way barrier that returns the other side's number, or null if they left or took more than 90 seconds), `again`, `end`. `Others` has a `taken` flag so the game, and not the network, places the other player's avatar.
Chess: `Chess.online(match, other)` runs `play` at the open table `OPEN` (index 4 of `SPOTS`). Slot 1 turns the table half way. `pump()` plays queued moves once the board is `live`. Mog: `Mog.online(match, other)` builds a pseudo `Rival` and runs `battle`. Round scores use T = 0 on screen and the real value after the swap.
Test trick: a second socket from inside the page (`new G.net.sock.io.constructor(uri, { forceNew: true }).socket('/')`) acts as the other player. The dev server needs `npm run server` running for the proxy.
