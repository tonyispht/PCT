// The Bridge of the Gods at Cascade Locks, after photographs and its real measures: a silver riveted steel cantilever bridge, 1,856 feet long, main span 706 feet.
// The trusses rise over the deck and hang as deep under it at the two main piers. North of them, trusses under the deck; south, girders and the blue gate.
// src/bridges.js only gives this one its walkable level (type 12 with a road deck): everything you see is made here. z = metres north of the middle, r = metres to the right going north.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as D from '../data.js';
import { atmo, SEE } from '../sky.js';
import { Kit, mats, carMesh, CAR } from '../build.js';
import { plainRoot } from '../sitekit.js';
import { ambientAsphalt } from '../textures.js';
import { rng } from '../util.js';

const LEN = 576.2, S0 = -288, SA = -205, SB = -140, SC = 75.3, SD = 140.3, S1 = 288;      // south end, south portal, two main piers, north portal, north end
const T = 4.85, RAIL = 4.05, V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), lerp = (a, b, t) => a + (b - a) * t;
const curve = (P) => (z) => { let i = 1; while (i < P.length - 1 && P[i][0] < z) i++; const [a, u] = P[i - 1], [b, v] = P[i]; return lerp(u, v, Math.min(1, Math.max(0, (z - a) / (b - a)))); };
const over = curve([[SA, 8.4], [SA + 8.2, 8.4], [SB - 4, 17], [SB + 4, 17], [SB + 60, 9.4], [SC - 60, 9.4], [SC - 4, 17], [SC + 4, 17], [SD - 8.2, 8.4], [SD, 8.4]]);      // steel above the deck
const under = curve([[SA, 1.9], [SB, 14.6], [SB + 62, 2.1], [SC - 62, 2.1], [SC, 14.6], [SD, 1.9]]);                                                                        // and below it

