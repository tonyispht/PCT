// What stands where a road or a side trail leaves the trail. Out in the open it is a trailhead: a gravel lot, a signboard, a few cars.
// When you are in town it is the business you are standing in front of: a false-fronted general store, a cafe, an outfitter, a log lodge (or their adobe cousins in New Mexico).
import * as THREE from 'three';
import { nearest } from './world.js';
import { atmo } from './sky.js';
import { Kit, mats, win, doorway, carAt, backpack, tentAt, sign, DARK } from './build.js';
import { rng } from './util.js';
import { TRAIL } from './trail/config.js';

// a painted shop sign on a framed board; draw(lines) repaints it
function signBoard(G, w, h, x, y, z) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 'sign')); m.position.set(x, y, z); m.userData.tex = t; G.add(m);
  return (lines, bg, fg) => {
    const g = c.getContext('2d'), W = c.width, H = c.height, R = rng(7); g.fillStyle = bg; g.fillRect(0, 0, W, H); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.06})`; g.fillRect(R() * W, R() * H, 60 + R() * 300, 1.5); }
    g.strokeStyle = fg; g.lineWidth = H * 0.022; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([txt, k, yy]) => { let px = H * k; do g.font = `bold ${px--}px Rockwell, "Roboto Slab", Georgia, serif`; while (g.measureText(txt).width > W * 0.88 && px > 10); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowOffsetY = 3; g.fillText(txt, W / 2, H * yy); g.shadowColor = 'transparent'; }); t.needsUpdate = true;
  };
}
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
const on = (K, m, f) => { const o = K.frame.clone(); K.frame.multiply(m); f(); K.frame.copy(o); };
const lampAt = (K, x, y, z) => { K.box('metal', 0x23282a, 0.1, 0.05, 0.22, x, y + 0.16, z - 0.08); K.cyl('metal', 0x23282a, 0.05, 0.13, 0.1, x, y + 0.12, z, 10); K.add('bulb', new THREE.SphereGeometry(0.07, 10, 8), 0xfff3d8, x, y + 0.03, z); };
const CARS = [0x5f7a66, 0x9aa0a6, 0x8c2f2f, 0x2d4f8a, 0xd8d8d2, 0x3a3d40, 0x7a6a50], pick = (R, a) => a[Math.floor(R() * a.length)];
// a gravel lot with a car or two
const lot = (K, seed, n = 2) => { const R = rng(seed); K.box('conc', 0x8a7d68, 20, 0.3, 7.6, 0, -0.14, 5.9); [[8.4, 5.4, 2.9], [-8.6, 5.4, 0.2], [5.6, 5.8, 3.05], [-5.5, 5.7, 0.05]].slice(0, n).forEach(([x, z, ry]) => { if (R() < 0.85) on(K, M4(x, 0.02, z, 0, ry), () => carAt(K, pick(R, CARS), pick(R, ['pickup', 'wagon', 'pickup', 'sedan', 'wagon']))); }); };
// a deck of boards with posts and a shed roof
function porch(K, w, d, h, roof, post = 0x7a5a3c, log = false) {
  K.box('conc', 0x8f887a, w, 0.5, d - 0.1, 0, 0.0, d / 2); for (let i = 0, n = Math.round(d / 0.24); i < n; i++) K.board(0x9c8565, w + 0.15, 0.225, 0.05, M4(0, 0.27, 0.13 + i * 0.24).premultiply(K.frame));
  K.box('rib', roof, w + 0.7, 0.07, d + 0.75, 0, h + 0.12, d / 2 + 0.1, 0, 0.15); K.board(post, w + 0.2, 0.2, 0.2, M4(0, h - 0.16, d - 0.14).premultiply(K.frame));
  const n = Math.max(2, Math.round(w / 2.9)); for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.12 + (w - 0.24) * i / n; if (log) K.log(post, h - 0.45, 0.12, M4(x, (h - 0.45) / 2 + 0.27, d - 0.14).premultiply(K.frame)); else K.board(post, h - 0.45, 0.15, 0.15, M4(x, (h - 0.45) / 2 + 0.27, d - 0.14, 0, 0, Math.PI / 2).premultiply(K.frame)); }
  K.box('conc', 0x9a9486, 2.4, 0.16, 0.45, 0, 0.08, d + 0.2);
}
// the general store of a hundred western towns: a gabled box behind a tall false front
function falseFront(K, { w = 12, d = 9, top = 5.5, wall = 'siding', col, trim, roof, door, base = 0x3a3128 }) {
  const h = 3.5; K.box('conc', 0x8f897c, w + 0.1, 1.7, d + 0.1, 0, -0.6, -d / 2); K.box(wall, col, w - 0.2, h, d - 0.2, 0, 0.25 + h / 2, -d / 2 - 0.1);
  on(K, M4(0, h + 0.2, -d / 2 - 0.1, 0, Math.PI / 2), () => K.gable('rib', roof, d - 0.2, w - 0.2, 1.7, 0, 0, 0, 0.35, wall, col));
  K.box(wall, col, w + 0.25, top - 0.2, 0.18, 0, (top - 0.2) / 2 + 0.2, 0.0); K.box(wall, col, w * 0.52, 0.8, 0.18, 0, top + 0.36, 0.0);
  for (const [ww, y] of [[w + 0.7, top + 0.05], [w * 0.52 + 0.4, top + 0.82]]) { K.box('paint', trim, ww, 0.13, 0.42, 0, y + 0.06, 0.08); K.box('paint', trim, ww - 0.2, 0.11, 0.26, 0, y - 0.08, 0.06); } for (let x = -w / 2 + 0.4; x < w / 2; x += 0.95) K.box('paint', trim, 0.12, 0.2, 0.18, x, top - 0.18, 0.12);
  for (const s of [-1, 1]) K.box('paint', trim, 0.2, top - 0.2, 0.24, s * (w / 2 + 0.02), (top - 0.2) / 2 + 0.2, 0.02);
  const gw = (w - 2.7) / 2; for (const s of [-1, 1]) { const cx = s * (1.15 + gw / 2), n = Math.max(1, Math.round(gw / 1.7)), pw = (gw - 0.4) / n; K.box('paint', base, gw - 0.1, 0.62, 0.1, cx, 0.62, 0.1); K.box('paint', trim, gw - 0.1, 1.68, 0.05, cx, 1.76, 0.1); for (let i = 0; i < n; i++) K.pane(cx - (gw - 0.4) / 2 + pw * (i + 0.5), 1.76, 0.14, pw - 0.12, 1.5, 0, true); K.box('paint', trim, gw, 0.09, 0.2, cx, 0.95, 0.16); }
  doorway(K, 0, 0.27, 0.1, 1.08, 2.15, door, true, 0, trim); for (const s of [-1, 1]) for (const z of [-d * 0.35, -d * 0.7]) win(K, s * (w / 2 - 0.1), 1.95, z, 0.95, 1.25, trim, s * Math.PI / 2);
  K.cyl('metal', 0x3a3a3a, 0.09, 0.09, 1.7, w * 0.28, h + 2.0, -d * 0.6, 10);
}
// a log lodge: round logs crossed at the corners, a green metal roof, a chimney of river stones
function lodge(K, { w = 13, d = 8.5, roof, door, log = 0x9a7448 }) {
  const h = 3.1, r = 0.16, n = Math.round(h / (r * 1.86)); K.box('stone', 0x9a948a, w + 0.2, 1.7, d + 0.2, 0, -0.55, -d / 2); K.box('plank', 0x6d5236, w - 0.3, h, d - 0.3, 0, 0.3 + h / 2, -d / 2);
  for (let i = 0; i < n; i++) { const y = 0.46 + i * r * 1.86; for (const z of [0, -d]) K.log(log, w + 0.75, r, M4(0, y, z, 0, 0, Math.PI / 2).premultiply(K.frame)); for (const s of [-1, 1]) K.log(log, d + 0.75, r, M4(s * w / 2, y + r * 0.9, -d / 2, Math.PI / 2).premultiply(K.frame)); }
  on(K, M4(0, 0.3 + h, -d / 2, 0, 0), () => K.gable('rib', roof, w, d, 2.7, 0, 0, 0, 0.7, 'plank', 0x7d5f3e));
  on(K, M4(0, 0.3 + h + 0.55, 0.75, 0, Math.PI / 2), () => K.gable('rib', roof, 3.4, 4.6, 1.5, 0, 0, 0, 0.35, 'plank', 0x8a6a45));      // the gable over the door
  K.box('stone', 0xa09a90, 1.5, 7.4, 1.0, w / 2 + 0.5, 3.1, -d * 0.45); K.box('conc', 0x8a857a, 1.7, 0.16, 1.2, w / 2 + 0.5, 6.85, -d * 0.45);
  doorway(K, 0, 0.27, 0.17, 1.08, 2.15, door, false, 0, 0x5a4028); for (const x of [-w * 0.34, -w * 0.19, w * 0.19, w * 0.34]) win(K, x, 1.8, 0.17, 1.0, 1.25, 0x5a4028); for (const s of [-1, 1]) win(K, s * (w / 2 + 0.17), 1.8, -d * 0.72, 1, 1.2, 0x5a4028, s * Math.PI / 2);
}
// thick mud walls with rounded tops, roof beams poking out, a blue door
function adobe(K, { w = 13, d = 9, col = 0xb98a62, door = 0x2f6f8a }) {
  const h = 3.6; K.box('conc', col, w, h + 1.2, d, 0, h / 2 - 0.3, -d / 2); K.box('conc', col, w * 0.45, h + 2.0, d * 0.7, -w * 0.2, h / 2 + 0.1, -d * 0.6); for (const [x0, ww, y, z] of [[0, w, h + 0.3, 0], [-w * 0.2, w * 0.45, h + 1.1, -d * 0.25]]) { K.cyl('conc', col, 0.17, 0.17, ww, x0, y, z - 0.15, 10, 0, Math.PI / 2); }
  for (let i = 0, n = Math.round(w / 1.15); i < n; i++) K.log(0x7a5a3c, 0.95, 0.085, M4(-w / 2 + 0.6 + i * (w - 1.2) / (n - 1), h - 0.28, 0.25, Math.PI / 2).premultiply(K.frame));
  doorway(K, 0, 0.12, 0.03, 1.05, 2.12, door, false, 0, 0x6d4f35); for (const x of [-w * 0.36, -w * 0.2, w * 0.2, w * 0.36]) { win(K, x, 1.75, 0.02, 1.0, 1.15, door); K.board(0x6d4f35, 1.45, 0.2, 0.17, M4(x, 2.52, 0.06).premultiply(K.frame)); } K.board(0x6d4f35, 1.6, 0.2, 0.2, M4(0, 2.42, 0.06).premultiply(K.frame));
  for (let i = 0; i < 3; i++) K.loft('cloth', 0x8e2418, 10, 7, (u, v) => { const a = v * 6.283, q = Math.sin(Math.max(0.05, u) * Math.PI) ** 0.6 * 0.09; return [-1.15 + Math.cos(a) * q + i * 0.02, 2.35 - u * 0.9, 0.16 + Math.sin(a) * q]; });      // a ristra of red chiles
}

// each kind of business, and what is on its sign
const KINDS = {
  grocery: { col: [0xb9a88a, 0x8f9f86, 0xa84a38, 0xc9b58c], trim: 0xf0e9d8, roof: 0x7a4a34, door: 0x2f5f3e, sign: '#3a2a1c', ink: '#f3e4be', icon: 'GENERAL STORE' },
  outfit: { col: [0x6e5a44, 0x55685c, 0x7d6a52, 0x5f6f7c], trim: 0xe6d9bc, roof: 0x4a5a50, door: 0xb8642a, sign: '#1f2f2a', ink: '#f0d9a0', icon: 'OUTFITTER' },
  meal: { col: [0xb8583a, 0xd2b06a, 0x7f8f7a, 0xa03c30], trim: 0xf3ead4, roof: 0x5a5250, door: 0x8c2f22, sign: '#7a1f16', ink: '#fbeecb', icon: 'CAFE' },
  lodging: { col: [0x9a7448], roof: 0x35624a, door: 0x35624a, sign: '#4a2f20', ink: '#f0e3c0', icon: 'LODGING' },
  hub: { col: [0xa39277, 0x8a7a62, 0x9c6a4a, 0xb7a684], trim: 0xe9dfc8, roof: 0x6d4a38, door: 0x3a5a6a, sign: '#2f2a22', ink: '#f1e6c8', icon: 'MAIN STREET' }
};

// a lot may level the hillside, but the trail beside it keeps its own ground
const keepTrail = (x, z, h, g) => { if (g === h) return h; const n = nearest(x, z, 16); if (!n) return g; const t = Math.min(1, Math.max(0, (n.d - 2.5) / 12.5)); return h + (g - h) * t * t * (3 - 2 * t); };

// far: the town is miles down the road, so all that stands here is the trailhead, until you ride there
export function buildShop({ scene, sp, ci, groundH, pads, added, name, far = false, mile = 0, to = 0, cross = '' }) {
  // where along the road, and on which side: never up against the trail, then on level ground, by choice uphill
  const n = sp.length; let bs = -1e9, at = 0, ox = 0, oz = 0;
  for (let k = 8; k <= 15; k++) { const a = Math.min(n - 3, ci + k), A = sp[Math.max(0, a - 1)], B = sp[Math.min(n - 1, a + 1)], C = sp[a], dl = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / dl, nz = (B.x - A.x) / dl;
    for (const s of [-1, 1]) { const px = C.x + nx * s * 15, pz = C.z + nz * s * 15, t = nearest(px, pz, 40), g = groundH(px, pz) - C.y, v = -(t ? Math.max(0, 30 - t.d) : 0) * 3 - Math.abs(g) * 0.8 + (g > 0 ? 1 : 0) - (k - 8) * 0.6; if (v > bs) { bs = v; at = a; ox = nx * s; oz = nz * s; } } }
  const C = sp[at], frontD = 11, depth = 8, y0 = C.y + 0.25, fx = C.x + ox * frontD, fz = C.z + oz * frontD, cx = fx + ox * depth / 2, cz = fz + oz * depth / 2;
  const soft = (x0, z0, y, r) => ({ x: x0, z: z0, shape(x, z, h) { const q = Math.hypot(x - x0, z - z0); if (q >= r + 40) return h; const wide = Math.min(34, Math.max(6, Math.abs(h - y) * 2.2)), t = Math.min(1, Math.max(0, (q - r) / wide)); return keepTrail(x, z, h, y + (h - y) * t * t * (3 - 2 * t)); } });
  added.push(soft(cx, cz, y0, 10), { x: cx, z: cz, y: 0, r: far ? 14 : 20, clear: true });
  const theta = Math.atan2(-ox, -oz), G = new THREE.Group(); G.position.set(fx, y0, fz); G.rotation.y = theta;
  const seed = Math.floor(Math.abs(mile * 131 + 7)), props = {}, boards = {}, mud = !!TRAIL.adobe?.(mile), lamp = new THREE.PointLight(0xffc078, 0, 11, 1.7); lamp.position.set(0.8, 2.3, 3.4); G.add(lamp);
  // each kind of business is its own building, put up the first time you stand in front of it
  const make = (k) => {
    const g = new THREE.Group(), K = new Kit(seed), T = KINDS[k], R = rng(seed + k.length); G.add(g); let y = 4.55, z = 0.13, w = 6.4, h = 0.95;
    if (k === 'trailhead') {
      lot(K, seed, 1 + seed % 4); for (const x of [-1.05, 1.05]) K.board(0x7a6248, 2.7, 0.14, 0.14, M4(x, 1.2, 0, 0, 0, Math.PI / 2)); K.box('plank', 0x8a6f50, 2.3, 1.25, 0.06, 0, 1.6, 0); K.gable('shingle' in mats() ? 'shingle' : 'roof', 0x6a5848, 2.4, 0.9, 0.42, 0, 2.5, 0, 0.18);
      K.sign(sign([TRAIL.name.toUpperCase(), 'national scenic trail'], '#5a4028', '#f0dfae'), 2.05, 0.34, 0, 2.0, 0.045); K.box('paint', 0xdcd6c4, 0.95, 0.72, 0.015, -0.5, 1.42, 0.04); K.box('paint', 0x9fb58a, 0.86, 0.62, 0.012, -0.5, 1.42, 0.052); K.loft('paint', 0xb03a2a, 16, 3, (u, v) => [-0.85 + u * 0.7, 1.2 + u * 0.4 + 0.06 * Math.sin(u * 17) + (v % 1) * 0.012, 0.062], null, false); for (const [x, yy, c] of [[0.3, 1.6, 0xe8e2d0], [0.72, 1.62, 0xd9b04a], [0.34, 1.22, 0xc8d4d8], [0.74, 1.24, 0xe8e2d0]]) K.box('paint', c, 0.34, 0.3, 0.012, x, yy, 0.045);
      if (to > 1.2) { for (const x of [3.4, 4.7]) K.board(0x6d5f4c, 1.9, 0.09, 0.09, M4(x, 0.85, 1.2, 0, 0, Math.PI / 2)); K.box('paint', 0x2f6b46, 1.75, 0.55, 0.03, 4.05, 1.5, 1.25); K.sign(sign([name.toUpperCase().slice(0, 26), `${to >= 10 ? Math.round(to) : to} miles`], '#2f6b46', '#ffffff', { f: 'Arial, sans-serif' }), 1.7, 0.283, 4.05, 1.5, 1.27); }
      for (let i = 0; i < 6; i++) { const x = -7.5 + i * 3; if (Math.abs(x) > 2 && !(x > 2 && x < 6 && to > 1.2)) K.log(0x8a7050, 2.3, 0.13, M4(x, 0.12, 1.9, 0, 0, Math.PI / 2)); }
      K.build(mats(), g); return (props[k] = g);
    }
    if (mud) {
      lot(K, seed + k.length); adobe(K, { w: k === 'lodging' ? 14 : 12.5, col: [0xb98a62, 0xc49a70, 0xa87a56][seed % 3], door: [0x2f6f8a, 0x3f7a6a, 0x8a3a2a][(seed + k.length) % 3] }); y = 3.05; z = 0.32; w = 4.6; h = 0.66; for (const x of [-2.6, 2.6]) lampAt(K, x, 2.45, 0.3); K.prop('bench', 2.6, 0.02, 0.85, 0, 1.05); K.prop('barrel', -5.4, 0.02, 0.8, 0.4, 0.95); K.prop('planter', 1.2, 0.02, 0.7, 0, 0.9, 0);
    } else if (k === 'lodging') {
      lot(K, seed + 3, 1); lodge(K, { roof: pick(R, [0x35624a, 0x7a3f30, 0x4a5458]), door: 0x35624a }); on(K, M4(0, 0, 0.18), () => porch(K, 12.6, 2.5, 3.0, 0x35624a, 0x8a6844, true)); y = 3.62; z = 3.12; w = 3.5; h = 0.58; K.prop('rocker', -3.9, 0.3, 1.5, 0.25, 1.1); K.prop('rocker', 3.7, 0.3, 1.5, -0.3, 1.1); K.prop('rocker', 2.6, 0.3, 1.4, -0.1, 1.1); backpack(K, 0x4d6b3a, -2.3, 0.4, 0.75, 0.1, -0.14); backpack(K, 0x6a4a8a, -1.8, 0.4, 0.75, -0.2, -0.14); K.prop('boots', -1.35, 0.3, 0.8, 0.6, 0.8); K.prop('lantern', 1.2, 0.3, 0.7, 0, 1.2); for (const x of [-0.95, 0.95]) lampAt(K, x, 2.25, 0.42);
      on(K, M4(-9.2, -0.12, 2.4, 0, 0.5), () => tentAt(K, 0xb8703a, 0)); K.prop('picnic', 7.6, 0.02, 3.4, 0.2, 0.86); for (let i = 0; i < 16; i++) K.log(0xa08058, 0.5, 0.07 + R() * 0.03, M4(-5.4 + (i % 8) * 0.17, 0.42 + Math.floor(i / 8) * 0.17, 0.75, Math.PI / 2));
    } else {
      lot(K, seed + k.length); falseFront(K, { w: 12.4, top: k === 'outfit' ? 5.9 : 5.5, wall: (seed + k.length) % 3 === 0 ? 'plank' : 'siding', col: T.col[seed % T.col.length], trim: T.trim, roof: T.roof, door: T.door }); porch(K, 12.4, 2.3, 3.15, T.roof); y = k === 'outfit' ? 4.75 : 4.45; z = 0.16; for (const x of [-1.05, 1.05]) lampAt(K, x, 2.6, 0.3);
      if (k === 'grocery' || k === 'hub') { K.box('paint', 0xe8edf0, 1.5, 1.35, 0.8, 4.9, 0.98, 0.72); K.box('paint', 0x2f6fb0, 1.36, 0.42, 0.02, 4.9, 1.2, 1.13); K.sign(sign(['ICE'], '#2f6fb0', '#ffffff', { plain: 1, f: 'Arial, sans-serif' }), 1.2, 0.2, 4.9, 1.2, 1.145); K.prop('propane', 6.7, 0.02, 1.2, 1); K.prop('propane', 6.9, 0.02, 1.75, 2); K.prop('bench', -3.6, 0.3, 0.75, 0, 1.05); for (let i = 0; i < 3; i++) { K.prop('crate', -5.6 + i * 0.9, 0.3, 1.6, Math.PI / 2 + 0.06 * i, 0.7); for (let j = 0; j < 12; j++) K.add('paint', new THREE.SphereGeometry(0.05, 7, 5), [0xb3261e, 0xd9a02e, 0x6f9a3a][i], -5.88 + i * 0.9 + R() * 0.56, 0.54 + R() * 0.05, 1.5 + R() * 0.22); } K.prop('barrel', 2.35, 0.3, 0.7, 0.2, 0.9); K.prop('trash', 1.65, 0.3, 0.72, 0.3, 0.95); backpack(K, 0xb8703a, -2.1, 0.4, 0.62, 0.1, -0.15); }
      if (k === 'outfit') { [0x2f6f8f, 0xb8703a, 0x4d6b3a, 0x8a3b2f].forEach((c, i) => backpack(K, c, -5.2 + i * 0.62, 0.4, 0.62, 0.05 * i, -0.14)); for (let i = 0; i < 3; i++) K.cyl('paint', 0x1b1c1e, 0.12, 0.12, 0.31, 2.3 + i * 0.32, 0.46, 0.65 + (i % 2) * 0.12, 16); for (let i = 0; i < 2; i++) { K.box('paint', [0xc8662a, 0x2f7ab0][i], 0.09, 1.75, 0.02, 4.3 + i * 0.16, 1.2, 0.3, 0, -0.1); } K.prop('bench', 3.4, 0.3, 1.5, 0, 1); K.prop('axe', 5.3, 0.3, 0.3, 0, 1.1, 0, 0, 0.12); }
      if (k === 'meal') { for (let i = 0; i < 24; i++) { const x = -6 + i * 0.52; K.add('bulb', new THREE.SphereGeometry(0.045, 8, 6), 0xfff1c9, x, 2.82 - 0.1 * Math.sin((i % 6) / 5 * Math.PI), 2.28); } for (const x of [-4.9, 4.9]) K.prop('picnic', x, 0.02, 4.1, Math.PI / 2 + 0.05, 0.8); K.prop('chair', -3.9, 0.3, 1.3, 0.5); K.prop('chair', -2.5, 0.3, 1.3, -0.5); K.prop('barrel', -3.2, 0.3, 1.35, 0, 0.8); K.prop('planter', 1.9, 0.3, 0.8, 0, 0.9); K.prop('chair', 3.6, 0.3, 1.3, 0.3); }
    }
    K.build(mats(), g); { const B = new Kit(1); B.box('paint', DARK, w + 0.16, h + 0.14, 0.07, 0, y, z - 0.045); B.build(mats(), g); } boards[k] = signBoard(g, w, h, 0, y, z); return (props[k] = g);
  };
  const out = { roots: [G], at };
  const draw = (k, label) => {
    if (k !== 'trailhead' && !KINDS[k]) k = 'hub'; const T = KINDS[k]; if (!props[k]) make(k); for (const p in props) props[p].visible = p === k; if (k === 'trailhead') return;
    let t = (label || name || T.icon).toUpperCase(); if (t.length > 34) t = t.slice(0, 33) + '…'; boards[k]([[t, 0.46, 0.4], [T.icon, 0.2, 0.77]], T.sign, T.ink);
  };
  scene.add(G);
  const loc = (lx, lz) => { const c = Math.cos(theta), s = Math.sin(theta); return [fx + lx * c + lz * s, fz - lx * s + lz * c]; };
  const [sx, sz] = loc(0.4, 4.7), [ex, ez] = loc(2.4, 10.4), [tx, tz] = loc(0, 0);
  out.stand = { x: sx, z: sz, y: y0 - 0.1, yaw: Math.atan2(tx - sx, tz - sz) };
  out.view = { eye3: new THREE.Vector3(ex, y0 + 2.2, ez), at3: new THREE.Vector3((sx + tx) / 2, y0 + 1.75, (sz + tz) / 2), eye1: new THREE.Vector3(sx, y0 + 1.58, sz), at1: new THREE.Vector3(tx, y0 + 2.0, tz) };
  out.focus = (kind, label) => draw(kind, label);
  out.leave = () => { if (far) draw('trailhead'); else draw('hub'); };
  out.tick = (k) => { mats().bulb.emissiveIntensity = 0.15 + k * 3.2; lamp.intensity = props.trailhead?.visible ? 0 : k * 11; };
  out.dispose = () => { scene.remove(G); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); };
  out.leave(); return out;
}
