// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck. Copyright (C) 2026 Carol and Josh (jhdrummer3).
// Checks Pip's shift in the Windows program with stand-ins for Electron and the clock: the owl beside
// the clock, one notification for each customer, opening the game again, and the end. Shows nothing.
// Run: node tests/windows-away-test.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert"), dir = path.join(__dirname, "..", "windows", "app");
let now = 1e12, timers = [], id = 0, notes = [], trays = [], wins = [], quits = 0; const spawned = [], on = {}, handlers = {};
const emitter = o => { const h = {}; o.on = o.once = (k, f) => { (h[k] = h[k] || []).push(f); return o; }; o.emit = (k, ...a) => (h[k] || []).slice().forEach(f => f({ preventDefault() {} }, ...a)); return o; };
const any = () => new Proxy(function () {}, { get: (t, k) => k === "then" ? undefined : any(), apply: () => any(), construct: () => any() });
const app = { isPackaged: true, on: (k, f) => { on[k] = f; }, requestSingleInstanceLock: () => true, quit: () => { quits++; }, exit() {}, setAppUserModelId: x => { app.model = x; }, getPath: () => "/nonexistent", whenReady: () => ({ then: f => { on.ready = f; return { catch() {} }; } }), commandLine: { appendSwitch() {} }, accessibilitySupportEnabled: false };
class BrowserWindow { constructor() { emitter(this); this.dead = false; this.webContents = new Proxy({}, { get: () => any() }); wins.push(this); return new Proxy(this, { get: (t, k) => k in t ? t[k] : () => any() }); } isDestroyed() { return this.dead; } isMinimized() { return false; } focus() {} close() { this.dead = true; this.emit("closed"); on["window-all-closed"](); } }
class Notification { constructor(o) { emitter(this); this.o = o; } show() { notes.push(this); } static isSupported() { return true; } }
class Tray { constructor(icon) { emitter(this); this.icon = icon; trays.push(this); } setToolTip(t) { this.tip = t; } setContextMenu(m) { this.menu = m; } destroy() { this.gone = true; } }
const electron = { app, BrowserWindow, Notification, Tray, Menu: { buildFromTemplate: t => t, setApplicationMenu() {} }, ipcMain: { on() {}, handle: (k, f) => { handlers[k] = f; } }, session: any() };
class FakeDate extends Date { static now() { return now; } }
const src = fs.readFileSync(path.join(dir, "main.js"), "utf8") + "\n;globalThis.__t = { setAway, methods: typeof HOST !== 'undefined' ? HOST : null };";
const ctx = vm.createContext({ require: k => k === "electron" ? electron : k === "child_process" ? { spawn: (...a) => { spawned.push(a); return emitter({}); } } : require(k), process: { env: {}, platform: "win32", resourcesPath: "/nonexistent", on() {} }, __dirname: dir, console, Buffer, fetch() {}, Date: FakeDate, setTimeout: (f, ms) => { timers.push({ id: ++id, at: now + ms, f }); return id; }, clearTimeout: i => { timers = timers.filter(t => t.id !== i); } });
vm.runInContext(src, ctx);
const pass = ms => { const end = now + ms; for (;;) { timers.sort((a, b) => a.at - b.at); if (!timers.length || timers[0].at > end) break; const t = timers.shift(); now = Math.max(now, t.at); t.f(); } now = end; };
const min = 60000, jobs = n => Array.from({ length: n }, (_, i) => ({ at: now + (i + 1) * 20 * min, text: "customer " + (i + 1) })), call = handlers.host || Object.values(handlers)[0];
(async () => {
  on.ready(); assert.equal(wins.length, 1, "a window"); assert.equal(app.model, "org.sona.NightOwlFoodTruck", "Windows shows notifications only for a named app");
  const host = (m, a) => call({}, m, a);
  await host("away", { jobs: jobs(3) }); await host("quit", {});
  assert.ok(wins[0].dead && trays.length === 1 && !quits, "the window closes, and the owl is beside the clock"); assert.ok(trays[0].menu.every(x => x.label && x.click), "its menu");
  assert.ok(spawned[0][0] === "reg.exe" && spawned[0][1][1] === "HKCU\\Software\\Classes\\AppUserModelId\\org.sona.NightOwlFoodTruck", "Windows learns the name");
  pass(20 * min + 2000); assert.deepEqual(notes.map(n => n.o.body), ["customer 1"]); assert.equal(notes[0].o.silent, true);
  pass(20 * min); assert.equal(notes.length, 2, "one more"); notes[1].emit("click"); assert.ok(wins.length === 2 && trays[0].gone, "a click opens the game, and the owl goes away");
  await host("away", { jobs: null }); pass(60 * min); assert.ok(notes.length === 2 && !quits, "the open game stops the notifications");
  await host("away", { jobs: jobs(2) }); await host("quit", {}); now += 5 * 60 * min; pass(2 * min); assert.equal(notes[2].o.body, "Pip served 2 customers.", "one notification after the computer slept"); assert.equal(quits, 1, "and the program ends");
  await host("away", { jobs: null }); on["window-all-closed"](); assert.equal(quits, 2, "without a shift, closing ends it");
  console.log("OK: Pip's shift in the Windows program, with stand-ins.");
})().catch(e => { console.log("FAILED " + e.message); process.exit(1); });
