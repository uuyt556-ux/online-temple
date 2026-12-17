/* ============================================================
   온라인 사찰 — 마음의 법당 (v1.0.0)
   무료 : 법당 입장 · 합장/절하기 · 108염주 · 오늘의 법문 · 사운드
   유료 : 소원 연등 달기 3,000원 · 수능기원 촛불 올리기 3,000원
   ============================================================ */
'use strict';

/* ───────────── 저장 ───────────── */
const KEY = 'onlineTemple.v1';

const LANTERN_TYPES = {
  white: { label: '백련 소원등', short: '백련', hint: '맑은 마음', petalA: '#ffffff', petalB: '#ffd2e2', edge: '#e9b8c9', core: '#ffe9c6' },
  pink: { label: '홍련 소원등', short: '홍련', hint: '따뜻한 축원', petalA: '#fff0f6', petalB: '#ff8cb6', edge: '#df6f97', core: '#ffe4c4' },
  gold: { label: '금련 소원등', short: '금련', hint: '빛나는 소망', petalA: '#fff6da', petalB: '#f0a63a', edge: '#cd8827', core: '#fff0b8' },
  blue: { label: '청련 소원등', short: '청련', hint: '고요한 평안', petalA: '#eef5ff', petalB: '#82b1ec', edge: '#6b98d4', core: '#ffeccb' }
};
const TYPE_ORDER = ['white', 'pink', 'gold', 'blue'];

const QUOTES = [
  { t: '마음이 고요하면 세상도 고요하다. 흔들리는 것은 늘 마음이지 세상이 아니다.', s: '법구경' },
  { t: '一切唯心造 — 모든 것은 마음이 짓는다. 마음을 다스리면 세상이 달라진다.', s: '화엄경' },
  { t: '색즉시공 공즉시색. 있는 그대로 보면 붙잡을 것도 버릴 것도 없다.', s: '반야심경' },
  { t: '과거를 좇지 말고 미래를 동경하지 말라. 지금 이 순간이 가장 소중하다.', s: '법구경' },
  { t: '만족할 줄 아는 사람이 가장 부유한 사람이다.', s: '법구경' },
  { t: '미워하는 마음은 뜨거운 숯을 쥐고 있는 것과 같다. 나부터 데인다.', s: '전해 오는 말' },
  { t: '한 생각 돌이키면 바로 피안이다. 어두운 마음도 돌아서면 밝아진다.', s: '화엄경' },
  { t: '밥을 먹을 때는 밥을 먹고, 잠을 잘 때는 잠을 자라. 그리하면 온 세상이 평안하다.', s: '조주 선사' },
  { t: '산은 산이요 물은 물이요. 있는 그대로의 나를 인정하는 데서 평안이 시작된다.', s: '성철 스님' },
  { t: '무소유란 아무것도 갖지 않는 것이 아니라 불필요한 것을 갖지 않는 것이다.', s: '법정 스님' },
  { t: '인연이 있으면 만나고 인연이 다하면 떠난다. 오는 사람 붙잡지 말고 가는 사람 잡지 말라.', s: '전해 오는 말' },
  { t: '지금 나에게 일어나는 어려움은 나를 단단하게 만드는 스승이다.', s: '선사 어록' },
  { t: '진흙 속에서 피어난 연꽃처럼, 어려움 속에서 마음의 향기가 피어난다.', s: '화엄경' },
  { t: '비우면 채워진다. 빈 그릇이 더 많은 것을 담을 수 있다.', s: '선사 어록' },
  { t: '남을 탓하기 전에 내 마음을 한 번 돌아보라. 거기서 다툼이 끝난다.', s: '법구경' },
  { t: '작은 선행 하나가 세상을 밝힌다. 오늘 누군가에게 한 번 웃어 주라.', s: '전해 오는 말' },
  { t: '한 송이 꽃을 보면 온 세상이 보인다. 작은 것에 감사하는 마음이 큰 복을 부른다.', s: '선사 어록' },
  { t: '걱정은 아직 오지 않은 일을 미리 겪는 일이다. 지금 숨을 한 번 깊이 쉬어라.', s: '전해 오는 말' },
  { t: '화가 날 때는 세 번 숨을 쉬고 세 걸음 걸어라. 마음이 한 걸음 물러나면 길이 보인다.', s: '전해 오는 말' },
  { t: '내가 누군가를 봐 주는 만큼 내 세상도 넓어진다.', s: '법구경' },
  { t: '오늘 할 수 있는 일을 내일로 미루지 말라. 오늘의 한 걸음이 내일의 길이 된다.', s: '전해 오는 말' },
  { t: '염불 한 소리에 만 가지 근심이 사라지고, 합장 한 번에 마음이 가벼워진다.', s: '전해 오는 말' },
  { t: '고요한 곳에 있으면 마음이 맑아지고, 맑은 마음은 사물을 바르게 본다.', s: '법구경' },
  { t: '기쁨도 슬픔도 지나간다. 그래서 오늘은 조금 더 다정해도 괜찮다.', s: '전해 오는 말' }
];

