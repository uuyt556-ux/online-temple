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
const ACTIVE_MS = 30000;      // v3.7.0: 30초 안에 신호가 있는 참배객만 표시(15초 → 30초)
const BOUND = 150;            // v3.7.0: 월드 좌표 범위(±150) — 12지신 광장(91,36)·치유의 공원(−83)까지 포함(예전 ±60 은퇴)

/* ── v3.9.0 공동 이벤트 (합동 타종 · 소원등 함께 띄우기 · 광장 공동 발원) ──
   방에 붙은 참배객이 보낸 이벤트를 모두에게 방송하고, 최근 20초 안에 같은 종류로
   모인 참여자 수(count)를 함께 알려 준다 — 2명 이상이면 클라이언트가 공동 공덕 보너스를 준다. */
const EVENT_KINDS = ['bell', 'wish', 'vow'];
const EVENT_WINDOW_MS = 20000;  // 공동 참여 인정 시간
const EVENT_MAX = 30;           // 최근 이벤트 보관 수
const EVENT_MIN_MS = 250;       // 같은 소켓의 연속 이벤트 최소 간격

/* ── v3.7.0 아바타 꾸미기 (js/deco.js 와 같은 목록) ── */
const AVATAR_DEFAULT = { robe: 'basic', sash: 'basic', hat: 'none', item: 'none' };
const AVATAR_IDS = {
  robe: ['basic', 'navy', 'pink', 'mugwort', 'ochre', 'white'],
  sash: ['basic', 'red', 'celadon', 'jade', 'violet'],
  hat: ['none', 'satgat', 'lotus', 'beadband'],
  item: ['none', 'wrist', 'lotuslamp', 'moktak']
};
const AVATAR_PAID = {
  robe: ['pink', 'mugwort', 'ochre', 'white'],
  sash: ['celadon', 'jade', 'violet'],
  hat: ['lotus', 'beadband'],
  item: ['lotuslamp', 'moktak']
};
function pickAvatarId(slot, v) {
  const s = String(v == null ? '' : v);
  return AVATAR_IDS[slot].indexOf(s) >= 0 ? s : AVATAR_DEFAULT[slot];
}
function cleanAvatar(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return { robe: pickAvatarId('robe', raw.robe), sash: pickAvatarId('sash', raw.sash), hat: pickAvatarId('hat', raw.hat), item: pickAvatarId('item', raw.item) };
}
function cleanAvatarStr(str) {
  const parts = String(str == null ? '' : str).split(',');
  return { robe: pickAvatarId('robe', parts[0]), sash: pickAvatarId('sash', parts[1]), hat: pickAvatarId('hat', parts[2]), item: pickAvatarId('item', parts[3]) };
}
function cleanAvatarFull(raw) {
  const av = cleanAvatar(raw) || { ...AVATAR_DEFAULT };
  const owned = [];
  if (raw && Array.isArray(raw.owned)) {
    for (const k of raw.owned.slice(0, 40)) {
      const s = String(k == null ? '' : k);
      const i = s.indexOf(':');
      if (i < 0) continue;
      const slot = s.slice(0, i), id = s.slice(i + 1);
      if (AVATAR_PAID[slot] && AVATAR_PAID[slot].indexOf(id) >= 0 && owned.indexOf(s) < 0) owned.push(s);
    }
  }
  return { ...av, owned };
}

