/* node tests/test3d.js : the 3D engine against REDblocks' 3D Flapjack model (claude/flapjack-drive-redblocks.md). */
"use strict";
const P = require("../src/physics.js"), B = require("../src/robots.js");
// stock robots plus the archetypes the physics was tested on (tests/fixtures.js)
const PR = Object.assign({}, B.PRESETS, require("./fixtures.js"));
let fails = 0, n = 0;
function check(ok, what, got) { n++; if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); }
const near = (a, b, rel) => Math.abs(a - b) <= rel * Math.abs(b);
const clone = o => JSON.parse(JSON.stringify(o));
function flapjack(weapon) {                    // as the REDblocks 3D model had it: 18.5 V, 50 mohm, no weapon
  const S = clone(PR.flapjack); S.battery = { cells: 5, mAh: 650, R_mohm: 50 }; S.drive.drive_V = 0;
  S.cog.x = 65; S.skids[0].x = 100; S.weapon.x = 100;    // the CAD as that model had it (since: COG 63.7, skid 106.3,
  S.wheels.forEach(w => { w.y = Math.sign(w.y) * 90; }); S.body.pts = [[-45, 60], [-45, -60], [70, -60], [125, 0], [70, 60]];   // track 208, wider body)
  if (!weapon) S.weapon = { type: "none" };
  return S;
}
function sim(S, opts) {
  const s = new P.Sim(B.build(S), Object.assign({ arena: 0 }, opts || {})); s.reset({ x: 0, y: 0, psi: 0 });
  for (let i = 0; i < 4000; i++) s.step({ L: 0, R: 0, W: 0 });        // settle on the contacts
  s.t0 = s.t; return s;
}
const run = (s, T, cmd, each) => { while (s.t - s.t0 < T) { s.step(cmd(s.t - s.t0)); if (each) each(s); } };

