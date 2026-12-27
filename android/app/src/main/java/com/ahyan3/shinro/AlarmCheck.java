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
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.UserManager;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher;
import com.getcapacitor.JSObject;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The second way to an alert. The plugin sets its own alarm for each reminder. A few seconds later this one looks:
 * if the reminder is not on screen, and the rider did not remove it or open the app, it shows the reminder itself.
 * It also notes how the 15-minute test went, and what stands in the way of alerts.
 */
public class AlarmCheck extends BroadcastReceiver {

    private static final String STORE = "shinro_alarm";
    private static final int CODE = 9997;
    static final int LONG = 9998;
    private static final long AFTER = 5000;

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

    private static JSONArray list(Context c) {
        try {
            return new JSONArray(store(c).getString("list", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    /** One alarm at a time, for the next reminder in the list. */
    private static void arm(Context c, long soonest) {
        JSONArray l = list(c);
        long next = Long.MAX_VALUE;
        for (int i = 0; i < l.length(); i++) next = Math.min(next, l.optJSONObject(i).optLong("at"));
        AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = wake(c, PendingIntent.FLAG_UPDATE_CURRENT);
        if (next == Long.MAX_VALUE) {
            a.cancel(p);
            p.cancel();
            return;
        }
        long at = Math.max(next + AFTER, soonest);
        if (exact(c)) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    }

    /** The test was due, and its alarm is gone: only a full stop of the app does that. */
    private static boolean stopped(Context c) {
        SharedPreferences s = store(c);
        long at = s.getLong("at", 0);
        if (at == 0 || s.getLong("fired", 0) > 0) return false;
        if (s.getBoolean("stopped", false)) return true;
        boolean yes = System.currentTimeMillis() > at + AFTER && wake(c, PendingIntent.FLAG_NO_CREATE) == null;
        if (yes) s.edit().putBoolean("stopped", true).commit();
        return yes;
    }

    /** The reminders as they are now. A test that is still running stays in the list. */
    static void queue(Context c, JSONArray fresh) {
        boolean dead = stopped(c);
        JSONArray old = list(c);
        for (int i = 0; i < old.length(); i++) if (old.optJSONObject(i).optInt("id") == LONG && !dead) fresh.put(old.optJSONObject(i));
        store(c).edit().putString("list", fresh.toString()).commit();
        arm(c, 0);
    }

    static void watch(Context c, JSONObject test) {
        JSONArray l = new JSONArray(), old = list(c);
        for (int i = 0; i < old.length(); i++) if (old.optJSONObject(i).optInt("id") != LONG) l.put(old.optJSONObject(i));
        l.put(test);
        store(c).edit().putString("list", l.toString()).putLong("at", test.optLong("at")).putLong("fired", 0)
            .putBoolean("shown", false).putBoolean("again", false).putBoolean("stopped", false).commit();
        arm(c, 0);
    }

    /** The rider opened the app, so a reminder that was due before now has done its work. */
    static void seen(Context c) {
        store(c).edit().putLong("seen", System.currentTimeMillis()).commit();
    }

    private static boolean onScreen(Context c, int id) {
        NotificationManager n = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        for (StatusBarNotification x : n.getActiveNotifications()) if (x.getId() == id) return true;
        return false;
    }

    private static void show(Context c, JSONObject o) {
        int id = o.optInt("id");
        // The plugin's own alarm may only be late. It must not bring the same reminder a second time.
        PendingIntent late = PendingIntent.getBroadcast(c, id, new Intent(c, TimedNotificationPublisher.class),
            PendingIntent.FLAG_NO_CREATE | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0));
        if (late != null) {
            ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(late);
            late.cancel();
        }
        new NotificationStorage(c).deleteNotification(String.valueOf(id));
        NotificationManager n = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && n.getNotificationChannel("default") == null)
            n.createNotificationChannel(new NotificationChannel("default", "Default", NotificationManager.IMPORTANCE_DEFAULT));
        Intent open = new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        String body = o.optString("body");
        n.notify(id, new NotificationCompat.Builder(c, "default").setSmallIcon(R.drawable.ic_stat_shinro).setColor(0xFFF5B81C)
            .setContentTitle(o.optString("title")).setContentText(body).setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setDefaults(NotificationCompat.DEFAULT_ALL).setAutoCancel(true).setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setContentIntent(PendingIntent.getActivity(c, CODE, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        long now = System.currentTimeMillis();
        // After a restart or an update the alarm is gone. The plugin gets a head start with anything that was missed.
        if (intent.getAction() != null) {
            if (Build.VERSION.SDK_INT < 24 || c.getSystemService(UserManager.class).isUserUnlocked()) arm(c, now + 45000);
            return;
        }
        SharedPreferences s = store(c);
        JSONArray l = list(c), left = new JSONArray();
        JSONObject test = null, due = null;
        for (int i = 0; i < l.length(); i++) {
            JSONObject o = l.optJSONObject(i);
            if (o.optLong("at") > now) left.put(o);
            else if (o.optInt("id") == LONG) test = o;
            else if (due == null || o.optLong("at") > due.optLong("at")) due = o;
        }
        s.edit().putString("list", left.toString()).commit();
        NotificationStorage kept = new NotificationStorage(c);
        // The plugin forgets a reminder that was swiped away or tapped. One it still knows, but that is not on screen, never came.
        if (due != null && s.getLong("seen", 0) < due.optLong("at") && !onScreen(c, due.optInt("id"))
            && kept.getSavedNotificationAsJSObject(due.optString("id")) != null) show(c, due);
        wake(c, PendingIntent.FLAG_UPDATE_CURRENT).cancel();
        arm(c, 0);
        if (test == null) return;
        boolean came = onScreen(c, LONG) || (s.getLong("seen", 0) < test.optLong("at") && kept.getSavedNotificationAsJSObject("" + LONG) == null);
        s.edit().putLong("fired", now).putBoolean("shown", came).putBoolean("again", !came).commit();
        if (came) return;
        show(c, test);
        PendingResult wait = goAsync();
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            store(c).edit().putBoolean("shown", onScreen(c, LONG)).commit();
            wait.finish();
        }, 3000);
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
        o.put("waiting", at > 0 && !stopped(c));
        o.put("again", s.getBoolean("again", false));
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
