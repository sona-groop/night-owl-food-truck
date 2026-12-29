// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck. Copyright (C) 2026 Carol and Josh (jhdrummer3).
// Plays the whole game without a window: every story to the end, with a careful cook and with clumsy
// ones, and checks every word, sound and page on the way.
// Run: node tests/test_game.js
"use strict";
const path = require("path"), fs = require("fs"), vm = require("vm"), assert = require("assert");
const www = path.join(__dirname, "..", "www");
const FILES = ["people.js", "sounds.js", "kitchen.js", "game.js", "draw.js"];
const { NOD, NOS, NOK, NO, NODR } = vm.runInThisContext(FILES.map(f => fs.readFileSync(path.join(www, f), "utf8").replace(/if \(typeof module[^\n]*/g, "")).join("\n;\n") + "\n;({ NOD, NOS, NOK, NO, NODR })");
let checks = 0; const ok = (x, m) => { checks++; if (!x) assert.fail(m); };
const pen = {}; for (const k of ["rect", "circle", "ring", "line", "poly", "text"]) pen[k] = (...a) => { for (const v of a.flat(3)) if (typeof v === "number") ok(Number.isFinite(v), k + " got " + v); else ok(v !== undefined || k !== "text", k + " got undefined"); };
const roles = new Set(NOD.ROLES.map(r => r.id).concat("help")), sounds = new Set(NOS.SOUND_NAMES);

// ---- The words and the data
const text = s => { ok(typeof s === "string" && s.trim() === s && s.length, "text: " + s); ok(!/undefined|NaN|[^\x20-\x7e]|  /.test(s), "odd character in: " + s); };
const deep = x => { if (typeof x === "string") { if (x) text(x); } else if (x && typeof x === "object") Object.values(x).forEach(deep); };
deep(NOD);
for (const r of NOD.REGULARS) { ok(roles.has(r.id) && r.story.length === 6, r.id); for (const c of r.story) ok(c.length === 7 && new Set(c).size === 7, r.id + ": " + c[0]); for (const f in r.usual) ok(NOK.food(f).night === 1, r.id + "'s usual is there from the first night"); }
for (const s of NOD.STRANGERS) ok(roles.has(s[0]) && s.length === 4, s[1]); for (const t of NOD.PARTY) ok(roles.has(t[0]), t[0]);
for (const p of NOD.PLACES) ok(NOS.LOOPS.includes(p.amb), p.amb); for (const g of NOS.GUIDE) ok(sounds.has(g[0]), g[0]); for (const l of NOS.LOOPS) ok(sounds.has(l), l);
ok(NOK.list({ fries: 2, chicken: 1, cola: 1 }) === "two fries, one chicken, and one cola", NOK.list({ fries: 2, chicken: 1, cola: 1 })); ok(NOK.list({ fries: 1, cola: 1 }) === "one fries and one cola", "two things");

// ---- The three fryer sounds cannot be mixed up, and each is in its own ear
const bright = n => { const b = NOS.make(n), x = /_l$/.test(n) ? b.l : b.r, y = /_l$/.test(n) ? b.r : b.l; let e = 0, d = 0, o = 0; for (let i = 1; i < x.length; i++) { e += x[i] * x[i]; d += (x[i] - x[i - 1]) ** 2; o += y[i] * y[i]; } ok(e > o * 20, n + " is in one ear"); return { hz: Math.sqrt(d / e) * NOS.RATE / (2 * Math.PI), loud: Math.sqrt(e / x.length) }; };
for (const s of ["l", "r"]) { const c = bright("fry_cook_" + s), r = bright("fry_ready_" + s), b = bright("fry_burn_" + s); ok(r.hz > c.hz * 4, "golden is much brighter than cooking: " + r.hz + " " + c.hz); ok(b.hz < r.hz / 2 && b.loud > c.loud * 1.2 && b.loud > r.loud * 1.2, "burning is rough and loud"); if (s === "l") console.log("Fryer brightness, cooking " + Math.round(c.hz) + ", golden " + Math.round(r.hz) + ", burning " + Math.round(b.hz) + " Hz."); }

// ---- A player
let G, spoken = 0, clock = Date.UTC(2026, 11, 29, 18), lastSeen;
const said = new Set(), plat = { name: "test", now: () => clock, canQuit: true, speakMenusOption: true, piper: true };
function take(evs) {
  ok(Array.isArray(evs), "events");
  for (const e of evs) {
    if (e.say !== undefined) { spoken++; said.add(e.say); ok(e.say && !/undefined|NaN|\bnull\b|\[object|  |\{/.test(e.say), "said: " + e.say); ok(roles.has(e.who), "who: " + e.who); ok(!/[.!?:] ?\./.test(e.say), "two stops: " + e.say); }
    if (e.status !== undefined) ok(e.status && !/undefined|NaN/.test(e.status), "status: " + e.status);
    for (const k of ["sound", "music"]) if (e[k]) ok(sounds.has(e[k]), k + " " + e[k]);
    if (e.loop) ok(["amb", "fryl", "fryr"].includes(e.loop) && (e.name === null || NOS.LOOPS.includes(e.name)), "loop " + e.name);
    if (e.away) for (const j of e.away) { ok(j.at > clock, "in the future"); ok(!/undefined|\{|NaN/.test(j.text), j.text); }
  }
  const key = G.pv + "|" + (G.live ? Math.floor(G.live.t) : ""); if (key === lastSeen) return evs; lastSeen = key;
  const v = NO.view(G);
  ok(v.title && !/undefined|NaN/.test(v.title), "title " + v.title); ok(v.id !== "none", "a real page, not " + JSON.stringify(G.page)); ok(v.items.some(i => i.t === "button"), "a button on " + v.id);
  const keys = v.items.filter(i => i.key).map(i => i.key); ok(new Set(keys).size === keys.length, "one key twice on " + v.id + " " + v.title + ": " + keys);
  ok(v.items.filter(i => i.main).length <= 1, "one main button on " + v.id);
  for (const i of v.items) { const t = i.label || i.text; ok(t && !/undefined|NaN|\[object|[.!?:] ?\.(?!\.)/.test(t), v.id + ": " + t); }
  for (const l of v.lines) ok(l && !/undefined|NaN/.test(l), v.id + ": " + l);
  if (v.scene) { NODR.scene(pen, v.scene, 900, 480, false); NODR.scene(pen, v.scene, 900, 240, true); }
  return evs;
}
const act = (a, v, vals) => take(NO.act(G, a, v, vals)), key = k => { const e = NO.key(G, k); if (e) take(e); return e; };
const reload = () => { G = NO.newGame(JSON.parse(JSON.stringify(G.store)), G.plat); take(NO.start(G)); if (!G.P) { act("signin:" + G.store.current); act("pinok", null, { pin: "12" }); } };
let nights = 0, seconds = 0, lost = 0, burnt = 0;
function cook(skill, leave) {
  let n = 0, react = 0, talk = 0; let L = G.live;
  if (skill === 1 && !G.P.badges.both) { key("1"); key("left"); key("right"); for (let i = 0; i < 1200 && !L.both; i++) take(NO.tick(G, 0.05, false)); ok(L.both, "both baskets golden at once"); }
  while (G.live) {
    ok(n++ < 200000, "the night ends: " + JSON.stringify(L)); const e = take(NO.tick(G, 0.05, talk > 0)); talk = Math.max(0, talk - 0.05); if (e.some(x => x.say && x.who !== "help")) talk = 2.5; if (!G.live) break;
    react += 0.05; if (react < (skill === 1 ? 0.35 : 0.7)) continue; react = 0;
    if (leave && Math.random() < 0.004) { key("escape"); ok(G.page.id === "home" && G.P.night, "a break in the middle"); reload(); act("resume"); L = G.live; ok(L, "back in the kitchen"); continue; }
    let k = NOK.autoKey(L); if (Math.random() > skill) k = NOK.rng.pick(["up", "down", "left", "right", "space", "enter", "r", "s", "e", "h", "p", "1", "3", "9", null, null]);
    if (k) key(k); if (Math.random() > skill && Math.random() < 0.02) for (let i = 0; i < 900 && G.live; i++) NO.tick(G, 0.05, false);   // asleep for 45 seconds
  }
  nights++; seconds += L.t; lost += L.lost; burnt += L.burnt; ok(L.served + L.lost === L.cars.length, "everybody was at the window");
}
function night(skill, leave) {
  const P0 = G.P.nights, m0 = G.P.money; act("night"); if (G.page.id === "place") act("open:" + NOK.rng.pick(NOD.PLACES.filter(p => p.night <= G.P.nights + 1)).id);
  ok(G.live, "the window is open"); cook(skill, leave); ok(G.P.nights === P0 + 1 && !G.P.night, "one more night"); ok(G.P.money >= m0, "never less money");
  talkOn(skill, leave);
}
function talkOn(skill, leave) { let g = 0; while (G.P.node) { ok(g++ < 20, "the talking ends"); act("again"); if (leave && Math.random() < 0.3) { act("home"); reload(); act("resume"); } const o = G.P.node.opts; act("do:" + (Math.random() < skill && o.find(x => x[1] === "reply:1") || NOK.rng.pick(o))[1]); } ok(G.page.id === "home", "home"); }
function fresh(name, set) { G = NO.newGame(null, plat); Object.assign(G.S, set || {}); take(NO.start(G)); act("newplayer"); act("create", null, { name: "" }); ok(G.page.note, "a name is needed"); act("create", null, { name, pin: "12" }); ok(G.P && G.P.name === name, "made"); }

// ---- One careful cook does everything there is
fresh("Careful Carla", { level: "normal" });
const usualHeard = () => [...said].some(s => /^The usual, please/.test(s) || / The usual, please/.test(s)); let s = 0;
while (!G.P.party || NOD.BADGES.some(b => !G.P.badges[b[0]] && b[0] !== "helper")) {
  ok(s++ < 90, "everything can be finished: " + NOD.BADGES.filter(b => !G.P.badges[b[0]]).map(b => b[0]) + " " + NO.finished(G.P)); night(1, s % 4 === 0);
  if (s % 3 === 0) { act("shop"); for (const it of NOD.SHOP) while ((G.P.up[it[0]] || 0) < it[2].length && G.P.money >= it[2][G.P.up[it[0]] || 0] + (s > 20 ? 0 : 500)) act("buy:" + it[0]); if (s < 12 && G.P.money > 60) act("buy:timer"); act("home"); }
}
ok(usualHeard(), "somebody asked for the usual"); ok(NO.finished(G.P) === 5 && G.P.party, "all five stories end, and the party comes");
console.log("Carla finished everything in " + s + " nights, " + G.P.served + " bags, " + G.P.earned + " dollars, " + NO.rank(G.P) + "."); ok(!G.P.lost, "a careful cook loses nobody: " + G.P.lost);
act("party"); talkOn(1);

// ---- Pip runs the truck while the game is closed
{ const P = G.P, m = P.money, sv = P.awayServed; act("askaway"); const e = act("away"); ok(e.some(x => x.quit), "the game closes"); const jobs = e.find(x => x.away).away; ok(jobs.length === NO.AWAY_MOST, "a notification for each"); ok(new Set(jobs.map(j => j.text)).size > 5, "different ones");
  clock += NO.AWAY_EVERY * 3 + 1000; reload(); ok(!G.P.away && G.P.awayServed === sv + 3, "three customers"); const want = jobs.slice(0, 3).reduce((a, j) => a + +/(\d+) dollars?\.$/.exec(j.text)[1], 0); ok(G.P.money === m + want, "the pay is what the notifications said"); ok(G.P.badges.helper, "badge");
  act("away"); clock += 1e10; reload(); ok(G.P.awayServed === sv + 3 + NO.AWAY_MOST, "never more than 8 hours"); act("away"); clock -= 1e6; reload(); ok(G.P.awayServed === sv + 27, "a clock that goes back pays nothing"); clock += 1e6;
  act("set:notify", false); ok(act("away").find(x => "away" in x).away === null, "no notifications"); act("collect"); ok(G.page.id === "home", "back"); act("set:notify", true);
  G.plat.canQuit = false; act("away"); ok(G.page.id === "away", "wait page"); act("shop"); ok(!G.P.away, "opening anything ends Pip's shift"); G.plat.canQuit = true; }

// ---- Every page and setting
for (const a of ["home", "shop", "practice", "sounds", "how", "book", "badges", "folks", "story:walt", "menu", "settings", "help", "askaway", "save", "night"]) act(a); act("home");
act("sounds"); NOS.GUIDE.forEach((_, i) => act("hear:" + i)); for (const lv of ["easy", "normal", "hard"]) { act("level", lv); act("pcook"); while (G.live) { take(NO.tick(G, 0.05, false)); const k = G.live && NOK.autoKey(G.live); if (k) key(k); } ok(G.page.id === "practice", "back to practice"); }
for (const k of ["f1", "f2", "f2", "f3", "f3", "f4", "f4", "escape", "escape"]) key(k);
for (const r of NOD.ROLES) act("voice:" + r.id, "en_US-joe-medium"); act("setn:volume", "70"); act("setn:voiceRate", "1.3"); for (const k of ["noRush", "notify", "sounds", "ambience", "music", "voicesOn", "pictures", "large", "contrast"]) { const was = G.S[k]; act("set:" + k, !was); ok(G.S[k] === !was, k); act("set:" + k, was); }

// ---- The kitchen, step by step
{ const L = NOK.night({ cars: [{ name: "Bo", role: "man", order: { fries: 1, cola: 1 }, hi: "Hi.", bye: "Bye.", walks: true }], menu: ["fries", "chicken", "rings", "cola"], level: "normal", practice: true }), go = (sec, busy) => { let l = []; for (let i = 0; i < sec * 20; i++) l = l.concat(NOK.tick(L, 0.05, busy)); return l; }, K = k => NOK.key(L, k);
  ok(go(5, true).every(e => !e.say), "nobody orders while somebody talks"); ok(go(3).some(e => /fries and one cola, please/.test(e.say || "")), "the order"); K("4"); ok(K("left").some(e => e.sound === "bad"), "no cola in the fryer"); K("1"); K("left"); ok(L.base.left && L.base.left.stage === "cook", "cooking"); go(4); ok(K("left").some(e => e.sound === "notyet") && L.base.left, "not done yet"); go(9); ok(L.base.left.stage === "ready", "golden"); K("left"); ok(L.tray.fries.length === 1 && L.golden === 1, "on the counter"); K("space"); ok(K("enter").some(e => /still need one cola/.test(e.say || "")), "what is missing"); K("4"); K("space"); K("space"); ok(K("enter").some(e => /did not order one cola/.test(e.say || "")), "what is too much"); K("e"); ok(L.tray.fries.length === 1 && !NOK.count(L.bag), "emptied"); K("space"); K("1"); K("space"); K("p"); const t = L.t; go(3); ok(L.t === t, "paused"); K("p"); K("enter"); ok(L.served === 1 && L.wrong === 2 && L.money === 5, "paid"); K("right"); go(60); ok(L.over, "over"); }
{ const L = NOK.night({ cars: [{ name: "Bo", role: "man", order: { fries: 1 }, hi: "", bye: "Bye." }], menu: ["fries"], level: "normal", practice: true }); let l = []; NOK.key(L, "right"); for (let i = 0; i < 3000 && !L.over; i++) l = l.concat(NOK.tick(L, 0.05, false)); ok(L.burnt === 1 && l.some(e => e.sound === "smoke" && e.pan > 0), "it burns up, on the right"); ok(L.lost === 1 && L.over, "and the customer leaves"); }
{ const L = NOK.night({ cars: [{ name: "Bo", role: "man", order: { fries: 1 }, hi: "", bye: "Bye." }], menu: ["fries"], level: "hard", noRush: true }); NOK.key(L, "right"); for (let i = 0; i < 20000; i++) NOK.tick(L, 0.05, false); ok(L.base.right.stage === "ready" && L.cur && !L.over, "No rush: nothing burns, and nobody leaves"); }

// ---- PIN, two players, removing one, and a broken save
act("signout"); ok(G.page.id === "signin", "signed out"); const cid = Object.keys(G.store.players)[0];
act("signin:" + cid); ok(G.page.id === "pin", "asks for the PIN"); act("pinok", null, { pin: "99" }); ok(!G.P, "a wrong PIN stays out"); act("pinok", null, { pin: "12" }); ok(G.P, "the right PIN gets in");
act("signout"); act("newplayer"); act("create", null, { name: "careful carla" }); ok(!G.P, "no two with one name"); act("create", null, { name: "Bo" }); ok(G.P.name === "Bo", "a second cook");
act("removeplayers"); act("askremove:" + cid); act("doremove", null, { pin: "1" }); ok(G.store.players[cid], "removing needs the PIN too"); act("doremove", null, { pin: "12" }); ok(!G.store.players[cid], "removed");
for (const bad of [null, 5, {}, { players: { x: { name: "Old" }, y: null }, settings: { volume: "loud", level: "?" } }]) { G = NO.newGame(bad, plat); take(NO.start(G)); ok(typeof G.S.volume === "number", "a broken save is mended"); }
G = NO.newGame({ players: { x: { id: "x", name: "Old", night: {}, node: {}, seen: "?" } }, current: "x" }, plat); take(NO.start(G)); night(1);

// ---- Clumsy cooks, on every level, always get to the end
for (const [level, noRush] of [["easy", false], ["easy", true], ["normal", false], ["normal", true], ["hard", false], ["hard", true]]) { fresh("Clumsy", { level, noRush, sounds: level !== "hard", voicesOn: level !== "normal" }); const l0 = lost, b0 = burnt; for (let i = 0; i < 10; i++) night(0.85, i % 3 === 0); if (noRush) ok(lost === l0 && burnt === b0, "No rush loses nothing"); if (level === "easy") ok(lost === l0, "nobody drives away when relaxed"); }
console.log("GAME OK: " + checks + " checks, " + nights + " nights of " + Math.round(seconds / nights) + " seconds, " + lost + " customers lost and " + burnt + " baskets burned by clumsy cooks, " + spoken + " lines spoken, " + said.size + " different ones.");
