import android.os.Build;
import android.os.Environment;
import android.util.Base64;
import com.woa.helper.web.CompanionActivity;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.RejectedExecutionException;

public final class DualBootTools {
    private static final long MIB = 1024L * 1024;
    private static final int PAGE_SIZE = 200;
    private static final long CHUNK_MIB = 16;
    private static final String[] SHARED_FOLDERS = {"Documents", "Download", "DCIM", "Pictures", "Music", "Movies"};
    private static final String LEGACY_BACKUP = "/sdcard/WOAHelper/Backups/boot.img";
    private static final String[] ACTIONS = {
        "suite_prepare_quickboot", "suite_windows", "suite_files", "suite_file_info", "suite_partitions", "suite_copy", "suite_progress", "suite_history",
        "suite_mkdir", "suite_rename", "suite_health", "suite_health_progress", "suite_backups", "suite_backup_create",
        "suite_backup_verify", "suite_uefi", "suite_uefi_updates"
    };
    private static final Object TRANSFER_LOCK = new Object();
    private static volatile Transfer transfer;
    private static volatile HealthProgress activeHealth;
    private final CompanionActivity activity;

    private DualBootTools(CompanionActivity activity) { this.activity = activity; }

    public static boolean dispatch(CompanionActivity activity, String id, String action, JSONObject message) {
        if (action.equals("suite_vitals")) {
            com.woa.helper.web.DeviceVitals.reply(activity, id);
            return true;
        }
        boolean recognized = false;
        for (String supported : ACTIONS) if (supported.equals(action)) { recognized = true; break; }
        if (!recognized) return false;
        JSONObject args = message.optJSONObject("args");
        if (args == null) args = new JSONObject();
        DualBootTools tools = new DualBootTools(activity);
        JSONObject arguments = args;
        if (action.equals("suite_progress")) {
            try {
                Transfer current = transfer;
                activity.j(id, current == null ? ok() : current.json());
            } catch (JSONException ignored) {}
            return true;
        }
        if (action.equals("suite_health_progress")) {
            try {
                HealthProgress scan = activeHealth;
                activity.j(id, scan != null && scan.job.equals(args.optString("job")) ? scan.json() : ok());
            } catch (JSONException ignored) {}
            return true;
        }
        try {
            activity.d.execute(() -> tools.execute(id, action, arguments));
        } catch (RejectedExecutionException ignored) {
            activity.j(id, failure("Open the app again and retry."));
        }
        return true;
    }

    private void execute(String id, String action, JSONObject args) {
        boolean exclusive = false;
        try {
            if (activity.isDestroyed() || activity.isFinishing()) return;
            if (action.equals("suite_health")) {
                HealthProgress scan = new HealthProgress(args.optString("job"));
                activeHealth = scan;
                try {
                    activity.j(id, health(scan));
                } finally {
                    if (activeHealth == scan) activeHealth = null;
                }
                return;
            }
            if (action.equals("suite_uefi_updates")) {
                activity.j(id, firmwareUpdates());
                return;
            }
            if (action.equals("suite_history")) {
                activity.j(id, ok().put("history", history()));
                return;
            }
            String reason = n6.i();
            if (reason != null) {
                activity.j(id, failure(reason));
                return;
            }
            synchronized (p4.j) {
                if (p4.k != null || p4.l || p4.m) {
                    activity.j(id, failure("Finish the current device operation first."));
                    return;
                }
                p4.l = true;
                p4.m = true;
                exclusive = true;
            }
            JSONObject result;
            switch (action) {
                case "suite_prepare_quickboot": result = QuickBootCache.prepare(activity); break;
                case "suite_windows": result = windows(); break;
                case "suite_files": result = files(args); break;
                case "suite_file_info": result = fileInfo(args); break;
                case "suite_partitions": result = partitions(); break;
                case "suite_copy": result = copy(args); break;
                case "suite_mkdir": result = manage(args, false); break;
                case "suite_rename": result = manage(args, true); break;
                case "suite_backups": result = backups(); break;
                case "suite_backup_create": result = makeBackup(args); break;
                case "suite_backup_verify": result = verifyBackup(args); break;
                case "suite_uefi": result = firmware(); break;
                default: throw new IOException("Unsupported operation.");
            }
            activity.j(id, result);
        } catch (Exception error) {
            String message = error instanceof IOException ? error.getMessage() : null;
            activity.j(id, failure(message == null ? "The operation could not be completed." : message));
        } finally {
            if (exclusive) synchronized (p4.j) { p4.l = false; p4.m = false; }
        }
    }

    private static JSONObject ok() throws JSONException { return new JSONObject().put("ok", true); }

    private static JSONObject failure(String message) {
        JSONObject error = new JSONObject();
        try { error.put("ok", false).put("message", message); } catch (JSONException ignored) {}
        return error;
    }

