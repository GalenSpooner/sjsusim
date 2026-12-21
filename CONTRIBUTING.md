# Contributing to SJSU Simulator

Thanks for wanting to help. Bug reports, typo fixes, landmarks, better physics, new hats: all welcome, and you do not need to be a game developer.

SJSU Simulator is an unofficial project. It is not affiliated with or endorsed by San José State University.

The game is being rebuilt around San Jose State University. Read [docs/SJSU_REVAMP_PLAN.md](docs/SJSU_REVAMP_PLAN.md) first. The most useful help right now is work that moves a phase of that plan forward.

## Ways to help

| You want to | Do this |
|---|---|
| Report a bug | [Open a bug report](https://github.com/GalenSpooner/sjsusim/issues/new/choose) |
| Suggest an idea | [Open a feature request](https://github.com/GalenSpooner/sjsusim/issues/new/choose) first, before writing a lot of code |
| Fix something small | Just open a pull request |
| Report a security problem | Do it privately: [SECURITY.md](SECURITY.md) |
| Help the revamp | Pick an open item from the plan and say so in an issue first |

### Good first things to work on

- **Build a campus landmark.** Hand-built models live in `src/world/sjsu.ts`. Pick a building from Phase 2 of the plan and check it against public photos.
- **Correct map data.** Building heights, footprints, street names and missing places in `public/data/`.
- **Write better lines.** The people you meet are in [src/game/data.ts](src/game/data.ts).
- **Add or re-theme a place.** Campus spots and named positions belong in one places file. No UW names or places.
- **Write a test** for a shared rule in `server/`, using [tests/kitchen.mjs](tests/kitchen.mjs) as the pattern.

Bigger things that would help a lot:

- **Touch controls.** The game needs a keyboard or a controller today.
- **Translations.** All text is written straight into the code.
- **Relay-only voice chat.** See [Voice chat](#voice-chat) before you start.

## Set up

You need Node.js 22.9 or newer. Fork the repository, clone your fork, then:

```sh
npm install
```

Run these in two terminals and open http://localhost:5199:

```sh
npm run server
```

```sh
npm run dev
```

The game reloads when you change `src/`, and the server restarts when you change `server/`. Useful additions to the address:

| Address | Effect |
|---|---|
| `?mute` | No sound |
| `?debug` | Puts the game objects on `window.G` and test helpers on `window.D`. Always on in the dev server |

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains where everything lives.

You do not need Python to play or to work on `src/`. The scripts in `tools/` rebuild the world data, models and sounds, and their results are already in `public/`.

## Make a change

1. Make a branch on your fork. Nobody pushes directly to `main`.
2. Keep it to one fix or feature.
3. Follow the style of the code around you. There is no formatter. Comments say why, not what.
4. Play it. If other players can see it, try it in two tabs.
5. Run both of these. The tests take a minute or two.

```sh
npm run check
```

```sh
npm test
```

6. Open a pull request. Say what changed, why players will like it and how you tested it. Add a screenshot or a clip if it is visible.

### Rules for code

- **Rules of shared games go in `server/`**, as plain JavaScript with no imports from `src/`. The server runs them online and the browser runs the same file when you play alone.
- **Never trust the client.** Every message a player sends is checked in [server/validate.js](server/validate.js) and limited in [server/sockets.js](server/sockets.js).
- **Watch the frame rate.** The target is a laptop with integrated graphics. Do not create objects every frame, and reuse geometry and materials.
- **Keep San Jose real.** New places and activities use real campus or downtown locations from the data, not UW places or invented stand-ins.

## Content rules

- Keep it slapstick. Characters slip, fall, get launched and always get back up unhurt.
- No guns aimed at students, no blood or gore, and no deaths as the joke.
- Nothing that targets or humiliates real people. Invent someone instead.
- Businesses and brands are parodies with their own names. Do not use real logos.
- Do not add San José State University logos, seals, the Spartan helmet mark or official mascot art, and do not suggest that the university endorses the game.
- Do not add UW names, places or assets. The revamp removes them.

A pull request can be turned down for breaking these even if the code works.

## Adding models, sounds and images

- You must have the right to share the file. CC0 and CC BY are easy. No "non-commercial" or "no derivatives" licenses, and nothing taken from another game.
- Record the source, author and license in `docs/assets.json`, `docs/sounds.json` or `tools/models.json`, then run `python tools/build_credits.py` so it appears on the Credits page.
- Map, elevation and aerial data must come from sources listed in [NOTICE.md](NOTICE.md) (OpenStreetMap, USGS public-domain data).
- Keep files small. Everything in `public/` is downloaded by players.

## Never commit secrets

No `.env` files, API keys, tokens, passwords, private keys, TURN credentials or webhook addresses, and no personal contact details. If you commit one by accident, treat it as leaked: revoke it first, then say so.

## Voice chat

Proximity voice is closed by default. Direct connections between players can reveal their IP addresses, so do not reopen it that way on public campuses. It should only return with a relay-only TURN server, short-lived credentials made by the server, bandwidth limits, and a check that no host or server-reflexive ICE candidates reach other players.

## License

By contributing you agree that your code is released under the [MIT License](LICENSE). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
