// طبقة الأونلاين: غرفة claude.ai عند فتح اللعبة كصفحة منشورة، أو WebSocket عند تشغيل server.js
// كل لاعب ينشر حالته كاملة، ولا يعتمد شيء على وصول رسالة واحدة
'use strict';
const NET = {
  kind: null, id: null, room: null, lobby: null, ws: null, P: new Map(), ready: null,
  init() {
    this.ready = (async () => {
      if (window.claude?.use) { try { this.lobby = await window.claude.use('room'); } catch { } if (this.lobby) { this.kind = 'room'; return true; } }
      if (window.AshApp) { this.kind = 'ws'; return this.app = true; }
      if (window.AIRWAR_WS) { this.kind = 'ws'; return true; }
      return false;
    })(); return this.ready;
  },
  async join(name) {
    if (!await this.ready) throw 0;
    this.P.clear(); this.id = null;
    if (this.kind == 'room') {
      this.room = await this.lobby.join(name); const r = this.room;
      r.onPeers(c => { if (this.room !== r) return; this.P.clear(); for (const p of c.peers) if (p.kind == 'viewer') { if (p.isMe && p.sameTab) this.id = p.peer; else this.P.set(p.peer, { s: p.presence, at: p.updatedAt }); } }, () => { this.lost = true; });
    } else await new Promise((ok, no) => {
      const w = this.ws = new WebSocket((this.app ? /^wss?:/.test(this.addr) ? this.addr.replace(/\/$/, '') : 'ws://' + this.addr : (location.protocol == 'https:' ? 'wss://' : 'ws://') + location.host) + '/ws?room=' + name); setTimeout(() => { if (w.readyState == 0) { no(); w.close(); } }, 6000);
      w.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { this.id = m.id; ok(); } else if (m.left) this.P.delete(m.left); else if (m.p) this.P.set(m.p, { s: m.s, at: Date.now() }); };
      w.onerror = no; w.onclose = () => { if (this.ws === w) this.lost = true; };
    });
    this.lost = false;
  },
  send(s) { if (this.room) this.room.presence(s).catch(() => { }); else if (this.ws?.readyState == 1) this.ws.send(JSON.stringify(s)); },
  leave() { if (this.room) { const r = this.room; this.room = null; r.leave().catch(() => { }); } if (this.ws) { const w = this.ws; this.ws = null; w.close(); } this.P.clear(); this.id = null; }
};
