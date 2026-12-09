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
  tire: "urethane", skids: [{ x: 195, y: 20, type: "steel" }, { x: 195, y: -20, type: "steel" }],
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
// off the floor. The uprights rise into UHMW "bunny ears" above the sweep: upside down (owner) it sits on its rear
// wheels and the ears, front tipped up 13 degrees, and drives (the wheels, not the body's back edge, touch).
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
  linked: false, motors_per_side: 1,
  // the hinged forks hang from the front corner blocks to the floor (1 mm gap so the wheels carry the robot); the
  // bunny ears' tops (84 mm up, above the beater's 78 mm sweep) are what it slides on upside down
  tire: "urethane", skids: [{ x: 132, y: 62, type: "steel", gap: 1 }, { x: 132, y: -62, type: "steel", gap: 1 },
                            { x: 85, y: 54, type: "uhmw", gap: 84 }, { x: 85, y: -54, type: "uhmw", gap: 84 }],
  drive: { motor: "rep_pro_brushless_2006_1900kv_drive_27_1", esc_A: 12, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 550, R_mohm: 45 },
  weapon: { type: "drum", x: 78, y: 0, z: 40, d: 76, mass_g: 300, shape: "beater", thick: 80, teeth: 2, dir: 1, reverse: true,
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
const ZW = 1.07, zw = pts => pts.map(([x, y]) => [x, Math.round(y * ZW)]);
const ZENITH = {
  name: "Zenith", archetype: "3 lb wheeled undercutter: a T, wheels at the ends of a wide rear bar, a big belt-driven blade at the front of a neck",
  mass_g: 1341, cog: { x: 60, y: 0, h: 22 }, moi_auto: true,
  body: { pts: zw([[-5, 112], [-17, 106], [-21, 94], [-21, -94], [-17, -106], [-5, -112], [8, -112], [22, -106], [28, -92], [28, -26],
               [150, -26], [150, 26], [28, 26], [28, 92], [22, 106], [8, 112]]), z0: 6, z1: 42 },
  wheels: [w(0, 107, 45, "L", { w: 18 }), w(0, -107, 45, "R", { w: 18 })], linked: false, motors_per_side: 1,
  tire: "urethane", skids: [{ x: 150, y: 0, type: "steel" }],
  drive: { motor: "rep_compact_1806_mk2_gearmotor", esc_A: 20, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 650, R_mohm: 50 },
  weapon: { type: "horizontal", x: 150, y: 0, z: 6, d: 190, mass_g: 250, shape: "bar", thick: 6, teeth: 1, dir: 1,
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

// Whopper (no wiki page): measured off roborcv's 4K frames of nhrl_oct26_3lb W-9, the overhead camera at 76.3 s (still,
// from above) and the Blue camera at 76.6 to 77.1 s (low, from its sides). Scaled to its width, 265 mm: the long side
// of roborcv's overhead footprint (p25 over its 4 fights; the short side reads the body and part of its thin forks).
// About +/- 10 % on that scale; ratios off the overhead frame about +/- 5 %.
//  - body: a white slab much wider than long, 265 x 160 mm, 25 mm thick, its top edges chamfered
//  - wheels: foam, about 42 mm. The front pair sit 61 mm behind the front edge, each in a pocket with a guard wall
//    outside it (the tread shows through a window in the wall, and from above through a window in the top). The rear
//    pair stand in open notches at the rear corners, a little proud of the sides and the back
//  - forks: two plates 26 mm wide, 137 mm apart, bolted on the body top at its front edge and sloping down to the floor
//    120 mm ahead of it (a ramp of about 14 degrees)
//  - weapon: a hoop about 84 mm across and 12 mm wide on a cross axle 45 mm up, its bottom just off the floor, running
//    in a slot through the front of the body between two tall plates (vertical back edge, sloped front edge, rounded
//    tops with a hole, 95 mm up). Its front is about flush with the body (8 mm proud is taken: the overhead camera
//    leans tall parts back, and the sim does not yet lift a robot up the forks into it)
//  - a white C-shaped housing behind the hoop, the dark weapon motor showing through its top
// COG assumed from the parts (hoop, uprights and forks ahead; battery and electronics behind): 10 mm ahead of the
// centre. Motors and battery assumed. No tone of its own is resolved, so its weapon speed is the class's
// horizontal-axis tone
const WH = { L: [[80, 7], [80, 132], [-40, 132], [-40, 110], [-80, 110]] };
WH.pts = [...WH.L, ...WH.L.slice().reverse().map(([x, y]) => [x, -y]), [2, -7], [2, 7]];
// the look's slab: the same outline less the front wheels' pockets (their guard walls drawn on their own)
WH.slab = [[80, 7], [80, 132], [42, 132], [42, 101], [-4, 101], [-4, 132], [-40, 132], [-40, 110], [-80, 110]];
WH.slab = [...WH.slab, ...WH.slab.slice().reverse().map(([x, y]) => [x, -y]), [2, -7], [2, 7]];
const whFork = s => [[55, 52], [55, 85], [80, 85], [80, 81.5], [188, 81.5], [204, 68], [196, 55.5], [80, 55.5], [80, 52]].map(([x, y]) => [x, s * y]);
const whUpright = [[22, 30], [22, 85], ...[150, 120, 90, 60, 30, 0].map(a => [32 + 10 * Math.cos(a * Math.PI / 180), 85 + 10 * Math.sin(a * Math.PI / 180)].map(v => +v.toFixed(1))), [72, 30]];
const WHITE = 0xebe9e3;
const WHOPPER = {
  name: "Whopper", archetype: "3 lb vertical hoop spinner: a wide white 4WD slab, two sloping forks ahead, the hoop between tall plates",
  mass_g: 1341, cog: { x: 10, y: 0, h: 22 }, moi_auto: true,
  body: { pts: WH.pts, z0: 5, z1: 30 },
  wheels: [w(19, 116, 42, "L", { w: 20 }), w(-63, 123, 42, "L", { w: 20 }), w(19, -116, 42, "R", { w: 20 }), w(-63, -123, 42, "R", { w: 20 })],
  linked: false, motors_per_side: 1, wheel_color: 0xd9c4a0,
  // how it looks (drawing only)
  look: [{ pts: WH.slab, z0: 5, z1: 17, color: WHITE },
         { pts: WH.slab, z0: 10, z1: 30, chamfer: 6, color: WHITE },
         ...[1, -1].map(s => ({ side: true, pts: [[-4, 6], [-4, 28], [42, 28], [42, 6]], holes: [{ c: [19, 17], r: 9 }], y0: s > 0 ? 127 : -132, y1: s > 0 ? 132 : -127, color: WHITE })),
         ...[1, -1].map(s => ({ pts: whFork(s), ztop: [[55, 36], [80, 36], [204, 4]], zbot: [[55, 30], [80, 30], [204, 0]], color: 0xdedcd5 })),
         ...[[7, 17], [-17, -7]].map(([y0, y1]) => ({ side: true, pts: whUpright, holes: [{ c: [46, 45], r: 4.5 }, { c: [32, 85], r: 3.5 }], y0, y1, color: 0xf3f1ec })),
         { pts: [[-50, -22], [-50, 22], [2, 22], [2, -22]], holes: [[[-40, -13], [-8, -13], [-8, 13], [-40, 13]]], z0: 30, z1: 60, color: WHITE },
         { pts: [[-42, -15], [-42, 15], [-6, 15], [-6, -15]], z0: 30, z1: 55, color: 0x34373d, metal: true }],
  // the forks' tips rest 1 mm off the floor; their middles are 16 mm up; upside down it lands on the uprights' tops
  tire: "foam", skids: [{ x: 198, y: 66, type: "steel", gap: 1 }, { x: 198, y: -66, type: "steel", gap: 1 },
                        { x: 140, y: 68, type: "steel", gap: 16 }, { x: 140, y: -68, type: "steel", gap: 16 },
                        { x: 32, y: 12, type: "uhmw", gap: 95 }, { x: 32, y: -12, type: "uhmw", gap: 95 }],
  drive: { motor: "rep_pro_brushless_2006_1900kv_drive_27_1", esc_A: 12, brake: true, drive_V: 0 },
  battery: { cells: 6, mAh: 550, R_mohm: 45 },
  weapon: { type: "vertical", x: 46, y: 0, z: 45, d: 84, mass_g: 200, shape: "ring", thick: 12, teeth: 2, dir: 1, color: 0xa47a45, axle_len: 36,
            motor: "ba2315_1110", motors: 1, ratio: 1.5, esc_A: 60 },
};

const ROBOTS = [
  { key: "buzzzzkill", data: "buzzzz-kill", base: BUZZ, weight: 12,
    sources: { layout: "CAD top view (owner): wheel axle, COG, blade hub, track, wheel size; scaled from a 12 in blade (owner's best memory)",
               cog_h: "assumed 40 mm", mass: "assumed 98.5 % of 12 lb (roborcv's assumption)",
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
    ? { key: "zenith", data: "zenith", base: ZENITH, weight: 3,
        sources: { layout: "NHRL wiki render, sizes scaled from an assumed 220 mm rear bar (about +/- 20 %), widened 7 % (owner: a little wider than Flapjack); blade 190 mm with one tooth, 3 mm off the floor, and COG 60 mm ahead of the axle (owner; the COG place assumed)", mass: "assumed 98.5 % of 3 lb",
                   motors: "assumed (the wiki lists none)", battery: "assumed",
                   weapon_speed: D.robots.zenith.tone_rpm ? "measured tone" : "pooled 3 lb undercutter tone (none of its own heard yet)",
                   spinup: D.robots.zenith.spinup_t90 ? "measured" : "pooled class spin-up (none of its own heard yet)" } }
    : { key: "zenith", data: "undercutters-3lb", pooled: true, base: ZENITH, weight: 3,
        sources: { layout: "NHRL wiki render, sizes scaled from an assumed 220 mm rear bar (about +/- 20 %), widened 7 % (owner: a little wider than Flapjack); blade 190 mm with one tooth, 3 mm off the floor, and COG 60 mm ahead of the axle (owner; the COG place assumed)", mass: "assumed 98.5 % of 3 lb",
                   motors: "assumed (the wiki lists none)", battery: "assumed",
                   fights: "NOT its own: roborcv has not processed Zenith's fights yet, so it is fitted to all 3 lb horizontal spinners and undercutters (p90 launch, p75 top speed, median tone and spin-up)",
                   weapon_speed: "pooled class tone", spinup: "pooled class spin-up" } },
  { key: "three", data: ":3", base: THREE, weight: 3,
    sources: { layout: "the owner's top-view picture, scaled from its blade (190 mm assumed, the owner's 7 to 8 in; about +/- 10 %); COG from the owner's mark",
               tire: "owner: foam", mass: "assumed 98.5 % of 3 lb", motors: "assumed (as Zenith's)", battery: "assumed",
               weapon_speed: "pooled 3 lb undercutter tone (none of its own heard yet)", spinup: "pooled class spin-up (none of its own heard yet)" } },
  { key: "whopper", data: "whopper", base: WHOPPER, weight: 3,
    sources: { layout: "roborcv's 4K frames of nhrl_oct26_3lb W-9 (overhead at 76.3 s, Blue camera at 76.6 to 77.1 s; no wiki page), scaled to its width (265 mm, the long side of roborcv's overhead footprint, p25 over its 4 fights; about +/- 10 %)",
               tire: "tan wheels read as foam", mass: "assumed 98.5 % of 3 lb", motors: "assumed (as Pinevictus's)", battery: "assumed",
               forks: "skids at their tips and middles; the sim does not lift a robot up them yet, so the hoop is taken 8 mm proud of the body (it reads about flush)", cog: "assumed from the parts",
               weapon_speed: "the 3 lb class's horizontal-axis tone (vertical spinners, drums, beaters; none of its own resolved)", spinup: "pooled class spin-up (none of its own resolved)" } },
];
// ONLY=<key>[,<key>] fits just those robots: every other robot and the class hit values stay as in src/nhrl_robots.js
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;

// time for the weapon to reach 90 % of its speed limit from rest, robot sitting still
function spinup(S) {
  const R = B.build(S), sim = new P.Sim(R, { arena: 0, ceiling: 0 }); sim.reset({ x: 0, y: 0, psi: 0 });
  for (let i = 0; i < 3000; i++) sim.step({ L: 0, R: 0, W: 0 });
  const cap = R.weapon.rpm_cap * Math.PI / 30, t0 = sim.t;
  while (sim.t - t0 < 6) { sim.step({ L: 0, R: 0, W: 1 }); if (sim.ww >= 0.9 * cap) return sim.t - t0; }
  return Infinity;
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
  const tLaunch = RB.pooled ? q(M.launch_all, 0.9) : Math.max(...M.launch_all);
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
  S.weapon.rpm_cap = Math.round(rpm); S.weapon.ratio = +((wm.kv * V) / (1.3 * rpm)).toFixed(3);
  // the blade: its mass spins up in the measured time at a typical ESC limit (60 A at 3 lb, 150 A at 12 lb)
  S.weapon.esc_A = RB.weight === 3 ? 60 : 150;
  S.weapon.mass_g = Math.round(solve(20, 5000, m => { const s = clone(S); s.weapon.mass_g = m; return spinup(s); }, t90, true));
  const run = s => Dr.drill(B.build(s), { weight: RB.weight, floor });
  const old = process.env.WEAPON_ONLY && fs.existsSync(OUTF) ? require(OUTF)[RB.key] : null;
  if (old) { S.drive.adv = old.drive.adv; S.drive.esc_A = old.drive.esc_A; }
  else for (let it = 0; it < 2; it++) {                       // speed and launch pull on each other a little: twice
    S.drive.adv = Object.assign({}, S.drive.adv, { G: solve(4, 120, G => { const s = clone(S); s.drive.adv.G = G; return run(s).v99; }, tSpeed, false) });
    S.drive.esc_A = +solve(5, 150, A => { const s = clone(S); s.drive.esc_A = A; return run(s).launch; }, tLaunch, true).toFixed(1);
  }
  S.drive.adv.G = +S.drive.adv.G.toFixed(2);
  // traction-limited: even the search's 5 A floor launches further than the robot ever did, so its launches do not
  // set its drive current. A 5 A limit would starve it everywhere else (with a weapon up it cannot break its loaded
  // wheels loose to turn), so it gets a typical drive ESC limit instead (assumed; turning barely changes above 15 A).
  const DRIVE_A = { 3: 20, 12: 40 };
  // (a weapon-only rerun keeps the drive fit, so it keeps that finding too)
  const tractionLimited = old ? /traction-limited/.test((old.sources || {}).drive_esc || "") : S.drive.esc_A <= 5.5 && run(S).launch > tLaunch * 1.05;   // test_nhrl allows 5 % over
  if (tractionLimited) S.drive.esc_A = DRIVE_A[RB.weight];
  // a horizontal-axis weapon (vertical disc, drum, beater) heard at speed in enough of its own fights: its blade's
  // angular momentum H sets how fast it can turn with the weapon up (gyro), so the blade is fitted to that turn rate,
  // and the weapon ESC limit to the spin-up time. (The turn rate falls as the blade gets heavier, until the robot
  // tips onto one side in the turn; the search starts below that.)
  const wup = M.weapon_up_turn && M.weapon_up_turn_n >= 3 && S.weapon.type !== "horizontal" ? M.weapon_up_turn[1] : null;
  if (wup) {
    S.weapon.esc_A = 150;                                   // spin-up never limits it here: the turn test waits 3 s
    S.weapon.mass_g = Math.round(solve(40, Math.max(80, S.weapon.mass_g), m => { const s = clone(S); s.weapon.mass_g = m; return turnUp(s); }, wup, false, 8));
    S.weapon.esc_A = +solve(5, 150, A => { const s = clone(S); s.weapon.esc_A = A; return spinup(s); }, t90, false).toFixed(1);
  }
  const got = run(S), bounded = [];
  if (tractionLimited) bounded.push(`drive: even a 5 A limit launches further than this robot ever did (${tLaunch.toFixed(2)} m): it is traction-limited, and in the 8 ft cage a robot rarely gets the clear 1.5 m a full 0.5 s launch needs, so its launches do not set its drive current (an assumed ${DRIVE_A[RB.weight]} A; the sim launches ${got.launch.toFixed(2)} m). Grip is not the limit: 30 lb robots launch ${D.classes["30"].launch[2].toFixed(2)} m at p95 in the 16 ft cage.`);
  if (S.drive.esc_A >= 145) bounded.push("drive: needs over 150 A to launch as far as it did; its motors or gearing differ from the assumed ones");
  S.note = (RB.pooled ? `Built from roborcv's measurements of ${M.fights} fights by 3 lb horizontal spinners and undercutters (Zenith's own are not processed yet; pulled ${D.pulled}).` :
    `Built from roborcv's measurements of ${M.fights} NHRL fights (pulled ${D.pulled}).`) +
    ` Fitted to: top speed ${tSpeed.toFixed(2)} m/s, launch ${tLaunch.toFixed(2)} m in 0.5 s, weapon ${Math.round(rpm)} rpm, spin-up ${t90.toFixed(2)} s.`;
  S.sources = Object.assign({}, RB.sources, wup
    ? { blade_mass: `fitted to its own turning with the weapon at speed: ${wup.toFixed(2)} rad/s p90 over ${M.weapon_up_turn_n} fights (the weapon's angular momentum resists turning)`,
        weapon_esc: `fitted: the current limit that spins that blade up in ${t90.toFixed(2)} s with the assumed motor` }
    : { blade_mass: `fitted: the mass that spins up in ${t90.toFixed(2)} s with the assumed motor at an assumed ${S.weapon.esc_A} A ESC limit` },
    tractionLimited ? { drive_esc: `assumed ${DRIVE_A[RB.weight]} A, a typical drive ESC limit (its launches are traction-limited, so they do not set it)` } : {}); if (bounded.length) S.fit_limits = bounded;
  S.fit = { target: { v99: +tSpeed.toFixed(3), launch: +tLaunch.toFixed(3), rpm: Math.round(rpm), t90: +t90.toFixed(3), ...(wup ? { turn_up: +wup.toFixed(2) } : {}) },
            got: { v99: +got.v99.toFixed(3), launch: +got.launch.toFixed(3), t90: +spinup(S).toFixed(3), ...(wup ? { turn_up: +turnUp(S).toFixed(2) } : {}), acc99: +got.acc99.toFixed(2), dec99: +got.dec99.toFixed(2), turn99: +got.turn99.toFixed(2) } };
  if (Math.abs(S.fit.got.t90 / t90 - 1) > 0.1) (S.fit_limits = S.fit_limits || []).push(`weapon: spin-up ${S.fit.got.t90} s, not ${t90.toFixed(2)} s: the blade-mass search ran out of range`);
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
  const keys = ROBOTS.filter(r => r.weight === wc && out[r.key]).map(r => r.key), rs = keys.map(k => out[k]);
  const C = D.classes[String(wc)], thrown = C.throws.launch / C.throws.hits;
  return { wc, keys, rs, dv90: C.hit_dv[2], dyaw50: C.hit_dyaw[1], thrown, can: rs.length > 0 && classHits(rs, wc, 50, CMU_MAX, LEV0).thrown >= 0.5 * thrown };
}).filter(c => c.rs.length).sort((a, b) => b.can - a.can);
for (const { wc, keys, rs, dv90, dyaw50, thrown, can } of classes) {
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
  for (const k of keys) {
    const S = out[k];
    S.weapon.adv = Object.assign({}, S.weapon.adv, { hit_take: hitTake[wc], catch_mu: catchMu[wc], hit_lever: hitLever[wc] });
    S.sources.hit_lever = `fitted per weight class: the struck robot's spin at the p50 of measured struck robots (${dyaw50} rad/s, roborcv's heading tracks; the fastest spins lose their heading, so it leans low)`;
    S.sources.hit_take = `fitted per weight class: the class's robots hitting its robots at random land at the p90 of measured struck-robot dv (${dv90} m/s)`;
    S.sources.catch_mu = can ? `fitted per weight class: the share of those hits that throw a robot (its COG up over ${LIFT} m, or turned over) matches the launches roborcv logged per measured hit (${(100 * thrown).toFixed(1)} %)`
      : `taken from the other classes' fit: this class's robots throw each other on ${(100 * got.thrown).toFixed(1)} % of hits, not the ${(100 * thrown).toFixed(1)} % of real hits that launch a robot, even with a grip of ${CMU_MAX}`;
    if (!can) (S.fit_limits = S.fit_limits || []).push(`hits: these robots cannot throw each other as often as the class's real hits launch a robot (${(100 * thrown).toFixed(1)} %), even gripping at ${CMU_MAX}: horizontal spinners knock robots sideways, and the class's launches come from its verticals and flippers`);
    S.fit.target.hit = hitFit[wc].target; S.fit.got.hit = hitFit[wc].got;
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
