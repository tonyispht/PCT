// The real places of the Pacific Crest Trail that are built by hand, and how. Local space: +z up the trail (northbound), +x the side that falls away; heights from c.h(x, z).
import * as THREE from 'three';
import * as D from '../data.js';
import { atmo, ATM } from '../sky.js';
import { Kit, mats, sign } from '../build.js';
import { nearest } from '../world.js';
import { box, cyl, crag, label, block, cairn, tinted, plain, text, plainRoot, pathLine, stones, placeAt } from '../sitekit.js';

export const SITES = [
  { m: 0.004, kind: 'south', name: 'The southern terminus', span: 80 },
  { m: 106.2, kind: 'eagle', name: 'Eagle Rock' },
  { m: 205.7, kind: 'fountain', name: 'The fountain at Snow Canyon' },
  { m: 212.6, kind: 'turbines', name: 'The San Gorgonio Pass wind farm', span: 2600, n: 16, far: 1500 },
  { m: 444.46, kind: 'golden', name: 'The Golden Spike monument' },
  { m: 452.6, kind: 'vasquez', name: 'Vasquez Rocks' },
  { m: 520.4, kind: 'aqueduct', name: 'The Los Angeles Aqueduct', span: 1300 },
  { m: 545.5, kind: 'turbines', name: 'The Tehachapi wind farm', span: 3200, n: 22, far: 1700 },
  { m: 556.5, kind: 'turbines', name: 'Wind turbines at Oak Creek', span: 2600, n: 18, far: 1500 },
  { m: 575.5, kind: 'turbines', name: 'Turbines on the ridge', span: 2600, n: 14, far: 1500 },
  { m: 780.7, kind: 'passSign', name: 'Forester Pass', lines: ['FORESTER PASS', 'ELEVATION 13,153 FT', 'SEQUOIA · KINGS CANYON'] },
  { m: 839.8, kind: 'muirhut', name: 'Muir Hut' },
  { m: 930.7, kind: 'passSign', name: 'Donohue Pass', lines: ['DONOHUE PASS', 'ELEVATION 11,056 FT', 'YOSEMITE NATIONAL PARK'] },
  { m: 1324.7, kind: 'midpoint', name: 'The midpoint' },
  { m: 1693.4, kind: 'line', name: 'The Oregon border', lines: ['OREGON', 'CALIFORNIA'] },
  { m: 1862.4, kind: 'passSign', name: 'The high point of the PCT in Oregon and Washington', lines: ['PCT HIGH POINT', 'OREGON · WASHINGTON', 'ELEVATION 7,560 FT'] },
  { m: 1985.5, kind: 'observatory', name: 'The lava observatory at McKenzie Pass' },
  { m: 2100.1, kind: 'timberline', name: 'Timberline Lodge', span: 260 },
  { m: 2150.241, kind: 'gods', name: 'The Bridge of the Gods', span: 420 },
  { m: 2326.8, kind: 'passSign', name: 'Chinook Pass', lines: ['CHINOOK PASS', 'ELEVATION 5,430 FT', 'MOUNT RAINIER'] },
  { m: 2655.79, kind: 'north', name: 'The northern terminus', span: 60 },
  ...[100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400, 2500, 2600].map((n) => ({ m: n + 0.01, kind: 'stones', n, name: `${n.toLocaleString()} miles`, quiet: 1 }))
];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// letters cut into grey timber and painted
function carved(c, lines, w, h, x, y, z, ry, bg = '#8f8778', fg = '#3a3328') { const p = label(lines, w, h, bg, fg); p.position.set(x, y, z); p.rotation.y = ry; c.G.add(p); return p; }
// the five square posts of unequal height that stand at both ends of the trail, words cut into every face
function posts(c, x, z, face, title, lines) {
  const wood = plain(0x9b9080), top = plain(0x857a6a), H = [1.05, 1.5, 2.1, 1.7, 1.25], y = c.h(x, z); c.clear(x, z, 6);
  H.forEach((h, i) => { const X = x + (i - 2) * 0.31, Z = z + (i % 2 ? 0.05 : -0.04); box(c.G, wood, 0.3, h + 0.4, 0.3, X, y + h / 2 - 0.2, Z); const t = cyl(c.G, top, 0.02, 0.212, 0.13, X, y + h + 0.065, Z, 4); t.rotation.y = Math.PI / 4;
    carved(c, i === 2 ? title : [lines[i > 2 ? i - 1 : i]], 0.24, i === 2 ? 0.95 : 0.36, X, y + h - (i === 2 ? 0.62 : 0.34), Z + face * 0.156, face > 0 ? 0 : Math.PI, '#978d7c'); });
  const pct = label(['PCT'], 0.2, 0.24, '#234b34', '#f4efdf'); pct.position.set(x, y + 1.93, z + face * 0.157); pct.rotation.y = face > 0 ? 0 : Math.PI; c.G.add(pct);
}
export const BUILD = {
  stones: (c) => stones(c, c.site.n),
  south(c) {
    posts(c, 2.4, 1.5, 1, ['SOUTHERN', 'TERMINUS', 'PACIFIC', 'CREST', 'TRAIL'], ['MEXICO', 'TO', 'CANADA', '1968']);
    // the border fence: tall square steel tubes with a gap between them, running east and west over the hills, and the patrol road in front of it
    const root = plainRoot(c), steel = plain(0x6a4f3c, 0.6), P = c.world(0, 0), geo = new THREE.BoxGeometry(0.15, 1, 0.15), N = 520, m = new THREE.InstancedMesh(geo, steel, N), M = new THREE.Matrix4(), zf = P[1] + 48, pl = [];
    for (let i = 0; i < N; i++) { const x = P[0] + (i - N / 2) * 0.27, y = c.gy(x, zf); M.compose(V(x, y + 4.2, zf), new THREE.Quaternion(), V(1, 9.4, 1)); m.setMatrixAt(i, M); if (i % 16 === 0) pl.push([x, y]); }
    { const g = geo; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); } m.castShadow = true; m.frustumCulled = false; root.add(m);
    for (let i = 1; i < pl.length; i++) { const [x0, y0] = pl[i - 1], [x1, y1] = pl[i], l = Math.hypot(x1 - x0, y1 - y0); const b = box(root, steel, l + 0.1, 1.5, 0.06, (x0 + x1) / 2, (y0 + y1) / 2 + 8.2, zf); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); }
    c.pad({ x: P[0], z: zf, clear: true, r: 0, avoid: (x, z, k) => Math.abs(z - zf + 4) < 9 + k && Math.abs(x - P[0]) < 80 });
    text(c, ['U.S. BORDER', 'ROAD CLOSED'], 0.8, 0.45, '#f2efe6', '#1a1a1a', -3.5, c.h(-3.5, -6) + 1.3, -6, 0); cyl(c.G, plain(0x777b7e, 0.5), 0.03, 0.03, 1.5, -3.5, c.h(-3.5, -6) + 0.7, -6.05, 6);
  },
  north(c) {
    posts(c, 2.6, -3.4, -1, ['NORTHERN', 'TERMINUS', 'PACIFIC', 'CREST', 'TRAIL'], ['CANADA', 'TO', 'MEXICO', '2,650 MI']);
    // Monument 78: a hollow bronze obelisk on a square foot, standing in the cut line
    const br = atmo(new THREE.MeshStandardMaterial({ color: 0xa9aca4, roughness: 0.45, metalness: 0.55, vertexColors: true }), 'lmp'), x = -2.2, z = -1, y = c.h(x, z); c.clear(x, z, 4);
    box(c.G, plain(0x9a968c), 0.9, 0.3, 0.9, x, y + 0.08, z); box(c.G, br, 0.52, 0.12, 0.52, x, y + 0.28, z); const ob = cyl(c.G, br, 0.17, 0.31, 1.15, x, y + 0.9, z, 4); ob.rotation.y = Math.PI / 4; const tip = cyl(c.G, br, 0.01, 0.17, 0.2, x, y + 1.575, z, 4); tip.rotation.y = Math.PI / 4;
    for (const s of [-1, 1]) { const p = label([s < 0 ? 'TREATY OF' : 'CONVENTION', '1846', 'No. 78'], 0.26, 0.3, '#9da098', '#2b2d29'); p.position.set(x, y + 0.85, z + s * 0.2); p.rotation.set(-s * 0.09, s < 0 ? Math.PI : 0, 0, 'YXZ'); c.G.add(p); }
    const P = c.world(0, -1); c.pad({ x: P[0], z: P[1], clear: true, r: 0, avoid: (wx, wz, k) => Math.abs(wz - P[1]) < 6 + Math.min(k, 2) && Math.abs(wx - P[0]) < 260 });      // the boundary is a line cut through the forest, forty feet wide
  },
  eagle(c) {
    const q = tinted(c.rock, 0xc8b08a), x = 8.5, z = 2, y = c.h(x, z); c.clear(x, z, 11); c.clear(3, 0, 5);
    crag(c.G, q, 1.5, 2.3, 1.3, x, y + 1.7, z, 3, 0.16); crag(c.G, q, 0.85, 1.05, 0.8, x - 0.1, y + 4.1, z, 7, 0.14); const beak = crag(c.G, q, 0.3, 0.32, 0.75, x - 0.75, y + 4.0, z, 9, 0.12); beak.rotation.set(0, Math.PI / 2, 0.35);     // body, head, beak looking back at the trail
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const w = crag(c.G, q, 0.75, 1.75 - i * 0.12, 1.25, x + 0.35 + i * 0.1, y + 2.5 + i * 0.42, z + s * (1.55 + i * 1.12), 20 + i * 3 + s, 0.14); w.rotation.set(s * (0.42 - i * 0.05), 0, 0.06); } const tip = crag(c.G, q, 0.55, 0.95, 1.0, x + 0.7, y + 4.6, z + s * 5.7, 44 + s, 0.15); tip.rotation.x = s * 0.7; }
    for (let i = 0; i < 9; i++) { const a = c.R() * 6.3, r = 2.5 + c.R() * 5; crag(c.G, q, 0.5 + c.R() * 0.7, 0.4 + c.R() * 0.5, 0.5 + c.R() * 0.7, x + Math.cos(a) * r * 0.6, c.h(x + Math.cos(a) * r * 0.6, z + Math.sin(a) * r) + 0.15, z + Math.sin(a) * r, i * 5, 0.2, a); }
  },
  fountain(c) {
    const st = plain(0x8d9498, 0.4), x = 1.9, z = 0.5, y = c.h(x, z); c.clear(x, z, 3); crag(c.G, tinted(c.rock, 0xd8ccb4), 1.3, 1.05, 1.1, x + 1.5, y + 0.5, z + 0.8, 4, 0.18);
    cyl(c.G, plain(0x8a8478), 0.2, 0.24, 0.9, x, y + 0.4, z, 14); cyl(c.G, st, 0.24, 0.16, 0.16, x, y + 0.9, z, 16); cyl(c.G, st, 0.015, 0.015, 0.1, x - 0.05, y + 1.0, z, 8); box(c.G, plain(0x9b8f7c), 1.2, 0.06, 1.2, x, y + 0.02, z); text(c, ['DRINKING WATER', 'DESERT WATER AGENCY'], 0.7, 0.32, '#e9e4d4', '#23456a', x + 0.55, y + 1.25, z + 0.2, Math.PI);
  },
  // tall white turbines on every rise around the trail: they turn with the wind, and after dark their red lamps blink all together
  turbines(c) {
    const root = plainRoot(c), white = plain(0xe9eaea, 0.5), lamp = new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false }), P = c.world(0, 0), sp = [], blades = [], R = c.R; let n = 0;
    const tg = new THREE.CylinderGeometry(1.2, 2.1, 1, 14), hub = new THREE.SphereGeometry(1.6, 12, 10), nac = new THREE.BoxGeometry(3.4, 3.4, 8.5), bs = new THREE.Shape(); bs.moveTo(-0.9, 1); bs.quadraticCurveTo(1.9, 6, 0.5, 36); bs.lineTo(-0.1, 37); bs.quadraticCurveTo(-1.0, 14, -0.9, 1); const bg = new THREE.ExtrudeGeometry(bs, { depth: 0.35, bevelEnabled: false, curveSegments: 6 }); bg.translate(0, 0, -0.18);
    for (const g of [tg, hub, nac, bg]) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    for (let k = 0; k < 400 && n < c.site.n; k++) {
      const a = R() * 6.283, r = 130 + Math.sqrt(R()) * c.site.far, x = P[0] + Math.cos(a) * r, z = P[1] + Math.sin(a) * r, y = c.gy(x, z), up = y - (c.gy(x + 60, z) + c.gy(x - 60, z) + c.gy(x, z + 60) + c.gy(x, z - 60)) / 4;
      if (up < 0.4 + k * -0.01 || sp.some(([X, Z]) => Math.hypot(X - x, Z - z) < 170)) continue; let near = 1e9; for (let o = -1500; o <= 1500; o += 50) { const q = D.pathPos(Math.max(0, Math.min(D.TOTAL_M, c.s + o)), {}); near = Math.min(near, Math.hypot(q.x - x, q.z - z)); } if (near < 85) continue;
      sp.push([x, z]); n++; const H = 62 + R() * 14, T = new THREE.Group(); T.position.set(x, y - 1, z); T.rotation.y = 1.9 + (R() - 0.5) * 0.12; const t = new THREE.Mesh(tg, white); t.scale.y = H; t.position.y = H / 2; T.add(t); const nn = new THREE.Mesh(nac, white); nn.position.set(0, H + 1, -1.5); T.add(nn); const rot = new THREE.Group(); rot.position.set(0, H + 1, 3.6); rot.add(new THREE.Mesh(hub, white)); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(bg, white); b.rotation.z = i * 2.0944; rot.add(b); } rot.rotation.z = R() * 6; T.add(rot); blades.push([rot, 0.9 + R() * 0.25]);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), lamp); l.position.set(0, H + 3.6, -2.5); l.visible = false; T.add(l); blades[blades.length - 1].push(l); T.traverse((o) => { o.castShadow = false; }); root.add(T);
    }
    let last = 0; c.ticks.push((t) => { const dt = Math.min(0.1, Math.max(0, t - last)); last = t; const w = 0.35 + (ATM.uWind?.value || 0.4) * 1.5, on = ATM.uNight.value > 0.45 && t % 2.4 < 0.9; for (const [r, k, l] of blades) { r.rotation.z -= dt * w * k; l.visible = on; } });
  },
  golden(c) {
    const x = 3.2, z = 0.5, y = c.h(x, z), st = plain(0xb3aa98); c.clear(x, z, 4); box(c.G, st, 1.5, 0.25, 1.1, x, y + 0.08, z); block(c.G, c.rock, 1.1, 1.0, 0.7, x, y + 0.65, z, 5, 0.1); text(c, ['PACIFIC CREST TRAIL', 'COMPLETED HERE', 'JUNE 5, 1993'], 0.72, 0.5, '#6b5327', '#f1d98c', x - 0.1, y + 0.75, z - 0.42);
    // the railroad: two rails on ties and ballast, running past
    const rail = plain(0x5d5650, 0.4), tie = plain(0x4a3d30); for (let i = -36; i <= 36; i++) { const Z = i * 0.62, X = 14 + Math.abs(Z) * 0.02; box(c.G, tie, 2.5, 0.16, 0.24, X, c.h(X, Z) + 0.1, Z); } for (const s of [-0.72, 0.72]) for (let i = -9; i < 9; i++) { const a = 14 + s, z0 = i * 2.5, ya = c.h(a, z0), yb = c.h(a, z0 + 2.5), b = box(c.G, rail, 0.075, 0.15, 2.56, a, (ya + yb) / 2 + 0.26, z0 + 1.25); b.rotation.x = -Math.atan2(yb - ya, 2.5); } c.clear(14, -10, 7); c.clear(14, 0, 7); c.clear(14, 10, 7);
  },
  vasquez(c) {
    const q = tinted(c.rock, 0xd9a072); for (const [x, z, s, r, l] of [[16, 10, 7, 0.4, -0.62], [24, -6, 9, 0.55, -0.7], [11, -20, 4.5, 0.3, -0.55], [-13, 6, 5, 2.8, 0.6], [-18, -14, 7, 2.6, 0.66], [32, 14, 10, 0.5, -0.66]]) { const y = c.h(x, z); for (let i = 0; i < 4; i++) { const b = block(c.G, q, s * 1.5, s * 0.24, s * 0.85, x + i * s * 0.1, y + s * (0.12 + i * 0.2), z + i * 0.3, x + i * 7, r, 0); b.rotation.set(0, r, l, 'YXZ'); } c.clear(x, z, s * 0.9); }
  },
  // the aqueduct: a black steel pipe taller than a hiker, then buried under a flat concrete lid that the trail walks on
  aqueduct(c) {
    const root = plainRoot(c), L = pathLine(Math.max(0, c.s - 1250), c.s + 1250, 12), pipe = atmo(new THREE.MeshStandardMaterial({ color: 0x6d5f52, roughness: 0.7, metalness: 0, vertexColors: true, side: THREE.DoubleSide }), 'lmpipe'), sad = plain(0x9b9484), O = 6, runs = []; let run = [];
    // it lies beside the path, and dives underground wherever the path turns across it
    for (const p of L) { const x = p.x - p.tz * O, z = p.z + p.tx * O, n = nearest(x, z, 30), q = run[run.length - 1]; if ((n && n.d < O - 1.1) || (q && Math.hypot(q.x - x, q.z - z) < 5)) { if (n && n.d < O - 1.1) { if (run.length > 4) runs.push(run); run = []; } continue; } run.push(V(x, c.gy(x, z) + 1.05, z)); } if (run.length > 4) runs.push(run);
    for (const pts of runs) {
      for (let k = 0; k < 2; k++) for (let i = 1; i < pts.length - 1; i++) pts[i].y = (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) / 4; const a = pts[0], b = pts[1], y = pts[pts.length - 1], z = pts[pts.length - 2]; pts.unshift(V(a.x * 2 - b.x, a.y - 3.2, a.z * 2 - b.z)); pts.push(V(y.x * 2 - z.x, y.y - 3.2, y.z * 2 - z.z));
      const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), N = pts.length * 2, g = new THREE.TubeGeometry(cv, N, 1.18, 18, false), P = g.attributes.position.count, col = new Float32Array(P * 3); for (let i = 0; i < P; i++) { const r = Math.floor(i / 19), j = i % 19, k = (0.86 + 0.16 * Math.sin(r * 12.9 + j) * Math.sin(j * 1.7 + r * 0.4)) * (r % 8 === 0 ? 0.62 : 1); col[i * 3] = k * 1.06; col[i * 3 + 1] = k; col[i * 3 + 2] = k * 0.94; } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, pipe); m.castShadow = m.receiveShadow = true; root.add(m);
      for (let i = 2; i < pts.length - 2; i++) { const p = pts[i], q = pts[i + 1]; box(root, sad, 2.5, 0.9, 0.35, p.x, p.y - 1.05, p.z, Math.atan2(q.x - p.x, q.z - p.z)); }
    }
    const all = runs.flat(); c.pad({ x: all[0]?.x || 0, z: all[0]?.z || 0, clear: true, r: 0, avoid: (x, z, k) => all.some((q) => Math.hypot(q.x - x, q.z - z) < 6.5 + Math.min(1, k)) });
  },
  passSign(c) {
    const w = plain(0x7a6a54), x = 1.9, z = 0.8, y = c.h(x, z); c.clear(x, z, 2.2); for (const s of [-0.55, 0.55]) box(c.G, w, 0.12, 1.6, 0.12, x + s, y + 0.65, z); for (let i = 0; i < 3; i++) box(c.G, w, 1.4, 0.2, 0.05, x, y + 0.92 + i * 0.205, z - 0.08);
    text(c, c.site.lines, 1.34, 0.58, '#6d5c46', '#efe0b4', x, y + 1.125, z - 0.11); text(c, c.site.lines, 1.34, 0.58, '#6d5c46', '#efe0b4', x, y + 1.125, z - 0.05, 0); cairn(c.G, c.rock, x + 2.2, c.h(x + 2.2, z) + 0.1, z + 0.7, 0.42, 5);
  },
  // the round granite hut on Muir Pass: a beehive roof of fitted stone, a wooden door, a chimney
  muirhut(c) {
    const x = 9, z = 1, y = c.h(x, z), K = new Kit(31), R = c.R, GR = [0xa8a49a, 0x9a968c, 0xb3ada1, 0x8f8c84]; c.flat(x, z, 5.5, y); c.clear(x, z, 8); K.at(x, y, z, -Math.PI / 2);
    // a round wall and a beehive of ever smaller rings, all in fieldstone, with single blocks standing proud
    const ring = (r0, r1, y0, y1) => { const N = 40, p = [], uv = [], ix = [], q = (r0 + r1) / 2; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, w = 1 + 0.012 * Math.sin(a * 9 + y0 * 3); for (const [r, h] of [[r0, y0], [r1, y1]]) { p.push(Math.cos(a) * r * w, h, Math.sin(a) * r * w); uv.push(a * q / 1.7, (y1 - y0 > 0.03 ? h : r) / 1.7); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); K.add('stone', g, GR[Math.floor(R() * 4)]); };
    ring(3.18, 3.12, -0.6, 2.25); let py = 2.25, pr = 3.3; for (let i = 0; i < 13; i++) { const u = (i + 1) / 13, r = 3.3 * Math.cos(u * 1.44), h = 2.25 + Math.sin(u * 1.5) * 2.15; ring(pr, pr * 0.99, py, h); ring(pr * 0.99, r, h, h + 0.015); py = h; pr = r; } ring(0.5, 0.02, py, py + 0.05);
    for (let i = 0; i < 150; i++) { const a = R() * 6.2832, k = R(); const u = R() * 0.9, r = k < 0.45 ? 3.12 : 3.3 * Math.cos(u * 1.44), h = k < 0.45 ? R() * 2.1 : 2.25 + Math.sin(u * 1.5) * 2.15, near = Math.abs(Math.cos(a)) < 0.24 && Math.sin(a) > 0 && h < 2.2; if (near) continue; K.box('stone', GR[i % 4], 0.42 + R() * 0.3, 0.2 + R() * 0.14, 0.3, Math.cos(a) * (r - 0.05), h, Math.sin(a) * (r - 0.05), Math.PI / 2 - a, 0, (R() - 0.5) * 0.08); }
    for (const s of [-1, 1]) K.box('stone', GR[0], 0.5, 2.1, 0.75, s * 0.78, 1.0, 3.12); K.box('stone', GR[2], 2.3, 0.4, 0.85, 0, 2.2, 3.14); K.box('plank', 0x6b4a2e, 1.05, 1.95, 0.08, 0, 0.98, 3.2); for (const h of [0.45, 1.5]) K.box('metal', 0x2b2927, 0.8, 0.05, 0.03, -0.08, h, 3.25); K.cyl('metal', 0x2b2927, 0.035, 0.035, 0.06, 0.36, 1.0, 3.28, 10, Math.PI / 2);
    K.box('stone', GR[1], 0.75, 1.7, 0.75, 1.1, 4.45, -0.9); K.box('conc', 0x8d8a82, 0.9, 0.12, 0.9, 1.1, 5.35, -0.9); K.sign(sign(['MUIR MEMORIAL SHELTER', 'Sierra Club, 1930'], '#6b5327', '#f1d98c'), 0.9, 0.15, 0, 2.2, 3.58); K.box('stone', GR[3], 1.3, 0.22, 0.6, 0, 0.02, 3.75);
    K.build(mats(), c.G);
  },
  midpoint(c) {
    const x = 1.5, z = 0.3, y = c.h(x, z), q = plain(0xa9a294); c.clear(x, z, 2.5); box(c.G, q, 0.28, 1.15, 0.28, x, y + 0.42, z); const t = cyl(c.G, q, 0.02, 0.198, 0.12, x, y + 1.055, z, 4); t.rotation.y = Math.PI / 4; text(c, ['P.C.T.', 'MIDPOINT', 'CANADA'], 0.25, 0.5, '#a39c8d', '#2f2b24', x, y + 0.68, z - 0.146); text(c, ['P.C.T.', 'MIDPOINT', 'MEXICO'], 0.25, 0.5, '#a39c8d', '#2f2b24', x, y + 0.68, z + 0.146, 0);
    box(c.G, plain(0x6b5a45), 0.3, 0.22, 0.22, x + 0.75, y + 0.95, z); box(c.G, plain(0x6b5a45), 0.09, 0.9, 0.09, x + 0.75, y + 0.42, z);      // the register box
  },
  line(c) {
    const w = plain(0x7a6a54), x = 1.5, z = 0, y = c.h(x, z); c.clear(x, z, 2.5); box(c.G, w, 0.15, 2.1, 0.15, x, y + 0.9, z); for (const [i, t] of c.site.lines.entries()) { const Y = y + 1.55 - i * 0.34; box(c.G, w, 1.0, 0.26, 0.05, x + (i ? -0.12 : 0.12), Y, z - 0.09); text(c, [i ? '← ' + t : t + ' →'], 0.94, 0.22, '#6d5c46', '#efe0b4', x + (i ? -0.12 : 0.12), Y, z - 0.12); text(c, [i ? t + ' →' : '← ' + t], 0.94, 0.22, '#6d5c46', '#efe0b4', x + (i ? -0.12 : 0.12), Y, z - 0.06, 0); } box(c.G, plain(0x4a5a48), 0.3, 0.36, 0.22, x + 0.9, y + 0.8, z); box(c.G, w, 0.09, 0.8, 0.09, x + 0.9, y + 0.32, z);
  },
  // the Dee Wright Observatory: a little castle piled up out of the lava it stands on
  observatory(c) {
    const q = tinted(c.rock, 0x6a605c), [x, z] = [34, 6], y = c.h(x, z); for (let row = 0; row < 7; row++) for (let i = 0; i < 16; i++) { const a = (i + row * 0.5) / 16 * 6.283, r = 4.2 - row * 0.1; if (row > 2 && row < 6 && i % 4 === 1) continue; crag(c.G, q, 0.95, 0.5, 0.75, x + Math.cos(a) * r, y + 0.35 + row * 0.75, z + Math.sin(a) * r, row * 17 + i, 0.18, -a); }
    cyl(c.G, plain(0x3a3532), 3.9, 4.1, 0.4, x, y + 5.2, z, 16); cyl(c.G, plain(0x1c1a19), 3.4, 3.5, 5, x, y + 2.5, z, 16); for (let i = 0; i < 12; i++) crag(c.G, q, 0.7, 0.5, 0.6, x + Math.cos(i * 0.52) * 3.9, y + 5.7, z + Math.sin(i * 0.52) * 3.9, 90 + i, 0.2, i); c.clear(x, z, 8);
  },
  // Timberline Lodge, 1937: a six-sided headhouse round a giant chimney, and two long steep-roofed wings of stone and timber
  timberline(c) {
    const [x, z] = placeAt(c, 45.33118, -121.71115), g = new THREE.Group(), K = new Kit(2100), y = c.h(x, z), stone = 0x8b8378, wood = 0x6b5140, roof = 0x5d5a55; g.position.set(x, y - 0.5, z); g.rotation.y = Math.atan2(-x, -z) + 0.25; c.G.add(g); c.clear(x, z, 46); c.flat(x, z, 24, y);
    const wing = (len, dep, fl, tx, tz, ry) => { const F = K.frame.clone(); K.frame.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(tx, 0, tz)); const h = fl * 3.1; K.box('stone', stone, len, 3.4, dep, 0, 1.4, 0); K.box('siding', wood, len - 0.2, h - 3, dep - 0.2, 0, 3.1 + (h - 3) / 2, 0); K.gable('roof', roof, len, dep, dep * 0.72, 0, h, 0, 0.8, 'siding', wood);
      const n = Math.floor(len / 4.2); for (let i = 0; i < n; i++) { const X = -len / 2 + (i + 0.5) * len / n; for (const s of [-1, 1]) for (let f = 0; f < fl; f++) { K.box('paint', 0xd9cdb4, 1.5, 1.7, 0.08, X, 1.9 + f * 3.0, s * (dep / 2 + 0.02)); K.box('pane', 0xffffff, 1.3, 1.5, 0.06, X, 1.9 + f * 3.0, s * (dep / 2 + 0.05)); } if (i % 2) for (const s of [-1, 1]) { const Y = h + dep * 0.2, Z = s * dep * 0.36; K.box('siding', wood, 2.2, 2.3, 2.4, X, Y, Z); K.box('pane', 0xffffff, 1.3, 1.3, 0.06, X, Y + 0.1, Z + s * 1.22); const f2 = K.frame.clone(); K.frame.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(X, 0, Z)); K.gable('roof', roof, 2.8, 2.4, 1.7, 0, Y + 1.15, 0, 0.3, 'siding', wood); K.frame.copy(f2); } } K.frame.copy(F); };
    wing(46, 13, 3, -31, 3, -0.12); wing(34, 12, 3, 24, 5, 0.32);
    K.cyl('stone', stone, 11, 11.4, 6.6, 0, 3, 0, 6); K.cyl('siding', wood, 10.8, 10.8, 5, 0, 8.6, 0, 6); K.cyl('roof', roof, 1.9, 12.6, 14, 0, 18, 0, 6); K.cyl('stone', stone, 2.3, 2.6, 5.5, 0, 26.6, 0, 6); K.cyl('metal', 0x6f5b38, 0.1, 0.12, 5, 0, 31.5, 0, 6); K.box('metal', 0x8a6f3c, 2.2, 0.9, 0.06, 0.3, 33.4, 0);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 6.283; for (const Y of [3, 8.6]) { K.box('paint', 0xd9cdb4, 3.6, 2.2, 0.1, Math.sin(a) * 9.6, Y, Math.cos(a) * 9.6, a); K.box('pane', 0xffffff, 3.3, 1.9, 0.08, Math.sin(a) * 9.68, Y, Math.cos(a) * 9.68, a); } } K.build(mats(), g);
  },
  // the trusses over the deck that bridges.js lays: a steel cantilever bridge, highest over its two piers
  gods(c) {
    const root = plainRoot(c), st = plain(0x7e8d86, 0.5), L = 560, n = 40, P = []; for (let i = 0; i <= n; i++) P.push(D.pathPos(c.s - L / 2 + L * i / n, {})); const top = (t) => 6.5 + 13 * Math.max(Math.exp(-(((t - 0.2) / 0.09) ** 2)), Math.exp(-(((t - 0.8) / 0.09) ** 2))) + 3 * Math.exp(-(((t - 0.5) / 0.2) ** 2)), S = [[], []];
    for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l; [-1, 1].forEach((s, k) => { const x = P[i].x - tz * s * 5.1, z = P[i].z + tx * s * 5.1; S[k].push([V(x, P[i].y + 0.2, z), V(x, P[i].y + top(i / n), z)]); }); }
    const bar = (a, b, w) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.BoxGeometry(w, l, w); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const m = new THREE.Mesh(g, st); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = true; root.add(m); };
    for (const s of S) for (let i = 0; i <= n; i++) { bar(s[i][0], s[i][1], 0.38); if (i < n) { bar(s[i][1], s[i + 1][1], 0.55); bar(s[i][0], s[i + 1][0], 0.5); bar(s[i][i % 2 ? 0 : 1], s[i + 1][i % 2 ? 1 : 0], 0.34); } } for (let i = 0; i <= n; i += 2) bar(S[0][i][1], S[1][i][1], 0.32);
    for (const t of [0.2, 0.8]) { const i = Math.round(t * n), q = P[i], y = c.gy(q.x, q.z); for (const s of [0, 1]) { const w = S[s][i][0]; box(root, plain(0xa39d90), 3.4, Math.max(4, w.y - y + 6), 5, w.x, (w.y + y) / 2 - 3, w.z); } }
    text(c, ['BRIDGE OF THE GODS', 'PEDESTRIANS KEEP LEFT'], 2.2, 0.8, '#1f4a7a', '#f4f1e6', 4.6, c.h(4.6, -L / 2 - 8) + 2.4, -L / 2 - 8);
  }
};