/* ---------- pictures, painted once ---------- */
let P = null; function pictures() {
  if (P) return P; const cv = (w, h, fn, srgb = true, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h, rng(w + h * 3)); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const rivet = (g, x, y, r) => { g.fillStyle = 'rgba(40,42,44,.5)'; g.beginPath(); g.arc(x + r * 0.35, y + r * 0.45, r * 1.15, 0, 7); g.fill(); g.fillStyle = '#f4f5f2'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  P = {
    // left half: a plate with a row of rivets down each edge; right half: a gusset full of rivets
    steel: cv(512, 512, (g, w, h, R) => {
      g.fillStyle = '#e6e8e8'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = R() < 0.55 ? '90,88,84' : '255,255,255'; g.fillStyle = `rgba(${v},${R() * 0.09})`; const s = 2 + R() * 16; g.fillRect(R() * w, R() * h, s * 0.5, s * (1 + R() * 2)); }
      for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, l = 20 + R() * 90, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(122,74,40,${0.12 + R() * 0.22})`); q.addColorStop(1, 'rgba(122,74,40,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + R() * 5, l); }
      for (let y = 16; y < h; y += 32) { rivet(g, 28, y, 6); rivet(g, 228, y, 6); } for (let y = 16; y < h; y += 42.6) for (let x = 280; x < 510; x += 40) rivet(g, x, y, 6.5); }),
    // lacing bars: left half crossed, right half battens like a ladder (grey = how solid)
    lace: cv(256, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 19; g.beginPath(); for (const o of [-h, 0, h]) { g.moveTo(-6, o - 4); g.lineTo(134, o + h + 4); g.moveTo(134, o - 4); g.lineTo(-6, o + h + 4); } g.save(); g.rect(0, 0, 0, 0); g.restore(); g.stroke(); g.clearRect(128, 0, 128, h); g.fillStyle = '#000'; g.fillRect(128, 0, 128, h); g.fillStyle = '#fff'; g.fillRect(128, 40, 128, 48); }, false),
    // the open deck: straight bars with a zigzag riveted between them (after the photo)
    grate: cv(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; const n = 8, q = w / n; for (let i = 0; i <= n; i++) { g.lineWidth = 11; g.beginPath(); g.moveTo(0, i * q); g.lineTo(w, i * q); g.stroke(); g.lineWidth = 8; g.beginPath(); for (let k = -1; k <= n * 2 + 1; k++) g.lineTo(k * q / 2, (i + (k & 1)) * q); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h); }, false),
    rust: cv(512, 512, (g, w, h, R) => { g.fillStyle = '#6b5c50'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const k = R(); g.fillStyle = k < 0.4 ? `rgba(52,42,36,${R() * 0.3})` : k < 0.78 ? `rgba(140,98,68,${R() * 0.26})` : `rgba(190,186,176,${R() * 0.35})`; const s = 2 + R() * 9; g.fillRect(R() * w, R() * h, s * (1 + R() * 2), s * 0.6); } }),
    road: cv(1024, 1024, (g, w, h, R) => {
      const a = ambientAsphalt(); g.fillStyle = '#6c6a66'; g.fillRect(0, 0, w, h); if (a) { g.globalAlpha = 0.55; g.drawImage(a, 0, 0, w / 2, h / 2); g.drawImage(a, w / 2, 0, w / 2, h / 2); g.drawImage(a, 0, h / 2, w / 2, h / 2); g.drawImage(a, w / 2, h / 2, w / 2, h / 2); g.globalAlpha = 1; }
      for (let i = 0; i < 9000; i++) { const v = R() < 0.5 ? '30,29,28' : '205,200,190'; g.fillStyle = `rgba(${v},${R() * 0.16})`; const s = 1 + R() * 3; g.fillRect(R() * w, R() * h, s, s); }
      for (const x of [0.17, 0.36, 0.64, 0.83]) { const q = g.createLinearGradient((x - 0.07) * w, 0, (x + 0.07) * w, 0); q.addColorStop(0, 'rgba(40,38,36,0)'); q.addColorStop(0.5, 'rgba(40,38,36,.2)'); q.addColorStop(1, 'rgba(40,38,36,0)'); g.fillStyle = q; g.fillRect((x - 0.07) * w, 0, 0.14 * w, h); }
      g.fillStyle = '#d3992b'; g.fillRect(w / 2 - 21, 0, 14, h); g.fillRect(w / 2 + 7, 0, 14, h); g.fillStyle = 'rgba(108,106,102,.45)'; for (let i = 0; i < 260; i++) g.fillRect(w / 2 - 22 + R() * 44, R() * h, 1 + R() * 5, 1 + R() * 6); }),
    signs: cv(2048, 1024, (g, w, h, R) => {
      const mid = () => { g.textAlign = 'center'; g.textBaseline = 'alphabetic'; }; mid();
      // the gate: 2048 x 290
      const q = g.createLinearGradient(0, 0, 0, 290); q.addColorStop(0, '#1b86cf'); q.addColorStop(1, '#2492dc'); g.fillStyle = q; g.fillRect(0, 0, 2048, 290); g.fillStyle = '#fbfbf7'; g.textAlign = 'left';
      const big = 'bold 188px Georgia, "Times New Roman", serif', small = 'bold 148px Georgia, "Times New Roman", serif', words = ['BRIDGE', 'OF', 'THE', 'GODS'], run = (dry) => { let x = dry ? 0 : (2048 - run(true)) / 2; const x0 = x; words.forEach((t, i) => { if (i) x += 52; [...t].forEach((ch, k) => { g.font = k || i % 3 ? small : big; if (!dry) g.fillText(ch, x, 178); x += g.measureText(ch).width + 7; }); }); return dry ? x : x - x0; }; run(false);
      mid(); g.font = 'bold 60px Arial, sans-serif'; g.fillText('PORT OF CASCADE LOCKS', 1024, 256);
      // the trail's own sign, routed into a weathered board: 512 x 560 at (0, 300)
      g.fillStyle = '#8d8272'; g.fillRect(0, 300, 512, 560); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${R() < 0.6 ? '58,48,38' : '196,184,164'},${0.08 + R() * 0.22})`; g.fillRect(0, 300 + R() * 560, 512, 1 + R() * 3); }
      g.fillStyle = '#f1efe6'; g.beginPath(); g.arc(256, 580, 150, 0, 7); g.fill(); g.fillStyle = '#2f7f86'; g.beginPath(); g.arc(256, 580, 138, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = '#e8ecea'; g.beginPath(); g.moveTo(90, 660); g.lineTo(190, 540); g.lineTo(240, 600); g.lineTo(330, 500); g.lineTo(430, 660); g.fill(); g.restore();
      g.fillStyle = '#173a2b'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(256, 470 + k * 44); g.lineTo(256 - 32 - k * 15, 550 + k * 44); g.lineTo(256 + 32 + k * 15, 550 + k * 44); g.fill(); } g.fillRect(247, 675, 18, 34);
      g.fillStyle = '#f1efe6'; g.font = 'bold 45px Georgia, serif'; g.fillText('PACIFIC CREST TRAIL', 256, 392, 480); g.font = 'bold 36px Georgia, serif'; g.fillText('NATIONAL SCENIC TRAIL', 256, 800, 470);
      // toll boards: white 640 x 170 at (530, 300), orange 640 x 350 at (530, 480), blue 420 x 300 at (1190, 300), interstate 300 x 340 at (1630, 300), clearance bar 800 x 60 at (1190, 700)
      const plate = (x, y, a, b, bg, fg, lines, r = 22) => { g.fillStyle = bg; g.fillRect(x, y, a, b); g.strokeStyle = fg; g.lineWidth = 7; g.beginPath(); g.roundRect(x + 12, y + 12, a - 24, b - 24, r); g.stroke(); g.fillStyle = fg; for (const [t, ty, s, f = 'Arial, sans-serif'] of lines) { g.font = `bold ${s}px ${f}`; g.fillText(t, x + a / 2, y + ty, a - 60); } };
      plate(530, 300, 640, 170, '#f3f3ee', '#1b1b1b', [['Autos & Pick-ups $3.00', 74, 50], ['Cash or Credit / Debit Card', 134, 44]]); plate(530, 480, 640, 350, '#f39a16', '#17130c', [['STOP  AHEAD', 150, 88], ['PAY  TOLL', 275, 88]], 40); plate(1190, 300, 420, 300, '#1f3f9a', '#f4f4f0', [['OVERHEAD', 95, 62], ['CLEARANCE', 170, 62], ['14\u2032 6\u2033', 252, 66]]);
      plate(1630, 300, 300, 340, '#e9e9e2', '#20304a', [['INTERSTATE', 70, 34], ['84', 190, 130], ['EAST \u00b7 WEST', 285, 40]]); g.fillStyle = '#e8c21a'; g.fillRect(1190, 700, 800, 64); g.fillStyle = '#1a1a1a'; g.font = 'bold 44px Arial, sans-serif'; g.fillText('CLEARANCE 14\u2032 6\u2033', 1590, 748);
    }, true, false)
  };
  return P;
}
let MAT = null; function materials() {
  if (MAT) return MAT; const p = pictures(), std = (o, k, fx) => atmo(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), k, fx);
  // seen flat, the bars of the grate hide the river; seen from above they do not
  const deep = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n { float ca = abs(normalize(cameraPosition - vW).y); diffuseColor.a = mix(diffuseColor.a, 1.0, 1.0 - smoothstep(0.05, 0.62, ca)); diffuseColor.rgb *= mix(0.62, 1.0, texture2D(alphaMap, vAlphaMapUv).g); }'); };
  return (MAT = {
    steel: std({ map: p.steel, roughness: 0.55, metalness: 0.12 }, 'lm'), lace: std({ alphaMap: p.lace, transparent: true, depthWrite: false, roughness: 0.6, metalness: 0.1 }, 'lm'), grate: std({ map: p.rust, alphaMap: p.grate, transparent: true, roughness: 0.75, metalness: 0.1 }, 'godsgrate', deep),
    road: std({ map: p.road, roughness: 0.94 }, 'lm'), land: std({ map: p.road, roughness: 0.94, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }, 'lm'), signs: std({ map: p.signs, roughness: 0.5 }, 'lm')
  });
}

