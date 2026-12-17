/* ============================================================
   온라인 사찰 — 3D 게임형 (v2.0.0)
   Three.js WebGL · 동자승 조작 · 합장/삼배 · 108염주 · 연등/촛불 공양
   ============================================================ */

import * as THREE from '../vendor/three.module.min.js';
import {
  LANTERN_TYPES, TYPE_ORDER, QUOTES, MALA_HEARTS, HAPJANG_MSGS, BOW_MSGS,
  BADGE_LABEL, WEIGHT_MESSAGES
} from './data.js';
import {
  store, save, ensureToday, award, addMerit, dailyQuoteIndex, fmtDate, fmtDateKo
} from './store.js';
import { Sfx } from './audio.js';
import { createMonk } from './avatar.js';
import { createWorld, MAP, canStand, groundHeightAt } from './world.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const state = store.state;
const num = (n) => Number(n || 0).toLocaleString('ko-KR');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vibrate = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* 무시 */ } };

/* ───────────── 전역 상태 ───────────── */
const ERRS = [];
window.addEventListener('error', (e) => { ERRS.push(String(e.message || e.error || e)); });
window.addEventListener('unhandledrejection', (e) => { ERRS.push(String(e.reason || e)); });

let renderer = null, scene = null, camera = null, world = null, monk = null;
let MENU_OPEN = false;
const player = { x: MAP.spawn.x, z: MAP.spawn.z, y: 0, rot: Math.PI, speed: 0 };
const cam = { yaw: 0.28, pitch: 0.3, dist: 10.4, curDist: 10.4, target: new THREE.Vector3(0, 1.45, MAP.spawn.z) };
const input = { keys: new Set(), joy: { x: 0, y: 0 } };
const raycaster = new THREE.Raycaster();
const pointerV = new THREE.Vector2();
const projV = new THREE.Vector3();
let elapsed = 0;

/* 스포트라이트 부스트 */
let boost = 0;
let bellCd = 0;
let hintTimer = 0, toastTimer = 0, popTimer = 0, promptTimer = 0;
let introDone = false, introStarted = 0;

const __temple = {
  ready: false, errors: ERRS, THREE,
  get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; },
  get world() { return world; }, get monk() { return monk; },
  get player() { return { x: player.x, y: player.y, z: player.z, rot: player.rot, speed: player.speed }; },
  get cam() { return { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist }; },
  state, isModalOpen,
  counts: () => (world ? world.counts() : null),
  teleport: (x, z) => { if (canStand(x, z)) { player.x = x; player.z = z; player.y = groundHeightAt(x, z); } },
  setCam: (yaw, pitch, dist) => { if (yaw != null) cam.yaw = yaw; if (pitch != null) cam.pitch = pitch; if (dist != null) cam.dist = dist; },
  frame: 0
};
window.__temple = __temple;

/* ───────────── 유틸 UI ───────────── */
function toast(msg, ms = 2200) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), ms);
}

function showFloater(text, opts = {}) {
  const wrap = $('#floaters');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'floater' + (opts.small ? ' floater--sm' : '');
  el.textContent = text;
  const w = window.innerWidth, h = window.innerHeight;
  let px = w / 2, py = h * 0.42;
  if (camera) {
    projV.set(player.x, player.y + (opts.dy || 1.95), player.z).project(camera);
    if (projV.z < 1) {
      px = (projV.x * 0.5 + 0.5) * w;
      py = (-projV.y * 0.5 + 0.5) * h;
    }
  }
  px = clamp(px, 60, w - 60);
  py = clamp(py, 130, h - 250);
  el.style.left = px + 'px';
  el.style.top = py + 'px';
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 1550);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.hidden = false;
  resetInput();
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = true;
}
function isModalOpen() {
  return ['lanternModal', 'candleModal', 'payModal', 'malaModal', 'quoteModal'].some((id) => {
    const el = document.getElementById(id);
    return el && !el.hidden;
  });
}
function resetInput() {
  input.keys.clear();
  input.joy.x = 0; input.joy.y = 0;
  const knob = $('#joyKnob'); if (knob) knob.style.transform = 'translate(0,0)';
  $('#joy') && $('#joy').classList.remove('is-active');
  joyPid = null;
}

/* ───────────── HUD ───────────── */
function updateHud() {
  const m = $('#meritTotal'); if (m) m.textContent = num(state.merit);
  const b = $('#bowsToday'); if (b) b.textContent = num(state.bows);
  const lt = $('#lanternTotal'); if (lt) lt.textContent = state.lanterns.length;
  const ct = $('#candleTotal'); if (ct) ct.textContent = state.candles.length;
  paintSoundBtn();
}
function paintSoundBtn() {
  const btn = $('#btnSound');
  if (!btn) return;
  btn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
  btn.setAttribute('aria-label', state.sound ? '소리 끄기' : '소리 켜기');
  const ic = $('#soundIcon'); if (ic) ic.textContent = state.sound ? '🔊' : '🔇';
}

/* ───────────── 동자승 행동 ───────────── */
function doHapjang() {
  if (MENU_OPEN || !monk || monk.busy || isModalOpen()) return;
  Sfx.wake();
  const ok = monk.playHapjang(() => {
    state.hapjang += 1;
    addMerit(10);
    award('hapjang1');
    save();
    Sfx.hapjang();
    vibrate(12);
    updateHud();
    showFloater('🙏 합장', { small: true });
    toast(pick(HAPJANG_MSGS), 1900);
  });
  if (ok) resetInput();
}

