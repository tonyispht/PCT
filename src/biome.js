// What country the trail is in: the habitat along the path from the national vegetation map (src/land.js), described in src/habitat.js.
import * as LAND from './land.js';
import { HABS } from './habitat.js';
import { clamp } from './util.js';
export const BIOME_NAME = Object.fromEntries(HABS.map((h) => [h.id, h.n]));
const set = (s) => new Set(s.split(' '));
export const WOODS = set('oak ponderosa mixedcon redfir sierralodge mtnhem rainforest eastcasc lodgepole sprucefir dougfir aspen'), OPEN = new Set(HABS.map((h) => h.id).filter((n) => !WOODS.has(n)));      // OPEN: the sky is overhead
export const DESERT = set('creosote mojave chihua sagescrub saltbush playa lava'), WET = set('wetmeadow'), ALPINE = set('tundra rock ice'), CONIFER = set('ponderosa mixedcon redfir sierralodge mtnhem rainforest eastcasc lodgepole sprucefir parkland dougfir limber pj'), BRUSH = set('creosote mojave chihua sagescrub chaparral montchap pj sagebrush saltbush mtnshrub');
let memo = -1, val = 'mixedcon';
export function biomeAt(mi) { const s = mi * 1609.344, k = Math.round(s / 20), h = LAND.habAt(s); if (h === null) return val; if (k !== memo) { memo = k; val = HABS[h].id; } return val; }
export const ownBiome = biomeAt;
// is there canopy over the path here (0..1): the mapped forest within a few metres
export function canopyAt(D, x, z) { let n = 0; for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) { const g = LAND.ground(D.latOf(z + b), D.lonOf(x + a)); if (g >= 0 && g >> 5 === 0) n++; } return n / 5; }
// how broken the ground is underfoot, 0..1.5
export function rockiness(mi, b = biomeAt(mi)) { const h = HABS[LAND.H[b]] || HABS[0], r = LAND.rockAt(mi * 1609.344); return clamp(h.stony * 0.55 + h.slab * 0.6 + (r === null ? 0 : clamp((r - 65) / 110, 0, 1) * 0.55), 0, 1.5); }
export const isBald = () => false;
