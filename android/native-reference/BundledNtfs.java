import java.io.File;
import java.io.IOException;

/** Runs the verified APK payload in the app's root mount namespace. */
public final class BundledNtfs {
    private static final String DRIVER = "mount.ntfs";
    private static final String[] LIBRARIES = {"libfuse-lite.so", "libntfs-3g.so"};

    public static x5 mount(String device, String target) {
        File payload = f0.c;
        if (payload == null) return new v5("The built-in NTFS driver has not been prepared. Refresh device status and try again.");
        try {
            return u5.a.b(command(payload, device, target), true);
        } catch (IOException invalid) {
            return new v5(invalid.getMessage());
        }
    }

    static String command(File payload, String device, String target) throws IOException {
        if (!payload.isAbsolute() || !device.matches("/dev/block/[A-Za-z0-9_./:-]+")
                || !target.matches("/mnt/Windows|/storage/emulated/[0-9]+/Windows")) {
            throw new IOException("The Windows device or mount folder could not be verified.");
        }
        String driver = quote(new File(payload, DRIVER).getPath());
        String directory = quote(payload.getPath());
        StringBuilder command = new StringBuilder("( ");
        command.append("if [ ! -c /dev/fuse ]; then ")
                .append("printf '%s\\n' 'The built-in NTFS driver needs kernel FUSE support (/dev/fuse). Check the ROM kernel.' >&2; exit 1; fi; ");
        command.append("if [ ! -b ").append(quote(device)).append(" ]; then ")
                .append("printf '%s\\n' 'The Windows block device is unavailable.' >&2; exit 1; fi; ");
        command.append("if [ ! -x ").append(driver).append(" ]");
        for (String library : LIBRARIES) {
            command.append(" || [ ! -r ").append(quote(new File(payload, library).getPath())).append(" ]");
        }
        command.append("; then printf '%s\\n' 'The built-in NTFS files are missing. Refresh device status and try again.' >&2; exit 1; fi; ");
        command.append("unset LD_PRELOAD; cd ").append(directory)
                .append(" && LD_LIBRARY_PATH=").append(directory).append(' ').append(driver)
                .append(' ').append(quote(device)).append(' ').append(quote(target)).append(" )");
        return command.toString();
    }

    private static String quote(String value) { return "'" + value.replace("'", "'\"'\"'") + "'"; }
}
