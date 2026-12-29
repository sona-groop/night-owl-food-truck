// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck: the heart of the game. Signing in, saving, the nights, the regulars and their
// stories, the shop, Pip's shift while the game is closed, badges and settings. The Linux, Windows and
// Android apps all use this same file, and draw its pages the same way: every page is a list of items.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
//
// The apps call:
//   NO.newGame(store, platform)  -> G         store is the saved JSON (or null)
//   NO.start(G)                  -> events
//   NO.view(G)                   -> the page: { id, title, lines, items, back, live, scene }
//   NO.act(G, act, value, values)-> events    a button, a choice or a check box
//   NO.key(G, key)               -> events or null (a key the page does not use)
//   NO.tick(G, seconds, busy)    -> events    only while view(G).live; busy: voices still talking
// Events: { sound, pan, vol }  { say, who, urgent }  { status }  { music }  { hush }  { quit }
//   { loop: "amb", "fryl" or "fryr", name, level }   (name null: that loop stops)
//   { away: [{ at, text }] }   what to notify while the game is closed (null: nothing any more)
// G.pv changes whenever the page changes.
"use strict";
var NO = (function () {
var VERSION = "1.0.0", NAME = "Night Owl Food Truck", D = NOD, K = NOK, rng = K.rng, say = K.say, snd = K.snd, hash = K.hash, cap = K.cap;
var AWAY_EVERY = 20 * 60 * 1000, AWAY_MOST = 24;   // one customer every 20 minutes, for 8 hours
function help(t) { return { say: t, who: "help", urgent: true }; }
function low(s) { if (/^(I|[A-Z]{2,})\b/.test(s)) return s; return s.charAt(0).toLowerCase() + s.slice(1); }
function count(n, one, many) { return n + " " + (n === 1 ? one : many || one + "s"); }
function money(n) { return count(n, "dollar"); }
function by(list, id) { return list.filter(function (x) { return (x.id || x[0]) === id; })[0]; }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function now(G) { return G.plat.now ? G.plat.now() : Date.now(); }
function today(G) { var d = new Date(now(G)); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

// ---- Players and settings ---------------------------------------------------------------------------------------
var LEVELS = { easy: "Relaxed: food stays golden for a long time, and nobody drives away", normal: "Normal", hard: "Busy: everything is faster" };
var DEFAULTS = { level: "easy", noRush: false, notify: true, speech: true, speakMenus: null, voicesOn: true, voiceKind: "piper", voices: {}, phoneVoices: {}, voiceRate: 1, rate: 1,
  sounds: true, volume: 85, ambience: true, ambVolume: 40, music: true, pictures: true, large: false, contrast: false };
function copy(x) { return JSON.parse(JSON.stringify(x)); }
function fillSettings(s) {
  s = s && typeof s === "object" ? s : {};
  for (var k in DEFAULTS) if (!(k in s) || (DEFAULTS[k] !== null && typeof s[k] !== typeof DEFAULTS[k])) s[k] = copy(DEFAULTS[k]);
  if (!LEVELS[s.level]) s.level = "easy";
  if (["piper", "reader", "system"].indexOf(s.voiceKind) < 0) s.voiceKind = "piper";
  D.ROLES.forEach(function (r) { if (!s.voices[r.id]) s.voices[r.id] = r.voice; });
  return s;
}
function newPlayer(name, pin) {
  var id = "p" + Date.now().toString(36) + Math.floor(rng() * 1e6).toString(36);
  return { id: id, name: name, pin: pin ? hash(id + pin) : 0, money: 15, earned: 0, nights: 0, served: 0, lost: 0, golden: 0, burnt: 0, fast: 0, up: {}, badges: {}, folk: {}, places: {}, seen: [], party: "", awayServed: 0,
    place: "corner", night: null, node: null, chats: [], away: null, made: Date.now() };
}
function fixPlayer(p) {
  p = p && typeof p === "object" ? p : {}; var d = newPlayer(p.name || "Cook", "");
  for (var k in d) if (!(k in p) || (d[k] !== null && (typeof p[k] !== typeof d[k] || Array.isArray(p[k]) !== Array.isArray(d[k])))) p[k] = d[k];
  if (p.night && (!p.night.cars || !p.night.base || !p.night.menu)) p.night = null; if (p.node && !p.node.opts) p.node = null; return p;
}
function newGame(store, plat) {
  store = store && typeof store === "object" ? store : {};
  store.settings = fillSettings(store.settings);
  store.players = store.players && typeof store.players === "object" ? store.players : {};
  for (var id in store.players) { store.players[id] = fixPlayer(store.players[id]); store.players[id].id = id; }
  plat = plat || {};
  if (store.settings.speakMenus === null) store.settings.speakMenus = !!plat.speakMenus;
  return { store: store, S: store.settings, plat: plat, P: null, page: { id: "signin" }, pv: 1, live: null, dirty: false, sent: {}, news: [], since: 0 };
}
function dirty(G) { G.dirty = true; }
function rank(P) { var r = D.RANKS[0][1]; D.RANKS.forEach(function (x) { if (P.served >= x[0]) r = x[1]; }); return r; }
function badge(G, id) {
  if (G.P.badges[id]) return [];
  var b = by(D.BADGES, id); G.P.badges[id] = today(G); dirty(G);
  G.news.push("You earned a badge: " + b[1] + "."); return [snd("badge"), say("You earned a badge: " + b[1] + "!")];
}
function earn(G, n) { var P = G.P; P.money += n; P.earned += n; dirty(G); return P.money >= 500 ? badge(G, "rich") : []; }
function news(G) { var n = G.news; G.news = []; return n; }
function folk(P, id) { return P.folk[id] || (P.folk[id] = { n: 0, h: 0, visits: 0 }); }
function hearts(P) { var n = 0; for (var k in P.folk) n += P.folk[k].h; return n; }
function finished(P) { return D.REGULARS.filter(function (r) { return P.folk[r.id] && P.folk[r.id].n >= r.story.length; }).length; }
function menuOf(P) { return D.FOODS.filter(function (f) { return f.night <= P.nights + 1; }).map(function (f) { return f.id; }); }
function placesOf(P) { return D.PLACES.filter(function (p) { return p.night <= P.nights + 1; }); }

// ---- Pages --------------------------------------------------------------------------------------------------------
function go(G, id, extra) { G.page = Object.assign({ id: id }, extra || {}); G.pv++; G.live = null; return []; }
function B(label, act, key, main, desc) {   // the letter or number of a button is always said first
  if (key && key.length === 1 && label.toUpperCase().indexOf(key.toUpperCase() + ". ") !== 0) label = key.toUpperCase() + ". " + label;
  return { t: "button", label: label, act: act, key: key || null, main: !!main, desc: desc || null }; }
function X(s) { return { t: "text", text: s }; }
function locked(t) { return [snd("bad"), help(t)]; }
function start(G) {
  var cur = G.store.current && G.store.players[G.store.current];
  if (cur && !cur.pin) { G.P = cur; return arrive(G, "Welcome back, " + cur.name + "."); }
  return signin(G);
}
function signin(G, note) {
  G.P = null; go(G, "signin", { note: note || "" }); var n = Object.keys(G.store.players).length;
  return [{ hush: true }, { music: "theme" }, say((note ? note + " " : "") + "Welcome to the Night Owl Food Truck. " + (n ? "Who is cooking tonight? Choose your name, or sign up as a new cook." : "Sign up as a new cook to begin."))];
}
// Coming back: if Pip ran the truck, the pay is waiting.
function arrive(G, hi) { return G.P.away ? collect(G, hi) : home(G, hi); }
function home(G, note) {
  var P = G.P; go(G, "home", { note: note || "", news: news(G) });
  return [{ hush: true }, { music: null }, say((note ? note + " " : "") + "You have " + money(P.money) + "." + (P.night ? " Your night is waiting for you." : P.node ? " Somebody is still at your window." : " Night " + (P.nights + 1) + " is next."))];
}
function hello(G) {
  return [say("You found the keys! I am Pip. I wash the pans, and I talk a lot. This truck is the Night Owl. It opens when everybody else closes.", "pip"),
    say("Two fryer baskets. One is in your left ear, and one is in your right ear. You will hear when the food is golden. I will tell you all about it when we open.", "pip"), say("Press N, and we open the window.", "pip")];
}
function view(G) { var v = view2(G); v.scene = scene(G, v); return v; }
function view2(G) {
  var p = G.page, P = G.P, items = [], ids = Object.keys(G.store.players);
  switch (p.id) {
    case "signin":
      ids.forEach(function (id) { var x = G.store.players[id]; items.push(B("Sign in as " + x.name + ", " + rank(x) + (x.pin ? ", with a PIN" : ""), "signin:" + id, null, !items.length)); });
      items.push(B("Sign up as a new cook", "newplayer", "n", !items.length));
      if (ids.length) items.push(B("Remove a cook", "removeplayers"));
      items.push(B("Settings", "settings", "s"), B("Help", "help", "h")); if (G.plat.canQuit) items.push(B("Quit", "quit", "q"));
      return { id: "signin", title: "Night Owl Food Truck: sign in", lines: [p.note || "", "Two fryers, one window, and the whole night. Your progress is saved on this device under your name."].filter(Boolean), items: items };
    case "pin": { var x = G.store.players[p.who];
      return { id: "pin", title: "Sign in as " + x.name, lines: [p.note || "Type your PIN, then press Enter."], items: [{ t: "entry", id: "pin", label: "PIN", secret: true, submit: "pinok" }, B("Sign in", "pinok", null, true), B("Back", "signinpage")], back: "signinpage" }; }
    case "newplayer":
      return { id: "newplayer", title: "New cook", lines: [p.note || "What is your name? A PIN is not needed, but with one, nobody else can play as you."],
        items: [{ t: "entry", id: "name", label: "Your name", submit: "create" }, { t: "entry", id: "pin", label: "PIN (you may leave it empty)", secret: true, submit: "create" }, B("Get the keys to the truck", "create", null, true), B("Back", "signinpage")], back: "signinpage" };
    case "remove":
      ids.forEach(function (id) { items.push(B("Remove " + G.store.players[id].name, "askremove:" + id)); }); items.push(B("Back", "signinpage", null, true));
      return { id: "remove", title: "Remove a cook", lines: ["Everything that cook has done will be deleted."], items: items, back: "signinpage" };
    case "askremove": { var y = G.store.players[p.who];
      return { id: "askremove", title: "Remove " + y.name + "?", lines: ["This cannot be undone."].concat(p.note ? [p.note] : []), items: (y.pin ? [{ t: "entry", id: "pin", label: "PIN of " + y.name, secret: true, submit: "doremove" }] : []).concat([B("No, keep " + y.name, "removeplayers", null, true), B("Yes, remove " + y.name, "doremove")]), back: "removeplayers" }; }
    case "home": return homeView(G);
    case "place": return { id: "place", title: "Where do you park tonight?", lines: [], items: placesOf(P).map(function (q, i) { return B(q.name + ". " + q.about, "open:" + q.id, String(i + 1), q.id === P.place || (!i && !by(placesOf(P), P.place))); }).concat(D.PLACES.filter(function (q) { return q.night > P.nights + 1; }).map(function (q) { return X(q.name + " opens on night " + q.night + "."); }), [B("Back", "home", "b")]), back: "home" };
    case "live": return liveView(G);
    case "node": return nodeView(G);
    case "shop": return { id: "shop", title: "The shop", lines: [p.note || "", "You have " + money(P.money) + "."].filter(Boolean), items: D.SHOP.map(function (s, i) {
      var l = P.up[s[0]] || 0, m = s[2].length; return B(s[1] + (m > 1 && l ? ", level " + l + " of " + m : "") + ": " + (l >= m ? (m > 1 ? "the best there is" : "you have it") : money(s[2][l]) + (m > 1 ? " for level " + (l + 1) : "")) + ". " + s[3], "buy:" + s[0], String(i + 1), !i); }).concat([B("Back", "home", "b")]), back: "home" };
    case "practice": return { id: "practice", title: "Practice", lines: ["Nothing counts here. No money, and no hurry."], items: [B("Learn the sounds", "sounds", "1", true), B("Cook for two practice customers", "pcook", "2"), B("How the truck works", "how", "3"), B("Back", "home", "b")], back: "home" };
    case "sounds": return { id: "sounds", title: "Learn the sounds", lines: ["Press one to hear it."], items: NOS.GUIDE.map(function (g, i) { return B(g[1], "hear:" + i, null, !i); }).concat([B("Back", "practice", "b")]), back: "practice" };
    case "askaway": return { id: "askaway", title: "Let Pip run the truck", lines: ["You can close the game, and Pip keeps serving. One customer comes about every 20 minutes, for up to 8 hours. When you come back, the pay is waiting for you.", G.S.notify && !/^web$/.test(G.plat.name) ? "You get a short notification for each customer. You can turn that off in Settings." : ""].filter(Boolean),
      items: [B(G.plat.canQuit ? "Yes, start Pip's shift and close the game" : "Yes, start Pip's shift", "away", "y", true), B("Not now", "home", "b")], back: "home" };
    case "away": return { id: "away", title: "Pip is running the truck", lines: ["You can close the game now. Pip can do this. Probably."], items: [B("I am back. Collect the pay", "collect", "c", true)] };
    case "book": return { id: "book", title: "Your notebook", lines: [P.name + ", " + rank(P) + ". " + count(P.nights, "night") + " done. " + count(P.served, "bag") + " handed out. " + money(P.earned) + " earned in all.", count(P.golden, "golden basket") + ", and " + count(P.burnt, "burnt one") + ". Pip served " + count(P.awayServed, "customer") + " without you."],
      items: [B("The regulars and their stories", "folks", "1", true), B("Badges, " + Object.keys(P.badges).length + " of " + D.BADGES.length, "badges", "2"), B("The menu", "menu", "3")].concat(P.party ? [B("Remember the Night of the Owl", "party", "4")] : [], [B("Back", "home", "b")]), back: "home" };
    case "folks": return { id: "folks", title: "The regulars", lines: [count(hearts(P), "heart") + " in all."], items: D.REGULARS.map(function (r) { var f = P.folk[r.id]; if (!f || !f.visits) return X(r.name + " " + r.about + ". You have not met yet."); return f.n ? B(r.name + ", " + count(f.h, "heart") + ". Read the story so far, " + f.n + " of " + r.story.length, "story:" + r.id) : X(r.name + " " + r.about + ". Usual: " + K.list(r.usual) + "."); }).concat([B("Back", "book", "b", true)]), back: "book" };
    case "story": { var r = by(D.REGULARS, p.who), f = folk(P, p.who); return { id: "story", title: "The story of " + r.name, lines: [r.name + " " + r.about + ". Usual: " + K.list(r.usual) + "."], items: r.story.slice(0, f.n).map(function (c, i) { return X((i + 1) + ". " + c[0]); }).concat([B("Back", "folks", "b", true)]), back: "folks" }; }
    case "badges": return { id: "badges", title: "Your badges", lines: [count(Object.keys(P.badges).length, "badge") + " of " + D.BADGES.length + "."], items: D.BADGES.map(function (b) { return X((P.badges[b[0]] ? "Earned: " : "Not yet: ") + b[1] + ". To earn it, " + b[2] + "."); }).concat([B("Back", "book", "b", true)]), back: "book" };
    case "menu": return { id: "menu", title: "The menu", lines: [], items: D.FOODS.map(function (x) { return X(cap(x.name) + ", " + money(x.pay) + ". " + (x.night > P.nights + 1 ? "On the menu from night " + x.night + "." : x.cook ? "It takes about " + Math.round(K.cookTime({ level: G.S.level, up: P.up }, x.id)) + " seconds in the fryer." : "No cooking. It goes right into the bag.")); }).concat([B("Back", "book", "b", true)]), back: "book" };
    case "settings": return settingsView(G);
    case "help": return { id: "help", title: "Help", lines: [], items: helpLines().map(X).concat([B("Back", P ? "home" : "signinpage", "b", true)]), back: P ? "home" : "signinpage" };
  }
  return { id: "none", title: NAME, lines: [], items: [B("Home", P ? "home" : "signinpage", null, true)] };
}
function homeView(G) {
  var P = G.P, p = G.page, lines = [p.note, P.name + ", " + rank(P) + ". You have " + money(P.money) + ". " + count(P.nights, "night") + " done, " + count(Object.keys(P.badges).length, "badge") + "."].concat(p.news || []).filter(Boolean), first;
  first = P.night ? B("Go on with the night, at " + low(by(D.PLACES, P.night.place).name), "resume", "n", true) : P.node ? B("Go on: " + low(P.node.title), "resume", "n", true) : B("Open the window: night " + (P.nights + 1), "night", "n", true);
  return { id: "home", title: "Home", lines: lines, items: [first, B("Practice, and learn the sounds", "practice", "1"), B("The shop: better things for the truck", "shop", "2"), B("Your notebook: regulars, stories, badges and the menu", "book", "3")].concat(P.nights && !P.night && !P.node ? [B("Let Pip run the truck while the game is closed", "askaway", "4")] : [],
    [B("Save now", "save", "v"), B("Settings", "settings", "s"), B("Help", "help", "h"), B("Sign out", "signout", "o")], G.plat.canQuit ? [B("Save and quit", "quit", "q")] : []) };
}
function buy(G, id) {
  var P = G.P, s = by(D.SHOP, id), l = P.up[id] || 0;
  if (!s) return [];
  if (l >= s[2].length) return locked("You already have the best one.");
  if (P.money < s[2][l]) return locked("That costs " + money(s[2][l]) + ". You need " + (s[2][l] - P.money) + " more.");
  P.money -= s[2][l]; P.up[id] = l + 1; dirty(G); G.page.note = "You bought it: " + low(s[1]) + (s[2].length > 1 ? ", level " + (l + 1) : "") + "."; G.pv++;
  return [{ hush: true }, snd("cash"), help(G.page.note + " " + money(P.money) + " left.")].concat(id === "horn" ? [snd("hoot_tune")] : []);
}

// ---- A night ------------------------------------------------------------------------------------------------------------
function fresh(P, l, n) { var out = []; while (out.length < n) { var left = l.filter(function (i) { return P.seen.indexOf(i) < 0 && out.indexOf(i) < 0; }); if (!left.length) { P.seen = []; left = l.filter(function (i) { return out.indexOf(i) < 0; }); } var x = rng.pick(left); out.push(x); P.seen.push(x); } return out; }
function anOrder(P, menu, place, n) {
  var o = {}, pl = by(D.PLACES, place), i, id;
  for (i = 0; i < n; i++) { do { id = pl.like && menu.indexOf(pl.like) >= 0 && rng() < 0.4 ? pl.like : rng.pick(menu); } while ((o[id] || 0) >= 3); o[id] = (o[id] || 0) + 1; }
  if (!menu.some(function (x) { return o[x] && K.food(x).cook; })) o.fries = 1; return o;
}
function makeCars(G, place) {
  var P = G.P, n = P.nights + 1, menu = menuOf(P), many = Math.min(9, 3 + Math.floor(P.nights / 2)) + (P.up.sign || 0), cars = [], regs;
  regs = rng.shuffle(D.REGULARS).sort(function (a, b) { var x = folk(P, a.id), y = folk(P, b.id), dx = x.n >= 6 ? 1 : 0, dy = y.n >= 6 ? 1 : 0; return dx - dy || x.visits - y.visits; }).slice(0, n === 1 ? 1 : 2);
  if (n === 1) regs = [D.REGULARS[0]];
  regs.forEach(function (r) {
    var f = folk(P, r.id), o = copy(r.usual), usual = f.visits >= 2; if (f.visits >= 1 && rng() < 0.3) { var e = rng.pick(menu); o[e] = (o[e] || 0) + 1; usual = false; }
    cars.push({ reg: r.id, name: r.name, role: r.id, order: o, usual: usual, walks: r.id === "otis", hi: f.visits ? (usual ? "" : rng.pick(r.quips)) : "Hello! I am " + r.name + ".", bye: rng.pick(r.bye) });
  });
  fresh(P, D.STRANGERS.map(function (_, i) { return i; }), Math.max(0, many - cars.length)).forEach(function (i) {
    var s = D.STRANGERS[i], big = n === 1 ? 1 : n < 4 ? 1 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * Math.min(5, 1 + n / 3)); cars.push({ name: s[1], role: s[0], order: anOrder(P, menu, place, big), hi: s[2], bye: s[3], walks: /cyclist|student|pianist|tuxedo|writer|player/.test(s[1]) });
  });
  return n === 1 ? cars : rng.shuffle(cars);
}
function openNight(G, place) {
  var P = G.P, S = G.S, pl = by(placesOf(P), place) || D.PLACES[0], w = P.nights ? rng.pick(["clear", "clear", "rain", "fog"]) : "clear", first = !P.nights, L;
  P.place = pl.id; P.places[pl.id] = 1; P.node = null;
  L = P.night = K.night({ cars: makeCars(G, pl.id), menu: menuOf(P), level: S.level, noRush: S.noRush, up: copy(P.up), place: pl.id, weather: w, raccoon: P.nights >= 2 && rng() < 0.6 ? 45 + rng() * 60 : 0 });
  var newOnes = D.FOODS.filter(function (f) { return f.night === P.nights + 1 && f.night > 1; }); dirty(G); G.live = null; go(G, "live"); G.live = L;
  return [{ hush: true }, { music: null }, snd("shutter"), say("Night " + (P.nights + 1) + ", at " + low(pl.name) + ". " + D.WEATHER[w] + " " + count(L.cars.length, "customer") + " tonight." + (newOnes.length ? " New on the menu: " + newOnes.map(function (f) { return f.name; }).join(" and ") + "." : ""))]
    .concat(first ? [say(K.HELP, "pip"), say("The number keys choose a food, too. Fries are 1. Here comes the first one!", "pip")] : [], D.PLACES.every(function (q) { return P.places[q.id]; }) ? badge(G, "places") : []);
}
function closeNight(G, L) {
  var P = G.P, ev = [], was = rank(P), t, i; G.live = null; P.night = null; P.nights++; P.served += L.served; P.lost += L.lost; P.golden += L.golden; P.burnt += L.burnt; P.fast += L.fast;
  ev = ev.concat(earn(G, L.money + L.tips), badge(G, "night")); if (L.served) ev = ev.concat(badge(G, "first"));
  [["golden10", P.golden >= 10], ["golden100", P.golden >= 100], ["perfect", !L.wrong && !L.lost], ["noburn", !L.burnt && L.served >= 6], ["fast", P.fast >= 10], ["both", L.both], ["usual", L.usual > 0], ["raccoon", L.shooed], ["served50", P.served >= 50], ["served250", P.served >= 250], ["menu", menuOf(P).length === D.FOODS.length]].forEach(function (x) { if (x[1]) ev = ev.concat(badge(G, x[0])); });
  t = "You close the window. " + count(L.served, "customer") + " served, and " + (L.lost ? count(L.lost, "customer") + " drove away" : "nobody drove away") + ". You earned " + money(L.money + L.tips) + ", and " + money(L.tips) + " of that was tips." + (L.burnt ? " " + count(L.burnt, "basket") + " burned." : "");
  if (rank(P) !== was) { G.news.push("Your new rank: " + rank(P) + "."); }
  D.PLACES.forEach(function (q) { if (q.night === P.nights + 1) G.news.push("A new place to park: " + low(q.name) + "."); });
  D.FOODS.forEach(function (f) { if (f.night === P.nights + 1) G.news.push("New on the menu: " + f.name + "."); });
  L.met.forEach(function (id) { folk(P, id).visits++; }); P.chats = L.met.filter(function (id, i2, a) { return a.indexOf(id) === i2 && folk(P, id).n < by(D.REGULARS, id).story.length; });
  return node(G, { title: "The night is over", who: "", text: [["narrator", t]], opts: [[P.chats.length ? by(D.REGULARS, P.chats[0]).name + " is still here. Lean out of the window" : "Go home", "next"]] }, [{ hush: true }, snd("shutter"), snd("fanfare", 0, 0.7)], ev);
}
// A node is one moment of talking: what is said, and what you can answer. It is saved, so that you can stop anywhere.
function node(G, n, before, after) { var P = G.P; P.node = n; dirty(G); go(G, "node", { news: news(G) }); return (before || []).concat(sayNode(n), after || []); }
function sayNode(n) { return n.text.map(function (t) { return say(t[1], t[0]); }); }
function nodeView(G) {
  var n = G.P.node, items = []; if (!n) return { id: "none", title: NAME, lines: [], items: [B("Home", "home", null, true)] };
  n.text.forEach(function (t) { var r = by(D.ROLES, t[0]); items.push(X((t[0] === "narrator" ? "" : r.name.split(",")[0] + ": ") + t[1])); });
  (G.page.news || []).forEach(function (t) { items.push(X(t)); });
  n.opts.forEach(function (o, i) { items.push(B(o[0], "do:" + o[1], n.opts.length === 1 ? "n" : String(i + 1), !i)); });
  items.push(B("Say it again", "again", "r"), B("Take a break. Your place is kept", "home", "b"));
  return { id: "node" + G.pv, title: n.title, lines: [], items: items, back: "home" };
}
function chat(G) {
  var P = G.P, id = P.chats[0], r = by(D.REGULARS, id), f = r && folk(P, id), c;
  if (!r || f.n >= r.story.length) { P.chats = []; P.node = null; dirty(G); if (finished(P) === D.REGULARS.length && !P.party) return party(G); return home(G); }
  c = r.story[f.n];
  return node(G, { title: r.name + " stays for a minute", who: id, text: [[id, c[0]]], opts: rng.shuffle([1, 3, 5]).map(function (i) { return [c[i], "reply:" + i]; }) }, [{ hush: true }]);
}
function party(G) {
  var P = G.P, again = !!P.party, ev = []; if (!again) { P.party = today(G); ev = badge(G, "party").concat(earn(G, 200)); G.news.push("There are 200 dollars in the pocket of the apron."); }
  return node(G, { title: "The Night of the Owl", who: "party", text: copy(D.PARTY), opts: [["Put on the apron", "next"]] }, [{ hush: true }, { music: "theme_night" }], ev);
}
function doIt(G, tok) {
  var P = G.P, n = P.node; if (!n || G.page.id !== "node" || !n.opts.some(function (o) { return o[1] === tok; })) return [];
  if (tok === "next") return chat(G);
  var i = +tok.slice(6), id = P.chats.shift(), r = by(D.REGULARS, id), f = folk(P, id), c = r.story[f.n], h = i === 1 ? 2 : 1, done, ev = [snd(i === 1 ? "good" : "tick")];
  f.n++; f.h += h; done = f.n >= r.story.length; dirty(G);
  var text = [[id, c[i + 1]], ["narrator", (h === 2 ? "You can feel that this meant something. Two hearts." : "One heart.") + (done ? " You are real friends now." : "")]], more = P.chats[0] || (finished(P) === D.REGULARS.length && !P.party);
  return node(G, { title: "At the window with " + r.name, who: id, text: text, opts: [[P.chats[0] ? by(D.REGULARS, P.chats[0]).name + " is still here, too" : more ? "What is that noise outside?" : "Go home", "next"]] }, [{ hush: true }].concat(ev), done ? badge(G, "friend") : []);
}

// ---- Pip's shift while the game is closed --------------------------------------------------------------------------------
function awayJob(a, i) {
  var r = K.makeRng(a.seed + i * 7919), regular = r() < 0.4, who = regular ? r.pick(D.REGULARS).name : r.pick(D.STRANGERS)[1], menu = a.menu, f = K.food(r.pick(menu)), n = 1 + Math.floor(r() * 3), o = {}; o[f.id] = n;
  return { at: a.start + (i + 1) * AWAY_EVERY, text: cap(r.pick(D.AWAY).replace("{who}", regular ? who : low(who)).replace("{food}", K.list(o))), pay: 2 + n + a.helper * 2 + Math.floor(r() * 3) };
}
function awayJobs(a, t) { var l = [], n = Math.max(0, Math.min(AWAY_MOST, t === undefined ? AWAY_MOST : Math.floor((t - a.start) / AWAY_EVERY))); for (var i = 0; i < n; i++) l.push(awayJob(a, i)); return l; }
function startAway(G) {
  var P = G.P; if (!P.nights || P.night || P.node) return [];
  P.away = { start: now(G), seed: Math.floor(rng() * 1e9), helper: P.up.helper || 0, menu: menuOf(P) }; dirty(G); go(G, "away");
  var ev = [{ hush: true }, { music: null }, { away: G.S.notify ? awayJobs(P.away).map(function (j) { return { at: j.at, text: j.text + " " + money(j.pay) + "." }; }) : null }];
  return G.plat.canQuit ? ev.concat([{ quit: true }]) : ev.concat([say("Go and rest, boss. I have got this. You can close the game now.", "pip")]);
}
function collect(G, hi) {
  var P = G.P, l = P.away ? awayJobs(P.away, now(G)) : [], sum = 0, ev = [], hush = home; l.forEach(function (j) { sum += j.pay; }); P.away = null; P.awayServed += l.length; dirty(G);
  if (l.length) ev = earn(G, sum).concat(badge(G, "helper"));
  var t = l.length ? "While you were away, Pip served " + count(l.length, "customer") + " and earned " + money(sum) + "." : "Pip has not had a customer yet. The first one comes after about 20 minutes.";
  return hush(G, (hi ? hi + " " : "") + t).concat([{ away: null }], l.length ? [snd("cash")] : [], ev);
}

// ---- The live kitchen ---------------------------------------------------------------------------------------------------------------
function tick(G, dt, busy) {
  var L = G.live; if (!L) return []; var ev = K.tick(L, dt, busy);
  if (!L.practice) { G.since += dt; if (G.since > 10) { G.since = 0; dirty(G); } }   // saved every ten seconds
  return L.over ? ev.concat(over(G, L)) : ev;
}
function over(G, L) { if (!L.practice) return closeNight(G, L); go(G, "practice"); return [{ hush: true }, snd("good"), help("Practice is done. " + count(L.golden, "golden basket") + ", and " + count(L.burnt, "burnt one") + ".")]; }
function liveKey(G, k) {
  var L = G.live;
  if (k === "escape") { if (L.practice) { go(G, "practice"); return [{ hush: true }]; } dirty(G); return home(G, "You take a break. Your place is kept."); }
  return K.key(L, k);
}
function resume(G) {
  var P = G.P, L = P.night, c; if (!L) { if (!P.node) return home(G); go(G, "node"); return [{ hush: true }, { music: null }].concat(sayNode(P.node)); }
  L.paused = false; L.noRush = G.S.noRush; L.level = G.S.level; go(G, "live"); G.live = L; c = L.cur;
  return [{ hush: true }, { music: null }, say("The window is open again." + (c ? "" : " Nobody is at the window yet."))].concat(c ? [say(K.orderText(c), c.role)] : []);
}
function practiceCook(G) {
  var cars = [{ name: "Pip", role: "pip", order: { fries: 1 }, hi: "Pretend that I am a customer!", bye: "Perfect! Now, a harder one.", walks: true }, { name: "Pip", role: "pip", order: { chicken: 1, rings: 1, cola: 1 }, hi: "Me again. Use both baskets this time.", bye: "You are a natural!", walks: true }];
  go(G, "live"); G.live = K.night({ cars: cars, menu: menuOf(G.P), level: G.S.level, noRush: true, up: {}, practice: true }); return [{ hush: true }, say(K.HELP, "pip")];
}
function liveView(G) {
  var L = G.live, items = [], k = function (key, label, main) { items.push(B(label, "k:" + key, null, main)); };
  if (!L) return { id: "none", title: NAME, lines: [], items: [B("Home", "home", null, true)] };
  k("up", "Food before (Up)"); k("down", "Next food (Down)", true); k("left", "Left basket (Left)"); k("right", "Right basket (Right)"); k("space", "Put it in the bag (Space)"); k("enter", "Hand out the bag (Enter)"); k("r", "R: the order again"); k("s", "S: where is everything?"); k("e", "E: empty the bag"); k("h", "H: hoot"); k("p", "P: pause"); k("escape", "Take a break (Escape)");
  return { id: "live", title: L.practice ? "Practice" : "Night " + (G.P.nights + 1) + ", at " + low(by(D.PLACES, L.place).name), lines: [], items: items, live: true, back: "home" };
}

// ---- Help and settings ------------------------------------------------------------------------------------------------------------------
function helpLines() {
  return ["Night Owl Food Truck is a game about cooking by ear, and about the people who are awake at night. You can play all of it by ear.",
    "Tab and Shift+Tab move between the buttons. Enter or Space presses one. Most buttons also have a letter or a number, which is said first. Escape goes back.", "On a phone, swipe and double tap with TalkBack, or just touch.",
    "While the window is open, these keys work. Up and Down, or the number keys, choose a food. Left is the left basket, and Right is the right basket: once to put the food in, and again to take it out.",
    "Space puts the food that you chose into the bag. Enter hands the bag out of the window. R repeats the order. S tells you what is in the baskets, on the counter and in the bag. E empties the bag. P is pause. Escape takes a break, and your place is kept.",
    "The left basket is in your left ear, and the right basket is in your right ear. Deep bubbles: still cooking. A bright crackle with a beat: golden. A harsh roar: burning. You can hear all of them in Practice.",
    "Drinks need no cooking. A fast bag with golden food gets the best tip. If something is wrong with the bag, the customer tells you, and you can fix it.",
    "Your five regulars are Mabel, Otis, Rosa, Walt and June. After a few visits, they only say: the usual. R tells you what it is, but if you remember it yourself, you get an extra tip. When the window closes, they may stay for a minute, and their stories go on.",
    "If a raccoon climbs on the counter, press H to hoot at it, before it takes your food.",
    "Too fast? In Settings, choose Relaxed, or turn on No rush. Then nothing burns, and nobody loses patience.",
    "Pip can run the truck while the game is closed. Start that on the home page after your first night. The pay is there when you come back.",
    "Your progress saves by itself, also in the middle of a night. Everything stays on this device. Nothing is sent anywhere.",
    "F1 is help. F2 turns the app voice on and off. F3 turns sounds on and off. F4 turns background sounds on and off.",
    "Hot oil is dangerous. In a real kitchen, never put anything into a fryer without somebody who knows how.",
    "Night Owl Food Truck " + VERSION + ". Copyright (C) 2026 Carol and Josh (jhdrummer3). Free software, GNU AGPL version 3 or later. All people in it are made up."];
}
function settingsView(G) {
  var S = G.S, pl = G.plat, ck = function (label, k) { return { t: "check", label: label, value: S[k], act: "set:" + k }; }, items = [
    { t: "choose", label: "How fast the kitchen is", options: Object.keys(LEVELS).map(function (k) { return [k, LEVELS[k]]; }), value: S.level, act: "level" },
    ck("No rush: nothing burns, and nobody loses patience", "noRush")];
  if (pl.name !== "web") items.push(ck("Notifications while Pip runs the truck", "notify"));
  items.push(ck("The people and the narrator speak", "voicesOn"),
    { t: "choose", label: "Whose voice", options: (pl.piper ? [["piper", "AI voices (Piper), several different ones. Each downloads the first time, about 60 to 120 MB."]] : []).concat([["reader", "Your screen reader's voice"], ["system", pl.name === "android" ? "The phone's voices" : "The computer's voices"]]), value: S.voiceKind === "piper" && !pl.piper ? "system" : S.voiceKind, act: "voicekind" });
  if (pl.piperMissing) items.push(X("The natural AI voices (Piper) are not installed, so your computer's voices are used. Run the Linux installer again to add them."));
  D.ROLES.forEach(function (r) {
    if (pl.piper) items.push({ t: "choose", label: r.name + ": voice", options: D.PIPER_VOICES, value: S.voices[r.id], act: "voice:" + r.id });
    else if (pl.phoneVoices && pl.phoneVoices.length) items.push({ t: "choose", label: r.name + ": voice", options: [["", "The phone's own voice"]].concat(pl.phoneVoices), value: S.phoneVoices[r.id] || "", act: "phonevoice:" + r.id });
  });
  items.push({ t: "choose", label: "How fast they talk", options: [["0.85", "Slow"], ["1", "Normal"], ["1.15", "Fast"], ["1.3", "Very fast"], ["1.6", "Fastest"]], value: String(S.voiceRate), act: "setn:voiceRate" },
    ck("Sound effects, and the fryers", "sounds"), { t: "choose", label: "Sound volume", options: [["50", "Quiet"], ["70", "Medium"], ["85", "Loud"], ["100", "Loudest"]], value: String(S.volume), act: "setn:volume" },
    ck("Background sounds: city, harbor, crickets, rain", "ambience"), { t: "choose", label: "Background volume", options: [["20", "Quiet"], ["40", "Medium"], ["60", "Loud"]], value: String(S.ambVolume), act: "setn:ambVolume" },
    ck("Music", "music"), ck("App voice reads short messages and menus (turn off if your screen reader does)", "speech"));
  if (pl.speakMenusOption) items.push(ck("Read buttons aloud as I move", "speakMenus"));
  items.push(ck("Show the pictures", "pictures"), ck("Large text", "large"), ck("High contrast", "contrast"), B("Back", G.P ? "home" : "signinpage", null, true));
  return { id: "settings", title: "Settings", lines: ["Changes are saved by themselves."], items: items, back: G.P ? "home" : "signinpage" };
}

// ---- What a button does -----------------------------------------------------------------------------------------------------------------
function act2(G, a, value, values) {
  var i = a.indexOf(":"), cmd = i < 0 ? a : a.slice(0, i), arg = i < 0 ? "" : a.slice(i + 1), P = G.P, S = G.S, H = { hush: true }; values = values || {};
  switch (cmd) {
    case "signinpage": return signin(G);
    case "signout": dirty(G); G.store.current = null; return signin(G, "Signed out. Your progress is saved.");
    case "signin": { var x = G.store.players[arg]; if (!x) return signin(G); if (x.pin) { go(G, "pin", { who: arg }); return [H, { music: null }, help("Type your PIN, " + x.name + ".")]; } return signedIn(G, x); }
    case "pinok": { var y = G.store.players[G.page.who]; if (!y) return signin(G); if (hash(y.id + String(values.pin || "").trim()) === y.pin) return signedIn(G, y); go(G, "pin", { who: y.id, note: "That PIN is not right. Try again." }); return locked("That PIN is not right. Try again."); }
    case "newplayer": go(G, "newplayer"); return [H, { music: null }, help("New cook. Type your name.")];
    case "create": {
      var nm = String(values.name || "").trim().slice(0, 30), bad = !nm ? "Please type your name first." : Object.keys(G.store.players).some(function (k) { return G.store.players[k].name.toLowerCase() === nm.toLowerCase(); }) ? "There is already a cook with that name. Choose another." : "";
      if (bad) { go(G, "newplayer", { note: bad }); return locked(bad); }
      var np = newPlayer(nm, String(values.pin || "").trim()); G.store.players[np.id] = np; G.P = np; G.store.current = np.id; dirty(G);
      home(G, "Welcome, " + nm + "!"); return [H, { music: null }, snd("hoot")].concat(hello(G)); }
    case "removeplayers": go(G, "remove"); return [help("Remove a cook.")];
    case "askremove": if (!G.store.players[arg]) return signin(G); go(G, "askremove", { who: arg }); return [help("Are you sure? This cannot be undone.")];
    case "doremove": { var z = G.store.players[G.page.who]; if (z && z.pin && hash(z.id + String(values.pin || "").trim()) !== z.pin) { go(G, "askremove", { who: z.id, note: "That PIN is not right." }); return locked("That PIN is not right."); } if (z) delete G.store.players[z.id]; if (z && G.store.current === z.id) G.store.current = null; dirty(G); return signin(G, z ? z.name + " was removed." : ""); }
    case "quit": dirty(G); return [{ quit: true }];
    case "help": go(G, "help"); return [H, help("Help. Escape goes back.")];
    case "settings": go(G, "settings"); return [H, help("Settings. Changes are saved by themselves.")];
    case "level": if (LEVELS[value]) S.level = value; dirty(G); return [];
    case "set": if (typeof S[arg] === "boolean") S[arg] = !!value; dirty(G); if (arg === "ambience" || arg === "sounds") G.sent = {}; return (arg === "speech" || arg === "voicesOn") && !value ? [H] : arg === "voicesOn" ? [say("Welcome to the Night Owl Food Truck.")] : arg === "music" && !value ? [{ music: null }] : [];
    case "setn": if (typeof S[arg] === "number" && +value > 0) S[arg] = +value; dirty(G); G.sent = {}; return arg === "volume" ? [snd("hoot")] : arg === "voiceRate" ? [H, say("This is how fast I talk now.")] : [];
    case "voicekind": S.voiceKind = value; dirty(G); return [H, say("This is how we sound now.", "pip")];
    case "voice": S.voices[arg] = value; dirty(G); return [H, say("One fries, please. This is my voice.", arg)];
    case "phonevoice": S.phoneVoices[arg] = value; dirty(G); return [H, say("One fries, please. This is my voice.", arg)];
  }
  if (!P) return signin(G);
  if (P.away && cmd !== "collect") return collect(G);
  switch (cmd) {
    case "home": return G.live ? liveKey(G, "escape") : home(G);
    case "save": dirty(G); return [snd("good"), help("Saved. " + P.name + ", your progress is safe.")];
    case "night": if (P.night || P.node) return resume(G); if (placesOf(P).length < 2) return openNight(G, "corner"); go(G, "place"); return [H, say("Where do you park tonight?")];
    case "open": return P.night || P.node ? resume(G) : openNight(G, arg);
    case "resume": return resume(G);
    case "do": return doIt(G, arg);
    case "again": return P.node && G.page.id === "node" ? [H].concat(sayNode(P.node)) : [];
    case "k": return G.live ? liveKey(G, arg) : [];
    case "shop": go(G, "shop"); return [H, say("The shop. You have " + money(P.money) + ".")];
    case "buy": return G.page.id === "shop" ? buy(G, arg) : [];
    case "practice": go(G, "practice"); return [H, say("Practice. Nothing counts here.")];
    case "sounds": go(G, "sounds"); return [H, help("Press one to hear it.")];
    case "hear": { var g = NOS.GUIDE[+arg]; return g ? [H, Object.assign(snd(g[0], g[2] || 0), { force: true })] : []; }
    case "pcook": return practiceCook(G);
    case "how": return [H, say(K.HELP, "pip")];
    case "askaway": go(G, "askaway"); return [H, say("You can close the game, and I keep serving. When you come back, the pay is waiting for you.", "pip")];
    case "away": return startAway(G);
    case "collect": return collect(G);
    case "book": go(G, "book"); return [H, say("Your notebook.")];
    case "badges": go(G, "badges"); return [H, say("You have " + count(Object.keys(P.badges).length, "badge") + ".")];
    case "folks": go(G, "folks"); return [H, say("The regulars. " + count(hearts(P), "heart") + ".")];
    case "story": if (!by(D.REGULARS, arg)) return []; go(G, "story", { who: arg }); return [H, help("The story of " + by(D.REGULARS, arg).name + ".")];
    case "menu": go(G, "menu"); return [H, help("The menu.")];
    case "party": return P.party && !P.night && !P.node ? party(G) : [];
  }
  return [];
}
function signedIn(G, p) { G.P = p; G.store.current = p.id; dirty(G); return [{ music: null }].concat(arrive(G, "Welcome back, " + p.name + ".")); }
function key2(G, k) {
  var S = G.S;
  if (k === "f1") { if (G.live) return [{ hush: true }, say(K.HELP, "pip")]; return act2(G, "help"); }
  if (k === "f2") { S.speech = !S.speech; dirty(G); return [{ say: S.speech ? "App voice on." : "App voice off.", who: "help", urgent: true, force: true }]; }
  if (k === "f3") { S.sounds = !S.sounds; dirty(G); G.sent = {}; return [help(S.sounds ? "Sounds on." : "Sounds off.")]; }
  if (k === "f4") { S.ambience = !S.ambience; dirty(G); G.sent = {}; return [help(S.ambience ? "Background sounds on." : "Background sounds off.")]; }
  if (G.live) return liveKey(G, k);
  var v = view2(G);
  if (k === "escape") return v.back ? act2(G, v.back) : null;
  for (var i = 0; i < v.items.length; i++) { var it = v.items[i]; if (it.t === "button" && it.key === k) return act2(G, it.act); }
  return null;
}
// The loops that should sound right now: the place and the two fryers. Only changes are sent.
function settle(G, ev) {
  if (!ev) return ev;
  var want = G.live ? K.loops(G.live) : { amb: G.page.id === "node" && G.P ? [by(D.PLACES, G.P.place) ? by(D.PLACES, G.P.place).amb : "amb_city", 0.5] : null };
  ["amb", "fryl", "fryr"].forEach(function (c) { var s = want[c] ? want[c].join() : ""; if ((G.sent[c] || "") !== s || G.sent[c] === undefined) { G.sent[c] = s; ev.push({ loop: c, name: want[c] ? want[c][0] : null, level: want[c] ? want[c][1] : 0 }); } });
  return ev;
}

// ---- The picture: what draw.js shows. Everything in it is also spoken. ----------------------------------------------------------------------
function scene(G) {
  var P = G.P, p = G.page, L = G.live, s = { kind: "truck", place: P ? P.place : "corner", weather: "clear", sign: P && P.up.sign, lights: P && P.up.chair };
  if (/^(signin|home|place|away|askaway|shop)$/.test(p.id)) return s;
  if (p.id === "node" && P.node) { s.kind = P.node.who === "party" ? "party" : P.node.who ? "talk" : "truck"; s.who = P.node.who; return s; }
  if (!L) return null;
  s.kind = "kitchen"; s.place = L.place; s.weather = L.weather; s.last = L.last; s.paused = L.paused; s.coon = L.coon !== null; s.line = L.line.length; s.plant = !!L.up.plant;
  s.cur = L.cur ? { who: L.cur.role, reg: L.cur.reg || "", part: L.noRush ? 1 : Math.max(0, L.cur.left / K.patience(L)) } : null; s.food = K.food(L.menu[L.sel]).name;
  ["left", "right"].forEach(function (x) { var b = L.base[x]; s[x] = b ? { name: K.food(b.food).name, stage: b.stage, k: Math.min(1, b.t / K.cookTime(L, b.food)) } : null; });
  s.bag = K.list(L.bag); s.tray = D.FOODS.filter(function (f) { return (L.tray[f.id] || []).length; }).map(function (f) { return f.name + " " + L.tray[f.id].length; }).join(", "); return s;
}
return { VERSION: VERSION, NAME: NAME, ROLES: D.ROLES, PIPER_VOICES: D.PIPER_VOICES, AWAY_EVERY: AWAY_EVERY, AWAY_MOST: AWAY_MOST, newGame: newGame, view: view, rank: rank, finished: finished,
  start: function (G) { return settle(G, start(G)); }, act: function (G, a, v, vs) { return settle(G, act2(G, a, v, vs)); }, key: function (G, k) { return settle(G, key2(G, k)); }, tick: function (G, dt, busy) { return settle(G, tick(G, dt, busy)); } };
})();
if (typeof module !== "undefined") module.exports = NO;
