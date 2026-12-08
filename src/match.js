/* RoborDriveSim match: two robots in one arena, each its own Sim (physics.js), stepped together at the same h.
 *
 *  - Body to body: penalty contacts, as the target box has. Each robot's points (its hull corners and edge midpoints,
 *    its weapon's rim, its wheels' treads) are pushed out of the other robot's solid: the convex outline of its body
 *    and wheels, from the floor up to its top. A spring and a damper on the depth, friction on the sliding. The force
 *    on one robot is the exact opposite of the force on the other, at the same point, so momentum is kept.
 *  - Weapon to body: each tooth is an impulse, as weaponHit() in physics.js gives the target box: along the tooth's
 *    motion, sized by the effective masses along it (the struck robot, the blade's I / r^2, the robot behind the
 *    bearing), with bite_e and the hit_take cap, and the floor pushes back on both robots during the hit. The blade
 *    slows, the attacker is kicked back at the bearing, and the struck robot takes the impulse at the tooth.
 *
 * A tooth can land on the other robot's weapon too (it sticks out in front): that robot takes the impulse through its
 * bearing. Not modelled yet: the struck weapon's own spin in a weapon-on-weapon hit, and wedges lifting (a wedge is
 * the same solid as the rest of the body).
 * Browser: window.RDS.match; node: module.exports.
 */
