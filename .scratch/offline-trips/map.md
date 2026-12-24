# Map: offline trips to any cabin

Label: wayfinder:map
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/1

## Destination

A buildable spec for the first slice, ready for `/to-spec`, plus an ordered list of the later slices with no detail.

The first slice: a person names a cabin, the app computes the whole way from home, saves the trip with its map for use with no network, and shows their position in real time. The drive is recorded, and the recording corrects that trip. A trip passes to a friend by a link, with no server.

## Notes

- Promise: simple, accessible, real-time position in the woods, so people do not get lost. Guided by voice, by car, to the cabin door.
- Domain: `GLOSSARY.md` (route, approach, forest roads, cue, entrance, trip, map). Use these words.
- Privacy: this repo is public. No coordinates, no GPX, no zec name and no place detail that reveals a route, in any ticket, answer, branch or commit. The measured zec is "zec A"; its two routes are "route 1" and "route 2". Real recorded drives stay in a folder outside the repo.
- Open source first: for each new capability, look for a proven open-source part before we write our own. Each such choice rests on a research ticket with primary sources.
- Components: no accounts, no chat, no backend, no hosted user data. Static files on GitHub Pages. A new component needs a 3-line ADR (`~/.claude/rules/architecture-golden-rules.md`, Rule 11).
- Libraries: open-source libraries are allowed as files copied into the repo. No build step. `CLAUDE.md` gets this rule change when the spec lands.
- Who is guided: a car or a truck on roads.
- Carried over from `CLAUDE.md` until a ticket changes them: same repo and same app, `nav.js` stays the core; Android Chrome and iPhone Safari; interface and voice in Quebec French.
- Experiments decide what an experiment can settle. Product choices go to the owner.
- Skills each session consults: `grilling`, `domain-modeling`; `prototype` and `research` by ticket type.

## Decisions so far

<!-- one line per resolved ticket: gist, then the link -->

- [What map apps do for a driver](issues/01-what-map-apps-do-for-a-driver.md): offline voice guidance on forest roads already exists (OsmAnd, Organic Maps, onX, Gaia); our difference is the package of one link, no setup and the preparer's own named turns, and it is not real until the link exists.
- [Rules for an interface read at a glance](issues/06-rules-for-an-interface-read-at-a-glance.md): 25 checkable rules; while driving the car-platform sizes apply (32 px text, 76 px targets, looks of 2 s), at home WCAG 2.2 AA; the screens of today miss several.
- [Offline map parts for a PWA](issues/03-offline-map-parts-for-a-pwa.md): open-source parts exist for each layer as copied files; a vector map of one zec-sized area is 6 to 7 MB; three combinations go to the prototype; a public area file raises a privacy decision.
- [Limits of an installed PWA](issues/04-limits-of-an-installed-pwa.md): on iPhone a tapped link never reaches the installed app, so a trip is pasted in; no position with the screen locked on either system; storage is large and safe in the installed app; three possible faults in the code of today need a real phone.
- [Road data for Quebec forest roads](issues/02-road-data-for-quebec-forest-roads.md): the government's RQTT is the best forest-road source (CC BY 4.0); OpenStreetMap held 13% to 80% of its drivable length in three sample areas; mixing the two has a licence problem; no source gives a road's condition today.
- [Routing and place search](issues/05-routing-and-place-search.md): public routers refuse or avoid rough and private forest tracks and move the end point without an error; no mature router runs in the browser, so `nav.js` stays the offline router; Quebec's official place names fit in a 0.74 MB static file.

## Not yet specified

- How a recorded drive corrects a trip: when it replaces the computed way, how turns get their names, what a bad GPS recording does. Waits for the road-data gate.
- The trip preparation and the "you are ready to leave" check: what it verifies and how it says what is missing. Waits for the gate and the map prototype.
- What the app does and says when a person leaves the saved forest roads, or when the road data is doubtful. Safety wording.
- Storage for several trips on one phone, and what happens to the data that today's users already saved.
- The return trip.
- How the accessibility rules shape each screen, once the screens exist.
- Which architecture improvements land before the first slice is built. Waits for the codebase survey.
- The final cut: the scope of the first slice and the order of the later slices (draw a route on the map, correct roads in OpenStreetMap, search improvements).

## Out of scope

- A public launch for everybody: accounts (Google, Apple), a chat between users, a server (Vercel or other), payment, a store app. No measured need yet; returns as its own effort.
- Recordings of all users that improve the router for all: needs a server that collects where people drive.
- Quad, snowmobile and foot: different road data, cues and safety rules. Later.
- A map catalogue and hiking features in the manner of Avenza or Gaia: not the promise.
