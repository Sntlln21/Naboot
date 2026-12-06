package com.woa.helper.web;

import android.content.Context;
import android.content.Intent;

public final class ShortcutIntents {
    public static final String STORAGE = "woa.shortcut.storage";
    public static final String WIDGET_BOOT = "woa.shortcut.widget_boot";
    public static final String TILE_BOOT = "woa.shortcut.tile_boot";
    public static final String CONFIRMED_BOOT = "woa.shortcut.confirmed_boot";

    private ShortcutIntents() {}

    public static Intent background(Context context, String action) {
        return new Intent(action).setClassName(context,"com.woa.helper.web.ShortcutReceiver");
    }

    public static Intent confirm(Context context, String source) {
        return new Intent(context,ShortcutConfirmationActivity.class)
                .setAction(source)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS);
    }
}