    static String root(String command, boolean mountNamespace) throws IOException {
        synchronized (u5.a) {
            if (!(u5.a.b("true", mountNamespace) instanceof w5)) {
                throw new IOException(mountNamespace ? "The root mount session is unavailable. Refresh root access."
                        : "Root tools are unavailable. Refresh root access.");
            }
            s5 session = (s5) (mountNamespace ? u5.b.f : u5.b.e);
            x5 result = u5.f(command, session, true);
            if (!(result instanceof w5)) throw new IOException("The device could not complete the requested file or partition operation.");
            return ((w5) result).a;
        }
    }

    private static String optional(String command, boolean mountNamespace) {
        try { return root(command, mountNamespace).trim(); } catch (IOException ignored) { return ""; }
    }

    private static String q(String value) { return "'" + value.replace("'", "'\"'\"'") + "'"; }

    private static long integer(String value) {
        try { return Long.parseLong(value.trim()); } catch (NumberFormatException ignored) { return -1; }
    }

    private static Map<String, Mount> mounts() throws IOException {
        Map<String, Mount> result = new LinkedHashMap<>();
        for (WindowsMounts.Entry entry : WindowsMounts.currentTable()) {
            result.put(entry.path, new Mount(entry.source, entry.path, entry.type, entry.writable));
        }
        return result;
    }

    private static final class Mount {
        final String source, directory, type;
        final boolean writable;
        Mount(String source, String directory, String type, boolean writable) {
            this.source = source;
            this.directory = directory;
            this.type = type;
            this.writable = writable;
        }
    }

    private static Mount windowsMount(Map<String, Mount> volumes) throws IOException {
        String block = e4.a();
        if (block.isEmpty()) throw new IOException("A Windows partition was not detected.");
        List<WindowsMounts.Entry> table = WindowsMounts.currentTable();
        WindowsMounts.Probe probe = WindowsMounts.inspect(block, e4.c, table, false);
        if (probe.mounted == null) {
            String alternate = e4.c.equals("/mnt/Windows")
                    ? Environment.getExternalStorageDirectory().getAbsolutePath() + "/Windows" : "/mnt/Windows";
            WindowsMounts.Probe other = WindowsMounts.inspect(block, alternate, table, false);
            if (other.mounted != null) probe = other;
        }
        if (probe.mounted != null && volumes.containsKey(probe.path)) return volumes.get(probe.path);
        throw new IOException(probe.message.isEmpty() ? "Mount Windows from Storage before opening this tool." : probe.message);
    }

    private static String name(String value) throws IOException {
        if (value.isEmpty() || value.length() > 240 || value.equals(".") || value.equals("..")
                || value.matches("(?s).*[\\p{Cntrl}/\\\\:<>\"|?*].*") || value.endsWith(".") || value.endsWith(" ")) {
            throw new IOException("Enter a valid Windows file or folder name.");
        }
        return value;
    }

    private static boolean sharedFolder(String value) {
        for (String folder : SHARED_FOLDERS) if (folder.equals(value)) return true;
        return false;
    }

    /** All caller-supplied paths are relative and must resolve inside the chosen volume. */
    private static String existingPath(Map<String, Mount> volumes, String side, String relative,
                                       boolean directory, boolean writable) throws IOException {
        if (relative.length() > 2048) throw new IOException("The selected path is too long.");
        boolean windows = side.equals("windows");
        if (!windows && !side.equals("android")) throw new IOException("Choose Android or Windows storage.");
        if (!relative.isEmpty()) for (String part : relative.split("/", -1)) name(part);
        if (!windows && !sharedFolder(relative.split("/", 2)[0])) {
            throw new IOException("Choose an Android shared media or documents folder.");
        }
        Mount volume = windows ? windowsMount(volumes) : null;
        if (windows && writable && !volume.writable) throw new IOException("The Windows filesystem was mounted read-only.");
        String base = windows ? volume.directory : root("readlink -f " + q(Environment.getExternalStorageDirectory().getAbsolutePath()), true).trim();
        if (!base.startsWith("/") || base.equals("/")) throw new IOException("Shared storage is unavailable.");
        String path = relative.isEmpty() ? base : base + "/" + relative;
        for (String mount : volumes.keySet()) {
            if (!mount.equals(base) && mount.startsWith(base + "/") && (path.equals(mount) || path.startsWith(mount + "/"))) {
                throw new IOException("Nested mount points cannot be opened here.");
            }
        }
        String check = directory ? "-d" : "-f";
        String resolved = optional("[ " + check + " " + q(path) + " ] && [ ! -L " + q(path)
                + " ] && readlink -f " + q(path), true);
        if (!path.equals(resolved)) throw new IOException("The selected item is unavailable or points outside this folder.");
        return path;
    }

