// Recorded nature (CC0, freesound.org; list and credits in assets/snd/credits.json, made by tools/foundry/sounds.py; the western birds and marmots are synthesised by tools/foundry/calls.py).
// Beds loop without a seam; calls are single animals placed somewhere in the woods around you, chosen by month, hour, latitude and kind of forest.
// Files load only when they are needed. Until one has loaded, audio.js plays its own synthesised version.
import { file, smooth, clamp } from './util.js';
import { CALLS as calls, BEDS as beds0, LOUD, RATE } from './trail/sounds.js';

const month = (m, a, b, f = 0.6) => { const d = (x, y) => ((x - y) % 12 + 12) % 12; const len = d(b, a), x = d(m, a); return x <= len ? Math.min(1, x / f, (len - x) / f + 0.001) : 0; };       // 1 inside [a, b] (months, 0 = January), wrapping round the year
const near = (h, c, w) => Math.exp(-(((h - c + 36) % 24 - 12) ** 2) / (2 * w * w));
const day = (e) => (1 - e.night), dawn = (e) => near(e.hour, e.rise + 0.3, 0.9), dusk = (e) => near(e.hour, e.set - 0.2, 0.8), warm = (e) => smooth(44, 58, e.temp), dry = (e) => 1 - clamp(e.rain * 1.6, 0, 1), between = (e, ...R) => (R.some(([a, b]) => e.mi > a && e.mi < b) ? 1 : 0);
// which creatures call and what lies under them comes from the trail (src/trail/sounds.js)
const KIT = { month, near, day, dawn, dusk, warm, dry, between, smooth }, CALLS = calls(KIT), BEDS = beds0(KIT);
const STEPS = { leaf: ['stepleaf', 1.0], gravel: ['stepgravel', 0.55], snow: ['stepsnow', 0.8] };

