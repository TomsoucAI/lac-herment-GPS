// Pure navigation logic. No DOM, no network: runs in the browser and in node (test/nav.test.js).
// Points are [lat, lon]. Distances are metres. Angles are degrees, clockwise from north.
(function (root) {
const R = 6371008.8, rad = Math.PI / 180;
const dist = (a, b) => {
  const x = (b[1] - a[1]) * rad * Math.cos((a[0] + b[0]) / 2 * rad), y = (b[0] - a[0]) * rad;
  return Math.hypot(x, y) * R;
};
const bearing = (a, b) => {
  const x = (b[1] - a[1]) * Math.cos((a[0] + b[0]) / 2 * rad), y = b[0] - a[0];
  return (Math.atan2(x, y) / rad + 360) % 360;
};
const turn = (from, to) => ((to - from + 540) % 360) - 180; // + = right
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Closest point on segment ab to p.
function project(p, a, b) {
  const k = Math.cos(p[0] * rad), bx = (b[1] - a[1]) * k, by = b[0] - a[0];
  const l = bx * bx + by * by;
  const t = l ? Math.max(0, Math.min(1, ((p[1] - a[1]) * k * bx + (p[0] - a[0]) * by) / l)) : 0;
  const q = lerp(a, b, t);
  return { t, q, off: dist(p, q) };
}

// legs: [{to: distance where leg ends, v: m/s}] used for the ETA only.
function makeRoute(pts, cues = [], v = 6.6) {
  pts = pts.filter((p, i) => !i || dist(p, pts[i - 1]) > 0.05);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const total = cum[cum.length - 1] || 0;
  return { pts, cum, total, cues, legs: [{ to: total, v }] };
}
function segAt(r, d) {
  let lo = 0, hi = r.cum.length - 2;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (r.cum[m] <= d) lo = m; else hi = m - 1; }
  return Math.max(0, lo);
}
function pointAt(r, d) {
  d = Math.max(0, Math.min(r.total, d));
  const i = segAt(r, d), l = r.cum[i + 1] - r.cum[i];
  return lerp(r.pts[i], r.pts[i + 1], l ? (d - r.cum[i]) / l : 0);
}
const bearingAt = (r, d, w = 12) => bearing(pointAt(r, Math.max(0, d - w)), pointAt(r, Math.min(r.total, d + w)));

// Match a position to the route. Looks near the last known progress first, so a road that
// passes close to itself does not make progress jump. Falls back to the whole route.
function snap(r, p, lastD = null, tol = 60) {
  const scan = (d0, d1) => {
    let best = null;
    for (let i = segAt(r, d0); i < r.pts.length - 1 && r.cum[i] <= d1; i++) {
      const s = project(p, r.pts[i], r.pts[i + 1]);
      if (!best || s.off < best.off) best = { off: s.off, q: s.q, d: r.cum[i] + s.t * (r.cum[i + 1] - r.cum[i]) };
    }
    return best;
  };
  if (lastD != null) {
    const near = scan(Math.max(0, lastD - 300), lastD + 800);
    if (near && near.off <= tol) return near;
  }
  return scan(0, r.total);
}

const dirOf = t => /right|droite/i.test(t) ? 'right' : /left|gauche/i.test(t) ? 'left' : 'straight';
// Cue wording, in Quebec French. kind: 'turn', 'keep' or 'sharp'.
const SIDE = { left: 'gauche', right: 'droite' };
const cueText = (kind, dir) => dir === 'straight' ? 'Continue tout droit' : kind === 'keep' ? 'Garde la ' + SIDE[dir] : kind === 'sharp' ? 'Virage serré à ' + SIDE[dir] : 'Tourne à ' + SIDE[dir];

// GPX track + waypoints. Waypoints on the track become cues; start/end labels do not.
// A waypoint written in English is reworded in French; one already in French is shown as written.
function routeFromGpx(g) {
  const r = makeRoute(g.pts);
  for (const w of g.wpts) {
    if (!/left|right|straight|gauche|droite|tout droit/i.test(w.name)) continue;
    const s = snap(r, w.p);
    const dir = dirOf(w.name), fr = /gauche|droite|tout droit/i.test(w.name);
    const text = fr ? w.name.replace(/^km\s*[\d.,]+\s*/i, '').replace(/^./, c => c.toUpperCase()) : cueText(/keep/i.test(w.name) ? 'keep' : 'turn', dir);
    if (s.off < 80) r.cues.push({ d: s.d, dir, text });
  }
  r.cues.sort((a, b) => a.d - b.d);
  return r;
}

function concat(a, b) {
  const r = makeRoute(a.pts.concat(b.pts));
  const shift = r.total - b.total;
  r.cues = a.cues.concat(b.cues.map(c => ({ ...c, d: c.d + shift })));
  r.legs = a.legs.map(l => ({ ...l, to: Math.min(l.to, shift) })).concat(b.legs.map(l => ({ ...l, to: l.to + shift })));
  return r;
}
function sliceFrom(r, d) {
  const i = segAt(r, d), out = makeRoute([pointAt(r, d)].concat(r.pts.slice(i + 1)));
  out.cues = r.cues.filter(c => c.d > d + 5).map(c => ({ ...c, d: c.d - d }));
  out.legs = r.legs.filter(l => l.to > d).map(l => ({ ...l, to: l.to - d }));
  return out;
}
function secondsLeft(r, d) {
  let s = 0, from = d;
  for (const l of r.legs) if (l.to > from) { s += (l.to - from) / l.v; from = l.to; }
  return s;
}

// ---- Road graph from OpenStreetMap ways: {id, tags, nodes:[id], pts:[[lat,lon]]}
const SPEED = { motorway: 100, trunk: 90, primary: 80, secondary: 70, tertiary: 60, unclassified: 40, residential: 35, service: 20, track: 20, road: 25, living_street: 15 };
const cell = p => Math.floor(p[0] / 0.002) + ':' + Math.floor(p[1] / 0.003);
function buildGraph(ways) {
  const N = new Map(), edges = new Map(), grid = new Map();
  const node = (id, p) => { let n = N.get(id); if (!n) { n = { id, p, out: [], nb: new Set() }; N.set(id, n); } return n; };
  for (const w of ways) {
    const h = (w.tags.highway || '').replace('_link', '');
    if (!SPEED[h] || !w.nodes || w.nodes.length !== w.pts.length) continue;
    const v = SPEED[h] / 3.6;
    const one = w.tags.oneway === 'yes' || h === 'motorway' || w.tags.junction === 'roundabout';
    const back = w.tags.oneway === '-1';
    for (let i = 1; i < w.nodes.length; i++) {
      const a = node(w.nodes[i - 1], w.pts[i - 1]), b = node(w.nodes[i], w.pts[i]);
      const l = dist(a.p, b.p), e = { a, b, l, v, fwd: !back, rev: !one, way: w };
      if (e.fwd) a.out.push({ to: b, c: l / v }); if (e.rev) b.out.push({ to: a, c: l / v });
      a.nb.add(b); b.nb.add(a);
      // Index the edge in every cell it crosses.
      const steps = Math.ceil(l / 100), seen = new Set();
      for (let s = 0; s <= steps; s++) {
        const k = cell(lerp(a.p, b.p, steps ? s / steps : 0));
        if (!seen.has(k)) { seen.add(k); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(e); }
      }
    }
  }
  return { N, grid };
}
function edgesNear(g, p) {
  const out = new Set(), y = Math.floor(p[0] / 0.002), x = Math.floor(p[1] / 0.003);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const e of g.grid.get((y + i) + ':' + (x + j)) || []) out.add(e);
  return out;
}
function nearestEdge(g, p) {
  let best = null;
  for (const e of edgesNear(g, p)) { const s = project(p, e.a.p, e.b.p); if (!best || s.off < best.off) best = { e, ...s }; }
  return best;
}
// Graph nodes lying on the route, with their distance along it. A road can pass a node twice.
function nodesOnRoute(g, r, tol = 12) {
  const out = [], last = new Map();
  for (let d = 0; d <= r.total + 20; d += 20) {
    const p = pointAt(r, d);
    for (const e of edgesNear(g, p)) for (const n of [e.a, e.b]) {
      if (dist(n.p, p) > 40) continue;
      if (last.has(n) && d - last.get(n) < 200) continue;
      const i0 = segAt(r, Math.max(0, d - 45)); let b = null;
      for (let i = i0; i < r.pts.length - 1 && r.cum[i] <= d + 45; i++) {
        const s = project(n.p, r.pts[i], r.pts[i + 1]);
        if (!b || s.off < b.off) b = { off: s.off, d: r.cum[i] + s.t * (r.cum[i + 1] - r.cum[i]) };
      }
      if (b && b.off <= tol) { last.set(n, d); out.push({ n, d: b.d }); }
    }
  }
  return out.sort((a, b) => a.d - b.d);
}

