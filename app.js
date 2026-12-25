'use strict';
const $ = id => document.getElementById(id), S = {
  gpx: null, map: null, approach: null, track: null, graph: null, // saved data and what is built from it
  mode: 'setup', back: false, sim: null, route: null, d: null, fix: null, show: null, offCount: 0, maxD: 0,
  said: new Set(), voice: true, follow: true, zoom: 1, pan: [0, 0], head: 0, trail: [], recordedDrives: [], signal: null, dark: false, arrived: false, lastReroute: 0,
};
window.S = S; // handy for debugging and for the browser test

// ---- storage
const dbp = new Promise((ok, no) => { const r = indexedDB.open('herment', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (mode, f) => { const s = (await dbp).transaction('kv', mode).objectStore('kv'); return new Promise((ok, no) => { const r = f(s); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
const load = k => kv('readonly', s => s.get(k)), save = (k, v) => kv('readwrite', s => s.put(v, k));

let toastT; const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 4500); };
const km = m => m >= 9950 ? Math.round(m / 1000) + ' km' : m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(0, Math.round(m / 10) * 10) + ' m';
const locate = () => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(p => ok(p), no, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }));
const gpsError = e => e.code === 1 ? 'La localisation est bloquée. Autorise-la pour cette app dans les réglages du téléphone.' : 'Pas encore de position GPS. Essaie près d’une fenêtre ou dehors.';
const day = t => new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' }), NO_ROAD = 'Aucune route trouvée d’ici à l’entrée.';

function rebuild() {
  S.track = S.gpx ? Nav.routeFromGpx(S.gpx) : null;
  S.graph = S.map ? Nav.buildGraph(S.map.roads) : null;
  if (S.map) for (const k of ['roads', 'water', 'streams']) for (const w of S.map[k]) if (!w.bb) w.bb = bbox(w.pts);
}
const bbox = pts => pts.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [90, 180, -90, -180]);

// ---- recorded drives: S.trail is the current one, S.recordedDrives are the ones before it, oldest first
const allRecordedDrives = () => S.trail.length > 1 ? [...S.recordedDrives, { start: S.trail[0][2], pts: S.trail }] : S.recordedDrives;
function keepRecordedDrive() {
  if (S.trail.length > 1) {
    S.recordedDrives = allRecordedDrives();
    // One transaction, so a phone that stops here holds the drive once: never lost, never twice.
    kv('readwrite', s => { s.put(S.recordedDrives, 'recordedDrives'); return s.put([], 'trail'); }).catch(() => { /* still in memory for this run; the next recorded drive to be kept saves the whole list again */ });
  }
  S.trail = [];
}

// ---- setup screen
function row(id, ok, text) { $(id).classList.toggle('ok', !!ok); $(id).querySelector('span').textContent = text; }
function renderSetup() {
  const off = !!navigator.serviceWorker?.controller;
  row('rRoute', S.track, S.track ? `${km(S.track.total)}, ${S.track.cues.length} virage${S.track.cues.length === 1 ? '' : 's'}` : 'Choisis le fichier GPX reçu par message');
  $('rRoute').querySelector('t').textContent = S.track ? 'Remplacer' : 'Ajouter';
  row('rMap', S.map, S.map ? `${S.map.roads.length} chemins enregistrés le ${day(S.map.at)}` : 'Internet requis une seule fois');
  $('bMap').textContent = S.map ? 'Refaire' : 'Enregistrer';
  row('rApp', S.approach, S.approach ? `${km(S.approach.total)} enregistrés le ${day(S.approach.at)}` : 'À faire là d’où tu pars');
  $('bApp').textContent = S.approach ? 'Refaire' : 'Enregistrer';
  row('rOff', off, off ? 'Enregistrée sur ce téléphone' : 'Recharge la page une fois avec Internet');
  $('bMap').disabled = $('bApp').disabled = $('bGo').disabled = $('bBack').disabled = $('bSim').disabled = !S.track;
  $('bTrail').disabled = !allRecordedDrives().length;
  const left = [S.track, S.map, S.approach, off].filter(x => !x).length;
  $('ready').textContent = left ? `${left} chose${left > 1 ? 's' : ''} à enregistrer avant de perdre le signal.` : 'Tout est sur ce téléphone. Tu peux perdre le signal.';
  $('bTheme').textContent = S.dark ? 'Carte claire' : 'Carte sombre';
}
function parseGpx(text) {
  const x = new DOMParser().parseFromString(text, 'text/xml');
  const at = e => [+e.getAttribute('lat'), +e.getAttribute('lon')], all = t => [...x.getElementsByTagNameNS('*', t)];
  const pts = (all('trkpt').length ? all('trkpt') : all('rtept')).map(at);
  if (pts.length < 2) throw Error('No track');
  return { pts, wpts: all('wpt').map(e => ({ name: e.getElementsByTagNameNS('*', 'name')[0]?.textContent || '', p: at(e) })) };
}
$('file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { S.gpx = parseGpx(await f.text()); } catch { return toast('Ce fichier ne contient pas de trajet. Choisis le fichier GPX reçu par message.'); }
  await save('gpx', S.gpx); S.approach = null; await save('approach', null);
  navigator.storage?.persist?.(); rebuild(); renderSetup(); e.target.value = '';
};
async function busy(b, f) { const t = b.textContent; b.disabled = true; b.textContent = 'En cours…'; try { await f(); } catch (e) { b.textContent = t; toast(e.message); } finally { b.disabled = false; renderSetup(); } }

const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
$('bMap').onclick = () => busy($('bMap'), async () => {
  const b = bbox(S.gpx.pts), m = 0.045, box = [b[0] - m, b[1] - m * 1.4, b[2] + m, b[3] + m * 1.4].map(v => v.toFixed(5)).join(',');
  const q = `[out:json][timeout:90];(way[highway](${box});way[natural=water](${box});relation[natural=water](${box});way[waterway~"^(river|stream)$"](${box}););out body geom;`;
  for (const u of MIRRORS) {
    try {
      const r = await fetch(u, { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(95000) });
      if (!r.ok) continue;
      const map = Nav.parseOverpass(await r.json());
      if (!map.roads.length) continue;
      map.at = Date.now(); await save('map', map); S.map = map; rebuild(); return;
    } catch { /* try the next mirror */ }
  }
  throw Error('Le serveur de cartes ne répond pas. Vérifie ta connexion et réessaie.');
});
async function fetchApproach(p) {
  const e = S.gpx.pts[0], r = await fetch(`https://router.project-osrm.org/route/v1/driving/${p[1]},${p[0]};${e[1]},${e[0]}?overview=full&geometries=geojson&steps=true`, { signal: AbortSignal.timeout(20000) });
  const j = await r.json(); if (j.code !== 'Ok') throw Error(NO_ROAD);
  const a = Nav.routeFromOsrm(j); a.at = Date.now(); await save('approach', a); S.approach = a; return a;
}
$('bApp').onclick = () => busy($('bApp'), async () => {
  let p; try { p = await locate(); } catch (e) { throw Error(gpsError(e)); }
  try { await fetchApproach([p.coords.latitude, p.coords.longitude]); } catch (e) { throw Error(e.message === NO_ROAD ? NO_ROAD : 'Impossible d’obtenir la route. Vérifie ta connexion et réessaie.'); }
});
$('bGps').onclick = async () => { $('bGps').disabled = true; row('rGps', false, 'Recherche des satellites…'); try { const p = await locate(); row('rGps', true, `Fonctionne, précis à ${Math.round(p.coords.accuracy)} m`); } catch (e) { row('rGps', false, gpsError(e)); } $('bGps').disabled = false; };
$('bTheme').onclick = () => { S.dark = !S.dark; localStorage.dark = S.dark ? 1 : 0; document.body.classList.toggle('dark', S.dark); renderSetup(); };
$('bTrail').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Nav.gpxFromRecordedDrives(allRecordedDrives())], { type: 'application/gpx+xml' })); a.download = 'mon-trajet.gpx'; a.click();
};