    private JSONObject files(JSONObject args) throws Exception {
        Map<String, Mount> volumes = mounts();
        String side = args.optString("side", "windows");
        String relative = args.optString("path");
        String search = args.optString("search").trim();
        if (search.length() > 120 || search.matches("(?s).*\\p{Cntrl}.*")) throw new IOException("The search text is invalid.");
        JSONArray rows = new JSONArray();
        if (side.equals("android") && relative.isEmpty()) {
            for (String folder : SHARED_FOLDERS) {
                try {
                    existingPath(volumes, side, folder, true, false);
                    rows.put(new JSONObject().put("path", folder).put("name", folder).put("directory", true));
                } catch (IOException ignored) {}
            }
            return ok().put("entries", rows).put("limited", false);
        }
        String directory = existingPath(volumes, side, relative, true, false);
        String filter = search.isEmpty() ? "" : " -iname " + q("*" + search.replace("\\", "\\\\").replace("*", "\\*")
                .replace("?", "\\?").replace("[", "\\[").replace("]", "\\]") + "*");
        // Limit traversal time and output. Names are NUL-delimited and encoded as one line.
        String tag = "for path do if [ -d \"$path\" ]; then printf 'd%s\\0' \"$path\"; else printf 'f%s\\0' \"$path\"; fi; done";
        String command = "(timeout 12 find " + q(directory) + " -mindepth 1 -maxdepth " + (search.isEmpty() ? 1 : 8)
                + " -xdev" + filter + " \\( -type d -o -type f \\) -exec sh -c " + q(tag) + " sh {} +"
                + " 2>/dev/null | head -c 262144) | base64 | tr -d '\\n'";
        byte[] decoded = Base64.decode(root(command, true), Base64.DEFAULT);
        List<JSONObject> entries = new ArrayList<>();
        boolean includeMetadata = args.optBoolean("metadata");
        Map<String, JSONObject> metadata = new LinkedHashMap<>();
        String[] paths = new String(decoded, StandardCharsets.UTF_8).split("\u0000", -1);
        int offset = Math.max(0, Math.min(args.optInt("offset"), 4000));
        int seen = 0;
        boolean more = false;
        for (int index = 0; index + 1 < paths.length; index++) {
            String tagged = paths[index];
            if (tagged.length() < 2) continue;
            String candidate = tagged.substring(1);
            if (!candidate.startsWith(directory + "/") || candidate.contains("\ufffd")) continue;
            String item = candidate.substring(directory.length() + 1);
            try { for (String part : item.split("/", -1)) name(part); } catch (IOException ignored) { continue; }
            if (seen++ < offset) continue;
            if (entries.size() == PAGE_SIZE) { more = true; break; }
            JSONObject entry = new JSONObject().put("path", relative.isEmpty() ? item : relative + "/" + item)
                    .put("name", item).put("directory", tagged.charAt(0) == 'd');
            entries.add(entry);
            if (includeMetadata) metadata.put(candidate, entry);
        }
        if (!metadata.isEmpty()) readListingMetadata(metadata);
        entries.sort(Comparator.<JSONObject, Boolean>comparing(row -> !row.optBoolean("directory"))
                .thenComparing(row -> row.optString("name"), String.CASE_INSENSITIVE_ORDER));
        for (JSONObject entry : entries) rows.put(entry);
        return ok().put("entries", rows).put("limited", more && offset < 4000)
                .put("nextOffset", offset + PAGE_SIZE).put("truncated", decoded.length >= 262144 || offset == 4000);
    }

    private static void readListingMetadata(Map<String, JSONObject> entries) throws JSONException {
        String prefix = "timeout 8 stat -c '%s|%Y|%n'";
        StringBuilder command = new StringBuilder(prefix);
        for (String path : entries.keySet()) {
            String argument = q(path);
            // Preserve a bounded shell command even for a page of deeply nested search results.
            if (command.length() + argument.length() > 24000) {
                applyListingMetadata(command.toString(), entries);
                command.setLength(prefix.length());
            }
            command.append(' ').append(argument);
        }
        applyListingMetadata(command.toString(), entries);
    }

    private static void applyListingMetadata(String command, Map<String, JSONObject> entries) throws JSONException {
        // Key each stat result by path so a file disappearing during the scan can't shift the other rows.
        String output = optional(command + " 2>/dev/null || :", true);
        for (String line : output.split("\n")) {
            String[] fields = line.split("\\|", 3);
            if (fields.length != 3) continue;
            JSONObject entry = entries.get(fields[2]);
            if (entry == null) continue;
            long bytes = integer(fields[0]);
            long modified = integer(fields[1]);
            if (!entry.optBoolean("directory") && bytes >= 0) entry.put("bytes", bytes);
            if (modified >= 0) entry.put("modified", modified);
        }
    }

    private JSONObject fileInfo(JSONObject args) throws Exception {
        String path = existingPath(mounts(), "windows", args.getString("path"), args.getBoolean("directory"), false);
        String[] data = root("stat -c '%s|%Y' " + q(path), true).split("\\|", 2);
        if (data.length != 2) throw new IOException("The item properties could not be read.");
        return ok().put("bytes", integer(data[0])).put("modified", integer(data[1]));
    }

    private JSONObject manage(JSONObject args, boolean rename) throws Exception {
        requireConfirmation(args);
        Map<String, Mount> volumes = mounts();
        String side = args.getString("side");
        String directory = existingPath(volumes, side, args.optString("path"), true, true);
        String target = directory + "/" + name(args.getString("name"));
        String command = "[ ! -e " + q(target) + " ] && [ ! -L " + q(target) + " ] && ";
        if (rename) {
            String relative = args.getString("from");
            String parent = relative.contains("/") ? relative.substring(0, relative.lastIndexOf('/')) : "";
            if (!parent.equals(args.optString("path"))) throw new IOException("Choose a file in the current folder.");
            String source = existingPath(volumes, side, relative, args.optBoolean("directory"), true);
            command += "mv -n -T " + q(source) + " " + q(target) + " && [ ! -e " + q(source) + " ]";
        } else {
            command += "mkdir " + q(target);
        }
        root(command, true);
        return ok();
    }

