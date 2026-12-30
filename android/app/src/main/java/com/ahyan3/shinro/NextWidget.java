package com.ahyan3.shinro;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

/** Home screen widget: the odometer and the next service. The app writes the words; only a passed date is worked out here. */
public class NextWidget extends AppWidgetProvider {

    static final String STORE = "shinro_widget";
    static final String[] KEYS = { "name", "odo", "read", "title", "at", "due", "state", "l_next", "l_soon", "l_over", "l_open" };

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, draw(c));
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m == null) return;
        int[] ids = m.getAppWidgetIds(new ComponentName(c, NextWidget.class));
        for (int id : ids) m.updateAppWidget(id, draw(c));
    }

    /** Dates are written as yyyy-MM-dd, so they compare as text. */
    static String state(String saved, String due, String today, String soon) {
        if ("over".equals(saved) || (!due.isEmpty() && due.compareTo(today) < 0)) return "over";
        if ("soon".equals(saved) || (!due.isEmpty() && due.compareTo(soon) <= 0)) return "soon";
        return saved;
    }

    private static PendingIntent to(Context c, String url, int code) {
        Intent i = new Intent(c, MainActivity.class);
        if (url == null) i.setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        else i.setAction(Intent.ACTION_VIEW).setData(Uri.parse(url));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** The label in the language the app was last opened in, or the English one. */
    private static String word(Context c, SharedPreferences p, String key, int english) {
        String s = p.getString(key, "");
        return s.isEmpty() ? c.getString(english) : s;
    }

    private static RemoteViews draw(Context c) {
        SharedPreferences p = c.getSharedPreferences(STORE, 0);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_next);
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        Calendar day = Calendar.getInstance();
        String today = f.format(day.getTime());
        day.add(Calendar.DATE, 30);
        String s = state(p.getString("state", "none"), p.getString("due", ""), today, f.format(day.getTime()));
        boolean empty = p.getString("title", "").isEmpty();
        v.setTextViewText(R.id.w_name, empty ? c.getString(R.string.app_name) : p.getString("name", ""));
        v.setTextViewText(R.id.w_odo, p.getString("odo", ""));
        v.setTextViewText(R.id.w_read, p.getString("read", ""));
        v.setViewVisibility(R.id.w_read, p.getString("read", "").isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.w_state, "over".equals(s) ? word(c, p, "l_over", R.string.w_over) : "soon".equals(s) ? word(c, p, "l_soon", R.string.w_soon) : word(c, p, "l_next", R.string.w_next));
        v.setTextColor(R.id.w_state, "over".equals(s) ? 0xFFFF9C93 : "soon".equals(s) ? 0xFFF5B81C : 0xFF8FD0B0);
        v.setTextViewText(R.id.w_title, empty ? word(c, p, "l_open", R.string.w_open) : p.getString("title", ""));
        v.setTextViewText(R.id.w_at, p.getString("at", ""));
        v.setOnClickPendingIntent(R.id.w_root, to(c, null, 1));
        v.setOnClickPendingIntent(R.id.w_add, to(c, "shinro://add/odo", 2));
        return v;
    }
}
