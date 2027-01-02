/* ============================================================
   용궁사 — v3.17.0 리텐션 업데이트 + v3.17.1 하루미션 완료 이벤트 모션 (js/ritual.js)
   · 매일 1분 '범종 3타 & 오늘의 법구' 연속 접속(스트릭) 보상
     - 3일 연속: 힐링 사운드 '파도 + 풍경소리' 해금
     - 7일 연속: 한정 '황금 연등' 스킨/프레임 해금
   · 7일 완성 '소원등 키우기' (작은 촛불 → 연꽃등 → 빛나는 오색등 → 만월 소원등)
     + 소원 성취 부적 카드 (Canvas 2D 1080×1350 PNG · 저장 · 공유)
   · v3.17.1 완료 이벤트 모션 (모달 위 경량 DOM/CSS 오버레이 · 3D 오브젝트·PointLight 추가 0)
     - 오늘의 수행 3타 완료: 도장형 '수행 완료! · 공덕 +30' 쿵! · 금빛 파문 2겹 · 꽃잎·반짝이 28
       · 연속 접속 배지 펄스 + 3일/7일 해금 골드 배지 · 탭하면 즉시 닫힘
     - 7일 소원등 1~6일차 불 밝히기: 스탬프 칸 금빛 원형 도장 쿵! · 소원등 불꽃·후광 확대
       · 위로 오르는 꽃잎·빛 입자 22 · 'N일 차 불을 밝혔어요!' 배지 팝인
     - prefers-reduced-motion 존중 · 한/영 · 음소거(Sfx.enabled) 존중
   저장: localStorage onlineTemple.v1 (state.ritual · state.wishLamp)
   날짜 기준: 한국 표준시(Asia/Seoul) YYYY-MM-DD
   ============================================================ */

import { T, fmt, isEn, getLocale } from './strings.js?v=3.18.3';

export const RITUAL_MERIT = 30;       // 하루 1회 일일 수행 공덕
export const WISH_DONE_MERIT = 100;   // 7일 소원등 완주 보너스 공덕
export const WISH_MAX_LEN = 40;
export const STREAK_SOUND_DAYS = 3;
export const STREAK_GOLD_DAYS = 7;

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

