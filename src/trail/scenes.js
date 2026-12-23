// The trailer (open the game with ?trailer): it plays itself through these places. One line to change a place, a time or a caption.
//   mile, dur (seconds)   hour: [from, to], clock hours or 'r+0.5' / 's-1.2' / 'n+1' = relative to sunrise / sunset / solar noon there
//   wx: 'clear' | 'fog' | 'rain' | 'snow'   walk: the hiker walks   cam: yaw (0 behind, 1.57 beside, 3.14 in front), pitch, dist (metres), fov, each [from, to]
//   drone: a free camera in the path's own frame, [ahead, right, up] in metres   cap: kicker (the feature), title (the place), note (a real detail)
export const SCENES = [
  { id: 'campo', mile: 0.03, dur: 9, hour: ['r+0.2', 'r+0.9'], wx: 'clear', walk: true, hit: 1, cam: { yaw: [0.4, 1.2], pitch: [0.08, 0.05], dist: [4.5, 6.5], fov: [50, 52] },
    cap: { kicker: 'THE PACIFIC CREST TRAIL', title: 'Every mile of it', sub: '2,655.8 miles · Mexico to Canada', note: 'The southern terminus near Campo, a stone’s throw from the border', big: 1 } },
  { id: 'desert', mile: 87.5, dur: 7, hour: ['r+0.6', 'r+1.3'], wx: 'clear', walk: true, cam: { yaw: [2.5, 3.1], pitch: [0.08, 0.12], dist: [5.5, 4], fov: [50, 46] },
    cap: { kicker: '700 MILES OF DESERT', title: 'The San Felipe Hills', auto: 1, note: 'Twenty-four miles between water: carry enough' } },
  { id: 'eagle', mile: 106.12, dur: 7, hour: ['n-2', 'n-1.2'], wx: 'clear', walk: true, cam: { yaw: [0.5, 0.9], pitch: [0.05, 0.03], dist: [6, 8], fov: [52, 54] },
    cap: { kicker: 'REAL LANDMARKS AT THEIR REAL MILES', title: 'Eagle Rock', auto: 1, note: 'Granite that looks exactly like a landing eagle, near Warner Springs' } },
  { id: 'joshua', mile: 538.5, dur: 7, hour: ['s-0.8', 's+0.1'], wx: 'clear', walk: true, cam: { yaw: [2.6, 3.2], pitch: [0.06, 0.1], dist: [5.5, 7], fov: [50, 54] },
    cap: { kicker: 'EVERY SECTION LOOKS DIFFERENT', title: 'Joshua trees below the Tehachapis', auto: 1, note: 'Fifty-nine kinds of country, drawn from the national vegetation map' } },
  { id: 'forester', mile: 779.9, dur: 9, hour: ['r+1.6', 'r+2.6'], wx: 'clear', walk: true, hit: 1, cam: { yaw: [2.4, 3.1], pitch: [0.05, 0.12], dist: [7, 5], fov: [52, 47] },
    cap: { kicker: 'THE HIGH SIERRA, TRUE TO SCALE', title: 'Forester Pass', auto: 1, note: '13,153 feet: the highest point on the Pacific Crest Trail' } },
  { id: 'evolution', mile: 846.6, dur: 8, hour: ['s-1.4', 's-0.4'], wx: 'clear', walk: true, cam: { yaw: [0.4, 1.1], pitch: [0.05, 0.03], dist: [6, 8], fov: [52, 56] },
    cap: { kicker: 'REAL LAKES, REAL CREEKS TO FORD', title: 'Evolution Basin', auto: 1, note: 'Snowmelt runs highest in the evening. Cross in the morning' } },
  { id: 'banner', mile: 924.1, dur: 8, hour: ['r+0.4', 'r+1.2'], wx: 'clear', walk: true, cam: { yaw: [0.5, 1.2], pitch: [0.04, 0.02], dist: [6, 8.5], fov: [52, 56] },
    cap: { kicker: 'LIDAR LAND, TREE BY TREE', title: 'Thousand Island Lake', auto: 1, note: 'Banner Peak across the water' } },
  { id: 'camp', mile: 942.6, dur: 8, hour: ['s-0.4', 's+0.4'], wx: 'clear', walk: true, fire: 1, cam: { yaw: [0.6, 1.4], pitch: [0, 0.05], dist: [7, 9], fov: [52, 56] },
    cap: { kicker: '466 CAMPS', title: 'An evening in Yosemite', auto: 1, note: 'Pitch your tent anywhere, cook, hang out by the fire, read the register' } },
  { id: 'crater', mile: 1833.5, dur: 8, hour: ['n-1', 'n-0.2'], wx: 'clear', walk: true, cam: { yaw: [2.4, 3.0], pitch: [0.05, 0.1], dist: [6, 5], fov: [52, 48] },
    cap: { kicker: 'THE VOLCANOES OF THE CASCADES', title: 'Oregon', auto: 1, note: 'Shasta, Crater Lake, the Sisters, Jefferson, Hood, Adams, Rainier, Glacier Peak' } },
  { id: 'bridge', mile: 2150.05, dur: 7, hour: ['n+1', 'n+2'], wx: 'clear', walk: true, cam: { yaw: [0.3, 0.9], pitch: [0.03, 0.02], dist: [6, 9], fov: [54, 58] },
    cap: { kicker: '67 TRAIL TOWNS', title: 'The Bridge of the Gods', auto: 1, note: 'The lowest point of the trail, and the door to Washington' } },
  { id: 'goatrocks', mile: 2279.8, dur: 9, hour: ['s-1.3', 's-0.2'], wx: 'clear', walk: true, hit: 1, cam: { yaw: [0.4, 1.3], pitch: [0.04, 0.02], dist: [6, 9], fov: [52, 57] },
    cap: { kicker: 'WEATHER, WILDLIFE AND SEASONS', title: 'The Knife’s Edge, Goat Rocks', auto: 1, note: 'Mount Rainier ahead, Mount Adams behind, goats on the scree' } },
  { id: 'monument', mile: 2655.5, dur: 9, hour: ['n-1', 'n+0.4'], wx: 'clear', walk: true, hit: 1, big: 1, cam: { yaw: [1.5, 2.6], pitch: [0.05, 0.1], dist: [7, 5], fov: [52, 48] },
    cap: { kicker: 'THE END OF THE TRAIL', title: 'Monument 78', auto: 1, note: 'Then turn round: the way home is thirty miles back to Harts Pass' } },
  { id: 'end', mile: 2598.9, dur: 8, hour: ['s-0.7', 's-0.1'], wx: 'clear', walk: false, end: 1, cam: { yaw: [1.2, 1.8], pitch: [0.05, 0.02], dist: [9, 12], fov: [52, 58] },
    cap: { kicker: '', title: 'PACIFIC CREST TRAIL', sub: 'Hike the whole thing, mile by mile', note: 'Free to play in your browser · tonyispht.github.io/PCT', big: 1, last: 1 } }
];
