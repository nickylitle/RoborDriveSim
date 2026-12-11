/* node tools/fit_robots.js : build the real NHRL robots from what roborcv measured, write src/nhrl_robots.js.
 *
 * Each robot starts from a layout: Buzzzz-Kill's from its CAD, the others read off their photos on the NHRL wiki (sizes
 * scaled from an assumed wheel or body width, so about +/- 20 %). Then the numbers nobody published are solved so the
 * sim, driven flat out and measured the way roborcv measures fights (src/drill.js + src/metrics.js), matches the
 * robot's own fights:
 *   drive gear ratio   -> its top speed: the p75 over its fights of v99 (p50 below 6 fights)
 *   drive ESC limit    -> its launch: the longest launch it made in any fight (metres in 0.5 s from rest). Its
 *                         typical best launch is how hard it was driven; the longest is evidence of what it can do.
 *                         Kept to 5 to 150 A: if that cannot reach the launch, it is reported, not forced.
 *   weapon speed limit -> its weapon tone (rpm, assuming one sound cycle per turn)
 *   weapon blade mass  -> its spin-up (median time to 90 % of full speed), at an assumed ESC limit a builder would
 *                         use (60 A at 3 lb, 150 A at 12 lb); the blade's mass was a guess anyway
 *   hits               -> two values per weight class, fitted together on the class's robots hitting each other
 *                         many times at random (src/drill.js hitsOn): the hit size (hit_take, the share of the
 *                         blade's energy one tooth can take) so the struck robot's dv p90 is the class's measured p90,
 *                         and a caught tooth's grip (catch_mu) so the share of hits that throw a robot matches the
 *                         launches roborcv logged per measured hit. Every robot in the class then uses them, so a
 *                         heavier or faster blade still hits harder.
 * A robot roborcv has not processed yet (Zenith) is fitted to its class's pooled fights instead: the p90 launch and the
 * p75 top speed of all 3 lb horizontal spinners and undercutters, marked so.
 * WEAPON_ONLY=1 keeps the drive fit already in src/nhrl_robots.js (the drive drills take minutes).
 * Run again after tools/export_roborcv.py (more fights). Writes only src/nhrl_robots.js.
 */
"use strict";
const fs = require("fs"), path = require("path");
const B = require("../src/robots.js"), P = require("../src/physics.js"), Dr = require("../src/drill.js"), D = require("../src/nhrl_data.js");
const clone = o => JSON.parse(JSON.stringify(o));
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
const w = (x, y, d, side, o) => Object.assign({ x, y, d, side, driven: true, w: 26 }, o || {});
const tan = deg => Math.tan(deg * Math.PI / 180);

// Buzzzz-Kill's top view from its CAD (sent by the owner): a 12 in blade (owner's best memory) sets the scale,
// 0.521 mm a pixel. Origin at the drive axle centre, x forward. Wheel axle y 185 px, COG (black-and-white marker)
// y 347 px, blade hub y 463 px, all on the centre line; wheel centres 550 px apart, wheels 195 px across.
const BUZZ = {
  name: "Buzzzz-Kill", archetype: "12 lb horizontal undercutter, 2WD at the back, V wedge under the blade",
  mass_g: 5361, cog: { x: 84, y: 0, h: 40 }, moi_auto: true,
  body: { pts: [[-75, 124], [-75, -124], [60, -124], [95, -165], [205, -25], [205, 25], [95, 165], [60, 124]], z0: 22, z1: 90 },
  wheels: [w(0, 143, 102, "L"), w(0, -143, 102, "R")], linked: false, motors_per_side: 1,
  tire: "cleats", skids: [{ x: 195, y: 20, type: "steel" }, { x: 195, y: -20, type: "steel" }],
  drive: { motor: "rep_pro_brushless_2207_1900kv", esc_A: 40, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 1300, R_mohm: 25 },
  weapon: { type: "horizontal", x: 142, y: 0, z: 12, d: 305, mass_g: 1100, shape: "bar", thick: 12.7, teeth: 2, dir: 1,
            motor: "m4250_600", motors: 1, ratio: 1.5, esc_A: 80 },
};

// Maximizer, a "thagomizer" (NHRL wiki photos, 2023 to 2024; scale from its box being about 240 mm across the wheels):
// a box with a bent AR500 wedge and forks at the front, two toed-in wheels at the box's back corners, and a long
// tapering tail with a 15 mm Hardox key (horizontal blade) at its far end. x forward = the wedge; the blade trails.
// The owner: its COG sits where the toed-in axles meet. The wiki: toe-in puts the turning axis near the COG, and a
// 180 degree turn from rest takes 0.3 s. Toe angle assumed 10 degrees ("slightly angled").
const MAX_TOE = 10, MAX_TRACK = 120;
const MAXIMIZER = {
  name: "Maximizer", archetype: "12 lb thagomizer: wedge box with toed-in 2WD, horizontal key blade at the end of a long tail",
  mass_g: 5361, cog: { x: +(-MAX_TRACK * tan(MAX_TOE)).toFixed(1), y: 0, h: 35 }, moi_auto: true,
  body: { pts: [[150, 95], [150, -95], [-60, -100], [-85, -70], [-310, -32], [-310, 32], [-85, 70], [-60, 100]], z0: 10, z1: 80 },
  wheels: [w(0, MAX_TRACK, 76, "L", { toe: MAX_TOE, w: 25 }), w(0, -MAX_TRACK, 76, "R", { toe: MAX_TOE, w: 25 })], linked: false, motors_per_side: 1,
  // the wedge's edge rides 3 mm up (it touches when the robot pitches forward); the tail rests on a skid under the blade
  tire: "cleats", skids: [{ x: 150, y: 70, type: "steel", gap: 3 }, { x: 150, y: -70, type: "steel", gap: 3 }, { x: -330, y: 0, type: "steel" }],
  drive: { motor: "rep_pro_brushless_2207_1900kv", esc_A: 40, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 1300, R_mohm: 25 },
  weapon: { type: "horizontal", x: -330, y: 0, z: 15, d: 190, mass_g: 800, shape: "disc", thick: 15, teeth: 2, dir: 1,
            motor: "m4250_600", motors: 1, ratio: 1.5, esc_A: 150 },
};

// Pinevictus, from the wiki photo and roborcv's overhead frames (Dec 2025): a low near-rectangle with a block at each
// corner. The beater (a rectangular steel loop on a cross axle) sits in a slot at the front between two side rails;
// each rail is an upright beside the slot, a front wheel just outside it, and a side wall. Rear wheels at the back
// corners. Overall 228 x 185 mm to the beater's sweep (roborcv's overhead footprint, 240 x 179 at p25). The 40 mm wheels
// stand 3 mm proud of a 37 mm body. The loop's axle is level with the wheel tops (40 mm) and it sweeps 76 mm, 2 mm
// off the floor. The uprights rise into UHMW "bunny ears" just under the sweep: upside down (owner) the spinning
// beater catches the floor and rights it, as Whopper's hoop does.
// The beater's weight puts the COG 9 mm ahead of centre. Wiki: Repeat Pro 2006 drive, BadAss 2315 1110 KV weapon, 6S.
// Assumed (not seen yet): its weapon ESC runs both ways, so upside down the beater is spun backwards and still hits
// upward. Run the upright way while inverted, every tooth drove the opponent into the floor and threw Pinevictus up.
const PINE = {
  name: "Pinevictus", archetype: "3 lb beater: low 4WD rectangle, a rectangular steel loop beater in a slot at the front between two side rails, front wheels beside the beater, hinged forks",
  mass_g: 1341, cog: { x: 9, y: 0, h: 22 }, moi_auto: true,
  // the rectangle, less the beater's slot at the front (the loop sweeps 11 mm past the rails). Its sides are rounded or
  // angled (owner): their top edges rounded, half the body high (assumed), so it does not stop on its side
  body: { pts: [[-112, 92], [-112, -92], [105, -92], [105, -48], [30, -48], [30, 48], [105, 48], [105, 92]], z0: 1, z1: 37, sides_round: true },
  wheels: [w(80, 72, 40, "L", { w: 20 }), w(-100, 72, 40, "L", { w: 20 }), w(80, -72, 40, "R", { w: 20 }), w(-100, -72, 40, "R", { w: 20 })],
  linked: false, motors_per_side: 1, wheel_color: 0xc0789a,
  // how it looks (drawing only), from the wiki photo (2023): red TPU side pods between the corner wheels, their edges
  // rounded; a dark chassis under a carbon top plate; white UHMW uprights either side of the beater, each rising into
  // an arched "bunny ear"; teal TPU blocks at the front corners with dark steel forks hinged on them, hanging to the floor
  look: [...[1, -1].map(s => ({ pts: [[-80, 55 * s], [60, 55 * s], [60, 92 * s], [-80, 92 * s]], z0: 1, z1: 37, chamfer: 8, color: 0xc8312f })),
         { pts: [[-112, -62], [30, -62], [30, 62], [-112, 62]], z0: 3, z1: 33, color: 0x2a2d33 },
         ...[1, -1].map(s => ({ pts: [[-118, 55 * s], [-82, 55 * s], [-82, 62 * s], [-118, 62 * s]], z0: 3, z1: 30, color: 0xeeeeea })),
         { pts: [[-108, -66], [40, -66], [52, -50], [52, 50], [40, 66], [-108, 66]], z0: 33, z1: 35.5, color: 0x1b1d21, metal: true },
         { pts: [[-60, -30], [-15, -38], [5, -30], [5, 18], [-15, 26], [-60, 18]], z0: 35.5, z1: 36, color: 0xf2f0ea },
         ...[[48, 58], [-58, -48]].map(([y0, y1]) => ({ side: true, pts: [[52, 12], [52, 46], [64, 54], [71, 74], [88, 76.5], [98, 60], [102, 34], [100, 12]],
            holes: [{ c: [78, 40], r: 4 }, [[77, 56], [80, 70], [88, 71], [93, 58]]], y0, y1, color: 0xf3f3ee })),
         ...[1, -1].map(s => ({ pts: [[100, 48 * s], [114, 48 * s], [114, 80 * s], [106, 88 * s], [100, 88 * s]], z0: 1, z1: 28, chamfer: 3, color: 0x3fc1c9 })),
         ...[[58, 66], [-66, -58]].map(([y0, y1]) => ({ side: true, pts: [[98, 22], [106, 26], [138, 2], [136, 0], [102, 14]], y0, y1, color: 0x44474d, metal: true })),
         { side: true, pts: [...Array(16).keys()].map(i => [78 + 13 * Math.cos(i * Math.PI / 8), 40 + 13 * Math.sin(i * Math.PI / 8)].map(v => +v.toFixed(1))), y0: -47, y1: -41, color: 0xb87333, metal: true }],
  // the hinged forks hang from the front corner blocks to the floor (1 mm gap so the wheels carry the robot); the
  // bunny ears' tops sit 76.5 mm up, just under the beater's 78 mm sweep (owner: upside down, the spinning beater
  // catches the floor and rights it; 1.5 mm under is assumed)
  tire: "urethane", skids: [{ x: 132, y: 62, type: "steel", gap: 1 }, { x: 132, y: -62, type: "steel", gap: 1 },
                            { x: 85, y: 54, type: "uhmw", gap: 76.5 }, { x: 85, y: -54, type: "uhmw", gap: 76.5 }],
  drive: { motor: "rep_pro_brushless_2006_1900kv_drive_27_1", esc_A: 12, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 550, R_mohm: 45 },
  weapon: { type: "drum", x: 78, y: 0, z: 40, d: 76, mass_g: 300, shape: "beater", thick: 80, teeth: 2, dir: 1, reverse: true, color: 0x8d9196,
            motor: "ba2315_1110", motors: 1, ratio: 1.5, esc_A: 60 },
};

