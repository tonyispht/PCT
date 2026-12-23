// Camps: the places people really sleep on this trail, at their surveyed miles. Most are only level ground, a few flat tent spots and a ring of stones;
// some have a steel bear box, a campground has tables, a tap and a toilet, and here and there stands a cabin or a ski shelter.
//   k in data/trail.json: camp (level ground), box (with a bear box), cg (campground), cabin (logs), hut (stone or timber, with a stove), ski (three-sided log shelter),
//   back (a park site: food pole, benches, toilet), ranch (an open tin-roofed shelter kept for hikers), own (where you pitched your own tent)
import * as THREE from 'three';
import * as D from './data.js';
import { atmo, ATM } from './sky.js';
import { groundH, waterAt, pads } from './world.js';
import { rng, smooth, clamp } from './util.js';
import { Kit, mats, win, privy, sleepingBag, backpack, foodBag, poles, makeFire, tentAt } from './build.js';
import { TRAIL } from './trail/config.js';
import * as LOG from '../data/logistics.json';

export const isHut = () => false;           // nobody serves dinner out here

// Every piece below is a small function run against a building kit, so a shelter ends up as a handful of meshes. A 'plank' panel is laid from
// single boards along its longest side; a 'log' is one hewn log.
const MAT = { plank: 'wood', bark: 'log', barkFir: 'fir', stonewall: 'stone', rock: 'rock', shingle: 'roof', metal: 'rib', mossrock: 'rock' };
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const WOOD = 0xb09876, HEWN = 0x9b8265;
function box(mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  return (K) => {
    const m = mtx(x, y, z, rx, ry, rz).premultiply(K.frame), k = mat.k || mat;
    if (k === 'wood') {
      const D = [w, h, d], o = [0, 1, 2].sort((p, q) => D[q] - D[p]), L = D[o[0]], W = D[o[1]], T = D[o[2]], n = W < 0.3 ? 1 : Math.max(2, Math.round(W / 0.19)), bw = W / n;
      const ax = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], e = new THREE.Vector3().crossVectors(ax[o[1]], ax[o[0]]);       // local x = length, z = across, y = thickness
      for (let i = 0; i < n; i++) { const f = -W / 2 + (i + 0.5) * bw, j = n > 1 ? (K.R() - 0.5) * 0.008 : 0, q = new THREE.Matrix4().makeBasis(ax[o[0]], e, ax[o[1]]).setPosition(ax[o[1]].clone().multiplyScalar(f).addScaledVector(e, j)); K.board(mat.c || WOOD, L * (n > 1 ? 0.994 + K.R() * 0.006 : 1), n > 1 ? bw - 0.007 : bw, T, q.premultiply(m)); }
      return;
    }
    if (k === 'rock') { const g = new THREE.IcosahedronGeometry(0.62, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = 0.85 + 0.3 * Math.abs(Math.sin(P.getX(i) * 9 + x * 3) * Math.cos(P.getZ(i) * 8 + z)); P.setXYZ(i, P.getX(i) * q * w, P.getY(i) * q * h, P.getZ(i) * q * d); } g.computeVertexNormals(); K.addM('stone', g, 0x8d8a82, m); return; }
    const F = K.frame.clone(); K.frame.copy(m); K.box(k === 'log' || k === 'fir' ? 'plank' : k, mat.c || { stone: 0xb0a894, roof: 0x8b8478, rib: 0x7c8a80, plank: HEWN }[k] || 0xffffff, w, h, d, 0, 0, 0);
    if ((k === 'roof' || k === 'rib') && w > 1) { for (const s of [-1, 1]) { K.board(0x8d7a60, w, 0.16, 0.035, mtx(0, -0.02, s * (d / 2 + 0.01), Math.PI / 2).premultiply(m)); K.board(0x8d7a60, d, 0.16, 0.035, mtx(s * (w / 2 + 0.01), -0.02, 0, Math.PI / 2, 0, Math.PI / 2).multiply(mtx(0, 0, 0, 0, 0, 0)).premultiply(m)); } if (k === 'roof') K.box('metal', 0x5a5c5e, w + 0.04, 0.012, 0.06, 0, h / 2, d / 2 + 0.02); }
    K.frame.copy(F);
  };
}
const logM = (mat, len, r, x, y, z, rz = 0, ry = 0, rx = 0) => (K) => K.log((mat.k || mat) === 'fir' ? 0xb59a72 : HEWN, len, r, mtx(x, y, z, rx, ry, rz).premultiply(K.frame));
// letters routed into the board and picked out in worn cream paint
function sign2(a, b) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 322; const g = c.getContext('2d'); g.textAlign = 'center';
  const put = (t, size, y) => { let s = size; do g.font = `bold ${s--}px "Arial Narrow", Arial, sans-serif`; while (g.measureText(t).width > 940 && s > 30); g.fillStyle = 'rgba(18,10,4,.8)'; g.fillText(t, 510, y - 3); g.fillStyle = '#ead9ae'; g.fillText(t, 512, y); };
  put(a, 124, 134); put(b, 62, 268); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// a wall panel of sawn or stone material, texture scaled by size
