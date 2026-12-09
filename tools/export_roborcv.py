"""Export what roborcv measured into the sim: src/nhrl_data.js.

Reads roborcv's own driving cache (every processed fight on a 0.1 s grid, positions on the cage floor in metres)
and its results database, both read-only, and writes one JavaScript file the sim loads:
  classes  per weight class: the cage, and the p5 / p50 / p95 of each driving number over all robot-fights
  robots   per chosen robot: the same numbers over its own fights, its driving style, weapon speed and spin-up
  ghosts   a few fights' tracked paths (both robots), to replay in the sim

Every driving number is measured exactly as src/metrics.js measures the sim (one definition, two languages), so
the sim and the fights are compared like for like. The definitions follow roborcv's drive_extract.py (free driving)
and drive_gyro.py (turn rate):
  free     both robots tracked, apart (over 0.4 / 0.6 / 0.8 m at 3 / 12 / 30 lb), no hit from 0.3 s before
           touch to 1 s after the contact, not merged, up to the loser's last drive in a finish
  vtop     p90 of free speed; vsprint p97          acc / dec  p90 of speed gained / lost over 0.2 s, free
  v99, acc99, dec99, turn99   the same at p99: the robot's best moments, close to what it does at full stick
  launch   the best launch: metres covered in 0.5 s from under 0.3 m/s with speed rising, free, 0.25 m clear of
           the walls (3 launches or more); far less sensitive to tracker noise than acc99
  punch    median speed 0.5 s after a start (free and under 0.3 m/s, speed rising), 3 starts or more
  turn     p90 of |heading change| over 0.1 s, wrapped to +-90 deg (so at most 15.7 rad/s), robots apart
           (over 0.5 / 1.0 / 1.0 m), no hit from 0.5 s before to 1.5 s after

Run it again whenever roborcv has processed more fights. From the roborcv-dev folder, with its venv:
  PYTHONPATH=roborcv_data/stats .venv/Scripts/python <path to this file>
It only reads roborcv's files; it writes only src/nhrl_data.js in this repo.
DRIVE_CACHE=<folder> reads drive_cache.pkl from that folder instead of roborcv's (a private rebuild: drive_build.py
copied there with weapon_owners.csv, so roborcv's own cache is left alone).
ONLY=<robot>[,<robot>] adds or refreshes just those robots in the existing src/nhrl_data.js and keeps everything else
as it was pulled (a full refresh moves every robot's numbers, so their fits would need redoing too).
"""
import csv, datetime, json, os, sqlite3, sys
from pathlib import Path
import numpy as np
import drive_common as D

STYLE_DIR = D.ST                                       # driving.csv stays roborcv's published one
if os.environ.get("DRIVE_CACHE"):
    D.ST = Path(os.environ["DRIVE_CACHE"])
HERE = Path(__file__).resolve().parent.parent
OUT = HERE / "src" / "nhrl_data.js"
DB = "file:" + str(Path.home() / "roborcv_work" / "data" / "roborcv.sqlite").replace("\\", "/") + "?mode=ro"
ROBOTS = ["Buzzzz-Kill", "Maximizer", "Pinevictus", "Zenith", ":3", "Whopper", "TurboFIEND", "usawgi"]     # (usawgi: as roborcv names it)     # the stock robots built from their own fights
# robots built from their class's fights until roborcv processes their own (Zenith, a 3 lb wheeled undercutter)
POOLS = {"undercutters-3lb": (3, "vertical", "3 lb horizontal spinners and undercutters (pooled)")}
GHOSTS_PER_ROBOT = 6
FREE_M = {3: 0.4, 12: 0.6, 30: 0.8}
# roborcv's coarse archetype codes -> spin axis of the weapon
AXIS = {"V": "horizontal", "DB": "horizontal", "E": "horizontal", "H": "vertical", "U": "vertical"}
# the owner's corrections to roborcv's wiki archetypes: (spin axis, kind). Zenith is an undercutter, not the vertical
# spinner its wiki entry says (being fixed in roborcv too; this keeps the export right either way)
OWNER_ARCH = {"Zenith": ("vertical", "undercutter"), "Whopper": ("horizontal", "vertical ring spinner behind two floor forks"),
              "TurboFIEND": ("horizontal", "wide vertical spinner: a wide 2WD body, a narrow disc between two long forks"),
              "usawgi": ("horizontal", "hammer saw: a spinning saw on an arm that swings down over a front wedge")}
