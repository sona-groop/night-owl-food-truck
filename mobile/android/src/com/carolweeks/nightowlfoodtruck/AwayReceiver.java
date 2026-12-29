/*
 * Night Owl Food Truck for Android: Pip runs the truck while the game is closed. Android wakes this up
 * for each customer; it shows a notification, and asks to be woken up for the next one.
 * Copyright (C) 2026 Carol and Josh (jhdrummer3). GNU AGPL v3 or later.
 */
package com.carolweeks.nightowlfoodtruck;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

public class AwayReceiver extends BroadcastReceiver {
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("away", Context.MODE_PRIVATE); }

    private static PendingIntent alarm(Context c) {
        return PendingIntent.getBroadcast(c, 1, new Intent(c, AwayReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Starts with this list of { at, text }, or stops when it is null. */
    static synchronized void set(Context c, JSONArray jobs) {
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(alarm(c));
        prefs(c).edit().putString("jobs", jobs == null ? "[]" : jobs.toString()).putLong("last", System.currentTimeMillis()).commit();
        if (jobs == null || jobs.length() == 0) c.getSystemService(NotificationManager.class).cancelAll();
        else next(c, jobs);
    }

    private static void next(Context c, JSONArray jobs) {
        long now = System.currentTimeMillis(), at = 0;
        for (int i = 0; i < jobs.length(); i++) { JSONObject j = jobs.optJSONObject(i); long t = j == null ? 0 : j.optLong("at"); if (t > now && (at == 0 || t < at)) at = t; }
        if (at > 0) ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm(c));
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        synchronized (AwayReceiver.class) {
            JSONArray jobs;
            try { jobs = new JSONArray(prefs(c).getString("jobs", "[]")); } catch (Exception e) { return; }
            long now = System.currentTimeMillis(), last = prefs(c).getLong("last", now);
            int n = 0; String text = "";
            for (int i = 0; i < jobs.length(); i++) { JSONObject j = jobs.optJSONObject(i); if (j != null && j.optLong("at") > last && j.optLong("at") <= now) { n++; text = j.optString("text"); } }
            prefs(c).edit().putLong("last", now).commit();
            if (n > 0) show(c, n == 1 ? text : "Pip served " + n + " customers.");
            next(c, jobs);
        }
    }

    private static void show(Context c, String text) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel("pip", "Pip's shift", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            m.notify(1, new Notification.Builder(c, "pip").setSmallIcon(R.mipmap.ic_launcher).setContentTitle("Night Owl Food Truck").setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true).build());
        } catch (SecurityException e) { /* notifications are not allowed: Pip works quietly */ }
    }
}
