// Level definitions for GEODE PLANIMETER (Levels 1 - 5)

export const LEVELS = [
  {
    id: 1,
    name: "CRYSTAL ENTRANCE",
    subtitle: "Learn boundary tracing in a calm quartz vestibule.",
    cols: 12,
    rows: 10,
    targetPercent: 20,
    chutesActive: false,
    blueTarget: 0,
    purpleTarget: 0,
    startPos: { col: 0, row: -1 },
    // Boundary wheels positioned on the outer safe rim (-1 / cols / rows)
    wheels: [
      { col: 2, row: -1 },
      { col: 9, row: -1 },
      { col: 12, row: 4 },
      { col: 6, row: 10 },
      { col: -1, row: 5 }
    ],
    // Blocked quartz pillar cells (non-traversable)
    obstacles: [
      { col: 5, row: 4 },
      { col: 6, row: 4 },
      { col: 5, row: 5 },
      { col: 6, row: 5 }
    ],
    // High-energy special crystal cells
    specials: [
      { col: 2, row: 2 },
      { col: 9, row: 2 },
      { col: 3, row: 7 }
    ],
    // No dangerous hazards in Level 1
    hazards: [],
    hint: "Move along the outer rail to a glowing Boundary Wheel, press SPACE, trace into the grid, and return to the rail to capture!"
  },
  {
    id: 2,
    name: "QUARTZ MAZE",
    subtitle: "Navigate crystalline pillars, first shards, and balance the two chutes.",
    cols: 12,
    rows: 10,
    targetPercent: 30,
    chutesActive: true,
    blueTarget: 150,
    purpleTarget: 150,
    startPos: { col: 0, row: -1 },
    wheels: [
      { col: 3, row: -1 },
      { col: 10, row: -1 },
      { col: 12, row: 3 },
      { col: 12, row: 7 },
      { col: 5, row: 10 },
      { col: -1, row: 4 }
    ],
    obstacles: [
      { col: 3, row: 2 },
      { col: 3, row: 3 },
      { col: 3, row: 4 },
      { col: 8, row: 5 },
      { col: 8, row: 6 },
      { col: 8, row: 7 },
      { col: 5, row: 7 },
      { col: 6, row: 2 }
    ],
    specials: [
      { col: 1, row: 2 },
      { col: 10, row: 2 },
      { col: 6, row: 5 },
      { col: 10, row: 8 }
    ],
    hazards: [
      { col: 5, row: 3, radius: 2.3, safeDur: 3.4, warnDur: 1.6, dangerDur: 2.0, phase: 0.0 },
      { col: 6, row: 7, radius: 2.3, safeDur: 3.4, warnDur: 1.6, dangerDur: 2.0, phase: 3.5 }
    ],
    hint: "Watch amber WARNING glows before shards pulse! Use the bottom slider or Q/E to balance Blue & Purple chutes."
  },
  {
    id: 3,
    name: "RESONANCE CHAMBER",
    subtitle: "Timed sonic waves sweep the chamber while dual chutes demand equilibrium.",
    cols: 12,
    rows: 10,
    targetPercent: 40,
    chutesActive: true,
    blueTarget: 220,
    purpleTarget: 220,
    startPos: { col: -1, row: 4 },
    wheels: [
      { col: 2, row: -1 },
      { col: 9, row: -1 },
      { col: 12, row: 2 },
      { col: 12, row: 7 },
      { col: 8, row: 10 },
      { col: 3, row: 10 },
      { col: -1, row: 2 },
      { col: -1, row: 7 }
    ],
    obstacles: [
      { col: 2, row: 4 },
      { col: 2, row: 5 },
      { col: 9, row: 4 },
      { col: 9, row: 5 },
      { col: 5, row: 1 },
      { col: 6, row: 1 },
      { col: 5, row: 8 },
      { col: 6, row: 8 }
    ],
    specials: [
      { col: 1, row: 1 },
      { col: 10, row: 1 },
      { col: 5, row: 4 },
      { col: 1, row: 8 },
      { col: 10, row: 8 }
    ],
    hazards: [
      { col: 3, row: 2, radius: 2.4, safeDur: 3.0, warnDur: 1.6, dangerDur: 2.1, phase: 0.0 },
      { col: 8, row: 2, radius: 2.4, safeDur: 3.0, warnDur: 1.6, dangerDur: 2.1, phase: 2.2 },
      { col: 3, row: 7, radius: 2.4, safeDur: 3.0, warnDur: 1.6, dangerDur: 2.1, phase: 2.2 },
      { col: 8, row: 7, radius: 2.4, safeDur: 3.0, warnDur: 1.6, dangerDur: 2.1, phase: 0.0 }
    ],
    hint: "Shards alternate in diagonal pairs. Slip across safe corridors during SAFE phases and grab Special Crystals!"
  },
];
