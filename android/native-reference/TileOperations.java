import com.woa.helper.web.CompanionActivity;
import com.woa.helper.widget.LaunchWidget;

import java.lang.ref.WeakReference;

/** Refreshes a running app after storage changes made outside its UI. */
public final class TileOperations {
    private static WeakReference<CompanionActivity> activeApp = new WeakReference<>(null);

    static void refreshActiveApp() {
        CompanionActivity activity = activeApp.get();
        if (activity != null) RootManager.nativeOperationClosed(activity);
    }

    public static String resume(CompanionActivity activity, i4 device, boolean pending) {
        activeApp = new WeakReference<>(activity);
        return LaunchWidget.resumeJavascript(activity,pending);
    }
}
