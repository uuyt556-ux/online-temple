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

/* ── v3.7.0 아바타 꾸미기 (js/deco.js 와 같은 목록) · v3.13.0 대폭 확장(45종 · 머리모양 슬롯 추가) ── */
const AVATAR_DEFAULT = { robe: 'basic', sash: 'basic', hair: 'basic', hat: 'none', item: 'none' };
const AVATAR_IDS = {
  robe: ['basic', 'navy', 'pink', 'mugwort', 'ochre', 'white', 'dopo', 'hanbok', 'kasaya', 'jangsam', 'durumagi'],
  sash: ['basic', 'red', 'celadon', 'jade', 'violet'],
  hair: ['basic', 'topknot', 'bun', 'long', 'twin', 'wave', 'pony', 'bob'],
  hat: ['none', 'satgat', 'lotus', 'beadband', 'gatblack', 'gatwhite', 'yugeon', 'lotuscrown', 'hwagwan', 'julip', 'beanie', 'dugeon'],
  item: ['none', 'wrist', 'lotuslamp', 'moktak', 'staff', 'fan', 'mala', 'pouch', 'scroll', 'gourd']
};
const AVATAR_PAID = {
  robe: ['pink', 'mugwort', 'ochre', 'white', 'dopo', 'hanbok', 'kasaya', 'jangsam', 'durumagi'],
  sash: ['celadon', 'jade', 'violet'],
  hair: ['topknot', 'bun', 'long', 'twin', 'wave', 'bob'],
  hat: ['lotus', 'beadband', 'gatblack', 'gatwhite', 'yugeon', 'lotuscrown', 'hwagwan', 'julip', 'beanie', 'dugeon'],
  item: ['lotuslamp', 'moktak', 'staff', 'fan', 'mala', 'pouch', 'scroll', 'gourd']
};
function pickAvatarId(slot, v) {
  const s = String(v == null ? '' : v);
  return AVATAR_IDS[slot].indexOf(s) >= 0 ? s : AVATAR_DEFAULT[slot];
}
function cleanAvatar(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return { robe: pickAvatarId('robe', raw.robe), sash: pickAvatarId('sash', raw.sash), hair: pickAvatarId('hair', raw.hair), hat: pickAvatarId('hat', raw.hat), item: pickAvatarId('item', raw.item) };
}
function cleanAvatarStr(str) {
  const parts = String(str == null ? '' : str).split(',');
  return { robe: pickAvatarId('robe', parts[0]), sash: pickAvatarId('sash', parts[1]), hat: pickAvatarId('hat', parts[2]), item: pickAvatarId('item', parts[3]), hair: pickAvatarId('hair', parts[4]) };
}
function cleanAvatarFull(raw) {
  const av = cleanAvatar(raw) || { ...AVATAR_DEFAULT };
  const owned = [];
  if (raw && Array.isArray(raw.owned)) {
    for (const k of raw.owned.slice(0, 120)) {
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
      // v3.13.0 — 친구 · 1:1/단체 채팅방 · 메시지 테이블
      try {
        this.sql.exec('CREATE TABLE IF NOT EXISTS friends (id INTEGER PRIMARY KEY AUTOINCREMENT, requester_id INTEGER NOT NULL, addressee_id INTEGER NOT NULL, status TEXT NOT NULL DEFAULT \'pending\', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(requester_id, addressee_id))');
        this.sql.exec('CREATE TABLE IF NOT EXISTS groups (id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT \'group\', owner_id INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)');
        this.sql.exec('CREATE TABLE IF NOT EXISTS group_members (group_id TEXT NOT NULL, user_id INTEGER NOT NULL, joined_at INTEGER NOT NULL, last_read INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(group_id, user_id))');
        this.sql.exec('CREATE TABLE IF NOT EXISTS group_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, group_id TEXT NOT NULL, user_id INTEGER NOT NULL, nick TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL)');
        this.sql.exec('CREATE INDEX IF NOT EXISTS idx_group_messages_gid ON group_messages(group_id, id)');
      } catch (e) { /* 이미 있음 */ }
    }
    this.ready = this.state.blockConcurrencyWhile(async () => {
      // v3.13.0 — 채팅 비공개 전환: 공용 광장(법당)의 과거 채팅 저장소를 비운다.
      // 전체 광장 채팅은 이제 접속한 시점 이후의 실시간 대화만 보인다(새로 들어온 사람에게 과거 이력을 내려주지 않음).
      try { await this.state.storage.delete('chat'); } catch (e) { /* 무시 */ }
      this.history = [];
    });
  }

  /* 소켓에 붙어 있는 참배객 정보 */
  static blank(info) {
    return {
      id: info.id,
      uid: info.uid || 0,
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
        id: a.id, uid: a.uid || 0, nick: a.nick, gender: a.gender,
        x: a.x, z: a.z, rot: a.rot, action: a.action || null,
        avatar: a.avatar || null
      });
    }
    // v3.7.0 — HTTP /pos 폴링 접속자도 함께 보인다 · v3.13.0 uid
    for (const [id, p] of this.httpPeers) {
      if (now - (p.last || 0) > ACTIVE_MS) { this.httpPeers.delete(id); continue; }
      out.push({ id: p.id, uid: p.uid || 0, nick: p.nick, gender: p.gender, x: p.x, z: p.z, rot: p.rot, action: p.action || null, avatar: p.avatar || null });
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
    // v3.13.0 — 공용 광장 채팅은 저장하지 않고 실시간 버퍼(최근 30개 · 최대 10분)만 유지한다
    this.history.push(entry);
    if (this.history.length > HISTORY_MAX) this.history = this.history.slice(-HISTORY_MAX);
    const cutoff = Date.now() - 10 * 60 * 1000;
    while (this.history.length && this.history[0].ts < cutoff) this.history.shift();
  }

  /* ── v3.13.0 친구 · 단체방 도우미 ── */
  avatarObj(raw) {
    if (!raw) return null;
    try { return cleanAvatarFull(typeof raw === 'string' ? JSON.parse(raw) : raw); } catch (e) { return null; }
  }
  userCard(row) {
    const id = row.uid != null ? row.uid : row.id;
    return { id, userId: id, username: row.username || '', nickname: row.nickname, gender: row.gender === 'female' ? 'female' : 'male', avatar: this.avatarObj(row.avatar) };
  }
  areFriends(a, b) {
    return !!this.sqlRows("SELECT id FROM friends WHERE status = 'accepted' AND ((requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)) LIMIT 1", a, b, b, a)[0];
  }
  friendRows(uid) {
    return this.sqlRows(
      'SELECT f.id AS fid, f.requester_id, f.addressee_id, f.status, f.created_at, f.updated_at, u.id AS uid, u.username, u.nickname, u.gender, u.avatar ' +
      'FROM friends f JOIN users u ON (u.id = f.requester_id OR u.id = f.addressee_id) ' +
      'WHERE (f.requester_id = ? OR f.addressee_id = ?) AND u.id != ? ORDER BY f.updated_at DESC', uid, uid, uid);
  }
  friendBuckets(uid) {
    const out = { friends: [], incoming: [], outgoing: [], rel: {} };
    for (const r of this.friendRows(uid)) {
      const card = this.userCard(r);
      if (r.status === 'accepted') { out.friends.push({ ...card, since: r.updated_at, friendshipId: r.fid }); out.rel[card.userId] = 'friends'; continue; }
      if (r.addressee_id === uid) { out.incoming.push({ ...card, requestId: r.fid, at: r.created_at }); out.rel[card.userId] = 'incoming'; }
      else { out.outgoing.push({ ...card, requestId: r.fid, at: r.created_at }); out.rel[card.userId] = 'outgoing'; }
    }
    return out;
  }
  groupSummary(g, meId) {
    const members = this.sqlRows('SELECT m.user_id, m.joined_at, m.last_read, u.username, u.nickname, u.gender, u.avatar FROM group_members m JOIN users u ON u.id = m.user_id WHERE m.group_id = ? ORDER BY m.joined_at ASC, m.user_id ASC', g.id);
    const mine = members.find((m) => m.user_id === meId);
    if (!mine) return null;
    const last = this.sqlRows('SELECT * FROM group_messages WHERE group_id = ? ORDER BY id DESC LIMIT 1', g.id)[0] || null;
    const un = this.sqlRows('SELECT COUNT(*) AS c FROM group_messages WHERE group_id = ? AND id > ? AND user_id != ?', g.id, mine.last_read || 0, meId)[0];
    return {
      id: g.id, name: g.name, kind: g.kind, ownerId: g.owner_id, createdAt: g.created_at, updatedAt: g.updated_at,
      members: members.map((m) => ({ id: m.user_id, userId: m.user_id, nickname: m.nickname, gender: m.gender === 'female' ? 'female' : 'male', avatar: this.avatarObj(m.avatar) })),
      memberCount: members.length,
      lastMessage: last ? { id: last.id, userId: last.user_id, nick: last.nick, text: last.text, ts: last.ts } : null,
      unread: un ? un.c : 0, lastRead: mine.last_read || 0
    };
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

  /* ── v3.13.0 친구 · 단체방 API (/api/friends/* · /api/groups/*) ── */
  async handleSocial(request, url, origin) {
    if (!this.sql) return json({ ok: false, error: 'auth_unavailable' }, 503, origin);
    const path = url.pathname;
    const method = request.method;
    const s = this.sessionUser(request);
    if (!s) return json({ ok: false, error: 'unauthorized' }, 401, origin);
    const me = s.user;
    const meId = me.id;
    const readBody = async () => { try { return await request.json(); } catch (e) { return null; } };

    /* ══ 친구 ══ */
    if (path === '/api/friends' && method === 'GET') {
      const b = this.friendBuckets(meId);
      return json({ ok: true, friends: b.friends, incoming: b.incoming, outgoing: b.outgoing }, 200, origin);
    }
    if (path === '/api/friends/search' && method === 'GET') {
      const q = String(url.searchParams.get('q') == null ? '' : url.searchParams.get('q')).trim().slice(0, 24);
      if (!q) return json({ ok: false, error: 'empty_query' }, 400, origin);
      const esc = q.replace(/[\\%_]/g, (m) => '\\' + m);
      const like = '%' + esc + '%';
      const rows = this.sqlRows("SELECT id, username, nickname, gender, avatar FROM users WHERE id != ? AND (nickname LIKE ? ESCAPE '\\' OR username LIKE ? ESCAPE '\\') ORDER BY id DESC LIMIT 20", meId, like, like);
      const b = this.friendBuckets(meId);
      const results = rows.map((r) => ({ ...this.userCard(r), relation: b.rel[r.id] || 'none' }));
      return json({ ok: true, results }, 200, origin);
    }
    if (path === '/api/friends/request' && method === 'POST') {
      const body = await readBody();
      const targetId = parseInt(body && body.userId, 10);
      if (!Number.isFinite(targetId) || targetId <= 0) return json({ ok: false, error: 'bad_target' }, 400, origin);
      if (targetId === meId) return json({ ok: false, error: 'self' }, 400, origin);
      const target = this.sqlRows('SELECT id, username, nickname, gender, avatar FROM users WHERE id = ?', targetId)[0];
      if (!target) return json({ ok: false, error: 'no_user' }, 404, origin);
      const fwd = this.sqlRows('SELECT * FROM friends WHERE requester_id = ? AND addressee_id = ?', meId, targetId)[0];
      const rev = this.sqlRows('SELECT * FROM friends WHERE requester_id = ? AND addressee_id = ?', targetId, meId)[0];
      const now = Date.now();
      if ((fwd && fwd.status === 'accepted') || (rev && rev.status === 'accepted')) return json({ ok: true, status: 'friends', user: this.userCard(target) }, 200, origin);
      if (fwd && fwd.status === 'pending') return json({ ok: true, status: 'outgoing', user: this.userCard(target) }, 200, origin);
      if (rev && rev.status === 'pending') {
        try { this.sql.exec("UPDATE friends SET status = 'accepted', updated_at = ? WHERE id = ?", now, rev.id); } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
        return json({ ok: true, status: 'friends', auto: true, user: this.userCard(target) }, 200, origin);
      }
      try {
        this.sql.exec("INSERT INTO friends (requester_id, addressee_id, status, created_at, updated_at) VALUES (?, ?, 'pending', ?, ?)", meId, targetId, now, now);
      } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
      return json({ ok: true, status: 'outgoing', user: this.userCard(target) }, 200, origin);
    }
    if (path === '/api/friends/accept' && method === 'POST') {
      const body = await readBody();
      const targetId = parseInt(body && body.userId, 10);
      if (!Number.isFinite(targetId) || targetId <= 0) return json({ ok: false, error: 'bad_target' }, 400, origin);
      const rev = this.sqlRows("SELECT * FROM friends WHERE requester_id = ? AND addressee_id = ? AND status = 'pending'", targetId, meId)[0];
      if (!rev) return json({ ok: false, error: 'no_request' }, 404, origin);
      try { this.sql.exec("UPDATE friends SET status = 'accepted', updated_at = ? WHERE id = ?", Date.now(), rev.id); } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
      return json({ ok: true, status: 'friends' }, 200, origin);
    }
    if (path === '/api/friends/remove' && method === 'POST') {
      const body = await readBody();
      const targetId = parseInt(body && body.userId, 10);
      if (!Number.isFinite(targetId) || targetId <= 0) return json({ ok: false, error: 'bad_target' }, 400, origin);
      try { this.sql.exec('DELETE FROM friends WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)', meId, targetId, targetId, meId); } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
      return json({ ok: true }, 200, origin);
    }

    /* ══ 단체방 ══ */
    if (path === '/api/groups' && method === 'GET') {
      const rows = this.sqlRows('SELECT g.* FROM groups g JOIN group_members m ON m.group_id = g.id WHERE m.user_id = ?', meId);
      const groups = rows.map((g) => this.groupSummary(g, meId)).filter(Boolean);
      groups.sort((a, b) => ((b.lastMessage ? b.lastMessage.ts : b.updatedAt || 0) - (a.lastMessage ? a.lastMessage.ts : a.updatedAt || 0)));
      return json({ ok: true, groups }, 200, origin);
    }
    if (path === '/api/groups' && method === 'POST') {
      const body = await readBody();
      if (!body) return json({ ok: false, error: 'bad_json' }, 400, origin);
      const rawIds = Array.isArray(body.memberIds) ? body.memberIds : (body.memberId != null ? [body.memberId] : []);
      const ids = [];
      for (const v of rawIds.slice(0, 12)) {
        const n = parseInt(v, 10);
        if (Number.isFinite(n) && n > 0 && n !== meId && ids.indexOf(n) < 0) ids.push(n);
      }
      if (!ids.length) return json({ ok: false, error: 'no_members' }, 400, origin);
      if (ids.length > 11) return json({ ok: false, error: 'too_many' }, 400, origin);
      for (const id of ids) {
        if (!this.sqlRows('SELECT id FROM users WHERE id = ?', id)[0]) return json({ ok: false, error: 'no_user' }, 404, origin);
        if (!this.areFriends(meId, id)) return json({ ok: false, error: 'not_friend' }, 403, origin);
      }
      const kind = ids.length === 1 ? 'dm' : 'group';
      if (kind === 'dm') {
        const ex = this.sqlRows("SELECT g.* FROM groups g JOIN group_members m1 ON m1.group_id = g.id AND m1.user_id = ? JOIN group_members m2 ON m2.group_id = g.id AND m2.user_id = ? WHERE g.kind = 'dm' AND (SELECT COUNT(*) FROM group_members m3 WHERE m3.group_id = g.id) = 2 LIMIT 1", meId, ids[0])[0];
        if (ex) return json({ ok: true, group: this.groupSummary(ex, meId), existing: true }, 200, origin);
      }
      const now = Date.now();
      const gid = 'g' + randomHex(6);
      let name = cleanText(body.name, 30);
      if (!name) {
        const names = [];
        for (const id of ids.slice(0, 3)) {
          const u = this.sqlRows('SELECT nickname FROM users WHERE id = ?', id)[0];
          if (u) names.push(u.nickname);
        }
        name = kind === 'dm' ? (names[0] || '1:1 대화') : (names.length ? (names[0] + (ids.length > 1 ? ' 외 ' + (ids.length - 1) + '명' : '')) : '단체방');
      }
      try {
        this.sql.exec('INSERT INTO groups (id, name, kind, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', gid, name, kind, meId, now, now);
        this.sql.exec('INSERT INTO group_members (group_id, user_id, joined_at, last_read) VALUES (?, ?, ?, 0)', gid, meId, now);
        ids.forEach((id, i) => { this.sql.exec('INSERT INTO group_members (group_id, user_id, joined_at, last_read) VALUES (?, ?, ?, 0)', gid, id, now + i + 1); });
      } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
      const g = this.sqlRows('SELECT * FROM groups WHERE id = ?', gid)[0];
      return json({ ok: true, group: this.groupSummary(g, meId) }, 200, origin);
    }
    const gm = path.match(/^\/api\/groups\/([A-Za-z0-9_-]{3,24})(?:\/(messages|read|invite|leave|name))?$/);
    if (gm) {
      const gid = gm[1], action = gm[2] || '';
      const g = this.sqlRows('SELECT * FROM groups WHERE id = ?', gid)[0];
      if (!g) return json({ ok: false, error: 'not_found' }, 404, origin);
      const member = this.sqlRows('SELECT * FROM group_members WHERE group_id = ? AND user_id = ?', gid, meId)[0];
      // v3.13.0 — 방 참여자(채팅했던 사람)만 이력 조회 · 읽기 · 쓰기 가능. 비참여자는 403.
      if (!member) return json({ ok: false, error: 'not_member' }, 403, origin);

      if (!action && method === 'GET') return json({ ok: true, group: this.groupSummary(g, meId) }, 200, origin);

      if (action === 'messages' && method === 'GET') {
        const afterRaw = url.searchParams.get('after');
        let rows;
        if (afterRaw != null && afterRaw !== '') {
          const after = Math.max(0, parseInt(afterRaw, 10) || 0);
          rows = this.sqlRows('SELECT * FROM group_messages WHERE group_id = ? AND id > ? ORDER BY id ASC LIMIT 100', gid, after);
        } else {
          rows = this.sqlRows('SELECT * FROM (SELECT * FROM group_messages WHERE group_id = ? ORDER BY id DESC LIMIT 100) ORDER BY id ASC', gid);
        }
        const messages = rows.map((r) => ({ id: r.id, groupId: r.group_id, userId: r.user_id, nick: r.nick, text: r.text, ts: r.ts, mine: r.user_id === meId }));
        return json({ ok: true, messages, group: this.groupSummary(g, meId) }, 200, origin);
      }

      if (action === 'messages' && method === 'POST') {
        const body = await readBody();
        const text = cleanText(body && body.text, 200);
        if (!text) return json({ ok: false, error: 'empty' }, 400, origin);
        const now = Date.now();
        this.rateMap = this.rateMap || new Map();
        const rk = meId + ':' + gid;
        if (now - (this.rateMap.get(rk) || 0) < 350) return json({ ok: false, error: 'rate' }, 429, origin);
        this.rateMap.set(rk, now);
        const nick = me.nickname || '참배객';
        let mid = 0;
        try {
          this.sql.exec('INSERT INTO group_messages (group_id, user_id, nick, text, ts) VALUES (?, ?, ?, ?, ?)', gid, meId, nick, text, now);
          mid = (this.sqlRows('SELECT last_insert_rowid() AS id')[0] || {}).id || 0;
          this.sql.exec('UPDATE groups SET updated_at = ? WHERE id = ?', now, gid);
          this.sql.exec('UPDATE group_members SET last_read = ? WHERE group_id = ? AND user_id = ?', mid, gid, meId);
          if (mid > 600) this.sql.exec('DELETE FROM group_messages WHERE group_id = ? AND id <= ?', gid, mid - 500);
        } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
        return json({ ok: true, message: { id: mid, groupId: gid, userId: meId, nick, text, ts: now, mine: true } }, 200, origin);
      }

      if (action === 'read' && method === 'POST') {
        const body = await readBody();
        const lastId = Math.max(0, parseInt(body && body.lastId, 10) || 0);
        try { this.sql.exec('UPDATE group_members SET last_read = MAX(last_read, ?) WHERE group_id = ? AND user_id = ?', lastId, gid, meId); } catch (e) { /* 무시 */ }
        return json({ ok: true }, 200, origin);
      }

      if (action === 'invite' && method === 'POST') {
        const body = await readBody();
        const targetId = parseInt(body && body.userId, 10);
        if (!Number.isFinite(targetId) || targetId <= 0) return json({ ok: false, error: 'bad_target' }, 400, origin);
        if (!this.sqlRows('SELECT id FROM users WHERE id = ?', targetId)[0]) return json({ ok: false, error: 'no_user' }, 404, origin);
        if (!this.areFriends(meId, targetId)) return json({ ok: false, error: 'not_friend' }, 403, origin);
        const cnt = (this.sqlRows('SELECT COUNT(*) AS c FROM group_members WHERE group_id = ?', gid)[0] || {}).c || 0;
        if (cnt >= 12) return json({ ok: false, error: 'full' }, 400, origin);
        try {
          if (g.kind === 'dm') this.sql.exec("UPDATE groups SET kind = 'group' WHERE id = ?", gid);
          this.sql.exec('INSERT OR IGNORE INTO group_members (group_id, user_id, joined_at, last_read) VALUES (?, ?, ?, 0)', gid, targetId, Date.now());
        } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
        const g2 = this.sqlRows('SELECT * FROM groups WHERE id = ?', gid)[0];
        return json({ ok: true, group: this.groupSummary(g2, meId) }, 200, origin);
      }

      if (action === 'name' && method === 'POST') {
        const body = await readBody();
        const name = cleanText(body && body.name, 30);
        if (!name) return json({ ok: false, error: 'empty' }, 400, origin);
        try { this.sql.exec('UPDATE groups SET name = ? WHERE id = ?', name, gid); } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
        return json({ ok: true, group: this.groupSummary(this.sqlRows('SELECT * FROM groups WHERE id = ?', gid)[0], meId) }, 200, origin);
      }

      if (action === 'leave' && method === 'POST') {
        let deleted = false, newOwnerId = null;
        try {
          this.sql.exec('DELETE FROM group_members WHERE group_id = ? AND user_id = ?', gid, meId);
          const remain = this.sqlRows('SELECT user_id FROM group_members WHERE group_id = ? ORDER BY joined_at ASC, user_id ASC', gid);
          if (!remain.length) {
            this.sql.exec('DELETE FROM group_messages WHERE group_id = ?', gid);
            this.sql.exec('DELETE FROM groups WHERE id = ?', gid);
            deleted = true;
          } else if (g.owner_id === meId) {
            newOwnerId = remain[0].user_id;
            this.sql.exec('UPDATE groups SET owner_id = ? WHERE id = ?', newOwnerId, gid);
          }
        } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
        return json({ ok: true, deleted, newOwnerId }, 200, origin);
      }
      return json({ ok: false, error: 'not_found' }, 404, origin);
    }

    return json({ ok: false, error: 'not_found' }, 404, origin);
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
        // v3.13.0 — 친구 · 단체방 흔적도 함께 정리
        this.sql.exec('DELETE FROM friends WHERE requester_id = ? OR addressee_id = ?', userId, userId);
        const myGroups = this.sqlRows('SELECT group_id FROM group_members WHERE user_id = ?', userId);
        this.sql.exec('DELETE FROM group_members WHERE user_id = ?', userId);
        for (const mg of myGroups) {
          const remain = this.sqlRows('SELECT user_id FROM group_members WHERE group_id = ? ORDER BY joined_at ASC, user_id ASC', mg.group_id);
          if (!remain.length) {
            this.sql.exec('DELETE FROM group_messages WHERE group_id = ?', mg.group_id);
            this.sql.exec('DELETE FROM groups WHERE id = ?', mg.group_id);
          } else {
            const g = this.sqlRows('SELECT owner_id FROM groups WHERE id = ?', mg.group_id)[0];
            if (g && g.owner_id === userId) this.sql.exec('UPDATE groups SET owner_id = ? WHERE id = ?', remain[0].user_id, mg.group_id);
          }
        }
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

    /* ── v3.13.0 친구 · 단체방 API ── */
    if (url.pathname === '/api/friends' || url.pathname.indexOf('/api/friends/') === 0 || url.pathname === '/api/groups' || url.pathname.indexOf('/api/groups/') === 0) {
      try { return await this.handleSocial(request, url, origin); }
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
        uid: Math.max(0, Math.min(2000000000, parseInt(url.searchParams.get('uid'), 10) || 0)),
        nick: cleanNick(url.searchParams.get('nick')),
        gender: url.searchParams.get('gender')
      });
      info.x = num(url.searchParams.get('x'), -BOUND, BOUND);
      info.z = num(url.searchParams.get('z'), -BOUND, BOUND);
      info.avatar = cleanAvatarStr(url.searchParams.get('av') || url.searchParams.get('avatar'));

      this.state.acceptWebSocket(server);
      this.save(server, info);

      // v3.13.0 — 채팅 비공개 전환: 새로 들어온 참배객에게 과거 광장 대화 이력을 내려주지 않는다
      const welcome = {
        t: 'welcome',
        you: { id: info.id, uid: info.uid, nick: info.nick, gender: info.gender, avatar: info.avatar },
        users: this.peerList(now).filter((p) => p.id !== info.id),
        chat: [],
        events: this.recentEvents(now),
        activeMs: ACTIVE_MS
      };
      try { server.send(JSON.stringify(welcome)); } catch (e) { /* 무시 */ }

      this.broadcast({
        t: 'join',
        u: { id: info.id, uid: info.uid, nick: info.nick, gender: info.gender, x: info.x, z: info.z, rot: info.rot, avatar: info.avatar }
      }, info.id);

      return new Response(null, { status: 101, webSocket: client });
    }

    /* ── 상태 폴링 (WebSocket 폴백) ── v3.13.0: since 이후의 실시간 대화만 내려준다 */
    if (url.pathname === '/state') {
      const now = Date.now();
      const sinceRaw = url.searchParams.get('since');
      let chat = [];
      if (sinceRaw != null && sinceRaw !== '') {
        const since = Number(sinceRaw) || 0;
        chat = this.history.filter((m) => (m.ts || 0) > since);
      }
      return json({ ok: true, now, activeMs: ACTIVE_MS, users: this.peerList(now), chat, events: this.recentEvents(now) }, 200, origin);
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
      return json({ ok: true, m: entry }, 200, origin);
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
        const uid = Math.max(0, Math.min(2000000000, parseInt(body.uid, 10) || 0));
        let nick = body.nick ? cleanNick(body.nick) : null;
        let gender = body.gender === 'female' ? 'female' : 'male';
        let matched = false;
        let outAv = av;
        let outUid = uid;
        for (const ws of this.sockets()) {
          const a = this.infoOf(ws);
          if (!a || a.id !== id) continue;
          a.x = x; a.z = z; a.rot = rot; a.action = action;
          if (av) a.avatar = av;
          a.last = now;
          this.save(ws, a);
          nick = a.nick; gender = a.gender; outAv = a.avatar || null; outUid = a.uid || 0;
          matched = true;
          break;
        }
        if (!matched) {
          const hp = this.httpPeers.get(id) || { id, uid, nick: '참배객', gender: 'male', avatar: null };
          if (nick) hp.nick = nick;
          hp.gender = gender;
          if (uid) hp.uid = uid;
          if (av) hp.avatar = av;
          hp.x = x; hp.z = z; hp.rot = rot; hp.action = action; hp.last = now;
          this.httpPeers.set(id, hp);
          nick = hp.nick; gender = hp.gender; outAv = hp.avatar || null; outUid = hp.uid || 0;
        }
        this.broadcast({
          t: 'pos',
          u: { id, uid: outUid, nick, gender, x, z, rot, action, avatar: outAv || null }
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
      const uInfo = { id: info.id, uid: info.uid || 0, nick: info.nick, gender: info.gender, x: info.x, z: info.z, rot: info.rot, action: info.action || null, avatar: info.avatar || null };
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

    /* ── v3.13.0 — 지금 접속 중인 참배객 목록(친구 추가용). 메인 광장 방의 활성 참배객에서 uid 가 있는 사람만 추린다 ── */
    if (url.pathname === '/api/friends/nearby' && request.method === 'GET') {
      try {
        const main = env.ROOMS.get(env.ROOMS.idFromName('main'));
        const res = await main.fetch(new Request('https://room.internal/state?room=main', { method: 'GET' }));
        const data = await res.json();
        const seen = new Map();
        for (const u of (data.users || [])) {
          const uid = Number(u.uid) || 0;
          if (uid > 0 && !seen.has(uid)) seen.set(uid, { id: uid, userId: uid, nickname: u.nick || '참배객', gender: u.gender === 'female' ? 'female' : 'male', avatar: u.avatar || null });
        }
        return json({ ok: true, users: Array.from(seen.values()) }, 200, origin);
      } catch (e) { return json({ ok: false, error: 'server_error' }, 500, origin); }
    }

    /* ── v3.5.3 — 회원가입 · 로그인 API 는 어느 사이트에서나 호출할 수 있다 (Access-Control-Allow-Origin: *) ── */
    if (url.pathname.indexOf('/api/auth/') === 0 || url.pathname === '/api/friends' || url.pathname.indexOf('/api/friends/') === 0 || url.pathname === '/api/groups' || url.pathname.indexOf('/api/groups/') === 0) {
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
        version: '1.4.0',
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