    private static void requireConfirmation(JSONObject args) throws IOException {
        if (!Boolean.TRUE.equals(args.opt("confirmed"))) throw new IOException("Confirm this operation to continue.");
    }

    private static final class Transfer {
        final String id;
        final long total;
        volatile long copied;
        Transfer(String id, long total) { this.id = id; this.total = total; }
        JSONObject json() throws JSONException {
            return ok().put("id", id).put("total", total).put("copied", copied);
        }
    }

    private JSONObject copy(JSONObject args) throws Exception {
        requireConfirmation(args);
        Map<String, Mount> volumes = mounts();
        String from = args.getString("fromSide");
        String to = args.getString("toSide");
        String sourceRel = args.getString("from");
        String destRel = args.getString("to");
        String source = existingPath(volumes, from, sourceRel, false, false);
        String destDir = existingPath(volumes, to, destRel, true, true);
        String fileName = name(source.substring(source.lastIndexOf('/') + 1));
        String destination = destDir + "/" + fileName;
        long size = integer(root("stat -c %s " + q(source), true));
        if (size < 0) throw new IOException("The source file size could not be read.");
        if (source.equals(destination)) return ok().put("duplicate", true);
        if (!optional("if [ -e " + q(destination) + " ] || [ -L " + q(destination) + " ]; then printf yes; fi", true).isEmpty()) {
            String destPath = existingPath(volumes, to, destRel.isEmpty() ? fileName : destRel + "/" + fileName, false, false);
            long other = integer(root("stat -c %s " + q(destPath), true));
            if (size == other && shellHash(source, true).equals(shellHash(destPath, true))) return ok().put("duplicate", true);
            throw new IOException("A different file already uses that name. Choose another destination or rename the existing file.");
        }
        Transfer current = new Transfer(args.optString("job"), size);
        synchronized (TRANSFER_LOCK) {
            if (transfer != null) throw new IOException("Another file copy is running.");
            transfer = current;
        }
        String temp = destDir + "/.woa-copy-" + UUID.randomUUID();
        try {
            root("(set -C; umask 077; : > " + q(temp) + ")", true);
            for (long offset = 0; offset < size; offset += CHUNK_MIB * MIB) {
                long block = offset / MIB;
                String copyAndMeasure = "dd if=" + q(source) + " of=" + q(temp) + " bs=1048576 skip=" + block
                        + " seek=" + block + " count=" + CHUNK_MIB + " conv=notrunc 2>/dev/null"
                        + " && stat -c %s " + q(temp);
                current.copied = integer(root(copyAndMeasure, true));
                if (current.copied != Math.min(size, offset + CHUNK_MIB * MIB)) {
                    throw new IOException("The source changed or the copy is incomplete.");
                }
            }
            if (!shellHash(source, true).equals(shellHash(temp, true))) throw new IOException("The copied file failed integrity verification.");
            root("[ ! -e " + q(destination) + " ] && [ ! -L " + q(destination) + " ] && mv -n -T "
                    + q(temp) + " " + q(destination) + " && [ ! -e " + q(temp) + " ]", true);
            boolean saved = saveHistory(new JSONObject().put("name", fileName).put("from", from + ":/" + sourceRel)
                    .put("to", to + ":/" + destRel).put("bytes", size).put("date", Instant.now().toString()));
            return ok().put("bytes", size).put("historySaved", saved);
        } finally {
            optional("rm -f " + q(temp), true);
            synchronized (TRANSFER_LOCK) { transfer = null; }
        }
    }

    private JSONArray history() {
        try { return new JSONArray(activity.getSharedPreferences("dual_boot_tools", 0).getString("transfers", "[]")); }
        catch (JSONException ignored) { return new JSONArray(); }
    }

    private boolean saveHistory(JSONObject row) {
        JSONArray previous = history();
        JSONArray entries = new JSONArray().put(row);
        for (int i = 0; i < Math.min(49, previous.length()); i++) entries.put(previous.opt(i));
        return activity.getSharedPreferences("dual_boot_tools", 0).edit().putString("transfers", entries.toString()).commit();
    }

    private static String shellHash(String path, boolean mountNamespace) throws IOException {
        String hash = root("sha256sum " + q(path), mountNamespace).split("\\s+", 2)[0];
        if (!hash.matches("[0-9a-f]{64}")) throw new IOException("SHA-256 could not be calculated.");
        return hash;
    }

