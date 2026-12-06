import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Resolves a Windows partition in the same root mount namespace used by the driver. */
public final class WindowsMounts {
    private static final ThreadLocal<Probe> statusProbe = new ThreadLocal<>();

    static final class Entry {
        final String id, root, path, type, source;
        final boolean writable;

        Entry(String id, String root, String path, String type, String source, String options, String superOptions) {
            this.id = id;
            this.root = root;
            this.path = path;
            this.type = type;
            this.source = source;
            writable = options.split(",")[0].equals("rw") && superOptions.split(",")[0].equals("rw");
        }
    }

    static List<Entry> parse(String table) throws IOException {
        List<Entry> entries = new ArrayList<>();
        for (String line : table.split("\\n")) {
            String[] row = line.split(" ");
            int separator = 6;
            while (separator < row.length && !row[separator].equals("-")) separator++;
            if (separator + 3 >= row.length || !row[2].matches("[0-9]+:[0-9]+")) {
                throw new IOException("The mount table could not be read.");
            }
            entries.add(new Entry(row[2], unescape(row[3]), unescape(row[4]), row[separator + 1],
                    unescape(row[separator + 2]), row[5], row[separator + 3]));
        }
        return entries;
    }

    private static String unescape(String value) {
        return value.replace("\\040", " ").replace("\\011", "\t").replace("\\012", "\n").replace("\\134", "\\");
    }

    interface Resolver { String resolve(String source); }

    private static boolean filesystem(Entry row) {
        return row.type.equals("ntfs") || row.type.equals("ntfs3") || row.type.equals("fuseblk")
                || row.type.equals("fuse") || row.type.startsWith("fuse.ntfs");
    }

    private static boolean deviceMatches(Entry row, String device, String deviceId, Resolver resolver) {
        if (!deviceId.isEmpty() && row.id.equals(deviceId)) return true;
        if (row.source.equals(device)) return true;
        return filesystem(row) && row.source.matches("/dev/[A-Za-z0-9_./:-]+")
                && device.equals(resolver.resolve(row.source));
    }

    static final class Probe {
        final String state, path, message;
        final Entry mounted;

        Probe(String state, String path, String message, Entry mounted) {
            this.state = state;
            this.path = path;
            this.message = message;
            this.mounted = mounted;
        }
    }

    static Probe classify(List<Entry> entries, String device, String id, String target,
                          String canonical, Resolver resolver) {
        Entry mounted = null;
        Entry elsewhere = null;
        boolean occupied = false;
        boolean nested = false;
        for (Entry row : entries) {
            if (row.path.startsWith(target + "/") || row.path.startsWith(canonical + "/")) nested = true;
            boolean here = row.path.equals(target) || row.path.equals(canonical);
            boolean same = deviceMatches(row, device, id, resolver);
            if (here) {
                if (same && filesystem(row) && row.root.equals("/") && mounted == null) mounted = row;
                else occupied = true;
            } else if (same) {
                elsewhere = row;
            }
        }
        if (occupied) return new Probe("blocked", target, "A different or overlapping mount is using the Windows mount folder: " + target, null);
        if (nested) return new Probe("blocked", target, "A filesystem is mounted inside the Windows mount folder: " + target, null);
        if (elsewhere != null) return new Probe("elsewhere", elsewhere.path,
                "Windows is already mounted at " + elsewhere.path + ". Use that mount, or safely unmount it in the app or system that opened it before mounting here.", null);
        if (mounted != null) return new Probe("mounted", mounted.path, "", mounted);
        return new Probe("unmounted", "", "", null);
    }

    private static String mountPath(String target) throws IOException {
        if (!target.matches("/mnt/Windows|/storage/emulated/[0-9]+/Windows")) {
            throw new IOException("The Windows mount folder is unavailable.");
        }
        String canonical = quiet("readlink -f " + q(target));
        if (canonical.isEmpty() || canonical.equals(target)) return target;
        if (target.startsWith("/storage/emulated/")) {
            String user = target.split("/")[3];
            if (canonical.equals("/mnt/user/" + user + "/primary/Windows")
                    || canonical.matches("/mnt/runtime/(default|read|write|full)/emulated/" + user + "/Windows")) return canonical;
        }
        throw new IOException("The Windows mount folder redirects to a different location: " + canonical);
    }

    static String deviceId(String hexadecimal) {
        if (!hexadecimal.matches("[0-9a-fA-F]{1,8}:[0-9a-fA-F]{1,8}")) return "";
        String[] parts = hexadecimal.split(":");
        return Long.parseLong(parts[0], 16) + ":" + Long.parseLong(parts[1], 16);
    }

