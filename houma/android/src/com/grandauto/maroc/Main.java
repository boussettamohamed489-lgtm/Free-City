package com.grandauto.maroc;
import android.app.Activity; import android.content.Intent; import android.net.Uri; import android.os.Build; import android.os.Bundle; import android.view.View; import android.speech.tts.TextToSpeech; import android.view.WindowManager; import android.webkit.*; import java.io.*; import java.util.*;
/** The game's page, kept inside the app and shown over the whole screen. */
public class Main extends Activity {
  static final String LOC = "android.permission.ACCESS_FINE_LOCATION", MIC = "android.permission.RECORD_AUDIO", STO = "android.permission.WRITE_EXTERNAL_STORAGE", HOST = "appassets.androidplatform.net"; WebView w; String geoO; GeolocationPermissions.Callback geo; PermissionRequest mic; TextToSpeech tts; volatile boolean ready;
  /** The phone's own Arabic voice reads what people say; Moroccan when the phone has it. Silent when there is none. */
  class Voice { @JavascriptInterface public void say(String t, float pitch, float rate) { try { if (!ready) return; tts.setPitch(pitch); tts.setSpeechRate(rate); tts.speak(t, TextToSpeech.QUEUE_FLUSH, null, "h"); } catch (Exception e) { } } }
  // Where new versions are laid down. The signature decides, not the place.
  static final String[] LIVE = { "https://raw.githubusercontent.com/boussettamohamed489-lgtm/Free-City/claude/eloquent-hopper-zx0yni/houma/live/", "https://raw.githubusercontent.com/boussettamohamed489-lgtm/Free-City/main/houma/live/" };
  Live live; long asked;
  class App { /** The small app for weak phones. */ @JavascriptInterface public boolean lite() { return getPackageName().endsWith(".lite"); } @JavascriptInterface public void ok() { if (live != null) live.ok(); } @JavascriptInterface public void look() { Main.this.look(true); }
    @JavascriptInterface public void apply() { runOnUiThread(new Runnable() { @Override public void run() { if (live != null && live.apply()) { w.clearCache(true); w.loadUrl("https://" + HOST + "/index.html"); } } }); }
    /** Puts a picture taken in the game among the phone's own. */
    @JavascriptInterface public boolean photo(String b64, String name) { try { byte[] d = android.util.Base64.decode(b64, 0); if (d.length < 100 || d.length > 30000000) return false; name = name.replaceAll("[^0-9A-Za-z._-]", ""); android.content.ContentValues v = new android.content.ContentValues(); v.put("_display_name", name); v.put("mime_type", "image/jpeg"); if (Build.VERSION.SDK_INT >= 29) v.put("relative_path", "Pictures/Grand Auto Maroc"); else { if (checkSelfPermission(STO) != 0) { runOnUiThread(new Runnable() { @Override public void run() { requestPermissions(new String[] { STO }, 9); } }); return false; } File f = new File(android.os.Environment.getExternalStoragePublicDirectory("Pictures"), "Grand Auto Maroc"); f.mkdirs(); v.put("_data", new File(f, name).getPath()); }
        Uri u = getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v); if (u == null) return false; OutputStream o = getContentResolver().openOutputStream(u); o.write(d); o.close(); return true; } catch (Exception e) { return false; } }
    @JavascriptInterface public void share(final String t) { runOnUiThread(new Runnable() { @Override public void run() { try { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), null)); } catch (Exception e) { } } }); } }
  void look(boolean now) { if (live == null || !now && System.currentTimeMillis() - asked < 1200000) return; asked = System.currentTimeMillis(); new Thread() { @Override public void run() { live.check(new Live.Tell() { @Override public void at(final String st, final int v, final String n, final long d, final long a) { runOnUiThread(new Runnable() { @Override public void run() { w.evaluateJavascript("window.houma&&houma.live&&houma.live('" + st + "'," + v + ",'" + n.replaceAll("[^0-9A-Za-z. ]", "") + "'," + d + "," + a + ")", null); } }); } }); } }.start(); }
  @SuppressWarnings("deprecation") void live() { try { java.security.PublicKey k = java.security.cert.CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(getPackageManager().getPackageInfo(getPackageName(), 64).signatures[0].toByteArray())).getPublicKey(); int v = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
    live = new Live(new File(getFilesDir(), "live"), new Live.Pack() { @Override public InputStream open(String p) throws IOException { return getAssets().open("www" + p); } }, k, v, LIVE); } catch (Throwable e) { live = null; } }
  static String type(String p) { String e = p.substring(p.lastIndexOf('.') + 1); switch (e) { case "html": return "text/html"; case "js": return "text/javascript"; case "css": return "text/css"; case "json": return "application/json"; case "webp": return "image/webp"; case "png": return "image/png"; case "jpg": return "image/jpeg"; case "mp3": return "audio/mpeg"; case "ogg": return "audio/ogg"; case "wav": return "audio/wav"; case "woff2": return "font/woff2"; case "glb": return "model/gltf-binary"; default: return "application/octet-stream"; } }
  @Override public void onCreate(Bundle b) {
    super.onCreate(b); live(); getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) try { WindowManager.LayoutParams a = getWindow().getAttributes(); a.getClass().getField("layoutInDisplayCutoutMode").setInt(a, 1); getWindow().setAttributes(a); } catch (Exception e) { }
    w = new WebView(this); w.setBackgroundColor(0xff0d1a1f); w.setOverScrollMode(View.OVER_SCROLL_NEVER); setContentView(w);
    WebSettings s = w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setGeolocationEnabled(true);
    w.setWebChromeClient(new WebChromeClient() { @Override public void onGeolocationPermissionsShowPrompt(String o, GeolocationPermissions.Callback c) { // asked only when the player presses "my real place"
      if (checkSelfPermission(LOC) == 0) { c.invoke(o, true, false); return; } geoO = o; geo = c; requestPermissions(new String[] { LOC, "android.permission.ACCESS_COARSE_LOCATION" }, 7); }
      @Override public void onPermissionRequest(final PermissionRequest q) { // only the microphone, only for a call between friends
        if (!HOST.equals(q.getOrigin().getHost()) || q.getResources().length != 1 || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(q.getResources()[0])) { q.deny(); return; } if (checkSelfPermission(MIC) == 0) { q.grant(q.getResources()); return; } if (mic != null) mic.deny(); mic = q; requestPermissions(new String[] { MIC }, 8); } });
    w.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); if (!HOST.equals(u.getHost())) return null; String p = u.getPath(); if (p == null || p.equals("/")) p = "/index.html"; Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
        try { InputStream in = live == null ? null : live.open(p); String t = type(p); return new WebResourceResponse(t, t.startsWith("text") || t.endsWith("json") ? "utf-8" : null, 200, "OK", h, in != null ? in : getAssets().open("www" + p)); } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0])); }
      }
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { Uri u = r.getUrl(); if (HOST.equals(u.getHost())) return false; if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { } return true; }
      
    });
    try { tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() { @Override public void onInit(int st) { try { if (st != TextToSpeech.SUCCESS) return; int r = tts.setLanguage(new Locale("ar", "MA")); if (r < 0) r = tts.setLanguage(new Locale("ar")); ready = r >= 0; } catch (Exception e) { } } }); } catch (Exception e) { }
    w.addJavascriptInterface(new Voice(), "HoumaVoice"); w.addJavascriptInterface(new App(), "HoumaApp");
    w.loadUrl("https://" + HOST + "/index.html");
  }
  @Override public void onRequestPermissionsResult(int q, String[] p, int[] g) { if (q == 8) { if (mic == null) return; if (g.length > 0 && g[0] == 0) mic.grant(mic.getResources()); else mic.deny(); mic = null; return; } if (q != 7 || geo == null) return; boolean ok = false; for (int x : g) ok |= x == 0; geo.invoke(geoO, ok, false); geo = null; }
  void wide() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) wide(); }
  @Override protected void onPause() { super.onPause(); if (ready) tts.stop(); w.onPause(); } @Override protected void onResume() { super.onResume(); w.onResume(); wide(); look(false); }
  @Override protected void onDestroy() { if (tts != null) tts.shutdown(); w.destroy(); super.onDestroy(); }
  @Override public void onBackPressed() { w.evaluateJavascript("!!(window.houma&&houma.back())", new ValueCallback<String>() { @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } }); }
}
