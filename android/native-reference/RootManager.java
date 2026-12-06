import android.os.Build;
import com.woa.helper.web.CompanionActivity;

import java.util.IdentityHashMap;
import java.util.Map;

/** Owns process-wide authorization and the existing persistent root sessions. */
public final class RootManager {
    private static final RootManager INSTANCE = new RootManager();
    private final Map<Object, Boolean> authenticated = new IdentityHashMap<>(2);
    private boolean initialized;
    private volatile boolean rooted;

    private RootManager() {}

    static void initialize(g5 shells, String path, h callback) {
        synchronized (INSTANCE) {
            if (INSTANCE.initialized) return;
            INSTANCE.initialized = true;
            shells.c(path, callback);
            INSTANCE.rooted = verified(shells, shells.e);
        }
    }

    static boolean verified(g5 shells, Object session) {
        if (!(session instanceof s5)) return false;
        s5 shell = (s5) session;
        synchronized (INSTANCE) {
            if (shell.a < 1 || !shell.b.isAlive()) {
                INSTANCE.authenticated.remove(session);
                if (session == shells.e) INSTANCE.rooted = false;
                return false;
            }
            Boolean result = INSTANCE.authenticated.get(session);
            if (result == null) {
                result = shells.verifyUidLegacy(session);
                INSTANCE.authenticated.put(session, result);
            }
            return result;
        }
    }

    public static boolean isRooted() {
        return INSTANCE.rooted && verified(u5.b, u5.b.e);
    }

    public static String failure() {
        if (!"nabu".equals(Build.DEVICE)) return "This build supports Xiaomi Pad 5 (nabu) only.";
        return isRooted() ? null : "Root access is unavailable for this app session. Grant it in your root manager, then restart WOA Helper.";
    }

    public static void nativeOperationClosed(CompanionActivity activity) {
        if (activity.a != null && !activity.isDestroyed() && !activity.isFinishing()) {
            activity.a.evaluateJavascript("window.WOANative?.onOperationClosed()", null);
        }
    }
}
