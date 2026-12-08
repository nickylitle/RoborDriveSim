/* RoborDriveSim robots: the setup a person fills in (mm, g, plain questions), the archetype presets, the part
 * catalogs (tires, skids, motors), and build(): the setup turned into the SI robot the physics runs.
 *
 * Coordinates: measure from any point on the robot you like (the drive axle centre is handy). x is forward, y is
 * left, z is up. Every position in a setup is from that same point.
 *
 * MEASURED values (Nicky's hand tests for Flapjack, a CAD robot) are marked; the real NHRL robots (nhrl_robots.js) carry
 * their own sources; everything else is an estimate to replace with your own.
 */
(function (root) {
  "use strict";

  // ------------------------------------------------------------------ catalogs
  const TIRES = {
    urethane:  { label: "Urethane 20-30A on painted wood (measured, Flapjack)", muk: 1.67, mus: 2.0, sigp: 0.12, crr: 0.02 },
    silicone:  { label: "Silicone 15-20A (estimate)", muk: 1.3, mus: 1.5, sigp: 0.12, crr: 0.02 },
    foam:      { label: "Foam (estimate)", muk: 1.0, mus: 1.1, sigp: 0.15, crr: 0.03 },
    tpu:       { label: "Printed TPU, no tread (estimate)", muk: 0.8, mus: 0.9, sigp: 0.10, crr: 0.015 },
    rubber:    { label: "Hard rubber / O-ring (estimate)", muk: 0.9, mus: 1.0, sigp: 0.10, crr: 0.015 },
    cleats:    { label: "Urethane + steel cleats on painted wood (estimate: they bite the wood)", muk: 2.2, mus: 2.7, sigp: 0.06, crr: 0.025 },
  };
  const SKIDS = {
    steel:  { label: "Steel (bolt head, wedge edge): measured 0.203 on painted wood", muk: 0.203, mus: 0.25 },
    ti:     { label: "Titanium (estimate)", muk: 0.25, mus: 0.30 },
    uhmw:   { label: "UHMW (estimate)", muk: 0.22, mus: 0.27 },
    ptfe:   { label: "PTFE / MoS2 coat (estimate)", muk: 0.12, mus: 0.15 },
    tpu:    { label: "TPU / plastic (estimate)", muk: 0.5, mus: 0.6 },
    caster: { label: "Ball caster (estimate)", muk: 0.03, mus: 0.04 },
  };
  // drive motors: kv (rpm/V), R (ohm), G (gearbox), eta, Jrot (rotor, kg m^2)
  const DRIVE_MOTORS = {
    compact1806: { label: "Flapjack's Repeat Compact 1806 Mk2 · 2300 KV · 22.6:1 (as in REDblocks)", group: "Flapjack", kv: 2300, R: 0.15, G: 22.6, eta: 0.82, Jrot: 8e-7 },
    bl1806_14:   { label: "1806-class brushless, 14:1 (estimate)", group: "Generic", kv: 2300, R: 0.15, G: 14, eta: 0.82, Jrot: 8e-7 },
    bl2204_27:   { label: "2204-class brushless, 27:1 (estimate)", group: "Generic", kv: 1400, R: 0.12, G: 27, eta: 0.80, Jrot: 1.5e-6 },
    brushed16:   { label: "16 mm brushed gearmotor, 22:1 (estimate)", group: "Generic", kv: 1650, R: 2.8, G: 22, eta: 0.70, Jrot: 3e-7 },
  };
  // weapon motors
  const WEAPON_MOTORS = {
    m2807_1350: { label: "Flapjack's 2807 1350 KV (R estimated)", group: "Flapjack", kv: 1350, R: 0.055 },
    m2207_1950: { group: "Generic", label: "2207 1950 KV (estimate)", kv: 1950, R: 0.065 },
    m2306_2450: { group: "Generic", label: "2306 2450 KV (estimate)", kv: 2450, R: 0.06 },
    m3536_1000: { group: "Generic", label: "3536 1000 KV (estimate)", kv: 1000, R: 0.03 },
    m4250_600:  { label: "4250 600 KV (estimate, heavier bots)", kv: 600, R: 0.02 },
  };
  // Repeat Robotics and Just 'Cuz Robotics, from their stores (src/motors.js, written by tools/build_motors.py)
  const CAT = root.RDS && root.RDS.motors ? root.RDS.motors : (typeof require !== "undefined" ? require("./motors.js") : { drive: {}, weapon: {} });
  Object.assign(DRIVE_MOTORS, CAT.drive); Object.assign(WEAPON_MOTORS, CAT.weapon);
  // weapon shapes: I = k m r^2 about the spin axis (r = half the diameter)
  const SHAPES = {
    bar:   { label: "Bar / blade", k: 1 / 3 },
    disc:  { label: "Disc / egg-beater (solid)", k: 0.5 },
    ring:  { label: "Ring / shell (mass at the rim)", k: 0.85 },
    drum:  { label: "Drum (solid)", k: 0.5 },
    tube:  { label: "Drum (tube)", k: 0.8 },
  };
  // NHRL cage floors as roborcv's camera calibrations have them (floor_m in calibrations/*/Cage-N-Overhead-High.yaml):
  // the 3 lb fights are in 8 ft cages (2, 4, 5, 6), the 12 and 30 lb fights in the 16 ft cage 1. Ceilings are assumed.
  const ARENAS = {
    nhrl3: { label: "NHRL 3 lb cage, 8 ft x 8 ft (floor from roborcv's cage calibrations; ceiling 4 ft assumed)", size: 2.4384, ceiling: 1.22, weights: [3] },
    nhrl12: { label: "NHRL 12 / 30 lb cage, 16 ft x 16 ft (floor from roborcv's cage calibrations; ceiling 8 ft assumed)", size: 4.8768, ceiling: 2.44, weights: [12, 30] },
    ft12:  { label: "12 ft x 12 ft, 6 ft ceiling", size: 3.6576, ceiling: 1.83 },
    ft16:  { label: "16 ft x 16 ft, no ceiling", size: 4.8768, ceiling: 0 },
    open:  { label: "No walls", size: 0, ceiling: 0 },
  };

  // ------------------------------------------------------------------ archetype presets (adjust every value)
  const w = (x, y, d, side, driven = true) => ({ x, y, d, side, driven });
  const PRESETS = {
    flapjack: {
      name: "Flapjack", archetype: "Horizontal undercutter, 2WD rear drive + front skid",
      note: "Nicky's beetle, still in CAD (it has not fought yet). Weight, COG split, track, axle-to-skid and wheel size from the CAD; drive Repeat Compact Mk2 (V2); 20A urethane tire grip and steel skid grip measured by hand on painted wood (a wide error bar; the NHRL fights put the floor grip between about 1.0 and 1.7, see docs/CALIBRATION.md); yaw MOI from the component build-up, roll and pitch from the REDblocks 3D model; weapon ESC limit set for a 1 s spin-up (an assumption). The real wheel is 45 mm with cleats: 44 mm is kept so the REDblocks comparison still holds.",
      mass_g: 1361, cog: { x: 65, y: 0, h: 23 }, moi_gmm2: 5288000, moi_roll: 3400000, moi_pitch: 4150000, moi_auto: false,
      body: { pts: [[-45, 60], [-45, -60], [70, -60], [125, 0], [70, 60]], z0: 5, z1: 40 },
      wheels: [w(0, 90, 44, "L"), w(0, -90, 44, "R")], linked: false, motors_per_side: 1,
      tire: "urethane", skids: [{ x: 100, y: 0, type: "steel" }],
      drive: { motor: "compact1806", esc_A: 20, brake: true, drive_V: 18.5 },
      battery: { cells: 6, mAh: 650, R_mohm: 50 },
      weapon: { type: "horizontal", x: 100, y: 0, z: 9, d: 190, mass_g: 280, shape: "bar", thick: 6.35, blade_w: 30, teeth: 2, dir: 1,
                motor: "m2807_1350", motors: 2, ratio: 2.4, esc_A: 30, I_override: 7.6e-4, rpm_cap: 12000 },
    },
    undercutter: {
      name: "Undercutter", archetype: "Horizontal undercutter, 2WD rear drive + front skid",
      note: "A typical beetle undercutter: wheels at the back, the blade low at the front, a skid under the weapon.",
      mass_g: 1360, cog: { x: 55, y: 0, h: 25 }, moi_auto: true,
      body: { pts: [[-50, 65], [-50, -65], [80, -65], [120, 0], [80, 65]], z0: 5, z1: 45 },
      wheels: [w(0, 85, 50, "L"), w(0, -85, 50, "R")], linked: false, motors_per_side: 1,
      tire: "urethane", skids: [{ x: 95, y: 0, type: "steel" }],
      drive: { motor: "compact1806", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "horizontal", x: 95, y: 0, z: 10, d: 180, mass_g: 250, shape: "bar", thick: 6, teeth: 2, dir: 1,
                motor: "m2807_1350", motors: 1, ratio: 1.6, esc_A: 40 },
    },
    vertical: {
      name: "Vertical spinner", archetype: "Vertical spinner, 2WD + front forks",
      note: "Gyro matters: turning with the disc up to speed rolls the robot onto one wheel.",
      mass_g: 1360, cog: { x: 35, y: 0, h: 28 }, moi_auto: true,
      body: { pts: [[-60, 55], [-60, -55], [70, -55], [110, -40], [110, 40], [70, 55]], z0: 8, z1: 50 },
      wheels: [w(-25, 60, 50, "L"), w(-25, -60, 50, "R")], linked: false, motors_per_side: 1,
      tire: "urethane", skids: [{ x: 105, y: 40, type: "steel" }, { x: 105, y: -40, type: "steel" }],
      drive: { motor: "compact1806", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "vertical", x: 85, y: 0, z: 62, d: 110, mass_g: 300, shape: "disc", thick: 12, teeth: 2, dir: 1,
                motor: "m2207_1950", motors: 1, ratio: 1.5, esc_A: 40 },
    },
    drum: {
      name: "Drum spinner", archetype: "Drum, 2WD + front wedgelets",
      note: "A drum spins about a horizontal axis like a vertical spinner: the same gyro and pitch reaction.",
      mass_g: 1360, cog: { x: 10, y: 0, h: 30 }, moi_auto: true,
      body: { pts: [[-55, 65], [-55, -65], [85, -65], [85, 65]], z0: 8, z1: 50 },
      wheels: [w(-20, 70, 50, "L"), w(-20, -70, 50, "R")], linked: false, motors_per_side: 1,
      tire: "urethane", skids: [{ x: 85, y: 45, type: "steel" }, { x: 85, y: -45, type: "steel" }],
      drive: { motor: "compact1806", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "drum", x: 75, y: 0, z: 36, d: 60, mass_g: 380, shape: "tube", thick: 90, teeth: 2, dir: 1,
                motor: "m2306_2450", motors: 1, ratio: 1.2, esc_A: 40 },
    },
    shell: {
      name: "Shell spinner", archetype: "Shell / ring spinner, 2WD centre drive",
      note: "The whole outer ring spins: spin-up kicks the robot round the other way, so shells spin up gently (a low weapon current limit).",
      mass_g: 1360, cog: { x: 0, y: 0, h: 30 }, moi_auto: true,
      body: { pts: [[-90, 40], [-90, -40], [90, -40], [90, 40]], z0: 10, z1: 55 },
      wheels: [w(0, 45, 40, "L"), w(0, -45, 40, "R")], linked: false, motors_per_side: 1,
      tire: "urethane", skids: [{ x: 70, y: 0, type: "caster", gap: 1 }, { x: -70, y: 0, type: "caster", gap: 1 }],
      drive: { motor: "compact1806", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "horizontal", x: 0, y: 0, z: 32, d: 230, mass_g: 550, shape: "ring", thick: 30, teeth: 2, dir: 1, above: true,
                motor: "m3536_1000", motors: 1, ratio: 3.0, esc_A: 12 },
    },
    splitpod: {
      name: "Split-pod vertical", archetype: "Vertical spinner between two drive pods, hinged front plates",
      note: "Two pods, one wheel each, with the disc running in the slot between them and a hinged steel plate in front of each pod. Numbers read off a photo: replace them with yours.",
      mass_g: 1360, cog: { x: 10, y: 0, h: 27 }, moi_auto: true,
      body: { pts: [[-70, 85], [-70, -85], [70, -85], [100, -60], [100, 60], [70, 85]], z0: 6, z1: 55 },
      wheels: [w(-20, 62, 50, "L"), w(-20, -62, 50, "R")], linked: false, motors_per_side: 1,
      tire: "urethane", skids: [{ x: 98, y: 60, type: "steel" }, { x: 98, y: -60, type: "steel" }],
      drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "vertical", x: 75, y: 0, z: 50, d: 95, mass_g: 260, shape: "disc", thick: 14, teeth: 2, dir: 1,
                motor: "rep_belt_drive_2812_1800kv", motors: 1, ratio: 1.5, esc_A: 40 },
    },
    hubcutter: {
      name: "Hub undercutter", archetype: "Horizontal hubmotor blade out front, 2WD at the back",
      note: "The blade sits on a hubmotor ahead of the chassis with a skid under it, so the COG is well forward. Numbers read off a photo: replace them with yours.",
      mass_g: 1360, cog: { x: 30, y: 0, h: 22 }, moi_auto: true,
      body: { pts: [[-55, 75], [-55, -75], [75, -75], [75, 75]], z0: 6, z1: 42 },
      wheels: [w(-30, 82, 45, "L"), w(-30, -82, 45, "R")], linked: false, motors_per_side: 1,
      tire: "urethane", skids: [{ x: 125, y: 0, type: "steel" }],
      drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "horizontal", x: 125, y: 0, z: 14, d: 200, mass_g: 300, shape: "bar", thick: 6, teeth: 2, dir: 1,
                motor: "rep_2812_beetleweight_battle_ready_hubmotor_1300", motors: 1, ratio: 1, esc_A: 50 },
    },
    forkwedge: {
      name: "Fork wedge", archetype: "Wide side forks + centre forks, 2WD (control bot)",
      note: "Two long side forks and three centre forks drag on the floor ahead of the body. No spinning weapon. Numbers read off a photo: replace them with yours.",
      mass_g: 1360, cog: { x: 5, y: 0, h: 24 }, moi_auto: true,
      body: { pts: [[-55, 90], [-55, -90], [60, -90], [60, 90]], z0: 6, z1: 48 },
      wheels: [w(-10, 60, 50, "L"), w(-10, -60, 50, "R")], linked: false, motors_per_side: 1,
      tire: "urethane",
      skids: [{ x: 160, y: 125, type: "steel" }, { x: 160, y: -125, type: "steel" }, { x: 115, y: 18, type: "steel" }, { x: 115, y: -18, type: "steel" }],
      drive: { motor: "jus_dartbox_v2_drive_viper_4mm", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "none" },
    },
    bigwheel: {
      name: "Big-wheel", archetype: "Two huge wheels, a vertical blade out front between them, legs trailing to the floor",
      note: "The body hangs on the axle between two big wheels. Two long legs trail back to the floor so drive torque can't swing the body round; the vertical blade sits ahead of the body between the wheels, reaching past them; It spins with the front of the blade moving down, so its spin-up kick presses the legs into the floor. Spun the other way (uppercut), the kick tips the nose down, the blade touches the floor and it faceplants: an uppercutter of this layout needs legs in front too. Its gyro tilts the robot hard in turns, so turn gently with it up to speed. Numbers read off photos: replace them with yours.",
      mass_g: 1360, cog: { x: -10, y: 0, h: 85 }, moi_auto: true,
      body: { pts: [[-45, 115], [-45, -115], [45, -115], [45, 115]], z0: 75, z1: 120 },
      wheels: [Object.assign(w(0, 130, 200, "L"), { w: 10, mass_g: 100 }), Object.assign(w(0, -130, 200, "R"), { w: 10, mass_g: 100 })],
      linked: false, motors_per_side: 1,
      tire: "rubber", skids: [{ x: -170, y: 90, type: "uhmw" }, { x: -170, y: -90, type: "uhmw" }],
      drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "vertical", x: 70, y: 0, z: 85, d: 150, mass_g: 220, shape: "bar", thick: 10, teeth: 2, dir: -1,
                motor: "rep_repeat_2822_mk3_1800kv", motors: 1, ratio: 1.5, esc_A: 40 },
    },
    coaxial: {
      name: "Big-wheel coaxial", archetype: "Two 10.5 in wheels, a 9 in uppercut blade on the wheel axle between them, trailing legs",
      note: "The blade spins on the same axle as the wheels, so it can never touch the floor (19 mm clear) and the body hangs on that axle. It uppercuts (front of the blade moving up). Two trailing legs and a COG 60 mm behind the axle stop the spin-up kick from swinging the body over the top: with the COG 25 mm back it flipped during spin-up. Opponents are hit between the wheels (235 mm gap). Weights and motors are typical beetle values: replace them with yours.",
      mass_g: 1360, cog: { x: -60, y: 0, h: 110 }, moi_auto: true,
      body: { pts: [[-90, 110], [-90, -110], [30, -110], [30, 110]], z0: 70, z1: 165 },
      wheels: [Object.assign(w(0, 125, 266.7, "L"), { w: 15, mass_g: 70 }), Object.assign(w(0, -125, 266.7, "R"), { w: 15, mass_g: 70 })],
      linked: false, motors_per_side: 1,
      tire: "foam", skids: [{ x: -210, y: 80, type: "uhmw" }, { x: -210, y: -80, type: "uhmw" }],
      drive: { motor: "rep_pro_brushless_2006_2500kv_high_reduction_131", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "vertical", x: 0, y: 0, z: 133.35, d: 228.6, mass_g: 300, shape: "bar", thick: 6.35, teeth: 2, dir: 1,
                motor: "rep_repeat_2822_mk3_1800kv", motors: 1, ratio: 2.5, esc_A: 40 },
    },
    eggbeater: {
      name: "Eggbeater", archetype: "Eggbeater (vertical beater between two uprights), 4WD + front forks",
      note: "The classic beetle eggbeater: a short wide beater on a horizontal axis between two uprights at the front, forks under it, one motor per wheel. It spins about the same axis as a drum, so turning tilts it like a vertical. Numbers read off a photo: replace them with yours.",
      mass_g: 1360, cog: { x: 10, y: 0, h: 26 }, moi_auto: true,
      body: { pts: [[-70, 70], [-70, -70], [60, -70], [60, 70]], z0: 6, z1: 50 },
      wheels: [w(35, 72, 45, "L"), w(-45, 72, 45, "L"), w(35, -72, 45, "R"), w(-45, -72, 45, "R")], linked: false, motors_per_side: 1,
      tire: "urethane", skids: [{ x: 120, y: 45, type: "steel" }, { x: 120, y: -45, type: "steel" }],
      drive: { motor: "rep_mini_brushless_1106_mk4_1_28_5_1_3mm", esc_A: 12, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "drum", x: 88, y: 0, z: 42, d: 75, mass_g: 280, shape: "ring", thick: 55, teeth: 2, dir: 1,
                motor: "rep_belt_drive_2812_1800kv", motors: 1, ratio: 1.5, esc_A: 40 },
    },
    pusher4wd: {
      name: "4WD pusher", archetype: "4WD wedge / pusher (control bot)",
      note: "Four wheels, each side chained together on one motor per side. No spinning weapon.",
      mass_g: 1360, cog: { x: 0, y: 0, h: 25 }, moi_auto: true,
      body: { pts: [[-75, 70], [-75, -70], [75, -70], [110, -60], [110, 60], [75, 70]], z0: 5, z1: 50 },
      wheels: [w(45, 75, 50, "L"), w(-45, 75, 50, "L"), w(45, -75, 50, "R"), w(-45, -75, 50, "R")], linked: true, motors_per_side: 1,
      tire: "urethane", skids: [],
      drive: { motor: "bl2204_27", esc_A: 20, brake: true, drive_V: 0 },
      battery: { cells: 4, mAh: 650, R_mohm: 40 },
      weapon: { type: "none" },
    },
  };

  // real NHRL robots, built from roborcv's measurements by tools/fit_robots.js (src/nhrl_robots.js)
  let NHRL = root.RDS && root.RDS.nhrlRobots;
  if (!NHRL && typeof require !== "undefined") { try { NHRL = require("./nhrl_robots.js"); } catch (e) { NHRL = null; } }
  for (const k in NHRL || {}) PRESETS[k] = NHRL[k];
  // the weight class a robot fights in (by its mass), and the NHRL cage for it
  const weightClass = mass_g => (mass_g <= 1500 ? 3 : (mass_g <= 6000 ? 12 : 30));
  const arenaFor = mass_g => (weightClass(mass_g) === 3 ? "nhrl3" : "nhrl12");

  // ------------------------------------------------------------------ setup -> SI robot
  function weaponI(W) {
    if (!W || W.type === "none") return 0;
    if (W.I_override > 0) return W.I_override;
    const r = W.d / 2000, m = W.mass_g / 1000;
    return (SHAPES[W.shape] || SHAPES.bar).k * m * r * r;
  }
  // yaw MOI estimate (g mm^2): the chassis as a uniform slab over its outline's box, the weapon as its own part (a
  // horizontal weapon's spin is on a bearing, so only its mass counts in yaw; a vertical one also turns about its
  // diameter), the wheels as points, all about the COG
  function estimateMoi(S) {
    const m = S.mass_g, W = S.weapon || {}, mw = W.type && W.type !== "none" ? W.mass_g : 0;
    const xs = S.body.pts.map(p => p[0]), ys = S.body.pts.map(p => p[1]);
    const L = Math.max(...xs) - Math.min(...xs), B = Math.max(...ys) - Math.min(...ys);
    const bx = (Math.max(...xs) + Math.min(...xs)) / 2, by = (Math.max(...ys) + Math.min(...ys)) / 2;
    const mwh = 25 * S.wheels.length, mc = Math.max(m - mw - mwh, 0.2 * m);
    let I = mc * (L * L + B * B) / 12 + mc * ((bx - S.cog.x) ** 2 + (by - S.cog.y) ** 2);
    for (const wh of S.wheels) I += 25 * ((wh.x - S.cog.x) ** 2 + (wh.y - S.cog.y) ** 2);
    if (mw) {
      I += mw * ((W.x - S.cog.x) ** 2 + (W.y - S.cog.y) ** 2);
      if (W.type !== "horizontal") I += 0.5 * weaponI(W) * 1e9;     // kg m^2 -> g mm^2, about a diameter
    }
    return I;
  }

  // all three MOIs about the COG (g mm^2): the chassis as a slab over its outline box and height, the wheels as
  // points, the weapon as its part (its spin axis term left out: a bearing decouples it)
  function estimateMoi3(S) {
    const m = S.mass_g, W = S.weapon || {}, mw = W.type && W.type !== "none" ? W.mass_g : 0;
    const xs = S.body.pts.map(p => p[0]), ys = S.body.pts.map(p => p[1]);
    const L = Math.max(...xs) - Math.min(...xs), B = Math.max(...ys) - Math.min(...ys), Hh = (S.body.z1 || 40) - (S.body.z0 || 5);
    const c = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, ((S.body.z1 || 40) + (S.body.z0 || 5)) / 2];
    const mwh = 25 * S.wheels.length, mc = Math.max(m - mw - mwh, 0.2 * m), g = [S.cog.x, S.cog.y, S.cog.h];
    const I = [mc * (B * B + Hh * Hh) / 12, mc * (L * L + Hh * Hh) / 12, mc * (L * L + B * B) / 12];
    const pt = (mass, r) => { const d = [r[0] - g[0], r[1] - g[1], r[2] - g[2]]; I[0] += mass * (d[1] ** 2 + d[2] ** 2); I[1] += mass * (d[0] ** 2 + d[2] ** 2); I[2] += mass * (d[0] ** 2 + d[1] ** 2); };
    pt(mc, c);
    for (const wh of S.wheels) pt(25, [wh.x, wh.y, wh.d / 2]);
    if (mw) {
      const z = W.z !== undefined ? W.z : 20;
      pt(mw, [W.x, W.y, z]);
      const Is = weaponI(W) * 1e9, Id = 0.5 * Is;          // about the spin axis / a diameter
      if (W.type === "horizontal") { I[0] += Id; I[1] += Id; } else { I[0] += Id; I[2] += Id; }
    }
    return I;
  }
  function moi3(S) {
    const est = estimateMoi3(S);
    if (S.moi_auto) return est;
    const yaw = S.moi_gmm2 || est[2];
    return [S.moi_roll || est[0] * yaw / est[2], S.moi_pitch || est[1] * yaw / est[2], yaw];
  }

  // a tangent drive presses the motor's shaft on the wheel: the ratio is wheel diameter / roller diameter
  function tangentRatio(S, dm) {
    const ds = S.wheels.filter(w => w.driven).map(w => w.d);
    return (ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : 40) / (S.drive.roller_d || dm.tangent_d);
  }
  function build(S) {
    const mm = v => v / 1000;
    const dm = DRIVE_MOTORS[S.drive.motor] || DRIVE_MOTORS.compact1806;
    const da = S.drive.adv || {};
    const tire = Object.assign({}, TIRES[S.tire] || TIRES.urethane, S.tire_adv || {});
    const V = S.battery.cells * (S.battery.cellV || 3.7);
    const I3 = moi3(S), moi = I3[2];
    const R = {
      name: S.name, m: S.mass_g / 1000, Izz: moi * 1e-9, tau: 0.010, I: I3.map(v => v * 1e-9),
      z0: mm(S.body.z0 !== undefined ? S.body.z0 : 5), z1: mm(S.body.z1 !== undefined ? S.body.z1 : 40),
      cog: { x: mm(S.cog.x), y: mm(S.cog.y), h: mm(S.cog.h) },
      wheels: S.wheels.map(q => {
        const r = mm(q.d / 2), mw = (q.mass_g || 25) / 1000;
        // spin inertia: your CAD's value (S.wheel_moi_gmm2, each wheel with its tire and hub) or a solid disc of its mass
        const J = S.wheel_moi_gmm2 > 0 ? S.wheel_moi_gmm2 * 1e-9 : 0.5 * mw * r * r;
        return { x: mm(q.x), y: mm(q.y), z: r, r, w: mm(q.w || 16), driven: !!q.driven, side: q.side, J };
      }),
      linked: !!S.linked, motorsPerSide: S.motors_per_side || 1,
      skids: (S.skids || []).map(q => { const base = SKIDS[q.type] || SKIDS.steel, k = Object.assign({}, base, q.adv || {}); // a hand-set μ keeps the material's static-to-sliding ratio
        if (q.adv && q.adv.muk !== undefined && q.adv.mus === undefined) k.mus = q.adv.muk * base.mus / base.muk;
        return { x: mm(q.x), y: mm(q.y), z: mm(q.gap || 0), muk: k.muk, mus: k.mus }; }),
      tire: { muk: tire.muk, mus: tire.mus, sigp: tire.sigp, vmin: 0.05, crr: tire.crr },
      drive: { kv: da.kv || dm.kv, R: da.R || dm.R, G: da.G || (dm.tangent_d ? tangentRatio(S, dm) : dm.G), eta: da.eta || dm.eta, etab: da.eta || dm.eta,
               Jrot: da.Jrot || dm.Jrot, Imax: S.drive.esc_A, brake: S.drive.brake, vmax: S.drive.drive_V || 0 },
      battery: { V, R: (S.battery.R_mohm || 40) / 1000, mAh: S.battery.mAh },
      outline: S.body.pts.map(p => [mm(p[0]), mm(p[1])]),
    };
    R.bodyOutline = hull(R.outline.map(p => p.slice()));
    // the robot's outline also takes in its wheels (they hit walls too)
    for (const q of S.wheels) {
      const r = q.d / 2, side = Math.sign(q.y) || 1, wd = q.w || 16;
      R.outline.push([mm(q.x - r), mm(q.y + side * wd / 2)], [mm(q.x + r), mm(q.y + side * wd / 2)]);
    }
    R.outline = hull(R.outline);
    const W = S.weapon || { type: "none" };
    if (W.type && W.type !== "none") {
      const wm = WEAPON_MOTORS[W.motor] || WEAPON_MOTORS.m2807_1350, wa = W.adv || {};
      const I = weaponI(W), r = mm(W.d / 2);
      R.weapon = {
        type: W.type, x: mm(W.x), y: mm(W.y), z: mm(W.z !== undefined ? W.z : (W.type === "horizontal" ? 15 : W.d / 2 + 5)),
        thick: mm(W.type === "horizontal" ? (W.thick || 6) : (W.thick || 10)), I, dir: W.dir || 1, radius: r, teeth: W.teeth || 2,
        motor: { kv: wa.kv || wm.kv, R: wa.R || wm.R, Imax: W.esc_A || 40 }, n: W.motors || 1, G: W.ratio || 1,
        eta: wa.eta || 0.9,
        // drag: set so a free-spinning weapon settles a little under its no-load speed (bearings + air)
        drag: 0, drag0: wa.drag0 !== undefined ? wa.drag0 : 0.002 * I / 7.6e-4,
        bite_e: wa.bite_e !== undefined ? wa.bite_e : 0.3, flingShare: 0.35,
        hit_take: wa.hit_take !== undefined ? wa.hit_take / 100 : 0.5,
        rpm_cap: W.rpm_cap || 0,
        // the ESC brakes the weapon when it is switched off (drag brake: the motor's phases shorted, up to this current)
        brake: W.brake !== false, brake_A: W.brake_A || W.esc_A || 40,
      };
      // air drag: about 3 % of the motor's stall-limited torque at the theoretical top speed
      const wtop = (wm.kv * V * 2 * Math.PI / 60) / (W.ratio || 1);
      const Tlim = (W.motors || 1) * (60 / (2 * Math.PI * wm.kv)) * (W.esc_A || 40) * (W.ratio || 1);
      R.weapon.drag = wa.drag !== undefined ? wa.drag : 0.03 * Tlim / (wtop * wtop);
      if (W.type === "horizontal") {
        R.weaponFootprint = [];
        for (let k = 0; k < 16; k++) { const a = 2 * Math.PI * k / 16; R.weaponFootprint.push([mm(W.x) + r * Math.cos(a), mm(W.y) + r * Math.sin(a)]); }
      } else {
        const t = mm(W.thick || 10) / 2;
        R.weaponFootprint = [[mm(W.x) + r, mm(W.y) - t], [mm(W.x) + r, mm(W.y) + t], [mm(W.x) - r, mm(W.y) + t], [mm(W.x) - r, mm(W.y) - t]];
      }
    }
    return R;
  }
  function hull(P) {                                     // convex hull (counter-clockwise), for collisions
    const pts = P.map(p => p.slice()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  // quick numbers a person can check the setup against
  function summary(S) {
    const R = build(S), W = R.weapon, d = R.drive;
    const vdrive = d.vmax > 0 ? Math.min(d.vmax, R.battery.V) : R.battery.V;
    const rmax = Math.max(...R.wheels.map(q => q.r));
    const top = d.kv * vdrive * 2 * Math.PI / 60 / d.G * rmax;
    const out = { top_speed: top, wheel_share: 0, moi: R.Izz };
    // static load on the wheels
    const P = global.RDS && global.RDS.planar ? global.RDS.planar : (typeof require !== "undefined" ? require("./planar.js") : null);
    if (P) {
      const c = P.compile(R); P.shareLoads(c.dx, c.dy, R.m * 9.81, 0, 0, c.N, c.on);
      out.wheel_share = c.N.slice(0, c.nw).reduce((a, b) => a + b, 0) / (R.m * 9.81);
      out.loads = Array.from(c.N);
    }
    if (W) {
      const wtop = W.motor.kv * R.battery.V * 2 * Math.PI / 60 / W.G;
      out.weapon_rpm_free = wtop * 60 / (2 * Math.PI);
      out.weapon_I = W.I;
      out.weapon_energy_free = 0.5 * W.I * wtop * wtop;
      out.tip_speed_free = wtop * W.radius;
      // how far the blade's front reaches past the front of the body and wheels (mm); at or below 0 it can't hit
      // (the body, and any wheel in the blade's own lane; wheels to the side leave a gap an opponent fits into)
      const front = W.x + W.radius, half = W.thick / 2 + 0.005;
      const lane = R.wheels.filter(q => Math.abs(q.y - W.y) < q.w / 2 + half), side = R.wheels.filter(q => !lane.includes(q));
      const reachOf = q => q.x + q.r;
      out.weapon_clear_mm = (front - Math.max(...R.bodyOutline.map(p => p[0]), ...lane.map(reachOf))) * 1000;
      if (side.some(q => reachOf(q) > front)) {
        const L = side.filter(q => q.y > W.y), Rt = side.filter(q => q.y < W.y);
        const gap = (L.length ? Math.min(...L.map(q => q.y - q.w / 2)) : Infinity) - (Rt.length ? Math.max(...Rt.map(q => q.y + q.w / 2)) : -Infinity);
        out.weapon_between_wheels_mm = isFinite(gap) ? gap * 1000 : undefined;
      }
    }
    return out;
  }

  const global = typeof window !== "undefined" ? window : globalThis;
  const api = { weightClass, arenaFor, TIRES, SKIDS, DRIVE_MOTORS, WEAPON_MOTORS, SHAPES, ARENAS, PRESETS, tangentRatio, build, summary, estimateMoi, estimateMoi3, moi3, weaponI, hull };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.robots = api; }
})(typeof window !== "undefined" ? window : globalThis);
