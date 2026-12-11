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
    urethane40: { label: "Urethane 40A on painted wood (estimate: harder than the measured 20-30A, so less grip)", muk: 1.4, mus: 1.65, sigp: 0.12, crr: 0.02 },
    // cleats: fitted to roborcv's tracks (2026-12-11). Maximizer's best braking and launching (per-fight dec99 / acc99,
    // p90 over 34 fights) against the sim's at each grip, scaled by Pinevictus (measured urethane, whose p90 braking
    // the sim matches at 1.67): 1.7 from braking, 2.1 from launching. And Maximizer drives no harder than the 12 lb field
    // (its best braking at the class's median, launching at p70), nor do the two cleated 3 lb robots tracked: the
    // cleats show no grip the tracks can see over urethane. 2.2 before (assumed)
    cleats:    { label: "Urethane + steel cleats on painted wood (fitted to Maximizer's fights: little over plain urethane)", muk: 1.9, mus: 2.33, sigp: 0.06, crr: 0.025 },
  };
  // a tire's grip falls as it slides faster (rubber and urethane on a dusty floor). Real 3 lb robots knocked over 3 m/s
  // slide to a stop at a median 5 m/s^2, grip about 0.5, at a median 2.4 m/s; still over 3 m/s, about 0.27 (roborcv
  // overhead tracks, 302 slides in 148 fights, 2026-12-09). At full grip (1.4) struck vertical spinners braked at
  // 13.7 m/s^2 and their blades' gyros turned that into a roll: they vaulted up to 0.15 m with no hit, and 3 lb AI
  // fights lifted a robot 40 cm or more 1.4 times a robot-minute (real 0.024). Wheel slip in driving (under about
  // 0.3 m/s) keeps nearly all its grip
  const SLIDE_FAST = 0.15, SLIDE_V0 = 1.5;
  // a part stick's braking current, as a share of the ESC's full-cut brake current (fitted: see part_brake_A)
  const PART_BRAKE = 0.6;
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
    // Pinevictus's weapon motor (NHRL wiki); R by the motor catalog's rule (tools/build_motors.py: R kv^2 inversely
    // proportional to stator volume, from the 1806), about +/- 2x
    ba2315_1110: { group: "NHRL robots", label: "BadAss 2315 1110 KV (R est.)", kv: 1110, R: 0.158 },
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
    // a rectangular loop: two bars across at the rim (k 1) joined by two radial side bars (k 1/3), about half each
    beater: { label: "Beater (rectangular loop)", k: 0.6 },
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

  // ------------------------------------------------------------------ stock robots: Flapjack, plus the real NHRL robots below
  // (the old archetype presets now live in tests/fixtures.js, for the physics tests)
  const w = (x, y, d, side, driven = true) => ({ x, y, d, side, driven });
  const PRESETS = {
    flapjack: {
      name: "Flapjack", archetype: "Horizontal undercutter, 2WD rear drive + front skid",
      note: "Nicky's beetle, still in CAD (it has not fought yet). Weight, COG split, track, axle-to-skid and wheel size from the CAD; drive Repeat Compact Mk2 (V2); cleated urethane tires (grip fitted to Maximizer's cleated fights, 1.9: the plain 20A urethane measured by hand on painted wood was 1.67) and steel skid grip measured by hand (a wide error bar; the NHRL fights put the floor grip between about 1.0 and 1.7, see docs/CALIBRATION.md); yaw MOI from the component build-up, roll and pitch from the REDblocks 3D model; weapon ESC limit set for a 1 s spin-up (an assumption). The real wheel is 45 mm with cleats: 44 mm is kept so the REDblocks comparison still holds.",
      mass_g: 1361, cog: { x: 63.7, y: 0, h: 23 }, moi_gmm2: 5288000, moi_roll: 3400000, moi_pitch: 4150000, moi_auto: false,
      // from the owner's CAD (bottom view, 2026-12-08): side rails 178 mm apart, a V nose from 99 mm ahead of the axle
      // at the rails to its point at 147 mm; the back plate tangent with the rear wheels (22 mm behind the axle),
      // rounded top to bottom (owner);
      // wheel centres about 208 mm apart (owner: 30 mm more than the rails)
      body: { pts: [[-22, 89], [-22, -89], [99, -89], [147, 0], [99, 89]], z0: 5, z1: 40, back_round: true },
      // how it looks (drawing only), from the owner's CAD bottom view: aluminium side rails, a dark plate, the bronze V
      // wedge round the blade's bolt, the yellow drive motors at the back corners, the back bumper
      look: [{ pts: [[-22, 89], [115, 89], [115, 82], [-22, 82]], color: 0xb9bec6, metal: true },
             { pts: [[-22, -82], [115, -82], [115, -89], [-22, -89]], color: 0xb9bec6, metal: true },
             { pts: [[-22, 82], [-3, 82], [-3, -82], [-22, -82]], z1: 32, color: 0x3a3f47 },
             { pts: [[-3, 82], [89, 82], [130, 0], [89, -82], [-3, -82]], z1: 36, color: 0x1e2024 },
             { pts: [[89, 82], [99, 89], [147, 0], [130, 0]], color: 0x8c7d5a, metal: true },
             { pts: [[89, -82], [130, 0], [147, 0], [99, -89]], color: 0x8c7d5a, metal: true },
             { pts: [[-6, 80], [16, 80], [16, 52], [-6, 52]], z0: 10, color: 0xd9a514 },
             { pts: [[-6, -52], [16, -52], [16, -80], [-6, -80]], z0: 10, color: 0xd9a514 }],
      wheels: [w(0, 104, 44, "L"), w(0, -104, 44, "R")], linked: false, motors_per_side: 1,
      tire: "cleats", skids: [{ x: 106.3, y: 0, type: "steel" }],   // cleated urethane (owner, 2026-12-11). COG 63.7 mm ahead of the axle, the weapon bolt (its skid) 42.6 mm ahead of that (owner, CAD, Dec 2026),
      drive: { motor: "compact1806", esc_A: 20, brake: true, drive_V: 18.5 },
      battery: { cells: 6, mAh: 650, R_mohm: 50 },
      // the blade about 3 mm off the floor (owner: undercutters run 2 to 4 mm): its plane 6 mm up, half its 6.35 mm thick
      weapon: { type: "horizontal", x: 106.3, y: 0, z: 6, d: 190, mass_g: 280, shape: "bar", thick: 6.35, blade_w: 30, teeth: 2, dir: 1,
                motor: "m2807_1350", motors: 2, ratio: 2.4, esc_A: 30, I_override: 7.6e-4, rpm_cap: 12000 },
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
      round: { back: !!S.body.back_round, sides: !!S.body.sides_round },   // rounded top to bottom (physics.js)
      cog: { x: mm(S.cog.x), y: mm(S.cog.y), h: mm(S.cog.h) },
      wheels: S.wheels.map(q => {
        const r = mm(q.d / 2), mw = (q.mass_g || 25) / 1000;
        // spin inertia: your CAD's value (S.wheel_moi_gmm2, each wheel with its tire and hub) or a solid disc of its mass
        const J = S.wheel_moi_gmm2 > 0 ? S.wheel_moi_gmm2 * 1e-9 : 0.5 * mw * r * r;
        return { x: mm(q.x), y: mm(q.y), z: r, r, w: mm(q.w || 16), driven: !!q.driven, side: q.side, J, toe: (q.toe || 0) * Math.PI / 180 };
      }),
      linked: !!S.linked, motorsPerSide: S.motors_per_side || 1,
      skids: (S.skids || []).map(q => { const base = SKIDS[q.type] || SKIDS.steel, k = Object.assign({}, base, q.adv || {}); // a hand-set μ keeps the material's static-to-sliding ratio
        if (q.adv && q.adv.muk !== undefined && q.adv.mus === undefined) k.mus = q.adv.muk * base.mus / base.muk;
        return { x: mm(q.x), y: mm(q.y), z: mm(q.gap || 0), muk: k.muk, mus: k.mus, wall: !!q.wall }; }),
      // fast: the share of its grip a tire keeps sliding fast; v0: the sliding speed (m/s) over which it falls there
      // (physics.js slideGrip; every tire, unless its TIRES entry says otherwise)
      tire: { muk: tire.muk, mus: tire.mus, sigp: tire.sigp, vmin: 0.05, crr: tire.crr, fast: tire.fast !== undefined ? tire.fast : SLIDE_FAST, v0: tire.v0 !== undefined ? tire.v0 : SLIDE_V0 },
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
    R.pockets = pockets(S.body.pts.map(p => [mm(p[0]), mm(p[1])]), R.outline, S.wheels.map(q => { const r = mm(q.d / 2), hw = mm((q.w || 16) / 2);
      return [[mm(q.x) - r, mm(q.y) - hw], [mm(q.x) + r, mm(q.y) - hw], [mm(q.x) + r, mm(q.y) + hw], [mm(q.x) - r, mm(q.y) + hw]]; }));
    const W = S.weapon || { type: "none" };
    if (W.type && W.type !== "none") {
      const wm = WEAPON_MOTORS[W.motor] || WEAPON_MOTORS.m2807_1350, wa = W.adv || {};
      const I = weaponI(W), r = mm(W.d / 2);
      R.weapon = {
        type: W.type, x: mm(W.x), y: mm(W.y), z: mm(W.z !== undefined ? W.z : (W.type === "horizontal" ? 15 : W.d / 2 + 5)),
        thick: mm(W.type === "horizontal" ? (W.thick || 6) : (W.thick || 10)), I, dir: W.dir || 1, radius: r, teeth: W.teeth || 2, shape: W.shape, reverse: !!W.reverse,
        motor: { kv: wa.kv || wm.kv, R: wa.R || wm.R, Imax: W.esc_A || 40 }, n: W.motors || 1, G: W.ratio || 1,
        eta: wa.eta || 0.9,
        // drag: set so a free-spinning weapon settles a little under its no-load speed (bearings + air)
        drag: 0, drag0: wa.drag0 !== undefined ? wa.drag0 : 0.002 * I / 7.6e-4,
        bite_e: wa.bite_e !== undefined ? wa.bite_e : 0.3, flingShare: 0.35,
        // bite or glance (physics.js toothPush): a glancing tooth's grip along the struck face (0.1: hard steel sliding
        // on armour at tooth speed, assumed); how fast the chance of a catch rises with bite depth (2.85: 26 % of evenly
        // spread bites catch, from roborcv's glance share); a caught tooth's grip, fitted per weight class to how often
        // real hits throw a robot (nhrl_robots.js)
        tooth_mu: wa.tooth_mu !== undefined ? wa.tooth_mu : 0.1, catch_k: wa.catch_k !== undefined ? wa.catch_k : 2.85,
        catch_mu: wa.catch_mu !== undefined ? wa.catch_mu : (NHRL && NHRL.catch_mu && NHRL.catch_mu[weightClass(S.mass_g)] ? NHRL.catch_mu[weightClass(S.mass_g)] : 0.3),
        // the share of its energy one tooth can take: the robot's own, else its weight class's fitted value (nhrl_robots.js)
        hit_take: wa.hit_take !== undefined ? wa.hit_take / 100 : (NHRL && NHRL.hit_take && NHRL.hit_take[weightClass(S.mass_g)] ? NHRL.hit_take[weightClass(S.mass_g)] / 100 : 0.5),
        // the share of the tooth's sideways offset from the struck robot's COG that it turns the robot with: the robot's
        // own, else its weight class's fitted value (nhrl_robots.js, fitted to how fast real struck robots spin), else 1
        hit_lever: wa.hit_lever !== undefined ? wa.hit_lever : (NHRL && NHRL.hit_lever && NHRL.hit_lever[weightClass(S.mass_g)] ? NHRL.hit_lever[weightClass(S.mass_g)] : 1),
        rpm_cap: W.rpm_cap || 0,
        // a hammer saw: the saw on an arm (mm, degrees from straight ahead, up positive; swing_s: a free swing from top to
        // bottom stop; stall_Nm: the arm motor's torque at full stick; mass_g: arm and saw). Its inertia: the saw at the
        // arm's end, the arm a light beam (its mass centre 0.85 of the way out)
        arm: W.arm ? (() => { const A = W.arm, m = (A.mass_g || 200) / 1000, L = mm(A.len), d = Math.PI / 180;
          return { px: mm(A.px), pz: mm(A.pz), len: L, lo: A.lo_deg * d, hi: A.hi_deg * d, rest: (A.rest_deg !== undefined ? A.rest_deg : A.hi_deg) * d,
                   Ts: A.stall_Nm || 3, w0: 1.4 * (A.hi_deg - A.lo_deg) * d / (A.swing_s || 0.15), m, cg: 0.85, Ia: m * L * L * 0.8 }; })() : null,
        // the ESC brakes the weapon when it is switched off (drag brake: the motor's phases shorted, up to this current).
        // Real 3 lb weapons heard in fights fall from 80 % to 40 % of their speed in 1.1 to 5.0 s (median 2.5 s, 7 clean
        // spin-downs in roborcv's tones); braking at the full ESC limit took 0.3 s, and a blade stopped that fast hands
        // its spin to the robot (Flapjack spun 7 turns in the air). 15 % of the ESC limit: about 2 s (Flapjack, Zenith)
        brake: W.brake !== false, brake_A: W.brake_A || 0.15 * (W.esc_A || 40),
        // a part stick under the blade's speed: the ESC brakes lightly toward the stick's speed (AM32 / BLHeli_32 damped
        // light). Real 3 lb weapons held at a lower tone start falling at a median 0.14 of full speed a second, against
        // 0.24 on a full cut and about 0.065 coasting (roborcv tone tracks, 2026-12-09); coasting, the sim's fell at 0.03,
        // and a driver easing the stick in a turn to cut the gyro got nothing
        part_brake_A: W.part_brake_A !== undefined ? W.part_brake_A : PART_BRAKE * (W.brake_A || 0.15 * (W.esc_A || 40)),
      };
      // air drag: about 3 % of the motor's stall-limited torque at the theoretical top speed
      const wtop = ((wa.kv || wm.kv) * V * 2 * Math.PI / 60) / (W.ratio || 1);
      const Tlim = (W.motors || 1) * (60 / (2 * Math.PI * (wa.kv || wm.kv))) * (W.esc_A || 40) * (W.ratio || 1);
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

  // the body's open pockets (a beater's slot, the room beside a T's neck or a blade's pod): where its outline turns in
  // from its convex hull. The other robot meets the hull with these cut out (match.js), so a low blade can run into a
  // beater's slot. Each is the body's own edges inside the hull, closed across its mouth (the hull edge it opens onto);
  // kept if it is convex and still open once the wheels are in: its mouth on the whole outline's edge, no wheel in it.
  // Returns [{ pts (counter-clockwise, m), mouth: [p, q] }]
  function pockets(body, outline, wheels) {
    let B = body.map(p => p.slice());
    const area = B.reduce((a, p, i) => { const q = B[(i + 1) % B.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
    if (area < 0) B.reverse();
    const n = B.length, H = hull(B), at = p => B.findIndex(q => Math.abs(q[0] - p[0]) < 1e-9 && Math.abs(q[1] - p[1]) < 1e-9);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const onSeg = (p, a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-12;
      return Math.abs(cr(a, b, p)) / L < 2e-4 && (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]) >= -1e-9 * L
        && (p[0] - b[0]) * (a[0] - b[0]) + (p[1] - b[1]) * (a[1] - b[1]) >= -1e-9 * L; };
    const onOutline = p => outline.some((a, i) => onSeg(p, a, outline[(i + 1) % outline.length]));
    const out = [];
    for (let k = 0; k < H.length; k++) {
      const ia = at(H[k]), ib = at(H[(k + 1) % H.length]);
      if (ia < 0 || ib < 0 || (ib - ia + n) % n < 2) continue;
      let ch = []; for (let i = ia; i !== ib; i = (i + 1) % n) ch.push(B[i]); ch.push(B[ib]);
      const a = ch[0], b = ch[ch.length - 1];
      while (ch.length > 2 && onSeg(ch[1], a, b)) ch.shift();                    // the body's edge runs on along the mouth
      while (ch.length > 2 && onSeg(ch[ch.length - 2], a, b)) ch.pop();
      if (ch.length < 3) continue;
      const P = ch.slice().reverse();                                          // the body walks it clockwise
      if (P.some((p, i) => cr(p, P[(i + 1) % P.length], P[(i + 2) % P.length]) < -1e-9)) continue;     // not convex
      const mouth = [P[P.length - 1], P[0]];
      if (!onOutline(mouth[0]) || !onOutline(mouth[1])) continue;              // a wheel stands across its mouth
      const inside = p => P.every((q, i) => cr(q, P[(i + 1) % P.length], p) > 1e-9);
      if (wheels.some(w => w.some(inside))) continue;
      out.push({ pts: P, mouth });
    }
    return out;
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