export function makeSounds(ctx, out) {
  const buf = new Map(), wait = new Map(), beds = {}; let next = 3, last = '', credits = null;
  const bus = ctx.createGain(); bus.connect(out);
  // a short woodland echo for anything calling from a distance
  const rv = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 1.3, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / ctx.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.3 * t); d[i] = lp * Math.exp(-t * 4.2) * (t < 0.02 ? 0 : 1); } } rv.buffer = ir; const rg = ctx.createGain(); rg.gain.value = 0.8; rv.connect(rg).connect(bus);
  function load(n) { if (buf.has(n)) return buf.get(n); if ((wait.get(n) || 0) > performance.now()) return null; wait.set(n, performance.now() + 60000); fetch(file(`assets/snd/${n}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((a) => ctx.decodeAudioData(a)).then((b) => { buf.set(n, BEDS[n] ? seamless(b) : b); if (buf.size > 22) for (const k of buf.keys()) if (CALLS[k] && k !== n) { buf.delete(k); wait.delete(k); break; } }).catch(() => {}); return null; }
  function seamless(b) { const sr = b.sampleRate, f = Math.min(Math.floor(sr * 1.6), b.length >> 2), n = b.length - f - Math.floor(sr * 0.06), r = ctx.createBuffer(b.numberOfChannels, n, sr); for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = r.getChannelData(c), o = Math.floor(sr * 0.05); for (let i = 0; i < n; i++) d[i] = s[i + o]; for (let i = 0; i < f; i++) { const k = i / f; d[i] = s[i + o] * Math.sqrt(k) + s[Math.min(s.length - 1, i + n + o)] * Math.sqrt(1 - k); } } return r; }
  setTimeout(() => load('stepleaf'), 50);
  function call(n, e) {
    const b = load(n); if (!b) return false; const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, w = ctx.createGain(), far = Math.random(); s.buffer = b; s.playbackRate.value = (RATE[n] || 1) * (0.97 + Math.random() * 0.06); f.type = 'lowpass'; f.frequency.value = 9500 - far * 5500; g.gain.value = (LOUD[n] || 0.7) * (0.5 - far * 0.33) * (1 - 0.5 * e.gust); w.gain.value = 0.12 + far * 0.35;
    s.connect(f).connect(g); if (p) { p.pan.value = Math.random() * 1.7 - 0.85; g.connect(p).connect(bus); } else g.connect(bus); g.connect(w).connect(rv); s.start(); return true;
  }
  return {
    has: (n) => buf.has(n), odds: (e) => Object.fromEntries([...Object.entries(CALLS), ...Object.entries(BEDS)].map(([k, f]) => [k, +f(e).toFixed(2)]).filter((x) => x[1] > 0.02)), get playing() { return Object.keys(beds); }, get loaded() { return [...buf.keys()]; },
    // an animal nearby (animal mode): waits for its recording the first time. vol 0..1, pan -1..1, far 0..1
    animal(n, rate = 1, vol = 1, pan = 0, far = 0, tries = 12) { const b = load(n); if (!b) { if (tries) setTimeout(() => this.animal(n, rate, vol, pan, far, tries - 1), 250); return false; } const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, w = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); f.type = 'lowpass'; f.frequency.value = 14000 - far * 11000; g.gain.value = vol; w.gain.value = 0.12 + far * 0.5; s.connect(f).connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(bus); } else g.connect(bus); g.connect(w).connect(rv); s.start(); return true; },
    ready: (n) => { load(n); },
    // true when the recording was played (otherwise audio.js makes its own footstep)
    step(kind, run) { const [n, v] = STEPS[kind] || STEPS.leaf, b = load(n); if (!b) return false; const N = Math.floor(b.duration / 0.45), k = Math.floor(Math.random() * N), s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; this.foot = -(this.foot || 1); s.buffer = b; s.playbackRate.value = (0.93 + Math.random() * 0.14) * (run ? 1.12 : 1); g.gain.value = v * (0.36 + Math.random() * 0.14) * (run ? 1.3 : 1); s.connect(g); if (p) { p.pan.value = this.foot * 0.12; g.connect(p).connect(bus); } else g.connect(bus); s.start(0, k * 0.45 + 0.012, 0.42); return true; },
    thunder(at) { const n = Math.random() < 0.5 ? 'thunder' : 'thunder2', b = load(n); if (!b) return false; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = 0.9 + Math.random() * 0.2; g.gain.value = 0.9; s.connect(g).connect(bus); s.start(ctx.currentTime + at); return true; },
    tick(dt, e) {
      const now = ctx.currentTime;
      for (const n in BEDS) { const v = Math.min(1, BEDS[n](e)); let o = beds[n]; if (!o) { if (v < 0.012) continue; const b = load(n); if (!b) continue; o = beds[n] = { s: ctx.createBufferSource(), g: ctx.createGain(), v: 0, quiet: 0 }; o.s.buffer = b; o.s.loop = true; o.g.gain.value = 0; o.s.connect(o.g).connect(bus); o.s.start(0, Math.random() * b.duration); } if (Math.abs(v - o.v) > 0.004) { o.v = v; o.g.gain.setTargetAtTime(v, now, n === 'fire' ? 0.25 : 0.9); } o.quiet = v < 0.012 ? o.quiet + dt : 0; if (o.quiet > 20) { o.s.stop(); o.s.disconnect(); o.g.disconnect(); delete beds[n]; } }
      if ((next -= dt) > 0) return; const storm = e.rain > 0.35 || e.snow > 0.5; let tot = 0; const w = []; for (const n in CALLS) { const v = CALLS[n](e) * (n === last ? 0.45 : 1) * (e.winter && !/chickadee|crow|raven|bluejay|pileated|owl/.test(n) ? 0 : 1); if (v > 0.01) { w.push([n, v]); tot += v; } }
      next = storm ? 14 : clamp(9 / (0.35 + tot), 2.6, 22) * (0.6 + Math.random() * 0.9); if (storm && Math.random() < 0.8) return; let r = Math.random() * tot; for (const [n, v] of w) if ((r -= v) <= 0) { if (call(n, e)) last = n; else next = 2.5; break; }
    }
  };
}
