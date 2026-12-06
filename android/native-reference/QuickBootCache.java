import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.UUID;

/** Prepares Quickboot paths on a device refresh and binds them to the current Android boot. */
public final class QuickBootCache {
    private static final String UNAVAILABLE = "Quickboot needs a verified boot target and UEFI image. Use Refresh on Boot to prepare it.";
    private static final String BOOT_ID = "/proc/sys/kernel/random/boot_id";
    private static final ThreadLocal<Plan> active = new ThreadLocal<>();
    private static volatile Plan prepared;

    private static final class Plan {
        final String bootId, slot, block, identity, preference;
        final u image;
        volatile long confirmedAt, queuedMs, preflightMs;
        Plan(String bootId, String slot, String block, String identity, String preference, u image) {
            this.bootId = bootId;
            this.slot = slot;
            this.block = block;
            this.identity = identity;
            this.preference = preference;
            this.image = image;
        }
    }

    public static void warm(Context activity, JSONObject status) throws JSONException {
        QuickBootTiming.attach(activity,status);
        if (status.optBoolean("operationBusy")) {
            status.put("quickBootReady",prepared != null);
            return;
        }
        Plan next = null;
        if (status.optBoolean("deviceSupported") && !RootManager.isRooted()) {
            status.put("rootMessage",RootManager.failure());
        }
        JSONObject image = status.optJSONObject("primaryImage");
        if (RootManager.isRooted() && image != null && image.optBoolean("ready")) {
            String path = image.optString("path");
            String source = preference(activity);
            String slot = status.optString("slot");
            Plan current = prepared;
            if (current != null && current.image.c.equals(path) && current.preference.equals(source)
                    && current.slot.equals("_" + slot.toLowerCase(java.util.Locale.ROOT))) {
                status.put("quickBootReady",true).put("quickBootNotice","");
                return;
            }
            String block = n6.d();
            if (path.startsWith("/") && path.length() <= 4096 && slot.matches("[AB]")
                    && block.matches("/dev/block/[A-Za-z0-9_./:-]+")) {
                try {
                    String metadata = DualBootTools.root("cat " + BOOT_ID + " && stat -c '%t:%T' " + quote(block),false);
                    String[] fields = metadata.trim().split("\\s+");
                    if (fields.length == 2 && fields[1].matches("[0-9a-fA-F]{1,8}:[0-9a-fA-F]{1,8}")) {
                        String id = UUID.fromString(fields[0]).toString();
                        next = new Plan(id,"_" + slot.toLowerCase(java.util.Locale.ROOT),block,fields[1],source,
                                new u(image.optString("source"),image.optString("name"),path,""));
                    }
                } catch (IOException | IllegalArgumentException ignored) {
                    // A plan requires positive identity evidence. The next manual refresh can prepare it.
                }
            }
        }
        prepared = next;
        QuickBootPrepared.invalidate(next);
        SharedPreferences preferences = activity.getSharedPreferences("quickboot_paths",0);
        SharedPreferences.Editor editor = preferences.edit();
        if (next == null) editor.clear();
        else editor.putString("androidBootId",next.bootId).putString("bootSlot",next.slot).putString("bootBlock",next.block)
                .putString("blockIdentity",next.identity).putString("uefiPath",next.image.c)
                .putString("sourcePreference",next.preference);
        editor.apply();
        status.put("quickBootReady",next != null).put("quickBootNotice",next == null ? UNAVAILABLE : "");
    }

    private static String preference(Context activity) {
        return activity.getSharedPreferences("native_companion",0).getString("primary_boot_source","auto");
    }

    public static JSONObject prepare(Activity activity) throws JSONException {
        Plan plan = prepared;
        return QuickBootPrepared.prepare(activity,plan,plan == null ? null : plan.image);
    }

    static boolean ready() {
        return prepared != null;
    }

    public static u preflight(v resolver, String mode, String preference, JSONObject args) {
        if (!"Quick".equals(args.optString("mode"))) return resolver.h(mode,preference);
        Plan plan = prepared;
        if (plan == null || !plan.preference.equals(preference)) return missing(UNAVAILABLE);
        if (args.has("expectedImagePath") && !plan.image.c.equals(args.optString("expectedImagePath"))) {
            return missing("The selected UEFI path changed. Refresh Boot status and confirm the current image.");
        }
        long start = QuickBootTiming.clock();
        try {
            DualBootTools.root("( " + guard(plan) + " && [ -f " + quote(plan.image.c) + " ] )",false);
            long accepted = args.optLong(QuickBootTiming.ACCEPTED_AT,start);
            plan.confirmedAt = accepted > 0 && accepted <= start ? accepted : start;
            plan.queuedMs = start - plan.confirmedAt;
            plan.preflightMs = QuickBootTiming.clock() - start;
            return plan.image;
        } catch (IOException unavailable) {
            if (prepared == plan) { prepared = null; QuickBootPrepared.invalidate(null); }
            return missing("The cached UEFI file or boot block is unavailable or changed. Refresh Boot status and try again.");
        }
    }

