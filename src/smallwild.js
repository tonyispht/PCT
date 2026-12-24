// Small animals living beside the trail: squirrels that race up a tree, marmots and pikas in the rocks, jackrabbits, snakes sunning on the path, lizards, a tortoise,
// frogs by the creeks and toads out in the rain. One or two at a time, where and when you would really see them. They are shy and never stop anybody. Tap one to meet it (src/wildmeet.js): only a foolish choice gets you hurt.
import * as THREE from 'three';
import { Critter, KINDS } from './menagerie.js';
import { SMALL, FROGS, MARMOT } from './trail/fauna.js';
import { clamp, smooth } from './util.js';

const FACT = { rattler: 'give it plenty of room and it will do the same', gopher: 'harmless; it shakes its tail and hopes you take it for a rattlesnake', garter: 'harmless; it eats slugs and tadpoles', king: 'harmless to you, and it eats rattlesnakes', mtnking: 'harmless: the red, black and cream bands are all bluff', chorus: 'an inch and a half long, and louder than you would believe', toad: 'it walks more than it hops', fencelizard: 'the males do push-ups to show off their blue bellies', sideblotch: 'the commonest lizard in the desert', horned: 'it can squirt blood from its eyes. It would rather not', skink: 'only the young ones have the blue tail', rabbit: 'frozen still, hoping you did not notice', jack: 'forty miles an hour, and those ears are its radiator', hare: 'white in winter, brown in summer', squirrel: 'the oaks are planted by forgetful squirrels', redsquirrel: 'small, loud, and this is its tree', mantled: 'not a chipmunk: no stripes on its face', chipmunk: 'the stripes run right across its cheeks', marmot: 'it sleeps eight months of the year and eats boots the other four', pika: 'it makes hay all summer and lives under the snow', grouse: 'it waits until you are almost on top of it', tortoise: 'it may be older than you. Never pick it up: it can lose all its water' };
const SPEED = { squirrel: 3.6, redsquirrel: 3.8, mantled: 3.0, chipmunk: 3.6, marmot: 2.4, pika: 2.8, rabbit: 5.6, jack: 9, hare: 6.4, grouse: 5, chorus: 0.9, toad: 0.45, fencelizard: 2.1, sideblotch: 2.4, horned: 0.8, skink: 2.3, tortoise: 0.09 }, SHY = { squirrel: 7.5, redsquirrel: 6.5, mantled: 3.6, chipmunk: 4.5, marmot: 4.2, pika: 5, rabbit: 7, jack: 11, hare: 8, grouse: 2.6, chorus: 2.4, toad: 1.6, fencelizard: 3.2, sideblotch: 3.4, horned: 1.7, skink: 3, tortoise: 0 };