const MALA_HEARTS = [
  '백여덟 번의 마음이 모여 오늘 하루를 환히 밝혔습니다.',
  '한 알 한 알 내려놓으니 마음자리가 조금 비었습니다.',
  '염주를 놓을 때, 잡고 있던 걱정도 함께 놓아보세요.',
  '오늘의 정성이 가족의 평안으로 이어지기를 바랍니다.',
  '백여덟 번의 소리 끝에, 고요가 남았습니다.'
];

const HAPJANG_MSGS = ['합장하셨습니다. 마음이 고요해집니다.', '두 손을 모으니 마음도 모입니다.', '잠시 숨을 고르고 다시 나아가세요.'];
const BOW_MSGS = ['절하셨습니다. 한 배의 정성이 쌓였습니다.', '몸을 낮추니 마음이 가벼워집니다.', '부처님께 마음을 올렸습니다.'];

const BADGE_LABEL = {
  hapjang1: '첫 합장',
  bow1: '첫 절',
  goal: '오늘 목표 달성',
  mala108: '108 염주 완주',
  lantern: '첫 연등',
  candle: '첫 촛불'
};

/* ───────────── 상태 ───────────── */
function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function fmtDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}
function fmtDateKo(d = new Date()) {
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function defaultState() {
  return {
    v: 1,
    merit: 0,
    goal: 21,
    day: dayKey(),
    bows: 0,
    bowsTotal: 0,
    hapjang: 0,
    mala: { progress: 0, rounds: 0, best: 0, badges: 0 },
    lanterns: [],
    candles: [],
    badges: [],
    sound: true,
    quote: { day: '', idx: 0 },
    goldInterest: false
  };
}

let state = loadState();

function loadState() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    const merged = Object.assign(base, saved);
    merged.mala = Object.assign(base.mala, saved.mala || {});
    merged.quote = Object.assign(base.quote, saved.quote || {});
    if (!Array.isArray(merged.lanterns)) merged.lanterns = [];
    if (!Array.isArray(merged.candles)) merged.candles = [];
    if (!Array.isArray(merged.badges)) merged.badges = [];
    return merged;
  } catch (e) {
    return base;
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 실패는 조용히 무시 */ }
}

function ensureToday() {
  const today = dayKey();
  if (state.day !== today) {
    state.day = today;
    state.bows = 0;
    state.hapjang = 0;
    state.mala.progress = 0;
    state.mala.rounds = 0;
    save();
  }
}

/* ───────────── 유틸 ───────────── */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function num(n) { return Number(n || 0).toLocaleString('ko-KR'); }
function shorten(str, n) {
  const s = String(str || '');
  return s.length > n ? s.slice(0, n) + '…' : s;
}
function vibrate(ms) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* 무시 */ }
}
function wrapText(str, per, maxLines) {
  const s = String(str || '').replace(/\s+/g, ' ').trim();
  if (!s) return [];
  const lines = [];
  let i = 0;
  while (i < s.length && lines.length < maxLines) {
    let chunk = s.slice(i, i + per);
    // 공백이 가까우면 그 자리에서 끊는다
    const sp = chunk.lastIndexOf(' ');
    if (sp > per * 0.5 && i + sp < s.length - 1) chunk = chunk.slice(0, sp);
    lines.push(chunk);
    i += chunk.length;
    while (s[i] === ' ') i++;
  }
  if (i < s.length && lines.length) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/[\s,·]$/, '') + '…';
  }
  return lines;
}

let toastTimer = null;
function toast(msg, ms = 2200) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), ms);
}

/* ───────────── 연등 마크업 (연꽃 등 + 축원표) ───────────── */
function lanternHTML(color, opt = {}) {
  const key = LANTERN_TYPES[color] ? color : 'pink';
  const name = (opt.name || '').trim();
  const wish = (opt.wish || '').trim();
  const showTag = opt.tag !== false;
  const cls = 'lamp' + (opt.compact ? ' lamp--sm' : '');
  return `<span class="${cls}">
      <img class="lamp-img" src="./assets/lantern-${key}.webp" alt="" loading="lazy" decoding="async" draggable="false">
      ${showTag ? `<span class="lamp-tag">
        <span class="lamp-tag-name">${esc(shorten(name, 9) || '이름')}</span>
        ${opt.compact ? '' : `<span class="lamp-tag-wish">${esc(wish || '소원이 이 축원표에 적힙니다')}</span>`}
      </span>` : ''}
    </span>`;
}

/* ───────────── 촛불 SVG ───────────── */
let uidSeq = 0;