axis_for = lambda name, coarse: OWNER_ARCH[name][0] if name in OWNER_ARCH else AXIS.get(coarse, "other")
key = lambda n: n.lower().replace(" ", "")


def pct(x, ps=(5, 50, 95)):
    x = np.asarray([v for v in x if v is not None and np.isfinite(v)], float)
    return [round(float(v), 3) for v in np.percentile(x, ps)] if len(x) else None


def numbers(f, s):
    """The driving numbers of one robot in one fight (dict; missing ones left out)."""
    t, pos, vel, w = f["t"], f["pos"].astype(float), f["vel"].astype(float), int(f["weight"])
    sp = np.linalg.norm(vel[:, s], axis=1)
    dist = np.linalg.norm(pos[:, 0] - pos[:, 1], axis=1)
    busy = np.zeros(len(t), bool); busy2 = np.zeros(len(t), bool)
    for h in f["hits"]:
        cs = float(h.get("contact_s") or 0.0)
        busy |= (t >= h["t"] - 0.3) & (t <= h["t"] + cs + 1.0)
        busy2 |= (t >= h["t"] - 0.5) & (t <= h["t"] + cs + 1.5)
    inside = (t >= 0) & (t <= f["t_end"])
    free = np.isfinite(dist) & (dist > FREE_M[w]) & ~busy & ~f["merged"] & inside & np.isfinite(sp)
    r = {"free_s": round(float(free.sum()) * 0.1, 1)}
    if free.sum() >= 50:
        r["vtop"], r["vsprint"] = float(np.percentile(sp[free], 90)), float(np.percentile(sp[free], 97))
        r["v99"] = float(np.percentile(sp[free], 99))
        g = (sp[2:] - sp[:-2]) / 0.2                                   # speed change over 0.2 s
        ok = free[2:] & free[:-2] & free[1:-1]
        if ok.sum() >= 50:
            r["acc"] = float(np.percentile(g[ok], 90)); r["dec"] = float(np.percentile(-g[ok], 90))
            r["acc99"] = float(np.percentile(g[ok], 99)); r["dec99"] = float(np.percentile(-g[ok], 99))
        starts, last = [], -9.0
        for i in np.flatnonzero(free & (sp < 0.3)):
            if t[i] - last < 1.0 or i + 5 >= len(t) or not free[i:i + 6].all() or sp[i + 1] <= sp[i]:
                continue
            starts.append(sp[i + 5]); last = t[i]
        if len(starts) >= 3:
            r["punch"] = float(np.median(starts))
        # launches: from under 0.3 m/s, speed rising for 0.5 s, free and clear of the walls; the best one (m in 0.5 s)
        half = np.asarray(f["floor_m"], float) / 2 - 0.25
        L = [float(np.linalg.norm(pos[i + 5, s] - pos[i, s])) for i in np.flatnonzero(free & (sp < 0.3))
             if i + 5 < len(t) and free[i:i + 6].all() and not (np.abs(pos[i:i + 6, s]) > half).any()
             and np.all(np.diff(sp[i:i + 6]) > -0.05)]
        if len(L) >= 3:
            r["launch"] = max(L)
    # turn rate from the template angle (known modulo 180 deg), robots apart
    rel, look = f["rel"][:, s].astype(float), f["look"][:, s]
    yaw = np.full(len(t), np.nan)
    ok = np.isfinite(rel[1:]) & np.isfinite(rel[:-1]) & (look[1:] == look[:-1]) & (look[1:] >= 0)
    step = np.angle(np.exp(2j * (rel[1:] - rel[:-1]))) / 2
    yaw[1:][ok] = np.abs(step[ok]) / 0.1
    apart = np.isfinite(dist) & (dist > D.REACH[w]) & ~f["merged"] & ~busy2 & inside & np.isfinite(yaw)
    if apart.sum() >= 50:
        r["turn"] = float(np.percentile(yaw[apart], 90)); r["turn99"] = float(np.percentile(yaw[apart], 99))
    return r


