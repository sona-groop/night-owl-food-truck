// SPDX-License-Identifier: AGPL-3.0-or-later
// Night Owl Food Truck: Pip runs the truck while the game is closed. Shows one notification for each
// customer. Ends by itself after the last one, or when its file is gone (the game was opened again).
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
//   gjs away.js FILE      BP_AWAY_PRINT=1: tests, print instead of showing notifications
const { GLib, Gio } = imports.gi;
const FILE = ARGV[0], PRINT = !!GLib.getenv("BP_AWAY_PRINT"), loop = GLib.MainLoop.new(null, false), begun = Date.now();
function read() { try { const [, b] = GLib.file_get_contents(FILE); return JSON.parse(new TextDecoder().decode(b)); } catch (e) { return null; } }
function notify(text) {
  if (PRINT) { print("NOTIFY " + text); return; }
  try { Gio.DBus.session.call_sync("org.freedesktop.Notifications", "/org/freedesktop/Notifications", "org.freedesktop.Notifications", "Notify",
    new GLib.Variant("(susssasa{sv}i)", ["Night Owl Food Truck", 0, "org.sona.NightOwlFoodTruck", "Night Owl Food Truck", text, [], { "desktop-entry": new GLib.Variant("s", "org.sona.NightOwlFoodTruck") }, 8000]), null, Gio.DBusCallFlags.NONE, 5000, null); } catch (e) { /* no notifications here */ }
}
const first = read(); let last = begun;
// Closing the terminal that started the game must not stop Pip.
try { imports.gi.GLibUnix.signal_add(GLib.PRIORITY_DEFAULT, 1, () => true); }
catch (e) { try { GLib.unix_signal_add(GLib.PRIORITY_DEFAULT, 1, () => true); } catch (e2) { /* fine without */ } }   // older GLib
function check() {
  const a = read(), now = Date.now(); if (!a || !first || a.id !== first.id || !Array.isArray(a.jobs)) { loop.quit(); return false; }
  const due = a.jobs.filter(j => j.at > last && j.at <= now); last = now;
  if (due.length === 1) notify(String(due[0].text)); else if (due.length) notify("Pip served " + due.length + " customers.");
  if (!a.jobs.some(j => j.at > now)) { loop.quit(); return false; }
  return true;
}
if (check()) { GLib.timeout_add(GLib.PRIORITY_DEFAULT, PRINT ? 200 : 15000, check); loop.run(); }
