// Everything that names this trail. The engine in src/ is shared by the PCT and CDT games; what differs lives in src/trail/ and data/.
const at = (T, m) => { for (let i = 1; i < T.length; i++) if (m <= T[i][0]) { const [a, v] = T[i - 1], [b, w] = T[i]; return v + (w - v) * (m - a) / (b - a); } return T[T.length - 1][1]; };
export const TRAIL = {
  id: 'pct', short: 'PCT', name: 'Pacific Crest Trail', repo: 'PCT', worker: 'pacific-crest-trail', miles: '2,655.8',
  url: 'https://tonyispht.github.io/PCT/', github: 'https://github.com/tonyispht/PCT',
  marker: ['#234b34', '#f4efdf'],
  south: { name: 'the Mexican border', place: 'Campo, California', short: 'Mexico' }, north: { name: 'the Canadian border', place: 'Monument 78, Washington', short: 'Canada' },
  span: 'Mexico to Canada', flip: { mile: 702.7, name: 'Kennedy Meadows', ride: 'The North Cascades are behind you. A ride and a long bus trip take you back to Kennedy Meadows for the 700 miles of desert, now that it has cooled down.' }, zone: -120, zoneName: 'Pacific', mpd: 19,
  routes: { nobo: 'Northbound: Mexico to Canada', sobo: 'Southbound: Canada to Mexico', flip: 'Flip-flop: Kennedy Meadows north to Canada, then back for the desert in the fall' },
  start: { nobo: '2027-05-01', sobo: '2027-07-01', flip: '2027-06-12' },
  // honest advice on the plan sheet: when this plan meets snow, heat or the end of the season
  warnings({ route, start, mpd, total, days, north, dateFor, fmt, HF, md }) {
    const out = [], s = dateFor(start, 1), at = (p) => dateFor(start, Math.ceil(p / mpd) + 1), end = dateFor(start, days), late = (d) => md(d) > 1001 || d.getUTCFullYear() > s.getUTCFullYear();
    if (route === 'nobo') {
      const k = at(702), d = at(151); if (md(d) < 415) out.push(`You reach the San Jacinto Mountains about ${fmt(d)}: there can be steep, icy snow on Fuller Ridge.`);
      if (md(k) < 612) out.push(`You reach Kennedy Meadows and the High Sierra about ${fmt(k)}. Before mid-June the passes are under deep snow and the creeks run high.`); else if (md(k) > 701) out.push(`You reach the High Sierra about ${fmt(k)}: easy passes, but a race against autumn in Washington.`);
      if (md(s) > 512) out.push('A start after mid-May walks through the Southern California desert in its worst heat.');
      if (late(end)) out.push(`You would reach Canada about ${fmt(end)}. Snow usually closes the North Cascades in early October.`);
    } else if (route === 'sobo') {
      if (md(s) < 625) out.push('Before late June the North Cascades are still steep with snow. Most southbound hikers start in the last week of June or in early July.');
      const w = at(total - 1018); if (md(w) > 1010) out.push(`You leave the High Sierra behind only after about ${fmt(w)}, when the first big snowstorms arrive.`);
    } else { const c = dateFor(start, north || Math.ceil((total - HF) / mpd)); if (md(s) < 610) out.push('Before mid-June the passes north of Kennedy Meadows are under deep snow.'); if (late(c)) out.push(`You would reach Canada about ${fmt(c)}, when snow usually closes the North Cascades.`); }
    return out;
  },
  startDays: 3, canNote: ' (the High Sierra requires one)',
  // the share of the seasonal sources that still run on a day (md = month * 100 + day)
  seasonal: (m, md) => { const t = md < 201 || md > 1115 ? 0.9 : m < 702 ? 1.05 - (md - 401) / 330 : m < 1020 ? 1.15 - (md - 701) / 330 : m < 1693 ? 1.1 - (md - 615) / 330 : 1.15 - (md - 701) / 330; return Math.max(0.06, Math.min(1, t)); },
  // how likely a day of wildfire smoke is, 0..1
  smoke: (m, md) => (md < 715 || md > 1012 ? 0 : (md > 805 && md < 925 ? 0.42 : 0.22) * (m > 1000 && m < 2110 ? 1 : m > 2400 ? 0.85 : m > 700 ? 0.6 : 0.35)),
  // parks where pets may not walk the trail: [from mile, to mile, park, where they are looked after, where you get them back]
  noPets: [[178.9, 193.5, 'Mount San Jacinto State Park', 'Humber Park', 'Black Mountain Road'], [750.4, 857.4, 'Sequoia and Kings Canyon National Parks', 'Horseshoe Meadow', 'Piute Creek'], [931, 998.8, 'Yosemite National Park', 'Donohue Pass', 'Dorothy Lake Pass'], [1344, 1363.4, 'Lassen Volcanic National Park', 'Warner Valley', 'Hat Creek']],
  broadleaf: 'maple',
  plants: {},
  // the height where the trees give up, in metres, along the trail
  treeline: (m) => at([[0, 2900], [180, 3100], [700, 3400], [800, 3330], [1000, 3080], [1160, 2800], [1370, 2650], [1650, 2200], [1830, 2350], [2000, 2150], [2100, 1900], [2250, 1900], [2460, 1750], [2590, 2060], [2656, 2120]], m),
  // campfires on an ordinary night: never in the southern forests, and nowhere in fire season (md = month * 100 + day)
  fires: (m, md) => m > 702 && (m < 1020 ? md < 715 || md > 1015 : m < 1693 ? md < 701 || md > 1015 : m < 2150 ? md < 710 || md > 1001 : md < 720 || md > 920),
  // snowmelt in the creeks, 0..1, by the hour: highest in the evening, lowest just after dawn
  meltPeak: (m) => (m < 760 ? 420 : m < 1100 ? 618 : m < 1720 ? 520 : m < 2150 ? 610 : 622),
  melt: (m, md, h) => { const t = Math.floor(md / 100) * 30.4 + (md % 100), P = m < 760 ? [128, 14, 0.1] : m < 1022 ? [196, 26, 1] : m < 1100 ? [184, 22, 0.75] : m < 1720 ? [160, 20, 0.45] : m < 2150 ? [188, 18, 0.55] : [200, 24, 0.85]; return P[2] * Math.exp(-(((t - P[0]) / P[1]) ** 2)) * (0.8 + 0.2 * Math.cos((h - 19) / 24 * 2 * Math.PI)); },
  bugs: (m, md) => (m > 760 && m < 1110 && md > 612 && md < 812) || (m > 1770 && m < 2140 && md > 622 && md < 812) || (m > 2160 && md > 701 && md < 820),
  noFires: 'No campfires here at this time of year.',
  // how full the camps are, 0..1: the northbound wave that leaves Campo in April and May, a thin southbound one, and summer weekends in the Sierra and Cascades
  crowd: (m, n) => { const w = (d, a, s) => a * Math.exp(-(((n - d) / s) ** 2)); return Math.min(1, w(112 + m / 18.5, 0.85, 26) + w(182 + (2656 - m) / 19, 0.3, 20) + (n > 185 && n < 262 ? (m > 760 && m < 1000 ? 0.45 : m > 1090 && m < 1110 ? 0.4 : m > 1820 ? 0.25 : 0.08) : 0)); }
};