{ // launch
  const s = sim(flapjack()), x0 = s.p[0]; let t8 = null, t1 = null, apk = 0, vmin = 99, shareSum = 0, shareN = 0, shareEarly = 0, v0 = 0;
  run(s, 2.05, () => ({ L: 1, R: 1, W: 0 }), q => {
    const d = q.p[0] - x0; if (!t1 && d >= 1) t1 = q.t - q.t0; if (!t8 && d >= 2.4384) t8 = q.t - q.t0;
    const a = (q.v[0] - v0) / q.opts.h; v0 = q.v[0]; apk = Math.max(apk, a);
    vmin = Math.min(vmin, q.dg.vbus); const w = q.dg.wheels, tt = q.t - q.t0;
    if (tt > 0.005 && tt < 0.05) { shareSum += (w[0].N + w[1].N) / (1.361 * 9.81); shareN++; } shareEarly = shareSum / Math.max(shareN, 1);
  });
  check(near(t8, 0.805, 0.01), "launch: 8 ft in 0.805 s (REDblocks 3D)", t8.toFixed(3));
  check(near(t1, 0.467, 0.02), "launch: 1 m in 0.467 s", t1.toFixed(3));
  check(near(shareEarly, 0.74, 0.08), "launch: the gearbox reaction lifts the nose: 74 % on the wheels as they spin up (5 to 50 ms)", (100 * shareEarly).toFixed(0) + " %");
  check(near(s.v[0], 4.275, 0.002), "launch: top speed 4.275 m/s", s.v[0].toFixed(3));
  check(near(vmin, 16.50, 0.005), "launch: bus sags to 16.50 V", vmin.toFixed(2));
}
{ // point turn
  const s = sim(flapjack()); let psi = 0, last = 0, t90 = null, t180 = null, t360 = null, rpk = 0;
  run(s, 1.0, () => ({ L: -1, R: 1, W: 0 }), q => {
    const st = q.state; let d = st.psi - last; if (d < -Math.PI) d += 2 * Math.PI; if (d > Math.PI) d -= 2 * Math.PI; psi += d; last = st.psi;
    const t = q.t - q.t0; if (!t90 && psi >= Math.PI / 2) t90 = t; if (!t180 && psi >= Math.PI) t180 = t; if (!t360 && psi >= 2 * Math.PI) t360 = t;
    rpk = Math.max(rpk, st.r * 180 / Math.PI);
  });
  check(near(t90, 0.175, 0.03) && near(t180, 0.253, 0.03) && near(t360, 0.379, 0.03), "point turn: 90 / 180 / 360 deg in 0.175 / 0.253 / 0.379 s", [t90, t180, t360].map(v => v.toFixed(3)).join(" / "));
  check(near(rpk, 1692, 0.03), "point turn: peak 1692 deg/s", rpk.toFixed(0));
}
{ // drag-brake stop from top speed
  const s = sim(flapjack()); run(s, 2.0, () => ({ L: 1, R: 1, W: 0 }));
  const x0 = s.p[0], t0 = s.t; let tstop = null;
  while (s.t - t0 < 2.0) { s.step({ L: 0, R: 0, W: 0 }); if (!tstop && s.v[0] < 0.02) tstop = s.t - t0; }
  check(near(tstop, 0.83, 0.08) && near(s.p[0] - x0, 1.80, 0.08), "drag-brake stop: 0.83 s, 1.80 m", `${tstop.toFixed(2)} s, ${(s.p[0] - x0).toFixed(2)} m`);
}
{ // weapon spin-up reaction: 0.955 N m s over 1 s with the brake holding (REDblocks: 21 deg)
  const S = flapjack(true); S.weapon.esc_A = 31.3; S.weapon.rpm_cap = 0;
  const s = sim(S); run(s, 1.0, t => ({ L: 0, R: 0, W: 1 }));
  const yaw = s.state.psi * 180 / Math.PI;
  check(yaw < 0 && Math.abs(yaw) > 12 && Math.abs(yaw) < 32, "spin-up yaw against the blade, brake on: about -21 deg", yaw.toFixed(1) + " deg");
}
{ // vertical spinner: turning at speed tips it (gyro); spin-up dips the nose
  const s = sim(clone(PR.vertical)); run(s, 2.5, () => ({ L: 0, R: 0, W: 1 }));
  const rpm = s.ww * 30 / Math.PI, pitch0 = s.state.pitch;
  let maxRoll = 0, maxPitch = 0; const t1 = s.t;
  while (s.t - t1 < 0.6) { s.step({ L: -0.6, R: 0.6, W: 1 }); const st = s.state; maxRoll = Math.max(maxRoll, Math.abs(st.roll)); maxPitch = Math.max(maxPitch, Math.abs(st.pitch - pitch0)); }
  check(rpm > 5000, "vertical spinner spins up", rpm.toFixed(0) + " rpm");
  check(maxRoll * 57.3 > 5 || maxPitch * 57.3 > 5, "turning with it spinning tilts the robot (gyro)", `roll ${(maxRoll * 57.3).toFixed(1)} deg, pitch ${(maxPitch * 57.3).toFixed(1)} deg`);
}
{ // a vertical spinner throws the target up
  const S = clone(PR.vertical), R = B.build(S);
  const s = new P.Sim(R, { arena: 0, target: { x: 0.3, y: 0, psi: 0, m: 1.36, a: 0.12, b: 0.12, c: 0.06, mu: 0.3 } });
  s.reset({ x: 0, y: 0, psi: 0 }); s.ww = 1500;
  let zmax = 0; for (let i = 0; i < 40000; i++) { s.step({ L: 0.4, R: 0.4, W: 1 }); zmax = Math.max(zmax, s.tg.p[2]); }
  check(s.hits.length > 0 && zmax > 0.1, "a vertical hit launches the target", `${s.hits.length} hits, ${s.hits.length ? s.hits[0].dE.toFixed(0) : 0} J first, target up to ${(zmax * 1000).toFixed(0)} mm`);
}
{ // energy: what the robot holds never exceeds what the battery gave (flooring it while spinning up)
  const s = sim(clone(PR.flapjack)); const E0 = s.kinetic() + 1.361 * 9.81 * s.p[2]; let Ein = 0, worst = -1e9;
  run(s, 1.0, () => ({ L: 1, R: 0.7, W: 1 }), q => { Ein += q.dg.vbus * q.dg.Ib * q.opts.h; worst = Math.max(worst, q.kinetic() + 1.361 * 9.81 * q.p[2] - E0 - Ein); });
  check(worst < 0.01, "energy: never more than the battery delivered", `margin ${(-worst).toFixed(2)} J`);
}
{ // every preset: spin up standing (3 s), then drive an arc with the weapon on: it stays on its wheels
  for (const k of Object.keys(PR)) {
    const s = sim(clone(PR[k])); run(s, 3.0, () => ({ L: 0, R: 0, W: 1 }));
    let tilt = 0; const t1 = s.t;
    while (s.t - t1 < 1.5) { s.step({ L: 0.7, R: 0.45, W: 1 }); const st = s.state; tilt = Math.max(tilt, Math.abs(st.roll), Math.abs(st.pitch)); }
    const st = s.state;
    check(isFinite(st.x) && !st.upsideDown && tilt * 57.3 < 45, `preset ${k}: spun up, then an arc`, `speed ${st.speed.toFixed(2)} m/s, weapon ${(st.ww * 30 / Math.PI).toFixed(0)} rpm, most tilt ${(tilt * 57.3).toFixed(1)} deg`);
  }
}
// driven into a wall, every upright bot backs away again (wheels near a wall once grounded on hard rim points)
for (const k of ["flapjack", "vertical", "drum", "pusher4wd", "eggbeater"]) {
  const H = 2.4384 / 2, R = B.build(clone(PR[k])), s = new P.Sim(R, { arena: 2.4384, ceiling: 1.22 });
  s.reset({ x: H - 0.4, y: 0, psi: 0 });
  for (let i = 0; i < 15000; i++) s.step({ L: 1, R: 1, W: 0 });
  const x0 = s.state.x, Nw = s.state.wheels.reduce((a, w) => a + w.N, 0);
  for (let i = 0; i < 5000; i++) s.step({ L: -1, R: -1, W: 0 });
  check(x0 - s.state.x > 0.15, `${k}: pinned on a wall, then backs off it`, `wheels carry ${Nw.toFixed(1)} N on the wall, backed ${((x0 - s.state.x) * 1000).toFixed(0)} mm in 0.5 s`);
}
// an undercutter's hit throws the target, not itself: the robot stays near the floor through the hit
for (const k of ["flapjack", "undercutter"]) for (const ang of [0, 20, -30]) {
  const R = B.build(clone(PR[k])), s = new P.Sim(R, { arena: 0, target: { x: 0.6, y: 0, psi: ang * Math.PI / 180, m: 1.36, a: 0.2, b: 0.2, c: 0.08, mu: 0.5 } });
  s.reset({ x: 0, y: 0, psi: 0 }); for (let i = 0; i < 25000; i++) s.step({ L: 0, R: 0, W: 1 });
  const E0 = 0.5 * R.weapon.I * s.ww * s.ww; let t0 = null, z = 0, Ek = 0;
  for (let i = 0; i < 20000 && (t0 === null || s.t - t0 < 0.03); i++) {
    s.step({ L: 0.6, R: 0.6, W: 1 });
    if (s.hits.length && t0 === null) { t0 = s.t; Ek = 0.5 * R.weapon.I * s.ww * s.ww; }
    if (t0 !== null) z = Math.max(z, s.state.zcog);
  }
  const lift = (z - R.cog.h) * 1000;
  // the first tooth takes no more than the hit size allows (hit_take, fitted per weight class to the measured hits).
  // Under 35 mm is near the floor: the undercutter fixture at -30 deg rides up 25 mm with the bare tooth lever, 31 with
  // the fitted one (hit_lever). It was 26 before the tooth's impulse counted how the attacker's recoil turn swings the
  // tooth into the face (match.js kA): the first tooth's push went from 6.7 to 7.3 N s
  check(t0 !== null && lift < 35 && Ek > 0.97 * (1 - R.weapon.hit_take) * E0, `${k} hits a box at ${ang} deg: stays down, the first tooth takes no more than its hit size`, `lifts ${lift.toFixed(0)} mm in 30 ms, first tooth leaves the blade ${(100 * Ek / E0).toFixed(0)} % of its energy (hit size ${(100 * R.weapon.hit_take).toFixed(0)} %)`);
}
// the ESC brake: switched off, the blade slows as real 3 lb weapons heard in fights do (80 to 40 % of their speed in
// 1.1 to 5.0 s, median 2.5 s), far faster than coasting
{
  const stopT = brake => { const S = clone(PR.flapjack); S.weapon.brake = brake; const R = B.build(S), s = new P.Sim(R, { arena: 0 });
    s.reset({ x: 0, y: 0, psi: 0 }); for (let i = 0; i < 20000; i++) s.step({ L: 0, R: 0, W: 1 });
    const w0 = s.ww, t0 = s.t; while (s.ww > 0.5 * w0 && s.t - t0 < 30) s.step({ L: 0, R: 0, W: 0 }); return s.t - t0; };
  const tb = stopT(true), tc = stopT(false);
  check(tb > 1.0 && tb < 5.0 && tc > 5 * tb, "the weapon ESC's brake halves the blade's speed in 1 to 5 s (real fights), far sooner than coasting", `${tb.toFixed(2)} s braked, ${tc.toFixed(1)} s coasting`);
}
// after a hit the driver lets go and the brake slows the blade: the robot is back flat within a second (the brake is
// as gentle as real weapons, so the blade's gyro holds it up a little longer)
for (const k of [0, 1, 4]) {
  const R = B.build(clone(PR.flapjack)), wall = k === 4;
  const s = new P.Sim(R, { arena: 2.4384, ceiling: 1.2, target: wall ? null : { x: 0, y: 0, psi: 0.3 * k, m: 1.361, a: 0.12, b: 0.12, c: 0.06, mu: 0.3 } });
  s.reset(wall ? { x: 0, y: 0.3, psi: Math.PI / 2 } : { x: -0.12 + 0.06 * k, y: -0.6, psi: Math.PI / 2 });
  for (let i = 0; i < 40000 && s.ww < 0.95 * 1257; i++) s.step({ L: 0, R: 0, W: 1 });
  const t1 = s.t; let first = null, calm = null, settled = null;
  for (let i = 0; i < 30000 && settled === null; i++) {
    const go = s.t > t1 + 0.1 && (first === null || s.t < first + 0.05) ? 0.6 : 0;
    if (first !== null && s.t > first + 0.03) s.tg = null;
    s.step({ L: go, R: go, W: first === null ? 1 : 0 });
    if (first === null && (s.hits.length || s.state.bodyHit)) first = s.t;
    if (first !== null) {
      const up = P.qrot(s.q, [0, 0, 1]), tilt = Math.acos(Math.min(1, up[2])) * 180 / Math.PI;
      if (s.state.z < 0.003 && tilt < 2) { if (calm === null) calm = s.t; if (s.t - calm > 0.2) settled = calm - first; } else calm = null;
    }
  }
  check(settled !== null && settled < 1.0, `Flapjack ${wall ? "into the wall" : "hits the box (" + k + ")"}, weapon let go: flat again`, settled === null ? "never" : `${settled.toFixed(2)} s`);
}
// ---- wheel toe: with the COG where the toed-in axles meet, a robot spins about its COG (Maximizer's trick)
{
  const spinDrift = toe => {
    // Flapjack's layout with the COG moved behind its axle, on a body reaching 45 mm behind it (Flapjack's own ends
    // 22 mm back, and with the COG that far back it sat on its back plate)
    const S = clone(PR.flapjack); S.wheels.forEach(w => { w.toe = toe; }); S.cog.x = -90 * Math.tan(10 * Math.PI / 180); S.moi_auto = true;
    S.body.pts = [[-45, 89], [-45, -89], [99, -89], [147, 0], [99, 89]];
    const s = new P.Sim(B.build(S), { arena: 0 }); s.reset({ x: 0, y: 0, psi: 0 });
    for (let i = 0; i < 3000; i++) s.step({ L: 0, R: 0, W: 0 });
    const x0 = s.state.xcog, y0 = s.state.ycog; let d = 0;
    for (let i = 0; i < 15000; i++) { s.step({ L: -0.3, R: 0.3, W: 0 }); if (i > 5000) d = Math.max(d, Math.hypot(s.state.xcog - x0, s.state.ycog - y0)); }
    return d;
  };
  const d0 = spinDrift(0), d10 = spinDrift(10);
  check(d10 < 0.7 * d0, "wheel toe 10° with the COG where the axles meet: spinning in place, the COG wanders far less", `${(d10 * 1000).toFixed(1)} mm vs ${(d0 * 1000).toFixed(1)} mm without toe`);
}
// ---- a reversible weapon: a bidirectional ESC runs it backwards on a negative stick; a one-way ESC cannot
{
  const spin = rev => { const S = clone(PR.pinevictus); S.weapon.reverse = rev; const s = new P.Sim(B.build(S), { arena: 0 }); s.reset({ x: 0, y: 0, psi: 0 });
    for (let i = 0; i < 15000; i++) s.step({ L: 0, R: 0, W: -1 }); return s.ww * 30 / Math.PI; };
  const r1 = spin(true), r0 = spin(false);
  check(r1 < -5000 && Math.abs(r0) < 1, "negative weapon stick: a bidirectional ESC spins the beater backwards, a one-way ESC does not", `${r1.toFixed(0)} rpm vs ${r0.toFixed(0)} rpm`);
}
// upside down, a beater run the upright way strikes downward: the box is backed by the floor, so the tooth throws the
// attacker up. Run backwards (as a driver with a reversible ESC does) it strikes upward again and the robot stays down
{
  const qx = [0, 1, 0, 0];                               // half a turn about the robot's long axis
  const hop = W => { const R = B.build(clone(PR.pinevictus)), s = new P.Sim(R, { arena: 0, target: { x: 0.35, y: 0, psi: 0, m: 1.36, a: 0.2, b: 0.2, c: 0.05, mu: 0.5 } });
    s.reset({ x: 0, y: 0, psi: 0 }); const q = s.q;
    s.q = [q[0] * qx[0] - q[1] * qx[1] - q[2] * qx[2] - q[3] * qx[3], q[0] * qx[1] + q[1] * qx[0] + q[2] * qx[3] - q[3] * qx[2],
           q[0] * qx[2] - q[1] * qx[3] + q[2] * qx[0] + q[3] * qx[1], q[0] * qx[3] + q[1] * qx[2] - q[2] * qx[1] + q[3] * qx[0]];
    s.p[2] = 0.06; for (let i = 0; i < 25000; i++) s.step({ L: 0, R: 0, W });          // land, spin up
    const z0 = s.state.zcog; let t0 = null, z = z0;
    for (let i = 0; i < 20000 && (t0 === null || s.t - t0 < 0.15); i++) {
      s.step({ L: -0.5, R: -0.5, W }); if (s.hits.length && t0 === null) t0 = s.t; if (t0 !== null) z = Math.max(z, s.state.zcog); }
    return { hit: t0 !== null, lift: (z - z0) * 1000 }; };
  const fwd = hop(1), back = hop(-1);
  check(fwd.hit && back.hit && back.lift < 15 && fwd.lift > 3 * Math.max(back.lift, 5), "upside down: the beater run backwards hits and stays down; run the upright way it throws itself up", `lifts ${back.lift.toFixed(0)} mm reversed, ${fwd.lift.toFixed(0)} mm the upright way, in 0.15 s`);
}
{ // one tooth's push (physics.js toothPush): a Coulomb contact with bite or glance
  const W = { radius: 0.05, bite_e: 0.3, tooth_mu: 0.1, catch_mu: 0.5, catch_k: 2.85 }, k1 = () => 1, n = [-1, 0, 0], big = 1e9;
  const push = (vrel, r0, dice, tdir, Jmax) => P.toothPush(W, vrel, n, k1, tdir || [1, 0, 0], Jmax || big, r0, [1, 0, 0], 0.002, dice);
  check(push([-1, 0, 0], 0.05, 0.5).Jv === null, "tooth: moving off the face, it does not hit");
  const head = push([2, 0, 0], 0.05, 0.99).Jv;
  check(near(head[0], 2.6, 1e-9) && head[1] === 0, "tooth: head-on, it stops the closing speed with restitution 0.3", head.map(x => x.toFixed(3)).join(", "));
  const gl = push([1, 30, 0], 0.05, 0.99), ca = push([1, 30, 0], 0.048, 0.99);   // no bite / the deepest bite (2 mm)
  check(!gl.caught && near(gl.Jv[1] / gl.Jv[0], 0.1, 1e-9), "tooth: a shallow bite glances, sliding with tooth_mu", (gl.Jv[1] / gl.Jv[0]).toFixed(3));
  check(ca.caught && near(ca.Jv[1] / ca.Jv[0], 0.5, 1e-9), "tooth: the deepest bite catches, gripping with catch_mu", (ca.Jv[1] / ca.Jv[0]).toFixed(3));
  const cap = push([1, 30, 0], 0.05, 0.99, [0, 1, 0], 0.1).Jv;
  check(near(cap[1], 0.1, 1e-9) && near(cap[1] / cap[0], 0.1, 1e-9), "tooth: the push back along the tooth is capped at Jmax, its direction kept", cap.map(x => x.toFixed(3)).join(", "));
  // where the tooth came in: a 50 mm blade whose circle reaches 30 mm past a flat face 20 mm from its axis
  const outN = p => p[0] > 0.02 ? null : [-1, 0, 0], e = P.toothEntry(W, [0, 0, 0], [0, 0, 1], [0.02, 0, 0], 0.02, 1, 0, 0, outN);
  check(Math.abs(e.pe[0] - 0.02) < 1e-4 && near(e.pe[1], -Math.sqrt(0.05 ** 2 - 0.02 ** 2), 1e-3) && e.n[0] === -1, "tooth: it enters where the tip's circle crosses the face, with that face's normal", e.pe.map(x => (1000 * x).toFixed(1)).join(", ") + " mm");
}
{ // many random hits: the same seed gives the same hits; most teeth glance, as roborcv measured
  const Dr = require("../src/drill.js"), R = () => B.build(clone(PR.pinevictus));
  const a = Dr.hits(R(), 3, 6, 7), b = Dr.hits(R(), 3, 6, 7);
  check(JSON.stringify(a) === JSON.stringify(b), "hits: the same seed gives the same hits");
  const h = Dr.hits(R(), 3, 24, 1);
  check(h.caught > 0.15 && h.caught < 0.45, "hits: most teeth glance (roborcv: 66 to 82 % of hits barely slow the blade)", `${(100 * (1 - h.caught)).toFixed(0)} % glance`);
}
{ // tipped onto its spinning blade, a robot falls flat: its tire stands on the tread's lower edge, not its middle
  const s = new P.Sim(B.build(clone(PR.flapjack)), { arena: 0 }); s.reset({ x: 0, y: 0, psi: 0 });
  for (let k = 0; k < 30000; k++) s.step({ L: 0, R: 0, W: 1 });            // the blade up to speed
  const t = 0.6, a = [Math.cos(t / 2), Math.sin(t / 2), 0, 0], q = s.q;     // roll it 34 degrees and drop it
  s.q = [a[0]*q[0]-a[1]*q[1]-a[2]*q[2]-a[3]*q[3], a[0]*q[1]+a[1]*q[0]+a[2]*q[3]-a[3]*q[2], a[0]*q[2]-a[1]*q[3]+a[2]*q[0]+a[3]*q[1], a[0]*q[3]+a[1]*q[2]-a[2]*q[1]+a[3]*q[0]];
  s.p[2] += 0.07; s.v = [0, 0, 0]; s.w = [0, 0, 0];
  let flat = null;
  for (let k = 1; k <= 50000 && flat === null; k++) { s.step({ L: 0, R: 0, W: 1 }); if (k > 2000 && P.qrot(s.q, [0, 0, 1])[2] > Math.cos(10 * Math.PI / 180)) flat = k / 1e4; }
  check(flat !== null, "edge: Flapjack tipped 34 degrees onto its spinning blade falls flat within 5 s (on a thin-disc tire it rode the edge for ever)", flat === null ? "still tipped" : flat.toFixed(2) + " s");
}
{ // Flapjack's back is rounded top to bottom (owner): stood on its tail, it falls back onto its wheels
  const s = new P.Sim(B.build(clone(PR.flapjack)), { arena: 0 }); s.reset({ x: 0, y: 0, psi: 0 });
  const a = -(Math.PI / 2 - 0.05) / 2, b = 0.03;                           // nose up, 3 degrees short of vertical, leaning a little
  const p = [Math.cos(a), 0, Math.sin(a), 0], r = [Math.cos(b), 0, 0, Math.sin(b)];
  s.q = [p[0]*r[0]-p[1]*r[1]-p[2]*r[2]-p[3]*r[3], p[0]*r[1]+p[1]*r[0]+p[2]*r[3]-p[3]*r[2], p[0]*r[2]-p[1]*r[3]+p[2]*r[0]+p[3]*r[1], p[0]*r[3]+p[1]*r[2]-p[2]*r[1]+p[3]*r[0]];
  s.p[2] = 0.14; s.v = [0, 0, 0]; s.w = [0, 0, 0];
  for (let k = 0; k < 30000; k++) s.step({ L: 0, R: 0, W: 0 });
  const up = P.qrot(s.q, [0, 0, 1])[2];
  check(up > 0.9, "tail: Flapjack stood on its rounded back falls onto its wheels within 3 s", `top axis z ${up.toFixed(2)}`);
}
{ // Pinevictus's sides are rounded top to bottom (owner): laid on its side, it rolls off (onto its wheels or its back)
  const s = new P.Sim(B.build(clone(PR.pinevictus)), { arena: 0 }); s.reset({ x: 0, y: 0, psi: 0 });
  const a = Math.PI / 4; s.q = [Math.cos(a), Math.sin(a), 0, 0]; s.p[2] = 0.11; s.v = [0, 0, 0]; s.w = [0, 0, 0];   // rolled 90 degrees
  for (let k = 0; k < 30000; k++) s.step({ L: 0, R: 0, W: 0 });
  const up = P.qrot(s.q, [0, 0, 1])[2];
  check(Math.abs(up) > 0.9, "side: Pinevictus laid on its rounded side rolls off it within 3 s", `top axis z ${up.toFixed(2)}`);
}
console.log(`\n${n - fails} of ${n} passed`);
process.exit(fails ? 1 : 0);
