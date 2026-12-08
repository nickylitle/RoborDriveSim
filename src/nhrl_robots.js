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
   "rpm_cap": 7276,
   "adv": {
    "hit_take": 99.4
   }
  },
  "base": "buzzzzkill",
  "nhrl": "buzzzz-kill",
  "note": "Built from roborcv's measurements of 14 NHRL fights (pulled 2026-12-07). Fitted to: top speed 3.36 m/s, launch 0.90 m in 0.5 s, weapon 7276 rpm, spin-up 0.82 s.",
  "sources": {
   "layout": "CAD top view (owner): wheel axle, COG, blade hub, track, wheel size; scaled from a 12 in blade (owner's best memory)",
   "cog_h": "assumed 40 mm",
   "mass": "assumed 98.5 % of 12 lb (roborcv's assumption)",
   "motors": "assumed (motor types not known); gear ratio and current limits fitted to its fights",
   "weapon_speed": "assumed: no tone of its own yet, so Maximizer's (the only 12 lb undercutter tone)",
   "blade_mass": "fitted: the mass that spins up in 0.82 s with the assumed motor at an assumed 150 A ESC limit",
   "hit_take": "fitted per weight class: a full bite by the class's real robots lands at the p90 of measured struck-robot dv (5.46 m/s)"
  },
  "fit": {
   "target": {
    "v99": 3.359,
    "launch": 0.903,
    "rpm": 7276,
    "t90": 0.825,
    "hit_dv": 5.46
   },
   "got": {
    "v99": 3.352,
    "launch": 0.891,
    "t90": 0.822,
    "acc99": 6.38,
    "dec99": 10.06,
    "turn99": 15.64,
    "hit_dv": 3.05
   }
  },
  "fit_limits": [
   "hits: even with no cap a full bite moves the target only 3.30 m/s, not 5.46: the blade carries too little momentum"
  ]
 },
 "maximizer": {
  "name": "Maximizer",
  "archetype": "12 lb thagomizer: wedge box with toed-in 2WD, horizontal key blade at the end of a long tail",
  "mass_g": 5361,
  "cog": {
   "x": -21.2,
   "y": 0,
   "h": 35
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     150,
     95
    ],
    [
     150,
     -95
    ],
    [
     -60,
     -100
    ],
    [
     -85,
     -70
    ],
    [
     -310,
     -32
    ],
    [
     -310,
     32
    ],
    [
     -85,
     70
    ],
    [
     -60,
     100
    ]
   ],
   "z0": 10,
   "z1": 80
  },
  "wheels": [
   {
    "x": 0,
    "y": 120,
    "d": 76,
    "side": "L",
    "driven": true,
    "w": 25,
    "toe": 10
   },
   {
    "x": 0,
    "y": -120,
    "d": 76,
    "side": "R",
    "driven": true,
    "w": 25,
    "toe": 10
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "cleats",
  "skids": [
   {
    "x": 150,
    "y": 70,
    "type": "steel",
    "gap": 3
   },
   {
    "x": 150,
    "y": -70,
    "type": "steel",
    "gap": 3
   },
   {
    "x": -330,
    "y": 0,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "rep_pro_brushless_2207_1900kv",
   "esc_A": 11.6,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 41.04
   }
  },
  "battery": {
   "cells": 6,
   "mAh": 1300,
   "R_mohm": 25
  },
  "weapon": {
   "type": "horizontal",
   "x": -330,
   "y": 0,
   "z": 15,
   "d": 190,
   "mass_g": 804,
   "shape": "disc",
   "thick": 15,
   "teeth": 2,
   "dir": 1,
   "motor": "m4250_600",
   "motors": 1,
   "ratio": 1.408,
   "esc_A": 150,
   "rpm_cap": 7276,
   "adv": {
    "hit_take": 99.4
   }
  },
  "base": "maximizer",
  "nhrl": "maximizer",
  "note": "Built from roborcv's measurements of 16 NHRL fights (pulled 2026-12-07). Fitted to: top speed 3.98 m/s, launch 1.18 m in 0.5 s, weapon 7276 rpm, spin-up 0.82 s.",
  "sources": {
   "layout": "NHRL wiki photos (2023 to 2024), sizes scaled from an assumed 240 mm box width (about +/- 20 %)",
   "cog": "owner: where the toed-in axles meet (10 degree toe assumed, so 21 mm behind the axle)",
   "tire": "wiki: 30A urethane with titanium cleats",
   "battery": "wiki: 6S 1300 mAh",
   "mass": "assumed 98.5 % of 12 lb",
   "motors": "assumed (drive redacted on the wiki; weapon a sensored outrunner); gear ratio and current limits fitted to its fights",
   "weapon_speed": "measured tone",
   "spinup": "measured",
   "blade_mass": "fitted: the mass that spins up in 0.82 s with the assumed motor at an assumed 150 A ESC limit",
   "hit_take": "fitted per weight class: a full bite by the class's real robots lands at the p90 of measured struck-robot dv (5.46 m/s)"
  },
  "fit": {
   "target": {
    "v99": 3.976,
    "launch": 1.179,
    "rpm": 7276,
    "t90": 0.825,
    "hit_dv": 5.46
   },
   "got": {
    "v99": 3.988,
    "launch": 1.194,
    "t90": 0.829,
    "acc99": 8.45,
    "dec99": 14,
    "turn99": 12.42,
    "hit_dv": 4.7
   }
  },
  "fit_limits": [
   "hits: even with no cap a full bite moves the target only 4.70 m/s, not 5.46: the blade carries too little momentum"
  ]
 },
 "pinevictus": {
  "name": "Pinevictus",
  "archetype": "3 lb beater bar: 4WD box, square beater between two uprights at the front, corner forks",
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
     -75,
     82
    ],
    [
     -75,
     -82
    ],
    [
     55,
     -82
    ],
    [
     55,
     82
    ]
   ],
   "z0": 6,
   "z1": 50
  },
  "wheels": [
   {
    "x": 30,
    "y": 72,
    "d": 45,
    "side": "L",
    "driven": true,
    "w": 18
   },
   {
    "x": -50,
    "y": 72,
    "d": 45,
    "side": "L",
    "driven": true,
    "w": 18
   },
   {
    "x": 30,
    "y": -72,
    "d": 45,
    "side": "R",
    "driven": true,
    "w": 18
   },
   {
    "x": -50,
    "y": -72,
    "d": 45,
    "side": "R",
    "driven": true,
    "w": 18
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [
   {
    "x": 110,
    "y": 72,
    "type": "steel"
   },
   {
    "x": 110,
    "y": -72,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "rep_pro_brushless_2006_1900kv_drive_27_1",
   "esc_A": 5,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 23.18
   }
  },
  "battery": {
   "cells": 6,
   "mAh": 550,
   "R_mohm": 45
  },
  "weapon": {
   "type": "drum",
   "x": 85,
   "y": 0,
   "z": 38,
   "d": 70,
   "mass_g": 295,
   "shape": "tube",
   "thick": 90,
   "teeth": 2,
   "dir": 1,
   "motor": "ba2315_1110",
   "motors": 1,
   "ratio": 1.283,
   "esc_A": 60,
   "rpm_cap": 14773,
   "adv": {
    "hit_take": 77.1
   }
  },
  "base": "pinevictus",
  "nhrl": "pinevictus",
  "note": "Built from roborcv's measurements of 9 NHRL fights (pulled 2026-12-07). Fitted to: top speed 4.26 m/s, launch 1.10 m in 0.5 s, weapon 14773 rpm, spin-up 0.75 s.",
  "sources": {
   "layout": "NHRL wiki photo, sizes scaled from an assumed 45 mm wheel (about +/- 20 %)",
   "mass": "assumed 98.5 % of 3 lb",
   "motors": "wiki: Repeat Pro 2006 drive (KV assumed 1900), BadAss 2315 1110 KV weapon (R estimated); gear ratios and current limits fitted",
   "battery": "wiki: 6S (capacity assumed)",
   "weapon_speed": "measured tone",
   "spinup": "measured",
   "blade_mass": "fitted: the mass that spins up in 0.75 s with the assumed motor at an assumed 60 A ESC limit",
   "hit_take": "fitted per weight class: a full bite by the class's real robots lands at the p90 of measured struck-robot dv (5.19 m/s)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (1.45 m against 1.10 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs. Grip is not the limit: 30 lb robots launch 2.13 m at p95 in the 16 ft cage."
  ],
  "fit": {
   "target": {
    "v99": 4.263,
    "launch": 1.105,
    "rpm": 14773,
    "t90": 0.753,
    "hit_dv": 5.19
   },
   "got": {
    "v99": 4.276,
    "launch": 1.454,
    "t90": 0.757,
    "acc99": 12.32,
    "dec99": 14.98,
    "turn99": 13.56,
    "hit_dv": 4.9
   }
  }
 },
 "zenith": {
  "name": "Zenith",
  "archetype": "3 lb wheeled undercutter: a T, wheels at the ends of a wide rear bar, a big belt-driven blade at the front of a neck",
  "mass_g": 1341,
  "cog": {
   "x": 35,
   "y": 0,
   "h": 22
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -30,
     112
    ],
    [
     -30,
     -112
    ],
    [
     28,
     -112
    ],
    [
     28,
     -26
    ],
    [
     150,
     -26
    ],
    [
     150,
     26
    ],
    [
     28,
     26
    ],
    [
     28,
     112
    ]
   ],
   "z0": 6,
   "z1": 42
  },
  "wheels": [
   {
    "x": 0,
    "y": 100,
    "d": 45,
    "side": "L",
    "driven": true,
    "w": 18
   },
   {
    "x": 0,
    "y": -100,
    "d": 45,
    "side": "R",
    "driven": true,
    "w": 18
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "urethane",
  "skids": [
   {
    "x": 150,
    "y": 0,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "rep_compact_1806_mk2_gearmotor",
   "esc_A": 5,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 40.5
   }
  },
  "battery": {
   "cells": 6,
   "mAh": 650,
   "R_mohm": 50
  },
  "weapon": {
   "type": "horizontal",
   "x": 150,
   "y": 0,
   "z": 10,
   "d": 200,
   "mass_g": 196,
   "shape": "bar",
   "thick": 6,
   "teeth": 2,
   "dir": 1,
   "motor": "rep_belt_drive_2812_1800kv",
   "motors": 1,
   "ratio": 2.656,
   "esc_A": 60,
   "rpm_cap": 11575,
   "adv": {
    "hit_take": 77.1
   }
  },
  "base": "zenith",
  "nhrl": "undercutters-3lb",
  "note": "Built from roborcv's measurements of 38 fights by 3 lb horizontal spinners and undercutters (Zenith's own are not processed yet; pulled 2026-12-07). Fitted to: top speed 2.96 m/s, launch 0.72 m in 0.5 s, weapon 11575 rpm, spin-up 0.95 s.",
  "sources": {
   "layout": "NHRL wiki render, sizes scaled from an assumed 220 mm rear bar (about +/- 20 %)",
   "mass": "assumed 98.5 % of 3 lb",
   "motors": "assumed (the wiki lists none)",
   "battery": "assumed",
   "fights": "NOT its own: roborcv has not processed Zenith's fights yet, so it is fitted to all 3 lb horizontal spinners and undercutters (p90 launch, p75 top speed, median tone and spin-up)",
   "weapon_speed": "pooled class tone",
   "spinup": "pooled class spin-up",
   "blade_mass": "fitted: the mass that spins up in 0.95 s with the assumed motor at an assumed 60 A ESC limit",
   "hit_take": "fitted per weight class: a full bite by the class's real robots lands at the p90 of measured struck-robot dv (5.19 m/s)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (1.12 m against 0.72 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs. Grip is not the limit: 30 lb robots launch 2.13 m at p95 in the 16 ft cage."
  ],
  "fit": {
   "target": {
    "v99": 2.959,
    "launch": 0.722,
    "rpm": 11575,
    "t90": 0.946,
    "hit_dv": 5.19
   },
   "got": {
    "v99": 2.963,
    "launch": 1.12,
    "t90": 0.944,
    "acc99": 9.27,
    "dec99": 10.97,
    "turn99": 11.43,
    "hit_dv": 4.55
   }
  }
 }
};
  // the hit size fitted for each weight class (percent of the blade's energy one tooth can take), for every robot
  Object.defineProperty(robots, "hit_take", { value: {"3":77.1,"12":99.4}, enumerable: false });
  if (typeof module !== "undefined" && module.exports) module.exports = robots;
  else { root.RDS = root.RDS || {}; root.RDS.nhrlRobots = robots; }
})(typeof window !== "undefined" ? window : globalThis);
