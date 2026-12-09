/* RoborDriveSim AI opponent: a rule-based driver (no machine learning). It sees both robots, picks what to do from a
 * handful of states, and gives the same {L, R, W} sticks a person would, so its robot obeys the same motors, tires,
 * battery and gyro as yours.
 *
 * States (checked 100 times a second):
 *   spinup   a short reaction at the start, then weapon on
 *   approach chase the opponent, weapon first: it steers at a lead point (where the opponent will be, from its
 *            velocity) at its cruise speed. Until its weapon is up to speed it holds off at its standoff distance
 *   lineup   in range but not pointed at it: turn on the spot until the weapon faces it
 *   strike   drive in at its hit speed, steering at the lead point, until a tooth lands (or it misses, or 1.5 s)
 *   backoff  reverse away (weapon still toward the opponent) to the standoff distance, drifting off the walls
 *   wait     face the opponent; go again once the weapon has spun back up and its pause is over
 *   unstick  it is driving but not moving (a wall, a corner, the other robot): reverse out, turning toward the middle
 *   pin      (hammer saw) forks under the opponent: shove it on to a wall and hold it there, up to 8 s
 * Hammer saw (Sting Operation, u.A) drives as a control bot: in on the opponent's centre with the saw off and the arm
 * lying back, pin it, and only once it is held spin the saw up and chop (roborcv: the saw powered 29 % of a fight). The
 * chop: down at full stick, and once the arm has rested low for 0.12 s (on the floor or the opponent) it lifts for
 * 0.12 s and chops again, since a saw held down on a robot lifts its own front. Each bite flings the arm back up by itself.
 * Chaos self-righting (Pinevictus, Whopper, Sting Operation): tipped or upside down, it runs its weapon flat out and jabs
 * the drive forward and back (a hammer saw chops its arm) until it lands upright, then lets the weapon go and sits still
 * a moment before fighting on.
 *
 * Its knobs come from how the real robot drove in NHRL fights (roborcv's measurements, src/nhrl_data.js): its own
 * fights when roborcv has them, otherwise its class's pooled robots. See styleFor().
 * Browser: window.RDS.ai; node: module.exports.
 */
