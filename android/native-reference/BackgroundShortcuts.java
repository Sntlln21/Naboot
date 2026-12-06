import android.content.BroadcastReceiver.PendingResult;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.widget.Toast;

import com.woa.helper.web.QuickSettingsActions;
import com.woa.helper.web.ShortcutIntents;
import com.woa.helper.widget.WidgetActions;

import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicBoolean;

/** Executes private QuickBoot broadcasts independently of the launcher activity. */
public final class BackgroundShortcuts {
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor();
    private static final AtomicBoolean running = new AtomicBoolean();

    public static void receive(Context context, Intent intent, PendingResult pending) {
        String action = intent.getAction();
        if (ShortcutIntents.STORAGE.equals(action)) {
            BackgroundMountTile.widget(context,pending);
            return;
        }
        if (!ShortcutIntents.WIDGET_BOOT.equals(action) && !ShortcutIntents.TILE_BOOT.equals(action)
                && !ShortcutIntents.CONFIRMED_BOOT.equals(action)) {
            pending.finish();
            return;
        }
        if (!running.compareAndSet(false,true)) {
            Toast.makeText(context,"QuickBoot is already running.",Toast.LENGTH_SHORT).show();
            pending.finish();
            return;
        }
        long accepted = QuickBootTiming.clock();
        WORKER.execute(() -> {
            try {
                String message = boot(context.getApplicationContext(),action,accepted);
                if (message != null) new Handler(Looper.getMainLooper()).post(() ->
                        Toast.makeText(context.getApplicationContext(),message,Toast.LENGTH_SHORT).show());
            } catch (Exception error) {
                new Handler(Looper.getMainLooper()).post(() -> Toast.makeText(context.getApplicationContext(),
                        "QuickBoot could not complete.",Toast.LENGTH_SHORT).show());
            } finally {
                running.set(false);
                pending.finish();
            }
        });
    }

    private static String boot(Context context, String action, long accepted) throws Exception {
        if (!"nabu".equals(Build.DEVICE)) return "This build supports Xiaomi Pad 5 (nabu) only.";
        synchronized (p4.j) {
            if (p4.k != null || p4.l || p4.m) return "Finish the current device operation first.";
            p4.l = p4.m = true;
        }
        try {
            String rootIssue = BackgroundMountTile.prepareStorage(context);
            if (rootIssue != null) return rootIssue;
            d4.b = context.getSharedPreferences(context.getPackageName() + "_preferences",Context.MODE_PRIVATE)
                    .getString("woa_codename_changer",Build.DEVICE);
            n6.h = context.getFilesDir().getCanonicalPath();
            if (e4.a().isEmpty()) return "A Windows partition was not found.";
            String bootIssue = n6.i();
            if (bootIssue != null) return bootIssue;
            if (needsConfirmation(context,action)) return "Confirmation is enabled. Tap QuickBoot again to confirm.";
            x5 result = QuickBootCache.executeShortcut(context,accepted);
            return result instanceof v5 ? ((v5)result).a : null;
        } finally {
            synchronized (p4.j) {
                p4.l = p4.m = false;
            }
        }
    }

    private static boolean needsConfirmation(Context context, String action) {
        return ShortcutIntents.WIDGET_BOOT.equals(action) && WidgetActions.requiresConfirmation(context)
                || ShortcutIntents.TILE_BOOT.equals(action) && QuickSettingsActions.requiresConfirmation(context);
    }
}
