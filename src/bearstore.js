// Camps with a steel bear box are kind 'box' in data/trail.json (drawn by shelter.js). At campgrounds, huts and cabins your food is behind a door or in a locker anyway.
const SAFE = new Set(['cg', 'cabin', 'hut', 'back']);
export const bearStore = (m, d) => (d?.k === 'box' ? 'box' : '');
export const bearSafe = (d) => SAFE.has(d?.k);