    private JSONObject partitions() throws Exception {
        Map<String, Mount> volumes = mounts();
        JSONArray rows = new JSONArray();
        List<String> missing = new ArrayList<>();
        Map<String, String[]> labels = new LinkedHashMap<>();
        labels.put("Android data", new String[]{"userdata"});
        labels.put("Android system", new String[]{"super", "system_a", "system_b", "system"});
        labels.put("Android boot", new String[]{"boot_a", "boot_b", "boot"});
        labels.put("Windows", new String[]{"win", "windows", "mindows", "Win", "Windows", "Mindows"});
        labels.put("EFI system partition", new String[]{"esp", "ESP", "efi", "EFI", "uefi"});
        labels.put("Recovery", new String[]{"recovery", "recovery_a", "recovery_b"});
        String listed = root("for dir in /dev/block/by-name /dev/block/bootdevice/by-name; do for part in \"$dir\"/*; do [ -b \"$part\" ] || continue; printf '%s\\t%s\\n' \"${part##*/}\" \"$(readlink -f \"$part\")\"; done; done", false);
        Map<String, String> blocks = new HashMap<>();
        for (String line : listed.split("\\n")) {
            String[] pair = line.split("\\t", 2);
            if (pair.length == 2 && pair[1].matches("/dev/block/[A-Za-z0-9_./:-]+")) blocks.putIfAbsent(pair[0], pair[1]);
        }
        for (Map.Entry<String, String[]> group : labels.entrySet()) {
            List<String> found = new ArrayList<>();
            for (String label : group.getValue()) {
                String block = blocks.get(label);
                if (block == null || found.contains(block)) continue;
                found.add(block);
                Mount mounted = null;
                for (Mount volume : volumes.values()) {
                    if (volume.source.equals(block) || (volume.source.equals("/dev/block/by-name/" + label))) {
                        mounted = volume;
                        break;
                    }
                }
                if (mounted == null && label.equals("userdata")) mounted = volumes.get("/data");
                if (mounted == null && group.getKey().equals("Windows")) {
                    try { mounted = windowsMount(volumes); } catch (IOException ignored) {}
                }
                String type = optional("blkid -s TYPE -o value " + q(block), false);
                if (type.isEmpty() && mounted != null) type = mounted.type;
                JSONObject row = new JSONObject().put("role", group.getKey()).put("label", label).put("block", block)
                        .put("filesystem", type).put("capacity", n6.h(block))
                        .put("mount", mounted == null ? "" : mounted.directory)
                        .put("readOnly", mounted != null && !mounted.writable);
                if (mounted != null) {
                    String df = optional("df -kP " + q(mounted.directory), true);
                    String[] lines = df.split("\\n");
                    String[] fields = lines[lines.length - 1].trim().split("\\s+");
                    if (fields.length >= 6 && integer(fields[2]) >= 0 && integer(fields[3]) >= 0) {
                        row.put("used", integer(fields[2]) * 1024).put("free", integer(fields[3]) * 1024);
                    }
                }
                rows.put(row);
            }
            if (found.isEmpty()) missing.add(group.getKey());
        }
        return ok().put("partitions", rows).put("missing", new JSONArray(missing));
    }

    private JSONObject windows() throws Exception {
        Map<String, Mount> volumes = mounts();
        windowsMount(volumes);
        String config = "Windows/System32/config/";
        String software;
        try {
            software = existingPath(volumes, "windows", config + "SOFTWARE", false, false);
        } catch (IOException absent) {
            return ok().put("installation", "Windows registry was not found on this mounted partition.");
        }
        File copy = snapshot(software, true, 256 * MIB);
        JSONObject info = ok().put("installation", "Windows installation detected");
        try (RegistryHive hive = new RegistryHive(copy)) {
            String current = "Microsoft\\Windows NT\\CurrentVersion";
            String build = text(hive.value(current, "CurrentBuildNumber"));
            if (build.isEmpty()) build = text(hive.value(current, "CurrentBuild"));
            String name = text(hive.value(current, "ProductName"));
            String installation = text(hive.value(current, "InstallationType"));
            if (installation.equalsIgnoreCase("Client") && integer(build) >= 22000 && name.startsWith("Windows 10")) {
                name = "Windows 11" + name.substring("Windows 10".length());
            }
            String version = text(hive.value(current, "DisplayVersion"));
            if (version.isEmpty()) version = text(hive.value(current, "ReleaseId"));
            if (version.isEmpty()) version = text(hive.value(current, "CurrentVersion"));
            String fullBuild = build;
            Object revision = hive.value(current, "UBR");
            if (!build.isEmpty() && revision instanceof Integer) fullBuild += "." + Integer.toUnsignedString((Integer) revision);
            String lab = text(hive.value(current, "BuildLabEx"));
            String architecture = architecture(lab);
            String imageState = text(hive.value("Microsoft\\Windows\\CurrentVersion\\Setup\\State", "ImageState"));
            info.put("product", name).put("edition", text(hive.value(current, "EditionID"))).put("version", version)
                    .put("build", fullBuild).put("architecture", architecture).put("installationType", installation)
                    .put("imageState", imageState).put("pendingLogs", hive.pendingLogs);
            if (!imageState.isEmpty() && !imageState.equals("IMAGE_STATE_COMPLETE")) {
                info.put("installation", "Windows setup reports an incomplete or generalized image");
            }
            if (architecture.isEmpty()) {
                try {
                    String system = existingPath(volumes, "windows", config + "SYSTEM", false, false);
                    File temporary = snapshot(system, true, 256 * MIB);
                    try (RegistryHive systemHive = new RegistryHive(temporary)) {
                        Object active = systemHive.value("Select", "Current");
                        if (active instanceof Integer && (int) active > 0 && (int) active < 1000) {
                            String env = String.format(Locale.ROOT, "ControlSet%03d\\Control\\Session Manager\\Environment", active);
                            info.put("architecture", architecture(text(systemHive.value(env, "PROCESSOR_ARCHITECTURE"))));
                        }
                        info.put("pendingLogs", hive.pendingLogs || systemHive.pendingLogs);
                    } finally { temporary.delete(); }
                } catch (IOException ignored) {}
            }
            return info;
        } finally { copy.delete(); }
    }