function candleSVG(opt = {}) {
  const u = 'c' + (++uidSeq);
  return `<svg viewBox="0 0 60 88" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="fl${u}" cx="50%" cy="72%" r="62%">
        <stop offset="0" stop-color="#fff6cf"/>
        <stop offset="0.45" stop-color="#ffcf6d"/>
        <stop offset="1" stop-color="#f0a23c"/>
      </radialGradient>
      <radialGradient id="cg${u}">
        <stop offset="0" stop-color="#ffca70" stop-opacity="0.85"/>
        <stop offset="0.55" stop-color="#ffb45c" stop-opacity="0.28"/>
        <stop offset="1" stop-color="#ffb45c" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="wg${u}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#efe0c4"/>
        <stop offset="0.35" stop-color="#fffaf0"/>
        <stop offset="1" stop-color="#e7d5b4"/>
      </linearGradient>
      <linearGradient id="br${u}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#9a6c28"/>
        <stop offset="0.4" stop-color="#f4d693"/>
        <stop offset="1" stop-color="#a87730"/>
      </linearGradient>
    </defs>
    <ellipse class="flame-glow" cx="30" cy="24" rx="20" ry="23" fill="url(#cg${u})"/>
    <g class="flame">
      <path d="M30 10.5 C36 18.5 37.4 26.5 30 34.5 C22.6 26.5 24 18.5 30 10.5 Z" fill="url(#fl${u})"/>
      <g class="flame-inner">
        <path d="M30 19 C32.8 23 33.2 28 30 31.8 C26.8 28 27.2 23 30 19 Z" fill="#fff9e2"/>
      </g>
    </g>
    <path d="M30 34.5 v3.6" stroke="#4a3a25" stroke-width="1.1" stroke-linecap="round"/>
    <rect x="23.6" y="37.4" width="12.8" height="31" rx="3.4" fill="url(#wg${u})"/>
    <rect x="26.2" y="39.8" width="2.1" height="25" rx="1" fill="#fffdf6" opacity="0.55"/>
    <path d="M23.8 45.5 q-1.7 3.6 0 6.6" stroke="#f2e6cd" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="30" cy="68.2" rx="11.6" ry="2.6" fill="#e9ca86"/>
    <path d="M18.4 68.2 h23.2 l-2.7 7.4 h-17.8 z" fill="url(#br${u})"/>
    <rect x="28.5" y="75.2" width="3" height="7.4" fill="url(#br${u})"/>
    <ellipse cx="30" cy="82.8" rx="10.6" ry="3.2" fill="#8f6524"/>
    <ellipse cx="30" cy="81.8" rx="10.6" ry="2.8" fill="#d9ae5c"/>
  </svg>`;
}

/* ───────────── 사운드 (Web Audio 합성) ───────────── */
const Sfx = (() => {
  let ctx = null, master = null, amb = null, enabled = true, chimeTimer = null, noise = null;

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function brownNoise(sec) {
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    }
    return buf;
  }

  function whiteNoise(sec) {
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function resume() {
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  /* 목탁 "똑" */
  function woodblock(vol = 0.5) {
    if (!ctx || !enabled) return;
    resume();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(760, t);
    o.frequency.exponentialRampToValueAtTime(210, t + 0.075);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 950;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 0.9, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    o.connect(bp); bp.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.22);

    const src = ctx.createBufferSource();
    src.buffer = whiteNoise(0.05);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 1400;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.35, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    src.connect(hp); hp.connect(ng); ng.connect(master);
    src.start(t);
  }

  /* 풍경 (바람 종) */
  function chime(vol = 0.14) {
    if (!ctx || !enabled) return;
    resume();
    const t = ctx.currentTime + 0.01;
    const base = 1046 * (0.97 + Math.random() * 0.06);
    [1, 1.51, 2.03, 2.71].forEach((p, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * p;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol / (i + 1.3), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 + i * 0.5);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 3.4);
    });
  }

  function startAmbient() {
    if (!ctx || amb || !enabled) return;
    const src = ctx.createBufferSource();
    src.buffer = brownNoise(4);
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 480;
    lp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 3.5);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start();

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.06;
    const lg = ctx.createGain();
    lg.gain.value = 0.05;
    lfo.connect(lg); lg.connect(g.gain);
    lfo.start();

    amb = { src, lfo, g };
    scheduleChime();
  }

  function stopAmbient() {
    if (!amb) return;
    try {
      amb.g.gain.cancelScheduledValues(ctx.currentTime);
      amb.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      const a = amb;
      setTimeout(() => { try { a.src.stop(); a.lfo.stop(); } catch (e) { /* 무시 */ } }, 700);
    } catch (e) { /* 무시 */ }
    amb = null;
    clearTimeout(chimeTimer);
  }

  function scheduleChime() {
    clearTimeout(chimeTimer);
    chimeTimer = setTimeout(() => {
      if (enabled && amb) { chime(0.1); scheduleChime(); }
    }, 9000 + Math.random() * 12000);
  }

  function setEnabled(on) {
    enabled = !!on;
    if (!ctx) return;
    resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(enabled ? 1 : 0, ctx.currentTime + 0.25);
    if (enabled) startAmbient(); else stopAmbient();
  }

  function wake() {
    if (!init()) return;
    resume();
    master.gain.linearRampToValueAtTime(enabled ? 1 : 0, ctx.currentTime + 0.4);
    if (enabled) startAmbient();
    noise = true;
  }

  return { woodblock, chime, setEnabled, wake };
})();

