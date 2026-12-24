# Road data for Quebec forest roads

Type: research
Status: resolved
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/3

## Question

Which open datasets describe the forest roads of Quebec well enough to route a car? Compare OpenStreetMap with the Quebec government's open road and forest-road datasets. For each one: what it contains, the attributes that matter to a car (road class, surface, closed or seasonal, bridges), the licence and what it lets a public app do, the download format and size for one zec, how often it changes, and how a person reports an error.

## Answer

Full findings with sources: `docs/research/road-data-quebec-forest-roads.md` on the local branch `research/road-data-quebec-forest-roads` (commit 5727fdf). The positions of the measured boxes are withheld, so the figures cannot be reproduced from the file.

- Best source for forest roads: the RQTT of the Quebec forest ministry, which replaces AQréseau+. About 940,000 forest-road segments, with a drivable class, 2WD or 4WD or impassable, winter roads and closed bridges. No surface, one-way or speed fields.
- OpenStreetMap alone is risky. In three arbitrary boxes of forest, away from the project area, it held 13%, 23% and 80% of the drivable forest-road length of the RQTT. Main roads matched well; small roads, where cabins often are, did not.
- No dataset gives the condition of a road today. The RQTT guide says to validate on the ground, and many classifications date from about 2009.
- Access: an RQTT query for one area is about 0.1 to 0.3 MB and looks callable from a browser. The catalogue says this web service is "in preparation", so it may change.
- Licence: the RQTT is CC BY 4.0, so a public app may redistribute it with credit. Shipping it merged with OpenStreetMap roads is not cleared. Clean options: government data for all roads; ask the ministry to extend to the RQTT the permission it gave OpenStreetMap; or OpenStreetMap only, with the missing roads added by us.
- RQTT segments leave disconnected pieces, so routing on it needs a connectivity check first.
- Not confirmed: whether the ministry's permission covers the RQTT; whether a merge on the person's own phone avoids the licence conflict; the status and limits of the web service; open data on zec gates and closures.