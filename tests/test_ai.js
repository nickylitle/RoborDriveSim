/* node tests/test_ai.js : two robots in one arena (src/match.js) and the rule-based AI driver (src/ai.js).
 * Momentum through a robot-on-robot hit, the AI finding and hitting a still robot, a 60 s AI-vs-AI match without
 * getting stuck on a wall, no NaNs, and its own robot's quirks (weapon-up turning, a reversed beater upside down,
 * getting off its end, holding still to spin up). No packages needed. About 20 s on one core. */
"use strict";
const P = require("../src/physics.js"), RB = require("../src/robots.js"), M = require("../src/match.js"), AI = require("../src/ai.js");
let fails = 0, n = 0;
function check(ok, what, got) { n++; if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); }
const build = k => RB.build(RB.PRESETS[k]);
const cage = (...ks) => RB.ARENAS[RB.arenaFor(Math.max(...ks.map(k => RB.PRESETS[k].mass_g)))];
const finite = s => [...s.p, ...s.v, ...s.w, ...s.q, s.ww].every(Number.isFinite);

{ // 1. a tooth on the other robot keeps linear and angular momentum (both robots, the blade, the wheels), with the
  // floor's push-back off (the floor is outside the two robots). Exactly with the bare tooth point as the lever
  // (hit_lever 1); with the fitted lever the linear momentum (the moment the struck robot does not take goes into the crush)
  for (const [ka, kb, lev] of [["flapjack", "pinevictus", 1], ["pinevictus", "zenith", 1], ["buzzzzkill", "maximizer", 1], ["maximizer", "buzzzzkill", 1],
                               ["flapjack", "zenith", null], ["pinevictus", "zenith", null]]) {
    const A = build(ka), B = build(kb);
    if (lev !== null) A.weapon.hit_lever = lev;
    const m = new M.Match(A, B, { arena: 0, ceiling: 0 });
    m.reset({ x: 0, y: 0, psi: 0.2 }, { x: 3, y: 3, psi: 0 });
    for (let i = 0; i < 20000; i++) m.step({ L: 0, R: 0, W: 1 }, { L: 0, R: 0, W: 0 });   // weapon up, B far away
    const s = m.a, cw = P.qrot(s.q, s.c.wc).map((v, k) => v + s.p[k]), out = [cw[0] - s.p[0], cw[1] - s.p[1]], L = Math.hypot(...out);
    // bring B in along the weapon's side, 1 mm at a time, until a tooth lands
    let hit = null, M0 = null, M1 = null;
    for (let d = 0.45; d > 0.05 && !hit; d -= 0.001) {
      m.b.reset({ x: cw[0] + out[0] / L * d, y: cw[1] + out[1] / L * d, psi: 0.4 });
      m.b.p = [m.b.p[0], m.b.p[1], m.b.p[2]]; m.b.v = [0.3, -0.2, 0]; m.b.w = [0, 0, 1.5];        // moving, to test the general case
      m.a.lastBite = m.a.wangle - 1.5 * 2 * Math.PI / s.c.weapon.teeth * Math.sign(m.a.ww);  // mid-contact: the last tooth a period and a half ago
      M0 = M.momentum([m.a, m.b]); hit = M.toothHit(m.a, m.b, false); M1 = M.momentum([m.a, m.b]);
    }
    const dP = Math.hypot(...M0.P.map((v, k) => v - M1.P[k])), dL = lev !== null ? Math.hypot(...M0.L.map((v, k) => v - M1.L[k])) : 0;
    const what = lev !== null ? "linear and angular momentum" : `linear momentum (hit_lever ${A.weapon.hit_lever})`;
    check(!!hit && dP < 1e-9 * Math.max(1, hit.J) && dL < 1e-9 * Math.max(1, hit.J),
      `momentum: ${A.name}'s tooth on ${B.name} keeps ${what}`, hit ? `J ${hit.J.toFixed(2)} N s, dP ${dP.toExponential(1)}, dL ${dL.toExponential(1)}` : "no hit");
  }
}
{ // 2. the AI finds and hits a still robot within 10 s in the 3 lb cage (weapon off on the still one). Pinevictus's
  // beater reaches Flapjack's blade, 3 mm off the floor, only because the blade can run into its open slot (robots.js
  // pockets): with the slot filled in, it never could
  for (const [ka, kb, level] of [["flapjack", "pinevictus", "typical"], ["pinevictus", "flapjack", "typical"], ["zenith", "pinevictus", "peak"]]) {
    const AR = cage(ka, kb), m = new M.Match(build(ka), build(kb), { arena: AR.size, ceiling: AR.ceiling });
    const d = new AI.Driver(m.a, RB.PRESETS[ka], { level }); let ok = true;
    while (m.t < 10 && !m.nHits[0]) { m.step(d.cmd(m.b), { L: 0, R: 0, W: 0 }); if (m.a.t % 0.1 < 1e-4) ok = ok && finite(m.a) && finite(m.b); }
    check(m.nHits[0] > 0 && ok, `AI (${level}): ${RB.PRESETS[ka].name} reaches and hits a still ${RB.PRESETS[kb].name} within 10 s in the ${AR.size.toFixed(2)} m cage`, m.nHits[0] ? `first tooth at ${m.t.toFixed(2)} s, ${m.a.hits[0].dv.toFixed(2)} m/s` : "no hit");
  }
}
{ // 2b. upside down it keeps fighting: a flipped Flapjack (its wheels stand proud of its lid) still drives to a still
  // robot. Its sides swap and its throttle reverses; swapping the sides alone would drive it away
  const AR = cage("flapjack", "pinevictus"), m = new M.Match(build("flapjack"), build("pinevictus"), { arena: AR.size, ceiling: AR.ceiling });
  m.a.q = [0, 1, 0, 0]; m.a.p = [m.a.p[0], m.a.p[1], 0.05];                       // rolled over onto its lid
  const d = new AI.Driver(m.a, RB.PRESETS.flapjack, { level: "typical" });
  const gap = () => Math.hypot(m.a.p[0] - m.b.p[0], m.a.p[1] - m.b.p[1]), g0 = gap(); let best = g0;
  while (m.t < 10 && best > 0.35) { m.step(d.cmd(m.b), { L: 0, R: 0, W: 0 }); if (m.a.state.upsideDown) best = Math.min(best, gap()); }   // only while inverted (a hit can flip it back)
  check(best < 0.35, "AI: upside down, it still drives to a still robot (Flapjack on its lid)", `within ${best.toFixed(2)} m (from ${g0.toFixed(2)} m) at ${m.t.toFixed(2)} s while inverted`);
}
{ // 3. a 60 s AI-vs-AI match: neither is stuck on a wall (upright, within 5 cm of it and under 0.1 m/s) for over 3 s
  // at a stretch, and nothing goes NaN. A robot thrown onto its back that cannot drive upside down is not the AI's fault.
  const ka = "pinevictus", kb = "flapjack", AR = cage(ka, kb), H = AR.size / 2;
  const m = new M.Match(build(ka), build(kb), { arena: AR.size, ceiling: AR.ceiling });
  const da = new AI.Driver(m.a, RB.PRESETS[ka], { level: "best" }), db = new AI.Driver(m.b, RB.PRESETS[kb], { level: "typical" });
  const stuck = [0, 0], worst = [0, 0]; let ok = true, k = 0;
  while (m.t < 60) {
    m.step(da.cmd(m.b), db.cmd(m.a));
    if (++k % 100) continue;                                                     // every 10 ms
    [m.a, m.b].forEach((s, i) => {
      ok = ok && finite(s);
      const st = s.state, wall = H - Math.max(Math.abs(st.xcog), Math.abs(st.ycog)) - s.c.reach;
      stuck[i] = !st.upsideDown && wall < 0.05 && st.speed < 0.1 ? stuck[i] + 0.01 : 0; worst[i] = Math.max(worst[i], stuck[i]);
    });
  }
  check(worst[0] < 3 && worst[1] < 3, "AI: 60 s AI-vs-AI match (Pinevictus best, Flapjack typical): never stuck on a wall over 3 s", `longest ${worst.map(v => v.toFixed(2) + " s").join(", ")}; hits ${m.nHits.join(" / ")}`);
  check(ok, "AI: no NaNs in the 60 s match");
}
{ // 4. the knobs come from the data: Pinevictus from its own fights, Flapjack from its class's pooled undercutters
  const pv = AI.styleFor(RB.PRESETS.pinevictus, build("pinevictus")), fj = AI.styleFor(RB.PRESETS.flapjack, build("flapjack"));
  check(/Pinevictus/.test(pv.from) && /pooled/.test(fj.from) && pv.cruise > 0.5 && pv.aimTol > 0, "AI: knobs read from roborcv's per-robot driving", `Pinevictus cruise ${pv.cruise} m/s, aim ±${(pv.aimTol * 57.3).toFixed(0)}°; Flapjack from ${fj.from}`);
}
{ // 5. driving its own robot's quirks
  const AR = cage("pinevictus", "zenith"), opts = { arena: AR.size, ceiling: AR.ceiling };
  const upZ = s => 1 - 2 * (s.q[1] * s.q[1] + s.q[2] * s.q[2]);
  // 5a. a beater up to speed turns in full-stick bursts: its weapon-up turn rate comes from a test spin
  { const m = new M.Match(build("pinevictus"), build("zenith"), opts), d = new AI.Driver(m.a, RB.PRESETS.pinevictus, { level: "peak" });
    m.reset({ x: 0, y: -0.6, psi: Math.PI / 2 }, { x: 0, y: 0.6, psi: -Math.PI / 2 });
    while (m.t < 2) m.step(d.cmd(m.b), { L: 0, R: 0, W: 0 });               // spin up, facing it
    m.b.reset({ x: m.a.p[0] - 0.9 * Math.sin(m.a.state.psi), y: m.a.p[1] + 0.9 * Math.cos(m.a.state.psi), psi: 0 });  // now 90 deg to its left
    d.go("approach");      // a peak driver may have reached it and be striking: start the turn from closing in
    let u = null; for (let i = 0; i < 300; i++) { m.step(u = d.cmd(m.b), { L: 0, R: 0, W: 0 }); }
    check(d.gyro && d.rUp > 2 && d.rUp < 8 && u.L === -1 && u.R === 1, "AI: a beater at speed turns toward a robot 90 deg off in a full-stick burst",
      `weapon-up turn ${d.rUp.toFixed(2)} rad/s (off ${d.rFull.toFixed(1)}); sticks ${u.L}, ${u.R}`); }
  // 5b. upside down, a reversible beater runs backwards (its teeth then still strike up and away)
  { const m = new M.Match(build("pinevictus"), build("zenith"), opts), d = new AI.Driver(m.a, RB.PRESETS.pinevictus, { level: "peak" });
    m.reset({ x: 0, y: -0.6, psi: Math.PI / 2 }, { x: 0, y: 0.6, psi: -Math.PI / 2 });
    while (m.t < 0.5) m.step(d.cmd(m.b), { L: 0, R: 0, W: 0 });
    const up = d.cmd(m.b).W; m.a.q = [0, 1, 0, 0]; m.a.p[2] = 0.06; m.a.v = [0, 0, 0]; m.a.w = [0, 0, 0];
    let w = null; for (let i = 0; i < 2000; i++) m.step(w = d.cmd(m.b), { L: 0, R: 0, W: 0 });
    check(m.a.c.wrev && up === 1 && m.a.state.upsideDown && w.W === -1 && m.a.ww < 0, "AI: upside down, Pinevictus runs its beater backwards",
      `upright W ${up}, upside down W ${w.W}, beater ${(m.a.ww * 30 / Math.PI).toFixed(0)} rpm`); }
  // 5c. on its end with the blade spinning (the gyro holds it there): it lets the weapon go and spins on the spot
  { const m = new M.Match(build("zenith"), build("pinevictus"), opts), d = new AI.Driver(m.a, RB.PRESETS.zenith, { level: "best" });
    m.reset({ x: 0, y: -0.6, psi: Math.PI / 2 }, { x: 0, y: 0.6, psi: -Math.PI / 2 });
    while (m.t < 1.5) m.step(d.cmd(m.b), { L: 0, R: 0, W: 0 });
    const s = m.a, a = -Math.PI / 4; s.q = [Math.cos(a), 0, Math.sin(a), 0]; s.p[2] = 0.2; s.v = [0, 0, 0]; s.w = [0, 0, 0];   // dropped on its tail
    let flat = null, wOff = false;
    while (m.t < 8 && flat === null) { const u = d.cmd(m.b); m.step(u, { L: 0, R: 0, W: 0 }); if (Math.abs(upZ(s)) < 0.5 && u.W === 0) wOff = true;
      if (m.t > 2 && Math.abs(upZ(s)) > 0.95 && Math.abs(s.v[2]) < 0.05) flat = m.t - 1.5; }
    // which way up it lands is chance (it fights either way up)
    check(flat !== null && flat < 6 && wOff, "AI: Zenith dropped on its tail with its blade spinning gets flat within 6 s (most of it braking the blade)",
      flat !== null ? `${flat.toFixed(2)} s, ${upZ(s) > 0 ? "upright" : "upside down"}, weapon let go while tipped` : `still tipped, upZ ${upZ(s).toFixed(2)}`); }
  // 5d. a robot whose weapon reaction twists it round if it drives while spinning up holds the sticks centred. Flapjack
  // on urethane twists (on its cleats it does not, 14 deg: no robot on main needs this now, so the test pins urethane)
  { const FU = Object.assign({}, RB.PRESETS.flapjack, { tire: "urethane", tire_adv: undefined });
    const m = new M.Match(RB.build(FU), build("pinevictus"), opts), d = new AI.Driver(m.a, FU, { level: "typical" });
    const others = ["pinevictus", "zenith"].map(k => new AI.Driver(new M.Match(build(k), build("flapjack"), opts).a, RB.PRESETS[k]).twist);
    m.reset({ x: 0, y: -0.6, psi: Math.PI / 2 }, { x: 0, y: 0.6, psi: -Math.PI / 2 });
    let yaw = 0; while (m.t < 4 && Math.abs(m.a.ww) < 0.9 * d.wTop) { m.step(d.cmd(m.b), { L: 0, R: 0, W: 0 }); yaw += Math.abs(m.a.w[2]) * 1e-4; }
    check(d.twist && !others.some(Boolean) && yaw < 0.5, "AI: Flapjack on urethane (twists on spin-up) holds still while its blade spins up; Pinevictus and Zenith don't need to",
      `turned ${(yaw * 57.3).toFixed(0)} deg in its first spin-up`); }
  // 5e. up on its edge, it lets the weapon go and centres its sticks (the best way down in the sim test: Flapjack
  // upright 11 of 12, Buzzzz-Kill 11 of 11)
  { const got = [];
    for (const k of ["buzzzzkill", "flapjack"]) {
      const m = new M.Match(build(k), build("pinevictus"), opts), d = new AI.Driver(m.a, RB.PRESETS[k], { level: "best" });
      m.reset({ x: 0, y: -0.6, psi: Math.PI / 2 }, { x: 0.9, y: 0.9, psi: 0 });
      while (m.t < 1.5) m.step({ L: 0, R: 0, W: 1 }, { L: 0, R: 0, W: 0 });
      const s = m.a, a = 70 * Math.PI / 360; s.q = [Math.cos(a), Math.sin(a), 0, 0]; s.p = [s.p[0], s.p[1], 0.16]; s.v = [0, 0, 0]; s.w = [0, 0, 0];
      let u = null; while (m.t < 1.9) m.step(u = d.cmd(m.b), { L: 0, R: 0, W: 0 });
      got.push(u); }
    check(got.every(u => u.W === 0 && u.L === 0 && u.R === 0),
      "AI: up on its edge, Buzzzz-Kill and Flapjack let the weapon go and centre their sticks",
      got.map(u => `L ${u.L} R ${u.R} W ${u.W}`).join("; ")); }
}
{ // a robot can drive like another real robot (ai_style): Flapjack, with no fights of its own, driving like Zenith
  const S = Object.assign({}, RB.PRESETS.flapjack, { ai_style: "zenith" }), k = AI.styleFor(S, RB.build(S), null, "best");
  const own = AI.styleFor(RB.PRESETS.flapjack, build("flapjack"), null, "best");
  check(/^Zenith/.test(k.from) && !/^Zenith/.test(own.from), "AI: Flapjack can drive like Zenith (ai_style); on its own it drives like its class", `${k.from} | ${own.from}`);
}
{ // chaos self-righting: Pinevictus tumbled upside down (4 ways) runs its weapon and jabs its drive until it lands upright,
  // then fights on; and an insane AI fights a 20 s match without NaNs
  const AR = cage("pinevictus", "flapjack"), times = [];
  for (let k = 0; k < 4; k++) {
    const m = new M.Match(build("pinevictus"), build("flapjack"), { arena: AR.size, ceiling: AR.ceiling });
    m.reset({ x: -0.6, y: 0.3 * k - 0.5, psi: k }, { x: 0.9, y: 0.9, psi: 0 });
    const s = m.a, a = Math.PI * (0.97 + 0.02 * k); s.q = [Math.cos(a / 2), Math.sin(a / 2) * Math.cos(k * 0.7), Math.sin(a / 2) * Math.sin(k * 0.7) * 0.2, 0];
    const qn = Math.hypot(...s.q); s.q = s.q.map(v => v / qn); s.p[2] = 0.12;
    const d = new AI.Driver(m.a, RB.PRESETS.pinevictus, { level: "best" }); let tUp = null, flat = 0;
    for (let i = 0; i < 100000 && tUp === null; i++) {
      m.step(d.cmd(m.b), { L: 0, R: 0, W: 0 });
      const up = 1 - 2 * (s.q[1] ** 2 + s.q[2] ** 2); flat = up > 0.95 && m.t > 0.5 ? flat + 1e-4 : 0; if (flat > 0.5) tUp = m.t;
    }
    times.push(tUp === null ? Infinity : tUp);
  }
  check(times.every(x => x < 10), "Pinevictus chaos self-rights from upside down within 10 s (4 of 4)", times.map(x => x.toFixed(1)).join(", "));
  const m = new M.Match(build("pinevictus"), build("flapjack"), { arena: AR.size, ceiling: AR.ceiling, seed: 1 });
  const a = new AI.Driver(m.a, RB.PRESETS.pinevictus, { level: "insane" }), b = new AI.Driver(m.b, RB.PRESETS.flapjack, { level: "best" });
  while (m.t < 20) m.step(a.cmd(m.b), b.cmd(m.a));
  check(finite(m.a) && finite(m.b) && m.a.hits.length > 0, "an insane Pinevictus fights 20 s against a best Flapjack and lands hits", m.a.hits.length + " teeth");
}
{ // a hammer saw drives as a control bot: Sting Operation pins and powers its saw only for the kill (real: 29 % of a
  // fight), and chops only while sawing (its arm is kept back otherwise)
  const AR = cage("stingoperation", "pinevictus");
  const m = new M.Match(build("stingoperation"), build("pinevictus"), { arena: AR.size, ceiling: AR.ceiling, seed: 1 });
  const a = new AI.Driver(m.a, RB.PRESETS.stingoperation, { level: "best" }), b = new AI.Driver(m.b, RB.PRESETS.pinevictus, { level: "best" });
  let ns = 0, on = 0, pins = 0, prev = "", badChop = 0;
  for (let i = 0; m.t < 30; i++) {
    const u = a.cmd(m.b); m.step(u, b.cmd(m.a));
    if (i % 1000) continue;
    ns++; if (u.W) on++; if (a.state === "pin" && prev !== "pin") pins++; prev = a.state;
    if (u.A === 1 && !a.sawing && !a.righting) badChop++;
  }
  check(a.hammer && pins >= 3 && on / ns > 0.1 && on / ns < 0.45 && badChop === 0 && finite(m.a),
    "AI: Sting Operation (hammer saw) pins, powers its saw only for the kill, and chops only while sawing",
    `${pins} pins in 30 s, saw powered ${(100 * on / ns).toFixed(0)} % (real 29 %), chops without the saw ${badChop}`);
}
console.log(`\n${n - fails} of ${n} passed`);
process.exit(fails ? 1 : 0);
