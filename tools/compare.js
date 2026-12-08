/* node tools/compare.js : the sim against the NHRL fights, written to docs/CALIBRATION.md.
 *   1. Drive limits: each stock robot driven flat out (src/drill.js), read the way roborcv reads fights, against
 *      the real robots' best moments in their class (their robot-fight p99s and longest launches).
 *   2. The real robots against their own fights.
 *   3. Gyro: turning on the spot with the weapon off and at speed (true yaw rate), against the measured drop.
 *   4. Hits: many random hits on the real robots of each class, against the struck robots' measured dv, spin and launches.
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
  `| Robot | Weapon axis | Stick for ${WU.horizontal.off} rad/s | Same stick, weapon at speed, rad/s | Change (measured about −${Math.round(100 * WU.horizontal.drop[1] / WU.horizontal.off)} %) | Full stick: off / on, rad/s | Best turn with the weapon up, any stick (measured: its own p90 where heard, else ${WU.horizontal.on} for its class) | A wheel off the floor (same stick, weapon on) |`, `|---|---|---|---|---|---|---|---|`);
// a robot's own measured weapon-up turning (p90 with the weapon at speed, robots apart), where heard in 3+ fights
const own = S => { const M = S.nhrl && D.robots[S.nhrl]; return M && M.weapon_up_turn && M.weapon_up_turn_n >= 3 ? M.weapon_up_turn[1] : null; };
const best = S => Math.max(...[0.04, 0.06, 0.08, 0.1, 0.13, 0.17, 0.22, 0.3, 0.45, 0.7, 1].map(u => spin(S, 1, u).r));
for (const [k, S] of Object.entries(B.PRESETS)) {
  if (!S.weapon || S.weapon.type === "none") continue;
  const ax = S.weapon.type === "horizontal" ? "vertical (no gyro in a turn)" : "horizontal";
  const u = stickFor(S, WU.horizontal.off), off = spin(S, 0, u), on = spin(S, 1, u), fo = spin(S, 0), fn = spin(S, 1);
  md.push(`| ${S.name} | ${ax} | ${Math.round(100 * u)} % | ${f2(on.r)} | ${Math.round(100 * (on.r / off.r - 1))} % | ${f2(fo.r)} / ${f2(fn.r)} | ${ax === "horizontal" ? f2(best(S)) + (own(S) ? ` (own ${f2(own(S))})` : "") : "-"} | ${Math.round(100 * on.lift)} % of the time |`);
}
// the hand check: the turn rate at which the weapon's precession torque (H x turn rate) equals gravity's hold on the
// inner wheels (m g x half the track) is the fastest a robot can turn on the spot without lifting a wheel
const limits = Object.values(B.PRESETS).filter(S => S.weapon && (S.weapon.type === "vertical" || S.weapon.type === "drum")).map(S => {
  const R = B.build(S), H = R.weapon.I * R.weapon.rpm_cap * Math.PI / 30, ht = Math.min(...R.wheels.filter(q => q.y > 0).map(q => q.y)), lim = R.m * 9.81 * ht / H;
  return `${S.name}: ${f2(lim)} rad/s (H ${H.toFixed(3)} N m s), so matching ${WU.horizontal.on} rad/s takes ${Math.round(100 * (1 - lim / WU.horizontal.on))} % less H`; });
md.push(``, `**Hand check.** A spinning weapon pushes back on a turn with a torque H × turn rate (H, its angular momentum). A robot turns flat only while gravity on its inner wheels (m g × half the track) can hold that. ${limits.join("; ")}. The measured ${WU.horizontal.on} rad/s is the p90 of all horizontal-axis robots with the weapon up, so it is what drivers reach, easing off the stick, near their robots' limits. Past the limit the inner side unloads: the lighter-loaded wheel lifts first, that side loses traction, and the turn slows, which is why the sim's same-stick drop is bigger than the measured one. **H is the soft number:** a real robot's blade mass is fitted from its spin-up at an assumed weapon ESC limit, and H scales with that guess. Where a robot's own weapon-up turning is measured in three or more fights (Pinevictus), its blade is fitted to that turn rate, which pins H down, and its weapon ESC limit to the spin-up time.`, ``);

// ---- 4. hits
md.push(`## 4. Hits: many random hits against the measured hits`, ``,
  `Each robot drives its weapon, at full speed, into the real robots of its class 48 times (src/drill.js hitsOn; at 3 lb Flapjack, from its owner's CAD, is a target too): stick 30 to 100 %, the target standing still with its own weapon at speed, turned and offset at random, and each tooth landing at a random point of its sweep, so it bites anywhere from nothing to the most it can. A deep bite is likely to catch and grip (catch_mu); a shallow one glances and slides (tooth_mu 0.1, assumed). A real tooth bites in and armour crushes, so the load spreads over the face and acts nearer its middle than the bare tooth point: hit_lever scales the tooth's sideways offset from the struck robot's COG. Measured: the struck robot's velocity change per valid hit as roborcv measured it from video (unresolved hits left out, so these lean high); how fast the struck robot was set spinning, where its heading track resolves it (the fastest spins lose their heading, so it leans low); the launches (a robot sent airborne or tumbling, from the commentary, captions or cameras) roborcv logged per measured hit; the throw heights a low camera saw (few: most cages have none); and the share of carefully measured hits that cost the weapon under 3 % of its speed (glances). Fitted per class on all its robots together: the hit size (hit_take) to the dv p90, hit_lever to the spin p50, and a caught tooth's grip (catch_mu) to the launch share; the rest is a check. A throw here is the struck robot's COG rising over 10 cm, or it turning over.`, ``,
  `| Robot | Class | Sim dv p10 / p50 / p90, m/s | Measured dv p10 / p50 / p90 / p99 | Sim: struck robot's spin p50 / p90, rad/s | Measured spin p50 / p90 (n) | Sim: its hits that throw | Sim: thrown when struck | Measured: launches per hit | Sim throw height p90, m | Measured throw height p50 / p90 (n) | Sim: teeth that glance | Measured glances |`, `|---|---|---|---|---|---|---|---|---|---|---|---|---|`);
{
  const pc = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
  const byClass = {};
  for (const [k, S] of Object.entries(B.PRESETS)) if (S.weapon && S.weapon.type !== "none") (byClass[B.weightClass(S.mass_g)] = byClass[B.weightClass(S.mass_g)] || []).push(k);
  for (const [w, keys] of Object.entries(byClass)) {
    const C = D.classes[String(w)], T = keys.map(k => B.build(B.PRESETS[k])), struck = keys.map(() => [0, 0]), rows = [];
    keys.forEach((k, i) => {
      const h = Dr.hitsOn(B.build(B.PRESETS[k]), T, 48, 1 + 1000 * i), thr = h.rise.map((z, j) => z > 0.1 || h.flip[j]);
      thr.forEach((x, j) => { struck[h.target[j]][0] += x ? 1 : 0; struck[h.target[j]][1]++; });
      rows.push({ k, h, thr });
    });
    rows.forEach(({ k, h, thr }) => {
      const S = B.PRESETS[k], up = h.rise.filter((z, j) => thr[j]), lh = C.launch_h ? `${f2(C.launch_h[1])} / ${f2(C.launch_h[2])} (${C.launch_h_n})` : "none", ks = keys.indexOf(k);
      md.push(`| ${S.name} | ${w} lb | ${[0.1, 0.5, 0.9].map(p => f2(pc(h.dv, p))).join(" / ")} | ${C.hit_dv.map(f2).join(" / ")} | ${pc(h.dyaw, 0.5).toFixed(1)} / ${pc(h.dyaw, 0.9).toFixed(1)} | ${C.hit_dyaw[1].toFixed(1)} / ${C.hit_dyaw[2].toFixed(1)} (${C.hit_dyaw_n}) | ${Math.round(100 * up.length / h.rise.length)} % | ${Math.round(100 * struck[ks][0] / Math.max(1, struck[ks][1]))} % | ${(100 * C.throws.launch / C.throws.hits).toFixed(1)} % | ${up.length ? f2(pc(up, 0.9)) : "-"} | ${lh} | ${Math.round(100 * (1 - h.caught))} % | 66 to 82 % |`);
    });
  }
}
md.push(``, `The launches per hit include every weapon type in the class (wedges and flippers throw too), and a throw roborcv saw only once is still one launch, so the share is rough. The throw heights come from few fights at 3 lb. **Robots with a drum or beater at speed are the ones thrown:** a hit that spins one turns, through its weapon's gyro, into a roll that can lift it, so Pinevictus is thrown far more often than the others (real Pinevictus: about 12 % of the hits on it). With the bare tooth point as the lever, struck 3 lb robots spun at about twice the measured rate and Pinevictus was thrown on 55 to 70 % of hits. Horizontal spinners mostly knock each other sideways, so the 12 lb robots cannot be thrown as often as real 12 lb hits launch a robot and take the 3 lb grip.`, ``);
fs.writeFileSync(path.join(__dirname, "..", "docs", "CALIBRATION.md"), md.join("\n") + "\n");
console.log(md.join("\n"));
