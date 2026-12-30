package ash.sky;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;

/** خادم WebSocket صغير بنفس بروتوكول server.js: يمرر حالة كل لاعب لبقية من في الغرفة */
public class Relay extends Thread {
  static final int MAX = 8192, SEATS = 12;
  final ServerSocket srv; final Map<String, Map<String, Peer>> rooms = new HashMap<String, Map<String, Peer>>(); int n = 0;

  public Relay(int port) throws IOException {
    srv = new ServerSocket(); srv.setReuseAddress(true); srv.bind(new InetSocketAddress(port)); setDaemon(true);
    rooms.put("coop", new ConcurrentHashMap<String, Peer>()); rooms.put("pvp", new ConcurrentHashMap<String, Peer>());
  }
  @Override public void run() { while (!srv.isClosed()) try { Peer p = new Peer(srv.accept()); p.setDaemon(true); p.start(); } catch (IOException e) { } }
  public void close() { try { srv.close(); } catch (IOException e) { } for (Map<String, Peer> r : rooms.values()) for (Peer p : r.values()) p.shut(); }

  static String b64(byte[] d) {
    String A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; StringBuilder o = new StringBuilder();
    for (int i = 0; i < d.length; i += 3) { int v = (d[i] & 255) << 16 | (i + 1 < d.length ? (d[i + 1] & 255) << 8 : 0) | (i + 2 < d.length ? d[i + 2] & 255 : 0); o.append(A.charAt(v >> 18)).append(A.charAt(v >> 12 & 63)).append(i + 1 < d.length ? A.charAt(v >> 6 & 63) : '=').append(i + 2 < d.length ? A.charAt(v & 63) : '='); }
    return o.toString();
  }

  class Peer extends Thread {
    final Socket s; final BlockingQueue<byte[]> q = new ArrayBlockingQueue<byte[]>(64); String id; Map<String, Peer> room; OutputStream out;
    Peer(Socket s) { this.s = s; }
    void shut() { try { s.close(); } catch (IOException e) { } }
    void send(int op, byte[] d) { // الرسائل الزائدة عن طاقة لاعب بطيء تسقط، فكل حالة كاملة بذاتها
      ByteArrayOutputStream b = new ByteArrayOutputStream(d.length + 4); b.write(128 | op); if (d.length < 126) b.write(d.length); else { b.write(126); b.write(d.length >> 8); b.write(d.length & 255); } b.write(d, 0, d.length); q.offer(b.toByteArray());
    }
    void text(String t) { try { send(1, t.getBytes("UTF-8")); } catch (UnsupportedEncodingException e) { } }
    void cast(String t) { for (Peer p : room.values()) if (p != this) p.text(t); }

    @Override public void run() {
      try {
        s.setTcpNoDelay(true); s.setSoTimeout(20000); final DataInputStream in = new DataInputStream(new BufferedInputStream(s.getInputStream())); out = s.getOutputStream();
        String key = null, line, path = ""; int c, total = 0; StringBuilder b = new StringBuilder();
        while (true) { // ترويسة HTTP
          c = in.read(); if (c < 0 || ++total > 8192) return; if (c == '\r') continue; if (c != '\n') { b.append((char) c); continue; }
          line = b.toString(); b.setLength(0); if (line.length() == 0) break; if (path.length() == 0) path = line; if (line.toLowerCase(Locale.ROOT).startsWith("sec-websocket-key:")) key = line.substring(18).trim();
        }
        Map<String, Peer> r = path.contains("room=coop") ? rooms.get("coop") : path.contains("room=pvp") ? rooms.get("pvp") : null;
        if (key == null || r == null || r.size() >= SEATS) { out.write("HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes("UTF-8")); return; }
        out.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + b64(MessageDigest.getInstance("SHA-1").digest((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes("UTF-8"))) + "\r\n\r\n").getBytes("UTF-8"));
        synchronized (Relay.this) { id = "p" + String.format(Locale.ROOT, "%09d", ++n); }
        Thread w = new Thread() { @Override public void run() { try { while (true) out.write(q.take()); } catch (Exception e) { shut(); } } }; w.setDaemon(true); w.start();
        room = r; text("{\"id\":\"" + id + "\"}"); r.put(id, this);
        try {
          ByteArrayOutputStream msg = new ByteArrayOutputStream();
          while (true) {
            int h = in.readUnsignedByte(), l = in.readUnsignedByte(), op = h & 15; boolean mask = (l & 128) != 0; long len = l & 127; if (len == 126) len = in.readUnsignedShort(); else if (len == 127) len = in.readLong();
            if (!mask || len < 0 || len + msg.size() > MAX) return; byte[] k = new byte[4], d = new byte[(int) len]; in.readFully(k); in.readFully(d); for (int i = 0; i < d.length; i++) d[i] ^= k[i & 3];
            if (op == 8) return; if (op == 9) { send(10, d); continue; } if (op == 10) continue;
            msg.write(d); if ((h & 128) == 0) continue; String t = msg.toString("UTF-8"); msg.reset(); if (t.startsWith("{") && t.endsWith("}")) cast("{\"p\":\"" + id + "\",\"s\":" + t + "}");
          }
        } finally { r.remove(id); cast("{\"left\":\"" + id + "\"}"); w.interrupt(); }
      } catch (Exception e) { } finally { shut(); }
    }
  }
}
