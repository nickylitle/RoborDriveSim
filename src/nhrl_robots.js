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
    "hit_take": 63.7,
    "catch_mu": 0.069,
    "hit_lever": 0.993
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
   "catch_mu": "taken from the other classes' fit: this class's robots throw each other on 7.7 % of hits, not the 16.4 % of real hits that launch a robot, even with a grip of 3"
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
    "launch": 0.891,
    "t90": 0.822,
    "acc99": 6.38,
    "dec99": 10.06,
    "turn99": 15.64,
    "hit": {
     "dv90": 5.51,
     "dyaw50": 7,
     "dyaw90": 22.6,
     "thrown": 0.077,
     "rise90": 0.38,
     "glance": 0.59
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
    "G": 41.32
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
    "catch_mu": 0.069,
    "hit_lever": 0.993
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
   "catch_mu": "taken from the other classes' fit: this class's robots throw each other on 7.7 % of hits, not the 16.4 % of real hits that launch a robot, even with a grip of 3"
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
    "v99": 3.962,
    "launch": 1.446,
    "t90": 0.829,
    "acc99": 12.66,
    "dec99": 13.85,
    "turn99": 12.85,
    "hit": {
     "dv90": 5.51,
     "dyaw50": 7,
     "dyaw90": 22.6,
     "thrown": 0.077,
     "rise90": 0.38,
     "glance": 0.59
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
    "gap": 84
   },
   {
    "x": 85,
    "y": -54,
    "type": "uhmw",
    "gap": 84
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
   "motor": "ba2315_1110",
   "motors": 1,
   "ratio": 1.283,
   "esc_A": 59.8,
   "rpm_cap": 14773,
   "adv": {
    "hit_take": 32.7,
    "catch_mu": 0.069,
    "hit_lever": 0.585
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
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (12.2 %)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (1.10 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 1.46 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage."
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
     "thrown": 0.122
    }
   },
   "got": {
    "v99": 4.018,
    "launch": 1.462,
    "t90": 0.752,
    "turn_up": 3.02,
    "acc99": 15.39,
    "dec99": 13.8,
    "turn99": 13.49,
    "hit": {
     "dv90": 4.66,
     "dyaw50": 9.9,
     "dyaw90": 27,
     "thrown": 0.12,
     "rise90": 0.17,
     "glance": 0.51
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
    "hit_take": 32.7,
    "catch_mu": 0.069,
    "hit_lever": 0.585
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
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (12.2 %)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (0.59 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 1.04 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage."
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
     "thrown": 0.122
    }
   },
   "got": {
    "v99": 2.73,
    "launch": 1.037,
    "t90": 0.947,
    "acc99": 10.12,
    "dec99": 9.8,
    "turn99": 14.75,
    "hit": {
     "dv90": 4.66,
     "dyaw50": 9.9,
     "dyaw90": 27,
     "thrown": 0.12,
     "rise90": 0.17,
     "glance": 0.51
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
    "hit_take": 32.7,
    "catch_mu": 0.069,
    "hit_lever": 0.585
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
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (12.2 %)"
  },
  "fit_limits": [
   "drive: needs over 150 A to launch as far as it did; its motors or gearing differ from the assumed ones"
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
     "thrown": 0.122
    }
   },
   "got": {
    "v99": 3.227,
    "launch": 0.813,
    "t90": 0.947,
    "acc99": 5.54,
    "dec99": 7.07,
    "turn99": 12.81,
    "hit": {
     "dv90": 4.66,
     "dyaw50": 9.9,
     "dyaw90": 27,
     "thrown": 0.12,
     "rise90": 0.17,
     "glance": 0.51
    }
   }
  }
 },
 "whopper": {
  "name": "Whopper",
  "archetype": "3 lb vertical hoop spinner: a wide white 4WD slab, two sloping forks ahead, the hoop between tall plates",
  "mass_g": 1341,
  "cog": {
   "x": 10,
   "y": 0,
   "h": 22
  },
  "moi_auto": true,
  "body": {
   "pts": [
    [
     80,
     7
    ],
    [
     80,
     132
    ],
    [
     -40,
     132
    ],
    [
     -40,
     110
    ],
    [
     -80,
     110
    ],
    [
     -80,
     -110
    ],
    [
     -40,
     -110
    ],
    [
     -40,
     -132
    ],
    [
     80,
     -132
    ],
    [
     80,
     -7
    ],
    [
     2,
     -7
    ],
    [
     2,
     7
    ]
   ],
   "z0": 5,
   "z1": 30
  },
  "wheels": [
   {
    "x": 19,
    "y": 116,
    "d": 42,
    "side": "L",
    "driven": true,
    "w": 20
   },
   {
    "x": -63,
    "y": 123,
    "d": 42,
    "side": "L",
    "driven": true,
    "w": 20
   },
   {
    "x": 19,
    "y": -116,
    "d": 42,
    "side": "R",
    "driven": true,
    "w": 20
   },
   {
    "x": -63,
    "y": -123,
    "d": 42,
    "side": "R",
    "driven": true,
    "w": 20
   }
  ],
  "linked": false,
  "motors_per_side": 1,
  "wheel_color": 14271648,
  "look": [
   {
    "pts": [
     [
      80,
      7
     ],
     [
      80,
      132
     ],
     [
      42,
      132
     ],
     [
      42,
      101
     ],
     [
      -4,
      101
     ],
     [
      -4,
      132
     ],
     [
      -40,
      132
     ],
     [
      -40,
      110
     ],
     [
      -80,
      110
     ],
     [
      -80,
      -110
     ],
     [
      -40,
      -110
     ],
     [
      -40,
      -132
     ],
     [
      -4,
      -132
     ],
     [
      -4,
      -101
     ],
     [
      42,
      -101
     ],
     [
      42,
      -132
     ],
     [
      80,
      -132
     ],
     [
      80,
      -7
     ],
     [
      2,
      -7
     ],
     [
      2,
      7
     ]
    ],
    "z0": 5,
    "z1": 17,
    "color": 15460835
   },
   {
    "pts": [
     [
      80,
      7
     ],
     [
      80,
      132
     ],
     [
      42,
      132
     ],
     [
      42,
      101
     ],
     [
      -4,
      101
     ],
     [
      -4,
      132
     ],
     [
      -40,
      132
     ],
     [
      -40,
      110
     ],
     [
      -80,
      110
     ],
     [
      -80,
      -110
     ],
     [
      -40,
      -110
     ],
     [
      -40,
      -132
     ],
     [
      -4,
      -132
     ],
     [
      -4,
      -101
     ],
     [
      42,
      -101
     ],
     [
      42,
      -132
     ],
     [
      80,
      -132
     ],
     [
      80,
      -7
     ],
     [
      2,
      -7
     ],
     [
      2,
      7
     ]
    ],
    "z0": 10,
    "z1": 30,
    "chamfer": 6,
    "color": 15460835
   },
   {
    "side": true,
    "pts": [
     [
      -4,
      6
     ],
     [
      -4,
      28
     ],
     [
      42,
      28
     ],
     [
      42,
      6
     ]
    ],
    "holes": [
     {
      "c": [
       19,
       17
      ],
      "r": 9
     }
    ],
    "y0": 127,
    "y1": 132,
    "color": 15460835
   },
   {
    "side": true,
    "pts": [
     [
      -4,
      6
     ],
     [
      -4,
      28
     ],
     [
      42,
      28
     ],
     [
      42,
      6
     ]
    ],
    "holes": [
     {
      "c": [
       19,
       17
      ],
      "r": 9
     }
    ],
    "y0": -132,
    "y1": -127,
    "color": 15460835
   },
   {
    "pts": [
     [
      55,
      52
     ],
     [
      55,
      85
     ],
     [
      80,
      85
     ],
     [
      80,
      81.5
     ],
     [
      188,
      81.5
     ],
     [
      204,
      68
     ],
     [
      196,
      55.5
     ],
     [
      80,
      55.5
     ],
     [
      80,
      52
     ]
    ],
    "ztop": [
     [
      55,
      36
     ],
     [
      80,
      36
     ],
     [
      204,
      4
     ]
    ],
    "zbot": [
     [
      55,
      30
     ],
     [
      80,
      30
     ],
     [
      204,
      0
     ]
    ],
    "color": 14605525
   },
   {
    "pts": [
     [
      55,
      -52
     ],
     [
      55,
      -85
     ],
     [
      80,
      -85
     ],
     [
      80,
      -81.5
     ],
     [
      188,
      -81.5
     ],
     [
      204,
      -68
     ],
     [
      196,
      -55.5
     ],
     [
      80,
      -55.5
     ],
     [
      80,
      -52
     ]
    ],
    "ztop": [
     [
      55,
      36
     ],
     [
      80,
      36
     ],
     [
      204,
      4
     ]
    ],
    "zbot": [
     [
      55,
      30
     ],
     [
      80,
      30
     ],
     [
      204,
      0
     ]
    ],
    "color": 14605525
   },
   {
    "side": true,
    "pts": [
     [
      22,
      30
     ],
     [
      22,
      85
     ],
     [
      23.3,
      90
     ],
     [
      27,
      93.7
     ],
     [
      32,
      95
     ],
     [
      37,
      93.7
     ],
     [
      40.7,
      90
     ],
     [
      42,
      85
     ],
     [
      72,
      30
     ]
    ],
    "holes": [
     {
      "c": [
       46,
       45
      ],
      "r": 4.5
     },
     {
      "c": [
       32,
       85
      ],
      "r": 3.5
     }
    ],
    "y0": 7,
    "y1": 17,
    "color": 15987180
   },
   {
    "side": true,
    "pts": [
     [
      22,
      30
     ],
     [
      22,
      85
     ],
     [
      23.3,
      90
     ],
     [
      27,
      93.7
     ],
     [
      32,
      95
     ],
     [
      37,
      93.7
     ],
     [
      40.7,
      90
     ],
     [
      42,
      85
     ],
     [
      72,
      30
     ]
    ],
    "holes": [
     {
      "c": [
       46,
       45
      ],
      "r": 4.5
     },
     {
      "c": [
       32,
       85
      ],
      "r": 3.5
     }
    ],
    "y0": -17,
    "y1": -7,
    "color": 15987180
   },
   {
    "pts": [
     [
      -50,
      -22
     ],
     [
      -50,
      22
     ],
     [
      2,
      22
     ],
     [
      2,
      -22
     ]
    ],
    "holes": [
     [
      [
       -40,
       -13
      ],
      [
       -8,
       -13
      ],
      [
       -8,
       13
      ],
      [
       -40,
       13
      ]
     ]
    ],
    "z0": 30,
    "z1": 60,
    "color": 15460835
   },
   {
    "pts": [
     [
      -42,
      -15
     ],
     [
      -42,
      15
     ],
     [
      -6,
      15
     ],
     [
      -6,
      -15
     ]
    ],
    "z0": 30,
    "z1": 55,
    "color": 3422013,
    "metal": true
   }
  ],
  "tire": "foam",
  "skids": [
   {
    "x": 198,
    "y": 66,
    "type": "steel",
    "gap": 1
   },
   {
    "x": 198,
    "y": -66,
    "type": "steel",
    "gap": 1
   },
   {
    "x": 140,
    "y": 68,
    "type": "steel",
    "gap": 16
   },
   {
    "x": 140,
    "y": -68,
    "type": "steel",
    "gap": 16
   },
   {
    "x": 32,
    "y": 12,
    "type": "uhmw",
    "gap": 95
   },
   {
    "x": 32,
    "y": -12,
    "type": "uhmw",
    "gap": 95
   }
  ],
  "drive": {
   "motor": "rep_pro_brushless_2006_1900kv_drive_27_1",
   "esc_A": 20,
   "brake": true,
   "drive_V": 0,
   "adv": {
    "G": 36.42
   }
  },
  "battery": {
   "cells": 6,
   "mAh": 550,
   "R_mohm": 45
  },
  "weapon": {
   "type": "vertical",
   "x": 46,
   "y": 0,
   "z": 45,
   "d": 84,
   "mass_g": 170,
   "shape": "ring",
   "thick": 12,
   "teeth": 2,
   "dir": 1,
   "color": 10779205,
   "axle_len": 36,
   "motor": "ba2315_1110",
   "motors": 1,
   "ratio": 1.075,
   "esc_A": 60,
   "rpm_cap": 17626,
   "adv": {
    "hit_take": 32.7,
    "catch_mu": 0.069,
    "hit_lever": 0.585
   }
  },
  "base": "whopper",
  "nhrl": "whopper",
  "note": "Built from roborcv's measurements of 4 NHRL fights (pulled 2026-12-07). Fitted to: top speed 2.55 m/s, launch 0.93 m in 0.5 s, weapon 17626 rpm, spin-up 0.95 s.",
  "sources": {
   "layout": "roborcv's 4K frames of nhrl_oct26_3lb W-9 (overhead at 76.3 s, Blue camera at 76.6 to 77.1 s; no wiki page), scaled to its width (265 mm, the long side of roborcv's overhead footprint, p25 over its 4 fights; about +/- 10 %)",
   "tire": "tan wheels read as foam",
   "mass": "assumed 98.5 % of 3 lb",
   "motors": "assumed (as Pinevictus's)",
   "battery": "assumed",
   "forks": "skids at their tips and middles; the sim does not lift a robot up them yet, so the hoop is taken 8 mm proud of the body (it reads about flush)",
   "cog": "assumed from the parts",
   "weapon_speed": "the 3 lb class's horizontal-axis tone (vertical spinners, drums, beaters; none of its own resolved)",
   "spinup": "pooled class spin-up (none of its own resolved)",
   "blade_mass": "fitted: the mass that spins up in 0.95 s with the assumed motor at an assumed 60 A ESC limit",
   "drive_esc": "assumed 20 A, a typical drive ESC limit (its launches are traction-limited, so they do not set it)",
   "hit_lever": "fitted per weight class: the struck robot's spin at the p50 of measured struck robots (10.65 rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)",
   "hit_take": "fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (5.15 m/s)",
   "catch_mu": "fitted per weight class: the share of those hits that throw a robot (its COG up over 0.1 m, or turned over) matches the launches roborcv logged per measured hit (12.2 %)"
  },
  "fit_limits": [
   "drive: even a 5 A limit launches further than this robot ever did (0.93 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 0.93 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage."
  ],
  "fit": {
   "target": {
    "v99": 2.549,
    "launch": 0.932,
    "rpm": 17626,
    "t90": 0.946,
    "hit": {
     "dv90": 5.15,
     "dyaw50": 10.65,
     "thrown": 0.122
    }
   },
   "got": {
    "v99": 2.546,
    "launch": 0.934,
    "t90": 0.95,
    "acc99": 8.66,
    "dec99": 8.75,
    "turn99": 11.98,
    "hit": {
     "dv90": 4.66,
     "dyaw50": 9.9,
     "dyaw90": 27,
     "thrown": 0.12,
     "rise90": 0.17,
     "glance": 0.51
    }
   }
  }
 }
};
  // the hit size fitted for each weight class (percent of the blade's energy one tooth can take), for every robot
  Object.defineProperty(robots, "hit_take", { value: {"3":32.7,"12":63.7}, enumerable: false });
  // a caught tooth's grip fitted for each weight class (src/physics.js toothPush), for every robot
  Object.defineProperty(robots, "catch_mu", { value: {"3":0.069,"12":0.069}, enumerable: false });
  // the share of a tooth's sideways offset from the struck robot's COG that turns it, fitted for each weight class
  Object.defineProperty(robots, "hit_lever", { value: {"3":0.585,"12":0.993}, enumerable: false });
  if (typeof module !== "undefined" && module.exports) module.exports = robots;
  else { root.RDS = root.RDS || {}; root.RDS.nhrlRobots = robots; }
})(typeof window !== "undefined" ? window : globalThis);
