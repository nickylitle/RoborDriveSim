/* RoborDriveSim drill: a robot driven flat out (launch, sprint, brake, reverse, spin both ways) on an open floor,
 * sampled every 0.1 s and measured with metrics.js exactly as roborcv measures fights. Its p99 numbers are the
 * robot's full-stick limits as the overhead camera would read them, to set against a real robot's best moments in
 * fights (its robot-fight p99s). Runs are as long as the cage allows (the floor less 0.4 m).
 * Browser: window.RDS.drill; node: module.exports.
 */
(function (root) {
  "use strict";
  const P = root.RDS && root.RDS.physics ? root.RDS.physics : require("./physics.js");
  const M = root.RDS && root.RDS.metrics ? root.RDS.metrics : require("./metrics.js");

  // R: a built robot (robots.build); o: {weight 3/12/30, floor (m), weapon 0..1 held through the drill}
  function drill(R, o) {
    const sim = new P.Sim(R, { arena: 0, ceiling: 0 });
    sim.reset({ x: 0, y: 0, psi: 0 });
    const W = o.weapon || 0, run = Math.max(1.0, (o.floor || 2.4384) - 0.4);
    for (let i = 0; i < 3000; i++) sim.step({ L: 0, R: 0, W });          // settle (and spin the weapon up a little)
    if (W > 0) for (let i = 0; i < 30000; i++) sim.step({ L: 0, R: 0, W }); // weapon to speed first (3 s)
    const t0 = sim.t, path = { x: [], y: [], h: [] };
    let next = t0;
    const sample = () => { if (sim.t >= next - 1e-9) { const s = sim.state; path.x.push(s.xcog); path.y.push(s.ycog); path.h.push(s.psi); next += 0.1; } };
    const along = () => { const s = sim.state, c = Math.cos(s.psi), n = Math.sin(s.psi); return s.xcog * c + s.ycog * n; };
    const hold = (u, T) => { const t1 = sim.t + T; while (sim.t < t1) { sim.step(u); sample(); } };
    // a straight run: full stick until the cage runs out (distance along the start heading), then the next one
    const dash = (dir, maxT) => {
      const x0 = along(), t1 = sim.t + maxT;
      while (sim.t < t1 && Math.abs(along() - x0) < run) { sim.step({ L: dir, R: dir, W }); sample(); }
    };
    for (let k = 0; k < 3; k++) { dash(1, 2.5); dash(-1, 2.5); }      // launch, sprint, full reverse (brake + back)
    for (let k = 0; k < 3; k++) { hold({ L: 0, R: 0, W }, 0.8); dash(1, 2.5); hold({ L: 0, R: 0, W }, 0.8); dash(-1, 2.5); }   // launches from rest
    hold({ L: 0, R: 0, W }, 0.6);
    hold({ L: -1, R: 1, W }, 1.5); hold({ L: 1, R: -1, W }, 1.5);        // spin on the spot, both ways
    hold({ L: 0, R: 0, W }, 0.5);
    for (let k = 0; k < 2; k++) { dash(1, 2.5); hold({ L: 0, R: 0, W }, 0.8); }   // launch, then let go (drag brake)
    const n = path.x.length, far = new Array(n).fill(1e3);
    const r = M.measure({ weight: o.weight || 3, dt: 0.1, hits: [], merged: [], own: path, opp: { x: far, y: far } });
    r.T = +(sim.t - t0).toFixed(1);
    return r;
  }

  // one full bite: the robot spins its weapon up pointed at a robot-sized box (its class's mass, roborcv's assumed
  // 98.5 % of the limit), creeps in at 35 % stick steering at it (a horizontal blade's spin-up reaction turns the
  // robot), and the teeth that land in the first 50 ms are summed. Returns the box's velocity change and impulse.
  // The weapon leads, whichever end it is on (a thagomizer backs in, tail first).
  function bite(R, weight) {
    const mass = { 3: 1.341, 12: 5.361, 30: 13.4 }[weight], a = { 3: 0.15, 12: 0.25, 30: 0.35 }[weight];
    const W = R.weapon, wa = Math.atan2(W.y || 0, W.x), back = Math.cos(wa) < 0 ? -1 : 1;
    const sim = new P.Sim(R, { arena: 0, ceiling: 0, target: { x: 0.45, y: 0, psi: 0, m: mass, a, b: a, c: 0.06, mu: 0.3 } });
    sim.reset({ x: 0.45 - a / 2 - 0.12 - Math.hypot(W.x, W.y || 0) - W.radius, y: 0, psi: -wa });   // the blade 12 cm off the box
    const aim = thr => { const st = sim.state, e = Math.atan2(sim.tg.p[1] - st.y, sim.tg.p[0] - st.x) - st.psi - wa;
      const s = Math.max(-0.5, Math.min(0.5, 2 * Math.atan2(Math.sin(e), Math.cos(e)) - 0.1 * st.r)); return { L: back * thr - s, R: back * thr + s, W: 1 }; };
    for (let i = 0; i < 30000; i++) sim.step(aim(0));
    for (let i = 0; i < 20000 && !sim.hits.length; i++) sim.step(aim(0.35));
    if (!sim.hits.length) return null;
    const t1 = sim.hits[0].t;
    while (sim.t < t1 + 0.05) sim.step({ L: 0, R: 0, W: 0 });
    const H = sim.hits.filter(x => x.t - t1 < 0.05), J = H.reduce((s, x) => s + x.J, 0);
    return { J, dv: J / mass, E: H.reduce((s, x) => s + x.dE, 0), teeth: H.length };
  }

  const api = { drill, bite };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.drill = api; }
})(typeof window !== "undefined" ? window : globalThis);
