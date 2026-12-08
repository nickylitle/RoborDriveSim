/* node tools/fit_robots.js : build the real NHRL robots from what roborcv measured, write src/nhrl_robots.js.
 *
 * Each robot starts from a layout (from CAD where we have it, else an archetype, marked assumed). Then the numbers
 * nobody published are solved so the sim, driven flat out and measured the way roborcv measures fights
 * (src/drill.js + src/metrics.js), matches the robot's own fights:
 *   drive gear ratio   -> its top speed: the p75 over its fights of v99 (p50 below 6 fights)
 *   drive ESC limit    -> its launch: the longest launch it made in any fight (metres in 0.5 s from rest). Its
 *                         typical best launch is how hard it was driven; the longest is evidence of what it can do.
 *                         Kept to 5 to 150 A: if that cannot reach the launch, it is reported, not forced.
 *   weapon speed limit -> its weapon tone (rpm, assuming one sound cycle per turn)
 *   weapon blade mass  -> its spin-up (median time to 90 % of full speed), at an assumed ESC limit a builder would
 *                         use (60 A at 3 lb, 150 A at 12 lb); the blade's mass was a guess anyway
 * WEAPON_ONLY=1 keeps the drive fit already in src/nhrl_robots.js (the drive drills take minutes).
 * Its best moments, not its median, because a fight's median is how hard it was driven, not what it can do.
 * Run again after tools/export_roborcv.py (more fights). Writes only src/nhrl_robots.js.
 */
"use strict";
const fs = require("fs"), path = require("path");
const B = require("../src/robots.js"), P = require("../src/physics.js"), Dr = require("../src/drill.js"), D = require("../src/nhrl_data.js");
const clone = o => JSON.parse(JSON.stringify(o));
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
const w = (x, y, d, side) => ({ x, y, d, side, driven: true, w: 26 });

// Buzzzz-Kill's top view from its CAD (sent by the owner): a 12 in blade (owner's best memory) sets the scale,
// 0.521 mm a pixel. Origin at the drive axle centre, x forward. Wheel axle y 185 px, COG (black-and-white marker)
// y 347 px, blade hub y 463 px, all on the centre line; wheel centres 550 px apart, wheels 195 px across.
const BUZZ = {
  name: "Buzzzz-Kill", archetype: "12 lb horizontal undercutter, 2WD at the back, V wedge under the blade",
  mass_g: 5361, cog: { x: 84, y: 0, h: 40 }, moi_auto: true,
  body: { pts: [[-75, 124], [-75, -124], [60, -124], [95, -165], [205, -25], [205, 25], [95, 165], [60, 124]], z0: 22, z1: 90 },
  wheels: [w(0, 143, 102, "L"), w(0, -143, 102, "R")], linked: false, motors_per_side: 1,
  tire: "urethane", skids: [{ x: 195, y: 20, type: "steel" }, { x: 195, y: -20, type: "steel" }],
  drive: { motor: "rep_pro_brushless_2207_1900kv", esc_A: 40, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 1300, R_mohm: 25 },
  weapon: { type: "horizontal", x: 142, y: 0, z: 12, d: 305, mass_g: 1100, shape: "bar", thick: 12.7, teeth: 2, dir: 1,
            motor: "m4250_600", motors: 1, ratio: 1.5, esc_A: 80 },
};
const ROBOTS = [
  { key: "buzzzzkill", data: "buzzzz-kill", base: BUZZ, weight: 12,
    sources: { layout: "CAD top view (owner): wheel axle, COG, blade hub, track, wheel size; scaled from a 12 in blade (owner's best memory)",
               cog_h: "assumed 40 mm", mass: "assumed 98.5 % of 12 lb (roborcv's assumption)",
               motors: "assumed (motor types not known); gear ratio and current limits fitted to its fights",
               weapon_speed: "assumed: no tone of its own yet, so Maximizer's (the only 12 lb undercutter tone)" } },
  { key: "maximizer", base: Object.assign(clone(BUZZ), { name: "Maximizer", archetype: "12 lb undercutter (layout assumed: Buzzzz-Kill's)" }), weight: 12,
    sources: { layout: "assumed: Buzzzz-Kill's CAD layout (no drawing of Maximizer)", mass: "assumed 98.5 % of 12 lb",
               motors: "assumed; gear ratio and current limits fitted to its fights", weapon_speed: "measured tone", spinup: "measured" } },
  { key: "pinevictus", base: Object.assign(clone(B.PRESETS.eggbeater), { name: "Pinevictus", archetype: "3 lb beater bar (layout assumed: the Eggbeater archetype)", mass_g: 1341 }), weight: 3,
    sources: { layout: "assumed: the Eggbeater archetype", mass: "assumed 98.5 % of 3 lb", motors: "assumed; gear ratio and current limits fitted",
               weapon_speed: "measured tone", spinup: "measured" } },
  { key: "coldsnap", base: Object.assign(clone(B.PRESETS.undercutter), { name: "ColdSnap", archetype: "3 lb undercutter (layout assumed: the Undercutter archetype)", mass_g: 1341 }), weight: 3,
    sources: { layout: "assumed: the Undercutter archetype", mass: "assumed 98.5 % of 3 lb", motors: "assumed; gear ratio and current limits fitted",
               weapon_speed: "measured tone", spinup: "measured" } },
];

