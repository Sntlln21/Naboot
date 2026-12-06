import com.woa.helper.web.CompanionActivity;
import org.json.JSONObject;

/** Reports verified Windows boot milestones without changing the boot worker's commands. */
public final class BootProgress {
    private static volatile p4 owner;
    private static final ThreadLocal<p4> worker = new ThreadLocal<>();

    public static void start(p4 operation) {
        owner = operation;
        publish(operation,"started",-1,"");
    }

    public static boolean active(p4 operation) {
        return owner == operation;
    }

    public static void attachWorker(p4 operation) {
        if (active(operation)) worker.set(operation);
    }

    public static void phase(int index) {
        p4 operation = worker.get();
        if (operation != null) publish(operation,"phase",index,"");
    }

    public static void backingUp() { phase(0); }
    public static void writing() { phase(1); }
    public static void verifying() { phase(2); }
    public static void rebooting() { phase(3); }

    public static boolean finish(p4 operation, x5 result) {
        if (!active(operation)) return false;
        owner = null;
        worker.remove();
        operation.h();
        if (result instanceof v5) publish(operation,"failed",-1,((v5) result).a);
        else publish(operation,"finished",4,"");
        return true;
    }

    public static void abandoned(p4 operation) {
        if (active(operation)) finish(operation,new v5("Windows boot did not start."));
    }

    private static void publish(p4 operation, String kind, int index, String message) {
        CompanionActivity activity = operation.a;
        String script = "window.WOANative?.onBootProgress(" + JSONObject.quote(kind) + "," + index
                + "," + JSONObject.quote(message == null ? "" : message) + ")";
        activity.runOnUiThread(() -> {
            if (activity.a != null && !activity.isDestroyed() && !activity.isFinishing()) {
                activity.a.evaluateJavascript(script,null);
            }
        });
    }
}