    static Probe inspect(String device, String target, List<Entry> entries, boolean acrossNamespaces) throws IOException {
        if (!device.matches("/dev/block/[A-Za-z0-9_./:-]+")) throw new IOException("A Windows partition was not detected.");
        String canonical = mountPath(target);
        String id = deviceId(quiet("stat -c '%t:%T' " + q(device)));
        Resolver resolver = source -> quiet("readlink -f " + q(source));
        Probe probe = classify(entries, device, id, target, canonical, resolver);
        if (!acrossNamespaces || !(probe.state.equals("unmounted") || probe.state.equals("mounted"))) return probe;
        String initTable = quiet("if [ \"$(readlink /proc/self/ns/mnt)\" != \"$(readlink /proc/1/ns/mnt)\" ]; then cat /proc/1/mountinfo; fi");
        if (initTable.isEmpty()) return probe;
        for (Entry row : parse(initTable)) {
            if (!deviceMatches(row, device, id, resolver)
                    || probe.mounted != null && row.path.equals(probe.mounted.path)
                    && row.id.equals(probe.mounted.id)) continue;
            return new Probe("elsewhere", row.path,
                    "Windows is already mounted at " + row.path + " in Android’s system mount namespace. Safely unmount it there before mounting it here.", null);
        }
        return probe;
    }

    static List<Entry> currentTable() throws IOException {
        return parse(DualBootTools.root("cat /proc/self/mountinfo", true));
    }

    private static Probe checked(String device, String target, boolean cross) throws IOException {
        return inspect(device, target, currentTable(), cross);
    }

    private static String q(String value) { return "'" + value.replace("'", "'\"'\"'") + "'"; }

    private static String quiet(String command) {
        try { return DualBootTools.root(command, true).trim(); } catch (IOException ignored) { return ""; }
    }

    public static boolean configured() {
        try { return checked(e4.a(), e4.c, false).mounted != null; }
        catch (IOException error) { return false; }
    }

    public static boolean readStatus() {
        Probe probe;
        try { probe = checked(e4.a(), e4.c, true); }
        catch (IOException error) { probe = new Probe("unknown", "", error.getMessage(), null); }
        statusProbe.set(probe);
        return probe.mounted != null;
    }

    public static void addStatus(JSONObject result, boolean mountReady) throws JSONException {
        Probe probe = statusProbe.get();
        statusProbe.remove();
        if (!mountReady || probe == null || probe.state.equals("unmounted")) return;
        result.put("windowsMountState", probe.state);
        result.put("windowsMountLocation", probe.path);
        result.put("windowsMountNotice", probe.message);
        if (probe.mounted != null) result.put("windowsMountReadOnly", !probe.mounted.writable);
    }

    public static JSONObject snapshot() throws JSONException {
        Probe probe;
        try {
            probe = checked(e4.a(),e4.c,true);
        } catch (IOException error) {
            probe = new Probe("unknown","",error.getMessage(),null);
        }
        JSONObject status = new JSONObject().put("mounted",probe.mounted != null)
                .put("windowsMountState",probe.state).put("windowsMountNotice",probe.message);
        if (probe.mounted == null) return status;
        status.put("windowsMountReadOnly",!probe.mounted.writable);
        String[] lines = quiet("df -kP " + q(probe.path)).split("\\n");
        String[] columns = lines[lines.length - 1].trim().split("\\s+");
        if (columns.length >= 6) {
            try {
                long total = Long.parseLong(columns[1]);
                long used = Long.parseLong(columns[2]);
                long free = Long.parseLong(columns[3]);
                if (total > 0 && used >= 0 && free >= 0) {
                    status.put("windows",new JSONObject().put("totalGB",total / 1048576d)
                            .put("usedGB",used / 1048576d).put("freeGB",free / 1048576d));
                }
            } catch (NumberFormatException unavailable) {
                // The mount state remains known even if capacity cannot be read.
            }
        }
        return status;
    }

    public static x5 mount() {
        String rootIssue = n6.i();
        if (rootIssue != null) return new v5(rootIssue);
        String block = e4.a();
        String target = e4.c;
        try {
            Probe before = checked(block, target, true);
            if (before.mounted != null) return new w5("Windows is already mounted at " + before.path);
            if (!before.state.equals("unmounted")) return new v5(before.message);
        } catch (IOException error) {
            return new v5(error.getMessage());
        }
        x5 result = e4.mountLegacy();
        if (!(result instanceof v5)) return result;
        return mountFailure(block, target, ((v5) result).a);
    }

    private static x5 mountFailure(String block, String target, String message) {
        try {
            Probe after = checked(block, target, true);
            if (after.mounted != null) return new w5("Windows is already mounted at " + after.path);
            if (!after.state.equals("unmounted")) return new v5(after.message);
        } catch (IOException ignored) {
            // Retain the driver error if live verification becomes unavailable.
        }
        String detail = message.toLowerCase(Locale.ROOT);
        if (detail.contains("exclusively opened") || detail.contains("device or resource busy")) {
            return new v5("The Windows volume is already in use. If another app mounted it, close open files and unmount it there. If the mount is not visible anywhere, restart into Android and try again.");
        }
        return new v5(message);
    }

    public static x5 checkUnmount(String block, String target) {
        try {
            Probe probe = checked(block, target, true);
            return probe.state.equals("mounted") || probe.state.equals("unmounted")
                    ? new w5(probe.state) : new v5(probe.message);
        } catch (IOException error) {
            return new v5(error.getMessage());
        }
    }
}
