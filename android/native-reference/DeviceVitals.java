package com.woa.helper.web;

import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.input.InputManager;
import android.hardware.usb.UsbManager;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.os.StatFs;
import android.view.InputDevice;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Reads local device metrics without using the root or privileged-operation queue. */
public final class DeviceVitals {
    private static final ExecutorService READINGS = Executors.newSingleThreadExecutor();

    private DeviceVitals() {}

    public static void reply(CompanionActivity activity, String id) {
        READINGS.execute(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) return;
            try {
                activity.j(id, new JSONObject().put("ok", true).put("vitals", read(activity)));
            } catch (JSONException | RuntimeException exception) {
                Log.w("WoaVitals", "Device readings unavailable", exception);
                activity.j(id, new JSONObject());
            }
        });
    }

    private static JSONObject read(Context context) throws JSONException {
        JSONObject values = new JSONObject();
        try {
            StatFs storage = new StatFs(Environment.getDataDirectory().getAbsolutePath());
            values.put("storage", new JSONObject().put("total", storage.getTotalBytes())
                    .put("available", storage.getAvailableBytes()));
        } catch (IllegalArgumentException ignored) { /* Storage reading unavailable. */ }

        try {
            Intent status = context.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (status != null && status.getBooleanExtra(BatteryManager.EXTRA_PRESENT, true)) {
                int level = status.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                int scale = status.getIntExtra(BatteryManager.EXTRA_SCALE, 0);
                JSONObject battery = new JSONObject();
                if (level >= 0 && scale > 0 && level <= scale) battery.put("percent", Math.round(level * 100f / scale));
                battery.put("status", status.getIntExtra(BatteryManager.EXTRA_STATUS, BatteryManager.BATTERY_STATUS_UNKNOWN));
                battery.put("power", status.getIntExtra(BatteryManager.EXTRA_PLUGGED, -1));
                battery.put("health", status.getIntExtra(BatteryManager.EXTRA_HEALTH, BatteryManager.BATTERY_HEALTH_UNKNOWN));
                if (Build.VERSION.SDK_INT >= 34) {
                    int cycles = status.getIntExtra(BatteryManager.EXTRA_CYCLE_COUNT, -1);
                    if (cycles >= 0) battery.put("cycles", cycles);
                }
                int temperature = status.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE);
                if (temperature >= -400 && temperature <= 1250) battery.put("temperature", temperature / 10.0);
                values.put("battery", battery);
            }
        } catch (SecurityException ignored) { /* ROM did not expose battery data. */ }

        PowerManager power = context.getSystemService(PowerManager.class);
        if (power != null && Build.VERSION.SDK_INT >= 29) values.put("thermal", power.getCurrentThermalStatus());

        ActivityManager manager = context.getSystemService(ActivityManager.class);
        if (manager != null) {
            ActivityManager.MemoryInfo memory = new ActivityManager.MemoryInfo();
            manager.getMemoryInfo(memory);
            values.put("memory", new JSONObject().put("total", memory.totalMem)
                    .put("available", memory.availMem).put("low", memory.lowMemory));
        }

        JSONObject processor = new JSONObject().put("cores", Runtime.getRuntime().availableProcessors())
                .put("architecture", Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : null);
        if (Build.VERSION.SDK_INT >= 31) {
            if (Build.SOC_MODEL != null && !Build.UNKNOWN.equalsIgnoreCase(Build.SOC_MODEL)) {
                processor.put("model", Build.SOC_MODEL);
            }
            if (Build.SOC_MANUFACTURER != null && !Build.UNKNOWN.equalsIgnoreCase(Build.SOC_MANUFACTURER)) {
                processor.put("manufacturer", Build.SOC_MANUFACTURER);
            }
        }
        values.put("processor", processor);

        ConnectivityManager connectivity = context.getSystemService(ConnectivityManager.class);
        if (connectivity != null) {
            try {
                Network active = connectivity.getActiveNetwork();
                NetworkCapabilities network = active == null ? null : connectivity.getNetworkCapabilities(active);
                if (active == null) values.put("network", new JSONObject().put("type", "offline"));
                else if (network != null) {
                    String type = network.hasTransport(NetworkCapabilities.TRANSPORT_VPN) ? "vpn"
                            : network.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ? "wifi"
                            : network.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) ? "ethernet"
                            : network.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ? "cellular"
                            : network.hasTransport(NetworkCapabilities.TRANSPORT_BLUETOOTH) ? "bluetooth" : "other";
                    values.put("network", new JSONObject().put("type", type)
                            .put("validated", network.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED))
                            .put("metered", !network.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED))
                            .put("downKbps", network.getLinkDownstreamBandwidthKbps())
                            .put("upKbps", network.getLinkUpstreamBandwidthKbps()));
                }
            } catch (SecurityException ignored) { /* ROM did not expose connectivity. */ }
        }

        JSONObject peripherals = new JSONObject();
        UsbManager usb = context.getSystemService(UsbManager.class);
        if (usb != null) peripherals.put("usb", usb.getDeviceList().size());
        InputManager input = context.getSystemService(InputManager.class);
        if (input != null && Build.VERSION.SDK_INT >= 29) {
            int keyboards = 0, pointers = 0, gamepads = 0;
            for (int deviceId : input.getInputDeviceIds()) {
                InputDevice device = input.getInputDevice(deviceId);
                if (device == null || device.isVirtual() || !device.isExternal()) continue;
                if (device.getKeyboardType() == InputDevice.KEYBOARD_TYPE_ALPHABETIC) keyboards++;
                if (device.supportsSource(InputDevice.SOURCE_MOUSE) || device.supportsSource(InputDevice.SOURCE_TOUCHPAD)) pointers++;
                if (device.supportsSource(InputDevice.SOURCE_GAMEPAD) || device.supportsSource(InputDevice.SOURCE_JOYSTICK)) gamepads++;
            }
            peripherals.put("keyboards", keyboards).put("pointers", pointers).put("gamepads", gamepads);
        }
        AudioManager audio = context.getSystemService(AudioManager.class);
        if (audio != null) {
            boolean external = false;
            for (AudioDeviceInfo output : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
                switch (output.getType()) {
                    case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                    case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                    case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                    case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
                    case AudioDeviceInfo.TYPE_BLE_HEADSET:
                    case AudioDeviceInfo.TYPE_BLE_SPEAKER:
                    case AudioDeviceInfo.TYPE_USB_HEADSET:
                    case AudioDeviceInfo.TYPE_USB_DEVICE:
                    case AudioDeviceInfo.TYPE_HDMI:
                        external = true;
                        break;
                    default:
                        break;
                }
            }
            peripherals.put("externalAudio", external);
        }
        values.put("peripherals", peripherals);
        return values;
    }
}