/* ───────────── 화면 ───────────── */
let currentView = 'hall';
let currentSeg = 'lantern';
let currentType = 'pink';
let pendingKind = null;

const monkEl = $('#monk');
const monkHapjangImg = $('#monkHapjang');
const monkBowImg = $('#monkBow');

/* 인트로 */
function runIntro() {
  const bar = $('#introBar');
  const intro = $('#intro');
  bar.style.transition = 'width 1.15s linear';
  requestAnimationFrame(() => { bar.style.width = '100%'; });
  setTimeout(closeIntro, 1250);
}
function closeIntro() {
  const intro = $('#intro');
  if (!intro || intro.classList.contains('is-leaving')) return;
  intro.classList.add('is-leaving');
  setTimeout(() => { intro.style.display = 'none'; }, 900);
  Sfx.chime(0.12);
}
$('#introSkip').addEventListener('click', closeIntro);

/* 탭 */
function switchView(name) {
  currentView = name;
  $$('.view').forEach((v) => v.classList.toggle('is-active', v.id === 'view-' + name));
  $$('.tab').forEach((t) => {
    const on = t.dataset.view === name;
    t.classList.toggle('is-active', on);
    if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  });
}
$$('.tab').forEach((t) => t.addEventListener('click', () => {
  switchView(t.dataset.view);
  if (t.dataset.view === 'hall') { renderRack(); renderShelf(); }
}));

/* 공양 세그먼트 */
function switchSeg(kind) {
  currentSeg = kind;
  const isL = kind === 'lantern';
  $('#segLanternBtn').classList.toggle('is-on', isL);
  $('#segCandleBtn').classList.toggle('is-on', !isL);
  $('#segLanternBtn').setAttribute('aria-selected', isL ? 'true' : 'false');
  $('#segCandleBtn').setAttribute('aria-selected', !isL ? 'true' : 'false');
  $('#panel-lantern').hidden = !isL;
  $('#panel-candle').hidden = isL;
}
$('#segLanternBtn').addEventListener('click', () => switchSeg('lantern'));
$('#segCandleBtn').addEventListener('click', () => switchSeg('candle'));

/* ───────────── 법당 동작 ───────────── */
function award(key) {
  if (!BADGE_LABEL[key] || state.badges.includes(key)) return;
  state.badges.push(key);
}

function flashMonk(cls) {
  monkEl.classList.remove('is-hapjang', 'is-bowing');
  void monkEl.offsetWidth;
  monkEl.classList.add(cls);
  setTimeout(() => monkEl.classList.remove(cls), 950);
}

function doHapjang() {
  state.hapjang += 1;
  state.merit += 10;
  award('hapjang1');
  flashMonk('is-hapjang');
  Sfx.woodblock(0.32);
  vibrate(12);
  toast(pick(HAPJANG_MSGS), 1800);
  render();
}

function doBow() {
  state.bows += 1;
  state.bowsTotal += 1;
  state.merit += 30;
  award('bow1');
  if (state.bows >= state.goal) award('goal');

  monkHapjangImg.classList.remove('is-on');
  monkBowImg.classList.add('is-on');
  setTimeout(() => {
    monkBowImg.classList.remove('is-on');
    monkHapjangImg.classList.add('is-on');
  }, 940);
  flashMonk('is-bowing');

  const ripple = $('#ripple');
  ripple.classList.remove('go');
  void ripple.offsetWidth;
  ripple.classList.add('go');

  Sfx.woodblock(0.48);
  vibrate(30);

  if (state.bows === state.goal) toast(`오늘의 목표 ${num(state.goal)}배를 채우셨습니다 🙏`, 2600);
  else if (state.bows % 21 === 0) toast(`${num(state.bows)}배 · 마음이 한결 가벼워집니다`, 2200);
  else toast(pick(BOW_MSGS), 1500);

  render();
}

$('#btnHapjang').addEventListener('click', doHapjang);
$('#btnBow').addEventListener('click', doBow);
monkEl.addEventListener('click', doHapjang);

$$('.chip[data-goal]').forEach((chip) => {
  chip.addEventListener('click', () => {
    state.goal = Number(chip.dataset.goal);
    if (state.bows >= state.goal) award('goal');
    save();
    render();
    toast(`오늘의 목표를 ${state.goal}배로 정했습니다`);
  });
});

/* ───────────── 108 염주 ───────────── */
const BEADS = 108;
let beadEls = [];

function buildBeads() {
  const g = $('#beadGroup');
  const R = 136, cx = 160, cy = 160;
  let html = '';
  for (let i = 0; i < BEADS; i++) {
    const a = -Math.PI / 2 + (i / BEADS) * Math.PI * 2;
    const x = (cx + R * Math.cos(a)).toFixed(2);
    const y = (cy + R * Math.sin(a)).toFixed(2);
    const marker = i % 27 === 0;
    html += `<circle class="bead${marker ? ' marker' : ''}" data-i="${i}" cx="${x}" cy="${y}" r="${marker ? 5.2 : 3.9}"/>`;
  }
  g.innerHTML = html;
  beadEls = Array.from(g.querySelectorAll('.bead'));
}