// X: { scene, camera, world, creeks, drawnH, audio, path(ahead) -> { x, z, fx, fz } or null, saw(kind, fact) }
export function makeSmallWild(X) {
  const live = [], V = new THREE.Vector3(); let next = 7, last = '';
  // who could be about here and now, each with how likely it is (src/trail/fauna.js). c: { mi, bio, month (0-11.99), hour, night, rain, temp, open, snow, high }
  function who(c) {
    const day = 1 - c.night, low = Math.exp(-((c.hour - 6.6) ** 2) / 2.4) + Math.exp(-((c.hour - 19) ** 2) / 2.6), dryAir = 1 - clamp(c.rain * 1.5, 0, 1), warm = smooth(56, 66, c.temp) * (1 - smooth(98, 108, c.temp) * 0.7), out = c.month > 2.6 && c.month < 10.2 ? 1 : 0;
    const w = SMALL(c, { day, low, warm, dryAir, out }), wet = c.month > 2.4 && c.month < 9.8 ? smooth(42, 54, c.temp) : 0; w.toad = wet * Math.max(c.night * 0.7, clamp(c.rain * 1.6, 0, 1), low * 0.3); w.creek = wet * 2.2; return w;
  }
  function pick(w) { let t = 0; for (const k in w) if (k !== last) t += w[k]; let r = Math.random() * Math.max(t, 0.35); for (const k in w) { if (k === last) continue; r -= w[k]; if (r <= 0) return k; } return null; }
  function add(kind, x, z, yaw, o = {}) { const c = new Critter(kind, o.look); X.scene.add(c.group); const a = { kind, c, x, z, yaw, v: 0, t: 1 + Math.random() * 3, mode: 'idle', age: 0, ph: Math.random() * 9, snake: KINDS[kind].g === 'snake', ...o }; live.push(a); step(a, 0.001, 99, 0, 0); return a; }
  function spawn(c) {
    const w = who(c); let k = pick(w); if (!k) return false; const side = Math.random() < 0.5 ? -1 : 1, p = X.path(13 + Math.random() * 9); if (!p) return false; const at = (r) => [p.x - p.fz * r * side, p.z + p.fx * r * side], fwd = Math.atan2(p.fx, p.fz);
    if (k === 'creek') { let b = null; for (let a = 9; a < 34; a += 1.5) { const q = X.path(a), d = q && X.creeks.nearest(q.x, q.z).dist; if (d < 9 && (!b || d < b.d)) b = { d, q }; } if (!b) return false; let s = null; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = 1.5 + Math.random() * 5, x = b.q.x + Math.cos(a) * r, z = b.q.z + Math.sin(a) * r, d = X.creeks.nearest(x, z).dist; if (d > 1.1 && d < 2.3) { s = [x, z]; break; } } if (!s) return false; k = Math.random() < 0.72 ? FROGS[0] : FROGS[1]; last = 'creek'; add(k, s[0], s[1], Math.random() * 6.28, { creek: true }); return true; }
    last = k;
    if (k === 'squirrel' || k === 'redsquirrel') { const q = at(3.5 + Math.random() * 4), T = X.world.trunkNear(q[0], q[1], 9, Math.floor(Math.random() * 3)); if (!T || T.r < 0.09) return false; const a = Math.random() * 6.28, r = T.r + 1 + Math.random() * 2.2; add(k, T.x + Math.cos(a) * r, T.z + Math.sin(a) * r, Math.random() * 6.28, { tree: T }); }
    else if (k === 'tortoise') { const q = at(1.2 + Math.random() * 1.6); add(k, q[0], q[1], Math.random() * 6.28, { brave: 0 }); }
    else if (/marmot|pika|mantled|chipmunk|grouse/.test(k)) { const q = at(1.4 + Math.random() * 3.4); add(k, q[0], q[1], Math.random() * 6.28, { look: k === 'marmot' ? MARMOT(c.mi) : '' }); }
    else if (/rabbit|jack|hare/.test(k)) { const q = at(1.5 + Math.random() * 3.5); add(k, q[0], q[1], fwd + side * (0.6 + Math.random() * 1.6), { look: c.month > 3.4 && c.month < 10.4 ? 'summer' : '' }); }
    else if (KINDS[k].g === 'snake') { const cross = Math.random() < 0.55, q = at(cross ? 2.6 : 0.4 + Math.random() * 0.7), b = add(k, q[0], q[1], cross ? fwd + side * Math.PI / 2 : fwd + (Math.random() - 0.5) * 2.4); b.cross = cross; b.away = side; b.fwd = fwd; if (!cross && Math.random() < 0.4) b.c.pose = 'lie'; }
    else { const q = at(0.5 + Math.random() * 0.9); add(k, q[0], q[1], Math.random() * 6.28); }
    return true;
  }
  function rid(a) { a.c.dispose(); const i = live.indexOf(a); if (i >= 0) live.splice(i, 1); }
  const voice = (a, d, k = 1, s = KINDS[a.kind].snd) => { const cam = X.camera, r = cam.rotation.y, dx = a.x - cam.position.x, dz = a.z - cam.position.z, l = Math.hypot(dx, dz) || 1; X.audio.animal(s[0], s[1], s[2] * k * Math.min(1, 7 / (5 + d)), clamp((dx * Math.cos(r) - dz * Math.sin(r)) / l, -0.9, 0.9), Math.min(1, d / 80)); };
  const turn = (a, to, dt, r) => { a.yaw += Math.atan2(Math.sin(to - a.yaw), Math.cos(to - a.yaw)) * Math.min(1, dt * r); };
  // one animal, one moment. d: metres to you, (dx, dz) from you to it
  function step(a, dt, d, dx, dz) {
    const K = a.kind, away = Math.atan2(dx, dz); a.t -= dt; a.age += dt; let want = 0, look = null;
    if (a.mode === 'climb') {                                                  // up the trunk, round the far side, and gone into the crown
      const T = a.tree; const run = a.up < 1.7 || a.wait <= 0; if (run) a.up += dt * 1.9; else a.wait -= dt; a.ang += (run ? 0.55 : 0) * dt * a.spin; const taper = T.r * (1 - 0.35 * clamp(a.up / T.h, 0, 1)) + 0.012, x = T.x + Math.cos(a.ang) * taper, z = T.z + Math.sin(a.ang) * taper, g = a.c.group; g.position.set(x, T.y + 0.25 + a.up, z); g.rotation.set(-Math.PI / 2, Math.atan2(T.x - x, T.z - z), 0, 'YXZ'); if (!run && !a.said) { a.said = 1; voice(a, d, 0.9); a.c.act('call'); }
      a.c.pose = 'stand'; a.c.update(dt, run ? 1.9 : 0, d, 0); if (a.up > Math.min(9, T.h * 0.62)) return false; return true;
    }
    if (a.snake) {
      const go = a.mode === 'go'; if (!go && d < (a.cross ? 11 : 3.4)) { a.mode = 'go'; a.c.pose = 'stand'; if (!a.cross) { a.yaw0 = a.fwd - a.away * Math.PI / 2; } if (K === 'rattler' && d < 6) { voice(a, d); a.c.act('call'); } else if (d < 4 && Math.random() < 0.3) voice(a, d, 0.7); }
      if (go) { want = d < 2.5 ? 0.85 : 0.42; if (!a.cross) turn(a, a.yaw0, dt, 1.6); else if (a.age > 0) turn(a, a.yaw + Math.sin(a.age * 0.8 + a.ph) * 0.3, dt, 0.8); }
    } else if (a.mode === 'go') {
      want = SPEED[K]; if (a.tree) { const T = a.tree, tx = T.x - a.x, tz = T.z - a.z, L = Math.hypot(tx, tz); turn(a, Math.atan2(tx, tz), dt, 9); if (L < T.r + 0.14) { a.mode = 'climb'; a.up = 0; a.wait = 1.6 + Math.random() * 1.6; a.ang = Math.atan2(a.z - T.z, a.x - T.x); a.spin = Math.random() < 0.5 ? -1 : 1; } }
      else if (a.creek) { const e = 0.5, n = X.creeks.nearest, D = (x, z) => n(x, z).dist, gx = D(a.x - e, a.z) - D(a.x + e, a.z), gz = D(a.x, a.z - e) - D(a.x, a.z + e); turn(a, Math.atan2(gx, gz), dt, 6); if (D(a.x, a.z) < 0.35) { X.plop?.(a.x, a.z, d); return false; } }
      else { const zig = /rabbit|jack|hare/.test(K) ? Math.sin(a.age * 5 + a.ph) * 0.75 : K === 'toad' ? 0 : Math.sin(a.age * 9 + a.ph) * 0.5; turn(a, away + zig, dt, 7); if (/lizard|skink|toad|sideblotch|horned|mantled|marmot/.test(K) && d > SHY[K] * 2.2) { a.mode = 'idle'; a.t = 2; } }
    } else {
      if (d < SHY[K] * (a.brave || 1)) { if (!a.froze) { a.froze = 1; a.t = /rabbit|jack|hare/.test(K) ? 0.9 + Math.random() : 0.25; a.c.pose = 'stand'; if (/rabbit|jack|hare/.test(K)) { voice(a, d); } } else if (a.t <= 0) { a.mode = 'go'; if (/lizard|skink|squirrel|mantled|chipmunk|sideblotch|horned/.test(K)) voice(a, d, 0.7, ['arustle', K.includes('squirrel') ? 0.95 : 1.2, 0.5]); if (/marmot|pika|grouse/.test(K)) { voice(a, d); a.c.act('call'); } } look = Math.atan2(Math.sin(away + Math.PI - a.yaw), Math.cos(away + Math.PI - a.yaw)); }
      else if (a.t <= 0) { a.t = 1.5 + Math.random() * 3.5; const r = Math.random(), P = KINDS[K].poses, calls = /chorus|toad|squirrel|marmot|pika|chipmunk/.test(K); a.froze = 0; if (calls && r < 0.3 && d < 40) { a.c.act('call'); voice(a, d, K === 'toad' ? 0.5 : 0.75); a.t = 3; a.c.pose = 'stand'; } else if (r < 0.55) { a.c.pose = 'stand'; a.walk = 0.5 + Math.random(); a.yaw += (Math.random() - 0.5) * 2; } else a.c.pose = P[Math.floor(Math.random() * P.length)]; }
      if (a.walk > 0) { a.walk -= dt; want = K === 'tortoise' ? 0.09 : /toad|chorus|horned/.test(K) ? 0.3 : 0.55; }
    }
    a.v += (want - a.v) * Math.min(1, dt * 5); const nx = a.x + Math.sin(a.yaw) * a.v * dt, nz = a.z + Math.cos(a.yaw) * a.v * dt; if (a.mode === 'idle' && a.creek && X.creeks.nearest(nx, nz).dist < 1) a.yaw += dt * 4; else { a.x = nx; a.z = nz; }
    a.c.put(a.x, a.z, a.yaw, X.drawnH); a.c.update(dt, a.v, d, look === null ? null : clamp(look, -1.1, 1.1)); return d < 48 && a.age < 100;
  }
  return {
    path: X.path, saw: X.saw,
    live, who, add, clear() { while (live.length) rid(live[0]); next = 5; },
    // you: { x, z }; c as in who(); on: may new ones appear
    update(dt, you, c, on) {
      if (on && (next -= dt) <= 0) { next = 4; if (live.length < 2 && spawn(c)) next = 14 + Math.random() * 26; }
      for (const a of [...live]) { const dx = a.x - you.x, dz = a.z - you.z, d = Math.hypot(dx, dz); if (!step(a, dt, d, dx, dz)) { rid(a); continue; } if (!a.told && d < 9 && on) { V.copy(a.c.group.position).project(X.camera); if (V.z < 1 && Math.abs(V.x) < 0.9 && Math.abs(V.y) < 0.9 && X.saw(a.kind, FACT[a.kind])) a.told = 1; } }
    }
  };
}
