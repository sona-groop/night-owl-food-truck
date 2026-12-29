// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck for Windows and Android (and a web browser, with the browser's voices).
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
// The game, the sounds and the pictures are the same files the Linux app uses. This file only
// draws the pages that game.js describes, plays the sounds, and speaks.
"use strict";
const $ = id => document.getElementById(id);
const KEY = "night-owl-food-truck";

// ---- The host: Windows (Electron) or Android give us the AI voices -------------------------------------------
const host = (() => {
  if (window.AppHost) return window.AppHost;
  const n = window.AppNative;
  if (n && n.request) {
    const waiting = {}; let next = 1; const listeners = [];
    window.appReply = (id, ok, data) => { const w = waiting[id]; if (!w) return; delete waiting[id]; let v = data; try { v = JSON.parse(data); } catch (e) { /* text */ } ok ? w.res(v) : w.rej(new Error(String(v))); };
    window.appEvent = data => { let v; try { v = JSON.parse(data); } catch (e) { return; } listeners.forEach(f => f(v)); };
    return { platform: "android", call: (m, a) => new Promise((res, rej) => { const id = next++; waiting[id] = { res, rej }; n.request(id, m, JSON.stringify(a || {})); }), on: f => listeners.push(f), screenReader: () => !!(n.isScreenReaderOn && n.isScreenReaderOn()) };
  }
  return { platform: "web", screenReader: () => false, on: () => {}, call: () => Promise.reject(new Error("not here")) };
})();
const WINDOWS = host.platform === "windows", ANDROID = host.platform === "android", TEST = !!host.test;
let stored = null, firstRun = true;
try { stored = JSON.parse(localStorage.getItem(KEY)); firstRun = !stored; } catch (e) { stored = null; }
const plat = { name: host.platform, voiceChoice: true, piper: WINDOWS, canQuit: WINDOWS, phoneVoices: [] };
const G = NO.newGame(stored, plat), S = G.S;
if (firstRun) S.speech = !host.screenReader();
if (TEST) { S.sounds = false; S.ambience = false; S.speech = false; S.music = false; }
function persist() { G.dirty = false; try { localStorage.setItem(KEY, JSON.stringify(G.store)); } catch (e) { /* full */ } }
host.on(e => { if (e && e.type === "voice") status(e.text); });

// ---- Sound: every effect is made by sounds.js, uncompressed --------------------------------------------------------------
let ac = null; const sbuf = {}, loops = {}; let musicSrc = null;
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: NOS.RATE }); } catch (e) { try { ac = new AudioContext(); } catch (e2) { ac = null; } } } if (ac && ac.state === "suspended") ac.resume(); return ac; }
function toBuffer(b) { const a = audio(); if (!a) return null; const x = a.createBuffer(2, b.l.length, NOS.RATE); x.copyToChannel(b.l, 0); x.copyToChannel(b.r, 1); return x; }
function getBuf(name) { if (!sbuf[name]) sbuf[name] = toBuffer(NOS.make(name)); return sbuf[name]; }
function playBuf(buffer, vol, pan, loop) {
  const a = audio(); if (!a || !buffer) return null;
  const src = a.createBufferSource(); src.buffer = buffer; src.loop = !!loop; const g = a.createGain(); g.gain.value = vol;
  let node = src.connect(g);
  if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node = node.connect(p); }
  node.connect(a.destination); src.start(); src.gainNode = g; return src;
}
function play(name, pan, vol, force) { if ((!S.sounds && !force) || TEST) return; playBuf(getBuf(name), (vol === undefined ? 1 : vol) * S.volume / 100, pan); }
function music(name, force) { if (musicSrc) { try { musicSrc.stop(); } catch (e) { /* done */ } musicSrc = null; } if ((!S.music && !force) || TEST || !name) return; musicSrc = playBuf(getBuf(name), 0.8 * S.volume / 100, 0); }
// The sounds that go on and on: the place ("amb"), and the two fryers ("fryl" and "fryr").
function loop(ch, name, level) {
  if (TEST) return; const a = audio(); if (!a) return;
  const on = name && (ch === "amb" ? S.ambience : S.sounds), target = on ? level * (ch === "amb" ? S.ambVolume / 40 : S.volume / 85) : 0, cur = loops[ch];
  if (cur && (cur.name !== name || target === 0)) { cur.src.gainNode.gain.setTargetAtTime(0, a.currentTime, ch === "amb" ? 0.3 : 0.06); setTimeout(() => { try { cur.src.stop(); } catch (e) { /* done */ } }, 1500); delete loops[ch]; }
  if (target === 0) return;
  if (!loops[ch]) { const src = playBuf(getBuf(name), 0, 0, true); if (!src) return; loops[ch] = { name, src }; }
  loops[ch].src.gainNode.gain.setTargetAtTime(target, a.currentTime, ch === "amb" ? 0.4 : 0.06);
}
function applyLooks() { document.body.classList.toggle("contrast", !!S.contrast); document.body.classList.toggle("big", !!S.large); }
// Make the rest of the sounds a little at a time, so none has to wait later.
function warm() { const names = NOS.SOUND_NAMES.filter(n => !sbuf[n]); if (!names.length || !S.sounds || TEST) return; getBuf(names[0]); setTimeout(warm, 40); }

