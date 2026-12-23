// The rock and soil of the Pacific Crest Trail, region by region (linear colours).
//   bed: colour of bedrock and boulders   soil: the packed tread under trees   boulders: 0..1 how many big rounded blocks   sharp: broken, angular stone   cairns: marked with them in the open
const R = [
  [0, { bed: [0.42, 0.37, 0.3], soil: [0.34, 0.27, 0.2], boulders: 1 }],                        // Peninsular Ranges granite
  [178, { bed: [0.48, 0.45, 0.4], soil: [0.36, 0.3, 0.23], boulders: 1 }],                      // San Jacinto, white granite
  [209, { bed: [0.36, 0.31, 0.25], soil: [0.33, 0.27, 0.2], boulders: 0.5 }],                   // San Gorgonio Pass, Mission Creek
  [252, { bed: [0.42, 0.38, 0.32], soil: [0.31, 0.25, 0.185], boulders: 0.8 }],                 // San Bernardino Mountains, Deep Creek
  [340, { bed: [0.35, 0.33, 0.3], soil: [0.29, 0.235, 0.18], boulders: 0.3, sharp: 1 }],        // San Gabriel gneiss
  [449, { bed: [0.46, 0.33, 0.21], soil: [0.38, 0.28, 0.19], boulders: 0.6 }],                  // Vasquez Rocks sandstone
  [456, { bed: [0.25, 0.235, 0.21], soil: [0.3, 0.245, 0.185], boulders: 0.2, sharp: 1 }],      // Pelona schist
  [517, { bed: [0.38, 0.33, 0.26], soil: [0.38, 0.32, 0.245], boulders: 0.15 }],                // Antelope Valley
  [560, { bed: [0.42, 0.37, 0.31], soil: [0.36, 0.3, 0.23], boulders: 0.7 }],                   // Tehachapi and the southern Sierra
  [702, { bed: [0.5, 0.485, 0.455], soil: [0.36, 0.315, 0.26], boulders: 1 }],                  // High Sierra granite
  [1016, { bed: [0.3, 0.235, 0.19], soil: [0.3, 0.225, 0.165], boulders: 0.25, sharp: 1 }],     // Sonora Pass volcanics
  [1062, { bed: [0.34, 0.3, 0.265], soil: [0.3, 0.24, 0.18], boulders: 0.5 }],
  [1095, { bed: [0.5, 0.485, 0.455], soil: [0.34, 0.29, 0.23], boulders: 1 }],                  // Desolation Wilderness
  [1128, { bed: [0.3, 0.25, 0.21], soil: [0.28, 0.21, 0.155], boulders: 0.3, sharp: 1 }],       // Tahoe rim to the Sierra Buttes
  [1200, { bed: [0.28, 0.255, 0.225], soil: [0.27, 0.19, 0.13], boulders: 0.3, sharp: 1 }],
  [1290, { bed: [0.23, 0.205, 0.19], soil: [0.26, 0.19, 0.14], boulders: 0.35 }],               // Lassen country
  [1376, { bed: [0.165, 0.145, 0.138], soil: [0.28, 0.2, 0.14], boulders: 0.2, sharp: 1 }],     // Hat Creek Rim basalt
  [1500, { bed: [0.48, 0.46, 0.42], soil: [0.28, 0.21, 0.155], boulders: 1 }],                  // Castle Crags
  [1514, { bed: [0.36, 0.23, 0.15], soil: [0.32, 0.21, 0.14], boulders: 0.4, sharp: 1 }],       // Trinity Divide, rust red
  [1600, { bed: [0.4, 0.38, 0.35], soil: [0.27, 0.2, 0.15], boulders: 0.4, sharp: 1 }],
  [1626, { bed: [0.56, 0.55, 0.52], soil: [0.28, 0.22, 0.17], boulders: 0.4, sharp: 1 }],       // Marble Mountains
  [1650, { bed: [0.28, 0.25, 0.22], soil: [0.27, 0.195, 0.14], boulders: 0.3 }],
  [1770, { bed: [0.17, 0.155, 0.15], soil: [0.26, 0.19, 0.14], boulders: 0.2, sharp: 1 }],      // southern Oregon lava
  [1812, { bed: [0.3, 0.27, 0.24], soil: [0.37, 0.32, 0.26], boulders: 0.2 }],                  // Crater Lake pumice
  [1880, { bed: [0.22, 0.2, 0.185], soil: [0.28, 0.22, 0.165], boulders: 0.3 }],
  [1965, { bed: [0.16, 0.145, 0.142], soil: [0.27, 0.215, 0.165], boulders: 0.3, sharp: 1 }],   // Three Sisters, McKenzie lava
  [2030, { bed: [0.23, 0.21, 0.195], soil: [0.2, 0.145, 0.1], boulders: 0.3 }],
  [2150, { bed: [0.22, 0.205, 0.19], soil: [0.15, 0.108, 0.075], boulders: 0.3 }],              // Columbia Gorge and southern Washington
  [2275, { bed: [0.28, 0.25, 0.225], soil: [0.2, 0.15, 0.11], boulders: 0.4, sharp: 1 }],       // Goat Rocks
  [2390, { bed: [0.38, 0.37, 0.35], soil: [0.16, 0.12, 0.085], boulders: 0.7 }],                // Alpine Lakes granite
  [2470, { bed: [0.32, 0.31, 0.295], soil: [0.17, 0.127, 0.09], boulders: 0.5, sharp: 1 }],     // Glacier Peak
  [2580, { bed: [0.4, 0.37, 0.335], soil: [0.23, 0.18, 0.135], boulders: 0.5, sharp: 1 }]       // Pasayten
];
for (const [, r] of R) r.tint = r.bed.map((v) => v / 0.31);
export function rockType(mi) { let r = R[0][1]; for (const [m, v] of R) if (mi >= m) r = v; else break; return r; }
export const treadSoil = (mi) => rockType(mi).soil;
// the color of the picture, region by region: [from mile, red, green, blue, saturation, contrast]
export const GRADES = [
  [0, 1.035, 1.005, 0.955, 1.0, 1.02], [170, 1.01, 1.0, 0.985, 1.02, 1.02], [205, 1.04, 1.005, 0.945, 0.98, 1.03], [250, 1.015, 1.0, 0.98, 1.02, 1.02], [440, 1.045, 1.005, 0.94, 0.99, 1.03], [600, 1.035, 1.0, 0.955, 1.0, 1.03],
  [702, 1.0, 1.0, 1.02, 1.05, 1.05], [1015, 1.015, 1.0, 0.99, 1.02, 1.03], [1095, 1.0, 1.0, 1.015, 1.05, 1.04], [1300, 1.015, 1.005, 0.975, 1.02, 1.02], [1500, 1.02, 1.0, 0.97, 1.02, 1.02], [1720, 1.0, 1.01, 0.985, 1.02, 1.01], [1960, 0.995, 1.0, 1.01, 1.03, 1.03], [2060, 0.975, 1.015, 0.995, 1.03, 1.0], [2270, 0.985, 1.005, 1.015, 1.05, 1.02], [2400, 0.975, 1.01, 1.01, 1.04, 1.01], [2590, 1.01, 1.0, 1.0, 1.05, 1.03]
];
