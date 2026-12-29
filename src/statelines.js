// The states of this trail from south to north, and the stops (trail/stops.js) that stand on a state line. Their signs are `line` sites in trail/sites.js.
const LIST = [['CA', 'California'], ['OR', 'Oregon'], ['WA', 'Washington']], AT = { oregon: ['CA', 'OR'], gods: ['OR', 'WA'] };
export const STATES = Object.fromEntries(LIST);
// what a state line stop adds to its text: how many states are done
export function lineText(id, dir) {
  const q = AT[id]; if (!q) return ''; const [a, b] = dir > 0 ? q : [q[1], q[0]], n = LIST.length, i = LIST.findIndex((x) => x[0] === a), done = dir > 0 ? i + 1 : n - i;
  return `<p><b>🎉 ${done} of ${n} states done.</b> Goodbye, ${STATES[a]}. Hello, ${STATES[b]}.</p>`;
}