// ---- choosing a route from a position, best option first
function plan(p) {
  const T = S.back ? Nav.reverse(S.track, S.graph) : S.track, on = Nav.snap(T, p);
  if (on.off < 50) return T;
  if (!S.back && S.approach) { const a = Nav.snap(S.approach, p); if (a.off < 50) return Nav.concat(S.approach, T); }
  return S.graph ? Nav.routeToTrack(S.graph, p, T) : null;
}
let fetching = false;
async function replan(p, first) {
  S.lastReroute = Date.now();
  let r = plan(p);
  if (!r && !S.back && navigator.onLine && !fetching && !S.sim) {
    fetching = true;
    try { r = Nav.concat(await fetchApproach(p), S.track); } catch { /* no signal: keep pointing at the route */ }
    fetching = false;
    if (S.mode !== 'nav') return;
  }
  if (r) { S.route = r; S.said.clear(); S.offCount = 0; S.d = null; if (!first) say('Nouvel itinéraire'); }
}

// ---- guidance
let watch = null, lock = null, simT = null;
async function wake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* battery saver can refuse */ } }
document.addEventListener('visibilitychange', () => { if (S.mode === 'nav' && document.visibilityState === 'visible') wake(); });
function say(t) { if (!S.voice || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-CA';
  // A voice stored on the phone, so it still talks with no network. Quebec French first, any French next.
  const fr = speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang) && v.localService), v = fr.find(v => /^fr[-_]CA/i.test(v.lang)) || fr[0]; if (v) { u.voice = v; u.lang = v.lang.replace('_', '-'); }
  speechSynthesis.cancel(); speechSynthesis.speak(u); }

