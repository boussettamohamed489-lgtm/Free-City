package ash.sky;
import android.app.Activity;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.net.*;
import java.util.*;

/** غلاف اللعبة: يقدم ملفاتها من داخل التطبيق ولا يحتاج إنترنت */
public class Main extends Activity {
  static final String HOST = "ash.localhost";
  WebView web; Relay relay; Discord disc; Live live;

  public class Bridge {
    /** تشغيل غرفة على الشبكة المحلية، والنتيجة عنوانها أو نص فارغ */
    @JavascriptInterface public synchronized String host() {
      try { if (relay == null) { Relay r = new Relay(8080); r.start(); relay = r; } String ip = ip(); return ip.length() == 0 ? "" : ip + ":8080"; } catch (IOException e) { return ""; }
    }
    @JavascriptInterface public void discord() { runOnUiThread(new Runnable() { public void run() { disc.open(); } }); }
    @JavascriptInterface public String takeAuth() { return disc.take(); }
    @JavascriptInterface public void live() { new Thread(new Runnable() { public void run() { live.check(new Live.Say() { public void live(String s, String t) { js("window.ashLive&&ashLive(" + org.json.JSONObject.quote(s) + "," + org.json.JSONObject.quote(t) + ")"); } }); } }).start(); }
    @JavascriptInterface public String liveInfo() { return live.info(); }
    @JavascriptInterface public void liveOk() { live.ok(); }
    @JavascriptInterface public void liveApply() { runOnUiThread(new Runnable() { public void run() { live.apply(); web.clearCache(true); web.loadUrl("http://" + HOST + "/"); } }); }
    @JavascriptInterface public void openUrl(final String u) { if (u.startsWith("https://github.com/")) runOnUiThread(new Runnable() { public void run() { try { startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(u))); } catch (Exception e) { } } }); }
    @JavascriptInterface public boolean admin() { return getPackageName().endsWith(".admin"); }
    /** توقيع هدية الذهب. المفتاح موجود في تطبيق الآدمن فقط، ويُنسخ وقت البناء من خارج المستودع */
    @JavascriptInterface public String sign(String t) {
      if (!admin() || !t.startsWith("gold|")) return "";
      try {
        InputStream in = getAssets().open("own.p8"); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[512]; for (int n; (n = in.read(b)) > 0;) o.write(b, 0, n); in.close();
        java.security.Signature g = java.security.Signature.getInstance("SHA256withECDSA"); g.initSign(java.security.KeyFactory.getInstance("EC").generatePrivate(new java.security.spec.PKCS8EncodedKeySpec(o.toByteArray()))); g.update(t.getBytes("UTF-8"));
        return android.util.Base64.encodeToString(raw(g.sign()), android.util.Base64.URL_SAFE | android.util.Base64.NO_WRAP | android.util.Base64.NO_PADDING);
      } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public void exit() { runOnUiThread(new Runnable() { public void run() { finish(); } }); }
  }

  /** من صيغة DER إلى 64 بايت (r ثم s) اللي يفهمها المتصفح */
  static byte[] raw(byte[] d) {
    byte[] r = new byte[64]; int p = 2; for (int k = 0; k < 2; k++) { int n = d[p + 1], q = p + 2, z = Math.max(0, n - 32); System.arraycopy(d, q + z, r, k * 32 + 32 - (n - z), n - z); p = q + n; } return r;
  }
  void js(final String s) { runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript(s, null); } }); }
  static String ip() {
    String best = "";
    try {
      for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
        if (!n.isUp() || n.isLoopback()) continue; String name = n.getName();
        for (InetAddress a : Collections.list(n.getInetAddresses())) if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
          boolean wifi = name.startsWith("wlan") || name.startsWith("ap") || name.startsWith("swlan") || name.startsWith("eth");
          if (best.length() == 0 || wifi) best = a.getHostAddress();
        }
      }
    } catch (SocketException e) { }
    return best;
  }

  static String type(String p) {
    if (p.endsWith(".html")) return "text/html"; if (p.endsWith(".js")) return "text/javascript"; if (p.endsWith(".json")) return "application/json";
    if (p.endsWith(".wav")) return "audio/wav"; if (p.endsWith(".png")) return "image/png"; if (p.endsWith(".jpg")) return "image/jpeg"; if (p.endsWith(".woff2")) return "font/woff2"; return "text/plain";
  }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); disc = new Discord(this); int code = 0; try { code = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { }
    live = new Live(new File(getFilesDir(), "live"), new Live.Pack() { public InputStream open(String p) throws IOException { return getAssets().open("www/" + p); } }, code, Live.BASES);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this); web.setBackgroundColor(0xff17120e); setContentView(web);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setHapticFeedbackEnabled(false);
    web.setWebChromeClient(new WebChromeClient());
    web.addJavascriptInterface(new Bridge(), "AshApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
        if (!HOST.equals(q.getUrl().getHost())) return null;
        String p = q.getUrl().getPath(); if (p == null || p.equals("/")) p = "/index.html"; p = p.substring(1);
        String t = type(p); boolean text = t.startsWith("text/") || t.endsWith("json");
        try { InputStream in = live.open(p); if (in == null) in = getAssets().open("www/" + p); Map<String, String> h = new HashMap<String, String>(); h.put("Cache-Control", "no-store"); return new WebResourceResponse(t, text ? "utf-8" : null, 200, "OK", h, in); }
        catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])); }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !HOST.equals(android.net.Uri.parse(url).getHost()); }
    });
    web.loadUrl("http://" + HOST + "/"); disc.back(getIntent());
  }

  @Override protected void onNewIntent(android.content.Intent i) { super.onNewIntent(i); setIntent(i); disc.back(i); }
  void full() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) full(); }
  @Override public void onBackPressed() { web.evaluateJavascript("window.ashBack?ashBack():false", new ValueCallback<String>() { public void onReceiveValue(String v) { if (!"true".equals(v)) finish(); } }); }
  @Override protected void onPause() { web.evaluateJavascript("window.ashHide&&ashHide()", null); web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); full(); }
  @Override protected void onDestroy() { if (relay != null) relay.close(); web.destroy(); super.onDestroy(); }
}
