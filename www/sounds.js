// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck: every sound is made here, uncompressed, at 48,000 samples a second in 24-bit
// stereo. The Linux app saves them as WAV files; Windows and Android play them with Web Audio.
// Nothing is squeezed into MP3 or OGG. Every sound and tune is original.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
function NightOwlSounds() {
var RATE = 48000, PI2 = Math.PI * 2;
function buf(sec) { var n = Math.max(1, Math.ceil(sec * RATE)); return { l: new Float32Array(n), r: new Float32Array(n) }; }
var seed = 1;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function noise() { return rnd() * 2 - 1; }
function put(b, i, v, pan) { if (i < 0 || i >= b.l.length) return; var p = pan || 0; b.l[i] += v * Math.min(1, 1 - p); b.r[i] += v * Math.min(1, 1 + p); }
function bandpass(f, q) {
  var b0, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  var run = function (x) { var y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  run.set = function (fr) { var w = PI2 * Math.min(fr, RATE * 0.45) / RATE, a = Math.sin(w) / (2 * q), a0 = 1 + a; b0 = a / a0; b2 = -a / a0; a1 = -2 * Math.cos(w) / a0; a2 = (1 - a) / a0; };
  run.set(f); return run;
}
function lowpass(f) { var k = 1 - Math.exp(-PI2 * f / RATE), y = 0; return function (x) { y += k * (x - y); return y; }; }
function highpass(f) { var lp = lowpass(f); return function (x) { return x - lp(x); }; }
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
function at(t) { return Math.floor(t * RATE); }
function mix(a, b2, k, off) { var o0 = at(off || 0), n = Math.max(a.l.length, b2.l.length + o0), o = buf(n / RATE); for (var i = 0; i < n; i++) { o.l[i] = (a.l[i] || 0); o.r[i] = (a.r[i] || 0); } for (var j = 0; j < b2.l.length; j++) { o.l[j + o0] += b2.l[j] * k; o.r[j + o0] += b2.r[j] * k; } return o; }
function loopify(b, fade) { var n = b.l.length, f = at(fade); for (var i = 0; i < f; i++) { var k = i / f; b.l[i] = b.l[i] * k + b.l[n - f + i] * (1 - k); b.r[i] = b.r[i] * k + b.r[n - f + i] * (1 - k); } return { l: b.l.subarray(0, n - f), r: b.r.subarray(0, n - f) }; }

// ---- Building blocks ------------------------------------------------------------------------------------------
// A burst of filtered noise. shape(t 0..1) gives the loudness.
function burst(b, t0, dur, f, q, vol, pan, shape) { var bp = bandpass(f, q), s0 = at(t0), n = at(dur); for (var i = 0; i < n; i++) { var k = i / n; put(b, s0 + i, bp(noise()) * vol * (shape ? shape(k) : Math.exp(-k * 6)), pan); } }
function sweep(b, t0, dur, f0, f1, q, vol, pan) { var s0 = at(t0), n = at(dur), bp = bandpass(f0, q); for (var i = 0; i < n; i++) { var k = i / n; if (i % 64 === 0) bp.set(f0 + (f1 - f0) * k); put(b, s0 + i, bp(noise()) * Math.sin(Math.PI * k) * vol, pan); } }
function thump(b, t0, f, decay, vol, pan, noiseAmt) { var s0 = at(t0), n = at(Math.min(1.2, 6 / decay)), lp = lowpass(f * 4); for (var i = 0; i < n; i++) { var t = i / RATE; put(b, s0 + i, (Math.sin(PI2 * f * t * (1 - t * 0.6)) + lp(noise()) * (noiseAmt || 0.4)) * Math.exp(-t * decay) * vol, pan); } }
function click(b, t0, f, vol, pan, len) { var s0 = at(t0), n = at(len || 0.02), bp = bandpass(f, 2); for (var i = 0; i < n; i++) put(b, s0 + i, (bp(noise()) * 1.5 + noise() * 0.3) * Math.exp(-i / (n / 5)) * vol, pan); }
function tone(b, t0, dur, f, vol, pan, o) {
  o = o || {}; var s0 = at(t0), n = at(dur), ph = 0, f1 = o.to || f, atk = o.attack || 0.005, rel = o.release || 0.03;
  for (var i = 0; i < n; i++) {
    var t = i / RATE, k = i / n, fr = (o.exp ? f * Math.pow(f1 / f, k) : f + (f1 - f) * k) * (1 + (o.vib || 0) * Math.sin(PI2 * (o.vibRate || 6) * t));
    ph += PI2 * fr / RATE; var w = o.wave === "square" ? (Math.sin(ph) > 0 ? 0.6 : -0.6) : o.wave === "saw" ? ((ph / PI2) % 1) * 1.2 - 0.6 : o.wave === "tri" ? Math.asin(Math.sin(ph)) * 0.64 : Math.sin(ph);
    var e = Math.min(1, t / atk) * Math.min(1, (dur - t) / rel) * (o.decay ? Math.exp(-t * o.decay) : 1);
    put(b, s0 + i, w * e * vol, pan);
  }
}
// Instruments for the tunes.
function bell(b, t0, f, vol, pan, len) { var s0 = at(t0), n = at(len || 1.6); for (var i = 0; i < n; i++) { var t = i / RATE; put(b, s0 + i, (Math.sin(PI2 * f * t) * Math.exp(-t * 2.5) + 0.5 * Math.sin(PI2 * f * 2.76 * t) * Math.exp(-t * 5) + 0.3 * Math.sin(PI2 * f * 5.4 * t) * Math.exp(-t * 8)) * Math.min(1, i / 30) * vol, pan); } }
function box(b, t0, f, vol, pan) { var s0 = at(t0), n = at(1.2); for (var i = 0; i < n; i++) { var t = i / RATE; put(b, s0 + i, (Math.sin(PI2 * f * t) + 0.25 * Math.sin(PI2 * f * 4 * t) * Math.exp(-t * 12) + 0.1 * Math.sin(PI2 * f * 6.3 * t) * Math.exp(-t * 20)) * Math.exp(-t * 3.5) * Math.min(1, i / 20) * vol, pan); } }
function pluck(b, t0, f, vol, pan, dur, bright) {
  var N = Math.max(2, Math.round(RATE / f)), line = new Float32Array(N), s0 = at(t0), n = at(dur || 1.2), idx = 0, damp = bright || 0.5;
  for (var j = 0; j < N; j++) line[j] = noise();
  for (var i = 0; i < n; i++) { var a = line[idx], c = line[(idx + 1) % N]; line[idx] = (a * damp + c * (1 - damp)) * 0.996; put(b, s0 + i, a * vol * Math.min(1, (n - i) / 400), pan); idx = (idx + 1) % N; }
}
function piano(b, t0, f, vol, pan, dur) {
  var s0 = at(t0), n = at(dur || 1.4);
  for (var i = 0; i < n; i++) { var t = i / RATE, v = 0; for (var h = 1; h <= 6; h++) v += Math.sin(PI2 * f * h * (1 + 0.0004 * h * h) * t) * Math.exp(-t * (1.5 + h * 1.2)) / h; put(b, s0 + i, v * Math.min(1, i / 40) * Math.min(1, (n - i) / 600) * vol, pan); }
  click(b, t0, 2500, vol * 0.1, pan, 0.01);
}
function organ(b, t0, dur, f, vol, pan) { var s0 = at(t0), n = at(dur); for (var i = 0; i < n; i++) { var t = i / RATE, w = PI2 * f * t, e = Math.min(1, t / 0.02) * Math.min(1, (dur - t) / 0.05); put(b, s0 + i, (Math.sin(w) + 0.5 * Math.sin(2 * w) + 0.3 * Math.sin(3 * w) + 0.15 * Math.sin(4 * w)) * e * vol * 0.4, (pan || 0) + 0.2 * Math.sin(PI2 * 5 * t)); } }
function brass(b, t0, dur, f, vol, pan) { var s0 = at(t0), n = at(dur), y = 0, ph = 0; for (var i = 0; i < n; i++) { var t = i / RATE, e = Math.min(1, t / 0.04) * Math.min(1, (dur - t) / 0.06), fc = 400 + 3000 * Math.min(1, t / 0.08) * (0.6 + 0.4 * e), k = 1 - Math.exp(-PI2 * fc / RATE); ph += PI2 * f * (1 + 0.004 * Math.sin(PI2 * 5.5 * t)) / RATE; y += k * ((((ph / PI2) % 1) * 2 - 1) - y); put(b, s0 + i, y * e * vol, pan); } }
function marimba(b, t0, f, vol, pan) { var s0 = at(t0), n = at(0.6); for (var i = 0; i < n; i++) { var t = i / RATE; put(b, s0 + i, (Math.sin(PI2 * f * t) * Math.exp(-t * 7) + 0.3 * Math.sin(PI2 * f * 4 * t) * Math.exp(-t * 25)) * Math.min(1, i / 15) * vol, pan); } }
// Notes: [midi or [chord], beats, instrument]. Plays a tune.
function tune(notes, tempo, inst, vol, tail, pan) {
  var beat = 60 / tempo, total = 0; notes.forEach(function (x) { total += x[1]; });
  var b = buf(total * beat + (tail || 1)), t = 0;
  notes.forEach(function (x) {
    var ms = x[0] === null ? [] : Array.isArray(x[0]) ? x[0] : [x[0]], d = x[1] * beat, ins = x[2] || inst;
    ms.forEach(function (m) { var f = mtof(m), v = vol / Math.sqrt(ms.length);
      if (ins === "bell") bell(b, t, f, v * 0.5, pan); else if (ins === "box") box(b, t, f, v * 0.5, pan); else if (ins === "pluck") pluck(b, t, f, v * 0.5, pan, Math.max(0.6, d * 1.5)); else if (ins === "harp") pluck(b, t, f, v * 0.45, pan, 1.6, 0.35);
      else if (ins === "piano") piano(b, t, f, v * 0.5, pan, Math.max(0.5, d * 1.3)); else if (ins === "organ") organ(b, t, d * 0.95, f, v, pan); else if (ins === "brass") brass(b, t, d * 0.92, f, v * 0.35, pan);
      else if (ins === "marimba") marimba(b, t, f, v * 0.6, pan);
      else if (ins === "bassoon") tone(b, t, d * 0.7, f, v * 0.3, pan, { wave: "square", release: 0.04 }); else tone(b, t, d * 0.9, f, v * 0.4, pan); });
    t += d;
  });
  return b;
}
// A voice-like sound: a buzzing source shaped by the mouth (formants). Used for the animals and the
// baby. vowel: [F1, F2, F3].
var VOW = { a: [800, 1200, 2500], e: [450, 1900, 2600], i: [300, 2300, 3000], o: [500, 850, 2400], u: [350, 750, 2300], m: [260, 1100, 2300], uh: [600, 1300, 2400] };
function voice(b, t0, dur, f0, vowel, vol, pan, o) {
  o = o || {}; var V = VOW[vowel] || vowel, s0 = at(t0), n = at(dur), ph = 0, f1 = o.to || f0;
  var F = V.map(function (f, k) { return bandpass(f * (o.size || 1), k === 0 ? 5 : 8); }), g = [1, 0.6, 0.3], h = highpass(150);
  for (var i = 0; i < n; i++) {
    var t = i / RATE, k = i / n, fr = (f0 + (f1 - f0) * k) * (1 + (o.vib || 0.01) * Math.sin(PI2 * 5.5 * t)), e = Math.min(1, t / (o.attack || 0.03)) * Math.min(1, (dur - t) / (o.release || 0.05));
    ph += fr / RATE; var src = (ph % 1) * 2 - 1, br = noise() * (o.breath || 0.08);
    if (o.flutter) src *= 0.6 + 0.4 * Math.sin(PI2 * o.flutter * t);
    var v = 0; for (var j = 0; j < 3; j++) v += F[j](src + br) * g[j];
    put(b, s0 + i, h(v) * e * vol, pan);
  }
}
function glass(b, t0, f, vol, pan) { var s0 = at(t0), n = at(0.7); for (var i = 0; i < n; i++) { var t = i / RATE; put(b, s0 + i, (Math.sin(PI2 * f * t) + 0.6 * Math.sin(PI2 * f * 2.32 * t) * Math.exp(-t * 8) + 0.4 * Math.sin(PI2 * f * 3.9 * t) * Math.exp(-t * 14)) * Math.exp(-t * 6) * vol, pan); } click(b, t0, f * 1.5, vol * 0.4, pan, 0.005); }
function bubbles(dur, vol) { var b = buf(dur); for (var t = 0; t < dur - 0.1; t += 0.03 + rnd() * 0.09) { var f = 300 + rnd() * 900; tone(b, t, 0.04 + rnd() * 0.04, f, vol * (0.4 + rnd() * 0.6), rnd() - 0.5, { to: f * 2.2, exp: true, attack: 0.002, release: 0.01 }); } var lp = lowpass(200); for (var i = 0; i < b.l.length; i++) put(b, i, lp(noise()) * vol * 0.8, 0); return b; }
function chirps(b, t0, dur, vol) { for (var t = t0; t < t0 + dur; t += 0.5 + rnd() * 0.4) { var f = 4200 + rnd() * 500, p = rnd() * 1.6 - 0.8; for (var k = 0; k < 3; k++) tone(b, t + k * 0.05, 0.03, f, vol, p, { attack: 0.003, release: 0.01 }); } }
function roomTone(b, vol, f) { var lp = lowpass(f || 300); for (var i = 0; i < b.l.length; i++) { var v = lp(noise()) * vol; b.l[i] += v; b.r[i] += lp(noise()) * vol; } }
function chime(notes, vol) { var b = buf(notes.length * 0.12 + 1.5); notes.forEach(function (m, k) { bell(b, k * 0.12, mtof(m), vol || 0.4, 0); }); return b; }

// ---- Night Owl Food Truck ---------------------------------------------------------------------------------------
function fade(b, a, r) { var n = b.l.length; for (var i = 0; i < n; i++) { var k = Math.min(1, i / at(a)) * Math.min(1, (n - i) / at(r)); b.l[i] *= k; b.r[i] *= k; } return b; }
function shift(b, gain) { for (var i = 0; i < b.l.length; i++) { b.l[i] *= gain; b.r[i] *= gain; } return b; }
function rainy(dur, vol) { var b = buf(dur), hp = highpass(1800), hr = highpass(1500); for (var i = 0; i < b.l.length; i++) { b.l[i] = hp(noise()) * vol; b.r[i] = hr(noise()) * vol; } for (var k = 0; k < dur * 60; k++) click(b, rnd() * dur, 1500 + rnd() * 4000, vol, rnd() * 2 - 1, 0.01); return b; }
function windy(dur, vol, f0) { var b = buf(dur), bp = bandpass(f0, 1.5), lp = lowpass(500); for (var i = 0; i < b.l.length; i++) { var t = i / RATE; if (i % 64 === 0) bp.set(f0 * (1 + 0.5 * Math.sin(t * 1.1) + 0.2 * Math.sin(t * 2.7))); var v = (bp(noise()) * 1.2 + lp(noise()) * 0.7) * vol * (0.6 + 0.4 * Math.sin(t * 0.9 + 1)); put(b, i, v, 0.4 * Math.sin(t * 0.7)); } return b; }
function crowd(dur, vol) { var b = buf(dur), k; for (k = 0; k < dur * 130; k++) burst(b, rnd() * (dur - 0.1), 0.02, 900 + rnd() * 1800, 0.8, vol * (0.3 + rnd() * 0.7), rnd() * 1.8 - 0.9, function (x) { return Math.exp(-x * 9); }); for (k = 0; k < 9; k++) voice(b, 0.1 + rnd() * (dur - 1.4), 0.9, 180 + rnd() * 260, rnd() < 0.5 ? "e" : "a", vol * 0.35, rnd() * 1.6 - 0.8, { to: 260 + rnd() * 200, breath: 0.4, attack: 0.1, release: 0.4 }); return b; }
// The truck's engine: f is how often it fires. The loop is 4 seconds, and f fits into it without a seam.
function engine(b, t0, dur, f, f1, vol, rough) {
  var s0 = at(t0), n = at(dur), ph = 0, lp = lowpass(140 + f * 7), lp2 = lowpass(900 + f * 14), nz = lowpass(700);
  for (var i = 0; i < n; i++) { var k = i / n; ph += (f + ((f1 || f) - f) * k) / RATE; var c = ph % 1, half = (ph / 2) % 1, pulse = Math.exp(-c * 9) * (half < 0.5 ? 1 : 0.72) - 0.14, src = pulse + nz(noise()) * rough * Math.exp(-c * 4);
    put(b, s0 + i, (lp(src) * 1.7 + lp2(src) * 0.35 + 0.3 * Math.sin(PI2 * ph)) * vol, 0); }
}
function asphalt(dur, vol) { var b = buf(dur), l = bandpass(520, 0.5), r = bandpass(560, 0.5); for (var i = 0; i < b.l.length; i++) { b.l[i] = l(noise()) * vol; b.r[i] = r(noise()) * vol; } return b; }
function carHorn(b, t0, dur, vol, pan, f) { [f || 415, (f || 415) * 1.25].forEach(function (x) { tone(b, t0, dur, x, vol, pan, { wave: "saw", attack: 0.015, release: 0.05 }); }); }
function rap(b, t0, vol, pan) { thump(b, t0, 190, 38, vol, pan, 0.8); click(b, t0, 1300, vol * 0.7, pan, 0.02); thump(b, t0 + 0.004, 95, 26, vol * 0.5, pan, 0.2); }
// The fryer. Three sounds that cannot be mixed up: deep bubbles; a bright crackle with a beat; a harsh roar.
function fry(stage, side) {
  var b = buf(5), p = side, i, k, t, lp = lowpass(500), lp2 = lowpass(140), hp = highpass(4200), bp = bandpass(1500, 0.7);
  if (stage === "cook") {
    for (i = 0; i < b.l.length; i++) put(b, i, lp(noise()) * 0.5, p);
    for (k = 0; k < 190; k++) { var f = 170 + rnd() * 330; tone(b, rnd() * 4.9, 0.05 + rnd() * 0.05, f, 0.16 + rnd() * 0.22, p, { to: f * 1.9, exp: true, attack: 0.004, release: 0.015 }); }
  } else if (stage === "ready") {
    for (i = 0; i < b.l.length; i++) { t = i / RATE; put(b, i, hp(noise()) * (0.1 + 0.42 * Math.exp(-((t * 3) % 1) * 5)), p); }
    for (k = 0; k < 260; k++) click(b, rnd() * 4.95, 4500 + rnd() * 5000, 0.2 + rnd() * 0.4, p, 0.005);
    for (k = 0; k < 15; k++) tone(b, k / 3, 0.09, k % 3 ? 1760 : 2349, 0.13, p, { decay: 28 });
  } else {
    for (i = 0; i < b.l.length; i++) { t = i / RATE; put(b, i, (bp(noise()) * 1.3 + lp2(noise()) * 3) * (0.6 + 0.4 * Math.sin(PI2 * 9 * t)), p); }
    for (k = 0; k < 420; k++) click(b, rnd() * 4.95, 900 + rnd() * 2600, 0.5 + rnd() * 0.6, p, 0.012);
    for (k = 0; k < 10; k++) tone(b, k / 2, 0.24, 196, 0.3, p, { wave: "saw", attack: 0.01, release: 0.05 });
  }
  return loopify(b, 1);
}
function hoot(b, t, f, d, vol) { tone(b, t, d, f, vol, 0, { attack: 0.06, release: 0.12, to: f * 0.93, vib: 0.012 }); tone(b, t, d, f * 2, vol * 0.18, 0, { attack: 0.06, release: 0.12, to: f * 1.86 }); burst(b, t, d, f * 1.5, 2, vol * 0.3, 0, function (x) { return Math.sin(Math.PI * x); }); }
function car(b, t0, dur, from, to, fromP, toP, f0, f1) { var x = buf(dur), n, i; engine(x, 0, dur, f0, f1, 0.8, 0.4); n = x.l.length; for (i = 0; i < n; i++) { var k = i / n, v = from + (to - from) * k; put(b, at(t0) + i, x.l[i] * v, fromP + (toP - fromP) * k); } }
function crickets(dur, vol) { var b = buf(dur); roomTone(b, 0.12, 220); chirps(b, 0, dur - 1.2, vol); chirps(b, 0.27, dur - 1.6, vol * 0.7); return b; }
function theme(slow) {   // an original tune: the owl walks home late
  var tempo = slow ? 72 : 112;
  var mel = tune([[69, 1], [72, 0.5], [76, 0.5], [75, 0.5], [76, 0.5], [72, 1], [69, 1], [67, 0.5], [69, 1.5], [null, 1], [74, 1], [77, 0.5], [81, 0.5], [80, 0.5], [81, 0.5], [77, 1], [76, 1], [72, 0.5], [74, 0.5], [76, 2], [69, 1], [72, 0.5], [76, 0.5], [79, 1], [77, 0.5], [76, 0.5], [74, 1], [71, 0.5], [68, 0.5], [71, 1], [69, 3]], tempo, slow ? "box" : "marimba", 1, 1.4, 0.2);
  var bass = tune([[45, 1], [52, 1], [48, 1], [52, 1], [45, 1], [52, 1], [43, 1], [45, 1], [50, 1], [57, 1], [53, 1], [57, 1], [45, 1], [52, 1], [48, 1], [52, 1], [45, 1], [48, 1], [43, 1], [48, 1], [50, 1], [47, 1], [40, 1], [45, 3]], tempo, "pluck", 0.8, 1, -0.25), b = mix(mel, bass, 0.9);
  if (!slow) for (var k = 0; k < 25; k++) burst(b, (k + 0.5) * 60 / tempo, 0.06, 6500, 0.7, 0.12, 0.3); hoot(b, 0, 415, 0.2, 0.25); return b;
}
var M = {
  click: function () { var b = buf(0.06); click(b, 0, 1800, 0.6, 0, 0.02); return b; },
  good: function () { return chime([76, 81], 0.5); },
  bad: function () { var b = buf(0.5); tone(b, 0, 0.4, 150, 0.4, 0, { wave: "square", to: 120 }); return b; },
  tick: function () { var b = buf(0.12); click(b, 0, 2200, 0.8, 0, 0.03); tone(b, 0, 0.06, 1100, 0.3, 0, { decay: 40 }); return b; },
  cash: function () { var b = buf(1.3); thump(b, 0, 130, 30, 0.6, 0, 0.8); bell(b, 0.12, 2093, 0.5, 0.1, 1); glass(b, 0.3, 3700, 0.2, 0.2); glass(b, 0.38, 4100, 0.2, -0.1); return b; },
  badge: function () { return chime([72, 76, 79, 84], 0.5); },
  fanfare: function () { return tune([[[60, 67, 72], 0.5], [[60, 67, 72], 0.25], [[64, 72, 76], 0.75], [[62, 71, 74], 0.5], [[64, 72, 79], 2]], 130, "brass", 1.6, 0.8); },
  amb_city: function () { var b = buf(9), i; roomTone(b, 0.5, 180); for (i = 0; i < 3; i++) { var c = asphalt(3, 0.25); fade(c, 1.3, 1.4); b = mix(b, c, 1, i * 2.8); } carHorn(b, 5.2, 0.15, 0.02, 0.8, 380); chirps(b, 0, 8, 0.01); return loopify(b, 1); },
  amb_rain: function () { var b = rainy(9, 0.2); for (var k = 0; k < 7; k++) { sweep(b, k * 1.28, 0.4, 700, 1300, 2, 0.35, -0.3); sweep(b, k * 1.28 + 0.62, 0.4, 1300, 700, 2, 0.35, 0.3); } return loopify(b, 1); },
  // The truck
  shutter: function () { var b = buf(1.4); for (var k = 0; k < 14; k++) { click(b, k * 0.055, 1100 + k * 90, 0.6, 0, 0.03); thump(b, k * 0.055, 150, 40, 0.25, 0, 0.8); } thump(b, 0.82, 80, 16, 1, 0, 0.9); return b; },
  window: function () { var b = buf(0.9); sweep(b, 0, 0.35, 500, 1300, 3, 0.5, 0.2); thump(b, 0.35, 170, 30, 0.6, 0.2, 0.5); bell(b, 0.42, 1568, 0.4, 0.2, 0.45); return b; },
  car_in: function () { var b = buf(3); car(b, 0, 2.3, 0.1, 1, 0.9, 0.1, 52, 26); burst(b, 1.6, 0.6, 2400, 5, 0.12, 0, function (x) { return Math.sin(Math.PI * x); }); car(b, 2.2, 0.7, 0.8, 0.3, 0.1, 0.1, 26, 24); return fade(b, 0.2, 0.4); },
  car_out: function () { var b = buf(2.8); car(b, 0, 2.7, 0.9, 0.05, 0, -0.95, 26, 60); return fade(b, 0.05, 0.8); },
  steps_in: function () { var b = buf(2.2); for (var k = 0; k < 6; k++) { thump(b, k * 0.34, 115, 32, 0.2 + k * 0.13, 0.8 - k * 0.13, 0.7); burst(b, k * 0.34 + 0.01, 0.08, 1800, 0.8, 0.1 + k * 0.06, 0.8 - k * 0.13); } return b; },
  steps_out: function () { var b = buf(2.2); for (var k = 0; k < 6; k++) { thump(b, k * 0.32, 115, 32, 0.85 - k * 0.13, -k * 0.14, 0.7); burst(b, k * 0.32 + 0.01, 0.08, 1800, 0.8, 0.4 - k * 0.06, -k * 0.14); } return b; },
  honk: function () { var b = buf(0.7); carHorn(b, 0, 0.14, 0.4, 0); carHorn(b, 0.24, 0.3, 0.4, 0); return b; },
  tap: function () { var b = buf(0.7); [0, 0.13, 0.26, 0.39].forEach(function (t) { click(b, t, 2600, 0.8, 0, 0.012); thump(b, t, 420, 60, 0.4, 0, 0.3); }); return b; },
  // The fryers and the counter
  drop: function () { var b = buf(1.3); thump(b, 0, 210, 30, 0.5, 0, 0.8); glass(b, 0.02, 1500, 0.15, 0); burst(b, 0.12, 1.1, 2600, 0.4, 1, 0, function (x) { return Math.min(1, x * 25) * Math.exp(-x * 3.2); }); return b; },
  lift: function () { var b = buf(0.8); sweep(b, 0, 0.4, 900, 3200, 1, 0.7, 0); glass(b, 0.36, 1700, 0.2, 0); glass(b, 0.46, 1500, 0.2, 0); thump(b, 0.36, 230, 32, 0.6, 0, 0.6); return b; },
  notyet: function () { var b = buf(0.45); marimba(b, 0, mtof(55), 0.7, 0); marimba(b, 0.14, mtof(52), 0.7, 0); return b; },
  golden: function () { var b = buf(1.2); [79, 83, 86].forEach(function (m, k) { bell(b, 0.3 + k * 0.07, mtof(m), 0.45, 0, 0.8); }); return b; },
  dark: function () { var b = buf(1); marimba(b, 0.3, mtof(64), 0.7, 0); marimba(b, 0.48, mtof(63), 0.7, 0); return b; },
  timer: function () { var b = buf(1.2); for (var k = 0; k < 9; k++) bell(b, k * 0.07, 2637, 0.4, 0, 0.4); return b; },
  smoke: function () { var b = buf(1.9), hp = highpass(2500); for (var i = 0; i < b.l.length; i++) put(b, i, hp(noise()) * 0.7 * Math.exp(-i / RATE * 1.8), 0); for (var k = 0; k < 3; k++) tone(b, 0.3 + k * 0.45, 0.25, 2900, 0.35, 0, { wave: "square" }); return b; },
  bag: function () { var b = buf(0.5); for (var k = 0; k < 26; k++) click(b, rnd() * 0.32, 2200 + rnd() * 5200, 0.3 + rnd() * 0.6, rnd() * 0.5 - 0.25, 0.012); burst(b, 0, 0.35, 5200, 0.5, 0.4, 0); return b; },
  can: function () { var b = buf(0.8); click(b, 0, 2500, 0.8, 0, 0.02); burst(b, 0.05, 0.45, 6500, 0.5, 0.8, 0, function (x) { return Math.exp(-x * 5); }); glass(b, 0.01, 2300, 0.2, 0); return b; },
  pour: function () { var b = bubbles(1.3, 0.6); tone(b, 0.05, 1.15, 330, 0.15, 0, { to: 760, attack: 0.1, release: 0.1 }); return fade(b, 0.05, 0.2); },
  raccoon: function () { var b = buf(1.8); for (var k = 0; k < 9; k++) voice(b, k * 0.13, 0.09, 640 + rnd() * 220, k % 2 ? "i" : "e", 0.7, 0, { to: 520, attack: 0.01, size: 1.6, breath: 0.3, flutter: 40 }); for (k = 0; k < 20; k++) click(b, 1.1 + rnd() * 0.6, 1800 + rnd() * 2000, 0.6, rnd() * 0.4 - 0.2, 0.015); return b; },
  raccoon_run: function () { var b = buf(1.3); for (var k = 0; k < 13; k++) { click(b, k * 0.075, 1500, 0.8 * (1 - k / 15), -k * 0.05, 0.015); thump(b, k * 0.075, 260, 60, 0.4 * (1 - k / 15), -k * 0.05, 0.4); } glass(b, 0.1, 1900, 0.3, 0); return b; },
  hoot: function () { var b = buf(1.7); hoot(b, 0, 392, 0.22, 0.6); hoot(b, 0.36, 392, 0.16, 0.5); hoot(b, 0.62, 370, 0.75, 0.6); return b; },
  hoot_tune: function () { var b = buf(2.2), t = 0; [[69, 0.18], [72, 0.18], [76, 0.3], [72, 0.18], [76, 0.18], [81, 0.7]].forEach(function (x) { hoot(b, t, mtof(x[0] - 5), x[1], 0.6); t += x[1] + 0.04; }); return b; },
  // Music, all original
  theme: function () { return theme(false); },
  theme_night: function () { return theme(true); },
  // The fryers, looped: one in each ear
  fry_cook_l: function () { return fry("cook", -0.88); }, fry_cook_r: function () { return fry("cook", 0.88); }, fry_ready_l: function () { return fry("ready", -0.88); }, fry_ready_r: function () { return fry("ready", 0.88); }, fry_burn_l: function () { return fry("burn", -0.88); }, fry_burn_r: function () { return fry("burn", 0.88); },
  // Places, looped
  amb_harbor: function () { var b = buf(10), i, k; for (k = 0; k < 4; k++) { var w = asphalt(2.6, 0.5); fade(w, 1.1, 1.3); b = mix(b, w, 1, k * 2.4); } for (i = 0; i < 9; i++) thump(b, 0.4 + i * 1.02 + rnd() * 0.3, 120 + rnd() * 50, 18, 0.12, rnd() * 1.4 - 0.7, 0.3); tone(b, 3, 1.9, 92, 0.16, -0.6, { wave: "saw", attack: 0.4, release: 0.6 }); return loopify(b, 1); },
  amb_ballpark: function () { var b = crickets(10, 0.02), c = crowd(4, 0.05); fade(c, 1.4, 1.6); b = mix(b, c, 1, 1.5); [0, 0.4, 0.8].forEach(function (t, k) { organ(b, 6 + t, 0.35, mtof([60, 64, 67][k]), 0.03, 0.6); }); return loopify(b, 1); },
  amb_crickets: function () { var b = crickets(10, 0.05); bell(b, 4.2, 2350, 0.02, 0.7, 0.3); bell(b, 4.32, 2350, 0.02, 0.7, 0.3); return loopify(b, 1); }
};
var MAKERS = M;
var SOUND_NAMES = Object.keys(MAKERS);
var LEVEL = { click: 0.3, tick: 0.45, good: 0.6, bad: 0.45, window: 0.55, car_in: 0.5, car_out: 0.45, steps_in: 0.5, steps_out: 0.45, honk: 0.5, tap: 0.55, drop: 0.6, lift: 0.55, notyet: 0.5, golden: 0.6, dark: 0.55, timer: 0.55, smoke: 0.55, bag: 0.5, can: 0.5, pour: 0.5, raccoon: 0.6, raccoon_run: 0.5, hoot: 0.6, hoot_tune: 0.6, theme: 0.5, theme_night: 0.45,
  fry_cook_l: 0.3, fry_cook_r: 0.3, fry_ready_l: 0.36, fry_ready_r: 0.36, fry_burn_l: 0.5, fry_burn_r: 0.5, amb_city: 0.14, amb_rain: 0.15, amb_harbor: 0.15, amb_ballpark: 0.13, amb_crickets: 0.12 };
// For the sound list: [sound, what it means, left or right]
var GUIDE = [["fry_cook_l", "Left basket: cooking. Leave it in"], ["fry_ready_l", "Left basket: golden. Take it out now"], ["fry_burn_l", "Left basket: burning! Take it out fast"], ["fry_cook_r", "Right basket: cooking"], ["fry_ready_r", "Right basket: golden"], ["fry_burn_r", "Right basket: burning"],
  ["drop", "Food goes into the left basket", -0.85], ["golden", "You took it out in time, and it is golden"], ["dark", "You took it out too late, and it is dark"], ["smoke", "It burned up"], ["notyet", "Not done yet"], ["timer", "The fryer timer, if you buy one", -0.85],
  ["bag", "Something goes into the bag"], ["can", "A cold drink goes into the bag"], ["pour", "A coffee goes into the bag"], ["car_in", "A car pulls up"], ["steps_in", "Somebody comes on foot"], ["window", "The next customer is at the window"], ["tap", "The customer is getting hungry"], ["honk", "The customer will leave soon"], ["cash", "You are paid"], ["raccoon", "A raccoon on the counter: press H", -0.6], ["hoot", "Your owl horn"], ["badge", "You earned a badge"]];
var LOOPS = ["fry_cook_l", "fry_cook_r", "fry_ready_l", "fry_ready_r", "fry_burn_l", "fry_burn_r", "amb_city", "amb_rain", "amb_harbor", "amb_ballpark", "amb_crickets"];

function normalize(b, peak) { var m = 0; for (var i = 0; i < b.l.length; i++) m = Math.max(m, Math.abs(b.l[i]), Math.abs(b.r[i])); if (m > 0) { var k = peak / m; for (var j = 0; j < b.l.length; j++) { b.l[j] *= k; b.r[j] *= k; } } return b; }
function make(name) { seed = 12345 + name.length * 977 + name.charCodeAt(0) * 31; var b = (MAKERS[name] || MAKERS.click)(); return normalize(b, LEVEL[name] || 0.8); }
function wavBytes(b) {
  var n = b.l.length, out = new Uint8Array(44 + n * 6), v = new DataView(out.buffer);
  var w = function (o, s) { for (var i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); };
  w(0, "RIFF"); v.setUint32(4, 36 + n * 6, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 6, true); v.setUint16(32, 6, true); v.setUint16(34, 24, true); w(36, "data"); v.setUint32(40, n * 6, true);
  for (var i = 0, o = 44; i < n; i++) for (var c = 0; c < 2; c++) { var x = Math.max(-1, Math.min(1, (c ? b.r : b.l)[i])), s = Math.round(x * 8388607); if (s < 0) s += 16777216; out[o++] = s & 255; out[o++] = (s >> 8) & 255; out[o++] = (s >> 16) & 255; }
  return out;
}
var LOOP_SECONDS = { amb_harbor: 9, amb_ballpark: 9, amb_crickets: 9 }; LOOPS.forEach(function (l) { if (!LOOP_SECONDS[l]) LOOP_SECONDS[l] = l.indexOf("amb") === 0 ? 8 : 4; });
return { LOOP_SECONDS: LOOP_SECONDS, RATE: RATE, SOUND_NAMES: SOUND_NAMES, LOOPS: LOOPS, GUIDE: GUIDE, make: make, wavBytes: wavBytes };
}
var NOS = NightOwlSounds();
if (typeof module !== "undefined") module.exports = NOS;
