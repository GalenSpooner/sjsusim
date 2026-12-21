# SJSU Simulator

**A walkable San Jose State University and downtown San Jose in your browser.**

Unofficial fan project. Not affiliated with, endorsed by, or sponsored by San José State University.

> **Status: revamp in progress.** The game is being rebuilt around San Jose State University. The current build still carries legacy features, names and data from UW Simulator, the engine it started from. The full plan is in [docs/SJSU_REVAMP_PLAN.md](docs/SJSU_REVAMP_PLAN.md).

## What is this?

A 3D browser game set on the San Jose State campus and the streets of downtown San Jose. You can walk, run, jump, ride a skateboard, scooter, bike or car, and play alone or with friends on a shared campus.

The world is built from open map data:

- **OpenStreetMap** for building footprints, roads, paths, trees and named places.
- **U.S. Geological Survey (USGS) 3DEP** for ground elevation.
- **USGS National Map** aerial imagery for the ground photos.

The map, photos and ground data are being replaced with San Jose data as part of the revamp. See the plan for the current phase.

## Running it

You need [Node.js](https://nodejs.org) 22.9 or newer and a browser with WebGL 2.

```sh
npm install
npm run build
npm start
```

Open http://localhost:3000. Open it in a second tab to play with two people.

**First minute:** `WASD` walks, the mouse looks, `E` interacts, `F` rides a skateboard, `N` opens the map.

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
| `npm test` | Tests, multiplayer server included |

## How it works

| Part | Built with |
|---|---|
| Game | TypeScript, [Three.js](https://threejs.org), [Rapier](https://rapier.rs) physics, [Vite](https://vite.dev) |
| Server | Node.js, [Express](https://expressjs.com), [Socket.IO](https://socket.io) |
| World data | OpenStreetMap, USGS 3DEP, USGS National Map imagery, processed by Python scripts in `tools/` |

- **One program.** The same Node process serves the game and runs multiplayer. There is no database and no build step on the host beyond `npm run build`.
- **Solo uses the same rules.** Shared games run on `server/` as plain JavaScript. Online the server runs them. Alone, the browser runs the same files.
- **The server checks movement.** Speed, jumps and flying are checked against the same ground data the game draws. See `server/move.js`.
- **The world streams in** as small chunks around you.

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Host your own

Any host that runs Node and allows WebSockets works. [SETUP.md](SETUP.md) walks through a free server step by step, and [render.yaml](render.yaml) is a ready blueprint for Render (a paid plan). Limits and other settings are in [.env.example](.env.example).

A campus holds 24 people by default. When every campus is full a new one opens, and when the server is full new players wait in line.

## Contributing

Yes, please. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the revamp plan in [docs/SJSU_REVAMP_PLAN.md](docs/SJSU_REVAMP_PLAN.md). Everyone is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

- Found a security hole? Please report it privately: [SECURITY.md](SECURITY.md).

## Credits and license

The code is [MIT](LICENSE). It comes from UW Simulator by Ryan Panda and contributors.

Models, sounds, textures and map data belong to their authors and keep their own licenses. See [NOTICE.md](NOTICE.md) and the Credits page in the game. UW-specific assets from the original engine are listed for removal and are not part of the San Jose game.
