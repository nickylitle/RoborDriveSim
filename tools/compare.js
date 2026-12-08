/* node tools/compare.js : the sim against the NHRL fights, written to docs/CALIBRATION.md.
 *   1. Drive limits: each stock robot driven flat out (src/drill.js), read the way roborcv reads fights, against
 *      the real robots' best moments in their class (their robot-fight p99s and longest launches).
 *   2. The real robots against their own fights.
 *   3. Gyro: turning on the spot with the weapon off and at speed (true yaw rate), against the measured drop.
 *   4. Hits: one full bite on a robot-sized box, against the struck robot's measured velocity change and impulse.
 * Run after tools/export_roborcv.py and tools/fit_robots.js. About a minute.
 */
"use strict";
const fs = require("fs"), path = require("path");
const B = require("../src/robots.js"), P = require("../src/physics.js"), Dr = require("../src/drill.js"), D = require("../src/nhrl_data.js"), M = require("../src/metrics.js");
const clone = o => JSON.parse(JSON.stringify(o)), f2 = v => (v === undefined || v === null || !isFinite(v) ? "-" : (+v).toFixed(2));
const iv = a => (a ? `${f2(a[1])} [${f2(a[0])}, ${f2(a[2])}]` : "-");
const rank = (v, all) => (all && all.length ? Math.round(100 * all.filter(x => x <= v).length / all.length) + "th" : "");
const md = [];
md.push(`# How the sim compares with NHRL fights`, ``,
  `Written by \`node tools/compare.js\` from roborcv's measurements of ${D.fights} processed fights (pulled ${D.pulled}). ${D.source}`, ``,
  `**Read this first.** Fight numbers are how robots are driven in a fight, not what they can do flat out. So the sim's stock robots are driven flat out (launch, sprint, brake, reverse, spin) and read exactly as roborcv reads a fight (src/metrics.js, the same definitions as roborcv's drive_extract.py and drive_gyro.py), and that is set against the **best moments** of real robots: the p99 of each robot-fight, and its longest launch. Intervals are [p5, p95] across robot-fights; a value is p50 [p5, p95].`, ``,
  ...D.notes.map(n => `- ${n}`), ``);

// ---- 1. drive limits
md.push(`## 1. Drive limits: stock robots flat out against real robots' best moments`, ``,
  `| Robot | Class | Launch, m in 0.5 s | Top speed v99, m/s | Accel p99, m/s² | Braking p99, m/s² | Turn p99, rad/s |`, `|---|---|---|---|---|---|---|`);
for (const w of ["3", "12", "30"]) {
  const C = D.classes[w];
  md.push(`| **Real ${w} lb robots** (${C.robot_fights} robot-fights) | ${w} lb | ${iv(C.launch)} | ${iv(C.v99)} | ${iv(C.acc99)} | ${iv(C.dec99)} | ${iv(C.turn99)} |`);
  for (const [k, S] of Object.entries(B.PRESETS)) {
    if (String(B.weightClass(S.mass_g)) !== w) continue;
    const r = Dr.drill(B.build(S), { weight: +w, floor: B.ARENAS[B.arenaFor(S.mass_g)].size });
    md.push(`| ${S.name}${S.nhrl ? " (real, fitted)" : ""} | ${w} lb | ${f2(r.launch)} | ${f2(r.v99)} | ${f2(r.acc99)} | ${f2(r.dec99)} | ${f2(r.turn99)} |`);
  }
}
md.push(``, `- The p95 ends of accel, braking and top speed are tracking glitches (a robot does not reach 30 m/s²); the launch is the trustworthy one.`,
  `- Turn p99 reads at most 15.7 rad/s and folds over above it (the tracker knows a robot's angle only modulo 180°): a sim robot spinning at 30 rad/s reads low. Compare turning in section 3 instead.`,
  `- **Floor grip.** Flapjack's urethane grip (μ 1.67, measured by hand on painted wood, wide error) is the sim's. A 2WD robot limited only by traction then launches 1.18 to 1.20 m in 0.5 s, and the longest real launches are 1.1 to 1.2 m. So the fights are consistent with that grip as their upper edge; they bracket it between about 1.0 (if the fastest launchers are 4WD) and 1.7 (if 2WD). Most robots launch shorter because of gearing, current limits and how they are driven.`, ``);

