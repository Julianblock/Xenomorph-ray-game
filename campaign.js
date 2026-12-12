export const guns = [
  {
    name: "Vektor P9",
    type: "ARC SIDEARM",
    desc: "A steady blue arc with a fast recharge. The cell renews itself whenever you reload.",
    mag: 14,
    delay: 0.24,
    damage: 28,
    pellets: 1,
    spread: 0.005,
    reload: 1,
    color: 0x80dfff,
  },
  {
    name: "Kestrel M41",
    type: "PULSE CARBINE",
    desc: "Automatic amber pulse fire. A balanced choice for moving targets across open decks.",
    mag: 36,
    reserve: 144,
    delay: 0.105,
    damage: 17,
    pellets: 1,
    spread: 0.012,
    reload: 1.6,
    color: 0xffae51,
  },
  {
    name: "Breach Six",
    type: "SCATTER CANNON",
    desc: "Six heavy shells. Its wide pattern rewards letting a drone close the distance.",
    mag: 6,
    reserve: 30,
    delay: 0.69,
    damage: 15,
    pellets: 8,
    spread: 0.084,
    reload: 1.95,
    color: 0xff7048,
  },
  {
    name: "Service Revolver",
    type: "REVOLVER",
    desc: "A deep report and six bright impact flares. Each hit interrupts a charging drone.",
    mag: 6,
    delay: 0.46,
    damage: 64,
    pellets: 1,
    spread: 0.009,
    reload: 1.75,
    color: 0xffd38a,
    reserve: 48,
  },
  {
    name: "MP5",
    type: "SUBMACHINE GUN",
    desc: "A compact automatic with a rapid rhythm and short orange tracers.",
    mag: 30,
    delay: 0.068,
    damage: 13,
    pellets: 1,
    spread: 0.029,
    reload: 1.38,
    color: 0xffb361,
    reserve: 180,
  },
  {
    name: "M1 Garand",
    type: "SERVICE RIFLE",
    desc: "A wood-stocked rifle with a distinct metallic ping when the clip runs dry.",
    mag: 8,
    delay: 0.39,
    damage: 51,
    pellets: 1,
    spread: 0.003,
    reload: 1.55,
    color: 0xffebbb,
    reserve: 64,
  },
  {
    name: "Coach Gun",
    type: "DOUBLE BARREL",
    desc: "Two booming shots with a broad scatter and a long recovery.",
    mag: 2,
    delay: 0.34,
    damage: 17,
    pellets: 10,
    spread: 0.113,
    reload: 2.12,
    color: 0xff8441,
    reserve: 28,
  },
];
export const missions = [
  {
    name: "The Spillway",
    zone: "EXTERIOR / BERTH 04",
    art: "station",
    weather: "Squall",
    intro: [
      [
        "Approach vector",
        "Khepri went dark eleven years ago. Tonight, its time clock sent forty-three punches from a shift that never came home.",
      ],
      [
        "One familiar voice",
        "Then the radio said, “Ray, you still owe me a coffee.” Nobody else called him after a double. He turned the skiff toward the berth.",
      ],
    ],
    map: [
      "#############",
      "#S..#......X#",
      "#...#..##...#",
      "#...A...#...#",
      "#.......#...#",
      "###.###...###",
      "#.....#.....#",
      "#..#....#B..#",
      "#..#..#.....#",
      "#############",
    ],
    tasks: [
      [
        "A",
        "Restore berth power",
        "The clock has a second feed. Someone wired it around the company recorder.",
      ],
      [
        "B",
        "Read the time clock",
        "Forty-three punches. Forty-two different voices. The last punch is yours, Ray.",
      ],
    ],
    enemies: [
      [6, 2],
      [9, 6],
      [7, 8],
    ],
    exit: "Board the freight lift",
  },
  {
    name: "Cold Storage",
    zone: "INTERIOR / CONDENSER",
    art: "hive",
    weather: "Condensate",
    intro: [
      [
        "Under the waterline",
        "The freight lift drops below the tide. Behind the bulkhead, something repeats the lift bell one beat late.",
      ],
      [
        "The quiet channel",
        "“Listen between the punches,” says the voice. Ray kills the speaker. The tapping carries on inside the pipes.",
      ],
    ],
    map: [
      "##############",
      "#S....#.....X#",
      "#.###.#.###..#",
      "#...#...#....#",
      "###...#...##.#",
      "#A..#.##.....#",
      "#...#....##..#",
      "#.#....#..B..#",
      "#....#.......#",
      "##############",
    ],
    tasks: [
      [
        "A",
        "Isolate the sample loop",
        "Under the voices: teeth on steel. The creatures learned the roll call. The tapping is different.",
      ],
      [
        "B",
        "Decode the pipe signal",
        "Three short. Two long. Shift code for an occupied shelter. Six survivors in cryo under the mast.",
      ],
    ],
    enemies: [
      [3, 5],
      [7, 6],
      [9, 4],
      [11, 7],
    ],
    exit: "Cycle the mast airlock",
  },
  {
    name: "The Last Relay",
    zone: "EXTERIOR / MAST DECK",
    art: "tape",
    weather: "Electrical storm",
    intro: [
      [
        "A borrowed voice",
        "At the mast, the radio calls him in his own voice. Ray pulls the earpiece. Six faint heartbeats still pulse on the shelter line.",
      ],
      [
        "One burst left",
        "The storm allows one transmission. The rescue tug needs coordinates. Every open speaker on the station is listening.",
      ],
    ],
    map: [
      "###############",
      "#S....#.......#",
      "#.###...##..A.#",
      "#...#.###...#.#",
      "#.#.....#.#...#",
      "#.##.##...##..#",
      "#.....#.B.....#",
      "#.###....###..#",
      "#.....##....X.#",
      "###############",
    ],
    tasks: [
      [
        "A",
        "Raise the rescue mast",
        "Mast is live. The tug hears you. A second receiver just opened out beyond the moon.",
      ],
      [
        "B",
        "Unlock the shelter manifest",
        "Six names. Six sleepers. The recorder can send an open distress call or a tight beam through the squall.",
      ],
    ],
    enemies: [
      [4, 4],
      [8, 5],
      [11, 3],
      [10, 6],
      [12, 7],
    ],
    exit: "Access the transmitter",
  },
];
export const endings = {
  beam: [
    "Needle in the rain",
    "Ray sends the six names through a beam no wider than the berth. For seven minutes the receiver stays silent. Then the tug flashes its running lights: three short, two long. Six sleepers make it aboard. The station keeps calling roll. Nobody answers.",
  ],
  open: [
    "All stations",
    "Ray keys the open channel. Every tug on the coast answers. Six sleepers come home, and forty-three families hear the lost shift’s final tape. Weeks later, a buoy in deep space clocks in for the night.",
  ],
};

