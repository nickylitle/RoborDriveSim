/* RoborDriveSim match: two robots in one arena, each its own Sim (physics.js), stepped together at the same h.
 *
 *  - Body to body: penalty contacts, as the target box has. Each robot's points (its hull corners and edge midpoints,
 *    its weapon's rim, its wheels' treads) are pushed out of the other robot's solid: the convex outline of its body
 *    and wheels, from the floor up to its top. A spring and a damper on the depth, friction on the sliding. The force
 *    on one robot is the exact opposite of the force on the other, at the same point, so momentum is kept.
 *  - Weapon to body: each tooth strikes as weaponHit() in physics.js strikes the target box. It hits where its circle
 *    came into the other robot, on that face (toothEntry), and bites or glances by how deep it got in (toothPush: a
 *    caught tooth grips, a glancing one slides), with the hit_take cap and seeded dice. The floor pushes back on both
 *    robots during the hit. The blade slows, the attacker is kicked back at the bearing, and the struck robot takes
 *    the impulse at the tooth.
 *
 * A tooth can land on the other robot's weapon too (it sticks out in front): that robot takes the impulse through its
 * bearing, and its own blade's spin is in the strike (its rim's speed, and the push turns it). Not modelled yet:
 * wedges lifting (a wedge is the same solid as the rest of the body).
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
  // (robots.js puts both in R.outline), from the floor (wedges, skids and wheels reach it) to its top, less its open
  // pockets (R.pockets: a beater's slot), floor to top. segs: its edges as the other robot's teeth see them (the hull's,
  // less each pocket's mouth, and the pockets' walls)
  function solidOf(sim) {
    if (sim._solid && sim._solid.c === sim.c) return sim._solid;
    const R = sim.R, C = R.cog;
    const top = Math.max(R.z1, ...R.wheels.map(w => 2 * w.r));
    const poly = R.outline.map(p => [p[0] - C.x, p[1] - C.y]);
    // its points that can touch the other robot: hull, weapon rim, wheel treads (as the target box sees them)
    const pts = sim.c.hull.concat(sim.c.wrim || [], sim.c.wrimPts);
    const nHull = sim.c.hull.length, nRim = (sim.c.wrim || []).length;
    const holes = (R.pockets || []).map(k => ({ pts: k.pts.map(p => [p[0] - C.x, p[1] - C.y]), mouth: k.mouth.map(p => [p[0] - C.x, p[1] - C.y]) }));
    const segs = [], same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9;
    poly.forEach((a, i) => {                                                    // hull edges, less the mouths on them
      const b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey || 1e-24;
      const cuts = [];
      for (const h of holes) {
        const t = h.mouth.map(p => ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / L2), off = h.mouth.map(p => Math.abs((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / Math.sqrt(L2));
        if (off[0] < 2e-4 && off[1] < 2e-4) cuts.push([Math.max(0, Math.min(...t)), Math.min(1, Math.max(...t))]);
      }
      cuts.sort((u, v) => u[0] - v[0]); let t0 = 0;
      for (const [c0, c1] of cuts.concat([[1, 1]])) { if (c0 > t0 + 1e-9) segs.push([[a[0] + t0 * ex, a[1] + t0 * ey], [a[0] + c0 * ex, a[1] + c0 * ey]]); t0 = Math.max(t0, c1); }
    });
    for (const h of holes) h.pts.forEach((a, i) => { const b = h.pts[(i + 1) % h.pts.length];   // pocket walls, not its mouth
      if (!(same(a, h.mouth[0]) && same(b, h.mouth[1]))) segs.push([a, b]); });
    sim._solid = { c: sim.c, poly, holes, segs, zfloor: -C.h - 0.02, zbody: R.z0 - C.h, zhi: top - C.h, pts, nHull, nRim, size: Math.max(...poly.map(p => Math.hypot(p[0], p[1]))) + top };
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
    // in a pocket is outside; near one, the way out may be into it
    for (const h of S.holes || []) {
      const p = nearestInPoly(l[0], l[1], h.pts), dx = p[0] - l[0], dy = p[1] - l[1], d = Math.hypot(dx, dy);
      if (d < 1e-12) return null;
      if (d < best) { best = d; n = [dx / d, dy / d, 0]; }
    }
    // out through the top (a robot riding up onto the other). Out through the bottom only when this robot is off the
    // floor (on top of the other one): on the floor, pushing a tread or a low corner out the bottom drives it into the floor
    const dhi = S.zhi - l[2], dlo = l[2] - S.zlo;
    if (dlo <= 0 || dhi <= 0) return null;
    if (!(ban && Math.abs(ban[2]) > 0.7) && dhi < best) { best = dhi; n = [0, 0, 1]; }
    if (S.lifted && dlo < best) { best = dlo; n = [0, 0, -1]; }
    return n ? [best, n] : null;
  }
  // the point of a robot's solid (as solidOf) nearest (x, y): the point itself if inside, else the nearest on its edges
  function nearestInSolid(x, y, S) {
    if (!(S.holes && S.holes.length)) return nearestInPoly(x, y, S.poly);
    // inside the hull: the nearest point is the point itself, both coordinates (by x alone, a point straight out from a
    // side edge read as inside, and a robot was struck from across the cage)
    const ph = nearestInPoly(x, y, S.poly);
    if (ph[0] === x && ph[1] === y && !S.holes.some(h => { const p = nearestInPoly(x, y, h.pts); return p[0] === x && p[1] === y; })) return [x, y];
    let best = Infinity, bp = null;
    for (const [a, b] of S.segs) {
      const ex = b[0] - a[0], ey = b[1] - a[1], L2 = ex * ex + ey * ey || 1e-24;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / L2)), px = a[0] + t * ex, py = a[1] + t * ey, d = Math.hypot(x - px, y - py);
      if (d < best) { best = d; bp = [px, py]; }
    }
    return bp;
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
    // a hammer saw's arm (physics.js armStep): its saw's points move with the swing too, and what they push on turns it
    const arm = X.c.arm, armAx = arm ? qrot(X.q, [0, -1, 0]) : null, pivW = arm ? qrot(X.q, arm.piv) : null;
    for (let i = 0; i < SX.pts.length; i++) {
      const rX = qrot(X.q, SX.pts[i]), s = add(X.p, rX), rY = sub(s, Y.p), l = qrot(qYc, rY);
      const onRim = i >= SX.nHull && i < SX.nHull + SX.nRim;
      const out = prismOut(l, SY, onRim ? ban : null);
      if (!out) continue;
      const n = qrot(Y.q, out[1]);                                          // out of Y, toward X's point
      const vX = arm && onRim ? add(add(X.v, cross(wX, rX)), cross(mul(armAx, X.armw), sub(rX, pivW))) : add(X.v, cross(wX, rX));
      const rv = sub(vX, add(Y.v, cross(wY, rY))), vn = dot(rv, n);
      const N = k * out[0] - cd * vn; if (N <= 0) continue;
      const vt = sub(rv, mul(n, vn)), vm = norm(vt);
      const f = add(mul(n, N), vm > 1e-9 ? mul(vt, -mu * N * Math.tanh(vm / 0.02) / vm) : [0, 0, 0]);
      fx.F = add(fx.F, f); fx.M = add(fx.M, cross(rX, f));
      fy.F = sub(fy.F, f); fy.M = sub(fy.M, cross(rY, f));
      if (arm && onRim) X.armExt = (X.armExt || 0) + dot(cross(sub(rX, pivW), f), armAx);
    }
  }

  // one tooth of A's weapon on B's body, as weaponHit() in physics.js strikes the target box (main's toothEntry and
  // toothPush). Returns the hit (also logged in A.hits) or null. floor: let the floor push back during the hit (as
  // weaponHit does); off only in the momentum test
  function toothHit(A, B, floor = true) {
    const c = A.c, W = c.weapon;
    const sg = A.ww < 0 ? -1 : 1, ws = Math.abs(A.ww);       // spin sense (a reversed weapon runs backwards) and speed
    if (!W || ws < 5) return null;
    const period = 2 * Math.PI / Math.max(W.teeth, 1);
    if (Math.abs(A.wangle - A.lastBite) < period) return null;
    const q = A.q, cw = add(A.p, qrot(q, c.wc)), a = qrot(q, c.waxis);
    // B's parts a tooth can strike, in B's own frame: its solid, and its weapon (a blade or drum that sticks out is hit
    // first: it is fixed to B through its bearing, so B takes the impulse; its spin is not changed). Each gives the
    // point nearest a point l (l itself if inside)
    const S = liftSolid(B), qBc = qconj(B.q);
    let seek = null;
    const parts = [l => { const xy = nearestInSolid(l[0], l[1], S); return [xy[0], xy[1], Math.max(S.zlo, Math.min(S.zhi, l[2]))]; }];
    if (B.c.weapon) {
      // B's weapon: along its width, the place nearest A's blade that lies in A's blade's plane. The point nearest A's
      // blade centre alone missed a thin blade crossing a wide drum at an angle: that point sat off the blade's plane,
      // the hit was refused, and a hoop never struck back at a beater it was cutting through (Whopper v Pinevictus)
      const bW = B.c.weapon, n = B.c.waxis, aB = qrot(qBc, a), slab = W.thick / 2 + 0.002;
      const onDisc = (l, off) => { const e = sub(l, add(B.c.wc, mul(n, off))), inP = sub(e, mul(n, dot(e, n))), r = norm(inP);
        return add(add(B.c.wc, mul(n, off)), r > bW.radius ? mul(inP, bW.radius / r) : inP); };
      // the plain nearest point (what the struck face's normal comes from: from the searched point it read the face
      // edge-on, every strike glanced, and a still Whopper's hoop was ground at for seconds instead of struck, owner)
      const nearW = l => onDisc(l, Math.max(-bW.thick / 2, Math.min(bW.thick / 2, dot(sub(l, B.c.wc), n))));
      parts.push(nearW);
      // where A's tooth meets it (for finding the contact only)
      seek = l => {
        let best = nearW(l), bs = Infinity;
        for (let i = 0; i <= 8; i++) {
          const pt = onDisc(l, -bW.thick / 2 + bW.thick * i / 8), d = sub(pt, l), ax = dot(d, aB);
          if (Math.abs(ax) > slab) continue;
          const r0 = norm(sub(d, mul(aB, ax))); if (r0 < bs) { bs = r0; best = pt; }
        }
        return best;
      };
    }
    // the part whose point nearest the blade's centre is inside the tip's circle (the closest one if both are)
    const lc = qrot(qBc, sub(cw, B.p));
    let best = null;
    for (const near of parts) {
      const qp = add(B.p, qrot(B.q, (near !== parts[0] && seek ? seek : near)(lc))), d = sub(qp, cw), ax = dot(d, a), rad0 = sub(d, mul(a, ax)), r0 = norm(rad0);
      if (Math.abs(ax) > W.thick / 2 + 0.004 || r0 > W.radius || r0 < 0.25 * W.radius) continue;
      if (!best || r0 < best.r0) best = { near, ax, rad0, r0, pi: parts.indexOf(near) };
    }
    if (!best) return null;
    // a fresh contact: the first tooth arrives at a random point of its sweep (as weaponHit)
    if (Math.abs(A.wangle - A.lastBite) > 2 * period) { A.lastBite = A.wangle - sg * period * (1 - A.rand()); return null; }
    // the part's outward normal at a world point outside it (null inside)
    const outN = p => { const l = qrot(qBc, sub(p, B.p)), e = sub(l, best.near(l)), m = norm(e);
      return m > 1e-9 ? qrot(B.q, mul(e, 1 / m)) : null; };
    const { pe: tp, n } = P.toothEntry(W, cw, a, best.rad0, best.r0, sg, best.ax, A.wangle, outN);
    const rad = sub(sub(tp, cw), mul(a, dot(sub(tp, cw), a))), rr = norm(rad);
    const tdir = mul(cross(a, rad), sg / rr);            // where the tooth is going there
    // the struck robot turns about less than the bare tooth point says: a tooth bites in and armour crushes, so the
    // load spreads over the face and acts nearer its middle. hit_lever (fitted per class to how fast real struck robots
    // spin, roborcv) scales the tooth's sideways offset from B's COG; its height stays. The moment B does not take is
    // not passed on (it goes into the crush, an approximation like the lever), so angular momentum is kept only at a
    // lever of 1. Handed to A's chassis it spun the attacker round on its own hits at 3 times the rate real strikers
    // turn (roborcv); handed to A's blade it took the blade past its hit size
    // On B's weapon, steel on steel at its bearing, nothing crushes: the lever is 1, and B's blade is spinning too. Its
    // rim's own speed is in the strike, and the push turns B's blade as A's (what of the push's moment is about B's axle
    // goes to B's blade, the rest to B's chassis). Without it, the tooth that landed first struck a standing plate and
    // took the exchange: Pinevictus's two-tooth beater beat Whopper's hoop every time (owner). The 12 lb class's hit
    // values were fitted before this and the width search above: its struck robots now spin at 4.1 rad/s, not the
    // measured 7.17, until that class is refitted (owner, 2026-12-08: not now)
    const onW = best.pi === 1, bA = onW ? qrot(B.q, B.c.waxis) : null, bcw = onW ? add(B.p, qrot(B.q, B.c.wc)) : null;
    const lev = onW ? 1 : (W.hit_lever !== undefined ? W.hit_lever : 1), rB0 = sub(tp, B.p);
    const rA = sub(tp, A.p), rB = mul(rB0, lev), rc = sub(cw, A.p);
    const vA = add(A.v, cross(qrot(q, A.w), rA));
    const vB = add(add(B.v, cross(qrot(B.q, B.w), rB)), onW ? cross(mul(bA, B.ww), sub(tp, bcw)) : [0, 0, 0]);
    const vrel = sub(add(mul(tdir, ws * rr), vA), vB);  // the tooth against B there
    // on B's weapon, a tooth that B's blade outruns does not strike: B's blade is the one striking there (its own
    // toothHit), and the push goes its way. Before, Pinevictus's tooth (46 m/s up) on Whopper's hoop (87 m/s up)
    // threw Whopper up along the tooth's way, where the hoop drags the beater up
    if (onW && dot(vrel, tdir) <= 0) return null;
    // how hard each body resists a push along e (inverse effective mass): B at the tooth, the blade (it only turns),
    // and A, which takes the push at the bearing and the moment the blade does not (moOf, as applied below): how fast
    // that moves the tooth along e (the chassis' turn included). With the bearing's lever alone, a push along the
    // axle (a tilted blade's tooth coming down on a flat face) read A several times too stiff and came out too big:
    // in Flapjack-Zenith fights its biggest such push on its own hits fell from 6.2 to 4.4 N s
    const invI = (I, Iq, r, e) => { const b = qrot(qconj(Iq), cross(r, e)); return b[0] * b[0] / I[0] + b[1] * b[1] / I[1] + b[2] * b[2] / I[2]; };
    const moOf = e => { const mt = cross(sub(tp, cw), e); return add(cross(rc, e), sub(mt, mul(a, dot(mt, a)))); };
    const kA = e => { const b = qrot(qconj(q), moOf(e)), g = qrot(qconj(q), cross(rA, e)); return Math.max(0, b[0] * g[0] / c.I[0] + b[1] * g[1] / c.I[1] + b[2] * g[2] / c.I[2]); };
    // B, on its weapon: the moment its chassis takes (as moOf for A), and its blade's turn
    const moB = e => { const mt = cross(sub(tp, bcw), e); return add(cross(sub(bcw, B.p), e), sub(mt, mul(bA, dot(mt, bA)))); };
    const kBw = e => { const b = qrot(qconj(B.q), moB(e)), g = qrot(qconj(B.q), cross(rB0, e)); return Math.max(0, b[0] * g[0] / B.c.I[0] + b[1] * g[1] / B.c.I[1] + b[2] * g[2] / B.c.I[2])
      + dot(cross(sub(tp, bcw), e), bA) ** 2 / B.c.weapon.I; };
    // both blades bend out of their planes (physics.js tipFlex): the striker's, and B's if its blade face is struck
    const flexB = best.pi === 1 ? (e => P.tipFlex(B.c.weapon, qrot(B.q, B.c.waxis), e)) : (() => 0);
    // a hammer saw's arm, off its top stop, gives way about its pivot: the saw is as light as the arm's inertia there
    const armAx = c.arm ? qrot(q, [0, -1, 0]) : null, armR = c.arm ? sub(tp, add(A.p, qrot(q, c.arm.piv))) : null;
    const kArm = c.arm && A.arm < c.arm.hi - 1e-6 ? (e => dot(cross(armR, e), armAx) ** 2 / c.arm.Ia) : (() => 0);
    const kOf = e => 1 / B.R.m + (onW ? kBw(e) : invI(B.c.I, B.q, rB, e)) + (rr * dot(e, tdir)) ** 2 / W.I + 1 / A.R.m + kA(e) + kArm(e) + P.tipFlex(W, a, e) + flexB(e);
    const take = W.hit_take !== undefined ? W.hit_take : 0.5;          // the share of its energy one tooth can take
    const Jmax = W.I * ws * (1 - Math.sqrt(Math.max(0, 1 - take))) / rr;
    const { Jv, caught } = P.toothPush(W, vrel, n, kOf, tdir, Jmax, best.r0, sub(A.v, B.v), period / ws, A.opts.catchAll ? 0 : A.rand());
    if (!Jv) return null;
    const Jt = dot(Jv, tdir), E0 = 0.5 * W.I * A.ww * A.ww;
    // the struck robot, at the tooth
    B.v = add(B.v, mul(Jv, 1 / B.R.m));
    const dB = qrot(qconj(B.q), onW ? moB(Jv) : cross(rB, Jv)); B.w = [B.w[0] + dB[0] / B.c.I[0], B.w[1] + dB[1] / B.c.I[1], B.w[2] + dB[2] / B.c.I[2]];
    if (onW) B.ww += dot(cross(sub(tp, bcw), Jv), bA) / B.c.weapon.I;
    // the blade slows by the push along the tooth; the attacker takes the rest: at the bearing, and the part of the
    // tooth's moment that is not about the blade's axle. The tooth's lever is from the blade's centre, its offset along
    // the axle included (the entry point can sit off the blade's mid-plane): then angular momentum is kept exactly
    A.ww = sg * Math.max(0, ws - Jt * rr / W.I);
    A.v = sub(A.v, mul(Jv, 1 / A.R.m));
    let mo = moOf(Jv);
    // a hammer saw's saw is on a swinging arm: the push's moment about the arm's pivot turns the arm (its motor gives way),
    // not the chassis, unless the arm is against a stop it is pushed into. Rigid, a bite threw Usawgi itself 0.95 m up
    if (c.arm) {
      const ax = armAx, tA = -dot(cross(armR, Jv), ax);
      const atLo = A.arm <= c.arm.lo + 1e-6, atHi = A.arm >= c.arm.hi - 1e-6;
      if (!(atLo && tA < 0) && !(atHi && tA > 0)) { A.armw += tA / c.arm.Ia; mo = add(mo, mul(ax, tA)); }
    }
    const dA = qrot(qconj(q), mo); A.w = [A.w[0] - dA[0] / c.I[0], A.w[1] - dA[1] / c.I[1], A.w[2] - dA[2] / c.I[2]];
    if (floor) {                                        // the floor pushes back during the hit (see weaponHit)
      A.floorReact(A.v, A.w, A.q, A.R.m, c.I, A.groundPoints());
      B.floorReact(B.v, B.w, B.q, B.R.m, B.c.I, B.groundPoints());
    }
    A.lastBite = A.wangle;
    const J = norm(Jv);
    const hit = { t: A.t, J, Jz: Jv[2], caught, dE: E0 - 0.5 * W.I * A.ww * A.ww, x: tp[0], y: tp[1], z: tp[2], vtip: ws * rr, dv: J / B.R.m };
    A.hits.push(hit); if (A.hits.length > 50) A.hits.shift();
    return hit;
  }

  class Match {
    // RA, RB: built robots (robots.build); opts: Sim options (arena, ceiling); no target box in a match
    constructor(RA, RB, opts) {
      const o = Object.assign({}, opts || {}, { target: null });
      // each robot rolls its own dice (the hits are seeded: a match repeats exactly)
      this.a = new P.Sim(RA, o); this.b = new P.Sim(RB, Object.assign({}, o, { seed: (((o.seed >>> 0) || 1) + 7919) >>> 0 }));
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