// Zenith (NHRL wiki render; scale from its rear bar being about 220 mm across): a T. Two wheels at the ends of a wide
// rear bar, inside rounded TPU end caps; a narrow neck running forward, and a horizontal blade on a belt at the front
// of the neck, riding on a skid under its hub. The blade spans about 0.65 of the bar in the render (it is nearer the
// camera), so about 140 mm. The rounded caps matter: with square bar ends and a blade nearly as wide as the bar, it
// stood on its side on the bar end and the blade's rim. The wheels show through the caps front and back, so their
// treads reach the back of the bar (1.5 mm proud): on its end it rests on its round wheels and falls off, as the real one
// gets off its end. Its builder lists no parts, so motors and battery are assumed.
// The owner (2026-12-08): its blade is 7 to 8 in across (190 mm taken) with a counterweight, so one tooth (the render
// span above was likely its counterweight side), about 3 mm off the floor as undercutters run (2 to 4 mm); the robot
// is a little wider than Flapjack (about 228 mm over its wheels), so the rear bar is widened 7 % (about 240 mm,
// assumed); and its COG sat too far back: 60 mm ahead of the axle (assumed: blade, hub and belt motor at the front
// of the neck, about a third of its weight). roborcv's overhead footprint, 243 x 201 mm at p25 over 12 fights, sizes
// it as Pinevictus's did (237 x 185 mm): about the same length, the width read narrower than the owner's
// The blade's place (2026-12-11; the owner: not that far ahead of the wheels, no number): from that footprint. Its
// 243 mm runs from the bar's back (-21) to the blade's tip, so the blade's centre is 243 - 21 - 95 = 127 mm ahead of the
// axle, or 115 mm if the footprint reads 5 % long as Pinevictus's did: 121 taken (it was 150, from the render). Blade
// about 280 g and 40A urethane tires (owner)
const ZW = 1.07, zw = pts => pts.map(([x, y]) => [x, Math.round(y * ZW)]);
const ZENITH = {
  name: "Zenith", archetype: "3 lb wheeled undercutter: a T, wheels at the ends of a wide rear bar, a big belt-driven blade at the front of a neck",
  mass_g: 1341, cog: { x: 60, y: 0, h: 22 }, moi_auto: true,
  body: { pts: zw([[-5, 112], [-17, 106], [-21, 94], [-21, -94], [-17, -106], [-5, -112], [8, -112], [22, -106], [28, -92], [28, -26],
               [121, -26], [121, 26], [28, 26], [28, 92], [22, 106], [8, 112]]), z0: 6, z1: 42 },
  wheels: [w(0, 107, 45, "L", { w: 18 }), w(0, -107, 45, "R", { w: 18 })], linked: false, motors_per_side: 1,
  tire: "urethane40", skids: [{ x: 121, y: 0, type: "steel" }],     // 40A urethane (owner)
  drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 20, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 650, R_mohm: 50 },
  weapon: { type: "horizontal", x: 121, y: 0, z: 6, d: 190, mass_g: 280, shape: "bar", thick: 6, teeth: 1, dir: 1,
            motor: "rep_belt_drive_2812_1800kv", motors: 1, ratio: 1.5, esc_A: 60 },
};

// :3 (the owner's top-view picture, 2026-12-08): a wide rear plate with its wheels in wells at the back corners,
// its sides angled in to a rounded pod round the blade's bolt, a two-tooth S bar blade. Scaled from the blade (190 mm,
// the owner's 7 to 8 in for undercutters; about +/- 10 %): COG 54 mm ahead of the axle (the owner's mark), the bolt
// 108 mm, its skid under the bolt; foam tires (owner); motors and battery assumed, as Zenith's
const THREE = {
  name: ":3", archetype: "3 lb undercutter: a wide plate, wheels at the back corners, a two-tooth S blade on a front pod",
  mass_g: 1341, cog: { x: 54, y: 0, h: 22 }, moi_auto: true,
  body: { pts: [[-51, -103], [-51, 105], [-41, 112], [41, 112], [81, 74], [87, 51], [124, 47], [148, 28], [156, 0], [148, -28],
               [124, -47], [87, -51], [81, -73], [41, -111], [-41, -111]], z0: 5, z1: 40 },
  wheels: [w(0, 88, 78, "L", { w: 24 }), w(0, -88, 78, "R", { w: 24 })], linked: false, motors_per_side: 1,
  tire: "foam", skids: [{ x: 108, y: 0, type: "steel" }],
  drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 20, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 650, R_mohm: 50 },
  weapon: { type: "horizontal", x: 108, y: 0, z: 6, d: 190, mass_g: 250, shape: "bar", thick: 6, teeth: 2, dir: 1,
            motor: "rep_belt_drive_2812_1800kv", motors: 1, ratio: 1.5, esc_A: 60 },
};

// TurboFIEND (builder Dima), from the NHRL wiki photo; no CAD, and roborcv keeps no footprint for it, so every size is
// scaled from the photo against a typical 3 lb robot (about +/- 20 %). A "wide vert": a wide red TPU box lying across
// the robot, one wheel at each end inside a yellow guard, a narrow two-tooth steel disc in a slot at the middle of the
// front with its orange pulley beside it, and two long red-and-yellow forks running forward and down from the front
// corners to the floor. The disc sits low, its rim 4 mm off the floor (assumed). Its wiki lists the body, weapon drive
// and power as TBA: the motors and battery are assumed (common 3 lb parts) and the fit sets their gearing and currents
// to its fights. The disc's top stands a little above the box (photo): 72 mm across, its axle 40 mm up. No weapon tone
// of its own: the class's median for vertical spinners (about 17,600 rpm: a 148 mph tip, inside the tip-speed rule)
const TURBO = {
  name: "TurboFIEND", archetype: "3 lb wide vertical spinner: a wide 2WD box, a narrow two-tooth disc in a slot at the front, two long forks",
  mass_g: 1341, cog: { x: 6, y: 0, h: 26 }, moi_auto: true,
  body: { pts: [[-42, 100], [-42, -100], [40, -100], [40, -10], [12, -10], [12, 10], [40, 10], [40, 100]], z0: 6, z1: 52 },
  wheels: [w(-6, 112, 54, "L", { w: 20 }), w(-6, -112, 54, "R", { w: 20 })], linked: false, motors_per_side: 1, wheel_color: 0x2b2b2b,
  // how it looks (drawing only): the red box with its corners eased, two strips of black tape across the top and a pink
  // dot; the yellow guards outside the wheels; the forks as side profiles, a yellow outer layer and a red inner one;
  // the red TPU shroud under the disc's front and the orange pulley on the disc's left
  look: [{ pts: [[-42, 100], [-42, -100], [40, -100], [40, -10], [12, -10], [12, 10], [40, 10], [40, 100]], z0: 6, z1: 52, chamfer: 4, color: 0xc8231e },
         ...[[-20, -8], [10, 22]].map(([y0, y1]) => ({ pts: [[-42, y0], [36, y0], [36, y1], [-42, y1]], z0: 52, z1: 52.6, color: 0x1a1a1a })),
         { pts: [...Array(12).keys()].map(i => [-14 + 7 * Math.cos(i * Math.PI / 6), 62 + 7 * Math.sin(i * Math.PI / 6)].map(v => +v.toFixed(1))), z0: 52, z1: 52.8, color: 0xff3d8b },
         ...[1, -1].map(s => ({ side: true, pts: [[-40, 12], [-34, 50], [22, 56], [52, 40], [50, 22], [20, 8]], y0: s > 0 ? 123 : -131, y1: s > 0 ? 131 : -123, color: 0xd8ef1c })),
         ...[1, -1].map(s => ({ side: true, pts: [[24, 46], [40, 50], [150, 6], [150, 0], [138, 0], [30, 30]], y0: s > 0 ? 88 : -100, y1: s > 0 ? 100 : -88, color: 0xd8ef1c })),
         ...[1, -1].map(s => ({ side: true, pts: [[28, 42], [40, 46], [148, 4.5], [148, 1.5], [36, 34]], y0: s > 0 ? 91 : -97, y1: s > 0 ? 97 : -91, color: 0xc8231e })),
         { side: true, pts: [[14, 6], [44, 6], [58, 14], [60, 24], [40, 22], [16, 18]], y0: -10, y1: 10, color: 0xb81e1a },
         { side: true, pts: [...Array(16).keys()].map(i => [36 + 12 * Math.cos(i * Math.PI / 8), 40 + 12 * Math.sin(i * Math.PI / 8)].map(v => +v.toFixed(1))), y0: -16, y1: -6, color: 0xe08a2c, metal: true }],
  // the fork tips on the floor (1 mm up, so the wheels carry it; they meet walls too)
  tire: "urethane", skids: [{ x: 148, y: 94, type: "uhmw", gap: 1, wall: true }, { x: 148, y: -94, type: "uhmw", gap: 1, wall: true }],
  drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 20, brake: true, drive_V: 0 },
  battery: { cells: 4, mAh: 650, R_mohm: 45 },
  weapon: { type: "vertical", x: 36, y: 0, z: 40, d: 72, mass_g: 150, shape: "disc", thick: 8, teeth: 2, dir: 1, color: 0x34363a,
            motor: "rep_2207_antweight_battle_ready_hubmotor_1800kv", motors: 1, ratio: 1.5, esc_A: 50 },
};