function paintBeads() {
  const p = state.mala.progress;
  beadEls.forEach((b, i) => {
    b.classList.toggle('done', i < p);
    b.classList.toggle('active', i === p - 1);
    const base = i % 27 === 0 ? 5.2 : 3.9;
    b.setAttribute('r', i === p - 1 ? 6 : base);
  });
}

function renderMala() {
  $('#malaCount').textContent = state.mala.progress;
  $('#malaRounds').textContent = state.mala.rounds;
  $('#malaBest').textContent = state.mala.best;
  $('#malaBadges').textContent = state.mala.badges;
  $('#malaBar').style.width = (state.mala.progress / BEADS * 100).toFixed(1) + '%';
  paintBeads();
}

function malaAdvance() {
  if (state.mala.progress >= BEADS) {
    toast('한 바퀴 더 돌리려면 아래 버튼을 눌러 주세요');
    return;
  }
  state.mala.progress += 1;
  state.merit += 1;
  Sfx.woodblock(0.24 + (state.mala.progress / BEADS) * 0.3);
  vibrate(15);

  const center = $('#btnMala');
  center.classList.remove('pulse');
  void center.offsetWidth;
  center.classList.add('pulse');

  if (state.mala.progress >= BEADS) {
    completeMala();
  } else {
    renderMala();
    save();
  }
  renderMerit();
}

function completeMala() {
  state.mala.rounds += 1;
  state.mala.badges += 1;
  state.mala.best = Math.max(state.mala.best, state.mala.rounds);
  state.merit += 1000;
  award('mala108');
  save();
  renderMala();
  renderMerit();
  renderBadges();
  Sfx.chime(0.2);
  vibrate([20, 40, 20]);
  $('#doneHeart').textContent = pick(MALA_HEARTS);
  openModal('#doneModal');
}

function resetMala(silent) {
  state.mala.progress = 0;
  save();
  renderMala();
  if (!silent) toast('염주를 처음 자리로 되돌렸습니다');
}

$('#malaStage').addEventListener('pointerdown', (e) => {
  if (e.target.closest('#btnMala')) return;
  malaAdvance();
});
$('#btnMala').addEventListener('click', malaAdvance);
$('#btnMalaReset').addEventListener('click', () => resetMala(false));
$('#doneClose').addEventListener('click', () => closeModal('#doneModal'));
$('#doneAgain').addEventListener('click', () => { closeModal('#doneModal'); resetMala(true); });

/* ───────────── 모달 ───────────── */
function openModal(sel) {
  const el = $(sel);
  el.hidden = false;
  el.setAttribute('data-open', '1');
}
function closeModal(sel) {
  const el = $(sel);
  el.hidden = true;
  el.removeAttribute('data-open');
}

/* ───────────── 공양 : 연등 ───────────── */
function renderTypePicker() {
  const wrap = $('#typePicker');
  wrap.innerHTML = TYPE_ORDER.map((key) => {
    const t = LANTERN_TYPES[key];
    return `<button type="button" class="type-opt${key === currentType ? ' is-on' : ''}" data-type="${key}" role="radio" aria-checked="${key === currentType}" aria-label="${t.label}">
      ${lanternHTML(key, { compact: true, tag: false })}
      <span>${t.short}</span>
    </button>`;
  }).join('');
  wrap.querySelectorAll('.type-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentType = btn.dataset.type;
      renderTypePicker();
      updatePreview();
      Sfx.woodblock(0.16);
    });
  });
}

function updatePreview() {
  const name = $('#lanternName').value.trim();
  const wish = $('#lanternWish').value.trim();
  $('#previewStage').innerHTML = lanternHTML(currentType, { name: name || '이름', wish: wish || '소원을 적어 주세요' });
  $('#previewName').textContent = name || '이름을 적어 주세요';
  $('#previewWish').textContent = wish || '소원이 이 축원표에 적힙니다';
  $('#wishCount').textContent = $('#lanternWish').value.length;
}

let previewTimer = null;
function throttlePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(updatePreview, 140);
}

$('#lanternName').addEventListener('input', throttlePreview);
$('#lanternWish').addEventListener('input', throttlePreview);

$('#lanternForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#lanternName').value.trim();
  const wish = $('#lanternWish').value.trim();
  if (!name) { toast('연등에 적을 이름을 먼저 적어 주세요'); $('#lanternName').focus(); return; }
  if (!wish) { toast('소원을 한 줄 적어 주세요'); $('#lanternWish').focus(); return; }
  openPay('lantern');
});

/* ───────────── 공양 : 촛불 ───────────── */
function updateCandlePreview() {
  const name = $('#candleName').value.trim();
  const wish = $('#candleWish').value.trim();
  $('#candlePreview').innerHTML = candleSVG();
  $('#candlePreviewName').textContent = name || '수험생 이름을 적어 주세요';
  $('#candlePreviewWish').textContent = wish || '기원 문구가 이 축원표에 적힙니다';
  $('#candleCount').textContent = $('#candleWish').value.length;
}