// time for the weapon to reach 90 % of its speed limit from rest, robot sitting still
function spinup(S) {
  const R = B.build(S), sim = new P.Sim(R, { arena: 0, ceiling: 0 }); sim.reset({ x: 0, y: 0, psi: 0 });
  for (let i = 0; i < 3000; i++) sim.step({ L: 0, R: 0, W: 0 });
  const cap = R.weapon.rpm_cap * Math.PI / 30, t0 = sim.t;
  while (sim.t - t0 < 6) { sim.step({ L: 0, R: 0, W: 1 }); if (sim.ww >= 0.9 * cap) return sim.t - t0; }
  return Infinity;
}
// bisection on a setup knob so f(knob) hits target; f must be monotonic
function solve(lo, hi, f, target, rising, n = 9) {
  for (let i = 0; i < n; i++) { const m = Math.sqrt(lo * hi), v = f(m); if ((v < target) === rising) lo = m; else hi = m; }
  return Math.sqrt(lo * hi);
}

const OUTF = path.join(__dirname, "..", "src", "nhrl_robots.js");
const out = {}, report = [];
for (const RB of ROBOTS) {
  const M = D.robots[RB.data || RB.key]; if (!M) { console.log("no data for", RB.key); continue; }
  const S = clone(RB.base); S.base = RB.key; S.nhrl = RB.data || RB.key; S.drive.adv = S.drive.adv || {};
  const few = M.fights < 6, floor = M.floor_m;
  const tLaunch = Math.max(...M.launch_all), tSpeed = q(M.v99_all.filter(v => v < 8), few ? 0.5 : 0.75);  // over 8 m/s is a tracking glitch
  // weapon first (its spin-up is done standing still, and the blade's mass changes how the robot turns):
  // tone sets the speed limit; the gearing gives 30 % in hand; the blade mass sets the spin-up at a typical ESC limit
  const Dc = D.classes[String(RB.weight)];
  const rpm = M.tone_rpm ? M.tone_rpm[1] : (D.robots.maximizer && RB.weight === 12 ? D.robots.maximizer.tone_rpm[1] : Dc.tone_rpm_by_axis[M.axis][1]);
  const t90 = M.spinup_t90 ? M.spinup_t90[1] : (RB.weight === 12 && D.robots.maximizer ? D.robots.maximizer.spinup_t90[1] : 1.0);
  const wm = B.WEAPON_MOTORS[S.weapon.motor], V = S.battery.cells * 3.7;
  S.weapon.rpm_cap = Math.round(rpm); S.weapon.ratio = +((wm.kv * V) / (1.3 * rpm)).toFixed(3);
  S.weapon.esc_A = RB.weight === 3 ? 60 : 150;
  S.weapon.mass_g = Math.round(solve(20, 5000, m => { const s = clone(S); s.weapon.mass_g = m; return spinup(s); }, t90, true));
  const run = s => Dr.drill(B.build(s), { weight: RB.weight, floor });
  const old = process.env.WEAPON_ONLY && fs.existsSync(OUTF) ? require(OUTF)[RB.key] : null;
  if (old) { S.drive.adv = old.drive.adv; S.drive.esc_A = old.drive.esc_A; }
  else for (let it = 0; it < 2; it++) {                       // speed and launch pull on each other a little: twice
    S.drive.adv = Object.assign({}, S.drive.adv, { G: solve(4, 120, G => { const s = clone(S); s.drive.adv.G = G; return run(s).v99; }, tSpeed, false) });
    S.drive.esc_A = +solve(5, 150, A => { const s = clone(S); s.drive.esc_A = A; return run(s).launch; }, tLaunch, true).toFixed(1);
  }
  S.drive.adv.G = +S.drive.adv.G.toFixed(2);
  const got = run(S), bounded = [];
  if (S.drive.esc_A <= 5.5 && got.launch > tLaunch * 1.1) bounded.push("drive: even a 5 A limit launches further than this robot ever did; it was never driven flat out from rest in free space, or the floor grips less");
  if (S.drive.esc_A >= 145) bounded.push("drive: needs over 150 A to launch as far as it did; its motors or gearing differ from the assumed ones");
  S.note = `Built from roborcv's measurements of ${M.fights} NHRL fights (pulled ${D.pulled}). Fitted to its best fights: top speed ${tSpeed.toFixed(2)} m/s, launch ${tLaunch.toFixed(2)} m in 0.5 s, weapon ${Math.round(rpm)} rpm, spin-up ${t90.toFixed(2)} s.`;
  S.sources = Object.assign({}, RB.sources, { blade_mass: `fitted: the mass that spins up in ${t90.toFixed(2)} s with the assumed motor at an assumed ${S.weapon.esc_A} A ESC limit` }); if (bounded.length) S.fit_limits = bounded;
  S.fit = { target: { v99: +tSpeed.toFixed(3), launch: +tLaunch.toFixed(3), rpm: Math.round(rpm), t90: +t90.toFixed(3) },
            got: { v99: +got.v99.toFixed(3), launch: +got.launch.toFixed(3), t90: +spinup(S).toFixed(3), acc99: +got.acc99.toFixed(2), dec99: +got.dec99.toFixed(2), turn99: +got.turn99.toFixed(2) } };
  if (Math.abs(S.fit.got.t90 / t90 - 1) > 0.1) (S.fit_limits = S.fit_limits || []).push(`weapon: spin-up ${S.fit.got.t90} s, not ${t90.toFixed(2)} s: the blade-mass search ran out of range`);
  out[RB.key] = S;
  report.push((S.fit_limits ? "  LIMIT " + S.fit_limits.join(" | ") + "\n" : "") + `${S.name.padEnd(12)} G ${S.drive.adv.G} drive ESC ${S.drive.esc_A} A, weapon ratio ${S.weapon.ratio} ESC ${S.weapon.esc_A} A blade ${S.weapon.mass_g} g | ${JSON.stringify(S.fit)}`);
}
fs.writeFileSync(OUTF,
  "/* Written by tools/fit_robots.js: real NHRL robots built from roborcv's measurements. Do not edit by hand. */\n" +
  "(function (root) {\n  const robots = " + JSON.stringify(out, null, 1) + ";\n" +
  "  if (typeof module !== \"undefined\" && module.exports) module.exports = robots;\n" +
  "  else { root.RDS = root.RDS || {}; root.RDS.nhrlRobots = robots; }\n" +
  "})(typeof window !== \"undefined\" ? window : globalThis);\n");
console.log(report.join("\n"));
