/* RoborDriveSim fight metrics: the driving numbers roborcv measures in NHRL fights, measured the same way on a
 * path (a real tracked one, or the sim's own). One definition in two languages: tools/export_roborcv.py measures
 * the fights, this measures the sim, so the two compare like for like.
 *
 * A path is sampled every 0.1 s (roborcv's grid). Speed is the position change over +-0.1 s.
 *   free    both robots known, apart (over 0.4 / 0.6 / 0.8 m at 3 / 12 / 30 lb), no hit from 0.3 s before touch to
 *           1 s after the contact, not merged, from 0 s to the end of the measured fight
 *   vtop    p90 of free speed; vsprint p97          acc / dec  p90 of speed gained / lost over 0.2 s, free
 *   v99, acc99, dec99, turn99: the same at p99, a robot's best moments (close to full stick)
 *   launch  the best launch: m covered in 0.5 s from under 0.3 m/s with speed rising, free, 0.25 m clear of the walls
 *           (P.floor_m, the cage's side), 3 launches or more. Far less sensitive to tracker noise than acc99.
 *   punch   median speed 0.5 s after a start (free and under 0.3 m/s, speed rising), at least 3 starts
 *   turn    p90 of |heading change| over 0.1 s, wrapped to +-90 deg (at most 15.7 rad/s), robots apart (over 0.5 /
 *           1.0 / 1.0 m), no hit from 0.5 s before to 1.5 s after
 * Not modelled: the tracker's position noise (a few cm), which makes real speeds and accelerations read a little high.
 * Browser: window.RDS.metrics; node: module.exports.
 */
(function (root) {
  "use strict";
  const FREE_M = { 3: 0.4, 12: 0.6, 30: 0.8 }, REACH_M = { 3: 0.5, 12: 1.0, 30: 1.0 };
  const pct = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); const i = (s.length - 1) * p / 100, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
  const median = a => pct(a, 50);

  // P = {weight, dt, t_end, hits: [[t, contact_s]], merged: [[i0, i1)], own: {x, y, h}, opp: {x, y}}; x, y in m,
  // h in rad, null where unknown. Returns {free_s, vtop, vsprint, acc, dec, punch, turn} (missing ones left out).
  function measure(P) {
    const n = P.own.x.length, dt = P.dt || 0.1, w = P.weight, t = i => i * dt;
    const ok = v => v !== null && v !== undefined && isFinite(v);
    const sp = new Array(n).fill(NaN), dist = new Array(n).fill(NaN), yaw = new Array(n).fill(NaN);
    for (let i = 1; i < n - 1; i++) {
      const a = [P.own.x[i - 1], P.own.y[i - 1]], b = [P.own.x[i + 1], P.own.y[i + 1]];
      if (a.every(ok) && b.every(ok)) sp[i] = Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * dt);
    }
    for (let i = 0; i < n; i++) {
      const q = [P.own.x[i], P.own.y[i], P.opp.x[i], P.opp.y[i]];
      if (q.every(ok)) dist[i] = Math.hypot(q[0] - q[2], q[1] - q[3]);
      if (i && ok(P.own.h[i]) && ok(P.own.h[i - 1])) {
        let d = (P.own.h[i] - P.own.h[i - 1]) % Math.PI;     // wrapped to +-90 deg, as the tracker reads it
        if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI;
        yaw[i] = Math.abs(d) / dt;
      }
    }
    const busy = new Array(n).fill(false), busy2 = new Array(n).fill(false), merged = new Array(n).fill(false);
    for (const [th, cs] of P.hits || []) for (let i = 0; i < n; i++) {
      if (t(i) >= th - 0.3 && t(i) <= th + cs + 1.0) busy[i] = true;
      if (t(i) >= th - 0.5 && t(i) <= th + cs + 1.5) busy2[i] = true;
    }
    for (const [a, b] of P.merged || []) for (let i = a; i < Math.min(b, n); i++) merged[i] = true;
    const tEnd = P.t_end === undefined ? Infinity : P.t_end;
    const free = sp.map((v, i) => isFinite(v) && isFinite(dist[i]) && dist[i] > FREE_M[w] && !busy[i] && !merged[i] && t(i) <= tEnd);
    const r = { free_s: +(free.filter(Boolean).length * dt).toFixed(1) };
    const fs = sp.filter((v, i) => free[i]);
    if (fs.length >= 50) {
      r.vtop = pct(fs, 90); r.vsprint = pct(fs, 97); r.v99 = pct(fs, 99);
      const g = [];
      for (let i = 0; i + 2 < n; i++) if (free[i] && free[i + 1] && free[i + 2]) g.push((sp[i + 2] - sp[i]) / (2 * dt));
      if (g.length >= 50) { const ng = g.map(v => -v); r.acc = pct(g, 90); r.dec = pct(ng, 90); r.acc99 = pct(g, 99); r.dec99 = pct(ng, 99); }
      const starts = []; let last = -9;
      for (let i = 0; i + 5 < n; i++) {
        if (!(free[i] && sp[i] < 0.3) || t(i) - last < 1.0 || !(sp[i + 1] > sp[i])) continue;
        let all = true; for (let j = i; j <= i + 5; j++) if (!free[j]) { all = false; break; }
        if (!all) continue;
        starts.push(sp[i + 5]); last = t(i);
      }
      if (starts.length >= 3) r.punch = median(starts);
      // the best launch: m covered in 0.5 s from under 0.3 m/s, speed rising, free, 0.25 m clear of the walls
      const half = P.floor_m ? P.floor_m / 2 - 0.25 : Infinity, L = [];
      for (let i = 0; i + 5 < n; i++) {
        if (!(free[i] && sp[i] < 0.3)) continue;
        let good = true;
        for (let j = i; j <= i + 5 && good; j++) good = free[j] && Math.abs(P.own.x[j]) <= half && Math.abs(P.own.y[j]) <= half && (j === i || sp[j] - sp[j - 1] > -0.05);
        if (good) L.push(Math.hypot(P.own.x[i + 5] - P.own.x[i], P.own.y[i + 5] - P.own.y[i]));
      }
      if (L.length >= 3) r.launch = Math.max(...L);
    }
    const ys = yaw.filter((v, i) => isFinite(v) && isFinite(dist[i]) && dist[i] > REACH_M[w] && !busy2[i] && !merged[i] && t(i) <= tEnd);
    if (ys.length >= 50) { r.turn = pct(ys, 90); r.turn99 = pct(ys, 99); }
    return r;
  }

  // a ghost robot's path from the exported data (cm and degrees) in m and rad
  function unpack(G, slot) {
    const R = G.robots[slot], c = v => (v === null ? null : v / 100), d = v => (v === null ? null : v * Math.PI / 180);
    return { x: R.x.map(c), y: R.y.map(c), h: R.h.map(d) };
  }

  const api = { measure, unpack, pct, median, FREE_M, REACH_M };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.metrics = api; }
})(typeof window !== "undefined" ? window : globalThis);
