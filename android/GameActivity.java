package io.github.huangweitao_beep.windwardletters;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;

public final class GameActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/index.html";
    private static final int SAVE = 1, LOAD = 2;
    private WebView game;
    private byte[] pending;
    private ValueCallback<Uri[]> picker;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setBackgroundColor(0xff105883);
        setContentView(game);
        immersive();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        }
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setSupportMultipleWindows(false);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                if (req.isForMainFrame() && HOME.equals(req.getUrl().toString())) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", getAssets().open("index.html"));
                    } catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                        null, new ByteArrayInputStream(new byte[0]));
            }
        });
        game.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                        .putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json","text/plain","application/octet-stream"}), LOAD);
                } catch (RuntimeException e) {
                    picker = null;
                    cb.onReceiveValue(null);
                    notice("无法打开文件选择器");
                }
                return true;
            }
        });
        game.addJavascriptInterface(new Exporter(), "WindwardApp");
        game.loadUrl(HOME);
    }

    // Only the bundled page runs here. Android chooses the destination, never JavaScript.
    public final class Exporter {
        @JavascriptInterface public void pulse(String action) {
            int type = "beacon".equals(action) ? android.view.HapticFeedbackConstants.LONG_PRESS
                : "harvest".equals(action) ? android.view.HapticFeedbackConstants.VIRTUAL_KEY
                : android.view.HapticFeedbackConstants.KEYBOARD_TAP;
            runOnUiThread(() -> game.performHapticFeedback(type));
        }
        @JavascriptInterface public void save(String type, String data) {
            if (data == null || data.length() > 24 * 1024 * 1024) {
                notice("文件过大，请降低画质后重试");
                return;
            }
            boolean photo = "png".equals(type);
            if (!photo && !"json".equals(type)) return;
            final byte[] bytes;
            try { bytes = Base64.decode(data, Base64.DEFAULT); }
            catch (IllegalArgumentException e) { notice("导出失败"); return; }
            runOnUiThread(() -> {
                if (pending != null || isFinishing() || isDestroyed()) return;
                pending = bytes;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType(photo ? "image/png" : "application/json")
                        .putExtra(Intent.EXTRA_TITLE, "风屿来信-" + (photo ? "照片-" : "存档-")
                            + System.currentTimeMillis() + "." + type), SAVE);
                } catch (RuntimeException e) {
                    pending = null;
                    notice("无法打开保存窗口");
                }
            });
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (request == LOAD && picker != null) {
            picker.onReceiveValue(uri == null ? null : new Uri[]{uri});
            picker = null;
        } else if (request == SAVE) {
            byte[] bytes = pending;
            pending = null;
            if (uri == null || bytes == null) return;
            final Uri target = uri;
            new Thread(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(target, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(bytes);
                } catch (IOException | RuntimeException e) { notice("保存失败，请重试"); return; }
                notice("已保存");
            }).start();
        }
    }

    private void notice(String text) {
        runOnUiThread(() -> Toast.makeText(this, text, Toast.LENGTH_SHORT).show());
    }
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }
    private void back() {
        game.evaluateJavascript("document.getElementById('title')?.hidden || !document.getElementById('introPanel')?.hidden || !document.getElementById('overlay')?.hidden", active -> {
            if ("true".equals(active)) {
                game.evaluateJavascript("for(const t of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(t,{key:'Escape',code:'Escape'}))", null);
            } else moveTaskToBack(true);
        });
    }
    @Override public void onBackPressed() { back(); }
    @Override protected void onPause() { game.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); game.onResume(); }
    @Override protected void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        game.removeJavascriptInterface("WindwardApp");
        game.destroy();
        super.onDestroy();
    }
}