function doBow() {
  if (MENU_OPEN || !monk || monk.busy || isModalOpen()) return;
  Sfx.wake();
  const before = state.bows;
  const ok = monk.playBow((k) => {
    state.bows += 1;
    state.bowsTotal += 1;
    addMerit(30);
    award('bow1');
    if (state.bows >= state.goal) award('goal');
    save();
    updateHud();
    Sfx.bowStep(k);
    vibrate(30);
    showFloater(k + '배', { dy: 2.0 });
    if (k === 1) toast('삼배를 올리는 중 — 1배 · 2배 · 3배', 1500);
  }, () => {
    let msg = pick(BOW_MSGS);
    if (before < state.goal && state.bows >= state.goal) msg = `오늘의 목표 ${num(state.goal)}배를 채우셨습니다 🙏`;
    else if (state.bows % 21 === 0) msg = `${num(state.bows)}배 · 마음이 한결 가벼워집니다`;
    toast(msg, 2400);
  });
  if (ok) resetInput();
}

/* ───────────── 연등 · 촛불 상세 말풍선 ───────────── */
function showWishPop({ ico, type, name, wish }) {
  const pop = $('#wishPop');
  if (!pop) return;
  $('#wishPopIco').textContent = ico;
  $('#wishPopType').textContent = type;
  $('#wishPopName').textContent = name;
  $('#wishPopWish').textContent = wish;
  pop.hidden = false;
  clearTimeout(popTimer);
  popTimer = setTimeout(hideWishPop, 10000);
}
function hideWishPop() {
  const pop = $('#wishPop');
  if (pop) pop.hidden = true;
  clearTimeout(popTimer);
}

function showLanternDetail(id) {
  if (!id) return;
  const rec = world && world.lanterns.get(id);
  const item = state.lanterns.find((l) => l.id === id);
  if (item) {
    const t = LANTERN_TYPES[item.color] || LANTERN_TYPES.pink;
    showWishPop({
      ico: '🏮',
      type: `${t.label} · ${fmtDate(item.ts)} 점등 · 법당 천장`,
      name: `${item.name} 님의 소원`,
      wish: `“${item.wish}”`
    });
    Sfx.chime(0.07);
  } else if (rec) {
    showWishPop({ ico: '🏮', type: '법당의 기본 연등', name: '은은한 등불', wish: WEIGHT_MESSAGES.defaultLantern });
  }
}

function showCandleDetail(id) {
  if (!id) return;
  const item = state.candles.find((c) => c.id === id);
  if (item) {
    showWishPop({
      ico: '🕯️',
      type: `수능 · 합격 기원 촛불 · ${fmtDate(item.ts)} 점화 · 불상 앞 제단`,
      name: `${item.name} 님의 기원`,
      wish: `“${item.wish}”`
    });
    Sfx.chime(0.07);
  } else if (world && world.candles.get(id)) {
    showWishPop({ ico: '🕯️', type: '부처님 앞 기본 등불', name: '환한 등불', wish: WEIGHT_MESSAGES.defaultCandle });
  }
}

/* ───────────── 범종 ───────────── */
function ringBellByUser() {
  if (bellCd > 0) return;
  bellCd = 1.1;
  Sfx.wake();
  world.ringBell();
  Sfx.bell(0.34);
  vibrate([20, 30, 20]);
  showFloater('🔔', { dy: 2.4 });
  toast(WEIGHT_MESSAGES.bell, 2800);
}

/* ───────────── 연등 작성 시트 ───────────── */
let currentType = 'pink';
let pendingKind = null;

function renderTypePicker() {
  const wrap = $('#typePicker');
  if (!wrap) return;
  wrap.innerHTML = TYPE_ORDER.map((key) => {
    const t = LANTERN_TYPES[key];
    return `<button type="button" class="type-opt${key === currentType ? ' is-on' : ''}" data-type="${key}" role="radio" aria-checked="${key === currentType}" aria-label="${t.label}">
      <i class="mini-lamp" style="--c1:${t.css};--c2:${t.css2}"></i>
      <span class="type-opt-name">${t.short}</span>
      <span class="type-opt-hint">${t.hint}</span>
    </button>`;
  }).join('');
  wrap.querySelectorAll('.type-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentType = btn.dataset.type;
      renderTypePicker();
      updateLanternPreview();
      Sfx.uiClick();
    });
  });
}

function lampStyle(colorKey) {
  const t = LANTERN_TYPES[colorKey] || LANTERN_TYPES.pink;
  return `--c1:${t.css};--c2:${t.css2}`;
}

function updateLanternPreview() {
  const nameEl = $('#lanternName'), wishEl = $('#lanternWish');
  if (!nameEl || !wishEl) return;
  const name = nameEl.value.trim();
  const wish = wishEl.value.trim();
  $('#lanternPreviewArt').innerHTML = `<i class="mini-lamp" style="${lampStyle(currentType)}"></i>`;
  $('#lanternPreviewName').textContent = name || '이름을 적어 주세요';
  $('#lanternPreviewWish').textContent = wish || '소원이 이 축원표에 적힙니다';
  $('#wishCount').textContent = wishEl.value.length;
}
function updateCandlePreview() {
  const nameEl = $('#candleName'), wishEl = $('#candleWish');
  if (!nameEl || !wishEl) return;
  $('#candlePreviewName').textContent = nameEl.value.trim() || '수험생 이름을 적어 주세요';
  $('#candlePreviewWish').textContent = wishEl.value.trim() || '기원 문구가 금빛 명패에 적힙니다';
  $('#candleCount').textContent = wishEl.value.length;
}