$('#candleName').addEventListener('input', updateCandlePreview);
$('#candleWish').addEventListener('input', updateCandlePreview);

$('#candleForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#candleName').value.trim();
  const wish = $('#candleWish').value.trim();
  if (!name) { toast('수험생(기도 대상) 이름을 적어 주세요'); $('#candleName').focus(); return; }
  if (!wish) { toast('합격 기원 문구를 적어 주세요'); $('#candleWish').focus(); return; }
  openPay('candle');
});

/* ───────────── 결제 확인 모달 ───────────── */
function openPay(kind) {
  pendingKind = kind;
  if (kind === 'lantern') {
    const t = LANTERN_TYPES[currentType];
    $('#payTitle').textContent = '소원 연등 달기';
    $('#payTypeLabel').textContent = t.label;
    $('#payTypeSub').textContent = '1등 · 이름과 소원 축원표 포함';
    $('#payThumb').innerHTML = lanternHTML(currentType, { compact: true, tag: false });
    $('#payTest').textContent = '테스트로 달기';
  } else {
    $('#payTitle').textContent = '수능기원 촛불 올리기';
    $('#payTypeLabel').textContent = '수능 · 합격 기원 촛불';
    $('#payTypeSub').textContent = '1개 · 불상 앞 제단에 점화';
    $('#payThumb').innerHTML = candleSVG();
    $('#payTest').textContent = '테스트로 점화';
  }
  openModal('#payModal');
}

$('#payCancel').addEventListener('click', () => { closeModal('#payModal'); pendingKind = null; });

$('#payTest').addEventListener('click', () => {
  const kind = pendingKind;
  closeModal('#payModal');
  pendingKind = null;
  if (kind === 'lantern') placeLantern();
  else if (kind === 'candle') placeCandle();
});

function placeLantern() {
  const name = $('#lanternName').value.trim();
  const wish = $('#lanternWish').value.trim();
  const item = {
    id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name, wish, color: currentType, ts: Date.now()
  };
  state.lanterns.push(item);
  state.merit += 100;
  award('lantern');
  save();

  $('#lanternWish').value = '';
  $('#wishCount').textContent = '0';
  updatePreview();
  renderRack();
  renderLanternList();
  renderMerit();
  renderBadges();
  switchView('hall');
  Sfx.chime(0.16);

  setTimeout(() => { openLantern(item.id); }, 750);
  toast(`${name} 님의 소원 연등이 법당 천장에 걸렸습니다 🏮`, 2600);
}

function placeCandle() {
  const name = $('#candleName').value.trim();
  const wish = $('#candleWish').value.trim();
  const item = {
    id: 'C' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name, wish, ts: Date.now()
  };
  state.candles.push(item);
  state.merit += 100;
  award('candle');
  save();

  $('#candleWish').value = '';
  $('#candleCount').textContent = '0';
  updateCandlePreview();
  renderShelf();
  renderCandleList();
  renderMerit();
  renderBadges();
  switchView('hall');
  Sfx.chime(0.16);

  setTimeout(() => { openCandle(item.id); }, 750);
  toast(`${name} 님의 기원 촛불이 부처님 앞에 켜졌습니다 🕯`, 2600);
}

/* ───────────── 법당 렌더 ───────────── */
function renderMerit() {
  $('#meritTotal').textContent = num(state.merit);
}

function renderBadges() {
  const list = state.badges.slice(-3).map((k) => `<span class="badge">${esc(BADGE_LABEL[k] || k)}</span>`);
  const extra = state.badges.length > 3 ? `<span class="badge">+${state.badges.length - 3}</span>` : '';
  $('#badgeStrip').innerHTML = list.join('') + extra;
}

function renderHall() {
  $('#bowsToday').textContent = num(state.bows);
  $('#goalNow').textContent = num(state.goal);
  $('#hapjangToday').textContent = num(state.hapjang);
  const pct = Math.min(100, (state.bows / state.goal) * 100);
  $('#goalBar').style.width = pct.toFixed(1) + '%';
  $$('.chip[data-goal]').forEach((c) => c.setAttribute('aria-pressed', Number(c.dataset.goal) === state.goal ? 'true' : 'false'));
  renderMerit();
  renderBadges();
}

function renderRack() {
  const wrap = $('#rackItems');
  const items = state.lanterns.slice().reverse().slice(0, 12);
  wrap.innerHTML = items.map((l) => {
    const t = LANTERN_TYPES[l.color] || LANTERN_TYPES.pink;
    return `<button type="button" class="rack-lantern" data-lid="${l.id}" aria-label="${esc(l.name)} 님의 ${esc(t.label)}">
      ${lanternHTML(l.color, { name: l.name, compact: true })}
    </button>`;
  }).join('');
  $('#rack').classList.toggle('is-empty', state.lanterns.length === 0);
  wrap.querySelectorAll('.rack-lantern').forEach((btn) => {
    btn.addEventListener('click', () => openLantern(btn.dataset.lid));
  });
  wrap.scrollLeft = 0;
}