def weapon_up_turn(f, s):
    """p90 turn rate (rad/s) while the robots are apart and robot s's weapon tone is at full speed (>= 0.85 of its
    plateau): roborcv drive_gyro.py's 'turn ability', for one robot. None without 15 such moments or an owned tone.
    Turn rate = the net heading change over 0.5 s (five 0.1 s steps, each wrapped to +-90 deg, summed), all of it
    apart and at full speed. Over 0.1 s, heading noise read as turning: Pinevictus's p90 was 3.8 rad/s on 0.1 s
    steps, 2.8 on 0.5 s windows (checked frame by frame); the sim's turn test holds a steady turn, as 0.5 s does."""
    if f["tone_info"][s] is None:
        return None
    t = f["t"]; n = len(t)
    rel, look = f["rel"][:, s].astype(float), f["look"][:, s]
    yaw = np.full(n, np.nan)
    ok = np.isfinite(rel[1:]) & np.isfinite(rel[:-1]) & (look[1:] == look[:-1]) & (look[1:] >= 0)
    yaw[1:][ok] = np.abs(np.angle(np.exp(2j * (rel[1:] - rel[:-1])))[ok] / 2) / 0.1
    pos = f["pos"].astype(float)
    dist = np.linalg.norm(pos[:, 0] - pos[:, 1], axis=1)
    busy = np.zeros(n, bool)
    for h in f["hits"]:
        busy |= (t >= h["t"] - 0.5) & (t <= h["t"] + (h["contact_s"] or 0) + 1.5)
    apart = np.isfinite(dist) & (dist > D.REACH[int(f["weight"])]) & ~f["merged"] & ~busy & (t <= f["t_end"])
    tone = f["tone"][:, s].astype(float)
    on = apart & np.isfinite(yaw) & np.isfinite(tone) & (tone >= 0.85)
    step = np.full(n, np.nan)                             # signed heading steps where the 0.1 s rate was usable
    step[1:][ok] = np.angle(np.exp(2j * (rel[1:] - rel[:-1])))[ok] / 2
    k = 5
    win = [abs(step[i - k + 1:i + 1].sum()) / (0.1 * k) for i in range(k, n) if on[i - k + 1:i + 1].all()]
    return float(np.percentile(win, 90)) if len(win) >= 15 else None


def ghost(f):
    """Both robots' paths at 0.1 s: x, y in cm and heading in degrees (front known, else held or from motion)."""
    t, pos, vel = f["t"], f["pos"].astype(float), f["vel"].astype(float)
    k = (t >= 0) & (t <= f["duration"])
    out = []
    for s in range(2):
        x, y = pos[k, s, 0], pos[k, s, 1]
        h = f["heading"][k, s].astype(float)
        mv = np.arctan2(vel[k, s, 1], vel[k, s, 0]); fast = np.linalg.norm(vel[k, s], axis=1) > 0.3
        last = np.nan
        for i in range(len(h)):                     # fill unknown headings: the last known one, else the motion
            if np.isfinite(h[i]):
                last = h[i]
            elif np.isfinite(last):
                h[i] = last
            elif fast[i]:
                h[i] = mv[i]
        first = np.flatnonzero(np.isfinite(h))
        if len(first):
            h[:first[0]] = h[first[0]]
        enc = lambda a, sc: [None if not np.isfinite(v) else int(round(v * sc)) for v in a]
        out.append({"name": f["robots"][s], "x": enc(x, 100), "y": enc(y, 100), "h": enc(np.degrees(h), 1),
                    "measured": {n: round(v, 3) for n, v in numbers(f, s).items()}})
    # what the sim needs to measure a path the same way: hits, frames where the two robots merged, the end
    mg = f["merged"][k].astype(int)
    runs = [[int(i), int(j)] for i, j in zip(np.flatnonzero(np.diff(np.r_[0, mg]) == 1), np.flatnonzero(np.diff(np.r_[mg, 0]) == -1) + 1)]
    return {"hits": [[round(float(h["t"]), 2), round(float(h.get("contact_s") or 0.0), 2)] for h in f["hits"]],
            "merged": runs, "t_end": round(float(f["t_end"]), 1),"fight_id": f["fight_id"], "weight": int(f["weight"]), "floor_m": [float(v) for v in f["floor_m"]],
            "win_method": f["win_method"], "winner": None if f["winner_slot"] is None else f["robots"][int(f["winner_slot"])],
            "duration_s": round(float(f["duration"]), 1), "dt": 0.1, "robots": out}


