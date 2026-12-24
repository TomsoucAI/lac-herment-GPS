# Routing and place search

Type: research
Status: resolved
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/6

## Question

Which proven open-source parts compute a car route that ends on a forest road, and find a place that has no street address, such as a lake or a cabin area in Quebec? For routers: how each one treats unpaved and forest roads, the usage policy of its public server, and whether it can run in the browser on saved data. For place search: which sources hold the names of lakes and zecs in Quebec, their licence and usage policy. The app calls these only while the phone has a network; state what each option costs at the scale of a few friends and at the scale of a public app.

## Answer

Full findings with sources: `docs/research/routing-and-place-search.md` on the local branch `research/routing-and-place-search` (commit b5db562). The note picks no winner.

- The OSRM demo server, which the app uses today, accepts a forest track only when it has no grade tag or a good grade. It refuses rough tracks and private tracks. It gives no error: it moves the end point to another road, and `app.js` does not check how far.
- Other routers: Valhalla accepts tracks but avoids them by default, and its public server takes a per-request rule to use them. GraphHopper refuses rough and private tracks, and its free plan blocks custom rules. BRouter's car profile refuses plain tracks.
- In the browser: no mature build of these routers was found. The realistic choice on the phone is a small router such as `nav.js`, which today drops the access, grade and surface tags.
- Place search: Quebec's official place names (CC BY 4.0) hold 62,254 lake entries and 86 zecs. An index of lakes, zecs and camps is about 0.74 MB compressed, so it can ship as a static file with no server. More than half of the lakes share a name with another lake, and only about 300 camps are listed.
- Search servers: Nominatim forbids search-as-you-type and allows 1 request per second for the whole app. Photon allows search-as-you-type for occasional use.
- Cost: free on the public servers at the scale of a few friends. Their terms ask for a fix-the-map link and a visible contact address, which `index.html` does not have today.
- A public launch forces a change: the public servers then tell an app to run its own, or to pay a host (from about 20 USD or 69 EUR a month), or to use static data files.
- Not confirmed, most important: how the forest roads of Quebec are tagged in OpenStreetMap. This decides how often a public router refuses the last road to a cabin. Also not confirmed: full Valhalla routes onto tracks; whether the paid hosts allow a route kept offline.