// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck: the kitchen while it is running. Cars pull up, people order, two baskets cook,
// one in your left ear and one in your right, and you fill the bag. No drawing and no saving in here.
// A night is plain data, so that game.js can save it in the middle and go on later.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
var NOK = (function () {
function makeRng(seed) { var s = seed >>> 0 || 1; var r = function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.pick = function (l) { return l[Math.floor(r() * l.length)]; }; r.shuffle = function (l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }; return r; }
var rng = makeRng((Date.now() & 0x7fffffff) || 7);
function say(t, who, urgent) { var e = { say: t, who: who || "narrator" }; if (urgent) e.urgent = true; return e; }
function snd(n, pan, vol) { var e = { sound: n }; if (pan) e.pan = pan; if (vol !== undefined) e.vol = vol; return e; }
function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function food(id) { return NOD.FOODS.filter(function (f) { return f.id === id; })[0]; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
// pat: seconds a customer waits. win: seconds that food stays golden. dark: seconds until it is burnt. speed: of the fryer.
var LV = { easy: { pat: 110, win: 16, dark: 14, speed: 1.15, cold: 120, gap: 42 }, normal: { pat: 75, win: 10, dark: 9, speed: 1, cold: 75, gap: 32 }, hard: { pat: 50, win: 6, dark: 6, speed: 1.25, cold: 50, gap: 22 } };
var SIDE = { left: { pan: -0.85, name: "left" }, right: { pan: 0.85, name: "right" } };

// "two fries, one chicken, and a cola"
function list(o) {
  var l = NOD.FOODS.filter(function (f) { return o[f.id] > 0; }).map(function (f) { return o[f.id] === 1 ? f.one : NOD.NUMBER[o[f.id]] + " " + f.many; });
  return !l.length ? "nothing" : l.length === 1 ? l[0] : l.slice(0, -1).join(", ") + (l.length > 2 ? "," : "") + " and " + l[l.length - 1];
}
function count(o) { var n = 0; for (var k in o) n += o[k]; return n; }
function price(o) { var n = 0; for (var k in o) n += food(k).pay * o[k]; return n; }

// o: { cars, menu, level, noRush, up, place, weather, practice, raccoon }
function night(o) {
  return { kind: "night", t: 0, cars: o.cars, next: 0, line: [], cur: null, gap: 2, menu: o.menu, sel: 0, level: o.level, noRush: !!o.noRush, up: o.up || {}, place: o.place || "corner", weather: o.weather || "clear", practice: !!o.practice,
    base: { left: null, right: null }, tray: {}, bag: {}, arrive: 0, raccoon: o.raccoon || 0, coon: null, saves: o.practice ? 0 : Math.max(0, ((o.up || {}).helper || 0) - 1),
    served: 0, lost: 0, money: 0, tips: 0, golden: 0, burnt: 0, wrong: 0, fast: 0, both: false, usual: 0, met: [], paused: false, last: "", over: null };
}
function lv(L) { return LV[L.level] || LV.easy; }
function patience(L) { return lv(L).pat * (1 + 0.25 * (L.up.chair || 0)); }
function cookTime(L, id) { return food(id).cook / (lv(L).speed * (1 + 0.2 * (L.up.heat || 0))); }
function size(L) { return 1 + (L.up.basket || 0); }
function note(L, t) { L.last = t; return { say: t, who: "help", urgent: true }; }
// Short words after a key. While somebody is talking they are only shown, and the sound tells you enough.
function tell(L, t) { L.last = t; return L.busy ? { status: t } : { say: t, who: "help", urgent: true }; }
function onTray(L, id) { return (L.tray[id] || []).length; }
function stageWord(b) { return b.stage === "cook" ? "cooking" : b.stage === "ready" ? "golden, take it out" : "burning, take it out"; }

function orderText(c, again) { return c.usual && !again ? "The usual, please." : cap(list(c.order)) + ", please."; }
function serveNext(L) {
  var c = L.cur = L.line.shift(); c.left = patience(L); c.nag = 0; c.tries = 0;
  L.last = c.name + ": " + orderText(c);
  return [snd("window"), say((c.hi ? c.hi + " " : "") + orderText(c), c.role)];
}
function tick(L, dt, busy) {
  var ev = [], K = lv(L), c; L.busy = busy; if (L.paused || L.over) return ev;
  L.t += dt;
  // Cars
  if (L.next < L.cars.length) { if (!busy) L.arrive -= dt; if (L.arrive <= 0 || (!L.cur && !L.line.length)) { c = L.cars[L.next++]; L.line.push(c); L.arrive = K.gap * (0.8 + rng() * 0.4); ev.push(snd(c.walks ? "steps_in" : "car_in", 0.5)); if (L.cur) ev.push({ status: c.name + " is waiting in line." }); L.gap = Math.max(L.gap, 1.6); } }
  if (!L.cur && L.line.length) { L.gap -= dt; if (L.gap <= 0 && !busy) ev = ev.concat(serveNext(L)); }
  if (!L.cur && !L.line.length && L.next >= L.cars.length) { L.gap -= dt; if (L.gap <= 0 && !busy) { L.over = { served: L.served, lost: L.lost }; return ev; } }
  // The customer at the window. Nobody loses patience while somebody is still talking.
  c = L.cur;
  if (c && !busy && !L.noRush) {
    c.left -= dt; var part = c.left / patience(L);
    if (part < 0.5 && c.nag < 1) { c.nag = 1; ev.push(snd("tap", 0.2)); ev.push({ status: c.name + " is getting hungry." }); }
    if (part < 0.2 && c.nag < 2) { c.nag = 2; ev.push(snd(c.walks ? "tap" : "honk", 0.4)); ev.push(say(rng.pick(["Is it nearly ready?", "I can't wait much longer.", "Hello? Still hungry out here."]), c.role)); }
    if (c.left <= 0 && L.level !== "easy") { L.lost++; L.cur = null; L.gap = 2.5; L.bag = {}; L.last = c.name + " could not wait any longer."; ev.push(say("Sorry, I have to go.", c.role), snd(c.walks ? "steps_out" : "car_out", 0.5), note(L, c.name + " left. The bag is empty again.")); }
  }
  // The baskets
  ["left", "right"].forEach(function (s) {
    var b = L.base[s]; if (!b) return; b.t += dt; var P = SIDE[s].pan, done = cookTime(L, b.food);
    if (b.stage === "cook" && b.t >= done) { b.stage = "ready"; b.t = done; if (L.up.timer) ev.push(snd("timer", P)); ev.push({ status: cap(food(b.food).name) + " ready, " + SIDE[s].name + "." }); }
    else if (b.stage === "ready") { if (L.noRush) b.t = Math.min(b.t, done + K.win * 0.9); if (b.t >= done + K.win) { b.stage = "burn"; ev.push({ status: cap(food(b.food).name) + " burning, " + SIDE[s].name + "!" }); if (L.saves > 0) { L.saves--; ev = ev.concat(lift(L, s, true)); ev.push(say("I've got it, boss! Just in time.", "pip")); } } }
    else if (b.stage === "burn" && b.t >= done + K.win + K.dark) { L.base[s] = null; L.burnt++; ev.push(snd("smoke", P), note(L, "The " + food(b.food).name + " in the " + SIDE[s].name + " basket burned up. You throw it away.")); }
  });
  if (L.base.left && L.base.right && L.base.left.stage === "ready" && L.base.right.stage === "ready") L.both = true;
  // Food on the counter gets cold
  if (!L.noRush) for (var id in L.tray) L.tray[id].forEach(function (x) { x.t += dt; if (x.q === 2 && x.t > K.cold * (L.up.lamp ? 3 : 1)) x.q = 1; });
  // The raccoon
  if (L.coon !== null) { L.coon -= dt; if (L.coon <= 0) { L.coon = null; var have = Object.keys(L.tray).filter(function (k) { return onTray(L, k); }); if (have.length) { var k = rng.pick(have); L.tray[k].pop(); ev.push(snd("raccoon_run", -0.6), note(L, "The raccoon runs off with " + food(k).one + ".")); } else ev.push(snd("raccoon_run", -0.6), { status: "The raccoon finds nothing, and leaves." }); } }
  else if (L.raccoon && L.t > L.raccoon) { L.raccoon = 0; if (NOD.FOODS.some(function (f) { return onTray(L, f.id); })) { L.coon = L.noRush ? 25 : 9; ev.push(snd("raccoon", -0.6), note(L, "A raccoon is on the counter! Press H to hoot at it.")); } else L.raccoon = L.t + 8; }
  return ev;
}
function lift(L, s, helper) {
  var b = L.base[s], f = food(b.food), P = SIDE[s].pan, golden = b.stage === "ready" || helper, q = golden ? 2 : 1, t = L.tray[b.food] || (L.tray[b.food] = []);
  L.base[s] = null; for (var i = 0; i < b.n; i++) t.push({ q: q, t: 0 });
  if (golden && !helper) L.golden++;
  return [snd("lift", P), snd(golden ? "golden" : "dark", P), helper ? { status: cap(f.name) + ", saved by Pip." } : tell(L, (golden ? "Golden " : "Too dark, but still good: ") + f.name + ". " + onTray(L, b.food) + " on the counter.")];
}
function basket(L, s) {
  var b = L.base[s], P = SIDE[s].pan, id = L.menu[L.sel], f = food(id);
  if (b) { if (b.stage === "cook") { var left = Math.ceil(cookTime(L, b.food) - b.t); return [snd("notyet", P), tell(L, cap(food(b.food).name) + ", not done yet. About " + left + (left === 1 ? " second." : " seconds."))]; } return lift(L, s); }
  if (!f.cook) return [snd("bad", P, 0.6), tell(L, cap(f.name) + " does not go in the fryer. Press Space to put it in the bag.")];
  L.base[s] = { food: id, t: 0, stage: "cook", n: size(L) };
  return [snd("drop", P), tell(L, cap(f.name) + (size(L) > 1 ? ", " + size(L) + " of them," : ",") + " in the " + SIDE[s].name + " basket.")];
}
function bagIt(L) {
  var id = L.menu[L.sel], f = food(id), t;
  if (count(L.bag) >= 12) return [snd("bad"), tell(L, "The bag is full.")];
  if (f.cook) { t = L.tray[id] || []; if (!t.length) return [snd("bad", 0, 0.6), tell(L, "No " + f.name + " on the counter. Cook some first.")]; t.sort(function (a, b) { return b.q - a.q; }); var x = t.shift(); if (x.q < 2) L.poor = (L.poor || 0) + 1; }
  L.bag[id] = (L.bag[id] || 0) + 1;
  return [snd(f.cook ? "bag" : id === "coffee" ? "pour" : "can"), tell(L, "In the bag: " + list(L.bag) + ".")];
}
function empty(L) {   // everything goes back
  if (!count(L.bag)) return [snd("bad", 0, 0.6), tell(L, "The bag is already empty.")];
  for (var id in L.bag) if (food(id).cook) for (var i = 0; i < L.bag[id]; i++) (L.tray[id] || (L.tray[id] = [])).push({ q: L.poor > 0 ? (L.poor--, 1) : 2, t: 0 });
  L.bag = {}; L.poor = 0; return [snd("bag"), tell(L, "You take everything out of the bag again.")];
}
function hand(L) {
  var c = L.cur, miss = {}, extra = {}, id, ev;
  if (!c) return [snd("bad", 0, 0.6), tell(L, "Nobody is at the window right now.")];
  if (!count(L.bag)) return [snd("bad", 0, 0.6), tell(L, "The bag is empty. " + c.name + " wants " + (c.usual && !c.told ? "the usual" : list(c.order)) + ".")];
  NOD.FOODS.forEach(function (f) { var a = c.order[f.id] || 0, b = L.bag[f.id] || 0; if (a > b) miss[f.id] = a - b; if (b > a) extra[f.id] = b - a; });
  if (count(miss) || count(extra)) {
    c.tries++; c.told = true; L.wrong++; L.last = "That is not right yet.";
    return [snd("bag"), snd("bad", 0, 0.7), say((count(miss) ? "I still need " + list(miss) + "." : "") + (count(miss) && count(extra) ? " And " : "") + (count(extra) ? (count(miss) ? "I" : "Oh, I") + " did not order " + list(extra) + "." : ""), c.role)];
  }
  var pay = price(c.order), part = L.noRush ? 1 : Math.max(0, c.left / patience(L)), full = part > 0.5, tip = Math.round(pay * (full ? 0.5 : part * 0.8));
  if (L.poor) tip = Math.round(tip / 2); if (c.tries) tip = Math.round(tip / 2); if (full && !c.tries) L.fast++;
  if (c.usual && !c.asked && !c.tries) { L.usual++; tip += 3; }
  L.served++; L.money += pay; L.tips += tip; if (c.reg) L.met.push(c.reg); ev = [snd("bag"), snd("cash")];
  L.last = c.name + " pays " + pay + " dollars" + (tip ? ", and a tip of " + tip : "") + ".";
  ev.push(say(L.poor ? rng.pick(["A little dark. But thank you.", "I like it well done. I think."]) : c.bye, c.role), snd(c.walks ? "steps_out" : "car_out", 0.5, 0.7), { status: L.last });
  L.poor = 0; L.bag = {}; L.cur = null; L.gap = 2; return ev;
}
function status(L) {
  var t = [], c = L.cur, tr = {}; ["left", "right"].forEach(function (s) { var b = L.base[s]; t.push(cap(s) + ": " + (b ? food(b.food).name + ", " + stageWord(b) : "empty") + "."); });
  for (var id in L.tray) if (onTray(L, id)) tr[id] = onTray(L, id);
  t.push("On the counter: " + list(tr) + "."); t.push("In the bag: " + list(L.bag) + "."); t.push(c ? c.name + " is at the window." + (L.line.length ? " " + L.line.length + " more in line." : "") : "Nobody at the window.");
  return t.join(" ");
}
function key(L, k) {
  var n = L.menu.length, c = L.cur, f;
  if (L.over) return [];
  if (k === "p") { L.paused = !L.paused; return [{ hush: true }, snd("tick"), note(L, L.paused ? "Paused. Press P to go on." : "Go on.")]; }
  if (L.paused) return [note(L, "Paused. Press P to go on.")];
  if (k === "up" || k === "down" || (k >= "1" && k <= "9" && k.length === 1)) {
    if (k === "up" || k === "down") L.sel = (L.sel + (k === "down" ? 1 : n - 1)) % n; else if (+k <= n) L.sel = +k - 1; else return [snd("bad", 0, 0.5)];
    f = food(L.menu[L.sel]); return [snd("tick", 0, 0.5), note(L, cap(f.name) + (f.cook && onTray(L, f.id) ? ", " + onTray(L, f.id) + " on the counter" : ""))];
  }
  switch (k) {
    case "left": case "right": return basket(L, k);
    case "space": return bagIt(L);
    case "enter": return hand(L);
    case "e": return empty(L);
    case "r": if (!c) return [note(L, "Nobody is at the window right now.")]; if (c.usual) c.asked = true; c.told = true; L.last = c.name + ": " + orderText(c, true); return [{ hush: true }, say(c.usual ? "You know me. " + orderText(c, true) : orderText(c, true), c.role)];
    case "s": return [{ hush: true }, note(L, status(L))];
    case "h": if (L.coon !== null) { L.coon = null; L.shooed = true; return [snd(L.up.horn ? "hoot_tune" : "hoot"), snd("raccoon_run", -0.6), note(L, "The raccoon runs off with nothing. Well done.")]; } return [snd(L.up.horn ? "hoot_tune" : "hoot")];
  }
  return [];
}
// The sounds that go on and on. One for each basket: bubbling, then a bright crackle with a pulse, then a harsh roar.
function loops(L) {
  var w = { amb: null, fryl: null, fryr: null }; if (L.paused) return w;
  var pl = NOD.PLACES.filter(function (p) { return p.id === L.place; })[0]; w.amb = [L.weather === "rain" ? "amb_rain" : L.weather === "fog" ? "amb_harbor" : pl.amb, 0.8];
  if (L.base.left) w.fryl = ["fry_" + L.base.left.stage + "_l", 0.9]; if (L.base.right) w.fryr = ["fry_" + L.base.right.stage + "_r", 0.9];
  return w;
}
var HELP = "This is how the truck works. Up and Down choose a food. Left puts it in the left basket, which you hear in your left ear. Right is the right basket. First you hear deep bubbles. When it turns into a bright crackle with a beat, it is golden. Press the same arrow again to take it out. If it roars, it is burning. Space puts the food that you chose into the bag. Enter hands the bag out of the window. R repeats the order. S tells you where everything is. P is pause.";
// What a good cook would press now, or null. Used by the tests.
function autoKey(L) {
  var c = L.cur, s, b, i, id, need, want; if (L.paused) return "p"; if (L.coon !== null) return "h";
  for (s in L.base) { b = L.base[s]; if (b && b.stage !== "cook") return s; }
  var next = c || L.line[0]; if (!next) return null;
  var goto = function (x) { var d = L.menu.indexOf(x); return d === L.sel ? null : d < 9 ? String(d + 1) : "down"; };
  if (c) { var rest = 0; for (id in L.bag) if (L.bag[id] > (c.order[id] || 0)) return "e";
    for (i = 0; i < L.menu.length; i++) { id = L.menu[i]; need = (c.order[id] || 0) - (L.bag[id] || 0); if (need > 0) { rest += need; if (!food(id).cook || onTray(L, id)) return goto(id) || "space"; } }
    if (!rest) return "enter"; }
  for (i = 0; i < L.menu.length; i++) { id = L.menu[i]; if (!food(id).cook) continue; want = (next.order[id] || 0) - (c ? L.bag[id] || 0 : 0) - onTray(L, id); for (s in L.base) if (L.base[s] && L.base[s].food === id) want -= L.base[s].n;
    if (want > 0) { s = !L.base.left ? "left" : !L.base.right ? "right" : null; if (s) return goto(id) || s; } }
  return null;
}
return { rng: rng, makeRng: makeRng, say: say, snd: snd, hash: hash, food: food, cap: cap, list: list, count: count, price: price, night: night, tick: tick, key: key, loops: loops, status: status, cookTime: cookTime, patience: patience, orderText: orderText, autoKey: autoKey, HELP: HELP, LV: LV };
})();
if (typeof module !== "undefined") module.exports = NOK;
