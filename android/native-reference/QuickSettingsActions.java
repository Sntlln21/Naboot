package com.woa.helper.web;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

import com.woa.helper.widget.LaunchWidget;

import org.json.JSONObject;


public final class QuickSettingsActions {
    private static final String CONFIRM = "woa quickboot confirmation";
    private static final String SECURE = "woa secure tile";

    public static void boot(TileService service) {
        runUnlocked(service,() -> {
            if (requiresConfirmation(service)) showConfirmation(service);
            else service.sendBroadcast(ShortcutIntents.background(service,ShortcutIntents.TILE_BOOT));
        });
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(context.getPackageName() + "_preferences",Context.MODE_PRIVATE);
    }

    public static boolean requiresConfirmation(Context context) {
        return preferences(context).getBoolean(CONFIRM,false);
    }

    public static void runUnlocked(TileService service, Runnable operation) {
        if (!"nabu".equals(Build.DEVICE)) return;
        if (service.isLocked() && !preferences(service).getBoolean(SECURE,false)) {
            service.unlockAndRun(operation);
        } else {
            operation.run();
        }
    }

    private static void showConfirmation(TileService service) {
        Intent intent = ShortcutIntents.confirm(service,ShortcutIntents.TILE_BOOT);
        if (Build.VERSION.SDK_INT >= 34) {
            service.startActivityAndCollapse(PendingIntent.getActivity(service,51,intent,
                    PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_CANCEL_CURRENT));
        } else {
            service.startActivityAndCollapse(intent);
        }
    }

    public static void showBootState(TileService service) {
        Tile tile = service.getQsTile();
        if (tile == null) return;
        tile.setState("nabu".equals(Build.DEVICE) ? Tile.STATE_INACTIVE : Tile.STATE_UNAVAILABLE);
        if (Build.VERSION.SDK_INT >= 29) {
            tile.setSubtitle(requiresConfirmation(service) ? "Confirmation on" : "Confirmation off");
        }
        tile.updateTile();
    }

    public static void showMountState(TileService service) {
        Tile tile = service.getQsTile();
        if (tile == null) return;
        JSONObject status = LaunchWidget.cachedStatus(service);
        boolean mounted = status.optBoolean("mounted");
        String mountState = status.optString("windowsMountState");
        tile.setState("nabu".equals(Build.DEVICE) ? (mounted ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE) : Tile.STATE_UNAVAILABLE);
        tile.setLabel(mounted ? "Unmount Windows" : "Mount Windows");
        if (Build.VERSION.SDK_INT >= 29) {
            String subtitle;
            switch (mountState) {
                case "elsewhere": subtitle = "Mounted elsewhere"; break;
                case "blocked": subtitle = "Mount blocked"; break;
                case "unknown": subtitle = "Mount status unknown"; break;
                default: subtitle = status.has("mounted") ? (mounted ? "Mounted" : "Not mounted") : "Tap to check storage";
            }
            tile.setSubtitle(subtitle);
        }
        tile.updateTile();
    }
}