// ---- 2. real robots
md.push(`## 2. The real robots against their own fights`, ``,
  `| Robot | Fights | Launch: fitted to / sim | Top speed v99: fitted to / sim | Weapon rpm (tone) | Spin-up t90: measured / sim | Limits of the fit |`, `|---|---|---|---|---|---|---|`);
for (const [k, S] of Object.entries(B.PRESETS)) {
  if (!S.nhrl) continue;
  const Mr = D.robots[S.nhrl], F = S.fit;
  md.push(`| ${S.name} | ${Mr.fights} | ${f2(F.target.launch)} / ${f2(F.got.launch)} m | ${f2(F.target.v99)} / ${f2(F.got.v99)} m/s | ${F.target.rpm} | ${f2(F.target.t90)} / ${f2(F.got.t90)} s | ${(S.fit_limits || ["none"]).join("; ")} |`);
}
md.push(``, `What each robot's numbers come from (measured, from CAD, fitted or assumed) is in its Setup notes and in src/nhrl_robots.js (\`sources\`).`, ``);

// ---- 3. gyro
// turn on the spot at stick u: mean true yaw rate 0.5 to 1.5 s in, and the share of time a wheel is off the floor
function spin(S, W, u = 1) {
  const sim = new P.Sim(B.build(S), { arena: 0, ceiling: 0 }); sim.reset({ x: 0, y: 0, psi: 0 });
  for (let i = 0; i < (W ? 30000 : 3000); i++) sim.step({ L: 0, R: 0, W });          // weapon to speed (3 s)
  let rs = [], lift = 0;
  for (let i = 0; i < 15000; i++) { sim.step({ L: -u, R: u, W }); if (i >= 5000) { const st = sim.state; rs.push(Math.abs(st.r)); if (st.wheels.some(x => x.N <= 0)) lift++; } }
  return { r: rs.reduce((a, b) => a + b, 0) / rs.length, lift: lift / rs.length };
}
// the stick that turns at rate r with the weapon off (bisection; turning rises with stick)
function stickFor(S, r) { let lo = 0.005, hi = 1; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (spin(S, 0, m).r < r) lo = m; else hi = m; } return (lo + hi) / 2; }
const WU = D.weapon_up_turn;
md.push(`## 3. Gyro: turning on the spot, weapon off and at speed`, ``,
  `Measured (same robot, same fight, robots apart): robots with a horizontal-axis weapon (verticals, drums, beaters) turn at ${WU.horizontal.on} rad/s p90 with the weapon at speed against ${WU.horizontal.off} with it off. Paired within each robot-fight the drop is ${WU.horizontal.drop[1]} rad/s [${WU.horizontal.drop[0]}, ${WU.horizontal.drop[2]}] (${WU.horizontal.n} robot-fights), about ${Math.round(100 * WU.horizontal.drop[1] / WU.horizontal.off)} % of ${WU.horizontal.off}. Vertical-axis weapons (undercutters, horizontals) show none: ${WU.vertical.on} on against ${WU.vertical.off} off (${WU.vertical.n} robot-fights).`, ``,
  `The sim is set to the stick that turns at ${WU.horizontal.off} rad/s with the weapon off (how drivers actually turn), then the weapon is spun up and the same stick held. Full stick is shown too. True yaw rate, 0.5 to 1.5 s into the turn.`, ``,
  `| Robot | Weapon axis | Stick for ${WU.horizontal.off} rad/s | Same stick, weapon at speed, rad/s | Change (measured about −${Math.round(100 * WU.horizontal.drop[1] / WU.horizontal.off)} %) | Full stick: off / on, rad/s | A wheel off the floor (same stick, weapon on) |`, `|---|---|---|---|---|---|---|`);
