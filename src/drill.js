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

  // many hits, as in fights: the weapon at full speed drives into a robot-sized box (its class's mass; height assumed)
  // at a random stick (30 to 100 %), the box turned and offset at random, each run with its own dice for bite or
  // glance. Per run: the box's sideways velocity change over the first 50 ms of teeth (what the overhead camera
  // measures as a hit's dv) and how high it flies in the next 0.5 s (its lowest corner off the floor: tipping up onto
  // an edge is not a throw). Seeded, so a run repeats exactly (and a fit
  // that changes one number sees the same hits). Returns { dv: [m/s], rise: [m], caught: share of teeth caught }
  function hits(R, weight, n, seed) {
    const mass = { 3: 1.341, 12: 5.361, 30: 13.4 }[weight], a = { 3: 0.15, 12: 0.25, 30: 0.35 }[weight], c = { 3: 0.05, 12: 0.08, 30: 0.11 }[weight];
    const W = R.weapon, wa = Math.atan2(W.y || 0, W.x), back = Math.cos(wa) < 0 ? -1 : 1;
    const g = new P.Sim(R, { arena: 0, ceiling: 0 }); g.reset({ x: 0, y: 0, psi: 0 });
    for (let i = 0; i < 30000; i++) g.step({ L: 0, R: 0, W: 1 });
    const wTop = g.ww, out = { dv: [], rise: [], caught: 0 }; let nt = 0;
    for (let i = 0; i < n; i++) {
      let k = (seed + 7919 * (i + 1)) % 2147483647; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
      const thr = 0.3 + 0.7 * rnd(), psi = (rnd() - 0.5) * 1.2, off = (rnd() - 0.5) * 0.6 * a;
      const sim = new P.Sim(R, { arena: 0, ceiling: 0, seed: seed + i + 1, target: { x: 0.45, y: off, psi, m: mass, a, b: a, c, mu: 0.3 } });
      sim.reset({ x: 0.45 - a / 2 - 0.1 - Math.hypot(W.x, W.y || 0) - W.radius, y: 0, psi: -wa }); sim.ww = wTop;
      const aim = thr => { const st = sim.state, e = Math.atan2(sim.tg.p[1] - st.y, sim.tg.p[0] - st.x) - st.psi - wa;
        const s = Math.max(-0.5, Math.min(0.5, 2 * Math.atan2(Math.sin(e), Math.cos(e)) - 0.1 * st.r)); return { L: back * thr - s, R: back * thr + s, W: 1 }; };
      let v0 = sim.tg.v.slice();
      for (let j = 0; j < 20000 && !sim.hits.length; j++) { v0 = sim.tg.v.slice(); sim.step(aim(thr)); }
      if (!sim.hits.length) continue;
      const T = sim.tg, low = () => { let m = Infinity; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) m = Math.min(m, T.p[2] + P.qrot(T.q, [sx * a / 2, sy * a / 2, sz * c / 2])[2]); return m; };
      const t1 = sim.t; let top = 0;
      while (sim.t < t1 + 0.05) { sim.step(aim(thr)); top = Math.max(top, low()); }
      out.dv.push(Math.hypot(sim.tg.v[0] - v0[0], sim.tg.v[1] - v0[1]));
      while (sim.t < t1 + 0.55) { sim.step({ L: 0, R: 0, W: 0 }); top = Math.max(top, low()); }
      out.rise.push(top);
      for (const h of sim.hits) { nt++; if (h.caught) out.caught++; }
    }
    out.caught = nt ? out.caught / nt : 0;
    return out;
  }

  // many hits on real robots, as in fights: the weapon at full speed drives into one of the targets (built robots of its
  // class, taken in turn), standing still with its own weapon at speed, turned any way and a little off centre. Same
  // dice for the same seed. Returns { dv: [m/s], rise: [m] (the struck robot's COG, highest over 0.55 s), flip: [bool]
  // (turned past 90 deg), self: [m] (the attacker's own COG rise), dyaw: [rad/s] (the struck robot's spin change),
  // target: [index] (which target it was), caught: share of teeth caught }
  function hitsOn(R, targets, n, seed) {
    const Mt = root.RDS && root.RDS.match ? root.RDS.match : require("./match.js");
    const top = X => { const g = new P.Sim(X, { arena: 0, ceiling: 0 }); g.reset({ x: 0, y: 0, psi: 0 }); for (let i = 0; i < 30000; i++) g.step({ L: 0, R: 0, W: 1 }); return g.ww; };
    const W = R.weapon, wa = Math.atan2(W.y || 0, W.x), back = Math.cos(wa) < 0 ? -1 : 1, wTop = top(R), tTop = targets.map(top);
    const out = { dv: [], rise: [], flip: [], self: [], dyaw: [], target: [], caught: 0 }; let nt = 0;
    for (let i = 0; i < n; i++) {
      let k = (seed + 7919 * (i + 1)) % 2147483647; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
      const ti = i % targets.length, T = targets[ti], thr = 0.3 + 0.7 * rnd(), psi = 2 * Math.PI * rnd(), off = (rnd() - 0.5) * 0.06;
      const m = new Mt.Match(R, T, { arena: 0, ceiling: 0, seed: seed + i + 1 }), A = m.a, Bt = m.b;
      const gap = Bt.c.reach + 0.05 + Math.hypot(W.x, W.y || 0) + W.radius;
      m.reset({ x: -gap, y: 0, psi: -wa }, { x: 0, y: off, psi }); A.ww = wTop; Bt.ww = tTop[ti];
      const z0 = Bt.p[2], za = A.p[2];
      const aim = thr => { const e = Math.atan2(Bt.p[1] - A.p[1], Bt.p[0] - A.p[0]) - A.state.psi - wa;
        const s = Math.max(-0.5, Math.min(0.5, 2 * Math.atan2(Math.sin(e), Math.cos(e)) - 0.1 * A.state.r));
        // a hammer saw swings its saw down once the target is under its arm's reach, and holds it up until then
        const arm = A.c.arm ? { A: Math.hypot(Bt.p[0] - A.p[0], Bt.p[1] - A.p[1]) < A.c.arm.len + W.radius + 0.12 ? 1 : -1 } : {};
        return Object.assign({ L: back * thr - s, R: back * thr + s, W: 1 }, arm); };
      const still = { L: 0, R: 0, W: 1 };
      let v0 = Bt.v.slice(), wz0 = 0, wz = null;
      for (let j = 0; j < 20000 && !m.nHits[0]; j++) { v0 = Bt.v.slice(); wz0 = P.qrot(Bt.q, Bt.w)[2]; m.step(aim(thr), still); }
      if (!m.nHits[0]) continue;
      const t1 = m.t; let rise = 0, self = 0, flip = false;
      const look = () => { rise = Math.max(rise, Bt.p[2] - z0); self = Math.max(self, A.p[2] - za); if (P.qrot(Bt.q, [0, 0, 1])[2] < 0) flip = true; };
      // its spin 3 ms on, as roborcv reads it at the robots' parting (before a spinning weapon's gyro turns it into a roll)
      while (m.t < t1 + 0.05) { m.step(aim(thr), still); look(); if (wz === null && m.t > t1 + 0.003) wz = P.qrot(Bt.q, Bt.w)[2]; }
      out.dyaw.push(Math.abs(wz - wz0));
      out.dv.push(Math.hypot(Bt.v[0] - v0[0], Bt.v[1] - v0[1]));
      while (m.t < t1 + 0.55) { m.step({ L: 0, R: 0, W: 0 }, still); look(); }
      out.rise.push(rise); out.flip.push(flip); out.self.push(self); out.target.push(ti);
      for (const h of A.hits) { nt++; if (h.caught) out.caught++; }
    }
    out.caught = nt ? out.caught / nt : 0;
    return out;
  }

  const api = { drill, hits, hitsOn };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.drill = api; }
})(typeof window !== "undefined" ? window : globalThis);
