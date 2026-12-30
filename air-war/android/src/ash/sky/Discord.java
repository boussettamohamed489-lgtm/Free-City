package ash.sky;
import android.content.*;
import android.net.Uri;
import android.util.Base64;
import java.io.*;
import java.net.*;
import java.security.*;

/** الدخول بديسكورد عن طريق المتصفح (PKCE)، بنفس تطبيق Fire City في ديسكورد. يرجع الرمز للعبة ولا يُحفظ على الجهاز */
class Discord {
  static final String ID = "1587156700429951016", BACK = "discord-" + ID + ":/authorize/callback";
  final Main a; private String result;
  Discord(Main a) { this.a = a; }
  SharedPreferences box() { return a.getSharedPreferences("discord", Context.MODE_PRIVATE); }
  static String rnd() { byte[] b = new byte[32]; new SecureRandom().nextBytes(b); return b64(b); }
  static String b64(byte[] b) { return Base64.encodeToString(b, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP); }

  void open() {
    try {
      String v = rnd(), s = rnd(); box().edit().putString("v", v).putString("s", s).apply();
      String h = b64(MessageDigest.getInstance("SHA-256").digest(v.getBytes("US-ASCII")));
      a.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://discord.com/oauth2/authorize").buildUpon().appendQueryParameter("client_id", ID).appendQueryParameter("response_type", "code").appendQueryParameter("redirect_uri", BACK).appendQueryParameter("scope", "identify").appendQueryParameter("state", s).appendQueryParameter("code_challenge", h).appendQueryParameter("code_challenge_method", "S256").build()));
    } catch (Exception e) { done("{\"e\":\"net\"}"); }
  }

  void back(Intent i) {
    final Uri u = i == null ? null : i.getData(); if (u == null || !("discord-" + ID).equals(u.getScheme())) return; i.setData(null);
    final String v = box().getString("v", null), s = box().getString("s", null); box().edit().clear().apply();
    if (v == null || s == null || !s.equals(u.getQueryParameter("state"))) { done("{\"e\":\"state\"}"); return; }
    final String code = u.getQueryParameter("code"); if (code == null) { done("{\"e\":\"cancel\"}"); return; }
    new Thread(new Runnable() { public void run() { done(trade(code, v)); } }).start();
  }

  static String trade(String code, String v) {
    HttpURLConnection c = null;
    try {
      c = (HttpURLConnection) new URL("https://discord.com/api/oauth2/token").openConnection(); c.setConnectTimeout(15000); c.setReadTimeout(15000); c.setRequestMethod("POST"); c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
      OutputStream o = c.getOutputStream(); o.write(("client_id=" + ID + "&grant_type=authorization_code&code=" + URLEncoder.encode(code, "UTF-8") + "&redirect_uri=" + URLEncoder.encode(BACK, "UTF-8") + "&code_verifier=" + v).getBytes("UTF-8")); o.close();
      if (c.getResponseCode() != 200) return "{\"e\":\"setup\"}";
      ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] q = new byte[4096]; InputStream in = c.getInputStream(); for (int n; (n = in.read(q)) > 0; ) b.write(q, 0, n);
      return new org.json.JSONObject().put("tk", new org.json.JSONObject(b.toString("UTF-8")).getString("access_token")).toString();
    } catch (Exception e) { return "{\"e\":\"net\"}"; } finally { if (c != null) c.disconnect(); }
  }

  synchronized String take() { String r = result; result = null; return r == null ? "" : r; }
  void done(String r) { synchronized (this) { result = r; } a.runOnUiThread(new Runnable() { public void run() { if (a.web != null) a.web.evaluateJavascript("dispatchEvent(new Event('ash-auth'))", null); } }); }
}