/* ───────────── Asia/Seoul 날짜 도우미 (YYYY-MM-DD) ───────────── */
const KST = 'Asia/Seoul';
export function kstDayKey(d = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: KST, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
    const g = (k) => (parts.find((p) => p.type === k) || {}).value || '';
    const out = `${g('year')}-${g('month')}-${g('day')}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch (e) { /* 아래 대체 계산 */ }
  // Intl 미지원 환경: UTC + 9시간
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return `${k.getUTCFullYear()}-${String(k.getUTCMonth() + 1).padStart(2, '0')}-${String(k.getUTCDate()).padStart(2, '0')}`;
}
export function kstShiftDay(day, delta) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
  if (!m) return '';
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) + delta * 86400000;
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
export function dayDot(day) { return String(day || '').replace(/-/g, '.'); }
function dayParts(day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
  return m ? { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]) } : null;
}
/** 화면용 날짜 (KO: 2026년 12월 30일 · EN: Dec 30, 2026) */
export function dayLabel(day) {
  const p = dayParts(day); if (!p) return day || '';
  if (isEn()) {
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${M[p.mo - 1]} ${p.d}, ${p.y}`;
  }
  return `${p.y}년 ${p.mo}월 ${p.d}일`;
}
/** 카드 머리글용 짧은 날짜 (KO: 12월 30일 · EN: Dec 30) */
function dayShort(day) {
  const p = dayParts(day); if (!p) return day || '';
  if (isEn()) {
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${M[p.mo - 1]} ${p.d}`;
  }
  return `${p.mo}월 ${p.d}일`;
}

/* ───────────── 오늘의 법구 카드 (날짜로 결정 · 12종) ───────────── */
export function ritualCardIndex(day) {
  let h = 0;
  const s = String(day || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
  return h % 12;
}

/* ───────────── 7일 소원등 진화 단계 ───────────── */
export function wishStage(day) {
  const d = Math.max(1, Math.min(7, Number(day) || 1));
  if (d >= 7) return { key: 'fullmoon', step: 4, ico: '🌕', nameKey: 'stageFullMoon' };
  if (d >= 5) return { key: 'fivecolor', step: 3, ico: '🏮', nameKey: 'stageFive' };
  if (d >= 3) return { key: 'lotus', step: 2, ico: '🪷', nameKey: 'stageLotus' };
  return { key: 'candle', step: 1, ico: '🕯️', nameKey: 'stageCandle' };
}
export function nextHintKey(day) {
  const d = Math.max(1, Math.min(7, Number(day) || 1));
  if (d >= 7) return null;
  return `wishNext${d}`;
}
/** 화면에 보여 줄 현재 연속 일수 (오늘 또는 어제까지 이어진 기록만) */
export function currentStreak(r, today) {
  const rr = r || {};
  if (rr.lastDay === today) return rr.streak || 0;
  if (rr.lastDay === kstShiftDay(today, -1)) return rr.streak || 0;
  return 0;
}

/* ============================================================
   initRitual(deps)
   deps: { state, save, addMerit, updateHud, toast, vibrate, Sfx, openModal, closeModal, playAscension }
   ============================================================ */
export function initRitual(deps) {
  const state = deps.state;
  const R0 = () => T().ritual;
  if (!state.ritual) {
    state.ritual = { lastDay: '', streak: 0, best: 0, total: 0, bellDay: '', taps: 0, instrument: 'bell', cardDay: '', cardIdx: 0, sound3: false, gold7: false, healSound: false };
  }
  if (!state.wishLamp) state.wishLamp = { active: null, history: [], round: 0 };
  if (!Array.isArray(state.wishLamp.history)) state.wishLamp.history = [];

  const ui = { tab: 'daily', wishStarting: false, talismanEntry: null, busy: false, lastTapFx: 0, burstWishDay: 0, burstTimer: 0 };
  const stats = { tapsTotal: 0, dailyDone: 0, wishLights: 0, wishCompleted: 0, talismanShown: 0, downloads: 0, shares: 0, healToggles: 0 };

  /* ───────────── 상태 도우미 ───────────── */
  const todayKey = () => kstDayKey();
  const scrollBodyTop = () => { const el = document.querySelector('#ritualModal .ritual-body'); if (el) el.scrollTop = 0; };
  const isDailyDone = () => state.ritual.lastDay === todayKey();
  const tapsToday = () => (state.ritual.bellDay === todayKey() ? Math.max(0, Math.min(3, state.ritual.taps || 0)) : 0);
  const activeWish = () => (state.wishLamp.active && typeof state.wishLamp.active === 'object') ? state.wishLamp.active : null;
  function wishNeedsAttention() {
    const a = activeWish();
    return !!(a && !a.doneDay && a.lastDay !== todayKey());
  }
  function defaultTab() {
    if (!isDailyDone()) return 'daily';
    if (wishNeedsAttention()) return 'wish';
    return 'daily';
  }

  /* ───────────── v3.17.1 완료 이벤트 모션 (모달 위 경량 DOM/CSS 오버레이) ─────────────
     · 새 3D 라이트·오브젝트 0 — #ritualModal 위에만 붙는 HTML/CSS 오버레이(가볍게 페이드아웃)
     · 탭하면 즉시 닫힘 · prefers-reduced-motion 이면 움직임 없이 짧은 배지 · 자동으로 사라진 뒤 법구 카드/소원등이 그대로 보인다 */
  const FX_DAILY_MS = 2080, FX_WISH_MS = 1900, FX_REDUCED_MS = 1400, FX_LEAVE_MS = 300;
  const fx = { el: null, mode: '', active: false, seq: 0, timer: 0, outTimer: 0, hold: false };
  const isModalVisible = () => { const el = document.getElementById('ritualModal'); return !!(el && !el.hidden); };

  function fxReduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  function ensureFx() {
    if (fx.el && fx.el.isConnected) return fx.el;
    const modal = document.getElementById('ritualModal');
    if (!modal) return null;
    let el = document.getElementById('ritualFx');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ritualFx';
      el.className = 'ritual-fx';
      el.hidden = true;
      el.setAttribute('aria-hidden', 'true');
      el.addEventListener('pointerdown', (ev) => { try { ev.preventDefault(); } catch (e) { /* 무시 */ } fxDismiss(); });
      modal.appendChild(el);
    }
    fx.el = el;
    return el;
  }

  function fxCleanup() {
    clearTimeout(fx.timer); clearTimeout(fx.outTimer);
    fx.timer = 0; fx.outTimer = 0;
    fx.active = false; fx.mode = '';
    const el = fx.el;
    if (!el) return;
    el.hidden = true;
    el.className = 'ritual-fx';
    el.removeAttribute('data-mode');
    el.style.removeProperty('--ox'); el.style.removeProperty('--oy'); el.style.removeProperty('--by');
    el.innerHTML = '';
  }

  function fxLeave() {
    if (fx.hold && fx.active) return;               // v3.17.1 검증용 — 지정한 순간에 모션을 멈춰 둔다
    const el = fx.el;
    clearTimeout(fx.timer); fx.timer = 0;
    if (!el || el.hidden) { fxCleanup(); return; }
    if (fxReduced()) { fxCleanup(); return; }
    if (!el.classList.contains('is-leaving')) el.classList.add('is-leaving');
    fx.outTimer = setTimeout(fxCleanup, FX_LEAVE_MS);
  }

  /** 탭하면 즉시 닫기 (자동 페이드아웃 전이라도) */
  function fxDismiss() {
    if (!fx.active) return;
    const el = fx.el;
    if (!el || el.hidden) { fxCleanup(); return; }
    if (el.classList.contains('is-leaving')) return;
    if (fxReduced()) { fxCleanup(); return; }
    clearTimeout(fx.timer); fx.timer = 0;
    el.classList.add('is-leaving');
    fx.outTimer = setTimeout(fxCleanup, 190);
  }

  function fxBegin(mode) {
    const el = ensureFx();
    if (!el) return null;
    clearTimeout(fx.timer); clearTimeout(fx.outTimer);
    fx.timer = 0; fx.outTimer = 0;
    el.hidden = false;
    el.className = 'ritual-fx is-show';
    el.setAttribute('data-mode', mode);
    el.innerHTML = '';
    el.style.removeProperty('--ox'); el.style.removeProperty('--oy'); el.style.removeProperty('--by');
    fx.el = el; fx.mode = mode; fx.active = true; fx.seq += 1;
    return el;
  }

  /** 검증용 — 완료 모션을 지정한 순간에 멈춰 둔다(놓으면 이어서 자연스럽게 사라짐) */
  function fxSetHold(on) {
    fx.hold = !!on;
    if (!fx.hold && fx.active && fx.el && !fx.el.classList.contains('is-leaving')) {
      clearTimeout(fx.timer);
      fx.timer = setTimeout(fxLeave, 80);
    }
    return fx.hold;
  }

  function fxNode(tag, cls) { const n = document.createElement(tag); if (cls) n.className = cls; return n; }

  /** 금빛 동심원 파문 2겹 — 출발점(--ox, --oy)에서 퍼진다 */
  function fxRings() {
    const o = fxNode('div', 'rfx-origin');
    o.appendChild(fxNode('span', 'rfx-ring rfx-ring--1'));
    o.appendChild(fxNode('span', 'rfx-ring rfx-ring--2'));
    return o;
  }

  /** 연꽃잎 · 금빛 반짝이 입자 — daily 28개(꽃잎 12 + 반짝이 16) / wish 22개(꽃잎 8 + 빛입자 14) */
  function fxParticles(mode, w, h) {
    const parts = fxNode('div', 'rfx-parts');
    if (fxReduced()) return parts;
    const rand = (a, b) => a + Math.random() * (b - a);
    if (mode === 'daily') {
      const N = 28, petals = 12, R = Math.max(110, Math.min(w, h) * 0.42);
      for (let i = 0; i < N; i++) {
        const isPetal = i < petals;
        const ang = (i / N) * Math.PI * 2 + rand(-0.18, 0.18);
        const dist = R * (isPetal ? rand(0.55, 1.0) : rand(0.35, 1.05));
        const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - (isPetal ? 0 : 8);
        const p = fxNode('i', `rfx-p ${isPetal ? ('rfx-petal' + (i % 3 === 0 ? ' rfx-petal--gold' : '')) : 'rfx-spark'}`);
        p.style.cssText = `--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;--rot:${Math.round(rand(-220, 220))}deg;--t:${Math.round(rand(0, 140))}ms;--dur:${rand(1.15, 1.4).toFixed(2)}s`;
        p.appendChild(fxNode('b')); parts.appendChild(p);
      }
    } else {
      const N = 22, petals = 8;
      for (let i = 0; i < N; i++) {
        const isPetal = i < petals;
        const dx = (isPetal ? rand(-64, 64) : rand(-92, 92));
        const dy = -(isPetal ? rand(78, 168) : rand(60, 190));
        const p = fxNode('i', `rfx-p ${isPetal ? ('rfx-petal' + (i % 2 ? ' rfx-petal--gold' : '')) : 'rfx-spark'}`);
        p.style.cssText = `--dx:${dx.toFixed(1)}px;--dy:${dy.toFixed(1)}px;--rot:${Math.round(rand(-160, 160))}deg;--t:${Math.round(rand(60, 420))}ms;--dur:${rand(1.0, 1.35).toFixed(2)}s`;
        p.appendChild(fxNode('b')); parts.appendChild(p);
      }
    }
    return parts;
  }

  function fxChime(delayMs, fn) { setTimeout(() => { try { fn(); } catch (e) { /* 무시 */ } }, delayMs); }

  /** ① 오늘의 수행(범종/목탁 3타) 완료 이벤트 모션 */
  function playDailyFx(opts = {}) {
    if (!isModalVisible()) return false;
    const R = R0();
    const reduce = fxReduced();
    const el = fxBegin('daily');
    if (!el) return false;
    const w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
    el.style.setProperty('--ox', Math.round(w / 2) + 'px'); el.style.setProperty('--oy', Math.round(h / 2) + 'px');
    if (reduce) el.classList.add('is-reduced');
    el.appendChild(fxNode('div', 'rfx-scrim'));
    if (!reduce) el.appendChild(fxRings());
    el.appendChild(fxParticles('daily', w, h));

    const n = Math.max(1, Number(opts.streak) || 1);
    const pills = [`<span class="rfx-pill rfx-pill--streak">${esc(fmt(R.fxStreakPill, { n }))}</span>`];
    if (opts.newUnlock3) pills.push(`<span class="rfx-pill rfx-pill--unlock rfx-pill--u3">${esc(R.fxUnlock3)}</span>`);
    if (opts.newUnlock7) pills.push(`<span class="rfx-pill rfx-pill--unlock rfx-pill--u7">${esc(R.fxUnlock7)}</span>`);
    const center = fxNode('div', 'rfx-center');
    center.innerHTML = `
      <div class="rfx-stamp">
        <span class="rfx-stamp-ring" aria-hidden="true"></span>
        <strong class="rfx-stamp-title">${esc(R.fxDoneTitle)}</strong>
        <span class="rfx-stamp-merit">${esc(fmt(R.fxDoneMerit, { n: RITUAL_MERIT }))}</span>
      </div>
      <div class="rfx-pills">${pills.join('')}</div>`;
    el.appendChild(center);
    fx.timer = setTimeout(fxLeave, reduce ? FX_REDUCED_MS : FX_DAILY_MS);
    return true;
  }

  /** ② 7일 소원등 1~6일차 '불 밝히기' 완료 이벤트 모션 */
  function playWishLitFx(opts = {}) {
    if (!isModalVisible()) return false;
    const R = R0();
    const reduce = fxReduced();
    const el = fxBegin('wish');
    if (!el) return false;
    const w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight;
    // 파문·입자의 출발점 — 소원등 일러스트 카드의 아이콘 중심 (배지는 그 위 빈 곳에 팝인)
    let ox = w / 2, oy = h * 0.4, by = Math.max(26, Math.round(h * 0.28));
    try {
      const ico = document.querySelector('#ritualWish .wish-hero-ico') || document.querySelector('#ritualWish .wish-hero');
      const hero = document.querySelector('#ritualWish .wish-hero');
      const o = el.getBoundingClientRect();
      if (ico) {
        const r = ico.getBoundingClientRect();
        ox = r.left + r.width / 2 - o.left; oy = r.top + r.height / 2 - o.top;
      }
      if (hero) {
        // 배지(높이 약 63px)가 소원등 카드 바로 위에 뜨게 — 카드 박스 기준(불꽃 확대 애니메이션의 영향 없음)
        const hr = hero.getBoundingClientRect();
        by = Math.max(26, Math.round(hr.top - o.top - 40));
      }
    } catch (e) { /* 무시 */ }
    el.style.setProperty('--ox', Math.round(ox) + 'px');
    el.style.setProperty('--oy', Math.round(oy) + 'px');
    el.style.setProperty('--by', Math.round(by) + 'px');
    if (reduce) el.classList.add('is-reduced');
    el.appendChild(fxNode('div', 'rfx-scrim'));
    if (!reduce) el.appendChild(fxRings());
    el.appendChild(fxParticles('wish', w, h));

    const day = Math.max(1, Math.min(7, Number(opts.day) || 1));
    const sub = (opts.stageChanged && opts.stageName) ? fmt(R.fxWishStageUp, { name: opts.stageName }) : (opts.stageName || '');
    const center = fxNode('div', 'rfx-center rfx-center--wish');
    center.innerHTML = `
      <div class="rfx-wish">
        <span class="rfx-wish-ico" aria-hidden="true">🪔</span>
        <div class="rfx-wish-txt">
          <strong class="rfx-wish-title">${esc(fmt(R.fxWishLit, { n: day }))}</strong>
          ${sub ? `<span class="rfx-wish-sub">${esc(sub)}</span>` : ''}
        </div>
      </div>`;
    el.appendChild(center);
    fx.timer = setTimeout(fxLeave, reduce ? FX_REDUCED_MS : FX_WISH_MS);
    // 배지가 톡 하고 뜨는 순간의 짧은 따뜻한 차임 (Sfx 가 음소거 설정을 존중)
    fxChime(reduce ? 0 : 220, () => { if (fx.active && fx.mode === 'wish') deps.Sfx.chime(0.13); });
    return true;
  }

  /** 소원등 새 일차 도장 — 방금 찍힌 칸에만 쿵! 스탬프 애니메이션을 붙인다 */
  function markWishBurst(day) {
    ui.burstWishDay = day;
    clearTimeout(ui.burstTimer);
    const done = () => {
      if (fx.hold) { ui.burstTimer = setTimeout(done, 400); return; }
      ui.burstTimer = 0;
      if (ui.burstWishDay !== day) return;
      ui.burstWishDay = 0;
      if (ui.tab === 'wish' && isModalVisible()) paintWish();
    };
    ui.burstTimer = setTimeout(done, 1500);
  }

  function fxState() {
    const el = (fx.el && fx.el.isConnected) ? fx.el : document.getElementById('ritualFx');
    const q = (s) => (el ? el.querySelectorAll(s).length : 0);
    const txt = (s) => { const n = el ? el.querySelector(s) : null; return n ? n.textContent.replace(/\s+/g, ' ').trim() : null; };
    const badge = el ? el.querySelector('.rfx-stamp, .rfx-wish') : null;
    let box = null;
    if (badge) { const r = badge.getBoundingClientRect(); box = { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; }
    return {
      active: fx.active, mode: fx.mode, seq: fx.seq, reduced: fxReduced(), hold: fx.hold, visible: !!(el && !el.hidden),
      leaving: !!(el && el.classList.contains('is-leaving')),
      rings: q('.rfx-ring'), particles: q('.rfx-p'), petals: q('.rfx-petal'), sparks: q('.rfx-spark'),
      stampTitle: txt('.rfx-stamp-title'), stampMerit: txt('.rfx-stamp-merit'),
      pills: el ? Array.from(el.querySelectorAll('.rfx-pill')).map((n) => n.textContent.trim()) : [],
      wishTitle: txt('.rfx-wish-title'), wishSub: txt('.rfx-wish-sub'), badgeBox: box,
      origin: el ? { x: Math.round(parseFloat(el.style.getPropertyValue('--ox')) || 0), y: Math.round(parseFloat(el.style.getPropertyValue('--oy')) || 0) } : null,
      burst: { day: ui.burstWishDay || 0, hero: !!document.querySelector('#ritualWish .wish-hero.is-burst'), stamping: document.querySelectorAll('#ritualWish .wish-stamp.is-stamping').length }
    };
  }

  /* ───────────── 일일 수행: 범종 3타 ───────────── */
  function tapBell() {
    const r = state.ritual;
    const today = todayKey();
    if (r.lastDay === today) return { ok: false, reason: 'done', taps: 3 };
    if (r.bellDay !== today) { r.bellDay = today; r.taps = 0; }
    if ((r.taps || 0) >= 3) return { ok: false, reason: 'done', taps: 3 };
    r.taps = (r.taps || 0) + 1;
    stats.tapsTotal += 1;
    deps.save();
    ui.lastTapFx = Date.now();
    try {
      if (r.instrument === 'wood') { deps.Sfx.woodblock(0.5); deps.vibrate(16); }
      else { deps.Sfx.unlock(); deps.Sfx.bigBell(0.30 + 0.05 * r.taps); deps.vibrate([20, 30, 20]); }
    } catch (e) { /* 무시 */ }
    if (r.taps >= 3) {
      const res = completeDaily();
      return { ok: true, taps: 3, completed: true, ...res };
    }
    paintDaily();
    return { ok: true, taps: r.taps, completed: false };
  }

  function completeDaily() {
    const r = state.ritual, R = R0();
    const today = todayKey();
    if (r.lastDay === today) return { streak: r.streak, newUnlock3: false, newUnlock7: false, already: true };
    const prevDay = kstShiftDay(today, -1);
    const prevStreak = r.lastDay === prevDay ? (r.streak || 0) : 0;
    r.streak = prevStreak + 1;
    r.lastDay = today;
    r.best = Math.max(r.best || 0, r.streak);
    r.total = (r.total || 0) + 1;
    r.bellDay = today; r.taps = 3;
    r.cardDay = today; r.cardIdx = ritualCardIndex(today);
    stats.dailyDone += 1;
    deps.addMerit(RITUAL_MERIT);
    deps.updateHud();
    let newUnlock3 = false, newUnlock7 = false;
    if (r.streak >= STREAK_SOUND_DAYS && !r.sound3) {
      r.sound3 = true; newUnlock3 = true;
      r.healSound = true;
      try { deps.Sfx.setHealingSound(true); } catch (e) { /* 무시 */ }
    }
    if (r.streak >= STREAK_GOLD_DAYS && !r.gold7) { r.gold7 = true; newUnlock7 = true; }
    deps.save();
    try { deps.Sfx.chime(0.16); deps.Sfx.bowl(0.09, 659.25); deps.Sfx.sparkle(0.12); } catch (e) { /* 무시 */ }
    deps.vibrate([20, 40, 20]);
    if (newUnlock7) deps.toast(R.toastStreak7, 3200);
    else if (newUnlock3) deps.toast(R.toastStreak3, 3200);
    else deps.toast(fmt(R.toastDailyDone, { n: RITUAL_MERIT }), 2400);
    paint();
    scrollBodyTop();
    // v3.17.1: 모달 위 완료 이벤트 모션(도장형 '수행 완료! · 공덕 +30' + 파문·꽃잎·반짝이 + 연속/해금 배지)
    const fxShown = playDailyFx({ streak: r.streak, newUnlock3, newUnlock7 });
    return { streak: r.streak, newUnlock3, newUnlock7, fx: fxShown ? 'daily' : null };
  }

  function toggleHealSound(force) {
    const r = state.ritual, R = R0();
    if (!r.sound3) { deps.toast(R.healLocked, 2200); return { ok: false, reason: 'locked' }; }
    const on = force != null ? !!force : !r.healSound;
    r.healSound = on;
    stats.healToggles += 1;
    deps.save();
    try { deps.Sfx.unlock(); deps.Sfx.setHealingSound(on); } catch (e) { /* 무시 */ }
    if (on) { try { deps.Sfx.chime(0.12); } catch (e) { /* 무시 */ } }
    paintDaily();
    return { ok: true, on };
  }

  /* ───────────── 7일 소원등 ───────────── */
  function startWish(raw) {
    const R = R0();
    const wish = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    if (!wish) { deps.toast(R.wishStartErrEmpty, 2200); return { ok: false, reason: 'empty' }; }
    if (wish.length > WISH_MAX_LEN) { deps.toast(R.wishStartErrLen, 2200); return { ok: false, reason: 'long' }; }
    const W = state.wishLamp;
    const a = activeWish();
    if (a && !a.doneDay) return { ok: false, reason: 'active' };
    const today = todayKey();
    const round = Math.max(W.round || 0, a ? (a.round || W.round || 0) : 0) + 1;
    W.active = { wish, startDay: today, day: 1, lastDay: today, doneDay: '', round, gold: !!state.ritual.gold7 };
    ui.wishStarting = false;
    deps.save();
    try { deps.Sfx.unlock(); deps.Sfx.candlePlaced(); } catch (e) { /* 무시 */ }
    deps.vibrate(22);
    deps.toast(R.wishStartToast, 2600);
    markWishBurst(1);
    paint();
    playWishLitFx({ day: 1, stageChanged: false, stageName: R.stageCandle });
    return { ok: true, day: 1, stage: 'candle', round, fx: 'wish' };
  }

  function lightWish() {
    const R = R0();
    const W = state.wishLamp, a = activeWish();
    if (!a) return { ok: false, reason: 'none' };
    if (a.doneDay) return { ok: false, reason: 'completed' };
    const today = todayKey();
    if (a.lastDay === today) { deps.toast(R.wishAlready, 2000); return { ok: false, reason: 'already' }; }
    const skipped = a.lastDay !== kstShiftDay(today, -1);
    const prevDay = Math.max(1, Math.min(7, Number(a.day) || 1));
    const newDay = Math.min(7, prevDay + 1);
    const prevStage = wishStage(prevDay).key;
    a.day = newDay; a.lastDay = today;
    stats.wishLights += 1;
    if (newDay >= 7) {
      a.doneDay = today;
      a.round = a.round || (Math.max(W.round || 0, 0) + 1);
      W.round = Math.max(W.round || 0, a.round);
      a.gold = !!state.ritual.gold7;
      W.history.push({ wish: a.wish, startDay: a.startDay, doneDay: today, round: a.round, gold: a.gold });
      if (W.history.length > 20) W.history = W.history.slice(-20);
      stats.wishCompleted += 1;
      deps.addMerit(WISH_DONE_MERIT);
      deps.updateHud();
      deps.save();
      return { ok: true, day: 7, completed: true, skipped, stageChanged: prevStage !== 'fullmoon', entry: { ...a } };
    }
    deps.save();
    return { ok: true, day: newDay, completed: false, skipped, stageChanged: prevStage !== wishStage(newDay).key };
  }

  async function onWishLightClick() {
    if (ui.busy) return { ok: false, reason: 'busy' };
    const R = R0();
    const res = lightWish();
    if (!res.ok) return res;
    if (!res.completed) {
      try { deps.Sfx.unlock(); deps.Sfx.candlePlaced(); if (res.stageChanged) deps.Sfx.bowl(0.09, 587.33); } catch (e) { /* 무시 */ }
      deps.vibrate(res.stageChanged ? [18, 30, 18] : 18);
      const st = wishStage(res.day);
      deps.toast(fmt(R.wishLightToast, { name: R[st.nameKey], n: res.day }), 2400);
      markWishBurst(res.day);
      paint();
      scrollBodyTop();
      // v3.17.1: 1~6일차 불 밝히기 완료 이벤트 모션 (스탬프 도장 쿵! · 소원등 불꽃 확대 · 배지 팝인)
      playWishLitFx({ day: res.day, stageChanged: !!res.stageChanged, stageName: R[st.nameKey] });
      return res;
    }
    // 7일 완주 — 모달을 닫고 3D 승천 연출 후 부적 카드 모달
    ui.busy = true;
    try {
      deps.closeModal('ritualModal');
      deps.toast(R.toastWishDone, 2800);
      try { await deps.playAscension({ gold: !!res.entry.gold, wish: res.entry.wish, name: state.profile.nickname }); } catch (e) { /* 연출 실패해도 카드는 연다 */ }
      showTalisman(res.entry);
    } finally { ui.busy = false; }
    return res;
  }

  /* ───────────── 모달 그리기 ───────────── */
  function paintChrome() {
    const R = R0();
    const e = $('#ritualEyebrow'); if (e) e.textContent = R.eyebrow;
    const ti = $('#ritualTitle'); if (ti) ti.textContent = R.title;
    const td = $('#ritualTabDaily'), tw = $('#ritualTabWish');
    if (td) { td.textContent = R.tabDaily; td.classList.toggle('is-on', ui.tab === 'daily'); td.setAttribute('aria-selected', ui.tab === 'daily' ? 'true' : 'false'); }
    if (tw) { tw.textContent = R.tabWish; tw.classList.toggle('is-on', ui.tab === 'wish'); tw.setAttribute('aria-selected', ui.tab === 'wish' ? 'true' : 'false'); }
    const dv = $('#ritualDaily'), wv = $('#ritualWish');
    if (dv) dv.hidden = ui.tab !== 'daily';
    if (wv) wv.hidden = ui.tab !== 'wish';
  }

  function paintBadge() {
    const btn = document.getElementById('btnRitual');
    if (!btn) return;
    const R = R0();
    const today = todayKey();
    const done = isDailyDone();
    const st = currentStreak(state.ritual, today);
    const dot = document.getElementById('ritualFabDot'); if (dot) dot.hidden = done;
    const lbl = document.getElementById('ritualFabLabel'); if (lbl) lbl.textContent = R.fab;
    const chip = document.getElementById('ritualFabStreak');
    if (chip) { chip.hidden = st < 2; chip.textContent = `🔥${st}`; }
    btn.setAttribute('aria-label', R.fabAria);
    btn.setAttribute('title', R.fabAria);
    btn.classList.toggle('is-done', done);
    btn.classList.toggle('has-streak', st >= 2);
  }

  function rewardState(kind, streakShown) {
    const r = state.ritual;
    if (kind === 3) {
      if (r.sound3) return { unlocked: true, text: R0().rewardUnlocked };
      return { unlocked: false, text: fmt(R0().rewardLeft, { n: Math.max(1, 3 - streakShown) }) };
    }
    if (r.gold7) return { unlocked: true, text: R0().rewardUnlocked };
    return { unlocked: false, text: fmt(R0().rewardLeft, { n: Math.max(1, 7 - streakShown) }) };
  }

  function paintDaily() {
    const el = $('#ritualDaily');
    if (!el) return;
    const R = R0();
    const r = state.ritual;
    const today = todayKey();
    const done = r.lastDay === today;
    const streakShown = currentStreak(r, today);
    const taps = done ? 3 : tapsToday();
    const yday = kstShiftDay(today, -1);
    const broken = !done && r.lastDay && r.lastDay !== yday && (r.streak || 0) > 0;

    /* 연속 스트릭 */
    let dots = '';
    for (let i = 1; i <= 7; i++) {
      const on = i <= Math.min(streakShown, 7);
      const ms = i === 3 || i === 7 ? ' is-milestone' : '';
      dots += `<span class="ritual-dot${on ? ' is-on' : ''}${ms}${i === streakShown && streakShown < 7 ? ' is-now' : ''}"><i>${i}</i></span>`;
    }
    let note;
    if (broken) note = R.streakNewNote;
    else if (done) note = R.streakTodayDone;
    else if (streakShown < 3) note = fmt(R.streakNext3, { n: 3 - streakShown });
    else if (streakShown < 7) note = fmt(R.streakNext7, { n: 7 - streakShown });
    else note = R.streakTodayDone;

    const rw3 = rewardState(3, streakShown);
    const rw7 = rewardState(7, streakShown);

    let healBtn = '';
    if (r.sound3) {
      healBtn = `<button type="button" class="ritual-heal-btn${r.healSound ? ' is-on' : ''}" id="btnHealSound" aria-pressed="${r.healSound ? 'true' : 'false'}">${r.healSound ? R.healStop : R.healPlay}</button>`;
    } else {
      healBtn = `<p class="ritual-heal-lock">🎧 ${R.healLocked}</p>`;
    }

    let todayHtml;
    if (!done) {
      const inst = r.instrument === 'wood' ? 'wood' : 'bell';
      const tapLabel = inst === 'wood' ? fmt(R.woodTapN, { n: taps }) : fmt(R.bellTapN, { n: taps });
      const bigIco = inst === 'wood' ? '🪵' : '🔔';
      let prog = '';
      for (let i = 1; i <= 3; i++) prog += `<span class="bell-pip${i <= taps ? ' is-on' : ''}"></span>`;
      todayHtml = `
        <section class="ritual-today ritual-today--idle">
          <h3 class="ritual-sec-title">${R.bellTitle}</h3>
          <p class="ritual-sec-lead">${R.bellLead}</p>
          <div class="bell-stage">
            <button type="button" class="bell-big${inst === 'wood' ? ' bell-big--wood' : ''}" id="btnBellTap" aria-label="${esc(tapLabel)}">
              <span class="bell-halo" aria-hidden="true"></span>
              <span class="bell-ico" aria-hidden="true">${bigIco}</span>
            </button>
            <div class="bell-pips" aria-hidden="true">${prog}</div>
            <span class="bell-count">${fmt(R.bellProgress, { n: taps })}</span>
          </div>
          <div class="bell-instruments" role="group">
            <button type="button" class="bell-inst${inst === 'bell' ? ' is-on' : ''}" id="btnInstrBell" aria-pressed="${inst === 'bell' ? 'true' : 'false'}">${R.instrumentBell}</button>
            <button type="button" class="bell-inst${inst === 'wood' ? ' is-on' : ''}" id="btnInstrWood" aria-pressed="${inst === 'wood' ? 'true' : 'false'}">${R.instrumentWood}</button>
          </div>
          <button type="button" class="btn btn-gold btn-block" id="btnBellTapBig">${esc(tapLabel)}</button>
        </section>`;
    } else {
      const cards = R.cards || [];
      const card = cards[((r.cardDay === today ? r.cardIdx : ritualCardIndex(today)) % cards.length + cards.length) % cards.length] || { ico: '🪷', title: '', line: '', fortune: '', practice: '' };
      todayHtml = `
        <section class="ritual-today ritual-today--done">
          <article class="dharma-card" id="dharmaCard">
            <p class="dharma-eyebrow">📜 ${fmt(R.cardEyebrow, { date: dayShort(today) })}</p>
            <div class="dharma-ico" aria-hidden="true">${card.ico}</div>
            <h3 class="dharma-title">${esc(card.title)}</h3>
            <p class="dharma-line">“${esc(card.line)}”</p>
            <div class="dharma-block"><span>${R.cardFortune}</span><p>${esc(card.fortune)}</p></div>
            <div class="dharma-block"><span>${R.cardPractice}</span><p>${esc(card.practice)}</p></div>
            <div class="dharma-foot">
              <span class="dharma-done">✅ ${R.todayDoneTag}</span>
              <span class="dharma-merit">${fmt(R.meritGain, { n: RITUAL_MERIT })}</span>
            </div>
          </article>
          <p class="ritual-done-note">${R.doneRemain}</p>
        </section>`;
    }

    el.innerHTML = `
      <section class="ritual-streak" aria-label="${esc(R.streakLabel)}">
        <div class="ritual-streak-top">
          <div class="ritual-streak-num"><span class="ritual-streak-flame" aria-hidden="true">🔥</span><b>${streakShown}</b><span>${streakShown > 0 ? fmt(R.streakDays, { n: streakShown }) : R.streakZero}</span></div>
          <div class="ritual-streak-best">${fmt(R.bestLine, { n: r.best || 0, m: r.total || 0 })}</div>
        </div>
        <div class="ritual-dots" role="img" aria-label="${esc(fmt(R.streakDays, { n: streakShown }))}">${dots}</div>
        <p class="ritual-streak-note">${note}</p>
      </section>

      <section class="ritual-rewards" aria-label="${esc(R.rewardsTitle)}">
        <h3 class="ritual-sec-title ritual-sec-title--sm">${R.rewardsTitle}</h3>
        <div class="ritual-reward-grid">
          <div class="ritual-reward${rw3.unlocked ? ' is-unlocked' : ''}">
            <span class="rr-ico" aria-hidden="true">🌊</span>
            <div class="rr-body"><b>${R.reward3Title}</b><small>${R.reward3Desc}</small></div>
            <span class="rr-state">${rw3.text}</span>
          </div>
          <div class="ritual-reward${rw7.unlocked ? ' is-unlocked' : ''}">
            <span class="rr-ico" aria-hidden="true">🏮</span>
            <div class="rr-body"><b>${R.reward7Title}</b><small>${R.reward7Desc}</small></div>
            <span class="rr-state">${rw7.text}</span>
          </div>
        </div>
        ${healBtn}
      </section>

      ${todayHtml}`;
  }

  function paintWish() {
    const el = $('#ritualWish');
    if (!el) return;
    const R = R0();
    const W = state.wishLamp;
    const a = activeWish();
    const today = todayKey();
    const gold7 = !!state.ritual.gold7;
    const lead = `<p class="ritual-lead">${R.wishLead}</p><p class="ritual-free-note">🏮 ${R.wishFreeNote}</p>`;

    const historyHtml = `
      <section class="wish-history">
        <h3 class="wish-history-title">${R.wishHistoryTitle} <span class="count-badge">${fmt(R.wishHistoryCount, { n: W.history.length })}</span></h3>
        ${W.history.length
          ? W.history.slice().reverse().map((h) => `<div class="wish-history-item"><span class="wh-round">${h.gold ? '🏮 ' : ''}${esc(fmt(R.wishHistoryItem, { round: h.round || 1, date: dayLabel(h.doneDay), wish: h.wish }))}</span></div>`).join('')
          : `<p class="wish-history-empty">${R.wishHistoryEmpty}</p>`}
      </section>`;

    const startForm = (withCancel) => `
      <section class="wish-start">
        <label class="field-label" for="wishLampInput">${R.wishInputLabel}</label>
        <textarea id="wishLampInput" class="wish-text wish-input" maxlength="${WISH_MAX_LEN}" rows="2" placeholder="${esc(R.wishInputPlaceholder)}"></textarea>
        <div class="field-row"><span></span><span class="char-count"><b id="wishLampCount">0</b> / ${WISH_MAX_LEN}</span></div>
        <button type="button" class="btn btn-gold btn-block" id="btnWishStart">${R.wishStart}</button>
        ${withCancel ? `<button type="button" class="btn btn-ghost btn-block" id="btnWishCancel">${R.talClose}</button>` : ''}
      </section>`;

    if (!a) {
      el.innerHTML = `${lead}${startForm(false)}${historyHtml}`;
      return;
    }

    if (a.doneDay) {
      if (ui.wishStarting) {
        el.innerHTML = `${lead}${startForm(true)}${historyHtml}`;
        return;
      }
      el.innerHTML = `
        ${lead}
        <div class="wish-hero wish-hero--fullmoon is-done${a.gold ? ' is-gold' : ''}">
          <span class="wish-hero-glow" aria-hidden="true"></span>
          <span class="wish-hero-ico" aria-hidden="true">🌕</span>
          <div class="wish-hero-info">
            <span class="wish-day-badge">${esc(fmt(R.wishCompletedBanner, { date: dayLabel(a.doneDay) }))} · ${fmt(R.cardRound, { n: a.round || 1 })}</span>
            <b class="wish-hero-wish">“${esc(a.wish)}”</b>
            <span class="wish-gold-tag">${a.gold ? R.wishGoldSkin : R.wishGoldSkinLocked}</span>
          </div>
        </div>
        <p class="wish-done-note">${R.wishDoneNote}</p>
        <button type="button" class="btn btn-gold btn-block" id="btnWishTalisman">${R.wishOpenTalisman}</button>
        <button type="button" class="btn btn-ghost btn-block" id="btnWishNew">${R.wishNewRound}</button>
        ${historyHtml}`;
      return;
    }

    if (ui.wishStarting) {
      // 진행 중인 소원이 있으면 새 소원 시작은 완주 후에만
      ui.wishStarting = false;
    }
    const day = Math.max(1, Math.min(7, Number(a.day) || 1));
    const st = wishStage(day);
    const stageName = R[st.nameKey];
    const isGold = gold7 || !!a.gold;
    const litToday = a.lastDay === today;
    const burstDay = (litToday && ui.burstWishDay === day) ? day : 0;
    const yday = kstShiftDay(today, -1);
    const skipped = !litToday && !!a.lastDay && a.lastDay !== yday;
    const hintKey = nextHintKey(day);
    const hint = hintKey ? R[hintKey] : '';

    let stamps = '';
    for (let d = 1; d <= 7; d++) {
      const on = d <= day;
      const ms = d === 3 || d === 5 || d === 7 ? ' is-milestone' : '';
      stamps += `<span class="wish-stamp${on ? ' is-on' : ''}${d === day ? ' is-now' : ''}${ms}${ui.burstWishDay === d ? ' is-stamping' : ''}"><i>${on ? '✦' : d}</i><em>${fmt(R.wishDaySlot, { n: d })}</em></span>`;
    }

    el.innerHTML = `
      ${lead}
      <div class="wish-hero wish-hero--${st.key}${isGold ? ' is-gold' : ''}${litToday ? ' is-lit' : ''}${burstDay ? ' is-burst' : ''}">
        <span class="wish-hero-glow" aria-hidden="true"></span>
        <span class="wish-hero-ico" aria-hidden="true">${st.ico}</span>
        <div class="wish-hero-info">
          <span class="wish-day-badge">${fmt(R.wishDayN, { n: day })} · ${stageName}</span>
          <b class="wish-hero-wish">“${esc(a.wish)}”</b>
          <span class="wish-gold-tag${isGold ? '' : ' is-locked'}">${isGold ? R.wishGoldSkin : R.wishGoldSkinLocked}</span>
        </div>
      </div>
      <div class="wish-progress-line"><span>${fmt(R.wishDayOf, { n: day })}</span><b>${stageName}</b></div>
      <div class="wish-stamps" role="img" aria-label="${esc(fmt(R.wishDayOf, { n: day }))}">${stamps}</div>
      ${hint ? `<p class="wish-next">✨ ${hint}</p>` : ''}
      <button type="button" class="btn btn-gold btn-block wish-light-btn${litToday ? ' is-lit' : ''}" id="btnWishLight" ${litToday ? 'disabled' : ''}>${litToday ? R.wishLightAlreadyBtn : R.wishLightBtn}</button>
      ${litToday ? `<p class="wish-already-note">${R.wishAlready}</p>` : (skipped ? `<p class="wish-skip-note">${R.wishSkippedNote}</p>` : '')}
      ${historyHtml}`;
  }

  function paint() {
    paintBadge();
    paintChrome();
    if (ui.tab === 'daily') paintDaily(); else paintWish();
    // 탭 전환 직후 숨김 처리 정확히
    const dv = $('#ritualDaily'), wv = $('#ritualWish');
    if (dv) dv.hidden = ui.tab !== 'daily';
    if (wv) wv.hidden = ui.tab !== 'wish';
  }

  function setTab(tab) {
    if (fx.active) fxCleanup();
    ui.tab = tab === 'wish' ? 'wish' : 'daily';
    paint();
    scrollBodyTop();
  }

  function open(tab) {
    if (fx.active) fxCleanup();
    ui.tab = tab === 'wish' ? 'wish' : (tab === 'daily' ? 'daily' : defaultTab());
    paint();
    scrollBodyTop();
    deps.openModal('ritualModal');
    try { deps.Sfx.uiClick(); } catch (e) { /* 무시 */ }
  }
  function close() { if (fx.active) fxCleanup(); deps.closeModal('ritualModal'); }

  /* ───────────── 소원 성취 부적 카드 (Canvas 2D · 1080×1350) ───────────── */
  const CARD_W = 1080, CARD_H = 1350;
  const FONT_STACK = '"TempleSerif", "Noto Serif KR", "Noto Sans CJK KR", "AppleMyungjo", serif';

  function rrPath(g, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }
  function drawSpaced(g, text, cx, y, spacing) {
    const chars = Array.from(String(text));
    const widths = chars.map((ch) => g.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
    let x = cx - total / 2;
    const prevAlign = g.textAlign;
    g.textAlign = 'left';
    chars.forEach((ch, i) => { g.fillText(ch, x, y); x += widths[i] + spacing; });
    g.textAlign = prevAlign;
    return total;
  }
  function wrapLines(g, text, maxWidth) {
    const out = [];
    let line = '';
    for (const ch of Array.from(String(text))) {
      if (ch === '\n') { out.push(line); line = ''; continue; }
      const test = line + ch;
      if (g.measureText(test).width > maxWidth && line) { out.push(line); line = ch; }
      else line = test;
    }
    if (line) out.push(line);
    return out;
  }
  function sparkle(g, x, y, r, alpha, color) {
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
    g.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
    g.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
    g.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
    g.fill();
    g.restore();
  }

  /** 부적 카드 전체 그리기 — entry: { wish, doneDay, round, gold } */
  function drawTalisman(canvas, entry) {
    const R = R0();
    const en = isEn();
    const gold = !!entry.gold;
    const wish = String(entry.wish || '');
    const doneDay = entry.doneDay || todayKey();
    const round = entry.round || 1;
    const W = CARD_W, H = CARD_H;
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    const ink = '#3a2a18', goldDeep = '#a97a25', goldLine = gold ? '#b9862c' : 'rgba(122,90,46,0.72)', goldHi = '#e8c268', red = '#a8322a';

    /* 1) 한지 배경 */
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fcf4e1'); bg.addColorStop(0.52, '#f6ebd2'); bg.addColorStop(1, '#efdfbf');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const vig = g.createRadialGradient(W / 2, H * 0.44, 140, W / 2, H * 0.44, 860);
    vig.addColorStop(0, 'rgba(255,251,238,0.6)'); vig.addColorStop(0.6, 'rgba(255,246,225,0)'); vig.addColorStop(1, 'rgba(140,100,50,0.24)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);
    let seed = 20261230;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 440; i++) {
      const x = rnd() * W, y = rnd() * H, len = 8 + rnd() * 46, a = rnd() * Math.PI;
      g.strokeStyle = `rgba(${150 + Math.floor(rnd() * 40)},${118 + Math.floor(rnd() * 30)},${66 + Math.floor(rnd() * 30)},${0.035 + rnd() * 0.07})`;
      g.lineWidth = 1 + rnd() * 1.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    }
    for (let i = 0; i < 190; i++) {
      g.fillStyle = `rgba(150,110,60,${0.03 + rnd() * 0.05})`;
      g.beginPath(); g.arc(rnd() * W, rnd() * H, 1 + rnd() * 2.2, 0, Math.PI * 2); g.fill();
    }

    /* 2) 테두리 — 이중 금빛 선 + 모서리 장식 */
    g.lineJoin = 'round';
    g.strokeStyle = goldLine; g.lineWidth = 8; rrPath(g, 30, 30, W - 60, H - 60, 34); g.stroke();
    g.strokeStyle = gold ? '#e6bd62' : 'rgba(122,90,46,0.42)'; g.lineWidth = 2.5; rrPath(g, 50, 50, W - 100, H - 100, 24); g.stroke();
    if (gold) {
      g.strokeStyle = 'rgba(214,164,66,0.55)'; g.lineWidth = 2; rrPath(g, 62, 62, W - 124, H - 124, 18); g.stroke();
    }
    const corner = (cx, cy, sx, sy) => {
      g.save(); g.translate(cx, cy); g.scale(sx, sy);
      g.strokeStyle = gold ? '#b8862c' : 'rgba(122,90,46,0.72)'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 78); g.lineTo(0, 0); g.lineTo(78, 0); g.stroke();
      g.beginPath(); g.moveTo(18, 54); g.quadraticCurveTo(18, 18, 54, 18); g.stroke();
      g.fillStyle = gold ? '#d9a84a' : 'rgba(140,100,52,0.85)';
      g.beginPath(); g.arc(18, 18, 6, 0, Math.PI * 2); g.fill();
      g.restore();
    };
    corner(50, 50, 1, 1); corner(W - 50, 50, -1, 1); corner(50, H - 50, 1, -1); corner(W - 50, H - 50, -1, -1);

    /* 3) 상단 — 용궁사 인장(붉은 낙관) + 제목 */
    // 낙관 (세로 3글자 '용궁사')
    const sealW = 74, sealH = 138, sealX = W / 2 - sealW / 2, sealY = 78;
    g.save();
    g.fillStyle = red; rrPath(g, sealX, sealY, sealW, sealH, 12); g.fill();
    g.strokeStyle = 'rgba(255,244,228,0.85)'; g.lineWidth = 3; rrPath(g, sealX + 7, sealY + 7, sealW - 14, sealH - 14, 7); g.stroke();
    g.fillStyle = '#fff7e8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 34px ${FONT_STACK}`;
    ['용', '궁', '사'].forEach((ch, i) => g.fillText(ch, W / 2, sealY + 34 + i * 38));
    g.restore();

    // 제목
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const titleText = R.cardTitle;
    const titleSize = en ? 56 : 88;
    g.font = `700 ${titleSize}px ${FONT_STACK}`;
    g.fillStyle = ink;
    drawSpaced(g, titleText, W / 2, 296, en ? 4 : 18);
    // 부제 (금빛 작은 글씨)
    g.font = `700 26px ${FONT_STACK}`;
    g.fillStyle = goldDeep;
    drawSpaced(g, R.cardSub, W / 2, 344, 6);
    // 좌우 장식선
    g.strokeStyle = gold ? '#c79637' : 'rgba(122,90,46,0.55)'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(110, 334); g.lineTo(226, 334); g.moveTo(W - 226, 334); g.lineTo(W - 110, 334); g.stroke();

    // 황금 연등 부적 배지 (상단 우측)
    if (gold) {
      const bx = W - 260, by = 92;
      g.save();
      const bgG = g.createLinearGradient(bx, by, bx + 190, by + 52);
      bgG.addColorStop(0, '#f7dc9a'); bgG.addColorStop(0.5, '#e7b651'); bgG.addColorStop(1, '#c78f2b');
      g.fillStyle = bgG; rrPath(g, bx, by, 190, 50, 25); g.fill();
      g.strokeStyle = 'rgba(120,80,20,0.55)'; g.lineWidth = 2; rrPath(g, bx, by, 190, 50, 25); g.stroke();
      g.fillStyle = '#4b2f08'; g.font = `700 24px ${FONT_STACK}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(R.cardGoldTag, bx + 95, by + 27);
      g.restore();
    }

    /* 4) 만월 소원등 그림 (달빛 광휘 + 연등) */
    const cx = W / 2, moonY = 552, moonR = 190;
    // 달 광휘
    const halo = g.createRadialGradient(cx, moonY, moonR * 0.2, cx, moonY, moonR * 1.9);
    halo.addColorStop(0, gold ? 'rgba(255,228,150,0.82)' : 'rgba(255,243,214,0.88)');
    halo.addColorStop(0.45, gold ? 'rgba(255,208,110,0.34)' : 'rgba(255,231,178,0.34)');
    halo.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(cx, moonY, moonR * 1.9, 0, Math.PI * 2); g.fill();
    if (gold) {
      // 금빛 광채 (만월의 빛살)
      g.save(); g.translate(cx, moonY);
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const r1 = moonR + 20, r2 = moonR + (i % 2 ? 54 : 92);
        g.strokeStyle = 'rgba(206,152,52,0.5)'; g.lineWidth = i % 2 ? 3 : 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); g.stroke();
      }
      g.restore();
    }
    // 달 원 (만월)
    const moon = g.createRadialGradient(cx - 40, moonY - 46, 20, cx, moonY, moonR);
    moon.addColorStop(0, '#fffdf2'); moon.addColorStop(0.55, gold ? '#fbe7ae' : '#f9edc9'); moon.addColorStop(1, gold ? '#e6bc62' : '#e6cf9c');
    g.fillStyle = moon; g.beginPath(); g.arc(cx, moonY, moonR, 0, Math.PI * 2); g.fill();
    g.strokeStyle = gold ? 'rgba(168,116,28,0.75)' : 'rgba(150,112,54,0.55)'; g.lineWidth = 4;
    g.beginPath(); g.arc(cx, moonY, moonR, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = gold ? 'rgba(168,116,28,0.4)' : 'rgba(150,112,54,0.3)'; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, moonY, moonR - 18, 0, Math.PI * 2); g.stroke();

    // 연등 줄 (제목 아래 → 연등 꼭지)
    g.strokeStyle = 'rgba(110,76,36,0.8)'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, 392); g.lineTo(cx, moonY - 146); g.stroke();
    g.fillStyle = '#c79637'; g.beginPath(); g.arc(cx, 392, 8, 0, Math.PI * 2); g.fill();

    // 연등 몸통 (달 안에 매달린 만월 소원등)
    const lTop = moonY - 146, lBot = moonY + 120;
    const bodyGrad = g.createLinearGradient(cx - 112, 0, cx + 112, 0);
    if (gold) { bodyGrad.addColorStop(0, '#f6cf6e'); bodyGrad.addColorStop(0.45, '#ffe9a6'); bodyGrad.addColorStop(1, '#d99b30'); }
    else { bodyGrad.addColorStop(0, '#fff4d9'); bodyGrad.addColorStop(0.5, '#f7e3b5'); bodyGrad.addColorStop(1, '#dcb97a'); }
    g.beginPath();
    g.moveTo(cx - 74, lTop);
    g.bezierCurveTo(cx - 128, lTop + 34, cx - 128, lBot - 42, cx - 66, lBot);
    g.lineTo(cx + 66, lBot);
    g.bezierCurveTo(cx + 128, lBot - 42, cx + 128, lTop + 34, cx + 74, lTop);
    g.closePath();
    g.fillStyle = bodyGrad; g.fill();
    g.strokeStyle = gold ? 'rgba(150,100,26,0.8)' : 'rgba(140,102,48,0.7)'; g.lineWidth = 5; g.stroke();
    // 연등 골 (살대)
    g.strokeStyle = gold ? 'rgba(150,100,26,0.32)' : 'rgba(140,102,48,0.28)'; g.lineWidth = 2.5;
    [-44, 0, 44].forEach((dx) => {
      g.beginPath();
      g.moveTo(cx + dx * 0.82, lTop + 4);
      g.bezierCurveTo(cx + dx * 1.5, lTop + 46, cx + dx * 1.5, lBot - 46, cx + dx * 0.82, lBot - 4);
      g.stroke();
    });
    // 상·하단 금장 캡
    g.fillStyle = gold ? '#c88f2a' : '#b98d4a';
    rrPath(g, cx - 62, lTop - 22, 124, 26, 9); g.fill();
    rrPath(g, cx - 54, lBot - 4, 108, 24, 9); g.fill();
    // 중심의 작은 보름달 + 연꽃 문양
    g.fillStyle = '#fff9e6'; g.beginPath(); g.arc(cx, moonY - 24, 46, 0, Math.PI * 2); g.fill();
    g.strokeStyle = gold ? '#c58f2c' : '#b99253'; g.lineWidth = 3; g.beginPath(); g.arc(cx, moonY - 24, 46, 0, Math.PI * 2); g.stroke();
    g.save(); g.translate(cx, moonY + 40); g.fillStyle = gold ? '#d79c32' : '#c39a58';
    for (let i = 0; i < 8; i++) {
      g.save(); g.rotate((i / 8) * Math.PI * 2);
      g.beginPath(); g.ellipse(0, -24, 10, 22, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.fill();
    g.restore();
    // 불꽃 심지 (따뜻한 점광)
    const flame = g.createRadialGradient(cx, moonY - 24, 2, cx, moonY - 24, 70);
    flame.addColorStop(0, 'rgba(255,252,230,0.95)'); flame.addColorStop(0.5, 'rgba(255,226,140,0.4)'); flame.addColorStop(1, 'rgba(255,210,110,0)');
    g.fillStyle = flame; g.beginPath(); g.arc(cx, moonY - 24, 70, 0, Math.PI * 2); g.fill();
    // 노리개 (꼬리) — 패널 위에서 짧게 마무리
    g.strokeStyle = gold ? '#b8862c' : '#a37b40'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx, lBot + 18); g.lineTo(cx, lBot + 42); g.stroke();
    g.fillStyle = gold ? '#d9a03a' : '#b58a4c'; g.beginPath(); g.arc(cx, lBot + 54, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = red;
    g.beginPath(); g.moveTo(cx - 17, lBot + 68); g.lineTo(cx + 17, lBot + 68); g.lineTo(cx + 22, lBot + 104); g.lineTo(cx, lBot + 114); g.lineTo(cx - 22, lBot + 104); g.closePath(); g.fill();

    // 구름 문양 (연등 좌우 아래)
    const cloud = (x, y, s) => {
      g.save(); g.translate(x, y); g.scale(s, s);
      g.strokeStyle = gold ? 'rgba(168,120,36,0.55)' : 'rgba(130,98,52,0.45)'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(22, -22, 54, -18, 58, 2); g.bezierCurveTo(86, -6, 102, 10, 98, 24);
      g.lineTo(96, 24); g.bezierCurveTo(120, 22, 132, 38, 122, 50); g.lineTo(10, 50); g.bezierCurveTo(-16, 48, -14, 18, 8, 18); g.stroke();
      g.restore();
    };
    cloud(cx - 470, moonY + 76, 1.05);
    cloud(cx + 320, moonY + 92, -1.05);

    // 반짝이 별
    const spCol = gold ? '#d9a63c' : '#c9a25a';
    [[cx - 250, 452, 14, 0.9], [cx + 248, 470, 11, 0.8], [cx - 208, 690, 9, 0.75], [cx + 224, 668, 13, 0.85], [cx - 330, 600, 7, 0.6], [cx + 336, 560, 8, 0.6], [cx - 140, 404, 7, 0.7], [cx + 130, 410, 9, 0.7]]
      .forEach(([x, y, r, a]) => sparkle(g, x, y, r, a, spCol));

    /* 5) 소원 문구 패널 */
    const px = 96, py = 800, pw = W - 192, ph = 232;
    g.fillStyle = 'rgba(255,252,243,0.82)'; rrPath(g, px, py, pw, ph, 26); g.fill();
    g.strokeStyle = gold ? '#bd8a2e' : 'rgba(132,96,48,0.7)'; g.lineWidth = 4; rrPath(g, px, py, pw, ph, 26); g.stroke();
    g.strokeStyle = gold ? 'rgba(210,164,74,0.55)' : 'rgba(132,96,48,0.3)'; g.lineWidth = 2; rrPath(g, px + 12, py + 12, pw - 24, ph - 24, 18); g.stroke();
    // 패널 상단 테두리 위 스몰 태그 (소원 · WISH)
    g.font = `700 24px ${FONT_STACK}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const labTxt = en ? 'WISH' : '소원';
    const labW = g.measureText(labTxt).width + (en ? 34 : 44);
    const lx = px + 34, ly = py - 18;
    g.fillStyle = gold ? '#fbf0d6' : '#faf1de'; rrPath(g, lx, ly, labW, 36, 12); g.fill();
    g.strokeStyle = gold ? '#bd8a2e' : 'rgba(132,96,48,0.7)'; g.lineWidth = 3; rrPath(g, lx, ly, labW, 36, 12); g.stroke();
    g.fillStyle = goldDeep; g.fillText(labTxt, lx + labW / 2, ly + 20);
    // 소원 문구 — 길이에 따라 글자 크기 자동 (1~3줄 패널 안에 맞춤)
    const wLen = Array.from(wish).length;
    let wSize = wLen <= 12 ? 72 : (wLen <= 24 ? 60 : 46);
    g.font = `700 ${wSize}px ${FONT_STACK}`;
    let lines = wrapLines(g, wish, pw - 110);
    if (lines.length >= 4) { wSize = 40; g.font = `700 ${wSize}px ${FONT_STACK}`; lines = wrapLines(g, wish, pw - 100); }
    g.fillStyle = ink; g.textBaseline = 'alphabetic';
    const lh = Math.round(wSize * 1.3);
    const blockH = lines.length * lh;
    const areaTop = py + 26, areaBot = py + ph - 14;
    let ty = (areaTop + areaBot) / 2 - blockH / 2 + wSize * 0.82;
    lines.slice(0, 4).forEach((ln) => { g.fillText(ln, cx, ty, pw - 100); ty += lh; });
    // 따옴표 장식
    g.fillStyle = gold ? '#c79637' : 'rgba(140,104,54,0.75)';
    g.font = `700 54px ${FONT_STACK}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText('“', px + 22, py + 74);
    g.textAlign = 'right';
    g.fillText('”', px + pw - 20, py + ph - 12);

    /* 6) 하단 — 완성일 · 7일 완주 도장 · 회차 */
    const rowY = 1128;
    // 완성일
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = goldDeep; g.font = `700 26px ${FONT_STACK}`;
    g.fillText(R.cardDateLabel, 128, rowY - 46);
    g.fillStyle = ink; g.font = `700 46px ${FONT_STACK}`;
    g.fillText(dayDot(doneDay), 128, rowY + 6);
    g.strokeStyle = gold ? 'rgba(190,144,52,0.6)' : 'rgba(130,96,50,0.4)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(128, rowY + 28); g.lineTo(388, rowY + 28); g.stroke();

    // 7일 완주 도장 (붉은 원형 낙관 · 살짝 기울임)
    g.save();
    g.translate(cx, rowY);
    g.rotate(-0.14);
    g.globalAlpha = 0.9;
    g.strokeStyle = red; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 84, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 68, 0, Math.PI * 2); g.stroke();
    g.fillStyle = red; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (en) {
      g.font = `700 40px ${FONT_STACK}`; g.fillText('7 DAYS', 0, -16);
      g.font = `700 30px ${FONT_STACK}`; g.fillText('DONE', 0, 26);
    } else {
      g.font = `700 46px ${FONT_STACK}`; g.fillText('7일', 0, -20);
      g.font = `700 38px ${FONT_STACK}`; g.fillText('완주', 0, 28);
    }
    g.restore();

    // 회차 표시
    g.save();
    g.translate(W - 176, rowY - 4);
    g.fillStyle = 'rgba(255,250,236,0.85)'; g.beginPath(); g.arc(0, 0, 62, 0, Math.PI * 2); g.fill();
    g.strokeStyle = gold ? '#b8862c' : 'rgba(130,96,50,0.65)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 62, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = gold ? 'rgba(196,148,54,0.7)' : 'rgba(130,96,50,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 50, 0, Math.PI * 2); g.stroke();
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 34px ${FONT_STACK}`;
    const rtxt = fmt(R.cardRound, { n: round });
    g.fillText(rtxt, 0, 2, 96);
    g.restore();

    /* 7) 하단 문구 */
    g.strokeStyle = gold ? 'rgba(190,144,52,0.6)' : 'rgba(130,96,50,0.45)'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(250, 1244); g.lineTo(W - 250, 1244); g.stroke();
    g.fillStyle = goldDeep; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = `700 ${en ? 28 : 32}px ${FONT_STACK}`;
    drawSpaced(g, R.cardFooter, cx, 1298, en ? 3 : 6);
    return true;
  }

  function activeOrEntry(entry) {
    if (entry) return entry;
    if (ui.talismanEntry) return ui.talismanEntry;
    const a = activeWish();
    if (a && a.doneDay) return { wish: a.wish, startDay: a.startDay, doneDay: a.doneDay, round: a.round, gold: a.gold };
    return null;
  }

  function paintTalismanChrome() {
    const R = R0();
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set('talEyebrow', R.talEyebrow); set('talTitle', R.talTitle); set('talLead', R.talLead);
    set('talSave', R.talSave); set('talShare', R.talShare); set('talClose', R.talClose); set('talNew', R.talNew);
    const im = document.getElementById('talPreviewImg'); if (im) im.setAttribute('alt', R.talPreviewAria);
    const gt = document.getElementById('talGoldTag');
    if (gt) { const e = activeOrEntry(); gt.hidden = !(e && e.gold); gt.textContent = R.talGoldTag; }
  }

  function canvasLooksDrawn(c) {
    try {
      const g = c.getContext('2d');
      const d = g.getImageData(540, 552, 1, 1).data;
      return !!(d && d[3] > 0);
    } catch (err) { return true; }
  }

  function renderTalismanCanvas(attempt) {
    const c = document.getElementById('talismanCanvas');
    const e = activeOrEntry();
    if (!c || !e) return null;
    drawTalisman(c, e);
    const im = document.getElementById('talPreviewImg');
    if (im) { try { im.src = c.toDataURL('image/png'); } catch (err) { /* 무시 */ } }
    // v3.17.0: GPU 메모리 압박(웹뷰 백그라운드 · 저사양 기기)으로 캔버스가 비어 버린 경우 몇 번 다시 그린다
    const n = Number(attempt) || 0;
    if (!canvasLooksDrawn(c) && n < 4) {
      setTimeout(() => { try { renderTalismanCanvas(n + 1); } catch (err) { /* 무시 */ } }, 260 + n * 280);
    }
    return c;
  }

  function showTalisman(entry) {
    const e = activeOrEntry(entry);
    if (!e) return false;
    ui.talismanEntry = e;
    stats.talismanShown += 1;
    paintTalismanChrome();
    const draw = () => { try { renderTalismanCanvas(); } catch (err) { console.error('talisman draw', err); } };
    draw();
    try {
      if (document.fonts && document.fonts.ready && document.fonts.load) {
        document.fonts.load(`700 64px TempleSerif`, String(e.wish || '')).then(draw).catch(() => {});
        document.fonts.ready.then(draw).catch(() => {});
      }
    } catch (err) { /* 무시 */ }
    deps.openModal('talismanModal');
    try { deps.Sfx.chime(0.14); deps.Sfx.bowl(0.1, 523.25); } catch (err) { /* 무시 */ }
    // 혹시 그리기가 비어 버렸으면 잠시 뒤 다시 확인해 채운다
    setTimeout(() => {
      const c = document.getElementById('talismanCanvas');
      if (c && !canvasLooksDrawn(c)) { try { renderTalismanCanvas(1); } catch (err2) { /* 무시 */ } }
    }, 420);
    return true;
  }
  function closeTalisman() { deps.closeModal('talismanModal'); }

  function talismanName(entry) {
    return fmt(R0().talDownloadName, { date: dayDot(entry.doneDay || todayKey()) });
  }
  function downloadTalisman(entry) {
    const e = activeOrEntry(entry);
    const c = document.getElementById('talismanCanvas');
    if (!e || !c) return { ok: false };
    const name = talismanName(e);
    const click = (url, revoke) => {
      try {
        const a = document.createElement('a');
        a.href = url; a.download = name; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove();
        if (revoke) setTimeout(() => { try { URL.revokeObjectURL(url); } catch (err) { /* 무시 */ } }, 5000);
      } catch (err) { /* 무시 */ }
    };
    if (c.toBlob) c.toBlob((blob) => { if (blob) click(URL.createObjectURL(blob), true); else click(c.toDataURL('image/png'), false); }, 'image/png');
    else click(c.toDataURL('image/png'), false);
    stats.downloads += 1;
    deps.toast(R0().talSaved, 2000);
    return { ok: true, name };
  }
  async function shareTalisman(entry) {
    const e = activeOrEntry(entry);
    const c = document.getElementById('talismanCanvas');
    if (!e || !c) return { ok: false, reason: 'none' };
    const R = R0();
    try {
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
      if (!blob) throw new Error('no blob');
      const file = new File([blob], talismanName(e), { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: R.talTitle, text: `${R.cardTitle} — ${R.cardFooter}` });
        stats.shares += 1;
        deps.toast(R.talShareDone, 2000);
        return { ok: true, method: 'share' };
      }
      deps.toast(R.talShareUnsupported, 2800);
      return { ok: false, reason: 'unsupported' };
    } catch (err) {
      if (err && err.name === 'AbortError') return { ok: false, reason: 'abort' };
      deps.toast(R.talShareUnsupported, 2800);
      return { ok: false, reason: 'error' };
    }
  }

  /* ───────────── 이벤트 바인딩 ───────────── */
  function bind() {
    const fab = document.getElementById('btnRitual');
    if (fab) fab.addEventListener('click', () => { try { deps.Sfx.unlock(); } catch (e) { /* 무시 */ } open(); });

    $$('#ritualModal [data-ritual-tab]').forEach((b) => {
      b.addEventListener('click', () => { try { deps.Sfx.uiClick(); } catch (e) { /* 무시 */ } setTab(b.getAttribute('data-ritual-tab')); });
    });

    const body = $('#ritualModal');
    if (body) {
      body.addEventListener('click', (ev) => {
        const tgt = ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!tgt) return;
        const id = tgt.id;
        if (id === 'btnBellTap' || id === 'btnBellTapBig') {
          const res = tapBell();
          if (res.completed && res.newUnlock3) { /* 토스트는 completeDaily 에서 */ }
          // 종 쾅 애니메이션
          $( '#btnBellTap') && $('#btnBellTap').classList.add('is-ringing');
          setTimeout(() => { const b = $('#btnBellTap'); if (b) b.classList.remove('is-ringing'); }, 420);
        } else if (id === 'btnInstrBell' || id === 'btnInstrWood') {
          state.ritual.instrument = id === 'btnInstrWood' ? 'wood' : 'bell';
          deps.save();
          try { deps.Sfx.uiClick(); } catch (e) { /* 무시 */ }
          paintDaily();
        } else if (id === 'btnHealSound') {
          toggleHealSound();
        } else if (id === 'btnWishStart') {
          const inp = document.getElementById('wishLampInput');
          startWish(inp ? inp.value : '');
        } else if (id === 'btnWishCancel') {
          ui.wishStarting = false; paintWish();
        } else if (id === 'btnWishLight') {
          onWishLightClick();
        } else if (id === 'btnWishNew') {
          ui.wishStarting = true; paintWish();
        } else if (id === 'btnWishTalisman') {
          const a = activeWish();
          if (a && a.doneDay) showTalisman({ wish: a.wish, startDay: a.startDay, doneDay: a.doneDay, round: a.round, gold: a.gold });
          else { try { deps.Sfx.uiClick(); } catch (e) { /* 무시 */ } }
        }
      });
      body.addEventListener('input', (ev) => {
        if (ev.target && ev.target.id === 'wishLampInput') {
          const c = document.getElementById('wishLampCount');
          if (c) c.textContent = String(Array.from(ev.target.value || '').length);
        }
      });
    }

    const tc = document.getElementById('talismanCanvas');
    if (tc) {
      // v3.17.0: GPU 메모리 압박으로 2D 캔버스 컨텍스트가 복구되면 부적 카드를 다시 그린다
      tc.addEventListener('contextlost', (ev) => { try { ev.preventDefault(); } catch (e) { /* 무시 */ } });
      tc.addEventListener('contextrestored', () => { try { renderTalismanCanvas(); } catch (e) { /* 무시 */ } });
    }

    const tm = $('#talismanModal');
    if (tm) {
      tm.addEventListener('click', (ev) => {
        const tgt = ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!tgt) return;
        if (tgt.id === 'talSave') downloadTalisman();
        else if (tgt.id === 'talShare') shareTalisman();
        else if (tgt.id === 'talClose') closeTalisman();
        else if (tgt.id === 'talNew') {
          closeTalisman();
          ui.wishStarting = true;
          ui.tab = 'wish';
          paint();
          deps.openModal('ritualModal');
        }
      });
    }
  }

  /* ───────────── 디버그 · 검증용 API ───────────── */
  function snapshot() {
    const r = state.ritual, W = state.wishLamp, a = activeWish();
    const today = todayKey();
    const done = r.lastDay === today;
    const streakShown = currentStreak(r, today);
    const cards = R0().cards || [];
    const ci = r.cardDay === today ? r.cardIdx : ritualCardIndex(today);
    const card = cards[ci % cards.length] || null;
    const cur = document.getElementById('ritualModal');
    const tal = document.getElementById('talismanModal');
    return {
      today, yesterday: kstShiftDay(today, -1),
      streak: { lastDay: r.lastDay, streak: r.streak, best: r.best, total: r.total, shown: streakShown, doneToday: done, broken: !done && !!r.lastDay && r.lastDay !== kstShiftDay(today, -1) && (r.streak || 0) > 0 },
      bell: { day: r.bellDay, taps: done ? 3 : tapsToday(), instrument: r.instrument },
      card: { day: r.cardDay, idx: ci, title: card ? card.title : null, line: card ? card.line : null },
      rewards: { sound3: !!r.sound3, gold7: !!r.gold7, healSound: !!r.healSound },
      wish: {
        active: a ? { ...a } : null, round: W.round || 0, historyLen: W.history.length,
        stage: a ? wishStage(a.day).key : null, stageName: a ? R0()[wishStage(a.day).nameKey] : null,
        day: a ? a.day : 0, litToday: !!(a && a.lastDay === today), hint: a && !a.doneDay ? (R0()[nextHintKey(a.day)] || '') : '',
        gold: !!(a && (a.gold || state.ritual.gold7)), gold7: !!state.ritual.gold7,
        canStart: !a || !!a.doneDay
      },
      ui: { tab: ui.tab, modalOpen: !!(cur && !cur.hidden), talismanOpen: !!(tal && !tal.hidden), wishStarting: ui.wishStarting, busy: ui.busy },
      fx: fxState(),
      stats: { ...stats },
      healAudio: (() => { try { return deps.Sfx.healingStatus(); } catch (e) { return null; } })()
    };
  }

  function inject(patch) {
    if (patch && patch.ritual) Object.assign(state.ritual, patch.ritual);
    if (patch && patch.wishLamp) {
      const p = patch.wishLamp;
      if (Object.prototype.hasOwnProperty.call(p, 'active')) state.wishLamp.active = p.active;
      if (Object.prototype.hasOwnProperty.call(p, 'history')) state.wishLamp.history = Array.isArray(p.history) ? p.history : [];
      if (Object.prototype.hasOwnProperty.call(p, 'round')) state.wishLamp.round = Number(p.round) || 0;
    }
    deps.save();
    paint();
    return snapshot();
  }
  /** QA용 — 진행 중인 소원등을 원하는 일차로 맞춘다 (오늘 이미 불 밝힘 여부 선택) */
  function setWishDay(day, opts = {}) {
    const a = activeWish();
    if (!a) return null;
    const today = todayKey();
    a.day = Math.max(1, Math.min(7, Number(day) || 1));
    a.lastDay = opts.litToday ? today : kstShiftDay(today, -1);
    if (opts.done) {
      a.doneDay = today;
      a.round = a.round || Math.max(state.wishLamp.round || 0, 0) + 1;
      a.gold = !!state.ritual.gold7;
      if (!state.wishLamp.history.some((h) => h.round === a.round && h.doneDay === today)) {
        state.wishLamp.history.push({ wish: a.wish, startDay: a.startDay, doneDay: today, round: a.round, gold: a.gold });
        state.wishLamp.round = Math.max(state.wishLamp.round || 0, a.round);
      }
    } else { a.doneDay = ''; }
    deps.save();
    paint();
    return snapshot();
  }
  function setStreak(n, opts = {}) {
    const today = todayKey();
    const r = state.ritual;
    r.streak = Math.max(0, Number(n) || 0);
    r.lastDay = opts.today ? today : kstShiftDay(today, -1);
    r.best = Math.max(r.best || 0, r.streak);
    r.bellDay = opts.today ? today : '';
    r.taps = opts.today ? 3 : 0;
    deps.save();
    paint();
    return snapshot();
  }
  function resetToday() {
    const today = todayKey();
    const r = state.ritual;
    r.lastDay = kstShiftDay(today, -1);
    r.bellDay = ''; r.taps = 0; r.cardDay = '';
    deps.save();
    paint();
    return snapshot();
  }

  /* 3일 연속 해금 힐링 사운드를 저장 상태대로 적용 (입장 후 호출) */
  function applyHealSound() {
    const r = state.ritual;
    try { deps.Sfx.setHealingSound(!!(r.sound3 && r.healSound)); } catch (e) { /* 무시 */ }
    return !!(r.sound3 && r.healSound);
  }

  bind();
  paintBadge();

  return {
    open, close, paint, repaint: paint, paintDaily, paintWish, paintBadge, paintTalismanChrome,
    setTab, tapBell, completeDaily, toggleHealSound,
    startWish, lightWish, onWishLightClick,
    showTalisman, closeTalisman, downloadTalisman, shareTalisman, drawTalisman, renderTalismanCanvas,
    applyHealSound, snapshot, inject, setWishDay, setStreak, resetToday,
    fxState, fxDismiss, fxSetHold, playDailyFx, playWishLitFx,
    state: snapshot, isOpen: () => { const el = document.getElementById('ritualModal'); return !!(el && !el.hidden); },
    kstDayKey, kstShiftDay, wishStage, ritualCardIndex
  };
}
