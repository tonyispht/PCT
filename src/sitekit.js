// Tools for modelling real places beside the trail (used by src/trail/sites.js). Local space: +z is up the trail, +x the side that falls away (see buildSite in landmarks.js).
import * as THREE from 'three';
import * as D from './data.js';
import { atmo } from './sky.js';
import { rng, noise2 } from './util.js';

export function finish(mesh) { mesh.castShadow = mesh.receiveShadow = true; return mesh; }
export function paint(g) { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; }
function scaleUV(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; }
export const tinted = (base, color, rough = 0.9) => atmo(new THREE.MeshStandardMaterial({ map: base.map, normalMap: base.normalMap, color, roughness: rough, vertexColors: true }), 'lm');
export const plain = (color, rough = 0.85) => atmo(new THREE.MeshStandardMaterial({ color, roughness: rough, vertexColors: true }), 'lmp');

export function box(G, mat, w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) {
  const m = finish(new THREE.Mesh(paint(scaleUV(new THREE.BoxGeometry(w, h, d), Math.max(w, d) * 0.4, Math.max(h, 0.4) * 0.4)), mat));
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); G.add(m); return m;
}
export function cyl(G, mat, rt, rb, h, x, y, z, seg = 20) {
  const m = finish(new THREE.Mesh(paint(scaleUV(new THREE.CylinderGeometry(rt, rb, h, seg), rb * 2.4, h * 0.4)), mat));
  m.position.set(x, y, z); G.add(m); return m;
}
// a fractured block: a lumpy solid with flat facets
export function crag(G, mat, sx, sy, sz, x, y, z, seed, rough = 0.45, yaw = 0, lean = 0) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 - rough + noise2(v.x * 2.3 + seed, v.y * 2.1 + v.z * 1.7) * rough * 1.7 + noise2(v.z * 5 + seed, v.x * 5 - v.y * 4) * rough * 0.4;
    v.multiplyScalar(k); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz);
    uv.setXY(i, (v.x * sx + v.z * sz) * 0.22, (v.y * sy + v.z * sz * 0.4) * 0.22);
  }
  g.computeVertexNormals();
  const m = finish(new THREE.Mesh(paint(g), mat)); m.position.set(x, y, z); m.rotation.set(lean, yaw, lean * 0.6); G.add(m); return m;
}
export function label(lines, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(10, 10, c.width - 20, c.height - 20);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => { let s = 58; do g.font = `bold ${s--}px Georgia, serif`; while (g.measureText(t).width > 460 && s > 18); g.fillText(t, 256, c.height * (i + 1) / (lines.length + 1)); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), atmo(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 'sign'));
  m.userData.text = true; return m;
}
// a squared-off block of bedded stone with ragged edges
export function block(G, mat, w, h, d, x, y, z, seed, yaw = 0, tilt = 0) {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(2, Math.round(w * 1.6)), 2, Math.max(2, Math.round(d * 1.6))), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), j = (a, b) => (noise2(a * 1.9 + seed, b * 1.9 - seed) - 0.5);
    p.setXYZ(i, X + j(Y, Z) * 0.55, Y + j(X, Z) * Math.min(0.3, h * 0.5), Z + j(X, Y) * 0.55);
    uv.setXY(i, (X + Z) * 0.24 + seed * 0.13, (Y + Z * 0.5) * 0.3);
  }
  g.computeVertexNormals();
  const m = finish(new THREE.Mesh(paint(g), mat)); m.position.set(x, y, z); m.rotation.set(tilt, yaw, tilt * 0.7); G.add(m); return m;
}
export function cairn(G, mat, x, y, z, s, seed) { for (let i = 0; i < 5; i++) crag(G, mat, s * (1 - i * 0.14), s * 0.34, s * (0.9 - i * 0.12), x, y + i * s * 0.48, z, seed + i, 0.25, i * 1.3); }
export const text = (c, lines, w, h, bg, fg, x, y, z, ry = Math.PI) => { const p = label(lines, w, h, bg, fg); p.position.set(x, y, z); p.rotation.y = ry; c.G.add(p); return p; };
// work in plain scene coordinates inside a site's (mirrored) group
export const plainRoot = (c) => { const r = new THREE.Group(); c.G.updateMatrix(); r.matrixAutoUpdate = false; r.matrix.copy(c.G.matrix).invert(); c.G.add(r); return r; };
export const pathLine = (s0, s1, st) => { const l = []; for (let s = s0; s <= s1; s += st) { const a = D.pathPos(s - 4, {}), b = D.pathPos(s + 4, {}), p = D.pathPos(s, {}), n = Math.hypot(b.x - a.x, b.z - a.z) || 1; l.push({ x: p.x, y: p.y, z: p.z, tx: (b.x - a.x) / n, tz: (b.z - a.z) / n }); } return l; };

// a flat band of ground along the trail, w metres to each side, fading out at its edges
export function band(root, line, w, map, tile, dy, fade, y = (p) => p.y) {
  const p = [], uv = [], col = [], idx = [], X = fade ? [-1, -0.6, 0.6, 1] : [-1, 1], n = X.length; let run = 0;
  line.forEach((a, i) => { if (i) run += Math.hypot(a.x - line[i - 1].x, a.z - line[i - 1].z); X.forEach((k) => { const r = k * w; p.push(a.x - a.tz * r, y(a, r) + dy, a.z + a.tx * r); uv.push(r / tile, run / tile); col.push(1, 1, 1, fade && (Math.abs(k) === 1 || i === 0 || i === line.length - 1) ? 0 : 1); }); if (i) for (let j = 0; j < n - 1; j++) { const q = (i - 1) * n + j; idx.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, atmo(new THREE.MeshStandardMaterial({ map, roughness: 0.95, vertexColors: true, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), 'dam')); m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m;
}

// where a place on the map is, in the site's own frame: metres to the side and along the trail
export function placeAt(c, lat, lon) { const F = D.frame, x = (lon - F.lon0) * F.kx, z = -(lat - F.lat0) * F.kz; return c.local(x, z); }
// numbers spelled out on the ground in small stones, the way hikers mark every hundred miles
const DOTS = { 0: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'], 2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'], 4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'], 6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'], 8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'] };
export function stones(c, n) {
  const t = String(n), S = 0.115, w = t.length * 6 * S, R = c.R, geo = new THREE.IcosahedronGeometry(1, 1), at = []; c.clear(1.45, 0.4, 1.5);
  [...t].forEach((ch, k) => DOTS[ch].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') at.push([-w / 2 + (k * 6 + i) * S, (3 - j) * S]); })));
  const m = new THREE.InstancedMesh(geo, tinted(c.rock, 0xe2dccd), at.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); m.castShadow = m.receiveShadow = true; paint(geo);
  const d = c.dir > 0 ? 1 : -1, s = c.side; at.forEach(([x, z], i) => { const X = 1.45 - x * s * d, Z = 0.4 + z * d, q = 0.05 + R() * 0.018; M.compose(new THREE.Vector3(X, c.h(X, Z) + q * 0.35, Z), Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), new THREE.Vector3(q * 1.15, q * 0.75, q)); m.setMatrixAt(i, M); }); m.frustumCulled = false; c.G.add(m);
}
