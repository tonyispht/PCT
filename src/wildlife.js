// Ambient wildlife well off the trail: deer, elk, sheep, goats, cattle and a rare bear or cat that graze, look up and move off as you come close.
// Which ones, and where: HERDS in src/trail/fauna.js.
import * as THREE from 'three';
import * as B from './beast.js';
import { HERDS } from './trail/fauna.js';
import { clamp, lerp } from './util.js';

export function makeWildlife({ scene, camera, groundH, wetAt, seen }) {
  const herd = []; let next = 25, age = 0, fleeing = false, kindNow = '', reachNow = 85;
  function remove() { for (const a of herd) a.an.dispose(); herd.length = 0; fleeing = false; }
  // how each kind is made: i = which one in the group (the first is the bull, buck or ram), c = the season
  const MAKE = { deer: (i, c) => (i && c.fawns && Math.random() < 0.55 ? B.deer(false, true) : B.mule(!i && Math.random() < 0.45)), elk: (i) => B.elk(!i), pronghorn: (i) => B.pronghorn(!i), bighorn: (i) => B.bighorn(!i || Math.random() < 0.25), goat: (i) => B.goat(i > 1 && Math.random() < 0.5), bison: (i) => B.bison(i > 2 && Math.random() < 0.4), horse: () => B.horse(Math.floor(Math.random() * 5)), cow: () => B.cow(Math.floor(Math.random() * 4)), coyote: () => B.coyote(), wolf: (i) => B.wolf(i % 3 === 1), turkey: () => B.turkey(), bear: () => B.bear(), griz: (i) => B.grizzly(i > 0), lion: () => B.panther(), moose: (i) => B.moose(!i) };
  const SPEED = { bison: [5, 30], bear: [6.5, 26], griz: [7, 40], cow: [2.4, 9] };
  function spawn(heading, c, want) {
    let H = HERDS.find((h) => h[0] === want); if (!H) { const W = HERDS.map((h) => [h, h[4](c)]), tot = W.reduce((q, [, v]) => q + v, 0); if (tot < 0.05) return; let r = Math.random() * Math.max(tot, 0.9); for (const [h, v] of W) { r -= v; if (r < 0) { H = h; break; } } if (!H) return; }
    const [kind, lo, hi, reach] = H, n = lo + Math.floor(Math.random() * (hi - lo + 1)), far = reach * (c.open ? 1.6 : 1), fwd = (18 + Math.random() * 28) * far, side = (Math.random() < 0.5 ? -1 : 1) * (15 + Math.random() * 20) * far;
    const cx = camera.position.x - Math.sin(heading) * fwd + Math.cos(heading) * side, cz = camera.position.z - Math.cos(heading) * fwd - Math.sin(heading) * side, wide = 4 + n * 1.3;
    if (Math.abs(groundH(cx + 4, cz) - groundH(cx - 4, cz)) > (kind === 'goat' || kind === 'bighorn' ? 9 : 5) || wetAt?.(cx, cz)) return;
    for (let i = 0; i < n; i++) {
      const an = MAKE[kind](i, c), g = an.group, x = cx + (Math.random() - 0.5) * wide, z = cz + (Math.random() - 0.5) * wide; if (SPEED[an.info.kind]) [an.info.speed, an.info.alert] = SPEED[an.info.kind]; an.info.speed ||= 6; an.info.alert ||= 24;
      g.position.set(x, groundH(x, z), z); g.rotation.y = Math.random() * 6.28; scene.add(g);
      herd.push({ bird: /turkey|grouse/.test(kind), g, an, ph: Math.random() * 6, state: 'graze', t: 1 + Math.random() * 4, yaw: g.rotation.y, v: 0, head: 0.9, fx: 0, fz: 0 });
    }
    kindNow = kind; reachNow = 85 * far + 25;
    age = 0;
  }
  return {
    clear: remove,
    get count() { return herd.length; },
    near: (r) => herd.filter((a) => Math.hypot(a.g.position.x - camera.position.x, a.g.position.z - camera.position.z) < r),
    debugPlace(dist, side = 0, look = false) { for (const [i, a] of herd.entries()) { const h = camera.rotation.y; a.g.position.set(camera.position.x - Math.sin(h) * dist + Math.cos(h) * (side + i * 1.6), groundH(camera.position.x - Math.sin(h) * dist, camera.position.z - Math.cos(h) * dist), camera.position.z - Math.cos(h) * dist - Math.sin(h) * (side + i * 1.6)); a.g.rotation.y = h + 2.4; a.yaw = a.g.rotation.y; a.state = look ? 'look' : 'graze'; a.t = 99; } },
    get kind() { return herd.length ? kindNow : ''; }, force(heading, kind, c = {}) { remove(); spawn(heading, { mi: 1000, bio: 'meadow', open: true, dusk: 0, ...c }, kind || 'deer'); },
    update(dt, t, c) {
      const { heading, night, rainA, open, season, bio, walking } = c, cam = camera.position;
      next -= dt;
      const dusk = 1 + 0.8 * Math.exp(-((c.hour - 6.8) ** 2) / 3) + 0.8 * Math.exp(-((c.hour - 18.6) ** 2) / 3);
      if (!herd.length && next <= 0) {
        next = (40 + Math.random() * 80) / dusk;
        if (night < 0.7 && rainA < 0.4 && season.snow < 0.6) spawn(heading, { mi: c.mi, bio, open, dusk: dusk - 1, fawns: season.autumn < 0.3 && !season.snow });
      }
      if (!herd.length) return;
      age += dt;
      for (let i = herd.length - 1; i >= 0; i--) {
        const a = herd[i], d = a.an.info, dx = a.g.position.x - cam.x, dz = a.g.position.z - cam.z, dist = Math.hypot(dx, dz);
        if (a.state !== 'flee' && dist < d.alert) { a.state = 'alert'; a.t = 1.3 + Math.random() * 0.8; if (!a.told) { a.told = 1; seen?.(kindNow, herd.length); } if (dist < d.alert * 0.62 || (walking && dist < d.alert * 0.85)) { a.state = 'flee'; a.fx = dx / dist; a.fz = dz / dist; a.yaw = Math.atan2(a.fx, a.fz); fleeing = true; } }
        a.t -= dt;
        let speed = 0, headT = a.state === 'graze' ? 0.95 : -0.1;
        if (a.state === 'graze') { if (a.t <= 0) { a.state = 'look'; a.t = 1 + Math.random() * 1.5; } if (Math.random() < dt * 0.15) { a.yaw += (Math.random() - 0.5) * 1.5; } speed = Math.sin(t * 0.5 + a.ph) > 0.1 ? 0 : 0.3 + (d.kind === 'turkey' ? 0.15 : 0); }
        else if (a.state === 'look') { headT = -0.1; if (a.t <= 0) { a.state = 'graze'; a.t = 3 + Math.random() * 7; } }
        else if (a.state === 'alert') { if (a.t <= 0 && dist >= d.alert) a.state = 'graze'; }
        else if (a.state === 'flee') { speed = d.speed * (0.85 + 0.3 * Math.sin(a.ph * 0.3)); headT = 0.1; a.yaw += Math.atan2(Math.sin(Math.atan2(a.fx, a.fz) - a.yaw), Math.cos(Math.atan2(a.fx, a.fz) - a.yaw)) * Math.min(1, dt * 6); }
        a.v = lerp(a.v, speed, Math.min(1, dt * 4));
        const turn = Math.atan2(Math.sin(a.yaw - a.g.rotation.y), Math.cos(a.yaw - a.g.rotation.y));
        a.g.rotation.y += turn * Math.min(1, dt * (a.state === 'flee' ? 8 : 3));
        a.g.position.x += Math.sin(a.g.rotation.y) * a.v * dt; a.g.position.z += Math.cos(a.g.rotation.y) * a.v * dt;
        const gy = groundH(a.g.position.x, a.g.position.z); a.g.position.y += (gy - a.g.position.y) * Math.min(1, dt * 10);
        const cy = Math.atan2(-dx, -dz) - a.g.rotation.y;
        a.an.update(dt, { speed: a.v / a.g.scale.x, graze: a.state === 'graze' && a.v < 0.6 ? (d.kind === 'turkey' ? 0.9 : 1) : 0, alert: a.state === 'alert' || a.state === 'look' ? 1 : 0, lookY: a.state === 'alert' ? Math.atan2(Math.sin(cy), Math.cos(cy)) : a.state === 'look' ? Math.sin(t * 0.8 + a.ph) * 0.9 : 0, tailUp: a.state === 'flee' && d.kind === 'deer' ? 2.3 : d.kind === 'deer' ? 0 : 0.1, wag: a.state === 'alert' && d.kind === 'deer' ? 0.5 : 0 }, dist);
        if (dist > reachNow || age > 160) { a.an.dispose(); herd.splice(i, 1); }
      }
      if (!herd.length) { fleeing = false; next = 30 + Math.random() * 60; }
    }
  };
}
