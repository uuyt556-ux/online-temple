/* ============================================================
   용궁사 — v3.13.0 친구 · 1:1/단체방 (실시간 채팅 패널의 '친구·단체방' 탭)
   서버: Cloudflare Worker + Durable Object(SQLite)
   - 친구: 닉네임/아이디 검색 · 함께 있는 참배객(접속자) 목록 · 요청/수락/거절/삭제
   - 단체방: 친구를 골라 1:1 또는 여러 명 단체방 만들기 · 초대 · 나가기 · 메시지 송수신(폴링)
   - 방 참여자만 메시지 이력을 조회할 수 있다(서버가 403 not_member 로 막음)
   ============================================================ */

import { loadSession } from './auth.js?v=3.14.10';
import { t, isEn } from './strings.js?v=3.14.10';

const POLL_MS = 1500;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function timeLabel(ts) {
  const d = new Date(ts || Date.now());
  if (isEn()) {
    try { return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); } catch (e) { /* 아래 기본 */ }
  }
  const h = d.getHours(), m = d.getMinutes();
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`;
}

export function createSocial(ctx) {
  const { el, api, toast, myUid, onUnread } = ctx;
  if (!el) return { setVisible() {}, refresh() {}, debug() { return null; }, destroy() {} };

  let friends = { friends: [], incoming: [], outgoing: [] };
  let nearby = [];
  let groups = [];
  let view = 'list';               // list | room | new
  let activeId = null;
  let activeGroup = null;
  let messages = [];
  let lastMsgId = 0;
  let searchQ = '';
  let searchRes = [];
  let searching = false;
  let selected = new Set();
  let inviteOpen = false;
  let visible = false;
  let tickN = 0;
  let lastUnread = -1;
  let lastListSig = '';
  let newName = '';
  let leaveArmed = 0;
  let busy = false;
  let destroyed = false;

  const uidOf = () => (typeof myUid === 'function' ? myUid() : 0) || 0;
  function setRel(uid, rel) { searchRes.forEach((u) => { if (u.userId === uid) u.relation = rel; }); }

  async function call(method, path, body) {
    const sess = loadSession();
    const token = sess && sess.token;
    if (!token) return { ok: false, status: 401, error: 'unauthorized' };
    let res = null;
    try {
      res = await fetch(api + path, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: body != null ? JSON.stringify(body) : undefined,
        cache: 'no-store'
      });
    } catch (e) { return { ok: false, status: 0, error: 'network' }; }
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    return Object.assign({ ok: res.ok && data && data.ok !== false, status: res.status }, data || {});
  }

  function keepFocus(fn) {
    const a = document.activeElement;
    const inEl = a && el.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA');
    const info = inEl ? { id: a.id, val: a.value, s: a.selectionStart, e: a.selectionEnd } : null;
    fn();
    if (info && info.id) {
      const n = el.querySelector('#' + info.id);
      if (n) {
        try {
          n.focus();
          if (n.value !== info.val) n.value = info.val;
          if (n.setSelectionRange && info.s != null) n.setSelectionRange(info.s, info.e);
        } catch (e) { /* 무시 */ }
      }
    }
  }

  function computeUnread() {
    const un = (friends.incoming || []).length + groups.reduce((s, g) => s + (g.unread || 0), 0);
    if (un !== lastUnread) { lastUnread = un; if (typeof onUnread === 'function') onUnread(un); }
  }

  function dmTitle(g) {
    const me = uidOf();
    const other = (g.members || []).find((m) => m.userId !== me);
    return other ? other.nickname : (g.name || t('1:1 대화'));
  }

  /* ───────── 목록 화면 ───────── */
  function searchRowHtml(u) {
    const rel = u.relation || 'none';
    let act = '';
    if (rel === 'friends') act = `<button type="button" class="social-btn is-gold" data-act="dm" data-uid="${u.userId}">${esc(t('1:1'))}</button>`;
    else if (rel === 'outgoing') act = `<span class="social-meta">${esc(t('요청 보냄'))}</span>`;
    else if (rel === 'incoming') act = `<button type="button" class="social-btn is-gold" data-act="accept" data-uid="${u.userId}">${esc(t('수락'))}</button>`;
    else act = `<button type="button" class="social-btn is-gold" data-act="request" data-uid="${u.userId}">＋ ${esc(t('친구 요청'))}</button>`;
    return `<div class="social-row"><span class="social-ava">${esc((u.nickname || '?').slice(0, 1))}</span><span class="social-name"><b>${esc(u.nickname)}</b><small>@${esc(u.username || '')}</small></span>${act}</div>`;
  }

  function listHtml() {
    const inc = friends.incoming || [], fr = friends.friends || [], out = friends.outgoing || [];
    const meId = uidOf();
    const relSet = new Set([...fr, ...inc, ...out].map((u) => u.userId));
    const near = (nearby || []).filter((u) => u.userId !== meId && !relSet.has(u.userId));
    let h = '<div class="social-wrap">';
    if (inc.length) {
      h += `<section class="social-sec"><h4 class="social-sec-title">${esc(t('받은 친구 요청'))} <em class="social-count">${inc.length}</em></h4>`;
      inc.forEach((u) => {
        h += `<div class="social-row"><span class="social-ava">${esc((u.nickname || '?').slice(0, 1))}</span><span class="social-name"><b>${esc(u.nickname)}</b><small>${esc(t('친구 요청을 보냈어요'))}</small></span><span class="social-acts"><button type="button" class="social-btn is-gold" data-act="accept" data-uid="${u.userId}">${esc(t('수락'))}</button><button type="button" class="social-btn" data-act="remove" data-uid="${u.userId}">${esc(t('거절'))}</button></span></div>`;
      });
      h += '</section>';
    }
    h += `<section class="social-sec"><h4 class="social-sec-title">${esc(t('단체방 · 1:1 대화'))}<button type="button" class="social-btn is-gold social-new" data-act="new">＋ ${esc(t('새 단체방'))}</button></h4>`;
    if (!groups.length) h += `<p class="social-empty">${esc(t('아직 대화방이 없어요. 친구를 골라 1:1 또는 단체방을 만들어 보세요.'))}</p>`;
    groups.forEach((g) => {
      const nm = g.kind === 'dm' ? dmTitle(g) : g.name;
      const sub = g.lastMessage ? `${g.lastMessage.nick}: ${g.lastMessage.text}` : t('{n}명 참여 중', { n: g.memberCount });
      h += `<button type="button" class="social-row social-room-row" data-act="open" data-gid="${esc(g.id)}"><span class="social-ava">${g.kind === 'dm' ? '💬' : '👥'}</span><span class="social-name"><b>${esc(nm)}</b><small>${esc(sub)}</small></span>${g.unread ? `<em class="social-badge">${g.unread > 99 ? '99+' : g.unread}</em>` : `<span class="social-meta">${esc(t('{n}명', { n: g.memberCount }))}</span>`}</button>`;
    });
    h += '</section>';
    h += `<section class="social-sec"><h4 class="social-sec-title">${esc(t('내 친구'))} <em class="social-count">${fr.length}</em></h4>`;
    if (!fr.length) h += `<p class="social-empty">${esc(t('아직 친구가 없어요. 아래에서 닉네임으로 찾거나 함께 있는 참배객에게 요청해 보세요.'))}</p>`;
    fr.forEach((u) => {
      h += `<div class="social-row"><span class="social-ava">${esc((u.nickname || '?').slice(0, 1))}</span><span class="social-name"><b>${esc(u.nickname)}</b><small>@${esc(u.username || '')}</small></span><span class="social-acts"><button type="button" class="social-btn is-gold" data-act="dm" data-uid="${u.userId}">${esc(t('1:1'))}</button><button type="button" class="social-btn" data-act="remove" data-uid="${u.userId}">${esc(t('삭제'))}</button></span></div>`;
    });
    if (out.length) {
      h += `<p class="social-sub">${esc(t('보낸 요청'))} · ${out.length}</p>`;
      out.forEach((u) => {
        h += `<div class="social-row is-dim"><span class="social-ava">${esc((u.nickname || '?').slice(0, 1))}</span><span class="social-name"><b>${esc(u.nickname)}</b><small>${esc(t('수락을 기다리는 중'))}</small></span><button type="button" class="social-btn" data-act="remove" data-uid="${u.userId}">${esc(t('취소'))}</button></div>`;
      });
    }
    h += '</section>';
    h += `<section class="social-sec"><h4 class="social-sec-title">${esc(t('함께 있는 참배객'))} <em class="social-count">${near.length}</em></h4>`;
    if (!near.length) h += `<p class="social-empty">${esc(t('지금 함께 접속한 참배객이 없어요.'))}</p>`;
    near.forEach((u) => {
      h += `<div class="social-row"><span class="social-ava">${esc((u.nickname || '?').slice(0, 1))}</span><span class="social-name"><b>${esc(u.nickname)}</b><small>${esc(t('지금 접속 중'))}</small></span><button type="button" class="social-btn is-gold" data-act="request" data-uid="${u.userId}">＋ ${esc(t('친구 추가'))}</button></div>`;
    });
    h += '</section>';
    h += `<section class="social-sec"><h4 class="social-sec-title">${esc(t('친구 찾기'))}</h4>
      <form class="social-search" id="socialSearchForm"><input id="socialSearchInput" class="social-input" type="text" maxlength="24" placeholder="${esc(t('닉네임 또는 아이디 검색'))}" value="${esc(searchQ)}" autocomplete="off"><button type="submit" class="social-btn is-gold">${esc(t('검색'))}</button></form>`;
    if (searchRes.length) h += searchRes.map(searchRowHtml).join('');
    else if (searching) h += `<p class="social-empty">${esc(t('찾는 중…'))}</p>`;
    else if (searchQ) h += `<p class="social-empty">${esc(t('검색 결과가 없어요.'))}</p>`;
    h += '</section></div>';
    return h;
  }

  function listSig() {
    return JSON.stringify({ f: friends, g: groups.map((x) => [x.id, x.name, x.kind, x.memberCount, x.unread, x.lastMessage && x.lastMessage.id]), n: nearby.map((u) => u.userId), q: searchQ, r: searching ? 's' : searchRes.map((u) => [u.userId, u.relation]) });
  }

  function paintList(force) {
    const sig = listSig();
    if (!force && sig === lastListSig) return;
    lastListSig = sig;
    keepFocus(() => { el.innerHTML = listHtml(); });
  }

  /* ───────── 방 화면 ───────── */
  function roomHeadHtml() {
    const g = activeGroup || { id: activeId, name: '', memberCount: 0, members: [] };
    const nm = g.kind === 'dm' ? dmTitle(g) : g.name;
    const memNames = (g.members || []).map((m) => m.nickname).join(', ');
    const others = (friends.friends || []).filter((f) => !(g.members || []).some((m) => m.userId === f.userId));
    return `<button type="button" class="social-btn social-back" data-act="back" aria-label="${esc(t('목록으로'))}">‹</button>
      <span class="social-room-title"><b>${esc(nm)}</b><small>${esc(t('{n}명', { n: g.memberCount || (g.members || []).length }))}${memNames ? ' · ' + esc(memNames) : ''}</small></span>
      <button type="button" class="social-btn" data-act="invite-toggle">＋ ${esc(t('초대'))}</button>
      <button type="button" class="social-btn is-danger" data-act="leave">${leaveArmed ? esc(t('한 번 더 누르면 나가요')) : esc(t('나가기'))}</button>
      ${inviteOpen ? `<div class="social-invite"><p class="social-sub">${esc(t('초대할 친구를 고르세요'))}</p><div class="social-invite-list">${others.length ? others.map((f) => `<button type="button" class="social-btn" data-act="invite" data-uid="${f.userId}">＋ ${esc(f.nickname)}</button>`).join('') : `<span class="social-empty">${esc(t('초대할 수 있는 친구가 없어요.'))}</span>`}</div></div>` : ''}`;
  }
  function logHtml() {
    if (!messages.length) return `<p class="social-empty">${esc(t('첫 메시지를 보내 대화를 시작해 보세요.'))}</p>`;
    return messages.map((m) => `<div class="live-msg${m.mine ? ' is-me' : ''}"><b class="live-msg-nick">${esc(m.mine ? t('나') : m.nick)}</b><span class="live-msg-text">${esc(m.text)}</span><time class="live-msg-time">${timeLabel(m.ts)}</time></div>`).join('');
  }
  function paintLog() {
    const box = el.querySelector('#socialLog');
    if (!box) return;
    box.innerHTML = logHtml();
    box.scrollTop = box.scrollHeight;
  }
  function paintRoomHead() {
    const head = el.querySelector('#socialRoomHead');
    if (head) head.innerHTML = roomHeadHtml();
  }
  function roomHtml() {
    return `<div class="social-room">
      <div id="socialRoomHead" class="social-room-head">${roomHeadHtml()}</div>
      <div id="socialLog" class="social-log" role="log" aria-live="polite">${logHtml()}</div>
      <form id="socialForm" class="live-chat-form social-form">
        <input id="socialInput" class="live-chat-input" type="text" maxlength="200" placeholder="${esc(t('메시지를 입력하세요 (200자)'))}" autocomplete="off" enterkeyhint="send">
        <button type="submit" class="live-chat-send" aria-label="${esc(t('보내기'))}">↑</button>
      </form>
    </div>`;
  }
  function paintRoom() {
    leaveArmed = 0;
    el.innerHTML = roomHtml();
    const box = el.querySelector('#socialLog');
    if (box) box.scrollTop = box.scrollHeight;
  }

  /* ───────── 새 단체방 화면 ───────── */
  function newHtml() {
    const fr = friends.friends || [];
    return `<div class="social-newview">
      <div class="social-room-head"><button type="button" class="social-btn social-back" data-act="back" aria-label="${esc(t('목록으로'))}">‹</button><span class="social-room-title"><b>${esc(t('새 단체방 만들기'))}</b><small>${esc(t('친구를 고르세요 — 1명은 1:1, 2명 이상은 단체방'))}</small></span></div>
      <input id="socialNewName" class="social-input social-new-name" type="text" maxlength="30" placeholder="${esc(t('방 이름 (비워 두면 자동으로 정해져요)'))}" value="${esc(newName)}" autocomplete="off">
      <div class="social-pick">${fr.length ? fr.map((f) => `<label class="social-pick-row${selected.has(f.userId) ? ' is-on' : ''}"><input type="checkbox" data-pick="${f.userId}" ${selected.has(f.userId) ? 'checked' : ''}><span class="social-ava">${esc((f.nickname || '?').slice(0, 1))}</span><b>${esc(f.nickname)}</b></label>`).join('') : `<p class="social-empty">${esc(t('먼저 친구를 추가해 주세요.'))}</p>`}</div>
      <button type="button" class="btn btn-gold btn-block social-create" data-act="create" ${selected.size ? '' : 'disabled'}>${esc(selected.size === 1 ? t('1:1 대화 시작') : t('단체방 만들기 ({n}명)', { n: selected.size }))}</button>
    </div>`;
  }
  function paintNew() {
    keepFocus(() => { el.innerHTML = newHtml(); });
  }

  /* ───────── 데이터 ───────── */
  async function refresh(force) {
    if (destroyed) return;
    const [f, g, n] = await Promise.all([call('GET', '/api/friends'), call('GET', '/api/groups'), call('GET', '/api/friends/nearby')]);
    if (destroyed) return;
    if (f.ok) friends = { friends: f.friends || [], incoming: f.incoming || [], outgoing: f.outgoing || [] };
    if (g.ok) groups = g.groups || [];
    if (n.ok) nearby = n.users || [];
    computeUnread();
    if (view === 'list') paintList(!!force);
    else if (view === 'room') {
      const gn = groups.find((x) => x.id === activeId);
      if (gn) {
        const mine = gn.members && gn.members.some((m) => m.userId === uidOf());
        if (!mine && !activeGroup) { /* 아직 로딩 전 */ }
        else if (JSON.stringify(gn.members) !== JSON.stringify(activeGroup && activeGroup.members)) { activeGroup = gn; paintRoomHead(); }
      }
      if (inviteOpen && force) paintRoomHead();
    } else if (view === 'new' && force) paintNew();
  }

  async function openRoom(gid) {
    view = 'room'; activeId = gid; inviteOpen = false; leaveArmed = 0; messages = []; lastMsgId = 0;
    const res = await call('GET', '/api/groups/' + encodeURIComponent(gid) + '/messages');
    if (view !== 'room' || activeId !== gid) return;
    if (!res.ok) { toast(t('대화방을 열 수 없어요')); view = 'list'; activeId = null; lastListSig = ''; refresh(true); return; }
    messages = res.messages || [];
    lastMsgId = messages.length ? messages[messages.length - 1].id : 0;
    activeGroup = res.group || groups.find((x) => x.id === gid) || null;
    groups.forEach((g) => { if (g.id === gid) g.unread = 0; });
    computeUnread();
    paintRoom();
    markRead();
    const inp = el.querySelector('#socialInput');
    if (inp && window.matchMedia('(hover: hover)').matches) setTimeout(() => { try { inp.focus(); } catch (e) { /* 무시 */ } }, 60);
  }

  async function pollMessages() {
    if (!activeId || busy) return;
    const gid = activeId;
    const res = await call('GET', '/api/groups/' + encodeURIComponent(gid) + '/messages?after=' + lastMsgId);
    if (view !== 'room' || activeId !== gid) return;
    if (!res.ok) {
      if (res.status === 403 || res.status === 404) { toast(t('이 대화방에 참여할 수 없어요')); view = 'list'; activeId = null; activeGroup = null; lastListSig = ''; refresh(true); }
      return;
    }
    if (res.group) {
      const prev = JSON.stringify(activeGroup && { m: activeGroup.members, n: activeGroup.name, c: activeGroup.memberCount });
      activeGroup = res.group;
      const next = JSON.stringify({ m: activeGroup.members, n: activeGroup.name, c: activeGroup.memberCount });
      if (prev !== next) paintRoomHead();
    }
    const fresh = (res.messages || []).filter((m) => m.id > lastMsgId);
    if (fresh.length) {
      fresh.forEach((m) => messages.push(m));
      lastMsgId = fresh[fresh.length - 1].id;
      if (messages.length > 300) messages = messages.slice(-300);
      paintLog();
      markRead();
    }
  }

  function markRead() {
    if (!activeId || !lastMsgId) return;
    call('POST', '/api/groups/' + encodeURIComponent(activeId) + '/read', { lastId: lastMsgId }).catch(() => {});
  }

  async function sendMessage(raw) {
    const text = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!text || !activeId || busy) return false;
    busy = true;
    const gid = activeId;
    const res = await call('POST', '/api/groups/' + encodeURIComponent(gid) + '/messages', { text });
    busy = false;
    if (!res.ok) {
      toast(res.error === 'rate' ? t('조금 천천히 보내 주세요 🙂') : t('메시지를 보내지 못했어요'));
      return false;
    }
    const m = res.message || null;
    if (m && view === 'room' && activeId === gid && !messages.some((x) => x.id === m.id)) {
      m.mine = true; messages.push(m); lastMsgId = Math.max(lastMsgId, m.id);
      paintLog(); markRead();
    }
    return true;
  }

  async function doSearch(q) {
    searchQ = String(q == null ? '' : q).trim().slice(0, 24);
    if (!searchQ) { searchRes = []; searching = false; paintList(true); return; }
    searching = true; paintList(true);
    const res = await call('GET', '/api/friends/search?q=' + encodeURIComponent(searchQ));
    searching = false;
    searchRes = res.ok ? (res.results || []) : [];
    paintList(true);
  }

  /* ───────── 동작 ───────── */
  async function act(a, target) {
    const uid = () => Number(target.dataset.uid) || 0;
    if (a === 'new') { view = 'new'; selected = new Set(); newName = ''; paintNew(); return; }
    if (a === 'back') { view = 'list'; activeId = null; activeGroup = null; inviteOpen = false; lastListSig = ''; refresh(true); return; }
    if (a === 'open') { openRoom(target.dataset.gid); return; }
    if (a === 'dm') {
      const r = await call('POST', '/api/groups', { memberIds: [uid()] });
      if (r.ok && r.group) openRoom(r.group.id); else toast(t('대화방을 만들지 못했어요'));
      return;
    }
    if (a === 'request') {
      const r = await call('POST', '/api/friends/request', { userId: uid() });
      if (r.ok) { setRel(uid(), r.status === 'friends' ? 'friends' : 'outgoing'); toast(r.status === 'friends' ? t('이제 친구예요!') : t('친구 요청을 보냈어요')); }
      else toast(t('친구 요청을 보내지 못했어요'));
      refresh(true); return;
    }
    if (a === 'accept') {
      const r = await call('POST', '/api/friends/accept', { userId: uid() });
      if (r.ok) { setRel(uid(), 'friends'); toast(t('이제 친구예요!')); } else toast(t('수락하지 못했어요'));
      refresh(true); return;
    }
    if (a === 'remove') {
      const r = await call('POST', '/api/friends/remove', { userId: uid() });
      if (r.ok) { setRel(uid(), 'none'); toast(t('정리했어요')); }
      refresh(true); return;
    }
    if (a === 'invite-toggle') { inviteOpen = !inviteOpen; paintRoomHead(); return; }
    if (a === 'invite') {
      const r = await call('POST', '/api/groups/' + encodeURIComponent(activeId) + '/invite', { userId: uid() });
      if (r.ok && r.group) { activeGroup = r.group; toast(t('친구를 초대했어요')); } else toast(t('초대하지 못했어요'));
      paintRoomHead(); return;
    }
    if (a === 'leave') {
      const nowTs = Date.now();
      if (!leaveArmed || nowTs - leaveArmed > 3500) { leaveArmed = nowTs; paintRoomHead(); setTimeout(() => { if (leaveArmed && Date.now() - leaveArmed >= 3400) { leaveArmed = 0; if (view === 'room') paintRoomHead(); } }, 3600); return; }
      leaveArmed = 0;
      const gid = activeId;
      const r = await call('POST', '/api/groups/' + encodeURIComponent(gid) + '/leave');
      if (r.ok) toast(t('대화방에서 나왔어요'));
      view = 'list'; activeId = null; activeGroup = null; messages = []; lastMsgId = 0; inviteOpen = false; lastListSig = '';
      refresh(true); return;
    }
    if (a === 'create') {
      if (!selected.size) return;
      const r = await call('POST', '/api/groups', { name: newName, memberIds: Array.from(selected) });
      if (r.ok && r.group) { newName = ''; selected = new Set(); openRoom(r.group.id); }
      else toast(t('대화방을 만들지 못했어요'));
      return;
    }
  }

  /* ───────── 이벤트 (위임) ───────── */
  el.addEventListener('click', (e) => {
    const tgt = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!tgt || !el.contains(tgt)) return;
    if (tgt.disabled) return;
    act(tgt.dataset.act, tgt);
  });
  el.addEventListener('input', (e) => {
    const tg = e.target;
    if (!tg) return;
    if (tg.id === 'socialSearchInput') searchQ = tg.value;
    else if (tg.id === 'socialNewName') newName = tg.value;
  });
  el.addEventListener('change', (e) => {
    const tg = e.target;
    if (!tg || tg.dataset.pick == null) return;
    const id = Number(tg.dataset.pick) || 0;
    if (tg.checked) selected.add(id); else selected.delete(id);
    paintNew();
  });
  el.addEventListener('submit', async (e) => {
    const form = e.target;
    if (!form || !form.id) return;
    e.preventDefault();
    if (form.id === 'socialSearchForm') {
      const inp = el.querySelector('#socialSearchInput');
      doSearch(inp ? inp.value : searchQ);
    } else if (form.id === 'socialForm') {
      const inp = el.querySelector('#socialInput');
      const v = inp ? inp.value : '';
      if (!v.trim()) return;
      const ok = await sendMessage(v);
      if (ok && inp) { inp.value = ''; try { inp.focus(); } catch (err) { /* 무시 */ } }
    }
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && e.target && (e.target.id === 'socialInput' || e.target.id === 'socialSearchInput' || e.target.id === 'socialNewName')) {
      e.stopPropagation();
      e.target.blur();
    }
  });

  /* ───────── 폴링 ───────── */
  const timer = setInterval(() => {
    if (destroyed) return;
    tickN += 1;
    if (visible) {
      if (view === 'room' && activeId) pollMessages();
      if (tickN % 2 === 0) refresh(false);
    } else if (tickN % 4 === 0) {
      // 패널을 닫아 두어도 가끔 목록을 새로 받아 친구 요청 · 새 메시지 배지를 띄운다
      refresh(false);
    }
  }, POLL_MS);

  function setVisible(v) {
    visible = !!v;
    if (visible) { lastListSig = ''; refresh(true); }
  }

  function debug() {
    return {
      view, activeId, visible,
      friends: (friends.friends || []).map((u) => ({ userId: u.userId, nickname: u.nickname })),
      incoming: (friends.incoming || []).map((u) => ({ userId: u.userId, nickname: u.nickname })),
      outgoing: (friends.outgoing || []).map((u) => ({ userId: u.userId, nickname: u.nickname })),
      groups: groups.map((g) => ({ id: g.id, name: g.name, kind: g.kind, memberCount: g.memberCount, unread: g.unread, members: (g.members || []).map((m) => m.nickname), lastMessage: g.lastMessage ? { id: g.lastMessage.id, text: g.lastMessage.text, nick: g.lastMessage.nick } : null })),
      activeGroup: activeGroup ? { id: activeGroup.id, name: activeGroup.name, kind: activeGroup.kind, memberCount: activeGroup.memberCount, members: (activeGroup.members || []).map((m) => m.nickname) } : null,
      messages: messages.map((m) => ({ id: m.id, nick: m.nick, text: m.text, mine: !!m.mine })),
      nearby: nearby.map((u) => ({ userId: u.userId, nickname: u.nickname })),
      searchQ, searchRes: searchRes.map((u) => ({ userId: u.userId, nickname: u.nickname, relation: u.relation })),
      selected: Array.from(selected)
    };
  }

  function destroy() { destroyed = true; clearInterval(timer); }

  return { setVisible, refresh, debug, destroy, openRoom, sendMessage, doSearch, act: (a, uid) => act(a, { dataset: { uid: String(uid || 0) } }) };
}
