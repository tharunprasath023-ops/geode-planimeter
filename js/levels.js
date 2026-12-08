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
  {
    id: 4,
    name: "HIDDEN GEODE",
    subtitle: "A vast 14x11 cavern with dense crystal pockets and shifting acoustic fields.",
    cols: 14,
    rows: 11,
    targetPercent: 50,
    chutesActive: true,
    blueTarget: 320,
    purpleTarget: 320,
    startPos: { col: 6, row: -1 },
    wheels: [
      { col: 2, row: -1 },
      { col: 7, row: -1 },
      { col: 11, row: -1 },
      { col: 14, row: 3 },
      { col: 14, row: 8 },
      { col: 10, row: 11 },
      { col: 4, row: 11 },
      { col: -1, row: 7 },
      { col: -1, row: 2 }
    ],
    obstacles: [
      { col: 3, row: 2 },
      { col: 4, row: 2 },
      { col: 9, row: 2 },
      { col: 10, row: 2 },
      { col: 6, row: 5 },
      { col: 7, row: 5 },
      { col: 3, row: 8 },
      { col: 4, row: 8 },
      { col: 9, row: 8 },
      { col: 10, row: 8 }
    ],
    specials: [
      { col: 1, row: 1 },
      { col: 12, row: 1 },
      { col: 6, row: 3 },
      { col: 7, row: 7 },
      { col: 1, row: 9 },
      { col: 12, row: 9 }
    ],
    hazards: [
      { col: 2, row: 5, radius: 2.5, safeDur: 2.8, warnDur: 1.5, dangerDur: 2.1, phase: 0.0 },
      { col: 11, row: 5, radius: 2.5, safeDur: 2.8, warnDur: 1.5, dangerDur: 2.1, phase: 3.1 },
      { col: 6, row: 2, radius: 2.2, safeDur: 3.0, warnDur: 1.5, dangerDur: 1.9, phase: 1.5 },
      { col: 7, row: 8, radius: 2.2, safeDur: 3.0, warnDur: 1.5, dangerDur: 1.9, phase: 4.5 },
      { col: 5, row: 6, radius: 2.1, safeDur: 3.2, warnDur: 1.6, dangerDur: 2.0, phase: 2.3 }
    ],
    hint: "Expand outward from already captured territory! Any captured cell is also a safe boundary anchor."
  },
  {
    id: 5,
    name: "THE CRYSTAL CORE",
    subtitle: "The final sanctum. Claim 60% of the core and harmonize both output chutes.",
    cols: 14,
    rows: 12,
    targetPercent: 60,
    chutesActive: true,
    blueTarget: 420,
    purpleTarget: 420,
    startPos: { col: 0, row: -1 },
    wheels: [
      { col: 2, row: -1 },
      { col: 7, row: -1 },
      { col: 11, row: -1 },
      { col: 14, row: 3 },
      { col: 14, row: 8 },
      { col: 11, row: 12 },
      { col: 6, row: 12 },
      { col: 2, row: 12 },
      { col: -1, row: 8 },
      { col: -1, row: 3 }
    ],
    obstacles: [
      { col: 6, row: 5 },
      { col: 7, row: 5 },
      { col: 6, row: 6 },
      { col: 7, row: 6 },
      { col: 2, row: 3 },
      { col: 11, row: 3 },
      { col: 2, row: 8 },
      { col: 11, row: 8 },
      { col: 4, row: 1 },
      { col: 9, row: 10 }
    ],
    specials: [
      { col: 1, row: 1 },
      { col: 12, row: 1 },
      { col: 6, row: 2 },
      { col: 7, row: 9 },
      { col: 3, row: 5 },
      { col: 10, row: 6 },
      { col: 1, row: 10 },
      { col: 12, row: 10 }
    ],
    hazards: [
      { col: 3, row: 2, radius: 2.4, safeDur: 2.7, warnDur: 1.5, dangerDur: 2.1, phase: 0.0 },
      { col: 10, row: 2, radius: 2.4, safeDur: 2.7, warnDur: 1.5, dangerDur: 2.1, phase: 2.0 },
      { col: 4, row: 6, radius: 2.4, safeDur: 2.8, warnDur: 1.5, dangerDur: 2.0, phase: 3.4 },
      { col: 9, row: 5, radius: 2.4, safeDur: 2.8, warnDur: 1.5, dangerDur: 2.0, phase: 1.0 },
      { col: 3, row: 9, radius: 2.4, safeDur: 2.7, warnDur: 1.5, dangerDur: 2.1, phase: 2.5 },
      { col: 10, row: 9, radius: 2.4, safeDur: 2.7, warnDur: 1.5, dangerDur: 2.1, phase: 0.5 }
    ],
    hint: "Carve safe pockets around the perimeter first, then use captured borders to reach the inner sanctum!"
  }
];