function renderLanternList() {
  const wrap = $('#lanternList');
  if (!wrap) return;
  const items = state.lanterns.slice().reverse();
  $('#lanternTotal').textContent = items.length;
  if (!items.length) {
    wrap.innerHTML = `<p class="empty-note">아직 달아 둔 연등이 없습니다.<br>이름과 소원을 적어 첫 연등을 달아 보세요.</p>`;
    return;
  }
  wrap.innerHTML = items.map((l) => {
    const t = LANTERN_TYPES[l.color] || LANTERN_TYPES.pink;
    return `<div class="offering-item" data-lid="${esc(l.id)}" role="button" tabindex="0" aria-label="${esc(l.name)} 님의 ${esc(t.label)} 상세 보기">
      <span class="offering-thumb"><i class="mini-lamp" style="${lampStyle(l.color)}"></i></span>
      <span class="offering-body">
        <span class="offering-top"><span class="offering-type">${esc(t.short)} 소원등</span><span class="offering-date">${fmtDate(l.ts)}</span></span>
        <span class="offering-name">${esc(l.name)}</span>
        <span class="offering-wish">${esc(l.wish)}</span>
      </span>
      <button type="button" class="offering-del" data-del-lid="${esc(l.id)}" aria-label="연등 내리기">✕</button>
    </div>`;
  }).join('');
  wrap.querySelectorAll('.offering-item').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.offering-del')) return;
      const id = el.dataset.lid;
      closeModal('lanternModal');
      showLanternDetail(id);
    });
  });
  wrap.querySelectorAll('.offering-del').forEach((btn) => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); removeLantern(btn.dataset.delLid); });
  });
}

function renderCandleList() {
  const wrap = $('#candleList');
  if (!wrap) return;
  const items = state.candles.slice().reverse();
  $('#candleTotal').textContent = items.length;
  if (!items.length) {
    wrap.innerHTML = `<p class="empty-note">제단이 아직 비어 있습니다.<br>수험생 이름과 기원을 적어 촛불을 올려 보세요.</p>`;
    return;
  }
  wrap.innerHTML = items.map((c) => `
    <div class="offering-item" data-cid="${esc(c.id)}" role="button" tabindex="0" aria-label="${esc(c.name)} 님의 기원 촛불 상세 보기">
      <span class="offering-thumb"><i class="mini-candle"><b></b></i></span>
      <span class="offering-body">
        <span class="offering-top"><span class="offering-type">수능 촛불</span><span class="offering-date">${fmtDate(c.ts)}</span></span>
        <span class="offering-name">${esc(c.name)}</span>
        <span class="offering-wish">${esc(c.wish)}</span>
      </span>
      <button type="button" class="offering-del" data-del-cid="${esc(c.id)}" aria-label="촛불 끄기">✕</button>
    </div>`).join('');
  wrap.querySelectorAll('.offering-item').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.offering-del')) return;
      const id = el.dataset.cid;
      closeModal('candleModal');
      showCandleDetail(id);
    });
  });
  wrap.querySelectorAll('.offering-del').forEach((btn) => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); removeCandle(btn.dataset.delCid); });
  });
}

function removeLantern(id) {
  const item = state.lanterns.find((l) => l.id === id);
  if (!item) return;
  if (!window.confirm(`"${item.name}" 님의 소원 연등을 내릴까요?\n내리면 법당에서 사라집니다.`)) return;
  state.lanterns = state.lanterns.filter((l) => l.id !== id);
  if (world) { world.lanterns.remove(id); world.lanterns.reflow(state.lanterns); }
  save();
  renderLanternList();
  updateHud();
  toast('연등을 내렸습니다');
}

function removeCandle(id) {
  const item = state.candles.find((c) => c.id === id);
  if (!item) return;
  if (!window.confirm(`"${item.name}" 님의 기원 촛불을 끌까요?\n끄면 제단에서 사라집니다.`)) return;
  state.candles = state.candles.filter((c) => c.id !== id);
  if (world) { world.candles.remove(id); world.candles.reflow(state.candles); }
  save();
  renderCandleList();
  updateHud();
  toast('촛불을 끄고 제단을 정리했습니다');
}

function openLanternModal() {
  if (isModalOpen()) return;
  hideWishPop();
  renderTypePicker();
  updateLanternPreview();
  renderLanternList();
  openModal('lanternModal');
  Sfx.uiClick();
}
function openCandleModal() {
  if (isModalOpen()) return;
  hideWishPop();
  updateCandlePreview();
  renderCandleList();
  openModal('candleModal');
  Sfx.uiClick();
}

/* ───────────── 결제 확인 · 공양 올리기 ───────────── */
function openPay(kind) {
  pendingKind = kind;
  if (kind === 'lantern') {
    const t = LANTERN_TYPES[currentType];
    $('#payTitle').textContent = '소원 연등 달기';
    $('#payTypeLabel').textContent = t.label;
    $('#payTypeSub').textContent = '1등 · 이름과 소원 축원표 포함 · 법당 천장 점등';
    $('#payThumb').innerHTML = `<i class="mini-lamp" style="${lampStyle(currentType)}"></i>`;
    $('#payTest').textContent = '테스트로 달기';
  } else {
    $('#payTitle').textContent = '수능기원 촛불 올리기';
    $('#payTypeLabel').textContent = '수능 · 합격 기원 촛불';
    $('#payTypeSub').textContent = '1개 · 이름과 기원 명패 포함 · 불상 앞 제단 점화';
    $('#payThumb').innerHTML = `<i class="mini-candle"><b></b></i>`;
    $('#payTest').textContent = '테스트로 점화';
  }
  openModal('payModal');
  Sfx.uiClick();
}