for (const k of ["vertical", "drum", "eggbeater", "splitpod", "pinevictus", "undercutter", "flapjack", "buzzzzkill"]) {
  const S = B.PRESETS[k]; if (!S) continue;
  const ax = S.weapon.type === "horizontal" ? "vertical (no gyro in a turn)" : "horizontal";
  const u = stickFor(S, WU.horizontal.off), off = spin(S, 0, u), on = spin(S, 1, u), fo = spin(S, 0), fn = spin(S, 1);
  md.push(`| ${S.name} | ${ax} | ${Math.round(100 * u)} % | ${f2(on.r)} | ${Math.round(100 * (on.r / off.r - 1))} % | ${f2(fo.r)} / ${f2(fn.r)} | ${Math.round(100 * on.lift)} % of the time |`);
}
md.push(``, `**The sim's horizontal-axis robots lose far more turning than real ones.** Possible causes, none tuned away: (1) the tone may count two sound cycles a turn (two teeth), so the real weapons spin at half the assumed rpm and carry half the angular momentum; (2) drivers push the stick further with the weapon up to keep their turn rate, so the measured drop understates the physics; (3) the assumed weapon masses and diameters. The precession itself is plain physics (torque = ω × H): a spinning weapon resists being turned, and the sim lifts a wheel the same way real verticals hop when they turn hard.`, ``);

// ---- 4. hits
function bite(S, w) {
  const mass = { 3: 1.341, 12: 5.361, 30: 13.4 }[w], a = { 3: 0.15, 12: 0.25, 30: 0.35 }[w];
  const R = B.build(S), tg = { x: 0.45, y: 0, psi: 0, m: mass, a, b: a, c: 0.06, mu: 0.3 };
  const sim = new P.Sim(R, { arena: 0, ceiling: 0, target: tg }); sim.reset({ x: -0.2, y: 0, psi: 0 });
  // point at the box while the weapon spins up (its reaction turns the robot), then creep in, still steering at it
  const aim = thr => { const st = sim.state, e = Math.atan2(sim.tg.p[1] - st.y, sim.tg.p[0] - st.x) - st.psi;
    const s = Math.max(-0.5, Math.min(0.5, 2 * Math.atan2(Math.sin(e), Math.cos(e)) - 0.1 * st.r)); return { L: thr - s, R: thr + s, W: 1 }; };
  for (let i = 0; i < 30000; i++) sim.step(aim(0));
  for (let i = 0; i < 20000 && !sim.hits.length; i++) sim.step(aim(0.35));
  if (!sim.hits.length) return null;
  const h = sim.hits[0], t1 = h.t;
  while (sim.t < t1 + 0.05) sim.step({ L: 0, R: 0, W: 0 });                         // let the teeth of one hit land
  const J = sim.hits.filter(x => x.t - t1 < 0.05).reduce((s, x) => s + x.J, 0);
  return { J, dv: J / mass, E: sim.hits.filter(x => x.t - t1 < 0.05).reduce((s, x) => s + x.dE, 0) };
}
md.push(`## 4. Hits: one full bite against the measured hits`, ``,
  `The struck robot's velocity change and impulse per valid hit as roborcv measured them from video (unresolved hits left out, so these lean high). Most real hits are glances (roborcv: 66 to 82 % of carefully measured hits cost the weapon under 3 % of its speed). A full bite should land in the upper part of the measured range, not the middle.`, ``,
  `| Robot | Class | Sim: struck dv, m/s | Sim: impulse, N s | Measured dv p10 / p50 / p90 / p99 | Measured impulse p10 / p50 / p90 / p99 |`, `|---|---|---|---|---|---|`);
for (const [k, S] of Object.entries(B.PRESETS)) {
  if (!S.weapon || S.weapon.type === "none") continue;
  const w = B.weightClass(S.mass_g), b = bite(S, w), C = D.classes[String(w)];
  md.push(`| ${S.name} | ${w} lb | ${b ? f2(b.dv) : "no hit (did not reach the box in 2 s)"} | ${b ? f2(b.J) : "-"} | ${C.hit_dv.map(f2).join(" / ")} | ${C.hit_impulse.map(f2).join(" / ")} |`);
}
md.push(``, `The rig steers at the box while the weapon spins up and while it creeps in at 35 % stick, because a horizontal blade's spin-up reaction turns the robot.`, ``);
fs.writeFileSync(path.join(__dirname, "..", "docs", "CALIBRATION.md"), md.join("\n") + "\n");
console.log(md.join("\n"));
