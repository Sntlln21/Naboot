package com.woa.helper.widget;

import android.app.Activity;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.StatFs;
import android.provider.Settings;
import android.util.SizeF;
import android.util.DisplayMetrics;
import android.widget.RemoteViews;


import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class LaunchWidget extends AppWidgetProvider {
    private static final String PREFS = "device_widget";
    private static final String OPEN_BOOT = "open_boot_confirmation";
    private static final String OPEN_MOUNT = "open_mount_confirmation";
    private static final int MAX_HOST_SIZES = 8;
    private static final String[] MOUNT_FIELDS = {"mounted","windowsMountState","windowsMountReadOnly","windows"};
    private static final ExecutorService RENDERER = Executors.newSingleThreadExecutor();
    private static volatile JSONObject design;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            cancelLegacyClicks(context);
            PendingResult result = goAsync();
            RENDERER.execute(() -> {
                try {
                    AppWidgetManager manager = AppWidgetManager.getInstance(context);
                    int[] ids = manager.getAppWidgetIds(new ComponentName(context, LaunchWidget.class));
                    onUpdate(context,manager,ids);
                } finally {
                    result.finish();
                }
            });
        } else {
            super.onReceive(context,intent);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id, manager.getAppWidgetOptions(id));
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        update(context, manager, id, options);
    }

    public static boolean hasPendingAction(Intent intent) {
        return intent != null && intent.getBooleanExtra(OPEN_BOOT, false);
    }

    public static String resumeJavascript(Activity activity, boolean action) {
        Intent intent = activity.getIntent();
        boolean openBoot = action && intent != null && intent.getBooleanExtra(OPEN_BOOT, false);
        if (action && intent != null) {
            intent.removeExtra(OPEN_MOUNT);
            intent.removeExtra(OPEN_BOOT);
        }
        return "window.WOANative&&window.WOANative.onResume&&window.WOANative.onResume("
                + openBoot + ",false)";
    }

    public static synchronized void captureStatus(Context context, JSONObject result) {
        if (result == null || !result.optBoolean("ok") || !result.has("deviceSupported") || !result.has("rootGranted")) return;
        JSONObject state = new JSONObject();
        try {
            for (String name : new String[]{"ramGB","screenHz","slot","architecture","android"}) {
                if (result.has(name)) state.put(name,result.get(name));
            }
            if (result.optBoolean("deviceSupported") && result.optBoolean("rootGranted")) {
                for (String name : MOUNT_FIELDS) {
                    if (result.has(name)) state.put(name,result.get(name));
                }
            }
            state.put("bootCount",bootCount(context));
            state.put("uiMode",context.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK);
        } catch (JSONException invalidStatus) {
            return;
        }
        saveStatus(context,state);
    }

    public static synchronized void captureMountStatus(Context context, JSONObject mount) throws JSONException {
        JSONObject state = cachedStatus(context);
        for (String field : MOUNT_FIELDS) {
            if (mount.has(field)) state.put(field,mount.get(field));
            else state.remove(field);
        }
        state.put("bootCount",bootCount(context));
        saveStatus(context,state);
    }

    private static void saveStatus(Context context, JSONObject state) {
        SharedPreferences preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String previous = preferences.getString("last_status", "");
        String json = state.toString();
        if (json.equals(previous)) return;
        preferences.edit().putString("last_status",json).apply();
        refreshWidgets(context);
    }

    static void refreshWidgets(Context context) {
        Context application = context.getApplicationContext();
        RENDERER.execute(() -> {
            AppWidgetManager manager = AppWidgetManager.getInstance(application);
            int[] ids = manager.getAppWidgetIds(new ComponentName(application,LaunchWidget.class));
            for (int id : ids) update(application,manager,id,manager.getAppWidgetOptions(id));
        });
    }

    private static int bootCount(Context context) {
        try {
            return Settings.Global.getInt(context.getContentResolver(),Settings.Global.BOOT_COUNT,-1);
        } catch (SecurityException inaccessible) {
            return -1;
        }
    }

    public static JSONObject cachedStatus(Context context) {
        try {
            JSONObject status = new JSONObject(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .getString("last_status", "{}"));
            if (status.optInt("bootCount",-2) != bootCount(context)) {
                status.remove("mounted");
                status.remove("windows");
                status.remove("windowsMountState");
                status.remove("windowsMountReadOnly");
                status.remove("slot");
            }
            return status;
        } catch (JSONException invalidStatus) {
            return new JSONObject();
        }
    }

    private static void update(Context context, AppWidgetManager manager, int id, Bundle options) {
        if (options == null) options = Bundle.EMPTY;
        try {
            JSONObject status = cachedStatus(context);
            if (Build.VERSION.SDK_INT >= 31) {
                List<SizeF> sizes = hostSizes(options);
                if (!sizes.isEmpty()) {
                    Map<SizeF,RemoteViews> sized = new LinkedHashMap<>();
                    double area = sizes.stream().mapToDouble(LaunchWidget::area).sum();
                    for (SizeF dimensions : sizes) {
                        sized.put(dimensions,view(context,status,dimensions.getWidth(),dimensions.getHeight(),
                                area(dimensions) / area));
                    }
                    manager.updateAppWidget(id,new RemoteViews(sized));
                    return;
                }
            }
            int minWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
            int minHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT);
            int maxWidth = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, minWidth);
            int maxHeight = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, minHeight);
            DisplayMetrics display = context.getResources().getDisplayMetrics();
            float fallback = context.getResources().getDimension(resource(context,"dimen","widget_default_span"))
                    / display.density;
            SizeF portrait = new SizeF(WidgetBounds.dimension(minWidth,maxWidth,fallback),
                    WidgetBounds.dimension(maxHeight,minHeight,fallback));
            SizeF landscape = new SizeF(WidgetBounds.dimension(maxWidth,minWidth,fallback),
                    WidgetBounds.dimension(minHeight,maxHeight,fallback));
            boolean singleSize = portrait.equals(landscape);
            double portraitShare = singleSize ? 1 : area(portrait) / (area(portrait) + area(landscape));
            RemoteViews upright = view(context,status,portrait.getWidth(),portrait.getHeight(),portraitShare);
            RemoteViews chosen = singleSize ? upright : new RemoteViews(view(context,status,
                    landscape.getWidth(),landscape.getHeight(),1 - portraitShare),upright);
            manager.updateAppWidget(id,chosen);
        } catch (IOException | JSONException | IllegalArgumentException unavailable) {
            // Leave the launcher's last valid layout in place if an asset cannot be rendered.
        }
    }

    private static List<SizeF> hostSizes(Bundle options) {
        ArrayList<SizeF> reported = options.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
        if (reported == null) return java.util.Collections.emptyList();
        LinkedHashSet<SizeF> distinct = new LinkedHashSet<>();
        for (SizeF size : reported) {
            if (size != null && WidgetBounds.validSize(size.getWidth()) && WidgetBounds.validSize(size.getHeight())) {
                distinct.add(size);
            }
        }
        List<SizeF> sizes = new ArrayList<>(distinct);
        if (sizes.size() <= MAX_HOST_SIZES) return sizes;
        // Sample across aspect ratios so portrait and landscape options survive a long host list.
        sizes.sort(Comparator.comparingDouble((SizeF size) -> size.getWidth() / size.getHeight())
                .thenComparingDouble(LaunchWidget::area));
        List<SizeF> selected = new ArrayList<>(MAX_HOST_SIZES);
        for (int index = 0; index < MAX_HOST_SIZES; index++) {
            selected.add(sizes.get(WidgetBounds.sampleIndex(index,sizes.size(),MAX_HOST_SIZES)));
        }
        return selected;
    }

    private static double area(SizeF size) {
        return (double) size.getWidth() * size.getHeight();
    }

    private static int resource(Context context, String type, String name) {
        return context.getResources().getIdentifier(name,type,context.getPackageName());
    }

    private static RemoteViews view(Context context, JSONObject status, float width, float height, double budgetShare)
            throws IOException, JSONException {
        String variant = WidgetBounds.variant(width,height,
                context.getResources().getConfiguration().smallestScreenWidthDp);
        boolean dark = (context.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        boolean mounted = status.optBoolean("mounted");
        String key = (dark ? "dark_" : "light_") + (mounted ? "mounted_" : "unmounted_") + variant;
        JSONObject geometry = design(context).getJSONObject(key);
        int artworkWidth = geometry.getInt("width");
        int artworkHeight = geometry.getInt("height");
        DisplayMetrics display = context.getResources().getDisplayMetrics();
        int availableWidth = Math.round(width * display.density);
        int availableHeight = Math.round(height * display.density);
        // AppWidgetService limits the combined bitmaps in a RemoteViews to 1.5 screens.
        double pixelsPerView = 1.4 * display.widthPixels * display.heightPixels * budgetShare;
        double scale = WidgetBounds.renderScale(availableWidth,availableHeight,artworkWidth,artworkHeight,pixelsPerView);
        int renderWidth = Math.max(1,(int) Math.round(artworkWidth * scale));
        int renderHeight = Math.max(1,(int) Math.round(artworkHeight * scale));
        Bitmap raw;
        try (InputStream stream = context.getAssets().open("widget/" + key + ".png")) {
            BitmapFactory.Options options = new BitmapFactory.Options();
            options.inMutable = true;
            options.inPreferredConfig = Bitmap.Config.ARGB_8888;
            options.inSampleSize = scale <= .75 ? 4 : scale <= 1.5 ? 2 : 1;
            raw = BitmapFactory.decodeStream(stream,null,options);
        }
        if (raw == null) throw new IOException("Widget image unavailable");
        Bitmap image = raw;
        if (raw.getWidth() != renderWidth || raw.getHeight() != renderHeight) {
            image = Bitmap.createBitmap(renderWidth,renderHeight,Bitmap.Config.ARGB_8888);
            new Canvas(image).drawBitmap(raw,null,new Rect(0,0,renderWidth,renderHeight),
                    new Paint(Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG));
            raw.recycle();
        }
        Canvas canvas = new Canvas(image);
        canvas.scale((float) image.getWidth() / artworkWidth,(float) image.getHeight() / artworkHeight);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        JSONObject android = status.optJSONObject("android");
        if (android == null || android.optDouble("totalGB",0) <= 0) android = androidStorage();
        JSONObject windows = mounted ? status.optJSONObject("windows") : null;
        String mountStatus = mounted ? (status.optBoolean("windowsMountReadOnly") ? "Mounted · Read-only" : "Mounted")
                : status.has("mounted") ? "Not mounted" : "Unknown";
        Map<String,String> labels = new LinkedHashMap<>();
        labels.put("ram",quantity(status,"ramGB"," GB"));
        labels.put("display",quantity(status,"screenHz"," Hz"));
        labels.put("slot",status.optString("slot","—"));
        String architecture = status.optString("architecture",Build.SUPPORTED_ABIS.length == 0 ? "—" : Build.SUPPORTED_ABIS[0]);
        labels.put("architecture",architecture.startsWith("arm64") || architecture.equals("aarch64") ? "ARM64" : architecture);
        labels.put("androidUsage",usage(android));
        labels.put("androidFree",quantity(android,"freeGB"," GB free"));
        labels.put("windowsUsage",usage(windows));
        labels.put("windowsFree",quantity(windows,"freeGB"," GB free"));
        labels.put("status",mountStatus);

        JSONObject meters = geometry.getJSONObject("meters");
        if (meters.has("android")) drawMeter(canvas,paint,meters.getJSONObject("android"),android);
        if (meters.has("windows")) drawMeter(canvas,paint,meters.getJSONObject("windows"),windows);
        JSONObject fields = geometry.getJSONObject("fields");
        for (Iterator<String> iterator = fields.keys(); iterator.hasNext();) {
            String name = iterator.next();
            drawLabel(canvas,paint,fields.getJSONObject(name),labels.get(name));
        }

        String layout = variant.equals("4x4") ? "widget_launch" : "widget_launch_" + variant;
        RemoteViews views = new RemoteViews(context.getPackageName(),resource(context,"layout",layout));
        views.setImageViewBitmap(resource(context,"id","launch_widget_icon"),image);
        WidgetBounds.fit(availableWidth,availableHeight,image.getWidth(),image.getHeight(),
                (left,top,right,bottom) -> views.setViewPadding(resource(context,"id","widget_surface"),left,top,right,bottom));
        action(context,views,"quickboot",true,"Quickboot to Windows",41);
        action(context,views,"mount",false,
                mounted ? "Unmount Windows Storage" : "Mount Windows Storage",42);
        return views;
    }

    private static void action(Context context, RemoteViews views, String name, boolean boot, String description, int code) {
        int id = resource(context,"id","widget_" + name);
        views.setContentDescription(id,description);
        views.setOnClickPendingIntent(id,WidgetActions.click(context,boot,code));
    }

    private static void cancelLegacyClicks(Context context) {
        Intent launcher = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launcher == null) return;
        for (int code : new int[]{41,42}) {
            PendingIntent previous = PendingIntent.getActivity(context,code,launcher,
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_NO_CREATE);
            if (previous != null) previous.cancel();
        }
    }

    private static JSONObject design(Context context) throws IOException, JSONException {
        JSONObject cached = design;
        if (cached != null) return cached;
        try (InputStream input = context.getAssets().open("widget/design.json");
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] block = new byte[4096];
            for (int total; (total = input.read(block)) != -1;) bytes.write(block,0,total);
            design = new JSONObject(new String(bytes.toByteArray(),StandardCharsets.UTF_8));
            return design;
        }
    }

    private static JSONObject androidStorage() throws JSONException {
        StatFs disk = new StatFs(Environment.getDataDirectory().getPath());
        double total = disk.getTotalBytes() / 1073741824d;
        double free = disk.getAvailableBytes() / 1073741824d;
        return new JSONObject().put("totalGB",total).put("freeGB",free).put("usedGB",total-free);
    }

    private static String usage(JSONObject disk) {
        if (disk == null || !disk.has("usedGB") || !disk.has("totalGB")) return "—";
        return quantity(disk,"usedGB"," GB") + " of " + quantity(disk,"totalGB"," GB");
    }

    private static String quantity(JSONObject values, String key, String unit) {
        double value = values == null ? Double.NaN : values.optDouble(key,Double.NaN);
        if (!Double.isFinite(value) || value < 0) return "—";
        NumberFormat number = NumberFormat.getNumberInstance();
        number.setMaximumFractionDigits(1);
        return number.format(value) + unit;
    }

    private static void drawLabel(Canvas canvas, Paint paint, JSONObject line, String content) throws JSONException {
        float x = (float)line.getDouble("x");
        float y = (float)line.getDouble("y");
        float width = (float)line.getDouble("w");
        float height = (float)line.getDouble("h");
        if (width <= 0 || content == null) return;
        paint.setColor(color(line.getString("color")));
        paint.setTypeface(line.optBoolean("bold") ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        paint.setTextSize((float)line.getDouble("font"));
        float measured = paint.measureText(content);
        if (measured > width) paint.setTextSize(paint.getTextSize() * width / measured);
        switch (line.getString("align")) {
            case "right": paint.setTextAlign(Paint.Align.RIGHT); x += width; break;
            case "center": paint.setTextAlign(Paint.Align.CENTER); x += width / 2; break;
            default: paint.setTextAlign(Paint.Align.LEFT);
        }
        Paint.FontMetrics font = paint.getFontMetrics();
        canvas.drawText(content,x,y + (height - font.ascent - font.descent) / 2,paint);
    }

    private static void drawMeter(Canvas canvas, Paint paint, JSONObject area, JSONObject values) throws JSONException {
        if (values == null) return;
        double total = values.optDouble("totalGB",0);
        double used = values.optDouble("usedGB",0);
        if (total <= 0 || used <= 0 || used > total) return;
        float x = (float)area.getDouble("x");
        float y = (float)area.getDouble("y");
        float height = (float)area.getDouble("h");
        float fill = (float)(area.getDouble("w") * used / total);
        paint.setColor(color(area.getString("color")));
        canvas.drawRoundRect(x,y,x + fill,y + height,height / 2,height / 2,paint);
    }

    private static int color(String value) {
        if (value.startsWith("rgb(")) {
            String[] channels = value.substring(4,value.length()-1).split(",");
            return Color.rgb(Integer.parseInt(channels[0].trim()),
                    Integer.parseInt(channels[1].trim()),Integer.parseInt(channels[2].trim()));
        }
        return Color.parseColor(value);
    }
}
