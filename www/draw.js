// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck: the pictures, drawn with a small "pen" that the Linux app (Cairo) and the web app
// (canvas) both provide: rect, circle, ring, line, poly, text.
// Pictures are only for sighted players: everything in them is also spoken.
// Copyright (C) 2026 Carol and Josh (jhdrummer3). All drawings are original.
"use strict";
var NODR = (function () {
var WHITE = [1, 1, 1], INK = [0.1, 0.1, 0.16], GOLD = [1, 0.82, 0.3], RED = [0.85, 0.2, 0.2], GREEN = [0.25, 0.75, 0.4], WOOD = [0.55, 0.36, 0.22], GRAY = [0.45, 0.47, 0.52], PLUM = [0.4, 0.22, 0.5], CREAM = [0.97, 0.93, 0.82];
var SKIN = [[0.93, 0.76, 0.6], [0.55, 0.37, 0.25], [0.78, 0.58, 0.42]], STAGE = { cook: [0.95, 0.85, 0.5], ready: [1, 0.7, 0.15], burn: [0.35, 0.15, 0.08] };
var LOOK = { mabel: [1, "bun", [0.6, 0.2, 0.35], true], otis: [1, "short", [0.75, 0.5, 0.2]], rosa: [2, "long", [0.3, 0.6, 0.75]], walt: [0, "short", [0.3, 0.4, 0.55], true], june: [2, "bun", [0.25, 0.25, 0.5]], pip: [0, "long", [0.9, 0.55, 0.2]], man: [2, "short", [0.25, 0.45, 0.35]], woman: [0, "long", [0.65, 0.3, 0.3]] };
function face(p, x, y, r, who) {
  var l = LOOK[who] || LOOK.man, skin = SKIN[l[0]], hair = l[3] ? [0.85, 0.85, 0.88] : who === "pip" ? [0.75, 0.35, 0.15] : [0.24, 0.15, 0.1];
  if (l[1] === "long") p.rect(x - r * 1.1, y - r * 0.4, r * 2.2, r * 1.9, hair); if (l[1] === "bun") p.circle(x, y - r * 1.25, r * 0.42, hair);
  p.poly([[x - r * 1.5, y + r * 3], [x - r * 1.1, y + r * 1.25], [x + r * 1.1, y + r * 1.25], [x + r * 1.5, y + r * 3]], l[2]); p.rect(x - r * 0.3, y + r * 0.7, r * 0.6, r * 0.7, skin);
  p.circle(x, y - r * 0.2, r * 1.08, hair); p.circle(x, y, r, skin); p.circle(x - r * 0.35, y - r * 0.1, r * 0.1, INK); p.circle(x + r * 0.35, y - r * 0.1, r * 0.1, INK); p.line(x - r * 0.3, y + r * 0.4, x, y + r * 0.52, [0.6, 0.2, 0.2], r * 0.09); p.line(x, y + r * 0.52, x + r * 0.3, y + r * 0.4, [0.6, 0.2, 0.2], r * 0.09);
}
function owl(p, x, y, r) {
  p.poly([[x - r * 0.8, y - r * 0.5], [x - r * 0.75, y - r * 1.35], [x - r * 0.2, y - r * 0.9]], WOOD); p.poly([[x + r * 0.8, y - r * 0.5], [x + r * 0.75, y - r * 1.35], [x + r * 0.2, y - r * 0.9]], WOOD); p.circle(x, y, r, WOOD); p.circle(x, y + r * 0.35, r * 0.62, CREAM);
  [-1, 1].forEach(function (s) { p.circle(x + s * r * 0.38, y - r * 0.3, r * 0.36, WHITE); p.circle(x + s * r * 0.36, y - r * 0.28, r * 0.17, INK); }); p.poly([[x - r * 0.13, y - r * 0.08], [x + r * 0.13, y - r * 0.08], [x, y + r * 0.22]], GOLD);
}
function backdrop(p, sc, w, h, c) {
  var g = h * 0.74, i; if (c) { p.rect(0, 0, w, h, [0, 0, 0]); p.rect(0, g, w, 3, WHITE); return g; }
  p.rect(0, 0, w, h, [0.07, 0.07, 0.19]); for (i = 0; i < 45; i++) p.circle((i * 97 % 100) / 100 * w, (i * 53 % 50) / 100 * h, 1.4, WHITE); p.circle(w * 0.9, h * 0.15, h * 0.07, [0.97, 0.95, 0.82]);
  if (sc.place === "harbor") { p.rect(0, g - h * 0.12, w, h * 0.12, [0.1, 0.2, 0.36]); for (i = 0; i < 4; i++) { p.poly([[w * (0.03 + i * 0.27), g - h * 0.12], [w * (0.15 + i * 0.27), g - h * 0.12], [w * (0.13 + i * 0.27), g - h * 0.05], [w * (0.05 + i * 0.27), g - h * 0.05]], [0.5, 0.25, 0.2]); p.line(w * (0.09 + i * 0.27), g - h * 0.12, w * (0.09 + i * 0.27), g - h * 0.36, GRAY, 3); } }
  else if (sc.place === "campus") for (i = 0; i < 6; i++) { p.rect(w * (0.08 + i * 0.17), g - h * 0.14, w * 0.012, h * 0.14, WOOD); p.circle(w * (0.086 + i * 0.17), g - h * 0.2, h * 0.09, [0.12, 0.3, 0.2]); }
  else if (sc.place === "ballpark") { for (i = 0; i < 4; i++) { p.rect(w * (0.1 + i * 0.26), h * 0.18, w * 0.008, g - h * 0.18, GRAY); p.rect(w * (0.07 + i * 0.26), h * 0.12, w * 0.07, h * 0.07, [1, 1, 0.8]); } p.rect(0, g - h * 0.13, w, h * 0.13, [0.14, 0.34, 0.2]); }
  else for (i = 0; i < 11; i++) { var bh = h * (0.2 + (i * 37 % 23) / 100); p.rect(w * i / 11, g - bh, w / 11 - 4, bh, [0.12, 0.13, 0.27]); for (var j = 0; j < 4; j++) if ((i * 7 + j * 5) % 3) p.rect(w * i / 11 + w * 0.015 + (j % 2) * w * 0.035, g - bh + h * 0.03 + Math.floor(j / 2) * h * 0.07, w * 0.015, h * 0.03, GOLD); }
  p.rect(0, g, w, h - g, [0.17, 0.17, 0.22]); return g;
}
function weather(p, sc, w, h) { var i; if (sc.weather === "rain") for (i = 0; i < 60; i++) p.line((i * 83 % 100) / 100 * w, (i * 47 % 95) / 100 * h, (i * 83 % 100) / 100 * w - 6, (i * 47 % 95) / 100 * h + 18, [0.7, 0.8, 0.95], 2); if (sc.weather === "fog") for (i = 0; i < 5; i++) p.rect(0, h * (0.1 + i * 0.13), w, h * 0.03, [0.4, 0.42, 0.52]); }
function truck(p, sc, w, h) {
  var s = h * 0.62, x = w * 0.5 - s * 0.85, y = h * 0.93;
  p.rect(x, y - s * 0.95, s * 1.35, s * 0.85, PLUM); p.rect(x, y - s * 0.32, s * 1.35, s * 0.05, GOLD); p.poly([[x + s * 1.35, y - s * 0.75], [x + s * 1.6, y - s * 0.72], [x + s * 1.74, y - s * 0.4], [x + s * 1.74, y - s * 0.1], [x + s * 1.35, y - s * 0.1]], [0.3, 0.16, 0.4]); p.poly([[x + s * 1.4, y - s * 0.68], [x + s * 1.57, y - s * 0.66], [x + s * 1.66, y - s * 0.42], [x + s * 1.4, y - s * 0.42]], [0.7, 0.85, 0.95]);
  p.rect(x + s * 0.45, y - s * 0.76, s * 0.72, s * 0.34, [1, 0.88, 0.55]); face(p, x + s * 0.66, y - s * 0.6, s * 0.07, "pip"); p.rect(x + s * 0.42, y - s * 0.42, s * 0.78, s * 0.04, CREAM); for (var i = 0; i < 6; i++) p.poly([[x + s * (0.42 + i * 0.13), y - s * 0.86], [x + s * (0.55 + i * 0.13), y - s * 0.86], [x + s * (0.57 + i * 0.13), y - s * 0.74], [x + s * (0.4 + i * 0.13), y - s * 0.74]], i % 2 ? WHITE : RED);
  owl(p, x + s * 0.22, y - s * 0.6, s * 0.14); [0.28, 1.45].forEach(function (k) { p.circle(x + s * k, y - s * 0.08, s * 0.13, INK); p.circle(x + s * k, y - s * 0.08, s * 0.06, GRAY); });
  if (sc.sign) { p.rect(x + s * 0.2, y - s * 1.18, s * 0.95, s * 0.2, INK); p.text("NIGHT OWL", x + s * 0.675, y - s * 1.03, s * 0.13, GOLD, "center"); }
  if (sc.lights) for (i = 0; i < 16; i++) p.circle(w * (i + 0.5) / 16, h * (0.08 + 0.05 * Math.abs(Math.sin(i * 0.8))), h * 0.014, [GOLD, RED, GREEN][i % 3]);
}
function banner(p, t, w, h) { if (!t) return; var lines = [""], max = Math.max(30, w * 0.075); String(t).split(" ").forEach(function (x) { if ((lines[lines.length - 1] + x).length > max && lines.length < 2) lines.push(""); lines[lines.length - 1] += (lines[lines.length - 1] ? " " : "") + x; }); p.rect(w * 0.01, h * 0.84, w * 0.98, h * 0.15, INK); lines.forEach(function (l, i) { p.text(l, w * 0.5, h * (lines.length > 1 ? 0.9 + i * 0.065 : 0.935), Math.min(h * 0.048, w * 1.65 / Math.max(20, l.length)), GOLD, "center"); }); }
function fryer(p, x, y, r, b, c) {
  p.rect(x - r, y - r * 0.5, r * 2, r * 1.3, c ? [0.15, 0.15, 0.15] : [0.62, 0.64, 0.7]); p.rect(x - r * 0.85, y - r * 0.38, r * 1.7, r * 0.75, b ? (c && b.stage === "burn" ? RED : STAGE[b.stage]) : [0.8, 0.72, 0.4]); p.line(x, y - r * 0.4, x, y - r * 1.05, INK, 8);
  if (!b) { p.text("empty", x, y + r * 0.1, r * 0.26, INK, "center"); return; }
  for (var i = 0; i < 7; i++) p.circle(x + r * (-0.7 + i * 0.23), y + r * (i % 2 ? 0.2 : -0.18), r * 0.06, WHITE);
  p.text(b.name, x, y + r * 0.66, r * 0.27, INK, "center"); p.rect(x - r, y + r * 0.88, r * 2, r * 0.14, INK); p.rect(x - r, y + r * 0.88, r * 2 * b.k, r * 0.14, b.stage === "cook" ? GOLD : b.stage === "ready" ? GREEN : RED); p.text({ cook: "cooking", ready: "GOLDEN", burn: "BURNING" }[b.stage], x, y - r * 0.62, r * 0.27, WHITE, "center");
}
function kitchen(p, sc, w, h, c) {
  p.rect(0, 0, w, h, c ? [0, 0, 0] : [0.28, 0.2, 0.34]); var i;
  p.rect(w * 0.3, h * 0.05, w * 0.4, h * 0.42, c ? [0.05, 0.05, 0.05] : [0.08, 0.08, 0.2]); if (!c) for (i = 0; i < 12; i++) p.circle(w * (0.31 + (i * 37 % 38) / 100), h * (0.08 + (i * 23 % 25) / 100), 1.4, WHITE);
  if (sc.cur) { face(p, w * 0.5, h * 0.2, h * 0.08, sc.cur.who); p.rect(w * 0.3, h * 0.02, w * 0.4 * sc.cur.part, h * 0.022, sc.cur.part > 0.5 ? GREEN : sc.cur.part > 0.2 ? GOLD : RED); }
  p.rect(w * 0.27, h * 0.45, w * 0.46, h * 0.045, CREAM); for (i = 0; i < Math.min(5, sc.line); i++) face(p, w * (0.35 + i * 0.075), h * 0.38, h * 0.025, i % 2 ? "man" : "woman");
  if (sc.plant) { p.rect(w * 0.665, h * 0.39, w * 0.035, h * 0.06, RED); [-1, 0, 1].forEach(function (k) { p.circle(w * 0.683 + k * h * 0.025, h * 0.36 - (k ? 0 : h * 0.03), h * 0.028, GREEN); }); }
  fryer(p, w * 0.14, h * 0.42, h * 0.2, sc.left, c); fryer(p, w * 0.86, h * 0.42, h * 0.2, sc.right, c);
  p.rect(w * 0.27, h * 0.53, w * 0.46, h * 0.09, PLUM); p.text("Chosen: " + sc.food, w * 0.5, h * 0.595, h * 0.055, WHITE, "center"); p.text("Counter: " + (sc.tray || "nothing"), w * 0.5, h * 0.7, Math.min(h * 0.042, w * 0.9 / Math.max(18, sc.tray.length + 9)), WHITE, "center"); p.text("Bag: " + sc.bag, w * 0.5, h * 0.78, Math.min(h * 0.042, w * 0.9 / Math.max(18, sc.bag.length + 5)), GOLD, "center");
  if (sc.coon) { p.circle(w * 0.3, h * 0.4, h * 0.06, GRAY); p.rect(w * 0.3 - h * 0.05, h * 0.375, h * 0.1, h * 0.03, INK); p.circle(w * 0.3 - h * 0.022, h * 0.39, h * 0.01, WHITE); p.circle(w * 0.3 + h * 0.022, h * 0.39, h * 0.01, WHITE); }
  if (sc.paused) p.text("PAUSED", w * 0.5, h * 0.3, h * 0.13, GOLD, "center"); banner(p, sc.last, w, h);
}
function scene(p, sc, w, h, c) {
  if (sc.kind === "kitchen") return kitchen(p, sc, w, h, c);
  backdrop(p, sc, w, h, c);
  if (sc.kind === "talk") { p.circle(w * 0.5, h * 0.5, h * 0.45, c ? [0.1, 0.1, 0.1] : [0.3, 0.24, 0.42]); face(p, w * 0.5, h * 0.4, h * 0.17, sc.who); return; }
  truck(p, sc.kind === "party" ? { sign: 1, lights: 1 } : sc, w, h); weather(p, sc, w, h);
  if (sc.kind === "party") ["mabel", "otis", "rosa", "walt", "june"].forEach(function (x, i) { face(p, w * [0.06, 0.15, 0.24, 0.8, 0.92][i], h * 0.68, h * 0.07, x); });
}
function canvasPen(x) {
  var css = function (c) { return "rgb(" + Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," + Math.round(c[2] * 255) + ")"; };
  return {
    rect: function (a, b, w, h, c) { x.fillStyle = css(c); x.fillRect(a, b, w, h); },
    circle: function (a, b, r, c) { x.fillStyle = css(c); x.beginPath(); x.arc(a, b, Math.max(0.5, r), 0, Math.PI * 2); x.fill(); },
    ring: function (a, b, r, c, w) { x.strokeStyle = css(c); x.lineWidth = w || 2; x.beginPath(); x.arc(a, b, Math.max(0.5, r), 0, Math.PI * 2); x.stroke(); },
    line: function (a, b, c1, d, c, w) { x.strokeStyle = css(c); x.lineWidth = w || 2; x.lineCap = "round"; x.beginPath(); x.moveTo(a, b); x.lineTo(c1, d); x.stroke(); },
    poly: function (pts, c) { x.fillStyle = css(c); x.beginPath(); pts.forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); },
    text: function (s, a, b, size, c, align) { x.fillStyle = css(c); x.font = "bold " + Math.max(8, size) + "px sans-serif"; x.textAlign = align === "center" ? "center" : "left"; x.fillText(s, a, b); }
  };
}
return { scene: scene, canvasPen: canvasPen };
})();
if (typeof module !== "undefined") module.exports = NODR;
