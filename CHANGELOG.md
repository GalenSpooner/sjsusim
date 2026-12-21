# Changelog

Notable changes to SJSU Simulator. Versions follow [Semantic Versioning](https://semver.org).

## [Unreleased] - 2026-12-20

The SJSU revamp started. Plan: [docs/SJSU_REVAMP_PLAN.md](docs/SJSU_REVAMP_PLAN.md).

### Changed

- World data moved to San Jose State University and downtown San Jose: OpenStreetMap buildings and roads, USGS 3DEP ground elevation, and USGS National Map aerial photos, built by new scripts in `tools/sjsu/`.
- Ground, photos, horizon and map art replaced. The Seattle aerial photos and far relief from the UW engine are removed.
- Branding moved from UW to SJSU: blue and gold colors, title screen, news panel, phone app names, credits and docs.
- Docs rewritten for SJSU. Old UW guide, handoff notes, map checklists and screenshots removed.

### Removed

- WSU campus data and UW-only names, places and fake building aliases.

### In progress

- Real SJSU landmarks, street dressing, SJSU activities and full removal of legacy UW modes are still to come. The current build still carries some legacy features.

### Origin

The engine and many gameplay systems come from [UW Simulator](https://github.com/TheAgencyMGE/uw-simulator) by Ryan Panda and contributors, released under the MIT License. The entries below describe that engine's history and the University of Washington version it was built for.

## [1.0.0] - 2026-12-18

The first open source release of UW Simulator.

### The campus

- Central and north campus, the U District, University Village and Husky Stadium, built from open map data and lidar.
- Day and night, weather, crowds, traffic, two city buses and geese.

### Multiplayer

- Public and private campuses for up to 24 people, invite links, a waiting line and movement checks on the server.
- Solo play with the same rules, no server needed.

### Things to do

- Skateboards, scooters, bikes, cars, wall runs and ragdolls.
- Nine jobs, two co-op kitchens, a barbershop and pizza runs.
- The Lemon Loop, four street races and time trials.
- Football at Husky Stadium for up to 11 people.
- Chess and mog battles, against the locals or other players.
- The Tumbling, Rainier Erupts, Gubby's 20 Cups, three errands and four neighbors.
- Money, 20 levels, a shop, pets, campus security and surprise events.

### Not open yet

- UW Royale is greyed out on the title screen.
- Proximity voice is off by default.
