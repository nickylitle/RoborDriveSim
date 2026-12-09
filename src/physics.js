/* RoborDriveSim physics, 3D.
 *
 * The chassis is a rigid body in 3D (position, velocity, orientation quaternion, angular velocity in its own frame),
 * as in REDblocks' 3D engine. Everything touches the floor, the walls and the target through penalty contacts
 * (a spring and a damper on each penetration, friction on the slip), so nothing is assumed about which way up it is:
 * it pitches, rolls, wheelies, tips, flips and lands.
 *
 *  - Wheels: a disc on an axle along the robot's y axis. Its contact point is the lowest point of the disc; the tire
 *    is a spring-damper (tread compliance) and grips through the combined-slip curve from the Flapjack drive model
 *    (brush rise, peak, slide) on the load it actually carries. Each wheel (or each side's linked set) spins on its
 *    own state with its motors' reflected rotor inertia; the gearbox's reaction goes into the chassis.
 *  - Skids and the body: skid points slide with Stribeck friction; the body's outline (a prism from its bottom to its
 *    top) is checked against the floor, walls and ceiling so it lands on its armour when it tips or flips.
 *  - Motors: back-EMF, resistance, the ESC's current limit, drag brake or coast, gearbox efficiency in the right
 *    direction, all drive and weapon motors on one pack with internal resistance (fixed point on the bus voltage).
 *  - Weapon: its spin (relative to the chassis) on its own motors. Its angular momentum H is carried in the chassis
 *    equations: I w' = torque - w x (I w + H) - dH/dt. So spinning up twists the chassis the other way about the
 *    weapon's axis, and turning a robot with a spinning vertical disc or drum makes it roll and pitch (gyro). Hits on
 *    the target are impulses through the tooth: blade inertia, target and robot, restitution, once per tooth.
 *  - Target: a 3D box with its own contacts: it slides, tumbles and flies when a vertical weapon catches it.
 *
 * Semi-implicit Euler at 50 us (contacts are stiff; this is well inside their stability limit).
 * Units SI. Browser: window.RDS.physics; node: module.exports.
 */
