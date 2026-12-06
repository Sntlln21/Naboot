import android.content.BroadcastReceiver.PendingResult;
import android.content.ComponentName;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.service.quicksettings.TileService;
import android.widget.Toast;

import com.woa.helper.web.QuickSettingsActions;
import com.woa.helper.widget.LaunchWidget;
import com.woa.helper.widget.MountWidget;

import org.json.JSONObject;

import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicBoolean;

/** Toggles the live mount from System UI using the same shell and lock as the app. */
public final class BackgroundMountTile {
    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor();
    private static final AtomicBoolean running = new AtomicBoolean();

    public static void toggle(TileService service) {
        QuickSettingsActions.runUnlocked(service,() -> enqueue(service.getApplicationContext(),service,null));
    }

    public static void widget(Context context, PendingResult pending) {
        enqueue(context.getApplicationContext(),null,pending);
    }

    private static void enqueue(Context context, TileService service, PendingResult pending) {
        if (!running.compareAndSet(false,true)) {
            Toast.makeText(context,"Windows storage is already being toggled.",Toast.LENGTH_SHORT).show();
            if (pending != null) pending.finish();
            return;
        }
        WORKER.execute(() -> {
            String message;
            try {
                message = toggleStorage(context);
            } catch (Exception error) {
                message = error.getMessage();
                if (message == null || message.isEmpty()) message = "Windows storage could not be toggled.";
            } finally {
                running.set(false);
            }
            String result = message;
            new Handler(Looper.getMainLooper()).post(() -> {
                try {
                    if (service != null) QuickSettingsActions.showMountState(service);
                    else TileService.requestListeningState(context,new ComponentName(context,"com.woa.helper.main.MountTile"));
                    TileOperations.refreshActiveApp();
                    Toast.makeText(context,result,Toast.LENGTH_SHORT).show();
                } finally {
                    if (pending != null) pending.finish();
                }
            });
        });
    }

    static String prepareStorage(Context context) {
        u5.a.d(context.getFilesDir(),context.getAssets());
        String rootIssue = RootManager.failure();
        if (rootIssue != null) return rootIssue;
        if (!u5.b.d() || !u5.b.l || !RootManager.verified(u5.b,u5.b.f)) {
            return "The root mount session is unavailable.";
        }
        e4.c = l5.g(context) ? "/mnt/Windows"
                : android.os.Environment.getExternalStorageDirectory().getPath() + "/Windows";
        e4.d = l5.h(context);
        return null;
    }

    private static String toggleStorage(Context context) throws Exception {
        synchronized (p4.j) {
            if (p4.k != null || p4.l || p4.m) return "Finish the current device operation first.";
            p4.l = p4.m = true;
        }
        try {
            String issue = prepareStorage(context);
            if (issue != null) return issue;
            JSONObject before = WindowsMounts.snapshot();
            String state = before.getString("windowsMountState");
            if (!state.equals("mounted") && !state.equals("unmounted")) {
                LaunchWidget.captureMountStatus(context,before);
                return before.optString("windowsMountNotice","Windows mount state could not be verified.");
            }
            boolean mount = state.equals("unmounted");
            x5 result = mount ? WindowsMounts.mount() : e4.e();
            JSONObject after = WindowsMounts.snapshot();
            LaunchWidget.captureMountStatus(context,after);
            if (result instanceof v5) return ((v5) result).a;
            if (!(mount ? "mounted" : "unmounted").equals(after.optString("windowsMountState"))) {
                return "Windows mount status could not be confirmed.";
            }
            MountWidget.a(context,mount);
            return mount ? "Windows mounted" : "Windows unmounted";
        } finally {
            synchronized (p4.j) {
                p4.l = p4.m = false;
            }
        }
    }
}
