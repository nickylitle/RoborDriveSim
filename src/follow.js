/* RoborDriveSim path follower: drives a sim robot along a real robot's tracked path (a ghost), as a driver would
 * chase a moving mark: it wants the real robot's velocity plus a pull back onto its path, steers to that heading,
 * drives forwards or backwards (whichever needs less turning, as tank-steered robots do), and sets its throttle
 * from that speed. The sim robot does only what its motors, tires and weapon let it, so if its drive is too
 * weak it falls behind and its numbers read low; that is the check. Also the base for an AI opponent.
 * Browser: window.RDS.follow; node: module.exports.
 */
(function (root) {
  "use strict";
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  class Follower {
    // path: {x, y, h} in m / rad (null where unknown), dt; vmax: the robot's top speed (m/s)
    constructor(path, dt, vmax, o) {
      this.p = path; this.dt = dt; this.vmax = Math.max(vmax, 0.5); this.dir = 1;
      this.o = Object.assign({ kp: 4, ks: 2.2, kd: 0.06 }, o || {});
    }
    // the path at time t (interpolated; the last known point where it is unknown)
    at(t) {
      const n = this.p.x.length, f = Math.max(0, Math.min(n - 1, t / this.dt)), i = Math.floor(f), a = f - i, j = Math.min(i + 1, n - 1);
      const ok = k => this.p.x[k] !== null && this.p.y[k] !== null;
      if (ok(i) && ok(j)) return [this.p.x[i] + a * (this.p.x[j] - this.p.x[i]), this.p.y[i] + a * (this.p.y[j] - this.p.y[i])];
      for (let k = i; k >= 0; k--) if (ok(k)) return [this.p.x[k], this.p.y[k]];
      return null;
    }
    // commands {L, R} for a robot at state st (sim.state) at path time t: the velocity the path has now, plus a pull
    // back onto it (kp per second of how far off it is), turned into a heading and a speed
    cmd(st, t) {
      const o = this.o, now = this.at(t), a = this.at(t - 0.05), b = this.at(t + 0.15);
      if (!now) return { L: 0, R: 0 };
      const vx = a && b ? (b[0] - a[0]) / 0.2 : 0, vy = a && b ? (b[1] - a[1]) / 0.2 : 0;
      const ex = now[0] - st.xcog, ey = now[1] - st.ycog;
      return this.toward(st, vx + o.kp * ex, vy + o.kp * ey);
    }
    // commands {L, R} to move at world velocity (dx, dy) m/s: steer to that heading, throttle from that speed. dir
    // (1 forwards, -1 backwards) fixes which end leads; without it, whichever needs less turning. o.smax caps the
    // steering (a driver's turn rate). Used by the AI opponent too (src/ai.js).
    toward(st, dx, dy, dir) {
      const o = this.o, sp = Math.hypot(dx, dy);
      if (sp < 0.05) return { L: 0, R: 0 };
      const b0 = wrap(Math.atan2(dy, dx) - st.psi);
      if (dir) this.dir = dir;
      else if (this.dir > 0 && Math.abs(b0) > 2.1) this.dir = -1;               // behind: drive backwards to it
      else if (this.dir < 0 && Math.abs(b0) < 1.0) this.dir = 1;
      const be = this.dir > 0 ? b0 : wrap(b0 + Math.PI), sm = o.smax || 1;
      const thr = this.dir * Math.min(1, sp * Math.max(0, Math.cos(be)) / this.vmax);
      const steer = Math.max(-sm, Math.min(sm, o.ks * be - o.kd * st.r));
      const cl = v => Math.max(-1, Math.min(1, v));
      return { L: cl(thr - steer), R: cl(thr + steer) };
    }
  }
  // drive robot R (robots.build) along robot `slot` of ghost fight G for up to T s and measure both the real path and
  // the sim's with metrics.js. A robot thrown by a hit cannot be driven after, so 0.3 s after each contact ends (and
  // whenever it is over 0.5 m off) the sim robot is put back on the real path; those seconds (to 1 s after) are left
  // out of both measurements, like the hits themselves. Returns {real, sim, err: median m off the path, resyncs}.
  function replay(R, G, slot, T, deps) {
    const P = deps.physics, M = deps.metrics, path = M.unpack(G, slot), dt = G.dt;
    const n = Math.min(path.x.length, Math.round(T / dt)), sim = new P.Sim(R, { arena: G.floor_m[0], ceiling: 0 });
    const ok = k => k >= 0 && k < n && path.x[k] !== null && path.y[k] !== null;
    const i0 = path.x.findIndex((v, k) => ok(k)); if (i0 < 0) return null;
    const vmax = R.drive.kv * Math.min(R.battery.V, R.drive.vmax || 1e9) * 2 * Math.PI / 60 / R.drive.G * Math.max(...R.wheels.map(w => w.r));
    const fol = new Follower(path, dt, vmax), out = { x: [], y: [], h: [] }, err = [], extra = [];
    // put the sim robot on the real path at step k, moving as the real one was (its wheels rolling with it)
    const put = k => {
      const a = ok(k - 1) ? k - 1 : k, b = ok(k + 1) ? k + 1 : k, vx = (path.x[b] - path.x[a]) / Math.max(dt, (b - a) * dt), vy = (path.y[b] - path.y[a]) / Math.max(dt, (b - a) * dt);
      let psi = path.h[k] === null ? sim.state.psi : path.h[k];
      sim.reset({ x: path.x[k], y: path.y[k], psi });
      const vf = vx * Math.cos(psi) + vy * Math.sin(psi);
      sim.v = [vx, vy, 0]; for (let g = 0; g < sim.wg.length; g++) sim.wg[g] = vf / Math.max(...R.wheels.map(w => w.r));
      fol.dir = vf < -0.2 ? -1 : 1; extra.push([k * dt, 0]);
    };
    for (let k = 0; k < i0; k++) { out.x.push(null); out.y.push(null); out.h.push(null); }
    put(i0); extra.length = 0;
    const sync = G.hits.map(h => h[0] + h[1] + 0.3).filter(t => t > i0 * dt).sort((a, b) => a - b);
    let u = { L: 0, R: 0, W: 0 }, step = 0, k = i0, si = 0;
    const per = Math.round(dt / sim.opts.h), ctl = Math.max(1, Math.round(0.01 / sim.opts.h));
    while (k < n) {
      for (let s = 0; s < per; s++, step++) {
        if (step % ctl === 0) { const c = fol.cmd(sim.state, k * dt + s * sim.opts.h); u = { L: c.L, R: c.R, W: 0 }; }
        sim.step(u);
      }
      k++;
      const st = sim.state; out.x.push(st.xcog); out.y.push(st.ycog); out.h.push(st.psi);
      if (ok(k)) {
        const e = Math.hypot(st.xcog - path.x[k], st.ycog - path.y[k]); err.push(e);
        if (si < sync.length && k * dt >= sync[si]) { while (si < sync.length && sync[si] <= k * dt) si++; if (e > 0.1) put(k); }
        else if (e > 0.5) put(k);
      }
    }
    const cut = a => a.slice(0, n), opp = M.unpack(G, 1 - slot), hits = G.hits.concat(extra);
    const base = { weight: G.weight, dt, t_end: Math.min(G.t_end, T), hits, merged: G.merged, floor_m: G.floor_m[0], opp: { x: cut(opp.x), y: cut(opp.y) } };
    return { real: M.measure(Object.assign({}, base, { own: { x: cut(path.x), y: cut(path.y), h: cut(path.h) } })),
             sim: M.measure(Object.assign({}, base, { own: { x: out.x.slice(0, n), y: out.y.slice(0, n), h: out.h.slice(0, n) } })),
             err: M.median(err), resyncs: extra.length };
  }
  const api = { Follower, replay };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.follow = api; }
})(typeof window !== "undefined" ? window : globalThis);
