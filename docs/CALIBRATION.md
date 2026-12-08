# How the sim compares with NHRL fights

Written by `node tools/compare.js` from roborcv's measurements of 614 processed fights (pulled 2026-12-07). roborcv (github.com/nickylitle/roborcv), from NHRL BrettZone video. CC BY 4.0.

**Read this first.** Fight numbers are how robots are driven in a fight, not what they can do flat out. So the sim's stock robots are driven flat out (launch, sprint, brake, reverse, spin) and read exactly as roborcv reads a fight (src/metrics.js, the same definitions as roborcv's drive_extract.py and drive_gyro.py), and that is set against the **best moments** of real robots: the p99 of each robot-fight, and its longest launch. Intervals are [p5, p95] across robot-fights; a value is p50 [p5, p95].

- p5 / p50 / p95 are across robot-fights: how robots drive in fights, not what they can do at full stick.
- Robot masses are assumed by roborcv (98.5% of the weight limit); speeds and turn rates do not depend on it.
- Turn rate reads at most 15.7 rad/s (the tracker knows a robot's angle only modulo 180 deg).
- Weapon tone rpm assumes one sound cycle per turn: a two-tooth weapon may read twice its rpm, and a tone can be an octave off.
- Weapon-up turning: horizontal-axis weapons (verticals, drums, beaters) turn at 3.1 rad/s p90 with the weapon at speed against 5.3 with it off, a drop of 1.34 rad/s [0.78, 1.89], 42 robot-fights (roborcv design_drive.md). Vertical-axis weapons show no drop (-0.12 [-1.41, +0.99], 12).

## 1. Drive limits: stock robots flat out against real robots' best moments

| Robot | Class | Launch, m in 0.5 s | Top speed v99, m/s | Accel p99, m/s² | Braking p99, m/s² | Turn p99, rad/s |
|---|---|---|---|---|---|---|
| **Real 3 lb robots** (496 robot-fights) | 3 lb | 0.46 [0.03, 1.00] | 2.68 [1.30, 7.32] | 6.30 [2.03, 30.69] | 7.08 [2.80, 29.90] | 9.27 [3.78, 14.17] |
| Flapjack | 3 lb | 1.28 | 4.29 | 10.03 | 11.36 | 11.89 |
| Pinevictus (real, fitted) | 3 lb | 1.46 | 4.02 | 15.39 | 13.80 | 13.49 |
| Zenith (real, fitted) | 3 lb | 1.04 | 2.73 | 10.12 | 9.80 | 14.75 |
| :3 (real, fitted) | 3 lb | 0.81 | 3.23 | 5.54 | 7.07 | 12.81 |
| **Real 12 lb robots** (458 robot-fights) | 12 lb | 0.63 [0.11, 1.48] | 3.31 [1.39, 9.47] | 7.16 [2.81, 36.98] | 7.10 [3.23, 36.32] | 8.03 [2.82, 13.82] |
| Buzzzz-Kill (real, fitted) | 12 lb | 0.89 | 3.35 | 6.38 | 10.06 | 15.64 |
| Maximizer (real, fitted) | 12 lb | 1.45 | 3.96 | 12.66 | 13.85 | 12.85 |
| **Real 30 lb robots** (274 robot-fights) | 30 lb | 0.66 [0.13, 2.14] | 3.60 [2.01, 11.38] | 7.50 [3.85, 52.09] | 8.09 [3.81, 52.33] | 7.28 [4.39, 11.35] |

- The p95 ends of accel, braking and top speed are tracking glitches (a robot does not reach 30 m/s²); the launch is the trustworthy one.
- Turn p99 reads at most 15.7 rad/s and folds over above it (the tracker knows a robot's angle only modulo 180°): a sim robot spinning at 30 rad/s reads low. Compare turning in section 3 instead.
- **Floor grip.** Flapjack's urethane grip (μ 1.67, measured by hand on painted wood, wide error) is the sim's. A 2WD robot limited only by traction then launches 1.18 to 1.20 m in 0.5 s, and the longest real launches are 1.1 to 1.2 m. So the fights are consistent with that grip as their upper edge; they bracket it between about 1.0 (if the fastest launchers are 4WD) and 1.7 (if 2WD). Most robots launch shorter because of gearing, current limits and how they are driven.

## 2. The real robots against their own fights

| Robot | Fights | Launch: fitted to / sim | Top speed v99: fitted to / sim | Weapon rpm (tone) | Spin-up t90: measured / sim | Limits of the fit |
|---|---|---|---|---|---|---|
| Buzzzz-Kill | 14 | 0.90 / 0.89 m | 3.36 / 3.35 m/s | 7276 | 0.82 / 0.82 s | hits: these robots cannot throw each other as often as the class's real hits launch a robot (16.4 %), even gripping at 3: horizontal spinners knock robots sideways, and the class's launches come from its verticals and flippers |
| Maximizer | 23 | 1.95 / 1.45 m | 3.96 / 3.96 m/s | 7276 | 0.82 / 0.83 s | drive: needs over 150 A to launch as far as it did; its motors or gearing differ from the assumed ones; hits: these robots cannot throw each other as often as the class's real hits launch a robot (16.4 %), even gripping at 3: horizontal spinners knock robots sideways, and the class's launches come from its verticals and flippers |
| Pinevictus | 11 | 1.10 / 1.46 m | 4.02 / 4.02 m/s | 14773 | 0.75 / 0.75 s | drive: even a 5 A limit launches further than this robot ever did (1.10 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 1.46 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage. |
| Zenith | 12 | 0.59 / 1.04 m | 2.72 / 2.73 m/s | 11575 | 0.95 / 0.95 s | drive: even a 5 A limit launches further than this robot ever did (0.59 m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed 20 A; the sim launches 1.04 m). Grip is not the limit: 30 lb robots launch 2.14 m at p95 in the 16 ft cage. |
| :3 | 6 | 1.11 / 0.81 m | 3.23 / 3.23 m/s | 11575 | 0.95 / 0.95 s | drive: needs over 150 A to launch as far as it did; its motors or gearing differ from the assumed ones |

What each robot's numbers come from (measured, from CAD, fitted or assumed) is in its Setup notes and in src/nhrl_robots.js (`sources`).

## 3. Gyro: turning on the spot, weapon off and at speed

Measured (same robot, same fight, robots apart): robots with a horizontal-axis weapon (verticals, drums, beaters) turn at 3.1 rad/s p90 with the weapon at speed against 5.3 with it off. Paired within each robot-fight the drop is 1.34 rad/s [0.78, 1.89] (42 robot-fights), about 25 % of 5.3. Vertical-axis weapons (undercutters, horizontals) show none: 5.3 on against 4.8 off (12 robot-fights).

The sim is set to the stick that turns at 5.3 rad/s with the weapon off (how drivers actually turn), then the weapon is spun up and the same stick held. Full stick is shown too. True yaw rate, 0.5 to 1.5 s into the turn.

| Robot | Weapon axis | Stick for 5.3 rad/s | Same stick, weapon at speed, rad/s | Change (measured about −25 %) | Full stick: off / on, rad/s | Best turn with the weapon up, any stick (measured: its own p90 where heard, else 3.1 for its class) | A wheel off the floor (same stick, weapon on) |
|---|---|---|---|---|---|---|---|
| Flapjack | vertical (no gyro in a turn) | 13 % | 5.30 | 0 % | 28.63 / 28.60 | - | 0 % of the time |
| Buzzzz-Kill | vertical (no gyro in a turn) | 23 % | 5.28 | 0 % | 15.04 / 15.06 | - | 0 % of the time |
| Maximizer | vertical (no gyro in a turn) | 16 % | 5.28 | 0 % | 32.97 / 32.90 | - | 0 % of the time |
| Pinevictus | horizontal | 24 % | 0.64 | -88 % | 22.54 / 3.02 | 3.02 (own 2.77) | 0 % of the time |
| Zenith | vertical (no gyro in a turn) | 21 % | 5.29 | 0 % | 17.56 / 17.56 | - | 0 % of the time |
| :3 | vertical (no gyro in a turn) | 15 % | 5.28 | 0 % | 23.82 / 23.62 | - | 0 % of the time |

**Hand check.** A spinning weapon pushes back on a turn with a torque H × turn rate (H, its angular momentum). A robot turns flat only while gravity on its inner wheels (m g × half the track) can hold that. Pinevictus: 2.13 rad/s (H 0.444 N m s), so matching 3.1 rad/s takes 31 % less H. The measured 3.1 rad/s is the p90 of all horizontal-axis robots with the weapon up, so it is what drivers reach, easing off the stick, near their robots' limits. Past the limit the inner side unloads: the lighter-loaded wheel lifts first, that side loses traction, and the turn slows, which is why the sim's same-stick drop is bigger than the measured one. **H is the soft number:** a real robot's blade mass is fitted from its spin-up at an assumed weapon ESC limit, and H scales with that guess. Where a robot's own weapon-up turning is measured in three or more fights (Pinevictus), its blade is fitted to that turn rate, which pins H down, and its weapon ESC limit to the spin-up time.

## 4. Hits: many random hits against the measured hits

Each robot drives its weapon, at full speed, into the real robots of its class 48 times (src/drill.js hitsOn; at 3 lb Flapjack, from its owner's CAD, is a target too): stick 30 to 100 %, the target standing still with its own weapon at speed, turned and offset at random, and each tooth landing at a random point of its sweep, so it bites anywhere from nothing to the most it can. A deep bite is likely to catch and grip (catch_mu); a shallow one glances and slides (tooth_mu 0.1, assumed). A real tooth bites in and armour crushes, so the load spreads over the face and acts nearer its middle than the bare tooth point: hit_lever scales the tooth's sideways offset from the struck robot's COG. Measured: the struck robot's velocity change per valid hit as roborcv measured it from video (unresolved hits left out, so these lean high); how fast the struck robot was set spinning, where its heading track resolves it (the fastest spins lose their heading, so it leans low); the launches (a robot sent airborne or tumbling, from the commentary, captions or cameras) roborcv logged per measured hit; the throw heights a low camera saw (few: most cages have none); and the share of carefully measured hits that cost the weapon under 3 % of its speed (glances). Fitted per class on all its robots together: the hit size (hit_take) to the dv p90, hit_lever to the spin p50, and a caught tooth's grip (catch_mu) to the launch share; the rest is a check. A throw here is the struck robot's COG rising over 10 cm, or it turning over.

| Robot | Class | Sim dv p10 / p50 / p90, m/s | Measured dv p10 / p50 / p90 / p99 | Sim: struck robot's spin p50 / p90, rad/s | Measured spin p50 / p90 (n) | Sim: its hits that throw | Sim: thrown when struck | Measured: launches per hit | Sim throw height p90, m | Measured throw height p50 / p90 (n) | Sim: teeth that glance | Measured glances |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Flapjack | 3 lb | 1.63 / 3.37 / 5.01 | 0.77 / 2.20 / 5.15 / 11.16 | 10.5 / 25.6 | 10.7 / 31.0 (278) | 4 % | 3 % | 12.2 % | 0.20 | 0.33 / 0.35 (2) | 59 % | 66 to 82 % |
| Pinevictus | 3 lb | 1.58 / 3.25 / 4.42 | 0.77 / 2.20 / 5.15 / 11.16 | 4.8 / 26.7 | 10.7 / 31.0 (278) | 13 % | 15 % | 12.2 % | 0.15 | 0.33 / 0.35 (2) | 61 % | 66 to 82 % |
| Zenith | 3 lb | 1.36 / 2.56 / 3.81 | 0.77 / 2.20 / 5.15 / 11.16 | 8.8 / 18.8 | 10.7 / 31.0 (278) | 2 % | 2 % | 12.2 % | 0.16 | 0.33 / 0.35 (2) | 66 % | 66 to 82 % |
| :3 | 3 lb | 1.64 / 2.98 / 4.08 | 0.77 / 2.20 / 5.15 / 11.16 | 12.4 / 26.1 | 10.7 / 31.0 (278) | 5 % | 3 % | 12.2 % | 0.13 | 0.33 / 0.35 (2) | 49 % | 66 to 82 % |
| Buzzzz-Kill | 12 lb | 2.15 / 3.69 / 5.20 | 0.67 / 2.07 / 5.51 / 13.04 | 5.6 / 19.7 | 7.2 / 25.3 (271) | 5 % | 7 % | 16.4 % | 0.54 | 0.33 / 1.13 (73) | 57 % | 66 to 82 % |
| Maximizer | 12 lb | 2.89 / 4.74 / 6.38 | 0.67 / 2.07 / 5.51 / 13.04 | 8.7 / 26.9 | 7.2 / 25.3 (271) | 11 % | 9 % | 16.4 % | 0.42 | 0.33 / 1.13 (73) | 60 % | 66 to 82 % |

The launches per hit include every weapon type in the class (wedges and flippers throw too), and a throw roborcv saw only once is still one launch, so the share is rough. The throw heights come from few fights at 3 lb. **Robots with a drum or beater at speed are the ones thrown:** a hit that spins one turns, through its weapon's gyro, into a roll that can lift it, so Pinevictus is thrown far more often than the others (real Pinevictus: about 12 % of the hits on it). With the bare tooth point as the lever, struck 3 lb robots spun at about twice the measured rate and Pinevictus was thrown on 55 to 70 % of hits. Horizontal spinners mostly knock each other sideways, so the 12 lb robots cannot be thrown as often as real 12 lb hits launch a robot and take the 3 lb grip.

