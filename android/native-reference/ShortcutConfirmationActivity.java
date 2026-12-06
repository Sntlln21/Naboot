package com.woa.helper.web;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;

import com.woa.helper.widget.WidgetActions;

public final class ShortcutConfirmationActivity extends Activity {
    private AlertDialog dialog;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        String action = getIntent().getAction();
        if (!ShortcutIntents.WIDGET_BOOT.equals(action) && !ShortcutIntents.TILE_BOOT.equals(action)) {
            finish();
            return;
        }
        boolean confirm = ShortcutIntents.WIDGET_BOOT.equals(action) ? WidgetActions.requiresConfirmation(this)
                : QuickSettingsActions.requiresConfirmation(this);
        if (!confirm) {
            sendBroadcast(ShortcutIntents.background(this,action));
            finish();
            return;
        }
        dialog = new AlertDialog.Builder(this)
                .setTitle("Boot to Windows?")
                .setMessage("The device will write the UEFI image and restart into Windows.")
                .setNegativeButton(android.R.string.cancel,null)
                .setPositiveButton("Boot to Windows",(prompt,button) ->
                        sendBroadcast(ShortcutIntents.background(this,ShortcutIntents.CONFIRMED_BOOT)))
                .create();
        dialog.setOnDismissListener(prompt -> finish());
        dialog.show();
    }

    @Override protected void onDestroy() {
        if (dialog != null) {
            dialog.setOnDismissListener(null);
            dialog.dismiss();
        }
        super.onDestroy();
    }
}