function start({ back = false, sim = false } = {}) {
  Object.assign(S, { mode: 'nav', back, route: null, d: null, fix: null, show: null, offCount: 0, maxD: 0, follow: true, zoom: 1, pan: [0, 0], arrived: false, sim: null });
  S.said.clear(); $('setup').hidden = true; $('nav').hidden = false; $('bCenter').hidden = true;
  banner('straight', '', sim ? 'Aperçu en cours' : 'En attente du GPS'); $('sLeft').textContent = $('sEta').textContent = $('sSpd').textContent = '–';
  wake(); say(sim ? 'Aperçu du trajet' : 'Guidage démarré');
  if (sim) {
    const r = S.approach ? Nav.concat(S.approach, S.track) : S.track; S.sim = { r, d: S.approach ? Math.max(0, S.approach.total - 600) : 0 };
    simT = setInterval(() => { S.sim.d = Math.min(r.total, S.sim.d + 25); const p = Nav.pointAt(r, S.sim.d); onFix({ p, acc: 5, speed: 12, head: Nav.bearingAt(r, S.sim.d), t: Date.now() }); }, 500);
  } else {
    keepRecordedDrive();
    watch = navigator.geolocation.watchPosition(g => { const c = g.coords; onFix({ p: [c.latitude, c.longitude], acc: c.accuracy, speed: c.speed || 0, head: c.heading, t: g.timestamp }); },
      e => { if (!S.fix || e.code === 1) banner('straight', '', gpsError(e), true); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  }
  requestAnimationFrame(frame);
}
function stop() {
  S.mode = 'setup'; if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; clearInterval(simT); lock?.release?.(); lock = null; window.speechSynthesis?.cancel();
  if (!S.sim && S.trail.length > 1) save('trail', S.trail);
  $('nav').hidden = $('sos').hidden = true; $('setup').hidden = false; renderSetup();
}
$('bGo').onclick = () => start(); $('bBack').onclick = () => start({ back: true }); $('bSim').onclick = () => start({ sim: true }); $('bEnd').onclick = stop;

const ARROWS = { straight: 'M24 42V8M12 20L24 8l12 12', right: 'M12 42V24a6 6 0 016-6h20M28 8l10 10-10 10', left: 'M36 42V24a6 6 0 00-6-6H10M20 8L10 18l10 10', flag: 'M14 42V7h22l-5 8 5 8H14', back: 'M34 42V20a10 10 0 00-20 0v14M6 26l8 9 8-9' };
function banner(icon, big, text, warn = false, next = '') { $('arrow').setAttribute('d', ARROWS[icon]); $('cueD').textContent = big; $('cueD').hidden = !big; $('cueT').textContent = text; $('next').textContent = next; $('next').hidden = !next; $('cue').classList.toggle('warn', warn); }

function onFix(f) {
  if (S.mode !== 'nav') return;
  const first = !S.fix; S.fix = f;
  if (!S.sim) {
    const l = S.trail[S.trail.length - 1];
    if (f.acc < 40 && (!l || Nav.dist(l, f.p) > 12)) { S.trail.push([+f.p[0].toFixed(6), +f.p[1].toFixed(6), f.t]); if (S.trail.length % 20 === 0) save('trail', S.trail); }
    if (navigator.onLine) { S.signal = { p: f.p, t: f.t }; if (first || S.trail.length % 10 === 0) save('signal', S.signal); }
  }
  if (first || !S.route) { if (first || Date.now() - S.lastReroute > 15000) replan(f.p, true); }
  $('sSpd').textContent = Math.round(f.speed * 3.6);
  if (!S.route) {
    const T = S.track, s = Nav.snap(T, f.p); S.show = { p: f.p, head: f.head ?? S.head };
    return banner('straight', km(s.off), 'jusqu’au trajet à vol d’oiseau. Aucun chemin enregistré d’ici.', true);
  }
  const r = S.route, s = Nav.snap(r, f.p, S.d), tol = Math.max(45, Math.min(120, f.acc * 1.5));
  if (s.off > tol) {
    S.show = { p: f.p, head: f.speed > 1.5 && f.head != null ? f.head : S.head };
    // Several fixes in a row, so one bad GPS point under the trees does not trigger a reroute.
    if (++S.offCount >= 4) {
      if (S.offCount === 4) say('Hors trajet');
      if (Date.now() - S.lastReroute > 8000) replan(f.p);
      banner('back', km(s.off), 'hors du trajet', true);
    }
    return;
  }
  S.offCount = 0; S.d = s.d;
  const along = Nav.bearingAt(r, s.d), moving = f.speed > 1.5 && f.head != null;
  const wrong = moving && Math.abs(Nav.turn(along, f.head)) > 120;
  S.maxD = wrong ? S.maxD : s.d;
  S.show = { p: s.q, d: s.d, head: wrong ? f.head : along, along: !wrong };
  const left = r.total - s.d, sec = Nav.secondsLeft(r, s.d);
  $('sLeft').textContent = km(left); $('sEta').textContent = new Date(Date.now() + sec * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  if (left < 40) { if (!S.arrived) { S.arrived = true; say(S.back ? 'De retour à l’entrée' : 'Arrivée au lac Herment. Bienvenue au chalet'); } return banner('flag', '', S.back ? 'De retour à l’entrée' : 'Arrivée au lac Herment'); }
  if (wrong && S.maxD - s.d > 60) { if (!S.said.has('u')) { S.said.add('u'); say('Mauvais sens. Fais demi-tour quand c’est sécuritaire'); } return banner('back', km(S.maxD - s.d), 'Mauvais sens. Fais demi-tour quand c’est sécuritaire', true); }
  S.said.delete('u');
  const i = r.cues.findIndex(c => c.d > s.d - 8), c = r.cues[i];
  if (!c) return banner('flag', km(left), S.back ? 'jusqu’à l’entrée' : 'jusqu’au chalet');
  const gap = Math.max(0, c.d - s.d), n = r.cues[i + 1], far = Math.max(350, f.speed * 25), near = Math.max(70, f.speed * 6);
  const then = n && n.d - c.d < 400 ? `puis ${n.text.toLowerCase()} dans ${km(n.d - c.d)}` : '';
  banner(c.dir, gap < 15 ? 'Maintenant' : km(gap), c.text, false, then);
  const tell = (k, t) => { if (!S.said.has(k)) { S.said.add(k); say(t); if (k[0] === 'n') navigator.vibrate?.([200, 100, 200]); } };
  if (gap < near) { S.said.add('f' + c.d); tell('n' + c.d, c.text.toLowerCase() + (then ? ', ' + then : '')); }
  else if (gap < far) tell('f' + c.d, `Dans ${Math.round(gap / 50) * 50} mètres, ${c.text.toLowerCase()}`);
}

// ---- map drawing (canvas, no tiles: only what is saved on the phone)
const C = $('map'), g = C.getContext('2d');
const resize = () => { const r = Math.min(2, devicePixelRatio || 1); C.width = innerWidth * r; C.height = innerHeight * r; }; addEventListener('resize', resize); resize();
const DAY = { bg: '#E6ECE1', water: '#A9CFE2', shore: '#6FA6C0', case: '#A9B3A5', road: '#FFFFFF', track: '#FFFFFF', path: '#A08F74', text: '#33443B', halo: '#F4F6F2', route: '#E8490F', rcase: '#FFFFFF', done: '#8B968E' };
const NIGHT = { bg: '#101A15', water: '#17384A', shore: '#2B5B73', case: '#0A110D', road: '#5A6B61', track: '#46554C', path: '#5E523D', text: '#C9D6CE', halo: '#101A15', route: '#FF7A3D', rcase: '#0A110D', done: '#55645B' };
const W = { motorway: 12, trunk: 11, primary: 10, secondary: 9, tertiary: 8, unclassified: 6.5, residential: 6, service: 4, track: 5 };
let view = null, last = 0;
function frame(t) {
  if (S.mode !== 'nav') return;
  requestAnimationFrame(frame);
  if (t - last < 32) return; const dt = Math.min(.2, (t - last) / 1000); last = t;
  if (S.show) {
    // Ease toward the latest fix, following the road between fixes instead of cutting corners.
    const s = S.show, k = 1 - Math.exp(-dt * 3);
    if (!view || Nav.dist(view.p, s.p) > 400) view = { p: s.p, d: s.d, head: s.head, z: 2.2 };
    if (s.along && view.r === S.route && view.d != null) { view.d += (s.d - view.d) * k; view.p = Nav.pointAt(S.route, view.d); }
    else { view.p = Nav.lerp(view.p, s.p, k); view.d = s.d; view.r = S.route; }
    view.head = (view.head + Nav.turn(view.head, s.along && view.d != null ? Nav.bearingAt(S.route, view.d) : s.head) * k + 360) % 360; S.head = view.head;
    const c = S.route?.cues.find(c => c.d > (S.d ?? 0) - 8), gap = c ? c.d - (S.d ?? 0) : 1e9;
    const want = gap < 200 ? .75 : S.fix.speed > 18 ? 3 : 1.7; view.z += (want - view.z) * k * .5; // metres per px
  } else if (!view && S.track) view = { p: S.track.pts[0], head: 0, z: 3 };
  if (view) draw();
}
function draw() {
  const P = S.dark ? NIGHT : DAY, r = C.width / innerWidth, w = innerWidth, h = innerHeight, mpp = view.z / S.zoom, a = -view.head * Math.PI / 180;
  const ky = 111195 / mpp, kx = ky * Math.cos(view.p[0] * Math.PI / 180), ca = Math.cos(a), sa = Math.sin(a), cx = w / 2 + S.pan[0], cy = h * .66 + S.pan[1];
  const xy = p => { const x = (p[1] - view.p[1]) * kx, y = -(p[0] - view.p[0]) * ky; return [cx + x * ca - y * sa, cy + x * sa + y * ca]; };
  g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = P.bg; g.fillRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round';
  const reach = Math.hypot(w, h) + Math.hypot(...S.pan), dy = reach / ky, dx = reach / kx;
  const seen = b => b[2] > view.p[0] - dy && b[0] < view.p[0] + dy && b[3] > view.p[1] - dx && b[1] < view.p[1] + dx;
  const path = pts => { g.beginPath(); pts.forEach((p, i) => { const q = xy(p); i ? g.lineTo(...q) : g.moveTo(...q); }); };
  const line = (pts, c, lw) => { path(pts); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const z = Math.max(.6, Math.min(1.6, 2 / Math.sqrt(mpp))), labels = [];
  if (S.map) {
    for (const s of S.map.streams) if (seen(s.bb)) line(s.pts, P.water, 2);
    for (const v of S.map.water) if (seen(v.bb)) { path(v.pts); g.closePath(); g.fillStyle = P.water; g.fill(); g.strokeStyle = P.shore; g.lineWidth = 1; g.stroke(); if (v.name) labels.push([v.name, [(v.bb[0] + v.bb[2]) / 2, (v.bb[1] + v.bb[3]) / 2], P.shore]); }
    const vis = S.map.roads.filter(v => seen(v.bb)), kind = v => W[v.tags.highway.replace('_link', '')];
    for (const v of vis) if (kind(v)) line(v.pts, P.case, kind(v) * z + 2.5); else { g.setLineDash([5, 6]); line(v.pts, P.path, 1.6); g.setLineDash([]); }
    for (const v of vis) if (kind(v)) { line(v.pts, v.tags.highway === 'track' ? P.track : P.road, kind(v) * z); const n = v.tags.ref || v.tags.name; if (n && v.pts.length > 2) labels.push([n, v.pts[v.pts.length >> 1], P.text]); }
  }
  const R = S.route || S.track;
  if (R) {
    const d = S.route && view.d != null ? view.d : 0, span = reach * mpp;
    const part = (a, b) => { const o = [Nav.pointAt(R, a)]; for (let i = 0; i < R.pts.length; i++) if (R.cum[i] > a && R.cum[i] < b) o.push(R.pts[i]); o.push(Nav.pointAt(R, b)); return o; };
    if (d > 0) line(part(Math.max(0, d - span), d), P.done, 6);
    const ahead = S.follow ? part(d, Math.min(R.total, d + span * 3)) : part(d, R.total);
    line(ahead, P.rcase, 13); line(ahead, P.route, 8);
    for (const c of R.cues) if (c.d > d - 5) { const q = xy(Nav.pointAt(R, c.d)); g.beginPath(); g.arc(...q, 8, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#12382B'; g.stroke(); }
    const e = xy(R.pts[R.pts.length - 1]); g.beginPath(); g.arc(...e, 13, 0, 7); g.fillStyle = '#12382B'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    if (!S.back) { g.beginPath(); g.moveTo(e[0] - 6, e[1] + 5); g.lineTo(e[0] - 6, e[1] - 1); g.lineTo(e[0], e[1] - 6); g.lineTo(e[0] + 6, e[1] - 1); g.lineTo(e[0] + 6, e[1] + 5); g.closePath(); g.fillStyle = '#fff'; g.fill(); }
  }
  g.font = '600 14px system-ui,Roboto,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const used = [], top = 150, bottom = h - 100;
  for (const [n, p, c] of labels) { const q = xy(p), lw = g.measureText(n).width / 2 + 8; if (q[0] < lw || q[0] > w - lw || q[1] < top || q[1] > bottom || used.some(u => u[2] === n && Math.hypot(u[0] - q[0], u[1] - q[1]) < 260 || Math.abs(u[0] - q[0]) < lw + u[3] && Math.abs(u[1] - q[1]) < 20)) continue; used.push([...q, n, lw]); g.lineWidth = 4; g.strokeStyle = P.halo; g.strokeText(n, ...q); g.fillStyle = c; g.fillText(n, ...q); }
  if (S.fix) {
    const m = xy(view.p); if (S.fix.acc > 25) { g.beginPath(); g.arc(...m, S.fix.acc / mpp, 0, 7); g.fillStyle = '#2B7BD622'; g.fill(); }
    g.save(); g.translate(...m); g.beginPath(); g.moveTo(0, -20); g.lineTo(15, 16); g.lineTo(0, 8); g.lineTo(-15, 16); g.closePath(); g.fillStyle = '#1F6FD0'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.fill(); g.restore();
  }
}
// pan and pinch
const ptr = new Map(); let pinch = 0;
C.onpointerdown = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); C.setPointerCapture(e.pointerId); pinch = 0; };
C.onpointermove = e => {
  const o = ptr.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY];
  if (ptr.size === 1) { S.pan[0] += n[0] - o[0]; S.pan[1] += n[1] - o[1]; if (Math.hypot(...S.pan) > 12) { S.follow = false; $('bCenter').hidden = false; } }
  ptr.set(e.pointerId, n);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { const z = Math.max(.02, Math.min(6, S.zoom * l / pinch)), k = z / S.zoom; S.zoom = z; S.pan = S.pan.map(v => v * k); $('bCenter').hidden = false; } pinch = l; }
};
C.onpointerup = C.onpointercancel = e => { ptr.delete(e.pointerId); pinch = 0; };
$('bCenter').onclick = () => { S.pan = [0, 0]; S.zoom = 1; S.follow = true; $('bCenter').hidden = true; };
const voiceIcon = () => { $('vOn').style.display = S.voice ? '' : 'none'; $('vOff').style.display = S.voice ? 'none' : ''; };
$('bVoice').onclick = () => { S.voice = !S.voice; localStorage.voice = S.voice ? 1 : 0; if (!S.voice) window.speechSynthesis?.cancel(); voiceIcon(); };

// ---- coordinates to read out in an emergency
$('bSos').onclick = () => {
  $('sosC').textContent = S.fix ? S.fix.p.map(v => v.toFixed(5)).join(', ') : 'Pas encore de position GPS';
  const s = S.signal; $('sosS').textContent = (S.fix ? `Précis à ${Math.round(S.fix.acc)} m. ` : '') + (s && S.fix ? `Dernière connexion de données du téléphone : à ${km(Nav.dist(s.p, S.fix.p))} d’ici à vol d’oiseau, à ${new Date(s.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}.` : '');
  $('sos').hidden = false;
};
$('bSosX').onclick = () => $('sos').hidden = true;
$('bCopy').onclick = async () => { try { await navigator.clipboard.writeText($('sosC').textContent); toast('Copié'); } catch { toast('Appuie longuement sur les chiffres pour copier'); } };

(async () => {
  S.dark = localStorage.dark ? localStorage.dark === '1' : matchMedia('(prefers-color-scheme: dark)').matches; S.voice = localStorage.voice !== '0';
  document.body.classList.toggle('dark', S.dark); voiceIcon();
  [S.gpx, S.map, S.approach, S.trail, S.signal, S.recordedDrives] = await Promise.all(['gpx', 'map', 'approach', 'trail', 'signal', 'recordedDrives'].map(load)); S.trail ||= []; S.recordedDrives ||= [];
  rebuild(); row('rGps', false, 'Pas encore testé'); $('help').open = !S.track; renderSetup();
  if ('serviceWorker' in navigator) { navigator.serviceWorker.addEventListener('controllerchange', renderSetup); navigator.serviceWorker.register('sw.js').catch(() => {}); }
})();
