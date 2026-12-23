// The desert tortoise: a high domed shell with grooved plates, elephant legs and a patient face. Same handles as the furry animals (beast.js).
import * as THREE from 'three';
import { atmo } from './sky.js';
import { clamp, lerp, smooth as sm, noise2 } from './util.js';

const C = (h) => new THREE.Color(h), T = new THREE.Color(), mix = (a, b, t) => T.copy(a).lerp(b, clamp(t, 0, 1)), n3 = (x, y, z) => noise2(x * 7 + z * 3.1 + 50, y * 7 + z * 9 + 50), SPH = new THREE.SphereGeometry(1, 12, 9), M = {};
const plain = (r) => (M[r] ||= atmo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, side: THREE.DoubleSide }), 'shellpart')), paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), q = C(c); for (let i = 0; i < n; i++) q.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const put = (G, geo, c, m, x, y, z, s = [1, 1, 1]) => { const q = new THREE.Mesh(c === null ? geo : paint(geo.clone(), c), m); q.position.set(x, y, z); q.scale.set(...s); q.castShadow = q.receiveShadow = true; G.add(q); return q; };
let shell = null;
function dome(L) {
  if (shell) return shell; const P = [], K = [], I = [], R = [], rings = [[-L, 0.06, 0.02, 0.015, 0.02], [-L * 0.85, 0.06, L * 0.56, 0.05, 0.03], [-L * 0.4, 0.06, L * 0.83, 0.105, 0.035], [L * 0.2, 0.06, L * 0.85, 0.11, 0.035], [L * 0.75, 0.06, L * 0.6, 0.065, 0.03], [L, 0.062, 0.03, 0.015, 0.02]], brown = C(0x7a6444), line = C(0x463725);
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 5; k++) { const f = k / 5, s = f * f * (3 - 2 * f); R.push(rings[i].map((v, j) => lerp(v, rings[i + 1][j], j ? s : f))); } R.push(rings.at(-1)); const n = 28;
  for (const [z, y, w, h, b] of R) for (let j = 0; j <= n; j++) { const a = j / n * 6.28319, s = Math.sin(a), c = Math.cos(a), u = Math.abs(((z / L * 2.4 + 9) % 1) - 0.5) * 2, v = Math.abs(((a * 1.6 + 0.3) % 1) - 0.5) * 2, g = Math.max(sm(0.74, 0.95, u), sm(0.78, 0.96, v)), q = 1 - 0.035 * g; P.push(w * Math.sign(c) * Math.pow(Math.abs(c), 0.85) * q, y + (s > 0 ? h * q : b) * s, z); const o = s < 0 ? C(0xb59c5e) : mix(brown, line, g * 0.85 + n3(c * w * 9, y, z * 9) * 0.2 + 0.25 * Math.sin(u * 14) * 0.3); K.push(o.r, o.g, o.b); }
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } const g = (shell = new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function tortoise() {
  const g = new THREE.Group(), L = 0.15, sk = 0x6b5f50, group = new THREE.Group(), body = new THREE.Group(); put(g, dome(L), null, plain(0.75), 0, 0, 0);
  const legs = []; for (const s of [-1, 1]) for (const z of [0.6, -0.6]) { const q = new THREE.Group(); q.position.set(s * L * 0.62, 0.06, z * L); put(q, SPH, sk, plain(0.85), s * 0.022, -0.026, 0, [0.024, 0.038, 0.028]); g.add(q); legs.push([q, s * z > 0 ? 0 : Math.PI]); }
  const h = new THREE.Group(); h.position.set(0, 0.07, L * 0.86); for (let i = 0; i < 4; i++) put(h, SPH, sk, plain(0.85), 0, i * 0.009, i * 0.018, [0.017, 0.0165, 0.018]); put(h, SPH, sk, plain(0.75), 0, 0.034, 0.078, [0.02, 0.018, 0.027]); for (const s of [-1, 1]) put(h, SPH, 0x050505, plain(0.1), s * 0.0165, 0.039, 0.088, [0.0045, 0.0045, 0.0045]); g.add(h); g.scale.setScalar(1.12); body.add(g); group.add(body); let ph = 0, low = 0, hide = 0;
  return { group, body, info: { kind: 'shell' }, groundH: null, update(dt, st) { const v = st.speed || 0; ph += dt * v * 34; low += ((st.pose === 'lie' ? 1 : 0) - low) * Math.min(1, dt * 4); hide += ((st.hide || st.pose === 'lie' ? 1 : 0) - hide) * Math.min(1, dt * 3); for (const [q, o] of legs) q.rotation.x = Math.sin(ph + o) * 0.6 * Math.min(1, v * 9); h.rotation.set(0.35 * (st.graze || 0) - 0.3 * (st.rear || 0), (st.lookY || 0) * 0.7, 0); h.position.z = L * (0.86 - 0.4 * hide); g.position.y = -0.03 * low; g.rotation.x = -0.3 * (st.rear || 0); }, dispose() { group.removeFromParent(); } };
}