function renderShelf() {
  const wrap = $('#shelfItems');
  wrap.innerHTML = state.candles.map((c) => `
    <button type="button" class="shelf-candle" data-cid="${c.id}" aria-label="${esc(c.name)} 님의 기원 촛불">
      ${candleSVG()}
      <span class="candle-name">${esc(shorten(c.name, 6))}</span>
    </button>`).join('');
  $('#shelf').classList.toggle('is-empty', state.candles.length === 0);
  wrap.querySelectorAll('.shelf-candle').forEach((btn) => {
    btn.addEventListener('click', () => openCandle(btn.dataset.cid));
  });
  if (state.candles.length > 3) wrap.scrollLeft = wrap.scrollWidth;
}

/* ───────────── 연등 / 촛불 목록 ───────────── */
function renderLanternList() {
  const wrap = $('#lanternList');
  const items = state.lanterns.slice().reverse();
  $('#lanternTotal').textContent = items.length;
  $('#lanternEmpty').hidden = items.length > 0;
  wrap.innerHTML = items.map((l) => {
    const t = LANTERN_TYPES[l.color] || LANTERN_TYPES.pink;
    return `<div class="offering-item" data-lid="${l.id}" role="button" tabindex="0" aria-label="${esc(l.name)} 님의 ${esc(t.label)} 상세 보기">
      <span class="offering-thumb"><span class="lamp lamp--mini"><img class="lamp-img" src="./assets/lantern-${l.color}.webp" alt="" loading="lazy" decoding="async"></span></span>
      <span class="offering-body">
        <span class="offering-top">
          <span class="offering-type">${esc(t.short)}</span>
          <span class="offering-date">${fmtDate(l.ts)}</span>
        </span>
        <p class="offering-name">${esc(l.name)}</p>
        <p class="offering-wish">${esc(l.wish)}</p>
      </span>
      <button type="button" class="offering-del" data-lid="${l.id}" aria-label="연등 내리기">✕</button>
    </div>`;
  }).join('');

  wrap.querySelectorAll('.offering-item').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.offering-del')) return;
      openLantern(el.dataset.lid);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLantern(el.dataset.lid); }
    });
  });
  wrap.querySelectorAll('.offering-del').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeLantern(btn.dataset.lid);
    });
  });
}

function renderCandleList() {
  const wrap = $('#candleList');
  const items = state.candles.slice().reverse();
  $('#candleTotal').textContent = items.length;
  $('#candleEmpty').hidden = items.length > 0;
  wrap.innerHTML = items.map((c) => `
    <div class="offering-item" data-cid="${c.id}" role="button" tabindex="0" aria-label="${esc(c.name)} 님의 기원 촛불 상세 보기">
      <span class="offering-thumb offering-thumb--candle">${candleSVG()}</span>
      <span class="offering-body">
        <span class="offering-top">
          <span class="offering-type">수능 촛불</span>
          <span class="offering-date">${fmtDate(c.ts)}</span>
        </span>
        <p class="offering-name">${esc(c.name)}</p>
        <p class="offering-wish">${esc(c.wish)}</p>
      </span>
      <button type="button" class="offering-del" data-cid="${c.id}" aria-label="촛불 끄기">✕</button>
    </div>`).join('');

  wrap.querySelectorAll('.offering-item').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.offering-del')) return;
      openCandle(el.dataset.cid);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCandle(el.dataset.cid); }
    });
  });
  wrap.querySelectorAll('.offering-del').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeCandle(btn.dataset.cid);
    });
  });
}

function removeLantern(id) {
  const item = state.lanterns.find((l) => l.id === id);
  if (!item) return;
  if (!window.confirm(`"${item.name}" 님의 소원 연등을 내릴까요?\n내리면 법당에서 사라집니다.`)) return;
  state.lanterns = state.lanterns.filter((l) => l.id !== id);
  save();
  renderRack();
  renderLanternList();
  toast('연등을 내렸습니다');
}

function removeCandle(id) {
  const item = state.candles.find((c) => c.id === id);
  if (!item) return;
  if (!window.confirm(`"${item.name}" 님의 기원 촛불을 끌까요?\n끄면 제단에서 사라집니다.`)) return;
  state.candles = state.candles.filter((c) => c.id !== id);
  save();
  renderShelf();
  renderCandleList();
  toast('촛불을 끄고 제단을 정리했습니다');
}

function openLantern(id) {
  const l = state.lanterns.find((x) => x.id === id);
  if (!l) return;
  const t = LANTERN_TYPES[l.color] || LANTERN_TYPES.pink;
  $('#lampStage').innerHTML = lanternHTML(l.color, { name: l.name, wish: l.wish });
  $('#lampType').textContent = t.label;
  $('#lampName').textContent = l.name;
  $('#lampWish').textContent = '“' + l.wish + '”';
  $('#lampDate').textContent = `${fmtDate(l.ts)} 점등 · 법당 천장 연등 걸이`;
  openModal('#lanternModal');
  Sfx.chime(0.09);
}