// Sting Operation (a hammer saw), its metal-fork build (Feb 2025 to May 2026), built up part by part with its owner
// checking each against the robot. Plan sizes from the cage's overhead camera: still frames before the fight, mapped
// onto the floor 40 mm up through roborcv's calibration for that cage (nhrl_feb25_3lb EX-eaaf8da40a3a4f94, 3 s before
// the start; about +/- 5 mm). Side shapes and heights from the mobile cameras' close-ups before the fights (W-61 and
// nhrl_may26pro_3lb EX-f194b0583e354b7f; about +/- 20 %). Robot frame: mm, x forward, y left, z up; the origin the
// carbon body's lateral middle.
//  - body: a box of two carbon plates on standoffs, black between; the top plate in two lobes either side of the arm
//  - wheels: four 40 mm tan wheels, 30 wide, in two pairs just outside the body, belt-linked a side
//  - bumper: one neon-yellow TPU shell, a U round the body and wheels (a divider between each pair's wheels), its
//    front corners standing out past its sides; the front a shallow wedge (70 mm ahead at the floor, 50 at its top)
//  - forks: two 6.35 mm steel plates on edge at y +-60, each a long thin triangle: a thick hook up the bumper's face
//    curling forward at its top (it keeps robots from riding up over the forks), a bar from it to the floor at x 214
//    with a hook standing up and back at its tip, and a thin brace along the floor back to the bumper's foot. Their
//    tips meet the floor and walls (skids); they are not a solid an opponent drives onto (ground game: not modelled)
//  - arm: one black plate on the blade's +y side, from a yellow gear at the pivot (x 8, 52 up), 155 mm to the blade's
//    axle; it rests lying back (173 degrees), the blade low past the tail, and swings over the top until the blade
//    meets the floor between the fork tips (3 degrees)
//  - blade: measured on the W-61 front-left frame (15 s before the start): the spoked ring bolted beside it is a true
//    circle on the axle, so its ellipse (0.59 as wide as tall) undoes the camera's angle; the tooth tip 63.5 mm (a 5 in
//    swing). One big tooth (an 18 mm slanted tip); the body round and serrated (4 mm teeth every 10 degrees) on its
//    counterweight side, 49 mm out, close round the ring (41 mm) on the tooth's trailing side and cut straight down
//    from the tooth on its leading side. It balances to 1.9 mm (the reading's error). 4 mm steel (front-on, the
//    tooth's edge 18 px against the 95 px hub): 201 g, 2.19e-4 kg m2, with the hub motor's can 2.24e-4. Its outline is
//    turned half a turn from the frame's, so it stands as filmed with the arm lying back; it spins with dir -1 (owner).
//    The spoked ring is left out
//  - cog: the parts placed (the blade, its hub and the arm, 427 g, rest behind the tail): assumed
// The drive motors, battery, weapon motor and the arm's speed and torque are assumed
const STING = (() => {
  const round = (x0, x1, y0, y1, r, n = 4) => {                       // a rounded rectangle's outline
    const P = [], c = [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]];
    for (const [cx, cy, a0] of c) for (let i = 0; i <= n; i++) { const a = (a0 + 90 * i / n) * Math.PI / 180; P.push([+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)]); }
    return P;
  };
  const arc = (cx, cy, r, a0, a1) => [...Array(5).keys()].map(i => { const a = (a0 + (a1 - a0) * i / 4) * Math.PI / 180; return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)]; });
  const circ = r => [...Array(20).keys()].map(i => [+(r * Math.cos(i * Math.PI / 10)).toFixed(2), +(r * Math.sin(i * Math.PI / 10)).toFixed(2)]);
  const YEL = 0xd4f01a, CARBON = 0x26272b, PLATE = 0x3a3b40, STEEL = 0x8e9298;
  const shell = [[70, 160], [50, 172], [20, 172], [20, 155], ...arc(-60, 143, 12, 90, 180), [-72, 131], [-30, 131], [-30, 101], [-12, 101], [-12, 131],
                 [25, 131], [25, -131], [-12, -131], [-12, -101], [-30, -101], [-30, -131], [-72, -131], ...arc(-60, -143, 12, 180, 270), [20, -155],
                 [20, -172], [50, -172], [70, -160]];
  const fork = [[69, 2.5], [66, 12], [63, 26], [61, 38], [61, 48], [63, 55], [68, 60], [75, 62], [78, 57], [72, 53], [70, 45], [70.5, 35], [73, 22],
                [188, 7], [198, 16], [202, 14], [214, 1], [210, 0.5]], forkHole = [[84, 8], [148, 4.6], [84, 14]];
  const blade = [[-45.6, -44.2],[-33.9, -34.8],[-29.1, -28.9],[-33.3, -24.0],[-35.6, -20.4],[-37.8, -15.9],[-40.0, -9.1],[-41.0, -2.0],[-40.8, 4.5],[-40.1, 8.7],[-38.5, 14.2],[-38.4, 18.1],[-34.4, 23.4],[-37.2, 26.3],[-32.0, 31.2],[-34.2, 34.5],[-27.9, 38.7],[-29.4, 42.3],[-25.5, 42.9],[-20.8, 43.0],[-21.5, 46.6],[-17.6, 46.5],[-12.9, 45.8],[-13.0, 49.5],[-9.2, 48.6],[-4.8, 47.1],[-4.2, 50.7],[1.0, 48.3],[3.5, 46.8],[4.6, 50.3],[8.6, 47.6],[11.4, 45.1],[13.2, 48.4],[16.6, 44.9],[18.9, 42.0],[21.2, 44.9],[22.9, 42.6],[25.7, 37.7],[28.4, 40.2],[31.5, 32.4],[34.6, 34.3],[36.3, 26.1],[39.6, 27.5],[39.9, 24.7],[39.8, 19.2],[43.4, 20.0],[42.2, 11.9],[45.8, 12.1],[44.8, 8.5],[43.2, 4.4],[46.8, 3.9],[45.7, 1.4],[43.0, -3.2],[46.5, -4.2],[43.8, -7.9],[33.0, -27.3],[4.2, -37.7],[-30.6, -52.0]];
  const wh = (x, y, side) => w(x, y, 40, side, { w: 30 });
  const L = 155, LO = 3, REST = 173, PX = 8, PZ = 52, rad = Math.PI / 180;
  return {
    name: "Sting Operation", archetype: "3 lb hammer saw: a wide 4WD carbon box in a neon-yellow TPU wedge, two long steel forks, a one-tooth blade on one arm that rests lying back and swings over the top",
    // inertia: the estimate for the chassis alone (robots.js estimateMoi3), held here so the forks in the outline below
    // do not count as a slab of chassis
    mass_g: 1355, cog: { x: -30, y: -3, h: 34 }, moi_auto: false, moi_gmm2: 2.271e7, moi_roll: 1.206e7, moi_pitch: 1.150e7,
    // the solid: the bumper's outline and the two fork plates out to their tips, so weapons and robots meet the forks.
    // Between the forks and beside them it is open (match.js pockets: what drives in there meets the forks and the
    // bumper's face, not a wall across the fork tips)
    body: { pts: [[-72, 155], [-72, -155], [20, -155], [20, -172], [50, -172], [70, -160],
                  [70, -63.2], [214, -63.2], [214, -56.8], [70, -56.8], [70, 56.8], [214, 56.8], [214, 63.2], [70, 63.2],
                  [70, 160], [50, 172], [20, 172], [20, 155]], z0: 3, z1: 44 },
    wheels: [wh(-50, 116, "L"), wh(4, 116, "L"), wh(-50, -116, "R"), wh(4, -116, "R")],
    linked: true, motors_per_side: 1, wheel_color: 0xb59b7a, hub_color: 0x1d1d1f,
    look: [{ pts: round(-64, 34, -97, 97, 10), z0: 6, z1: 8, color: CARBON },
           { pts: round(-62, 32, -95, 95, 9), z0: 8, z1: 38, color: 0x141416 },
           { pts: round(-62, 28, 25, 87, 12), z0: 38, z1: 40.5, color: PLATE },
           { pts: round(-60, 24, -93, -7, 12), z0: 38, z1: 40.5, color: PLATE },
           { pts: shell, ztop: [[-72, 44], [50, 44], [70, 4]], zbot: [[-72, 3], [70, 3]], color: YEL },
           ...[1, -1].map(s => ({ side: true, pts: fork, holes: [forkHole], y0: s * 60 - 3.175, y1: s * 60 + 3.175, color: STEEL, metal: true }))],
    tire: "urethane", skids: [{ x: 210, y: 60, type: "steel", gap: 1, wall: true }, { x: 210, y: -60, type: "steel", gap: 1, wall: true }],
    drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 20, brake: true, drive_V: 0 },
    battery: { cells: 4, mAh: 650, R_mohm: 45 },
    // x, z: where the blade strikes, swung down (the drills and the AI read where its weapon is)
    weapon: { type: "vertical", x: +(PX + L * Math.cos(LO * rad)).toFixed(1), y: -12, z: +(PZ + L * Math.sin(LO * rad)).toFixed(1), d: 127,
              mass_g: 226, shape: "disc", I_override: 2.24e-4, thick: 4, teeth: 1, dir: -1, color: 0xa8acb2,
              profile: { pts: blade, holes: [circ(6)] }, axle_len: 26,
              motor: "rep_2207_antweight_battle_ready_hubmotor_1800kv", motors: 1, ratio: 1, esc_A: 40, brake_A: 2,
              arm: { px: PX, pz: PZ, len: L, lo_deg: LO, hi_deg: REST, rest_deg: REST, swing_s: 0.2, stall_Nm: 2.0, mass_g: 200, w: 26, plate: 8, side: 1,
                     color: 0x1d1d1f, hub_color: YEL, hub_d: 50, hub_w: 18, saw_hub_color: 0xe0662a, saw_hub_d: 30 } },
  };
})();

