/* RoborDriveSim 3D view (three.js): the arena, the robot built from its setup, the target, the path, hits, and the
 * cameras: chase (behind the robot), top (above it), arena (the whole cage) and orbit (drag to turn around it). */
(function (root) {
  "use strict";
  const T = root.THREE;
  const COL = { bg: 0x07090d, floor: 0x262a31, grid: 0x343a45, grid4: 0x4a5262, wall: 0x9fb3c8, skirt: 0x4a3a28,
                chassis: 0x101216, top: 0xe9e6e1, hull: 0x9fb3c8, point: 0xe8edf4, wheel: 0x15171c, tire: 0x23262d, metal: 0xb9c0cb, red: 0xe5383b, cog: 0xf2a541,
                target: 0x5d6470, skid: 0xc0c7d2 };

  class View {
    constructor(canvas) {
      this.r = new T.WebGLRenderer({ canvas, antialias: true });
      this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap;
      this.scene = new T.Scene(); this.scene.background = new T.Color(COL.bg);
      this.cam = new T.PerspectiveCamera(55, 1, 0.005, 60); this.cam.up.set(0, 0, 1);
      const hemi = new T.HemisphereLight(0xdfe8f5, 0x20242c, 0.75); this.scene.add(hemi);
      const sun = new T.DirectionalLight(0xffffff, 0.9); sun.position.set(-1.5, -2.2, 4); sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -3; sc.right = sc.top = 3; sc.near = 0.5; sc.far = 10;
      this.sun = sun; this.scene.add(sun); this.scene.add(sun.target);
      this.mode = "chase"; this.dist = 0.9; this.orbit = { az: -2.2, el: 0.5 }; this.camYaw = null;
      this.trailMax = 600; this.trail = []; this.sparks = [];
      this._drag(canvas);
    }
    _drag(cv) {
      let down = null;
      const driving = () => document.pointerLockElement === cv;          // the mouse is the stick: no orbit or zoom
      cv.addEventListener("pointerdown", e => { if (driving()) return; down = [e.clientX, e.clientY, this.orbit.az, this.orbit.el]; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener("pointermove", e => {
        if (!down) return;
        if (this.mode !== "orbit") { this.mode = "orbit"; this.onMode && this.onMode(this.mode); }
        this.orbit.az = down[2] - (e.clientX - down[0]) * 0.008; this.orbit.el = Math.max(0.05, Math.min(1.5, down[3] + (e.clientY - down[1]) * 0.006));
      });
      cv.addEventListener("pointerup", () => { down = null; });
      cv.addEventListener("wheel", e => { if (driving()) return; e.preventDefault(); this.dist = Math.max(0.2, Math.min(6, this.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
    }
    resize(w, h) { this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

    // ---------------------------------------------------------------- arena
    arena(size, ceiling) {
      if (this.arenaG) this.scene.remove(this.arenaG);
      const g = new T.Group(); this.arenaG = g; this.size = size;
      const S = size > 0 ? size : 8;
      const floor = new T.Mesh(new T.PlaneGeometry(S, S), new T.MeshStandardMaterial({ color: COL.floor, roughness: 0.95 }));
      floor.receiveShadow = true; g.add(floor);
      // one-foot grid
      const pts = [], pts4 = [], H = S / 2, ft = 0.3048;
      for (let i = 0; i * ft <= S + 1e-9; i++) {
        const v = -H + i * ft, arr = i % 4 === 0 ? pts4 : pts;
        arr.push(v, -H, 0.0005, v, H, 0.0005, -H, v, 0.0005, H, v, 0.0005);
      }
      for (const [arr, c] of [[pts, COL.grid], [pts4, COL.grid4]]) {
        const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
        g.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color: c })));
      }
      if (size > 0) {
        // skirt strip and see-through walls (lexan); the camera sees through them
        const skirt = new T.MeshStandardMaterial({ color: COL.skirt, roughness: 0.9 });
        const wallM = new T.MeshPhysicalMaterial({ color: COL.wall, transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false, side: T.DoubleSide });
        const edgeM = new T.LineBasicMaterial({ color: COL.wall, transparent: true, opacity: 0.6 });
        const wh = ceiling > 0 ? ceiling : 0.6;
        for (const [x, y, w, d] of [[0, H, S, 0.02], [0, -H, S, 0.02], [H, 0, 0.02, S], [-H, 0, 0.02, S]]) {
          const sk = new T.Mesh(new T.BoxGeometry(w + 0.04, d + 0.04, 0.012), skirt); sk.position.set(x, y, 0.006); sk.receiveShadow = true; g.add(sk);
          const wall = new T.Mesh(new T.BoxGeometry(w, d, wh), wallM); wall.position.set(x, y, wh / 2); g.add(wall);
          const eg = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, d, wh)), edgeM); eg.position.copy(wall.position); g.add(eg);
        }
      }
      this.scene.add(g);
    }

    // ---------------------------------------------------------------- robot
    robot(S, R) {
      if (this.robotG) this.scene.remove(this.robotG);
      const g = new T.Group(); this.robotG = g;
      const mm = v => v / 1000;
      const z0 = mm(S.body.z0 !== undefined ? S.body.z0 : 5), z1 = mm(S.body.z1 !== undefined ? S.body.z1 : 40);
      // the body as REDblocks draws it: a see-through hull of its points, the points themselves, a heading arrow, its skids
      // as balls. A robot drawn in its own parts (look) shows none of them: the ghost box around a real robot looks odd
      const ghost = !(S.look && S.look.length);
      const shape = new T.Shape(S.body.pts.map(p => new T.Vector2(mm(p[0]), mm(p[1]))));
      const hullGeo = new T.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false });
      const hull = new T.Mesh(hullGeo, new T.MeshBasicMaterial({ color: COL.hull, transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide }));
      hull.position.z = z0; if (ghost) g.add(hull);
      const edges = new T.LineSegments(new T.EdgesGeometry(hullGeo), new T.LineBasicMaterial({ color: COL.hull, transparent: true, opacity: 0.75 }));
      edges.position.z = z0; if (ghost) g.add(edges);
      // its look, drawing only (no physics): solid parts in the real robot's colours, so it reads as that robot. A part
      // is a plan outline (mm, x forward, y left) raised from z0 to z1, its top edges cut back by chamfer mm; or, with
      // ztop / zbot ([[x, z], ...]), its top and bottom sloping along x (a fork, a wedge); or, with side: true, a side
      // profile (pts are [x, z]) standing from y0 to y1. holes: outlines, or circles { c: [x, y or z], r }
      const shapeOf = L => {
        const sh = new T.Shape(L.pts.map(p => new T.Vector2(mm(p[0]), mm(p[1]))));
        for (const h of L.holes || []) {
          const ph = new T.Path();
          if (h.r) ph.absarc(mm(h.c[0]), mm(h.c[1]), mm(h.r), 0, 2 * Math.PI, true);
          else ph.setFromPoints(h.map(p => new T.Vector2(mm(p[0]), mm(p[1]))));
          sh.holes.push(ph);
        }
        return sh;
      };
      const lerpX = (tab, x) => {                                              // [[x, z], ...] in mm, at x in m
        const t = tab.map(([a, b]) => [mm(a), mm(b)]);
        if (x <= t[0][0]) return t[0][1];
        for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
        return t[t.length - 1][1];
      };
      for (const L of S.look || []) {
        const mat = new T.MeshStandardMaterial({ color: L.color, roughness: 0.6, metalness: L.metal ? 0.7 : 0.05, side: T.DoubleSide });
        let m;
        if (L.side) {
          m = new T.Mesh(new T.ExtrudeGeometry(shapeOf(L), { depth: mm(L.y1 - L.y0), bevelEnabled: false }), mat);
          m.rotation.x = Math.PI / 2; m.position.y = mm(L.y1);                 // shape y -> world z, extruded toward -y
        } else if (L.ztop) {
          // top and bottom are flat between the tables' breaks, so the faces are cut at every break: a face spanning one
          // would tilt the whole top (its corners alone set its plane)
          const bx = [...new Set([...L.ztop, ...L.zbot].map(p => p[0]))].sort((u, v) => u - v);
          const ring = h => h.r ? [...Array(24).keys()].map(i => [h.c[0] + h.r * Math.cos(i * Math.PI / 12), h.c[1] + h.r * Math.sin(i * Math.PI / 12)]) : h;
          const rings = [L.pts, ...(L.holes || []).map(ring)], all = [].concat(...rings);
          const tris = T.ShapeUtils.triangulateShape(rings[0].map(p => new T.Vector2(p[0], p[1])), rings.slice(1).map(r => r.map(p => new T.Vector2(p[0], p[1]))));
          const zt = x => lerpX(L.ztop, mm(x)), zb = x => lerpX(L.zbot, mm(x)), pos = [];
          const clip = (poly, x0, keepAbove) => {                              // Sutherland-Hodgman on one vertical line
            const out = [];
            for (let i = 0; i < poly.length; i++) {
              const P = poly[i], Q = poly[(i + 1) % poly.length], pin = keepAbove ? P[0] >= x0 : P[0] <= x0, qin = keepAbove ? Q[0] >= x0 : Q[0] <= x0;
              if (pin) out.push(P);
              if (pin !== qin) { const t = (x0 - P[0]) / (Q[0] - P[0]); out.push([x0, P[1] + t * (Q[1] - P[1])]); }
            }
            return out;
          };
          const put = (p, z) => pos.push(mm(p[0]), mm(p[1]), z);
          for (const t of tris) {
            const tri = t.map(i => all[i]);
            for (let k = 0; k <= bx.length; k++) {
              let pc = tri;
              if (k > 0) pc = clip(pc, bx[k - 1], true);
              if (k < bx.length && pc.length) pc = clip(pc, bx[k], false);
              for (let j = 1; j + 1 < pc.length; j++) {
                put(pc[0], zt(pc[0][0])); put(pc[j], zt(pc[j][0])); put(pc[j + 1], zt(pc[j + 1][0]));
                put(pc[0], zb(pc[0][0])); put(pc[j + 1], zb(pc[j + 1][0])); put(pc[j], zb(pc[j][0]));
              }
            }
          }
          for (const r of rings) for (let i = 0; i < r.length; i++) {               // the walls, cut at the breaks too
            const P = r[i], Q = r[(i + 1) % r.length], cut = [0, 1, ...bx.map(x => (x - P[0]) / (Q[0] - P[0])).filter(t => t > 0 && t < 1)].sort((u, v) => u - v);
            for (let j = 0; j + 1 < cut.length; j++) {
              const A = [P[0] + cut[j] * (Q[0] - P[0]), P[1] + cut[j] * (Q[1] - P[1])], B = [P[0] + cut[j + 1] * (Q[0] - P[0]), P[1] + cut[j + 1] * (Q[1] - P[1])];
              put(A, zb(A[0])); put(B, zb(B[0])); put(B, zt(B[0])); put(A, zb(A[0])); put(B, zt(B[0])); put(A, zt(A[0]));
            }
          }
          const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
          geo.computeVertexNormals(); m = new T.Mesh(geo, mat);
        } else {
          const lz0 = mm(L.z0 !== undefined ? L.z0 : S.body.z0), lz1 = mm(L.z1 !== undefined ? L.z1 : S.body.z1), c = mm(L.chamfer || 0);
          m = new T.Mesh(new T.ExtrudeGeometry(shapeOf(L), c ? { depth: lz1 - lz0 - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: 1 }
            : { depth: lz1 - lz0, bevelEnabled: false }), mat);
          m.position.z = lz0 + c;
        }
        m.castShadow = true; g.add(m);
      }
      const dotM = new T.MeshBasicMaterial({ color: COL.point });
      if (ghost) for (const p of S.body.pts) for (const z of [z0, z1]) { const d = new T.Mesh(new T.SphereGeometry(0.0028, 8, 6), dotM); d.position.set(mm(p[0]), mm(p[1]), z); g.add(d); }
      const cx = S.body.pts.reduce((a, p) => a + p[0], 0) / S.body.pts.length, cy = S.body.pts.reduce((a, p) => a + p[1], 0) / S.body.pts.length;
      const arrowGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(mm(cx - 10), mm(cy), z1), new T.Vector3(mm(cx + 30), mm(cy), z1),
        new T.Vector3(mm(cx + 30), mm(cy), z1), new T.Vector3(mm(cx + 20), mm(cy + 8), z1), new T.Vector3(mm(cx + 30), mm(cy), z1), new T.Vector3(mm(cx + 20), mm(cy - 8), z1)]);
      if (ghost) g.add(new T.LineSegments(arrowGeo, new T.LineBasicMaterial({ color: COL.red })));
      // wheels (cylinder axis is y in three.js, as the axle)
      this.wheelMeshes = S.wheels.map(q => {
        const r = mm(q.d / 2), w = mm(q.w || 16), wg = new T.Group();
        const tire = new T.Mesh(new T.CylinderGeometry(r, r, w, 28), new T.MeshStandardMaterial({ color: S.wheel_color || (q.driven ? COL.wheel : 0x3a3f4a), roughness: 0.8, emissive: 0x000000 }));
        tire.castShadow = true; wg.add(tire);
        // a coloured hub (S.hub_color), its spoke drawn across the hub only; else a red spoke across the wheel
        if (S.hub_color) wg.add(new T.Mesh(new T.CylinderGeometry(r * 0.62, r * 0.62, w * 1.04, 20), new T.MeshStandardMaterial({ color: S.hub_color, roughness: 0.6 })));
        const spoke = new T.Mesh(new T.BoxGeometry(r * (S.hub_color ? 0.9 : 1.7), w * 1.06, r * 0.16), new T.MeshBasicMaterial({ color: S.hub_color ? 0xf4f4f4 : COL.red }));
        wg.add(spoke);
        wg.position.set(mm(q.x), mm(q.y), r); g.add(wg);
        wg.rotation.order = "ZYX"; wg.rotation.z = -(q.y < 0 ? -1 : 1) * (q.toe || 0) * Math.PI / 180;   // toe: front of the wheel in
        return { g: wg, tire, angle: 0 };
      });
      // skids
      for (const q of ghost ? S.skids || [] : []) {
        const m = new T.Mesh(new T.SphereGeometry(0.0045, 12, 8), new T.MeshStandardMaterial({ color: COL.skid, metalness: 0.8, roughness: 0.3 }));
        m.position.set(mm(q.x), mm(q.y), 0.0045 + mm(q.gap || 0)); g.add(m);
      }
      // weapon
      const W = S.weapon || {};
      this.weapon = null;
      if (W.type && W.type !== "none") {
        const wg = new T.Group(), spin = new T.Group(), r = mm(W.d / 2), t = mm(W.thick || 8);
        const metal = new T.MeshStandardMaterial({ color: COL.metal, metalness: 0.85, roughness: 0.28 }), metal0 = metal;
        const teethM = new T.MeshStandardMaterial({ color: COL.red, metalness: 0.4, roughness: 0.4 });
        let part;
        const n = W.teeth || 2;
        if (W.type === "horizontal") {
          if (W.shape === "bar") part = new T.Mesh(new T.BoxGeometry(2 * r, mm(W.blade_w || 30), t), metal);
          else if (W.shape === "ring" || W.shape === "tube") {
            part = new T.Mesh(new T.CylinderGeometry(r, r, t, 48, 1, true), new T.MeshStandardMaterial({ color: COL.metal, metalness: 0.85, roughness: 0.28, side: T.DoubleSide }));
            part.rotation.x = Math.PI / 2;
          } else { part = new T.Mesh(new T.CylinderGeometry(r, r, t, 48), metal); part.rotation.x = Math.PI / 2; }
          for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, tooth = new T.Mesh(new T.BoxGeometry(0.012, 0.012, t * 1.15), teethM); tooth.position.set(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97, 0); spin.add(tooth); }
        } else if (W.shape === "beater") {                                      // two bars across, two side bars
          const b = Math.min(0.012, r * 0.25), metal = W.color ? new T.MeshStandardMaterial({ color: W.color, metalness: 0.45, roughness: 0.4 }) : metal0;
          part = new T.Group();
          for (const s of [-1, 1]) {
            const bar = new T.Mesh(new T.BoxGeometry(b, t, b), metal); bar.position.set(0, 0, s * (r - b / 2)); part.add(bar);
            const side = new T.Mesh(new T.BoxGeometry(b, b, 2 * r), metal); side.position.set(0, s * (t / 2 - b / 2), 0); part.add(side);
          }
          part.add(new T.Mesh(new T.CylinderGeometry(0.004, 0.004, t * 1.3, 12), metal));     // the axle
        } else if (W.profile) {                                              // its real outline (mm, [x, z] about the axle), from CAD
          part = new T.Mesh(new T.ExtrudeGeometry(shapeOf(W.profile), { depth: t, bevelEnabled: false }),
            new T.MeshStandardMaterial({ color: W.color || COL.metal, metalness: 0.8, roughness: 0.35, side: T.DoubleSide }));
          part.rotation.x = Math.PI / 2; part.position.y = t / 2;              // shape y -> world z, extruded toward -y
          const axle = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, mm(W.axle_len || 40), 12), metal); wg.add(axle);
        } else if (W.shape === "ring" || W.shape === "tube") {               // a hoop on a cross axle: band, hub, spokes
          const band = new T.MeshStandardMaterial({ color: W.color || COL.metal, metalness: 0.8, roughness: 0.35, side: T.DoubleSide });
          part = new T.Group();
          const hoop = new T.Mesh(new T.TorusGeometry(r - mm(4), mm(4), 10, 56), band); hoop.scale.z = t / mm(8); hoop.rotation.x = Math.PI / 2; part.add(hoop);
          part.add(new T.Mesh(new T.CylinderGeometry(r * 0.2, r * 0.2, t * 1.3, 20), metal));
          for (let i = 0; i < 2; i++) { const a = Math.PI * i, sp = new T.Mesh(new T.BoxGeometry(r * 0.85, t * 0.5, 0.005), band); sp.position.set(Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5); sp.rotation.y = -a; part.add(sp); }
          for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n + Math.PI / 2, tooth = new T.Mesh(new T.BoxGeometry(0.008, t * 1.05, 0.008), band); tooth.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); spin.add(tooth); }
          const axle = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, mm(W.axle_len || 40), 12), metal); wg.add(axle);
        } else {
          part = new T.Mesh(new T.CylinderGeometry(r, r, t, 48), W.color ? new T.MeshStandardMaterial({ color: W.color, metalness: 0.35, roughness: 0.35 }) : metal);       // axis y: across the robot
          for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, tooth = new T.Mesh(new T.BoxGeometry(0.014, t * 1.1, 0.014), teethM); tooth.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); spin.add(tooth); }
          if (W.hub_color) spin.add(new T.Mesh(new T.CylinderGeometry(r * 0.36, r * 0.36, t * 2.2, 24), new T.MeshStandardMaterial({ color: W.hub_color, metalness: 0.5, roughness: 0.4 })));
        }
        part.castShadow = true; spin.add(part);
        // a blur disc when it is fast
        const blur = new T.Mesh(new T.CylinderGeometry(r * 1.02, r * 1.02, Math.max(t * 0.6, 0.002), 48), new T.MeshBasicMaterial({ color: 0xffb0a0, transparent: true, opacity: 0, depthWrite: false }));
        if (W.type === "horizontal") blur.rotation.x = Math.PI / 2;
        wg.add(spin); wg.add(blur);
        let armG = null;
        if (W.arm) {                                                          // a hammer saw: the saw at the end of its arm
          const A = W.arm, aw = mm(A.w || 10), am = new T.MeshStandardMaterial({ color: A.color || 0xe8e8e8, metalness: 0.1, roughness: 0.6 });
          armG = new T.Group(); armG.position.set(mm(A.px), mm(W.y), mm(A.pz)); g.add(armG);
          // two plates either side of the saw; or, with side (+1 / -1), one plate on that side of it
          const pt = mm(A.plate || 6), py = t / 2 + pt / 2 + 0.001;
          for (const s of A.side ? [A.side] : [-1, 1]) {
            const bar = new T.Mesh(new T.BoxGeometry(mm(A.len) + aw, pt, aw), am);
            bar.position.set(mm(A.len) / 2, s * py, 0); bar.castShadow = true; armG.add(bar);
          }
          // the pivot's hub (on the plate's line for a one-plate arm), and the saw's hub through the plates
          const hm = A.hub_color ? new T.MeshStandardMaterial({ color: A.hub_color, roughness: 0.6 }) : am;
          const hub = new T.Mesh(new T.CylinderGeometry(mm(A.hub_d || 14) / 2, mm(A.hub_d || 14) / 2, mm(A.hub_w || 30), 20), hm);
          if (A.side) hub.position.y = A.side * py;
          armG.add(hub);
          const shm = A.saw_hub_color ? new T.MeshStandardMaterial({ color: A.saw_hub_color, metalness: 0.4, roughness: 0.4 }) : hm;
          const shr = A.saw_hub_d ? mm(A.saw_hub_d) / 2 : aw * 0.55, shw = A.side ? t + pt + 0.008 : t + 2 * pt + 0.006;
          const sh = new T.Mesh(new T.CylinderGeometry(shr, shr, shw, 20), shm); sh.position.x = mm(A.len);
          if (A.side) sh.position.y = -A.side * (shw / 2 - t / 2 - pt - 0.001);
          armG.add(sh);
          if (A.ears) for (const s of [-1, 1]) {                             // Usagi's two loop "ears" on the arm's back
            const ear = new T.Mesh(new T.TorusGeometry(mm(17), mm(3.5), 8, 20, Math.PI), am);
            ear.rotation.x = Math.PI / 2; ear.rotation.y = -0.35;
            ear.position.set(mm(A.len) * 0.72, s * mm(7), aw / 2 - mm(2)); ear.castShadow = true; armG.add(ear);
          }
          wg.position.set(mm(A.len), 0, 0); armG.add(wg);
        } else { wg.position.set(mm(W.x), mm(W.y), mm(W.z !== undefined ? W.z : 15)); g.add(wg); }
        this.weapon = { g: wg, spin, blur, type: W.type, dir: W.dir || 1, angle: 0, armG };
      }
      // COG marker
      const cog = new T.Mesh(new T.SphereGeometry(0.004, 12, 8), new T.MeshBasicMaterial({ color: COL.cog, depthTest: false }));
      cog.position.set(mm(S.cog.x), mm(S.cog.y), mm(S.cog.h)); cog.renderOrder = 5; g.add(cog); this.cogM = cog;
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      this.scene.add(g);
    }
    _treadTex() {
      const c = document.createElement("canvas"); c.width = 128; c.height = 16; const x = c.getContext("2d");
      x.fillStyle = "#1d2026"; x.fillRect(0, 0, 128, 16); x.fillStyle = "#3b404b"; for (let i = 0; i < 16; i++) x.fillRect(i * 8, 0, 3, 16);
      const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; return t;
    }

    // ---------------------------------------------------------------- target, path, hits
    target(tg) {
      if (!tg) { if (this.targetM) { this.scene.remove(this.targetM); this.targetM = null; } return; }
      if (!this.targetM || this.targetM.userData.key !== [tg.a, tg.b, tg.c].join()) {
        if (this.targetM) this.scene.remove(this.targetM);
        const m = new T.Mesh(new T.BoxGeometry(tg.a, tg.b, tg.c), new T.MeshStandardMaterial({ color: COL.target, roughness: 0.7, metalness: 0.2 }));
        const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(tg.a, tg.b, tg.c)), new T.LineBasicMaterial({ color: 0x9aa3b3 }));
        m.add(e); m.castShadow = true; m.receiveShadow = true; m.userData.key = [tg.a, tg.b, tg.c].join();
        this.targetM = m; this.scene.add(m);
      }
      this.targetM.position.set(...tg.p); this.targetM.quaternion.set(tg.q[1], tg.q[2], tg.q[3], tg.q[0]);
    }
    path(trail, vmax) {
      if (!this.pathL) {
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.BufferAttribute(new Float32Array(this.trailMax * 3), 3));
        geo.setAttribute("color", new T.BufferAttribute(new Float32Array(this.trailMax * 3), 3));
        this.pathL = new T.Line(geo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
        this.pathL.frustumCulled = false; this.scene.add(this.pathL);
      }
      const P = this.pathL.geometry.attributes.position.array, C = this.pathL.geometry.attributes.color.array;
      const n = Math.min(trail.length, this.trailMax);
      for (let i = 0; i < n; i++) {
        const t = trail[trail.length - n + i], f = Math.min(1, t[2] / Math.max(vmax, 0.1));
        P[3 * i] = t[0]; P[3 * i + 1] = t[1]; P[3 * i + 2] = 0.002;
        C[3 * i] = 0.3 + 0.6 * f; C[3 * i + 1] = 0.66 - 0.4 * f; C[3 * i + 2] = 0.87 - 0.6 * f;
      }
      this.pathL.geometry.setDrawRange(0, n);
      this.pathL.geometry.attributes.position.needsUpdate = true; this.pathL.geometry.attributes.color.needsUpdate = true;
    }
    spark(x, y, z) {
      const geo = new T.BufferGeometry(), N = 40, pos = new Float32Array(N * 3), vel = [];
      for (let i = 0; i < N; i++) { pos[3 * i] = x; pos[3 * i + 1] = y; pos[3 * i + 2] = z; vel.push([(Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, Math.random() * 2.5]); }
      geo.setAttribute("position", new T.BufferAttribute(pos, 3));
      const pts = new T.Points(geo, new T.PointsMaterial({ color: 0xffc46a, size: 0.012, transparent: true, opacity: 1 }));
      this.scene.add(pts); this.sparks.push({ pts, vel, age: 0 });
    }

    // ---------------------------------------------------------------- ghosts (real fights replayed): see-through
    // boxes the size of the weight class, an arrow for the front, faded where the tracker lost the robot
    ghosts(names, weight) {
      (this.ghostG || []).forEach(g => this.scene.remove(g)); this.ghostG = [];
      const L = weight >= 30 ? 0.45 : (weight >= 12 ? 0.33 : 0.2), H = weight >= 12 ? 0.09 : 0.055, cols = [0x4cc9f0, 0xf72585];
      names.forEach((nm, i) => {
        if (nm === null) { this.ghostG.push(null); return; }
        const g = new T.Group(), m = new T.MeshStandardMaterial({ color: cols[i % 2], transparent: true, opacity: 0.35, depthWrite: false });
        const box = new T.Mesh(new T.BoxGeometry(L, 0.85 * L, H), m); box.position.z = H / 2; g.add(box);
        g.add(Object.assign(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(L, 0.85 * L, H)), new T.LineBasicMaterial({ color: cols[i % 2] })), { position: new T.Vector3(0, 0, H / 2) }));
        const arrow = new T.Mesh(new T.ConeGeometry(0.06 * L / 0.2, 0.1 * L / 0.2, 3), new T.MeshBasicMaterial({ color: cols[i % 2] }));
        arrow.rotation.z = -Math.PI / 2; arrow.position.set(0.55 * L, 0, H + 0.01); g.add(arrow);
        g.userData = { mats: [m], name: nm };
        this.scene.add(g); this.ghostG.push(g);
      });
    }
    ghostPoses(poses) {
      (this.ghostG || []).forEach((g, i) => {
        if (!g) return; const p = poses && poses[i];
        g.visible = !!p; if (!p) return;
        g.position.set(p.x, p.y, 0); g.rotation.z = p.h;
        g.userData.mats[0].opacity = p.known ? 0.35 : 0.12;
      });
    }

    // ---------------------------------------------------------------- each frame
    update(st, R, dtSim, dtReal) {
      if (!this.robotG) return;
      this._pose(this, st, R, dtSim, dtReal);
      for (const s of this.sparks) {
        s.age += dtReal; const a = s.pts.geometry.attributes.position.array;
        for (let i = 0; i < s.vel.length; i++) { s.vel[i][2] -= 9.8 * dtReal * 0.3; a[3 * i] += s.vel[i][0] * dtReal * 0.3; a[3 * i + 1] += s.vel[i][1] * dtReal * 0.3; a[3 * i + 2] = Math.max(0.001, a[3 * i + 2] + s.vel[i][2] * dtReal * 0.3); }
        s.pts.geometry.attributes.position.needsUpdate = true; s.pts.material.opacity = Math.max(0, 1 - s.age / 0.9);
      }
      this.sparks = this.sparks.filter(s => { if (s.age > 0.9) { this.scene.remove(s.pts); return false; } return true; });
      this.camera(st, dtReal);
      this.sun.position.set(st.xcog - 1.5, st.ycog - 2.2, 4); this.sun.target.position.set(st.xcog, st.ycog, 0);
    }
    // the other robot in a match (src/match.js): built as yours is, its outline drawn pink. S null takes it away.
    opponent(S, R) {
      if (this.opp) { this.scene.remove(this.opp.robotG); this.opp = null; }
      if (!S) return;
      const mine = { robotG: this.robotG, wheelMeshes: this.wheelMeshes, weapon: this.weapon, cogM: this.cogM };
      this.robotG = null; this.robot(S, R);
      this.opp = { robotG: this.robotG, wheelMeshes: this.wheelMeshes, weapon: this.weapon };
      this.opp.robotG.traverse(o => { if (o.material && o.material.transparent && o.material.opacity < 0.8 && o.material.color) o.material.color.setHex(0xf72585); });
      Object.assign(this, mine);
    }
    updateOpponent(st, R, dtSim, dtReal) { if (this.opp) this._pose(this.opp, st, R, dtSim, dtReal); }
    // a robot's pose, wheels and weapon (V: this view for yours, this.opp for the other)
    _pose(V, st, R, dtSim, dtReal) {
      const g = V.robotG;
      g.position.set(st.x, st.y, st.z); g.quaternion.set(st.q[1], st.q[2], st.q[3], st.q[0]);
      // wheels: their own spin plus the chassis (drawn at the true rate up to what a screen can show)
      (V.wheelMeshes || []).forEach((w, i) => {
        const k = R._wg ? R._wg[i] : i, om = st.groups[k] || 0;
        w.angle += om * dtSim;
        w.g.rotation.y = w.angle;
        const ld = st.wheels[i]; w.tire.material.emissive.setHex(ld && ld.slip > 0.3 ? 0x5a1010 : 0x000000);
      });
      if (V.weapon) {
        const W = V.weapon, rps = st.ww / (2 * Math.PI);
        // a screen shows about 8 turns a second: faster than that it is drawn turning slower, with a blur disc
        const shown = Math.min(rps, 8) * 2 * Math.PI;
        W.angle += shown * dtReal * W.dir;
        if (W.type === "horizontal") W.spin.rotation.z = W.angle; else W.spin.rotation.y = -W.angle;
        if (W.armG && st.arm !== null && st.arm !== undefined) W.armG.rotation.y = -st.arm;
        const f = Math.min(1, Math.max(0, (rps - 8) / 120));
        W.blur.material.opacity = 0.32 * f; W.spin.traverse(c => { if (c.material) { c.material.transparent = true; c.material.opacity = 1 - 0.55 * f; } });
      }
    }
    camera(st, dt) {
      const c = this.cam, tgt = new T.Vector3(st.xcog, st.ycog, Math.max(st.zcog, 0.02));
      if (this.mode === "arena") {
        // a spectator's view: standing just outside the front wall, eyes about 3.5 ft (1.07 m) above the cage floor,
        // as close as the whole floor allows: the four floor corners are fitted to the frame (owner, 2026-12-08)
        const S = this.size > 0 ? this.size : 3, h = 1.07, key = S + "|" + c.aspect.toFixed(3) + "|" + c.fov;
        if (this.arenaKey !== key) {
          const P = new T.Vector3(), pose = d => {
            const y0 = -S / 2 - d, aN = Math.atan2(h, d), aF = Math.atan2(h, d + S), a = 0.5 * (aN + aF);
            c.position.set(0, y0, h); c.lookAt(0, y0 + Math.cos(a), h - Math.sin(a)); c.updateMatrixWorld(); return [y0, a];
          };
          const fits = d => { pose(d); return [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([i, j]) => { P.set(i * S / 2, j * S / 2, 0).project(c); return Math.abs(P.x) < 0.97 && Math.abs(P.y) < 0.97 && P.z < 1; }); };
          let d = 0.05; for (let i = 0; i < 80 && !fits(d); i++) d *= 1.08;
          this.arenaKey = key; this.arenaPose = pose(d);
        }
        const [y0, a] = this.arenaPose;
        c.position.set(0, y0, h); c.lookAt(0, y0 + Math.cos(a), h - Math.sin(a)); return;
      }
      if (this.mode === "top") { c.position.set(tgt.x, tgt.y - 0.001, tgt.z + this.dist * 1.6); c.lookAt(tgt); return; }
      if (this.mode === "orbit") {
        const o = this.orbit, d = this.dist;
        c.position.set(tgt.x + d * Math.cos(o.el) * Math.cos(o.az), tgt.y + d * Math.cos(o.el) * Math.sin(o.az), tgt.z + d * Math.sin(o.el)); c.lookAt(tgt); return;
      }
      // chase: behind the heading, easing round (so a spin does not whip the view)
      const want = st.psi;
      if (this.camYaw === null) this.camYaw = want;
      let d = want - this.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.camYaw += d * Math.min(1, dt * 3.5);
      const D = this.dist, back = D * 0.92, up = D * 0.42;
      let px = tgt.x - back * Math.cos(this.camYaw), py = tgt.y - back * Math.sin(this.camYaw);
      // stay inside the cage so the walls do not block the view
      if (this.size > 0) { const H = this.size / 2 - 0.05; px = Math.max(-H, Math.min(H, px)); py = Math.max(-H, Math.min(H, py)); }
      c.position.set(px, py, tgt.z + up); c.lookAt(tgt.x, tgt.y, tgt.z + 0.02);
    }
    render() { this.r.render(this.scene, this.cam); }
    project(x, y, z, w, h) { const v = new T.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z < 1]; }
  }
  root.RDS = root.RDS || {}; root.RDS.View = View;
})(typeof window !== "undefined" ? window : globalThis);
