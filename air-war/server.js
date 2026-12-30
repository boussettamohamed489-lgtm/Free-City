// خادم اللعبة: يقدم الملفات ويمرر حالة اللاعبين داخل كل غرفة
const http = require('http'), fs = require('fs'), path = require('path'), { WebSocketServer } = require('ws');
const root = path.join(__dirname, 'public'), types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.wav': 'audio/wav', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p; try { p = decodeURIComponent(q.url.split('?')[0]); } catch { r.writeHead(400).end(); return; }
  const f = path.join(root, p == '/' ? 'index.html' : p); if (!f.startsWith(root + path.sep)) { r.writeHead(403).end(); return; }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404).end(); return; } if (f.endsWith('index.html')) d = d.toString().replace('<script src="three', '<script>window.AIRWAR_WS=1</script><script src="three'); r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }).end(d); });
});
const rooms = { coop: new Map(), pvp: new Map() }, wss = new WebSocketServer({ server: srv, path: '/ws', maxPayload: 8192 }); let n = 0;
wss.on('connection', (w, q) => {
  const room = rooms[new URL(q.url, 'http://x').searchParams.get('room')]; if (!room || room.size >= 24) return w.close();
  const id = 'p' + String(++n).padStart(9, '0'); let budget = 60; const t = setInterval(() => budget = 60, 1000);
  w.send(JSON.stringify({ id })); room.set(id, w); const cast = m => { for (const [k, o] of room) if (k != id && o.readyState == 1 && o.bufferedAmount < 1e5) o.send(m); };
  w.on('message', d => { if (budget-- <= 0) return; let s; try { s = JSON.parse(d); } catch { return; } if (s && typeof s == 'object') cast(JSON.stringify({ p: id, s })); });
  w.on('close', () => { clearInterval(t); room.delete(id); cast(JSON.stringify({ left: id })); }); w.on('error', () => { });
});
srv.listen(process.env.PORT || 8080, () => console.log('http://localhost:' + (process.env.PORT || 8080)));
