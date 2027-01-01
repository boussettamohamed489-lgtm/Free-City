package com.grandauto.maroc;
import java.io.*; import java.net.*; import java.security.*; import java.util.*;
/** Keeps the game up to date without a new app: a signed list says which files changed, only those are fetched, and the page gets them in place of the packed ones.
 *  A list counts only when it carries the signature of the key this app itself was signed with. A version that does not start twice is thrown away. */
public class Live {
  public interface Pack { InputStream open(String path) throws IOException; }
  public interface Tell { void at(String state, int v, String name, long done, long all); }
  static class List_ { int v; String name = ""; Map<String, String> hash = new HashMap<>(); Map<String, Long> size = new HashMap<>(); }
  final File dir; final Pack pack; final PublicKey key; final String[] hosts; final int base; volatile List_ cur, next; boolean busy; volatile boolean ready;
  public Live(File dir, Pack pack, PublicKey key, int base, String... hosts) { this.dir = dir; this.pack = pack; this.key = key; this.base = base; this.hosts = hosts; dir.mkdirs(); boot(); }
  static byte[] all(InputStream i, long max) throws IOException { try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n; while ((n = i.read(b)) > 0) { o.write(b, 0, n); if (o.size() > max) throw new IOException("big"); } return o.toByteArray(); } finally { i.close(); } }
  static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x & 255)); return s.toString(); }
  static String sha(InputStream i) throws Exception { try { MessageDigest d = MessageDigest.getInstance("SHA-256"); byte[] b = new byte[65536]; int n; while ((n = i.read(b)) > 0) d.update(b, 0, n); return hex(d.digest()); } finally { i.close(); } }
  static byte[] un64(String s) { // android.util.Base64 is not on a desktop, java.util.Base64 not on old phones
    String A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; ByteArrayOutputStream o = new ByteArrayOutputStream(); int v = 0, n = 0; for (char c : s.toCharArray()) { int k = A.indexOf(c); if (k < 0) continue; v = v << 6 | k; n += 6; if (n >= 8) { n -= 8; o.write(v >> n & 255); } } return o.toByteArray(); }
  /** First line: the signature. Then "v number name", then "hash size path" for every file. Null when anything is not right. */
  List_ read(byte[] b) { try {
    int i = 0; while (b[i] != '\n') i++; Signature s = Signature.getInstance("SHA256withRSA"); s.initVerify(key); s.update(b, i + 1, b.length - i - 1); if (!s.verify(un64(new String(b, 0, i, "US-ASCII")))) return null;
    List_ l = new List_(); String[] L = new String(b, i + 1, b.length - i - 1, "UTF-8").split("\n"), h = L[0].split(" ", 3); if (!h[0].equals("v")) return null; l.v = Integer.parseInt(h[1]); l.name = h[2].trim();
    for (int k = 1; k < L.length; k++) { if (L[k].isEmpty()) continue; String[] p = L[k].split(" ", 3); if (!p[0].matches("[0-9a-f]{64}")) return null; l.hash.put(p[2], p[0]); l.size.put(p[2], Long.parseLong(p[1])); } return l; } catch (Exception e) { return null; } }
  File f(String n) { return new File(dir, n); }
  byte[] get(String n) { try { return all(new FileInputStream(f(n)), 8 << 20); } catch (Exception e) { return null; } }
  void put(String n, byte[] b) throws IOException { File t = f(n + ".part"); FileOutputStream o = new FileOutputStream(t); try { o.write(b); o.getFD().sync(); } finally { o.close(); } if (!t.renameTo(f(n))) throw new IOException("rename"); }
  int num(String n) { try { return Integer.parseInt(new String(get(n), "US-ASCII").trim()); } catch (Exception e) { return -1; } }
  /** Files of the list that are the packed ones anyway are left out. */
  boolean whole(List_ l) { if (l == null) return false; for (Map.Entry<String, String> e : l.hash.entrySet()) { File x = f(e.getValue()); if (!(x.length() == l.size.get(e.getKey()) && x.exists()) && !packed(e.getKey(), e.getValue())) return false; } return true; }
  boolean packed(String p, String h) { try { return sha(pack.open("/" + p)).equals(h); } catch (Exception e) { return false; } }
  void boot() {
    byte[] n = get("next"); if (n != null) turn(n);
    byte[] c = get("cur"); List_ l = c == null ? null : read(c); int t = num("tries");
    if (l != null && t >= 3) { try { put("bad", String.valueOf(l.v).getBytes()); } catch (IOException e) { } c = get("prev"); l = c == null ? null : read(c); f("tries").delete(); f("cur").delete(); if (l != null) f("prev").renameTo(f("cur")); t = -1; }
    if (l != null && (l.v <= base || !whole(l))) l = null; if (l == null) { f("cur").delete(); f("tries").delete(); } else if (t >= 0) try { put("tries", String.valueOf(t + 1).getBytes()); } catch (IOException e) { }
    cur = l;
  }
  void turn(byte[] n) { List_ l = read(n); f("next").delete(); if (l == null || !whole(l)) return; try { f("prev").delete(); f("cur").renameTo(f("prev")); put("cur", n); put("tries", "0".getBytes()); } catch (IOException e) { } }
  public int version() { return cur == null ? base : cur.v; }
  /** The file the page asks for; null: take the packed one. */
  public InputStream open(String path) { List_ l = cur; if (l == null) return null; String h = l.hash.get(path.substring(1)); if (h == null) return null; try { return new FileInputStream(f(h)); } catch (IOException e) { return null; } }
  /** The page is up and well: this version stays, what nobody needs any more goes. */
  public synchronized void ok() { f("tries").delete(); if (busy || ready) return; f("prev").delete(); Set<String> keep = new HashSet<>(Arrays.asList("cur", "bad")); if (cur != null) keep.addAll(cur.hash.values()); File[] L = dir.listFiles(); if (L != null) for (File x : L) if (!keep.contains(x.getName())) x.delete(); }
  /** Puts the fetched version in place. The page has to be loaded again right after. */
  public synchronized boolean apply() { if (!ready) return false; ready = false; boot(); return true; }
  HttpURLConnection go(String u) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(12000); c.setReadTimeout(20000); c.setUseCaches(false); if (c.getResponseCode() != 200) { c.disconnect(); throw new IOException("http " + c.getResponseCode()); } return c; }
  /** Looks for a newer version and fetches it. Call it off the main thread. */
  public void check(Tell tell) {
    synchronized (this) { if (busy) return; if (ready) { List_ l = next; tell.at("ready", l.v, l.name, 0, 0); return; } busy = true; } try {
      List_ best = null; byte[] raw = null; String host = null; int bad = num("bad"); for (String h : hosts) try { byte[] b = all(go(h + "list.txt").getInputStream(), 8 << 20); List_ l = read(b); if (l != null && l.v > version() && l.v != bad && (best == null || l.v > best.v)) { best = l; raw = b; host = h; } } catch (Exception e) { }
      if (best == null) { tell.at("same", version(), "", 0, 0); return; }
      Map<String, Long> need = new LinkedHashMap<>(); long sum = 0, done = 0; for (Map.Entry<String, String> e : best.hash.entrySet()) { String h = e.getValue(); long s = best.size.get(e.getKey()); if (need.containsKey(h) || f(h).exists() && f(h).length() == s || packed(e.getKey(), h)) continue; need.put(h, s); sum += s; }
      tell.at("get", best.v, best.name, 0, sum); long last = 0;
      for (Map.Entry<String, Long> e : need.entrySet()) { boolean got = false; for (int k = 0; k < 3 && !got; k++) { File t = f(e.getKey() + ".part"); long here = 0; try { HttpURLConnection c = go(host + "f/" + e.getKey()); MessageDigest d = MessageDigest.getInstance("SHA-256"); InputStream i = c.getInputStream(); FileOutputStream o = new FileOutputStream(t); try { byte[] b = new byte[65536]; int n; while ((n = i.read(b)) > 0) { here += n; if (here > e.getValue()) throw new IOException("long"); d.update(b, 0, n); o.write(b, 0, n); if (done + here - last > 200000) { last = done + here; tell.at("get", best.v, best.name, last, sum); } } o.getFD().sync(); } finally { o.close(); i.close(); } got = hex(d.digest()).equals(e.getKey()) && t.renameTo(f(e.getKey())); } catch (Exception x) { } if (!got) { t.delete(); last = done; } } if (!got) { tell.at("fail", best.v, best.name, done, sum); return; } done += e.getValue(); }
      if (!whole(best)) { tell.at("fail", best.v, best.name, done, sum); return; } put("next", raw); next = best; ready = true; tell.at("ready", best.v, best.name, sum, sum);
    } catch (Exception e) { tell.at("fail", 0, "", 0, 0); } finally { synchronized (this) { busy = false; } }
  }
}
