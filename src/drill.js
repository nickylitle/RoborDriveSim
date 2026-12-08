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

  const api = { drill };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.drill = api; }
})(typeof window !== "undefined" ? window : globalThis);
