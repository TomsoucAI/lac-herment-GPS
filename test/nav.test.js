const test = require('node:test'), A = require('node:assert'), N = require('../nav.js');
// Made-up grid in metres, far from the real route: x east, y north. No real coordinates in this file.
const P = (x, y) => [50 + y / 111195, -68 + x / (111195 * Math.cos(50 * Math.PI / 180))];
const way = (id, nodes, tags = {}) => ({ id, nodes: nodes.map(n => n[0] + ',' + n[1]), pts: nodes.map(n => P(...n)), tags: { highway: 'track', ...tags } });
// Main road north, then east. Side road joins from the west. Fork at (0,1000).
const ways = [way(1, [[0, 0], [0, 500], [0, 1000]]), way(2, [[0, 1000], [500, 1000], [1000, 1000]]), way(3, [[-800, 500], [-400, 500], [0, 500]]), way(4, [[0, 1000], [0, 1600]]), way(5, [[3000, 3000], [3100, 3000]])];
const gpx = { pts: [P(0, 0), P(0, 500), P(0, 1000), P(500, 1000), P(1000, 1000)], wpts: [{ name: 'Km 1.0 turn RIGHT', p: P(0, 1000) }, { name: 'Entrance', p: P(0, 0) }] };
const g = N.buildGraph(ways), t = N.routeFromGpx(gpx);
const near = (a, b, e = 5) => A.ok(Math.abs(a - b) < e, a + ' vs ' + b);
test('length and waypoint cue', () => { near(t.total, 2000); A.equal(t.cues.length, 1); near(t.cues[0].d, 1000); A.equal(t.cues[0].text, 'Tourne à droite'); A.equal(t.cues[0].dir, 'right'); });
test('snap gives progress and offset', () => { const s = N.snap(t, P(30, 700)); near(s.d, 700); near(s.off, 30); });
test('offline route joins the track from a side road', () => {
  const r = N.routeToTrack(g, P(-600, 510), t); near(r.total, 600 + 1500);
  A.equal(r.cues[0].text, 'Tourne à gauche'); near(r.cues[0].d, 600); near(r.cues[1].d, 1100); A.equal(r.cues.length, 2);
});
test('wrong branch leads back to the junction', () => {
  const r = N.routeToTrack(g, P(0, 1500), t); near(r.total, 500 + 1000); A.equal(r.cues[0].dir, 'left'); // heading south, going east = left
});
test('after a missed turn the reroute rejoins the route and keeps its named turns', () => {
  // Real forest roads are faster in the saved map (40 km/h) than the pace of the route itself (24 km/h).
  // The reroute must still join the route at the first junction, not shadow it along the same road.
  const u = { highway: 'unclassified' };
  const w = [way(1, [[0, 0], [0, 500], [0, 1000]], u), way(2, [[0, 1000], [500, 1000], [1000, 1000]], u), way(3, [[1000, 1000], [1000, 1500], [1000, 2000]], u), way(4, [[0, 1000], [0, 1600]], u), way(5, [[1000, 1000], [1600, 1000]], u)];
  const t2 = N.routeFromGpx({ pts: [P(0, 0), P(0, 1000), P(1000, 1000), P(1000, 2000)], wpts: [{ name: 'Km 1.0 turn RIGHT', p: P(0, 1000) }, { name: 'Km 2.0 keep LEFT', p: P(1000, 1000) }] });
  const r = N.routeToTrack(N.buildGraph(w), P(0, 1500), t2);
  near(r.total, 500 + 2000); A.deepEqual(r.cues.map(c => c.text), ['Tourne à gauche', 'Garde la gauche']); near(r.cues[1].d, 1500);
});
test('no route when isolated or outside the area', () => { A.equal(N.routeToTrack(g, P(3050, 3000), t), null); A.equal(N.routeToTrack(g, P(9000, 0), t), null); });
test('return trip flips the turn', () => { const r = N.reverse(t, g); A.equal(r.cues.length, 1); A.equal(r.cues[0].text, 'Tourne à gauche'); near(r.cues[0].d, 1000); });
test('oneway is respected', () => {
  const g2 = N.buildGraph([ways[0], ways[1], way(3, [[0, 500], [-400, 500]], { oneway: 'yes' })]);
  A.equal(N.routeToTrack(g2, P(-200, 500), t), null);
});
test('fork going nearly straight says keep', () => {
  const w = [way(1, [[0, 0], [0, 500]]), way(2, [[0, 500], [60, 800]]), way(3, [[0, 500], [-150, 800]])];
  const r = N.makeRoute([P(0, 0), P(0, 500), P(60, 800)]); const c = N.junctionCues(r, N.buildGraph(w)); A.equal(c[0].text, 'Garde la droite');
});
test('eta adds legs', () => { const r = N.concat(N.makeRoute([P(0, -1000), P(0, 0)], [], 20), t); near(N.secondsLeft(r, 0), 50 + 2000 / 6.6, 2); near(r.cues[0].d, 2000); });
test('overpass parsing stitches lake rings', () => {
  const q = (y, x) => ({ lat: y, lon: x });
  const o = N.parseOverpass({ elements: [{ type: 'relation', tags: { name: 'L' }, members: [{ role: 'outer', geometry: [q(0, 0), q(0, 1), q(1, 1)] }, { role: 'outer', geometry: [q(0, 0), q(1, 0), q(1, 1)] }] }] });
  A.equal(o.water.length, 1); A.equal(o.water[0].pts.length, 5);
});
test('waypoint names become French cues; French names are kept as written', () => {
  const pts = [P(0, 0), P(0, 1000), P(1000, 1000), P(1000, 2000), P(2000, 2000), P(2000, 3000)];
  const names = ['Km 1.0 keep LEFT', 'Go STRAIGHT east', 'Km 3.0 turn RIGHT', 'Km 4.0 garde la droite au pont', 'End of track'];
  const r = N.routeFromGpx({ pts, wpts: names.map((name, i) => ({ name, p: i < 4 ? pts[i + 1] : pts[5] })) });
  A.deepEqual(r.cues.map(c => c.text), ['Garde la gauche', 'Continue tout droit', 'Tourne à droite', 'Garde la droite au pont']);
  A.deepEqual(r.cues.map(c => c.dir), ['left', 'straight', 'right', 'right']);
});
test('saved approach is worded in French', () => {
  const step = (distance, type, modifier, name) => ({ distance, name, maneuver: { type, modifier } });
  const r = N.routeFromOsrm({ routes: [{ distance: 300, duration: 30, geometry: { coordinates: [P(0, 0), P(0, 100), P(100, 100), P(100, 200)].map(p => [p[1], p[0]]) }, legs: [{ steps: [step(100, 'depart'), step(100, 'turn', 'right', 'Rue Test'), step(100, 'fork', 'slight left', ''), step(0, 'arrive')] }] }] });
  A.deepEqual(r.cues.map(c => c.text), ['Tourne à droite sur Rue Test', 'Garde la gauche']);
});