(function (root) {
  "use strict";
  const P = root.RDS && root.RDS.physics ? root.RDS.physics : require("./physics.js");
  const { qrot, qconj } = P;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => Math.sqrt(dot(a, a));

  // a robot's solid for the other robot, in its body frame about its COG: the convex outline of body and wheels
  // (robots.js puts both in R.outline), from the floor (wedges, skids and wheels reach it) to its top
  function solidOf(sim) {
    if (sim._solid && sim._solid.c === sim.c) return sim._solid;
    const R = sim.R, C = R.cog;
    const top = Math.max(R.z1, ...R.wheels.map(w => 2 * w.r));
    const poly = R.outline.map(p => [p[0] - C.x, p[1] - C.y]);
    // its points that can touch the other robot: hull, weapon rim, wheel treads (as the target box sees them)
    const pts = sim.c.hull.concat(sim.c.wrim || [], sim.c.wrimPts);
    const nHull = sim.c.hull.length, nRim = (sim.c.wrim || []).length;
    sim._solid = { c: sim.c, poly, zfloor: -C.h - 0.02, zbody: R.z0 - C.h, zhi: top - C.h, pts, nHull, nRim, size: Math.max(...poly.map(p => Math.hypot(p[0], p[1]))) + top };
    return sim._solid;
  }
  // its solid's bottom now: down to (just under) the floor while it stands on it; its body's own bottom once it is up
  // on something (the other robot), so a robot sitting on top of another does not reach down into it
  function liftSolid(sim) {
    const S = solidOf(sim), up = qrot(sim.q, [0, 0, 1]);
    S.lifted = up[2] > 0.7 && sim.p[2] - sim.R.cog.h > 0.012;
    S.zlo = S.lifted ? S.zbody : S.zfloor;
    return S;
  }

  // the way out of a convex prism for a point l (body frame): [depth, normal] through the nearest face, or null if
  // outside. ban: a blade's spin axis (body frame): a flat blade's rim is not pushed out through the top (along its
  // axis), only sideways in its own plane
  function prismOut(l, S, ban) {
    let best = Infinity, n = null;
    const Q = S.poly;
    for (let i = 0; i < Q.length; i++) {
      const a = Q[i], b = Q[(i + 1) % Q.length];
      let ex = b[0] - a[0], ey = b[1] - a[1]; const L = Math.hypot(ex, ey) || 1e-12; ex /= L; ey /= L;
      const nx = ey, ny = -ex, d = (l[0] - a[0]) * nx + (l[1] - a[1]) * ny;     // outward normal (counter-clockwise)
      if (d > 0) return null;
      if (-d < best) { best = -d; n = [nx, ny, 0]; }
    }
    // out through the top (a robot riding up onto the other). Out through the bottom only when this robot is off the
    // floor (on top of the other one): on the floor, pushing a tread or a low corner out the bottom drives it into the floor
    const dhi = S.zhi - l[2], dlo = l[2] - S.zlo;
    if (dlo <= 0 || dhi <= 0) return null;
    if (!(ban && Math.abs(ban[2]) > 0.7) && dhi < best) { best = dhi; n = [0, 0, 1]; }
    if (S.lifted && dlo < best) { best = dlo; n = [0, 0, -1]; }
    return n ? [best, n] : null;
  }
  // the point of a convex polygon nearest (x, y): the point itself if inside
  function nearestInPoly(x, y, Q) {
    let inside = true, best = Infinity, bp = null;
    for (let i = 0; i < Q.length; i++) {
      const a = Q[i], b = Q[(i + 1) % Q.length], ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey || 1e-24;
      if ((x - a[0]) * ey - (y - a[1]) * ex > 0) inside = false;                // outside this edge
      const s = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L2)), px = a[0] + s * ex, py = a[1] + s * ey;
      const d = Math.hypot(x - px, y - py); if (d < best) { best = d; bp = [px, py]; }
    }
    return inside ? [x, y] : bp;
  }

  // world force and moment (about each COG) between X's points and Y's solid; added into fx (on X) and fy (on Y)
  function pushPair(X, Y, fx, fy, k, cd, mu) {
    const SX = solidOf(X), SY = liftSolid(Y);
    if (norm(sub(X.p, Y.p)) > X.c.reach + SY.size) return;
    const wX = qrot(X.q, X.w), wY = qrot(Y.q, Y.w), qYc = qconj(Y.q);
    const ban = X.c.weapon ? qrot(qYc, qrot(X.q, X.c.waxis)) : null;           // X's spin axis in Y's frame
    for (let i = 0; i < SX.pts.length; i++) {
      const rX = qrot(X.q, SX.pts[i]), s = add(X.p, rX), rY = sub(s, Y.p), l = qrot(qYc, rY);
      const out = prismOut(l, SY, i >= SX.nHull && i < SX.nHull + SX.nRim ? ban : null);
      if (!out) continue;
      const n = qrot(Y.q, out[1]);                                          // out of Y, toward X's point
      const rv = sub(add(X.v, cross(wX, rX)), add(Y.v, cross(wY, rY))), vn = dot(rv, n);
      const N = k * out[0] - cd * vn; if (N <= 0) continue;
      const vt = sub(rv, mul(n, vn)), vm = norm(vt);
      const f = add(mul(n, N), vm > 1e-9 ? mul(vt, -mu * N * Math.tanh(vm / 0.02) / vm) : [0, 0, 0]);
      fx.F = add(fx.F, f); fx.M = add(fx.M, cross(rX, f));
      fy.F = sub(fy.F, f); fy.M = sub(fy.M, cross(rY, f));
    }
  }

  // one tooth of A's weapon on B's body. Returns the hit (also logged in A.hits) or null. floor: let the floor push
  // back during the hit (as weaponHit does); off only in the momentum test
  function toothHit(A, B, floor = true) {
    const c = A.c, W = c.weapon;
    const sg = A.ww < 0 ? -1 : 1, ws = Math.abs(A.ww);       // spin sense (a reversed weapon runs backwards) and speed
    if (!W || ws < 5) return null;
    const period = 2 * Math.PI / Math.max(W.teeth, 1);
    if (Math.abs(A.wangle - A.lastBite) < period) return null;
    const q = A.q, cw = add(A.p, qrot(q, c.wc)), a = qrot(q, c.waxis);
    // B's points nearest the blade's centre, in its own frame: on its solid, and on its weapon (a blade or drum that
    // sticks out is hit first: it is fixed to B through its bearing, so B takes the impulse; its spin is not changed)
    const S = liftSolid(B), l = qrot(qconj(B.q), sub(cw, B.p)), cands = [];
    const xy = nearestInPoly(l[0], l[1], S.poly);
    cands.push([xy[0], xy[1], Math.max(S.zlo, Math.min(S.zhi, l[2]))]);
    if (B.c.weapon) {                                    // the nearest point of B's weapon disc
      const bW = B.c.weapon, e = sub(l, B.c.wc), n = B.c.waxis, inP = sub(e, mul(n, dot(e, n))), r = norm(inP);
      const off = Math.max(-bW.thick / 2, Math.min(bW.thick / 2, dot(e, n)));
      cands.push(add(add(B.c.wc, mul(n, off)), r > bW.radius ? mul(inP, bW.radius / r) : inP));
    }
    let best = null;
    for (const cl of cands) {
      const qp = add(B.p, qrot(B.q, cl)), d = sub(qp, cw), ax = dot(d, a), rad = sub(d, mul(a, ax)), rr = norm(rad);
      if (Math.abs(ax) > W.thick / 2 + 0.004 || rr > W.radius || rr < 0.25 * W.radius) continue;
      if (!best || rr < best.rr) best = { rad, rr };
    }
    if (!best) return null;
    const { rad, rr } = best;
    const tdir = mul(cross(a, rad), sg / rr);            // where the tooth is going
    // the impulse acts at the tooth, in the blade's plane: then the blade's lost spin, the kick at the bearing and the
    // struck robot's gain add up to no change in angular momentum (exactly)
    const tp = add(cw, rad), rA = sub(tp, A.p), rB = sub(tp, B.p), rc = sub(cw, A.p);
    const vA = add(A.v, cross(qrot(q, A.w), rA)), vB = add(B.v, cross(qrot(B.q, B.w), rB));
    const vrel = ws * rr + dot(sub(vA, vB), tdir);
    if (vrel <= 0) return null;
    // effective masses along the tooth: the struck robot, the blade (I / r^2), the attacker behind the bearing
    const invI = (I, Iq, r) => { const b = qrot(qconj(Iq), cross(r, tdir)); return b[0] * b[0] / I[0] + b[1] * b[1] / I[1] + b[2] * b[2] / I[2]; };
    const kB = 1 / B.R.m + invI(B.c.I, B.q, rB), kW = rr * rr / W.I, kA = 1 / A.R.m + invI(c.I, q, rc);
    let J = (1 + W.bite_e) * vrel / (kB + kW + kA);
    const take = W.hit_take !== undefined ? W.hit_take : 0.5;          // the share of its energy one tooth can take
    const Jmax = W.I * ws * (1 - Math.sqrt(Math.max(0, 1 - take))) / rr;
    if (J > Jmax) J = Jmax;
    const Jv = mul(tdir, J), E0 = 0.5 * W.I * A.ww * A.ww;
    // the struck robot, at the tooth
    B.v = add(B.v, mul(Jv, 1 / B.R.m));
    const dB = qrot(qconj(B.q), cross(rB, Jv)); B.w = [B.w[0] + dB[0] / B.c.I[0], B.w[1] + dB[1] / B.c.I[1], B.w[2] + dB[2] / B.c.I[2]];
    // the blade slows; the attacker is kicked back at the bearing
    A.ww = sg * Math.max(0, ws - J * rr / W.I);
    A.v = sub(A.v, mul(Jv, 1 / A.R.m));
    const dA = qrot(qconj(q), cross(rc, Jv)); A.w = [A.w[0] - dA[0] / c.I[0], A.w[1] - dA[1] / c.I[1], A.w[2] - dA[2] / c.I[2]];
    if (floor) {                                        // the floor pushes back during the hit (see weaponHit)
      A.floorReact(A.v, A.w, A.q, A.R.m, c.I, A.groundPoints());
      B.floorReact(B.v, B.w, B.q, B.R.m, B.c.I, B.groundPoints());
    }
    A.lastBite = A.wangle;
    const hit = { t: A.t, J, dE: E0 - 0.5 * W.I * A.ww * A.ww, x: tp[0], y: tp[1], z: tp[2], vtip: ws * rr, dv: J / B.R.m };
    A.hits.push(hit); if (A.hits.length > 50) A.hits.shift();
    return hit;
  }

  class Match {
    // RA, RB: built robots (robots.build); opts: Sim options (arena, ceiling); no target box in a match
    constructor(RA, RB, opts) {
      const o = Object.assign({}, opts || {}, { target: null });
      this.a = new P.Sim(RA, o); this.b = new P.Sim(RB, o);
      this.k = this.a.opts.k_hard * 0.5; this.cd = this.a.opts.c_hard * 0.5; this.mu = 0.35;
      this.reset();
    }
    // A on the near wall facing in, B on the far wall facing in (each with its weapon toward the other)
    reset(poseA, poseB) {
      const H = 0.5 * this.a.opts.arena || 1.5;
      const face = (sim, psi) => { const W = sim.R.weapon; return W && W.type !== "none" ? psi - Math.atan2(W.y - sim.R.cog.y, W.x - sim.R.cog.x) : psi; };
      const off = sim => Math.max(0.35, sim.c.reach + 0.03);
      this.a.reset(poseA || { x: 0, y: -H + off(this.a), psi: face(this.a, Math.PI / 2) });
      this.b.reset(poseB || { x: 0, y: H - off(this.b), psi: face(this.b, -Math.PI / 2) });
      this.nHits = [0, 0];
    }
    get t() { return this.a.t; }
    // one step of h: the robots' forces on each other, both sims, then the teeth
    step(uA, uB) {
      const A = this.a, B = this.b, fA = { F: [0, 0, 0], M: [0, 0, 0] }, fB = { F: [0, 0, 0], M: [0, 0, 0] };
      pushPair(A, B, fA, fB, this.k, this.cd, this.mu);
      pushPair(B, A, fB, fA, this.k, this.cd, this.mu);
      A.ext = fA; B.ext = fB;
      A.step(uA); B.step(uB);
      if (toothHit(A, B)) this.nHits[0]++;
      if (toothHit(B, A)) this.nHits[1]++;
    }
  }

  // linear and angular momentum (about the world origin) of robots, with their spinning weapons and wheels
  function momentum(sims) {
    let Pm = [0, 0, 0], L = [0, 0, 0];
    for (const s of sims) {
      const c = s.c, m = s.R.m;
      Pm = add(Pm, mul(s.v, m));
      let Hb = [c.I[0] * s.w[0], c.I[1] * s.w[1], c.I[2] * s.w[2]];      // body frame
      if (c.weapon) Hb = add(Hb, mul(c.waxis, c.weapon.I * s.ww));
      c.groups.forEach((g, k) => { Hb = add(Hb, mul(g.ax, g.Jmom * s.wg[k])); });
      L = add(L, add(cross(s.p, mul(s.v, m)), qrot(s.q, Hb)));
    }
    return { P: Pm, L };
  }

  const api = { Match, toothHit, momentum, solidOf, prismOut, nearestInPoly };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.match = api; }
})(typeof window !== "undefined" ? window : globalThis);