// Whopper, from its owner's CAD (Whop4r_Assy_2.step, Dec 2026). Every shape below is the CAD's, in mm in the sim's
// frame (x forward, y left, z up from the floor): the floor sits 24 mm under the wheel axles, the 48 mm 40A urethane
// treads (owner) over the CAD's 34 mm hubs. That puts the fork tips 0.2 mm off the floor and the chassis bottom 4.3 mm
// up. Mass, COG and inertia are the CAD's parts summed in the sim's frame (scratch build-up, Dec 2026):
//  - chassis TPU (owner), 381 cm3 solid; hoop steel (owner); screws steel; every other part aluminium (owner: "steel or
//    aluminium": all aluminium already weighs more than the robot can); drive motors 42 g each and the 2315 70 g
//    (catalogue); 4S (owner) 850 mAh battery 95 g; treads 19 g each; ESCs and receiver 30 g (not in the CAD: assumed, centred)
//  - the chassis comes out at 32 % of solid TPU for 1341 g in all: a printed shell with infill. The COG is 17.7 mm ahead
//    of the chassis centre, 8.3 mm left (the weapon motor and its pulley are on the left) and 34.4 mm up
//  - the weapon (CAD: "hoop"; a one-tooth disc with a counterweight opposite the tooth, not a ring), its pulley, spacers
//    and bearing races about the axle: 1.56e-4 kg m2 (the disc alone 1.42e-4); the tooth at 50.8 mm, the rim at 44 mm.
//    Its floor strikes take a disc's share of that at the tooth (physics.js floorTeeth), not a ring's whole; belted from the 2315 at 1.2 to 1 (pulleys 33.3 and 27.6 mm across, about 36T
//    and 30T HTD 3M, from circles fitted to the belt's two wraps)
//  - drive: one Repeat Compact 1806 per side, belted to both wheels of its side
// The forks stay out of the body's outline (the sim does not lift a robot up them yet, so in the outline they would
// hold every robot off the hoop); their tips are skids that also meet the walls and the ceiling
const WHC = {
  plan: [[-79.2,126.4],[64.6,126.4],[75.6,113.7],[75.6,80.0],[79.2,79.1],[79.2,62.0],[75.6,61.0],[75.6,29.2],[-30.5,29.2],[-33.7,32.4],[-37.5,32.4],[-40.7,29.2],[-40.7,-11.0],[-37.5,-14.2],[-33.7,-14.2],[-32.1,-12.6],[-24.0,-12.6],[-21.3,-11.0],[75.6,-11.0],[75.6,-42.8],[79.2,-43.7],[79.2,-60.7],[75.6,-61.8],[75.6,-113.7],[64.6,-126.4],[-79.2,-126.4],[-79.2,-119.4],[-46.6,-119.3],[-44.2,-117.8],[-42.8,-114.7],[-43.1,-87.8],[-79.2,-87.4],[-79.2,-64.4],[-78.3,-62.0],[-78.3,62.0],[-79.2,64.4],[-79.2,87.4],[-43.2,87.7],[-42.6,113.0],[-43.7,117.2],[-46.5,119.3],[-79.2,119.4]],
  body: [[-79.2,126.4],[64.6,126.4],[75.6,113.7],[75.6,80.0],[79.2,79.1],[79.2,62.0],[75.6,61.0],[75.6,29.2],[75.6,-11.0],[75.6,-42.8],[79.2,-43.7],[79.2,-60.7],[75.6,-61.8],[75.6,-113.7],[64.6,-126.4],[-79.2,-126.4],[-79.2,-119.4],[-46.6,-119.3],[-44.2,-117.8],[-42.8,-114.7],[-43.1,-87.8],[-79.2,-87.4],[-79.2,-64.4],[-78.3,-62.0],[-78.3,62.0],[-79.2,64.4],[-79.2,87.4],[-43.2,87.7],[-42.6,113.0],[-43.7,117.2],[-46.5,119.3],[-79.2,119.4]],
  pockets: [[[0.3,-87.4],[-1.2,-88.6],[-1.2,-113.0],[1.4,-118.8],[38.7,-119.4],[42.6,-117.4],[43.9,-113.0],[43.9,-87.4]],[[3.4,119.4],[0.3,117.8],[-1.2,113.9],[-0.8,87.8],[43.9,87.4],[43.9,113.0],[42.0,118.1],[38.7,119.4]]],
  top: [[-79.2,36.8],[-74.2,41.9],[53.9,41.9],[62.4,27.4],[68.7,25.0],[79.2,4.3]],
  forkL: [[53.9,55.9],[53.9,81.7],[59.9,86.4],[115.0,86.4],[150.0,79.5],[151.8,77.8],[151.8,63.3],[150.0,61.5],[115.0,54.6],[57.6,54.6]],
  forkR: [[53.9,-63.5],[53.9,-37.7],[57.6,-36.4],[115.0,-36.4],[150.0,-43.3],[151.8,-45.1],[151.8,-59.4],[151.0,-60.9],[115.0,-68.2],[59.9,-68.2]],
  forkTop: [[53.9,41.9],[60.0,40.3],[78.7,22.8],[82.2,20.6],[147.8,3.6],[151.8,0.2]], forkBot: [[53.9,41.9],[75.6,4.3],[151.8,0.2]],
  plateL: { pts: [[-39.4,38.4],[-38.8,40.5],[-37.3,41.5],[-21.9,41.8],[-13.9,48.7],[-1.3,49.1],[26.1,58.7],[29.1,61.1],[33.6,69.5],[45.1,73.7],[48.8,72.4],[56.1,61.7],[57.6,58.0],[57.0,52.8],[53.7,48.6],[6.6,23.7],[4.9,20.6],[4.3,11.2],[2.0,9.3],[-9.8,14.8],[-32.3,9.2],[-34.4,9.8],[-35.7,12.5],[-32.9,25.7]], holes: [[[43.3,57.5],[43.9,53.9],[46.7,51.6],[51.0,52.3],[53.1,55.3],[52.5,58.9],[49.7,61.2],[45.4,60.5]],[[12.1,35.8],[14.6,35.8],[36.9,47.4],[38.0,49.3],[37.0,51.9],[34.0,53.0],[9.8,44.4],[8.9,41.5]],[[-5.3,35.6],[-6.0,32.9],[-4.2,31.2],[3.1,31.5],[5.1,33.4],[3.1,38.8],[1.5,40.1],[-0.5,39.8]],[[-24.7,17.8],[-25.1,16.1],[-23.4,15.1],[-12.1,17.7],[-11.2,19.4],[-14.7,22.7],[-19.6,22.6]],[[-17.3,24.3],[-15.1,25.6],[-14.3,28.0],[-15.8,30.7],[-18.3,31.2],[-20.5,30.0],[-21.3,27.5],[-19.8,24.9]],[[-31.4,30.4],[-29.8,26.1],[-30.1,21.1],[-28.0,20.1],[-23.1,25.1],[-23.3,28.3],[-29.4,32.3],[-30.9,31.9]]], y: [26.0,29.2] },
  plateR: { pts: [[-39.4,38.4],[-38.8,40.5],[-37.3,41.5],[-21.9,41.8],[-13.9,48.7],[-1.3,49.1],[26.1,58.7],[29.1,61.1],[33.6,69.5],[45.1,73.7],[48.8,72.4],[56.1,61.7],[57.6,58.0],[57.0,52.8],[53.7,48.6],[6.6,23.7],[4.9,20.6],[4.3,11.2],[2.0,9.3],[-9.8,14.8],[-32.3,9.2],[-34.4,9.8],[-35.7,12.5],[-32.9,25.7]], holes: [[[43.2,56.8],[44.3,53.3],[47.5,51.5],[51.6,52.7],[53.2,56.0],[52.1,59.5],[48.9,61.3],[45.4,60.5]],[[9.0,43.3],[8.9,41.5],[11.3,36.6],[13.9,35.5],[36.6,47.2],[37.9,50.0],[36.6,52.5],[34.4,53.1],[10.5,44.7]],[[-5.9,30.8],[1.7,30.8],[3.6,31.7],[4.0,34.1],[1.1,39.5],[-1.5,39.8],[-6.9,35.4],[-7.5,33.3]],[[-13.9,24.6],[-12.8,28.1],[-14.4,31.4],[-18.5,32.7],[-21.7,30.9],[-22.8,27.4],[-21.2,24.1],[-17.0,22.8]],[[-22.0,17.7],[-20.4,16.0],[-16.2,16.6],[-15.2,18.1],[-16.2,19.5],[-19.7,19.9]],[[-30.4,28.4],[-29.4,24.1],[-27.2,23.7],[-25.7,25.7],[-26.2,30.6],[-28.7,33.8],[-31.6,34.7],[-32.7,32.7]]], y: [-11.0,-7.8] },
  earL: { pts: [[26.6,54.4],[30.6,62.1],[30.8,67.6],[32.8,72.7],[31.3,101.7],[33.2,104.6],[37.3,105.5],[40.6,103.0],[51.3,83.3],[57.8,81.7],[63.2,78.9],[67.6,75.2],[71.2,70.6],[73.8,65.3],[75.0,59.8],[74.4,49.8],[71.4,42.5],[65.6,35.7],[61.3,40.7],[54.0,41.9],[48.2,41.2],[55.6,50.4],[57.5,54.2],[57.7,57.0],[56.6,61.0],[52.6,64.8],[48.6,65.9],[44.5,65.2]], holes: [[[35.4,102.6],[34.2,100.0],[35.4,98.6],[37.0,98.6],[38.2,101.2],[37.0,102.6]]], y: [10.2,38.7] },
  earR: { pts: [[26.6,54.4],[30.6,62.1],[30.8,67.6],[32.8,72.7],[31.3,101.7],[33.2,104.6],[37.3,105.5],[40.6,103.0],[61.8,63.8],[63.4,59.5],[63.3,52.8],[61.6,48.6],[57.0,43.6],[53.9,41.9],[48.8,41.9],[56.4,51.6],[57.7,57.0],[57.1,59.7],[54.9,63.2],[52.6,64.8],[48.6,65.9],[43.2,64.5]], holes: [[[37.3,102.4],[34.5,101.8],[34.2,100.0],[35.2,98.8],[37.9,99.4],[38.3,100.9]]], y: [-20.5,-11.0] },
  supL: { pts: [[10.1,38.6],[10.1,44.3],[44.5,65.2],[48.6,65.9],[51.5,65.3],[54.9,63.2],[56.7,60.7],[57.7,57.0],[57.0,52.9],[48.2,41.2],[48.2,38.6]], holes: [[[45.0,59.9],[43.5,56.8],[44.5,53.4],[48.2,51.6],[51.4,52.9],[52.9,56.0],[51.9,59.4],[48.2,61.2]]], y: [29.2,49.5] },
  supR: { pts: [[10.1,44.3],[45.8,65.6],[50.0,65.8],[52.8,64.8],[55.8,62.1],[57.2,59.4],[57.7,55.6],[56.9,52.5],[48.2,41.2],[48.2,38.6],[10.1,38.6]], holes: [[[43.5,56.0],[45.0,52.9],[48.2,51.6],[51.9,53.4],[52.9,56.8],[51.4,59.9],[48.2,61.2],[44.5,59.4]]], y: [-31.3,-11.0] },
  cover: [[-33.4,41.9],[-33.4,43.1],[19.5,68.1],[20.3,66.3],[18.4,60.9],[6.9,55.5],[5.2,50.7],[9.3,41.9]],
  hoop: { pts: [[-44.3,4.6],[-42.8,11.1],[-40.4,17.3],[-37.1,23.1],[-33.0,28.3],[-28.2,32.9],[-22.8,36.7],[-16.9,39.7],[-10.6,41.9],[-4.1,43.1],[2.6,43.3],[9.2,42.6],[15.6,40.9],[21.7,38.3],[27.4,34.9],[23.7,24.4],[22.0,16.6],[21.1,8.7],[21.0,0.8],[21.7,-7.2],[23.3,-15.0],[25.7,-22.6],[28.2,-27.0],[31.9,-30.6],[37.9,-33.9],[31.1,-40.2],[26.2,-43.2],[4.3,-36.5],[2.2,-34.9],[-5.0,-26.2],[-15.3,-19.0],[-25.1,-8.2],[-36.1,0.2]], holes: [[[15.0,19.3],[13.8,19.3],[12.9,18.5],[12.9,17.1],[13.8,16.2],[15.0,16.2],[15.9,17.1],[15.9,18.5]],[[-10.2,16.7],[-5.9,18.6],[8.7,21.5],[11.2,22.6],[13.0,24.6],[15.6,31.0],[15.8,32.4],[15.2,34.1],[13.6,35.2],[7.7,36.6],[1.7,37.1],[-4.4,36.7],[-10.3,35.4],[-16.0,33.2],[-21.3,30.2],[-26.1,26.4],[-30.2,22.0],[-33.7,17.0],[-34.1,15.2],[-33.7,13.8],[-32.4,12.5],[-26.2,9.5],[-23.5,9.3],[-20.9,10.2]],[[-8.5,-7.8],[-5.8,-9.9],[-0.9,-11.5],[4.1,-10.7],[7.1,-9.0],[10.3,-5.1],[11.5,-0.1],[11.0,3.3],[8.5,7.8],[5.8,9.9],[0.9,11.5],[-4.1,10.7],[-7.1,9.0],[-10.3,5.1],[-11.5,0.1],[-11.0,-3.3]],[[6.7,-20.6],[6.6,-21.8],[7.4,-22.8],[8.8,-22.9],[9.7,-22.1],[9.8,-20.9],[9.0,-19.9],[7.8,-19.7]],[[-23.2,2.0],[-22.0,2.0],[-21.1,2.8],[-21.1,4.3],[-22.0,5.1],[-23.2,5.1],[-24.1,4.3],[-24.2,3.1]]] },
};
// the shell: the chassis's plan with its front wheel pockets opened through the sides (their guard walls drawn on
// their own, lower), its top flat at 41.9 mm from the rear edge's chamfer to x 54, then one chamfer to the front edge
WHC.shell = WHC.plan.flatMap(p => p[0] === -79.2 && p[1] === 126.4 ? [p, [-1.2, 126.4], [-1.2, 87.4], [43.9, 87.4], [43.9, 126.4]]
  : p[0] === 64.6 && p[1] === -126.4 ? [p, [43.9, -126.4], [43.9, -87.4], [-1.2, -87.4], [-1.2, -126.4]] : [p]);
