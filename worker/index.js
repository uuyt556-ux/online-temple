/* ============================================================
   용궁사 — 실시간 참배객(유저) 마주침 · 채팅 서버
   Cloudflare Workers + Durable Object(SQLite storage) · 무료 플랜 0원
   - 방(room) 하나에 WebSocket 으로 붙은 참배객들의 위치·자세·채팅을 동기화
   - WebSocket 이 막힌 환경을 위한 /state 폴링 + /chat · /pos HTTP 폴백
   ============================================================ */

const MAX_TEXT = 80;          // 채팅 80자 제한
const MAX_NICK = 12;
const RATE_MS = 950;          // 도배 방지 1초 쿨다운
const HISTORY_MAX = 30;       // 최근 30개 히스토리
const ACTIVE_MS = 15000;      // 15초 안에 신호가 있는 참배객만 표시

/* ── 욕설 마스킹 ── */
const BAD_WORDS = [
  '씨발', '시발', '씨빨', '시팔', 'ㅅㅂ', 'ㅆㅂ', '좆', '병신', 'ㅂㅅ',
  '개새끼', '지랄', '닥쳐', '꺼져', '미친놈', '미친년',
  'fuck', 'shit', 'bitch', 'asshole', 'dick'
];

function cleanText(raw, max) {
  let t = String(raw == null ? '' : raw)
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028\u2029]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length > max) t = t.slice(0, max);
  const low = t.toLowerCase();
  for (const w of BAD_WORDS) {
    if (!low.includes(w)) continue;
    const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    t = t.replace(re, '＊'.repeat(Math.min(4, w.length)));
  }
  return t;
}

function cleanNick(raw) {
  const t = String(raw == null ? '' : raw)
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028\u2029]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const cut = t.length > MAX_NICK ? t.slice(0, MAX_NICK) : t;
  return cleanText(cut, MAX_NICK) || '익명의 참배객';
}

const num = (v, min, max) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
};

/* ── CORS ── */
function originAllowed(origin) {
  if (!origin) return true; // curl · 네이티브 앱 등 브라우저 밖 요청
  if (origin === 'https://woncheollab.com') return true;
  if (origin === 'https://www.woncheollab.com') return true;
  if (/^http:\/\/localhost(:\d+)?$/.test(origin)) return true;
  if (/^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) return true;
  return false;
}

function corsHeaders(origin) {
  const h = new Headers();
  if (!origin) {
    h.set('Access-Control-Allow-Origin', '*');
  } else if (originAllowed(origin)) {
    h.set('Access-Control-Allow-Origin', origin);
    h.set('Vary', 'Origin');
  }
  h.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  h.set('Access-Control-Allow-Headers', 'Content-Type');
  h.set('Access-Control-Max-Age', '86400');
  return h;
}

function json(body, status, origin) {
  const h = corsHeaders(origin);
  h.set('Content-Type', 'application/json; charset=utf-8');
  h.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(body), { status: status || 200, headers: h });
}

/* ============================================================
   Durable Object — 방(room)
   ============================================================ */
