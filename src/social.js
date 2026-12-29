// Life at a camp: hikers standing round the fire and tents pitched on the level ground.
// Evenings are busy (how busy depends on the season: TRAIL.crowd), midday is quiet. Everyone is built lazily, one person per frame.
import * as THREE from 'three';
import { hiker, built, spare } from './people/crowd.js';
import { Kit, tentAt, mats } from './build.js';
import { seatLog } from './sitting.js';
import { holdUke } from './ukulele.js';
import { CHAT, FIRE_NAMES, TALKS } from './trail/folk.js';

const rng = (seed) => { let s = (seed * 9301 + 49297) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const TENT_COLORS = [0x3d6b4f, 0xc8742a, 0x3b5f8a, 0x8a3b3b, 0x6b6b3b, 0x7a4f8a, 0xd9b53a, 0x4a4a52];
export const isEvening = (h) => h >= 16.5 || h < 8;
export { CHAT };
const pickN = (n) => { const a = [...FIRE_NAMES].sort(() => Math.random() - 0.5); return a.slice(0, n); };
// returns [[speaker, line], ...] for one conversation
export function fireTalk() {
  const [a, b, c] = pickN(3), t = TALKS[Math.floor(Math.random() * TALKS.length)];
  const nm = { A: a, B: b, C: c };
  return t.map(([w, line]) => [nm[w], line.replace(/\bB\b/g, b).replace(/\bC\b/g, c)]);
}

let lit = null;                                             // tents with somebody awake inside glow after dark
function tent(color, R) {
  const g = new THREE.Group(), K = new Kit(Math.floor(R() * 1e6)); K.frame.identity(); tentAt(K, color, R() < 0.35 ? 1 : 0); lit ||= mats().tent.clone(); lit.onBeforeCompile = mats().tent.onBeforeCompile; lit.customProgramCacheKey = mats().tent.customProgramCacheKey;
  K.build(R() < 0.45 ? { ...mats(), tent: lit } : mats(), g); return g;
}

// shelter: the object buildShelter returned; hour: time of day; groundH: terrain height; seed: for variety
export function makeSocial(scene, shelter, hour, groundH, seed = 1, friends = [], tune = null, crowd = 0.5) {
  const R = rng(Math.round(shelter.data.m * 10) + seed * 17), eve = isEvening(hour), G = shelter.G;
  const group = new THREE.Group(); scene.add(group);
  const world = (x, y, z) => G.localToWorld(new THREE.Vector3(x, y, z));
  G.updateMatrixWorld(true);
  const fireL = shelter.fire.position, yawG = G.rotation.y, dm = shelter.dims || { W2: 6, Dp: 4, off: 10, r: 12 };
  const own = shelter.style === 'own', full = crowd * (dm.wide ? 1.25 : 1), nPeople = own ? 0 : eve ? Math.round(full * (2 + R() * 6)) : Math.floor(R() * (0.6 + full * 2.4)), nTents = own ? 0 : eve ? nPeople + Math.floor(R() * (1 + full * 2.5)) : Math.floor(R() * (0.5 + full * 2));
  // tents all round the shelter: sides and back, plus the open ground between the yard and the trail, never on the trail itself
  const hw = dm.W2 / 2, hd = dm.Dp / 2, R0 = dm.r + 2;
  const keep = [[fireL.x, fireL.z, 3.2], [-3.1, -1.5, 2.6], [3.3, -0.4, 1.7], ...(dm.wide ? [[-2.5, 1.5, 2.4], [4.6, -1.6, 2.4], [7.4, -5.2, 3.2]] : [])];          // fire, your own tent, bear box, tables and toilet
  const inShelter = (x, z) => Math.abs(x) < hw + 1.2 && z > -hd - 1.6 && z < hd + 1.0;
  const tents = [], placed = [];
  for (let k = 0, tries = 0; k < nTents && tries < 400; tries++) {
    const lx = (R() * 2 - 1) * R0, lz = -R0 + R() * (R0 + dm.off - 5.5);
    if (Math.hypot(lx, lz) > R0 || lz > dm.off - 5.5 || inShelter(lx, lz)) continue;
    if (keep.some(([x, z, r]) => Math.hypot(x - lx, z - lz) < r)) continue;
    if (placed.some(([x, z]) => Math.hypot(x - lx, z - lz) < 3.5)) continue;
    const w = world(lx, 0, lz), gy = groundH(w.x, w.z);
    if (Math.abs(gy - G.position.y) > 0.75) continue;                      // not on a slope
    placed.push([lx, lz]);
    const tt = tent(TENT_COLORS[Math.floor(R() * TENT_COLORS.length)], R);
    tt.position.set(w.x, gy, w.z); tt.rotation.y = yawG + Math.atan2(-lx, -lz) + (R() - 0.5) * 1.4; group.add(tt);
    tt.userData.door = world(lx + Math.sin(tt.rotation.y - yawG) * 1.6, 0, lz + Math.cos(tt.rotation.y - yawG) * 1.6);
    tents.push(tt); k++;
  }
  // people, in a ring round the fire facing it; each has a bedtime, goes to their own tent and is gone until morning
  const queue = []; let cool = 0;
  for (let i = 0; i < nPeople; i++) {
    const a = (i / nPeople) * Math.PI * 2 + R() * 0.5, r = 1.5 + R() * 0.5, lx = fireL.x + Math.cos(a) * r, lz = fireL.z + Math.sin(a) * r;
    queue.push({ id: 20 + Math.floor(R() * 40), lx, lz, face: Math.atan2(fireL.x - lx, fireL.z - lz), phase: R() * 6.28, bed: 19.6 + R() * 4.4, wake: 30.2 + R() * 1.3, tent: i < tents.length ? tents[i] : null });
  }
  friends.forEach((id, i) => { const a = 0.7 + i * 1.3, lx = fireL.x + Math.cos(a) * 2.15, lz = fireL.z + Math.sin(a) * 2.15; queue.unshift({ id, lx, lz, face: Math.atan2(fireL.x - lx, fireL.z - lz), phase: R() * 6.28, bed: 21.5, wake: 30.2, tent: tents[tents.length - 1 - i] || null }); });     // your tramily
  // some evenings somebody has carried a ukulele all this way (Biscuit always has)
  const lute = eve ? queue.find((q) => q.id === 'biscuit') || (queue.length > 2 && R() < 0.45 ? queue[Math.floor(R() * queue.length)] : null) : null; if (lute) { lute.uke = true; lute.next = 4 + R() * 8; lute.bed = Math.max(lute.bed, 21.6); }
  const people = [];
  const evOf = (h) => (h >= 12 ? h : h + 24);                               // hours since noon, so midnight is 24
  return {
    group, tents, people, count: nPeople, eve,
    uke: () => people.some((o) => o.uke && o.state === 'fire'), encore() { for (const o of people) if (o.uke) o.next = 0; },
    tick(dt, t, night, hour = 20) {
      if (queue.length && (cool -= dt) <= 0) {                           // somebody already made is free to place; making a new one takes a moment, so those are spaced out
        const q = queue.shift();
        try {
          if (!built(q.id)) { const f = typeof q.id === 'number' ? spare() : null; if (f !== null) q.id = f; else cool = 1.6; }
          const p = hiker(q.id); if (people.some((x) => x.p === p)) return;
          const w = world(q.lx, 0, q.lz); p.group.position.set(w.x, groundH(w.x, w.z), w.z); p.group.rotation.y = yawG + q.face; group.add(p.group);
          const o = { p, ...q, home: { x: w.x, z: w.z }, state: 'fire' }; o.sits = o.uke || Math.sin(o.phase * 7.3) > -0.88;          // most sit on a log, a few stand
          if (o.sits) { o.log = seatLog(group, { x: w.x, y: groundH(w.x, w.z), z: w.z, yaw: yawG + o.face }, p.height); p.gait.sit = 1; }
          if (eve && evOf(hour) >= o.bed && evOf(hour) < o.wake) { o.state = 'bed'; p.group.visible = false; }
          people.push(o);
        } catch (e) { console.warn('camp hiker', e); }
      }
      const ev = evOf(hour);
      for (const o of people) {
        const want = eve && ev >= o.bed && ev < o.wake ? 'bed' : 'fire', g = o.p.group;
        const bedAt = o.tent ? o.tent.userData.door : world(0, 0, 0);
        if (want === 'bed' && (o.state === 'fire' || o.state === 'toFire')) o.state = 'toBed';
        if (want === 'fire' && (o.state === 'bed' || o.state === 'toBed')) {
          if (o.state === 'bed') { g.position.set(bedAt.x, groundH(bedAt.x, bedAt.z), bedAt.z); g.visible = true; }
          o.state = 'toFire';
        }
        if (o.state === 'bed') continue;
        let v = 0;
        if (o.state === 'toBed' || o.state === 'toFire') {
          const tx = o.state === 'toBed' ? bedAt.x : o.home.x, tz = o.state === 'toBed' ? bedAt.z : o.home.z;
          const dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
          if (d < 0.35) {
            if (o.state === 'toBed') { o.state = 'bed'; g.visible = false; continue; }
            o.state = 'fire'; g.rotation.y = yawG + o.face;
          } else {
            v = 1.35; g.rotation.y = Math.atan2(dx, dz);
            const st = Math.min(d, v * dt); g.position.x += dx / d * st; g.position.z += dz / d * st; g.position.y = groundH(g.position.x, g.position.z);
          }
        }
        const plays = !!o.uke && !v && o.state === 'fire'; if (plays && tune && (o.next -= dt) <= 0) { const sec = tune(g.position); o.next = sec ? sec + 6 + Math.random() * 16 : 3; }
        o.p.stow(true); o.p.update(dt, { play: plays ? 1 : 0, sit: o.sits && !v && o.state === 'fire' ? 1 : 0, speed: v, load: v ? 0.3 : 0, talk: !v && Math.sin(t * 0.7 + o.phase) > 0.4 }); if (o.uke) holdUke(o.p, plays);
      }
      if (lit) lit.emissiveIntensity = night * (hour > 22.6 || hour < 5 ? 0.03 : 0.55);
    },
    dispose() {
      for (const o of people) { o.p.stow(false); o.p.gait.sit = 0; holdUke(o.p, false); o.log?.dispose(); o.p.group.removeFromParent(); }              // the people are cached for reuse
      for (const tt of tents) tt.traverse((o) => o.geometry?.dispose());
      scene.remove(group);
    }
  };
}
