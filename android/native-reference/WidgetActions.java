package com.woa.helper.widget;

import android.app.PendingIntent;
import android.content.Context;
import android.content.SharedPreferences;

import com.woa.helper.web.ShortcutIntents;

import org.json.JSONException;
import org.json.JSONObject;


/** Shared by the widget PendingIntents, Preferences, and the app's native action dispatcher. */
public final class WidgetActions {
    private static final String CONFIRM = "confirmWidgetQuickboot";
    private static final String PREFS = "widget_actions";

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(PREFS,Context.MODE_PRIVATE);
    }

    public static boolean requiresConfirmation(Context context) {
        return preferences(context).getBoolean(CONFIRM,false);
    }

    public static PendingIntent click(Context context, boolean boot, int code) {
        int flags = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        if (boot && requiresConfirmation(context)) {
            return PendingIntent.getActivity(context,code,ShortcutIntents.confirm(context,ShortcutIntents.WIDGET_BOOT),flags);
        }
        String action = boot ? ShortcutIntents.WIDGET_BOOT : ShortcutIntents.STORAGE;
        return PendingIntent.getBroadcast(context,code,ShortcutIntents.background(context,action),flags);
    }

    public static void savePreference(Context context, JSONObject changes) throws JSONException {
        if (changes.has(CONFIRM)) {
            boolean confirm = changes.getBoolean(CONFIRM);
            if (requiresConfirmation(context) == confirm) return;
            preferences(context).edit().putBoolean(CONFIRM,confirm).apply();
            LaunchWidget.refreshWidgets(context);
        }
    }

    public static void appendPreference(Context context, JSONObject settings) throws JSONException {
        settings.put(CONFIRM,requiresConfirmation(context));
    }
}
