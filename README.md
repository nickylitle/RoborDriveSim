# RoborDriveSim

Drive your combat robot before it exists, in 3D: its real weight, COG, MOI, wheels, tires, motors, battery and
spinning weapon, in an arena, with a keyboard or a game controller. The camera follows the bot.

![drive](docs/drive.png)

![a vertical spinner's hit](docs/hit.png)

![setup](docs/setup.png)

## Run it

- **Windows:** double-click `run.bat` (it opens your browser on a small local server; needs Python from python.org).
  No Python? Double-click `index.html` instead.
- **Mac / Linux:** `./run.sh`, or open `index.html` in Chrome or Edge.

Nothing to install, no internet needed: it is one page and plain JavaScript (three.js is included).

## Set up your robot

Press **Setup**. It works in four steps:

1. **Pick a robot:** click one of the stock robots (drawn from above).
2. **Your controller:** RC transmitter, game pad or analog keyboard. Plug a controller in and move a stick: the sim
   picks the kind by itself (a game pad says so in its name; anything else is taken for a radio, wired tank, CH1 left,
   CH2 right, CH3 weapon, CH4 arm). Every channel's live bar shows which one moves; changes apply as you make them.
   The chip at the top right says what drives the robot now; click it to come here.
3. **Your hardware:** type in the real parts, and it works out the rest:

| You enter | It works out |
|---|---|
| Drive motor (catalog), drive ESC limit, battery cells and mAh, wheel diameter, wheel mass, wheel MOI (from CAD, or blank for a solid disc), tires, robot weight, weight on the wheels | top speed, acceleration, grip, battery use |
| Weapon motor (catalog), number of motors, reduction, weapon ESC limit, speed limit (the throttle you run), blade diameter, mass, shape, MOI (from CAD, or blank), teeth, spin direction | weapon speed, stored energy, tip speed, spin-up time |

   "What that gives you" under the inputs shows the results as you type.
   **Back to stock** undoes every knob. Your controls stay when you switch robots.
4. **Driving feel and arena:** driving curves, the arena and the target box.

| Stock robot | Layout |
|---|---|
| Flapjack | horizontal undercutter, 2WD at the back, steel skid under the weapon (Nicky's robot, still in CAD; grip measured by hand) |
| Buzzzz-Kill (12 lb) | undercutter, 2WD at the back, V wedge under a 12 in blade (layout and COG from its CAD) |
| Maximizer (12 lb) | thagomizer: wedge box, two toed-in wheels, a Hardox key blade at the end of a long tail |
| Pinevictus (3 lb) | beater: low 4WD rectangle, a steel loop beater in a slot at the front, hinged forks, UHMW "bunny ears" it rides on upside down |
| Zenith (3 lb) | wheeled undercutter: a T, wheels in rounded end caps on a wide rear bar, a 140 mm blade at the front of a neck |
| TurboFIEND (3 lb) | wide vertical spinner: a wide red 2WD box, a 72 mm two-tooth disc in a slot at the front middle, two long forks down to the floor |
| Sting Operation (3 lb) | hammer saw, its metal-fork build (Feb 2025 to May 2026): a wide carbon box on four tan wheels in pairs, one neon-yellow TPU shell round it with a shallow wedge front, two 1/4 in steel forks with hooked tops and tips, a one-tooth serrated blade (127 mm swing) on one arm that rests lying back and swings over the top |
| Whopper (3 lb) | vertical hoop spinner, built from its owner's CAD: a white TPU 4WD slab much wider than long, 48 mm 40A urethane wheels, two forks sloping from its top to the floor ahead, a 102 mm one-tooth hoop between two tall plates, one belted drive motor per side |

The real NHRL robots are built from roborcv's measurements of their fights (see below); their layouts come
from CAD (Buzzzz-Kill, Whopper) or photos and fight video (sizes about ±20 %; Pinevictus's overall size is roborcv's overhead
footprint; TurboFIEND from its wiki photo, Sting Operation from the cage's overhead cameras through roborcv's calibration and its mobile-camera close-ups, part by part). Whopper's mass, centre of mass, inertia, hoop and belt ratio are its CAD's too, so only its drive gearing
and current are fitted to its fights. No weapon tone of Zenith's own has been resolved yet, so its weapon speed and
spin-up are its class's. The sim does not lift a robot up Whopper's forks yet (their tips do meet the walls).

**Building your own:** open **Edit every number** at the bottom of Setup. It has every position, wheel, skid, motor and
weapon field. Measure in mm from one point on your robot (the drive axle centre is handy), x forward and y left;
heights are above the floor. Tick **advanced** for motor constants, tire curve, pack resistance and weapon inertia.
**Save to my robots** keeps a robot in your browser; **Download** and **Open file** move it around as a `.robot.json` file.

## Motors

The drive and weapon motor menus hold every motor Repeat Robotics and Just 'Cuz Robotics sell (45 drive, 34 weapon
counting the generic ones), grouped by maker. Each one shows what it is based on and links to its product page.
`tools/build_motors.py` turns `tools/motor_catalog.json` (the store listings) into `src/motors.js`.

| Value | Where it comes from |
|---|---|
| KV, gear ratio, mass | the store listing |
| Brushed motors' KV and resistance | worked out from the published 12 V free speed and stall current; efficiency from the stall torque |
| Brushless resistance | published where the store gives it (Just 'Cuz RDY hubmotors, Blitz); otherwise estimated from the stator size, about ±2x, marked "R est." |
| Gearbox efficiency | 0.82 up to 30:1, 0.75 up to 60:1, 0.65 above |
| Tangent drives | the ratio is wheel diameter / roller diameter (you can set the roller) |

Repeat publishes no resistance or current figures, so every Repeat brushless motor's resistance is an estimate.
`node tests/test_motors.js` checks that every motor builds and drives, and that each brushed motor gives back its
published free speed.

## Drive

| | Keyboard | Game controller |
|---|---|---|
| Throttle / steer | W S A D or arrows | left stick up-down, right stick left-right (arcade) |
| Tank | W S left side, ↑ ↓ right side | one stick per side |
| Weapon throttle | hold Shift to raise it, Ctrl to lower it (it stays where you let go) | right trigger (analog) |
| Weapon on / off | Space (toggle or hold; off also zeroes the throttle) | A / Cross toggles |
| Precision | Q | |
| Reset / pause | R / P | B / Circle, Start |
| Target box | T | |
| Camera: chase, top, whole arena, orbit | C; drag to orbit, wheel to zoom | |
| Slow motion | [ and ] | |

Ctrl+W closes a browser tab and no page can block it, so the sim asks "Leave site?" first. Click **Cancel** to keep driving.

**RC transmitter (EdgeTX / OpenTX, e.g. Radiomaster):** plug the radio in by USB, pick "USB Joystick (HID)" and
move a stick. The sim takes it for a radio wired the usual way (tank: CH1 left, CH2 right, CH3 weapon -100 % off to
+100 % full, CH4 a hammer saw's arm). If yours differs, change it in **Setup → 2 · Your controller**: drive mode,
channels and "reversed" take effect at once. With a radio the sim passes the channels straight through (rates 100 %,
expo 0 %), so the radio's own curves apply once.

**After a hit:** the weapon stays where you leave it: a hit does not switch it off. Switch it off yourself (Space, or
your weapon channel) and, with "ESC brakes the weapon when off" in Setup, the ESC's drag brake slows the blade.

**Mouse as a joystick:** press **M** (or the **Mouse** button). The mouse is captured and moves a stick (shown bottom
left): up / down is throttle, left / right steering, and it stays where you leave it like a held stick (Setup → Driving
curves: travel for full stick, and an optional spring back to centre). Right click centres it, the wheel is the weapon
throttle (10 % a notch), left click switches the weapon on / off. **Esc** lets the mouse go.

**Analog keyboards** (Wooting, Razer Huntsman V3 Pro, Keychron HE and similar): browsers cannot read how far a key is
pressed, but in the keyboard's gamepad mode (Wootility: Xbox or classic controller; Razer Synapse; Keychron Launcher)
it shows up as a controller, which they can. Turn that on, then in **Setup → 2 · Your controller → Analog keyboard** press
**Learn** beside each control and press its key all the way, then let go. Each control reads from where its stick or
trigger rests to where a full press takes it, so any layout works (XInput sticks, DirectInput axes, analog triggers).
Leave "ignore ordinary key presses" on: analog boards send the normal key too, which would read full the moment the key
actuates. The map is kept in your browser for this computer. It works for any controller laid out its own way, too.

**CSV** saves the last minute of driving: position, height, heading, pitch, roll, speed, commands, weapon rpm, battery
current and voltage.

## What it simulates

Full 3D: the chassis is a rigid body that pitches, rolls, wheelies, tips, flips and lands.

- **Wheels and tires.** Each tire is a spring and damper under its wheel's lowest point. It grips through a tire
  curve that rises, peaks and slides, on the load it actually carries. Weight shifts as it speeds up, brakes and
  turns, because the COG is above the floor.
- **Motors.** Back-EMF, winding resistance, the ESC's current limit, drag brake or coast, and gearbox losses in the
  right direction. Drive and weapon share one battery with internal resistance, so spinning the weapon up sags the
  drive.
- **The weapon's angular momentum rides in the chassis** (I ω' = M − ω × (I ω + H) − dH/dt):
  - spinning up twists the robot the other way about the weapon's axis: a horizontal weapon yaws it, a vertical one
    or a drum pitches it;
  - turning a robot with a spinning vertical disc or drum tilts it up (the gyro);
  - the drive's own rotors are gyros too.
- **Skids, the body and the weapon's rim** touch the floor, walls and ceiling with friction. A blade clipping a wall
  drags at its real tooth speed: it slows the blade and kicks the robot. A spinning blade tipped onto the floor does
  not rest on it as a smooth ring (that drove the robot like a powered wheel): each tooth strikes the floor once per
  pass, as a tooth strikes armour, with only the tooth's tip moving (steel on steel is over long before the bar bends)
  and at most the energy one hit may take.
- **Blade flex.** A blade is stiff in its plane but bends out of it, so a tooth coming down on the other robot's blade
  face pushes through the tip's own mass, not the whole robot (rigid, these pushes threw strikers up to 1.4 m).
- **Hits.** The floor pushes back during a hit (with friction), not after it, so a low blade's recoil slides and spins
  the robot instead of launching it. A rigid impulse would stop the blade dead on a solid hit; real armour crushes, so
  one tooth takes at most a fitted share of the blade's energy (Setup, advanced: tune it from slow-motion video).
- **The target box** is its own 3D body. A tooth hitting it is an impulse set by the blade's inertia, the target and
  your robot. It throws the target (a vertical sends it into the air), slows the blade and kicks your robot back,
  once per tooth.
- **Bite or glance.** A tooth strikes the face where its circle came in, so a face deep inside the circle is hit
  head-on and one near its edge only glancingly. The first tooth of a contact lands at a random point of its sweep,
  so it bites anywhere from nothing to the most it can. The deeper the bite, the likelier it catches. A caught tooth
  grips the face (`catch_mu`, fitted per class); a glancing one slides (`tooth_mu` 0.1, assumed). The struck body
  turns as if pushed `hit_lever` of the way out from its COG to the tooth (fitted per class). Each run has its
  own dice (`seed`).

## Checked against real NHRL fights

roborcv measures NHRL fights from BrettZone video and audio. The sim uses its numbers three ways:

1. **The cages.** NHRL 3 lb: 8 ft square. NHRL 12 and 30 lb: 16 ft square. Both come from roborcv's cage
   calibrations, and picking a robot picks its weight class's cage. Ceiling heights are assumed.
2. **Real robots** as stock robots: Buzzzz-Kill and Maximizer (12 lb), Pinevictus, Zenith and :3 (3 lb). Drive gear
   ratio and ESC limit, weapon gearing and blade mass are fitted so the sim, driven flat out, matches each robot's
   own fights: longest launch, top speed, weapon rpm (from its tone) and spin-up time. The blade mass is fitted at an
   assumed weapon motor and ESC limit (60 A at 3 lb, 150 A at 12 lb), so it is only as right as those guesses.
   Pinevictus is the exception: its beater's mass is fitted to how fast it turns with the beater at speed in its own
   fights (the gyro: more spin, slower turns), and its weapon ESC limit to its spin-up time.
   Buzzzz-Kill's layout and COG come from its CAD, :3's from its owner's top-view picture (scaled from its blade); the others are read off photos (about ±20 %). Maximizer's wheels
   are toed in, with its COG where their axles meet (the owner's word). Pinevictus's beater is two bars, not a disc:
   stopped, the floor can tip it flat, and upside down it rides on its rear wheels and bunny ears (the owner's word).
   Its weapon ESC is assumed to run both ways: upside down, **Invert the controls** also runs the beater backwards,
   so it still strikes upward. Run the upright way while inverted, each tooth drove the opponent into the floor and
   threw Pinevictus up. A weapon's `reverse: true` turns this on.
   `docs/real_robots.svg` draws them; `docs/pinevictus_check.svg` has Pinevictus's side views.
3. **Hits.** Three numbers per weight class are fitted on the class's real robots hitting each other many times at
   random (at 3 lb, Flapjack is a target too): the hit size (`hit_take`, the share of the blade's energy one tooth
   can take), so the struck robot's dv p90 is roborcv's measured p90; the tooth's lever (`hit_lever`, the share of
   its sideways offset from the struck robot's COG that turns it: a real tooth bites in and armour crushes, so the
   load acts nearer the face's middle; it softens the tipping as well as the turn: a low undercutter tooth at the
   struck robot's bottom edge tipped it over far more often than real hits launch robots), so the struck robot spins
   at roborcv's measured p50; and a caught tooth's
   grip (`catch_mu`), so the share of hits that throw a robot matches the launches roborcv logged per measured hit.
   Every robot in that class uses them, so a heavier or faster blade still hits harder. With the bare tooth point
   as the lever, struck 3 lb robots spun at twice the real rate, and Pinevictus's beater gyro turned that spin into
   a roll that threw it on most hits.
4. **Ghosts.** Pick a fight from the **Ghost** menu. Both robots replay as see-through boxes from roborcv's tracked
   paths. Pick "you are ..." to take one robot's place: you start where it started and drive against the other's
   real moves. Ghosts are not solid.

**[docs/CALIBRATION.md](docs/CALIBRATION.md)** sets the sim beside the fights: drive limits per class, each real
robot against its fights, turning with the weapon up (gyro), and hits.

**Measured or assumed.** Every fight number is a p5 / p50 / p95 interval across robot-fights. roborcv assumes each
robot's mass (98.5 % of the weight limit); speeds and turn rates do not depend on it, but impulses do. Weapon rpm
from a tone assumes one sound cycle per turn, so a two-tooth weapon may read double. Turn rates read at most
15.7 rad/s. Fight numbers say how robots were driven, so the sim is compared at full stick against each robot's best
moments (its p99s and its longest launch), measured with the same definitions (`src/metrics.js`, a port of
roborcv's).

To refresh after roborcv has processed more fights (from the roborcv-dev folder, with its venv):

```
PYTHONPATH=roborcv_data/stats .venv/Scripts/python <RoborDriveSim>/tools/export_roborcv.py
```

Then, in this folder, run `node tools/fit_robots.js`, `node tools/compare.js` and `node tools/draw_robots.js`.
`node tests/test_nhrl.js` checks the metric port, the cages, the ghosts and the real robots.

## AI opponent

Pick **Opponent: AI ...** (any stock robot) in the top bar. Both robots are solid and both weapons hit, in the cage
for the weight class. "AI drives yours too" lets you watch what your own robot can do.

**It is not machine learning.** It is a set of plain rules (`src/ai.js`), checked 100 times a second, and it gives
the same left / right / weapon sticks you do, so its robot obeys the same motors, grip, battery and gyro.

| State | What it does |
|---|---|
| spin-up | a short reaction at the start, then weapon on |
| approach | chases a lead point (where you will be, from your speed), weapon first, at its cruise speed. It holds off at its standoff distance until its weapon is up to speed |
| line up | in range but not pointed at you: turns on the spot |
| strike | drives in at its hit speed until a tooth lands, it misses, or 1.5 s pass |
| back off | reverses away, weapon still toward you, drifting off the walls |
| wait | faces you; goes again once its weapon has spun back up |
| unstick | it is driving but has not moved for 0.8 s (a wall, a corner, on top of you): it twists out, the other way each time |

Its knobs come from how that robot drove in NHRL fights (roborcv, `src/nhrl_data.js`): its own fights where roborcv
has them, else its class's pooled robots (Flapjack uses the 3 lb undercutters).

**Turning with a drum or beater up.** The spinning weapon loads one side as the robot turns, so a light stick only
walks it in a circle. Like a real driver, it turns these robots on the spot at full stick, in short bursts, when it is
over 20 deg off target. Each robot's weapon-up turn rate is measured at the start with a test spin (Pinevictus
2.85 rad/s, its blade fitted to 2.77 over 0.5 s windows of its fights). In AI fights Pinevictus turns at 2.1 to 3.0 rad/s
p90 over the same 0.5 s windows (real 2.8), and spends 28 to 47 % of the time at a wall (real 28 %). Zenith's hits
sometimes spin it faster than it steers (6.9 rad/s p90 against a typical Zenith).

**Its robot's other quirks**, each found with a short test at the start or a check while it drives:

| Quirk | What it does |
|---|---|
| upside down with a reversible drum or beater | runs the weapon backwards, so its teeth still strike up and away (as the app does for you) |
| the weapon's spin-up twists the robot round (Flapjack: 65 % of its weight on a skid) | holds the sticks centred while the weapon speeds up |
| tipped over 25 deg for 0.3 s (a spinning weapon's gyro holds it up on its edge) | lets the weapon brake and centres its sticks until it is within 10 deg of flat (the best way down for every robot in a sim test). Still up after 4 s, it spins on the spot |

| Knob | From |
|---|---|
| cruise speed | p90 of its speed while apart (`vtop`) |
| hit speed | its median speed in the 0.2 s before a touch (`hit_speed_p50`) |
| turn rate, best turn | its p90 and p99 turn rates (`turn`, `turn99`), against its robot's own full-stick spin |
| aim before it strikes | the opponent's median angle off its front at its hits (`off_front_p50`) |
| standoff | the class's "apart" distance, times how far it backs off per bit it drives in (`retreat_share / closing_share`) |
| how soon it goes again | the share of hits it drove in (`initiated_share`) |
| how much it avoids walls | its time within 0.3 m of a wall (`wall_share`) |

**Levels.** *Typical*: its median fight, 0.2 s to react. *Best real driver*: its best fights (p95), 0.12 s.
*Peak*: no human limits: it sees you as you are now, decides every 10 ms, drives at full stick and turns as fast as
the robot can. Only the physics holds it back.

**Robot on robot** (`src/match.js`). Each robot's hull, weapon rim and wheel treads are pushed out of the other's
solid (the outline of its body and wheels) by springs and dampers with friction. A tooth strikes exactly as on the
target box: where its circle came in, biting or glancing with the same seeded dice (`toothEntry`, `toothPush`), with
the `hit_take` cap and the floor pushing back. It can land on the other robot's weapon too: then the struck blade's
own spin is in the strike (its rim's speed, and the push speeds or slows it), and a thin blade crossing a wide drum
at an angle finds the drum where it cuts through it. Momentum is kept exactly. In the app each match rolls fresh dice.
In AI fights (3 lb, typical level, 6 robot-minutes) 22 % of hits throw the other robot 8 cm or more (real: 12 %),
p50 0.24 m (real 0.23 m), p90 0.72 m (real max 0.36 m). The old along-the-tooth impulse threw on 35 %, p50 0.40 m. Not modelled yet: wedges lifting.
Upside down, a vertical weapon's teeth strike the floor and can right the robot (chaos self-righting: Whopper with its
hoop in about 1.2 s, Pinevictus with its beater after about 6 s of hopping); a closed hoop strikes with all of its ring behind the
tooth, a bar with its tip. `node tests/test_ai.js` checks momentum, the AI finding and
hitting a still robot within 10 s, and a 60 s AI-vs-AI match without getting stuck on a wall.

## Where the physics comes from

It is REDblocks' Flapjack drive model made general: any wheels, skids and weapon. Set up the way the REDblocks 3D model
of Flapjack was (5S, no weapon), it gives the same answers:

| Flapjack | REDblocks 3D | RoborDriveSim |
|---|---|---|
| launch, time to 8 ft / 1 m | 0.805 / 0.467 s | 0.804 / 0.466 s |
| share on the wheels while they spin up | 74 % | 77 % |
| top speed | 4.275 m/s | 4.275 m/s |
| bus sag at 20 A | 16.50 V | 16.50 V |
| point turn, 90 / 180 / 360 deg | 0.175 / 0.253 / 0.379 s | 0.174 / 0.252 / 0.378 s |
| peak yaw rate | 1692 deg/s | 1691 deg/s |
| drag-brake stop from top speed | 0.83 s, 1.80 m | 0.82 s, 1.80 m |
| weapon spin-up yaw, brake on | 21 deg | 17 deg |

Run the checks with `node tests/test3d.js` (3D), `node tests/test_motors.js` (the motor catalog) and `node tests/run_tests.js` (the flat model it started from, plus
the driving curves). No packages are needed. `reference/flapjack_drive_legacy.py` is the original.

One thing it found: drive Flapjack hard while its weapon spins up, and the tires have no grip left to resist the
spin-up torque, so the chassis twists round. At about 2000 deg/s the drive motors' rotors act as gyros, and that is
enough to lift a wheel on its narrow wheel-to-skid tipping line. This depends on the weapon ESC limit and the rotor
inertia, both estimates.

The big-wheel archetype's body swings on its axle and its legs stop it only one way. With the vertical blade's front
moving down, spin-up presses the legs into the floor. Spun as an uppercut, the kick tips the nose down, the blade
touches the floor and it faceplants.

The big-wheel archetype also shows the drive-while-spinning-up effect harder. Spin its bar up while driving flat out and the chassis twists
round; its big wheels are gyros, so the yaw rolls it onto one wheel. Spin up first, then drive, and it is fine.

## Limits

- A hammer saw's arm (Sting Operation) is a joint driven by a geared DC motor (stall torque, free speed, holding when the
  stick is centred). What its saw touches pushes the arm back; a bite flings it up. Its swing time (0.2 s for 170
  degrees) and stall torque (2 N m) are assumed: no arm speeds are measured yet. Its forks are not solid
  yet, so an opponent does not ride up onto them.

- A flat, rigid floor and walls. Contacts are springs and dampers (tires 20 kN/m, metal 200 kN/m). A hit is an
  impulse at one tooth, not a deformation.
- Tipped landings with the blade spinning settle too slowly. Dropped 20 to 40 cm onto an edge, the sim's 3 lb
  horizontal spinners are flat again after a median 1.2 to 1.9 s, and about one in five still rides an edge at 3 s.
  The video of 23 real throws (roborcv) gives a median 0.4 s and 1.0 s at worst. Riding on one wheel, the robot is a
  spinning top on a sticking point, and the sim loses too little there; tyre twist, contact damping and blade speed
  were each tried and are not it. In AI fights Flapjack rides tipped 5 to 8 % of the time (was 37 to 55 %); Pinevictus and Zenith 20 to 27 %.
- The archetypes' numbers and the parts marked "estimate" are typical values, not measurements: replace them with
  yours. Flapjack is still in CAD: its weight, COG split, track, axle-to-skid and wheel size come from the CAD, and its
tire and skid grip from hand tests on painted wood (a wide error bar).
  Its blade height (9 mm) and weapon ESC limit (30 A, for about a 1 s spin-up) are guesses.