export function gods(c) {
  const root = plainRoot(c), M = materials(), R = c.R, bag = { steel: [], lace: [], grate: [], road: [], land: [], signs: [] }, K = new Kit(7), col = new THREE.Color();
  // the same line bridges.js lays the deck on
  const s0 = c.s - LEN / 2, n = Math.ceil(LEN / 1.2), L = []; for (let i = 0; i <= n; i++) L.push(D.pathPos(s0 + LEN * i / n, {})); const y0 = L[0].y, y1 = L[n].y; L.forEach((p, i) => { p.y = Math.max(p.y, y0 + (y1 - y0) * i / n - 0.4) + 0.145; });
  const dirs = L.map((p, i) => { const a = L[Math.max(0, i - 5)], b = L[Math.min(n, i + 5)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; });
  const fr = (z) => { const u = Math.min(n - 1e-6, Math.max(0, (z / LEN + 0.5) * n)), i = Math.floor(u), t = u - i, a = L[i], b = L[i + 1], [ax, az] = dirs[i], [bx, bz] = dirs[i + 1]; return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), tx: lerp(ax, bx, t), tz: lerp(az, bz, t) }; };
  const at = (z, r, h) => { const f = fr(z); return V(f.x - f.tz * r, f.y + h, f.z + f.tx * r); }, right = (z) => { const f = fr(z); return V(-f.tz, 0, f.tx); };
  const O = V(L[n >> 1].x, L[n >> 1].y, L[n >> 1].z);

  /* ---------- pieces of steel ---------- */
  const push = (k, pos, uv, idx, color, alpha) => { const g = new THREE.BufferGeometry(), m = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); col.set(color); const four = k === 'land', a = new Float32Array(m * (four ? 4 : 3)); for (let i = 0; i < m; i++) { a.set([col.r, col.g, col.b], i * (four ? 4 : 3)); if (four) a[i * 4 + 3] = alpha ? alpha[i] : 1; } g.setAttribute('color', new THREE.BufferAttribute(a, four ? 4 : 3)); g.computeVertexNormals(); bag[k].push(g); };
  const PAINT = 0xe4e8e8, shadeOf = (h) => { const v = 0.93 + R() * 0.12; return col.set(h).multiplyScalar(v).getHex(); };
  // four sides (and lids, if asked) of a bar from a to b; ax = the way its width w runs, t = the other way. half 1 = gusset rivets
  const bar = (a, b, ax, w, t, { color = PAINT, lids = false, half = 0, flat = false } = {}) => {
    const d = b.clone().sub(a), l = d.length(); d.divideScalar(l); const X = ax.clone().addScaledVector(d, -ax.dot(d)).normalize(), Z = X.clone().cross(d), pos = [], uv = [], idx = [], v0 = R(), tile = 1.1, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const pt = (e, [i, j]) => (e ? b : a).clone().addScaledVector(X, i * w / 2).addScaledVector(Z, j * t / 2).sub(O);
    const quad = (q, u) => { const k = pos.length / 3; q.forEach((p) => pos.push(p.x, p.y, p.z)); uv.push(...u); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (let i = 0; i < 4; i++) { const A = C[i], B = C[(i + 1) % 4], wide = i % 2 ? t : w, m = flat ? [0.12, 0.3] : wide < 0.16 ? [0.2, 0.3] : half ? [0.52, 0.98] : [0.004, 0.496]; quad([pt(0, A), pt(0, B), pt(1, B), pt(1, A)], [m[0], v0, m[1], v0, m[1], v0 + l / tile, m[0], v0 + l / tile]); }
    if (lids) for (const e of [0, 1]) quad((e ? C : [...C].reverse()).map((q) => pt(e, q)), [0.2, 0, 0.3, 0, 0.3, 0.1, 0.2, 0.1]);
    push('steel', pos, uv, idx, shadeOf(color));
  };
  // a built-up member: two plates held apart by lacing, tie plates at the ends. ax = from plate to plate
  const laced = (a, b, ax, w, t, rung = 0) => {
    const d = b.clone().sub(a), l = d.length(); d.divideScalar(l); const X = ax.clone().addScaledVector(d, -ax.dot(d)).normalize(), Z = X.clone().cross(d);
    for (const s of [-1, 1]) { const o = X.clone().multiplyScalar(s * (w / 2 - 0.03)); bar(a.clone().add(o), b.clone().add(o), Z, t, 0.06); for (const f of [-1, 1]) { const q = X.clone().multiplyScalar(s * (w / 2 - 0.075)).addScaledVector(Z, f * (t / 2 - 0.012)); bar(a.clone().add(q), b.clone().add(q), X, 0.13, 0.024, { flat: true }); } }
    const e = Math.min(0.55, l * 0.12), v = Math.max(1, Math.round((l - 2 * e) / (w * (rung ? 1.1 : 0.82)))), u0 = rung ? 0.52 : 0.02, u1 = rung ? 0.98 : 0.48;
    for (const f of [-1, 1]) { const pos = [], z = Z.clone().multiplyScalar(f * (t / 2 - 0.02)), A = a.clone().addScaledVector(d, e).add(z), B = b.clone().addScaledVector(d, -e).add(z); for (const [p, s] of [[A, -1], [A, 1], [B, 1], [B, -1]]) { const q = p.clone().addScaledVector(X, s * (w / 2 - 0.05)).sub(O); pos.push(q.x, q.y, q.z); } push('lace', pos, [u0, 0, u1, 0, u1, v, u0, v], f > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], 0xd6dada);
      for (const [p, q] of [[a.clone().add(z), A], [B, b.clone().add(z)]]) bar(p, q, X, w - 0.08, 0.02, { half: 1 }); }
  };
  const gusset = (z, r, h, w, t) => { const f = right(z), p = at(z, r, h); for (const s of [-1, 1]) { const o = f.clone().multiplyScalar(s * 0.27); bar(p.clone().add(o).add(V(0, -t / 2, 0)), p.clone().add(o).add(V(0, t / 2, 0)), V(f.z, 0, -f.x), w, 0.03, { half: 1, lids: true }); } };

  /* ---------- the cantilever trusses ---------- */
  const N = []; for (let i = 0; i <= 8; i++) N.push(lerp(SA, SB, i / 8)); for (let i = 1; i <= 26; i++) N.push(lerp(SB, SC, i / 26)); for (let i = 1; i <= 8; i++) N.push(lerp(SC, SD, i / 8)); const e = N.length - 1;
  for (const s of [-1, 1]) for (let i = 0; i <= e; i++) {
    const z = N[i], X = right(z), F = V(X.z, 0, -X.x), r = s * T, end = i === 0 || i === e, h = end ? 0 : over(z), k = under(z), top = at(z, r, h), mid = at(z, r, -0.35), low = at(z, r, -k), main = i === 8 || i === e - 8;
    if (!end) { laced(at(z, r, 0.1), top, F, main ? 0.62 : 0.44, main ? 0.62 : 0.4); gusset(z, r, h - 0.1, 1.25, 0.95); gusset(z, r, -0.3, 1.1, 0.8); }
    if (k > 2.6) { laced(low, mid, F, main ? 0.7 : 0.42, main ? 0.62 : 0.4); gusset(z, r, -k + 0.1, 1.3, 0.9); }
    if (i === e) continue; const z1 = N[i + 1], last = i + 1 === e, h1 = last ? 0 : over(z1), top1 = at(z1, r, h1), mid1 = at(z1, r, -0.35), low1 = at(z1, r, -under(z1));
    bar(mid, mid1, UP, 0.42, 0.3); bar(low, low1, UP, 0.46, 0.44);
    if (end || last) { laced(end ? at(z, r, -0.3) : top, end ? top1 : at(z1, r, -0.3), X, 0.52, 0.46, 1); continue; }       // the sloping end posts of the portals
    bar(top, top1, UP, 0.42, 0.5);
    const toPier = z < SB ? 1 : z < (SB + SC) / 2 ? 0 : z < SC ? 1 : 0;                                              // diagonals fall away from the piers
    if (toPier) laced(mid, top1, X, 0.44, 0.34); else laced(top, mid1, X, 0.44, 0.34); if (Math.min(k, under(z1)) > 3) { if (toPier) laced(mid, low1, X, 0.42, 0.32); else laced(low, mid1, X, 0.42, 0.32); }
    if (h > 12.5) { bar(at(z, r, h * 0.52), at(z1, r, h1 * 0.52), UP, 0.24, 0.2); }
  }
  for (let i = 0; i <= e; i++) {                                                                                      // across the road, and over it
    const z = N[i], end = i === 0 || i === e, h = end ? 0 : over(z), k = under(z), F = right(z), A = V(F.z, 0, -F.x); bar(at(z, -T, -0.72), at(z, T, -0.72), UP, 0.85, 0.3);                       // floor beam
    if (k > 3) { laced(at(z, -T, -k), at(z, T, -k), UP, 0.4, 0.3); bar(at(z, -T, -k), at(z, T, -1), A, 0.2, 0.16); bar(at(z, T, -k), at(z, -T, -1), A, 0.2, 0.16); }
    if (!end) { const lo = Math.max(5.7, h - 3.6); laced(at(z, -T, h), at(z, T, h), UP, 0.46, 0.36); laced(at(z, -T, lo), at(z, T, lo), UP, 0.42, 0.32); bar(at(z, -T, lo), at(z, 0, h), A, 0.22, 0.16); bar(at(z, T, lo), at(z, 0, h), A, 0.22, 0.16);
      if (h > 12) { const q = (lo + 5.7) / 2 - 0.4; laced(at(z, -T, q - 1), at(z, T, q - 1), UP, 0.4, 0.3); bar(at(z, -T, q - 1), at(z, T, lo), A, 0.2, 0.16); bar(at(z, T, q - 1), at(z, -T, lo), A, 0.2, 0.16); } }
    if (i < e) { const z1 = N[i + 1], h1 = i + 1 === e ? 0 : over(z1), k1 = under(z1);
      if (!end && i + 1 < e) { bar(at(z, -T, h), at(z1, T, h1), F, 0.26, 0.2); bar(at(z, T, h + 0.02), at(z1, -T, h1 + 0.02), F, 0.26, 0.2); bar(at((z + z1) / 2, -0.4, (h + h1) / 2 + 0.13), at((z + z1) / 2, 0.4, (h + h1) / 2 + 0.13), A, 0.9, 0.03, { half: 1 }); }
      if (k > 3 && k1 > 3) { bar(at(z, -T, -k), at(z1, T, -k1), F, 0.2, 0.18); bar(at(z, T, -k), at(z1, -T, -k1), F, 0.2, 0.18); }
      for (const r of [-3.4, -2, -0.7, 0.7, 2, 3.4]) bar(at(z, r, -0.3), at(z1, r, -0.3), UP, 0.36, 0.13, { flat: true, color: 0x8f908b }); }
  }
  // the crossed frame that closes each portal, over the first full post
  for (const [i, j] of [[1, 0], [e - 1, e]]) { const z = N[i], z1 = N[j], h = over(z), p = (t, r) => at(lerp(z1, z, t), r, h * t), F = right(z); laced(p(0.98, -T), p(0.98, T), UP, 0.6, 0.4); laced(p(0.7, -T), p(0.7, T), UP, 0.5, 0.36); laced(p(0.7, -T), p(0.98, T), F, 0.34, 0.26); laced(p(0.7, T), p(0.98, -T), F, 0.34, 0.26); }

  /* ---------- the approaches: girders to the south, trusses under the road to the north ---------- */
  const G = 3, dn = (z) => at(z, 0, 0).y; for (let z = S0; z < SA - 0.1; z += 8.3) for (const r of [-G, 0, G]) { bar(at(z, r, -1.15), at(z + 8.3, r, -1.15), UP, 1.7, 0.14, { color: 0xb4b9b6 }); bar(at(z, r, -2), at(z + 8.3, r, -2), right(z), 0.5, 0.06, { color: 0xb4b9b6, flat: true }); if (r) for (const s of [-1, 1]) bar(at(z + 4, r + s * 0.12, -1.98), at(z + 4, r + s * 0.12, -0.35), right(z), 0.18, 0.05, { flat: true }); }
  const m = 20, dz = (S1 - SD) / m; for (let i = 0; i <= m; i++) { const z = SD + i * dz, z1 = z + dz, X = right(z), F = V(X.z, 0, -X.x), q = 6.9; bar(at(z, -G, -0.75), at(z, G, -0.75), UP, 0.6, 0.26); bar(at(z, -G, -q), at(z, G, -1), F, 0.16, 0.14); bar(at(z, G, -q), at(z, -G, -1), F, 0.16, 0.14); bar(at(z, -G, -q), at(z, G, -q), UP, 0.26, 0.24);
    for (const s of [-1, 1]) { const r = s * G; laced(at(z, r, -q), at(z, r, -1), F, 0.36, 0.3); gusset(z, r, -q + 0.1, 0.95, 0.7); gusset(z, r, -1, 0.95, 0.7); if (i < m) { bar(at(z, r, -1), at(z1, r, -1), UP, 0.42, 0.34); bar(at(z, r, -q), at(z1, r, -q), UP, 0.4, 0.34); if (i % 2) laced(at(z, r, -q), at(z1, r, -1), X, 0.36, 0.28); else laced(at(z, r, -1), at(z1, r, -q), X, 0.36, 0.28); bar(at(z, r, -q), at(z1, -r, -q), X, 0.14, 0.12, { flat: true }); } } }

  /* ---------- the deck ---------- */
  const strip = (k, a, b, step, half, y, uv, color = () => 0xffffff) => { const nz = Math.ceil((b - a) / step), nx = 8, pos = [], u = [], idx = [], cs = []; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const z = lerp(a, b, i / nz), r = lerp(-half, half, j / nx), p = at(z, r, y).sub(O); pos.push(p.x, p.y, p.z); u.push(...uv(r, z)); col.set(color(r, z)); cs.push(col.r, col.g, col.b); if (i && j) { const q = i * (nx + 1) + j; idx.push(q - nx - 2, q - nx - 1, q, q - nx - 2, q, q - 1); } } push(k, pos, u, idx, 0xffffff); bag[k][bag[k].length - 1].attributes.color.array.set(cs); };
  const blot = new Map(), rust = (r, z) => { const key = Math.round(z / 2) * 40 + Math.round(r); if (!blot.has(key)) blot.set(key, 0.72 + R() * 0.5); const v = blot.get(key) * (Math.abs(r) > 3 ? 0.86 : Math.abs(r) < 0.6 ? 0.8 : 1.08); return new THREE.Color(v, v * 0.97, v * 0.93); };
  strip('grate', SA, SD, 2, RAIL - 0.12, 0, (r, z) => [r / 1.2, z / 1.2], rust); for (let i = 0; i <= e; i++) bar(at(N[i], -RAIL + 0.1, -0.02), at(N[i], RAIL - 0.1, -0.02), V(right(N[i]).z, 0, -right(N[i]).x), 0.34, 0.05, { color: 0x6f6259, flat: true });
  const road = (r, z) => [r / (2 * RAIL) + 0.5, z / (2 * RAIL)]; for (const [a, b] of [[S0, SA], [SD, S1]]) { strip('road', a, b, 3, RAIL + 0.15, 0, road); for (const s of [-1, 1]) for (let z = a; z < b - 0.1; z += 6) { const q = Math.min(b, z + 6); bar(at(z, s * (RAIL + 0.17), -0.16), at(q, s * (RAIL + 0.17), -0.16), UP, 0.36, 0.12, { color: 0xa9a296, flat: true }); } strip('road', a, b, 6, RAIL + 0.15, -0.32, () => [0.1, 0.1]); }
  for (const z of [S0 + 0.3, SA, SD, S1 - 0.3]) bar(at(z, -RAIL, 0.012), at(z, RAIL, 0.012), V(right(z).z, 0, -right(z).x), 0.3, 0.02, { color: 0x3e3c3a, flat: true, lids: true });
  // rails: a folded steel guard rail in front, a pipe along the top, a yellow rubbing strip at the foot
  const FOLD = [[0.03, 0.46], [-0.05, 0.53], [-0.05, 0.58], [0.02, 0.63], [-0.05, 0.68], [-0.05, 0.73], [0.03, 0.8]];
  const guard = (pts, color) => { const pos = [], uv = [], idx = [], w = FOLD.length; pts.forEach(([p, out], i) => { FOLD.forEach(([o, h], j) => { const q = p.clone().addScaledVector(out, o).add(V(0, h, 0)).sub(O); pos.push(q.x, q.y, q.z); uv.push(0.16 + j * 0.02, i * 0.8); if (i && j) { const k = i * w + j; idx.push(k - w - 1, k - w, k, k - w - 1, k, k - 1); } }); }); push('steel', pos, uv, idx, color); };
  for (const s of [-1, 1]) { const pts = []; for (let z = S0; z <= S1 + 0.01; z += 2.25) { const r = s * RAIL, X = right(z).multiplyScalar(s), q = Math.min(S1, z + 2.25); pts.push([at(z, r - s * 0.08, 0), X]); bar(at(z, r + s * 0.08, -0.3), at(z, r + s * 0.08, 1.08), X, 0.13, 0.1, { flat: true, lids: true, color: 0xaeb2ae }); if (q > z + 0.1) { bar(at(z, r + s * 0.06, 1.08), at(q, r + s * 0.06, 1.08), UP, 0.085, 0.085, { flat: true, color: 0xb9bcb8 }); bar(at(z, r - s * 0.02, 0.16), at(q, r - s * 0.02, 0.16), UP, 0.17, 0.1, { flat: true, color: 0xb9a24e }); } } guard(pts, 0xa9adab); }

  /* ---------- concrete ---------- */
  const deep = (z, r = 0) => { const p = at(z, r, 0), g = D.demFine(D.latOf(p.z), D.lonOf(p.x)); return g === g ? g : p.y - 34; };
  const pier = (z, y, w, t, grow, cap = 0.9) => { const f = fr(z), yaw = Math.atan2(f.tx, f.tz), g = Math.min(deep(z, -4), deep(z), deep(z, 4)) - 5, H = y - g; if (H < 1) return; const stone = 0xb3aa9f;
    const wall = (W, D2, h, y2, gr, dx = 0) => { const b = new THREE.BoxGeometry(W, h, D2, 1, Math.max(1, Math.round(h / 3)), 1), q = b.attributes.position, u = b.attributes.uv, nn = b.attributes.normal; for (let i = 0; i < q.count; i++) { const v = 0.5 - q.getY(i) / h; q.setX(i, q.getX(i) * (1 + gr * v) + dx); q.setZ(i, q.getZ(i) * (1 + gr * 1.6 * v)); u.setXY(i, (Math.abs(nn.getX(i)) > 0.5 ? q.getZ(i) : q.getX(i)) / 2.6, q.getY(i) / 2.6); } K.add('conc', b, stone, f.x, y2 - h / 2, f.z, yaw); };
    for (const s of [-1, 1]) wall(w * 0.34, t, H, y - 0.3, grow, s * w * 0.33); wall(w * 0.6, t * 0.72, H, y - 0.3, grow * 0.5); wall(w + 0.5, t + 0.5, cap, y, 0); wall(w * (1 + grow) + 1, t * (1 + grow * 1.6) + 1, Math.max(3.2, 24.8 + 2 - g), 24.8 + 2, 0.04); };
  const dk = (z) => fr(z).y; pier(SB, dk(SB) - under(SB) - 0.35, 12.6, 5, 0.1); pier(SC, dk(SC) - under(SC) - 0.35, 12.6, 5, 0.1); pier(SD, dk(SD) - 2.2, 11.6, 4.4, 0.16); pier(SA, dk(SA) - 2.2, 11.6, 3, 0.08); for (const z of [SD + dz * 7, SD + dz * 14]) pier(z, dk(z) - 7.15, 8.6, 2.6, 0.14); for (const z of [S0 + 27.7, S0 + 55.4]) pier(z, dk(z) - 2.05, 8.2, 1.5, 0.05); for (const z of [S0 + 0.8, S1 - 0.8]) pier(z, dk(z) - 2.05, 9, 1.6, 0.02);
  for (const [z, k] of [[SB, 1], [SC, 1]]) for (const s of [-1, 1]) bar(at(z, s * T, -under(z) - 0.4), at(z, s * T, -under(z) + 0.2), right(z), 1.3, 1.3, { half: 1, lids: true });

  /* ---------- lamps ---------- */
  const lampM = atmo(new THREE.MeshStandardMaterial({ color: 0xe8e6da, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.4 }), 'lmp'), lampG = new THREE.SphereGeometry(0.24, 10, 6); lampG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(lampG.attributes.position.count * 3).fill(1), 3)); c.glows.push(lampM);
  for (const z of [S0 + 5, S0 + 27, S0 + 49, S0 + 71, SD + 14, SD + 44, SD + 74, SD + 104, SD + 134]) { const r = -RAIL - 0.35, X = right(z), F = V(X.z, 0, -X.x), g = { flat: true, color: 0xc2c5c1 }; bar(at(z, r, -0.4), at(z, r, 4), X, 0.19, 0.19, g); bar(at(z, r, 4), at(z, r, 8), X, 0.14, 0.14, g); let q = at(z, r, 8); for (const [o, h] of [[0.35, 8.55], [0.95, 8.9], [1.7, 9.08], [2.3, 9.12]]) { const p = at(z, r + o, h); bar(q, p, F, 0.085, 0.085, g); q = p; } bar(q.clone().addScaledVector(X, -0.1), q.clone().addScaledVector(X, 0.62), F, 0.3, 0.17, { ...g, lids: true }); const b = new THREE.Mesh(lampG, lampM); b.position.copy(q).addScaledVector(X, 0.32).add(V(0, -0.1, 0)); b.scale.y = 0.6; root.add(b); }

  /* ---------- the gate, and the signs on the way to it ---------- */
  const plane = (z, r, h, w, t, [x, y, a, b], lift = 0.05, base = null) => { const X = right(z), p = base ? base.clone() : at(z, r, h), F = V(-X.z, 0, X.x).negate(), back = F.clone().multiplyScalar(-lift); p.add(back); const pos = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = p.clone().addScaledVector(X, i * w / 2).add(V(0, j * t / 2, 0)).sub(O); pos.push(q.x, q.y, q.z); } const u0 = x / 2048, u1 = (x + a) / 2048, v0 = 1 - (y + b) / 1024, v1 = 1 - y / 1024; push('signs', pos, [u0, v0, u1, v0, u1, v1, u0, v1], [0, 1, 2, 0, 2, 3], 0xffffff); };
  { const z = S0 + 2.5, X = right(z), F = V(X.z, 0, -X.x), W = 5.05, g = { flat: true, color: 0xb9bcba, lids: true }; for (const s of [-1, 1]) { bar(at(z, s * W, -0.4), at(z, s * W, 5.2), X, 0.24, 0.24, { ...g, color: 0xaaa79f }); bar(at(z, s * W, 5.2), at(z, s * W, 7.75), X, 0.24, 0.24, { ...g, color: 0x4a4b4c }); }
    bar(at(z, -W, 6.95), at(z, W, 6.95), UP, 1.5, 0.16, { flat: true, color: 0x2b3236, lids: true }); plane(z, 0, 6.95, 2 * W - 0.36, 1.37, [0, 0, 2048, 290], 0.1);
    for (const r of [1.1, 3.5]) bar(at(z, r, 6.2), at(z, r, 5.5), X, 0.025, 0.025, { flat: true, color: 0x55585a }); bar(at(z, 0.6, 5.4), at(z, 4, 5.4), UP, 0.22, 0.2, { flat: true, color: 0xe8c21a, lids: true }); plane(z, 2.3, 5.4, 3.0, 0.2, [1190, 700, 800, 64], 0.115);
    // the trail's sign swings from a bracket on the right-hand post
    bar(at(z, W, 7.15), at(z, W + 1.85, 7.45), UP, 0.05, 0.05, { flat: true, color: 0x7a4a34 }); bar(at(z, W, 7.7), at(z, W + 1.8, 7.45), UP, 0.015, 0.015, { flat: true, color: 0x55585a }); bar(at(z, W + 0.98, 5.75), at(z, W + 0.98, 7.2), X, 1.36, 0.07, { flat: true, color: 0x7d7262, lids: true }); plane(z, W + 0.98, 6.475, 1.34, 1.45, [0, 300, 512, 560], 0.05); }
  // the road down to it. The ground is levelled a little so the asphalt lies on it
  const Q = (d) => { const s = c.s + d, a = D.pathPos(s - 4, {}), b = D.pathPos(s + 4, {}), p = D.pathPos(s, {}), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { p, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l }; }, foot = (d, r) => { const { p, tx, tz } = Q(d), x = p.x - tz * r, z = p.z + tx * r; return V(x, c.gy(x, z), z); };
  const ends = [[S0 - 52, S0 + 0.3, -1], [S1 - 0.3, S1 + 44, 1]]; for (const [a, b] of ends) for (let d = a; d <= b; d += 3.5) { const { p } = Q(d); c.pad({ x: p.x, z: p.z, y: p.y, r: 5.6, road: true }); c.pad({ x: p.x, z: p.z, y: p.y, r: 6.4, clear: true, road: true }); }
  for (const [a, b, w] of ends) { const nz = Math.ceil((b - a) / 1.5), nx = 6, pos = [], uv = [], idx = [], al = []; for (let i = 0; i <= nz; i++) { const d = lerp(a, b, i / nz), { p, tx, tz } = Q(d), far = w < 0 ? (d - a) / 14 : (b - d) / 14, near = w < 0 ? b - d : d - a; for (let j = 0; j <= nx; j++) { const r = lerp(-RAIL - 0.15, RAIL + 0.15, j / nx), x = p.x - tz * r, z = p.z + tx * r, lift = 0.05 + 0.08 * Math.max(0, 1 - near / 5); pos.push(x - O.x, Math.max(c.gy(x, z), near < 1 ? p.y : -1e9) + lift - O.y, z - O.z); uv.push(...road(r, d)); al.push(Math.min(1, Math.max(0, far)) * (j % nx ? 1 : 0.55)); if (i && j) { const q = i * (nx + 1) + j; idx.push(q - nx - 2, q - nx - 1, q, q - nx - 2, q, q - 1); } } } push('land', pos, uv, idx, 0xffffff, al); }
  // rusty guard rails on stout concrete posts lead in from both sides
  for (const [a, w] of [[S0, -1], [S1, 1]]) for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 7; i++) { const d = a + w * i * 2.6, r = s * (RAIL + 0.1 + i * i * 0.035), p = foot(d, r), { tx, tz } = Q(d), X = V(-tz * s, 0, tx * s); p.y = Math.max(p.y, at(a, 0, 0).y - 1.2) * 1; pts.push([p, X]); const q = p.clone().addScaledVector(X, 0.2); if (i) K.box('conc', 0xc4beb2, 0.28, 1.7, 0.3, q.x, q.y + 0.1, q.z, Math.atan2(tx, tz)); } if (w > 0 !== s > 0) pts.reverse(); guard(pts, i0(s, w)); }
  function i0(s, w) { return s * w > 0 ? 0xb3a89c : 0xa8aaa8; }
  const post = (d, r, h, color = 0x8b7a5c, t = 0.13) => { const p = foot(d, r); bar(p.clone().add(V(0, -0.5, 0)), p.clone().add(V(0, h, 0)), V(1, 0, 0), t, t, { flat: true, lids: true, color }); return p; };
  const board = (d, r, list) => { const { tx, tz } = Q(d), X = V(-tz, 0, tx), F = V(-tx, 0, -tz), b0 = foot(d, r); for (const [o, h, w, t, [x, y, a, b]] of list) { const p = b0.clone().addScaledVector(X, o).add(V(0, h, 0)); bar(p.clone().add(V(0, -t / 2, 0)), p.clone().add(V(0, t / 2, 0)), X, w, 0.03, { flat: true, lids: true, color: 0x9a9d9b }); const pos = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = p.clone().addScaledVector(F, 0.03).addScaledVector(X, i * w / 2).add(V(0, j * t / 2, 0)).sub(O); pos.push(q.x, q.y, q.z); } push('signs', pos, [x / 2048, 1 - (y + b) / 1024, (x + a) / 2048, 1 - (y + b) / 1024, (x + a) / 2048, 1 - y / 1024, x / 2048, 1 - y / 1024], [0, 1, 2, 0, 2, 3], 0xffffff); } };
  post(S0 - 11, 6.3, 3.4); post(S0 - 11, 8.1, 3.4); board(S0 - 11.15, 7.2, [[0, 2.62, 2.5, 1.37, [530, 480, 640, 350]], [0, 3.66, 1.9, 0.5, [530, 300, 640, 170]], [0.35, 1.45, 1.15, 0.82, [1190, 300, 420, 300]]]);
  post(S0 - 7, -6.2, 2.4, 0x8a4f33); post(S0 - 7, -5.5, 2.4, 0x8a4f33); board(S0 - 7.12, -5.85, [[0, 1.95, 1.05, 1.19, [1630, 300, 300, 340]]]);

  /* ---------- into the scene ---------- */
  const put = (k, order, cast) => { const g = mergeGeometries(bag[k]); bag[k].forEach((q) => q.dispose()); const q = new THREE.Mesh(g, M[k]); q.position.copy(O); q.renderOrder = order; q.castShadow = cast; q.receiveShadow = true; q.name = 'gods-' + k; root.add(q); };
  put('steel', 0, true); put('road', 0, true); put('signs', 0, false); put('land', 2, false); put('grate', 8, false); put('lace', 9, false); K.build(mats(), root);      // the see-through ones after the river (7)

  // on foot the rails hold you in
  const where = (x, z) => { let bi = 0, bd = 1e9; for (let i = 0; i <= n; i += 4) { const d = (L[i].x - x) ** 2 + (L[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } } const p = L[bi], [tx, tz] = dirs[bi]; return [(bi / n - 0.5) * LEN + (x - p.x) * tx + (z - p.z) * tz, -(x - p.x) * tz + (z - p.z) * tx]; };
  c.pad({ x: O.x, z: O.z, r: 0, clear: true, block(x, z, nx, nz) { if (Math.hypot(x - O.x, z - O.z) > LEN / 2 + 5) return ''; const [u, r] = where(x, z), [, q] = where(nx, nz); return u > S0 + 1 && u < S1 - 1 && Math.abs(r) < RAIL + 0.3 && Math.abs(q) > RAIL - 0.45 && Math.abs(q) > Math.abs(r) ? 'The rail stops you. It is a long way down to the Columbia' : ''; } });
  // a car now and then, at the posted fifteen miles an hour. It waits for a hiker in its lane, and only comes or goes while you are well out on the bridge
  const cars = [1, -1].map((d, i) => ({ d, z: null, v: 0, next: 4 + i * 17, g: null })), END = 330; let t0 = null;
  const line = (z) => { if (Math.abs(z) < 286) return fr(z); const { p, tx, tz } = Q(z); return { x: p.x, y: c.gy(p.x, p.z) + 0.04, z: p.z, tx, tz }; };
  c.ticks.push((t) => { const dt = t0 === null ? 0 : Math.min(0.1, Math.max(0, t - t0)); t0 = t; const h = SEE.uSeeP.value, [hz, hr] = where(h.x, h.z);
    for (const q of cars) {
      if (q.z === null) { q.next -= dt; if (q.next > 0 || Math.abs(hz) > 185) continue; if (!q.g) { q.g = carMesh(CAR[Math.floor(R() * CAR.length)]); root.add(q.g); } q.g.visible = true; q.z = -q.d * END; q.v = 7; }
      const gap = (hz - q.z) * q.d, lane = 2.05 * q.d, stop = gap > -1 && gap < 11 && Math.abs(hr - lane) < 1.55 && Math.abs(h.y - fr(hz).y) < 4; q.v += ((stop ? 0 : 7) - q.v) * Math.min(1, dt * (stop ? 5 : 1)); q.z += q.d * q.v * dt; if (q.z * q.d > END) { q.z = null; q.g.visible = false; q.next = 14 + R() * 30; continue; }
      const f = line(q.z); q.g.position.set(f.x - f.tz * lane, f.y + 0.01, f.z + f.tx * lane); q.g.rotation.y = Math.atan2(f.tx * q.d, f.tz * q.d); } });
  c.cleanup.push(() => { for (const q of cars) if (q.g) root.remove(q.g); lampM.dispose(); });      // cars share their shapes with every other car
}
