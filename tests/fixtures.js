/* Test robots: the archetypes the physics tests were written against (vertical gyro, drum, 4WD chain, eggbeater,
 * undercutter). They were stock robots until 2026-12; the app now offers only Flapjack and the real NHRL robots. */
"use strict";
module.exports = {
 "undercutter": {
  "name": "Undercutter",
  "archetype": "Horizontal undercutter, 2WD rear drive + front skid",
  "note": "A typical beetle undercutter: wheels at the back, the blade low at the front, a skid under the weapon.",
  "mass_g": 1360,
  "cog": {
   "x": 55,
   "y": 0,
   "h": 25
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -50,
     65
    ],
    [
     -50,
     -65
    ],
    [
     80,
     -65
    ],
    [
     120,
     0
    ],
    [
     80,
     65
    ]
   ],
   "z0": 5,
   "z1": 45
  },
  "wheels": [
   {
    "x": 0,
    "y": 85,
    "d": 50,
    "side": "L",
    "driven": true
   },
   {
    "x": 0,
    "y": -85,
    "d": 50,
    "side": "R",
    "driven": true
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [
   {
    "x": 95,
    "y": 0,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "compact1806",
   "esc_A": 20,
   "brake": true,
   "drive_V": 0
  },
  "battery": {
   "cells": 4,
   "mAh": 650,
   "R_mohm": 40
  },
  "weapon": {
   "type": "horizontal",
   "x": 95,
   "y": 0,
   "z": 10,
   "d": 180,
   "mass_g": 250,
   "shape": "bar",
   "thick": 6,
   "teeth": 2,
   "dir": 1,
   "motor": "m2807_1350",
   "motors": 1,
   "ratio": 1.6,
   "esc_A": 40
  }
 },
 "vertical": {
  "name": "Vertical spinner",
  "archetype": "Vertical spinner, 2WD + front forks",
  "note": "Gyro matters: turning with the disc up to speed rolls the robot onto one wheel.",
  "mass_g": 1360,
  "cog": {
   "x": 35,
   "y": 0,
   "h": 28
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -60,
     55
    ],
    [
     -60,
     -55
    ],
    [
     70,
     -55
    ],
    [
     110,
     -40
    ],
    [
     110,
     40
    ],
    [
     70,
     55
    ]
   ],
   "z0": 8,
   "z1": 50
  },
  "wheels": [
   {
    "x": -25,
    "y": 60,
    "d": 50,
    "side": "L",
    "driven": true
   },
   {
    "x": -25,
    "y": -60,
    "d": 50,
    "side": "R",
    "driven": true
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [
   {
    "x": 105,
    "y": 40,
    "type": "steel"
   },
   {
    "x": 105,
    "y": -40,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "compact1806",
   "esc_A": 20,
   "brake": true,
   "drive_V": 0
  },
  "battery": {
   "cells": 4,
   "mAh": 650,
   "R_mohm": 40
  },
  "weapon": {
   "type": "vertical",
   "x": 85,
   "y": 0,
   "z": 62,
   "d": 110,
   "mass_g": 300,
   "shape": "disc",
   "thick": 12,
   "teeth": 2,
   "dir": 1,
   "motor": "m2207_1950",
   "motors": 1,
   "ratio": 1.5,
   "esc_A": 40
  }
 },
 "drum": {
  "name": "Drum spinner",
  "archetype": "Drum, 2WD + front wedgelets",
  "note": "A drum spins about a horizontal axis like a vertical spinner: the same gyro and pitch reaction.",
  "mass_g": 1360,
  "cog": {
   "x": 10,
   "y": 0,
   "h": 30
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -55,
     65
    ],
    [
     -55,
     -65
    ],
    [
     85,
     -65
    ],
    [
     85,
     65
    ]
   ],
   "z0": 8,
   "z1": 50
  },
  "wheels": [
   {
    "x": -20,
    "y": 70,
    "d": 50,
    "side": "L",
    "driven": true
   },
   {
    "x": -20,
    "y": -70,
    "d": 50,
    "side": "R",
    "driven": true
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [
   {
    "x": 85,
    "y": 45,
    "type": "steel"
   },
   {
    "x": 85,
    "y": -45,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "compact1806",
   "esc_A": 20,
   "brake": true,
   "drive_V": 0
  },
  "battery": {
   "cells": 4,
   "mAh": 650,
   "R_mohm": 40
  },
  "weapon": {
   "type": "drum",
   "x": 75,
   "y": 0,
   "z": 36,
   "d": 60,
   "mass_g": 380,
   "shape": "tube",
   "thick": 90,
   "teeth": 2,
   "dir": 1,
   "motor": "m2306_2450",
   "motors": 1,
   "ratio": 1.2,
   "esc_A": 40
  }
 },
 "eggbeater": {
  "name": "Eggbeater",
  "archetype": "Eggbeater (vertical beater between two uprights), 4WD + front forks",
  "note": "The classic beetle eggbeater: a short wide beater on a horizontal axis between two uprights at the front, forks under it, one motor per wheel. It spins about the same axis as a drum, so turning tilts it like a vertical. Numbers read off a photo: replace them with yours.",
  "mass_g": 1360,
  "cog": {
   "x": 10,
   "y": 0,
   "h": 26
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -70,
     70
    ],
    [
     -70,
     -70
    ],
    [
     60,
     -70
    ],
    [
     60,
     70
    ]
   ],
   "z0": 6,
   "z1": 50
  },
  "wheels": [
   {
    "x": 35,
    "y": 72,
    "d": 45,
    "side": "L",
    "driven": true
   },
   {
    "x": -45,
    "y": 72,
    "d": 45,
    "side": "L",
    "driven": true
   },
   {
    "x": 35,
    "y": -72,
    "d": 45,
    "side": "R",
    "driven": true
   },
   {
    "x": -45,
    "y": -72,
    "d": 45,
    "side": "R",
    "driven": true
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [
   {
    "x": 120,
    "y": 45,
    "type": "steel"
   },
   {
    "x": 120,
    "y": -45,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "rep_mini_brushless_1106_mk4_1_28_5_1_3mm",
   "esc_A": 12,
   "brake": true,
   "drive_V": 0
  },
  "battery": {
   "cells": 4,
   "mAh": 650,
   "R_mohm": 40
  },
  "weapon": {
   "type": "drum",
   "x": 88,
   "y": 0,
   "z": 42,
   "d": 75,
   "mass_g": 280,
   "shape": "ring",
   "thick": 55,
   "teeth": 2,
   "dir": 1,
   "motor": "rep_belt_drive_2812_1800kv",
   "motors": 1,
   "ratio": 1.5,
   "esc_A": 40
  }
 },
 "pusher4wd": {
  "name": "4WD pusher",
  "archetype": "4WD wedge / pusher (control bot)",
  "note": "Four wheels, each side chained together on one motor per side. No spinning weapon.",
  "mass_g": 1360,
  "cog": {
   "x": 0,
   "y": 0,
   "h": 25
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -75,
     70
    ],
    [
     -75,
     -70
    ],
    [
     75,
     -70
    ],
    [
     110,
     -60
    ],
    [
     110,
     60
    ],
    [
     75,
     70
    ]
   ],
   "z0": 5,
   "z1": 50
  },
  "wheels": [
   {
    "x": 45,
    "y": 75,
    "d": 50,
    "side": "L",
    "driven": true
   },
   {
    "x": -45,
    "y": 75,
    "d": 50,
    "side": "L",
    "driven": true
   },
   {
    "x": 45,
    "y": -75,
    "d": 50,
    "side": "R",
    "driven": true
   },
   {
    "x": -45,
    "y": -75,
    "d": 50,
    "side": "R",
    "driven": true
   }
  ],
  "linked": true,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [],
  "drive": {
   "motor": "bl2204_27",
   "esc_A": 20,
   "brake": true,
   "drive_V": 0
  },
  "battery": {
   "cells": 4,
   "mAh": 650,
   "R_mohm": 40
  },
  "weapon": {
   "type": "none"
  }
 }
};