// ---- Speaking: the app's own voice for menus, and the characters' voices --------------------------------------------------
let alt = false;
// quiet: a voice is saying these words already, so the screen reader is not asked to say them too.
function status(text, quiet) { alt = !alt; $("status").setAttribute("aria-live", quiet ? "off" : "polite"); $("status").textContent = text + (alt ? "" : " "); }
function say(text, urgent, force) {
  if (!text) return; status(text);
  if (!S.speech && !force) return;
  if (ANDROID && window.AppNative.speak) window.AppNative.speak(text, S.rate, !!urgent);
  else if (window.speechSynthesis && !TEST) { if (urgent) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = S.rate; u.lang = "en-US"; speechSynthesis.speak(u); }
}
function hush() { if (ANDROID && window.AppNative.stop) window.AppNative.stop(); else if (window.speechSynthesis) speechSynthesis.cancel(); }
let alt2 = false;
const booth = (() => {
  const queue = []; let playing = false, token = 0, cur = null, curItem = null; const cache = new Map();
  const role = id => NO.ROLES.find(r => r.id === id) || NO.ROLES[0];
  const kind = () => S.voiceKind === "reader" ? "reader" : S.voiceKind === "piper" && WINDOWS ? "piper" : "system";
  const usePiper = () => kind() === "piper";
  // How long a line may take, at most. Nothing waits longer, so a voice that never says it finished cannot stop the game.
  const limit = (text, rate) => (2 + String(text).split(/\s+/).length * 0.5 / (rate || 1)) * 1000 + 4000;
  const wait = (p, ms) => new Promise(res => { let fin = false; const id = setTimeout(() => { if (!fin) { fin = true; res("late"); } }, ms); p.then(v => { if (!fin) { fin = true; clearTimeout(id); res(v); } }, () => { if (!fin) { fin = true; clearTimeout(id); res("failed"); } }); });
  // Your screen reader says it: the words go into a live region that NVDA, JAWS, Narrator and TalkBack read at once.
  function reader(text, who) {
    return new Promise(res => {
      const box = $("announce"); alt2 = !alt2; box.textContent = text + (alt2 ? "" : " ");
      setTimeout(res, TEST ? 15 : 600 + String(text).split(/\s+/).length * 60000 / (175 * 1.3 * S.voiceRate * role(who).rate));
    });
  }
  function synth(text, who) {
    const key = S.voices[who] + "|" + S.voiceRate + "|" + text;
    if (cache.has(key)) return cache.get(key);
    const p = host.call("synth", { text, voice: S.voices[who], rate: S.voiceRate * role(who).rate }).then(r => { const bytes = Uint8Array.from(atob(r.wav), c => c.charCodeAt(0)); return audio().decodeAudioData(bytes.buffer); });
    p.catch(() => cache.delete(key));
    cache.set(key, p); if (cache.size > 80) cache.delete(cache.keys().next().value);
    return p;
  }
  function system(text, who) {
    return new Promise(res => {
      if (TEST) { setTimeout(res, 15); return; }
      const r = role(who);
      if (ANDROID) { host.call("say", { text, rate: S.voiceRate * r.rate, pitch: r.pitch, voice: S.phoneVoices[who] || "" }).then(res, res); return; }
      if (!window.speechSynthesis) { setTimeout(res, 300); return; }
      const u = new SpeechSynthesisUtterance(text); u.rate = S.voiceRate * r.rate; u.pitch = r.pitch; u.lang = "en-US"; u.onend = res; u.onerror = res; speechSynthesis.speak(u);
    });
  }
  async function pump() {
    if (playing) return; playing = true; const my = token;
    while (queue.length && my === token) {
      const item = queue.shift(), lim = item.sound ? 0 : limit(item.text, S.voiceRate * role(item.who).rate); curItem = item;
      if (item.sound) { await wait(new Promise(res => { const b = S.sounds && !TEST ? getBuf(item.sound) : null; cur = b ? playBuf(b, S.volume / 100, 0) : null; if (!cur) return res(); cur.onended = res; }), 25000); if (cur) { try { cur.stop(); } catch (e) { /* done */ } cur = null; } continue; }
      if (kind() !== "reader") status(item.text, true);
      try {
        if (usePiper() && !TEST) {
          if (queue[0] && queue[0].text) synth(queue[0].text, queue[0].who).catch(() => {});
          const b = await wait(synth(item.text, item.who), 6000); if (my !== token) break;
          if (b && b !== "late" && b !== "failed") await wait(new Promise(res => { cur = playBuf(b, Math.min(1.2, S.volume / 75), 0); if (!cur) return res(); cur.onended = res; }), lim);
          else await wait(system(item.text, item.who), lim);
        } else if (kind() === "reader") await wait(reader(item.text, item.who), lim);
        else await wait(system(item.text, item.who), lim);
      } catch (e) { console.log("voice: " + e); }
      if (cur) { try { cur.stop(); } catch (e) { /* done */ } cur = null; }
    }
    cur = null; playing = false;
  }
  return {
    // A sound in the line: it waits for the words before it.
    after(name) { queue.push({ sound: name }); pump(); },
    add(text, who, urgent) {
      if (!S.voicesOn) { say(text); return; }
      if (urgent) { for (let i = queue.length - 1; i >= 0; i--) if (!queue[i].urgent) queue.splice(i, 1); if (cur && curItem && !curItem.urgent) { try { cur.stop(); } catch (e) { /* done */ } } queue.push({ text, who, urgent: true }); }
      else { if (queue.length >= 14) queue.splice(queue.findIndex(q => !q.urgent), 1); queue.push({ text, who }); }
      pump();
    },
    busy: () => playing || queue.length > 0,
    stop() { token++; queue.length = 0; if (cur) { try { cur.stop(); } catch (e) { /* done */ } } cur = null; playing = false; if (ANDROID) host.call("hush", {}).catch(() => {}); else if (window.speechSynthesis) speechSynthesis.cancel(); }
  };
})();

