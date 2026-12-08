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
| Pinevictus (real, fitted) | 3 lb | 1.45 | 4.28 | 12.32 | 14.98 | 13.56 |
| Zenith (real, fitted) | 3 lb | 1.12 | 2.96 | 9.27 | 10.97 | 11.43 |
| **Real 12 lb robots** (434 robot-fights) | 12 lb | 0.63 [0.07, 1.43] | 3.32 [1.38, 9.51] | 7.15 [2.75, 38.92] | 7.09 [3.13, 37.11] | 7.99 [2.82, 13.80] |
| Buzzzz-Kill (real, fitted) | 12 lb | 0.89 | 3.35 | 6.38 | 10.06 | 15.64 |
| Maximizer (real, fitted) | 12 lb | 1.19 | 3.99 | 8.45 | 14.00 | 12.42 |
| **Real 30 lb robots** (256 robot-fights) | 30 lb | 0.66 [0.13, 2.13] | 3.66 [2.14, 11.64] | 7.55 [3.87, 53.08] | 8.24 [3.92, 53.70] | 7.33 [4.20, 11.41] |

- The p95 ends of accel, braking and top speed are tracking glitches (a robot does not reach 30 m/s²); the launch is the trustworthy one.
- Turn p99 reads at most 15.7 rad/s and folds over above it (the tracker knows a robot's angle only modulo 180°): a sim robot spinning at 30 rad/s reads low. Compare turning in section 3 instead.
- **Floor grip.** Flapjack's urethane grip (μ 1.67, measured by hand on painted wood, wide error) is the sim's. A 2WD robot limited only by traction then launches 1.18 to 1.20 m in 0.5 s, and the longest real launches are 1.1 to 1.2 m. So the fights are consistent with that grip as their upper edge; they bracket it between about 1.0 (if the fastest launchers are 4WD) and 1.7 (if 2WD). Most robots launch shorter because of gearing, current limits and how they are driven.

## 2. The real robots against their own fights

| Robot | Fights | Launch: fitted to / sim | Top speed v99: fitted to / sim | Weapon rpm (tone) | Spin-up t90: measured / sim | Limits of the fit |
|---|---|---|---|---|---|---|
| Buzzzz-Kill | 14 | 0.90 / 0.89 m | 3.36 / 3.35 m/s | 7276 | 0.82 / 0.82 s | hits: even with no cap a full bite moves the target only 3.30 m/s, not 5.46: the blade carries too little momentum |
| Maximizer | 16 | 1.18 / 1.19 m | 3.98 / 3.99 m/s | 7276 | 0.82 / 0.83 s | hits: even with no cap a full bite moves the target only 4.70 m/s, not 5.46: the blade carries too little momentum |
| Pinevictus | 9 | 1.10 / 1.45 m | 4.26 / 4.28 m/s | 14773 | 0.75 / 0.76 s | drive: even a 5 A limit launches further than this robot ever did (1.45 m against 1.10 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs. Grip is not the limit: 30 lb robots launch 2.13 m at p95 in the 16 ft cage. |
| Zenith | 38 | 0.72 / 1.12 m | 2.96 / 2.96 m/s | 11575 | 0.95 / 0.94 s | drive: even a 5 A limit launches further than this robot ever did (1.12 m against 0.72 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs. Grip is not the limit: 30 lb robots launch 2.13 m at p95 in the 16 ft cage. |

What each robot's numbers come from (measured, from CAD, fitted or assumed) is in its Setup notes and in src/nhrl_robots.js (`sources`).

## 3. Gyro: turning on the spot, weapon off and at speed

Measured (same robot, same fight, robots apart): robots with a horizontal-axis weapon (verticals, drums, beaters) turn at 3.1 rad/s p90 with the weapon at speed against 5.3 with it off. Paired within each robot-fight the drop is 1.34 rad/s [0.78, 1.89] (42 robot-fights), about 25 % of 5.3. Vertical-axis weapons (undercutters, horizontals) show none: 5.3 on against 4.8 off (12 robot-fights).

The sim is set to the stick that turns at 5.3 rad/s with the weapon off (how drivers actually turn), then the weapon is spun up and the same stick held. Full stick is shown too. True yaw rate, 0.5 to 1.5 s into the turn.

| Robot | Weapon axis | Stick for 5.3 rad/s | Same stick, weapon at speed, rad/s | Change (measured about −25 %) | Full stick: off / on, rad/s | Best turn with the weapon up, any stick (measured p90 3.1 for horizontal axis) | A wheel off the floor (same stick, weapon on) |
|---|---|---|---|---|---|---|---|
| Flapjack | vertical (no gyro in a turn) | 11 % | 5.30 | 0 % | 29.48 / 29.41 | - | 0 % of the time |
| Buzzzz-Kill | vertical (no gyro in a turn) | 23 % | 5.28 | 0 % | 15.04 / 15.06 | - | 0 % of the time |
| Maximizer | vertical (no gyro in a turn) | 16 % | 5.28 | 0 % | 32.45 / 32.34 | - | 0 % of the time |
| Pinevictus | horizontal | 10 % | 1.55 | -71 % | 40.58 / 2.23 | 2.23 | 100 % of the time |
| Zenith | vertical (no gyro in a turn) | 18 % | 5.29 | 0 % | 23.96 / 24.01 | - | 0 % of the time |

**Hand check.** A spinning weapon pushes back on a turn with a torque H × turn rate (H, its angular momentum). A robot turns flat only while gravity on its inner wheels (m g × half the track) can hold that. Pinevictus: 2.12 rad/s (H 0.447 N m s), so matching 3.1 rad/s takes 32 % less H. The measured 3.1 rad/s is the p90 of all horizontal-axis robots with the weapon up, so it is what drivers reach, easing off the stick, near their robots' limits. Past the limit the inner side unloads: the lighter-loaded wheel lifts first, that side loses traction, and the turn slows, which is why the sim's same-stick drop is bigger than the measured one. **H is the soft number:** a real robot's blade mass is fitted from its spin-up at an assumed weapon ESC limit, and H scales with that guess. Pinevictus's own weapon-up turning, once roborcv reports it per robot, would pin H down directly.

## 4. Hits: one full bite against the measured hits

The struck robot's velocity change and impulse per valid hit as roborcv measured them from video (unresolved hits left out, so these lean high). Most real hits are glances (roborcv: 66 to 82 % of carefully measured hits cost the weapon under 3 % of its speed). A full bite should land in the upper part of the measured range, not the middle.

| Robot | Class | Sim: struck dv, m/s | Sim: impulse, N s | Measured dv p10 / p50 / p90 / p99 | Measured impulse p10 / p50 / p90 / p99 |
|---|---|---|---|---|---|
| Flapjack | 3 lb | 5.86 | 7.86 | 0.71 / 2.18 / 5.19 / 11.16 | 0.95 / 2.92 / 6.92 / 14.92 |
| Buzzzz-Kill | 12 lb | 3.05 | 16.33 | 0.63 / 1.87 / 5.46 / 13.07 | 3.37 / 9.99 / 29.22 / 69.79 |
| Maximizer | 12 lb | 4.70 | 25.20 | 0.63 / 1.87 / 5.46 / 13.07 | 3.37 / 9.99 / 29.22 / 69.79 |
| Pinevictus | 3 lb | 4.90 | 6.57 | 0.71 / 2.18 / 5.19 / 11.16 | 0.95 / 2.92 / 6.92 / 14.92 |
| Zenith | 3 lb | 4.55 | 6.10 | 0.71 / 2.18 / 5.19 / 11.16 | 0.95 / 2.92 / 6.92 / 14.92 |

The rig steers at the box while the weapon spins up and while it creeps in at 35 % stick, because a horizontal blade's spin-up reaction turns the robot.