(function (root) {
  "use strict";
  const RDS = root.RDS || {};
  const P = RDS.physics || require("./physics.js");
  const F = RDS.follow || require("./follow.js");
  const D0 = () => RDS.nhrl || (typeof require !== "undefined" ? require("./nhrl_data.js") : null);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const FREE_M = { 3: 0.4, 12: 0.6, 30: 0.8 };            // roborcv's "apart" distance per class (metrics.js)
  const weightClass = m => (m <= 1.5 ? 3 : (m <= 6 ? 12 : 30));
  // robots that chaos self-right (owner, 2026-12-08): weapon flat out and the drive jabbing until it lands upright.
  // Sim test (6 tumbled starts, Pinevictus): weapon full forward and the drive jabbing forward / back every 0.4 s
  // righted it 6 of 6, in 1.1 to 3.9 s; the weapon alone or the jabs alone never did; reversed weapon 2 of 6
  // Whopper (owner, 2026-12-08): the same. Since 87a8aff (a ring's whole I/r² behind a floor strike) the weapon alone
  // rights both, more slowly than with the jabs (see cmd)
  // Sting Operation (a hammer saw; it replaced Usawgi, which righted this way): where it stays down, it chops its arm
  // (0.3 s down, 0.3 s up) with the saw spinning. Usawgi righted in 2 to 3 s; the saw alone, the arm alone or the jabs
  // never did (8 starts)
  const CHAOS_RIGHT = { pinevictus: true, whopper: true, stingoperation: true };

  // the driving style for robot S (a setup; R built from it), from roborcv's p5 / p50 / p95 across its fights.
  // level "typical": the median fight. "best": its best fights (p95 for speeds, turns, going first and driving in, p5 for
  // backing off), to see what the robot can do when driven well. Both aim as its median hit does: holding out for its
  // tightest hits (p5, 10 deg for Pinevictus) left the best driver lining up instead of hitting (owner, 2026-12-08)
  function styleFor(S, R, D, level) {
    D = D || D0();
    const wc = weightClass(R.m), robots = (D && D.robots) || {};
    let src = robots[S && (S.ai_style || S.nhrl)], pooled = false;   // ai_style: drive like another real robot
    if (!src) {                                          // not one of roborcv's robots: its class, a horizontal one if it can
      const same = Object.values(robots).filter(r => r.weight === wc);
      src = same.find(r => r.pooled) || same[0] || null; pooled = true;
    }
    const cls = (D && D.classes && D.classes[wc]) || {};
    const best = level === "best", hi = best ? 2 : 1, lo = best ? 0 : 1;
    const pick = (r, k, i, d) => (r && r[k] && r[k][i] !== null && r[k][i] !== undefined ? r[k][i] : d);
    const mid = (r, k, d) => pick(r, k, 1, d), up = (r, k, d) => pick(r, k, hi, d);
    const closing = up(src, "closing_share", 0.3), retreat = pick(src, "retreat_share", lo, 0.2);
    return {
      from: (src ? src.name + (pooled ? " (its class: not its own fights)" : "") : wc + " lb class") + (best ? ", best fights" : ", typical fight"),
      level: best ? "best" : "typical",
      cruise: up(src, "vtop", up(cls, "vtop", 1.5)),             // m/s: p90 of its speed while apart
      hitSpeed: Math.max(0.5, up(src, "hit_speed_p50", 0.8)),    // m/s: its median speed in the 0.2 s before a touch
      turn: up(src, "turn", up(cls, "turn", 4.5)),               // rad/s: p90 of its turn rate (cruising, aiming)
      turnMax: up(src, "turn99", up(cls, "turn99", 8)),          // rad/s: its best turns (lining up, striking)
      aggression: closing / (closing + retreat),                 // share of its to-and-fro that is toward the opponent
      backoff: retreat / closing,                                // how far it backs off for each bit it drives in
      initiative: up(src, "initiated_share", 0.5),               // share of hits it drove in: how soon it goes again
      aimTol: mid(src, "off_front_p50", 35) * Math.PI / 180,      // the opponent's median angle off its front at a hit
      wallShare: mid(src, "wall_share", 0.15),                   // time within 0.3 m of a wall: how much it avoids them
      spinup: mid(src, "spinup_t90", 1.0),                       // s to 90 % weapon speed (its videos)
      apart: FREE_M[wc],
    };
  }

  class Driver {
    // sim: this robot's Sim (in a Match); S: its setup (for its data); o: {level, knobs: overrides, reaction s,
    // weapon false}. Levels:
    //   typical  a median real driver: its median fight, 0.2 s to react (human reaction to what it sees)
    //   best     the best real drivers: its best fights (p95), 0.12 s to react
    //   peak     no human limits: it sees the opponent as it is now, decides every 10 ms, drives at full stick and turns
    //            as fast as the robot can; only the physics holds it back (motors, grip, gyro, its COG)
    //   insane   for now plays exactly as peak. No knob change beat peak (6994bb8, Pinevictus v a best-AI Flapjack,
    //            5 x 60 s, every hit counted, dealt / taken): peak 19.1 / 28.1 kJ (0.68); aim 12 deg, backing off as its
    //            typical fight and pouncing when the opponent's weapon is down 17.9 / 30.2 (0.59); those plus deciding
    //            every 5 ms and cruising at full speed 16.1 / 32.4 (0.50); coming round the side of the opponent's
    //            weapon landed a third as many hits. The pounce stays as a knob (k.pounce, off by default)
    constructor(sim, S, o) {
      const level = (o && o.level) || "typical";
      this.sim = sim; this.o = Object.assign({ reaction: { typical: 0.2, best: 0.12, peak: 0, insane: 0 }[level], weapon: true, level }, o || {});
      this.dtCmd = 0.01;
      const key = String((S && (S.base || S.nhrl || S.name)) || "").toLowerCase();
      this.chaosRight = !!(sim.c.weapon && CHAOS_RIGHT[key]);
      const R = sim.R, c = sim.c;
      this.k = styleFor(S, R, null, level === "typical" ? "typical" : "best");
      // its own limits, from its hardware: top speed (no load), a full-stick spin (a 0.5 s test spin), weapon speed
      const rw = Math.max(...R.wheels.map(w => w.r));
      this.vFull = R.drive.kv * Math.min(R.battery.V, R.drive.vmax || 1e9) * 2 * Math.PI / 60 / R.drive.G * rw;
      const t = new P.Sim(R, { arena: 0, ceiling: 0 }); t.reset({ x: 0, y: 0, psi: 0 });
      let r = 0; for (let i = 0; i < 5000; i++) { t.step({ L: -1, R: 1, W: 0 }); if (i >= 4000) r += Math.abs(t.w[2]) / 1000; }
      this.rFull = Math.max(r, 1);
      const W = c.weapon;
      this.wTop = W ? Math.min(W.motor.kv * R.battery.V * 2 * Math.PI / 60 / W.G, W.rpm_cap > 0 ? W.rpm_cap * Math.PI / 30 : Infinity) : 0;
      // which end leads (the weapon's), and how far the weapon reaches from the COG
      // (a hammer saw: where its saw lands at the bottom of the chop, in front: Sting Operation's rests lying back)
      const A = c.arm, wx = A ? A.piv[0] + A.len * Math.cos(A.lo) : W ? W.x - R.cog.x : 1, wy = A ? A.piv[1] : W ? W.y - R.cog.y : 0;
      this.hammer = !!A;
      this.wa = Math.atan2(wy, wx); this.wdir = Math.cos(this.wa) >= 0 ? 1 : -1;
      this.reachW = W ? Math.hypot(wx, wy) + W.radius : c.reach;
      // a hammer saw drives as a control bot (roborcv, 2026-12-09: 22 Sting Operation fights, its commentary): forks under
      // the opponent and shove it into a wall, then chop while it is held ("line up a pin and then a critical hit"). Its
      // saw runs a median 29 % of a fight: spin-ups start a median 0.76 m out (p10 0.44, p90 1.66) and it spins down
      // about 0.7 m out (p90 1.2), and only about 1.7 times a minute (43 in 10 fights): most of the time it shoves with
      // its forks, saw off. So it spins the saw only for the kill: once the opponent is held (see the end of cmd). A pin over 10 s costs
      // NHRL control points, so it lets go after pinMax s
      if (this.hammer) Object.assign(this.k, { sawOn: 0.8, sawHold: 1, sawOff: 1.2, pinSettle: 0.4, pinMax: 8, pinWall: 0.25 });
      // gyro: a spinning drum, beater or vertical disc loads one side as the robot turns. A light stick then only walks
      // it in a circle; full stick tips it onto its outer wheels and it turns (Pinevictus 3.8 rad/s, as in its fights).
      // So with that weapon up it turns in full-stick bursts. Its weapon-up rate: a test spin with the weapon at speed
      this.gyro = !!(W && W.type !== "horizontal");
      this.rUp = this.rFull;
      if (this.gyro) {
        const g = new P.Sim(R, { arena: 0, ceiling: 0 }); g.reset({ x: 0, y: 0, psi: 0 }); let ru = 0;
        for (let i = 0; i < 15000; i++) g.step({ L: 0, R: 0, W: 1 });
        for (let i = 0; i < 5000; i++) { g.step({ L: -1, R: 1, W: 1 }); if (i >= 2000) ru += Math.abs(g.w[2]) / 3000; }
        this.rUp = Math.max(ru, 0.5);
      }
      // spin-up twist: the weapon motor's reaction turns the robot, and driving uses up the tires' grip. A robot with
      // little grip on yaw (Flapjack: 60 % of its weight on a mu 0.2 skid, :3) turns 40 deg or more if it spins up
      // while moving (at 65 % on the skid, several turns), and far less with the sticks centred, so it holds the sticks
      // centred while the weapon speeds up. Test: spin the weapon up while driving straight at half stick; over 0.5 rad
      // (about 30 deg) of yaw means it twists (Flapjack 0.71, :3 2.3; Zenith 0.2, Pinevictus 0)
      this.twist = false;
      if (W) {
        const g = new P.Sim(R, { arena: 0, ceiling: 0 }); g.reset({ x: 0, y: 0, psi: 0 }); let yaw = 0;
        for (let i = 0; i < 3000; i++) g.step({ L: 0.5, R: 0.5, W: 0 });
        for (let i = 0; i < 5000; i++) { g.step({ L: 0.5, R: 0.5, W: 1 }); yaw += g.w[2] * 1e-4; }
        this.twist = Math.abs(yaw) > 0.5;
      }
      if (level === "peak" || level === "insane") Object.assign(this.k, {
        from: this.k.from.replace(", best fights", "") + ", peak: its hardware's limits", level: "peak",
        cruise: 0.95 * this.vFull, hitSpeed: Math.max(this.k.hitSpeed, 0.6 * this.vFull), turn: this.rFull, turnMax: this.rFull,
        aimTol: 15 * Math.PI / 180, initiative: 1 });
      if (level === "insane") Object.assign(this.k, {
        from: this.k.from.replace(", peak: its hardware's limits", ", insane: played to win"), level: "insane",
        pounce: false });
      Object.assign(this.k, this.o.knobs || {});
      this.fol = new F.Follower(null, 0.1, this.vFull, { ks: 2.2, kd: 0.06 });
      this.reset();
    }
    reset() {
      this.state = "spinup"; this.t0 = this.sim.t; this.tState = this.sim.t; this.tCmd = -1;
      this.u = { L: 0, R: 0, W: 0 }; this.seen = []; this.stuck = 0; this.lastHit = -1; this.wOn = null; this.wPrev = undefined; this.tEnd = undefined; this.tTip = undefined; this.tLand = undefined; this.righting = false; this.armLow = undefined; this.armLift = undefined; this.tSaw = undefined;
    }
    go(s) { this.state = s; this.tState = this.sim.t; this.stuck = 0; }

    // the sticks for this step; opp: the other robot's Sim. Decides every 10 ms and holds in between.
    cmd(opp) {
      const me = this.sim, t = me.t;
      if (t - this.tCmd < this.dtCmd - 1e-9) return this.u;
      this.tCmd = t;
      const st = me.state, k = this.k;
      // what it sees: the opponent as it was `reaction` s ago (a driver's reaction time)
      const os = opp.state; this.seen.push({ t, x: os.xcog, y: os.ycog, vx: os.vx, vy: os.vy });
      while (this.seen.length > 1 && this.seen[1].t <= t - this.o.reaction) this.seen.shift();
      const o = this.seen[0];
      const dx = o.x - st.xcog, dy = o.y - st.ycog, dist = Math.hypot(dx, dy);
      const lead = Math.min(0.5, dist / Math.max(k.cruise, 0.5));
      const ax = o.x + o.vx * lead, ay = o.y + o.vy * lead;                  // the lead point
      const toA = [ax - st.xcog, ay - st.ycog], dA = Math.hypot(toA[0], toA[1]) || 1e-9;
      const err = wrap(Math.atan2(toA[1], toA[0]) - st.psi - this.wa);       // weapon's heading off the lead point
      // ranges: the weapon touches at `contact`; it holds off and lines up at `standoff`
      const So = opp._solid || null, oppR = So ? Math.max(...So.poly.map(p => Math.hypot(p[0], p[1]))) * 0.8 : 0.1;
      const contact = this.reachW + oppR, standoff = contact + k.apart * Math.max(0.5, k.backoff);
      // the weapon: on after the reaction. A hit's energy goes with rpm squared, so it is ready once it holds enough of
      // its top energy: 80 % for a peak driver, less for an eager real one (about 60 % at typical aggression). After a
      // hit or a stop it is useless for about its spin-up time (t90), and it holds off meanwhile
      // Upside down, a drum or beater on a reversible ESC runs backwards (wsg -1), so its teeth still strike up and
      // away rather than down into a floor-backed opponent, which threw the attacker over (as the app does for you)
      const W = me.c.weapon, eFrac = k.eFrac !== undefined ? k.eFrac : k.level === "peak" || k.level === "insane" ? 0.8 : 0.8 - 0.3 * k.aggression;
      // insane pounces when the opponent's weapon is under 40 % of its top speed: ready at 35 % of its own top energy
      const oW = opp.c.weapon, oR = opp.R;
      if (this.oTop === undefined) this.oTop = oW ? Math.min(oW.motor.kv * oR.battery.V * 2 * Math.PI / 60 / oW.G, oW.rpm_cap > 0 ? oW.rpm_cap * Math.PI / 30 : Infinity) : 0;
      const pounce = k.level === "insane" && k.pounce !== false && !!oW && Math.abs(opp.ww) < 0.4 * this.oTop;
      const wsg = st.upsideDown && me.c.wrev && W && W.type !== "horizontal" ? -1 : 1, wNow = me.ww * wsg;
      const ready = !W || !this.o.weapon || this.hammer || wNow >= Math.sqrt(pounce ? 0.35 : eFrac) * this.wTop
        || (this.wOn !== null && t - this.wOn > 2 * k.spinup && wNow > 0.4 * this.wTop);
      const hitNow = me.hits.length && me.hits[me.hits.length - 1].t > this.lastHit ? me.hits[me.hits.length - 1].t : null;
      if (hitNow) this.lastHit = hitNow;
      const inS = t - this.tState;
      // steering caps from its turn rates: cruising, and its best turns when aiming
      const cap = r => Math.max(0.12, Math.min(1, r / this.rFull));
      const unit = (x, y) => { const n = Math.hypot(x, y) || 1e-9; return [x / n, y / n]; };
      const drive = (vx, vy, dir, turn) => { this.fol.o.smax = cap(turn); return this.fol.toward(st, vx, vy, dir); };
      const face = () => drive(0.06 * toA[0] / dA, 0.06 * toA[1] / dA, this.wdir, k.turnMax);
      // off the walls: a pull toward the middle, stronger the less this robot is seen near walls
      const H = 0.5 * (me.opts.arena || 1e9), wallD = H - Math.max(Math.abs(st.xcog), Math.abs(st.ycog)) - me.c.reach;
      const centre = unit(-st.xcog, -st.ycog), pull = Math.max(0, 1 - wallD / 0.4) * (1 - k.wallShare);
      const oWall = H - Math.max(Math.abs(o.x), Math.abs(o.y)) - oppR;     // the opponent's gap to its nearest wall

      let u;
      switch (this.state) {
        case "spinup":
          u = { L: 0, R: 0 };
          if (inS >= 0.3) { this.wOn = t; this.go("approach"); }
          break;
        case "approach": {
          if (!ready && dist < contact + 0.05 && inS > 0.2) { this.go("backoff"); u = { L: 0, R: 0 }; break; }   // touching with a slow weapon: get off it
          if (!ready) {                                      // hold off at the standoff, facing it
            const hold = [o.x - standoff * dx / (dist || 1), o.y - standoff * dy / (dist || 1)];
            const ex = hold[0] - st.xcog, ey = hold[1] - st.ycog, e = Math.hypot(ex, ey);
            u = e > 0.08 ? drive(Math.min(k.cruise, 2 * e) * ex / e, Math.min(k.cruise, 2 * e) * ey / e, 0, k.turn) : face();
            break;
          }
          const sp = Math.min(k.cruise, k.hitSpeed + 2 * Math.max(0, dist - contact));
          u = drive(sp * toA[0] / dA, sp * toA[1] / dA, this.wdir, k.turn);
          if (dist < standoff) this.go(Math.abs(err) < k.aimTol ? "strike" : "lineup");
          break;
        }
        case "lineup":
          u = face();
          if (Math.abs(err) < 0.7 * k.aimTol || inS > 1.2) this.go("strike");
          else if (dist > standoff + 0.3) this.go("approach");
          break;
        case "strike": {
          if (this.hammer) {                                  // in hard on the opponent's centre to get the forks under
            u = drive(k.cruise * dx / (dist || 1), k.cruise * dy / (dist || 1), this.wdir, k.turnMax);
            if (dist < contact + 0.05) this.go("pin");
            else if (inS > 1.5) this.go("backoff");
            break;
          }
          u = drive(Math.max(k.hitSpeed, 0.5) * toA[0] / dA, Math.max(k.hitSpeed, 0.5) * toA[1] / dA, this.wdir, k.turnMax);
          if (this.lastHit > this.tState && t - this.lastHit > 0.1) this.go("backoff");      // let the next teeth land
          else if ((Math.abs(err) > 1.6 && dist < contact + 0.1) || inS > 1.5) this.go("backoff");
          break;
        }
        case "pin": {
          // forks under it: push it on toward its nearest wall (straight on once it is there) and hold it while the arm
          // chops (below). It lets go when it loses it, when the opponent gets round its side, or after pinMax s
          const ox = o.x, oy = o.y, xw = Math.abs(ox) > Math.abs(oy), nw = xw ? [Math.sign(ox), 0] : [0, Math.sign(oy)];
          const to = unit(dx, dy);
          // (a little toward the wall: angling 0.8 of the way slid the opponent off the forks within 0.1 to 0.7 s)
          const v = oWall > 0.08 ? unit(to[0] + k.pinWall * nw[0], to[1] + k.pinWall * nw[1]) : to;
          u = drive(k.cruise * v[0], k.cruise * v[1], this.wdir, k.turnMax);
          if (dist > contact + 0.2) this.go("approach");
          else if (inS > k.pinMax) this.go("backoff");
          else if (Math.abs(err) > 0.7) this.go("lineup");          // slipping off the forks: turn them back onto it
          break;
        }
        case "backoff": {
          const away = unit(-dx, -dy), v = unit(away[0] + 2 * pull * centre[0], away[1] + 2 * pull * centre[1]);
          u = drive(k.cruise * v[0], k.cruise * v[1], -this.wdir, k.turn);
          if (inS < 0.02) this.d0 = dist;
          if (dist > standoff || inS > 1.0) this.go("wait");
          else if (inS > 0.8 && dist < this.d0 + 0.05) { this.unstickDir = -this.wdir; this.go("unstick"); }   // not getting away (on top of it, tangled)
          break;
        }
        case "wait":
          u = face();
          if (dist < contact + 0.05 && inS > 0.2) this.go("backoff");       // still touching: a blade left on it grinds and never spins up
          else if (ready && (k.level === "insane" || inS > (1 - k.initiative) * 0.8)) this.go("approach");
          break;
        case "unstick": {
          // out the way it was not going, swinging toward the middle
          const v = unit(centre[0] - this.unstickDir * Math.cos(st.psi), centre[1] - this.unstickDir * Math.sin(st.psi));
          u = drive(k.cruise * v[0], k.cruise * v[1], -this.unstickDir, k.turnMax);
          if (inS > 0.6) this.go("approach");
          break;
        }
      }
      // weapon-up turning (see the constructor): over 20 deg off the lead point with a drum or beater at speed, it turns
      // on the spot at full stick, re-deciding every 10 ms, so the turns come in bursts (upright only: that is where the
      // test spin measured it). 20 deg gives Pinevictus its real fights' turning (p90 3.4 rad/s against 3.3) and wall
      // time (24-30 % against 28 %); 10 deg overshoots its p99 (12 against 7); its 32 deg aim gave 1.8 rad/s
      // wTurn (0..1, off at 1): in those bursts it eases the weapon stick to wTurn, as drivers of verticals and beaters do,
      // so the blade's gyro fights the turn less; the ESC brakes it lightly toward that speed (robots.js part_brake_A)
      this.easing = false;
      if (this.gyro && !st.upsideDown && wNow > 0.3 * this.wTop && Math.abs(err) > (k.burst !== undefined ? k.burst : 0.35)
        && (this.state === "approach" || this.state === "lineup" || this.state === "wait")) {
        const s = Math.sign(err); u = { L: -s, R: s }; this.easing = k.wTurn !== undefined && k.wTurn < 1;
      }
      // spin-up twist (see the constructor): sticks centred while the weapon is still speeding up (under 90 % of top
      // and gaining over 20 % of top a second), except when striking or getting unstuck
      const wAbs = Math.abs(me.ww), gain = this.wPrev === undefined ? 0 : (wAbs - this.wPrev) / 0.01;
      this.wPrev = wAbs;
      if (this.twist && this.wOn !== null && this.o.weapon && wAbs < 0.9 * this.wTop && gain > 0.2 * this.wTop
        && this.state !== "strike" && this.state !== "unstick" && this.state !== "pin") u = { L: 0, R: 0 };
      // stuck: driving (not striking) for 0.8 s but it has moved under 4 cm and turned under 0.4 rad (a wall, a corner,
      // the other robot, sitting on top of it). Each time, it tries the other way out.
      const pushing = Math.abs(u.L) + Math.abs(u.R) > 0.5, free = this.state !== "strike" && this.state !== "spinup" && this.state !== "unstick" && this.state !== "pin";
      this.trail = (this.trail || []).concat([[t, st.xcog, st.ycog, st.psi, free && pushing]]).filter(p => p[0] > t - 0.8 - 1e-6);
      const p0 = this.trail[0];
      if (free && t - p0[0] > 0.79 && this.trail.every(p => p[4]) && Math.hypot(st.xcog - p0[1], st.ycog - p0[2]) < 0.04 && Math.abs(wrap(st.psi - p0[3])) < 0.4) {
        this.flip = -(this.flip || -1);
        this.unstickDir = this.flip * (Math.sign(u.L + u.R) || this.wdir); this.trail = []; this.go("unstick");
      }
      // up on its edge (tipped over 25 deg, either way up) for 0.3 s: a spinning weapon's gyro holds it there (Zenith
      // drives about tipped 40 deg on its blade), so it lets the weapon go (the ESC brakes it) and holds its sticks
      // centred until it is flat again. If it is still up 4 s later (against a wall, on the other robot), it spins on
      // the spot, changing direction every 1.5 s. Sim test (41aba5c's 15 % brake): blade at full speed, tipped 45 to
      // 80 deg onto a side, its nose or its tail (12 ways), riding 0.5 s, then one method. Weapon left on, it stays up
      // nearly every time. Weapon off, then (time to flat, median and worst; how many land upright):
      //   Flapjack     sticks centred 1.32 / 2.56 s, 11/12   full reverse 1.35 / 3.02 s, 12/12   spinning 2.17 s, 8/12
      //   Zenith       sticks centred 2.01 / 3.50 s, 10/11   full reverse 2.63 s, 2 stuck        spinning 2.66 s, 10/11
      //   Buzzzz-Kill  sticks centred 1.04 / 2.86 s, 11/11   full reverse 1.44 / 2.84 s, 11/11   spinning 2.07 s, 5/11
      // Pinevictus's sides are rounded on top (b6563fd), so it rolls off them by itself
      const upZ = 1 - 2 * (st.q[1] * st.q[1] + st.q[2] * st.q[2]);
      // once it has let the weapon go it waits until it is really flat (within 10 deg): a tipped spinner wobbles like a
      // coin (15 to 40 deg on Flapjack), and ending at 25 deg spun the weapon back up while it was still on its side
      // chaos self-righting (CHAOS_RIGHT): tipped past 25 deg or upside down for 0.3 s, weapon flat out, always forward
      // (reversed it never rights either robot), and the drive jabbing forward and back every 0.4 s (after k.chaosHold s,
      // default 0); after 6 s the weapon pulses too (0.8 s on, 0.4 s off). Once upright (within 18 deg) it lets the
      // weapon go and sits still 0.4 s, then fights on. On 87a8aff the weapon alone rights both, but slower: AI driving
      // 8 tumbled starts each, time to upright (s), jabs from the start / after 2 s / never:
      //   Whopper     1.1 every time / 1.9 to 6.0 / 1.9 to 6.1, one still down at 12 s
      //   Pinevictus  1.9 to 8.7, median 2.1 / 2.0 to 10.0 / 2.0 to 8.3, median 6
      // A hammer saw chops its arm instead of jabbing, with the saw spinning only upside down or after 1.5 s: Sting
      // Operation, 8 tumbled starts, arm and saw 0.8 to 1.9 s; the arm alone 0.8 to 1.4 s on its side, but 11.7 s and
      // never from upside down
      if (this.chaosRight && this.o.weapon) {
        // a hammer saw only past 60 deg: its own chop lifts its front past 25 deg, which started righting (and the saw)
        // for 22 to 36 % of a fight
        const tip = this.hammer ? 0.5 : 0.9;
        if (upZ < tip) { if (this.tTip === undefined) this.tTip = t; } else if (upZ > 0.95) this.tTip = undefined;
        if (this.tTip !== undefined && t - this.tTip > 0.3) {
          const dt = t - this.tTip - 0.3, hold = k.chaosHold !== undefined ? k.chaosHold : 0, s = dt < hold ? 0 : (Math.floor((dt - hold) / 0.4) % 2 ? 1 : -1);
          this.righting = true; this.tLand = undefined; this.trail = [];
          if (this.wOn === null) this.wOn = t;
          this.u = me.c.arm ? { L: 0, R: 0, W: k.rightSaw !== false && (upZ < 0 || dt > 1.5) ? 1 : 0, A: Math.floor(dt / 0.3) % 2 ? -1 : 1 } : { L: s, R: s, W: dt > 6 && dt % 1.2 >= 0.8 ? 0 : 1 };
          return this.u;
        }
        if (this.righting && this.tTip === undefined) {
          if (this.tLand === undefined) this.tLand = t;
          if (t - this.tLand < 0.4) { this.trail = []; this.u = { L: 0, R: 0, W: 0 }; return this.u; }
          this.righting = false; this.tLand = undefined; this.go("approach");
        }
      }
      const recovering = this.tEnd !== undefined && t - this.tEnd > 0.3;
      if (this.chaosRight || Math.abs(upZ) > (recovering ? 0.985 : 0.9)) this.tEnd = undefined;
      else if (this.tEnd === undefined) this.tEnd = t;
      if (this.tEnd !== undefined && t - this.tEnd > 0.3) {
        const dt = t - this.tEnd - 0.3, s = Math.floor((dt - 4) / 1.5) % 2 ? -1 : 1;
        this.trail = [];
        this.u = dt < 4 ? { L: 0, R: 0, W: 0 } : { L: s, R: -s, W: 0 };
        return this.u;
      }
      // upside down it keeps fighting (a robot that can drive inverted, like Pinevictus on its ears, still can): its
      // sides swap AND its throttle reverses, as the app's auto invert does for a person. Checked in the sim: full
      // forward on a flipped Flapjack drives it backward, so swapping the sides alone would send it the wrong way
      if (st.upsideDown) u = { L: -u.R, R: -u.L };
      this.u = { L: u.L, R: u.R, W: this.wOn !== null && this.o.weapon ? wsg * (this.easing ? k.wTurn : 1) : 0 };
      // a hammer saw's saw (see the constructor): on once the opponent is held (at a wall, or pinned pinSettle s), or going
      // in on one at a wall from sawOn; off sawHold s after, or past sawOff
      if (this.hammer) {
        const held = this.state === "pin" && (oWall < 0.1 || inS > k.pinSettle);
        if (held || (this.state === "strike" && oWall < 0.1 && dist < k.sawOn)) this.tSaw = t;
        this.sawing = this.tSaw !== undefined && t - this.tSaw <= k.sawHold && dist <= k.sawOff;
        if (!this.sawing) this.u.W = 0;
      }
      // hammer saw: chop once the opponent's centre is within the arm's reach (arm, saw radius and 0.12 m, as drive-sim's
      // drill, which landed 19 of 24 approaches) and within 30 deg of the saw; held up otherwise
      const arm = me.c.arm;
      if (arm) {
        const near = this.o.weapon && (!this.hammer || this.sawing) && dist < arm.len + (W ? W.radius : 0) + 0.12 && Math.abs(err) < 0.52 && !st.upsideDown;
        const low = me.arm < arm.lo + 0.15;
        this.armLow = low ? (this.armLow === undefined ? t : this.armLow) : undefined;
        if (this.armLift !== undefined && t - this.armLift > 0.12) this.armLift = undefined;
        if (near && this.armLift === undefined && this.armLow !== undefined && t - this.armLow > 0.12) { this.armLift = t; this.armLow = undefined; }
        this.u.A = near && this.armLift === undefined ? 1 : -1;
      }
      return this.u;
    }
  }

  const api = { Driver, styleFor };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.ai = api; }
})(typeof window !== "undefined" ? window : globalThis);
