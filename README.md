<div align="center">

<img src="docs/images/hero.webp" alt="A player riding a yellow scooter across Red Square in front of a Gothic library" width="100%">

# UW Simulator

**A multiplayer college campus in your browser. Skate it, race it, get a job on it, fight giants over it.**

[![CI](https://github.com/TheAgencyMGE/uw-simulator/actions/workflows/ci.yml/badge.svg)](https://github.com/TheAgencyMGE/uw-simulator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-4b2e83)](LICENSE)
[![Node 22.9+](https://img.shields.io/badge/node-22.9%2B-4b2e83)](package.json)
[![Three.js](https://img.shields.io/badge/three.js-r187-e8c547)](https://threejs.org)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-e8c547)](CONTRIBUTING.md)

[**Quick start**](#quick-start) · [**Guidebook**](docs/GUIDEBOOK.md) · [**Contribute**](CONTRIBUTING.md) · [**Architecture**](docs/ARCHITECTURE.md) · [**Host it**](SETUP.md)

</div>

> Unofficial fan parody. Not affiliated with, endorsed by or sponsored by the University of Washington.

## What is this?

A walkable version of the University of Washington campus and the streets around it, built from open map data and lidar. There is nothing to install and no account to make. Open it, pick a look, and you are on campus with up to 23 other people.

There is no main quest. There is a kitchen that is on fire, a goose that wants your money, a retired professor who will beat you at chess, and a man who needs twenty cups of water.

<table>
<tr>
<td width="50%"><img src="docs/images/quad.webp" alt="The Quad with pink cherry trees in bloom"><br><b>The Quad</b>, always in bloom</td>
<td width="50%"><img src="docs/images/red-square.webp" alt="Students walking across a brick plaza between libraries"><br><b>Red Square</b>, slippery when wet</td>
</tr>
<tr>
<td><img src="docs/images/tumbling.webp" alt="A player swinging toward nine red giants under a red sky"><br><b>The Tumbling</b>: nine giants, one sword</td>
<td><img src="docs/images/kitchen.webp" alt="A burger kitchen seen from above with a timer and an order ticket"><br><b>Co-op kitchens</b> for up to four cooks</td>
</tr>
</table>

## What you can do

| | | |
|:---:|:---:|:---:|
| <img src="public/news/race.webp" alt="Scooters racing"><br>**Race** scooters and cars with drifting, items and jumps | <img src="public/news/football.webp" alt="A football match"><br>**Play football** with up to 11 people on your side | <img src="public/news/jobs.webp" alt="A burger stand on the Ave"><br>**Work** nine jobs, from burger cook to giant's dentist |
| <img src="public/news/barber.webp" alt="The barbershop on the Quad"><br>**Cut hair**, including your friends' | <img src="public/news/carry.webp" alt="A student being carried overhead"><br>**Pick up and throw** nearly anything | <img src="public/news/security.webp" alt="Campus security chasing a player"><br>**Run** from campus security |
| <img src="public/news/pets.webp" alt="Pets for sale"><br>**Adopt** a puppy, a cat or a goose named Regret | <img src="public/news/buses.webp" alt="A city bus"><br>**Ride** the 45 and walk around inside | <img src="public/news/rides.webp" alt="Odd vehicles"><br>**Drive** a couch, a hot dog or a swan |

Also: skateboard tricks, wall runs, chess, mog battles, co-op side missions, a working phone, day and night, rain, and geese.

**The [Guidebook](docs/GUIDEBOOK.md) explains all of it**: controls, jobs, missions, secrets and prices.

## Quick start

You need [Node.js](https://nodejs.org) 22.9 or newer and a browser with WebGL 2.

```sh
git clone https://github.com/TheAgencyMGE/uw-simulator.git
cd uw-simulator
npm install
npm run build
npm start
```

Open http://localhost:3000. Open it in a second tab to see two players.

**First minute:** `WASD` walks, the mouse looks, `E` interacts, `F` gets you a skateboard, `↑` opens your phone, `N` opens the map.

### Working on the code

Run these in two terminals, then open http://localhost:5199. Changes to the game reload by themselves.

```sh
npm run server
```

```sh
npm run dev
```

| Command | What it does |
|---|---|
| `npm start` | Runs the built game and multiplayer on port 3000 |
| `npm run dev` | Dev server for the game on port 5199 |
| `npm run server` | Multiplayer server that restarts when its code changes |
| `npm run build` | Type check and build into `dist` |
| `npm run check` | Type check only |
| `npm test` | All tests, multiplayer server included |
| `node tests/bots.mjs 20 ABCD` | Sends 20 walking bots to campus `ABCD` |

## How it works

| Part | Built with |
|---|---|
| Game | TypeScript, [Three.js](https://threejs.org), [Rapier](https://rapier.rs) physics, [Vite](https://vite.dev) |
| Server | Node.js, [Express](https://expressjs.com), [Socket.IO](https://socket.io) |
| Campus | [OpenStreetMap](https://www.openstreetmap.org/copyright), City of Seattle open data, USGS lidar, processed by Python scripts in `tools/` |

- **One program.** The same Node process serves the game and runs multiplayer. There is no database and no build step on the host beyond `npm run build`.
- **Solo is not a lesser mode.** The rules for races, kitchens, football and missions live in `server/` as plain JavaScript. Online the server runs them. Alone, your browser runs the same files.
- **The server checks movement.** Speed, jumps and flying are verified against the same terrain the game draws. See [server/move.js](server/move.js).
- **The world streams in** as small chunks around you, so it runs on a laptop with integrated graphics.

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Host your own

Any host that runs Node and allows WebSockets works. [SETUP.md](SETUP.md) walks through a free server step by step, and [render.yaml](render.yaml) is a ready blueprint for Render (a paid plan). Limits and other settings are in [.env.example](.env.example).

A campus holds 24 people by default. When every campus is full a new one opens, and when the server is full new players wait in line and see their place.

## Contributing

Yes, please. Bug reports, fixes, new jobs, better hats. Start with [CONTRIBUTING.md](CONTRIBUTING.md), which lists good first things to work on. Everyone is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

- Found a bug? [Open an issue](https://github.com/TheAgencyMGE/uw-simulator/issues/new/choose).
- Found a security hole? Please report it privately: [SECURITY.md](SECURITY.md).

## License

The code is [MIT](LICENSE). Models, sounds, textures and map data belong to their authors and keep their own licenses, which are listed in [NOTICE.md](NOTICE.md) and on the Credits page in the game.

Made by [Ryan Panda](https://github.com/TheAgencyMGE) with help from [Arya Gummadi](https://github.com/bulkypanda), [m00grin](https://github.com/m00grin) and [other contributors](https://github.com/TheAgencyMGE/uw-simulator/graphs/contributors).
