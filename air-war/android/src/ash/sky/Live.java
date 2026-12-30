package ash.sky;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import org.json.*;

/** التحديث المباشر: ينزل فقط الملفات اللي تغيرت، يتأكد من بصمتها، ويركبها فوق ملفات التطبيق بدون APK جديد */
class Live {
  interface Say { void live(String state, String text); }
  interface Pack { InputStream open(String path) throws IOException; }
  static final String[] BASES = { "https://raw.githubusercontent.com/boussettamohamed489-lgtm/Free-City/main/air-war/public/", "https://raw.githubusercontent.com/boussettamohamed489-lgtm/Free-City/claude/friendly-babbage-h4j7qv/air-war/public/" };
  static final long MAX = 80L << 20;
  final File dir, cur, next; final Pack pack; final int app; final String[] bases; private JSONObject base, now; private boolean busy;

  Live(File root, Pack pack, int app, String[] bases) {
    this.dir = root; this.pack = pack; this.app = app; this.bases = bases; cur = new File(root, "cur"); next = new File(root, "next"); root.mkdirs();
    try { base = new JSONObject(new String(all(pack.open("live.json"), MAX), "UTF-8")); } catch (Exception e) { base = blank(); }
    now = read(cur);
    if (now != null) { // نسخة التطبيق أحدث، أو التحديث ما قدر يوصل للقائمة مرتين: نرجع لملفات التطبيق
      int n = num("tries"); boolean ok = new File(cur, ".ok").exists();
      if (now.optInt("v") <= base.optInt("v")) drop(); else if (!ok && n >= 2) { put("bad", now.optInt("v")); drop(); } else if (!ok) put("tries", n + 1);
    } else wipe(cur);
  }
  static JSONObject blank() { try { return new JSONObject().put("v", 0).put("files", new JSONObject()); } catch (JSONException e) { return new JSONObject(); } }
  static JSONObject read(File d) { try { return new JSONObject(new String(all(new FileInputStream(new File(d, "live.json")), MAX), "UTF-8")); } catch (Exception e) { return null; } }
  private void drop() { wipe(cur); now = null; put("tries", 0); }
  private int num(String k) { try { return Integer.parseInt(new String(all(new FileInputStream(new File(dir, k)), 64), "UTF-8").trim()); } catch (Exception e) { return 0; } }
  private void put(String k, int v) { try { write(new File(dir, k), ("" + v).getBytes("UTF-8")); } catch (IOException e) { } }
  static void wipe(File f) { File[] l = f.listFiles(); if (l != null) for (File x : l) wipe(x); f.delete(); }
  static void write(File f, byte[] b) throws IOException { f.getParentFile().mkdirs(); FileOutputStream o = new FileOutputStream(f); try { o.write(b); } finally { o.close(); } }
  static byte[] all(InputStream in, long max) throws IOException { try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; for (int n; (n = in.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > max) throw new IOException("big"); } return o.toByteArray(); } finally { in.close(); } }
  static boolean safe(String p) { return p.matches("[A-Za-z0-9_-][A-Za-z0-9_.-]*(/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*"); }
  static String sha(byte[] b) throws Exception { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); }
  static byte[] get(String u, long max) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); try { c.setConnectTimeout(8000); c.setReadTimeout(15000); c.setUseCaches(false); if (c.getResponseCode() != 200) throw new IOException("" + c.getResponseCode()); return all(c.getInputStream(), max); } finally { c.disconnect(); } }

  synchronized int version() { return (now != null ? now : base).optInt("v"); }
  synchronized String info() { JSONObject m = now != null ? now : base; try { return new JSONObject().put("v", m.optInt("v")).put("note", m.optString("note")).put("ready", ready()).toString(); } catch (JSONException e) { return "{}"; } }
  private int ready() { JSONObject n = read(next); return n != null && new File(next, ".full").exists() && n.optInt("v") > version() ? n.optInt("v") : 0; }

  /** ملف من التحديث، أو null فيؤخذ من التطبيق */
  InputStream open(String p) { if (now == null || !safe(p)) return null; try { return new FileInputStream(new File(cur, p)); } catch (IOException e) { return null; } }
  synchronized void ok() { if (now != null) try { write(new File(cur, ".ok"), new byte[0]); } catch (IOException e) { } put("tries", 0); }
  synchronized boolean apply() { if (busy || ready() == 0) return false; wipe(cur); if (!next.renameTo(cur)) return false; now = read(cur); put("tries", 1); return now != null; }

  void check(Say s) {
    synchronized (this) { if (busy) return; busy = true; }
    String st = "none", tx = "";
    try {
      JSONObject best = null; String from = null; IOException bad = null; int seen = 0;
      for (String b : bases) try { JSONObject m = new JSONObject(new String(get(b + "live.json", 1 << 20), "UTF-8")); seen++; if (best == null || m.optInt("v") > best.optInt("v")) { best = m; from = b; } } catch (IOException e) { bad = e; } catch (JSONException e) { }
      if (seen == 0) throw bad != null ? bad : new IOException("json");
      int v = best.optInt("v");
      if (v > version() && v != num("bad")) {
        if (best.optInt("app") > app) { st = "app"; tx = best.optString("url"); }
        else if (ready() == v) { st = "ready"; tx = best.optString("note"); }
        else { fetch(best, from, s); st = "ready"; tx = best.optString("note"); }
      }
    } catch (Exception e) { st = "err"; tx = "" + e.getMessage(); wipe(next); }
    synchronized (this) { busy = false; } s.live(st, tx);
  }
  private void fetch(JSONObject m, String from, Say s) throws Exception {
    JSONObject f = m.getJSONObject("files"), b = base.getJSONObject("files"), c = now == null ? null : now.getJSONObject("files"); List<String> need = new ArrayList<String>(); long total = 0, done = 0; wipe(next); next.mkdirs();
    for (Iterator<String> i = f.keys(); i.hasNext(); ) {
      String p = i.next(), h = f.getJSONArray(p).getString(0); if (!safe(p)) throw new IOException("path"); if (b.has(p) && b.getJSONArray(p).getString(0).equals(h)) continue;
      File old = new File(cur, p); if (c != null && c.has(p) && c.getJSONArray(p).getString(0).equals(h) && old.isFile()) { byte[] d = all(new FileInputStream(old), MAX); if (sha(d).equals(h)) { write(new File(next, p), d); continue; } }
      need.add(p); total += f.getJSONArray(p).getLong(1);
    }
    if (total > MAX) throw new IOException("big"); s.live("get", "0/" + total);
    for (String p : need) { JSONArray a = f.getJSONArray(p); byte[] d = get(from + p, a.getLong(1)); if (!sha(d).equals(a.getString(0))) throw new IOException("hash " + p); write(new File(next, p), d); done += d.length; s.live("get", done + "/" + total); }
    write(new File(next, "live.json"), m.toString().getBytes("UTF-8")); write(new File(next, ".full"), new byte[0]);
  }
}