    private static u missing(String message) { return new u("device","uefi.img","",message); }

    public static String unavailableCode(JSONObject args) {
        return "Quick".equals(args.optString("mode")) ? "QUICKBOOT_UNAVAILABLE" : "UEFI_REQUIRED";
    }

    static x5 executeShortcut(Context context, long accepted) throws JSONException {
        v resolver = new v(context.getFilesDir());
        String source = preference(context);
        if (!ready()) {
            u image = resolver.h("Primary",source);
            if (!image.a()) return new v5(image.d);
            String suffix = u5.a.a("getprop ro.boot.slot_suffix",false).trim();
            String slot = "_a".equals(suffix) ? "A" : "_b".equals(suffix) ? "B" : "";
            JSONObject status = new JSONObject().put("deviceSupported",true).put("slot",slot)
                    .put("primaryImage",new JSONObject().put("ready",true)
                            .put("path",image.c).put("source",image.a).put("name",image.b));
            warm(context,status);
        }
        u image = preflight(resolver,"Primary",source,new JSONObject().put("mode","Quick")
                .put(QuickBootTiming.ACCEPTED_AT,accepted));
        if (!image.a()) return new v5(image.d);
        return execute(context,"Quick",image.c,() -> {
            p4.stampBackup(context);
            return n6.b;
        });
    }

    public static x5 execute(Context activity, String selectedMode, String expected, h2 stamp) {
        if (!"Quick".equals(selectedMode)) {
            return d4.r(activity,"Backup".equals(selectedMode) ? "Backup" : "Primary",expected,stamp);
        }
        Plan plan = prepared;
        if (plan == null || !plan.preference.equals(preference(activity))) return new v5(UNAVAILABLE);
        if (expected != null && !plan.image.c.equals(expected)) {
            return new v5("The UEFI path changed. Refresh boot status and confirm the current image.");
        }
        active.set(plan);
        QuickBootTiming.begin(activity,plan.confirmedAt,plan.queuedMs,plan.preflightMs);
        QuickBootPrepared.begin(plan);
        boolean failed = true;
        try {
            x5 result = d4.r(activity,"Primary",plan.image.c,stamp);
            failed = result instanceof v5;
            return result;
        } finally {
            QuickBootPrepared.finish();
            try { QuickBootTiming.finish(failed); }
            finally { active.remove(); }
        }
    }

    public static String bootBlock() {
        Plan plan = active.get();
        return plan == null ? null : plan.block;
    }

    public static u image() {
        Plan plan = active.get();
        return plan == null ? null : plan.image;
    }

    /** Puts the write and readback in one persistent-shell job. Reboot follows the verified journal transition. */
    public static x5 write(String staged, String block, long bytes, String digest) {
        Plan plan = active.get();
        if (plan == null) return null;
        if (!block.equals(plan.block) || bytes < 1048576 || bytes > 134217728 || !digest.matches("[a-f0-9]{64}")) {
            return new v5("The verified boot target or image changed.");
        }
        String path = quote(staged);
        String target = quote(block);
        String command = "( set -o pipefail; "
                + "if ! ( " + guard(plan) + " && [ -f " + path + " ] && [ ! -L " + path + " ]"
                + " && [ \"$(stat -c %s " + path + ")\" = " + bytes + " ]"
                + " && input=$(sha256sum " + path + ") && [ \"${input%% *}\" = " + digest + " ] ); "
                + "then printf '%s\\n' 'The prepared boot target or UEFI image changed.' >&2; exit 1; fi; "
                + "dd if=" + path + " of=" + target + " bs=4M conv=fsync"
                + " && readback=$(head -c " + bytes + " " + target + " | sha256sum)"
                + " && [ \"${readback%% *}\" = " + digest + " ] )";
        long started = QuickBootTiming.clock();
        try { return u5.a.b(command,false); }
        finally { QuickBootTiming.endPhase("writeAndVerifyMs",started); }
    }

    public static String journalBootId() {
        Plan plan = active.get();
        return plan == null ? r.f("/system/bin/cat " + BOOT_ID) : plan.bootId;
    }

    public static String journalSlot() {
        Plan plan = active.get();
        return plan == null ? r.f("/system/bin/getprop ro.boot.slot_suffix") : plan.slot;
    }

    public static String rebootCommand() {
        BootProgress.rebooting();
        if (active.get() == null) return "/system/bin/svc power reboot";
        QuickBootTiming.beforeReboot();
        return "/system/bin/reboot";
    }

    private static String guard(Plan plan) {
        String block = quote(plan.block);
        return "[ -b " + block + " ] && [ \"$(cat " + BOOT_ID + ")\" = " + quote(plan.bootId) + " ]"
                + " && [ \"$(stat -c '%t:%T' " + block + ")\" = " + quote(plan.identity) + " ]";
    }

    private static String quote(String value) { return "'" + value.replace("'", "'\"'\"'") + "'"; }
}
