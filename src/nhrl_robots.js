/* Written by tools/fit_robots.js: real NHRL robots built from roborcv's measurements. Do not edit by hand. */
(function (root) {
  const robots = {
 "buzzzzkill": {
  "name": "Buzzzz-Kill",
  "archetype": "12 lb horizontal undercutter, 2WD at the back, V wedge under the blade",
  "mass_g": 5361,
  "cog": {
   "x": 84,
   "y": 0,
   "h": 40
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -75,
     124
    ],
    [
     -75,
     -124
    ],
    [
     60,
     -124
    ],
    [
     95,
     -165
    ],
    [
     205,
     -25
    ],
    [
     205,
     25
    ],
    [
     95,
     165
    ],
    [
     60,
     124
    ]
   ],
   "z0": 22,
   "z1": 90
  },
  "wheels": [
   {
    "x": 0,
    "y": 143,
    "d": 102,
    "side": "L",
    "driven": true,
    "w": 26
   },
   {
    "x": 0,
    "y": -143,
    "d": 102,
    "side": "R",
    "driven": true,
    "w": 26
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [
   {
    "x": 195,
    "y": 20,
    "type": "steel"
   },
   {
    "x": 195,
    "y": -20,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "rep_pro_brushless_2207_1900kv",
   "esc_A": 7.4,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 66.66
   }
  },
  "battery": {
   "cells": 6,
   "mAh": 1300,
   "R_mohm": 25
  },
  "weapon": {
   "type": "horizontal",
   "x": 142,
   "y": 0,
   "z": 12,
   "d": 305,
   "mass_g": 464,
   "shape": "bar",
   "thick": 12.7,
   "teeth": 2,
   "dir": 1,
   "motor": "m4250_600",
   "motors": 1,
   "ratio": 1.408,
   "esc_A": 150,
   "rpm_cap": 7276
  },
  "base": "buzzzzkill",
  "nhrl": "buzzzz-kill",
  "note": "Built from roborcv's measurements of 14 NHRL fights (pulled 2026-12-07). Fitted to its best fights: top speed 3.36 m/s, launch 0.90 m in 0.5 s, weapon 7276 rpm, spin-up 0.82 s.",
  "sources": {
   "layout": "CAD top view (owner): wheel axle, COG, blade hub, track, wheel size; scaled from a 12 in blade (owner's best memory)",
   "cog_h": "assumed 40 mm",
   "mass": "assumed 98.5 % of 12 lb (roborcv's assumption)",
   "motors": "assumed (motor types not known); gear ratio and current limits fitted to its fights",
   "weapon_speed": "assumed: no tone of its own yet, so Maximizer's (the only 12 lb undercutter tone)",
   "blade_mass": "fitted: the mass that spins up in 0.82 s with the assumed motor at an assumed 150 A ESC limit"
  },
  "fit": {
   "target": {
    "v99": 3.359,
    "launch": 0.903,
    "rpm": 7276,
    "t90": 0.825
   },
   "got": {
    "v99": 3.352,
    "launch": 0.891,
    "t90": 0.822,
    "acc99": 6.38,
    "dec99": 10.06,
    "turn99": 15.64
   }
  }
 },
 "maximizer": {
  "name": "Maximizer",
  "archetype": "12 lb undercutter (layout assumed: Buzzzz-Kill's)",
  "mass_g": 5361,
  "cog": {
   "x": 84,
   "y": 0,
   "h": 40
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -75,
     124
    ],
    [
     -75,
     -124
    ],
    [
     60,
     -124
    ],
    [
     95,
     -165
    ],
    [
     205,
     -25
    ],
    [
     205,
     25
    ],
    [
     95,
     165
    ],
    [
     60,
     124
    ]
   ],
   "z0": 22,
   "z1": 90
  },
  "wheels": [
   {
    "x": 0,
    "y": 143,
    "d": 102,
    "side": "L",
    "driven": true,
    "w": 26
   },
   {
    "x": 0,
    "y": -143,
    "d": 102,
    "side": "R",
    "driven": true,
    "w": 26
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [
   {
    "x": 195,
    "y": 20,
    "type": "steel"
   },
   {
    "x": 195,
    "y": -20,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "rep_pro_brushless_2207_1900kv",
   "esc_A": 11.2,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 56.09
   }
  },
  "battery": {
   "cells": 6,
   "mAh": 1300,
   "R_mohm": 25
  },
  "weapon": {
   "type": "horizontal",
   "x": 142,
   "y": 0,
   "z": 12,
   "d": 305,
   "mass_g": 464,
   "shape": "bar",
   "thick": 12.7,
   "teeth": 2,
   "dir": 1,
   "motor": "m4250_600",
   "motors": 1,
   "ratio": 1.408,
   "esc_A": 150,
   "rpm_cap": 7276
  },
  "base": "maximizer",
  "nhrl": "maximizer",
  "note": "Built from roborcv's measurements of 16 NHRL fights (pulled 2026-12-07). Fitted to its best fights: top speed 3.98 m/s, launch 1.18 m in 0.5 s, weapon 7276 rpm, spin-up 0.82 s.",
  "sources": {
   "layout": "assumed: Buzzzz-Kill's CAD layout (no drawing of Maximizer)",
   "mass": "assumed 98.5 % of 12 lb",
   "motors": "assumed; gear ratio and current limits fitted to its fights",
   "weapon_speed": "measured tone",
   "spinup": "measured",
   "blade_mass": "fitted: the mass that spins up in 0.82 s with the assumed motor at an assumed 150 A ESC limit"
  },
  "fit": {
   "target": {
    "v99": 3.976,
    "launch": 1.179,
    "rpm": 7276,
    "t90": 0.825
   },
   "got": {
    "v99": 3.981,
    "launch": 1.181,
    "t90": 0.822,
    "acc99": 9.7,
    "dec99": 13.47,
    "turn99": 14.24
   }
  }
 },
 "pinevictus": {
  "name": "Pinevictus",
  "archetype": "3 lb beater bar (layout assumed: the Eggbeater archetype)",
  "note": "Built from roborcv's measurements of 9 NHRL fights (pulled 2026-12-07). Fitted to its best fights: top speed 4.26 m/s, launch 1.10 m in 0.5 s, weapon 14773 rpm, spin-up 0.75 s.",
  "mass_g": 1341,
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
   "esc_A": 5,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 28.48
   }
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
   "mass_g": 178,
   "shape": "ring",
   "thick": 55,
   "teeth": 2,
   "dir": 1,
   "motor": "rep_belt_drive_2812_1800kv",
   "motors": 1,
   "ratio": 1.387,
   "esc_A": 60,
   "rpm_cap": 14773
  },
  "base": "pinevictus",
  "nhrl": "pinevictus",
  "sources": {
   "layout": "assumed: the Eggbeater archetype",
   "mass": "assumed 98.5 % of 3 lb",
   "motors": "assumed; gear ratio and current limits fitted",
   "weapon_speed": "measured tone",
   "spinup": "measured",
   "blade_mass": "fitted: the mass that spins up in 0.75 s with the assumed motor at an assumed 60 A ESC limit"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did; it was never driven flat out from rest in free space, or the floor grips less"
  ],
  "fit": {
   "target": {
    "v99": 4.263,
    "launch": 1.105,
    "rpm": 14773,
    "t90": 0.753
   },
   "got": {
    "v99": 4.273,
    "launch": 1.465,
    "t90": 0.757,
    "acc99": 13.58,
    "dec99": 14.24,
    "turn99": 10.25
   }
  }
 },
 "coldsnap": {
  "name": "ColdSnap",
  "archetype": "3 lb undercutter (layout assumed: the Undercutter archetype)",
  "note": "Built from roborcv's measurements of 4 NHRL fights (pulled 2026-12-07). Fitted to its best fights: top speed 3.32 m/s, launch 1.15 m in 0.5 s, weapon 13247 rpm, spin-up 0.95 s.",
  "mass_g": 1341,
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
   "esc_A": 5.1,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 26.48
   }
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
   "mass_g": 122,
   "shape": "bar",
   "thick": 6,
   "teeth": 2,
   "dir": 1,
   "motor": "m2807_1350",
   "motors": 1,
   "ratio": 1.16,
   "esc_A": 60,
   "rpm_cap": 13247
  },
  "base": "coldsnap",
  "nhrl": "coldsnap",
  "sources": {
   "layout": "assumed: the Undercutter archetype",
   "mass": "assumed 98.5 % of 3 lb",
   "motors": "assumed; gear ratio and current limits fitted",
   "weapon_speed": "measured tone",
   "spinup": "measured",
   "blade_mass": "fitted: the mass that spins up in 0.95 s with the assumed motor at an assumed 60 A ESC limit"
  },
  "fit": {
   "target": {
    "v99": 3.322,
    "launch": 1.149,
    "rpm": 13247,
    "t90": 0.946
   },
   "got": {
    "v99": 3.326,
    "launch": 1.168,
    "t90": 0.947,
    "acc99": 10.15,
    "dec99": 12.61,
    "turn99": 13.62
   }
  }
 }
};
  if (typeof module !== "undefined" && module.exports) module.exports = robots;
  else { root.RDS = root.RDS || {}; root.RDS.nhrlRobots = robots; }
})(typeof window !== "undefined" ? window : globalThis);