/* 회전값은 −π~π 로 정규화 */
function normRot(v) {
  let r = Number(v);
  if (!Number.isFinite(r)) return 0;
  r = ((r % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (r > Math.PI) r -= Math.PI * 2;
  return Math.round(r * 1000) / 1000;
}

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

/* ── v3.5.3 회원가입 · 로그인 (Durable Object SQLite 사용자·세션 테이블) ── */
const AUTH_SESSION_TTL = 30 * 24 * 3600 * 1000;   // 세션 30일
const PBKDF2_ITER = 100000;                       // PBKDF2-SHA256 반복 (Cloudflare Workers WebCrypto 상한 100,000)
const USERNAME_RE = /^[A-Za-z0-9가-힣._@+\-]{2,32}$/;
const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
const randomHex = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return toHex(a); };
async function pbkdf2Hex(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array((saltHex.match(/../g) || []).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: PBKDF2_ITER, hash: 'SHA-256' }, key, 256);
  return toHex(bits);
}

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
  // v3.5.3 — 모든 응답에 Access-Control-Allow-Origin: * · Authorization · Content-Type 헤더를 빠짐없이
  const h = new Headers();
  h.set('Access-Control-Allow-Origin', '*');
  h.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  h.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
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
    this.events = [];             // v3.9.0: 최근 공동 이벤트(합동 타종 · 소원등 · 공동 발원)
    this.httpPeers = new Map();   // v3.7.0: WebSocket 없이 /pos 폴링으로 접속한 참배객
    // v3.5.3 — Durable Object SQLite: 회원(users) · 세션(sessions) 테이블
    this.sql = (this.state.storage && this.state.storage.sql) ? this.state.storage.sql : null;
    if (this.sql) {
      try {
        this.sql.exec('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, username_key TEXT NOT NULL UNIQUE, nickname TEXT NOT NULL, gender TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, merit INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)');
        this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)');
      } catch (e) { /* 이미 있거나 SQLite 미지원 */ }
      // v3.7.0 — 아바타 꾸미기 저장 열 (이미 있으면 무시)
      try { this.sql.exec('ALTER TABLE users ADD COLUMN avatar TEXT'); } catch (e) { /* 이미 있음 */ }
    }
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
      avatar: { ...AVATAR_DEFAULT },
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
        x: a.x, z: a.z, rot: a.rot, action: a.action || null,
        avatar: a.avatar || null
      });
    }
    // v3.7.0 — HTTP /pos 폴링 접속자도 함께 보인다
    for (const [id, p] of this.httpPeers) {
      if (now - (p.last || 0) > ACTIVE_MS) { this.httpPeers.delete(id); continue; }
      out.push({ id: p.id, nick: p.nick, gender: p.gender, x: p.x, z: p.z, rot: p.rot, action: p.action || null, avatar: p.avatar || null });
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

  /* ── v3.9.0 공동 이벤트 — 최근 이벤트 정리 · 참여자 수 계산 · 방송 ── */
  recentEvents(now) {
    this.events = this.events.filter((e) => now - e.ts < EVENT_WINDOW_MS);
    return this.events;
  }
  pushEvent(raw, fromId) {
    const kind = EVENT_KINDS.indexOf(raw && raw.kind) >= 0 ? raw.kind : null;
    if (!kind) return null;
    const now = Date.now();
    this.recentEvents(now);
    const by = String(fromId || ('h' + Math.random().toString(36).slice(2, 9))).slice(0, 24);
    const e = {
      id: 'e' + now.toString(36) + Math.random().toString(36).slice(2, 6),
      kind,
      from: by,
      nick: cleanNick(raw.nick),
      text: kind === 'vow' ? cleanText(raw.text, 40) : '',
      x: num(raw.x, -BOUND, BOUND),
      z: num(raw.z, -BOUND, BOUND),
      ts: now,
      count: 1
    };
    this.events.push(e);
    if (this.events.length > EVENT_MAX) this.events = this.events.slice(-EVENT_MAX);
    const people = new Set(this.events.filter((x) => x.kind === kind).map((x) => x.from || x.nick));
    e.count = people.size;
    this.broadcast({ t: 'ev', e });
    return e;
  }

  async addChat(entry) {
    this.history.push(entry);
    if (this.history.length > HISTORY_MAX) this.history = this.history.slice(-HISTORY_MAX);
    try { await this.state.storage.put('chat', this.history); } catch (e) { /* 저장 실패는 무시 */ }
  }

  sqlRows(sqlText, ...args) {
    if (!this.sql) return [];
    try { return this.sql.exec(sqlText, ...args).toArray(); } catch (e) { return []; }
  }

  authUserView(row) {
    if (!row) return null;
    let avatar = null;
    try { avatar = row.avatar ? cleanAvatarFull(JSON.parse(row.avatar)) : null; } catch (e) { avatar = null; }
    return { id: row.id, username: row.username, nickname: row.nickname, gender: row.gender, merit: row.merit || 0, avatar };
  }

  async createSession(userId) {
    const token = randomHex(32);
    const now = Date.now();
    try {
      this.sql.exec('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)', token, userId, now, now + AUTH_SESSION_TTL);
      this.sql.exec('DELETE FROM sessions WHERE expires_at < ?', now);
    } catch (e) { /* 무시 */ }
    return token;
  }

  bearerToken(request) {
    const h = request.headers.get('Authorization') || '';
    const m = h.match(/^Bearer\s+([A-Fa-f0-9]+)$/);
    return m ? m[1] : null;
  }

  sessionUser(request) {
    const token = this.bearerToken(request);
    if (!token) return null;
    const rows = this.sqlRows('SELECT u.id, u.username, u.nickname, u.gender, u.merit, u.avatar, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?', token);
    const row = rows[0];
    if (!row || (row.expires_at || 0) < Date.now()) return null;
    return { user: this.authUserView(row), token };
  }

  /* ── v3.5.3 회원가입 · 로그인 · 내 정보 · 로그아웃 ── */
  async handleAuth(request, url, origin) {
    const path = url.pathname;
    if (!this.sql) return json({ ok: false, error: 'auth_unavailable' }, 503, origin);

    if (path === '/api/auth/register' && request.method === 'POST') {
      let body = null;
      try { body = await request.json(); } catch (e) { body = null; }
      if (!body) return json({ ok: false, error: 'bad_json' }, 400, origin);
      const username = String(body.username == null ? '' : body.username).trim();
      const password = String(body.password == null ? '' : body.password);
      const nickRaw = String(body.nickname == null ? '' : body.nickname).trim();
      const gender = body.gender === 'female' ? 'female' : 'male';
      if (!USERNAME_RE.test(username)) return json({ ok: false, error: 'bad_username' }, 400, origin);
      if (password.length < 4 || password.length > 128) return json({ ok: false, error: 'bad_password' }, 400, origin);
      if (!nickRaw) return json({ ok: false, error: 'bad_nickname' }, 400, origin);
      const nickname = cleanNick(nickRaw);
      const key = username.toLowerCase();
      if (this.sqlRows('SELECT id FROM users WHERE username_key = ?', key).length) return json({ ok: false, error: 'taken' }, 409, origin);
      const salt = randomHex(16);
      const hash = await pbkdf2Hex(password, salt);
      try {
        this.sql.exec('INSERT INTO users (username, username_key, nickname, gender, salt, hash, merit, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)', username, key, nickname, gender, salt, hash, Date.now());
      } catch (e) {
        return json({ ok: false, error: 'taken' }, 409, origin);
      }
      const row = this.sqlRows('SELECT id, username, nickname, gender, merit, avatar FROM users WHERE username_key = ?', key)[0];
      const token = await this.createSession(row.id);
      return json({ ok: true, token, user: this.authUserView(row) }, 200, origin);
    }

    if (path === '/api/auth/login' && request.method === 'POST') {
      let body = null;
      try { body = await request.json(); } catch (e) { body = null; }
      if (!body) return json({ ok: false, error: 'bad_json' }, 400, origin);
      const username = String(body.username == null ? '' : body.username).trim();
      const password = String(body.password == null ? '' : body.password);
      if (!username || !password) return json({ ok: false, error: 'bad_credentials' }, 400, origin);
      const row = this.sqlRows('SELECT * FROM users WHERE username_key = ?', username.toLowerCase())[0];
      if (!row) return json({ ok: false, error: 'no_user' }, 404, origin);
      const hash = await pbkdf2Hex(password, row.salt);
      if (hash !== row.hash) return json({ ok: false, error: 'wrong_password' }, 401, origin);
      const token = await this.createSession(row.id);
      return json({ ok: true, token, user: this.authUserView(row) }, 200, origin);
    }

    if (path === '/api/auth/me' && (request.method === 'GET' || request.method === 'POST')) {
      const s = this.sessionUser(request);
      if (!s) return json({ ok: false, error: 'unauthorized' }, 401, origin);
      return json({ ok: true, user: s.user }, 200, origin);
    }

    if (path === '/api/auth/logout' && request.method === 'POST') {
      const token = this.bearerToken(request);
      if (token) { try { this.sql.exec('DELETE FROM sessions WHERE token = ?', token); } catch (e) { /* 무시 */ } }
      return json({ ok: true }, 200, origin);
    }

    /* v3.6.0 — 회원 탈퇴 (Google Play 계정 삭제 정책): 로그인 토큰으로 본인 확인 후
       그 회원의 모든 세션과 회원 행을 즉시 삭제합니다. */
    if (path === '/api/auth/delete' && request.method === 'POST') {
      const s = this.sessionUser(request);
      if (!s) return json({ ok: false, error: 'unauthorized' }, 401, origin);
      const userId = s.user.id;
      try {
        this.sql.exec('DELETE FROM sessions WHERE user_id = ?', userId);
        this.sql.exec('DELETE FROM users WHERE id = ?', userId);
      } catch (e) {
        return json({ ok: false, error: 'server_error' }, 500, origin);
      }
      return json({ ok: true, deleted: true, user: { id: userId, username: s.user.username } }, 200, origin);
    }

    /* v3.7.0 — 아바타 꾸미기 저장: 로그인 회원의 착용·해금 목록을 users.avatar(JSON) 에 보관 */
    if (path === '/api/auth/avatar' && request.method === 'POST') {
      const s = this.sessionUser(request);
      if (!s) return json({ ok: false, error: 'unauthorized' }, 401, origin);
      let body = null;
      try { body = await request.json(); } catch (e) { body = null; }
      const av = cleanAvatarFull(body && body.avatar ? body.avatar : body);
      try {
        this.sql.exec('UPDATE users SET avatar = ? WHERE id = ?', JSON.stringify(av), s.user.id);
      } catch (e) {
        return json({ ok: false, error: 'server_error' }, 500, origin);
      }
      const row = this.sqlRows('SELECT id, username, nickname, gender, merit, avatar FROM users WHERE id = ?', s.user.id)[0];
      return json({ ok: true, user: this.authUserView(row) }, 200, origin);
    }

    return json({ ok: false, error: 'not_found' }, 404, origin);
  }

  async fetch(request) {
    await this.ready;
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    /* ── v3.5.3 회원가입 · 로그인 API ── */
    if (url.pathname.indexOf('/api/auth/') === 0) {
      try { return await this.handleAuth(request, url, origin); }
      catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
    }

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
      info.x = num(url.searchParams.get('x'), -BOUND, BOUND);
      info.z = num(url.searchParams.get('z'), -BOUND, BOUND);
      info.avatar = cleanAvatarStr(url.searchParams.get('av') || url.searchParams.get('avatar'));

      this.state.acceptWebSocket(server);
      this.save(server, info);

      const welcome = {
        t: 'welcome',
        you: { id: info.id, nick: info.nick, gender: info.gender, avatar: info.avatar },
        users: this.peerList(now).filter((p) => p.id !== info.id),
        chat: this.history,
        events: this.recentEvents(now),
        activeMs: ACTIVE_MS
      };
      try { server.send(JSON.stringify(welcome)); } catch (e) { /* 무시 */ }

      this.broadcast({
        t: 'join',
        u: { id: info.id, nick: info.nick, gender: info.gender, x: info.x, z: info.z, rot: info.rot, avatar: info.avatar }
      }, info.id);

      return new Response(null, { status: 101, webSocket: client });
    }

    /* ── 상태 폴링 (WebSocket 폴백) ── */
    if (url.pathname === '/state') {
      const now = Date.now();
      return json({ ok: true, now, activeMs: ACTIVE_MS, users: this.peerList(now), chat: this.history, events: this.recentEvents(now) }, 200, origin);
    }

    /* ── v3.9.0 공동 이벤트 HTTP 폴백 (WebSocket 이 막힌 환경) ── */
    if (url.pathname === '/ev' && request.method === 'POST') {
      let body = null;
      try { body = await request.json(); } catch (e) { body = null; }
      if (!body) return json({ ok: false, error: 'bad json' }, 400, origin);
      const now = Date.now();
      const id = body.id ? String(body.id).slice(0, 24) : null;
      let nick = body.nick ? cleanNick(body.nick) : '참배객';
      let x = body.x, z = body.z;
      for (const ws of this.sockets()) {
        const a = this.infoOf(ws);
        if (!a || !id || a.id !== id) continue;
        nick = a.nick; x = a.x; z = a.z;
        break;
      }
      const hp = id && this.httpPeers.get(id);
      if (hp) { nick = hp.nick; x = hp.x; z = hp.z; }
      const e = this.pushEvent({ kind: body.kind, text: body.text, x: x, z: z, nick }, id);
      if (!e) return json({ ok: false, error: 'bad kind' }, 400, origin);
      return json({ ok: true, e, events: this.events }, 200, origin);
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
        x: num(body.x, -BOUND, BOUND),
        z: num(body.z, -BOUND, BOUND),
        ts: now
      };
      await this.addChat(entry);
      this.broadcast({ t: 'chat', m: entry });
      return json({ ok: true, m: entry, chat: this.history }, 200, origin);
    }

    /* ── HTTP 위치 신호 (WebSocket 폴백 · v3.7.0: 폴링 접속자도 방에 남는다) ── */
    if (url.pathname === '/pos' && request.method === 'POST') {
      const now = Date.now();
      let body = null;
      try { body = await request.json(); } catch (e) { body = null; }
      if (body && body.id) {
        const id = String(body.id).slice(0, 24);
        const x = num(body.x, -BOUND, BOUND);
        const z = num(body.z, -BOUND, BOUND);
        const rot = normRot(body.rot);
        const action = body.action ? String(body.action).slice(0, 12) : null;
        const av = body.avatar ? cleanAvatar(body.avatar) : null;
        let nick = body.nick ? cleanNick(body.nick) : null;
        let gender = body.gender === 'female' ? 'female' : 'male';
        let matched = false;
        let outAv = av;
        for (const ws of this.sockets()) {
          const a = this.infoOf(ws);
          if (!a || a.id !== id) continue;
          a.x = x; a.z = z; a.rot = rot; a.action = action;
          if (av) a.avatar = av;
          a.last = now;
          this.save(ws, a);
          nick = a.nick; gender = a.gender; outAv = a.avatar || null;
          matched = true;
          break;
        }
        if (!matched) {
          const hp = this.httpPeers.get(id) || { id, nick: '참배객', gender: 'male', avatar: null };
          if (nick) hp.nick = nick;
          hp.gender = gender;
          if (av) hp.avatar = av;
          hp.x = x; hp.z = z; hp.rot = rot; hp.action = action; hp.last = now;
          this.httpPeers.set(id, hp);
          nick = hp.nick; gender = hp.gender; outAv = hp.avatar || null;
        }
        this.broadcast({
          t: 'pos',
          u: { id, nick, gender, x, z, rot, action, avatar: outAv || null }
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
        info.x = num(m.x, -BOUND, BOUND);
        info.z = num(m.z, -BOUND, BOUND);
        info.rot = normRot(m.rot);
        info.action = m.action ? String(m.action).slice(0, 12) : null;
        if (m.avatar) { const av = cleanAvatar(m.avatar); if (av) info.avatar = av; }
      }
      info.last = now;
      this.save(ws, info);
      const uInfo = { id: info.id, nick: info.nick, gender: info.gender, x: info.x, z: info.z, rot: info.rot, action: info.action || null, avatar: info.avatar || null };
      // 살아 있음 알림 — 3초에 한 번만
      if (now - (info.lastBcast || 0) >= 3000) {
        info.lastBcast = now;
        this.broadcast({ t: m.t === 'pos' ? 'pos' : 'hb', u: uInfo }, info.id);
      } else if (m.t === 'pos') {
        this.broadcast({ t: 'pos', u: uInfo }, info.id);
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
      this.broadcast({ t: 'rename', id: info.id, nick: info.nick, gender: info.gender, avatar: info.avatar || null });
      return;
    }

    /* ── v3.9.0 공동 이벤트: {t:'ev', kind:'bell'|'wish'|'vow', text} ── */
    if (m.t === 'ev') {
      if (now - (info.lastEv || 0) < EVENT_MIN_MS) return;
      info.lastEv = now;
      info.last = now;
      this.save(ws, info);
      this.pushEvent({ kind: m.kind, text: m.text, x: m.x != null ? m.x : info.x, z: m.z != null ? m.z : info.z, nick: info.nick }, info.id);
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

    /* ── v3.5.3 — 회원가입 · 로그인 API 는 어느 사이트에서나 호출할 수 있다 (Access-Control-Allow-Origin: *) ── */
    if (url.pathname.indexOf('/api/auth/') === 0) {
      const authStub = env.ROOMS.get(env.ROOMS.idFromName('auth'));
      return authStub.fetch(request);
    }

    if (!originAllowed(origin)) {
      return json({ ok: false, error: 'origin not allowed' }, 403, origin);
    }

    const roomRaw = (url.searchParams.get('room') || 'main').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'main';

    if (url.pathname === '/health' || url.pathname === '/') {
      return json({
        ok: true,
        service: 'online-temple-chat',
        version: '1.3.0',
        room: roomRaw,
        now: Date.now()
      }, 200, origin);
    }

    if (url.pathname !== '/ws' && url.pathname !== '/state' && url.pathname !== '/chat' && url.pathname !== '/pos' && url.pathname !== '/ev') {
      return json({ ok: false, error: 'not found' }, 404, origin);
    }

    const id = env.ROOMS.idFromName(roomRaw);
    const stub = env.ROOMS.get(id);
    return stub.fetch(request);
  }
};