function openCandle(id) {
  const c = state.candles.find((x) => x.id === id);
  if (!c) return;
  $('#candleStage').innerHTML = candleSVG();
  $('#candleTitle').textContent = c.name;
  $('#candleBody').textContent = '“' + c.wish + '”';
  $('#candleDate').textContent = `${fmtDate(c.ts)} 점화 · 불상 앞 제단`;
  openModal('#candleModal');
  Sfx.chime(0.09);
}

$('#lampClose').addEventListener('click', () => closeModal('#lanternModal'));
$('#candleClose').addEventListener('click', () => closeModal('#candleModal'));

/* 빈 걸이/제단 탭 → 공양 탭으로 */
$('#rackEmpty').addEventListener('click', () => { switchView('wish'); switchSeg('lantern'); });
$('#shelfEmpty').addEventListener('click', () => { switchView('wish'); switchSeg('candle'); });

/* ───────────── 법문 ───────────── */
function dailyIndex() {
  const today = dayKey();
  if (state.quote.day !== today) {
    let h = 0;
    for (let i = 0; i < today.length; i++) h = (h * 31 + today.charCodeAt(i)) % 100000;
    state.quote.day = today;
    state.quote.idx = h % QUOTES.length;
    save();
  }
  return state.quote.idx % QUOTES.length;
}

function renderQuote(idx, animate) {
  const q = QUOTES[idx % QUOTES.length];
  const card = $('#quoteCard');
  $('#quoteText').textContent = q.t;
  $('#quoteSource').textContent = q.s;
  $('#quoteDate').textContent = fmtDateKo();
  $('#quoteTotal').textContent = QUOTES.length;
  if (animate) {
    card.classList.remove('is-fading');
    void card.offsetWidth;
    card.classList.add('is-fading');
  }
}

$('#btnNewQuote').addEventListener('click', () => {
  let next = Math.floor(Math.random() * QUOTES.length);
  if (next === state.quote.idx) next = (next + 1) % QUOTES.length;
  state.quote.idx = next;
  save();
  renderQuote(next, true);
  Sfx.woodblock(0.2);
});

/* ───────────── 골드 축원 (준비 중) ───────────── */
const GOLD_INFO = {
  'gold-lantern': {
    title: '황금 소원등',
    body: '법당 가장 밝은 자리에 황금 연등을 밝히는 특별 축원입니다. 지금 준비 중이에요.',
    list: ['법당 중앙 황금 연등 자리', '이름·소원 축원표 포함', '정식 출시 시 Google Play 인앱결제 예정']
  },
  plaque: {
    title: '30일 기도 축원패',
    body: '30일 동안 매일 함께 기도드리는 축원패입니다. 매일 아침 법문 알림도 함께 드려요.',
    list: ['30일 기도 축원', '매일 아침 법문·기원 알림', '정식 출시 시 Google Play 인앱결제 예정']
  }
};

$$('.gold-card').forEach((card) => {
  card.addEventListener('click', () => {
    const info = GOLD_INFO[card.dataset.pay];
    if (!info) return;
    $('#goldTitle').textContent = info.title;
    $('#goldBody').textContent = info.body;
    $('#goldList').innerHTML = info.list.map((li) => `<li>${esc(li)}</li>`).join('');
    $('#goldNotify').textContent = state.goldInterest ? '알림 신청됨' : '출시 알림 받기';
    openModal('#goldModal');
  });
});
$('#goldLater').addEventListener('click', () => closeModal('#goldModal'));
$('#goldNotify').addEventListener('click', () => {
  state.goldInterest = true;
  save();
  closeModal('#goldModal');
  toast('출시 알림을 이 기기에 기록했습니다. 준비되면 가장 먼저 알려드릴게요.');
});

/* ───────────── 사운드 토글 ───────────── */
function paintSoundBtn() {
  const btn = $('#soundBtn');
  btn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
  btn.setAttribute('aria-label', state.sound ? '소리 끄기' : '소리 켜기');
  $('#soundIcon').textContent = state.sound ? '🔔' : '🔕';
}
$('#soundBtn').addEventListener('click', () => {
  state.sound = !state.sound;
  save();
  Sfx.setEnabled(state.sound);
  paintSoundBtn();
  toast(state.sound ? '소리를 켰습니다 · 목탁과 풍경 소리' : '소리를 껐습니다');
});
document.addEventListener('pointerdown', function onFirst() {
  document.removeEventListener('pointerdown', onFirst);
  Sfx.wake();
  Sfx.setEnabled(state.sound);
}, { once: true });

/* ───────────── 렌더 ───────────── */
function render() {
  ensureToday();
  renderHall();
  renderMala();
  renderRack();
  renderShelf();
  renderLanternList();
  renderCandleList();
  paintSoundBtn();
}

/* ───────────── 시작 ───────────── */
function boot() {
  ensureToday();
  buildBeads();
  renderTypePicker();
  updatePreview();
  updateCandlePreview();
  render();
  renderQuote(dailyIndex(), false);

  const params = new URLSearchParams(location.search);
  const v = params.get('view');
  if (v && ['hall', 'mala', 'wish', 'quote'].includes(v)) switchView(v);

  runIntro();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