// Turn cues computed from the road shape at real junctions, for stretches with no written cues.
function junctionCues(r, g, d0 = 0, d1 = r.total) {
  const cues = [];
  for (const { n, d } of nodesOnRoute(g, r)) {
    if (n.nb.size < 3 || d < d0 + 15 || d > d1 - 15) continue;
    const inn = bearing(pointAt(r, d - 25), n.p), out = bearing(n.p, pointAt(r, d + 25)), a = turn(inn, out);
    let text = null, dir = null;
    if (Math.abs(a) > 35) { dir = a > 0 ? 'right' : 'left'; text = cueText(Math.abs(a) > 120 ? 'sharp' : 'turn', dir); }
    else {
      // Fork: another road continues roughly ahead, so say which side is ours.
      for (const m of n.nb) {
        const o = bearing(n.p, m.p), rel = turn(inn, o);
        if (Math.abs(rel) < 50 && Math.abs(turn(out, o)) > 15) { dir = turn(o, out) > 0 ? 'right' : 'left'; text = cueText('keep', dir); break; }
      }
    }
    if (text && !(cues.length && d - cues[cues.length - 1].d < 30)) cues.push({ d, dir, text });
  }
  return cues;
}

class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; let i = a.push([k, v]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() {
    const a = this.a, top = a[0], e = a.pop();
    if (a.length) { a[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[i], a[c]] = [a[c], a[i]]; i = c; } }
    return top;
  }
}