// Each link repeats the previous shift's voices through a new bank of speakers.
// Number the arrivals separately from the resident creatures for older saves.
export const breaches = [
  [
    [
      [3, 1],
      [2, 4],
    ],
    [
      [7, 3],
      [3, 5],
      [2, 3],
    ],
    [
      [10, 4],
      [7, 7],
      [11, 7],
    ],
  ],
  [
    [
      [4, 1],
      [3, 3],
    ],
    [
      [1, 8],
      [5, 5],
      [3, 3],
    ],
    [
      [12, 4],
      [7, 8],
      [12, 7],
      [9, 5],
    ],
  ],
  [
    [
      [4, 1],
      [1, 4],
      [6, 2],
    ],
    [
      [10, 1],
      [13, 5],
      [10, 3],
    ],
    [
      [6, 7],
      [11, 6],
      [9, 4],
    ],
  ],
];
export const siege = [
  {
    at: 28,
    group: [
      [10, 6],
      [9, 8],
      [12, 4],
    ],
  },
  {
    at: 21,
    group: [
      [13, 5],
      [8, 8],
      [12, 6],
    ],
  },
  {
    at: 14,
    group: [
      [12, 6],
      [9, 8],
      [13, 4],
    ],
  },
  {
    at: 7,
    group: [
      [10, 8],
      [13, 6],
      [12, 5],
    ],
  },
];
export const cantorId = 26;
