package com.woa.helper.widget;

final class WidgetBounds {
    interface Padding {
        void apply(int left, int top, int right, int bottom);
    }

    static String variant(float width, float height, int screenWidth) {
        if (!(width > 0 && height > 0)) return "4x4";
        double cell = screenWidth >= 600 ? Math.max(94,screenWidth / 8.0) : 65;
        double ratio = width / height;
        double span = Math.sqrt(width * height) / cell;
        double best = Double.POSITIVE_INFINITY;
        String closest = "4x4";
        for (int cols = 2; cols <= 4; cols++) {
            for (int rows = 2; rows <= 4; rows++) {
                // Size options report dp and do not expose grid spans. Favor the reference aspect
                // ratio and use the available area to distinguish layouts with the same proportions.
                double aspectError = Math.abs(Math.log(ratio / ((double) cols / rows)));
                double spanError = Math.abs(Math.log(span / Math.sqrt(cols * rows)));
                // Use more of the host's measured rectangle on asymmetric launcher grids.
                double score = 3 * aspectError + spanError;
                if (score < best) {
                    best = score;
                    closest = cols + "x" + rows;
                }
            }
        }
        return closest;
    }

    static void fit(int width, int height, int imageWidth, int imageHeight, Padding padding) {
        if (width <= 0 || height <= 0) return;
        double scale = Math.min((double) width / imageWidth,(double) height / imageHeight);
        int horizontal = width - (int) Math.round(imageWidth * scale);
        int vertical = height - (int) Math.round(imageHeight * scale);
        padding.apply(horizontal / 2,vertical / 2,horizontal - horizontal / 2,vertical - vertical / 2);
    }

    static float dimension(float reported, float alternative, float fallback) {
        return validSize(reported) ? reported : validSize(alternative) ? alternative : fallback;
    }

    static boolean validSize(float value) {
        return Float.isFinite(value) && value > 0;
    }

    static int sampleIndex(int index, int total, int limit) {
        return limit < 2 ? 0 : (int) Math.round(index * (total - 1d) / (limit - 1d));
    }

    static double renderScale(int width,int height,int designWidth,int designHeight,double pixelBudget) {
        double scale = width > 0 && height > 0
                ? Math.min((double) width / designWidth,(double) height / designHeight) : 2;
        double budgetScale = Math.sqrt(pixelBudget / (designWidth * (double) designHeight));
        return Math.min(3,Math.min(scale,budgetScale));
    }
}
