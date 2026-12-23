// The Pacific Crest Trail's year: temperatures fitted to weather stations beside the trail (Idyllwild, Acton, Mammoth, Tuolumne Meadows, Tahoe, Crater Lake,
// Snoqualmie Pass, Stehekin), the rise and fall of the snow line, and how often it storms. All tables run January to December, mid-month values. Pure numbers.
export const HIGH = [46, 48, 51, 57, 65, 74, 82, 81, 75, 65, 53, 46], REF = { lat: 38, ele: 1500 };            // daily highs in °F at that latitude and height
export const PER_LAT = [1.3, 1.3, 1.4, 1.5, 1.6, 1.8, 1.9, 1.9, 1.8, 1.6, 1.4, 1.3], PER_KM = [7, 7.5, 8.5, 9.5, 10.5, 11, 11.5, 11.5, 11, 9.5, 8, 7], SWING = 13;      // colder per degree north, per 1000 m up; half the day-night swing
export const SNOWLINE = { lat: 37.5, per: 142, m: [1850, 1850, 1950, 2150, 2700, 3380, 4050, 5300, 5200, 3300, 2350, 1950] };        // metres above which snow lies at that latitude, and how much lower it is for each degree north
const mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t)), T = (A, m) => A[m];
const FR = { south: [0.5, 0.5, 0.42, 0.22, 0.08, 0.03, 0.02, 0.02, 0.05, 0.14, 0.28, 0.45], sierra: [0.72, 0.72, 0.66, 0.42, 0.24, 0.08, 0.03, 0.04, 0.09, 0.28, 0.55, 0.7], north: [0.92, 0.9, 0.88, 0.76, 0.62, 0.5, 0.2, 0.24, 0.44, 0.74, 0.92, 0.94] };
const ST = { south: [0, 0, 0, 0.01, 0.02, 0.02, 0.07, 0.08, 0.05, 0.01, 0, 0], sierra: [0, 0, 0, 0.02, 0.05, 0.08, 0.13, 0.13, 0.07, 0.02, 0, 0], north: [0, 0, 0, 0.02, 0.06, 0.08, 0.08, 0.09, 0.05, 0.01, 0, 0] };
// m: month 0..11. Dry summers in California, a wet autumn in Washington, a few high Sierra thunderstorms
export function storms(m, lat) {
  const a = lat < 36.5 ? 'south' : 'sierra', b = lat < 41 ? 'sierra' : 'north', t = lat < 36.5 ? (lat - 34.5) / 2 : lat < 41 ? 0 : (lat - 41) / 5, p = (F) => (lat < 36.5 ? mix(T(F.south, m), T(F.sierra, m), t) : mix(T(F.sierra, m), T(F[b], m), t));
  return { front: p(FR), storm: p(ST), cool: [15, 15, 14, 13, 11, 9, 7, 7, 9, 12, 14, 15][m], len: m > 8 || m < 5 ? 11 : 6, fog: lat > 44 ? [0.3, 0.3, 0.28, 0.24, 0.24, 0.22, 0.2, 0.24, 0.32, 0.38, 0.36, 0.32][m] : 0.06, monsoon: 0 };
}
// how green the grass is (0..1) and how much is in flower: the desert blooms in March and April, the mountains after the snow goes
export function ground(n, lat, ele, melt) {
  const cure = 118 + ele * 0.042 + (lat - 34) * 4, low = ele < 1300 && lat < 41, up = low ? (n < 170 ? 1 : (n - 318) / 30) : (n - melt) / 16, green = Math.max(0, Math.min(1, up)) * Math.max(0, Math.min(1, (cure - n) / 26 + (low && n > 300 ? 9 : 0)));
  const peak = low ? 92 + ele * 0.02 : Math.max(melt + 24, cure - 46), flower = Math.exp(-(((n - peak) / (low ? 24 : 22)) ** 2)) * 0.62 + 0.06;
  return { green, flower };
}