    private File snapshot(String source, boolean mounted, long limit) throws IOException {
        long bytes = integer(root("stat -c %s " + q(source), mounted));
        File target = File.createTempFile("woa-inspect-", ".tmp", activity.getCacheDir());
        try {
            if (bytes < 1 || bytes > limit || bytes > target.getUsableSpace() - 32 * MIB) {
                throw new IOException("The source is too large or there is insufficient free Android storage.");
            }
            root("head -c " + bytes + " " + q(source) + " > " + q(target.getAbsolutePath()), mounted);
            if (target.length() != bytes) throw new IOException("The offline file changed while it was being read.");
            return target;
        } catch (IOException error) {
            target.delete();
            throw error;
        }
    }

    private static String text(Object value) { return value instanceof String ? (String) value : ""; }

    private static String architecture(String value) {
        String lower = value.toLowerCase(Locale.ROOT);
        if (lower.contains("arm64")) return "ARM64";
        if (lower.contains("amd64") || lower.contains("x64")) return "x64";
        if (lower.contains("x86") || lower.contains("i386")) return "x86";
        if (lower.contains("arm")) return "ARM";
        return "";
    }

    private JSONObject health(HealthProgress scan) throws Exception {
        JSONArray checks = scan.checks;
        String rootIssue = n6.i();
        scan.check("Root permissions", rootIssue == null ? "pass" : "error", rootIssue == null ? "Root access granted on nabu." : rootIssue);
        if (rootIssue != null) return ok().put("checks", checks).put("ready", false);
        boolean ready = true;
        synchronized (p4.j) {
            if (p4.k != null || p4.l || p4.m) {
                scan.check("Device availability", "error", "Finish the current operation before checking again.");
                return ok().put("checks", checks).put("ready", false);
            }
            p4.l = true;
            p4.m = true;
        }
        try {
            JSONObject uefi = firmware().getJSONObject("primary");
            boolean imageReady = uefi.optBoolean("compatible");
            ready &= imageReady;
            scan.check("UEFI availability", imageReady ? "pass" : "error", uefi.optString("notes"));
            String block = e4.a();
            boolean found = !block.isEmpty();
            ready &= found;
            scan.check("Windows partition", found ? "pass" : "error", found ? block : "Windows partition not detected.");
            if (found) {
                try {
                    Map<String, Mount> volumes = mounts();
                    Mount volume = windowsMount(volumes);
                    existingPath(volumes, "windows", "Windows/System32/config", true, false);
                    scan.check("Filesystem access", "pass", volume.type + " is readable at " + volume.directory
                            + (volume.writable ? "." : " in read-only mode."));
                } catch (IOException unavailable) {
                    String type = optional("blkid -s TYPE -o value " + q(block), false);
                    scan.check("Filesystem access", "warning", (type.isEmpty() ? "" : type + ". ")
                            + "Mount Windows to verify file access. Filesystem repair was not run.");
                }
            } else {
                scan.check("Filesystem access", "warning", "Detect and mount the Windows partition to check its filesystem.");
            }
            String boot = n6.d();
            boolean bootReadable = !boot.isEmpty() && "ANDROID!".equals(optional("head -c 8 " + q(boot), false));
            ready &= bootReadable;
            scan.check("Android boot image", bootReadable ? "pass" : "error",
                    bootReadable ? "The active slot has a readable Android-format boot header." : "The active slot boot image could not be verified.");
            JSONObject current = currentBackup();
            scan.check("Dated boot backups", current == null ? "warning" : "pass",
                    current == null ? "No verified dated backup matches this ROM and active slot."
                            : "A dated backup for this ROM and slot passed SHA-256 verification.");
            boolean legacy = optional("[ -f " + q(LEGACY_BACKUP) + " ] && head -c 8 " + q(LEGACY_BACKUP), false).equals("ANDROID!");
            scan.check("Existing boot backup", legacy ? "pass" : "warning",
                    legacy ? "The existing backup has a readable boot header. ROM and SHA-256 metadata are unavailable."
                            : "The existing backup is missing or unreadable.");
            return ok().put("checks", checks).put("ready", ready);
        } finally {
            synchronized (p4.j) { p4.l = false; p4.m = false; }
        }
    }