WHC.top = [[-79.2, 36.8], [-74.2, 41.9], [54, 41.9], [75.6, 4.3]];
const WHITE = 0xebe9e3, WH_ALU = 0xb9bdc3;
const whSide = (P, color, metal, y) => ({ side: true, pts: P.pts, holes: P.holes, y0: (y || P.y)[0], y1: (y || P.y)[1], color, metal });
const WHOPPER = {
  name: "Whopper", archetype: "3 lb vertical spinner: a wide white 4WD slab, two sloping forks ahead, a one-tooth disc between tall plates",
  mass_g: 1341, cog: { x: 17.7, y: 8.3, h: 34.4 }, moi_gmm2: 8013000, moi_roll: 5617000, moi_pitch: 3570000, moi_auto: false,
  body: { pts: WHC.body, z0: 4.3, z1: 41.9 },
  wheels: [w(23.2, 103.7, 48, "L", { w: 20 }), w(-65.3, 103.7, 48, "L", { w: 20 }), w(23.2, -103.7, 48, "R", { w: 20 }), w(-65.3, -103.7, 48, "R", { w: 20 })],
  linked: true, motors_per_side: 1, wheel_color: 0xd9c4a0,
  // how it looks (drawing only): the chassis shell (an open tub in the CAD) over a bottom plate (not in the CAD: so
  // nothing shows from below when it flips) open under the whole weapon bay and the wheels, the front wheels' guard
  // walls, the forks, the hoop's plates, ears and bearing supports, the motor cover and the weapon motor
  look: [{ pts: WHC.shell, z0: 4.3, z1: 5.8, color: 0xd6d4ce },
         { pts: WHC.shell, ztop: WHC.top, zbot: [[0, 5.8]], color: WHITE },
         ...[1, -1].map(s => ({ side: true, pts: [[-1.2, 4.3], [-1.2, 25.7], [43.9, 25.7], [43.9, 4.3]], y0: s > 0 ? 119.4 : -126.4, y1: s > 0 ? 126.4 : -119.4, color: WHITE })),
         { pts: WHC.forkL, ztop: WHC.forkTop, zbot: WHC.forkBot, color: 0xdedcd5 },
         { pts: WHC.forkR, ztop: WHC.forkTop, zbot: WHC.forkBot, color: 0xdedcd5 },
         whSide(WHC.plateL, WH_ALU, true), whSide(WHC.plateR, WH_ALU, true),
         whSide(WHC.earL, 0xf3f1ec, false, [29.2, 38.7]), whSide(WHC.earR, 0xf3f1ec, false),
         whSide(WHC.supL, WHITE, false), whSide(WHC.supR, WHITE, false),
         { side: true, pts: WHC.cover, y0: 8.6, y1: 37.2, color: WHITE }, { side: true, pts: WHC.cover, y0: -19, y1: -8.9, color: WHITE },
         { side: true, pts: [...Array(20).keys()].map(i => [-20 + 15.5 * Math.cos(i * Math.PI / 10), 27.8 + 15.5 * Math.sin(i * Math.PI / 10)].map(v => +v.toFixed(1))), y0: -23.4, y1: 27.6, color: 0x34373d, metal: true }],
  // the fork tips rest 0.2 mm off the floor and meet the walls; the forks' undersides are 2.4 mm up halfway along;
  // upside down it lands on the ears' tops, and the hoop's rim, 1.6 mm higher, strikes the floor and rights it (owner:
  // intended)
  tire: "urethane40", skids: [{ x: 150, y: 70.5, type: "steel", gap: 0.3, wall: true }, { x: 150, y: -52.3, type: "steel", gap: 0.3, wall: true },
                              { x: 110, y: 70.5, type: "steel", gap: 2.4 }, { x: 110, y: -52.3, type: "steel", gap: 2.4 },
                              { x: 36, y: 34, type: "steel", gap: 105.6 }, { x: 36, y: -15.8, type: "steel", gap: 105.6 }],
  drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 80, brake: true, drive_V: 0 },   // 22.6:1 gearbox, 17T to 17T belts; Vortex 80, no limit set
  battery: { cells: 4, mAh: 850, R_mohm: 35 },
  weapon: { type: "vertical", x: 48.2, y: 0, z: 56.4, d: 101.6, mass_g: 140, I_override: 1.56e-4, shape: "disc", thick: 7.6, teeth: 1, dir: 1,
            color: 0xa47a45, axle_len: 80, profile: WHC.hoop, motor: "ba2315_1110", motors: 1, ratio: 1.2,
            // its driver (2026-12-08): the sim's hoop coasted too long (the real one loses more in its belt) and had a little
            // too much torque (upside down it launched itself too easily). The belt now takes 15 % of the motor's torque
            // (eta 0.85) and drags (0.003 N m of friction, twice the air drag); the current limit is 50 A, not 60 (an
            // estimate: "a little bit high"), with the ESC's drag brake kept at 9 A. Spin-down 80 to 40 % 2.27 -> 1.99 s;
            // spin-up 1.06 -> 1.35 s; upside down it rights itself in a median 2.5 s, not 1.4 (8 drops)
            esc_A: 50, brake_A: 9,
            // its tip held at 250 mph (owner, to confirm with the builder): 21,000 rpm at the tooth's 50.8 mm (the cap is a soft
            // governor that settles about 2 % under it, so it is set at 21,400). The 2315's KV is
            // not known: 2000 lets it get there through the 1.2:1 belt on 4S (its winding resistance scaled as 1 / KV^2)
            rpm_cap: 21400, adv: { kv: 2000, R: +(0.158 * (1110 / 2000) ** 2).toFixed(4), eta: 0.85, drag0: 0.003, drag: 3e-9 } },
};

