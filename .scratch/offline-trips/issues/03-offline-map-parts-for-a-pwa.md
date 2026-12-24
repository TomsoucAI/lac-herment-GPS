# Offline map parts for a PWA

Type: research
Status: resolved
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/4

## Question

Which proven open-source parts let a PWA with no build step draw a map of one area and keep it for use with no network? Cover the drawing library, the format of the saved map data, and where the data comes from. For each option: licence, the usage policy of the data source (is a bulk download for offline use allowed?), the file size for an area the size of one zec, whether it runs as plain files copied into a repo, and what it needs from the browser.

## Answer

Full findings with sources: `docs/research/offline-map-parts.md` on the local branch `research/offline-map-parts` (commit b0e529c). No page was built and nothing ran on a phone. The note picks no winner; "A real map under the position" decides.

- Each layer has open-source parts that run as copied files. Three combinations: (A) MapLibre with a vector PMTiles file from a Protomaps extract; (B) the Overpass shapes of today with a better canvas or a library; (C) OpenLayers with PMTiles, which needs no WebGL.
- Library limits: MapLibre 6 ships only as ES modules and needs WebGL2; version 5 still loads as a classic script. Leaflet has no map rotation in its core, and the rotation plugin that was checked is GPL-3.0.
- Size, measured on three generic 50 km by 50 km boxes of Quebec forest: a vector PMTiles file is 6 to 7 MB; compact GeoJSON is about 4 MB. Raster tiles would be roughly 50 to 500 MB.
- Policy: the tile servers of openstreetmap.org forbid offline use. Protomaps extracts, Geofabrik and Quebec's road data (CC BY 4.0) allow download.
- Offline: the phone must save the whole PMTiles file and read it as a Blob. The Cache API rejects partial replies, and the `sw.js` of today would break range mode.
- GitHub Pages: file limit of 100 MiB; range requests work.
- Forest roads in Protomaps tiles: a track is classed as a path from zoom 12, and a road tagged private appears only at zoom 15, so an extract that stops at zoom 14 would lose those roads.
- New decision for the owner: a public file of one area reveals that area. See "Where the map of an area lives".
- Not confirmed: speed, battery and heat on real phones; whether an iPhone keeps the Blob; sizes and tags in the real area; whether the libraries load together in this app.