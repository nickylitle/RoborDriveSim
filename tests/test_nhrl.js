/* node tests/test_nhrl.js : the NHRL data in the sim. The metric port against roborcv's own numbers, the cages, the
 * ghost replays, and the real robots against the fights they were fitted to. No packages needed. */
"use strict";
const D = require("../src/nhrl_data.js"), M = require("../src/metrics.js"), Gh = require("../src/ghost.js");
const B = require("../src/robots.js"), Dr = require("../src/drill.js"), NR = require("../src/nhrl_robots.js");
// stock robots plus the archetypes the physics was tested on (tests/fixtures.js)
const PR = Object.assign({}, B.PRESETS, require("./fixtures.js"));
let fails = 0, n = 0;
function check(ok, what, got) { n++; if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); }

{ // 1. the metrics port reads a real path as roborcv does (speed and acceleration within 5 %, median over fights)
  const rel = { vtop: [], acc: [], dec: [] };
  for (const G of D.ghosts) for (const s of [0, 1]) {
    const r = M.measure({ weight: G.weight, dt: G.dt, t_end: G.t_end, hits: G.hits, merged: G.merged, floor_m: G.floor_m[0], own: M.unpack(G, s), opp: M.unpack(G, 1 - s) });
    const m = G.robots[s].measured;
    for (const k in rel) if (r[k] !== undefined && m[k]) rel[k].push(Math.abs(r[k] / m[k] - 1));
  }
  for (const k in rel) { const md = M.median(rel[k]); check(md < 0.05, `metrics port: ${k} matches roborcv's (median error over ${rel[k].length} robot-fights)`, (100 * md).toFixed(1) + " %"); }
}
{ // 2. a made-up path with known numbers: 1 m/s for 10 s, then a 2 m/s^2 launch from rest
  const x = [], y = [], h = [];
  for (let i = 0; i < 100; i++) { x.push(-5 + 0.1 * i); y.push(0); h.push(0); }      // 0.1 m every 0.1 s
  const far = new Array(100).fill(50);
  const r = M.measure({ weight: 3, dt: 0.1, own: { x, y, h }, opp: { x: far, y: far } });
  check(Math.abs(r.vtop - 1) < 1e-9, "metrics: a steady 1 m/s reads 1 m/s", r.vtop);
  const t = [], X = []; for (let i = 0; i < 80; i++) { const s = Math.max(0, (i - 10) * 0.1); t.push(i); X.push(i < 10 ? 0 : 0.5 * 2 * s * s); }
  const r2 = M.measure({ weight: 3, dt: 0.1, own: { x: X, y: new Array(80).fill(0), h: new Array(80).fill(0) }, opp: { x: new Array(80).fill(50), y: new Array(80).fill(50) } });
  check(Math.abs(r2.acc99 - 2) < 0.05, "metrics: a 2 m/s^2 launch reads 2 m/s^2", r2.acc99.toFixed(3));
}
{ // 3. the cages: from roborcv's calibrations, by weight class
  check(B.ARENAS.nhrl3.size === D.classes["3"].floor_m[0][0], "cage: 3 lb is the calibrated 8 ft floor", B.ARENAS.nhrl3.size);
  check(B.ARENAS.nhrl12.size === D.classes["12"].floor_m[0][0] && D.classes["30"].floor_m.every(f => f[0] === B.ARENAS.nhrl12.size), "cage: 12 and 30 lb are the calibrated 16 ft floor", B.ARENAS.nhrl12.size);
  check(B.arenaFor(1361) === "nhrl3" && B.arenaFor(5443) === "nhrl12" && B.arenaFor(13600) === "nhrl12", "cage: picked by the robot's weight");
}
{ // 4. ghosts: a replay puts each robot where the data has it, and holds it where the tracker lost it
  const G = D.ghosts[2], P = new Gh.Replay(G);
  const i = G.robots[0].x.findIndex((v, k) => v !== null && G.robots[0].y[k] !== null && k > 50);
  const p = P.at(i * G.dt)[0];
  check(Math.abs(p.x - G.robots[0].x[i] / 100) < 1e-9 && Math.abs(p.y - G.robots[0].y[i] / 100) < 1e-9 && p.known, "ghost: the replay is the tracked path", `${p.x.toFixed(2)}, ${p.y.toFixed(2)}`);
  const gap = G.robots[1].x.findIndex((v, k) => v === null && k > 5 && G.robots[1].x[k - 1] !== null);
  if (gap > 0) { const q = P.at(gap * G.dt)[1]; check(!q.known && Math.abs(q.x - G.robots[1].x[gap - 1] / 100) < 1e-9, "ghost: a lost robot is held where last seen, faded"); }
  check(Gh.menu(D).length === D.ghosts.length && D.ghosts.length >= 10, "ghost: every exported fight is in the menu", D.ghosts.length);
  const s = P.start(0); check(isFinite(s.x) && Math.abs(s.x) < G.floor_m[0] / 2, "ghost: a start pose inside the cage", `${s.x.toFixed(2)}, ${s.y.toFixed(2)}`);
}
{ // 5. the path follower (the base of the AI opponent) keeps up with a path a robot can drive: a 1 m/s circle
  const P = require("../src/physics.js"), F = require("../src/follow.js");
  const N = 100, path = { x: [], y: [], h: [] };
  for (let i = 0; i < N; i++) { const a = i * 0.1 * 1.0 / 0.6; path.x.push(0.6 * Math.sin(a)); path.y.push(0.6 - 0.6 * Math.cos(a)); path.h.push(a); }
  const R = B.build(PR.undercutter), sim = new P.Sim(R, { arena: 0 }); sim.reset({ x: 0, y: 0, psi: 0 });
  const fol = new F.Follower(path, 0.1, B.summary(PR.undercutter).top_speed), err = [];
  for (let k = 0; k < N - 5; k++) {
    for (let s = 0; s < 1000; s++) { if (s % 100 === 0) { const c = fol.cmd(sim.state, k * 0.1 + s * 1e-4); sim.u = c; } sim.step({ L: sim.u.L, R: sim.u.R, W: 0 }); }
    if (k > 20) err.push(Math.hypot(sim.state.xcog - path.x[k + 1], sim.state.ycog - path.y[k + 1]));
  }
  check(M.median(err) < 0.15, "follower: keeps within 15 cm of a 1 m/s circle (median)", M.median(err).toFixed(3) + " m");
}
{ // 6. the real robots: selectable, and driven flat out they read like their own best fights
  for (const k of ["buzzzzkill", "maximizer", "pinevictus", "zenith", "whopper"]) {
    const S = B.PRESETS[k]; check(!!S && !!S.sources && !!S.fit, `real robot: ${k} is a stock robot with its sources and fit`);
    if (!S) continue;
    const Mr = D.robots[S.nhrl], wc = B.weightClass(S.mass_g), r = Dr.drill(B.build(S), { weight: wc, floor: Mr.floor_m });
    const lo = (a, p) => M.pct(a, p);
    // a launch outside the range passes only if the fit says why (a known limit, shown in docs/CALIBRATION.md)
    const inRange = r.launch >= lo(Mr.launch_all, 25) && r.launch <= Math.max(...Mr.launch_all) * 1.05;
    const why = (S.fit_limits || []).find(s => s.startsWith("drive:"));
    check(inRange || !!why, `real robot: ${S.name}'s launch lies in its fights' range (p25 to max)${inRange ? "" : ", or the fit reports why not"}`, `${r.launch.toFixed(2)} m in [${lo(Mr.launch_all, 25).toFixed(2)}, ${Math.max(...Mr.launch_all).toFixed(2)}]`);
    const v = Mr.v99_all.filter(x => x < 8);
    const inV = r.v99 >= lo(v, 25) && r.v99 <= Math.max(...v) * 1.05;
    check(inV || !!why, `real robot: ${S.name}'s top speed lies in its fights' range${inV ? "" : ", or the fit reports why not"}`, `${r.v99.toFixed(2)} m/s in [${lo(v, 25).toFixed(2)}, ${Math.max(...v).toFixed(2)}]`);
    // (a weapon built from its owner's CAD has no spin-up target: its gearing and blade are the real ones)
    if (S.fit.target.t90) check(Math.abs(S.fit.got.t90 / S.fit.target.t90 - 1) < 0.1, `real robot: ${S.name}'s weapon spin-up within 10 % of the measured median`, `${S.fit.got.t90} s vs ${S.fit.target.t90} s`);
    // a blade fitted to its own weapon-up turning (gyro) turns like it, weapon at speed
    if (S.fit.target.turn_up) check(Math.abs(S.fit.got.turn_up / S.fit.target.turn_up - 1) < 0.1, `real robot: ${S.name} turns with its weapon at speed within 10 % of its own fights' p90`, `${S.fit.got.turn_up} vs ${S.fit.target.turn_up} rad/s`);
  }
  // hits: each class's robots hitting its robots at random (the fit's drill and dice; at 3 lb Flapjack is a target too)
  // land at the class's measured dv p90, spin the struck robot at its measured p50, and throw it about as often as
  // real hits launch a robot
  // (12 lb left out for now, owner 2026-12-08: its hit values predate the weapon-on-weapon change in match.js and wait
  // for a refit; put [12, ["buzzzzkill", "maximizer"]] back with it)
  // the same robots the fit uses: every NHRL robot of the class but a hammer saw (its cuts take the class's hit values,
  // they do not set them)
  const fitMix = wc => Object.keys(B.PRESETS).filter(k => B.PRESETS[k].nhrl && B.weightClass(B.PRESETS[k].mass_g) === wc && !(B.PRESETS[k].weapon || {}).arm);
  for (const [wc, keys] of [[3, fitMix(3)]]) {
    const dv = [], rise = [], flip = [], dyaw = [], targets = keys.concat(wc === 3 ? ["flapjack"] : []).map(k => B.build(B.PRESETS[k]));
    keys.forEach((k, i) => { const r = Dr.hitsOn(B.build(B.PRESETS[k]), targets, 48, 1 + 1000 * i); dv.push(...r.dv); rise.push(...r.rise); flip.push(...r.flip); dyaw.push(...r.dyaw); });
    const C = D.classes[String(wc)], dv90 = M.pct(dv, 90), yaw50 = M.pct(dyaw, 50), real = B.PRESETS[keys[0]].fit.target.hit.thrown;   // the fit's target (fit_robots.js LIFT_PER_HIT)
    const thrown = rise.filter((z, j) => z > 0.1 || flip[j]).length / rise.length;
    check(Math.abs(dv90 / C.hit_dv[2] - 1) < 0.15, `hits: ${wc} lb robots' random hits reach the class's measured dv p90 (within 15 %)`, `${dv90.toFixed(2)} vs ${C.hit_dv[2]} m/s`);
    check(Math.abs(yaw50 / C.hit_dyaw[1] - 1) < 0.25, `hits: ${wc} lb struck robots spin at the class's measured p50 (within 25 %)`, `${yaw50.toFixed(1)} vs ${C.hit_dyaw[1]} rad/s`);
    const why = keys.some(k => (B.PRESETS[k].fit_limits || []).some(s => s.startsWith("hits:")));   // the fit says it cannot
    check(Math.abs(thrown / real - 1) < 0.3 || why, `hits: ${wc} lb robots throw each other about as often as real hits launch a robot (within 30 %)${why ? ", or the fit reports why not" : ""}`, `${(100 * thrown).toFixed(1)} % vs ${(100 * real).toFixed(1)} %`);
  }
}
console.log(`\n${n - fails} of ${n} passed`);
process.exit(fails ? 1 : 0);