function placeLantern() {
  const nameEl = $('#lanternName'), wishEl = $('#lanternWish');
  const name = nameEl.value.trim();
  const wish = wishEl.value.trim();
  const item = {
    id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name, wish, color: currentType, ts: Date.now()
  };
  state.lanterns.push(item);
  addMerit(100);
  award('lantern');
  save();
  world.lanterns.add(item, state.lanterns.length - 1);
  boost = 1;

  wishEl.value = '';
  updateLanternPreview();
  closeModal('lanternModal');
  renderLanternList();
  updateHud();
  Sfx.lanternPlaced();
  vibrate([15, 30, 15]);
  toast(`${name} 님의 소원 연등이 법당 천장에 걸렸습니다 🏮`, 2800);
  showFloater('🏮 +100 공덕', { small: true, dy: 1.4 });
  setTimeout(() => showLanternDetail(item.id), 1000);
}

function placeCandle() {
  const nameEl = $('#candleName'), wishEl = $('#candleWish');
  const name = nameEl.value.trim();
  const wish = wishEl.value.trim();
  const item = {
    id: 'C' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name, wish, ts: Date.now()
  };
  state.candles.push(item);
  addMerit(100);
  award('candle');
  save();
  world.candles.add(item, state.candles.length - 1);
  boost = 1;

  wishEl.value = '';
  updateCandlePreview();
  closeModal('candleModal');
  renderCandleList();
  updateHud();
  Sfx.candlePlaced();
  vibrate([15, 30, 15]);
  toast(`${name} 님의 기원 촛불이 부처님 앞에 켜졌습니다 🕯️`, 2800);
  showFloater('🕯️ +100 공덕', { small: true, dy: 1.4 });
  setTimeout(() => showCandleDetail(item.id), 1000);
}

/* ───────────── 108 염주 ───────────── */
const BEADS = 108;
let beadEls = [];
let malaPopTimer = 0;

function buildBeads() {
  const g = $('#beadGroup');
  if (!g) return;
  const NS = 'http://www.w3.org/2000/svg';
  const R = 136, cx = 160, cy = 160;
  g.innerHTML = '';
  const frag = document.createDocumentFragment();
  beadEls = [];
  for (let i = 0; i < BEADS; i++) {
    const a = -Math.PI / 2 + (i / BEADS) * Math.PI * 2;
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('class', 'bead' + (i % 27 === 0 ? ' marker' : ''));
    c.setAttribute('data-i', String(i));
    c.setAttribute('cx', (cx + R * Math.cos(a)).toFixed(2));
    c.setAttribute('cy', (cy + R * Math.sin(a)).toFixed(2));
    c.setAttribute('r', i % 27 === 0 ? '5.4' : '3.9');
    frag.appendChild(c);
    beadEls.push(c);
  }
  g.appendChild(frag);
}

function paintBeads() {
  const p = state.mala.progress;
  beadEls.forEach((b, i) => {
    const marker = i % 27 === 0;
    b.classList.toggle('done', i < p);
    b.classList.toggle('active', i === p - 1);
    let r = marker ? 5.4 : 3.9;
    if (i === p - 1) r = 6.4;
    else if (i === p) r = 4.8;
    b.setAttribute('r', String(r));
  });
}

function renderMala() {
  const mc = $('#malaCount'); if (mc) mc.textContent = state.mala.progress;
  const mr = $('#malaRounds'); if (mr) mr.textContent = state.mala.rounds;
  const mb = $('#malaBest'); if (mb) mb.textContent = state.mala.best;
  const md = $('#malaBadges'); if (md) md.textContent = state.mala.badges;
  paintBeads();
}

function showMalaPop(text) {
  const el = $('#malaPop');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(malaPopTimer);
  malaPopTimer = setTimeout(() => el.classList.remove('show'), 1150);
}

function openMala() {
  openModal('malaModal');
  renderMala();
  Sfx.uiClick();
  const done = $('#malaDone');
  if (done) {
    if (state.mala.progress >= BEADS) {
      $('#malaHeart').textContent = pick(MALA_HEARTS);
      done.hidden = false;
    } else {
      done.hidden = true;
    }
  }
}

function malaAdvance() {
  if (!state) return;
  if (state.mala.progress >= BEADS) return;
  state.mala.progress += 1;
  addMerit(1);
  Sfx.malaTick(state.mala.progress);
  vibrate(12);
  const center = $('#malaCenter');
  if (center) {
    center.classList.remove('pulse');
    void center.offsetWidth;
    center.classList.add('pulse');
  }
  if (state.mala.progress >= BEADS) {
    completeMala();
  } else {
    if (state.mala.progress === 1) showMalaPop('첫 알을 돌렸습니다');
    else if (state.mala.progress % 27 === 0) {
      Sfx.chime(0.11);
      showMalaPop(`${state.mala.progress}알 — 마음이 한결 고요해집니다`);
    }
    renderMala();
    save();
  }
  updateHud();
}