(function (root) {
  "use strict";
  const G0 = 9.81;
  // ---------------------------------------------------------------- small 3-vector and quaternion helpers
  const v3 = (x = 0, y = 0, z = 0) => [x, y, z];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => Math.sqrt(dot(a, a));
  function qrot(q, v) {                                 // rotate v by unit quaternion q = [w, x, y, z]
    const [w, x, y, z] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
  }
  const qconj = q => [q[0], -q[1], -q[2], -q[3]];
  function qmul(a, b) {
    return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
            a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  }
  function qint(q, w, h) {                              // q advanced by body rate w over h (exact rotation)
    const a = norm(w) * h;
    if (a < 1e-12) return q;
    const s = Math.sin(a / 2) / norm(w), d = [Math.cos(a / 2), w[0] * s, w[1] * s, w[2] * s];
    const r = qmul(q, d), n = Math.hypot(...r);
    return r.map(c => c / n);
  }
  const qyaw = psi => [Math.cos(psi / 2), 0, 0, Math.sin(psi / 2)];

  // ---------------------------------------------------------------- tire curve, motors (as in the Flapjack model)
  // the share of its grip a tire keeps sliding at v (m/s): falls from 1 toward T.fast over about T.v0 (robots.js TIRES)
  function slideGrip(v, T) { return T.fast === undefined ? 1 : T.fast + (1 - T.fast) * Math.exp(-v / T.v0); }
  function tireMu(sig, mus, muk, sigp) {
    const sig0 = 0.5 * sigp;
    return muk * Math.tanh(sig / sig0) + (mus - muk) * (sig / sigp) * Math.exp(1.0 - sig / sigp);
  }
  // where a tooth meets a target. The tip's circle reaches the target's nearest point at angle 0 (along rad0); step
  // back against the spin to where the tip was still outside, then bisect. That entry point and the target's outward
  // normal n there set the hit: a face deep inside the circle is struck nearly head-on, one near its edge only
  // glancingly. outN(p): the outward normal at a point p outside the target, null inside. If the tip at angle 0 is
  // already outside (or never is), the nearest point stands, with n back toward the blade's centre
  const SIN4 = Math.sin(4 * Math.PI / 180);           // the tilt over which a tire's contact moves to its tread edge
  function toothEntry(W, cw, a, rad0, r0, sg, ax, wangle, outN) {
    const u = mul(rad0, 1 / r0), v = mul(cross(a, u), sg), base = add(cw, mul(a, ax));
    const at = ph => add(base, add(mul(u, W.radius * Math.cos(ph)), mul(v, W.radius * Math.sin(ph))));
    const near = { pe: add(base, rad0), n: mul(u, -1) };
    if (outN(at(0))) return near;
    let pin = 0, pout = null;
    for (let k = 1; k <= 72; k++) { const ph = -k * Math.PI / 36; if (outN(at(ph))) { pout = ph; break; } pin = ph; }
    if (pout === null) return near;                      // the blade is buried in it
    for (let i = 0; i < 12; i++) { const m = 0.5 * (pin + pout); if (outN(at(m))) pout = m; else pin = m; }
    return { pe: at(pin), n: outN(at(pout)) };
  }
  // the tooth's impulse on the target, a Coulomb contact. vrel: the tooth's velocity less the target's at the contact;
  // n: the struck face's outward normal; kOf(e): inverse effective mass along e (both bodies and the blade). The push
  // along the normal stops the tooth closing on the face (restitution bite_e). Along the face, the grip is what would
  // stop the tooth sliding, but at most mu times the normal push. Bite or glance (the owner's model): a tooth lands at
  // a random point of its sweep, so how deep it bites (W.radius - r0) is spread evenly from nothing to the most it can
  // (closing speed x time between teeth, dtT). The deeper the bite, the likelier it catches: chance (bite / most) ^
  // catch_k, with catch_k set so about 74 % of hits glance (roborcv: 66 to 82 % of measured hits cost the blade under
  // 3 % of its speed). A glancing tooth slides (tooth_mu, steel on armour); a caught one digs in and grips harder
  // (catch_mu, fitted per class to how high real robots are thrown). Last, the hit size: the impulse's push back
  // along the tooth (tdir) is at most Jmax. dvRel: attacker less target velocity (the closing speed)
  function toothPush(W, vrel, n, kOf, tdir, Jmax, r0, dvRel, dtT, dice) {
    const nIn = mul(n, -1), vn = dot(vrel, nIn);
    if (vn <= 0) return { Jv: null, caught: false };      // the tooth is moving off the face: no hit
    const most = Math.max(dot(dvRel, nIn), 0.1) * dtT;
    const caught = dice < Math.pow(Math.min(1, (W.radius - r0) / most), W.catch_k);
    const mu = caught ? W.catch_mu : W.tooth_mu, jn = (1 + W.bite_e) * vn / kOf(nIn);
    const vt = sub(vrel, mul(nIn, vn)), vtm = norm(vt);
    const jt = vtm > 1e-9 ? Math.min(vtm / kOf(mul(vt, 1 / vtm)), mu * jn) : 0;
    let Jv = add(mul(nIn, jn), vtm > 1e-9 ? mul(vt, jt / vtm) : v3());
    const back = dot(Jv, tdir);
    if (back > Jmax) Jv = mul(Jv, Jmax / back);
    return { Jv, caught };
  }

  // a blade is stiff in its own plane but bends out of it: a push along its axle (a tilted tooth coming down on a face)
  // is over before the bar has bent, and reverses only the tooth's own tip, a cantilever's first mode:
  // about 0.24 of the half blade, a bar's mass being 3 I / r^2 (Flapjack 30 g). The robot behind feels it through the
  // bending blade, so the tip's mass is in series with everything else: inverse mass (e . axle)^2 / m_tip. Rigid,
  // these pushes came out nearly vertical at up to 5 N s, past the hit size (which bounds only the push along the
  // tooth), and threw strikers up to 1.4 m on their own hits
  function tipFlex(W, axle, e) { const ea = dot(e, axle); return ea * ea * W.radius * W.radius / (0.36 * W.I); }

  function motorCurrent(u, wm, vbus, mo) {
    if (!mo.brake && Math.abs(u) < 0.02) return 0.0;
    const v = mo.vmax > 0 ? Math.min(vbus, mo.vmax) : vbus;
    let I = (u * v - mo.Ke * wm) / mo.R;
    if (I > mo.Imax) I = mo.Imax; else if (I < -mo.Imax) I = -mo.Imax;
    // a weapon ESC drives the way the stick says; below the stick's speed it brakes at no more than Iback (damped light:
    // complementary PWM regenerates toward the stick's speed), or not at all (oneWay)
    if (mo.oneWay && I * (u < 0 ? -1 : 1) < 0) I = mo.Iback ? Math.sign(I) * Math.min(Math.abs(I), mo.Iback) : 0;
    return I;
  }

  // ---------------------------------------------------------------- the robot, compiled
  // R from robots.js build(): m, I [Ixx, Iyy, Izz] about the COG (body axes), cog {x, y, h}, wheels [{x, y, z, r, w,
  // driven, side, J}], linked, motorsPerSide, skids [{x, y, z, mus, muk}], tire, drive, battery, weapon {type, x, y,
  // z, I, dir, radius, thick, teeth, motor, n, G, eta, drag, drag0, bite_e, rpm_cap}, outline [[x, y]], z0, z1
  function compile(R) {
    const c = { R };
    const C = [R.cog.x, R.cog.y, R.cog.h];
    const rel = (x, y, z) => [x - C[0], y - C[1], z - C[2]];
    const groups = [];
    R.wheels.forEach((w, i) => {
      let g;
      if (R.linked && w.driven) g = groups.find(q => q.linked && q.side === w.side);
      if (!g) { g = { linked: !!(R.linked && w.driven), side: w.side, wheels: [], motors: 0, J: 0 }; groups.push(g); }
      g.wheels.push(i);
    });
    const mo = R.drive, Ke = 60 / (2 * Math.PI * mo.kv);
    for (const g of groups) {
      const driven = g.wheels.some(i => R.wheels[i].driven);
      g.motors = !driven ? 0 : (g.linked ? R.motorsPerSide : g.wheels.filter(i => R.wheels[i].driven).length);
      g.J = g.wheels.reduce((s, i) => s + R.wheels[i].J, 0) + g.motors * mo.Jrot * mo.G * mo.G;
    }
    // angular momentum a spinning group carries (wheels + rotors: a rotor turns G times as fast, so it holds G Jrot w,
    // not the G^2 Jrot w its reflected inertia would suggest). The chassis feels the change of this, no more: taking
    // the reflected inertia's torque instead gave a fake wheelie at launch (the bug REDblocks fixed in 2026-10)
    for (const g of groups) g.Jmom = g.wheels.reduce((s, i) => s + R.wheels[i].J, 0) + g.motors * mo.Jrot * mo.G;
    c.groups = groups; c.ng = groups.length;
    c.wheelGroup = new Int32Array(R.wheels.length);
    groups.forEach((g, k) => g.wheels.forEach(i => { c.wheelGroup[i] = k; }));
    c.dmotor = { Ke, R: mo.R, Imax: mo.Imax, brake: !!mo.brake, G: mo.G, eta: mo.eta, etab: mo.etab || mo.eta, vmax: mo.vmax || 0 };
    // each wheel's axle (ax) and rolling direction (f) in body axes: along y, turned by its toe (front in: positive)
    c.wheels = R.wheels.map(w => {
      const t = w.toe || 0, s = w.y < 0 ? -1 : 1, ax = [s * Math.sin(t), Math.cos(t), 0];
      return { c: rel(w.x, w.y, w.z), r: w.r, w: w.w || 0, ax, f: [ax[1], -ax[0], 0] };
    });
    // a group's spin axis: its wheels' axles together (one side's wheels share a toe)
    for (const g of groups) { const s = g.wheels.reduce((a, i) => add(a, c.wheels[i].ax), v3()); g.ax = mul(s, 1 / norm(s)); }
    // a skid flagged wall (a fork tip past the body) also meets the walls and the ceiling, like a corner of the body
    c.skids = R.skids.map(s => ({ p: rel(s.x, s.y, s.z || 0), muk: s.muk, mus: s.mus, wall: !!s.wall }));
    // the body's corners (bottom and top of the outline) and edge midpoints at the bottom
    const pts = [];
    // the body only: the wheels make their own contacts (a big wheel's square footprint would poke through the floor)
    const ol = R.bodyOutline || R.outline;
    // A rounded back or rounded sides, seen end on (R.round). The back (back: true) is a half-round from the bottom
    // face to the top face, so its top and bottom corners sit in from its middle: flat, Flapjack stood on its tail.
    // The sides (sides: true) have their top edges rounded, half the body's height: flat to mid-height, so on its
    // side the robot's centre of mass is past the flat part and it rolls on over (flat, Pinevictus lay on its side
    // for good). Their bottom edges stay square: they hold the robot up when it tilts in a turn
    const xb = Math.min(...ol.map(p => p[0])), yl = Math.max(...ol.map(p => p[1])), yr = Math.min(...ol.map(p => p[1]));
    const zm = (R.z0 + R.z1) / 2, rb = (R.z1 - R.z0) / 2, rd = R.round || {};
    const side = (x, y) => {
      const ix = rd.back && x < xb + 1e-4 ? 1 : 0, iy = rd.sides && y > yl - 1e-4 ? -1 : rd.sides && y < yr + 1e-4 ? 1 : 0;
      if (!ix && !iy) { pts.push(rel(x, y, R.z0), rel(x, y, R.z1)); return; }
      if (!iy) for (let k = -3; k <= 3; k++) { const f = k * Math.PI / 6, d = rb * (1 - Math.cos(f)); pts.push(rel(x + ix * d, y, zm + rb * Math.sin(f))); }
      else { pts.push(rel(x, y, R.z0)); for (let k = 0; k <= 3; k++) { const f = k * Math.PI / 6, d = rb * (1 - Math.cos(f)); pts.push(rel(x + ix * d, y + iy * d, zm + rb * Math.sin(f))); } }
    };
    for (let i = 0; i < ol.length; i++) {
      const a = ol[i], b = ol[(i + 1) % ol.length];
      side(a[0], a[1]); side((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    c.hull = pts;
    // eight points round each wheel's tread, so a wheel can hit the target too
    c.wrimPts = [];
    for (const w of c.wheels) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.wrimPts.push(add(w.c, add(mul(w.f, w.r * Math.cos(a)), [0, 0, w.r * Math.sin(a)]))); }
    c.poly = ol.map(p => [p[0] - C[0], p[1] - C[1]]); c.zlo = R.z0 - C[2]; c.zhi = R.z1 - C[2];
    const W = R.weapon && R.weapon.type !== "none" ? R.weapon : null;
    c.weapon = W;
    if (W) {
      // a part stick under the blade's speed brakes it lightly toward the stick's speed (W.part_brake_A, robots.js)
      c.wmotor = { Ke: 60 / (2 * Math.PI * W.motor.kv), R: W.motor.R, Imax: W.motor.Imax, brake: false, oneWay: true, Iback: W.part_brake_A || 0 };
      // switched off with the ESC's brake on: the motor drags the blade down (shorted phases, current-limited)
      c.wbrake = W.brake ? { Ke: c.wmotor.Ke, R: W.motor.R, Imax: W.brake_A || W.motor.Imax, brake: true, oneWay: false } : null;
      c.wc = rel(W.x, W.y, W.z);
      c.waxis = W.type === "horizontal" ? [0, 0, W.dir] : [0, -W.dir, 0];       // spin sense in the body frame
      // its rim, for walls and the floor
      c.wrim = [];
      for (let k = 0; k < 16; k++) {
        const a = 2 * Math.PI * k / 16, cs = Math.cos(a) * W.radius, sn = Math.sin(a) * W.radius;
        c.wrim.push(W.type === "horizontal" ? add(c.wc, [cs, sn, 0]) : add(c.wc, [cs, 0, sn]));
        if (W.type !== "horizontal") { c.wrim.push(add(c.wc, [cs, W.thick / 2, sn])); c.wrim.push(add(c.wc, [cs, -W.thick / 2, sn])); }
      }
      // a beater is two bars, not a disc: stopped or slow, only its bars touch, so it can lie flat (and the floor
      // tips a stopped loop over); spinning, its sweep is a full circle like any other weapon's
      c.wbeater = W.type !== "horizontal" && W.shape === "beater";
      // a weapon ESC in bidirectional ("3D") mode: a negative stick drives the blade backwards, so a robot that lands
      // upside down can turn its weapon round and hit upward again (spin-down and spin-up both at the current limit)
      c.wrev = !!W.reverse;
      // a hammer saw (W.arm): the saw rides on an arm that swings about a cross pivot (body y). The arm's angle th is
      // from straight ahead, up positive; the saw's centre is the pivot plus len along it. Its rim points keep their
      // offsets from the centre (c.wrimRel) and move with it (setArm, every step, in place: match.js holds them)
      if (W.arm) {
        const A = W.arm;
        c.arm = Object.assign({}, A, { piv: rel(A.px, W.y, A.pz) });
        c.wrimRel = c.wrim.map(r => sub(r, c.wc));
        c.wc = c.wc.slice();
      }
    }
    c.I = R.I.slice(); c.Iinv = R.I.map(v => 1 / v);
    // an arm's saw reaches furthest somewhere in its swing
    const armRims = [];
    if (c.arm) for (let k = 0; k <= 12; k++) { setArm(c, c.arm.lo + (c.arm.hi - c.arm.lo) * k / 12); armRims.push(...c.wrim.map(norm)); }
    if (c.arm) setArm(c, c.arm.rest);
    c.reach = Math.max(...c.hull.map(norm), ...c.skids.filter(k => k.wall).map(k => norm(k.p)), ...(c.wrim || []).map(norm), ...armRims, ...c.wheels.map(w => norm(w.c) + w.r)) + 0.01;
    return c;
  }

  // a hammer saw's arm at angle th: its saw's centre and rim points moved there, in place
  function setArm(c, th) {
    const A = c.arm, cx = A.piv[0] + A.len * Math.cos(th), cz = A.piv[2] + A.len * Math.sin(th);
    c.wc[0] = cx; c.wc[1] = A.piv[1]; c.wc[2] = cz;
    for (let i = 0; i < c.wrim.length; i++) { const r = c.wrim[i], d = c.wrimRel[i]; r[0] = cx + d[0]; r[1] = c.wc[1] + d[1]; r[2] = cz + d[2]; }
  }

  // ---------------------------------------------------------------- the simulation
  class Sim {
    constructor(R, opts) {
      this.opts = Object.assign({ h: 1e-4, arena: 2.4384, ceiling: 1.2, k_tire: 2e4, c_tire: 80, k_hard: 2e5, c_hard: 250,
                                  e_wall: 0.3, mu_wall: 0.3, mu_body: 0.25, target: null, seed: 1, catchAll: false }, opts || {});
      this.setRobot(R);
    }
    setRobot(R) { this.c = compile(R); this.R = R; this.reset(); }
    reset(pose) {
      const c = this.c, R = this.R, o = this.opts;
      // default: facing in from the near wall, far enough out that no part of it (a long tail, a blade) is in the wall
      const ps = pose || { x: 0, y: -0.5 * o.arena + Math.max(0.35, this.c.reach + 0.03), psi: Math.PI / 2 };
      this.q = qyaw(ps.psi);
      // pose places the robot's reference point on the floor; the state carries the COG (settled on its contacts)
      const off = qrot(this.q, [R.cog.x, R.cog.y, 0]);
      this.p = [ps.x + off[0], ps.y + off[1], R.cog.h + this.settle()];
      this.v = v3(); this.w = v3();                      // world velocity of the COG; body-frame angular velocity
      this.wg = new Float64Array(c.ng);                  // wheel group spin (relative to the chassis)
      this.ww = 0; this.wangle = 0; this.lastBite = -1e9;
      if (c.arm) { this.arm = c.arm.rest; this.armw = 0; this.armExt = 0; setArm(c, this.arm); }
      this.rs = (this.opts.seed >>> 0) || 1;              // the hits' dice (mulberry32): a run repeats exactly
      this.t = 0; this.charge = 0; this.dg = {}; this.hits = []; this.u = { L: 0, R: 0, W: 0 }; this.ext = null;
      const T = o.target;
      if (T) {
        const I = [T.m * (T.b * T.b + T.c * T.c) / 12, T.m * (T.a * T.a + T.c * T.c) / 12, T.m * (T.a * T.a + T.b * T.b) / 12];
        this.tg = { p: [T.x, T.y, T.c / 2 - 0.0005], v: v3(), q: qyaw(T.psi || 0), w: v3(), m: T.m, I, a: T.a, b: T.b, c: T.c, mu: T.mu };
      } else this.tg = null;
      this.E = { hit: 0 };
    }
    settle() {                                          // static sink of the contacts under the robot's weight
      const R = this.R, o = this.opts, W = R.m * G0;
      const kw = R.wheels.length * o.k_tire + R.skids.length * o.k_hard;
      return -W / Math.max(kw, 1);
    }

    // forces and moments on the chassis, the wheels' and weapon's torques, the target's forces
    forces() {
      const c = this.c, R = this.R, o = this.opts, u = this.u, q = this.q, p = this.p, v = this.v;
      const ww = qrot(q, this.w);                         // world angular velocity
      const [qw, qx, qy, qz] = q;                          // the third row of the rotation: a point's height, cheaply
      const r20 = 2 * (qx * qz - qw * qy), r21 = 2 * (qy * qz + qw * qx), r22 = 1 - 2 * (qx * qx + qy * qy);
      const zOf = b => p[2] + r20 * b[0] + r21 * b[1] + r22 * b[2];
      // world force and moment about the COG, accumulated as plain numbers (no garbage in the hot loops)
      let Fx = 0, Fy = 0, Fz = -R.m * G0, Mx_ = 0, My_ = 0, Mz_ = 0;
      const applyS = (fx, fy, fz, rx, ry, rz) => { Fx += fx; Fy += fy; Fz += fz; Mx_ += ry * fz - rz * fy; My_ += rz * fx - rx * fz; Mz_ += rx * fy - ry * fx; };
      const apply = (f, r) => applyS(f[0], f[1], f[2], r[0], r[1], r[2]);
      const velAt = r => add(v, cross(ww, r));
      // the full rotation, for points
      const R00 = 1 - 2 * (q[2] * q[2] + q[3] * q[3]), R01 = 2 * (q[1] * q[2] - q[0] * q[3]), R02 = 2 * (q[1] * q[3] + q[0] * q[2]);
      const R10 = 2 * (q[1] * q[2] + q[0] * q[3]), R11 = 1 - 2 * (q[1] * q[1] + q[3] * q[3]), R12 = 2 * (q[2] * q[3] - q[0] * q[1]);
      // ---- motors on the bus
      const gs = c.groups, dm = c.dmotor, W = c.weapon;
      const I = c.Ibuf || (c.Ibuf = new Float64Array(c.ng));
      const uOf = g => g.side === "L" ? u.L : (g.side === "R" ? u.R : 0);
      let uw = u.W || 0;
      if (W && !c.wrev && uw < 0) uw = 0;
      if (W && W.rpm_cap > 0 && uw * this.ww > 0) { const cap = W.rpm_cap * Math.PI / 30; uw *= Math.max(0, Math.min(1, (cap - Math.abs(this.ww)) / (0.02 * cap))); }
      let vbus = R.battery.V, IW = 0;
      const wmo = W && c.wbrake && Math.abs(uw) < 0.02 ? c.wbrake : c.wmotor;
      const busPower = () => {
        let P = 0;
        for (let k = 0; k < c.ng; k++) { const g = gs[k]; if (!g.motors) { I[k] = 0; continue; } const wm = this.wg[k] * dm.G; I[k] = motorCurrent(uOf(g), wm, vbus, dm); P += g.motors * (I[k] * dm.R + dm.Ke * wm) * I[k]; }
        if (W) { const wm = this.ww * W.G; IW = motorCurrent(uw, wm, vbus, wmo); P += W.n * (IW * wmo.R + wmo.Ke * wm) * IW; }
        return P;
      };
      for (let it = 0; it < 10; it++) vbus = 0.4 * vbus + 0.6 * (R.battery.V - R.battery.R * busPower() / vbus);
      const Pbus = busPower(), Ib = Pbus / vbus;
      // ---- wheels
      const Tg = new Float64Array(c.ng), axle = qrot(q, [0, 1, 0]);
      const h = o.h;
      const wheels = [];
      let ground = 0;
      for (let i = 0; i < c.wheels.length; i++) {
        const wh = c.wheels[i], k = c.wheelGroup[i], cw = qrot(q, wh.c), center = add(p, cw), axle = qrot(q, wh.ax);
        // the lowest point of the tire. It is a cylinder, not a thin disc: tipped over, it stands on its tread's lower
        // edge, half its width out from the middle. The contact moves out to that edge over the first 4 degrees of
        // tilt (the tire squashes across its width). On the middle, a robot tipped onto its spinning blade rode one
        // wheel and the rim like a powered top for ever: the wheel's grip held it up from too far in
        let d = [-axle[0] * -axle[2], -axle[1] * -axle[2], -1 + axle[2] * axle[2]];   // -z minus its part along the axle
        const dn = norm(d); let N = 0, slip = 0, mu = 0;
        if (dn > 0.05) {
          d = mul(d, 1 / dn);
          const edge = -(wh.w / 2) * Math.max(-1, Math.min(1, axle[2] / SIN4));
          const s = add(add(center, mul(d, wh.r)), mul(axle, edge)), pen = -s[2];
          if (pen > 0) {
            const r = sub(s, p), vs = velAt(r), rim = cross(mul(axle, this.wg[k]), sub(s, center)), vc = add(vs, rim);
            N = o.k_tire * pen - o.c_tire * vs[2]; if (N < 0) N = 0;
            const vt = [vc[0], vc[1], 0], sm = Math.hypot(vt[0], vt[1]);
            const vref = Math.max(Math.abs(this.wg[k] * wh.r), Math.hypot(vs[0], vs[1]), R.tire.vmin);
            // grip falls with how fast the tread skids over the floor: sideways, or dragged along slower than the
            // ground passes (braked, or shoved). A driven tread spinning faster than the ground (a launch) keeps its
            // grip: the slides measured were struck robots', and counting wheelspin cut every launch to a fraction
            const ah = Math.hypot(axle[0], axle[1]) > 1e-6 ? [axle[0] / Math.hypot(axle[0], axle[1]), axle[1] / Math.hypot(axle[0], axle[1]), 0] : [0, 1, 0];
            const roll = [-ah[1], ah[0], 0], gl = dot(vs, roll), rl = dot(rim, roll);
            const skid = Math.hypot(dot(vt, ah), Math.abs(rl) < Math.abs(gl) ? gl + rl : 0);
            slip = sm / vref; mu = tireMu(slip, R.tire.mus, R.tire.muk, R.tire.sigp) * slideGrip(skid, R.tire);
            const Ft = sm > 1e-12 ? [-mu * N * vt[0] / sm, -mu * N * vt[1] / sm, 0] : v3();
            const f = add(Ft, [0, 0, N]);
            // the wheel keeps the torque about its axle; the chassis takes the rest through the bearing
            let tAx = dot(cross(sub(s, center), Ft), axle);
            // never more than brings the tread to the ground's speed this step (a light idler wheel would otherwise
            // flip back and forth: its spin is far stiffer than anything else here)
            const gJ = c.groups[k].J, lim = sm / wh.r * gJ / h;
            if (Math.abs(tAx) > lim) tAx = Math.sign(tAx) * lim;
            const Trr = R.tire.crr * N * wh.r * Math.tanh(this.wg[k] * wh.r / 0.02);
            Tg[k] += tAx - Trr;
            apply(f, r);                                  // the whole contact force, at the contact
            ground++;
          }
        }
        wheels.push({ N, slip, mu, lifted: N <= 0 });
      }
      for (let k = 0; k < c.ng; k++) {
        const g = gs[k]; if (!g.motors) continue;
        const Tm = g.motors * dm.Ke * I[k], w = this.wg[k];
        const Tout = Tm * w >= 0 ? dm.eta * dm.G * Tm : dm.G * Tm / dm.etab;
        Tg[k] += Tout;
      }
      // ---- skids, the body outline, the weapon rim: floor, walls, ceiling
      const H = 0.5 * o.arena, near = o.arena > 0 && (Math.abs(p[0]) > H - c.reach || Math.abs(p[1]) > H - c.reach);
      const lowEnough = p[2] < c.reach;
      const skidN = [];
      for (const sk of c.skids) {
        let N = 0;
        if (zOf(sk.p) >= 0) { skidN.push(0); continue; }
        const r = qrot(q, sk.p), s = add(p, r);
        if (s[2] < 0) {
          const vs = velAt(r);
          N = o.k_hard * -s[2] - o.c_hard * vs[2]; if (N < 0) N = 0;
          const vm = Math.hypot(vs[0], vs[1]), mub = sk.muk + (sk.mus - sk.muk) * Math.exp(-((vm / 0.01) ** 2)), den = Math.sqrt(vm * vm + 2.5e-5);
          apply([-mub * N * vs[0] / den, -mub * N * vs[1] / den, N], r);
        }
        skidN.push(N);
      }
      let bodyHit = 0;
      const hard = (b, mu, wallOnly) => {                // a point of the robot against floor, walls, ceiling
        const rz = r20 * b[0] + r21 * b[1] + r22 * b[2], sz = p[2] + rz;
        const ceil = o.ceiling > 0 && sz > o.ceiling;
        if (sz > 0 && !near && !ceil) return;
        const rx = R00 * b[0] + R01 * b[1] + R02 * b[2], ry = R10 * b[0] + R11 * b[1] + R12 * b[2];
        const sx = p[0] + rx, sy = p[1] + ry;
        if (sz > 0 && !ceil && Math.abs(sx) < H && Math.abs(sy) < H) return;     // near a wall, but not this point
        const vx = v[0] + ww[1] * rz - ww[2] * ry, vy = v[1] + ww[2] * rx - ww[0] * rz, vz = v[2] + ww[0] * ry - ww[1] * rx;
        if (sz < 0 && lowEnough && !wallOnly) {
          const N = o.k_hard * -sz - o.c_hard * vz;
          if (N > 0) { const den = Math.sqrt(vx * vx + vy * vy + 2.5e-5), k = -mu * N / den; applyS(k * vx, k * vy, N, rx, ry, rz); bodyHit++; }
        }
        if (near) {
          for (let ax = 0; ax < 2; ax++) for (let si = 0; si < 2; si++) {
            const sg = si ? -1 : 1, pen = sg * (ax ? sy : sx) - H; if (pen <= 0) continue;
            const vn = sg * (ax ? vy : vx), N = o.k_hard * pen + o.c_hard * vn; if (N <= 0) continue;
            const tx = ax ? vx : 0, ty = ax ? 0 : vy, tz = vz, den = Math.sqrt(tx * tx + ty * ty + tz * tz + 2.5e-5), k = -o.mu_wall * N / den;
            applyS(k * tx - (ax ? 0 : sg * N), k * ty - (ax ? sg * N : 0), k * tz, rx, ry, rz);
          }
        }
        if (ceil) { const N = o.k_hard * (sz - o.ceiling) + o.c_hard * vz; if (N > 0) applyS(0, 0, -N, rx, ry, rz); }
      };
      for (const r0 of c.hull) hard(r0, o.mu_body);
      for (const sk of c.skids) if (sk.wall) hard(sk.p, o.mu_body, true);
      // the weapon's rim: its surface moves with the spin, so touching the floor or a wall drags on the blade and
      // kicks the robot (an undercutter tipped onto its blade, a vertical clipping the wall)
      let wtau = 0, armTau = 0;
      const arm = c.arm, armAx = arm ? qrot(q, [0, -1, 0]) : null, pivW = arm ? qrot(q, arm.piv) : null;
      if (W) {
        const sw = qrot(q, c.waxis), cwW = qrot(q, c.wc);
        const rim = (r, s0, pen, n, slide = true) => {
          // the rim is a circle spinning in place: the spin slides its material along the surface it touches (friction)
          // but does not move the circle toward it, so the push-back's damping uses the chassis' motion only. With the
          // spin in the damping, a tilted blade's rim points read 15-40 m/s "into" the floor and kicked the robot up.
          // (an arm's swing moves the circle: it is in the damping)
          const vc = arm ? add(velAt(r), cross(mul(armAx, this.armw), sub(r, pivW))) : velAt(r), vs = add(vc, cross(mul(sw, this.ww), sub(r, cwW)));
          let N = o.k_hard * pen - o.c_hard * dot(vc, n); if (N <= 0) return;
          const vt = sub(vs, mul(n, dot(vs, n))), vm = norm(vt), f = add(mul(n, N), slide && vm > 1e-9 ? mul(vt, -0.3 * N / Math.sqrt(vm * vm + 2.5e-5)) : v3());
          apply(f, r); wtau += dot(cross(sub(r, cwW), f), sw); bodyHit++;
          if (arm) armTau += dot(cross(sub(r, pivW), f), armAx);
        };
        // spinning, its teeth strike the floor one by one (floorTeeth, after the step); the ring stands only for walls
        const spinning = Math.abs(this.ww) >= 60;
        for (const r0 of (c.wbeater && Math.abs(this.ww) < 60 ? this.beaterBars() : c.wrim)) {
          const z0 = zOf(r0);
          if (z0 > 0) {
            if (!near) continue;
            const sx = p[0] + R00 * r0[0] + R01 * r0[1] + R02 * r0[2], sy = p[1] + R10 * r0[0] + R11 * r0[1] + R12 * r0[2];
            if (Math.abs(sx) < H && Math.abs(sy) < H) continue;
          }
          const r = qrot(q, r0), sp = add(p, r);
          // an arm's spinning saw pressed into the floor: its teeth strike (floorTeeth) and the floor holds the circle up
          // without grip, or the arm would drive the saw through the floor between strikes
          if (sp[2] < 0 && lowEnough && (!spinning || arm)) rim(r, sp, -sp[2], [0, 0, 1], !spinning);
          if (near) for (let ax = 0; ax < 2; ax++) for (const sg of [1, -1]) { const pen = sg * sp[ax] - H; if (pen > 0) { const n = [0, 0, 0]; n[ax] = -sg; rim(r, sp, pen, n); } }
        }
      }
      for (const wh of c.wheels) {                       // wheels against walls (their outer rim, four points)
        if (!near) break;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) hard(add(wh.c, add(mul(wh.f, a * wh.r), [0, 0, b * wh.r])), 0.6, true);   // walls only: the tire is the wheel's floor contact
      }
      // ---- the target box
      let tgF = null;
      if (this.tg) tgF = this.targetContacts(apply, velAt);
      // ---- the weapon
      let wdot = 0, Tw = 0;
      if (W) {
        const wm = this.ww * W.G;
        const Tm = W.n * c.wmotor.Ke * IW * W.G, Tout = Tm * this.ww >= 0 ? W.eta * Tm : Tm / W.eta;
        const Td = W.drag * this.ww * Math.abs(this.ww) + W.drag0 * Math.tanh(this.ww / 1.0);
        Tw = Tout - Td; wdot = (Tw + wtau) / W.I; void wm;
      }
      const F = [Fx, Fy, Fz], M = [Mx_, My_, Mz_];
      return { F, M, Tg, I, IW, vbus, Ib, wheels, skidN, wdot, Tw, ground, bodyHit, tgF, armTau };
    }

    // a hammer saw's arm, one step. Its motor (a DC motor through its ESC: stall torque Ts at full stick, free speed w0,
    // braking when centred; u.A > 0 swings the saw down) and gravity turn it about the pivot; what the saw touches pushes
    // back (armTau: the floor, walls, the target, the other robot through ext). Swinging, the chassis takes the motor's
    // reaction instead of the contact's moment about the pivot (the contacts were applied to the chassis as if the arm were
    // rigid: the moment about the pivot goes to the arm); against a stop, the arm is rigid. Returns the chassis' moment
    // correction (world). The arm's mass stays in the chassis' (its COG does not move with it; it is about a tenth)
    armStep(h, armTau) {
      const c = this.c, A = c.arm, q = this.q, u = this.u;
      const ax = qrot(q, [0, -1, 0]), pivW = qrot(q, A.piv), cm = sub(qrot(q, c.wc), pivW);
      const uA = Math.max(-1, Math.min(1, u.A || 0));
      const Tg = dot(cross(mul(cm, A.cg), [0, 0, -A.m * G0]), ax);
      const Tc = armTau + (this.armExt || 0); this.armExt = 0;
      // stick centred, the gearmotor holds the arm where it is, up to its stall torque (it does not sag under its own weight)
      const Tm = Math.max(-A.Ts, Math.min(A.Ts, Math.abs(uA) < 0.02 ? -(Tg + Tc) - A.Ia * this.armw / h : A.Ts * (-uA - this.armw / A.w0)));
      const net = Tm + Tg + Tc;
      let free = true;
      this.armw += h * net / A.Ia;
      let th = this.arm + h * this.armw;
      if (th <= A.lo) { th = A.lo; if (this.armw < 0) { this.armw = 0; free = net > 0; } }
      if (th >= A.hi) { th = A.hi; if (this.armw > 0) { this.armw = 0; free = net < 0; } }
      this.arm = th; setArm(c, th);
      return free ? mul(ax, -(Tm + Tc)) : v3();
    }

    // robot points inside the target box, and the box's corners inside the robot's body prism
    targetContacts(apply, velAt) {
      const T = this.tg, o = this.opts, c = this.c, q = this.q, p = this.p;
      const dist = norm(sub(T.p, p));
      const tF = { F: v3(), M: v3() };
      if (dist > c.reach + Math.hypot(T.a, T.b, T.c)) return tF;
      const twv = qrot(T.q, T.w), tvel = r => add(T.v, cross(twv, r));
      const k = o.k_hard * 0.5, cdmp = o.c_hard * 0.5, mu = 0.35;
      const push = (fOnRobot, rR, rT) => { apply(fOnRobot, rR); tF.F = sub(tF.F, fOnRobot); tF.M = sub(tF.M, cross(rT, fOnRobot)); };
      // robot points in the box
      const pts = c.hull.concat(c.wrim || [], c.wrimPts), nHull = c.hull.length, nRim = (c.wrim || []).length;
      const hx = T.a / 2, hy = T.b / 2, hz = T.c / 2;
      const axW = c.weapon ? qrot(qconj(T.q), qrot(q, c.waxis)) : null;   // the spin axis in the box's frame
      for (let ip = 0; ip < pts.length; ip++) {
        const r0 = pts[ip];
        const rR = qrot(q, r0), s = add(p, rR), rT = sub(s, T.p), l = qrot(qconj(T.q), rT);
        const dx = hx - Math.abs(l[0]), dy = hy - Math.abs(l[1]), dz = hz - Math.abs(l[2]);
        if (dx <= 0 || dy <= 0 || dz <= 0) continue;
        // out through the nearest face. A blade's rim can only push out sideways in its own plane: a low blade
        // that has bitten into a box's side is nearest the bottom face, and pushing it out through the bottom
        // drove it into the floor, threw the box up, and the floor's spring-back launched the robot
        const ds = [dx, dy, dz];
        if (axW && ip >= nHull && ip < nHull + nRim) for (let j = 0; j < 3; j++) if (Math.abs(axW[j]) > 0.7) ds[j] = Infinity;
        let j = ds[0] <= ds[1] && ds[0] <= ds[2] ? 0 : (ds[1] <= ds[2] ? 1 : 2);
        if (!isFinite(ds[j])) j = dx <= dy && dx <= dz ? 0 : (dy <= dz ? 1 : 2);
        const nl = [0, 0, 0]; nl[j] = Math.sign(l[j]) || 1; const d = [dx, dy, dz][j];
        const n = qrot(T.q, nl), rv = sub(velAt(rR), tvel(rT)), vn = dot(rv, n);
        let N = k * d - cdmp * vn; if (N <= 0) continue;
        const vt = sub(rv, mul(n, vn)), vm = norm(vt);
        const f = add(mul(n, N), vm > 1e-9 ? mul(vt, -mu * N * Math.tanh(vm / 0.02) / vm) : v3());
        push(f, rR, rT);
      }
      // box corners in the robot's prism
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const rT = qrot(T.q, [sx * hx, sy * hy, sz * hz]), s = add(T.p, rT), rR = sub(s, p), l = qrot(qconj(q), rR);
        if (l[2] < c.zlo || l[2] > c.zhi) continue;
        const hit = insidePoly(l[0], l[1], c.poly); if (!hit) continue;
        let [d, nx, ny] = hit, nl = [nx, ny, 0];
        const dzlo = l[2] - c.zlo, dzhi = c.zhi - l[2];
        if (dzlo < d) { d = dzlo; nl = [0, 0, -1]; } if (dzhi < d) { d = dzhi; nl = [0, 0, 1]; }
        const n = qrot(q, nl), rv = sub(tvel(rT), velAt(rR)), vn = dot(rv, n);
        let N = k * d - cdmp * vn; if (N <= 0) continue;
        const vt = sub(rv, mul(n, vn)), vm = norm(vt);
        const fT = add(mul(n, N), vm > 1e-9 ? mul(vt, -mu * N * Math.tanh(vm / 0.02) / vm) : v3());
        push(mul(fT, -1), rR, rT);
      }
      return tF;
    }

    // a beater's two bars where they are now (body frame): the centre and both ends of each
    beaterBars() {
      const c = this.c, W = c.weapon, out = [];
      for (const a of [this.wangle + Math.PI / 2, this.wangle - Math.PI / 2]) {
        const cs = Math.cos(a) * W.radius, sn = W.dir * Math.sin(a) * W.radius;
        for (const y of [0, W.thick / 2, -W.thick / 2]) out.push(add(c.wc, [cs, y, sn]));
      }
      return out;
    }

    // the target's own floor, walls and weight
    targetStep(h, tF) {
      const T = this.tg, o = this.opts, k = o.k_hard * 0.5, cd = 2 * 0.35 * Math.sqrt(k * T.m / 4);
      let F = add(tF.F, [0, 0, -T.m * G0]), M = tF.M.slice();
      const twv = qrot(T.q, T.w), H = 0.5 * o.arena;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const r = qrot(T.q, [sx * T.a / 2, sy * T.b / 2, sz * T.c / 2]), s = add(T.p, r), vs = add(T.v, cross(twv, r));
        const contact = (pen, n, vn) => {
          let N = k * pen - cd * vn; if (N <= 0) return;
          const vt = sub(vs, mul(n, dot(vs, n))), vm = norm(vt);
          const f = add(mul(n, N), vm > 1e-9 ? mul(vt, -T.mu * N / Math.sqrt(vm * vm + 2.5e-5)) : v3());
          F = add(F, f); M = add(M, cross(r, f));
        };
        if (s[2] < 0) contact(-s[2], [0, 0, 1], vs[2]);
        if (o.arena > 0) for (let ax = 0; ax < 2; ax++) for (const sg of [1, -1]) { const pen = sg * s[ax] - H; if (pen > 0) { const n = [0, 0, 0]; n[ax] = -sg; contact(pen, n, -sg * vs[ax]); } }
        if (o.ceiling > 0 && s[2] > o.ceiling) contact(s[2] - o.ceiling, [0, 0, -1], -vs[2]);
      }
      T.v = add(T.v, mul(F, h / T.m));
      const Mb = qrot(qconj(T.q), M), w = T.w;
      const Iw = [T.I[0] * w[0], T.I[1] * w[1], T.I[2] * w[2]], gyr = cross(w, Iw);
      T.w = [w[0] + h * (Mb[0] - gyr[0]) / T.I[0], w[1] + h * (Mb[1] - gyr[1]) / T.I[1], w[2] + h * (Mb[2] - gyr[2]) / T.I[2]];
      T.p = add(T.p, mul(T.v, h)); T.q = qint(T.q, T.w, h);
    }

    step(u) {
      const h = this.opts.h, c = this.c, R = this.R;
      this.u = u;
      const f = this.forces();
      // a force from outside this sim (the other robot in a match, src/match.js): world force and moment about the COG
      if (this.ext) { f.F = add(f.F, this.ext.F); f.M = add(f.M, this.ext.M); }
      if (c.arm) f.M = add(f.M, this.armStep(h, f.armTau));
      // chassis: semi-implicit Euler, the weapon's momentum carried in the rotation
      this.v = add(this.v, mul(f.F, h / R.m));
      const Mb = qrot(qconj(this.q), f.M), w = this.w, I = c.I;
      let H = v3(), Hdot = v3();
      if (c.weapon) { H = mul(c.waxis, c.weapon.I * this.ww); Hdot = mul(c.waxis, c.weapon.I * f.wdot); }
      for (let k = 0; k < c.ng; k++) {                   // the drive's spinning parts: about each group's axle
        const g = c.groups[k]; H = add(H, mul(g.ax, g.Jmom * this.wg[k])); Hdot = add(Hdot, mul(g.ax, g.Jmom * f.Tg[k] / g.J));
      }
      // I (w' - w) / h = M - w x I w - w' x H - dH/dt: the spinning parts' gyroscope taken at the new rate (implicit),
      // stable at any weapon speed (explicit, a fast blade's nutation grows by itself)
      const Iw = [I[0] * w[0], I[1] * w[1], I[2] * w[2]], gyr = cross(w, Iw);
      const rhs = [I[0] / h * w[0] + Mb[0] - gyr[0] - Hdot[0], I[1] / h * w[1] + Mb[1] - gyr[1] - Hdot[1], I[2] / h * w[2] + Mb[2] - gyr[2] - Hdot[2]];
      // (diag(I / h) - [H]x) w' = rhs, with [H]x the cross-product matrix (w' x H = -[H]x w')
      const A = [[I[0] / h, H[2], -H[1]], [-H[2], I[1] / h, H[0]], [H[1], -H[0], I[2] / h]];
      this.w = solve3(A, rhs);
      this.p = add(this.p, mul(this.v, h));
      this.q = qint(this.q, this.w, h);
      for (let k = 0; k < c.ng; k++) this.wg[k] += h * f.Tg[k] / c.groups[k].J;
      if (c.weapon) { this.ww += h * f.wdot; if (!c.wrev) this.ww = Math.max(0, this.ww); this.wangle += this.ww * h; }
      if (c.weapon) this.floorTeeth(h);
      if (this.tg) { this.targetStep(h, f.tgF); if (c.weapon) this.weaponHit(); }
      this.charge += f.Ib * h; this.t += h;
      this.dg = f;
    }

    // a spinning weapon's teeth on the floor. A tilted blade's circle dips below the floor near its lowest point, and
    // each tooth reaches the floor there moving down (tip speed x the tilt): it strikes, once per pass, an impulse as a
    // tooth on a face (toothPush's rules: restitution bite_e, sliding grip tooth_mu, steel on steel; the floor does not
    // move). The blade slows by the strike's push along the tooth; the chassis takes the rest (as a hit). Before, the
    // spinning circle rested on the floor as a smooth ring whose friction drove the robot like a powered wheel: with the
    // weapon on, an undercutter landing tipped rode its blade for seconds, where real ones are flat in 0.4 s (p50,
    // roborcv video, 23 throws of 3 lb horizontal-blade robots)
    floorTeeth(h) {
      const c = this.c, W = c.weapon, ws = Math.abs(this.ww);
      if (ws < 60 || this.p[2] > c.reach) return;
      const sg = this.ww < 0 ? -1 : 1, q = this.q, a = qrot(q, c.waxis), as = mul(a, sg), cw = add(this.p, qrot(q, c.wc));
      const dn = [a[0] * a[2], a[1] * a[2], -1 + a[2] * a[2]], st = norm(dn);   // down, in the blade's plane; |dn| = sin tilt
      if (st < 0.02) return;                               // lying flat: the blade's face, not its teeth (rim points)
      const dl = mul(dn, 1 / st), r = W.radius, low = cw[2] - r * st - (W.thick / 2) * Math.abs(a[2]);
      if (low >= 0) return;
      const ph0 = Math.acos(Math.max(-1, 1 + low / (r * st)));            // where a tooth comes into the floor
      const tl = cross(as, dl);                                           // a tooth's way at the lowest point
      const e1 = qrot(q, [1, 0, 0]), e2 = cross(a, e1), n = Math.max(W.teeth, 1);
      for (let k = 0; k < n; k++) {
        const al = this.wangle + 2 * Math.PI * k / n, u = add(mul(e1, Math.cos(al)), mul(e2, Math.sin(al)));
        const ph = Math.atan2(dot(cross(dl, u), as), dot(dl, u));          // the tooth's angle past the lowest point
        if (!(ph >= -ph0 && ph - ws * h < -ph0)) continue;                // it reaches the floor this step
        const tp = add(cw, add(mul(dl, r * Math.cos(ph0)), mul(tl, -r * Math.sin(ph0))));
        const rad = sub(tp, cw), rr = norm(rad), tdir = mul(cross(as, rad), 1 / rr);
        const rA = sub(tp, this.p), vt = add(add(this.v, cross(qrot(q, this.w), rA)), mul(tdir, ws * rr));
        const rc = sub(cw, this.p), moOf = e => { const mt = cross(sub(tp, cw), e); return add(cross(rc, e), sub(mt, mul(a, dot(mt, a)))); };
        // the tooth's tip strikes alone: steel on the steel floor is over in tens of microseconds, well inside even the
        // bar's stiff in-plane bending period (a 95 mm, 25 mm deep steel bar: about 2.3 kHz, 0.44 ms), so the tip's
        // mass (tipFlex's m_tip) is in series with the robot in every direction, not only along the axle as against
        // armour, which crushes over about a millisecond. Rigid, a 3 lb bar's tip struck the floor hard enough to throw
        // the robot over a metre. A ring (a hoop) is closed and stiff in its own plane: its tooth does not bend away from
        // the rest of it, so the whole ring is behind the strike. As a bar, a tipped-over Whopper's hoop only bounced on the
        // floor, where the real one rights itself by spinning up (owner: chaos self-righting, intended). A disc is a solid
        // plate, as stiff in its own plane as the hoop: Whopper's weapon, made a disc (owner: not a ring), struck as a bar
        // and lay upside down for good
        const mTip = (W.shape === "ring" || W.shape === "disc" ? 1 : 0.36) * W.I / (r * r);
        const kOf = e => { const b = qrot(qconj(q), moOf(e)), g = qrot(qconj(q), cross(rA, e));
          return 1 / mTip + 1 / this.R.m + Math.max(0, b[0] * g[0] / c.I[0] + b[1] * g[1] / c.I[1] + b[2] * g[2] / c.I[2]) + (rr * dot(e, tdir)) ** 2 / W.I; };
        // and a tooth takes no more of the blade's energy off the floor than off armour (hit_take, as weaponHit): uncapped, a
        // tooth on a blade upended by a landing struck like a vertical spinner and threw the robot at 5 to 7 m/s
        const take = W.hit_take !== undefined ? W.hit_take : 0.5, Jmax = W.I * ws * (1 - Math.sqrt(Math.max(0, 1 - take))) / rr;
        const { Jv } = toothPush(Object.assign({}, W, { catch_k: 1e9 }), vt, [0, 0, 1], kOf, tdir, Jmax, r, v3(), 1, 1);
        if (!Jv) continue;
        this.ww = sg * Math.max(0, ws - dot(Jv, tdir) * rr / W.I);
        this.v = sub(this.v, mul(Jv, 1 / this.R.m));
        const dA = qrot(qconj(q), moOf(Jv)); this.w = [this.w[0] - dA[0] / c.I[0], this.w[1] - dA[1] / c.I[1], this.w[2] - dA[2] / c.I[2]];
        this.floorReact(this.v, this.w, q, this.R.m, c.I, this.groundPoints());
        this.floorStrikes = (this.floorStrikes || 0) + 1;
      }
    }

    // a tooth on the target: an impulse along the tooth's motion, once per tooth
    weaponHit() {
      const c = this.c, W = c.weapon, T = this.tg, R = this.R;
      const sg = this.ww < 0 ? -1 : 1, ws = Math.abs(this.ww);   // spin sense (a reversed weapon runs backwards) and speed
      if (ws < 5) return;
      const period = 2 * Math.PI / Math.max(W.teeth, 1);
      if (Math.abs(this.wangle - this.lastBite) < period) return;
      const q = this.q, cw = add(this.p, qrot(q, c.wc)), a = qrot(q, c.waxis);
      // the target point nearest the weapon centre (box clamp in its own frame)
      const l = qrot(qconj(T.q), sub(cw, T.p)), cl = [Math.max(-T.a / 2, Math.min(T.a / 2, l[0])), Math.max(-T.b / 2, Math.min(T.b / 2, l[1])), Math.max(-T.c / 2, Math.min(T.c / 2, l[2]))];
      const q0 = add(T.p, qrot(T.q, cl)), d = sub(q0, cw), ax = dot(d, a), rad0 = sub(d, mul(a, ax)), r0 = norm(rad0);
      if (Math.abs(ax) > W.thick / 2 + 0.004 || r0 > W.radius || r0 < 0.25 * W.radius) return;
      // a fresh contact: the teeth are at a random point of their turn, so the first one arrives up to a tooth's period
      // later (and the box is deeper in by then: the bite)
      if (Math.abs(this.wangle - this.lastBite) > 2 * period) { this.lastBite = this.wangle - sg * period * (1 - this.rand()); return; }
      // the box's outward normal at a point outside it (null inside): a face's, or out of the edge or corner it is past
      const hb = [T.a / 2, T.b / 2, T.c / 2];
      const outN = p => { const l = qrot(qconj(T.q), sub(p, T.p)), e = l.map((x, k) => Math.abs(x) > hb[k] ? x - Math.sign(x) * hb[k] : 0), m = norm(e);
        return m > 0 ? qrot(T.q, mul(e, 1 / m)) : null; };
      const { pe: qp, n } = toothEntry(this.c.weapon, cw, a, rad0, r0, sg, ax, this.wangle, outN);
      const rad = sub(sub(qp, cw), mul(a, dot(sub(qp, cw), a))), rr = norm(rad);
      const tdir = mul(cross(a, rad), sg / rr);          // where the tooth is going there
      const rR = sub(qp, this.p), vR = add(this.v, cross(qrot(q, this.w), rR));
      // the box turns with hit_lever of the tooth's sideways offset from its centre (as a struck robot: match.js)
      const lev = W.hit_lever !== undefined ? W.hit_lever : 1, rT0 = sub(qp, T.p), rT = mul(rT0, lev);
      const vT = add(T.v, cross(qrot(T.q, T.w), rT));
      // the tooth's speed against the box there, and how hard each body resists a push along a direction (inverse
      // effective mass): the box, the blade (it only turns: what the push does about its axle), the robot behind the bearing
      const vrel = sub(add(mul(tdir, ws * rr), vR), vT);
      const invI = (Ib, Iq, r, e) => { const rb = qrot(qconj(Iq), cross(r, e)); return rb[0] * rb[0] / Ib[0] + rb[1] * rb[1] / Ib[1] + rb[2] * rb[2] / Ib[2]; };
      // the robot: the push at the bearing and the moment the blade does not take (moOf, as applied below), and how fast
      // they move the tooth along e (the bearing's lever alone read it several times too stiff to a push along the axle: match.js)
      const rc0 = sub(cw, this.p), moOf = e => { const mt = cross(sub(qp, cw), e); return add(cross(rc0, e), sub(mt, mul(a, dot(mt, a)))); };
      const kR = e => { const b = qrot(qconj(q), moOf(e)), g = qrot(qconj(q), cross(rR, e)); return Math.max(0, b[0] * g[0] / c.I[0] + b[1] * g[1] / c.I[1] + b[2] * g[2] / c.I[2]); };
      const kOf = e => 1 / T.m + invI(T.I, T.q, rT, e) + (rr * dot(e, tdir)) ** 2 / W.I + 1 / R.m + kR(e) + tipFlex(W, a, e);
      // a rigid point impulse stops the blade dead on a solid hit (its tip is far lighter than the target), but real
      // armour crushes and the tooth bites only a few mm, so a blade keeps part of its speed: cap the energy one hit
      // can take (hit_take, a fraction, fitted per class), as the most the impulse may push back along the tooth
      const take = W.hit_take !== undefined ? W.hit_take : 0.5;
      const Jmax = W.I * ws * (1 - Math.sqrt(Math.max(0, 1 - take))) / rr;
      const { Jv, caught } = toothPush(W, vrel, n, kOf, tdir, Jmax, r0, sub(this.v, T.v), period / ws, this.opts.catchAll ? 0 : this.rand());
      if (!Jv) return;
      const Jt = dot(Jv, tdir);                          // its part along the tooth slows the blade
      // the target
      T.v = add(T.v, mul(Jv, 1 / T.m));
      const dL = qrot(qconj(T.q), cross(rT, Jv)); T.w = [T.w[0] + dL[0] / T.I[0], T.w[1] + dL[1] / T.I[1], T.w[2] + dL[2] / T.I[2]];
      // the blade slows; the robot is kicked back at the bearing
      const E0 = 0.5 * W.I * this.ww * this.ww;
      this.ww = sg * Math.max(0, ws - Jt * rr / W.I);       // the moment the box does not take is not passed on (match.js)
      this.v = sub(this.v, mul(Jv, 1 / R.m));
      // the robot takes the rest of the angular impulse: at the bearing, and the part of the tooth's moment that is not
      // about the blade's axle (the blade can only spin, so that part goes into the chassis)
      const mo = moOf(Jv);
      const mb = qrot(qconj(q), mo); this.w = [this.w[0] - mb[0] / c.I[0], this.w[1] - mb[1] / c.I[1], this.w[2] - mb[2] / c.I[2]];
      // the floor pushes back during the hit, not after it: without this the impulse rolled the robot (and the
      // box) straight into its soft tire springs, which threw it into the air on the rebound
      this.floorReact(this.v, this.w, q, R.m, c.I, this.groundPoints());
      this.floorReact(T.v, T.w, T.q, T.m, T.I, this.boxGroundPoints());
      this.lastBite = this.wangle;
      const dE = E0 - 0.5 * W.I * this.ww * this.ww;
      this.hits.push({ t: this.t, J: norm(Jv), Jz: Jv[2], caught, dE, x: qp[0], y: qp[1], z: qp[2], vtip: ws * rr });
      if (this.hits.length > 50) this.hits.shift();
    }

    rand() { let t = (this.rs = (this.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

    // the robot's points on (or within 2 mm of) the floor: {r: offset from the COG, mu, ax: a wheel's axle (it rolls
    // freely the other way)}
    groundPoints() {
      const c = this.c, R = this.R, q = this.q, p = this.p, out = [];
      const near = (r, mu, ax) => { if (p[2] + r[2] < 0.002) out.push({ r, mu, ax }); };
      for (const wh of c.wheels) {
        const axle = qrot(q, wh.ax); let d = [axle[0] * axle[2], axle[1] * axle[2], -1 + axle[2] * axle[2]]; const dn = norm(d);
        if (dn > 0.05) near(add(qrot(q, wh.c), mul(d, wh.r / dn)), R.tire.mus, axle);
      }
      for (const sk of c.skids) near(qrot(q, sk.p), sk.mus, null);
      for (const r0 of c.hull) near(qrot(q, r0), this.opts.mu_body, null);
      return out;
    }
    boxGroundPoints() {
      const T = this.tg, out = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const r = qrot(T.q, [sx * T.a / 2, sy * T.b / 2, sz * T.c / 2]); if (T.p[2] + r[2] < 0.002) out.push({ r, mu: T.mu, ax: null });
      }
      return out;
    }
    // the floor during a hit: inelastic normal impulses where the hit would drive a point into the floor, and friction
    // impulses (at most mu times the normal one) against the sliding the hit gives each point (sequential impulses).
    // v is the world velocity, w the body-frame angular velocity, I the body-frame principal inertias; both change.
    floorReact(v, w, q, m, I, pts) {
      if (!pts.length) return;
      const n = pts.length, Pn = new Float64Array(n), Pt = pts.map(() => [0, 0]);
      const vel = r => { const W = qrot(q, w); return add(v, cross(W, r)); };
      const push = (r, dir, P) => {                       // impulse P along world dir at offset r
        for (let k = 0; k < 3; k++) v[k] += dir[k] * P / m;
        const b = qrot(qconj(q), cross(r, dir)); for (let k = 0; k < 3; k++) w[k] += b[k] * P / I[k];
      };
      const kOf = (r, dir) => { const b = qrot(qconj(q), cross(r, dir)); return 1 / m + b[0] * b[0] / I[0] + b[1] * b[1] / I[1] + b[2] * b[2] / I[2]; };
      const ez = [0, 0, 1];
      const tdirs = pts.map(pt => pt.ax ? [[pt.ax[0], pt.ax[1], 0]] : [[1, 0, 0], [0, 1, 0]]);
      for (let it = 0; it < 40; it++) {
        let worst = 0;
        for (let i = 0; i < n; i++) {
          const pt = pts[i];
          // normal: the floor only pushes
          let vz = vel(pt.r)[2], dP = -vz / kOf(pt.r, ez); if (Pn[i] + dP < 0) dP = -Pn[i];
          if (dP) { Pn[i] += dP; push(pt.r, ez, dP); worst = Math.max(worst, Math.abs(vz)); }
          // friction, bounded by mu times this point's normal impulse
          for (let a = 0; a < tdirs[i].length; a++) {
            let t = tdirs[i][a]; const tn = Math.hypot(t[0], t[1]); if (tn < 1e-6) continue; t = [t[0] / tn, t[1] / tn, 0];
            const vt = dot(vel(pt.r), t), lim = pt.mu * Pn[i];
            let target = Pt[i][a] - vt / kOf(pt.r, t); target = Math.max(-lim, Math.min(lim, target));
            const d = target - Pt[i][a]; if (d) { Pt[i][a] = target; push(pt.r, t, d); }
          }
        }
        if (worst < 1e-4) break;
      }
    }

    get state() {
      const q = this.q, R = this.R, c = this.c, f = this.dg || {};
      const fwd = qrot(q, [1, 0, 0]), up = qrot(q, [0, 0, 1]);
      const ref = sub(this.p, qrot(q, [R.cog.x, R.cog.y, R.cog.h]));
      return {
        t: this.t, x: ref[0], y: ref[1], z: ref[2], xcog: this.p[0], ycog: this.p[1], zcog: this.p[2], q: this.q.slice(),
        psi: Math.atan2(fwd[1], fwd[0]), pitch: Math.asin(Math.max(-1, Math.min(1, -fwd[2]))), roll: Math.atan2(qrot(q, [0, 1, 0])[2], up[2]),
        upsideDown: up[2] < 0, vx: this.v[0], vy: this.v[1], vz: this.v[2], speed: Math.hypot(this.v[0], this.v[1]), vfwd: fwd[0] * this.v[0] + fwd[1] * this.v[1],
        r: qrot(q, this.w)[2], groups: Array.from(this.wg), ww: this.ww, wangle: this.wangle, arm: c.arm ? this.arm : null,
        uL: this.u.L, uR: this.u.R, uW: this.u.W, mAh: this.charge / 3.6, vbus: f.vbus, Ib: f.Ib,
        wheels: f.wheels || [], skidN: f.skidN || [], target: this.tg, bodyHit: f.bodyHit,
      };
    }
    kinetic() {
      const c = this.c, R = this.R, w = this.w;
      let ke = 0.5 * R.m * dot(this.v, this.v) + 0.5 * (c.I[0] * w[0] * w[0] + c.I[1] * w[1] * w[1] + c.I[2] * w[2] * w[2]);
      c.groups.forEach((g, k) => { ke += 0.5 * g.J * this.wg[k] ** 2; });
      if (c.weapon) ke += 0.5 * c.weapon.I * this.ww * this.ww;
      return ke;
    }
  }
  function solve3(A, b) {                               // Cramer's rule, 3 x 3
    const d = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
    const col = (k) => A.map((r, i) => r.map((v, j) => (j === k ? b[i] : v)));
    const det = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    return [det(col(0)) / d, det(col(1)) / d, det(col(2)) / d];
  }
  function insidePoly(px, py, Q) {                      // counter-clockwise convex polygon: [depth, nx, ny] or null
    let best = Infinity, bn = null;
    for (let i = 0; i < Q.length; i++) {
      const a = Q[i], b = Q[(i + 1) % Q.length];
      let ex = b[0] - a[0], ey = b[1] - a[1]; const L = Math.hypot(ex, ey) || 1e-12; ex /= L; ey /= L;
      const nx = ey, ny = -ex, d = (px - a[0]) * nx + (py - a[1]) * ny;
      if (d > 0) return null;
      if (-d < best) { best = -d; bn = [nx, ny]; }
    }
    return [best, bn[0], bn[1]];
  }

  const api = { toothEntry, toothPush, tipFlex, Sim, compile, tireMu, motorCurrent, qrot, qmul, qconj, qyaw };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.physics = api; }
})(typeof window !== "undefined" ? window : globalThis);
