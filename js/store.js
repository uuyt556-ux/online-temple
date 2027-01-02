/* ============================================================
   온라인 사찰 — 상태 저장 (v1 스키마 그대로 이어받아 기존 데이터 유지)
   localStorage key: onlineTemple.v1
   ============================================================ */

import { BADGE_LABEL } from './data.js';

export const KEY = 'onlineTemple.v1';

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function fmtDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}
export function fmtDateKo(d = new Date()) {
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export function defaultState() {
  return {
    v: 2,
    merit: 0,
    goal: 21,
    day: dayKey(),
    bows: 0,
    bowsTotal: 0,
    hapjang: 0,
    mala: { progress: 0, rounds: 0, best: 0, badges: 0, style: 'wood', vibe: true, sound: true },
    lanterns: [],
    candles: [],
    donations: [],
    badges: [],
    sound: true,
    quote: { day: '', idx: 0 },
    goldInterest: false,
    profile: { gender: 'male', nickname: '느긋한 구름', chosen: false },
    avatar: { robe: 'basic', sash: 'basic', hair: 'basic', hat: 'none', item: 'none', owned: [] },
    chant: { track: 'banya', volume: 0.55 },
    zodiac: { day: '', done: {}, fortuneDay: '' },
    heal: { day: '', worship: false, worshipAt: 0, wordDay: '', wordIdx: -1, lotus: 0 },
    // v3.9.0 — 야외 공양단 · 사찰 공양간 · 광장 공동 발원 · 공동 이벤트 기록
    altar: { day: '', incense: 0, flower: 0, tea: 0, incenseDay: '', flowerDay: '', teaDay: '' },
    rest: { day: '', tea: 0, bowl: 0, rest: 0, teaDay: '', bowlDay: '', restDay: '' },
    vow: { day: '', count: 0 },
    joint: { day: '', bell: 0, wish: 0, vow: 0, wishDay: '', wishLotus: 0 },
    // v3.15.0 — 뒷산 다보탑 · 마애여래불 · 소원 리본 소나무
    dabotap: { day: '', tapdolBonus: false, pagodaPray: false, maae: 0, maaeDay: '', wish: '', wishAt: 0, ribbonDay: '', ribbonMask: 0, tapdolDay: '' },
    // v3.18.0 — 해상 광장 (소원 목패 · 덕담 기록)
    sea: { day: '', plaque: false, plaqueDay: '', buddha: 0, dharma: 0, lighthouse: 0 },
    // v3.17.0 — 매일 1분 '범종 3타 & 오늘의 법구' 연속 접속(스트릭) 보상 (Asia/Seoul 날짜 기준)
    ritual: {
      lastDay: '', streak: 0, best: 0, total: 0,
      bellDay: '', taps: 0, instrument: 'bell',
      cardDay: '', cardIdx: 0,
      sound3: false, gold7: false, healSound: false
    },
    // v3.17.0 — 7일 완성 '소원등 키우기' (진화 루프 + 소원 성취 부적 카드)
    wishLamp: {
      active: null,          // { wish, startDay, day, lastDay, doneDay, round, gold }
      history: [],           // 완주 이력 [{ wish, startDay, doneDay, round, gold }]
      round: 0               // 완주 횟수
    }
  };
}

function loadState() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    const merged = Object.assign(base, saved);
    merged.mala = Object.assign(base.mala, saved.mala || {});
    merged.quote = Object.assign(base.quote, saved.quote || {});
    merged.profile = Object.assign(base.profile, saved.profile || {});
    merged.avatar = Object.assign(base.avatar, saved.avatar || {});
    if (!Array.isArray(merged.avatar.owned)) merged.avatar.owned = [];
    merged.chant = Object.assign(base.chant, saved.chant || {});
    merged.zodiac = Object.assign(base.zodiac, saved.zodiac || {});
    if (!merged.zodiac.done || typeof merged.zodiac.done !== 'object') merged.zodiac.done = {};
    merged.heal = Object.assign(base.heal, saved.heal || {});
    merged.altar = Object.assign(base.altar, saved.altar || {});
    merged.rest = Object.assign(base.rest, saved.rest || {});
    merged.vow = Object.assign(base.vow, saved.vow || {});
    merged.joint = Object.assign(base.joint, saved.joint || {});
    merged.dabotap = Object.assign(base.dabotap, saved.dabotap || {});
    merged.sea = Object.assign(base.sea, saved.sea || {});
    // v3.18.3: 예전 거북이 덕담 횟수(turtle) → 달마대사(dharma)로 이어받기
    if (saved.sea && saved.sea.dharma == null && saved.sea.turtle != null) merged.sea.dharma = saved.sea.turtle;
    delete merged.sea.turtle; delete merged.sea.dragon;
    merged.ritual = Object.assign(base.ritual, saved.ritual || {});
    merged.wishLamp = Object.assign(base.wishLamp, saved.wishLamp || {});
    if (!Array.isArray(merged.wishLamp.history)) merged.wishLamp.history = [];
    if (merged.wishLamp.active && typeof merged.wishLamp.active !== 'object') merged.wishLamp.active = null;
    if (merged.ritual.instrument !== 'wood') merged.ritual.instrument = 'bell';
    merged.ritual.streak = Math.max(0, Number(merged.ritual.streak) || 0);
    merged.wishLamp.round = Math.max(0, Number(merged.wishLamp.round) || 0);
    if (!merged.profile.nickname) merged.profile.nickname = base.profile.nickname;
    if (merged.profile.gender !== 'female') merged.profile.gender = 'male';
    if (!Array.isArray(merged.lanterns)) merged.lanterns = [];
    if (!Array.isArray(merged.candles)) merged.candles = [];
    if (!Array.isArray(merged.donations)) merged.donations = [];
    if (!Array.isArray(merged.badges)) merged.badges = [];
    merged.lanterns = merged.lanterns.filter((l) => l && l.id && l.name);
    merged.candles = merged.candles.filter((c) => c && c.id && c.name);
    merged.donations = merged.donations.filter((d) => d && d.id && d.amount > 0);
    return merged;
  } catch (e) {
    return base;
  }
}

export const store = { state: loadState() };

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store.state)); } catch (e) { /* 저장 실패는 조용히 무시 */ }
}

export function ensureToday() {
  const st = store.state;
  const today = dayKey();
  if (st.day !== today) {
    st.day = today;
    st.bows = 0;
    st.hapjang = 0;
    st.mala.progress = 0;
    st.mala.rounds = 0;
    save();
  }
}

export function award(key) {
  const st = store.state;
  if (!BADGE_LABEL[key] || st.badges.includes(key)) return false;
  st.badges.push(key);
  return true;
}

export function addMerit(n) {
  store.state.merit = Math.max(0, (store.state.merit || 0) + n);
}

export function dailyQuoteIndex() {
  const st = store.state;
  const today = dayKey();
  if (st.quote.day !== today) {
    let h = 0;
    for (let i = 0; i < today.length; i++) h = (h * 31 + today.charCodeAt(i)) % 100000;
    st.quote.day = today;
    st.quote.idx = h % 24;
    save();
  }
  return st.quote.idx;
}
