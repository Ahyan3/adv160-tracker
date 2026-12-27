package com.ahyan3.shinro;

import android.app.ActivityManager;
import android.app.AlarmManager;
import android.app.ApplicationExitInfo;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.usage.UsageStatsManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.PowerManager;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import java.util.List;

/** Watches the 15-minute test: notes when the phone really woke the app, and what stands in the way of alerts. */
public class AlarmCheck extends BroadcastReceiver {

    private static final String STORE = "shinro_alarm";
    private static final int CODE = 9997;

    private static SharedPreferences store(Context c) {
        return c.getSharedPreferences(STORE, 0);
    }

    private static PendingIntent wake(Context c, int flag) {
        return PendingIntent.getBroadcast(c, CODE, new Intent(c, AlarmCheck.class), flag | PendingIntent.FLAG_IMMUTABLE);
    }

    static boolean exact(Context c) {
        AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        return a != null && (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms());
    }

    /** Set a few seconds after the test alert, so it can also see if the alert is on screen. */
    static void watch(Context c, long at, int id) {
        store(c).edit().putLong("at", at).putInt("id", id).putLong("fired", 0).putBoolean("shown", false).apply();
        AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = wake(c, PendingIntent.FLAG_UPDATE_CURRENT);
        if (exact(c)) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at + 5000, p);
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at + 5000, p);
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        SharedPreferences s = store(c);
        boolean shown = false;
        NotificationManager n = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        for (StatusBarNotification x : n.getActiveNotifications()) if (x.getId() == s.getInt("id", 0)) shown = true;
        s.edit().putLong("fired", System.currentTimeMillis()).putBoolean("shown", shown).commit();
        PendingIntent p = wake(c, PendingIntent.FLAG_NO_CREATE);
        if (p != null) p.cancel();
    }

    static JSObject report(Context c) {
        JSObject o = new JSObject();
        SharedPreferences s = store(c);
        NotificationManager n = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        PowerManager w = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        ActivityManager m = (ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
        boolean on = NotificationManagerCompat.from(c).areNotificationsEnabled();
        if (on && Build.VERSION.SDK_INT >= 26) {
            NotificationChannel h = n.getNotificationChannel("default");
            on = h == null || h.getImportance() != NotificationManager.IMPORTANCE_NONE;
            o.put("quiet", h != null && h.getImportance() < NotificationManager.IMPORTANCE_DEFAULT);
        }
        o.put("on", on);
        o.put("exact", exact(c));
        o.put("free", w.isIgnoringBatteryOptimizations(c.getPackageName()));
        o.put("saver", w.isPowerSaveMode());
        o.put("held", Build.VERSION.SDK_INT >= 28 && m.isBackgroundRestricted());
        if (Build.VERSION.SDK_INT >= 28) o.put("bucket", ((UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE)).getAppStandbyBucket());
        o.put("honor", (Build.MANUFACTURER + Build.BRAND).toLowerCase().matches(".*(honor|huawei).*"));
        long at = s.getLong("at", 0);
        o.put("at", at);
        o.put("fired", s.getLong("fired", 0));
        o.put("shown", s.getBoolean("shown", false));
        // A full stop by the phone or the rider removes the app's alarms. The missing one is the proof.
        o.put("waiting", at > 0 && wake(c, PendingIntent.FLAG_NO_CREATE) != null);
        if (Build.VERSION.SDK_INT >= 30) {
            List<ApplicationExitInfo> l = m.getHistoricalProcessExitReasons(null, 0, 1);
            if (!l.isEmpty()) {
                o.put("exit", l.get(0).getReason());
                o.put("exitAt", l.get(0).getTimestamp());
            }
        }
        return o;
    }
}