const wall = (G, mat, w, h, d, x, y, z, ry = 0) => G.add(box(mat, w, h, d, x, y, z, 0, ry));
function footings(G, M, R, W2, Dp) {
  for (const x of [-W2 / 2 + 0.3, 0, W2 / 2 - 0.3]) for (const z of [-Dp / 2 + 0.3, Dp / 2 - 0.3]) G.add(box(M.rock, 0.55, 0.7, 0.55, x, 0.05, z, 0, R()));
}
function bags(G, R, y, z, xs) {
  const colors = [0x2f6f8f, 0xa8502c, 0x4d6b3a, 0x6c4f80, 0xb98a2a, 0x7a2f2f];
  for (const x of xs) { if (R() > 0.7 && x !== xs[0]) continue; const c = colors[Math.floor(R() * 6)], ry = (R() - 0.5) * 0.12; G.add((K) => { sleepingBag(K, c, x, y - 0.14, z, ry); backpack(K, colors[(c >> 4) % 6], x + 0.42, y - 0.08, z - 0.72, 0.2, -0.12); }); }
}
function logWalls(G, M, W2, Dp, rows, x0 = 0) {
  G.add((K) => { const h = rows * 0.25 - 0.05; K.box('conc', 0x9d9482, W2, h, 0.09, x0, 0.62 + h / 2, -Dp / 2); for (const s of [-1, 1]) K.box('conc', 0x9d9482, 0.09, h, Dp - 0.1, x0 + s * W2 / 2, 0.66 + h / 2, 0); });
  for (let i = 0; i < rows; i++) {
    const y = 0.66 + i * 0.25;
    G.add(logM(M.bark, W2 + 0.3, 0.13, x0, y, -Dp / 2, Math.PI / 2));
    for (const sx of [-1, 1]) G.add(logM(M.bark, Dp + 0.3, 0.13, x0 + sx * W2 / 2, y + 0.12, 0, 0, 0, Math.PI / 2));
  }
}
function shedRoof(G, M, mat, W2, Dp, H, front, x0 = 0) {
  const run = Dp + front + 0.6, z = (front - 0.2) / 2;
  G.add(box(mat, W2 + 0.8, 0.1, run, x0, H + 0.74, z, -0.13));
  for (let x = -W2 / 2; x <= W2 / 2 + 0.01; x += W2 / 4) G.add(logM(M.bark, run, 0.08, x0 + x, H + 0.6, z, 0, 0, Math.PI / 2 - 0.13));
  for (const sx of [-1, 1]) G.add(logM(M.bark, H + 0.4, 0.11, x0 + sx * W2 / 2, 0.48 + H / 2, Dp / 2 + front));
  G.add(logM(M.bark, W2 + 0.4, 0.12, x0, H + 0.62, Dp / 2 + front, Math.PI / 2));
}
function gableRoof(G, mat, gableMat, W2, Dp, H, lean = 0) {
  const rise = Dp * 0.32;
  for (const sz of [-1, 1]) {
    const run = (Dp / 2 + 0.45) - sz * lean, ang = Math.atan2(rise, Dp / 2 - sz * lean);
    G.add(box(mat, W2 + 0.8, 0.13, Math.hypot(run, run * Math.tan(ang)), 0, H + 0.5 + rise - run * Math.tan(ang) / 2, sz * lean + sz * run / 2, sz * ang));
  }
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
    const k = (i + 0.5) / 6, d = Dp * (1 - k);
    wall(G, gableMat, 0.22, rise / 6 + 0.02, d, sx * (W2 / 2 - 0.02), H + 0.48 + k * rise, lean * k);
  }
}
/* an enclosed building: walls with a door and windows, gable roof */
function cabin(G, M, R, o) {
  const { W2, Dp, H, mat, roof, windows, lean = 0, chimney = true } = o, glows = [];
  footings(G, M, R, W2, Dp);
  wall(G, M.plank, W2, 0.14, Dp, 0, 0.47, 0);
  const y = 0.5 + H / 2;
  wall(G, mat, W2, H, 0.34, 0, y, -Dp / 2);
  for (const sx of [-1, 1]) wall(G, mat, 0.34, H, Dp, sx * W2 / 2, y, 0);
  const side = (W2 - 1.2) / 2;
  for (const sx of [-1, 1]) wall(G, mat, side, H, 0.34, sx * (0.6 + side / 2), y, Dp / 2);
  wall(G, mat, 1.2, H - 2.05, 0.34, 0, 0.5 + 2.05 + (H - 2.05) / 2, Dp / 2);
  G.add((K) => { for (const q of [-1, 1]) K.board(0x8a7355, 2.1, 0.16, 0.06, mtx(q * 0.62, 1.5, Dp / 2 + 0.18, 0, 0, Math.PI / 2).multiply(mtx(0, 0, 0, Math.PI / 2)).premultiply(K.frame)); K.board(0x8a7355, 1.5, 0.18, 0.06, mtx(0, 2.6, Dp / 2 + 0.18, Math.PI / 2).premultiply(K.frame)); K.box('paint', 0x0d0b09, 1.1, 2.05, 0.02, 0, 1.52, Dp / 2 - 0.12); });
  wall(G, { k: 'wood', c: 0x9a6f48 }, 1.0, 2.0, 0.06, -0.12, 1.5, Dp / 2 + 0.24, -0.45);       // door standing ajar
  for (const x of windows) for (const yy of o.rows || [1.75]) G.add((K) => win(K, x, yy, Dp / 2 + 0.17, 0.85, 0.85, 0x8a7355));
  gableRoof(G, roof, mat, W2, Dp, H, lean);
  if (chimney) wall(G, M.stonewall, 0.85, H + 2.2, 0.85, W2 / 2 + 0.3, (H + 2.2) / 2, -0.6);
  return { W2, Dp, hut: true, glows };
}
export const styleOf = (sh) => sh.k || 'camp';
const seat = (G, M, x, z, r, l = 1.7) => { G.add(logM(M.bark, l, 0.16, x, 0.17, z, Math.PI / 2, r)); };
const boulder = (x, z, s, c = 0x9a958a) => (K) => { const g = new THREE.IcosahedronGeometry(0.5, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = 0.86 + 0.22 * Math.abs(Math.sin(P.getX(i) * 7 + x) * Math.cos(P.getZ(i) * 6 + z)); P.setXYZ(i, P.getX(i) * q, P.getY(i) * q, P.getZ(i) * q); } g.computeVertexNormals(); K.addM('stone', g, c, mtx(x, s * 0.22, z, 0, x * 3).multiply(new THREE.Matrix4().makeScale(s * 1.2, s * 0.8, s)).premultiply(K.frame)); };
// the brown steel locker that keeps bears honest
function bearBox(K, x, z, ry = 0) {
  const F = K.frame.clone(); K.frame.multiply(mtx(x, 0, z, 0, ry)); K.box('metal', 0x5a4634, 1.22, 0.72, 0.78, 0, 0.5, 0); for (const s of [-1, 1]) K.box('metal', 0x3f3226, 0.08, 0.16, 0.7, s * 0.5, 0.08, 0);
  for (const s of [-1, 1]) { K.box('metal', 0x64503c, 0.58, 0.66, 0.025, s * 0.3, 0.5, 0.4); K.box('metal', 0x2c2620, 0.1, 0.05, 0.03, s * 0.09, 0.56, 0.42); } K.box('paint', 0xd9c98a, 0.34, 0.2, 0.006, -0.3, 0.62, 0.416); K.frame.copy(F);
}
// a precast concrete vault toilet, the kind every trailhead in the West has: tan block walls, a brown roof and a steel door
function vault(K, x, z, ry = 0) {
  const F = K.frame.clone(); K.frame.multiply(mtx(x, 0, z, 0, ry)); K.box('stone', 0xb7a88c, 2.3, 2.3, 2.7, 0, 1.2, 0); K.box('conc', 0x9d968a, 3.0, 0.14, 3.8, 0, 0.03, 0.4);
  K.gable('roof', 0x6b4f3c, 3.0, 3.3, 0.72, 0, 2.35, 0, 0.3, 'plank', 0x8a6a4a); K.box('paint', 0x5d4a3a, 0.98, 2.05, 0.06, 0.2, 1.12, 1.37); K.box('metal', 0xb9bcc0, 0.05, 0.16, 0.05, 0.58, 1.05, 1.42); K.box('paint', 0x2d5a8a, 0.24, 0.24, 0.012, -0.72, 1.6, 1.36); K.cyl('paint', 0x2b2b2b, 0.09, 0.09, 1.6, -0.8, 2.9, -1.1, 10); K.frame.copy(F);
}
const grill = (K, x, z) => { for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; K.box('metal', 0x3a3531, 0.16, 0.3, 0.02, x + Math.cos(a) * 0.42, 0.14, z + Math.sin(a) * 0.42, -a + Math.PI / 2); } for (let i = -3; i <= 3; i++) K.box('metal', 0x4a4642, 0.014, 0.014, 0.62, x + i * 0.09 + 0.05, 0.31, z); };
const spigot = (K, x, z) => { K.box('conc', 0xa8a296, 0.55, 0.1, 0.55, x, 0.05, z); K.box('wood', 0x8a7355, 0.1, 1.05, 0.1, x, 0.52, z); K.cyl('metal', 0x7d8590, 0.018, 0.018, 0.8, x + 0.07, 0.45, z, 8); K.cyl('metal', 0xb08d3f, 0.022, 0.022, 0.14, x + 0.13, 0.84, z, 8, 0, Math.PI / 2); K.cyl('metal', 0x9a3b2f, 0.045, 0.045, 0.02, x + 0.1, 0.92, z, 10); };
const board = (G, M, x, z, ry) => { for (const q of [-0.7, 0.7]) G.add(logM(M.bark, 2.3, 0.07, x + Math.cos(ry) * q, 1.1, z - Math.sin(ry) * q)); G.add(box(M.plank, 1.5, 1.0, 0.07, x, 1.6, z, 0, ry)); G.add(box(M.shingle, 1.9, 0.06, 0.7, x, 2.3, z, 0.22, ry)); G.add((K) => { for (let i = 0; i < 4; i++) K.box('paint', [0xf0ece0, 0xe6dcb8, 0xdfe6ea, 0xf2efe6][i], 0.3, 0.4, 0.008, x + Math.cos(ry) * (-0.52 + i * 0.35) + Math.sin(ry) * 0.045, 1.6, z - Math.sin(ry) * (-0.52 + i * 0.35) + Math.cos(ry) * 0.045, ry); }); };
const STRUCTURES = {
  // level ground that a thousand tents have packed hard: somewhere to sit, and stones pulled into a ring
  camp(G, M, R, o) {
    if (o.wood) { seat(G, M, -1.7, 3.5, 0.95); if (R() < 0.75) seat(G, M, 2.1, 3.2, 2.25); } else for (const [x, z] of [[-1.35, 3.0], [1.7, 3.4], [0.4, 1.05]]) G.add(boulder(x, z, 0.45 + R() * 0.25));
    if (R() < 0.5) G.add(boulder(-3.4 + R(), -1.4, 0.7 + R() * 0.5)); return { W2: 2.6, Dp: 1.2, bare: true };
  },
  own() { return { W2: 2.6, Dp: 1.2, bare: true, plain: true }; },
  box(G, M, R, o) { const r = STRUCTURES.camp(G, M, R, o); G.add((K) => bearBox(K, 3.3, -0.4, -0.5)); return r; },
  // a campground: tables, steel fire rings, a tap, a toilet and a notice board
  cg(G, M, R) {
    G.add((K) => { K.prop('picnic', -2.5, 0, 1.5, 0.3, 0.86, 0, 0, 0, 0xcfc6bb); K.prop('picnic', 4.6, 0, -1.6, 1.2, 0.86, 0, 0, 0, 0xcfc6bb); grill(K, 3.4, -3.3); spigot(K, 3.4, 2.2); vault(K, 7.4, -5.2, -0.6); if (R() < 0.6) K.prop('trash', 5.4, 0, 2.6, 0.3, 0.9); });
    board(G, M, -5.2, 3.6, 0.5); seat(G, M, 1.9, 3.7, 2.4, 1.5); return { W2: 3, Dp: 1.4, bare: true, steel: true };
  },
  // a park site: a pole to hang food from, log benches round a cooking area away from the tents, and a pit toilet
  back(G, M, R) {
    for (const s of [-1, 1]) G.add(logM(M.bark, 4.6, 0.1, 4.4 + s * 1.6, 2.2, -2.8)); G.add(logM(M.bark, 3.6, 0.085, 4.4, 4.4, -2.8, Math.PI / 2)); G.add((K) => { for (const x of [3.7, 4.9]) foodBag(K, x > 4 ? 0x3f6f96 : 0xb8703a, x, 4.35, -2.8, 1.1); });
    for (const [x, z, r] of [[-1.7, 3.4, 0.95], [2.0, 3.3, 2.2], [0.3, 0.9, Math.PI / 2]]) seat(G, M, x, z, r, 2); return { W2: 2.6, Dp: 1.2, bare: true, pit: true };
  },
  ski(G, M, R) {
    const W2 = 5, Dp = 3.4, H = 2.7; footings(G, M, R, W2, Dp); wall(G, M.plank, W2, 0.12, Dp, 0, 0.48, 0); logWalls(G, M, W2, Dp, 9);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) G.add(logM(M.bark, H + 0.3, 0.17, sx * W2 / 2, 0.48 + H / 2, sz * Dp / 2)); shedRoof(G, M, M.metal, W2, Dp, H, 1.0); wall(G, M.plank, W2 - 0.3, 0.08, 1.9, 0, 0.82, -Dp / 2 + 1.05);
    G.add((K) => { K.cyl('metal', 0x2f2d2b, 0.34, 0.38, 0.8, 1.6, 0.95, -0.6, 14); K.cyl('metal', 0x35322f, 0.08, 0.08, 2.9, 1.6, 2.6, -0.6, 10); K.log(0x3a352f, 0.9, 0.05, mtx(-W2 / 2 - 1.5, 0.45, 2.2).premultiply(K.frame)); K.box('metal', 0x35605a, 0.16, 0.5, 0.16, -W2 / 2 - 1.5, 1.1, 2.2); K.box('metal', 0x35605a, 0.05, 0.05, 0.7, -W2 / 2 - 1.5, 1.35, 2.5, 0, -0.4); });      // a stove, and the hand pump outside
    return { W2, Dp, hut: false, glows: [] };
  },
  cabin(G, M, R) { const r = cabin(G, M, R, { W2: 6.2, Dp: 4.8, H: 2.7, mat: M.bark, roof: M.metal, windows: [-2, 2], chimney: false }); logWalls(G, M, 6.3, 4.9, 10); G.add((K) => { K.cyl('metal', 0x2b2b2b, 0.09, 0.09, 1.9, 1.9, 4.3, -1, 10); K.prop('axe', 3.5, 0.02, 2.3, 0, 1.1, 0, 0, 0.5); }); return r; },
  hut(G, M, R) { return cabin(G, M, R, { W2: 6.4, Dp: 5.2, H: 3.0, mat: M.stonewall, roof: M.metal, windows: [-2, 2], chimney: true }); },
  // an open tin-roofed shelter that somebody keeps stocked for hikers
  ranch(G, M, R) {
    const W2 = 7.2, Dp = 5, H = 2.8; G.add((K) => K.box('conc', 0xa9a08e, W2 + 0.8, 0.16, Dp + 0.8, 0, 0.06, 0)); for (const x of [-W2 / 2, 0, W2 / 2]) for (const z of [-Dp / 2, Dp / 2]) G.add(logM(M.bark, H, 0.12, x, H / 2, z)); gableRoof(G, M.metal, M.plank, W2, Dp, H - 0.45);
    wall(G, M.plank, W2, 2.3, 0.08, 0, 1.25, -Dp / 2); G.add((K) => { K.prop('picnic', -1.7, 0.14, -0.3, Math.PI / 2, 0.86, 0, 0, 0, 0xcfc6bb); K.box('paint', 0xf2f2ee, 0.78, 1.7, 0.72, 2.9, 1.0, -1.9); K.box('metal', 0x9a9a98, 0.03, 0.5, 0.04, 2.6, 1.3, -1.52); K.prop('barrel', 3.0, 0.14, 0.9, 1, 0.95, 0, 0, 0, 0x4d78a8); K.prop('barrel', 3.0, 0.14, 1.7, 0.4, 0.95, 0, 0, 0, 0x4d78a8); K.prop('chair', 0.9, 0.14, 0.6, 2.6, 1); K.prop('lantern', -1.4, 0.8, -0.3, 0.6); });
    return { W2, Dp, hut: false, bare: true };
  }
};
const TREELESS = new Set(['tundra', 'rock', 'lava', 'ice', 'playa', 'creosote', 'mojave', 'grass', 'sage', 'saltbush']);
export function woodHere(sh) { const s = sh.m * D.MI; return !(D.eleAt(s) > (TRAIL.treeline ? TRAIL.treeline(sh.m) : 3200) - 60); }
// may you light a campfire here today? Campgrounds yes; otherwise not above the trees, not in the desert and chaparral, and not in fire season
export function fireOk(sh, date) { if (sh.k === 'own') return false; if (['cg', 'cabin', 'hut', 'ski', 'ranch'].includes(sh.k)) return true; return woodHere(sh) && !(TRAIL.fires && !TRAIL.fires(sh.m, (date.getUTCMonth() + 1) * 100 + date.getUTCDate())); }

