import android.app.Activity;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.util.Objects;

/** Holds at most one verified private UEFI copy, bound to its source and boot plan. */
public final class QuickBootPrepared {
    private static final Object lock = new Object();
    private static final ThreadLocal<Active> active = new ThreadLocal<>();
    private static boolean cleaned;
    private static Stage warmStage;

    private static final class Stage {
        final Object plan;
        final t copy;
        final String digest;
        final long millis;
        Stage(Object plan, t copy, String digest, long millis) {
            this.plan = plan;
            this.copy = copy;
            this.digest = digest;
            this.millis = millis;
        }
    }

    private static final class Active {
        final Object plan;
        File file;
        String digest;
        Active(Object plan) { this.plan = plan; }
    }

    public static JSONObject prepare(Activity activity, Object plan, u image) throws JSONException {
        synchronized (lock) {
            JSONObject response = new JSONObject().put("ok",true);
            if (plan == null || image == null) return response.put("prepared",false);
            if (warmStage != null && warmStage.plan == plan && warmStage.copy.a.isFile()) return response.put("prepared",true);
            discard();
            File directory = new File(activity.getCacheDir(),"quickboot");
            if (!directory.isDirectory() && !directory.mkdirs()) return response.put("prepared",false);
            if (!cleaned) {
                cleaned = true;
                File[] files = directory.listFiles();
                if (files != null) for (File file : files) {
                    if (file.getName().matches("quickboot-source-[0-9a-fA-F-]+\\.img")) file.delete();
                }
            }
            long started = QuickBootTiming.clock();
            v reader = new v(directory);
            t copy = null;
            try {
                copy = reader.stageLegacy(image,image.c);
                String digest = reader.c(copy.a.getPath());
                if (!digest.matches("[a-f0-9]{64}")) return response.put("prepared",false);
                warmStage = new Stage(plan,copy,digest,QuickBootTiming.clock() - started);
                copy = null;
                return response.put("prepared",true);
            } catch (Exception ignored) {
                return response.put("prepared",false);
            } finally { if (copy != null) copy.close(); }
        }
    }

    static void invalidate(Object plan) {
        synchronized (lock) {
            if (warmStage != null && warmStage.plan != plan) discard();
        }
    }

    private static void discard() {
        Stage previous = warmStage;
        warmStage = null;
        if (previous != null) previous.copy.close();
    }

    static void begin(Object plan) { active.set(new Active(plan)); }
    static void finish() { active.remove(); }

    public static t staging(v reader, u selected, String expected) {
        Active attempt = active.get();
        if (attempt == null) return reader.stageLegacy(selected,expected);
        long started = QuickBootTiming.clock();
        try {
            synchronized (lock) {
                if (warmStage != null && warmStage.plan == attempt.plan) {
                    Stage candidate = warmStage;
                    boolean matches;
                    try {
                        matches = (expected == null || expected.equals(selected.c))
                                && candidate.copy.a.isFile() && candidate.digest.equals(reader.c(selected.c));
                    } catch (RuntimeException unavailable) { matches = false; }
                    if (matches) {
                        warmStage = null;
                        attempt.file = candidate.copy.a;
                        attempt.digest = candidate.digest;
                        QuickBootTiming.elapsed("preparedAheadMs",candidate.millis);
                        return candidate.copy;
                    }
                    discard();
                }
            }
            t copy = reader.stageLegacy(selected,expected);
            attempt.file = copy.a;
            return copy;
        } finally { QuickBootTiming.endPhase("uefiMs",started); }
    }

    public static void journaled(File file, String digest) {
        Active attempt = active.get();
        if (attempt == null || !Objects.equals(attempt.file,file)) return;
        if (!digest.matches("[a-f0-9]{64}") || attempt.digest != null && !attempt.digest.equals(digest)) {
            throw new IllegalStateException("The prepared UEFI image changed. Nothing was flashed.");
        }
        attempt.digest = digest;
    }

    public static boolean reuse(String path, String digest) {
        Active attempt = active.get();
        if (attempt == null || attempt.file == null || !digest.equals(attempt.digest)) return false;
        try { return path.equals(attempt.file.getCanonicalPath()); }
        catch (java.io.IOException invalid) { return false; }
    }
}
