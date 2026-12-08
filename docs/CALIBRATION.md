# How the sim compares with NHRL fights

Written by `node tools/compare.js` from roborcv's measurements of 533 processed fights (pulled 2026-12-07). roborcv (github.com/nickylitle/roborcv), from NHRL BrettZone video. CC BY 4.0.

**Read this first.** Fight numbers are how robots are driven in a fight, not what they can do flat out. So the sim's stock robots are driven flat out (launch, sprint, brake, reverse, spin) and read exactly as roborcv reads a fight (src/metrics.js, the same definitions as roborcv's drive_extract.py and drive_gyro.py), and that is set against the **best moments** of real robots: the p99 of each robot-fight, and its longest launch. Intervals are [p5, p95] across robot-fights; a value is p50 [p5, p95].

- p5 / p50 / p95 are across robot-fights: how robots drive in fights, not what they can do at full stick.
- Robot masses are assumed by roborcv (98.5% of the weight limit); speeds and turn rates do not depend on it.
- Turn rate reads at most 15.7 rad/s (the tracker knows a robot's angle only modulo 180 deg).
- Weapon tone rpm assumes one sound cycle per turn: a two-tooth weapon may read twice its rpm, and a tone can be an octave off.
- Weapon-up turning: horizontal-axis weapons (verticals, drums, beaters) turn at 3.1 rad/s p90 with the weapon at speed against 5.3 with it off, a drop of 1.34 rad/s [0.78, 1.89], 42 robot-fights (roborcv design_drive.md). Vertical-axis weapons show no drop (-0.12 [-1.41, +0.99], 12).

## 1. Drive limits: stock robots flat out against real robots' best moments

| Robot | Class | Launch, m in 0.5 s | Top speed v99, m/s | Accel p99, m/s² | Braking p99, m/s² | Turn p99, rad/s |
|---|---|---|---|---|---|---|
| **Real 3 lb robots** (376 robot-fights) | 3 lb | 0.48 [0.02, 1.08] | 2.81 [1.31, 7.40] | 6.53 [1.87, 32.81] | 7.49 [2.43, 30.99] | 8.94 [3.60, 14.11] |
| Flapjack | 3 lb | 0.99 | 4.28 | 8.81 | 10.51 | 11.61 |
| Undercutter | 3 lb | 1.29 | 3.89 | 11.99 | 12.24 | 12.42 |
| Vertical spinner | 3 lb | 1.35 | 3.91 | 12.87 | 12.88 | 10.53 |
| Drum spinner | 3 lb | 1.02 | 3.95 | 9.92 | 9.53 | 12.73 |
| Shell spinner | 3 lb | 1.08 | 3.15 | 9.60 | 9.29 | 9.73 |
| Split-pod vertical | 3 lb | 1.43 | 3.93 | 11.74 | 12.04 | 15.50 |
| Hub undercutter | 3 lb | 1.36 | 3.53 | 11.76 | 11.49 | 10.77 |
| Fork wedge | 3 lb | 1.35 | 4.89 | 10.75 | 11.44 | 12.24 |
| Big-wheel | 3 lb | 0.69 | 4.70 | 5.25 | 6.43 | 14.10 |
| Big-wheel coaxial | 3 lb | 0.71 | 3.91 | 4.93 | 7.41 | 13.71 |
| Eggbeater | 3 lb | 1.59 | 4.27 | 14.14 | 14.30 | 10.20 |
| 4WD pusher | 3 lb | 0.91 | 2.02 | 9.36 | 8.82 | 12.45 |
| Pinevictus (real, fitted) | 3 lb | 1.47 | 4.27 | 13.58 | 14.24 | 10.25 |
| ColdSnap (real, fitted) | 3 lb | 1.17 | 3.33 | 10.15 | 12.61 | 13.62 |
| **Real 12 lb robots** (434 robot-fights) | 12 lb | 0.63 [0.07, 1.43] | 3.32 [1.38, 9.51] | 7.15 [2.75, 38.92] | 7.09 [3.13, 37.11] | 7.99 [2.82, 13.80] |
| Buzzzz-Kill (real, fitted) | 12 lb | 0.89 | 3.35 | 6.38 | 10.06 | 15.64 |
| Maximizer (real, fitted) | 12 lb | 1.18 | 3.98 | 9.70 | 13.47 | 14.24 |
| **Real 30 lb robots** (256 robot-fights) | 30 lb | 0.66 [0.13, 2.13] | 3.66 [2.14, 11.64] | 7.55 [3.87, 53.08] | 8.24 [3.92, 53.70] | 7.33 [4.20, 11.41] |

- The p95 ends of accel, braking and top speed are tracking glitches (a robot does not reach 30 m/s²); the launch is the trustworthy one.
- Turn p99 reads at most 15.7 rad/s and folds over above it (the tracker knows a robot's angle only modulo 180°): a sim robot spinning at 30 rad/s reads low. Compare turning in section 3 instead.
- **Floor grip.** Flapjack's urethane grip (μ 1.67, measured by hand on painted wood, wide error) is the sim's. A 2WD robot limited only by traction then launches 1.18 to 1.20 m in 0.5 s, and the longest real launches are 1.1 to 1.2 m. So the fights are consistent with that grip as their upper edge; they bracket it between about 1.0 (if the fastest launchers are 4WD) and 1.7 (if 2WD). Most robots launch shorter because of gearing, current limits and how they are driven.

## 2. The real robots against their own fights

| Robot | Fights | Launch: fitted to / sim | Top speed v99: fitted to / sim | Weapon rpm (tone) | Spin-up t90: measured / sim | Limits of the fit |
|---|---|---|---|---|---|---|
| Buzzzz-Kill | 14 | 0.90 / 0.89 m | 3.36 / 3.35 m/s | 7276 | 0.82 / 0.82 s | none |
| Maximizer | 16 | 1.18 / 1.18 m | 3.98 / 3.98 m/s | 7276 | 0.82 / 0.82 s | none |
| Pinevictus | 9 | 1.10 / 1.47 m | 4.26 / 4.27 m/s | 14773 | 0.75 / 0.76 s | drive: even a 5 A limit launches further than this robot ever did; it was never driven flat out from rest in free space, or the floor grips less |
| ColdSnap | 4 | 1.15 / 1.17 m | 3.32 / 3.33 m/s | 13247 | 0.95 / 0.95 s | none |

What each robot's numbers come from (measured, from CAD, fitted or assumed) is in its Setup notes and in src/nhrl_robots.js (`sources`).

## 3. Gyro: turning on the spot, weapon off and at speed

Measured (same robot, same fight, robots apart): robots with a horizontal-axis weapon (verticals, drums, beaters) turn at 3.1 rad/s p90 with the weapon at speed against 5.3 with it off. Paired within each robot-fight the drop is 1.34 rad/s [0.78, 1.89] (42 robot-fights), about 25 % of 5.3. Vertical-axis weapons (undercutters, horizontals) show none: 5.3 on against 4.8 off (12 robot-fights).

The sim is set to the stick that turns at 5.3 rad/s with the weapon off (how drivers actually turn), then the weapon is spun up and the same stick held. Full stick is shown too. True yaw rate, 0.5 to 1.5 s into the turn.

| Robot | Weapon axis | Stick for 5.3 rad/s | Same stick, weapon at speed, rad/s | Change (measured about −25 %) | Full stick: off / on, rad/s | A wheel off the floor (same stick, weapon on) |
|---|---|---|---|---|---|---|
| Vertical spinner | horizontal | 9 % | 0.77 | -85 % | 28.49 / 1.68 | 32 % of the time |
| Drum spinner | horizontal | 10 % | 1.19 | -78 % | 44.13 / 3.47 | 100 % of the time |
| Eggbeater | horizontal | 11 % | 0.96 | -82 % | 41.53 / 1.16 | 100 % of the time |
| Split-pod vertical | horizontal | 9 % | 1.48 | -72 % | 47.33 / 2.12 | 90 % of the time |
| Pinevictus | horizontal | 11 % | 1.80 | -66 % | 41.58 / 1.25 | 100 % of the time |
| Undercutter | vertical (no gyro in a turn) | 12 % | 5.26 | -1 % | 30.20 / 29.86 | 0 % of the time |
| Flapjack | vertical (no gyro in a turn) | 11 % | 5.30 | 0 % | 29.48 / 29.41 | 0 % of the time |
| Buzzzz-Kill | vertical (no gyro in a turn) | 23 % | 5.28 | 0 % | 15.04 / 15.06 | 0 % of the time |

**The sim's horizontal-axis robots lose far more turning than real ones.** Possible causes, none tuned away: (1) the tone may count two sound cycles a turn (two teeth), so the real weapons spin at half the assumed rpm and carry half the angular momentum; (2) drivers push the stick further with the weapon up to keep their turn rate, so the measured drop understates the physics; (3) the assumed weapon masses and diameters. The precession itself is plain physics (torque = ω × H): a spinning weapon resists being turned, and the sim lifts a wheel the same way real verticals hop when they turn hard.

## 4. Hits: one full bite against the measured hits

The struck robot's velocity change and impulse per valid hit as roborcv measured them from video (unresolved hits left out, so these lean high). Most real hits are glances (roborcv: 66 to 82 % of carefully measured hits cost the weapon under 3 % of its speed). A full bite should land in the upper part of the measured range, not the middle.

| Robot | Class | Sim: struck dv, m/s | Sim: impulse, N s | Measured dv p10 / p50 / p90 / p99 | Measured impulse p10 / p50 / p90 / p99 |
|---|---|---|---|---|---|
| Flapjack | 3 lb | 3.71 | 4.97 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Undercutter | 3 lb | 3.64 | 4.88 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Vertical spinner | 3 lb | 5.45 | 7.31 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Drum spinner | 3 lb | 7.22 | 9.68 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Shell spinner | 3 lb | no hit (did not reach the box in 2 s) | - | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Split-pod vertical | 3 lb | 5.49 | 7.37 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Hub undercutter | 3 lb | 4.20 | 5.64 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Big-wheel | 3 lb | 3.58 | 4.80 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Big-wheel coaxial | 3 lb | 4.32 | 5.79 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Eggbeater | 3 lb | 6.18 | 8.29 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| Buzzzz-Kill | 12 lb | 2.47 | 13.24 | 0.63 / 1.87 / 5.48 / 13.07 | 3.37 / 9.98 / 29.27 / 69.81 |
| Maximizer | 12 lb | 2.47 | 13.26 | 0.63 / 1.87 / 5.48 / 13.07 | 3.37 / 9.98 / 29.27 / 69.81 |
| Pinevictus | 3 lb | 4.18 | 5.61 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |
| ColdSnap | 3 lb | 2.43 | 3.26 | 0.64 / 2.14 / 5.24 / 11.50 | 0.86 / 2.86 / 7.01 / 15.37 |

The rig steers at the box while the weapon spins up and while it creeps in at 35 % stick, because a horizontal blade's spin-up reaction turns the robot.