// ---- Events from the game --------------------------------------------------------------------------------------------------
function run(evs) {
  for (const e of evs || []) {
    if (e.hush) { booth.stop(); hush(); }
    if (e.sound) play(e.sound, e.pan, e.vol, e.force);
    if (e.away !== undefined) host.call("away", { jobs: e.away }).catch(() => {});
    if (e.loop) loop(e.loop, e.name, e.level);
    if (e.after) booth.after(e.after);
    if (e.status) status(e.status);
    if (e.music !== undefined) music(e.music, e.force);
    if (e.say) { if (e.who === "help") say(e.say, e.urgent, e.force); else booth.add(e.say, e.who, e.urgent); }
    if (e.quit) { persist(); host.call("quit", {}).catch(() => {}); }
  }
  if (G.dirty) persist();
  applyLooks();
  if (G.pv !== shownPv) render(); else if (canvas) draw();
}
function act(a, value) { audio(); run(NO.act(G, a, value, values())); }
function values() { const v = {}; document.querySelectorAll("[data-entry]").forEach(e => { v[e.dataset.entry] = e.value; }); return v; }

// ---- Drawing the page ---------------------------------------------------------------------------------------------------------
let shownPv = 0, shownId = "", canvas = null, timer = 0, lastT = 0, drawn = 0;
function el(tag, props, kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) { if (k === "text") e.textContent = props[k]; else if (k === "cls") e.className = props[k]; else if (k === "on") e.addEventListener("click", props[k]); else if (props[k] !== null && props[k] !== undefined) e.setAttribute(k, props[k]); }
  for (const c of kids || []) if (c) e.appendChild(c);
  return e;
}
function render() {
  const v = NO.view(G), m = $("main"), same = v.id === shownId;
  const focusedIndex = same && document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.i : undefined;
  shownPv = G.pv; shownId = v.id; m.textContent = "";
  const h = el("h1", { text: v.title, tabindex: "-1" }); m.appendChild(h);
  document.title = v.title + " - " + NO.NAME;
  canvas = null;
  if (v.scene && S.pictures) { canvas = el("canvas", { width: "900", height: v.live ? "480" : "240", "aria-hidden": "true" }); m.appendChild(canvas); }
  (v.lines || []).forEach(t => m.appendChild(el("p", { text: t })));
  const box = el("div", { cls: v.live ? "row" : "items" }); m.appendChild(box);
  let focus = null;
  v.items.forEach((it, i) => {
    let node = null, target = null;
    if (it.t === "button") { node = target = el("button", { type: "button", cls: it.main ? "main" : "", "aria-keyshortcuts": it.key ? (it.key.length === 1 ? it.key.toUpperCase() : it.key) : null, "aria-description": it.desc || null, on: () => { play("click", 0, 0.5); act(it.act); } }); node.appendChild(el("span", { text: it.label })); if (it.main && !focus) focus = node; }
    else if (it.t === "text") node = target = el("p", { text: it.text, tabindex: "0" });
    else if (it.t === "check") { const id = "c" + i, c = el("input", { type: "checkbox", id }); c.checked = !!it.value; c.addEventListener("change", () => act(it.act, c.checked)); target = c; node = el("div", { cls: "check" }, [c, el("label", { for: id, text: it.label })]); }
    else if (it.t === "choose") { const id = "s" + i, s = el("select", { id }); it.options.forEach(o => { const op = el("option", { value: String(o[0]), text: o[1] }); if (String(o[0]) === String(it.value)) op.selected = true; s.appendChild(op); }); s.addEventListener("change", () => act(it.act, s.value)); target = s; node = el("div", { cls: "entry" }, [el("label", { for: id, text: it.label }), s]); }
    else if (it.t === "entry") { const id = "e" + i, inp = el("input", { id, type: it.secret ? "password" : "text", autocomplete: "off", maxlength: "30", "data-entry": it.id }); inp.addEventListener("keydown", ev => { if (ev.key === "Enter" && it.submit) { ev.preventDefault(); act(it.submit); } }); target = inp; node = el("div", { cls: "entry" }, [el("label", { for: id, text: it.label }), inp]); if (!focus) focus = inp; }
    if (target) target.dataset.i = String(i);
    if (node) box.appendChild(node);
  });
  if (focusedIndex !== undefined) { const f = m.querySelector('[data-i="' + focusedIndex + '"]'); if (f) focus = f; }
  if (!focus) focus = m.querySelector("button") || h;
  focus.focus();
  if (canvas) { drawn = 0; draw(); }   // a new page is always drawn, however soon after the last one
  if (v.live && !timer) { lastT = performance.now(); timer = setInterval(tick, 20); if (ANDROID && window.AppNative.keepAwake) window.AppNative.keepAwake(true); }
  if (!v.live && timer) { clearInterval(timer); timer = 0; if (ANDROID && window.AppNative.keepAwake) window.AppNative.keepAwake(false); }
}
function draw() { if (!canvas || performance.now() - drawn < 30) return; drawn = performance.now(); const sc = NO.view(G).scene; if (sc) NODR.scene(NODR.canvasPen(canvas.getContext("2d")), sc, canvas.width, canvas.height, S.contrast); }
// An error must never stop the game: it goes to the log, and the game goes on.
function tick() { const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now; try { run(NO.tick(G, dt, booth.busy())); } catch (e) { console.log("game tick: " + (e && e.stack || e)); } }

