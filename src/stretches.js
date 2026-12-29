// The sections of this trail: [name, from mile, to mile, a good day to start (MM-DD), words]. Ends are road crossings, towns or the ends of the trail.
// TILES cover the whole trail without a gap, south to north (they follow the lettered sections hikers use): walk them all and the whole trail is done. FAMOUS may overlap them.
export const TILES = [
  ['California A: Campo to Warner Springs', 0, 109.5, '04-10', 'The border, the Laguna Mountains and Eagle Rock.'],
  ['California B: Warner Springs to San Gorgonio Pass', 109.5, 209.5, '04-20', 'San Jacinto, and the long way down to the desert floor.'],
  ['California C: San Gorgonio Pass to Cajon Pass', 209.5, 342, '04-25', 'Big Bear and the hot springs at Deep Creek.'],
  ['California D: Cajon Pass to Agua Dulce', 342, 454.5, '05-01', 'Wrightwood, Mount Baden-Powell and Vasquez Rocks.'],
  ['California E: Agua Dulce to Highway 58', 454.5, 566.4, '05-01', 'The Los Angeles Aqueduct and the wind farms.'],
  ['California F: Highway 58 to Walker Pass', 566.4, 652.6, '05-01', 'Hot, dry and lonely. Watch your water.'],
  ['California G: Walker Pass to Mount Whitney', 652.6, 767.5, '06-20', 'Kennedy Meadows, and the desert turns into the High Sierra.'],
  ['California H: Mount Whitney to Tuolumne', 767.5, 943.9, '07-10', 'The great one: Forester Pass, Rae Lakes, Muir Pass. Most of the John Muir Trail.'],
  ['California I: Tuolumne to Sonora Pass', 943.9, 1017.6, '07-15', 'Yosemite’s quiet north: canyon after canyon.'],
  ['California J: Sonora Pass to Echo Lake', 1017.6, 1093.5, '07-15', 'Volcanic ridges and wildflowers.'],
  ['California K: Echo Lake to Donner Pass', 1093.5, 1153.4, '07-15', 'Desolation Wilderness and the crest above Lake Tahoe.'],
  ['California L: Donner Pass to Sierra City', 1153.4, 1196.7, '07-10', 'A short one along the northern Sierra crest.'],
  ['California M: Sierra City to Belden', 1196.7, 1288.7, '07-01', 'The Sierra Buttes, then down to the Feather River.'],
  ['California N: Belden to Burney Falls', 1288.7, 1420.7, '07-01', 'The halfway point, Lassen and the hot Hat Creek Rim.'],
  ['California O: Burney Falls to Castle Crags', 1420.7, 1502.8, '06-25', 'Deep woods with Mount Shasta in every gap.'],
  ['California P: Castle Crags to Etna Summit', 1502.8, 1600.9, '07-05', 'Granite spires and the Trinity Alps.'],
  ['California Q: Etna Summit to Seiad Valley', 1600.9, 1657.5, '07-10', 'The Marble Mountains, and a pancake challenge at the end.'],
  ['California R: Seiad Valley to Ashland', 1657.5, 1720.2, '07-05', 'A huge climb out of the valley and over the state line.'],
  ['Oregon B: Ashland to Fish Lake', 1720.2, 1775, '07-10', 'Lava, firs and easy grades.'],
  ['Oregon C: Fish Lake to Diamond Lake', 1775, 1849.4, '07-20', 'Sky Lakes and Crater Lake.'],
  ['Oregon D: Diamond Lake to Shelter Cove', 1849.4, 1908.5, '07-20', 'The highest ground in Oregon, and lakes everywhere.'],
  ['Oregon E: Shelter Cove to McKenzie Pass', 1908.5, 1985.3, '07-25', 'The Three Sisters and fields of black lava.'],
  ['Oregon F: McKenzie Pass to Mount Hood', 1985.3, 2094.9, '07-25', 'Mount Jefferson and Jefferson Park.'],
  ['Oregon G: Mount Hood to Cascade Locks', 2094.9, 2149.9, '07-25', 'Timberline Lodge, and down to the Columbia River.'],
  ['Washington H: Cascade Locks to White Pass', 2149.9, 2298.1, '08-01', 'Up from the river, past Mount Adams and over the Goat Rocks.'],
  ['Washington I: White Pass to Snoqualmie Pass', 2298.1, 2396.4, '08-01', 'Meadows under Mount Rainier.'],
  ['Washington J: Snoqualmie Pass to Stevens Pass', 2396.4, 2467.4, '08-05', 'Alpine Lakes: steep, rocky and beautiful.'],
  ['Washington K: Stevens Pass to Rainy Pass', 2467.4, 2594.4, '08-05', 'Glacier Peak, big climbs and the bakery at Stehekin.'],
  ['Washington L: Rainy Pass to Canada', 2594.4, 2655.8, '08-10', 'High, golden ridges to Monument 78.']
];
export const FAMOUS = [
  ['First days: Campo to Mount Laguna', 0, 42.6, '04-10', 'Desert, a big dry first day, and up into the pines.'],
  ['Mount Whitney and Forester Pass', 745.7, 789.3, '07-10', 'The highest point of the trail, in four or five days.'],
  ['Crater Lake', 1822.5, 1849.4, '07-20', 'Two days past the bluest water there is.'],
  ['The Three Sisters', 1954.2, 1985.3, '07-25', 'Volcanoes, meadows and Obsidian Falls.'],
  ['Jefferson Park to Mount Hood', 2048.8, 2100.1, '07-25', 'From Olallie Lake to Timberline Lodge.'],
  ['Goat Rocks and the Knife’s Edge', 2229.7, 2298.1, '08-01', 'The ridge walk everybody talks about.']
];
