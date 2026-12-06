import java.io.IOException;

/** Keeps a durable recovery copy when it already matches the active Android boot image. */
public final class BootBackupReuse {
    static final String BACKUP = "/sdcard/WOAHelper/Backups/boot.img";

    interface Shell { String run(String command) throws IOException; }

    public static boolean verified(String path, long bytes, String digest, String activeBlock) {
        String windowsFolder = e4.c;
        boolean windows = windowsFolder != null && !windowsFolder.isEmpty() && path.equals(windowsFolder + "/boot.img");
        if (!windows && !BACKUP.equals(path)) return false;
        try {
            return matches(path,bytes,digest,activeBlock,n6.d(),cmd -> DualBootTools.root(cmd,windows));
        } catch (IOException ignored) {
            return false;
        }
    }

    static boolean matches(String path, long bytes, String digest, String expectedBlock, String activeBlock, Shell shell)
            throws IOException {
        if (bytes < 1048576 || bytes > 536870912 || !digest.matches("[a-f0-9]{64}")
                || expectedBlock.isEmpty() || !expectedBlock.equals(activeBlock)) return false;
        String file = "'" + path.replace("'", "'\"'\"'") + "'";
        String command = "( [ -f " + file + " ] && [ ! -L " + file + " ]"
                + " && [ \"$(stat -c %s " + file + ")\" = " + bytes + " ]"
                + " && checksum=$(sha256sum " + file + ")"
                + " && [ \"${checksum%% *}\" = " + digest + " ]"
                + flushSuffix(file) + " && printf verified )";
        return shell.run(command).trim().equals("verified");
    }

    public static String copySuffix(String quotedPath) { return " bs=4194304" + flushSuffix(quotedPath); }

    public static String flushSuffix(String quotedPath) {
        // Try a filesystem-local flush before falling back on ROMs without sync -f.
        return " && (/system/bin/toybox sync -f " + quotedPath + " || sync)";
    }
}