const ROBOTS = [
  { key: "buzzzzkill", data: "buzzzz-kill", base: BUZZ, weight: 12,
    sources: { layout: "CAD top view (owner): wheel axle, COG, blade hub, track, wheel size; scaled from a 12 in blade (owner's best memory)",
               cog_h: "assumed 40 mm", tire: "owner: cleated urethane", mass: "assumed 98.5 % of 12 lb (roborcv's assumption)",
               motors: "assumed (motor types not known); gear ratio and current limits fitted to its fights",
               weapon_speed: "assumed: no tone of its own yet, so Maximizer's (the only 12 lb undercutter tone)" } },
  { key: "maximizer", base: MAXIMIZER, weight: 12,
    sources: { layout: "NHRL wiki photos (2023 to 2024), sizes scaled from an assumed 240 mm box width (about +/- 20 %)",
               cog: `owner: where the toed-in axles meet (${MAX_TOE} degree toe assumed, so ${(MAX_TRACK * tan(MAX_TOE)).toFixed(0)} mm behind the axle)`,
               tire: "wiki: 30A urethane with titanium cleats", battery: "wiki: 6S 1300 mAh", mass: "assumed 98.5 % of 12 lb",
               motors: "assumed (drive redacted on the wiki; weapon a sensored outrunner); gear ratio and current limits fitted to its fights",
               weapon_speed: "measured tone", spinup: "measured" } },
  { key: "pinevictus", base: PINE, weight: 3,
    sources: { layout: "NHRL wiki photo and roborcv's overhead frames for the shape; overall size from roborcv's overhead footprint (240 x 179 mm at p25 over its fights); wheel and beater sizes scaled from the photo (about +/- 15 %)", mass: "assumed 98.5 % of 3 lb",
               motors: "wiki: Repeat Pro 2006 drive (KV assumed 1900), BadAss 2315 1110 KV weapon (R estimated); gear ratios and current limits fitted",
               battery: "wiki: 6S (capacity assumed)", spinup: "measured",
               weapon_reverse: "assumed: a bidirectional weapon ESC, run backwards upside down (not seen in its fights yet)",
               blade_mass_check: "owner: about 300 g (from memory); the fitted blade should land near it",
               weapon_speed: "measured tone (246 Hz) read as one beat per turn, about 14,800 rpm: the owner's read too (a beater's tooth and counterweight sit at about the same radius, so its tones are hard to tell apart)" } },
  // Zenith: its own fights once roborcv has processed them, else its class's pooled fights
  D.robots.zenith
    ? { key: "zenith", data: "zenith", base: ZENITH, weight: 3, blade_g: 280,
        sources: { layout: "NHRL wiki render, sizes scaled from an assumed 220 mm rear bar (about +/- 20 %), widened 7 % (owner: a little wider than Flapjack); blade 190 mm with one tooth, 3 mm off the floor, and COG 60 mm ahead of the axle (owner; the COG place assumed)", mass: "assumed 98.5 % of 3 lb", tires: "owner: 40A urethane (its grip estimated, TIRES.urethane40)",
                   motors: "assumed (the wiki lists none)", battery: "assumed",
                   weapon_speed: D.robots.zenith.tone_rpm ? "measured tone" : "pooled 3 lb undercutter tone (none of its own heard yet)",
                   spinup: D.robots.zenith.spinup_t90 ? "measured" : "pooled class spin-up (none of its own heard yet)" } }
    : { key: "zenith", data: "undercutters-3lb", pooled: true, base: ZENITH, weight: 3, blade_g: 280,
        sources: { layout: "NHRL wiki render, sizes scaled from an assumed 220 mm rear bar (about +/- 20 %), widened 7 % (owner: a little wider than Flapjack); blade 190 mm with one tooth, 3 mm off the floor, and COG 60 mm ahead of the axle (owner; the COG place assumed)", mass: "assumed 98.5 % of 3 lb", tires: "owner: 40A urethane (its grip estimated, TIRES.urethane40)",
                   motors: "assumed (the wiki lists none)", battery: "assumed",
                   fights: "NOT its own: roborcv has not processed Zenith's fights yet, so it is fitted to all 3 lb horizontal spinners and undercutters (p90 launch, p75 top speed, median tone and spin-up)",
                   weapon_speed: "pooled class tone", spinup: "pooled class spin-up" } },
  { key: "three", data: ":3", base: THREE, weight: 3,
    sources: { layout: "the owner's top-view picture, scaled from its blade (190 mm assumed, the owner's 7 to 8 in; about +/- 10 %); COG from the owner's mark",
               tire: "owner: foam", mass: "assumed 98.5 % of 3 lb", motors: "assumed (as Zenith's)", battery: "assumed",
               weapon_speed: "pooled 3 lb undercutter tone (none of its own heard yet)", spinup: "pooled class spin-up (none of its own heard yet)" } },
  { key: "turbofiend", data: "turbofiend", base: TURBO, weight: 3,
    sources: { layout: "NHRL wiki photo; sizes scaled against a typical 3 lb robot (about +/- 20 %: roborcv keeps no footprint for it)",
               mass: "assumed 98.5 % of 3 lb", cog: "assumed: the disc and its motor at the front middle",
               motors: "assumed (wiki: weapon drive TBA, 2WD): Repeat Compact 1806 drive, a 2207 1800 KV weapon motor on a belt; gear ratios and current limits fitted",
               battery: "assumed 4S 650 mAh (wiki: TBA)",
               weapon_speed: "the 3 lb class's median vertical-spinner tone (none of its own heard yet)", spinup: "pooled 3 lb spin-up (none of its own heard yet)",
               launch: "its best fight (1.86 m) left out as a tracking glitch: over 1.5 times its next best (0.98 m)" } },
  { key: "stingoperation", data: "stingoperation", base: STING, weight: 3,
    sources: { layout: "NHRL's overhead cameras (plan, mapped onto the floor through roborcv's cage calibration, about +/- 5 mm) and mobile-camera close-ups (side shapes and heights, about +/- 20 %), built part by part with the owner checking each",
               blade: "measured on a mobile-camera frame before W-61, the camera's angle undone by the spoked ring's ellipse; the tooth tip at 63.5 mm (a 5 in swing); 4 mm steel (front-on: its edge against the hub); 201 g, 2.24e-4 kg m2 with the hub motor's can",
               mass: "assumed 99.6 % of 3 lb", cog: "the parts placed (the blade, hub and arm rest behind the tail): assumed",
               motors: "assumed: Repeat Compact 1806 drive, one a side, belted to both wheels; a 2207 1800 KV hub motor in the blade; the arm (173 degrees in 0.2 s, 2 N m stall)",
               battery: "assumed 4S 650 mAh",
               weapon_speed: "its own tone if heard, else the 3 lb class's median vertical-spinner tone", spinup: "its own if heard, else pooled 3 lb spin-up",
               arm: "assumed: no arm speeds measured yet",
               spindown: "owner: let off, the blade coasts for seconds (a light 2 A brake; roborcv's tone stops with the power, so it measures none)",
               data: "all its NHRL fights in roborcv, every fork build pooled (the forks change little of how it drives)" } },
  { key: "whopper", data: "whopper", base: WHOPPER, weight: 3, cad: true,
    sources: { layout: "the owner's CAD (Whop4r_Assy_2.step): chassis, forks, plates, ears, wheel places, hoop shape and axle",
               tire: "owner: 48 mm 40A urethane treads over the CAD's 34 mm hubs (40A grip estimated from the measured 20-30A)",
               mass: "1341 g: the CAD's parts at the owner's materials (TPU chassis, steel hoop, the rest aluminium), catalogue motors and battery, ESCs assumed; the chassis's TPU fill set to make the total",
               cog: "the CAD's parts summed", moi: "the CAD's parts summed (yaw, roll and pitch about the COG)",
               motors: "CAD: one Repeat Compact 1806 Mk2 (22.6:1) per side, belted 17T to 17T (1:1) to both wheels; a 2315 weapon motor (2000 KV assumed: see weapon)",
               drive_esc: "owner: Vortex 80 ESCs with no current limit set (80 A here: the motor and battery set the current)",
               battery: "owner: 4S; CAD: an 850 mAh pack",
               weapon: "CAD: hoop inertia 1.56e-4 kg m2 with its pulley, one tooth, belted 1.2 to 1 (about 36T to 30T); weapon ESC limit 60 A assumed; its speed capped at 21,000 rpm, a 250 mph tip (owner, to confirm with the builder; no tone of its own resolved)",
               forks: "skids at their tips (also meeting walls) and middles; the sim does not lift a robot up them yet" } },
];
// ONLY=<key>[,<key>] fits just those robots: every other robot and the class hit values stay as in src/nhrl_robots.js
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;

// time for the weapon to reach 90 % of its speed limit from rest, robot sitting still (with no limit, 90 % of the
// speed it settles at in 8 s)
function spinup(S) {
  const R = B.build(S), sim = new P.Sim(R, { arena: 0, ceiling: 0 }); sim.reset({ x: 0, y: 0, psi: 0 });
  for (let i = 0; i < 3000; i++) sim.step({ L: 0, R: 0, W: 0 });
  const t0 = sim.t, tr = [];
  let cap = R.weapon.rpm_cap * Math.PI / 30;
  if (!cap) { while (sim.t - t0 < 8) { sim.step({ L: 0, R: 0, W: 1 }); tr.push([sim.t - t0, sim.ww]); } cap = tr[tr.length - 1][1]; const hit = tr.find(p => p[1] >= 0.9 * cap); return hit ? hit[0] : Infinity; }
  while (sim.t - t0 < 6) { sim.step({ L: 0, R: 0, W: 1 }); if (sim.ww >= 0.9 * cap) return sim.t - t0; }
  return Infinity;
}
// the weapon's free speed (rpm): where it settles with the trigger held, robot sitting still
function freeRpm(S) {
  const sim = new P.Sim(B.build(S), { arena: 0, ceiling: 0 }); sim.reset({ x: 0, y: 0, psi: 0 });
  for (let i = 0; i < 8000 * 10; i++) sim.step({ L: 0, R: 0, W: 1 });
  return sim.ww * 30 / Math.PI;
}
// best on-the-spot turn with the weapon at speed (any of a few sticks; true yaw rate 0.5 to 1.5 s in), as drivers
// reach it near the limit: what roborcv's p90 turn rate with the weapon at full speed measures
function turnUp(S) {
  let best = 0;
  for (const u of [0.3, 0.45, 0.7, 1]) {
    const sim = new P.Sim(B.build(S), { arena: 0, ceiling: 0 }); sim.reset({ x: 0, y: 0, psi: 0 });
    for (let i = 0; i < 30000; i++) sim.step({ L: 0, R: 0, W: 1 });
    let r = 0;
    for (let i = 0; i < 15000; i++) { sim.step({ L: -u, R: u, W: 1 }); if (i >= 5000) r += Math.abs(sim.state.r) / 10000; }
    best = Math.max(best, r);
  }
  return best;
}
// bisection on a setup knob so f(knob) hits target; f must be monotonic
function solve(lo, hi, f, target, rising, n = 9) {
  for (let i = 0; i < n; i++) { const m = Math.sqrt(lo * hi), v = f(m); if ((v < target) === rising) lo = m; else hi = m; }
  return Math.sqrt(lo * hi);
}
// the class's robots hitting its robots HIT_N times each at random (the same dice every call; at 3 lb Flapjack, from
// its owner's CAD, is a target too), every robot with the same hit size and caught tooth's grip: the struck robot's
// dv p90, the share of hits that throw it (its COG up over LIFT, or turned over), and the share of teeth that glance.
// Hitting a robot-sized box instead, robot fights threw about twice as often as real ones (24 % against 8 to 17 %)
const HIT_N = 48, LIFT = 0.1;
function classHits(robots, wc, take, cmu, lev) {
  const dv = [], rise = [], up = [], dyaw = []; let caught = 0;
  const withHits = S => { const s = clone(S); s.weapon.adv = Object.assign({}, s.weapon.adv, { hit_take: take, catch_mu: cmu, hit_lever: lev }); return B.build(s); };
  const targets = robots.concat(wc === 3 ? [B.PRESETS.flapjack] : []).map(withHits);
  robots.forEach((S, i) => {
    const r = Dr.hitsOn(withHits(S), targets, HIT_N, 1 + 1000 * i);
    dv.push(...r.dv); rise.push(...r.rise); dyaw.push(...r.dyaw); r.rise.forEach((z, j) => { if (z > LIFT || r.flip[j]) up.push(z); }); caught += r.caught / robots.length;
  });
  return { dv90: q(dv, 0.9), dyaw50: q(dyaw, 0.5), dyaw90: q(dyaw, 0.9), thrown: up.length / rise.length, rise90: up.length ? q(up, 0.9) : 0, glance: 1 - caught };
}

