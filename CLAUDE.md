# Lac Herment: offline turn-by-turn PWA

The owner and a few friends, each on their own phone (Android Chrome, or iPhone Safari on iOS 18.4 or later), one destination. Static files, no build step, no dependencies, no backend. No accounts, no live location sharing.

- `nav.js`: pure logic (snapping, cues, road graph, offline routing). No DOM. Test with `node --test test/nav.test.js`.
- `app.js`: storage (IndexedDB), GPS, guidance, voice, canvas map.
- `sw.js`: offline cache. Bump `V` on every deploy or phones keep the old version.
- `test/browser.py`: full drive in Chrome with fake GPS and the network off (needs Python playwright and Chrome).
- `GLOSSARY.md`: the project's words (route, approach, forest roads, cue, entrance). Use them.

## Rules
- After setup, everything must work with no network. Network calls belong in setup, or as an optional extra that fails silently.
- The route is private. No GPX and no real coordinates in the site, the repo, the tests, the issues or commit messages: the site is public. Friends get the GPX by private message and load it on their own phone. `*.gpx` is in `.gitignore`; tests use a made-up grid far from the real area.
- The interface and the voice are in Quebec French, informal "tu". Only the "Avant de partir / Before you leave" help section also has English.
- Waypoints named with left/right/straight (or gauche/droite/tout droit) in the GPX become the turn cues. English names are reworded in French. Other junction cues are computed from road shape.
- A reroute joins the route at the first junction it reaches and then follows it, so the named turns are kept.
- iPhone: the app must be added to the Home Screen first and the route loaded inside the installed app. Data saved in Safari does not carry over.
- Run both tests before deploying. For each fix in `nav.js`, add a test.
- No new features without asking. Ideas go in a list.

## Verified
- Real Overpass and OSRM responses, with the real route, in desktop Chrome with a phone-sized screen (Dec 2026): roads load, the route sits on them, every turn waypoint becomes a cue, the preview runs to the end, a missed turn reroutes offline.

## Not verified yet
- Real GPS, voice and wake lock on a real Android phone.
- Everything on a real iPhone: GPX import from Files, GPS, French voice, screen staying on, offline reopening, trip export. No Safari engine was available where this was built.
- Whether the OpenStreetMap roads match the ground in the zec.
- The return trip uses cues computed from road shape only; the named waypoints are not mirrored.

## Deploy
Needs HTTPS, or browsers refuse GPS and offline mode. Any static host works.

Hosted with GitHub Pages from `main`, folder `/ (root)`, in the public repo `TomsoucAI/lac-herment-GPS`: a push to `main` is a deploy. Pages is switched on by the owner in the repo's Settings, under Pages; cloud sessions cannot reach that setting.

## Agent skills

### Issue tracker

Issues and specs live as markdown files under `.scratch/`. They are public once pushed, so never put the route or coordinates in them. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root, created only when needed. See `docs/agents/domain.md`.
