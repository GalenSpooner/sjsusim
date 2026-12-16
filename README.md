# UW Simulator

A browser hangout on a college campus. You walk, skate and ride around the central and north campus with up to 23 other people and talk to whoever is standing near you. There is no story and nothing to finish.

This is an unofficial fan-made parody. It is not affiliated with or endorsed by the University of Washington.

## Run it on your computer

Needs Node 22.9 or newer.

```powershell
npm install
```

```powershell
npm run build
```

```powershell
npm start
```

Open http://localhost:3000. Open it in a second tab to see two players.

While changing code, run `npm run server` and `npm run dev` in two terminals and open http://localhost:5199.

## Put it online

The game and the multiplayer server are one Node program, so one host is enough. `render.yaml` describes it for Render: push this folder to a GitHub repository, then choose New, Blueprint in Render and pick that repository. Any host that runs Node and allows WebSockets works with the same two commands, `npm ci --include=dev && npm run build` and `npm start`.

- Voice chat needs https. Browsers only hand out the microphone on https pages and on localhost. Render gives every service an https address.
- Render's free plan puts the server to sleep after 15 minutes without visitors, and the next visitor waits about a minute. See https://render.com/docs/free.
- Campuses live in memory in one program. A restart empties them; open games reconnect by themselves. Do not run two copies behind one address.

## How campuses and limits work

- A campus is one copy of the world with a four letter code, such as `ABCD`. At most 24 people fit in it.
- Play puts you in the busiest campus that has fewer than 20 people, so people meet instead of being spread thin. Seats 21 to 24 are kept for friends who join with the code or the link `/ABCD`.
- When every campus has 20, a new one opens. At most 12 run at once, which makes 288 seats. After that people wait in line, see their place, and get the next free seat. `MAX_PLAYERS` (200) caps the whole server: once that many are on, newcomers wait in the same line, and codes, new campuses and Royale say the game is full.
- If someone is waiting, a player who has not moved for 10 minutes gives up their seat. Nobody is removed for idling otherwise.
- Someone who drops out has 45 seconds to come back to the same seat.
- Anyone can start a private campus. It is not listed and nobody is matched into it.

Change the limits with the settings in `.env.example`. Going past 24 is possible but costs frame rate: every nearby player is an animated character, and each one costs about 0.2 ms a frame on a laptop with integrated graphics.

## Voice chat

B turns it on. People are at full volume up to 13 feet away, fade out, and are silent at 100 feet. Walls muffle them. Sound goes directly between players. If two players cannot reach each other directly within six seconds, their voices go through the game server at lower quality. Nothing is recorded. The people list (Tab) has a mute and a hide button for each person.

## Lemon scooter racing

One lap of the Lemon Loop, about 1.25 miles: north campus, the Quad, Red Square and Drumheller Fountain. It is painted on the ground in yellow and drawn on the map.

- J joins the next race, from anywhere. J again backs out before the start. A race starts 19 seconds after the first person joins, and everyone who joined is lined up on a scooter.
- Ride through the checkered arches in order. Only riding a scooter counts.
- To drift, hold Shift and steer while moving. A long drift gives a burst of speed when you let go. Drifting and hard braking leave skid marks, which others see too. On a controller, hold RB and steer.
- Once someone finishes, the rest have 60 seconds.

The server runs the race for everyone on the campus. When you play alone the game runs it.

## What other players see

Everyone shares the clock, the weather, positions, movement, rides, drifting, races, tricks, emotes, chat and voice. These run only on your own screen: the students and cars, chess games, mog battles, S.S., Husk and Bob, and which scooters are parked where. Others still see you sitting at the chess board or flying.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Runs the built game and multiplayer on port 3000 |
| `npm run dev` | Dev server for the game on port 5199 |
| `npm run server` | Multiplayer server that restarts when its code changes |
| `npm run build` | Type check and build into `dist` |
| `npm test` | All tests, the multiplayer server included |
| `node tests/bots.mjs 20 ABCD` | Sends 20 walking bots to campus ABCD |

`/health` reports how many players and campuses there are.

Data sources and licenses are in `docs/assets.json` and on the Credits page in the game. Project notes are in `PROJECT_STATUS.md` and `docs/HANDOFF.md`.

## UW Royale

Pick UW Royale on the title screen, then Online or Practice (30 bots). A balloon carries the Husky Bus over campus. Space jumps and then opens the glider. Follow four clues to the hidden UW Token. Purple ? boxes hold pranks: Q uses one. R is Sense, which says how close you are. E interacts.


## The Tumbling (side mission)

Find Zoke Jogger on the Quad (gold "!") and ask about The Tumbling. A cutscene turns the sky red and raises nine red Colossal Giants out of Puget Sound. The Husky Bus drops you over the water with ODM gear: hold Q or E to hook a giant (or the bus), Space burns gas, left click slashes, R swaps blades, double-tap A or D to dash. One slash at the nape kills. Dying shows "You died" and returns you to the Quad, with no cutscene. If all giants fall, Oron Jogger jogs in and S.S., Husk and Bob take him down. You keep the gear: Z puts it on or off on campus (hooks on buildings and terrain). The sword is a CC0 model (`tools/models.json`, id `blade`); the hip units are built in code (`src/titan/odm.ts`). Code: `src/titan/` (`tumbling.ts` director, `odm.ts` gear, `colossi.ts` giants).

## Jimmy (undead865)

Jimmy dances in Red Square, in front of Suzzallo, filming himself with a phone on a tripod. Walk up and press E to join. You dance three loops in step with him, and the last one is recorded. Open Instadawg on your phone to watch it. His seven dances are also in the emote wheel and the Emotes app.

## Ragdoll

Scooters and bikes knock pedestrians over. They tumble, say something funny, and stand back up. Nobody is hurt, nothing bleeds, and everyone always gets up.

The player tumbles too: riding into a wall at speed, sprinting head-on into a wall, or dropping more than about 12 feet. After a few seconds the player stands up where the tumble ended, with no damage. Code is in `src/ragdoll/ragdoll.ts`.

## Challenging other players

Stand within about 10 feet of another player on a shared campus and press E on "Challenge <name>". Pick chess or a mog battle. They get a question with 20 seconds to answer, and nothing happens if they say no or do not answer. Players who are racing, flying, riding, in UW Royale, or already in a game are not offered, and cannot be asked.

Chess sits both players at an open table on the Quad lawn. Moves go over the network, and each browser checks the other player's move against the rules. A move that is not allowed ends the game and the sender loses. Resigning or standing up mid-game counts as a loss, and the other player wins. Online games do not change your chess rating. Wins and losses are kept as separate counts. Rematches swap colors.

A mog battle runs the same filmed scene in both browsers. They wait for each other between parts, and swap scores after each round. The bar pulls by the difference in the two scores, and a dead-even bar goes to sudden death, where the more accurate press wins. A win is worth 30 aura and a loss costs up to 20. Walking out counts as a loss, and the other player wins if you leave.

The server only relays messages and keeps track of who is playing (`server/duel.js`). The client side is `src/net/duel.ts`, with `online` methods in `src/chess/chess.ts` and `src/mog/mog.ts`.
