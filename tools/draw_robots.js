/* node tools/draw_robots.js : top views of the real NHRL robots (src/nhrl_robots.js) at one scale, to check their
 * layouts by eye. Forward is up, left is left. Writes docs/real_robots.svg. */
"use strict";
const fs = require("fs"), path = require("path");
const RB = require("../src/nhrl_robots.js");
const PANEL = 520, S = 1.25;                              // px per mm
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

function view(P, ox) {
  const X = (x, y) => [ox + PANEL / 2 - y * S, 330 - x * S];   // forward up
  const pt = (x, y) => X(x, y).map(v => v.toFixed(1)).join(",");
  let g = "";
  const W = P.weapon || {};
  if (W.type === "horizontal") { const [cx, cy] = X(W.x, W.y); g += `<circle cx="${cx}" cy="${cy}" r="${W.d / 2 * S}" fill="#e5383b18" stroke="#e5383b" stroke-width="2"/>`; }
  g += `<polygon points="${P.body.pts.map(p => pt(p[0], p[1])).join(" ")}" fill="#273041" stroke="#8a94a6" stroke-width="2"/>`;
  for (const q of P.wheels) { const [x, y] = X(q.x + q.d / 2, q.y + (q.w || 16) / 2); g += `<rect x="${x}" y="${y}" width="${(q.w || 16) * S}" height="${q.d * S}" rx="4" fill="#11151c" stroke="#5d6878" stroke-width="2"/>`; }
  for (const q of P.skids || []) { const [x, y] = X(q.x, q.y); g += `<circle cx="${x}" cy="${y}" r="4" fill="#c9d1dc"/>`; }
  if (W.type && W.type !== "horizontal" && W.type !== "none") { const t = Math.max(W.thick || 10, 8), [x, y] = X(W.x + W.d / 2, W.y + t / 2); g += `<rect x="${x}" y="${y}" width="${t * S}" height="${W.d * S}" rx="3" fill="#e5383b"/>`; }
  const [ax0, ay] = X(0, 200), [ax1] = X(0, -200);
  g += `<line x1="${ax0}" y1="${ay}" x2="${ax1}" y2="${ay}" stroke="#4cc9f0" stroke-dasharray="4 4" stroke-width="1"/>`;
  const [cx, cy] = X(P.cog.x, P.cog.y);                 // COG: the black-and-white CAD marker
  g += `<circle cx="${cx}" cy="${cy}" r="7" fill="#fff" stroke="#000"/><path d="M${cx},${cy - 7} A7,7 0 0,1 ${cx + 7},${cy} L${cx},${cy} Z M${cx},${cy + 7} A7,7 0 0,1 ${cx - 7},${cy} L${cx},${cy} Z" fill="#000"/>`;
  const lines = [
    `${P.name}`,
    `${(P.mass_g / 1000).toFixed(2)} kg · wheels ${P.wheels.length} × ${P.wheels[0].d} mm · track ${Math.abs(P.wheels[0].y * 2)} mm`,
    W.type && W.type !== "none" ? `${W.type} weapon ${W.d} mm, ${W.mass_g} g${P.sources && /^fitted/.test(P.sources.blade_mass || "") ? " blade (fitted)" : ""}, ${W.rpm_cap} rpm limit` : "no weapon",
    `COG ${P.cog.x} mm ahead of the axle, ${P.cog.h} mm up`,
    `layout: ${(P.sources && P.sources.layout) || ""}`,
  ];
  let ty = 460;
  for (const [i, l] of lines.entries()) {
    const words = esc(l).split(" "); let row = "";
    for (const wd of words) { if ((row + " " + wd).length > 62) { g += `<text x="${ox + 16}" y="${ty}" font-size="${i ? 13 : 18}" fill="${i ? "#c9d1dc" : "#fff"}">${row}</text>`; ty += 17; row = wd; } else row = row ? row + " " + wd : wd; }
    g += `<text x="${ox + 16}" y="${ty}" font-size="${i ? 13 : 18}" font-weight="${i ? 400 : 700}" fill="${i ? "#c9d1dc" : "#fff"}">${row}</text>`; ty += i ? 17 : 24;
  }
  return g;
}
const keys = Object.keys(RB), Wd = PANEL * keys.length, H = 600;
let body = `<rect width="${Wd}" height="${H}" fill="#0d1117"/>`;
keys.forEach((k, i) => { body += view(RB[k], i * PANEL); if (i) body += `<line x1="${i * PANEL}" y1="0" x2="${i * PANEL}" y2="${H}" stroke="#30363d"/>`; });
body += `<line x1="20" y1="${H - 20}" x2="${20 + 100 * S}" y2="${H - 20}" stroke="#fff" stroke-width="3"/><text x="${30 + 100 * S}" y="${H - 15}" font-size="13" fill="#fff">100 mm (all panels one scale) · forward is up · dashed line: drive axle · black-and-white disc: COG · red: weapon sweep</text>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${H}" viewBox="0 0 ${Wd} ${H}" font-family="Segoe UI, Arial, sans-serif">${body}</svg>`;
fs.writeFileSync(path.join(__dirname, "..", "docs", "real_robots.svg"), svg);
console.log("wrote docs/real_robots.svg");
