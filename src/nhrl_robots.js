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
   "esc_A": 5.8,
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
    "hit_take": 63.7,
    "catch_mu": 0.02,
    "hit_lever": 0.838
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
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (7.17 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.51 m/s)",
   "catch_mu": "taken from the other classes' fit: this class's robots throw each other on 11.0 % of hits, not the 16.4 % of real hits that launch a robot, even with a grip of 3"
  },
  "fit": {
   "target": {
    "v99": 3.359,
    "launch": 0.903,
    "rpm": 7276,
    "t90": 0.825,
    "hit": {
     "dv90": 5.51,
     "dyaw50": 7.17,
     "thrown": 0.164
    }
   },
   "got": {
    "v99": 3.352,
    "launch": 0.848,
    "t90": 0.822,
    "acc99": 6.27,
    "dec99": 8.29,
    "turn99": 15.39,
    "hit": {
     "dv90": 5.55,
     "dyaw50": 7.2,
     "dyaw90": 20.3,
     "thrown": 0.11,
     "rise90": 0.46,
     "glance": 0.39
    }
   }
  },
  "fit_limits": [
   "hits: these robots cannot throw each other as often as the class's real hits launch a robot (16.4 %), even gripping at 3: horizontal spinners knock robots sideways, and the class's launches come from its verticals and flippers"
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
   "esc_A": 149.5,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 41.59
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
    "hit_take": 63.7,
    "catch_mu": 0.02,
    "hit_lever": 0.838
   }
  },
  "base": "maximizer",
  "nhrl": "maximizer",
  "note": "Built from roborcv's measurements of 23 NHRL fights (pulled 2026-12-07). Fitted to: top speed 3.96 m/s, launch 1.95 m in 0.5 s, weapon 7276 rpm, spin-up 0.82 s.",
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
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (7.17 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.51 m/s)",
   "catch_mu": "taken from the other classes' fit: this class's robots throw each other on 11.0 % of hits, not the 16.4 % of real hits that launch a robot, even with a grip of 3"
  },
  "fit_limits": [
   "drive: needs over 150 A to launch as far as it did; its motors or gearing differ from the assumed ones",
   "hits: these robots cannot throw each other as often as the class's real hits launch a robot (16.4 %), even gripping at 3: horizontal spinners knock robots sideways, and the class's launches come from its verticals and flippers"
  ],
  "fit": {
   "target": {
    "v99": 3.962,
    "launch": 1.952,
    "rpm": 7276,
    "t90": 0.825,
    "hit": {
     "dv90": 5.51,
     "dyaw50": 7.17,
     "thrown": 0.164
    }
   },
   "got": {
    "v99": 3.969,
    "launch": 1.418,
    "t90": 0.829,
    "acc99": 12.03,
    "dec99": 13.07,
    "turn99": 13.89,
    "hit": {
     "dv90": 5.55,
     "dyaw50": 7.2,
     "dyaw90": 20.3,
     "thrown": 0.11,
     "rise90": 0.46,
     "glance": 0.39
    }
   }
  }
 },
 "pinevictus": {
  "name": "Pinevictus",
  "archetype": "3 lb beater: low 4WD rectangle, a rectangular steel loop beater in a slot at the front between two side rails, front wheels beside the beater, hinged forks",
  "mass_g": 1341,
  "cog": {
   "x": 9,
   "y": 0,
   "h": 22
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -112,
     92
    ],
    [
     -112,
     -92
    ],
    [
     105,
     -92
    ],
    [
     105,
     -48
    ],
    [
     30,
     -48
    ],
    [
     30,
     48
    ],
    [
     105,
     48
    ],
    [
     105,
     92
    ]
   ],
   "z0": 1,
   "z1": 37,
   "sides_round": true
  },
  "wheels": [
   {
    "x": 80,
    "y": 72,
    "d": 40,
    "side": "L",
    "driven": true,
    "w": 20
   },
   {
    "x": -100,
    "y": 72,
    "d": 40,
    "side": "L",
    "driven": true,
    "w": 20
   },
   {
    "x": 80,
    "y": -72,
    "d": 40,
    "side": "R",
    "driven": true,
    "w": 20
   },
   {
    "x": -100,
    "y": -72,
    "d": 40,
    "side": "R",
    "driven": true,
    "w": 20
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "wheel_color": 12613786,
  "look": [
   {
    "pts": [
     [
      -80,
      55
     ],
     [
      60,
      55
     ],
     [
      60,
      92
     ],
     [
      -80,
      92
     ]
    ],
    "z0": 1,
    "z1": 37,
    "chamfer": 8,
    "color": 13119791
   },
   {
    "pts": [
     [
      -80,
      -55
     ],
     [
      60,
      -55
     ],
     [
      60,
      -92
     ],
     [
      -80,
      -92
     ]
    ],
    "z0": 1,
    "z1": 37,
    "chamfer": 8,
    "color": 13119791
   },
   {
    "pts": [
     [
      -112,
      -62
     ],
     [
      30,
      -62
     ],
     [
      30,
      62
     ],
     [
      -112,
      62
     ]
    ],
    "z0": 3,
    "z1": 33,
    "color": 2764083
   },
   {
    "pts": [
     [
      -118,
      55
     ],
     [
      -82,
      55
     ],
     [
      -82,
      62
     ],
     [
      -118,
      62
     ]
    ],
    "z0": 3,
    "z1": 30,
    "color": 15658730
   },
   {
    "pts": [
     [
      -118,
      -55
     ],
     [
      -82,
      -55
     ],
     [
      -82,
      -62
     ],
     [
      -118,
      -62
     ]
    ],
    "z0": 3,
    "z1": 30,
    "color": 15658730
   },
   {
    "pts": [
     [
      -108,
      -66
     ],
     [
      40,
      -66
     ],
     [
      52,
      -50
     ],
     [
      52,
      50
     ],
     [
      40,
      66
     ],
     [
      -108,
      66
     ]
    ],
    "z0": 33,
    "z1": 35.5,
    "color": 1776929,
    "metal": true
   },
   {
    "pts": [
     [
      -60,
      -30
     ],
     [
      -15,
      -38
     ],
     [
      5,
      -30
     ],
     [
      5,
      18
     ],
     [
      -15,
      26
     ],
     [
      -60,
      18
     ]
    ],
    "z0": 35.5,
    "z1": 36,
    "color": 15921386
   },
   {
    "side": true,
    "pts": [
     [
      52,
      12
     ],
     [
      52,
      46
     ],
     [
      64,
      54
     ],
     [
      71,
      74
     ],
     [
      88,
      76.5
     ],
     [
      98,
      60
     ],
     [
      102,
      34
     ],
     [
      100,
      12
     ]
    ],
    "holes": [
     {
      "c": [
       78,
       40
      ],
      "r": 4
     },
     [
      [
       77,
       56
      ],
      [
       80,
       70
      ],
      [
       88,
       71
      ],
      [
       93,
       58
      ]
     ]
    ],
    "y0": 48,
    "y1": 58,
    "color": 15987694
   },
   {
    "side": true,
    "pts": [
     [
      52,
      12
     ],
     [
      52,
      46
     ],
     [
      64,
      54
     ],
     [
      71,
      74
     ],
     [
      88,
      76.5
     ],
     [
      98,
      60
     ],
     [
      102,
      34
     ],
     [
      100,
      12
     ]
    ],
    "holes": [
     {
      "c": [
       78,
       40
      ],
      "r": 4
     },
     [
      [
       77,
       56
      ],
      [
       80,
       70
      ],
      [
       88,
       71
      ],
      [
       93,
       58
      ]
     ]
    ],
    "y0": -58,
    "y1": -48,
    "color": 15987694
   },
   {
    "pts": [
     [
      100,
      48
     ],
     [
      114,
      48
     ],
     [
      114,
      80
     ],
     [
      106,
      88
     ],
     [
      100,
      88
     ]
    ],
    "z0": 1,
    "z1": 28,
    "chamfer": 3,
    "color": 4178377
   },
   {
    "pts": [
     [
      100,
      -48
     ],
     [
      114,
      -48
     ],
     [
      114,
      -80
     ],
     [
      106,
      -88
     ],
     [
      100,
      -88
     ]
    ],
    "z0": 1,
    "z1": 28,
    "chamfer": 3,
    "color": 4178377
   },
   {
    "side": true,
    "pts": [
     [
      98,
      22
     ],
     [
      106,
      26
     ],
     [
      138,
      2
     ],
     [
      136,
      0
     ],
     [
      102,
      14
     ]
    ],
    "y0": 58,
    "y1": 66,
    "color": 4474701,
    "metal": true
   },
   {
    "side": true,
    "pts": [
     [
      98,
      22
     ],
     [
      106,
      26
     ],
     [
      138,
      2
     ],
     [
      136,
      0
     ],
     [
      102,
      14
     ]
    ],
    "y0": -66,
    "y1": -58,
    "color": 4474701,
    "metal": true
   },
   {
    "side": true,
    "pts": [
     [
      91,
      40
     ],
     [
      90,
      45
     ],
     [
      87.2,
      49.2
     ],
     [
      83,
      52
     ],
     [
      78,
      53
     ],
     [
      73,
      52
     ],
     [
      68.8,
      49.2
     ],
     [
      66,
      45
     ],
     [
      65,
      40
     ],
     [
      66,
      35
     ],
     [
      68.8,
      30.8
     ],
     [
      73,
      28
     ],
     [
      78,
      27
     ],
     [
      83,
      28
     ],
     [
      87.2,
      30.8
     ],
     [
      90,
      35
     ]
    ],
    "y0": -47,
    "y1": -41,
    "color": 12088115,
    "metal": true
   }
  ],
  "tire": "urethane",
  "skids": [
   {
    "x": 132,
    "y": 62,
    "type": "steel",
    "gap": 1
   },
   {
    "x": 132,
    "y": -62,
    "type": "steel",
    "gap": 1
   },
   {
    "x": 85,
    "y": 54,
    "type": "uhmw",
    "gap": 76.5
   },
   {
    "x": 85,
    "y": -54,
    "type": "uhmw",
    "gap": 76.5
   }
  ],
  "drive": {
   "motor": "rep_pro_brushless_2006_1900kv_drive_27_1",
   "esc_A": 20,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 21.98
   }
  },
  "battery": {
   "cells": 6,
   "mAh": 550,
   "R_mohm": 45
  },
  "weapon": {
   "type": "drum",
   "x": 78,
   "y": 0,
   "z": 40,
   "d": 76,
   "mass_g": 331,
   "shape": "beater",
   "thick": 80,
   "teeth": 2,
   "dir": 1,
   "reverse": true,
   "color": 9277846,
   "motor": "ba2315_1110",
   "motors": 1,
   "ratio": 1.283,
   "esc_A": 59.8,
   "rpm_cap": 14773,
   "adv": {
    "hit_take": 37.2,
    "catch_mu": 0.02,
    "hit_lever": 0.61
   }
  },
  "base": "pinevictus",
  "nhrl": "pinevictus",
  "note": "Built from roborcv's measurements of 11 NHRL fights (pulled 2026-12-07). Fitted to: top speed 4.02 m/s, launch 1.10 m in 0.5 s, weapon 14773 rpm, spin-up 0.75 s.",
  "sources": {
   "layout": "NHRL wiki photo and roborcv's overhead frames for the shape; overall size from roborcv's overhead footprint (240 x 179 mm at p25 over its fights); wheel and beater sizes scaled from the photo (about +/- 15 %)",
   "mass": "assumed 98.5 % of 3 lb",
   "motors": "wiki: Repeat Pro 2006 drive (KV assumed 1900), BadAss 2315 1110 KV weapon (R estimated); gear ratios and current limits fitted",
   "battery": "wiki: 6S (capacity assumed)",
   "spinup": "measured",
   "weapon_reverse": "assumed: a bidirectional weapon ESC, run backwards upside down (not seen in its fights yet)",
   "blade_mass_check": "owner: about 300 g (from memory); the fitted blade should land near it",
   "weapon_speed": "measured tone (246 Hz) read as one beat per turn, about 14,800 rpm: the owner's read too (a beater's tooth and counterweight sit at about the same radius, so its tones are hard to tell apart)",
   "blade_mass": "fitted to its own turning with the weapon at speed: 2.77 rad/s p90 over 3 fights (the weapon's angular momentum resists turning)",
   "weapon_esc": "fitted: the current limit that spins that blade up in 0.75 s with the assumed motor",
   "drive_esc": "assumed 20 A, a typical drive ESC limit (its launches are traction-limited, so they do not set it)",
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (10.65 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.15 m/s)",
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (4.8 %)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (1.10 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 1.53 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage.",
   "hits: even with the least grip a caught tooth can have (0.02), these robots lift each other 10 cm or more on 20.4 % of hits, not the 4.8 % of real hits: struck vertical spinners still roll on their blades' gyros, and struck robots here are full-weight, untouched and at full blade speed"
  ],
  "fit": {
   "target": {
    "v99": 4.019,
    "launch": 1.105,
    "rpm": 14773,
    "t90": 0.753,
    "turn_up": 2.77,
    "hit": {
     "dv90": 5.15,
     "dyaw50": 10.65,
     "thrown": 0.048
    }
   },
   "got": {
    "v99": 4.018,
    "launch": 1.525,
    "t90": 0.752,
    "turn_up": 3.03,
    "acc99": 14.57,
    "dec99": 13.73,
    "turn99": 14.34,
    "hit": {
     "dv90": 5.16,
     "dyaw50": 10.7,
     "dyaw90": 32.4,
     "thrown": 0.204,
     "rise90": 0.27,
     "glance": 0.33
    }
   }
  }
 },
 "zenith": {
  "name": "Zenith",
  "archetype": "3 lb wheeled undercutter: a T, wheels at the ends of a wide rear bar, a big belt-driven blade at the front of a neck",
  "mass_g": 1341,
  "cog": {
   "x": 60,
   "y": 0,
   "h": 22
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -5,
     120
    ],
    [
     -17,
     113
    ],
    [
     -21,
     101
    ],
    [
     -21,
     -101
    ],
    [
     -17,
     -113
    ],
    [
     -5,
     -120
    ],
    [
     8,
     -120
    ],
    [
     22,
     -113
    ],
    [
     28,
     -98
    ],
    [
     28,
     -28
    ],
    [
     150,
     -28
    ],
    [
     150,
     28
    ],
    [
     28,
     28
    ],
    [
     28,
     98
    ],
    [
     22,
     113
    ],
    [
     8,
     120
    ]
   ],
   "z0": 6,
   "z1": 42
  },
  "wheels": [
   {
    "x": 0,
    "y": 107,
    "d": 45,
    "side": "L",
    "driven": true,
    "w": 18
   },
   {
    "x": 0,
    "y": -107,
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
   "esc_A": 20,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 43.86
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
   "z": 6,
   "d": 190,
   "mass_g": 218,
   "shape": "bar",
   "thick": 6,
   "teeth": 1,
   "dir": 1,
   "motor": "rep_belt_drive_2812_1800kv",
   "motors": 1,
   "ratio": 2.656,
   "esc_A": 60,
   "rpm_cap": 11575,
   "adv": {
    "hit_take": 37.2,
    "catch_mu": 0.02,
    "hit_lever": 0.61
   }
  },
  "base": "zenith",
  "nhrl": "zenith",
  "note": "Built from roborcv's measurements of 12 NHRL fights (pulled 2026-12-07). Fitted to: top speed 2.72 m/s, launch 0.59 m in 0.5 s, weapon 11575 rpm, spin-up 0.95 s.",
  "sources": {
   "layout": "NHRL wiki render, sizes scaled from an assumed 220 mm rear bar (about +/- 20 %), widened 7 % (owner: a little wider than Flapjack); blade 190 mm with one tooth, 3 mm off the floor, and COG 60 mm ahead of the axle (owner; the COG place assumed)",
   "mass": "assumed 98.5 % of 3 lb",
   "motors": "assumed (the wiki lists none)",
   "battery": "assumed",
   "weapon_speed": "pooled 3 lb undercutter tone (none of its own heard yet)",
   "spinup": "pooled class spin-up (none of its own heard yet)",
   "blade_mass": "fitted: the mass that spins up in 0.95 s with the assumed motor at an assumed 60 A ESC limit",
   "drive_esc": "assumed 20 A, a typical drive ESC limit (its launches are traction-limited, so they do not set it)",
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (10.65 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.15 m/s)",
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (4.8 %)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (0.59 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 1.05 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage.",
   "hits: even with the least grip a caught tooth can have (0.02), these robots lift each other 10 cm or more on 20.4 % of hits, not the 4.8 % of real hits: struck vertical spinners still roll on their blades' gyros, and struck robots here are full-weight, untouched and at full blade speed"
  ],
  "fit": {
   "target": {
    "v99": 2.724,
    "launch": 0.586,
    "rpm": 11575,
    "t90": 0.946,
    "hit": {
     "dv90": 5.15,
     "dyaw50": 10.65,
     "thrown": 0.048
    }
   },
   "got": {
    "v99": 2.73,
    "launch": 1.047,
    "t90": 0.947,
    "acc99": 10.19,
    "dec99": 8.37,
    "turn99": 14.6,
    "hit": {
     "dv90": 5.16,
     "dyaw50": 10.7,
     "dyaw90": 32.4,
     "thrown": 0.204,
     "rise90": 0.27,
     "glance": 0.33
    }
   }
  }
 },
 "three": {
  "name": ":3",
  "archetype": "3 lb undercutter: a wide plate, wheels at the back corners, a two-tooth S blade on a front pod",
  "mass_g": 1341,
  "cog": {
   "x": 54,
   "y": 0,
   "h": 22
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -51,
     -103
    ],
    [
     -51,
     105
    ],
    [
     -41,
     112
    ],
    [
     41,
     112
    ],
    [
     81,
     74
    ],
    [
     87,
     51
    ],
    [
     124,
     47
    ],
    [
     148,
     28
    ],
    [
     156,
     0
    ],
    [
     148,
     -28
    ],
    [
     124,
     -47
    ],
    [
     87,
     -51
    ],
    [
     81,
     -73
    ],
    [
     41,
     -111
    ],
    [
     -41,
     -111
    ]
   ],
   "z0": 5,
   "z1": 40
  },
  "wheels": [
   {
    "x": 0,
    "y": 88,
    "d": 78,
    "side": "L",
    "driven": true,
    "w": 24
   },
   {
    "x": 0,
    "y": -88,
    "d": 78,
    "side": "R",
    "driven": true,
    "w": 24
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "tire": "foam",
  "skids": [
   {
    "x": 108,
    "y": 0,
    "type": "steel"
   }
  ],
  "drive": {
   "motor": "rep_compact_1806_mk2_gearmotor",
   "esc_A": 149.5,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 63.63
   }
  },
  "battery": {
   "cells": 6,
   "mAh": 650,
   "R_mohm": 50
  },
  "weapon": {
   "type": "horizontal",
   "x": 108,
   "y": 0,
   "z": 6,
   "d": 190,
   "mass_g": 218,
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
    "hit_take": 37.2,
    "catch_mu": 0.02,
    "hit_lever": 0.61
   }
  },
  "base": "three",
  "nhrl": ":3",
  "note": "Built from roborcv's measurements of 6 NHRL fights (pulled 2026-12-07). Fitted to: top speed 3.23 m/s, launch 1.11 m in 0.5 s, weapon 11575 rpm, spin-up 0.95 s.",
  "sources": {
   "layout": "the owner's top-view picture, scaled from its blade (190 mm assumed, the owner's 7 to 8 in; about +/- 10 %); COG from the owner's mark",
   "tire": "owner: foam",
   "mass": "assumed 98.5 % of 3 lb",
   "motors": "assumed (as Zenith's)",
   "battery": "assumed",
   "weapon_speed": "pooled 3 lb undercutter tone (none of its own heard yet)",
   "spinup": "pooled class spin-up (none of its own heard yet)",
   "blade_mass": "fitted: the mass that spins up in 0.95 s with the assumed motor at an assumed 60 A ESC limit",
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (10.65 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.15 m/s)",
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (4.8 %)"
  },
  "fit_limits": [
   "drive: needs over 150 A to launch as far as it did; its motors or gearing differ from the assumed ones",
   "hits: even with the least grip a caught tooth can have (0.02), these robots lift each other 10 cm or more on 20.4 % of hits, not the 4.8 % of real hits: struck vertical spinners still roll on their blades' gyros, and struck robots here are full-weight, untouched and at full blade speed"
  ],
  "fit": {
   "target": {
    "v99": 3.234,
    "launch": 1.109,
    "rpm": 11575,
    "t90": 0.946,
    "hit": {
     "dv90": 5.15,
     "dyaw50": 10.65,
     "thrown": 0.048
    }
   },
   "got": {
    "v99": 3.227,
    "launch": 0.823,
    "t90": 0.947,
    "acc99": 5.56,
    "dec99": 6.98,
    "turn99": 13.99,
    "hit": {
     "dv90": 5.16,
     "dyaw50": 10.7,
     "dyaw90": 32.4,
     "thrown": 0.204,
     "rise90": 0.27,
     "glance": 0.33
    }
   }
  }
 },
 "turbofiend": {
  "name": "TurboFIEND",
  "archetype": "3 lb wide vertical spinner: a wide 2WD box, a narrow two-tooth disc in a slot at the front, two long forks",
  "mass_g": 1341,
  "cog": {
   "x": 6,
   "y": 0,
   "h": 26
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     -42,
     100
    ],
    [
     -42,
     -100
    ],
    [
     40,
     -100
    ],
    [
     40,
     -10
    ],
    [
     12,
     -10
    ],
    [
     12,
     10
    ],
    [
     40,
     10
    ],
    [
     40,
     100
    ]
   ],
   "z0": 6,
   "z1": 52
  },
  "wheels": [
   {
    "x": -6,
    "y": 112,
    "d": 54,
    "side": "L",
    "driven": true,
    "w": 20
   },
   {
    "x": -6,
    "y": -112,
    "d": 54,
    "side": "R",
    "driven": true,
    "w": 20
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "wheel_color": 2829099,
  "look": [
   {
    "pts": [
     [
      -42,
      100
     ],
     [
      -42,
      -100
     ],
     [
      40,
      -100
     ],
     [
      40,
      -10
     ],
     [
      12,
      -10
     ],
     [
      12,
      10
     ],
     [
      40,
      10
     ],
     [
      40,
      100
     ]
    ],
    "z0": 6,
    "z1": 52,
    "chamfer": 4,
    "color": 13116190
   },
   {
    "pts": [
     [
      -42,
      -20
     ],
     [
      36,
      -20
     ],
     [
      36,
      -8
     ],
     [
      -42,
      -8
     ]
    ],
    "z0": 52,
    "z1": 52.6,
    "color": 1710618
   },
   {
    "pts": [
     [
      -42,
      10
     ],
     [
      36,
      10
     ],
     [
      36,
      22
     ],
     [
      -42,
      22
     ]
    ],
    "z0": 52,
    "z1": 52.6,
    "color": 1710618
   },
   {
    "pts": [
     [
      -7,
      62
     ],
     [
      -7.9,
      65.5
     ],
     [
      -10.5,
      68.1
     ],
     [
      -14,
      69
     ],
     [
      -17.5,
      68.1
     ],
     [
      -20.1,
      65.5
     ],
     [
      -21,
      62
     ],
     [
      -20.1,
      58.5
     ],
     [
      -17.5,
      55.9
     ],
     [
      -14,
      55
     ],
     [
      -10.5,
      55.9
     ],
     [
      -7.9,
      58.5
     ]
    ],
    "z0": 52,
    "z1": 52.8,
    "color": 16727435
   },
   {
    "side": true,
    "pts": [
     [
      -40,
      12
     ],
     [
      -34,
      50
     ],
     [
      22,
      56
     ],
     [
      52,
      40
     ],
     [
      50,
      22
     ],
     [
      20,
      8
     ]
    ],
    "y0": 123,
    "y1": 131,
    "color": 14216988
   },
   {
    "side": true,
    "pts": [
     [
      -40,
      12
     ],
     [
      -34,
      50
     ],
     [
      22,
      56
     ],
     [
      52,
      40
     ],
     [
      50,
      22
     ],
     [
      20,
      8
     ]
    ],
    "y0": -131,
    "y1": -123,
    "color": 14216988
   },
   {
    "side": true,
    "pts": [
     [
      24,
      46
     ],
     [
      40,
      50
     ],
     [
      150,
      6
     ],
     [
      150,
      0
     ],
     [
      138,
      0
     ],
     [
      30,
      30
     ]
    ],
    "y0": 88,
    "y1": 100,
    "color": 14216988
   },
   {
    "side": true,
    "pts": [
     [
      24,
      46
     ],
     [
      40,
      50
     ],
     [
      150,
      6
     ],
     [
      150,
      0
     ],
     [
      138,
      0
     ],
     [
      30,
      30
     ]
    ],
    "y0": -100,
    "y1": -88,
    "color": 14216988
   },
   {
    "side": true,
    "pts": [
     [
      28,
      42
     ],
     [
      40,
      46
     ],
     [
      148,
      4.5
     ],
     [
      148,
      1.5
     ],
     [
      36,
      34
     ]
    ],
    "y0": 91,
    "y1": 97,
    "color": 13116190
   },
   {
    "side": true,
    "pts": [
     [
      28,
      42
     ],
     [
      40,
      46
     ],
     [
      148,
      4.5
     ],
     [
      148,
      1.5
     ],
     [
      36,
      34
     ]
    ],
    "y0": -97,
    "y1": -91,
    "color": 13116190
   },
   {
    "side": true,
    "pts": [
     [
      14,
      6
     ],
     [
      44,
      6
     ],
     [
      58,
      14
     ],
     [
      60,
      24
     ],
     [
      40,
      22
     ],
     [
      16,
      18
     ]
    ],
    "y0": -10,
    "y1": 10,
    "color": 12066330
   },
   {
    "side": true,
    "pts": [
     [
      48,
      40
     ],
     [
      47.1,
      44.6
     ],
     [
      44.5,
      48.5
     ],
     [
      40.6,
      51.1
     ],
     [
      36,
      52
     ],
     [
      31.4,
      51.1
     ],
     [
      27.5,
      48.5
     ],
     [
      24.9,
      44.6
     ],
     [
      24,
      40
     ],
     [
      24.9,
      35.4
     ],
     [
      27.5,
      31.5
     ],
     [
      31.4,
      28.9
     ],
     [
      36,
      28
     ],
     [
      40.6,
      28.9
     ],
     [
      44.5,
      31.5
     ],
     [
      47.1,
      35.4
     ]
    ],
    "y0": -16,
    "y1": -6,
    "color": 14715436,
    "metal": true
   }
  ],
  "tire": "urethane",
  "skids": [
   {
    "x": 148,
    "y": 94,
    "type": "uhmw",
    "gap": 1,
    "wall": true
   },
   {
    "x": 148,
    "y": -94,
    "type": "uhmw",
    "gap": 1,
    "wall": true
   }
  ],
  "drive": {
   "motor": "rep_compact_1806_mk2_gearmotor",
   "esc_A": 20,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 29.25
   }
  },
  "battery": {
   "cells": 4,
   "mAh": 650,
   "R_mohm": 45
  },
  "weapon": {
   "type": "vertical",
   "x": 36,
   "y": 0,
   "z": 40,
   "d": 72,
   "mass_g": 225,
   "shape": "disc",
   "thick": 8,
   "teeth": 2,
   "dir": 1,
   "color": 3421754,
   "motor": "rep_2207_antweight_battle_ready_hubmotor_1800kv",
   "motors": 1,
   "ratio": 1.163,
   "esc_A": 60,
   "rpm_cap": 17626,
   "adv": {
    "hit_take": 37.2,
    "catch_mu": 0.02,
    "hit_lever": 0.61
   }
  },
  "base": "turbofiend",
  "nhrl": "turbofiend",
  "note": "Built from roborcv's measurements of 21 NHRL fights (pulled 2026-12-07). Fitted to: top speed 3.30 m/s, launch 0.98 m in 0.5 s, weapon 17626 rpm, spin-up 0.95 s.",
  "sources": {
   "layout": "NHRL wiki photo; sizes scaled against a typical 3 lb robot (about +/- 20 %: roborcv keeps no footprint for it)",
   "mass": "assumed 98.5 % of 3 lb",
   "cog": "assumed: the disc and its motor at the front middle",
   "motors": "assumed (wiki: weapon drive TBA, 2WD): Repeat Compact 1806 drive, a 2207 1800 KV weapon motor on a belt; gear ratios and current limits fitted",
   "battery": "assumed 4S 650 mAh (wiki: TBA)",
   "weapon_speed": "the 3 lb class's median vertical-spinner tone (none of its own heard yet)",
   "spinup": "pooled 3 lb spin-up (none of its own heard yet)",
   "launch": "its best fight (1.86 m) left out as a tracking glitch: over 1.5 times its next best (0.98 m)",
   "blade_mass": "fitted: the mass that spins up in 0.95 s with the assumed motor at an assumed 60 A ESC limit",
   "drive_esc": "assumed 20 A, a typical drive ESC limit (its launches are traction-limited, so they do not set it)",
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (10.65 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.15 m/s)",
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (4.8 %)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (0.98 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 1.20 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage.",
   "hits: even with the least grip a caught tooth can have (0.02), these robots lift each other 10 cm or more on 20.4 % of hits, not the 4.8 % of real hits: struck vertical spinners still roll on their blades' gyros, and struck robots here are full-weight, untouched and at full blade speed"
  ],
  "fit": {
   "target": {
    "v99": 3.297,
    "launch": 0.979,
    "rpm": 17626,
    "t90": 0.946,
    "hit": {
     "dv90": 5.15,
     "dyaw50": 10.65,
     "thrown": 0.048
    }
   },
   "got": {
    "v99": 3.298,
    "launch": 1.199,
    "t90": 0.944,
    "acc99": 10.56,
    "dec99": 10.51,
    "turn99": 12.76,
    "hit": {
     "dv90": 5.16,
     "dyaw50": 10.7,
     "dyaw90": 32.4,
     "thrown": 0.204,
     "rise90": 0.27,
     "glance": 0.33
    }
   }
  }
 },
 "stingoperation": {
  "name": "Sting Operation",
  "archetype": "3 lb hammer saw: a wide 4WD carbon box in a neon-yellow TPU wedge, two long steel forks, a one-tooth blade on one arm that rests lying back and swings over the top",
  "mass_g": 1355,
  "cog": {
   "x": -30,
   "y": -3,
   "h": 34
  },
  "moi_auto": false,
  "moi_gmm2": 22710000,
  "moi_roll": 12060000,
  "moi_pitch": 11500000,
  "body": {
   "pts": [
    [
     -72,
     155
    ],
    [
     -72,
     -155
    ],
    [
     20,
     -155
    ],
    [
     20,
     -172
    ],
    [
     50,
     -172
    ],
    [
     70,
     -160
    ],
    [
     70,
     -63.2
    ],
    [
     214,
     -63.2
    ],
    [
     214,
     -56.8
    ],
    [
     70,
     -56.8
    ],
    [
     70,
     56.8
    ],
    [
     214,
     56.8
    ],
    [
     214,
     63.2
    ],
    [
     70,
     63.2
    ],
    [
     70,
     160
    ],
    [
     50,
     172
    ],
    [
     20,
     172
    ],
    [
     20,
     155
    ]
   ],
   "z0": 3,
   "z1": 44
  },
  "wheels": [
   {
    "x": -50,
    "y": 116,
    "d": 40,
    "side": "L",
    "driven": true,
    "w": 30
   },
   {
    "x": 4,
    "y": 116,
    "d": 40,
    "side": "L",
    "driven": true,
    "w": 30
   },
   {
    "x": -50,
    "y": -116,
    "d": 40,
    "side": "R",
    "driven": true,
    "w": 30
   },
   {
    "x": 4,
    "y": -116,
    "d": 40,
    "side": "R",
    "driven": true,
    "w": 30
   }
  ],
  "linked": true,
  "motors_per_side": 1,
  "wheel_color": 11901818,
  "hub_color": 1907999,
  "look": [
   {
    "pts": [
     [
      34,
      87
     ],
     [
      33.2,
      90.8
     ],
     [
      31.1,
      94.1
     ],
     [
      27.8,
      96.2
     ],
     [
      24,
      97
     ],
     [
      -54,
      97
     ],
     [
      -57.8,
      96.2
     ],
     [
      -61.1,
      94.1
     ],
     [
      -63.2,
      90.8
     ],
     [
      -64,
      87
     ],
     [
      -64,
      -87
     ],
     [
      -63.2,
      -90.8
     ],
     [
      -61.1,
      -94.1
     ],
     [
      -57.8,
      -96.2
     ],
     [
      -54,
      -97
     ],
     [
      24,
      -97
     ],
     [
      27.8,
      -96.2
     ],
     [
      31.1,
      -94.1
     ],
     [
      33.2,
      -90.8
     ],
     [
      34,
      -87
     ]
    ],
    "z0": 6,
    "z1": 8,
    "color": 2500395
   },
   {
    "pts": [
     [
      32,
      86
     ],
     [
      31.3,
      89.4
     ],
     [
      29.4,
      92.4
     ],
     [
      26.4,
      94.3
     ],
     [
      23,
      95
     ],
     [
      -53,
      95
     ],
     [
      -56.4,
      94.3
     ],
     [
      -59.4,
      92.4
     ],
     [
      -61.3,
      89.4
     ],
     [
      -62,
      86
     ],
     [
      -62,
      -86
     ],
     [
      -61.3,
      -89.4
     ],
     [
      -59.4,
      -92.4
     ],
     [
      -56.4,
      -94.3
     ],
     [
      -53,
      -95
     ],
     [
      23,
      -95
     ],
     [
      26.4,
      -94.3
     ],
     [
      29.4,
      -92.4
     ],
     [
      31.3,
      -89.4
     ],
     [
      32,
      -86
     ]
    ],
    "z0": 8,
    "z1": 38,
    "color": 1315862
   },
   {
    "pts": [
     [
      28,
      75
     ],
     [
      27.1,
      79.6
     ],
     [
      24.5,
      83.5
     ],
     [
      20.6,
      86.1
     ],
     [
      16,
      87
     ],
     [
      -50,
      87
     ],
     [
      -54.6,
      86.1
     ],
     [
      -58.5,
      83.5
     ],
     [
      -61.1,
      79.6
     ],
     [
      -62,
      75
     ],
     [
      -62,
      37
     ],
     [
      -61.1,
      32.4
     ],
     [
      -58.5,
      28.5
     ],
     [
      -54.6,
      25.9
     ],
     [
      -50,
      25
     ],
     [
      16,
      25
     ],
     [
      20.6,
      25.9
     ],
     [
      24.5,
      28.5
     ],
     [
      27.1,
      32.4
     ],
     [
      28,
      37
     ]
    ],
    "z0": 38,
    "z1": 40.5,
    "color": 3816256
   },
   {
    "pts": [
     [
      24,
      -19
     ],
     [
      23.1,
      -14.4
     ],
     [
      20.5,
      -10.5
     ],
     [
      16.6,
      -7.9
     ],
     [
      12,
      -7
     ],
     [
      -48,
      -7
     ],
     [
      -52.6,
      -7.9
     ],
     [
      -56.5,
      -10.5
     ],
     [
      -59.1,
      -14.4
     ],
     [
      -60,
      -19
     ],
     [
      -60,
      -81
     ],
     [
      -59.1,
      -85.6
     ],
     [
      -56.5,
      -89.5
     ],
     [
      -52.6,
      -92.1
     ],
     [
      -48,
      -93
     ],
     [
      12,
      -93
     ],
     [
      16.6,
      -92.1
     ],
     [
      20.5,
      -89.5
     ],
     [
      23.1,
      -85.6
     ],
     [
      24,
      -81
     ]
    ],
    "z0": 38,
    "z1": 40.5,
    "color": 3816256
   },
   {
    "pts": [
     [
      70,
      160
     ],
     [
      50,
      172
     ],
     [
      20,
      172
     ],
     [
      20,
      155
     ],
     [
      -60,
      155
     ],
     [
      -64.6,
      154.1
     ],
     [
      -68.5,
      151.5
     ],
     [
      -71.1,
      147.6
     ],
     [
      -72,
      143
     ],
     [
      -72,
      131
     ],
     [
      -30,
      131
     ],
     [
      -30,
      101
     ],
     [
      -12,
      101
     ],
     [
      -12,
      131
     ],
     [
      25,
      131
     ],
     [
      25,
      -131
     ],
     [
      -12,
      -131
     ],
     [
      -12,
      -101
     ],
     [
      -30,
      -101
     ],
     [
      -30,
      -131
     ],
     [
      -72,
      -131
     ],
     [
      -72,
      -143
     ],
     [
      -71.1,
      -147.6
     ],
     [
      -68.5,
      -151.5
     ],
     [
      -64.6,
      -154.1
     ],
     [
      -60,
      -155
     ],
     [
      20,
      -155
     ],
     [
      20,
      -172
     ],
     [
      50,
      -172
     ],
     [
      70,
      -160
     ]
    ],
    "ztop": [
     [
      -72,
      44
     ],
     [
      50,
      44
     ],
     [
      70,
      4
     ]
    ],
    "zbot": [
     [
      -72,
      3
     ],
     [
      70,
      3
     ]
    ],
    "color": 13955098
   },
   {
    "side": true,
    "pts": [
     [
      69,
      2.5
     ],
     [
      66,
      12
     ],
     [
      63,
      26
     ],
     [
      61,
      38
     ],
     [
      61,
      48
     ],
     [
      63,
      55
     ],
     [
      68,
      60
     ],
     [
      75,
      62
     ],
     [
      78,
      57
     ],
     [
      72,
      53
     ],
     [
      70,
      45
     ],
     [
      70.5,
      35
     ],
     [
      73,
      22
     ],
     [
      188,
      7
     ],
     [
      198,
      16
     ],
     [
      202,
      14
     ],
     [
      214,
      1
     ],
     [
      210,
      0.5
     ]
    ],
    "holes": [
     [
      [
       84,
       8
      ],
      [
       148,
       4.6
      ],
      [
       84,
       14
      ]
     ]
    ],
    "y0": 56.825,
    "y1": 63.175,
    "color": 9343640,
    "metal": true
   },
   {
    "side": true,
    "pts": [
     [
      69,
      2.5
     ],
     [
      66,
      12
     ],
     [
      63,
      26
     ],
     [
      61,
      38
     ],
     [
      61,
      48
     ],
     [
      63,
      55
     ],
     [
      68,
      60
     ],
     [
      75,
      62
     ],
     [
      78,
      57
     ],
     [
      72,
      53
     ],
     [
      70,
      45
     ],
     [
      70.5,
      35
     ],
     [
      73,
      22
     ],
     [
      188,
      7
     ],
     [
      198,
      16
     ],
     [
      202,
      14
     ],
     [
      214,
      1
     ],
     [
      210,
      0.5
     ]
    ],
    "holes": [
     [
      [
       84,
       8
      ],
      [
       148,
       4.6
      ],
      [
       84,
       14
      ]
     ]
    ],
    "y0": -63.175,
    "y1": -56.825,
    "color": 9343640,
    "metal": true
   }
  ],
  "tire": "urethane",
  "skids": [
   {
    "x": 210,
    "y": 60,
    "type": "steel",
    "gap": 1,
    "wall": true
   },
   {
    "x": 210,
    "y": -60,
    "type": "steel",
    "gap": 1,
    "wall": true
   }
  ],
  "drive": {
   "motor": "rep_compact_1806_mk2_gearmotor",
   "esc_A": 20,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 27.92
   }
  },
  "battery": {
   "cells": 4,
   "mAh": 650,
   "R_mohm": 45
  },
  "weapon": {
   "type": "vertical",
   "x": 162.8,
   "y": -12,
   "z": 60.1,
   "d": 127,
   "mass_g": 226,
   "shape": "disc",
   "I_override": 0.000224,
   "thick": 4,
   "teeth": 1,
   "dir": -1,
   "color": 11054258,
   "profile": {
    "pts": [
     [
      -45.6,
      -44.2
     ],
     [
      -33.9,
      -34.8
     ],
     [
      -29.1,
      -28.9
     ],
     [
      -33.3,
      -24
     ],
     [
      -35.6,
      -20.4
     ],
     [
      -37.8,
      -15.9
     ],
     [
      -40,
      -9.1
     ],
     [
      -41,
      -2
     ],
     [
      -40.8,
      4.5
     ],
     [
      -40.1,
      8.7
     ],
     [
      -38.5,
      14.2
     ],
     [
      -38.4,
      18.1
     ],
     [
      -34.4,
      23.4
     ],
     [
      -37.2,
      26.3
     ],
     [
      -32,
      31.2
     ],
     [
      -34.2,
      34.5
     ],
     [
      -27.9,
      38.7
     ],
     [
      -29.4,
      42.3
     ],
     [
      -25.5,
      42.9
     ],
     [
      -20.8,
      43
     ],
     [
      -21.5,
      46.6
     ],
     [
      -17.6,
      46.5
     ],
     [
      -12.9,
      45.8
     ],
     [
      -13,
      49.5
     ],
     [
      -9.2,
      48.6
     ],
     [
      -4.8,
      47.1
     ],
     [
      -4.2,
      50.7
     ],
     [
      1,
      48.3
     ],
     [
      3.5,
      46.8
     ],
     [
      4.6,
      50.3
     ],
     [
      8.6,
      47.6
     ],
     [
      11.4,
      45.1
     ],
     [
      13.2,
      48.4
     ],
     [
      16.6,
      44.9
     ],
     [
      18.9,
      42
     ],
     [
      21.2,
      44.9
     ],
     [
      22.9,
      42.6
     ],
     [
      25.7,
      37.7
     ],
     [
      28.4,
      40.2
     ],
     [
      31.5,
      32.4
     ],
     [
      34.6,
      34.3
     ],
     [
      36.3,
      26.1
     ],
     [
      39.6,
      27.5
     ],
     [
      39.9,
      24.7
     ],
     [
      39.8,
      19.2
     ],
     [
      43.4,
      20
     ],
     [
      42.2,
      11.9
     ],
     [
      45.8,
      12.1
     ],
     [
      44.8,
      8.5
     ],
     [
      43.2,
      4.4
     ],
     [
      46.8,
      3.9
     ],
     [
      45.7,
      1.4
     ],
     [
      43,
      -3.2
     ],
     [
      46.5,
      -4.2
     ],
     [
      43.8,
      -7.9
     ],
     [
      33,
      -27.3
     ],
     [
      4.2,
      -37.7
     ],
     [
      -30.6,
      -52
     ]
    ],
    "holes": [
     [
      [
       6,
       0
      ],
      [
       5.71,
       1.85
      ],
      [
       4.85,
       3.53
      ],
      [
       3.53,
       4.85
      ],
      [
       1.85,
       5.71
      ],
      [
       0,
       6
      ],
      [
       -1.85,
       5.71
      ],
      [
       -3.53,
       4.85
      ],
      [
       -4.85,
       3.53
      ],
      [
       -5.71,
       1.85
      ],
      [
       -6,
       0
      ],
      [
       -5.71,
       -1.85
      ],
      [
       -4.85,
       -3.53
      ],
      [
       -3.53,
       -4.85
      ],
      [
       -1.85,
       -5.71
      ],
      [
       0,
       -6
      ],
      [
       1.85,
       -5.71
      ],
      [
       3.53,
       -4.85
      ],
      [
       4.85,
       -3.53
      ],
      [
       5.71,
       -1.85
      ]
     ]
    ]
   },
   "axle_len": 26,
   "motor": "rep_2207_antweight_battle_ready_hubmotor_1800kv",
   "motors": 1,
   "ratio": 1.613,
   "esc_A": 60,
   "brake_A": 2,
   "arm": {
    "px": 8,
    "pz": 52,
    "len": 155,
    "lo_deg": 3,
    "hi_deg": 173,
    "rest_deg": 173,
    "swing_s": 0.2,
    "stall_Nm": 2,
    "mass_g": 200,
    "w": 26,
    "plate": 8,
    "side": 1,
    "color": 1907999,
    "hub_color": 13955098,
    "hub_d": 50,
    "hub_w": 18,
    "saw_hub_color": 14706218,
    "saw_hub_d": 30
   },
   "rpm_cap": 12703,
   "adv": {
    "hit_take": 37.2,
    "catch_mu": 0.02,
    "hit_lever": 0.61
   }
  },
  "base": "stingoperation",
  "nhrl": "stingoperation",
  "note": "Built from roborcv's measurements of 22 NHRL fights (pulled 2026-12-07). Fitted to: top speed 2.55 m/s, launch 0.93 m in 0.5 s, weapon 12703 rpm, spin-up 1.56 s.",
  "sources": {
   "layout": "NHRL's overhead cameras (plan, mapped onto the floor through roborcv's cage calibration, about +/- 5 mm) and mobile-camera close-ups (side shapes and heights, about +/- 20 %), built part by part with the owner checking each",
   "blade": "measured on a mobile-camera frame before W-61, the camera's angle undone by the spoked ring's ellipse; the tooth tip at 63.5 mm (a 5 in swing); 4 mm steel (front-on: its edge against the hub); 201 g, 2.24e-4 kg m2 with the hub motor's can",
   "mass": "assumed 99.6 % of 3 lb",
   "cog": "the parts placed (the blade, hub and arm rest behind the tail): assumed",
   "motors": "assumed: Repeat Compact 1806 drive, one a side, belted to both wheels; a 2207 1800 KV hub motor in the blade; the arm (173 degrees in 0.2 s, 2 N m stall)",
   "battery": "assumed 4S 650 mAh",
   "weapon_speed": "its own tone if heard, else the 3 lb class's median vertical-spinner tone",
   "spinup": "its own if heard, else pooled 3 lb spin-up",
   "arm": "assumed: no arm speeds measured yet",
   "spindown": "owner: let off, the blade coasts for seconds (a light 2 A brake; roborcv's tone stops with the power, so it measures none)",
   "data": "all its NHRL fights in roborcv, every fork build pooled (the forks change little of how it drives)",
   "blade_mass": "fitted: the mass that spins up in 1.56 s with the assumed motor at an assumed 60 A ESC limit",
   "drive_esc": "assumed 20 A, a typical drive ESC limit (its launches are traction-limited, so they do not set it)",
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (10.65 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.15 m/s)",
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (4.8 %)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (0.93 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 0.92 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage."
  ],
  "fit": {
   "target": {
    "v99": 2.554,
    "launch": 0.925,
    "rpm": 12703,
    "t90": 1.563,
    "hit": {
     "dv90": 5.15,
     "dyaw50": 10.65,
     "thrown": 0.048
    }
   },
   "got": {
    "v99": 2.56,
    "launch": 0.919,
    "t90": 0.833,
    "acc99": 9.78,
    "dec99": 8.88,
    "turn99": 13.77,
    "hit": {
     "dv90": 5.16,
     "dyaw50": 10.7,
     "dyaw90": 32.4,
     "thrown": 0.204,
     "rise90": 0.27,
     "glance": 0.33
    }
   }
  }
 },
 "whopper": {
  "name": "Whopper",
  "archetype": "3 lb vertical spinner: a wide white 4WD slab, two sloping forks ahead, a one-tooth disc between tall plates",
  "mass_g": 1341,
  "cog": {
   "x": 17.7,
   "y": 8.3,
   "h": 34.4
  },
  "moi_gmm2": 8013000,
  "moi_roll": 5617000,
  "moi_pitch": 3570000,
  "moi_auto": false,
  "body": {
   "pts": [
    [
     -79.2,
     126.4
    ],
    [
     64.6,
     126.4
    ],
    [
     75.6,
     113.7
    ],
    [
     75.6,
     80
    ],
    [
     79.2,
     79.1
    ],
    [
     79.2,
     62
    ],
    [
     75.6,
     61
    ],
    [
     75.6,
     29.2
    ],
    [
     75.6,
     -11
    ],
    [
     75.6,
     -42.8
    ],
    [
     79.2,
     -43.7
    ],
    [
     79.2,
     -60.7
    ],
    [
     75.6,
     -61.8
    ],
    [
     75.6,
     -113.7
    ],
    [
     64.6,
     -126.4
    ],
    [
     -79.2,
     -126.4
    ],
    [
     -79.2,
     -119.4
    ],
    [
     -46.6,
     -119.3
    ],
    [
     -44.2,
     -117.8
    ],
    [
     -42.8,
     -114.7
    ],
    [
     -43.1,
     -87.8
    ],
    [
     -79.2,
     -87.4
    ],
    [
     -79.2,
     -64.4
    ],
    [
     -78.3,
     -62
    ],
    [
     -78.3,
     62
    ],
    [
     -79.2,
     64.4
    ],
    [
     -79.2,
     87.4
    ],
    [
     -43.2,
     87.7
    ],
    [
     -42.6,
     113
    ],
    [
     -43.7,
     117.2
    ],
    [
     -46.5,
     119.3
    ],
    [
     -79.2,
     119.4
    ]
   ],
   "z0": 4.3,
   "z1": 41.9
  },
  "wheels": [
   {
    "x": 23.2,
    "y": 103.7,
    "d": 48,
    "side": "L",
    "driven": true,
    "w": 20
   },
   {
    "x": -65.3,
    "y": 103.7,
    "d": 48,
    "side": "L",
    "driven": true,
    "w": 20
   },
   {
    "x": 23.2,
    "y": -103.7,
    "d": 48,
    "side": "R",
    "driven": true,
    "w": 20
   },
   {
    "x": -65.3,
    "y": -103.7,
    "d": 48,
    "side": "R",
    "driven": true,
    "w": 20
   }
  ],
  "linked": true,
  "motors_per_side": 1,
  "wheel_color": 14271648,
  "look": [
   {
    "pts": [
     [
      -79.2,
      126.4
     ],
     [
      -1.2,
      126.4
     ],
     [
      -1.2,
      87.4
     ],
     [
      43.9,
      87.4
     ],
     [
      43.9,
      126.4
     ],
     [
      64.6,
      126.4
     ],
     [
      75.6,
      113.7
     ],
     [
      75.6,
      80
     ],
     [
      79.2,
      79.1
     ],
     [
      79.2,
      62
     ],
     [
      75.6,
      61
     ],
     [
      75.6,
      29.2
     ],
     [
      -30.5,
      29.2
     ],
     [
      -33.7,
      32.4
     ],
     [
      -37.5,
      32.4
     ],
     [
      -40.7,
      29.2
     ],
     [
      -40.7,
      -11
     ],
     [
      -37.5,
      -14.2
     ],
     [
      -33.7,
      -14.2
     ],
     [
      -32.1,
      -12.6
     ],
     [
      -24,
      -12.6
     ],
     [
      -21.3,
      -11
     ],
     [
      75.6,
      -11
     ],
     [
      75.6,
      -42.8
     ],
     [
      79.2,
      -43.7
     ],
     [
      79.2,
      -60.7
     ],
     [
      75.6,
      -61.8
     ],
     [
      75.6,
      -113.7
     ],
     [
      64.6,
      -126.4
     ],
     [
      43.9,
      -126.4
     ],
     [
      43.9,
      -87.4
     ],
     [
      -1.2,
      -87.4
     ],
     [
      -1.2,
      -126.4
     ],
     [
      -79.2,
      -126.4
     ],
     [
      -79.2,
      -119.4
     ],
     [
      -46.6,
      -119.3
     ],
     [
      -44.2,
      -117.8
     ],
     [
      -42.8,
      -114.7
     ],
     [
      -43.1,
      -87.8
     ],
     [
      -79.2,
      -87.4
     ],
     [
      -79.2,
      -64.4
     ],
     [
      -78.3,
      -62
     ],
     [
      -78.3,
      62
     ],
     [
      -79.2,
      64.4
     ],
     [
      -79.2,
      87.4
     ],
     [
      -43.2,
      87.7
     ],
     [
      -42.6,
      113
     ],
     [
      -43.7,
      117.2
     ],
     [
      -46.5,
      119.3
     ],
     [
      -79.2,
      119.4
     ]
    ],
    "z0": 4.3,
    "z1": 5.8,
    "color": 14079182
   },
   {
    "pts": [
     [
      -79.2,
      126.4
     ],
     [
      -1.2,
      126.4
     ],
     [
      -1.2,
      87.4
     ],
     [
      43.9,
      87.4
     ],
     [
      43.9,
      126.4
     ],
     [
      64.6,
      126.4
     ],
     [
      75.6,
      113.7
     ],
     [
      75.6,
      80
     ],
     [
      79.2,
      79.1
     ],
     [
      79.2,
      62
     ],
     [
      75.6,
      61
     ],
     [
      75.6,
      29.2
     ],
     [
      -30.5,
      29.2
     ],
     [
      -33.7,
      32.4
     ],
     [
      -37.5,
      32.4
     ],
     [
      -40.7,
      29.2
     ],
     [
      -40.7,
      -11
     ],
     [
      -37.5,
      -14.2
     ],
     [
      -33.7,
      -14.2
     ],
     [
      -32.1,
      -12.6
     ],
     [
      -24,
      -12.6
     ],
     [
      -21.3,
      -11
     ],
     [
      75.6,
      -11
     ],
     [
      75.6,
      -42.8
     ],
     [
      79.2,
      -43.7
     ],
     [
      79.2,
      -60.7
     ],
     [
      75.6,
      -61.8
     ],
     [
      75.6,
      -113.7
     ],
     [
      64.6,
      -126.4
     ],
     [
      43.9,
      -126.4
     ],
     [
      43.9,
      -87.4
     ],
     [
      -1.2,
      -87.4
     ],
     [
      -1.2,
      -126.4
     ],
     [
      -79.2,
      -126.4
     ],
     [
      -79.2,
      -119.4
     ],
     [
      -46.6,
      -119.3
     ],
     [
      -44.2,
      -117.8
     ],
     [
      -42.8,
      -114.7
     ],
     [
      -43.1,
      -87.8
     ],
     [
      -79.2,
      -87.4
     ],
     [
      -79.2,
      -64.4
     ],
     [
      -78.3,
      -62
     ],
     [
      -78.3,
      62
     ],
     [
      -79.2,
      64.4
     ],
     [
      -79.2,
      87.4
     ],
     [
      -43.2,
      87.7
     ],
     [
      -42.6,
      113
     ],
     [
      -43.7,
      117.2
     ],
     [
      -46.5,
      119.3
     ],
     [
      -79.2,
      119.4
     ]
    ],
    "ztop": [
     [
      -79.2,
      36.8
     ],
     [
      -74.2,
      41.9
     ],
     [
      54,
      41.9
     ],
     [
      75.6,
      4.3
     ]
    ],
    "zbot": [
     [
      0,
      5.8
     ]
    ],
    "color": 15460835
   },
   {
    "side": true,
    "pts": [
     [
      -1.2,
      4.3
     ],
     [
      -1.2,
      25.7
     ],
     [
      43.9,
      25.7
     ],
     [
      43.9,
      4.3
     ]
    ],
    "y0": 119.4,
    "y1": 126.4,
    "color": 15460835
   },
   {
    "side": true,
    "pts": [
     [
      -1.2,
      4.3
     ],
     [
      -1.2,
      25.7
     ],
     [
      43.9,
      25.7
     ],
     [
      43.9,
      4.3
     ]
    ],
    "y0": -126.4,
    "y1": -119.4,
    "color": 15460835
   },
   {
    "pts": [
     [
      53.9,
      55.9
     ],
     [
      53.9,
      81.7
     ],
     [
      59.9,
      86.4
     ],
     [
      115,
      86.4
     ],
     [
      150,
      79.5
     ],
     [
      151.8,
      77.8
     ],
     [
      151.8,
      63.3
     ],
     [
      150,
      61.5
     ],
     [
      115,
      54.6
     ],
     [
      57.6,
      54.6
     ]
    ],
    "ztop": [
     [
      53.9,
      41.9
     ],
     [
      60,
      40.3
     ],
     [
      78.7,
      22.8
     ],
     [
      82.2,
      20.6
     ],
     [
      147.8,
      3.6
     ],
     [
      151.8,
      0.2
     ]
    ],
    "zbot": [
     [
      53.9,
      41.9
     ],
     [
      75.6,
      4.3
     ],
     [
      151.8,
      0.2
     ]
    ],
    "color": 14605525
   },
   {
    "pts": [
     [
      53.9,
      -63.5
     ],
     [
      53.9,
      -37.7
     ],
     [
      57.6,
      -36.4
     ],
     [
      115,
      -36.4
     ],
     [
      150,
      -43.3
     ],
     [
      151.8,
      -45.1
     ],
     [
      151.8,
      -59.4
     ],
     [
      151,
      -60.9
     ],
     [
      115,
      -68.2
     ],
     [
      59.9,
      -68.2
     ]
    ],
    "ztop": [
     [
      53.9,
      41.9
     ],
     [
      60,
      40.3
     ],
     [
      78.7,
      22.8
     ],
     [
      82.2,
      20.6
     ],
     [
      147.8,
      3.6
     ],
     [
      151.8,
      0.2
     ]
    ],
    "zbot": [
     [
      53.9,
      41.9
     ],
     [
      75.6,
      4.3
     ],
     [
      151.8,
      0.2
     ]
    ],
    "color": 14605525
   },
   {
    "side": true,
    "pts": [
     [
      -39.4,
      38.4
     ],
     [
      -38.8,
      40.5
     ],
     [
      -37.3,
      41.5
     ],
     [
      -21.9,
      41.8
     ],
     [
      -13.9,
      48.7
     ],
     [
      -1.3,
      49.1
     ],
     [
      26.1,
      58.7
     ],
     [
      29.1,
      61.1
     ],
     [
      33.6,
      69.5
     ],
     [
      45.1,
      73.7
     ],
     [
      48.8,
      72.4
     ],
     [
      56.1,
      61.7
     ],
     [
      57.6,
      58
     ],
     [
      57,
      52.8
     ],
     [
      53.7,
      48.6
     ],
     [
      6.6,
      23.7
     ],
     [
      4.9,
      20.6
     ],
     [
      4.3,
      11.2
     ],
     [
      2,
      9.3
     ],
     [
      -9.8,
      14.8
     ],
     [
      -32.3,
      9.2
     ],
     [
      -34.4,
      9.8
     ],
     [
      -35.7,
      12.5
     ],
     [
      -32.9,
      25.7
     ]
    ],
    "holes": [
     [
      [
       43.3,
       57.5
      ],
      [
       43.9,
       53.9
      ],
      [
       46.7,
       51.6
      ],
      [
       51,
       52.3
      ],
      [
       53.1,
       55.3
      ],
      [
       52.5,
       58.9
      ],
      [
       49.7,
       61.2
      ],
      [
       45.4,
       60.5
      ]
     ],
     [
      [
       12.1,
       35.8
      ],
      [
       14.6,
       35.8
      ],
      [
       36.9,
       47.4
      ],
      [
       38,
       49.3
      ],
      [
       37,
       51.9
      ],
      [
       34,
       53
      ],
      [
       9.8,
       44.4
      ],
      [
       8.9,
       41.5
      ]
     ],
     [
      [
       -5.3,
       35.6
      ],
      [
       -6,
       32.9
      ],
      [
       -4.2,
       31.2
      ],
      [
       3.1,
       31.5
      ],
      [
       5.1,
       33.4
      ],
      [
       3.1,
       38.8
      ],
      [
       1.5,
       40.1
      ],
      [
       -0.5,
       39.8
      ]
     ],
     [
      [
       -24.7,
       17.8
      ],
      [
       -25.1,
       16.1
      ],
      [
       -23.4,
       15.1
      ],
      [
       -12.1,
       17.7
      ],
      [
       -11.2,
       19.4
      ],
      [
       -14.7,
       22.7
      ],
      [
       -19.6,
       22.6
      ]
     ],
     [
      [
       -17.3,
       24.3
      ],
      [
       -15.1,
       25.6
      ],
      [
       -14.3,
       28
      ],
      [
       -15.8,
       30.7
      ],
      [
       -18.3,
       31.2
      ],
      [
       -20.5,
       30
      ],
      [
       -21.3,
       27.5
      ],
      [
       -19.8,
       24.9
      ]
     ],
     [
      [
       -31.4,
       30.4
      ],
      [
       -29.8,
       26.1
      ],
      [
       -30.1,
       21.1
      ],
      [
       -28,
       20.1
      ],
      [
       -23.1,
       25.1
      ],
      [
       -23.3,
       28.3
      ],
      [
       -29.4,
       32.3
      ],
      [
       -30.9,
       31.9
      ]
     ]
    ],
    "y0": 26,
    "y1": 29.2,
    "color": 12172739,
    "metal": true
   },
   {
    "side": true,
    "pts": [
     [
      -39.4,
      38.4
     ],
     [
      -38.8,
      40.5
     ],
     [
      -37.3,
      41.5
     ],
     [
      -21.9,
      41.8
     ],
     [
      -13.9,
      48.7
     ],
     [
      -1.3,
      49.1
     ],
     [
      26.1,
      58.7
     ],
     [
      29.1,
      61.1
     ],
     [
      33.6,
      69.5
     ],
     [
      45.1,
      73.7
     ],
     [
      48.8,
      72.4
     ],
     [
      56.1,
      61.7
     ],
     [
      57.6,
      58
     ],
     [
      57,
      52.8
     ],
     [
      53.7,
      48.6
     ],
     [
      6.6,
      23.7
     ],
     [
      4.9,
      20.6
     ],
     [
      4.3,
      11.2
     ],
     [
      2,
      9.3
     ],
     [
      -9.8,
      14.8
     ],
     [
      -32.3,
      9.2
     ],
     [
      -34.4,
      9.8
     ],
     [
      -35.7,
      12.5
     ],
     [
      -32.9,
      25.7
     ]
    ],
    "holes": [
     [
      [
       43.2,
       56.8
      ],
      [
       44.3,
       53.3
      ],
      [
       47.5,
       51.5
      ],
      [
       51.6,
       52.7
      ],
      [
       53.2,
       56
      ],
      [
       52.1,
       59.5
      ],
      [
       48.9,
       61.3
      ],
      [
       45.4,
       60.5
      ]
     ],
     [
      [
       9,
       43.3
      ],
      [
       8.9,
       41.5
      ],
      [
       11.3,
       36.6
      ],
      [
       13.9,
       35.5
      ],
      [
       36.6,
       47.2
      ],
      [
       37.9,
       50
      ],
      [
       36.6,
       52.5
      ],
      [
       34.4,
       53.1
      ],
      [
       10.5,
       44.7
      ]
     ],
     [
      [
       -5.9,
       30.8
      ],
      [
       1.7,
       30.8
      ],
      [
       3.6,
       31.7
      ],
      [
       4,
       34.1
      ],
      [
       1.1,
       39.5
      ],
      [
       -1.5,
       39.8
      ],
      [
       -6.9,
       35.4
      ],
      [
       -7.5,
       33.3
      ]
     ],
     [
      [
       -13.9,
       24.6
      ],
      [
       -12.8,
       28.1
      ],
      [
       -14.4,
       31.4
      ],
      [
       -18.5,
       32.7
      ],
      [
       -21.7,
       30.9
      ],
      [
       -22.8,
       27.4
      ],
      [
       -21.2,
       24.1
      ],
      [
       -17,
       22.8
      ]
     ],
     [
      [
       -22,
       17.7
      ],
      [
       -20.4,
       16
      ],
      [
       -16.2,
       16.6
      ],
      [
       -15.2,
       18.1
      ],
      [
       -16.2,
       19.5
      ],
      [
       -19.7,
       19.9
      ]
     ],
     [
      [
       -30.4,
       28.4
      ],
      [
       -29.4,
       24.1
      ],
      [
       -27.2,
       23.7
      ],
      [
       -25.7,
       25.7
      ],
      [
       -26.2,
       30.6
      ],
      [
       -28.7,
       33.8
      ],
      [
       -31.6,
       34.7
      ],
      [
       -32.7,
       32.7
      ]
     ]
    ],
    "y0": -11,
    "y1": -7.8,
    "color": 12172739,
    "metal": true
   },
   {
    "side": true,
    "pts": [
     [
      26.6,
      54.4
     ],
     [
      30.6,
      62.1
     ],
     [
      30.8,
      67.6
     ],
     [
      32.8,
      72.7
     ],
     [
      31.3,
      101.7
     ],
     [
      33.2,
      104.6
     ],
     [
      37.3,
      105.5
     ],
     [
      40.6,
      103
     ],
     [
      51.3,
      83.3
     ],
     [
      57.8,
      81.7
     ],
     [
      63.2,
      78.9
     ],
     [
      67.6,
      75.2
     ],
     [
      71.2,
      70.6
     ],
     [
      73.8,
      65.3
     ],
     [
      75,
      59.8
     ],
     [
      74.4,
      49.8
     ],
     [
      71.4,
      42.5
     ],
     [
      65.6,
      35.7
     ],
     [
      61.3,
      40.7
     ],
     [
      54,
      41.9
     ],
     [
      48.2,
      41.2
     ],
     [
      55.6,
      50.4
     ],
     [
      57.5,
      54.2
     ],
     [
      57.7,
      57
     ],
     [
      56.6,
      61
     ],
     [
      52.6,
      64.8
     ],
     [
      48.6,
      65.9
     ],
     [
      44.5,
      65.2
     ]
    ],
    "holes": [
     [
      [
       35.4,
       102.6
      ],
      [
       34.2,
       100
      ],
      [
       35.4,
       98.6
      ],
      [
       37,
       98.6
      ],
      [
       38.2,
       101.2
      ],
      [
       37,
       102.6
      ]
     ]
    ],
    "y0": 29.2,
    "y1": 38.7,
    "color": 15987180,
    "metal": false
   },
   {
    "side": true,
    "pts": [
     [
      26.6,
      54.4
     ],
     [
      30.6,
      62.1
     ],
     [
      30.8,
      67.6
     ],
     [
      32.8,
      72.7
     ],
     [
      31.3,
      101.7
     ],
     [
      33.2,
      104.6
     ],
     [
      37.3,
      105.5
     ],
     [
      40.6,
      103
     ],
     [
      61.8,
      63.8
     ],
     [
      63.4,
      59.5
     ],
     [
      63.3,
      52.8
     ],
     [
      61.6,
      48.6
     ],
     [
      57,
      43.6
     ],
     [
      53.9,
      41.9
     ],
     [
      48.8,
      41.9
     ],
     [
      56.4,
      51.6
     ],
     [
      57.7,
      57
     ],
     [
      57.1,
      59.7
     ],
     [
      54.9,
      63.2
     ],
     [
      52.6,
      64.8
     ],
     [
      48.6,
      65.9
     ],
     [
      43.2,
      64.5
     ]
    ],
    "holes": [
     [
      [
       37.3,
       102.4
      ],
      [
       34.5,
       101.8
      ],
      [
       34.2,
       100
      ],
      [
       35.2,
       98.8
      ],
      [
       37.9,
       99.4
      ],
      [
       38.3,
       100.9
      ]
     ]
    ],
    "y0": -20.5,
    "y1": -11,
    "color": 15987180,
    "metal": false
   },
   {
    "side": true,
    "pts": [
     [
      10.1,
      38.6
     ],
     [
      10.1,
      44.3
     ],
     [
      44.5,
      65.2
     ],
     [
      48.6,
      65.9
     ],
     [
      51.5,
      65.3
     ],
     [
      54.9,
      63.2
     ],
     [
      56.7,
      60.7
     ],
     [
      57.7,
      57
     ],
     [
      57,
      52.9
     ],
     [
      48.2,
      41.2
     ],
     [
      48.2,
      38.6
     ]
    ],
    "holes": [
     [
      [
       45,
       59.9
      ],
      [
       43.5,
       56.8
      ],
      [
       44.5,
       53.4
      ],
      [
       48.2,
       51.6
      ],
      [
       51.4,
       52.9
      ],
      [
       52.9,
       56
      ],
      [
       51.9,
       59.4
      ],
      [
       48.2,
       61.2
      ]
     ]
    ],
    "y0": 29.2,
    "y1": 49.5,
    "color": 15460835,
    "metal": false
   },
   {
    "side": true,
    "pts": [
     [
      10.1,
      44.3
     ],
     [
      45.8,
      65.6
     ],
     [
      50,
      65.8
     ],
     [
      52.8,
      64.8
     ],
     [
      55.8,
      62.1
     ],
     [
      57.2,
      59.4
     ],
     [
      57.7,
      55.6
     ],
     [
      56.9,
      52.5
     ],
     [
      48.2,
      41.2
     ],
     [
      48.2,
      38.6
     ],
     [
      10.1,
      38.6
     ]
    ],
    "holes": [
     [
      [
       43.5,
       56
      ],
      [
       45,
       52.9
      ],
      [
       48.2,
       51.6
      ],
      [
       51.9,
       53.4
      ],
      [
       52.9,
       56.8
      ],
      [
       51.4,
       59.9
      ],
      [
       48.2,
       61.2
      ],
      [
       44.5,
       59.4
      ]
     ]
    ],
    "y0": -31.3,
    "y1": -11,
    "color": 15460835,
    "metal": false
   },
   {
    "side": true,
    "pts": [
     [
      -33.4,
      41.9
     ],
     [
      -33.4,
      43.1
     ],
     [
      19.5,
      68.1
     ],
     [
      20.3,
      66.3
     ],
     [
      18.4,
      60.9
     ],
     [
      6.9,
      55.5
     ],
     [
      5.2,
      50.7
     ],
     [
      9.3,
      41.9
     ]
    ],
    "y0": 8.6,
    "y1": 37.2,
    "color": 15460835
   },
   {
    "side": true,
    "pts": [
     [
      -33.4,
      41.9
     ],
     [
      -33.4,
      43.1
     ],
     [
      19.5,
      68.1
     ],
     [
      20.3,
      66.3
     ],
     [
      18.4,
      60.9
     ],
     [
      6.9,
      55.5
     ],
     [
      5.2,
      50.7
     ],
     [
      9.3,
      41.9
     ]
    ],
    "y0": -19,
    "y1": -8.9,
    "color": 15460835
   },
   {
    "side": true,
    "pts": [
     [
      -4.5,
      27.8
     ],
     [
      -5.3,
      32.6
     ],
     [
      -7.5,
      36.9
     ],
     [
      -10.9,
      40.3
     ],
     [
      -15.2,
      42.5
     ],
     [
      -20,
      43.3
     ],
     [
      -24.8,
      42.5
     ],
     [
      -29.1,
      40.3
     ],
     [
      -32.5,
      36.9
     ],
     [
      -34.7,
      32.6
     ],
     [
      -35.5,
      27.8
     ],
     [
      -34.7,
      23
     ],
     [
      -32.5,
      18.7
     ],
     [
      -29.1,
      15.3
     ],
     [
      -24.8,
      13.1
     ],
     [
      -20,
      12.3
     ],
     [
      -15.2,
      13.1
     ],
     [
      -10.9,
      15.3
     ],
     [
      -7.5,
      18.7
     ],
     [
      -5.3,
      23
     ]
    ],
    "y0": -23.4,
    "y1": 27.6,
    "color": 3422013,
    "metal": true
   }
  ],
  "tire": "urethane40",
  "skids": [
   {
    "x": 150,
    "y": 70.5,
    "type": "steel",
    "gap": 0.3,
    "wall": true
   },
   {
    "x": 150,
    "y": -52.3,
    "type": "steel",
    "gap": 0.3,
    "wall": true
   },
   {
    "x": 110,
    "y": 70.5,
    "type": "steel",
    "gap": 2.4
   },
   {
    "x": 110,
    "y": -52.3,
    "type": "steel",
    "gap": 2.4
   },
   {
    "x": 36,
    "y": 34,
    "type": "steel",
    "gap": 105.6
   },
   {
    "x": 36,
    "y": -15.8,
    "type": "steel",
    "gap": 105.6
   }
  ],
  "drive": {
   "motor": "rep_compact_1806_mk2_gearmotor",
   "esc_A": 80,
   "brake": true,
   "drive_V": 0,
   "adv": {}
  },
  "battery": {
   "cells": 4,
   "mAh": 850,
   "R_mohm": 35
  },
  "weapon": {
   "type": "vertical",
   "x": 48.2,
   "y": 0,
   "z": 56.4,
   "d": 101.6,
   "mass_g": 140,
   "I_override": 0.000156,
   "shape": "disc",
   "thick": 7.6,
   "teeth": 1,
   "dir": 1,
   "color": 10779205,
   "axle_len": 80,
   "profile": {
    "pts": [
     [
      -44.3,
      4.6
     ],
     [
      -42.8,
      11.1
     ],
     [
      -40.4,
      17.3
     ],
     [
      -37.1,
      23.1
     ],
     [
      -33,
      28.3
     ],
     [
      -28.2,
      32.9
     ],
     [
      -22.8,
      36.7
     ],
     [
      -16.9,
      39.7
     ],
     [
      -10.6,
      41.9
     ],
     [
      -4.1,
      43.1
     ],
     [
      2.6,
      43.3
     ],
     [
      9.2,
      42.6
     ],
     [
      15.6,
      40.9
     ],
     [
      21.7,
      38.3
     ],
     [
      27.4,
      34.9
     ],
     [
      23.7,
      24.4
     ],
     [
      22,
      16.6
     ],
     [
      21.1,
      8.7
     ],
     [
      21,
      0.8
     ],
     [
      21.7,
      -7.2
     ],
     [
      23.3,
      -15
     ],
     [
      25.7,
      -22.6
     ],
     [
      28.2,
      -27
     ],
     [
      31.9,
      -30.6
     ],
     [
      37.9,
      -33.9
     ],
     [
      31.1,
      -40.2
     ],
     [
      26.2,
      -43.2
     ],
     [
      4.3,
      -36.5
     ],
     [
      2.2,
      -34.9
     ],
     [
      -5,
      -26.2
     ],
     [
      -15.3,
      -19
     ],
     [
      -25.1,
      -8.2
     ],
     [
      -36.1,
      0.2
     ]
    ],
    "holes": [
     [
      [
       15,
       19.3
      ],
      [
       13.8,
       19.3
      ],
      [
       12.9,
       18.5
      ],
      [
       12.9,
       17.1
      ],
      [
       13.8,
       16.2
      ],
      [
       15,
       16.2
      ],
      [
       15.9,
       17.1
      ],
      [
       15.9,
       18.5
      ]
     ],
     [
      [
       -10.2,
       16.7
      ],
      [
       -5.9,
       18.6
      ],
      [
       8.7,
       21.5
      ],
      [
       11.2,
       22.6
      ],
      [
       13,
       24.6
      ],
      [
       15.6,
       31
      ],
      [
       15.8,
       32.4
      ],
      [
       15.2,
       34.1
      ],
      [
       13.6,
       35.2
      ],
      [
       7.7,
       36.6
      ],
      [
       1.7,
       37.1
      ],
      [
       -4.4,
       36.7
      ],
      [
       -10.3,
       35.4
      ],
      [
       -16,
       33.2
      ],
      [
       -21.3,
       30.2
      ],
      [
       -26.1,
       26.4
      ],
      [
       -30.2,
       22
      ],
      [
       -33.7,
       17
      ],
      [
       -34.1,
       15.2
      ],
      [
       -33.7,
       13.8
      ],
      [
       -32.4,
       12.5
      ],
      [
       -26.2,
       9.5
      ],
      [
       -23.5,
       9.3
      ],
      [
       -20.9,
       10.2
      ]
     ],
     [
      [
       -8.5,
       -7.8
      ],
      [
       -5.8,
       -9.9
      ],
      [
       -0.9,
       -11.5
      ],
      [
       4.1,
       -10.7
      ],
      [
       7.1,
       -9
      ],
      [
       10.3,
       -5.1
      ],
      [
       11.5,
       -0.1
      ],
      [
       11,
       3.3
      ],
      [
       8.5,
       7.8
      ],
      [
       5.8,
       9.9
      ],
      [
       0.9,
       11.5
      ],
      [
       -4.1,
       10.7
      ],
      [
       -7.1,
       9
      ],
      [
       -10.3,
       5.1
      ],
      [
       -11.5,
       0.1
      ],
      [
       -11,
       -3.3
      ]
     ],
     [
      [
       6.7,
       -20.6
      ],
      [
       6.6,
       -21.8
      ],
      [
       7.4,
       -22.8
      ],
      [
       8.8,
       -22.9
      ],
      [
       9.7,
       -22.1
      ],
      [
       9.8,
       -20.9
      ],
      [
       9,
       -19.9
      ],
      [
       7.8,
       -19.7
      ]
     ],
     [
      [
       -23.2,
       2
      ],
      [
       -22,
       2
      ],
      [
       -21.1,
       2.8
      ],
      [
       -21.1,
       4.3
      ],
      [
       -22,
       5.1
      ],
      [
       -23.2,
       5.1
      ],
      [
       -24.1,
       4.3
      ],
      [
       -24.2,
       3.1
      ]
     ]
    ]
   },
   "motor": "ba2315_1110",
   "motors": 1,
   "ratio": 1.2,
   "esc_A": 50,
   "brake_A": 9,
   "rpm_cap": 21400,
   "adv": {
    "kv": 2000,
    "R": 0.0487,
    "eta": 0.85,
    "drag0": 0.003,
    "drag": 3e-9,
    "hit_take": 37.2,
    "catch_mu": 0.02,
    "hit_lever": 0.61
   }
  },
  "base": "whopper",
  "nhrl": "whopper",
  "note": "Built from its owner's CAD; roborcv's measurements of its 4 NHRL fights (pulled 2026-12-07) only check it. Its fights: top speed 2.55 m/s, launch 0.93 m in 0.5 s.",
  "sources": {
   "layout": "the owner's CAD (Whop4r_Assy_2.step): chassis, forks, plates, ears, wheel places, hoop shape and axle",
   "tire": "owner: 48 mm 40A urethane treads over the CAD's 34 mm hubs (40A grip estimated from the measured 20-30A)",
   "mass": "1341 g: the CAD's parts at the owner's materials (TPU chassis, steel hoop, the rest aluminium), catalogue motors and battery, ESCs assumed; the chassis's TPU fill set to make the total",
   "cog": "the CAD's parts summed",
   "moi": "the CAD's parts summed (yaw, roll and pitch about the COG)",
   "motors": "CAD: one Repeat Compact 1806 Mk2 (22.6:1) per side, belted 17T to 17T (1:1) to both wheels; a 2315 weapon motor (2000 KV assumed: see weapon)",
   "drive_esc": "owner: Vortex 80 ESCs with no current limit set (80 A here: the motor and battery set the current)",
   "battery": "owner: 4S; CAD: an 850 mAh pack",
   "weapon": "CAD: hoop inertia 1.56e-4 kg m2 with its pulley, one tooth, belted 1.2 to 1 (about 36T to 30T); weapon ESC limit 60 A assumed; its speed capped at 21,000 rpm, a 250 mph tip (owner, to confirm with the builder; no tone of its own resolved)",
   "forks": "skids at their tips (also meeting walls) and middles; the sim does not lift a robot up them yet",
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (10.65 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.15 m/s)",
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (4.8 %)"
  },
  "fit_limits": [
   "drive: built from CAD, not fitted: its top speed is 3.77 m/s against 2.27 to 2.68 m/s in its fights (4S, the owner says; the fights may not be at full stick, or the transmitter's throttle rates are under 100 %)",
   "drive: built from CAD, not fitted: it launches 1.34 m in 0.5 s against 0.24 to 0.93 m in its fights (its drive ESCs run without a current limit)",
   "hits: even with the least grip a caught tooth can have (0.02), these robots lift each other 10 cm or more on 20.4 % of hits, not the 4.8 % of real hits: struck vertical spinners still roll on their blades' gyros, and struck robots here are full-weight, untouched and at full blade speed"
  ],
  "fit": {
   "target": {
    "v99": 2.549,
    "launch": 0.932,
    "hit": {
     "dv90": 5.15,
     "dyaw50": 10.65,
     "thrown": 0.048
    }
   },
   "got": {
    "v99": 3.775,
    "launch": 1.341,
    "t90": 1.347,
    "rpm": 21027,
    "acc99": 12.31,
    "dec99": 7.62,
    "turn99": 12.23,
    "hit": {
     "dv90": 5.16,
     "dyaw50": 10.7,
     "dyaw90": 32.4,
     "thrown": 0.204,
     "rise90": 0.27,
     "glance": 0.33
    }
   }
  }
 }
};
  // the hit size fitted for each weight class (percent of the blade's energy one tooth can take), for every robot
  Object.defineProperty(robots, "hit_take", { value: {"3":37.2,"12":63.7}, enumerable: false });
  // a caught tooth's grip fitted for each weight class (src/physics.js toothPush), for every robot
  Object.defineProperty(robots, "catch_mu", { value: {"3":0.02,"12":0.02}, enumerable: false });
  // the share of a tooth's sideways offset from the struck robot's COG that turns it, fitted for each weight class
  Object.defineProperty(robots, "hit_lever", { value: {"3":0.61,"12":0.838}, enumerable: false });
  if (typeof module !== "undefined" && module.exports) module.exports = robots;
  else { root.RDS = root.RDS || {}; root.RDS.nhrlRobots = robots; }
})(typeof window !== "undefined" ? window : globalThis);