def main():
    F = D.load()
    rows = []                                            # one per robot-fight
    for f in F:
        if f["winner_slot"] is None:
            continue
        for s in range(2):
            r = numbers(f, s)
            r.update(fight_id=f["fight_id"], weight=int(f["weight"]), robot=f["robots"][s], axis=axis_for(f["robots"][s], f["coarse"][s]))
            rows.append(r)
    names = ("vtop", "vsprint", "acc", "dec", "punch", "turn", "v99", "acc99", "dec99", "turn99", "launch")
    classes = {}
    for w in (3, 12, 30):
        R = [r for r in rows if r["weight"] == w]
        cages = sorted({tuple(f["floor_m"]) for f in F if f["weight"] == w})
        C = {"fights": len({r["fight_id"] for r in R}), "robot_fights": len(R), "floor_m": [list(c) for c in cages]}
        for n in names:
            v = [r.get(n) for r in R]
            C[n] = pct(v); C[n + "_n"] = sum(x is not None for x in v)
        C["turn_by_axis"] = {a: pct([r.get("turn") for r in R if r["axis"] == a]) for a in ("horizontal", "vertical", "other")}
        classes[str(w)] = C
    # weapon speeds heard per class and weapon axis (confident owners), for robots with no tone of their own
    con0 = sqlite3.connect(DB, uri=True)
    axis_of = {(key(r["robot"]), r["weight"]): r["axis"] for r in rows}
    tones = {}
    for rob, hz, tid in con0.execute("select o.robot, w.plateau_hz, w.fight_id from weapons w join weapon_owners o using(fight_id, label) where o.p>=0.8"):
        wc = 3 if "_3lb" in tid else (12 if "_12lb" in tid else (30 if "_30lb" in tid else None))
        a = axis_of.get((rob, wc))
        if wc and a and hz:
            tones.setdefault(str(wc), {}).setdefault(a, []).append(hz * 60)
    # hits: the struck robot's velocity change and impulse per valid hit (names trusted), as roborcv measured them
    # from video. Unresolved hits are left out here, so these lean high (roborcv's FINDINGS counts them as limits).
    for wc in (3, 12, 30):
        for qn in ("dv", "impulse"):
            v = [r[0] for r in con0.execute("""select q.p50 from quantities q join fights f using(fight_id) join hits h on h.hit_id=q.hit_id
                   where q.name=? and h.valid=1 and q.p50 is not null and (h.identity_p is null or h.identity_p<=0.05)
                   and (q.notes is null or (q.notes not like '%not valid%' and q.notes not like '%unresolved%')) and f.weight_class=?""", (qn, wc))]
            classes[str(wc)]["hit_" + qn] = [round(float(x), 2) for x in np.percentile(v, [10, 50, 90, 99])] if v else None
            classes[str(wc)]["hit_" + qn + "_n"] = len(v)
        # spin: how fast the struck robot (of the two, the one whose speed changed more) was set turning, per hit, where
        # the heading tracks resolve it (same filters as dv). The fastest spins lose their heading and drop out, so it leans low
        H = {}
        for hid, slot, qn, x in con0.execute("""select q.hit_id, q.slot, q.name, q.p50 from quantities q join fights f using(fight_id) join hits h on h.hit_id=q.hit_id
               where q.name in ('dv', 'd_yaw_rate') and h.valid=1 and q.p50 is not null and (h.identity_p is null or h.identity_p<=0.05)
               and (q.notes is null or (q.notes not like '%not valid%' and q.notes not like '%unresolved%')) and f.weight_class=?""", (wc,)):
            H.setdefault(hid, {})[(qn, slot)] = x
        v = [abs(d[("d_yaw_rate", s)]) for d in H.values() if ("dv", 0) in d and ("dv", 1) in d
             for s in [0 if d[("dv", 0)] > d[("dv", 1)] else 1] if ("d_yaw_rate", s) in d]
        classes[str(wc)]["hit_dyaw"] = [round(float(x), 2) for x in np.percentile(v, [10, 50, 90, 99])] if v else None
        classes[str(wc)]["hit_dyaw_n"] = len(v)
        # throws: how high a struck robot flew (v0^2 / 2g), where a low camera saw it in the air (rare: most cages have none)
        v = [r[0] for r in con0.execute("""select q.p50 from quantities q join fights f using(fight_id)
               where q.name='launch_height' and q.p50 is not null and (q.notes is null or q.notes not like '%not valid%') and f.weight_class=?""", (wc,))]
        classes[str(wc)]["launch_h"] = [round(float(x), 2) for x in np.percentile(v, [10, 50, 90, 99])] if v else None
        classes[str(wc)]["launch_h_n"] = len(v)
        # how often a hit throws: the launches (a robot sent airborne or tumbling, from the commentary, the captions or
        # the cameras) and flips roborcv logged, per weapon hit it measured, in the same class
        nh = con0.execute("select count(*) from hits h join fights f using(fight_id) where f.weight_class=?", (wc,)).fetchone()[0]
        ev = dict(con0.execute("""select kind, count(*) from events e join fights f using(fight_id)
               where f.weight_class=? and kind in ('launch', 'flip') group by kind""", (wc,)).fetchall())
        classes[str(wc)]["throws"] = {"hits": nh, "launch": ev.get("launch", 0), "flip": ev.get("flip", 0)}
    for wc, T in tones.items():
        classes[wc]["tone_rpm_by_axis"] = {a: pct(v) for a, v in T.items()}
        classes[wc]["tone_n_by_axis"] = {a: len(v) for a, v in T.items()}
    # driving style (driving.csv) and weapon (the database), per chosen robot
    style = {}
    for r in csv.DictReader(open(STYLE_DIR / "driving.csv", encoding="utf-8")):
        style.setdefault(r["robot"], []).append(r)
    con = sqlite3.connect(DB, uri=True)
    robots = {}
    # each chosen robot alone, plus pools for robots roborcv has not processed yet (their class and weapon axis)
    targets = [(name, key(name), [name]) for name in ROBOTS]
    for k, (w, ax, label) in POOLS.items():
        members = sorted({r["robot"] for r in rows if r["weight"] == w and r["axis"] == ax})
        targets.append((label, k, members))
    for name, rkey, members in targets:
        R = [r for r in rows if r["robot"] in members]
        if not R:
            continue
        S = [s for m in members for s in style.get(m, [])]
        fl = lambda r, k: float(r[k]) if r.get(k) not in (None, "", "nan") else None
        rpm = [round(v * 60) for m in members for (v,) in con.execute(
            "select w.plateau_hz from weapons w join weapon_owners o using(fight_id, label) where o.robot=? and o.p>=0.8", (key(m),))]
        t90 = [v for m in members for (v,) in con.execute(
            "select s.t90_p50 from spinups s join weapon_owners o using(fight_id, label) where o.robot=? and o.p>=0.8", (key(m),))]
        Rb = {"name": name, "weight": R[0]["weight"], "axis": R[0]["axis"], "fights": len(R)}
        if len(members) > 1:
            Rb["pooled"] = members
        for n in names:
            v = [r.get(n) for r in R]
            Rb[n] = pct(v); Rb[n + "_n"] = sum(x is not None for x in v)
            if n in ("launch", "v99", "turn99"):                       # every fight's value, for fitting
                Rb[n + "_all"] = sorted(round(x, 3) for x in v if x is not None)
        for k in ("closing_speed_p50", "closing_share", "retreat_share", "wall_share", "centre_share", "facing_share",
                  "off_front_p50", "initiated_share", "hit_speed_p50"):
            Rb[k] = pct([fl(r, k) for r in S]); Rb[k + "_n"] = sum(fl(r, k) is not None for r in S)
        Rb["kind"] = OWNER_ARCH[name][1] if name in OWNER_ARCH else (S[0]["kind"] if S else "")
        Rb["tone_rpm"] = pct(rpm); Rb["tone_n"] = len(rpm)
        wup = [v for f in F for s in range(2) if f["robots"][s] in members for v in [weapon_up_turn(f, s)] if v is not None]
        Rb["weapon_up_turn"] = pct(wup); Rb["weapon_up_turn_n"] = len(wup)
        Rb["spinup_t90"] = pct(t90); Rb["spinup_n"] = len(t90)
        Rb["floor_m"] = float(next(f["floor_m"][0] for f in F if members[0] in f["robots"]))
        robots[rkey] = Rb
    # ghosts: each chosen robot's best-tracked fights
    ghosts, seen = [], set()
    for name in ROBOTS:
        mine = [f for f in F if name in f["robots"] and f["fight_id"] not in seen]
        mine.sort(key=lambda f: -float(np.isfinite(f["pos"][:, f["robots"].index(name), 0]).mean()))
        for f in mine[:GHOSTS_PER_ROBOT]:
            ghosts.append(ghost(f)); seen.add(f["fight_id"])
    data = {
        "pulled": datetime.date.today().isoformat(),
        "source": "roborcv (github.com/nickylitle/roborcv), from NHRL BrettZone video. CC BY 4.0.",
        "fights": len(F),
        "notes": [
            "p5 / p50 / p95 are across robot-fights: how robots drive in fights, not what they can do at full stick.",
            "Robot masses are assumed by roborcv (98.5% of the weight limit); speeds and turn rates do not depend on it.",
            "Turn rate reads at most 15.7 rad/s (the tracker knows a robot's angle only modulo 180 deg).",
            "Weapon tone rpm assumes one sound cycle per turn: a two-tooth weapon may read twice its rpm, and a tone can be an octave off.",
            "Weapon-up turning: horizontal-axis weapons (verticals, drums, beaters) turn at 3.1 rad/s p90 with the weapon at speed against 5.3 with it off, a drop of 1.34 rad/s [0.78, 1.89], 42 robot-fights (roborcv design_drive.md). Vertical-axis weapons show no drop (-0.12 [-1.41, +0.99], 12).",
        ],
        "weapon_up_turn": {"horizontal": {"on": 3.1, "off": 5.3, "drop": [0.78, 1.34, 1.89], "n": 42},
                           "vertical": {"on": 5.3, "off": 4.8, "drop": [-0.99, 0.12, 1.41], "n": 12}},
        "classes": classes, "robots": robots, "ghosts": ghosts,
    }
    if os.environ.get("ONLY"):                         # keep the existing file, refresh only the robots named
        only = {key(n) for n in os.environ["ONLY"].split(",")}
        old = OUT.read_text(encoding="utf-8")
        old = json.loads(old[old.index("const data = ") + 13: old.index(";\n  if (typeof module")])
        old["robots"].update({k: v for k, v in robots.items() if k in only})
        mine = lambda g: {key(r["name"]) for r in g["robots"]} & only
        old["ghosts"] = [g for g in old["ghosts"] if not mine(g)] + [g for g in ghosts if mine(g)]
        data, robots = old, {k: v for k, v in robots.items() if k in only}
    txt = json.dumps(data, separators=(",", ":"))
    OUT.write_text("/* Written by tools/export_roborcv.py: measured NHRL driving from roborcv. Do not edit by hand. */\n"
                   "(function (root) {\n  const data = " + txt + ";\n"
                   "  if (typeof module !== \"undefined\" && module.exports) module.exports = data;\n"
                   "  else { root.RDS = root.RDS || {}; root.RDS.nhrl = data; }\n"
                   "})(typeof window !== \"undefined\" ? window : globalThis);\n", encoding="utf-8")
    print("wrote", OUT, len(txt) // 1024, "kB;", len(rows), "robot-fights,", len(robots), "robots,", len(ghosts), "ghost fights")
    for w, C in classes.items():
        print(w, {n: C[n] for n in names}, C["turn_by_axis"])
    for k, Rb in robots.items():
        print(k, Rb["fights"], {n: Rb[n] for n in names}, "rpm", Rb["tone_rpm"], "t90", Rb["spinup_t90"])


if __name__ == "__main__":
    sys.exit(main())
