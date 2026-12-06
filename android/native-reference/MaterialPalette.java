package com.woa.helper.web;

import android.app.WallpaperColors;
import android.app.WallpaperManager;
import android.content.Context;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.graphics.Color;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.WebView;

import java.util.Locale;
import java.util.WeakHashMap;
import org.json.JSONException;
import org.json.JSONObject;

/** Resolves system colors for the Activity and publishes them to the bundled page. */
public final class MaterialPalette {
    private static final String[] ROLES = {
        "bg", "surface", "ink", "muted", "edge", "strongedge", "iconbg",
        "accent", "accent-hover", "on-accent", "accent-soft", "selection-fill", "selection-ink"
    };
    private static final String[] SYSTEM_ROLES = {
        "surface", "surface_container_low", "on_surface", "on_surface_variant",
        "outline_variant", "outline", "surface_container_high",
        "primary", "", "on_primary", "primary_container", "secondary_container",
        "on_secondary_container"
    };
    private static final String[] LIGHT = {
        "neutral1_10", "neutral1_50", "neutral1_900", "neutral2_700", "neutral2_100",
        "neutral2_200", "neutral1_100", "accent1_600", "accent1_700", "accent1_0",
        "accent1_100", "accent2_100", "accent2_800"
    };
    private static final String[] DARK = {
        "neutral1_900", "neutral1_800", "neutral1_50", "neutral2_300", "neutral2_700",
        "neutral2_600", "neutral1_700", "accent1_200", "accent1_100", "accent1_800",
        "accent1_700", "accent2_700", "accent2_100"
    };
    private static final WeakHashMap<CompanionActivity, WallpaperManager.OnColorsChangedListener>
            LISTENERS = new WeakHashMap<>();

    private MaterialPalette() {}

    public static void resume(CompanionActivity activity) {
        if (Build.VERSION.SDK_INT >= 27 && !LISTENERS.containsKey(activity)) {
            try {
                WallpaperManager manager = WallpaperManager.getInstance(activity);
                WallpaperManager.OnColorsChangedListener listener = (colors, which) -> {
                    if ((which & WallpaperManager.FLAG_SYSTEM) != 0) update(activity);
                };
                manager.addOnColorsChangedListener(listener, new Handler(Looper.getMainLooper()));
                LISTENERS.put(activity, listener);
            } catch (RuntimeException exception) {
                Log.d("WoaMaterial", "Wallpaper updates are unavailable", exception);
            }
        }
        update(activity);
    }

    public static void pause(CompanionActivity activity) {
        if (Build.VERSION.SDK_INT >= 27) {
            WallpaperManager.OnColorsChangedListener listener = LISTENERS.remove(activity);
            if (listener != null) WallpaperManager.getInstance(activity).removeOnColorsChangedListener(listener);
        }
    }

    public static void update(CompanionActivity activity) {
        WebView view = activity.a;
        if (view == null || activity.isDestroyed() || activity.isFinishing()) return;
        JSONObject palette = null;
        try {
            JSONObject light = read(activity, false);
            JSONObject dark = read(activity, true);
            if (light.has("accent") && dark.has("accent")) {
                palette = new JSONObject().put("light", light).put("dark", dark);
            }
        } catch (JSONException exception) {
            Log.w("WoaMaterial", "Could not send system colors", exception);
        }
        String appearance = isDark(activity.getResources()) ? "dark" : "light";
        view.evaluateJavascript("window.WOANative?.onMaterialPalette(" + palette + ","
                + JSONObject.quote(appearance) + ")", null);
    }

    static boolean isDark(Resources resources) {
        int night = resources.getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return night == Configuration.UI_MODE_NIGHT_YES;
    }

    static JSONObject read(Context context, boolean dark) throws JSONException {
        JSONObject result = new JSONObject();
        if (Build.VERSION.SDK_INT >= 31) {
            Resources resources = context.getResources();
            String[] tones = dark ? DARK : LIGHT;
            String suffix = dark ? "_dark" : "_light";
            for (int i = 0; i < ROLES.length; i++) {
                Integer color = SYSTEM_ROLES[i].isEmpty() ? null
                        : systemColor(resources, SYSTEM_ROLES[i] + suffix);
                if (color == null) color = systemColor(resources, tones[i]);
                if (color != null) result.put(ROLES[i], hex(color));
            }
        }
        if (result.has("accent") || Build.VERSION.SDK_INT < 27) return result;

        try {
            WallpaperColors colors = WallpaperManager.getInstance(context)
                    .getWallpaperColors(WallpaperManager.FLAG_SYSTEM);
            if (colors != null) return fromWallpaper(colors.getPrimaryColor().toArgb(), dark);
        } catch (RuntimeException exception) {
            Log.d("WoaMaterial", "Wallpaper colors are unavailable", exception);
        }
        return result;
    }

    private static Integer systemColor(Resources resources, String name) {
        int id = resources.getIdentifier("system_" + name, "color", "android");
        if (id == 0) return null;
        try {
            return resources.getColor(id, null);
        } catch (Resources.NotFoundException exception) {
            return null;
        }
    }

    private static JSONObject fromWallpaper(int seed, boolean dark) throws JSONException {
        int primary = blend(seed, Color.BLACK, .54f);
        int lightPrimary = blend(seed, Color.WHITE, .68f);
        int[] colors = dark ? new int[] {
            blend(0xff101014, seed, .08f), blend(0xff1b1a20, seed, .12f), 0xfff4f1f5, 0xffd3ced8,
            blend(0xff38343d, seed, .14f), blend(0xff55505d, seed, .15f),
            blend(0xff272530, seed, .18f), lightPrimary, blend(seed, Color.WHITE, .80f),
            0xff211a28, blend(0xff2a2530, seed, .22f), blend(0xff413947, seed, .26f), 0xfff4f1f5
        } : new int[] {
            blend(Color.WHITE, seed, .03f), blend(Color.WHITE, seed, .06f), 0xff211c24, 0xff4e4553,
            blend(Color.WHITE, seed, .14f), blend(Color.WHITE, seed, .26f),
            blend(Color.WHITE, seed, .12f), primary, blend(primary, Color.BLACK, .18f),
            Color.WHITE, blend(Color.WHITE, seed, .17f), blend(Color.WHITE, seed, .22f), 0xff211c24
        };
        JSONObject palette = new JSONObject();
        for (int i = 0; i < ROLES.length; i++) palette.put(ROLES[i], hex(colors[i]));
        return palette;
    }

    private static int blend(int base, int target, float amount) {
        return Color.rgb(Math.round(Color.red(base) * (1 - amount) + Color.red(target) * amount),
                Math.round(Color.green(base) * (1 - amount) + Color.green(target) * amount),
                Math.round(Color.blue(base) * (1 - amount) + Color.blue(target) * amount));
    }

    private static String hex(int color) {
        return String.format(Locale.ROOT, "#%06x", color & 0x00ffffff);
    }
}