// Offline routing: fastest way from p onto the known route, then along it to the end.
// Returns null when p is too far from any downloaded road or nothing connects.
function routeToTrack(g, p, track, maxSnap = 250) {
  const s = nearestEdge(g, p);
  if (!s || s.off > maxSnap) return null;
  const goal = new Map();
  for (const { n, d } of nodesOnRoute(g, track)) {
    const x = secondsLeft(track, d);
    if (!goal.has(n) || x < goal.get(n).x) goal.set(n, { x, d });
  }
  const cost = new Map(), prev = new Map(), H = new Heap();
  const start = (n, c) => { if (!cost.has(n) || c < cost.get(n)) { cost.set(n, c); H.push(c, n); } };
  if (s.e.fwd) start(s.e.b, (1 - s.t) * s.e.l / s.e.v);
  if (s.e.rev) start(s.e.a, s.t * s.e.l / s.e.v);
  let best = null;
  while (H.a.length) {
    const [c, n] = H.pop();
    if (c > cost.get(n)) continue;
    if (best && c >= best.c) break;
    const t = goal.get(n);
    // A node on the route ends the search along this branch: from there the route itself is followed,
    // with its named turns. Driving on past it would shadow the route on the same road and lose them.
    if (t) { if (!best || c + t.x < best.c) best = { c: c + t.x, n, d: t.d, own: c }; continue; }
    for (const e of n.out) {
      const k = c + e.c;
      if (!cost.has(e.to) || k < cost.get(e.to)) { cost.set(e.to, k); prev.set(e.to, n); H.push(k, e.to); }
    }
  }
  if (!best) return null;
  const path = []; for (let n = best.n; n; n = prev.get(n)) path.unshift(n.p);
  path.unshift(s.q);
  const a = makeRoute(path);
  if (a.pts.length < 2) return sliceFrom(track, best.d);
  a.legs = [{ to: a.total, v: Math.max(3, a.total / Math.max(1, best.own)) }];
  if (best.d >= track.total - 1) { a.cues = junctionCues(a, g); return a; }
  const r = concat(a, sliceFrom(track, best.d));
  r.cues = junctionCues(r, g, 0, a.total + 16).concat(r.cues.filter(c => c.d > a.total + 16));
  return r;
}

