/* node tests/test_ai.js : two robots in one arena (src/match.js) and the rule-based AI driver (src/ai.js).
 * Momentum through a robot-on-robot hit, the AI finding and hitting a still robot, a 60 s AI-vs-AI match without
 * getting stuck on a wall, and no NaNs. No packages needed. About a minute on one core. */
"use strict";
const P = require("../src/physics.js"), RB = require("../src/robots.js"), M = require("../src/match.js"), AI = require("../src/ai.js");
let fails = 0, n = 0;
function check(ok, what, got) { n++; if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); }
const build = k => RB.build(RB.PRESETS[k]);
const cage = (...ks) => RB.ARENAS[RB.arenaFor(Math.max(...ks.map(k => RB.PRESETS[k].mass_g)))];
const finite = s => [...s.p, ...s.v, ...s.w, ...s.q, s.ww].every(Number.isFinite);

{ // 1. a tooth on the other robot keeps linear and angular momentum (both robots, the blade, the wheels), with the
  // floor's push-back off (the floor is outside the two robots)
  for (const [ka, kb] of [["flapjack", "pinevictus"], ["pinevictus", "zenith"], ["buzzzzkill", "maximizer"], ["maximizer", "buzzzzkill"]]) {
    const A = build(ka), B = build(kb), m = new M.Match(A, B, { arena: 0, ceiling: 0 });
    m.reset({ x: 0, y: 0, psi: 0.2 }, { x: 3, y: 3, psi: 0 });
    for (let i = 0; i < 20000; i++) m.step({ L: 0, R: 0, W: 1 }, { L: 0, R: 0, W: 0 });   // weapon up, B far away
    const s = m.a, cw = P.qrot(s.q, s.c.wc).map((v, k) => v + s.p[k]), out = [cw[0] - s.p[0], cw[1] - s.p[1]], L = Math.hypot(...out);
    // bring B in along the weapon's side, 1 mm at a time, until a tooth lands
    let hit = null, M0 = null, M1 = null;
    for (let d = 0.45; d > 0.05 && !hit; d -= 0.001) {
      m.b.reset({ x: cw[0] + out[0] / L * d, y: cw[1] + out[1] / L * d, psi: 0.4 });
      m.b.p = [m.b.p[0], m.b.p[1], m.b.p[2]]; m.b.v = [0.3, -0.2, 0]; m.b.w = [0, 0, 1.5];        // moving, to test the general case
      M0 = M.momentum([m.a, m.b]); hit = M.toothHit(m.a, m.b, false); M1 = M.momentum([m.a, m.b]);
    }
    const dP = Math.hypot(...M0.P.map((v, k) => v - M1.P[k])), dL = Math.hypot(...M0.L.map((v, k) => v - M1.L[k]));
    check(!!hit && dP < 1e-9 * Math.max(1, hit.J) && dL < 1e-9 * Math.max(1, hit.J),
      `momentum: ${A.name}'s tooth on ${B.name} keeps linear and angular momentum`, hit ? `J ${hit.J.toFixed(2)} N s, dP ${dP.toExponential(1)}, dL ${dL.toExponential(1)}` : "no hit");
  }
}
{ // 2. the AI finds and hits a still robot within 10 s in the 3 lb cage (weapon off on the still one)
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
console.log(`\n${n - fails} of ${n} passed`);
process.exit(fails ? 1 : 0);
