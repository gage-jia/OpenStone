package dev.openstone.game;

import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.DisplayCutout;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.lang.ref.WeakReference;
import java.util.Collections;
import java.util.regex.Pattern;

/** Offline launcher. The stable HTTPS origin keeps localStorage across signed updates. */
public final class OpenStoneActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final Pattern CARD = Pattern.compile(
            "/Cards/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*[.](webp|png|jpe?g)");
    private WebView game;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout stage = new FrameLayout(this);
        stage.setBackgroundColor(0xff120e0c);
        if (Build.VERSION.SDK_INT >= 28) {
            stage.setOnApplyWindowInsetsListener((view, insets) -> {
                DisplayCutout cutout = insets.getDisplayCutout();
                if (cutout == null) {
                    view.setPadding(0, 0, 0, 0);
                } else {
                    view.setPadding(cutout.getSafeInsetLeft(), cutout.getSafeInsetTop(),
                            cutout.getSafeInsetRight(), cutout.getSafeInsetBottom());
                }
                return insets;
            });
        }
        game = new WebView(this);
        game.setBackgroundColor(0xff120e0c);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setVerticalScrollBarEnabled(false);
        game.setHorizontalScrollBarEnabled(false);
        WebSettings settings = game.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setUseWideViewPort(true);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        game.setWebViewClient(new OfflineClient());
        game.addJavascriptInterface(new Feedback(game), "OpenStoneAndroid");
        stage.addView(game);
        setContentView(stage);
        enterFullscreen();
        game.loadUrl("https://" + HOST + "/index.html");
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) {
            enterFullscreen();
            preferHighRefreshRate();
        }
    }

    // A window preference only. Android controls the actual rate and power policy.
    private void preferHighRefreshRate() {
        Display display = getWindow().getDecorView().getDisplay();
        if (display == null) return;
        Display.Mode current = display.getMode();
        float preferred = 0;
        for (Display.Mode mode : display.getSupportedModes()) {
            float hz = mode.getRefreshRate();
            if (mode.getPhysicalWidth() == current.getPhysicalWidth()
                    && mode.getPhysicalHeight() == current.getPhysicalHeight()
                    && hz > 60.5f && hz < 121f) {
                preferred = Math.max(hz, preferred);
            }
        }
        WindowManager.LayoutParams params = getWindow().getAttributes();
        if (preferred != params.preferredRefreshRate) {
            params.preferredRefreshRate = preferred;
            getWindow().setAttributes(params);
        }
    }

    @SuppressWarnings("deprecation")
    private void enterFullscreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars == null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override protected void onPause() {
        if (game != null) game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    @Override protected void onDestroy() {
        releaseGame();
        super.onDestroy();
    }

    private void releaseGame() {
        if (game == null) return;
        if (game.getParent() instanceof FrameLayout) ((FrameLayout) game.getParent()).removeView(game);
        game.destroy();
        game = null;
    }

    // Only the four known in-game pulses reach Android. Respect system haptic preferences.
    private static final class Feedback {
        private final WeakReference<View> target;

        Feedback(View view) {
            target = new WeakReference<>(view);
        }

        @JavascriptInterface public void postMessage(String event) {
            View view = target.get();
            if (view == null || event == null) return;
            final int kind;
            switch (event) {
                case "grab": kind = HapticFeedbackConstants.CLOCK_TICK; break;
                case "land":
                case "hit": kind = HapticFeedbackConstants.VIRTUAL_KEY; break;
                case "heavy": kind = HapticFeedbackConstants.LONG_PRESS; break;
                default: return;
            }
            view.post(() -> {
                if (view.hasWindowFocus()) view.performHapticFeedback(kind);
            });
        }
    }

    private final class OfflineClient extends WebViewClient {
        private static final String CSP = "default-src 'none'; script-src 'unsafe-inline'; "
                + "style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src data:; "
                + "media-src data: blob:; worker-src blob:; child-src blob:; frame-src 'none'; "
                + "base-uri 'none'; form-action 'none'";

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return true; // The game is a single document, including all internal screens.
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getEncodedPath();
            if (!"GET".equals(request.getMethod()) || !"https".equals(uri.getScheme())
                    || !HOST.equals(uri.getEncodedAuthority()) || path == null) return missing();
            boolean page = request.isForMainFrame() && "/index.html".equals(path);
            if (!page && !CARD.matcher(path).matches()) return missing();
            String type = page ? "text/html" : path.endsWith(".webp") ? "image/webp"
                    : path.endsWith(".png") ? "image/png" : "image/jpeg";
            try {
                return new WebResourceResponse(type, page ? "UTF-8" : null, 200, "OK",
                        page ? Collections.singletonMap("Content-Security-Policy", CSP) : null,
                        getAssets().open(path.substring(1)));
            } catch (IOException unavailable) {
                return missing();
            }
        }

        private WebResourceResponse missing() {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    null, new ByteArrayInputStream(new byte[0]));
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // Android killed the renderer. Recreate the WebView only after memory pressure.
            if (view != game) return true;
            releaseGame();
            if (detail.didCrash()) finish();
            else if (!isFinishing() && !isDestroyed()) recreate();
            return true;
        }
    }
}
