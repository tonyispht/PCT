// Water that is not a creek: a tap by the road, a stock tank, a piped spring, a cache of jugs. Built beside the trail (or signed, when it is down a side path) as you come near.
import * as THREE from 'three';
import { Kit, mats, sign } from './build.js';
import { pads } from './world.js';
import { rng } from './util.js';

export function makeWaterside({ scene, D, groundH, getS, getDir, points }) {
  const list = points.filter((e) => e.kind === 'water' && e.src !== 'stream' && e.src !== 'lake'), live = new Map();
  let wet = null; const water = () => (wet ||= new THREE.MeshStandardMaterial({ color: 0x2f4a48, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82 }));
  const at = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const pool = (G, r, x, y, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 26).rotateX(-Math.PI / 2), water()); m.position.set(x, y, z); G.add(m); };
  function rocks(K, R, n, r, x = 0, z = 0, c = 0x8f8a80) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * 0.3, s = 0.13 + R() * 0.16, g = new THREE.IcosahedronGeometry(s, 1); K.addM('stone', g, c, at(x + Math.cos(a) * r, 0.03, z + Math.sin(a) * r, R(), R() * 6, 0).multiply(new THREE.Matrix4().makeScale(1.2, 0.7, 1)).premultiply(K.frame)); } }
  const KINDS = {
    tap(K, G, R) { K.box('conc', 0xaaa498, 0.9, 0.08, 0.9, 0, 0.04, 0); K.board(0x8a7355, 1.05, 0.11, 0.11, at(0, 0.55, 0, 0, 0, Math.PI / 2)); K.cyl('metal', 0x8d9498, 0.018, 0.018, 0.85, 0.08, 0.46, 0, 8); K.cyl('metal', 0xb08d3f, 0.024, 0.024, 0.15, 0.15, 0.88, 0, 8, 0, Math.PI / 2); K.cyl('metal', 0x9a3b2f, 0.05, 0.05, 0.02, 0.1, 0.96, 0, 10); K.prop('bucket', 0.35, 0.08, 0.2, 1, 0.8); },
    tank(K, G, R, e, flow) {      // a round stock tank with a float valve and a trough of bees
      K.cyl('rib', 0x9aa39c, 1.5, 1.5, 1.35, 0, 0.67, -1.2, 26); K.cyl('paint', 0x3a403c, 1.44, 1.44, 0.02, 0, 1.3, -1.2, 26); if (flow) pool(G, 1.42, 0, 1.24, -1.2); K.box('conc', 0xa39c8c, 1.7, 0.42, 0.7, 0.2, 0.2, 0.75); K.box('paint', 0x2e3430, 1.5, 0.02, 0.5, 0.2, 0.415, 0.75); if (flow) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5).rotateX(-Math.PI / 2), water()); m.position.set(0.2, 0.4, 0.75); G.add(m); } K.cyl('metal', 0x6d5a48, 0.03, 0.03, 1.3, 0.2, 0.75, 0.1, 8, 0.9); rocks(K, R, 7, 2.0, 0, -0.6);
    },
    spring(K, G, R, e, flow) {      // a pipe out of the bank into a ring of stones
      rocks(K, R, 13, 0.62, 0, 0); rocks(K, R, 6, 0.95, 0.2, -0.75); K.cyl('metal', 0x6d655a, 0.028, 0.028, 0.75, 0, 0.36, -0.66, 10, Math.PI / 2 - 0.12); K.cyl('paint', 0x4a4238, 0.55, 0.6, 0.04, 0, 0.02, 0, 20); if (flow) { pool(G, 0.54, 0, 0.075, 0); const g = new THREE.CylinderGeometry(0.014, 0.022, 0.26, 8), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xcfe2e6, roughness: 0.1, transparent: true, opacity: 0.6 })); m.position.set(0, 0.2, -0.28); G.add(m); }
    },
    cache(K, G, R, e, flow) {      // wooden shelves of gallon jugs on a rope
      for (const x of [-0.9, 0.9]) K.board(0x8a7355, 1.4, 0.09, 0.09, at(x, 0.7, 0, 0, 0, Math.PI / 2)); for (const y of [0.25, 0.75]) K.board(0x9b835f, 1.95, 0.42, 0.035, at(0, y, 0, 0, 0, 0)); K.box('rib', 0x9aa39c, 2.2, 0.03, 0.8, 0, 1.42, 0, 0, 0.12);
      for (const y of [0.27, 0.77]) for (let i = 0; i < 9; i++) { if (!flow && R() < 0.65) continue; const x = -0.78 + i * 0.195, tip = !flow && R() < 0.5; K.cyl('cglass' in mats() && flow ? 'paint' : 'paint', flow ? 0xdfeaf0 : 0xc9ced0, 0.07, 0.078, 0.2, x, y + (tip ? 0.08 : 0.1), 0.02 + R() * 0.06, 10, tip ? 1.5 : 0); K.cyl('paint', 0x3a6fb0, 0.022, 0.022, 0.03, x, y + 0.23, 0.03, 8); }
    }
  };
  function build(e) {
    const P = D.pathPos(e.s, {}), a = D.pathPos(Math.max(0, e.s - 4), {}), b = D.pathPos(Math.min(D.TOTAL_M, e.s + 4), {}), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l, R = rng(Math.round(e.m * 100) + 3), d = getDir();
    const rise = (s) => groundH(P.x - fz * s * 3, P.z + fx * s * 3) - P.y, side = e.src === 'spring' ? (rise(1) >= rise(-1) ? 1 : -1) : Math.abs(rise(1)) <= Math.abs(rise(-1)) ? 1 : -1, G = new THREE.Group(), K = new Kit(Math.round(e.m * 10));
    if ((e.off || 0) > 60) {      // down a side path: a small sign at the turn-off
      const x = P.x - fz * side * 1.35, z = P.z + fx * side * 1.35; G.position.set(x, groundH(x, z), z); G.rotation.y = Math.atan2(-fx * d, -fz * d); K.board(0x8a7a64, 1.15, 0.08, 0.08, at(0, 0.5, 0, 0, 0, Math.PI / 2)); K.board(0x7b664c, 0.62, 0.19, 0.035, at(0, 0.95, 0.05, Math.PI / 2, 0, 0)); K.sign(sign([`WATER ${side * d > 0 ? '→' : '←'}`], '#7b664c', '#ead9ae', { plain: 1 }), 0.58, 0.16, 0, 0.95, 0.072);
    } else {
      const o = e.src === 'tank' ? 4.6 : 2.4, x = P.x - fz * side * o, z = P.z + fx * side * o, y = groundH(x, z); if (pads.some((q) => !q.clear && !q.shape && Math.hypot(q.x - x, q.z - z) < q.r * 0.6)) return null;
      G.position.set(x, y, z); G.rotation.y = Math.atan2(fz * side, -fx * side); (KINDS[e.src] || KINDS.spring)(K, G, R, e, e.runs ? e.runs() : 2);
    }
    K.build(mats(), G); scene.add(G); return { G };
  }
  const drop = (o) => { if (!o) return; scene.remove(o.G); o.G.traverse((m) => m.geometry?.dispose()); };
  return {
    reset() { for (const o of live.values()) drop(o); live.clear(); },
    tick() { const s = getS(); for (const e of list) { const q = Math.abs(e.s - s), o = live.get(e); if (o === undefined && q < 110) live.set(e, build(e)); else if (o !== undefined && q > 170) { drop(o); live.delete(e); } } }
  };
}
