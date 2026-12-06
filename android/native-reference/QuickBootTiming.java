import android.content.Context;
import android.os.SystemClock;
import org.json.JSONException;
import org.json.JSONObject;

/** Records elapsed time on Android up to the request to reboot. */
public final class QuickBootTiming {
    private static final String KEY = "last";
    static final String ACCEPTED_AT = "quickbootAcceptedAt";
    private static final ThreadLocal<QuickBootTiming> active = new ThreadLocal<>();
    private final Context activity;
    private final long started;
    private final JSONObject timings = new JSONObject();
    private boolean stored;

    private QuickBootTiming(Context activity, long started) {
        this.activity = activity;
        this.started = started;
    }

    public static void markBrowserRequest(String action, JSONObject message) {
        if (!"boot_windows".equals(action)) return;
        JSONObject args = message.optJSONObject("args");
        if (args == null || !"Quick".equals(args.optString("mode"))
                || !Boolean.TRUE.equals(args.opt("confirmed"))) return;
        try { args.put(ACCEPTED_AT,clock()); }
        catch (JSONException ignored) {}
    }

    static void begin(Context activity, long started, long queued, long preflight) {
        QuickBootTiming attempt = new QuickBootTiming(activity,started == 0 ? clock() : started);
        active.set(attempt);
        attempt.put("queuedMs", queued);
        attempt.put("preflightMs", preflight);
    }

    static long clock() { return SystemClock.elapsedRealtime(); }

    static void endPhase(String phase, long start) { elapsed(phase, clock() - start); }

    static void elapsed(String phase, long elapsed) {
        QuickBootTiming current = active.get();
        if (current != null) current.put(phase, Math.max(0, elapsed));
    }

    private void put(String key, Object value) {
        try { timings.put(key,value); }
        catch (JSONException ignored) {}
    }

    public static Object windowsBackup(h operation) throws java.io.IOException {
        BootProgress.backingUp();
        long start = clock();
        try { return operation.a(); }
        finally { endPhase("windowsBackupMs",start); }
    }

    public static x5 unmountWindows() {
        long start = clock();
        try { return e4.e(); }
        finally { endPhase("unmountMs",start); }
    }

    public static x5 androidBackup(n6 helper, String block, String path, boolean mount) {
        BootProgress.backingUp();
        long start = clock();
        try { return helper.f(block,path,mount); }
        finally { endPhase("androidBackupMs",start); }
    }

    static void beforeReboot() {
        QuickBootTiming current = active.get();
        if (current != null) current.store("reboot_requested", true);
    }

    static void finish(boolean failed) {
        QuickBootTiming current = active.get();
        try {
            if (current != null && (failed || !current.stored)) current.store(failed ? "stopped" : "finished",false);
        } finally { active.remove(); }
    }

    private void store(String outcome, boolean durable) {
        put("elapsedMs",Math.max(0,clock() - started));
        put("outcome",outcome);
        android.content.SharedPreferences.Editor change = activity.getSharedPreferences("quickboot_timing",0)
                .edit().putString(KEY,timings.toString());
        if (durable) stored = change.commit();
        else change.apply();
    }

    public static void attach(Context activity, JSONObject status) throws JSONException {
        String saved = activity.getSharedPreferences("quickboot_timing",0).getString(KEY,"");
        if (saved.isEmpty() || saved.length() > 2048) return;
        try { status.put("quickBootTiming",new JSONObject(saved)); }
        catch (JSONException ignored) {}
    }
}