function completeMala() {
  state.mala.rounds += 1;
  state.mala.badges += 1;
  state.mala.best = Math.max(state.mala.best, state.mala.rounds);
  addMerit(972); // 염주알 108 + 완주 보너스 972 = 한 바퀴 공덕 1080
  award('mala108');
  save();
  renderMala();
  updateHud();
  Sfx.malaComplete();
  vibrate([20, 40, 20, 40, 30]);
  $('#malaHeart').textContent = pick(MALA_HEARTS);
  const done = $('#malaDone');
  if (done) done.hidden = false;
  showFloater('📿 108염주 완주!', { small: true, dy: 2.0 });
}

function resetMala(silent) {
  state.mala.progress = 0;
  save();
  const done = $('#malaDone');
  if (done) done.hidden = true;
  renderMala();
  updateHud();
  if (!silent) toast('염주를 처음 자리로 되돌렸습니다');
}

/* ───────────── 오늘의 법문 ───────────── */
function renderQuote(idx, animate) {
  const q = QUOTES[((idx % QUOTES.length) + QUOTES.length) % QUOTES.length];
  $('#quoteText').textContent = q.t;
  $('#quoteSource').textContent = q.s;
  $('#quoteDate').textContent = fmtDateKo();
  $('#quoteTotal').textContent = QUOTES.length;
  if (animate) {
    const card = $('#quoteCard');
    card.classList.remove('is-fading');
    void card.offsetWidth;
    card.classList.add('is-fading');
  }
}

/* ───────────── 렌더러 · 월드 초기화 ───────────── */
function setIntro(pct, status) {
  const bar = $('#introBar');
  if (bar) bar.style.width = Math.round(pct) + '%';
  if (status) { const s = $('#introStatus'); if (s) s.textContent = status; }
}

function showFatal(msg) {
  const err = $('#introError');
  if (err) { err.textContent = msg; err.hidden = false; }
  setIntro(100, '');
  const skip = $('#introSkip'); if (skip) skip.hidden = true;
}

function baseFov() {
  const a = window.innerWidth / Math.max(1, window.innerHeight);
  return a < 0.72 ? 64 : 52;
}

function resize() {
  if (!renderer || !camera) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = baseFov();
  camera.updateProjectionMatrix();
}

function finishIntro(skipped) {
  if (introDone) return;
  introDone = true;
  const intro = $('#intro');
  if (intro) intro.classList.add('is-gone');
  const hud = $('#hud'); if (hud) hud.classList.add('is-on');
  setIntro(100, '법당의 문이 열렸습니다');
  const hint = $('#hint');
  if (hint) {
    hint.classList.add('is-on');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hint.classList.remove('is-on'), 8000);
  }
  __temple.ready = true;
  const params = new URLSearchParams(location.search);
  const v = params.get('view');
  if (v === 'mala') setTimeout(openMala, 450);
  else if (v === 'wish') setTimeout(openLanternModal, 450);
  else if (v === 'quote') setTimeout(() => { renderQuote(dailyQuoteIndex(), false); openModal('quoteModal'); }, 450);
  if (skipped) Sfx.wake();
}

let skipRequested = false;
function bindIntro() {
  const skip = $('#introSkip');
  if (skip) skip.addEventListener('click', () => {
    Sfx.wake();
    setEnabledSound();
    if (!world) { skipRequested = true; setIntro(92, '바로 입장합니다...'); }
    else finishIntro(true);
  });
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const go = () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}

async function boot() {
  registerSW();
  ensureToday();
  bindIntro();
  setIntro(12, '산사의 아침 공기를 준비하는 중');
  introStarted = performance.now();

  // 웹폰트(명조) 준비 — 이름표 텍스처에 사용
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]); } catch (e) { /* 무시 */ }

  const canvas = $('#scene');
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); toast('그래픽을 다시 연결하는 중입니다...', 3000); });
  canvas.addEventListener('webglcontextrestored', () => {
    // 그래픽 컨텍스트가 복구되면 장면을 깨끗이 다시 그리기 위해 한 번만 새로고침
    try {
      const last = Number(sessionStorage.getItem('temple.ctxreloadAt') || 0);
      if (Date.now() - last > 30000) {
        sessionStorage.setItem('temple.ctxreloadAt', String(Date.now()));
        location.reload();
      }
    } catch (e) { /* 무시 */ }
  });
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch (e) {
    showFatal('이 브라우저에서는 3D 그래픽(WebGL)을 열 수 없습니다. 삼성 인터넷 또는 크롬 최신 버전에서 다시 열어 주세요.');
    return;
  }
  if (!renderer.getContext()) {
    showFatal('이 브라우저에서는 3D 그래픽(WebGL)을 열 수 없습니다.');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = !window.__noShadow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfeaf2, 46, 135);

  setIntro(34, '푸른 산과 기와지붕을 짓는 중');
  await nextFrame();
  world = createWorld(THREE, renderer);
  scene.add(world.root);
  scene.environment = world.envMap;
  scene.environmentIntensity = 0.42;

  setIntro(64, '법당의 연등과 금동불상을 모시는 중');
  await nextFrame();

  // 저장된 연등 · 촛불 복원
  state.lanterns.forEach((item, i) => {
    const rec = world.lanterns.add(item, i);
    rec.popActive = false;
    rec.spot = 0;
    rec.group.scale.setScalar(1);
  });
  state.candles.forEach((item, i) => {
    const rec = world.candles.add(item, i);
    rec.popActive = false;
    rec.spot = 0;
    rec.group.scale.setScalar(1);
  });

  setIntro(84, '동자승을 깨우는 중');
  await nextFrame();

  monk = createMonk(THREE);
  scene.add(monk.group);
  monk.group.position.set(player.x, 0, player.z);
  monk.group.rotation.y = player.rot;

  camera = new THREE.PerspectiveCamera(baseFov(), window.innerWidth / window.innerHeight, 0.1, 420);

  buildBeads();
  renderTypePicker();
  updateLanternPreview();
  updateCandlePreview();
  renderLanternList();
  renderCandleList();
  renderQuote(dailyQuoteIndex(), false);
  renderMala();
  updateHud();
  bindUI();
  bindControls();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 180));
  resize();
  updateCamera(0.016, true);

  setIntro(100, '법당의 문이 열렸습니다');
  requestAnimationFrame(frame);

  // 최소 인트로 연출 시간 후 입장
  const wait = skipRequested ? 0 : Math.max(0, 1350 - (performance.now() - introStarted));
  setTimeout(() => {
    if (!introDone) finishIntro(false);
  }, wait);

}