export function buildShelter(scene, W, sh, dir = 1, opt = {}) {   // dir: -1 when hiking southbound; opt: { date, fire, tent }
  const M = MAT, s = sh.m * D.MI, style = STRUCTURES[styleOf(sh)] ? styleOf(sh) : 'camp', wide = ['cg', 'cabin', 'hut', 'ranch'].includes(style), R = rng(Math.round(sh.m * 100) + 5);
  let sc = Math.min(Math.max(s, 6), D.TOTAL_M - 6);
  if (style !== 'own') for (let pass = 0; pass < 3; pass++) for (const [tm] of LOG.towns) { const ts = tm * D.MI; if (Math.abs(sc - ts) < 48) sc = Math.min(Math.max(ts + (sc >= ts ? 48 : -48), 6), D.TOTAL_M - 6); }      // clear of a road crossing
  if (style !== 'own') for (let pass = 0; pass < 2; pass++) for (const [cm, , o] of D.FEAT.creeks) { const ts = cm * D.MI, gap = 17 + o * 2.4; if (Math.abs(sc - ts) < gap) sc = Math.min(Math.max(ts + (sc >= ts ? gap : -gap), 6), D.TOTAL_M - 6); }      // and of a creek: you camp beside it, not in it
  const p = D.pathPos(sc, {}), a = D.pathPos(sc - 5, {}), b = D.pathPos(sc + 5, {});
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / L, fz = (b.z - a.z) / L;
  // on the side the survey says, or the more level one
  const rise = (side, q) => Math.abs(groundH(p.x - fz * side * q, p.z + fx * side * q) - p.y);
  const side = sh.side || (rise(1, 14) <= rise(-1, 14) ? 1 : -1), off = style === 'own' ? 6.5 : Math.max(wide ? 15 : 12, Math.min(26, sh.away || 13)), nx = -fz * side, nz = fx * side;
  const cx = p.x + nx * off, cz = p.z + nz * off, wade = waterAt(cx, cz), y = Math.max(groundH(cx, cz) * 0.8 + p.y * 0.2, wade.depth > 0 ? wade.y + 0.3 : -9);
  const padR = style === 'own' ? 2.6 : wide ? 10 : 7.5, myPad = { x: cx, z: cz, y, r: padR, keep: true, camp: true }; pads.push(myPad); W.refresh([myPad]);

  const G = new THREE.Group(); G.position.set(cx, y, cz); G.rotation.y = Math.atan2(-nx, -nz);             // local +z faces the trail
  const wood = woodHere(sh), K = new Kit(Math.round(sh.m * 10) + 9), parts = [], P = { add: (f) => parts.push(f) }, made = STRUCTURES[style](P, M, R, { wood }), { W2, Dp, hut } = made;
  const deep = (v) => (v.y < 0.4 ? 1 : 1 - 0.5 * smooth(Dp / 2 + 0.5, -Dp / 2 + 0.3, v.z) * (Math.abs(v.x) < W2 / 2 - 0.05 && v.z > -Dp / 2 && v.y < 4 ? 1 : 0));      // it is dark at the back of a lean-to
  K.shade = hut || made.bare ? null : deep; for (const f of parts) f(K); K.shade = null;
  if (hut) { K.prop('bench', W2 / 2 - 1.3, 0, Dp / 2 + 0.9, 0, 1.1); K.prop('barrel', -W2 / 2 + 0.6, 0, Dp / 2 + 0.75, 1, 0.9, 0, 0, 0, 0x7a8a94); }
  if (made.pit || sh.pr) { const f = K.frame.clone(); K.frame.multiply(mtx(W2 / 2 + 5.2, -0.05, -5.2, 0, -0.5)); privy(K); K.frame.copy(f); }
  K.build(mats(), G);
  // the ring: a real fire where fires are allowed, otherwise a lamp on a stone to sit around
  const allowed = opt.fire !== false && style !== 'own', F = makeFire(null, !made.steel && allowed), fire = F.group; fire.position.set(0.3, 0.02, Dp / 2 + 1.7 + (made.bare && style !== 'ranch' ? 0 : 0.9)); G.add(fire); if (made.steel) { const Q = new Kit(3); grill(Q, 0, 0); const g = new THREE.Group(); Q.build(mats(), g); fire.add(g); }
  if (!allowed) { fire.children.forEach((c) => { if (c.isMesh) c.visible = false; }); F.light.color.set(0xffe2b8); }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff0d0 })); lamp.position.y = 0.2; lamp.visible = false; fire.add(lamp);
  // your own bed for the night: put up when you stay, struck in the morning
  const mine = new THREE.Group(); { const Q = new Kit(Math.round(sh.m * 7) + 2); if (opt.tent === 'none') sleepingBag(Q, 0x3f6f96, 0, 0, 0); else tentAt(Q, opt.color || 0xc8742a, opt.tent === 'tarp' ? 1 : 0); if (opt.tent === 'none') backpack(Q, 0x35506a, 0.62, 0.1, -0.5, 0.4, -0.2); Q.build(mats(), mine); } mine.position.set(style === 'own' ? 0 : -3.1, 0, style === 'own' ? -0.4 : -1.5); mine.rotation.y = style === 'own' ? 0 : 0.75; mine.visible = !!opt.pitched; G.add(mine);
  scene.add(G); G.updateMatrixWorld(true);
  { const w = mine.getWorldPosition(new THREE.Vector3()); mine.position.y += groundH(w.x, w.z) - w.y; }

  // a weathered board on a post, facing the hiker
  const sp = D.pathPos(Math.min(D.TOTAL_M - 2, Math.max(2, sc - 6 * dir)), {}), post = new THREE.Group(); let face = null;
  if (style !== 'own') {
    const sx = sp.x + nx * 1.55, sz = sp.z + nz * 1.55; post.position.set(sx, groundH(sx, sz), sz); post.rotation.y = Math.atan2(-fx * dir, -fz * dir) - side * dir * 0.35;
    const Q = new Kit(4); Q.board(0x8a7a64, 1.5, 0.11, 0.11, mtx(0, 0.62, 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 2; i++) Q.board(0x7b664c, 1.12, 0.17, 0.045, mtx(0, 1.12 + i * 0.176, 0.075, Math.PI / 2)); for (const q of [-0.05, 0.05]) for (const y2 of [1.1, 1.3]) Q.cyl('metal', 0x6a6a68, 0.012, 0.012, 0.02, q, y2, 0.105, 6, Math.PI / 2); Q.build(mats(), post);
    face = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.34), atmo(new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, map: sign2(sh.n.toUpperCase(), `MILE ${sh.m.toFixed(1)}   ·   ELEV ${sh.e.toLocaleString()} FT`), roughness: 0.85 }), 'sign')); face.position.set(0, 1.208, 0.1015); post.add(face); scene.add(post);
  }
  const world = (x, yy, z) => G.localToWorld(new THREE.Vector3(x, yy, z)), hasPrivy = made.pit || sh.pr || style === 'cg', pv = style === 'cg' ? [7.4, -5.2, -0.6] : [W2 / 2 + 5.2, -5.2, -0.5];
  return {
    data: sh, style, s: sc, G, post, fire, flames: F.flames, light: F.light, hut, mine, fireOk: allowed, dims: { W2, Dp, off, r: padR, wide },
    privy: hasPrivy ? () => ({ door: world(pv[0] + Math.sin(pv[2]) * 1.9, 0, pv[1] + Math.cos(pv[2]) * 1.9), box: world(pv[0], 0, pv[1]) }) : null,
    views: {
      arrive: { at: world(0, 1.2, 0.6) },
      sleep: hut ? { eye: world(-1.7, 1.7, Dp / 2 + 5.4), at: world(0.3, 1.1, 0) } : style === 'ski' ? { eye: world(-0.9, 1.75, -0.55), at: world(0.6, 0.6, Dp / 2 + 3.2) } : style === 'own' ? { eye: world(3.4, 1.5, 2.9), at: world(-0.6, 0.75, -1) } : { eye: world(3.5, 1.55, 4.9), at: world(-1.7, 0.85, -0.9) },
      eat: { eye: world(2.4, 1.6, 4.6), at: world(-0.3, 0.6, 1.1) }
    },
    tick(t) { if (allowed) F.tick(t, this.lit); else { F.flames.visible = false; lamp.visible = !!this.lit; F.light.intensity = this.lit ? 2.6 : 0; } },
    dispose() {
      scene.remove(G, post);
      for (const r of [G, post]) r.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); face?.material.map.dispose();
      const i = pads.indexOf(myPad); if (i >= 0) W.refresh(pads.splice(i, 1));   // keep the terrain mesh in step with groundH
    }
  };
}