    private static final class HealthProgress {
        final String job;
        final JSONArray checks = new JSONArray();

        HealthProgress(String job) { this.job = job; }

        synchronized void check(String label, String state, String message) throws JSONException {
            checks.put(new JSONObject().put("label", label).put("state", state).put("message", message));
        }

        synchronized JSONObject json() throws JSONException {
            JSONArray results = new JSONArray();
            for (int index = 0; index < checks.length(); index++) results.put(checks.getJSONObject(index));
            return ok().put("job", job).put("completed", results.length()).put("total", 7).put("checks", results);
        }
    }

    private File backupDirectory() { return new File(activity.getFilesDir(), "dated-android-boot-backups"); }

    private List<JSONObject> backupRows() throws IOException {
        List<JSONObject> backups = new ArrayList<>();
        File[] entries = backupDirectory().listFiles();
        if (entries == null) return backups;
        String activeSlot = optional("getprop ro.boot.slot_suffix", false);
        for (File directory : entries) {
            if (!directory.isDirectory() || !directory.getName().matches("[0-9a-f-]{36}")) continue;
            File metadata = new File(directory, "info.json");
            if (metadata.length() > 8192) continue;
            try {
                JSONObject row = new JSONObject(new String(Files.readAllBytes(metadata.toPath()), StandardCharsets.UTF_8));
                row.put("id", directory.getName()).put("outdated", !Build.FINGERPRINT.equals(row.optString("fingerprint")))
                        .put("differentSlot", !activeSlot.equals(row.optString("slot")));
                backups.add(row);
            } catch (IOException | JSONException ignored) {}
        }
        backups.sort((a,b) -> b.optString("date").compareTo(a.optString("date")));
        return backups;
    }

    private JSONObject currentBackup() throws Exception {
        for (JSONObject row : backupRows()) {
            if (!row.optBoolean("outdated") && !row.optBoolean("differentSlot")
                    && verify(row.optString("id"), row)) return row;
        }
        return null;
    }

    private JSONObject backups() throws Exception {
        return ok().put("backups", new JSONArray(backupRows())).put("rom", Build.DISPLAY)
                .put("fingerprint", Build.FINGERPRINT).put("legacy", optional("[ -f " + q(LEGACY_BACKUP) + " ] && printf yes", false).equals("yes"));
    }

    private JSONObject makeBackup(JSONObject args) throws Exception {
        requireConfirmation(args);
        String boot = n6.d();
        long size = boot.isEmpty() ? -1 : n6.h(boot);
        File directory = backupDirectory();
        if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("The backup folder could not be created.");
        if (size <= 0 || size > 128 * MIB || directory.getUsableSpace() < size + 32 * MIB) {
            throw new IOException("The active boot slot is unavailable or there is insufficient free Android storage.");
        }
        File pending = Files.createTempDirectory(directory.toPath(), ".pending-").toFile();
        File image = new File(pending, "boot.img");
        try {
            if (!image.createNewFile()) throw new IOException("Could not prepare the boot backup.");
            root("head -c " + size + " " + q(boot) + " > " + q(image.getAbsolutePath()), false);
            if (image.length() != size || f3.g(image).a != s6.a) {
                throw new IOException("The active boot partition does not contain a recognized Android kernel image.");
            }
            String digest = hash(image);
            if (!n6.d().equals(boot) || !digest.equals(shellHash(boot, false))) {
                throw new IOException("The boot partition changed during backup or failed verification.");
            }
            String id = UUID.randomUUID().toString();
            JSONObject metadata = new JSONObject().put("date", Instant.now().toString()).put("rom", Build.DISPLAY)
                    .put("android", Build.VERSION.RELEASE).put("fingerprint", Build.FINGERPRINT)
                    .put("securityPatch", Build.VERSION.SECURITY_PATCH).put("slot", optional("getprop ro.boot.slot_suffix", false))
                    .put("size", size).put("sha256", digest);
            Files.write(new File(pending, "info.json").toPath(), metadata.toString().getBytes(StandardCharsets.UTF_8));
            Files.move(pending.toPath(), new File(directory, id).toPath(), StandardCopyOption.ATOMIC_MOVE);
            return ok().put("backup", metadata.put("id", id));
        } finally {
            image.delete();
            new File(pending, "info.json").delete();
            pending.delete();
        }
    }

    private JSONObject verifyBackup(JSONObject args) throws Exception {
        String id = args.getString("id");
        for (JSONObject row : backupRows()) if (row.optString("id").equals(id)) {
            return ok().put("verified", verify(id, row)).put("backup", row);
        }
        throw new IOException("The selected backup was not found.");
    }

    private boolean verify(String id, JSONObject row) throws Exception {
        if (!id.matches("[0-9a-f-]{36}")) return false;
        File image = new File(new File(backupDirectory(), id), "boot.img");
        return image.isFile() && image.length() == row.optLong("size") && hash(image).equals(row.optString("sha256"));
    }

