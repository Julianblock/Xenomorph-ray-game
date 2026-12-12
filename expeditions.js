import { missions } from "./campaign.js";
export const sectors = [
  ...missions,
  {
    name: "Whiteout Ridge",
    zone: "SURFACE / CRYO FIELD",
    weather: "Whiteout",
    art: "sky",
    map: [
      "################",
      "#S...#.....#..X#",
      "#..#...##..#...#",
      "##.###..#....#.#",
      "#...#..###.#...#",
      "#.A.#...B..#.###",
      "#...##....##...#",
      "##....#....#.#.#",
      "#...#...#......#",
      "################",
    ],
    enemies: [
      [4, 1],
      [1, 5],
      [5, 7],
      [8, 6],
      [12, 4],
      [13, 1],
    ],
    groups: [
      [
        [3, 1],
        [2, 3],
      ],
      [
        [3, 6],
        [1, 4],
        [5, 7],
      ],
      [
        [11, 3],
        [6, 5],
        [12, 7],
      ],
    ],
    tasks: [
      [
        "A",
        "Locate the buried beacon",
        "The ice amplifies every knock. A second beacon just answered under the ridge.",
      ],
      [
        "B",
        "Recover the flight recorder",
        "There’s a name under the ice, Ray. Yours. Take the recorder to the rescue lift.",
      ],
    ],
    exit: "Ride the rescue lift",
  },
  {
    name: "Cinder Wells",
    zone: "SURFACE / GEOTHERMAL FIELD",
    weather: "Ashfall",
    art: "deck",
    map: [
      "#################",
      "#S.....#...#...A#",
      "#.###..#.#...#..#",
      "#....#...##..##.#",
      "####...#.....#..#",
      "#....#.####..#.##",
      "#.##...B..#.....#",
      "#..##.#.#...###.#",
      "#.....#..##...#.#",
      "#.###.##.....#..#",
      "#.....#...##...X#",
      "#################",
    ],
    enemies: [
      [4, 1],
      [4, 4],
      [8, 3],
      [11, 2],
      [14, 4],
      [6, 6],
      [11, 9],
      [15, 7],
    ],
    groups: [
      [
        [5, 1],
        [3, 3],
        [1, 3],
      ],
      [
        [13, 1],
        [14, 6],
        [15, 4],
      ],
      [
        [6, 4],
        [11, 7],
        [9, 6],
        [5, 8],
      ],
    ],
    tasks: [
      [
        "A",
        "Vent the eastern well",
        "A signal is rising with the steam. The pressure gauge is tapping out a pulse.",
      ],
      [
        "B",
        "Shut the return valve",
        "The well just went quiet. Reach the last tram before it leaves the field.",
      ],
    ],
    exit: "Board the tram",
  },
];
export const terrains = {
  orbit: {
    name: "High orbit",
    weather: "Orbital EVA",
    detail: "Open trusses above the planet",
    art: "orbit",
  },
  ship: {
    name: "Starship Helix",
    weather: "Pressurized",
    detail: "Observation decks and transit bays",
    art: "hull",
  },
  comet: {
    name: "Riven comet",
    weather: "Sublimation",
    detail: "Floating ice and reduced gravity",
    art: "comet",
  },
  polar: {
    name: "Boreas",
    weather: "Whiteout",
    detail: "Deep snow and aurora-lit mountains",
    art: "whiteout",
  },
  ruins: {
    name: "Valley of Echoes",
    weather: "Cold mist",
    detail: "Monoliths above a volcanic wetland",
    art: "valley",
  },

  deck: {
    name: "Storm deck",
    art: "station",
    weather: "Squall",
    detail: "Steel grating and wind-driven rain",
  },
  frost: {
    name: "Ice shelf",
    art: "powder",
    weather: "Blizzard",
    detail: "Snowdrifts and glacial ridges",
  },
  ash: {
    name: "Ash canyon",
    art: "nucleus",
    weather: "Ashfall",
    detail: "Basalt outcrops and drifting embers",
  },
  tunnels: {
    name: "Service tunnels",
    art: "bulkhead",
    weather: "Condensate",
    detail: "Covered galleries and leaking pipes",
  },
};
export const nativeTerrain = ["deck", "tunnels", "deck", "frost", "ash"];
