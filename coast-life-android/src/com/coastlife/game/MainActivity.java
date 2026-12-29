package com.coastlife.game;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Shows the game that is packed inside the app. Nothing is loaded from the network. */
public class MainActivity extends Activity {
  static final String HOST = "coastlife.localhost", HOME = "https://" + HOST + "/index.html";
  static final Map<String, String> TYPES = new HashMap<>();
  static { TYPES.put("html", "text/html"); TYPES.put("js", "text/javascript"); TYPES.put("css", "text/css"); TYPES.put("webp", "image/webp"); TYPES.put("woff2", "font/woff2"); TYPES.put("png", "image/png"); }
  WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams p = getWindow().getAttributes(); try { p.getClass().getField("layoutInDisplayCutoutMode").setInt(p, 1); getWindow().setAttributes(p); } catch (Exception e) { /* older phones have no cutout setting */ } }
    open();
  }

  void open() {
    web = new WebView(this); web.setBackgroundColor(0xff000000); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false);
    web.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { return true; } }); web.setHapticFeedbackEnabled(false);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false); s.setTextZoom(100);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return serve(r.getUrl().getHost(), r.getUrl().getPath()); }
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
      // if the phone runs out of graphics memory the page is started again instead of closing the app
      public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { ((ViewGroup) v.getParent()).removeView(v); v.destroy(); if (v == web) open(); return true; }
    });
    setContentView(web); full(); web.loadUrl(HOME);
  }

  WebResourceResponse serve(String host, String path) {
    if (HOST.equals(host) && path != null) try {
      String f = path.equals("/") ? "index.html" : path.substring(1), t = TYPES.get(f.substring(f.lastIndexOf('.') + 1));
      return new WebResourceResponse(t == null ? "application/octet-stream" : t, t != null && t.startsWith("text/") ? "utf-8" : null, getAssets().open("www/" + f));
    } catch (IOException e) { /* not in the package */ }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
  }

  void full() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE); }
  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) full(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); full(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  /** Back closes whatever is open in the game; at the title screen it leaves */
  @Override public void onBackPressed() { web.evaluateJavascript("window.onBack?window.onBack():false", new ValueCallback<String>() { @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } }); }
}
