/* ============================================================
   용궁사 — 실시간 참배객(유저) 마주침 · 채팅 · 머리 위 말풍선
   서버: Cloudflare Worker + Durable Object (worker/index.js, 무료 플랜)
   - 동시 접속 참배객을 3D 남녀 아바타 + 닉네임 라벨로 부드럽게 표시
   - 4.5m 안에서 마주치면 "○○님과 마주쳤어요 · 인사해 보세요" 배지
   - 하단 미니 채팅 바 / 접기·펼치기 로그 · 머리 위 3D 말풍선(4.5초)
   - 혼자일 때 가까운 AI 도반이 덕담으로 말풍선 대답
   ============================================================ */

import { createDevotee } from './avatar.js?v=3.14.10';
import { normalizeAvatar, avatarSig, avatarPayload, avatarQuery } from './deco.js?v=3.14.10';
import { t, isEn } from './strings.js?v=3.14.10';
import { loadSession } from './auth.js?v=3.14.10';
import { createSocial } from './social.js?v=3.14.10';
import { sitSeatOffsetAt } from './world.js?v=3.14.10';

export const LIVE_API = 'https://online-temple-chat.uuyt556.workers.dev';
export const LIVE_ROOM = 'main';
export const MEET_DIST = 4.5;

const CHAT_MAX = 80;
const COOLDOWN_MS = 1000;
const SEND_MS = 200;          // 위치 전송 주기
const HOLD_MS = 2600;         // 이동이 없을 때 살아있음 신호
const ACTIVE_MS = 30000;      // v3.7.0: 서버 활성 판정(30초) — welcome.activeMs 로 실제 값 동기화
const PEER_GRACE_MS = 12000;  // 서버 활성 시간이 지나고도 한 번 더 여유를 둔 뒤 사라짐으로 본다
const HB_MS = 4000;           // 화면이 꺼져 있거나 프레임이 멈춰도 4초마다 보내는 생존 신호
const BUBBLE_MS = 4600;       // 말풍선 유지 시간
const LOG_MAX = 60;

const DEVOTEE_HELLO = [
  '어서 오세요, 오늘 마음이 참 고르시네요.',
  '부처님의 가피가 함께하시길 바랍니다.',
  '한 걸음 오시니 마음도 한결 가볍겠습니다.',
  '오늘 하루도 평안하기를 기원합니다.',
  '소원은 마음속에 오래 두어야 이루어집니다.',
  '천천히 쉬어 가셔도 괜찮습니다.',
  '마음을 내려놓으면 길이 보입니다.',
  '예솔이와 예찬이처럼 밝은 웃음이 머무시길.',
  '연등 하나에 마음 하나, 참 좋은 인연입니다.',
  '바람 소리도 오늘은 인사를 건네네요.',
  '지금 이 자리에서 숨을 한 번 고르게 쉬어 보세요.',
  '좋은 인연은 이렇게 마주치는 데서 시작됩니다.'
];
const DEVOTEE_REPLY = [
  '그 마음 새겨두겠습니다. 참 좋은 말씀이에요.',
  '네, 그리 되기를 부처님께 빌어 드리지요.',
  '함께 기도하는 마음이 모이면 더 크게 닿습니다.',
  '고맙습니다. 오늘도 편안한 하루 되세요.',
  '마음에 새기고 오래 나누시면 좋겠습니다.',
  '이 자리에서 잠시 마음을 가다듬어 보셔요.'
];

const now = () => Date.now();
const rpt = (n, d = 100) => Math.round(n * d) / d;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rand = (a) => a[Math.floor(Math.random() * a.length)];

/**
 * @param {object} ctx {THREE, scene, camera, player, state, devotees(), getAction(), isModalOpen, toast, groundHeightAt}
 */