function nextFrame() {
  return new Promise((r) => requestAnimationFrame(() => r()));
}

/* ───────────── 카메라 · 이동 ───────────── */
const _tmpTarget = new THREE.Vector3();
function updateCamera(dt, snap) {
  if (!camera) return;
  const inside = player.z < -4.55;
  const maxDist = inside ? 5.6 : 11.5;
  const minDist = inside ? 2.2 : 3.2;
  if (cam.dist < minDist) cam.dist = minDist;
  if (cam.dist > 11.5) cam.dist = 11.5;
  const targetDist = Math.min(cam.dist, maxDist);
  cam.curDist += (targetDist - cam.curDist) * (snap ? 1 : (1 - Math.exp(-dt * 5)));

  _tmpTarget.set(player.x, player.y + (inside ? 1.62 : 1.45), player.z);
  cam.target.lerp(_tmpTarget, snap ? 1 : (1 - Math.exp(-dt * 9)));

  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  let cx = cam.target.x + Math.sin(cam.yaw) * cp * cam.curDist;
  let cy = cam.target.y + sp * cam.curDist;
  let cz = cam.target.z + Math.cos(cam.yaw) * cp * cam.curDist;

  if (inside) {
    cx = clamp(cx, -6.05, 6.05);
    cz = clamp(cz, -13.7, 40);
    cy = clamp(cy, 1.45, 4.55);
  } else {
    const g = groundHeightAt(cx, cz);
    if (cy < g + 0.55) cy = g + 0.55;
    if (cz < -4.55 && Math.abs(cx) < 7.2) cy = Math.min(cy, 4.55);
  }
  camera.position.set(cx, cy, cz);
  camera.lookAt(cam.target);
}

function updatePlayer(dt) {
  let ix = 0, iz = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) iz += 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) iz -= 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ix -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ix += 1;
  ix += input.joy.x;
  iz += input.joy.y;
  let mag = Math.hypot(ix, iz);
  if (mag > 1) { ix /= mag; iz /= mag; mag = 1; }

  const actionLock = !!(monk && monk.busy);
  if (!introDone || MENU_OPEN || isModalOpen() || actionLock) { ix = 0; iz = 0; mag = 0; }

  const fwdX = -Math.sin(cam.yaw), fwdZ = -Math.cos(cam.yaw);
  const rightX = Math.cos(cam.yaw), rightZ = -Math.sin(cam.yaw);
  const mx = rightX * ix + fwdX * iz;
  const mz = rightZ * ix + fwdZ * iz;
  const mlen = Math.hypot(mx, mz);

  const targetSpeed = Math.min(1, mlen) * 3.4;
  player.speed += (targetSpeed - player.speed) * Math.min(1, dt * 10);

  if (mlen > 0.04 && player.speed > 0.08) {
    const nx = mx / mlen, nz = mz / mlen;
    const step = player.speed * dt;
    const sub = Math.max(1, Math.ceil(step / 0.18));
    for (let s = 0; s < sub; s++) {
      const sx = player.x + nx * step / sub;
      const sz = player.z + nz * step / sub;
      if (canStand(sx, player.z)) player.x = sx;
      if (canStand(player.x, sz)) player.z = sz;
    }
    const targetRot = Math.atan2(nx, nz);
    let diff = targetRot - player.rot;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.rot += diff * (1 - Math.exp(-dt * 11));
  } else {
    player.speed *= Math.max(0, 1 - dt * 12);
    if (player.speed < 0.02) player.speed = 0;
  }

  const gy = groundHeightAt(player.x, player.z);
  player.y += (gy - player.y) * (1 - Math.exp(-dt * 16));
  if (monk) {
    monk.group.position.set(player.x, player.y, player.z);
    monk.group.rotation.y = player.rot;
  }
}

/* ───────────── 프롬프트 ───────────── */
let promptAction = null;
function updatePrompt() {
  const el = $('#prompt');
  if (!el) return;
  if (!introDone || isModalOpen() || MENU_OPEN) { el.hidden = true; promptAction = null; return; }
  let text = null;
  if (player.z < -4.6) {
    if (player.z < -8.0) { text = '🕯️ 부처님 앞 제단 · 수능기원 촛불 올리기 (3,000원)'; promptAction = openCandleModal; }
    else { text = '🏮 법당 천장 · 소원 연등 달기 (3,000원)'; promptAction = openLanternModal; }
  } else if (Math.hypot(player.x - MAP.bellPos.x, player.z - MAP.bellPos.z) < 4.0) {
    text = '🔔 범종 울리기'; promptAction = ringBellByUser;
  }
  if (text) {
    if (el.textContent !== text) el.textContent = text;
    el.hidden = false;
    const hintEl = $('#hint');
    if (hintEl) hintEl.classList.remove('is-on');
  } else {
    el.hidden = true;
    promptAction = null;
  }
}