// ---- Keys -----------------------------------------------------------------------------------------------------------------------
const NAMES = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", " ": "space", Escape: "escape", F1: "f1", F2: "f2", F3: "f3", F4: "f4" };
document.addEventListener("keydown", ev => {
  const live = !!G.live, k = NAMES[ev.key] || (ev.key.length === 1 ? ev.key.toLowerCase() : ev.key === "Enter" && live ? "enter" : null);
  if (!k || ev.ctrlKey || ev.altKey || ev.metaKey) return;
  const inField = /^(SELECT|INPUT)$/.test(document.activeElement && document.activeElement.tagName);
  if (inField && !/^(escape|f\d)$/.test(k)) return;
  if (!live && k === "space") return;   // Space presses the focused button
  if (live && ev.repeat) { ev.preventDefault(); return; }
  audio();
  const evs = NO.key(G, k);
  if (evs) { ev.preventDefault(); run(evs); }
});
window.appBack = () => { const v = NO.view(G); if (v.back) { run(NO.act(G, v.back)); return true; } return false; };
window.appPause = () => { if (G.live) run(NO.key(G, "escape")); };

// A self-test for the test build: sign up, whole nights through the buttons and keys, a story, the shop and all pages.
window.appSelfTest = async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), taken = {};
  const must = (ok, what) => { if (!ok) throw new Error(what); };
  const shot = async n => { if (taken[n]) return; taken[n] = 1; await wait(200); await host.call("shot", { name: n }).catch(() => {}); };
  const click = re => { const b = [...document.querySelectorAll("main button")].find(x => re.test(x.textContent)); must(b, "button " + re + " on " + shownId); b.click(); };
  const KEYS = { left: "ArrowLeft", right: "ArrowRight", down: "ArrowDown", space: " ", enter: "Enter" };
  await shot("w0-signin");
  click(/^N\. Sign up as a new cook/); document.querySelector('[data-entry="name"]').value = "Test Cook"; click(/^Get the keys/); must(G.P && G.P.name === "Test Cook", "cook made"); await shot("w1-home");
  for (let night = 1; night <= 4; night++) {
    click(/^N\. /); if (G.page.id === "place") { await shot("w2-places"); click(/^2\. /); }
    const L = G.live; must(L, "the kitchen is open");
    for (let n = 0; n < 40000 && G.live === L; n++) { const k = NOK.autoKey(L); if (k) document.dispatchEvent(new KeyboardEvent("keydown", { key: KEYS[k] || k })); for (let j = 0; j < 12 && G.live === L; j++) run(NO.tick(G, 0.02, false)); if (L.cur && L.base.left && L.base.right) await shot("w3-night" + night); await wait(8); }
    must(G.live !== L && G.P.nights === night, "the night ends"); await shot("w4-over");
    for (let n = 0; n < 12 && G.P.node; n++) { if (G.P.node.who) await shot("w5-talk"); click(/^(N|1)\. /); }
    must(!G.P.node && G.page.id === "home", "home again");
  }
  must(G.P.served >= 12 && G.P.folk.mabel.n, "bags and stories"); must(Object.keys(document.querySelectorAll("main button")).length > 5, "home page");
  for (const a of ["shop", "practice", "sounds", "book", "badges", "folks", "menu", "help", "settings", "askaway", "home"]) { act(a); await shot("w6-" + a); }
  await host.call("away", { jobs: [{ at: Date.now() + 3600000, text: "test" }] }).catch(() => {}); await host.call("away", { jobs: null }).catch(() => {});
  must(localStorage.getItem(KEY), "saved");
  return "OK " + NO.rank(G.P) + ", " + G.P.served + " bags, " + G.P.earned + " dollars";
};

applyLooks();
run(NO.start(G));
setTimeout(warm, 1500);
if (ANDROID) host.call("voices", {}).then(v => { plat.phoneVoices = (v || []).map(x => [x.name, x.label || x.name]); }).catch(() => {});