export function createLive(ctx) {
  const { THREE, scene, camera, player, state, isModalOpen, toast, groundHeightAt } = ctx;
  const q = (sel) => document.querySelector(sel);

  const els = {
    overlay: q('#liveOverlay'),
    meet: q('#liveMeet'),
    chat: q('#liveChat'),
    toggle: q('#liveChatToggle'),
    panel: q('#liveChatPanel'),
    close: q('#liveChatClose'),
    log: q('#liveChatLog'),
    form: q('#liveChatForm'),
    input: q('#liveChatInput'),
    send: q('#liveChatSend'),
    count: q('#liveChatCount'),
    dot: q('#liveChatDot'),
    who: q('#liveChatWho'),
    tabLobby: q('#liveChatTabLobby'),
    tabFriends: q('#liveChatTabFriends'),
    lobbyView: q('#liveChatLobby'),
    socialEl: q('#liveSocial'),
    friendsBadge: q('#liveChatFriendsBadge')
  };

  const peers = new Map();       // id -> peer
  const bubbles = [];            // {kind, id, text, until, el}
  let me = null;                 // {id, nick, gender}
  let ws = null;
  let started = false;
  let connected = false;
  let pollMode = false;
  let pollTimer = 0;
  let pollAcc = 0;
  let retries = 0;
  let reconnectTimer = 0;
  let lastNet = 0;
  let lastHb = 0;
  let lastSent = null;           // {x,z,rot,action}
  let lastChatAt = 0;
  let unread = 0;
  let panelOpen = false;
  let meetEl = els.meet;
  let meetTarget = null;         // {type:'peer'|'devotee', key, name}
  let meetStamp = 0;
  let elTick = 0;
  let devoteeReplyTimer = 0;
  let ownCids = new Set();
  let lastWsTry = 0;
  let serverActiveMs = 0;        // 서버가 알려 준 활성 판정 시간(welcome.activeMs)
  const eventsLog = [];          // v3.9.0: 최근 공동 이벤트 (합동 타종 · 소원등 · 공동 발원)
  const eventSeen = new Set();
  const EVENT_LOG_MAX = 48;
  const _vec = new THREE.Vector3();
  let urlNick = null;            // ?nick= 로 이 화면만 바꾼 접속 이름
  let urlGender = null;
  /* v3.13.0 — 채팅 탭(법당 실시간 / 친구·단체방) · 접속 시점 이후 대화만 표시 */
  let chatTab = 'lobby';
  let socialUnread = 0;
  let social = null;
  let sinceTs = 0;               // 폴링 폴백: 이 시각 이후의 새 대화만 받는다

  function myUid() {
    try { const sess = loadSession(); return sess && sess.user ? (Number(sess.user.id) || 0) : 0; } catch (e) { return 0; }
  }

  const prof = () => ({
    nick: urlNick || (state && state.profile && state.profile.nickname) || t('참배객'),
    gender: (urlGender || (state && state.profile && state.profile.gender)) === 'female' ? 'female' : 'male'
  });

  /* v3.7.0 — 내 아바타 꾸미기(착용 중인 4가지). 없으면 기본 모습 */
  function myAvatar() {
    try { return avatarPayload(ctx.getAvatar ? ctx.getAvatar() : null); } catch (e) { return avatarPayload(null); }
  }
  function peerTtl() {
    return Math.max(ACTIVE_MS, serverActiveMs || 0) + PEER_GRACE_MS;
  }

  /* ───────── 말풍선 · 라벨 ───────── */
  function makeBubbleEl(text, opts = {}) {
    const el = document.createElement('div');
    el.className = 'live-bubble' + (opts.mine ? ' is-me' : '') + (opts.devotee ? ' is-devotee' : '');
    el.textContent = text;
    if (els.overlay) els.overlay.appendChild(el);
    return el;
  }

  function showBubble(kind, key, text, ms = BUBBLE_MS) {
    if (!els.overlay || !text) return;
    const existing = bubbles.find((b) => b.kind === kind && b.key === key);
    if (existing) {
      existing.text = text;
      existing.until = now() + ms;
      existing.el.textContent = text;
      return;
    }
    const el = makeBubbleEl(text, { devotee: kind === 'devotee' });
    const item = { kind, key, text, until: now() + ms, el, lift: Math.min(2.2, bubbles.length * 0.55) };
    bubbles.push(item);
    // 너무 많이 쌓이지 않게
    while (bubbles.length > 8) {
      const old = bubbles.shift();
      if (old.el) old.el.remove();
    }
  }

  function headPos(kind, key) {
    if (kind === 'self') return { x: player.x, y: player.y + 1.66, z: player.z, d: 0 };
    if (kind === 'peer') {
      const p = peers.get(key);
      if (!p) return null;
      const g = p.group.position;
      return { x: g.x, y: g.y + 1.58, z: g.z, d: Math.hypot(g.x - player.x, g.z - player.z) };
    }
    const dev = ctx.devotees && ctx.devotees();
    const found = dev && dev.list && dev.list.find((d) => d.name === key);
    if (!found || !found.group) return null;
    const g = found.group.position;
    return { x: g.x, y: g.y + 1.5, z: g.z, d: Math.hypot(g.x - player.x, g.z - player.z) };
  }

  function lay(el, pos, lift) {
    _vec.set(pos.x, pos.y + (lift || 0), pos.z).project(camera);
    if (_vec.z > 1) { el.style.opacity = '0'; return; }
    const w = window.innerWidth, h = window.innerHeight;
    el.style.left = ((_vec.x * 0.5 + 0.5) * w) + 'px';
    el.style.top = ((-_vec.y * 0.5 + 0.5) * h) + 'px';
    const s = clamp(1.12 - (pos.d || 0) * 0.018, 0.72, 1.08);
    el.style.transform = `translate(-50%, -100%) scale(${s.toFixed(3)})`;
    el.style.opacity = '1';
  }

  /* ───────── 참배객 아바타 ───────── */
  /* v3.7.0 — 상대가 꾸민 아바타(법복·가사 색·모자·소품)를 그대로 다시 그린다 */
  function swapPeerFigure(p, avatar) {
    const g = p.group;
    const pos = g.position.clone();
    const rot = g.rotation.y;
    if (scene) scene.remove(g);
    if (p.dev && p.dev.dispose) { try { p.dev.dispose(); } catch (e) { /* 무시 */ } }
    const dev = createDevotee(THREE, { gender: p.gender, avatar });
    dev.group.name = 'peer-' + p.id;
    dev.group.position.copy(pos);
    dev.group.rotation.y = rot;
    if (scene) scene.add(dev.group);
    p.dev = dev; p.group = dev.group;
    p.avatar = normalizeAvatar(avatar);
    p.avatarSig = avatarSig(p.avatar);
  }

  function addPeer(u) {
    if (!u || !u.id || (me && u.id === me.id)) return null;
    let p = peers.get(u.id);
    if (!p) {
      const dev = createDevotee(THREE, { gender: u.gender === 'female' ? 'female' : 'male', avatar: u.avatar });
      dev.group.name = 'peer-' + u.id;
      const x = Number(u.x) || 0, z = Number(u.z) || 5.4;
      dev.group.position.set(x, groundHeightAt ? groundHeightAt(x, z) : 0, z);
      dev.group.rotation.y = Number(u.rot) || 0;
      if (scene) scene.add(dev.group);

      const label = document.createElement('div');
      label.className = 'live-name';
      label.textContent = u.nick || t('참배객');
      if (els.overlay) els.overlay.appendChild(label);

      p = {
        id: u.id, nick: u.nick || t('참배객'), gender: u.gender === 'female' ? 'female' : 'male',
        avatar: normalizeAvatar(u.avatar), avatarSig: avatarSig(u.avatar),
        dev, group: dev.group, labelEl: label,
        x, z, rot: Number(u.rot) || 0,
        tx: x, tz: z, trot: Number(u.rot) || 0,
        action: null, lastSeen: now(), walkPhase: 0, walkAmt: 0, moving: 0, sitAmt: 0
      };
      peers.set(u.id, p);
      updateRosterCount();
    } else {
      if (u.nick && u.nick !== p.nick) {
        p.nick = u.nick;
        if (p.labelEl) p.labelEl.textContent = u.nick;
      }
      if (u.gender === 'female' || u.gender === 'male') p.gender = u.gender;
      if (u.avatar) {
        const sig = avatarSig(u.avatar);
        if (sig !== p.avatarSig) swapPeerFigure(p, u.avatar);
      }
      if (u.x != null) { p.tx = Number(u.x) || 0; p.tz = Number(u.z) || 0; }
      if (u.rot != null) p.trot = Number(u.rot) || 0;
      if (u.action !== undefined) p.action = u.action || null;
      // 순간이동(입장 직후 · 구역 이동 · 12지신 광장 등) 보정
      if (Math.hypot(p.tx - p.x, p.tz - p.z) > 6) {
        p.x = p.tx; p.z = p.tz;
        p.group.position.set(p.x, groundHeightAt ? groundHeightAt(p.x, p.z) : 0, p.z);
      }
      p.lastSeen = now();
    }
    return p;
  }

  function dropPeer(id) {
    const p = peers.get(id);
    if (!p) return;
    if (p.group && scene) scene.remove(p.group);
    if (p.dev && p.dev.dispose) { try { p.dev.dispose(); } catch (e) { /* 무시 */ } }
    if (p.labelEl) p.labelEl.remove();
    const b = bubbles.findIndex((x) => x.kind === 'peer' && x.key === id);
    if (b >= 0) { bubbles[b].el.remove(); bubbles.splice(b, 1); }
    peers.delete(id);
    if (meetTarget && meetTarget.type === 'peer' && meetTarget.key === id) hideMeet();
    updateRosterCount();
  }

  function updateRosterCount() {
    const n = peers.size + 1;
    if (els.count) els.count.textContent = String(n);
    if (els.who) els.who.textContent = peers.size ? t('함께 {n}명', { n: peers.size + 1 }) : t('혼자 수행 중');
  }

  /* ───────── 채팅 로그 ───────── */
  function timeLabel(ts) {
    const d = new Date(ts || now());
    if (isEn()) {
      try { return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); } catch (e) { /* 아래 기본 */ }
    }
    const h = d.getHours(), m = d.getMinutes();
    return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`;
  }

  function addLog({ nick, text, ts, mine, devotee, sys, silent, mid }) {
    if (!els.log) return;
    const row = document.createElement('div');
    row.className = 'live-msg' + (mine ? ' is-me' : '') + (devotee ? ' is-devotee' : '') + (sys ? ' is-sys' : '');
    if (mid) row.dataset.mid = String(mid);
    row.innerHTML = sys
      ? `<span class="live-msg-text">${esc(text)}</span>`
      : `<b class="live-msg-nick">${esc(nick)}</b><span class="live-msg-text">${esc(text)}</span><time class="live-msg-time">${timeLabel(ts)}</time>`;
    els.log.appendChild(row);
    while (els.log.children.length > LOG_MAX) els.log.removeChild(els.log.firstChild);
    els.log.scrollTop = els.log.scrollHeight;
    if (!(panelOpen && chatTab === 'lobby') && !mine && !sys && !silent) {
      unread += 1;
      refreshBadges();
    }
  }

  /* v3.13.0 — 채팅 바 배지: 법당 실시간 안 읽음 + 친구·단체방 안 읽음(요청·메시지) 합계 */
  function refreshBadges() {
    const total = unread + socialUnread;
    if (els.dot) {
      els.dot.hidden = total <= 0;
      els.dot.textContent = total > 9 ? '9+' : String(total);
    }
    if (els.friendsBadge) {
      els.friendsBadge.hidden = socialUnread <= 0;
      els.friendsBadge.textContent = socialUnread > 9 ? '9+' : String(socialUnread);
    }
  }

  function syncSocialVisible() {
    if (!social) return;
    try { social.setVisible(!!panelOpen && chatTab === 'friends'); } catch (e) { /* 무시 */ }
  }

  function setChatTab(tab) {
    chatTab = tab === 'friends' ? 'friends' : 'lobby';
    const isLobby = chatTab === 'lobby';
    if (els.tabLobby) {
      els.tabLobby.classList.toggle('is-on', isLobby);
      els.tabLobby.setAttribute('aria-selected', isLobby ? 'true' : 'false');
    }
    if (els.tabFriends) {
      els.tabFriends.classList.toggle('is-on', !isLobby);
      els.tabFriends.setAttribute('aria-selected', isLobby ? 'false' : 'true');
    }
    if (els.lobbyView) els.lobbyView.hidden = !isLobby;
    if (els.socialEl) els.socialEl.hidden = isLobby;
    if (els.panel) els.panel.classList.toggle('is-social', !isLobby);
    if (isLobby) {
      unread = 0;
      refreshBadges();
      if (panelOpen && els.input && window.matchMedia('(hover: hover)').matches) { try { els.input.focus(); } catch (e) { /* 무시 */ } }
    }
    syncSocialVisible();
  }

  function setPanel(open) {
    panelOpen = !!open;
    if (els.panel) els.panel.hidden = !open;
    if (els.toggle) els.toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      if (chatTab === 'lobby') unread = 0;
      refreshBadges();
      if (chatTab === 'lobby') {
        setTimeout(() => { if (els.input && window.matchMedia('(hover: hover)').matches) els.input.focus(); }, 60);
      }
      syncSocialVisible();
    } else {
      if (els.input) els.input.blur();
      syncSocialVisible();
    }
  }

  /* ───────── 네트워크 ───────── */
  function wsUrl() {
    const p = prof();
    const proto = LIVE_API.startsWith('https') ? 'wss' : 'ws';
    const host = LIVE_API.replace(/^https?:\/\//, '');
    const qs = new URLSearchParams({
      room: LIVE_ROOM, nick: p.nick, gender: p.gender,
      x: rpt(player.x, 10), z: rpt(player.z, 10),
      av: avatarQuery(ctx.getAvatar ? ctx.getAvatar() : null),
      uid: myUid()
    });
    return `${proto}://${host}/ws?${qs.toString()}`;
  }

  function connect() {
    if (typeof WebSocket === 'undefined') { startPolling(); return; }
    try {
      ws = new WebSocket(wsUrl());
    } catch (e) {
      startPolling();
      return;
    }
    const openedAt = now();
    ws.addEventListener('open', () => {
      connected = true;
      pollMode = false;
      retries = 0;
      sinceTs = now();
      if (pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
      lastSent = null;
      flushQueue();
    });
    ws.addEventListener('message', (ev) => {
      let m = null;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      handle(m);
    });
    ws.addEventListener('close', () => {
      connected = false;
      ws = null;
      if (!started) return;
      // 첫 연결이 아예 안 되면 폴링 모드로 전환
      if (now() - openedAt > 8000) retries = 0;
      retries += 1;
      if (retries >= 3) { startPolling(); return; }
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connect, Math.min(8000, 900 * retries));
    });
    ws.addEventListener('error', () => { try { ws.close(); } catch (e) { /* 무시 */ } });
  }

  function startPolling() {
    if (pollMode) return;
    pollMode = true;
    connected = false;
    if (!sinceTs) sinceTs = now();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(pollTick, 2500);
    pollTick();
  }

  async function pollTick() {
    if (!started) return;
    // 폴링 중에도 가끔 WebSocket 재연결을 시도한다(되면 실시간으로 복귀)
    if (!connected && !ws && now() - (lastWsTry || 0) > 30000) {
      lastWsTry = now();
      connect();
    }
    try {
      const p = prof();
      await fetch(`${LIVE_API}/pos?room=${LIVE_ROOM}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: me && me.id, uid: myUid(), nick: p.nick, gender: p.gender, x: rpt(player.x, 10), z: rpt(player.z, 10), rot: rpt(player.rot, 10), action: currentAction(), avatar: myAvatar() })
      }).catch(() => {});
      // v3.13.0 — since(접속 시점) 이후의 새 실시간 대화만 받는다(과거 광장 이력 없음)
      const res = await fetch(`${LIVE_API}/state?room=${LIVE_ROOM}&since=${sinceTs}`, { cache: 'no-store' });
      const js = await res.json();
      if (js && js.ok) {
        if (!me) me = { id: 'poll-' + Math.random().toString(36).slice(2, 9), nick: p.nick, gender: p.gender };
        (js.users || []).forEach((u) => addPeer(u));
        const ids = new Set((js.users || []).map((u) => u.id));
        Array.from(peers.keys()).forEach((id) => { if (!ids.has(id)) dropPeer(id); });
        const seenIds = new Set(Array.from(els.log ? els.log.children : []).map((c) => c.dataset && c.dataset.mid).filter(Boolean));
        (js.chat || []).forEach((m) => {
          if (!m || !m.ts) return;
          if (m.ts > sinceTs) sinceTs = m.ts;
          if (m.id && seenIds.has(m.id)) return;
          addLog({ nick: m.nick, text: m.text, ts: m.ts, mine: false, mid: m.id });
        });
        (js.events || []).forEach((e) => handleEvent(e, true));
      }
    } catch (e) { /* 폴링 실패는 조용히 넘어감 */ }
  }

  let outQueue = [];
  function wsSend(obj) {
    if (ws && ws.readyState === 1) {
      try { ws.send(JSON.stringify(obj)); return true; } catch (e) { /* 무시 */ }
    }
    return false;
  }
  function flushQueue() {
    if (!outQueue.length) return;
    const q = outQueue.slice();
    outQueue = [];
    q.forEach((o) => { if (!wsSend(o)) outQueue.push(o); });
  }

  function currentAction() {
    try { return (ctx.getAction && ctx.getAction()) || null; } catch (e) { return null; }
  }

  function handle(m) {
    if (!m || !m.t) return;
    if (m.t === 'welcome') {
      me = m.you || null;
      sinceTs = now();
      if (m.activeMs) serverActiveMs = Number(m.activeMs) || 0;
      (m.users || []).forEach((u) => addPeer(u));
      if (els.log) els.log.textContent = '';
      // v3.13.0 — 서버는 이제 과거 광장 대화를 내려주지 않는다(접속 이후 실시간 대화만). 구버전 호환으로 빈 배열만 처리.
      (m.chat || []).slice(-14).forEach((c) => {
        addLog({ nick: c.nick, text: c.text, ts: c.ts, mine: !!(me && c.author === me.id), silent: true, mid: c.id });
      });
      if (els.chat) els.chat.hidden = false;
      (m.events || []).forEach((e) => handleEvent(e, true));
      updateRosterCount();
      return;
    }
    if (m.t === 'ev' && m.e) {
      handleEvent(m.e);
      return;
    }
    if (m.t === 'join') {
      const p = addPeer(m.u);
      if (p) addLog({ text: t('{nick}님이 법당에 들어왔어요', { nick: p.nick }), ts: now(), sys: true });
      return;
    }
    if (m.t === 'pos' || m.t === 'hb') {
      if (m.u && m.u.id) addPeer(m.u);
      return;
    }
    if (m.t === 'chat' && m.m) {
      const c = m.m;
      // 내가 보낸 메시지는 화면에 이미 올렸다 — 서버가 되돌려 주는 것은 건너뛴다
      const isEcho = !!(c.cid && ownCids.has(c.cid)) || !!(me && c.author === me.id);
      if (c.cid) ownCids.delete(c.cid);
      if (!isEcho) {
        addLog({ nick: c.nick, text: c.text, ts: c.ts, mine: false });
        if (c.author) {
          addPeer({ id: c.author, nick: c.nick, gender: c.gender, x: c.x, z: c.z });
          showBubble('peer', c.author, c.text);
        }
      }
      return;
    }
    if (m.t === 'rename') {
      const p = peers.get(m.id);
      if (p) {
        p.nick = m.nick; if (p.labelEl) p.labelEl.textContent = m.nick;
        if (m.gender === 'female' || m.gender === 'male') p.gender = m.gender;
        if (m.avatar) { const sig = avatarSig(m.avatar); if (sig !== p.avatarSig) swapPeerFigure(p, m.avatar); }
      }
      return;
    }
    if (m.t === 'leave') { dropPeer(m.id); return; }
    if (m.t === 'err') {
      if (m.code === 'rate') toast(t('조금 천천히 보내 주세요 🙂'), 1600);
      return;
    }
  }

  /* ───────── 전송 ───────── */
  function sendChat(raw) {
    const text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, CHAT_MAX);
    if (!text) return false;
    const tNow = now();
    if (tNow - lastChatAt < COOLDOWN_MS) {
      toast(t('1초에 한 번만 보낼 수 있어요'), 1500);
      return false;
    }
    lastChatAt = tNow;

    // 내 화면에는 바로 표시(응답이 오면 cid 로 중복 제거)
    addLog({ nick: t('나'), text, ts: tNow, mine: true });
    showBubble('self', 'me', text);

    const cid = 'c' + tNow.toString(36) + Math.random().toString(36).slice(2, 6);
    ownCids.add(cid);
    if (ownCids.size > 20) ownCids = new Set(Array.from(ownCids).slice(-10));
    setTimeout(() => ownCids.delete(cid), 12000);

    const msg = { t: 'chat', text, cid };
    if (!wsSend(msg)) {
      outQueue.push(msg);
      fetch(`${LIVE_API}/chat?room=${LIVE_ROOM}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nick: prof().nick, gender: prof().gender, x: rpt(player.x, 10), z: rpt(player.z, 10), text })
      }).catch(() => {});
    }

    // 가까운 AI 도반이 있으면 잠시 뒤 덕담으로 답한다
    const dev = nearestDevotee();
    if (dev) {
      clearTimeout(devoteeReplyTimer);
      devoteeReplyTimer = setTimeout(() => {
        const line = t(rand(DEVOTEE_REPLY));
        showBubble('devotee', dev.name, line, 5200);
        addLog({ nick: t('{name} 도반', { name: t(dev.name) }), text: line, ts: now(), devotee: true });
      }, 1100 + Math.random() * 700);
    }
    return true;
  }

  /* ───────── v3.9.0 공동 이벤트 ───────── */
  /* replay=true(입장 직후 welcome · 폴링 /state)로 받은 이벤트 중 5초보다 오래된 것은
     참여자 목록(eventsLog)에만 남기고 효과·토스트·공동 공덕은 재생하지 않는다. */
  function handleEvent(e, replay) {
    if (!e || !e.id || eventSeen.has(e.id)) return;
    eventSeen.add(e.id);
    if (eventSeen.size > 200) {
      const arr = Array.from(eventSeen).slice(-120);
      eventSeen.clear(); arr.forEach((id) => eventSeen.add(id));
    }
    const rec = { id: e.id, kind: e.kind, from: e.from || null, nick: e.nick || t('참배객'), text: e.text || '', x: Number(e.x) || 0, z: Number(e.z) || 0, ts: Number(e.ts) || now(), count: Number(e.count) || 1 };
    eventsLog.push(rec);
    while (eventsLog.length > EVENT_LOG_MAX) eventsLog.shift();
    const stale = replay && (now() - rec.ts > 5000);
    if (stale) return;
    try { if (ctx.onEvent) ctx.onEvent(rec, me); } catch (err) { /* 무시 */ }
  }

  /** 최근(기본 20초) 같은 종류의 공동 이벤트 — 모달의 참여자 목록에 쓴다 */
  function recentEvents(kind, windowMs = 20000) {
    const t = now();
    return eventsLog.filter((e) => (!kind || e.kind === kind) && t - e.ts <= windowMs);
  }

  /** 공동 이벤트 보내기 — WebSocket 우선, 막혀 있으면 HTTP /ev 폴백 */
  function emitEvent(kind, payload = {}) {
    const body = {
      kind,
      text: String(payload.text == null ? '' : payload.text).slice(0, 40),
      x: rpt(payload.x != null ? payload.x : player.x, 10),
      z: rpt(payload.z != null ? payload.z : player.z, 10)
    };
    if (wsSend({ t: 'ev', ...body })) return true;
    const send = { id: me && me.id, nick: prof().nick, ...body };
    fetch(`${LIVE_API}/ev?room=${LIVE_ROOM}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(send)
    }).then((r) => r.json()).then((js) => { if (js && js.e) handleEvent(js.e); }).catch(() => {});
    return true;
  }

  /* ───────── 마주침 ───────── */
  function nearestPeer() {
    let best = null, bestD = MEET_DIST;
    peers.forEach((p) => {
      const d = Math.hypot(p.group.position.x - player.x, p.group.position.z - player.z);
      if (d < bestD) { bestD = d; best = p; }
    });
    return best ? { peer: best, d: bestD } : null;
  }

  function nearestDevotee() {
    const dev = ctx.devotees && ctx.devotees();
    if (!dev || !dev.list) return null;
    let best = null, bestD = MEET_DIST;
    dev.list.forEach((d) => {
      if (!d.group) return;
      const dd = Math.hypot(d.group.position.x - player.x, d.group.position.z - player.z);
      if (dd < bestD) { bestD = dd; best = d; }
    });
    return best ? { name: best.name, d: bestD } : null;
  }

  /* v3.4.3: 도반·참배객 안내 배너는 표시 후 10초가 지나면 자동으로 내려간다(같은 상대에게는 다시 띄우지 않고,
     새 도반에게 다가가거나 그 도반이 곁을 떠났다가 다시 오면 새로 10초간 보인다). */
  const MEET_AUTO_HIDE_MS = 10000;
  let meetShownAt = 0;
  function showMeet(html, onClick) {
    if (!meetEl) return;
    meetEl.innerHTML = html;
    meetEl.hidden = false;
    meetEl.onclick = onClick;
    meetShownAt = performance.now();
  }
  function hideMeet() {
    if (meetEl) meetEl.hidden = true;
    meetTarget = null;
  }

  function updateMeet() {
    if (!started || !els.chat || isModalOpen() || panelOpen) { hideMeet(); return; }
    if (meetEl && !meetEl.hidden && performance.now() - meetShownAt >= MEET_AUTO_HIDE_MS) meetEl.hidden = true;
    const np = nearestPeer();
    if (np) {
      const key = np.peer.id;
      const nick = np.peer.nick;
      if (!(meetTarget && meetTarget.type === 'peer' && meetTarget.key === key)) {
        meetTarget = { type: 'peer', key, name: nick };
        showMeet(`<span class="live-meet-ico" aria-hidden="true">👋</span><b>${esc(t('{nick}님과 마주쳤어요', { nick }))}</b><i>${t('인사해 보세요')}</i>`, () => {
          setPanel(true);
          toast(t('{nick}님에게 덕담을 건네 보세요', { nick }), 1800);
        });
      }
      return;
    }
    const nd = nearestDevotee();
    if (nd) {
      if (meetTarget && meetTarget.type === 'devotee' && meetTarget.key === nd.name) return;
      meetTarget = { type: 'devotee', key: nd.name, name: nd.name };
      showMeet(`<span class="live-meet-ico" aria-hidden="true">🙏</span><b>${esc(t('{name} 도반님이 곁에 있어요', { name: t(nd.name) }))}</b><i>${t('말 걸어 보세요')}</i>`, () => {
        const line = t(rand(DEVOTEE_HELLO));
        showBubble('devotee', nd.name, line, 5200);
        addLog({ nick: t('{name} 도반', { name: t(nd.name) }), text: line, ts: now(), devotee: true });
        if (!panelOpen) setPanel(true);
      });
      return;
    }
    hideMeet();
  }

  /* ───────── 매 프레임 ───────── */
  function update(dt, t) {
    if (!started) return;
    const ts = now();

    // 위치 · 자세 · 아바타 전송 (WebSocket)
    if (connected && ts - lastNet >= SEND_MS) {
      lastNet = ts;
      const action = currentAction();
      const av = myAvatar();
      const cur = { x: rpt(player.x, 10), z: rpt(player.z, 10), rot: rpt(player.rot, 10), action: action || null, av: avatarSig(av) };
      const changed = !lastSent || cur.x !== lastSent.x || cur.z !== lastSent.z || cur.rot !== lastSent.rot || cur.action !== lastSent.action || cur.av !== lastSent.av;
      if (changed) {
        wsSend({ t: 'pos', x: cur.x, z: cur.z, rot: cur.rot, action: cur.action, avatar: av });
        lastSent = cur;
      } else if (ts - (lastHb || 0) > HOLD_MS) {
        wsSend({ t: 'hb' });
        lastHb = ts;
      }
    }

    // 참배객 보간 · 자세
    peers.forEach((p) => {
      const k = 1 - Math.exp(-dt * 9);
      const px = p.x, pz = p.z;
      p.x += (p.tx - p.x) * k;
      p.z += (p.tz - p.z) * k;
      let diff = p.trot - p.rot;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.rot += diff * (1 - Math.exp(-dt * 8));

      // v3.14.8 — 앉아있기(action 'sit') 자세 보간을 먼저 구해 높이 보정(돌벤치)에도 쓴다
      p.sitAmt = (p.sitAmt || 0) + ((p.action === 'sit' ? 1 : 0) - (p.sitAmt || 0)) * Math.min(1, dt * 8);
      if (p.sitAmt < 0.001) p.sitAmt = 0;

      const y = (groundHeightAt ? groundHeightAt(p.x, p.z) : 0) + (p.sitAmt > 0.01 ? sitSeatOffsetAt(p.x, p.z) : 0);
      p.group.position.set(p.x, y, p.z);
      p.group.rotation.y = p.rot;

      const moved = Math.hypot(p.x - px, p.z - pz) / Math.max(0.0001, dt);
      p.moving = moved > 0.35 ? 1 : Math.max(0, p.moving - dt * 3);
      p.walkAmt += ((p.moving > 0.05 ? 1 : 0) - p.walkAmt) * Math.min(1, dt * 7);
      p.walkPhase += dt * (2.2 + p.moving * 6);

      const pose = { kneel: 0, fold: 0, hapj: 0, extend: 0, sit: 0, walkPhase: p.walkPhase, walkAmt: p.walkAmt, time: t };
      if (p.action === 'hapjang') { pose.hapj = 0.9; pose.walkAmt = 0; }
      else if (p.action === 'bow') { pose.kneel = 1; pose.fold = 0.9; pose.extend = 0.8; pose.hapj = 0.2; pose.walkAmt = 0; }
      if (p.sitAmt > 0 && p.action !== 'bow') { pose.sit = p.sitAmt; pose.kneel = Math.max(pose.kneel, p.sitAmt); pose.walkAmt = 0; }
      if (p.dev && p.dev.pose) p.dev.pose(pose);

      // v3.7.0: 서버의 활성 판정(30초)이 지나고 여유 시간이 더 지나야 사라진 것으로 본다
      if (ts - p.lastSeen > peerTtl()) dropPeer(p.id);
    });

    // 라벨 · 말풍선 위치
    elTick++;
    if (elTick % 2 === 0 && camera) {
      peers.forEach((p) => {
        if (!p.labelEl) return;
        const g = p.group.position;
        const d = Math.hypot(g.x - player.x, g.z - player.z);
        if (d > 18) { p.labelEl.style.opacity = '0'; return; }
        lay(p.labelEl, { x: g.x, y: g.y + 1.48, z: g.z, d }, 0);
        p.labelEl.style.opacity = d < 18 ? '1' : '0';
      });
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (ts > b.until) { b.el.remove(); bubbles.splice(i, 1); continue; }
        const pos = headPos(b.kind, b.key);
        if (!pos) { b.el.remove(); bubbles.splice(i, 1); continue; }
        lay(b.el, pos, b.lift || 0);
      }
    }

    // 마주침 배지 (초당 3회)
    if (ts - meetStamp > 330) {
      meetStamp = ts;
      updateMeet();
    }
  }

  /* ───────── 시작 · 정리 ───────── */
  function start() {
    if (started) return;
    started = true;
    applyUrlProfile();
    if (els.chat) els.chat.hidden = false;
    const promptEl = document.querySelector('#prompt');
    if (promptEl) promptEl.classList.add('prompt--above-chat');
    updateRosterCount();

    /* v3.13.0 — 친구 · 단체방 (채팅 패널 두 번째 탭) */
    if (els.socialEl && !social) {
      social = createSocial({
        el: els.socialEl,
        api: LIVE_API,
        toast,
        getAvatar: () => (ctx.getAvatar ? ctx.getAvatar() : null),
        myUid,
        onUnread: (n) => { socialUnread = Number(n) || 0; refreshBadges(); }
      });
    }
    if (els.tabLobby) els.tabLobby.addEventListener('click', () => setChatTab('lobby'));
    if (els.tabFriends) els.tabFriends.addEventListener('click', () => setChatTab('friends'));
    setChatTab(chatTab);
    refreshBadges();

    connect();

    if (els.toggle) {
      els.toggle.addEventListener('click', () => {
        setPanel(!panelOpen);
      });
    }
    if (els.close) els.close.addEventListener('click', () => setPanel(false));
    if (els.form) {
      els.form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (sendChat(els.input ? els.input.value : '')) {
          if (els.input) els.input.value = '';
          if (els.input) els.input.focus();
        }
      });
    }
    if (els.input) {
      els.input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') { els.input.blur(); setPanel(false); }
      });
      els.input.addEventListener('keyup', (e) => e.stopPropagation());
      els.input.addEventListener('keypress', (e) => e.stopPropagation());
    }

    // 닉네임 · 성별 변경을 서버에 알린다
    let lastNick = prof().nick;
    setInterval(() => {
      const p = prof();
      if (p.nick !== lastNick) {
        lastNick = p.nick;
        wsSend({ t: 'rename', nick: p.nick });
      }
    }, 2000);

    // v3.7.0 — 화면이 꺼져 있거나 앱이 뒤로 가 있어 프레임이 멈춰도, 모달을 열어 가만히 있어도
    // 4초마다 생존 신호(hb)를 꾸준히 보낸다(예전에는 document.hidden 일 때만 보내서 끊길 수 있었다)
    setInterval(() => {
      if (!started || !connected) return;
      if (wsSend({ t: 'hb' })) lastHb = now();
    }, HB_MS);

    // 휴대폰 키보드가 올라오면 채팅 바·패널을 키보드 위로 올려 입력창이 가려지지 않게
    if (window.visualViewport && els.chat) {
      const lift = () => {
        const vv = window.visualViewport;
        const hidden = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
        els.chat.style.transform = hidden > 80 ? `translateY(${-Math.min(hidden, 340)}px)` : '';
      };
      window.visualViewport.addEventListener('resize', lift);
      window.visualViewport.addEventListener('scroll', lift);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        wsSend({ t: 'pos', x: rpt(player.x, 10), z: rpt(player.z, 10), rot: rpt(player.rot, 10), action: currentAction() });
      } else if (!connected && !pollMode) {
        connect();
      }
    });
  }

  /* ?nick= · ?gender= 는 이 화면의 접속 이름만 바꾼다(저장하지 않음 · 다른 화면에 영향 없음) */
  function applyUrlProfile() {
    try {
      const p = new URLSearchParams(location.search);
      const nick = (p.get('nick') || '').trim().slice(0, 10);
      const gender = p.get('gender');
      if (nick) {
        urlNick = nick;
        const chip = document.querySelector('#profileName');
        if (chip) chip.textContent = nick;
        const bn = document.querySelector('#bubbleName');
        if (bn) bn.textContent = nick;
      }
      if (gender === 'female' || gender === 'male') urlGender = gender;
    } catch (e) { /* 무시 */ }
  }

  function resume() {
    if (!started) { start(); return; }
    if (!connected && !pollMode) connect();
  }

  function stop() {
    started = false;
    clearTimeout(reconnectTimer);
    if (pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
    if (ws) { try { ws.close(); } catch (e) { /* 무시 */ } }
    ws = null;
    connected = false;
  }

  /* v3.7.0 — 꾸미기를 바꾼 즉시 상대 화면에도 반영되도록 아바타를 다시 보낸다 */
  function refreshAvatar() {
    lastSent = null;
    lastHb = 0;
    if (!connected) return;
    const action = currentAction();
    const av = myAvatar();
    wsSend({ t: 'pos', x: rpt(player.x, 10), z: rpt(player.z, 10), rot: rpt(player.rot, 10), action: action || null, avatar: av });
    lastSent = { x: rpt(player.x, 10), z: rpt(player.z, 10), rot: rpt(player.rot, 10), action: action || null, av: avatarSig(av) };
  }

  function debug() {
    return {
      started, connected, pollMode, me,
      avatar: myAvatar(),
      serverActiveMs,
      peers: Array.from(peers.values()).map((p) => ({
        id: p.id, nick: p.nick, gender: p.gender, avatar: p.avatar,
        x: rpt(p.x, 100), z: rpt(p.z, 100), rot: rpt(p.rot, 100), action: p.action, lastSeen: p.lastSeen,
        sitAmt: +(p.sitAmt || 0).toFixed(3), y: rpt(p.group.position.y, 100),
        deco: (p.dev && p.dev.figure) ? p.dev.figure.decoNames.slice() : []
      })),
      bubbles: bubbles.map((b) => ({ kind: b.kind, key: b.key, text: b.text })),
      events: eventsLog.slice(-12).map((e) => ({ kind: e.kind, nick: e.nick, text: e.text, count: e.count, from: e.from })),
      meet: meetEl && !meetEl.hidden ? meetEl.textContent : null,
      panelOpen, unread, log: els.log ? els.log.children.length : 0,
      chatTab, socialUnread, uid: myUid(), sinceTs,
      lobbyLog: els.log ? Array.from(els.log.children).map((c) => c.textContent) : [],
      social: social ? social.debug() : null
    };
  }

  return {
    start, resume, stop, update, debug, refreshAvatar,
    sendChat, setPanel, emitEvent, recentEvents,
    openChat: () => setPanel(true),
    openFriends: () => { setPanel(true); setChatTab('friends'); },
    setChatTab, socialDebug: () => (social ? social.debug() : null),
    get social() { return social; },
    send: (text) => sendChat(text),
    greetDevotee: () => {
      const nd = nearestDevotee();
      if (!nd) return null;
      const line = t(rand(DEVOTEE_HELLO));
      showBubble('devotee', nd.name, line, 5200);
      addLog({ nick: t('{name} 도반', { name: t(nd.name) }), text: line, ts: now(), devotee: true });
      return line;
    }
  };
}
