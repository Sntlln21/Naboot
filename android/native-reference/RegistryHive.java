import java.io.Closeable;
import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;

/** Reads short values and key indexes from an offline Windows REGF hive. */
final class RegistryHive implements Closeable {
    private static final long FIRST_BIN = 4096;
    private final RandomAccessFile file;
    private final long end;
    private final int root;
    final boolean pendingLogs;

    RegistryHive(File path) throws IOException {
        file = new RandomAccessFile(path, "r");
        try {
            if (!ascii(0, 4).equals("regf")) throw new IOException("Invalid Windows registry hive.");
            pendingLogs = number(4) != number(8);
            root = number(0x24);
            end = FIRST_BIN + Integer.toUnsignedLong(number(0x28));
            if (end > file.length() || end <= FIRST_BIN || !ascii(FIRST_BIN, 4).equals("hbin")) {
                throw new IOException("Truncated Windows registry hive.");
            }
        } catch (IOException error) {
            file.close();
            throw error;
        }
    }

    Object value(String path, String name) throws IOException {
        int key = root;
        for (String part : path.split("\\\\")) {
            Cell node = cell(key, 0x4c);
            if (!ascii(node.start, 2).equals("nk")) throw new IOException("Invalid registry key.");
            if (number(node.start + 0x14) == 0) return null;
            key = child(number(node.start + 0x1c), part, new HashSet<>(), 0);
            if (key < 0) return null;
        }
        Cell node = cell(key, 0x4c);
        if (!ascii(node.start, 2).equals("nk")) throw new IOException("Invalid registry key.");
        int count = number(node.start + 0x24);
        if (count == 0) return null;
        if (count < 0 || count > 32768) throw new IOException("Invalid registry value list.");
        Cell list = cell(number(node.start + 0x28), count * 4);
        for (int index = 0; index < count; index++) {
            Cell value = cell(number(list.start + 4L * index), 0x14);
            if (!ascii(value.start, 2).equals("vk")) throw new IOException("Invalid registry value.");
            int length = word(value.start + 2);
            String label = name(value, 0x14, length, (word(value.start + 0x10) & 1) != 0);
            if (!name.equalsIgnoreCase(label)) continue;
            int flags = number(value.start + 4);
            int size = flags & 0x7fffffff;
            if (size == 0 || size > 16344) return null;
            if (flags < 0 && size > 4) throw new IOException("Invalid inline registry value.");
            long data = flags < 0 ? value.start + 8 : cell(number(value.start + 8), size).start;
            int type = number(value.start + 0xc);
            if (type == 4 && size == 4) return number(data);
            if ((type == 1 || type == 2) && size % 2 == 0) {
                return new String(read(data, size), StandardCharsets.UTF_16LE).replace("\u0000", "").trim();
            }
            return null;
        }
        return null;
    }

    private int child(int index, String target, Set<Integer> visited, int depth) throws IOException {
        if (depth > 12 || !visited.add(index) || visited.size() > 16384) {
            throw new IOException("Invalid registry index tree.");
        }
        Cell list = cell(index, 4);
        String kind = ascii(list.start, 2);
        int stride = ("lh".equals(kind) || "lf".equals(kind)) ? 8 : 4;
        int count = word(list.start + 2);
        if (4L + stride * (long) count > list.size) throw new IOException("Invalid registry index length.");
        for (int entry = 0; entry < count; entry++) {
            int offset = number(list.start + 4L + (long) entry * stride);
            if ("ri".equals(kind)) {
                int match = child(offset, target, visited, depth + 1);
                if (match >= 0) return match;
            } else if (stride == 8 || "li".equals(kind)) {
                Cell node = cell(offset, 0x4c);
                if (!ascii(node.start, 2).equals("nk")) throw new IOException("Invalid registry key.");
                if (target.equalsIgnoreCase(name(node, 0x4c, word(node.start + 0x48),
                        (word(node.start + 2) & 0x20) != 0))) return offset;
            } else {
                throw new IOException("Unknown registry index.");
            }
        }
        return -1;
    }

    private String name(Cell cell, int start, int size, boolean compressed) throws IOException {
        if (size > cell.size - start || (!compressed && size % 2 != 0)) {
            throw new IOException("Invalid registry name.");
        }
        return new String(read(cell.start + start, size),
                compressed ? StandardCharsets.ISO_8859_1 : StandardCharsets.UTF_16LE);
    }

    private Cell cell(int offset, int minimum) throws IOException {
        long start = FIRST_BIN + offset;
        if (offset < 32 || (offset & 7) != 0 || start + 4 > end) throw new IOException("Invalid registry cell.");
        long size = -(long) number(start);
        if (size < 4L + minimum || start + size > end) throw new IOException("Invalid registry cell size.");
        return new Cell(start + 4, size - 4);
    }

    private byte[] read(long at, int size) throws IOException {
        file.seek(at);
        byte[] bytes = new byte[size];
        file.readFully(bytes);
        return bytes;
    }

    private String ascii(long at, int size) throws IOException {
        return new String(read(at, size), StandardCharsets.US_ASCII);
    }

    private int word(long at) throws IOException {
        file.seek(at);
        return file.readUnsignedByte() | file.readUnsignedByte() << 8;
    }

    private int number(long at) throws IOException {
        file.seek(at);
        return Integer.reverseBytes(file.readInt());
    }

    @Override public void close() throws IOException { file.close(); }

    private static final class Cell {
        final long start;
        final long size;
        Cell(long start, long size) { this.start = start; this.size = size; }
    }
}