/* ───────────── 조이스틱 · 화면 조작 ───────────── */
let joyPid = null;
function bindJoystick() {
  const joy = $('#joy'), knob = $('#joyKnob');
  if (!joy || !knob) return;
  const move = (e) => {
    if (e.pointerId !== joyPid) return;
    const r = joy.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    const max = r.width * 0.3;
    if (d > max) { dx *= max / d; dy *= max / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    input.joy.x = clamp(dx / max, -1, 1);
    input.joy.y = clamp(-dy / max, -1, 1);
  };
  const end = (e) => {
    if (e.pointerId !== joyPid) return;
    joyPid = null;
    joy.classList.remove('is-active');
    knob.style.transform = 'translate(0,0)';
    input.joy.x = 0; input.joy.y = 0;
    try { joy.releasePointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
  };
  joy.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (joyPid !== null) return;
    joyPid = e.pointerId;
    try { joy.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    joy.classList.add('is-active');
    move(e);
  });
  joy.addEventListener('pointermove', move);
  joy.addEventListener('pointerup', end);
  joy.addEventListener('pointercancel', end);
}

function bindStageControls() {
  const stage = $('#stage');
  if (!stage) return;
  const pointers = new Map();
  let dragId = null, pinchPrev = 0;

  const twoDist = () => {
    const arr = Array.from(pointers.values());
    if (arr.length < 2) return 0;
    return Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
  };

  stage.addEventListener('pointerdown', (e) => {
    if (!introDone) return;
    if (pointers.size >= 2) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    if (pointers.size === 1) dragId = e.pointerId;
    else if (pointers.size === 2) { dragId = null; pinchPrev = twoDist(); }
  });

  stage.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) {
      const d = twoDist();
      if (pinchPrev > 0 && d > 0) cam.dist = clamp(cam.dist * (pinchPrev / d), 3.2, 11.5);
      pinchPrev = d;
      return;
    }
    if (dragId === e.pointerId && isModalOpen() === false) {
      cam.yaw -= dx * 0.0056;
      cam.pitch = clamp(cam.pitch - dy * 0.0042, 0.13, 1.12);
    }
  });

  const up = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    if (pointers.size === 1) {
      const rest = pointers.entries().next().value;
      dragId = rest[0];
      pinchPrev = 0;
      return;
    }
    if (pointers.size === 0) {
      dragId = null;
      pinchPrev = 0;
      const dt = performance.now() - p.t;
      const moved = Math.hypot(e.clientX - p.sx, e.clientY - p.sy);
      if (moved < 10 && dt < 450 && e.type === 'pointerup' && !isModalOpen()) {
        onTap(e.clientX, e.clientY);
      }
    }
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.dist = clamp(cam.dist * Math.exp(e.deltaY * 0.0012), 3.2, 11.5);
  }, { passive: false });

  // 더블탭 확대 방지
  stage.addEventListener('dblclick', (e) => e.preventDefault());
}

function onTap(clientX, clientY) {
  if (!renderer || !camera || !world) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerV.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerV.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerV, camera);
  const hits = raycaster.intersectObjects(world.hitMeshes, false);
  if (!hits.length) return;
  const ud = hits[0].object.userData || {};
  if (ud.kind === 'lantern') showLanternDetail(ud.id);
  else if (ud.kind === 'candle') showCandleDetail(ud.id);
  else if (ud.kind === 'bell') ringBellByUser();
}

function bindKeyboard() {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      const order = ['wishPop', 'payModal', 'lanternModal', 'candleModal', 'quoteModal'];
      let closed = false;
      for (const id of order) {
        const el = document.getElementById(id);
        if (el && !el.hidden) { el.hidden = true; closed = true; break; }
      }
      if (!closed) {
        const mala = $('#malaModal');
        if (mala && !mala.hidden) {
          const done = $('#malaDone');
          if (done && !done.hidden) done.hidden = true; else mala.hidden = true;
        }
      }
      return;
    }
    if (isModalOpen()) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
      input.keys.add(e.code);
    }
    if (e.code === 'Space') { e.preventDefault(); doHapjang(); }
    if (e.code === 'KeyE') { e.preventDefault(); doBow(); }
  });
  window.addEventListener('keyup', (e) => { input.keys.delete(e.code); });
  window.addEventListener('blur', () => input.keys.clear());
}