function reverse(track, g) {
  const r = makeRoute(track.pts.slice().reverse());
  if (g) r.cues = junctionCues(r, g);
  return r;
}

// OpenStreetMap (Overpass "out body geom") -> compact ways and water polygons.
function parseOverpass(json) {
  const roads = [], water = [], streams = [], toPts = g => g.filter(Boolean).map(q => [q.lat, q.lon]);
  for (const e of json.elements || []) {
    const t = e.tags || {};
    if (e.type === 'way' && e.geometry) {
      const pts = toPts(e.geometry);
      if (t.highway) roads.push({ id: e.id, nodes: e.nodes, pts, tags: { highway: t.highway, name: t.name, ref: t.ref, oneway: t.oneway, junction: t.junction } });
      else if (t.waterway) streams.push({ pts });
      else water.push({ name: t.name, pts });
    } else if (e.type === 'relation') {
      let parts = (e.members || []).filter(m => m.role === 'outer' && m.geometry).map(m => toPts(m.geometry)).filter(q => q.length > 1);
      const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
      while (parts.length) {
        let ring = parts.shift(), grew = true;
        while (grew && !eq(ring[0], ring[ring.length - 1])) {
          grew = false;
          for (let i = 0; i < parts.length; i++) {
            const q = parts[i], end = ring[ring.length - 1];
            if (eq(q[0], end)) ring = ring.concat(q.slice(1)); else if (eq(q[q.length - 1], end)) ring = ring.concat(q.slice(0, -1).reverse()); else continue;
            parts.splice(i, 1); grew = true; break;
          }
        }
        water.push({ name: t.name, pts: ring });
      }
    }
  }
  return { roads, water, streams };
}

// Online step while there is signal: OSRM answer -> route with cues.
function routeFromOsrm(j) {
  const o = j.routes[0], r = makeRoute(o.geometry.coordinates.map(c => [c[1], c[0]]), [], o.distance / Math.max(1, o.duration));
  let d = 0;
  for (const s of o.legs.flatMap(l => l.steps)) {
    const m = s.maneuver, mod = m.modifier || 'straight', dir = /right/.test(mod) ? 'right' : /left/.test(mod) ? 'left' : 'straight';
    const on = s.name || s.ref ? ' sur ' + (s.name || s.ref) : '';
    let t = null;
    if (/roundabout|rotary/.test(m.type)) t = `Au carrefour giratoire, prends la sortie ${m.exit || 1}${on}`;
    else if (mod === 'uturn') t = 'Fais demi-tour';
    else if (/turn|end of road/.test(m.type) && dir !== 'straight') t = cueText('turn', dir) + on;
    else if (/fork|merge|ramp/.test(m.type)) t = (/ramp/.test(m.type) ? 'Prends la bretelle' : cueText('keep', dir)) + on;
    if (t && !/^(depart|arrive|exit)/.test(m.type)) r.cues.push({ d: d * r.total / o.distance, dir, text: t });
    d += s.distance;
  }
  return r;
}

// Recorded drives [{ start, pts: [[lat, lon, time]] }] to GPX text, one track per drive, named with its local start time.
function gpxFromRecordedDrives(drives) {
  const two = n => String(n).padStart(2, '0');
  const name = t => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
  const point = ([lat, lon, time]) => `<trkpt lat="${lat}" lon="${lon}"><time>${new Date(time).toISOString()}</time></trkpt>\n`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Lac Herment" xmlns="http://www.topografix.com/GPX/1/1">\n${drives.map(drive => `<trk><name>${name(drive.start)}</name><trkseg>\n${drive.pts.map(point).join('')}</trkseg></trk>\n`).join('')}</gpx>`;
}

const Nav = { dist, bearing, turn, lerp, project, makeRoute, pointAt, bearingAt, snap, routeFromGpx, concat, sliceFrom, secondsLeft, buildGraph, nearestEdge, junctionCues, routeToTrack, reverse, parseOverpass, routeFromOsrm, gpxFromRecordedDrives };
if (typeof module !== 'undefined') module.exports = Nav; else root.Nav = Nav;
})(typeof self !== 'undefined' ? self : this);
