package com.woa.helper.web;

import android.app.Dialog;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import org.json.JSONException;
import org.json.JSONObject;

/** Styles existing Android action dialogs without altering their callbacks or progress state. */
public final class CompanionDialogStyle {
    private static final int TITLE = 0x7f07000d;
    private static final int DESCRIPTION = 0x7f07002a;
    private static final int FILE_NAME = 0x7f070019;
    private static final int ICON = 0x7f070024;
    private static final int PROGRESS = 0x7f07002e;
    private static final int NEGATIVE = 0x7f07002d;
    private static final int DISMISS = 0x7f070017;
    private static final int POSITIVE = 0x7f07004e;

    private CompanionDialogStyle() {}

    public static void apply(Dialog dialog) {
        if (dialog == null) return;
        Context context = dialog.getContext();
        String theme = context.getSharedPreferences("native_companion", Context.MODE_PRIVATE)
                .getString("theme", "light");
        boolean material = "material".equals(theme);
        boolean dark = "dark".equals(theme) || ((material || "system".equals(theme))
                && MaterialPalette.isDark(context.getResources()));
        JSONObject tones = new JSONObject();
        if (material) {
            try {
                JSONObject available = MaterialPalette.read(context, dark);
                if (available.has("accent")) tones = available;
            } catch (JSONException ignored) {
                // Built-in tones also cover older Android versions and incomplete ROM palettes.
            }
        }

        int surface = role(tones, "surface", dark
                ? (material ? 0xff211f26 : 0xff1a202c) : (material ? 0xfffffbfe : Color.WHITE));
        int edge = role(tones, "edge", dark
                ? (material ? 0xff49454f : 0xff303746) : (material ? 0xffe7e0ec : 0xffe5e8ee));
        int ink = role(tones, "ink", dark
                ? (material ? 0xffe6e1e5 : 0xfff3f7ff) : (material ? 0xff1c1b1f : 0xff172338));
        int muted = role(tones, "muted", dark
                ? (material ? 0xffcac4d0 : 0xffaab5c7) : (material ? 0xff49454f : 0xff5e6877));
        int accent = role(tones, "accent", dark
                ? (material ? 0xffd0bcff : 0xff9bc2ff) : (material ? 0xff6750a4 : 0xff215dc8));
        int onAccent = role(tones, "on-accent", dark
                ? (material ? 0xff381e72 : 0xff12274a) : Color.WHITE);
        int secondary = role(tones, "iconbg", dark
                ? (material ? 0xff332d41 : 0xff283344) : (material ? 0xffeee8f4 : 0xffedf1f7));
        int accentSoft = role(tones, "accent-soft", dark
                ? (material ? 0xff4f378b : 0xff263c5d) : (material ? 0xffeaddff : 0xffeaf1fe));

        float density = context.getResources().getDisplayMetrics().density;
        Window window = dialog.getWindow();
        if (window != null) {
            GradientDrawable background = rounded(surface, 28 * density);
            background.setStroke(Math.max(1, Math.round(density)), edge);
            window.setBackgroundDrawable(background);
        }
        TextView title = dialog.findViewById(TITLE);
        title.setTextColor(ink);
        title.setTypeface(weight(750));
        if (Build.VERSION.SDK_INT >= 28) title.setAccessibilityHeading(true);
        TextView message = dialog.findViewById(DESCRIPTION);
        message.setTextColor(muted);
        TextView path = dialog.findViewById(FILE_NAME);
        path.setTextColor(muted);
        ImageView icon = dialog.findViewById(ICON);
        icon.setBackground(rounded(accentSoft, 15 * density));
        icon.setImageTintList(ColorStateList.valueOf(accent));
        ProgressBar progress = dialog.findViewById(PROGRESS);
        progress.setProgressTintList(ColorStateList.valueOf(accent));
        progress.setIndeterminateTintList(ColorStateList.valueOf(accent));
        styleButton(dialog.findViewById(NEGATIVE), secondary, ink, dark, density);
        styleButton(dialog.findViewById(DISMISS), secondary, ink, dark, density);
        styleButton(dialog.findViewById(POSITIVE), accent, onAccent, !dark, density);
    }

    public static void applyToolboxLayout(Dialog dialog, int drawableId) {
        if (dialog == null) return;
        String name = dialog.getContext().getResources().getResourceEntryName(drawableId);
        if (!name.startsWith("companion_tool_") || name.equals("companion_tool_backup")) return;
        View icon = dialog.findViewById(ICON);
        if (icon != null) icon.setVisibility(View.GONE);
        dialog.findViewById(TITLE).setTag(Boolean.TRUE);
        dialog.setCanceledOnTouchOutside(true);
    }

    public static int negativeLabel(Dialog dialog, int label) {
        if (label == 0x7f0a003f && isToolbox(dialog)) return 0x7f0a000f;
        return label;
    }

    public static void setOutsideDismissal(Dialog dialog, boolean cancelable) {
        if (isToolbox(dialog)) dialog.setCanceledOnTouchOutside(cancelable);
    }

    private static boolean isToolbox(Dialog dialog) {
        if (dialog == null) return false;
        View title = dialog.findViewById(TITLE);
        return title != null && Boolean.TRUE.equals(title.getTag());
    }

    private static int role(JSONObject tones, String name, int fallback) {
        String color = tones.optString(name);
        return color.isEmpty() ? fallback : Color.parseColor(color);
    }

    private static Typeface weight(int value) {
        if (Build.VERSION.SDK_INT >= 28) return Typeface.create(Typeface.SANS_SERIF, value, false);
        return Typeface.DEFAULT_BOLD;
    }

    private static GradientDrawable rounded(int color, float radius) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(color);
        shape.setCornerRadius(radius);
        return shape;
    }

    private static void styleButton(Button button, int background, int foreground, boolean lightText, float density) {
        int ripple = lightText ? 0x30ffffff : 0x20000000;
        button.setBackgroundTintList(null);
        button.setBackground(new RippleDrawable(ColorStateList.valueOf(ripple),
                rounded(background, 10 * density), null));
        button.setTextColor(foreground);
        button.setTextSize(16);
        button.setTypeface(weight(700));
    }
}