    private static String hash(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (FileInputStream input = new FileInputStream(file)) {
            byte[] buffer = new byte[128 * 1024];
            for (int read; (read = input.read(buffer)) != -1;) digest.update(buffer, 0, read);
        }
        StringBuilder hex = new StringBuilder(64);
        for (byte b : digest.digest()) hex.append(Character.forDigit((b >>> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
        return hex.toString();
    }

    private JSONObject firmware() throws Exception {
        String selection = activity.getSharedPreferences("native_companion", 0).getString("primary_boot_source", "auto");
        boolean imported = "imported".equals(selection);
        boolean automatic = "auto".equals(selection);
        File primaryFile = new File(activity.getFilesDir(), "selected-uefi.img");
        File staged = null;
        try {
            if (!imported) {
                String path = optional("[ -f /sdcard/UEFI/uefi.img ] && readlink -f /sdcard/UEFI/uefi.img", false);
                if (path.matches("/storage/emulated/[0-9]+/UEFI/uefi\\.img") || path.equals("/mnt/sdcard/UEFI/uefi.img")) {
                    try { staged = snapshot(path, false, 128 * MIB); } catch (IOException ignored) {}
                }
                if (staged != null) primaryFile = staged;
                else if (!automatic) primaryFile = null;
            }
            JSONObject primary = firmwareImage(primaryFile, staged != null ? "Device uefi.img" : "Imported primary image");
            JSONObject secondary = firmwareImage(new File(activity.getFilesDir(), "backup-uefi.img"), "Imported backup image");
            JSONArray bundled = new JSONArray();
            bundled.put(new JSONObject().put("name", "nabu-uefi-v4-fixed.img").put("version", "v4 fixed")
                    .put("notes", "Standard bundled nabu image."));
            bundled.put(new JSONObject().put("name", "nabu-uefi-v4-fixed_NOSB.img").put("version", "v4 fixed NOSB")
                    .put("notes", "Bundled nabu variant without Secure Boot. Use the variant appropriate for your installation."));
            return ok().put("primary", primary).put("secondary", secondary).put("bundled", bundled);
        } finally { if (staged != null) staged.delete(); }
    }

    private JSONObject firmwareUpdates() throws Exception {
        URL url = new URL("https://api.github.com/repos/erdilS/Port-Windows-11-Xiaomi-Pad-5/releases?per_page=12");
        HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(4500);
        connection.setReadTimeout(5500);
        connection.setRequestProperty("Accept", "application/vnd.github+json");
        JSONArray assets = new JSONArray();
        try {
            if (connection.getResponseCode() != 200) throw new IOException("The upstream release list is unavailable. Try again later.");
            try (InputStream input = connection.getInputStream(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                for (int count; (count = input.read(buffer)) != -1;) {
                    if (bytes.size() + count > MIB) throw new IOException("The upstream release list exceeded the expected size.");
                    bytes.write(buffer, 0, count);
                }
                JSONArray releases = new JSONArray(new String(bytes.toByteArray(), StandardCharsets.UTF_8));
                for (int i = 0; i < releases.length(); i++) {
                    JSONObject release = releases.getJSONObject(i);
                    if (release.optBoolean("draft") || release.optBoolean("prerelease")) continue;
                    JSONArray files = release.optJSONArray("assets");
                    if (files == null) continue;
                    for (int j = 0; j < files.length(); j++) {
                        JSONObject file = files.getJSONObject(j);
                        String name = file.optString("name");
                        if (!name.toLowerCase(Locale.ROOT).matches("nabu-uefi-[a-z0-9_.-]+\\.img")) continue;
                        String remoteHash = file.optString("digest");
                        boolean included = remoteHash.equals("sha256:b33179305e3c8c38ae4b16c9763a0e154337ea24523ba70ec6f3107a1839f4f0")
                                || remoteHash.equals("sha256:dc4176ad0a0d42e508e0294921f0acd065fdcf558bcfd238f68db981afa5e6fe");
                        assets.put(new JSONObject().put("name", name).put("release", release.optString("tag_name"))
                                .put("included", included).put("size", file.optLong("size")));
                    }
                }
            }
        } finally { connection.disconnect(); }
        return ok().put("updates", assets);
    }

    private static JSONObject firmwareImage(File file, String label) throws Exception {
        JSONObject info = new JSONObject().put("name", label).put("compatible", false).put("known", false);
        if (file == null || !file.isFile()) return info.put("notes", "No image is selected or readable.");
        u6 check = f3.g(file);
        String digest = hash(file);
        String version = "Unidentified";
        if (digest.equals("b33179305e3c8c38ae4b16c9763a0e154337ea24523ba70ec6f3107a1839f4f0")) version = "v4 fixed";
        if (digest.equals("dc4176ad0a0d42e508e0294921f0acd065fdcf558bcfd238f68db981afa5e6fe")) version = "v4 fixed NOSB";
        boolean known = !version.equals("Unidentified");
        boolean compatible = check.a == s6.b;
        return info.put("size", file.length()).put("date", Instant.ofEpochMilli(file.lastModified()).toString())
                .put("sha256", digest).put("version", version).put("compatible", compatible).put("known", known)
                .put("notes", check.b + (compatible && !known ? " The format matches, but the device target and version cannot be verified." : ""));
    }
}
