// Recognisable places along the trail, set at their real miles. Which places, and how each is built, is in src/trail/sites.js.
import * as THREE from 'three';
import * as D from './data.js';
import { groundH, pads } from './world.js';
import { rng, smooth } from './util.js';
import { SITES, BUILD } from './trail/sites.js';
export { SITES };

export function buildSite(scene, W, site, dir = 1) {
  const s = Math.min(Math.max(site.m * D.MI, 4), D.TOTAL_M);
  const p = D.pathPos(s, {}), a = D.pathPos(Math.max(0, s - 6), {}), b = D.pathPos(Math.min(D.TOTAL_M, s + 6), {});
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / L, fz = (b.z - a.z) / L;
  // local +z is up the trail, local +x is whichever side falls away (the group is mirrored to suit)
  const drop = (k) => D.demNear(D.latOf(p.z - fx * k * 60), D.lonOf(p.x + fz * k * 60));
  const side = drop(1) <= drop(-1) ? 1 : -1;
  const G = new THREE.Group(); G.position.set(p.x, 0, p.z); G.rotation.y = Math.atan2(fx, fz); G.scale.x = side;
  const toWorld = (x, z) => [p.x + fz * side * x + fx * z, p.z - fx * side * x + fz * z];
  const mine = [];
  const ctx = {
    G, s, W, dir, side, site, scene, M: W.M, rock: W.M.rock, ticks: [], R: rng(Math.round(site.m * 7) + 99), animals: [], glows: [],
    h: (x, z) => groundH(...toWorld(x, z)), gy: groundH,
    local: (wx, wz) => { const dx = wx - p.x, dz = wz - p.z; return [(dx * fz - dz * fx) * side, dx * fx + dz * fz]; }, world: toWorld,
    // a point beside the real tread, `off` metres further up the trail
    trail: (off, lat) => {
      const q = D.pathPos(s + off, {}), r = D.pathPos(s + off + 3, {}), l = Math.hypot(r.x - q.x, r.z - q.z) || 1;
      const wx = q.x - (r.z - q.z) / l * lat - p.x, wz = q.z + (r.x - q.x) / l * lat - p.z;
      return [(wx * fz - wz * fx) * side, wx * fx + wz * fz];
    },
    // cut the ground away beyond local x0, to `depth` metres, for `half` metres either side of zc
    carve: (x0, zc, half, depth) => {
      const carve = (wx, wz) => {
        const dx = wx - p.x, dz = wz - p.z, x = (dx * fz - dz * fx) * side, z = dx * fx + dz * fz;
        if (x < x0 || x > 140 || Math.abs(z - zc) > half + 8) return 0;
        return depth * smooth(x0, x0 + 3.5, x) * (1 - smooth(80, 140, x)) * (1 - smooth(half - 6, half + 8, Math.abs(z - zc)));
      };
      const pad = { x: p.x, z: p.z, y: 0, r: -999, carve }; pads.push(pad); mine.push(pad);
    },
    cleanup: [],
    pad: (pad) => { pads.push(pad); mine.push(pad); },
    flat: (x, z, r, y) => { const [wx, wz] = toWorld(x, z); const pad = { x: wx, z: wz, y, r }; pads.push(pad); mine.push(pad); return y; },
    clear: (x, z, r) => { const [wx, wz] = toWorld(x, z); const pad = { x: wx, z: wz, y: 0, r, clear: true }; pads.push(pad); mine.push(pad); }
  };
  BUILD[site.kind](ctx);
  G.traverse((o) => { if (o.userData.text) o.scale.x = side; });    // keep lettering readable when mirrored
  scene.add(G);
  if (mine.length) W.refresh(mine);
  return {
    site, s, G,
    tick(t, night) {
      for (const n of ctx.animals) if (n.userData.graze) n.rotation.x = 1.35 + Math.sin(t * 0.55 + n.userData.p) * 0.28; else n.rotation.x = Math.sin(t * 0.4 + n.userData.p) * 0.12;
      for (const m of ctx.glows) m.emissiveIntensity = night * 2;
      for (const f of ctx.ticks) f(t);
    },
    dispose() {
      for (const f of ctx.cleanup) { try { f(); } catch (e) {} }
      scene.remove(G); G.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      for (const q of mine) { const i = pads.indexOf(q); if (i >= 0) pads.splice(i, 1); }
      if (mine.length) W.refresh(mine);                 // the ground shape changed back: rebuild the terrain so it matches groundH
    }
  };
}