export class Room {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.history = [];
    this.ready = this.state.blockConcurrencyWhile(async () => {
      try {
        const saved = await this.state.storage.get('chat');
        if (Array.isArray(saved)) this.history = saved.slice(-HISTORY_MAX);
      } catch (e) {
        this.history = [];
      }
    });
  }

  /* 소켓에 붙어 있는 참배객 정보 */
  static blank(info) {
    return {
      id: info.id,
      nick: info.nick,
      gender: info.gender === 'female' ? 'female' : 'male',
      x: 0, z: 5.4, rot: Math.PI, action: null,
      joined: Date.now(),
      last: Date.now(),
      lastBcast: 0,
      lastChat: 0
    };
  }

  sockets() {
    try { return this.state.getWebSockets(); } catch (e) { return []; }
  }

  infoOf(ws) {
    try { return ws.deserializeAttachment(); } catch (e) { return null; }
  }

  save(ws, info) {
    try { ws.serializeAttachment(info); } catch (e) { /* 무시 */ }
  }

  peerList(now) {
    const out = [];
    for (const ws of this.sockets()) {
      const a = this.infoOf(ws);
      if (!a) continue;
      if (now - (a.last || 0) > ACTIVE_MS) continue;
      out.push({
        id: a.id, nick: a.nick, gender: a.gender,
        x: a.x, z: a.z, rot: a.rot, action: a.action || null
      });
    }
    return out;
  }

  broadcast(obj, exceptId) {
    const msg = JSON.stringify(obj);
    for (const ws of this.sockets()) {
      const a = this.infoOf(ws);
      if (exceptId && a && a.id === exceptId) continue;
      try { ws.send(msg); } catch (e) { /* 닫힌 소켓 무시 */ }
    }
  }

  async addChat(entry) {
    this.history.push(entry);
    if (this.history.length > HISTORY_MAX) this.history = this.history.slice(-HISTORY_MAX);
    try { await this.state.storage.put('chat', this.history); } catch (e) { /* 저장 실패는 무시 */ }
  }

  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    /* ── WebSocket 업그레이드 ── */
    if (url.pathname === '/ws') {
      const upgrade = (request.headers.get('Upgrade') || '').toLowerCase();
      if (upgrade !== 'websocket') return json({ ok: false, error: 'websocket required' }, 426, origin);
      if (!originAllowed(origin)) return json({ ok: false, error: 'origin not allowed' }, 403, origin);

      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1];
      const now = Date.now();
      const info = Room.blank({
        id: 'u' + Math.random().toString(36).slice(2, 10),
        nick: cleanNick(url.searchParams.get('nick')),
        gender: url.searchParams.get('gender')
      });
      info.x = num(url.searchParams.get('x'), -60, 60);
      info.z = num(url.searchParams.get('z'), -60, 60);

      this.state.acceptWebSocket(server);
      this.save(server, info);

      const welcome = {
        t: 'welcome',
        you: { id: info.id, nick: info.nick, gender: info.gender },
        users: this.peerList(now).filter((p) => p.id !== info.id),
        chat: this.history,
        activeMs: ACTIVE_MS
      };
      try { server.send(JSON.stringify(welcome)); } catch (e) { /* 무시 */ }

      this.broadcast({
        t: 'join',
        u: { id: info.id, nick: info.nick, gender: info.gender, x: info.x, z: info.z, rot: info.rot }
      }, info.id);

      return new Response(null, { status: 101, webSocket: client });
    }

    /* ── 상태 폴링 (WebSocket 폴백) ── */
    if (url.pathname === '/state') {
      const now = Date.now();
      return json({ ok: true, now, activeMs: ACTIVE_MS, users: this.peerList(now), chat: this.history }, 200, origin);
    }

    /* ── HTTP 채팅 (WebSocket 폴백) ── */
    if (url.pathname === '/chat' && request.method === 'POST') {
      let body = null;
      try { body = await request.json(); } catch (e) { body = null; }
      if (!body) return json({ ok: false, error: 'bad json' }, 400, origin);
      const now = Date.now();
      const text = cleanText(body.text, MAX_TEXT);
      if (!text) return json({ ok: false, error: 'empty' }, 400, origin);

      // 같은 닉네임의 최근 발화와 1초 쿨다운
      const nick = cleanNick(body.nick);
      for (const ws of this.sockets()) {
        const a = this.infoOf(ws);
        if (a && a.nick === nick && now - (a.lastChat || 0) < RATE_MS) {
          return json({ ok: false, error: 'rate' }, 429, origin);
        }
      }

      const entry = {
        id: 'm' + Math.random().toString(36).slice(2, 10),
        nick,
        gender: body.gender === 'female' ? 'female' : 'male',
        text,
        x: num(body.x, -60, 60),
        z: num(body.z, -60, 60),
        ts: now
      };
      await this.addChat(entry);
      this.broadcast({ t: 'chat', m: entry });
      return json({ ok: true, m: entry, chat: this.history }, 200, origin);
    }

    /* ── HTTP 위치 신호 (WebSocket 폴백) ── */
    if (url.pathname === '/pos' && request.method === 'POST') {
      const now = Date.now();
      let body = null;
      try { body = await request.json(); } catch (e) { body = null; }
      if (body && body.id) {
        const id = String(body.id).slice(0, 24);
        for (const ws of this.sockets()) {
          const a = this.infoOf(ws);
          if (!a || a.id !== id) continue;
          a.x = num(body.x, -60, 60);
          a.z = num(body.z, -60, 60);
          a.rot = num(body.rot, -10, 10);
          a.action = body.action ? String(body.action).slice(0, 12) : null;
          a.last = now;
          this.save(ws, a);
          break;
        }
        this.broadcast({
          t: 'pos',
          u: { id, nick: body.nick ? cleanNick(body.nick) : null, x: num(body.x, -60, 60), z: num(body.z, -60, 60), rot: num(body.rot, -10, 10), action: body.action ? String(body.action).slice(0, 12) : null }
        }, id);
      }
      return json({ ok: true, users: this.peerList(now) }, 200, origin);
    }

    return json({ ok: true, service: 'online-temple-chat', room: true }, 200, origin);
  }

  /* ── WebSocket 메시지 ── */
  async webSocketMessage(ws, raw) {
    await this.ready;
    const info = this.infoOf(ws);
    if (!info) return;
    if (typeof raw !== 'string' || raw.length > 2000) return;

    let m = null;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    const now = Date.now();

    if (m.t === 'pos' || m.t === 'hb') {
      if (m.t === 'pos') {
        info.x = num(m.x, -60, 60);
        info.z = num(m.z, -60, 60);
        info.rot = num(m.rot, -10, 10);
        info.action = m.action ? String(m.action).slice(0, 12) : null;
      }
      info.last = now;
      this.save(ws, info);
      // 살아 있음 알림 — 3초에 한 번만
      if (now - (info.lastBcast || 0) >= 3000) {
        info.lastBcast = now;
        this.broadcast({
          t: m.t === 'pos' ? 'pos' : 'hb',
          u: { id: info.id, nick: info.nick, gender: info.gender, x: info.x, z: info.z, rot: info.rot, action: info.action || null }
        }, info.id);
      } else if (m.t === 'pos') {
        this.broadcast({
          t: 'pos',
          u: { id: info.id, nick: info.nick, gender: info.gender, x: info.x, z: info.z, rot: info.rot, action: info.action || null }
        }, info.id);
      }
      return;
    }

    if (m.t === 'chat') {
      const text = cleanText(m.text, MAX_TEXT);
      if (!text) { try { ws.send(JSON.stringify({ t: 'err', code: 'empty', cid: m.cid || null })); } catch (e) {} return; }
      if (now - (info.lastChat || 0) < RATE_MS) {
        try { ws.send(JSON.stringify({ t: 'err', code: 'rate', cid: m.cid || null })); } catch (e) {}
        return;
      }
      info.lastChat = now;
      info.last = now;
      this.save(ws, info);

      const entry = {
        id: 'm' + Math.random().toString(36).slice(2, 10),
        cid: m.cid ? String(m.cid).slice(0, 24) : null,
        author: info.id,
        nick: info.nick,
        gender: info.gender,
        text,
        x: info.x,
        z: info.z,
        ts: now
      };
      await this.addChat(entry);
      this.broadcast({ t: 'chat', m: entry });
      return;
    }

    if (m.t === 'rename') {
      info.nick = cleanNick(m.nick);
      this.save(ws, info);
      this.broadcast({ t: 'rename', id: info.id, nick: info.nick, gender: info.gender });
    }
  }

  webSocketClose(ws, code, reason) {
    const info = this.infoOf(ws);
    try { ws.close(code === 1006 ? 1000 : code, reason); } catch (e) { /* 무시 */ }
    if (info) this.broadcast({ t: 'leave', id: info.id }, info.id);
  }

  webSocketError(ws) {
    const info = this.infoOf(ws);
    if (info) this.broadcast({ t: 'leave', id: info.id }, info.id);
  }
}

/* ============================================================
   Worker 진입점 — /ws · /state · /chat · /pos 를 방 DO 로 전달
   ============================================================ */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (!originAllowed(origin)) {
      return json({ ok: false, error: 'origin not allowed' }, 403, origin);
    }

    const roomRaw = (url.searchParams.get('room') || 'main').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'main';

    if (url.pathname === '/health' || url.pathname === '/') {
      return json({
        ok: true,
        service: 'online-temple-chat',
        version: '1.0.0',
        room: roomRaw,
        now: Date.now()
      }, 200, origin);
    }

    if (url.pathname !== '/ws' && url.pathname !== '/state' && url.pathname !== '/chat' && url.pathname !== '/pos') {
      return json({ ok: false, error: 'not found' }, 404, origin);
    }

    const id = env.ROOMS.idFromName(roomRaw);
    const stub = env.ROOMS.get(id);
    return stub.fetch(request);
  }
};
