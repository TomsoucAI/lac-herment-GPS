# What map apps do for a driver

Type: research
Status: resolved
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/2

## Question

What do Avenza Maps, Gaia GPS and two or three comparable offline map apps really do for a person who drives a car on forest roads with no network? For each one: turn-by-turn guidance, spoken cues, a computed route on unpaved roads, offline rerouting, a way to pass a route to a friend, price. Where is the gap that "the way to the cabin, guided by voice, offline, passed by a link" fills, and where is there no gap?

## Answer

Full findings with sources: `docs/research/map-apps-for-a-driver.md` on the local branch `research/map-apps-for-a-driver` (commit e0c65f7). Nothing was tested on a phone.

- No gap on the capability. OsmAnd (free for one region) follows a GPX with voice, French included, and reroutes offline back to the track. Organic Maps (free) has offline voice car navigation and follows an imported track. onX Offroad and Gaia have offline voice on saved routes and share routes by link.
- Avenza: only point-to-point guidance was found. Google Maps offline works only if the whole route is inside the downloaded area.
- The gap is the package: a friend opens one link, configures nothing, and hears the preparer's own named turns in informal Quebec French. No reviewed app was found to combine these. This gap is not real until the link exists.
- Our app, OsmAnd and Organic Maps all use OpenStreetMap, so we hold no better road data.
- Not confirmed: offline rerouting in Gaia, Google and onX; that Avenza has no voice; Gaia's current price. The Avenza, Gaia and onX help centres refused automated reading, so those claims come from search extracts.
- Suggested check: the same GPX, one friend in OsmAnd and one in our app; compare setup time and wrong cues.