/* ───────────── UI 이벤트 ▲ ───────────── */
function bindUI() {
  const on = (sel, fn) => { const el = $(sel); if (el) el.addEventListener('click', fn); };

  on('#btnHapjang', doHapjang);
  on('#btnBow', doBow);
  on('#btnMala', () => { Sfx.wake(); openMala(); });
  on('#btnLantern', () => { Sfx.wake(); openLanternModal(); });
  on('#btnCandle', () => { Sfx.wake(); openCandleModal(); });
  on('#prompt', () => { if (promptAction) promptAction(); });
  on('#wishPopClose', hideWishPop);

  on('#btnQuote', () => {
    renderQuote(dailyQuoteIndex(), false);
    openModal('quoteModal');
    Sfx.uiClick();
  });
  on('#btnNewQuote', () => {
    let next = Math.floor(Math.random() * QUOTES.length);
    if (next === state.quote.idx) next = (next + 1) % QUOTES.length;
    state.quote.idx = next;
    state.quote.day = ''; // dailyQuoteIndex가 오늘 날짜로 다시 고정하지 않도록
    save();
    renderQuote(next, true);
    Sfx.woodblock(0.2);
  });

  on('#btnSound', () => {
    state.sound = !state.sound;
    save();
    Sfx.wake();
    Sfx.setEnabled(state.sound);
    paintSoundBtn();
    toast(state.sound ? '소리를 켰습니다 · 바람 · 물소리 · 염불 화음' : '소리를 껐습니다');
  });

  // data-close 로 모든 배경/닫기 버튼 처리
  document.addEventListener('click', (e) => {
    const c = e.target.closest && e.target.closest('[data-close]');
    if (c) closeModal(c.dataset.close);
  });

  // 연등 폼
  const ln = $('#lanternName'), lw = $('#lanternWish');
  if (ln) ln.addEventListener('input', updateLanternPreview);
  if (lw) lw.addEventListener('input', updateLanternPreview);
  on('#btnPayLantern', () => {
    const name = ln.value.trim(), wish = lw.value.trim();
    if (!name) { toast('연등에 적을 이름을 먼저 적어 주세요'); ln.focus(); return; }
    if (!wish) { toast('소원을 한 줄 적어 주세요'); lw.focus(); return; }
    openPay('lantern');
  });

  // 촛불 폼
  const cn = $('#candleName'), cw = $('#candleWish');
  if (cn) cn.addEventListener('input', updateCandlePreview);
  if (cw) cw.addEventListener('input', updateCandlePreview);
  on('#btnPayCandle', () => {
    const name = cn.value.trim(), wish = cw.value.trim();
    if (!name) { toast('수험생(기도 대상) 이름을 적어 주세요'); cn.focus(); return; }
    if (!wish) { toast('합격 기원 문구를 적어 주세요'); cw.focus(); return; }
    openPay('candle');
  });

  // 결제 확인
  on('#payCancel', () => { pendingKind = null; closeModal('payModal'); });
  on('#payTest', () => {
    const kind = pendingKind;
    pendingKind = null;
    closeModal('payModal');
    if (kind === 'lantern') placeLantern();
    else if (kind === 'candle') placeCandle();
  });

  // 108 염주
  const stage = $('#malaStage');
  if (stage) {
    stage.addEventListener('pointerdown', (e) => { e.preventDefault(); malaAdvance(); });
  }
  on('#malaClose', () => closeModal('malaModal'));
  on('#malaReset', () => resetMala(false));
  on('#malaDoneClose', () => { closeModal('malaModal'); });
  on('#malaDoneAgain', () => resetMala(true));

  // 첫 사용자 동작에 오디오 깨우기
  document.addEventListener('pointerdown', function onFirst() {
    document.removeEventListener('pointerdown', onFirst);
    Sfx.wake();
    if (!state.sound) Sfx.setEnabled(false);
  }, { once: true });
}

function setEnabledSound() {
  Sfx.setEnabled(!!state.sound);
}

function bindControls() {
  bindJoystick();
  bindStageControls();
  bindKeyboard();
}

/* ───────────── 메인 루프 ───────────── */
let lastNow = 0, fpsFrames = 0, fpsAcc = 0, tuned = false, goodWindows = 0;
function frame(nowMs) {
  requestAnimationFrame(frame);
  const now = nowMs / 1000;
  if (!lastNow) lastNow = now;
  let dt = now - lastNow;
  lastNow = now;
  const rawDt = Math.min(1, dt);
  if (dt > 0.1) dt = 0.1;
  if (dt <= 0) dt = 0.0001;
  elapsed += dt;
  __temple.frame += 1;

  if (bellCd > 0) bellCd -= dt;

  updatePlayer(dt);
  if (monk) monk.update(dt, elapsed, player.speed);
  if (world) {
    world.update(elapsed, dt);
    // 스포트라이트 부스트 (새 연등/촛불 강조)
    if (boost > 0) {
      boost = Math.max(0, boost - dt * 0.42);
      const b = Math.sin(Math.min(1, boost) * Math.PI * 0.5);
      world.lights.lanternLight.intensity = 7 + b * 26;
      world.lights.hallLight.intensity = 14 + b * 16;
    }
  }
  updateCamera(dt);

  promptTimer += dt;
  if (promptTimer > 0.12) { promptTimer = 0; updatePrompt(); }

  renderer.render(scene, camera);

  // 저사양 자동 화질 조정 (30프레임 평균이 28fps 미만이면 해상도·그림자를 낮춤)
  if (!tuned && !window.__holdQuality) {
    fpsFrames++; fpsAcc += rawDt;
    if (fpsFrames >= 30 && introDone) {
      const fps = fpsFrames / Math.max(0.001, fpsAcc);
      __temple.measuredFps = Math.round(fps);
      fpsFrames = 0; fpsAcc = 0;
      if (fps < 28) {
        renderer.setPixelRatio(1.0);
        resize();
        renderer.shadowMap.enabled = false;
        scene.traverse((o) => {
          if (o.isMesh && o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach((m) => { m.needsUpdate = true; });
          }
        });
        __temple.lowQuality = true;
        tuned = true;
      } else {
        goodWindows += 1;
        if (goodWindows >= 3) tuned = true;
      }
    }
  }
}

/* ───────────── 시작 ───────────── */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

// 메뉴(모달) 열림 상태를 추적해 이동 잠금
setInterval(() => { MENU_OPEN = isModalOpen(); }, 120);
