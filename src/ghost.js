/* RoborDriveSim ghosts: real NHRL fights replayed from roborcv's tracked paths (src/nhrl_data.js, 0.1 s steps).
 * A ghost is not solid: it shows where the real robot was, so you can drive against a real opponent's moves or
 * race a real robot's lines. Where the tracker lost a robot it is shown faded at its last known place.
 * Browser: window.RDS.ghost; node: module.exports.
 */
(function (root) {
  "use strict";
  class Replay {
    constructor(G) {
      this.G = G; this.dt = G.dt || 0.1; this.n = G.robots[0].x.length;
      this.duration = (this.n - 1) * this.dt;
    }
    // each robot at time t (s from the fight's start): {name, x, y, h (rad), known}; null before it is first seen
    at(t) {
      const f = Math.max(0, Math.min(this.n - 1, t / this.dt)), i = Math.floor(f), a = f - i;
      return this.G.robots.map(R => {
        const ok = k => k >= 0 && k < this.n && R.x[k] !== null && R.y[k] !== null;
        let j = i, k = Math.min(i + 1, this.n - 1), known = ok(j) && ok(k);
        if (!known) {                                     // hold the last known place (faded)
          while (j >= 0 && !ok(j)) j--;
          if (j < 0) return null;
          k = j;
        }
        const w = known ? a : 0, lerp = (p, q) => p + (q - p) * w;
        const h0 = R.h[j], h1 = R.h[k] === null ? h0 : R.h[k];
        let dh = h1 - h0; dh = ((dh + 540) % 360) - 180;
        return { name: R.name, x: lerp(R.x[j], R.x[k]) / 100, y: lerp(R.y[j], R.y[k]) / 100,
                 h: h0 === null ? 0 : (h0 + dh * w) * Math.PI / 180, known };
      });
    }
    // where a robot is first seen (and facing), to start a sim robot there
    start(slot) {
      const R = this.G.robots[slot];
      for (let i = 0; i < this.n; i++) if (R.x[i] !== null && R.y[i] !== null) return { x: R.x[i] / 100, y: R.y[i] / 100, psi: (R.h[i] || 0) * Math.PI / 180, t: i * this.dt };
      return { x: 0, y: 0, psi: 0, t: 0 };
    }
  }
  // the menu: one entry per fight, "A vs B (winner, method)"
  function menu(D) {
    return (D && D.ghosts || []).map((G, i) => ({ i, label: `${G.robots[0].name} vs ${G.robots[1].name} · ${G.weight} lb · ${G.winner ? G.winner + " won" : "no result"}${G.win_method ? " (" + G.win_method + ")" : ""}`, weight: G.weight }));
  }

  const api = { Replay, menu };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.RDS = root.RDS || {}; root.RDS.ghost = api; }
})(typeof window !== "undefined" ? window : globalThis);