const OUTF = path.join(__dirname, "..", "src", "nhrl_robots.js");
const out = {}, report = [];
const kept = ONLY && fs.existsSync(OUTF) ? require(OUTF) : null;
for (const RB of ROBOTS) {
  if (kept && !ONLY.includes(RB.key)) { if (kept[RB.key]) out[RB.key] = kept[RB.key]; continue; }
  const M = D.robots[RB.data || RB.key]; if (!M) { console.log("no data for", RB.key); continue; }
  const S = clone(RB.base); S.base = RB.key; S.nhrl = RB.data || RB.key; S.drive.adv = S.drive.adv || {};
  const few = M.fights < 6, floor = M.floor_m;
  // a lone best launch over 1.5 times the next is a tracking glitch (TurboFIEND: 1.86 m, its next 0.98 m), as speeds
  // over 8 m/s are below: no other robot's best is that far out
  const la = M.launch_all.length > 1 && M.launch_all[M.launch_all.length - 1] > 1.5 * M.launch_all[M.launch_all.length - 2] ? M.launch_all.slice(0, -1) : M.launch_all;
  const tLaunch = RB.pooled ? q(la, 0.9) : Math.max(...la);
  const tSpeed = q(M.v99_all.filter(v => v < 8), few ? 0.5 : 0.75);  // over 8 m/s is a tracking glitch
  // weapon: the tone sets the speed limit, and the gearing gives 30 % in hand
  const Dc = D.classes[String(RB.weight)];
  // no tone of its own: the nearest measured one (Maximizer for 12 lb, the pooled 3 lb undercutters for a 3 lb
  // horizontal blade), else its class's tone for its weapon's axis (a vertical spinner's is about twice an undercutter's)
  const pool3 = D.robots["undercutters-3lb"];
  const rpm = M.tone_rpm ? M.tone_rpm[1] : (D.robots.maximizer && RB.weight === 12 ? D.robots.maximizer.tone_rpm[1]
    : (RB.weight === 3 && pool3 && pool3.tone_rpm && M.axis === pool3.axis ? pool3.tone_rpm[1] : Dc.tone_rpm_by_axis[M.axis][1]));
  const t90 = M.spinup_t90 ? M.spinup_t90[1] : (RB.weight === 12 && D.robots.maximizer ? D.robots.maximizer.spinup_t90[1] : (RB.weight === 3 && pool3 && pool3.spinup_t90 ? pool3.spinup_t90[1] : 1.0));
  const wm = B.WEAPON_MOTORS[S.weapon.motor], V = S.battery.cells * 3.7;
  // a weapon from the owner's CAD (RB.cad) keeps its own gearing and blade inertia: with no tone of its own,
  // its speed is what its motor gives, and its spin-up is reported, not fitted
  if (RB.cad) S.weapon.rpm_cap = RB.base.weapon.rpm_cap || 0;
  else {
    S.weapon.rpm_cap = Math.round(rpm); S.weapon.ratio = +((wm.kv * V) / (1.3 * rpm)).toFixed(3);
    // the blade: its mass spins up in the measured time at a typical ESC limit (60 A at 3 lb, 150 A at 12 lb)
    S.weapon.esc_A = RB.weight === 3 ? 60 : 150;
    // a hammer saw's saw is a thin cutting disc, not a spinner's blade: it keeps its own (assumed) mass; the pooled
    // spin-up of spinners would make it a 170 g blade that hits like one
    // a blade whose mass its owner gave (RB.blade_g) keeps it, and the ESC limit is fitted to the spin-up instead
    if (RB.blade_g) { S.weapon.mass_g = RB.blade_g; S.weapon.esc_A = +solve(5, 150, A => { const s = clone(S); s.weapon.esc_A = A; return spinup(s); }, t90, false).toFixed(1); }
    else if (!S.weapon.arm) S.weapon.mass_g = Math.round(solve(20, 5000, m => { const s = clone(S); s.weapon.mass_g = m; return spinup(s); }, t90, true));
  }
  const run = s => Dr.drill(B.build(s), { weight: RB.weight, floor });
  const old = process.env.WEAPON_ONLY && fs.existsSync(OUTF) ? require(OUTF)[RB.key] : null;
  // a robot built whole from its owner's CAD (RB.cad) is not fitted at all: its fights only check it
  if (RB.cad) {}
  else if (old) { S.drive.adv = old.drive.adv; S.drive.esc_A = old.drive.esc_A; }
  else for (let it = 0; it < 2; it++) {                       // speed and launch pull on each other a little: twice
    S.drive.adv = Object.assign({}, S.drive.adv, { G: solve(4, 120, G => { const s = clone(S); s.drive.adv.G = G; return run(s).v99; }, tSpeed, false) });
    S.drive.esc_A = +solve(5, 150, A => { const s = clone(S); s.drive.esc_A = A; return run(s).launch; }, tLaunch, true).toFixed(1);
  }
  if (S.drive.adv.G) S.drive.adv.G = +S.drive.adv.G.toFixed(2);
  // traction-limited: even the search's 5 A floor launches further than the robot ever did, so its launches do not
  // set its drive current. A 5 A limit would starve it everywhere else (with a weapon up it cannot break its loaded
  // wheels loose to turn), so it gets a typical drive ESC limit instead (assumed; turning barely changes above 15 A).
  const DRIVE_A = { 3: 20, 12: 40 };
  // (a weapon-only rerun keeps the drive fit, so it keeps that finding too)
  const tractionLimited = RB.cad ? false : old ? /traction-limited/.test((old.sources || {}).drive_esc || "") : S.drive.esc_A <= 5.5 && run(S).launch > tLaunch * 1.05;   // test_nhrl allows 5 % over
  if (tractionLimited) S.drive.esc_A = DRIVE_A[RB.weight];
  // a horizontal-axis weapon (vertical disc, drum, beater) heard at speed in enough of its own fights: its blade's
  // angular momentum H sets how fast it can turn with the weapon up (gyro), so the blade is fitted to that turn rate,
  // and the weapon ESC limit to the spin-up time. (The turn rate falls as the blade gets heavier, until the robot
  // tips onto one side in the turn; the search starts below that.)
  const wup = M.weapon_up_turn && M.weapon_up_turn_n >= 3 && S.weapon.type !== "horizontal" && !RB.cad ? M.weapon_up_turn[1] : null;
  if (wup) {
    S.weapon.esc_A = 150;                                   // spin-up never limits it here: the turn test waits 3 s
    S.weapon.mass_g = Math.round(solve(40, Math.max(80, S.weapon.mass_g), m => { const s = clone(S); s.weapon.mass_g = m; return turnUp(s); }, wup, false, 8));
    S.weapon.esc_A = +solve(5, 150, A => { const s = clone(S); s.weapon.esc_A = A; return spinup(s); }, t90, false).toFixed(1);
  }
  const got = run(S), bounded = [];
  { const v = M.v99_all.filter(x => x < 8);
    if (RB.cad && (got.v99 < q(v, 0.25) || got.v99 > Math.max(...v) * 1.05)) bounded.push(`drive: built from CAD, not fitted: its top speed is ${got.v99.toFixed(2)} m/s against ${q(v, 0.25).toFixed(2)} to ${Math.max(...v).toFixed(2)} m/s in its fights (4S, the owner says; the fights may not be at full stick, or the transmitter's throttle rates are under 100 %)`); }
  if (RB.cad && (got.launch < q(M.launch_all, 0.25) || got.launch > tLaunch * 1.05)) bounded.push(`drive: built from CAD, not fitted: it launches ${got.launch.toFixed(2)} m in 0.5 s against ${q(M.launch_all, 0.25).toFixed(2)} to ${tLaunch.toFixed(2)} m in its fights (its drive ESCs run without a current limit)`);
  if (tractionLimited) bounded.push(`drive: even a 5 A limit launches further than this robot ever did (${tLaunch.toFixed(2)} m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed ${DRIVE_A[RB.weight]} A; the sim launches ${got.launch.toFixed(2)} m). Grip is not the limit: 30 lb robots launch ${D.classes["30"].launch[2].toFixed(2)} m at p95 in the 16 ft cage.`);
  if (S.drive.esc_A >= 145) bounded.push("drive: needs over 150 A to launch as far as it did; its motors or gearing differ from the assumed ones");
  S.note = (RB.pooled ? `Built from roborcv's measurements of ${M.fights} fights by 3 lb horizontal spinners and undercutters (Zenith's own are not processed yet; pulled ${D.pulled}).` :
    RB.cad ? `Built from its owner's CAD; roborcv's measurements of its ${M.fights} NHRL fights (pulled ${D.pulled}) only check it.` :
    `Built from roborcv's measurements of ${M.fights} NHRL fights (pulled ${D.pulled}).`) + (RB.cad ? ` Its fights: top speed ${tSpeed.toFixed(2)} m/s, launch ${tLaunch.toFixed(2)} m in 0.5 s.` :
    ` Fitted to: top speed ${tSpeed.toFixed(2)} m/s, launch ${tLaunch.toFixed(2)} m in 0.5 s, weapon ${Math.round(rpm)} rpm, spin-up ${t90.toFixed(2)} s.`);
  S.sources = Object.assign({}, RB.sources, RB.cad ? {} : wup
    ? { blade_mass: `fitted to its own turning with the weapon at speed: ${wup.toFixed(2)} rad/s p90 over ${M.weapon_up_turn_n} fights (the weapon's angular momentum resists turning)`,
        weapon_esc: `fitted: the current limit that spins that blade up in ${t90.toFixed(2)} s with the assumed motor` }
    : RB.blade_g ? { blade_mass: `owner: about ${RB.blade_g} g`, weapon_esc: `fitted: the current limit that spins that blade up in ${t90.toFixed(2)} s with the assumed motor` }
    : { blade_mass: `fitted: the mass that spins up in ${t90.toFixed(2)} s with the assumed motor at an assumed ${S.weapon.esc_A} A ESC limit` },
    tractionLimited ? { drive_esc: `assumed ${DRIVE_A[RB.weight]} A, a typical drive ESC limit (its launches are traction-limited, so they do not set it)` } : {}); if (bounded.length) S.fit_limits = bounded;
  S.fit = { target: { v99: +tSpeed.toFixed(3), launch: +tLaunch.toFixed(3), ...(RB.cad ? {} : { rpm: Math.round(rpm), t90: +t90.toFixed(3) }), ...(wup ? { turn_up: +wup.toFixed(2) } : {}) },
            got: { v99: +got.v99.toFixed(3), launch: +got.launch.toFixed(3), t90: +spinup(S).toFixed(3), ...(RB.cad ? { rpm: Math.round(freeRpm(S)) } : {}), ...(wup ? { turn_up: +turnUp(S).toFixed(2) } : {}), acc99: +got.acc99.toFixed(2), dec99: +got.dec99.toFixed(2), turn99: +got.turn99.toFixed(2) } };
  if (!RB.cad && !S.weapon.arm && Math.abs(S.fit.got.t90 / t90 - 1) > 0.1) (S.fit_limits = S.fit_limits || []).push(`weapon: spin-up ${S.fit.got.t90} s, not ${t90.toFixed(2)} s: the blade-mass search ran out of range`);
  out[RB.key] = S;
}
// hits, per weight class: the hit size (percent) to the class's measured dv p90, the tooth's lever (hit_lever) to the
// measured spin of struck robots (p50), and a caught tooth's grip to its launches per hit, on all the class's robots
// together. They pull on each other a little: twice. With the bare tooth point as the lever (1) struck 3 lb robots spun
// at about twice the real rate, and a robot with a drum or beater at speed turned that spin into a roll (its gyro) and
// was thrown on most hits (Pinevictus: 55 to 70 %, real about 12 %). A class whose robots
// cannot throw the box often enough even with a grip of 3 (horizontal spinners mostly knock a robot sideways; the
// class's launches come from its verticals and flippers) takes the grip fitted for the other classes (the grip is
// tooth on armour, not size), and only its hit size is fitted
const hitTake = {}, catchMu = {}, hitLever = {}, hitFit = {}, CMU_MAX = 3, LEV0 = 0.5;
// the share of hits that lift the struck robot 10 cm or more: at 3 lb, the share of video hits followed within
// -0.3 to +1.0 s by a lift (roborcv two-camera lifts, 129 fights, 2026-12-09; 2.7 % within -0.1 to +0.3 s). The class's
// launches per hit (12.2 % at 3 lb) counted every lift over hits video sees, mostly the bigger ones: only 60 of 284
// lifts start near a detected hit. 12 lb keeps launches per hit until it is measured the same way
const LIFT_PER_HIT = { 3: 0.048 };
if (kept) {                                                    // ONLY: the new robots take their class's fitted hits
  Object.assign(hitTake, kept.hit_take); Object.assign(catchMu, kept.catch_mu); Object.assign(hitLever, kept.hit_lever);
  const ref = Object.values(kept);
  for (const k of ONLY) {
    const S = out[k], wc = ROBOTS.find(r => r.key === k).weight, mate = ref.find(o => o.fit && o.fit.target.hit && ROBOTS.find(r => r.key === o.base).weight === wc);
    S.weapon.adv = Object.assign({}, S.weapon.adv, { hit_take: hitTake[wc], catch_mu: catchMu[wc], hit_lever: hitLever[wc] });
    for (const n of ["hit_lever", "hit_take", "catch_mu"]) S.sources[n] = mate.sources[n];
    S.fit.target.hit = mate.fit.target.hit; S.fit.got.hit = mate.fit.got.hit;
    report.push((S.fit_limits ? "  LIMIT " + S.fit_limits.join(" | ") + "\n" : "") + `${S.name.padEnd(12)} G ${S.drive.adv.G} drive ESC ${S.drive.esc_A} A, weapon ratio ${S.weapon.ratio} ESC ${S.weapon.esc_A} A blade ${S.weapon.mass_g} g (class hits kept) | ${JSON.stringify(S.fit)}`);
  }
}
const classes = kept ? [] : [...new Set(ROBOTS.map(r => r.weight))].map(wc => {
  // a hammer saw's cuts are not the impacts the class's struck-robot dv comes from: it takes the class's hit values but
  // does not set them (in the mix, Usawgi's dv p90 of 0.75 m/s against the spinners' 4 to 6 had the fit raise every
  // spinner's hits until the three spinners in test_nhrl threw robots on 22 % of hits, not 12 %)
  const all = ROBOTS.filter(r => r.weight === wc && out[r.key]).map(r => r.key);
  const keys = all.filter(k => !out[k].weapon.arm), rs = keys.map(k => out[k]);
  const C = D.classes[String(wc)], thrown = LIFT_PER_HIT[wc] !== undefined ? LIFT_PER_HIT[wc] : C.throws.launch / C.throws.hits;
  return { wc, all, keys, rs, dv90: C.hit_dv[2], dyaw50: C.hit_dyaw[1], thrown, can: rs.length > 0 && classHits(rs, wc, 50, CMU_MAX, LEV0).thrown >= 0.5 * thrown };
}).filter(c => c.rs.length).sort((a, b) => b.can - a.can);
for (const { wc, all, rs, dv90, dyaw50, thrown, can } of classes) {
  const fitted = Object.values(catchMu);
  let take = 50, cmu = can || !fitted.length ? 0.3 : q(fitted, 0.5), lev = LEV0;
  for (let it = 0; it < 2; it++) {
    take = solve(5, 100, t => classHits(rs, wc, t, cmu, lev).dv90, dv90, true, 8);
    lev = solve(0.1, 1.5, l => classHits(rs, wc, take, cmu, l).dyaw50, dyaw50, true, 7);
    if (can) cmu = solve(0.02, CMU_MAX, m => classHits(rs, wc, take, m, lev).thrown, thrown, true, 8);
  }
  hitTake[wc] = +take.toFixed(1); catchMu[wc] = +cmu.toFixed(3); hitLever[wc] = +lev.toFixed(3);
  const got = classHits(rs, wc, hitTake[wc], catchMu[wc], hitLever[wc]), at100 = classHits(rs, wc, 100, catchMu[wc], hitLever[wc]).dv90;
  hitFit[wc] = { target: { dv90, dyaw50, thrown: +thrown.toFixed(3) }, got: { dv90: +got.dv90.toFixed(2), dyaw50: +got.dyaw50.toFixed(1), dyaw90: +got.dyaw90.toFixed(1), thrown: +got.thrown.toFixed(3), rise90: +got.rise90.toFixed(2), glance: +got.glance.toFixed(2) } };
  for (const k of all) {
    const S = out[k];
    S.weapon.adv = Object.assign({}, S.weapon.adv, { hit_take: hitTake[wc], catch_mu: catchMu[wc], hit_lever: hitLever[wc] });
    S.sources.hit_lever = `fitted per weight class: the struck robot's spin at the p50 of measured struck robots (${dyaw50} rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)`;
    S.sources.hit_take = `fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (${dv90} m/s)`;
    S.sources.catch_mu = can ? `fitted per weight class: the share of those hits that throw a robot (its COG up over ${LIFT} m, or turned over) matches the launches roborcv logged per measured hit (${(100 * thrown).toFixed(1)} %)`
      : `taken from the other classes' fit: this class's robots throw each other on ${(100 * got.thrown).toFixed(1)} % of hits, not the ${(100 * thrown).toFixed(1)} % of real hits that launch a robot, even with a grip of ${CMU_MAX}`;
    if (!can) (S.fit_limits = S.fit_limits || []).push(`hits: these robots cannot throw each other as often as the class's real hits launch a robot (${(100 * thrown).toFixed(1)} %), even gripping at ${CMU_MAX}: horizontal spinners knock robots sideways, and the class's launches come from its verticals and flippers`);
    S.fit.target.hit = hitFit[wc].target; S.fit.got.hit = hitFit[wc].got;
    // at the grip's floor the class still throws more often than real hits lift a robot: said, not hidden
    if (can && catchMu[wc] <= 0.021 && got.thrown > 1.3 * thrown) (S.fit_limits = S.fit_limits || []).push(`hits: even with the least grip a caught tooth can have (0.02), these robots lift each other 10 cm or more on ${(100 * got.thrown).toFixed(1)} % of hits, not the ${(100 * thrown).toFixed(1)} % of real hits: struck vertical spinners still roll on their blades' gyros, and struck robots here are full-weight, untouched and at full blade speed`);
    if (at100 < dv90 * 0.9) (S.fit_limits = S.fit_limits || []).push(`hits: even with no cap the class's hits reach a dv p90 of only ${at100.toFixed(2)} m/s, not ${dv90}: the blades carry too little momentum`);
    report.push((S.fit_limits ? "  LIMIT " + S.fit_limits.join(" | ") + "\n" : "") + `${S.name.padEnd(12)} G ${S.drive.adv.G} drive ESC ${S.drive.esc_A} A, weapon ratio ${S.weapon.ratio} ESC ${S.weapon.esc_A} A blade ${S.weapon.mass_g} g hit_take ${hitTake[wc]} % catch_mu ${catchMu[wc]} hit_lever ${hitLever[wc]} | ${JSON.stringify(S.fit)}`);
  }
}
fs.writeFileSync(OUTF,
  "/* Written by tools/fit_robots.js: real NHRL robots built from roborcv's measurements. Do not edit by hand. */\n" +
  "(function (root) {\n  const robots = " + JSON.stringify(out, null, 1) + ";\n" +
  "  // the hit size fitted for each weight class (percent of the blade's energy one tooth can take), for every robot\n" +
  "  Object.defineProperty(robots, \"hit_take\", { value: " + JSON.stringify(hitTake) + ", enumerable: false });\n" +
  "  // a caught tooth's grip fitted for each weight class (src/physics.js toothPush), for every robot\n" +
  "  Object.defineProperty(robots, \"catch_mu\", { value: " + JSON.stringify(catchMu) + ", enumerable: false });\n" +
  "  // the share of a tooth's sideways offset from the struck robot's COG that turns it, fitted for each weight class\n" +
  "  Object.defineProperty(robots, \"hit_lever\", { value: " + JSON.stringify(hitLever) + ", enumerable: false });\n" +
  "  if (typeof module !== \"undefined\" && module.exports) module.exports = robots;\n" +
  "  else { root.RDS = root.RDS || {}; root.RDS.nhrlRobots = robots; }\n" +
  "})(typeof window !== \"undefined\" ? window : globalThis);\n");
console.log("hits by class", JSON.stringify(hitFit), "hit_take", JSON.stringify(hitTake), "catch_mu", JSON.stringify(catchMu), "hit_lever", JSON.stringify(hitLever));
console.log(report.join("\n"));
