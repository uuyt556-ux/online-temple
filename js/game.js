/* ============================================================
   온라인 사찰 — 3D 게임형 (v2.0.0)
   Three.js WebGL · 동자승 조작 · 합장/삼배 · 108염주 · 연등/촛불 공양
   ============================================================ */

import * as THREE from '../vendor/three.module.min.js';
import {
  LANTERN_TYPES, TYPE_ORDER, QUOTES, QUOTES_EN, MALA_HEARTS, MALA_HEARTS_EN, HAPJANG_MSGS, HAPJANG_MSGS_EN, BOW_MSGS, BOW_MSGS_EN,
  BADGE_LABEL, WEIGHT_MESSAGES, WEIGHT_MESSAGES_EN, TEMPLE_NAME, TEMPLE_TAGLINE, CHANT_TRACKS, CHANT_ORDER,
  NICKNAME_PRESETS, NICKNAME_PRESETS_EN, GENDER_LABEL, GENDER_LABEL_EN, DEVOTEE_NAMES, DEVOTEE_GREETINGS, DEVOTEE_GREETINGS_EN,
  POND_LUCK, POND_LUCK_EN, PHOTO_LINES, PHOTO_LINES_EN,
  ZODIAC_SIGNS, ZODIAC_SIGNS_EN, HEAL_PRAY_LINES, HEAL_PRAY_LINES_EN, WISH_LOTUS_LINES, WISH_LOTUS_LINES_EN,
  ABLUTION_LINES, ABLUTION_LINES_EN,
  HEALING_WORDS, HEALING_WORDS_EN, lanternLabel, lanternShort, lanternHint
} from './data.js?v=3.18.0';
import {
  store, save, ensureToday, award, addMerit, dailyQuoteIndex, fmtDate, fmtDateKo, dayKey, KEY as STORE_KEY
} from './store.js?v=3.18.0';
import { Sfx } from './audio.js?v=3.18.0';
import { createMonk, REST_ACTION_DUR, OFFER_ACTION_DUR, VOW_ACTION_DUR, DONATE_ACTION_DUR, SEEK_ACTION_DUR } from './avatar.js?v=3.18.0';
import {
  DECO_SLOTS, DECO_ITEMS, findDecoItem, normalizeAvatar, isDecoOwned, avatarSig
} from './deco.js?v=3.18.0';
import { createDevotees } from './devotees.js?v=3.18.0';
import {
  createWorld, MAP, canStand, groundHeightAt, hallAt,
  hall3Local, HALL3, HILL, BELL3, COIN_POND, STONE_TOWER, PHOTO_SPOT,
  ZODIAC, BRIDGE3, ZODIAC_STATUES,
  PARK, HEAL_POND, HEAL_PRAY, WISH_LOTUS_SPOT, HEAL_SHELTER, HEAL_PAVILION, PARK_GUIDE,
  CHEONWANG, CHEONWANG_GUARDIANS, BRIDGE4, SHOP,
  ALTAR, REST, REST_AREA, VOW_SPOT, ALTAR_SHOW_SPOTS, DONATION_BOXES,
  nearestSitBench, SIT_BENCHES,
  DABO, DABO_TRAIL, daboTrailNearest, daboPlazaSDF,
  SEA, SEA_OBSTACLES
} from './world.js?v=3.18.0';
import {
  T as tr, fmt as tfmt, t, getLocale, setLocale, toggleLocale, isEn, loc,
  startDomLocalizer, LOCALE_EVENT
} from './strings.js?v=3.18.0';
import { createLive } from './live.js?v=3.18.0';
import { initRitual } from './ritual.js?v=3.18.0';
import {
  createMalaView, MALA_STYLES, MALA_BEADS, DEFAULT_STYLE, styleByKey
} from './mala.js?v=3.18.0';
import {
  loadSession, saveSession, clearSession, authRegister, authLogin, authMe, authLogout, authDelete, authSetAvatar, authErrorText
} from './auth.js?v=3.18.0';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const state = store.state;
state.avatar = normalizeAvatar(state.avatar);
const num = (n) => Number(n || 0).toLocaleString(isEn() ? 'en-US' : 'ko-KR');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pickLoc = (koArr, enArr) => pick(isEn() && enArr ? enArr : koArr);
const zSigns = () => (isEn() ? ZODIAC_SIGNS_EN : ZODIAC_SIGNS);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vibrate = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* 무시 */ } };
const hallName = (h) => t(h === 3 ? '제3대웅전' : h === 2 ? '제2대웅전' : '제1대웅전');
const hallSpotName = (h) => t(h === 3 ? '제3대웅전 불단' : h === 2 ? '제2대웅전 불단' : '불상 앞 제단');
/** 지금 언어의 날짜 표기 (KO: 12월 17일 · EN: Dec 17) */
const dateLoc = (d = new Date()) => {
  if (!isEn()) return fmtDateKo(d);
  try { return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } catch (e) { return `${d.getMonth() + 1}/${d.getDate()}`; }
};

/* ───────────── 전역 상태 ───────────── */
const ERRS = [];
window.addEventListener('error', (e) => { ERRS.push(String(e.message || e.error || e)); });
window.addEventListener('unhandledrejection', (e) => { ERRS.push(String(e.reason || e)); });

let renderer = null, scene = null, camera = null, world = null, monk = null, devotees = null;
let live = null;              // 실시간 참배객 · 채팅 (js/live.js)
let ritual = null;            // v3.17.0 일일 수행 · 7일 소원등 (js/ritual.js)
let wishAscend = null;        // v3.17.0 7일 소원등 완성 승천 연출 진행 상태
let MENU_OPEN = false;
const player = { x: MAP.spawn.x, z: MAP.spawn.z, y: 0, rot: Math.PI, speed: 0 };
const cam = { yaw: 0.28, pitch: 0.3, dist: 10.4, curDist: 10.4, target: new THREE.Vector3(0, 1.45, MAP.spawn.z) };
const input = { keys: new Set(), joy: { x: 0, y: 0 } };
const raycaster = new THREE.Raycaster();
const pointerV = new THREE.Vector2();
const projV = new THREE.Vector3();
let elapsed = 0;
let bowSeat = null;          // 큰절 중인 방석 슬롯 id
/* v3.14.8 — 앉아있기 상태 (active: 앉아 있음 · spot: 앉은 자리 · from: 앉기 전 서 있던 자리 · seatId: 점유한 방석) */
const sit = { active: false, spot: null, from: null, seatId: null };
let devoteeToastAt = 22;     // 도반 인사 토스트 타이머

/* 스포트라이트 부스트 */
let boost = 0;
let bellCd = 0;
let hintTimer = 0, toastTimer = 0, popTimer = 0, promptTimer = 0;
let introDone = false, introStarted = 0;
let authUser = null, authBusy = false, authMode = 'login';
const SPLASH_MIN_MS = 1200;      // 한지 스플래시를 최소 이만큼은 보여 준다
const splashShownAt = performance.now();

const __temple = {
  ready: false, errors: ERRS, THREE,
  get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; },
  get world() { return world; }, get monk() { return monk; },
  get sceneObj() { return scene; },
  get player() { return { x: player.x, y: player.y, z: player.z, rot: player.rot, speed: player.speed }; },
  get cam() { return { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist }; },
  state, isModalOpen,
  get mala3d() {
    return malaView
      ? {
          progress: Number(malaView.progress.toFixed(3)), target: malaView.target, counted: malaView.counted,
          animating: malaView.animating, roll: Number(malaView.roll.toFixed(4)), style: malaView.styleKey, running: malaView.running
        }
      : null;
  },
  malaNudge: (n) => malaNudge(n),
  /* v3.14.9 — 108염주 스텝 애니메이션 검증용 (느린 렌더 환경에서도 결정적으로 확인) */
  malaDebug: () => (malaView ? malaView.debug() : null),
  malaPause: () => { if (malaView) malaView.pause(); },
  malaResume: () => { if (malaView) malaView.resume(); },
  malaTick: (sec) => { if (malaView) malaView.tick(sec); },
  malaSet: (p) => {
    if (!malaView) return;
    state.mala.progress = clamp(Math.round(Number(p) || 0), 0, BEADS);
    malaView.setValue(state.mala.progress, false);
    renderMala();
    save();
  },
  get devotees() { return devotees; },
  get cushions() { return world && world.cushions ? world.cushions.list : null; },
  get profile() { return { ...state.profile }; },
  get auth() { return { loggedIn: !!authUser, username: authUser ? authUser.username : null, nickname: state.profile.nickname, gender: state.profile.gender }; },
  get play() { return { flag: PLAY, supported: PlayBilling.supported(), svcErr: PlayBilling._svcErr, skus: Object.keys(PLAY_SKUS) }; },
  get entered() { return introDone; },
  loaded: false,
  get chant() { return Sfx.chantStatus(); },
  get ambience() { return Sfx.ambienceStatus(); },
  get sfxReady() { return Sfx.ready; },
  get audio() { return Sfx.audioStatus(); },
  get bow() { return { busy: !!(monk && monk.busy), action: monk ? monk.action : null, seat: bowSeat }; },
  /* v3.14.8 — 앉아있기 (검증 · 디버그용) */
  sit: {
    toggle: () => doSitToggle(),
    stand: () => standUpSit(),
    active: () => sit.active,
    benches: () => SIT_BENCHES.map((b) => ({ ...b })),
    state: () => ({
      active: sit.active, sitting: !!(monk && monk.sitting), amt: monk && monk.sitAmt != null ? monk.sitAmt : 0,
      spot: sit.spot ? { id: sit.spot.id || null, kind: sit.spot.kind, x: +sit.spot.x.toFixed(3), y: +sit.spot.y.toFixed(3), z: +sit.spot.z.toFixed(3), facing: +sit.spot.facing.toFixed(3) } : null,
      seatId: sit.seatId, from: sit.from ? { x: +sit.from.x.toFixed(3), z: +sit.from.z.toFixed(3) } : null,
      label: (() => { const el = document.querySelector('#btnSit .act-label'); return el ? el.textContent : null; })(),
      ico: (() => { const el = document.querySelector('#btnSit .act-ico'); return el ? el.textContent : null; })(),
      pressed: (() => { const el = document.querySelector('#btnSit'); return el ? el.getAttribute('aria-pressed') : null; })(),
      tab: (() => { const el = document.querySelector('#btnSit .act-label'); return el ? (el.textContent || '').trim() : null; })(),
      pose: monk && monk.restState ? monk.restState() : null,
      player: { x: +player.x.toFixed(3), y: +player.y.toFixed(3), z: +player.z.toFixed(3), rot: +player.rot.toFixed(3) },
      groundY: +groundHeightAt(player.x, player.z).toFixed(3)
    })
  },
  setGender: (g) => setProfile({ gender: g }),
  setNickname: (n) => setProfile({ nickname: n }),
  setChant: (t) => setChant(t, { restart: false }),
  openDonate: () => openDonateModal(),
  openSettings: () => openSettings(),
  setDonationAmount: (n) => { donateValue = Number(n) || 1000; paintDonate(); },
  donate: () => placeDonation(),
  counts: () => (world ? world.counts() : null),
  get statue() {
    const st = world && world.statue ? world.statue : null;
    if (!st) return null;
    const I = st.info || {}; const U = I.uplight || null;
    return {
      relief: !!I.relief, photo: !!I.photo, normal: !!I.normal, halo: I.halo || null, frontTris: I.frontTris || 0, backTris: I.backTris || 0,
      uplight: U ? { count: U.count, cone: +U.coneMat.opacity.toFixed(3), lens: '#' + U.lensMat.color.getHexString(), pool: +U.poolMat.opacity.toFixed(3), fixtures: U.fixtures } : null
    };
  },
  teleport: (x, z) => { if (sit.active) standUpSit({ quiet: true }); if (canStand(x, z)) { player.x = x; player.z = z; player.y = groundHeightAt(x, z); } },
  travelTo: (key) => travelTo(key),
  goViewOffering: (hall, kind, id) => goViewOffering(hall, kind, id),
  openShop: () => openShopModal(),
  get shop() {
    const el = document.getElementById('shopModal');
    return { hall: shopHall, lanternHall: lanternHall, candleHall: candleHall, open: !!(el && !el.hidden) };
  },
  get promptState() {
    const el = document.querySelector('#prompt');
    return { hidden: el ? el.hidden : null, text: el ? el.textContent : '', ...promptAuto, now: Math.round(performance.now()) };
  },
  zodiac: {
    open: (k) => openZodiacModal(k),
    openAltar: () => openZodiacAltar(),
    worship: (k) => zodiacWorship(k),
    fortune: () => zodiacDrawFortune(true),
    state: () => ({
      day: zodiacToday().day, done: Object.keys(zodiacToday().done), count: zodiacDoneCount(),
      fortuneDay: zodiacToday().fortuneDay || '', promptAuto: { ...promptAuto }
    }),
    statuePos: ZODIAC_STATUES.map((s) => ({ key: s.key, hanja: s.hanja, label: s.label, x: +s.x.toFixed(2), z: +s.z.toFixed(2) })),
    altar: { x: ZODIAC.cx, z: ZODIAC.cz }
  },
  /* v3.7.0 아바타 꾸미기 (검증 · 디버그용) */
  deco: {
    slots: () => JSON.parse(JSON.stringify(DECO_SLOTS)),
    catalog: () => JSON.parse(JSON.stringify(DECO_ITEMS)),
    open: (slot) => openDecoModal(slot),
    close: () => closeModal('decoModal'),
    state: () => ({ ...normalizeAvatar(state.avatar), merit: state.merit || 0 }),
    choose: (slot, id) => chooseDeco(slot, id),
    grant: (n) => { addMerit(Number(n) || 0); save(); updateHud(); paintDecoModal(); return state.merit; },
    sig: () => avatarSig(state.avatar),
    look: () => {
      const fig = monk && monk.figure;
      if (!fig) return null;
      return {
        robe: fig.mat.robe.color.getHexString(), sash: fig.mat.sash.color.getHexString(),
        belt: fig.mat.belt.color.getHexString(), parts: fig.decoNames.slice(), avatar: fig.avatar
      };
    }
  },
  hallAt: (x, z) => hallAt(x, z),
  park: {
    openGuide: () => openParkGuide(),
    worship: () => healWorshipByUser(),
    lotus: () => wishLotusByUser(),
    word: () => drawHealingWord(),
    ablution: () => ablutionByUser(),
    lotusCount: () => (world && world.park ? world.park.lotusCount : 0),
    state: () => {
      const h = healToday();
      return { day: h.day, worship: !!h.worship, wordDay: h.wordDay, wordDrawn: h.wordDay === h.day, lotus: h.lotus || 0, ablution: h.ablution || 0 };
    },
    info: {
      PARK, HEAL_POND, HEAL_PRAY, WISH_LOTUS_SPOT, HEAL_SHELTER, HEAL_PAVILION, PARK_GUIDE, CHEONWANG, BRIDGE4,
      ablution: { x: HEAL_PAVILION.x, z: HEAL_PAVILION.z, promptR: 3.25 },
      guardians: CHEONWANG_GUARDIANS.map((g) => ({ key: g.key, name: g.name, dir: g.dir, item: g.item, x: CHEONWANG.x + g.x * CHEONWANG.statueX, z: CHEONWANG.z + g.z * CHEONWANG.statueZ }))
    }
  },
  get bigBell() { return { tolls: world && world.bell3 ? world.bell3.state.tolls : 0, lastAt: world && world.bell3 ? world.bell3.state.lastAt : 0, anim: !!(world && world.bell3 && world.bell3.state.pivot) }; },
  get cine() { return { active: cine.active, t: Number(cine.t.toFixed(2)), dur: cine.dur }; },
  get eventSpots() {
    if (!world || !world.eventSpots) return null;
    return { coins: state.coins || 0, tower: world.eventSpots.towerCount, coinFxT: world.eventSpots.coinState.t, photoDay: state.photoDay || '', petDay: state.petDay || '' };
  },
  setCam: (yaw, pitch, dist) => { if (yaw != null) cam.yaw = yaw; if (pitch != null) cam.pitch = pitch; if (dist != null) cam.dist = dist; },
  /* v3.9.0 — 야외 공양단 · 사찰 공양간 · 광장 공동 발원 · 공동 이벤트 (검증 · 디버그용) */
  altar: {
    open: () => openAltarModal(),
    offer: (kind) => offerAltar(kind),
    state: () => {
      const a = altarToday();
      return {
        day: a.day, incense: todayCount(a, 'incense'), flower: todayCount(a, 'flower'), tea: todayCount(a, 'tea'),
        world: world && world.altar ? { ...world.altar.state } : null
      };
    },
    info: { x: ALTAR.x, z: ALTAR.z, sign: ALTAR.sign, promptR: ALTAR.promptR },
    spots: ALTAR_SHOW_SPOTS
  },
  rest: {
    open: () => openRestModal(),
    act: (kind) => restAction(kind),
    state: () => {
      const r = restToday();
      return { day: r.day, tea: todayCount(r, 'tea'), bowl: todayCount(r, 'bowl'), rest: todayCount(r, 'rest') };
    },
    info: { x: REST.x, z: REST.z, door: REST.door, sign: REST.sign, area: REST_AREA, attendee: REST.attendee, promptR: REST.promptR },
    seats: () => (world && world.rest ? world.rest.seats : null)
  },
  /* v3.10.1 — 공양간 · 야외 공양단 3D 연출 (검증 · 디버그용) */
  get hotei() {
    const h = world && world.hotei;
    return h ? { x: h.x, z: h.z, width: h.width, height: h.height, thickness: h.thickness, relief: !!h.relief, dais: h.dais, halo: h.halo, group: !!h.group } : null;
  },
  get scene() {
    const rs = document.querySelector('#restSpeech');
    return {
      active: sceneShow.active, venue: sceneShow.venue, kind: sceneShow.kind, phase: sceneShow.phase,
      box: sceneShow.venue === 'donate' ? sceneShow.kind : null,
      t: Number(sceneShow.t.toFixed(3)), dur: sceneShow.dur, camMix: Number(sceneShow.camMix.toFixed(3)),
      bubble: sceneShow.bubbleOn, bubbleOn: sceneShow.bubbleOn, bubbleText: rs ? (rs.textContent || '') : '', bubbleVisible: !!(rs && !rs.hidden && rs.classList.contains('is-on')),
      canceled: sceneShow.canceled || 0, done: sceneShow.done || 0, returning: !!sceneShow.returning,
      events: sceneShow.events.slice(), keys: input.keys.size, joy: [Number(input.joy.x.toFixed(2)), Number(input.joy.y.toFixed(2))],
      look: sceneShow.look ? { x: Number(sceneShow.look.x.toFixed(2)), y: Number(sceneShow.look.y.toFixed(2)), z: Number(sceneShow.look.z.toFixed(2)) } : null,
      speech: sceneShow.speech || '',
      cam: { yaw: Number(cam.yaw.toFixed(3)), pitch: Number(cam.pitch.toFixed(3)), dist: Number(cam.dist.toFixed(3)), curDist: Number(cam.curDist.toFixed(3)) },
      monk: monk && monk.restState ? monk.restState() : null,
      fx: world && world.rest ? world.rest.action : null,
      altarFx: world && world.altar ? { ...world.altar.state } : null
    };
  },
  sceneCancel: () => cancelSceneShow(),
  /* v3.11.1 — 불전 올리기 3D 연출 (검증 · 디버그용) */
  get donateFx() { return world && world.donation && world.donation.fx ? world.donation.fx(sceneShow.venue === 'donate' ? sceneShow.kind : nearestDonateBox().id) : null; },
  donationFx: (id) => (world && world.donation && world.donation.fx ? world.donation.fx(id || nearestDonateBox().id) : null),
  donationBoxes: () => DONATION_BOXES.map((b) => ({ ...b })),
  donateScenes: () => DONATION_BOXES.map((b) => { const c = donateSceneConfig(b.id); return { id: b.id, seat: c.seat, look: c.look, cam: c.cam, dur: c.dur }; }),
  setDonateCam: (id, patch) => { if (DONATE_CAM[id]) Object.assign(DONATE_CAM[id], patch || {}); return { ...(DONATE_CAM[id] || {}) }; },
  vow: {
    open: () => openVowModal(),
    submit: (text) => submitVow(text),
    state: () => ({ day: vowToday().day, count: vowToday().count || 0, participants: jointNames('vow') })
  },
  joint: {
    stats: () => ({ ...jointStats, today: { ...jointToday() }, awardAt: { ...jointLastAward }, bonus: { ...JOINT_BONUS } }),
    emit: (kind, payload) => (live && live.emitEvent ? live.emitEvent(kind, payload || {}) : false),
    events: (kind) => (live && live.recentEvents ? live.recentEvents(kind || null, 60000) : []),
    wishLotusCount: () => (jointToday().wishDay === jointToday().day ? (jointToday().wish || 0) : 0)
  },
  wishLantern: () => wishLanternByUser(),
  /* v3.16.1 — 소원 연등 달기 이벤트 모션 상태 (검증 · 디버그용) */
  lanternFx: () => (world && world.lanterns && world.lanterns.event ? world.lanterns.event() : null),
  /* v3.17.0 — 일일 수행 · 7일 소원등 · 소원 성취 부적 카드 (검증 · 디버그용) */
  ritualApi: {
    state: () => (ritual ? ritual.snapshot() : null),
    open: (tab) => (ritual ? ritual.open(tab) : null),
    close: () => (ritual ? ritual.close() : null),
    paint: () => (ritual ? ritual.paint() : null),
    tap: () => (ritual ? ritual.tapBell() : null),
    complete: () => (ritual ? ritual.completeDaily() : null),
    toggleHeal: (on) => (ritual ? ritual.toggleHealSound(on) : null),
    inject: (patch) => (ritual ? ritual.inject(patch) : null),
    setStreak: (n, opts) => (ritual ? ritual.setStreak(n, opts) : null),
    resetToday: () => (ritual ? ritual.resetToday() : null),
    setWishDay: (d, opts) => (ritual ? ritual.setWishDay(d, opts) : null),
    wishStart: (wish) => (ritual ? ritual.startWish(wish) : null),
    wishLight: () => (ritual ? ritual.onWishLightClick() : null),
    lightWish: () => (ritual ? ritual.lightWish() : null),
    showTalisman: (entry) => (ritual ? ritual.showTalisman(entry) : null),
    closeTalisman: () => (ritual ? ritual.closeTalisman() : null),
    downloadTalisman: () => (ritual ? ritual.downloadTalisman() : null),
    shareTalisman: () => (ritual ? ritual.shareTalisman() : null),
    dataURL: () => { const c = document.getElementById('talismanCanvas'); return c ? c.toDataURL('image/png') : null; },
    dayKey: () => (ritual ? ritual.kstDayKey() : ''),
    shiftDay: (day, n) => (ritual ? ritual.kstShiftDay(day, n) : ''),
    /* v3.17.1 — 완료 이벤트 모션(모달 위 오버레이) 상태 · 즉시 닫기 (검증·디버그용) */
    fxState: () => (ritual ? ritual.fxState() : null),
    fxDismiss: () => (ritual ? ritual.fxDismiss() : null),
    fxHold: (on) => (ritual ? ritual.fxSetHold(on) : null)
  },
  sky: () => (world && world.lanterns && world.lanterns.sky ? world.lanterns.sky() : null),
  fxHold: (on) => { fxHold = !!on; return fxHold; },
  openVow: () => openVowModal(),
  /* v3.10.0 — KO/EN 언어 전환 (검증 · 디버그용) */
  locale: {
    get: () => getLocale(),
    set: (l) => applyLocale(l),
    toggle: () => applyLocale(getLocale() === 'en' ? 'ko' : 'en')
  },
  /* v3.12.0 — 낮 · 노을 · 밤 시간대 (검증 · 디버그용) */
  time: {
    get mode() { return timeMode; },
    set: (m, instant) => setTimeMode(m, { instant: !!instant }),
    setHour: (h) => (world && world.time ? world.time.setHour(h) : null),
    state: () => {
      const w = world && world.time ? world.time.state : null;
      return w ? { uiMode: timeMode, ...w } : { uiMode: timeMode };
    }
  },
  /* v3.16.0 — 기후(날씨): 자동 / 맑음 / 비 / 눈 / 안개 (검증 · 디버그용) */
  weather: {
    get mode() { return weatherMode; },
    set: (m, instant) => setWeatherMode(m, { instant: !!instant }),
    state: () => {
      const w = world && world.weather ? world.weather.state : null;
      return w ? { uiMode: weatherMode, ...w } : { uiMode: weatherMode };
    },
    next: () => (world && world.weather ? world.weather.next() : null)
  },
  frame: 0,
  /* v3.14.10 — 성능 · 적응형 화질 (검증·디버그용) */
  get quality() { return qualityInfo(); },
  setQuality: (t) => applyQuality(t, 'manual'),
  get perf() { return { paused: qual.paused, lightsVisible: trackedLights.filter((l) => l.visible).length, lightsTotal: trackedLights.length, drawCalls: renderer ? renderer.info.render.calls : 0, triangles: renderer ? renderer.info.render.triangles : 0 }; },
  /* v3.15.0 — 뒷산 다보산: 다보탑 탑돌이 · 기원 · 마애여래불 · 소원 리본 소나무 (검증·디버그용) */
  sea: {
    state: () => ({ ...(store.state.sea || {}) }),
    prayBuddha: () => praySeaBuddha(),
    prayTurtle: () => praySeaTurtle(),
    prayDragon: () => praySeaDragon(),
    lighthouse: () => praySeaLighthouse(),
    plaque: () => openSeaPlaqueModal(),
    plaqueGift: () => seaPlaqueGift(),
    info: () => ({ SEA, obstacles: SEA_OBSTACLES, world: world && world.sea ? { counts: world.sea.counts(), beamOn: world.sea.beamOn, spinAngle: world.sea.spinAngle } : null }),
    prompt: () => seaPromptInfo()
  },
  dabotap: {
    info: () => ({ D: DABO, trail: DABO_TRAIL, travel: { dabotap: TRAVEL_SPOTS.dabotap, maae: TRAVEL_SPOTS.maae } }),
    prompt: () => daboPromptInfo(hallAt(player.x, player.z)),
    tapdol: () => startTapdol(),
    tapdolStop: (q) => stopTapdol(!!q),
    tapdolState: () => ({ active: tapdol.active, ang: Number(tapdol.ang.toFixed(3)), laps: tapdol.laps, t: Number(tapdol.t.toFixed(2)), speed: Number(tapdol.speed.toFixed(3)), monkTap: !!(monk && monk.restState && monk.restState().tapdol), player: { x: +player.x.toFixed(3), y: +player.y.toFixed(3), z: +player.z.toFixed(3) }, r: +Math.hypot(player.x - DABO.x, player.z - DABO.z).toFixed(3), groundY: +groundHeightAt(player.x, player.z).toFixed(3) }),
    tapdolLap: (n) => onTapdolLap(n || 1),
    pray: () => dabotapPrayByUser(),
    openMaae: () => openMaaeModal(),
    maaePray: (wish) => { const inp = document.querySelector('#maaeWish'); if (inp && wish) inp.value = wish; return maaePrayByUser(); },
    openRibbon: (i) => openRibbonModal(i || 0),
    ribbonGift: (i) => ribbonGift(i || 0),
    state: () => { const d = daboToday(); return { day: d.day, tapdolBonus: !!d.tapdolBonus, pagodaPray: !!d.pagodaPray, maae: d.maae || 0, wish: d.wish || '', wishAt: d.wishAt || 0, ribbonMask: d.ribbonMask || 0, ribbonDay: d.ribbonDay || '', tapdolDay: d.tapdolDay || '' }; },
    world: () => (world && world.dabotap ? world.dabotap.state : null),
    counts: () => (world ? world.counts().dabotap : null)
  }
};
window.__temple = __temple;

/* ───────────── v3.17.0 — 7일 소원등 완성 '만월 소원등 승천' 연출 (모달 닫힘 → 3D → 부적 카드) ───────────── */
function playWishAscension(opts = {}) {
  return new Promise((resolve) => {
    try {
      if (!world || !world.lanterns || !world.lanterns.ascendWish) { resolve({ ok: false }); return; }
      const rot = player.rot || 0;
      const fx = Math.sin(rot), fz = Math.cos(rot);
      const inside = !!hallAt(player.x, player.z);
      const from = { x: player.x + fx * 1.15, y: player.y + 1.05, z: player.z + fz * 1.15 };
      const rise = inside ? 6.4 : 13.8;         // 법당 안에서는 천장 아래로, 야외에서는 밤하늘로
      const to = { x: from.x + fx * 2.4, y: from.y + rise, z: from.z + fz * 2.4 };
      const ok = world.lanterns.ascendWish({ from, to, gold: !!opts.gold });
      if (!ok) { resolve({ ok: false }); return; }
      try { Sfx.unlock(); Sfx.wake(); Sfx.chime(0.14); } catch (e) { /* 무시 */ }
      vibrate([15, 30, 15]);
      wishAscend = { active: true, t: 0, resolve };
    } catch (e) { resolve({ ok: false, err: String(e) }); }
  });
}

/* ───────────── 실시간 참배객 · 채팅 ───────────── */
function startLive() {
  if (live) { live.resume(); return; }
  live = createLive({
    THREE, scene, camera, player, state,
    isModalOpen, toast, groundHeightAt,
    devotees: () => devotees,
    getAvatar: () => state.avatar,
    // v3.14.8: 앉아있기 상태도 'sit' 으로 실시간 동기화해 다른 참배객에게 앉은 모습이 보이게 한다
    getAction: () => (monk && monk.busy ? (monk.action === 'bow' ? 'bow' : (monk.action === 'hapjang' ? 'hapjang' : null)) : (monk && monk.sitting ? 'sit' : null)),
    onEvent: (e, me) => onLiveEvent(e, me)
  });
  live.start();
  __temple.live = live;
  __temple.liveState = () => (live ? live.debug() : null);
  /* v3.13.0 — 친구 · 단체방 (검증 · 디버그용) */
  __temple.openFriends = () => (live && live.openFriends ? live.openFriends() : null);
  __temple.socialState = () => (live && live.socialDebug ? live.socialDebug() : null);
  __temple.socialRefresh = () => (live && live.social ? live.social.refresh(true) : null);
  __temple.socialOpenRoom = (gid) => (live && live.social ? live.social.openRoom(gid) : null);
  __temple.chat = (text) => (live ? live.send(text) : false);
  __temple.meetDevotee = () => (live ? live.greetDevotee() : null);
}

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
  MENU_OPEN = true;
  resetInput();
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = true;
  MENU_OPEN = isModalOpen();
}
function isModalOpen() {
  return ['settingsModal', 'decoModal', 'shopModal', 'donateModal', 'lanternModal', 'candleModal', 'payModal', 'deleteModal', 'malaModal', 'quoteModal', 'zodiacModal', 'parkModal', 'altarModal', 'restModal', 'vowModal', 'maaeModal', 'ribbonModal', 'ritualModal', 'talismanModal'].some((id) => {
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

/* ───────────── 빠른 이동 (제1대웅전 ↔ 다리 ↔ 제2대웅전 ↔ 부처님 입상 ↔ 이벤트 스팟 ↔ 산언덕) ───────────── */
const TRAVEL_SPOTS = {
  // v3.18.0 — 해상 돌다리 · 바다 광장
  seapier: { x: 0, z: 40.5, yaw: 0, pitch: 0.24, dist: 12.0, rot: 0, name: '해상 돌다리' },
  seaplaza: { x: 0, z: 80.6, yaw: 0, pitch: 0.24, dist: 14.5, rot: Math.PI, name: '해상 광장' },
  seabuddha: { x: 0, z: 95.4, yaw: Math.PI, pitch: 0.20, dist: 13.5, rot: 0, name: '해수관음대불' },
  hall1: { x: 0, z: 4.2, yaw: 0.28, pitch: 0.3, dist: 10.4, rot: Math.PI, name: '제1대웅전 앞마당' },
  shop: { x: 5.9, z: 11.6, yaw: -Math.PI / 2 + 0.16, pitch: 0.16, dist: 9.5, rot: Math.PI / 2, name: '공양품점' },
  bridge: { x: 18.9, z: 1.5, yaw: 0, pitch: 0.24, dist: 11.0, rot: Math.PI / 2, name: '전통 아치 다리' },
  hall2: { x: 39, z: 2.0, yaw: 0, pitch: 0.22, dist: 11.6, rot: Math.PI, name: '제2대웅전 와불상' },
  statue: { x: 37.0, z: 4.4, yaw: -1.95, pitch: -0.22, dist: 9.8, rot: 1.2, name: '부처님 입상 광장' },
  pond: { x: 50.0, z: 7.6, yaw: 0.0, pitch: 0.34, dist: 7.0, rot: Math.PI, name: '행운의 소원 연못' },
  hill3: { x: 86.5, z: 1.5, yaw: -Math.PI / 2, pitch: -0.1, dist: 12.0, rot: Math.PI / 2, name: '산언덕 제3대웅전' },
  bell3: { x: 79.3, z: 4.3, yaw: -Math.PI / 2 + 0.35, pitch: 0.08, dist: 9.4, rot: 0.75, name: '산언덕 큰 범종각' },
  lookout: { x: 80.6, z: -8.2, yaw: 1.93, pitch: 0.2, dist: 6.4, rot: -1.22, name: '해돋이 전망 포토존' },
  tower: { x: 85.0, z: -7.5, yaw: 0.68, pitch: 0.22, dist: 4.4, rot: -2.84, name: '소원 돌탑' },
  zodiac: { x: 91, z: 26.6, yaw: Math.PI, pitch: 0.2, dist: 11.0, rot: 0, name: '12지신 광장' },
  healpark: { x: -47.6, z: 1.6, yaw: Math.PI / 2, pitch: 0.16, dist: 9.5, rot: -Math.PI / 2, name: '치유의 공원' },
  // v3.14.0 — 치유의 정자(관불의식 · 연등)
  pavilion: { x: HEAL_PAVILION.x + 3.5, z: HEAL_PAVILION.z + 0.2, yaw: Math.PI / 2 - 0.30, pitch: 0.13, dist: 7.6, rot: -Math.PI / 2 + 0.06, name: '치유의 정자 · 관불의식' },
  // v3.9.0 — 야외 공양단 · 사찰 공양간
  altar: { x: -3.3, z: 9.6, yaw: Math.PI / 2 - 0.2, pitch: 0.14, dist: 7.6, rot: -Math.PI / 2, name: '야외 공양단' },
  rest: { x: 4.35, z: 18.9, yaw: -Math.PI / 2 + 0.2, pitch: 0.12, dist: 8.4, rot: Math.PI / 2, name: '사찰 공양간' },
  // v3.15.0 — 뒷산 다보탑 광장 · 마애여래불
  dabotap: { x: -53.2, z: -44.4, yaw: -0.62, pitch: 0.13, dist: 11.6, rot: 2.45, name: '뒷산 다보탑' },
  maae: { x: -39.5, z: -48.2, yaw: -1.28, pitch: -0.06, dist: 12.0, rot: Math.PI / 2, name: '마애여래불' }
};
let travelBusy = false;

function travelTo(key) {
  const s = TRAVEL_SPOTS[key];
  if (!s || !introDone || travelBusy) return false;
  if (tapdol.active) stopTapdol(true);
  if (sceneShow.active || sceneShow.returning) abortSceneShow();
  if (monk && monk.busy) stopBow();
  if (sit.active) standUpSit({ quiet: true });
  travelBusy = true;
  const fade = $('#fade');
  if (fade) fade.classList.add('is-on');
  const menu = $('#travelMenu'); if (menu) menu.hidden = true;
  const tg = $('#btnTravel'); if (tg) tg.setAttribute('aria-expanded', 'false');
  setTimeout(() => {
    player.x = s.x; player.z = s.z; player.y = groundHeightAt(s.x, s.z); player.rot = s.rot; player.speed = 0;
    cam.yaw = s.yaw; cam.pitch = s.pitch; cam.dist = s.dist; cam.curDist = s.dist;
    cam.target.set(player.x, player.y + 1.45, player.z);
    if (monk) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
    updateCamera(0.016, true);
    __temple.lastTravel = key;
    setTimeout(() => {
      if (fade) fade.classList.remove('is-on');
      travelBusy = false;
      toast(t('{name}으로 이동했습니다', { name: t(s.name) }), 1600);
    }, 130);
  }, 190);
  try { Sfx.uiClick(); } catch (e) { /* 무시 */ }
  vibrate(10);
  return true;
}

/* ───────────── v3.8.0 — 구매한 연등·촛불을 올린 법당에서 바로 보기 ─────────────
   제1·제2대웅전은 법당 안 중앙 통로에서, 제3대웅전은 마당(제3대웅전 구역 이동 자리)에서
   천장 연등과 불단 촛불, 부처님을 바라본다. 내 공양 위치를 향해 시점을 돌려 준다. */
const HALL_VIEW = {
  1: { x: 0, z: -6.5, yaw: 0, pitch: -0.3, dist: 8.6, rot: Math.PI },
  2: { x: 39, z: -3.4, yaw: 0, pitch: -0.3, dist: 8.6, rot: Math.PI },
  3: { x: 95.3, z: -2.5, yaw: -Math.PI / 2, pitch: 0.02, dist: 7.4, rot: Math.PI / 2 }
};
let viewBusy = false;

function goViewOffering(hall, kind, id) {
  const h = hall === 2 ? 2 : (hall === 3 ? 3 : 1);
  const s = HALL_VIEW[h];
  if (!s || !introDone || viewBusy) return false;
  if (sceneShow.active || sceneShow.returning) abortSceneShow();
  if (monk && monk.busy) stopBow();
  if (sit.active) standUpSit({ quiet: true });
  viewBusy = true;
  const spot = { ...s };
  // 내 연등·촛불이 놓인 자리 쪽으로 시점을 맞춘다 (내 공양이 화면 가운데 보이도록)
  if (world) {
    const rec = kind === 'lantern' ? world.lanterns.get(id) : world.candles.get(id);
    const px = rec ? (typeof rec.baseX === 'number' ? rec.baseX : rec.group.position.x) : null;
    const pz = rec ? (rec.baseZ != null && typeof rec.baseZ === 'number' ? rec.baseZ : rec.group.position.z) : null;
    if (px != null && pz != null) {
      const yaw = Math.atan2(-(px - spot.x), -(pz - spot.z));
      // 내 공양이 캐릭터 몸에 가리지 않도록 시점을 8.5° 옆으로 살짝 틀어 잡는다
      if (Number.isFinite(yaw)) spot.yaw = yaw + 0.15;
    }
  }
  const fade = $('#fade');
  if (fade) fade.classList.add('is-on');
  const menu = $('#travelMenu'); if (menu) menu.hidden = true;
  const tg = $('#btnTravel'); if (tg) tg.setAttribute('aria-expanded', 'false');
  setTimeout(() => {
    player.x = spot.x; player.z = spot.z; player.y = groundHeightAt(spot.x, spot.z); player.rot = spot.rot; player.speed = 0;
    cam.yaw = spot.yaw; cam.pitch = spot.pitch; cam.dist = spot.dist; cam.curDist = spot.dist;
    cam.target.set(player.x, player.y + 1.45, player.z);
    if (monk) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
    updateCamera(0.016, true);
    __temple.lastView = { hall: h, kind: kind || null, id: id || null };
    setTimeout(() => {
      if (fade) fade.classList.remove('is-on');
      viewBusy = false;
      toast(t('{hall}에서 내 {kind}을 확인합니다', { hall: hallName(h), kind: t(kind === 'candle' ? '촛불' : '연등') }), 2200);
    }, 130);
  }, 190);
  try { Sfx.uiClick(); } catch (e) { /* 무시 */ }
  vibrate(10);
  return true;
}

/* ───────────── HUD ───────────── */
function updateHud() {
  const m = $('#meritTotal'); if (m) m.textContent = num(state.merit);
  const b = $('#bowsToday'); if (b) b.textContent = num(state.bows);
  const lt = $('#lanternTotal'); if (lt) lt.textContent = state.lanterns.length;
  const ct = $('#candleTotal'); if (ct) ct.textContent = state.candles.length;
  const dt = $('#donateCountBadge'); if (dt) dt.textContent = state.donations.length;
  paintSoundBtn();
  paintProfile();
  paintChant();
}
function paintSoundBtn() {
  const btn = $('#btnSound');
  if (!btn) return;
  btn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
  btn.setAttribute('aria-label', state.sound ? t('소리 끄기') : t('소리 켜기'));
  const ic = $('#soundIcon'); if (ic) ic.textContent = state.sound ? '🔊' : '🔇';
}

/* ───────────── 프로필 · 염불 HUD ───────────── */
function paintProfile() {
  const g = state.profile.gender === 'female' ? 'female' : 'male';
  const nick = t(state.profile.nickname || '느긋한 구름');
  const pn = $('#profileName'); if (pn) pn.textContent = nick;
  const pa = $('#profileAvatar'); if (pa) pa.textContent = g === 'female' ? '👩' : '🧑';
  const bn = $('#bubbleName'); if (bn) bn.textContent = nick;
  document.querySelectorAll('#setGender .gender-opt, #authGender .gender-opt').forEach((b) => {
    const on = b.dataset.gender === g;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  const snick = $('#setNick'); if (snick && document.activeElement !== snick) snick.value = nick;
  paintAccount();
}

/* v3.5.3 — 설정 시트에 로그인 계정 표시 */
function paintAccount() {
  const au = $('#accountUser'); if (au) au.textContent = authUser ? authUser.username : '—';
  const an = $('#accountNick'); if (an) an.textContent = authUser ? (state.profile.nickname || '—') : '—';
}

function paintChant() {
  const tObj = CHANT_TRACKS[state.chant.track] || CHANT_TRACKS.banya;
  const nameEl = $('#chantName'); if (nameEl) nameEl.textContent = isEn() ? (tObj.labelEn || tObj.label) : tObj.label;
  const ico = $('#chantIco'); if (ico) ico.textContent = state.chant.track === 'off' ? '🔇' : '🎵';
  const pill = $('#btnChant'); if (pill) pill.dataset.track = state.chant.track;
  document.querySelectorAll('#chantPicker .chant-opt').forEach((b) => {
    const on = b.dataset.track === state.chant.track;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  const vol = $('#chantVolume');
  if (vol) vol.value = String(Math.round((state.chant.volume || 0.55) * 100));
  const vl = $('#chantVolumeLabel');
  if (vl) vl.textContent = String(Math.round((state.chant.volume || 0.55) * 100));
}

function setProfile(partial, opts = {}) {
  if (partial.gender) state.profile.gender = partial.gender === 'female' ? 'female' : 'male';
  if (typeof partial.nickname === 'string') {
    const n = partial.nickname.trim().slice(0, 10);
    state.profile.nickname = n || '느긋한 구름';
  }
  save();
  paintProfile();
  if (opts.rebuild !== false) rebuildMonk();
}

function rebuildMonk() {
  if (!scene || !monk) return;
  // 절하는 중에 성별을 바꾸면 자세·방석 점유를 먼저 정리한다
  if (monk.busy) { monk.cancel(); setBowButton(false); releaseBowSeat(); }
  // v3.14.8: 앉아있기 중에 성별을 바꾸면 앉아있기 점유도 정리한다
  if (sit.active) { sit.active = false; releaseSitSeat(); sit.spot = null; sit.from = null; setSitButton(false); }
  const pos = monk.group.position.clone();
  const rot = monk.group.rotation.y;
  scene.remove(monk.group);
  if (monk.dispose) { try { monk.dispose(); } catch (e) { /* 무시 */ } }
  monk = createMonk(THREE, { gender: state.profile.gender, avatar: state.avatar });
  monk.group.position.copy(pos);
  monk.group.rotation.y = rot;
  scene.add(monk.group);
}

function setChant(track, opts = {}) {
  state.chant.track = CHANT_ORDER.includes(track) ? track : 'banya';
  save();
  Sfx.setChantTrack(state.chant.track, { restart: opts.restart !== false });
  paintChant();
}

/* ───────────── 동자승 행동 ───────────── */
function doHapjang() {
  if (MENU_OPEN || !monk || monk.busy || isModalOpen() || sceneShow.active) return;
  if (tapdol.active) stopTapdol(true);
  if (sit.active) standUpSit({ quiet: true });
  Sfx.wake();
  const ok = monk.playHapjang(() => {
    state.hapjang += 1;
    addMerit(10);
    award('hapjang1');
    save();
    Sfx.hapjang();
    vibrate(12);
    updateHud();
    showFloater(t('🙏 합장'), { small: true });
    toast(pickLoc(HAPJANG_MSGS, HAPJANG_MSGS_EN), 1900);
  });
  if (ok) resetInput();
}

function setBowButton(active) {
  const btn = $('#btnBow');
  if (!btn) return;
  btn.classList.toggle('is-stop', !!active);
  const label = btn.querySelector('.act-label');
  const ico = btn.querySelector('.act-ico');
  if (label) label.textContent = active ? t('멈추기') : t('절하기');
  if (ico) ico.textContent = active ? '✋' : '🙇';
}

function nearestCushion(maxDist = 3.8) {
  if (!world || !world.cushions) return null;
  return world.cushions.nearest(player.x, player.z, { maxDist, freeOnly: true });
}

function releaseBowSeat() {
  if (bowSeat && world && world.cushions) world.cushions.release(bowSeat);
  bowSeat = null;
}

function stopBow() {
  if (!monk || !monk.busy) return false;
  monk.cancel();
  setBowButton(false);
  releaseBowSeat();
  Sfx.woodblock(0.18);
  toast(t('큰절을 멈추었습니다 — 언제든 다시 올릴 수 있어요'));
  return true;
}

/* ───────────── v3.14.8 — 앉아있기 ─────────────
   버튼을 누르면 가까운 법당 방석이나 쉼터 둥근 돌벤치·작은 돌벤치·정자 돌벤치·전망대 돌벤치로 옮겨
   무릎 꿇고 단정히 앉는다. 가까운 자리가 없으면 지금 서 있는 자리(바닥)에 앉는다.
   일어나기 버튼 · 조이스틱 · 방향키 · 합장/절하기 · 구역 이동을 하면 자연스럽게 일어서 걷는다. */
function setSitButton(active) {
  const btn = $('#btnSit');
  if (!btn) return;
  btn.classList.toggle('is-sitting', !!active);
  btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  const label = btn.querySelector('.act-label');
  const ico = btn.querySelector('.act-ico');
  const text = t(active ? '일어나기' : '앉아있기');
  if (label) label.textContent = text;
  if (ico) ico.textContent = active ? '🧍' : '🪑';
  btn.setAttribute('aria-label', text);
  btn.setAttribute('title', text);
}

function releaseSitSeat() {
  if (sit.seatId && world && world.cushions) world.cushions.release(sit.seatId);
  sit.seatId = null;
}

function nearestSitSpot() {
  if (!world) return null;
  const px = player.x, pz = player.z;
  let best = null, bd = Infinity;
  // 1) 법당 방석 (제1·2·3대웅전 + 입상 광장 기도 방석) — 다른 사람·도반이 앉은 방석은 피한다
  if (world.cushions) {
    const hHere = hallAt(px, pz);
    for (const c of world.cushions.list) {
      if (c.occupied && !(c.occupied.kind === 'player' && c.occupied.id === 'me')) continue;
      const d = Math.hypot(c.x - px, c.z - pz);
      const lim = c.kind === 'pray' ? 2.6 : (hHere > 0 ? 4.2 : 1.8);
      if (d > lim || d >= bd) continue;
      const hOf = c.hall === 3 ? 3 : hallAt(c.x, c.z);
      const facing = c.kind === 'pray' ? c.facing : (hOf === 3 ? Math.PI / 2 : Math.PI);
      bd = d;
      best = { id: c.id, kind: 'cushion', x: c.x, z: c.z, y: groundHeightAt(c.x, c.z), facing };
    }
  }
  // 2) 돌벤치 (인연의 쉼터 · 치유의 정자 · 해돋이 전망대)
  const bench = nearestSitBench(px, pz);
  if (bench) {
    const d = Math.hypot(bench.x - px, bench.z - pz);
    if (d < bd) { bd = d; best = { id: bench.id, kind: 'bench', x: bench.x, z: bench.z, y: bench.y, facing: bench.facing }; }
  }
  return best;
}

function doSitToggle() {
  if (!introDone || MENU_OPEN || !monk || isModalOpen() || sceneShow.active || cine.active) return;
  if (monk.busy) return;
  Sfx.wake();
  if (sit.active) { standUpSit(); return; }
  const spot = nearestSitSpot();
  sit.from = { x: player.x, z: player.z, rot: player.rot };
  sit.seatId = null;
  if (spot) {
    if (spot.kind === 'cushion' && world && world.cushions) {
      world.cushions.occupy(spot.id, { kind: 'player', id: 'me' });
      sit.seatId = spot.id;
    }
    sit.spot = { id: spot.id || null, kind: spot.kind, x: spot.x, z: spot.z, y: spot.y, facing: spot.facing };
    player.x = spot.x; player.z = spot.z; player.y = spot.y; player.rot = spot.facing; player.speed = 0;
  } else {
    sit.spot = { id: null, kind: 'floor', x: player.x, z: player.z, y: groundHeightAt(player.x, player.z), facing: player.rot };
    player.y = sit.spot.y; player.speed = 0;
  }
  if (!monk.setSitting(true)) { releaseSitSeat(); sit.spot = null; sit.from = null; return; }
  if (monk.group) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
  sit.active = true;
  setSitButton(true);
  vibrate(12);
  const k = sit.spot.kind;
  toast(t(k === 'cushion' ? '🪑 방석에 단정히 앉았습니다 — 일어나려면 일어나기 버튼이나 이동'
    : (k === 'bench' ? '🪑 돌벤치에 단정히 앉았습니다 — 일어나려면 일어나기 버튼이나 이동'
    : '🪑 이 자리에 단정히 앉았습니다 — 일어나려면 일어나기 버튼이나 이동')), 2300);
}

function standUpSit(opts = {}) {
  if (!sit.active && !(monk && monk.sitting)) return false;
  const was = sit.active;
  const spot = sit.spot;
  sit.active = false;
  releaseSitSeat();
  if (monk) monk.setSitting(false);
  setSitButton(false);
  // 돌벤치처럼 장애물 위에 앉는 자리는 서 있던 자리로 돌아가 일어선다
  if (spot && spot.kind === 'bench' && sit.from && canStand(sit.from.x, sit.from.z)) {
    player.x = sit.from.x; player.z = sit.from.z; player.y = groundHeightAt(sit.from.x, sit.from.z); player.speed = 0;
    if (monk) monk.group.position.set(player.x, player.y, player.z);
  }
  sit.spot = null; sit.from = null;
  if (was && !opts.quiet) { Sfx.woodblock(0.12); toast(t('🧍 일어섰습니다'), 1400); }
  return true;
}

function doBow() {
  if (MENU_OPEN || !monk || isModalOpen() || sceneShow.active) return;
  if (tapdol.active) stopTapdol(true);
  if (monk.busy) { stopBow(); return; }
  if (sit.active) standUpSit({ quiet: true });
  Sfx.wake();

  // 대응전 안이면 가장 가까운 빈 방석에, 입상 광장에서는 기도 방석에 자리를 잡고 부처님을 바라본다
  let onCushion = false;
  const hHere = hallAt(player.x, player.z);
  if (world && world.cushions) {
    let seat = null;
    if (hHere > 0) seat = nearestCushion(4.0) || world.cushions.at(player.x, player.z, 0.62);
    else {
      const near = world.cushions.nearest(player.x, player.z, { maxDist: 2.3, freeOnly: true });
      if (near && near.kind === 'pray') seat = near;
    }
    if (seat) {
      if (seat.occupied && seat.occupied.kind !== 'player') {
        // 이미 다른 도반이 앉은 자리면 그 자리만 피해 선다
      } else {
        world.cushions.occupy(seat.id, { kind: 'player', id: 'me' });
        bowSeat = seat.id;
        player.x = seat.x;
        player.z = seat.z;
        player.y = groundHeightAt(seat.x, seat.z);
        onCushion = true;
        if (seat.kind === 'pray') {
          player.rot = seat.facing;
          monk.group.rotation.y = seat.facing;
        }
      }
    }
    if (hHere > 0) {
      // 제3대웅전은 서쪽을 향해 서 있으므로 부처님이 계신 +x(동쪽)를 바라본다
      const faceRot = hHere === 3 ? Math.PI / 2 : Math.PI;
      player.rot = faceRot;
      monk.group.rotation.y = faceRot;
    }
  }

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
    showFloater(t('{n}배', { n: k }), { dy: 2.0 });
    if (k === 1) toast(onCushion ? t('방석에 이마와 두 손을 대고 큰절을 올립니다 · 1배') : t('삼배를 올리는 중 — 1배 · 2배 · 3배'), 1700);
  }, () => {
    setBowButton(false);
    releaseBowSeat();
    let msg = pickLoc(BOW_MSGS, BOW_MSGS_EN);
    if (before < state.goal && state.bows >= state.goal) msg = t('오늘의 목표 {n}배를 채우셨습니다 🙏', { n: num(state.goal) });
    else if (state.bows % 21 === 0) msg = t('{n}배 · 마음이 한결 가벼워집니다', { n: num(state.bows) });
    toast(msg, 2400);
  });
  if (ok) {
    resetInput();
    setBowButton(true);
  }
}

/* ───────────── 연등 · 촛불 상세 말풍선 ───────────── */
let wishPopGo = null;
function showWishPop({ ico, type, name, wish, go }) {
  const pop = $('#wishPop');
  if (!pop) return;
  $('#wishPopIco').textContent = ico;
  $('#wishPopType').textContent = type;
  $('#wishPopName').textContent = name;
  $('#wishPopWish').textContent = wish;
  wishPopGo = go || null;
  const goBtn = $('#wishPopGo');
  if (goBtn) {
    if (wishPopGo) {
      goBtn.hidden = false;
      goBtn.textContent = t('🏯 {hall}에서 내 {kind} 보기 →', { hall: hallName(wishPopGo.hall), kind: t(wishPopGo.kind === 'candle' ? '촛불' : '연등') });
    } else {
      goBtn.hidden = true;
      goBtn.textContent = '';
    }
  }
  pop.hidden = false;
  clearTimeout(popTimer);
  // 구매 완료 안내(대웅전 이동 버튼이 있는 말풍선)는 읽고 누를 시간을 넉넉히 준다
  popTimer = setTimeout(hideWishPop, go ? 25000 : 10000);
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
    const lt = LANTERN_TYPES[item.color] || LANTERN_TYPES.pink;
    const h = item.hall === 2 ? 2 : (item.hall === 3 ? 3 : 1);
    showWishPop({
      ico: '🏮',
      type: t('{label} · {date} 점등 · {hall} 천장', { label: lanternLabel(lt, getLocale()), date: fmtDate(item.ts), hall: hallName(h) }),
      name: t('{name} 님의 소원', { name: item.name }),
      wish: `“${item.wish}”`,
      go: { hall: h, kind: 'lantern', id: item.id }
    });
    Sfx.chime(0.07);
  } else if (rec) {
    showWishPop({ ico: '🏮', type: t('{hall}의 기본 연등', { hall: hallName(rec.hall) }), name: t('은은한 등불'), wish: t(WEIGHT_MESSAGES.defaultLantern) });
  }
}

function showCandleDetail(id) {
  if (!id) return;
  const item = state.candles.find((c) => c.id === id);
  if (item) {
    const h = item.hall === 2 ? 2 : (item.hall === 3 ? 3 : 1);
    showWishPop({
      ico: '🕯️',
      type: t('수능 · 합격 기원 촛불 · {date} 점화 · {hall}', { date: fmtDate(item.ts), hall: hallSpotName(h) }),
      name: t('{name} 님의 기원', { name: item.name }),
      wish: `“${item.wish}”`,
      go: { hall: h, kind: 'candle', id: item.id }
    });
    Sfx.chime(0.07);
  } else if (world && world.candles.get(id)) {
    showWishPop({ ico: '🕯️', type: t('부처님 앞 기본 등불'), name: t('환한 등불'), wish: t(WEIGHT_MESSAGES.defaultCandle) });
  }
}

/* ───────────── 범종 ───────────── */
function ringBellByUser() {
  if (bellCd > 0) return;
  bellCd = 1.1;
  Sfx.unlock();
  const finish = () => {
    Sfx.wake();
    world.ringBell();
    Sfx.bell(0.34);
    vibrate([20, 30, 20]);
    showFloater('🔔', { dy: 2.4 });
    toast(t(WEIGHT_MESSAGES.bell), 2800);
  };
  // v3.12.0: 아바타가 범종 앞으로 걸어가 두 손으로 밀어 종을 울리는 3D 모션
  const st = startSeekScene('bell1', 'bell1', { finish });
  if (!st) finish();
}

/* ───────────── 산언덕 큰 범종 타종 (v3.4.0) ───────────── */
function ringBigBellByUser() {
  if (bellCd > 0) return;
  bellCd = 1.7;
  Sfx.unlock();              // 모바일 터치 제스처 안에서 오디오 잠금 해제
  Sfx.wake();
  const finish = () => {
    Sfx.wake();
    world.ringBigBell();
    Sfx.bigBell(0.5);          // 전용 fx 버스 · 깊고 은은한 큰 범종
    vibrate([30, 40, 30, 50, 70]);
    addMerit(30); save(); updateHud();
    showFloater(t('🔔 큰 범종 +30 공덕'), { dy: 2.8 });
    // v3.9.0 — 합동 타종: 실시간 방에 알리고, 20초 안에 2명 이상이 함께 치면 공동 공덕 보너스
    if (live && live.emitEvent) live.emitEvent('bell', { x: BELL3.x, z: BELL3.z });
    toast(tr().joint.bellOwnToast, 3000);
  };
  // v3.12.0: 아바타가 큰 범종 당목 앞으로 걸어가 두 손으로 밀어 타종하는 3D 모션
  const st = startSeekScene('bell3', 'bell3', { finish });
  if (!st) finish();
}

/* ───────────── 이벤트 스팟 ① 행운의 소원 연못 — 동전 던지기 ───────────── */
function throwCoinByUser() {
  if (bellCd > 0) return;
  bellCd = 0.9;
  Sfx.unlock();
  const finish = () => {
    const fx = Math.sin(player.rot), fz = Math.cos(player.rot);
    world.eventSpots.throwCoin(player.x + fx * 0.45, player.z + fz * 0.45);
    Sfx.coinPlop(0.42, 0.78);   // 동전이 물에 닿는 순간에 맞춰 '풍덩'
    vibrate(15);
    state.coins = (state.coins || 0) + 1;
    addMerit(20); save(); updateHud();
    const msg = pickLoc(POND_LUCK, POND_LUCK_EN);
    setTimeout(() => { toast(t('🪙 {msg}', { msg }), 3200); showFloater(t('🪙 +20 공덕'), { small: true, dy: 1.6 }); }, 700);
  };
  // v3.12.0: 아바타가 소원 연못가에서 동전을 뒤로 당겼다 던지는 3D 모션
  const st = startSeekScene('coin', 'coin', { finish });
  if (!st) finish();
}

/* ───────────── 이벤트 스팟 ② 소원 돌탑 — 돌 하나 올리기 ───────────── */
function stackStoneByUser() {
  if (bellCd > 0) return;
  bellCd = 0.35;
  Sfx.unlock();
  let n = (state.stoneTower || 0) + 1;
  let complete = false;
  if (n > STONE_TOWER.max) { n = 1; }
  const finish = () => {
    state.stoneTower = n;
    world.eventSpots.addStoneTowerStone(n);
    Sfx.stoneClack(0.3);
    vibrate(18);
    const bonus = n === STONE_TOWER.max ? 40 : 0;
    addMerit(10 + bonus); save(); updateHud();
    showFloater(t('🪨 +{n} 공덕', { n: 10 + bonus }), { small: true, dy: 1.5 });
    if (n === STONE_TOWER.max) {
      complete = true;
      Sfx.bowl(0.12, 523.25, true);
      toast(t('소원 돌탑이 {n}층으로 완성되었습니다 — 소원이 정성껏 쌓였습니다 🙏 (공덕 +50)', { n }), 3200);
    } else if (n === 1) {
      toast(t('새 돌탑의 첫 돌을 올렸습니다 — 돌 하나에 소원 하나 🙏'), 2200);
    } else {
      toast(t('{n}층 돌을 올렸습니다 — 소원 {n}번째 (공덕 +10)', { n }), 1800);
    }
  };
  // v3.12.0: 아바타가 몸을 굽혀 돌을 집어 들어 탑 위에 올리는 3D 모션
  const st = startSeekScene('tower', 'tower', { finish });
  if (!st) finish();
  return complete || (n === STONE_TOWER.max);
}

/* ───────────── 이벤트 스팟 ③ 용궁 해돋이 전망 포토존 — 전경 감상 ───────────── */
function enjoyPhotoSpot() {
  if (!startCine()) return;
  const today = dayKey();
  const first = state.photoDay !== today;
  if (first) { state.photoDay = today; addMerit(30); save(); updateHud(); }
  setTimeout(() => {
    toast(t('🌅 {line}', { line: pickLoc(PHOTO_LINES, PHOTO_LINES_EN) }) + (first ? t('(오늘의 전경 감상 공덕 +30)') : ''), 3400);
    if (first) showFloater(t('🌅 +30 공덕'), { small: true, dy: 1.6 });
  }, 900);
}

/* ───────────── 12지신 광장 (v3.4.3) — 수호신 참배 · 순례 스탬프 · 오늘의 수호신 점괴 ───────────── */
const ZODIAC_TOTAL = ZODIAC_SIGNS.length;
const ZODIAC_WORSHIP_MERIT = 15;
const ZODIAC_FORTUNE_MERIT = 20;
const ZODIAC_ALL_BONUS = 50;

function zodiacToday() {
  const today = dayKey();
  if (!state.zodiac || typeof state.zodiac !== 'object') state.zodiac = { day: today, done: {}, fortuneDay: '' };
  if (state.zodiac.day !== today) { state.zodiac.day = today; state.zodiac.done = {}; save(); }
  if (!state.zodiac.done || typeof state.zodiac.done !== 'object') state.zodiac.done = {};
  return state.zodiac;
}
function zodiacSignOf(key) { const list = zSigns(); return list.find((s) => s.key === key) || list[0]; }
function zodiacDoneCount() { const z = zodiacToday(); return zSigns().filter((s) => z.done[s.key]).length; }
/** 오늘의 수호신 점괴 — 날짜에서 정해지는 오늘의 띠·행운 메시지 */
function zodiacFortuneToday() {
  const z = zodiacToday();
  const d = z.day;
  let h = 0;
  for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) % 1000003;
  const sign = zSigns()[h % ZODIAC_TOTAL];
  const msg = sign.fortunes[(h * 7 + 3) % sign.fortunes.length];
  return { sign, msg, drawn: z.fortuneDay === d };
}
function zodiacWorship(key) {
  const s = zodiacSignOf(key);
  const z = zodiacToday();
  if (z.done[key]) {
    toast(t('오늘은 {hanja} {label} 수호신께 이미 참배를 올렸습니다 🙏', { hanja: s.hanja, label: s.label }));
    return false;
  }
  const finish = () => {
    if (z.done[key]) return;
    z.done[key] = Date.now();
    addMerit(ZODIAC_WORSHIP_MERIT);
    const count = zodiacDoneCount();
    let bonus = 0;
    if (count >= ZODIAC_TOTAL) { bonus = ZODIAC_ALL_BONUS; addMerit(bonus); }
    save(); updateHud();
    Sfx.unlock(); Sfx.bowl(0.16, 523.25); Sfx.chime(0.12);
    vibrate([15, 30, 15]);
    showFloater(t('🙏 +{n} 공덕', { n: ZODIAC_WORSHIP_MERIT }) + (bonus ? ` +${bonus} merit` : ''), { small: true, dy: 1.5 });
    if (bonus) toast(t('12지신 순례 완성! 모든 수호신께 참배를 올렸습니다 — 공덕 +{bonus} 보너스 🐲', { bonus }), 3400);
    else toast(t('{hanja} {label} 수호신께 소원을 빌었습니다 — 오늘의 순례 {count}/{total} (공덕 +{n})', { hanja: s.hanja, label: s.label, count, total: ZODIAC_TOTAL, n: ZODIAC_WORSHIP_MERIT }), 2600);
    if (world && world.fx) world.fx.bellWave(s.x, s.z, { scale: 1.15, rings: 3, dur: 1.8 });
    renderZodiacModal();
  };
  // v3.12.0: 모달이 닫히고 아바타가 수호신 석상 앞으로 걸어가 합장·배로 참배하는 3D 모션
  const speech = tfmt((tr().seek && tr().seek.speech && tr().seek.speech.zodiac) || '🙏 {hanja} {label} 수호신께 참배합니다', { hanja: s.hanja, label: t(s.label) });
  const st = startSeekScene('zodiac', s.key, { finish, speech });
  if (!st) finish();
  return true;
}
function zodiacDrawFortune(silent = false) {
  const z = zodiacToday();
  const f = zodiacFortuneToday();
  const first = !f.drawn;
  if (first) {
    z.fortuneDay = z.day;
    addMerit(ZODIAC_FORTUNE_MERIT);
    save(); updateHud();
    Sfx.unlock(); Sfx.woodblock(0.22); Sfx.chime(0.12);
    vibrate([15, 30, 15]);
    showFloater(t('🔮 +{n} 공덕', { n: ZODIAC_FORTUNE_MERIT }), { small: true, dy: 1.5 });
    if (!silent) toast(t('오늘의 수호신은 {hanja} {label} — {msg}', { hanja: f.sign.hanja, label: f.sign.label, msg: f.msg }), 3800);
  }
  return { key: f.sign.key, msg: f.msg, first };
}

let zodiacMode = { type: 'statue', key: 'rat' };
function zodiacProgressHtml() {
  const z = zodiacToday();
  const n = zodiacDoneCount();
  return `<p class="zodiac-progress">${t('오늘의 12지신 순례')} <b>${n}</b> / ${ZODIAC_TOTAL}${n >= ZODIAC_TOTAL ? ` · <span class="zodiac-complete">${t('순례 완성 ✨')}</span>` : ''}</p>`;
}
function renderZodiacModal() {
  const body = $('#zodiacBody');
  if (!body) return;
  const z = zodiacToday();
  if (zodiacMode.type === 'altar') {
    const f = zodiacFortuneToday();
    $('#zodiacEyebrow').textContent = t('12지신 광장 · 중앙 제단');
    $('#zodiacTitle').textContent = t('🔯 십이지신 제단');
    const chips = zSigns().map((s) => {
      const done = !!z.done[s.key];
      return `<button type="button" class="zodiac-chip${done ? ' is-done' : ''}" data-zsign="${s.key}" aria-label="${esc(t('{hanja} {label} 자세히', { hanja: s.hanja, label: s.label }))}">
        <span class="zodiac-chip-emoji">${s.emoji}</span><b>${s.hanja} ${s.label}</b><i>${done ? t('✓ 참배') : t('· 미참배')}</i></button>`;
    }).join('');
    body.innerHTML = `
      ${zodiacProgressHtml()}
      <p class="zodiac-lead">${t('석상 앞에서 참배하면 띠별 스탬프가 찍히고 공덕 +{n}을 받습니다. 12개를 모두 채우면 보너스 공덕 +{m}.', { n: ZODIAC_WORSHIP_MERIT, m: ZODIAC_ALL_BONUS })}</p>
      <div class="zodiac-grid">${chips}</div>
      <div class="zodiac-fortune${f.drawn ? ' is-drawn' : ''}">
        <small>${t('오늘의 수호신 점괴')}</small>
        ${f.drawn
          ? `<div class="zodiac-fortune-card"><span class="zodiac-fortune-emoji">${f.sign.emoji}</span><div><b>${f.sign.hanja} ${f.sign.label} · ${esc(f.sign.guardian)}</b><p>${esc(f.msg)}</p></div></div>`
          : `<p class="zodiac-fortune-idle">${t('아직 오늘의 점괴를 뽑지 않았습니다 — 아래 버튼을 눌러 오늘의 수호신을 만나 보세요.')}</p>`}
      </div>
      <button type="button" id="btnZodiacFortune" class="btn btn-gold btn-block">🔮 ${f.drawn ? t('오늘의 점괴 다시 보기') : t('오늘의 수호신 점괴 뽑기 · 공덕 +{n}', { n: ZODIAC_FORTUNE_MERIT })}</button>
      <p class="pay-note">${t('오늘의 점괴는 날짜에 따라 정해집니다 · 하루 한 번 공덕을 받을 수 있어요')}</p>`;
    const fb = $('#btnZodiacFortune');
    if (fb) fb.addEventListener('click', () => { zodiacDrawFortune(); Sfx.uiClick(); renderZodiacModal(); });
    body.querySelectorAll('[data-zsign]').forEach((b) => b.addEventListener('click', () => {
      zodiacMode = { type: 'statue', key: b.dataset.zsign };
      renderZodiacModal(); Sfx.uiClick();
    }));
    return;
  }
  const s = zodiacSignOf(zodiacMode.key);
  const done = !!z.done[s.key];
  $('#zodiacEyebrow').textContent = t('12지신 광장 · 수호신');
  $('#zodiacTitle').textContent = t('{emoji} {hanja} {label} 수호신', { emoji: s.emoji, hanja: s.hanja, label: s.label });
  body.innerHTML = `
    <div class="zodiac-hero">
      <span class="zodiac-hero-emoji">${s.emoji}</span>
      <div><b>${t('{hanja} {label} · {branch}', { hanja: s.hanja, label: s.label, branch: isEn() ? s.branch : `${s.branch}시` })}</b><span>${esc(s.guardian)}</span></div>
    </div>
    <div class="zodiac-today"><small>${t('오늘의 덕담 · 운세')}</small><p>${esc(s.wish)}</p></div>
    ${zodiacProgressHtml()}
    <button type="button" id="btnZodiacWorship" class="btn ${done ? 'btn-ghost' : 'btn-gold'} btn-block" ${done ? 'disabled' : ''}>${done ? t('✓ 오늘 참배 완료') : t('🙏 소원 빌기(참배) · 공덕 +{n}', { n: ZODIAC_WORSHIP_MERIT })}</button>
    <button type="button" id="btnZodiacAltar" class="btn btn-ghost btn-block">${t('🔯 광장 제단 · 순례 현황과 오늘의 점괴')}</button>
    <p class="pay-note">${t('참배는 띠별로 하루 한 번 공덕 +{n} · 12지신을 모두 참배하면 보너스', { n: ZODIAC_WORSHIP_MERIT })}</p>`;
  const wb = $('#btnZodiacWorship');
  if (wb) wb.addEventListener('click', () => { zodiacWorship(s.key); Sfx.uiClick(); renderZodiacModal(); });
  const ab = $('#btnZodiacAltar');
  if (ab) ab.addEventListener('click', () => { zodiacMode = { type: 'altar' }; renderZodiacModal(); Sfx.uiClick(); });
}
function openZodiacModal(key) {
  if (isModalOpen()) return;
  zodiacMode = { type: 'statue', key: zodiacSignOf(key).key };
  renderZodiacModal();
  openModal('zodiacModal');
  Sfx.uiClick();
}
function openZodiacAltar() {
  if (isModalOpen()) return;
  zodiacMode = { type: 'altar' };
  renderZodiacModal();
  openModal('zodiacModal');
  Sfx.uiClick();
}
/** 12지신 석상·제단 근접 판정 (프롬프트용) */
function nearestZodiacStatue(rad = 2.7) {
  let best = null, bd = rad;
  for (const st of ZODIAC_STATUES) {
    const d = Math.hypot(st.x - player.x, st.z - player.z);
    if (d < bd) { bd = d; best = st; }
  }
  return best;
}
function nearZodiacAltar(rad = 4.2) {
  return Math.hypot(player.x - ZODIAC.cx, player.z - ZODIAC.cz) < rad;
}

/* ───────────── v3.5.0 치유의 공원 — 대불 참배 · 소원 연꽃 · 인연의 쉼터 · 천왕문 안내 ───────────── */
const HEAL_WORSHIP_MERIT = 30;
const HEAL_LOTUS_MERIT = 15;
const HEAL_WORD_MERIT = 20;
const ABLUTION_MERIT = 15;
function healToday() {
  const today = dayKey();
  if (!state.heal || typeof state.heal !== 'object') state.heal = { day: today, worship: false, worshipAt: 0, wordDay: '', wordIdx: -1, lotus: 0, ablution: 0 };
  if (state.heal.ablution == null) state.heal.ablution = 0;
  if (state.heal.day !== today) { state.heal.day = today; state.heal.worship = false; save(); }
  return state.heal;
}
/** 오늘의 치유 한마디 — 날짜에서 정해지는 한마디 (하루 첫 뽑기 공덕 +20) */
function healingWordToday() {
  const h = healToday();
  let hh = 0;
  const d = h.day;
  for (let i = 0; i < d.length; i++) hh = (hh * 33 + d.charCodeAt(i)) % 1000003;
  const idx = hh % HEALING_WORDS.length;
  return { word: isEn() ? (HEALING_WORDS_EN[idx] || HEALING_WORDS[idx]) : HEALING_WORDS[idx], idx, drawn: h.wordDay === d };
}
/** 대불 참배 · 치유 기도 — 하루 첫 참배 공덕 +30 + 항상 치유 메시지 */
function healWorshipByUser() {
  if (bellCd > 0) return false;
  bellCd = 1.2;
  const h = healToday();
  const first = !h.worship;
  const finish = () => {
    Sfx.unlock(); Sfx.bowl(0.18, 523.25, true); Sfx.chime(0.14);
    vibrate([15, 30, 15]);
    if (first) {
      h.worship = true; h.worshipAt = Date.now();
      addMerit(HEAL_WORSHIP_MERIT); save(); updateHud();
      showFloater(t('🙏 대불 참배 +{n} 공덕', { n: HEAL_WORSHIP_MERIT }), { small: true, dy: 1.8 });
      toast(t('🙏 {line} (오늘의 대불 참배 공덕 +{n})', { line: pickLoc(HEAL_PRAY_LINES, HEAL_PRAY_LINES_EN), n: HEAL_WORSHIP_MERIT }), 3800);
    } else {
      toast(t('🙏 {line}', { line: pickLoc(HEAL_PRAY_LINES, HEAL_PRAY_LINES_EN) }), 3200);
    }
  };
  // v3.12.0: 대불 참배석 앞으로 걸어가 합장하고 깊이 목례하는 3D 모션 + 연못 위 금빛 파동
  const st = startSeekScene('healworship', 'healworship', { finish });
  if (!st) finish();
  return first;
}
/** 소원 연꽃 띄우기 — 연못 위에 연꽃 한 송이 (공덕 +15) */
function wishLotusByUser() {
  if (bellCd > 0) return 0;
  bellCd = 0.9;
  Sfx.unlock();
  vibrate([12, 24, 12]);
  const h = healToday();
  const lx = WISH_LOTUS_SPOT.x, lz = HEAL_POND.z + 10.05;   // 연못 수면에 연꽃이 내려앉는 자리 (releaseWishLotus 와 같은 자리)
  let n = 0;
  const finish = () => {
    n = world && world.park ? world.park.releaseLotus() : 0;
    if (world && world.park && world.park.lotusRipple) world.park.lotusRipple(lx, lz);
    h.lotus = (h.lotus || 0) + 1;
    addMerit(HEAL_LOTUS_MERIT); save(); updateHud();
    Sfx.chime(0.16);
    showFloater(t('🪷 소원 연꽃 +{n} 공덕', { n: HEAL_LOTUS_MERIT }), { small: true, dy: 1.7 });
    toast(t('🪷 {line} (공덕 +{n})', { line: pickLoc(WISH_LOTUS_LINES, WISH_LOTUS_LINES_EN), n: HEAL_LOTUS_MERIT }), 3300);
  };
  // v3.12.0: 연못가로 걸어가 몸을 숙여 두 손으로 연꽃을 수면에 살포시 내려놓는 3D 모션 + 물결 링
  const st = startSeekScene('lotus', 'lotus', { finish });
  if (!st) finish();
  return n || (world && world.park ? world.park.lotusNext : 0);
}
/** 인연의 쉼터 — 오늘의 치유 한마디 뽑기 (하루 첫 뽑기 공덕 +20) */
function drawHealingWord() {
  if (bellCd > 0) return null;
  bellCd = 1.0;
  const h = healToday();
  const f = healingWordToday();
  const first = !f.drawn;
  const finish = () => {
    if (first && h.wordDay !== h.day) {
      h.wordDay = h.day; h.wordIdx = f.idx;
      addMerit(HEAL_WORD_MERIT); save(); updateHud();
    }
    Sfx.unlock(); Sfx.woodblock(0.22); Sfx.chime(0.12);
    vibrate([15, 30, 15]);
    showFloater(t('🍃 +{n} 공덕', { n: HEAL_WORD_MERIT }) + (first ? '' : ' · ' + t('치유 한마디')), { small: true, dy: 1.6 });
    toast(t('🍃 {word} (오늘의 치유 한마디 · 공덕 +{n})', { word: t(f.word), n: HEAL_WORD_MERIT }), 4400);
  };
  // v3.12.0: 인연의 보리수 아래 둥근 벤치에 앉아 고개를 들어 잎을 바라보며 두 손 모아 기도 + 흩날리는 꽃잎
  //   (긴 치유 한마디는 토스트로 보여 주고, 머리 위 말풍선은 짧게 유지해 화면 밖으로 넘치지 않게 한다)
  const st = startSeekScene('shelter', 'shelter', { finish });
  if (!st) finish();
  return { word: f.word, first, show: !!st };
}
/** v3.14.0 치유의 정자 — 관불의식(욕불): 국자로 아기 부처님께 감로수를 붓고 합장 인사 (공덕 +15) */
function ablutionByUser() {
  if (bellCd > 0) return false;
  bellCd = 1.2;
  Sfx.unlock();
  const h = healToday();
  const finish = () => {
    h.ablution = (h.ablution || 0) + 1;
    addMerit(ABLUTION_MERIT); save(); updateHud();
    Sfx.unlock(); Sfx.bowl(0.16, 587.33, true); Sfx.chime(0.14);
    vibrate([15, 30, 15]);
    showFloater(t('💧 관불의식 +{n} 공덕', { n: ABLUTION_MERIT }), { small: true, dy: 1.8 });
    toast(t('💧 {line} (관불의식 · 공덕 +{n})', { line: pickLoc(ABLUTION_LINES, ABLUTION_LINES_EN), n: ABLUTION_MERIT }), 3900);
  };
  const st = startSeekScene('ablution', 'ablution', { finish });
  if (!st) finish();
  return true;
}

/* ───────────── v3.15.0 — 뒷산 다보산: 다보탑 탑돌이 · 기원 · 마애여래불 삼배 · 소원 리본 소나무 ───────────── */
const TAPDOL_MERIT = 10, TAPDOL_BONUS = 20, TAPDOL_LAPS_MAX = 7;
const TAPDOL_LAP_BONUS = { 1: 20, 3: 30, 7: 50 };
const PAGODA_PRAY_FIRST = 15, PAGODA_PRAY_MERIT = 5;
const MAAE_FIRST = 20, MAAE_BOW_MERIT = 10;
const RIBBON_MERIT = 10;
const RIBBON_LINES = [
  '🎋 바람에 실려 가는 소원은 반드시 이루어집니다',
  '🎋 오색 리본이 흔들리듯 마음의 소원도 부드럽게 피어납니다',
  '🎋 한 장의 리본에 담은 간절한 마음을 바람이 다보산 너머로 전합니다',
  '🎋 소원을 적어 매달면 마음이 한결 가벼워집니다',
  '🎋 오늘의 작은 소원이 내일의 큰 기쁨이 됩니다'
];
const RIBBON_LINES_EN = [
  '🎋 A wish carried on the wind always comes true',
  '🎋 As the five-coloured ribbons flutter, the wish in your heart softly blooms',
  '🎋 The wind carries your heartfelt wish over Dabotsan',
  '🎋 Hang a wish on the ribbon and your heart grows lighter',
  '🎋 A small wish today becomes a great joy tomorrow'
];
const tapdol = { active: false, ang: 0, walked: 0, laps: 0, t: 0, speed: 1.95 / DABO.tapdolR, totalLaps: 0 };
let ribbonViewId = 0;

/** 오늘의 뒷산 다보산 기록 */
function daboToday() {
  const today = dayKey();
  let d = state.dabotap;
  if (!d || typeof d !== 'object') d = state.dabotap = {};
  if (d.day !== today) { d.day = today; d.tapdolBonus = false; d.pagodaPray = false; d.maae = 0; d.ribbonDay = ''; d.ribbonMask = 0; save(); }
  if (d.tapdolBonus == null) d.tapdolBonus = false;
  if (d.pagodaPray == null) d.pagodaPray = false;
  if (d.maae == null) d.maae = 0;
  if (d.wish == null) d.wish = '';
  if (d.ribbonDay == null) d.ribbonDay = '';
  if (d.ribbonMask == null) d.ribbonMask = 0;
  if (d.tapdolDay == null) d.tapdolDay = '';
  return d;
}

/** 해상 광장 프롬프트 — 가까운 상징물·시설을 찾아 안내한다 (v3.18.0) */
function seaPromptInfo() {
  if (!world || !SEA) return null;
  const x = player.x, z = player.z;
  const near = (o, r) => Math.hypot(x - o.x, z - o.z) < r;
  if (near({ x: SEA.buddha.x, z: SEA.buddha.z - 5.6 }, 3.0)) {
    return { text: t('🙏 해수관음대불께 합장 기원 (공덕 +{n})', { n: 15 }), action: praySeaBuddha };
  }
  if (near(SEA.turtle, 3.6)) {
    return { text: t('🐢 황금 거북이 용두귀 · 장수와 재물 덕담 (공덕 +{n})', { n: 12 }), action: praySeaTurtle };
  }
  if (near(SEA.dragon, 3.4)) {
    return { text: t('🐉 여의주를 든 용 · 소원을 비는 자리 (공덕 +{n})', { n: 12 }), action: praySeaDragon };
  }
  if (near(SEA.lighthouse, 5.2)) {
    return { text: t('🗼 하얀 돌등대 · 등대 이야기 (공덕 +{n})', { n: 8 }), action: praySeaLighthouse };
  }
  // 소원 목패 난간 — 호의 어느 곳에서든
  {
    const A = SEA.plaqueArc;
    let a = Math.atan2(z - SEA.plaza.cz, x - SEA.plaza.cx);
    let dd = a - (A.a0 + A.a1) / 2;
    while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2;
    const da = Math.abs((A.a1 - A.a0) / 2) + 0.16;
    const dr = Math.hypot(x - SEA.plaza.cx, z - SEA.plaza.cz);
    if (Math.abs(dd) <= da && Math.abs(dr - A.r) < 2.4) {
      return { text: t('🧧 소원 목패 난간 · 소원 목패 남기기 (공덕 +{n})', { n: 20 }), action: openSeaPlaqueModal };
    }
  }
  return null;
}

/** 다보탑 광장 · 마애불 · 리본 소나무에서 뜨는 프롬프트 */
function daboPromptInfo(hNow) {
  if (hNow !== 0 || !world || !world.dabotap) return null;
  if (tapdol.active) return { type: 'tapdol-stop' };
  const x = player.x, z = player.z, D = DABO, m = D.maae;
  if (Math.hypot(x - m.stand.x, z - m.stand.z) < 2.8) return { type: 'maae' };
  // v3.15.1: 광장 가장자리 바깥으로 옮긴 소원 리본 소나무 — 돌담 가까이 서면 먼저 안내한다
  for (let i = 0; i < D.ribbons.length; i++) {
    if (Math.hypot(x - D.ribbons[i].x, z - D.ribbons[i].z) < 2.9) return { type: 'ribbon', id: i };
  }
  // v3.15.1: 넓어진 통합 광장(원형 광장 + 마애불 참배 마당 한 덩어리) 안이면 탑돌이 / 다보탑 기원
  if (daboPlazaSDF(x, z) <= -D.walkInset) {
    if (Math.hypot(x - D.x, z - (D.z + 5.15)) < 1.9) return { type: 'pagoda' };
    return { type: 'tapdol' };
  }
  return null;
}

/** 다보탑 탑돌이 시작 — 합장하며 탑 둘레를 시계 방향으로 돈다 */
function startTapdol() {
  if (!introDone || !monk || sceneShow.active || cine.active) return false;
  if (monk.busy) { try { monk.cancel(); } catch (e) { /* 무시 */ } }
  if (sit.active) standUpSit({ quiet: true });
  Sfx.wake(); Sfx.uiClick(); vibrate(12);
  tapdol.active = true; tapdol.laps = 0; tapdol.walked = 0; tapdol.t = 0;
  tapdol.ang = Math.atan2(player.z - DABO.z, player.x - DABO.x);
  tapdol.speed = 1.95 / DABO.tapdolR;
  monk.setTapdol(true);
  if (world && world.dabotap) world.dabotap.setTapdol(true);
  resetInput();
  const d = daboToday();
  if (!d.tapdolBonus) {
    d.tapdolBonus = true; addMerit(TAPDOL_BONUS); save(); updateHud();
    showFloater(t('🕉️ 탑돌이 출석 +{n} 공덕', { n: TAPDOL_BONUS }), { small: true, dy: 1.9 });
    toast(t('🕉️ 오늘의 탑돌이 출석 보너스 +{n} 공덕 — 합장하고 다보탑을 세 번 도는 길을 오릅니다', { n: TAPDOL_BONUS }), 3600);
  } else {
    toast(t('🕉️ 다보탑 탑돌이 — 합장하며 탑을 도는 길 (이동하면 멈춥니다)'), 2800);
  }
  // 아바타 뒤에서 따라가는 카메라
  cam.yaw = player.rot + Math.PI + 0.42; cam.pitch = 0.46; cam.dist = 5.6;
  return true;
}

function stopTapdol(quiet) {
  if (!tapdol.active) return false;
  tapdol.active = false;
  if (monk && monk.setTapdol) monk.setTapdol(false);
  if (world && world.dabotap) world.dabotap.setTapdol(false);
  if (!quiet) toast(t('🕉️ 탑돌이를 마쳤습니다 · {n}바퀴', { n: tapdol.laps }), 2200);
  return true;
}

function onTapdolLap(n) {
  const extra = TAPDOL_LAP_BONUS[n] || 0;
  const gain = TAPDOL_MERIT + extra;
  addMerit(gain); save(); updateHud();
  const d = daboToday(); d.tapdolDay = d.day;
  if (extra > 0) {
    if (world && world.dabotap) world.dabotap.tapdolLap(n);
    Sfx.bell(0.24); Sfx.woodblock(0.16); Sfx.chime(0.13); vibrate([12, 30, 12]);
    const line = n === 1 ? t('첫 바퀴 — 금빛 나선 고리가 탑을 감고 연꽃이 떠오릅니다')
      : (n === 3 ? t('세 바퀴 — 삼보의 길, 금빛 고리와 연꽃이 환히 피어오릅니다')
        : t('일곱 바퀴 — 칠보탑돌이를 이루었습니다'));
    showFloater(t('🕉️ {n}바퀴 +{m} 공덕', { n, m: gain }), { small: true, dy: 1.9 });
    toast(t('🕉️ 탑돌이 {n}바퀴 · {line} (공덕 +{m})', { n, line, m: gain }), 3800);
  } else {
    Sfx.woodblock(0.15); Sfx.chime(0.07); vibrate(10);
    showFloater(t('🕉️ {n}바퀴 +{m} 공덕', { n, m: gain }), { small: true, dy: 1.9 });
    toast(t('🕉️ 탑돌이 {n}바퀴 · 합장 보행 (공덕 +{m})', { n, m: gain }), 2400);
  }
}

/** 다보탑 앞 기원 합장 — 보주에서 빛 파동이 링으로 떠오른다 */
function dabotapPrayByUser() {
  if (bellCd > 0 || !monk || sceneShow.active) return false;
  if (monk.busy) return false;
  if (sit.active) standUpSit({ quiet: true });
  bellCd = 1.0;
  Sfx.wake();
  const first = !daboToday().pagodaPray;
  // 탑(광장 중심)을 바라보며 서서 합장
  player.rot = Math.atan2(DABO.x - player.x, DABO.z - player.z);
  if (monk) monk.group.rotation.y = player.rot;
  const ok = monk.playHapjang(() => {
    if (world && world.dabotap) world.dabotap.orbPulse();
    Sfx.bowl(0.14, 587.33, true); Sfx.chime(0.12); vibrate([14, 28, 14]);
    const dt = daboToday(); const gain = first ? PAGODA_PRAY_FIRST + PAGODA_PRAY_MERIT : PAGODA_PRAY_MERIT;
    if (first) dt.pagodaPray = true;
    addMerit(gain); save(); updateHud();
    showFloater(t('🙏 다보탑 기원 +{n} 공덕', { n: gain }), { small: true, dy: 1.9 });
    toast(first ? t('🙏 다보탑 앞에서 합장 기원합니다 — 꼭대기 보주에서 금빛 빛 파동이 번집니다 (오늘의 첫 기원 공덕 +{n})', { n: gain })
      : t('🙏 다보탑 앞에서 합장 기원합니다 — 보주에서 빛 파동이 떠오릅니다 (공덕 +{n})', { n: gain }), 3400);
  });
  if (ok) resetInput();
  return ok;
}

/** 마애여래불께 기원 삼배 — 소원 한 줄을 적는 시트 */
function openMaaeModal() {
  if (isModalOpen()) return;
  paintMaaeModal(); openModal('maaeModal'); Sfx.uiClick();
}
function paintMaaeModal() {
  const body = $('#maaeBody'); if (!body) return;
  const d = daboToday();
  $('#maaeEyebrow').textContent = t('뒷산 · 마애여래불');
  $('#maaeTitle').textContent = t('🙏 마애여래불께 기원 삼배');
  body.innerHTML = `
    <p class="zodiac-lead">${t('거대한 화강암 절벽의 아치 감실에 앉으신 <b>마애여래좌상</b> 앞입니다. 제단에 향이 피어오르고 두 촛불이 환히 타오릅니다. 제단 앞에서 세 번 절하며 소원을 올려 보세요 — 등 뒤 <b>광배</b>가 금빛으로 점등합니다.')}</p>
    <div class="field"><label class="field-label" for="maaeWish">${t('오늘의 소원 한 줄 (이 기기에만 저장됩니다)')}</label>
    <input type="text" id="maaeWish" class="text-input" maxlength="40" autocomplete="off" placeholder="${t('예) 가족 모두 건강하고 평안하기를')}" value="${esc(d.wish || '')}"></div>
    <p class="zodiac-progress">${t('오늘의 마애불 기원 <b>{n}번</b> · 첫 기원에 공덕 +{m} · 삼배마다 공덕 +{k}', { n: num(d.maae || 0), m: MAAE_FIRST + MAAE_BOW_MERIT * 3, k: MAAE_BOW_MERIT })}</p>
    <button type="button" class="btn btn-gold btn-block" id="btnMaaePray">🙏 삼배 올리기</button>
    <button type="button" class="btn btn-ghost btn-block" data-close="maaeModal">${t('닫기')}</button>`;
  const btn = $('#btnMaaePray');
  if (btn) btn.addEventListener('click', () => maaePrayByUser());
}
function maaePrayByUser() {
  if (bellCd > 0 || !monk) return false;
  const inp = document.querySelector('#maaeWish');
  const d = daboToday();
  if (inp) { const txt = inp.value.trim().slice(0, 40); if (txt) { d.wish = txt; d.wishAt = Date.now(); } }
  if (isModalOpen()) { closeModal('maaeModal'); }
  if (sit.active) standUpSit({ quiet: true });
  if (sceneShow.active) return false;
  bellCd = 0.8;
  Sfx.wake(); vibrate(14);
  const first = !(d.maae > 0);
  const st = startSceneShow('maae', 'maae', {
    finish: () => {
      d.maae = (d.maae || 0) + 1; save(); updateHud();
      const bonus = first ? MAAE_FIRST : 0;
      if (bonus > 0) addMerit(bonus);
      save(); updateHud();
      Sfx.bowl(0.16, 523.25, true); Sfx.chime(0.14);
      const line = pickLoc(MAAE_BLESS, MAAE_BLESS_EN);
      if (bonus > 0) showFloater(t('🙏 마애불 첫 기원 +{n} 공덕', { n: bonus }), { small: true, dy: 1.9 });
      const w = d.wish ? t('소원: “{w}”', { w: d.wish }) : '';
      toast('🙏 ' + line + (w ? ' ' + w : '') + (bonus > 0 ? ' ' + t('(오늘의 첫 마애불 기원 공덕 +{n})', { n: bonus }) : ''), 4200);
    }
  });
  if (!st) { try { if (monk.busy) monk.cancel(); } catch (e) { /* 무시 */ } }
  return !!st;
}
const MAAE_BLESS = ['마애여래불께 삼배를 올렸습니다 — 광배가 금빛으로 점등합니다', '등 뒤 광배가 환히 빛나며 마음의 소원이 전해집니다', '삼배의 정성이 절벽에 새겨진 부처님께 닿았습니다'];
const MAAE_BLESS_EN = ['Three bows to the rock-carved Buddha — the halo lights up in gold', 'The halo glows bright behind you as your wish is carried', 'Your three bows reach the Buddha carved in the cliff'];
/** 마애불 삼배의 한 배마다 — 광배가 더 밝게 · 목탁·공덕 */
function onMaaeBow(k) {
  sSfx(() => Sfx.bowStep(k));
  sSfx(() => { if (k === 1) Sfx.bowl(0.11, 523.25, true); else Sfx.chime(0.10); });
  vibrate(30);
  if (world && world.dabotap) world.dabotap.maaePulse();
  addMerit(MAAE_BOW_MERIT); save(); updateHud();
  showFloater(t('{n}배 +{m} 공덕', { n: k, m: MAAE_BOW_MERIT }), { dy: 2.0 });
  if (k === 1) toast(t('🙏 마애여래불께 삼배를 올립니다 — 1배 · 2배 · 3배'), 1900);
  if (sceneShow.active) { sceneShow.events.push('maae-bow' + k); }
}

/* ───────────── v3.18.0 — 해상 광장 상호작용 (해수관음대불 · 황금 거북이 · 여의주 용 · 하얀 돌등대 · 소원 목패) ───────────── */
function seaToday() {
  const st = store.state;
  if (!st.sea) st.sea = { day: '', plaque: false, plaqueDay: '', buddha: 0, turtle: 0, dragon: 0, lighthouse: 0 };
  const d = st.sea;
  const today = dayKey();
  if (d.day !== today) { d.day = today; d.plaque = false; save(); }
  return d;
}
/** 해수관음대불께 합장 기원 */
function praySeaBuddha() {
  if (bellCd > 0 || !monk || sceneShow.active || cine.active) return false;
  if (monk.busy) return false;
  if (sit.active) standUpSit({ quiet: true });
  bellCd = 0.9;
  Sfx.wake(); vibrate(14);
  player.rot = Math.atan2(SEA.buddha.x - player.x, SEA.buddha.z - player.z);
  if (monk) monk.group.rotation.y = player.rot;
  const d = seaToday();
  const first = !(d.buddha > 0);
  const ok = monk.playHapjang(() => {
    if (world && world.sea && world.sea.pulseBuddha) world.sea.pulseBuddha();
    Sfx.bowl(0.15, 466.16, true); Sfx.chime(0.13); vibrate([14, 28, 14]);
    const gain = first ? 40 : 15;
    d.buddha = (d.buddha || 0) + 1;
    addMerit(gain); save(); updateHud();
    showFloater(t('🙏 해수관음대불 기원 +{n} 공덕', { n: gain }), { small: true, dy: 1.9 });
    toast(first ? t('🙏 해수관음대불 앞에서 합장 기원합니다 — 금빛 후광이 바다 위로 번집니다 (오늘의 첫 기원 공덕 +{n})', { n: gain })
      : t('🙏 해수관음대불 앞에서 합장 기원합니다 — 금빛 후광이 바다 위로 번집니다 (공덕 +{n})', { n: gain }), 3600);
  });
  if (ok) resetInput();
  return ok;
}
/** 황금 거북이 용두귀 — 장수·재물 덕담 */
function praySeaTurtle() {
  if (bellCd > 0 || !monk || sceneShow.active || cine.active) return false;
  if (monk.busy) return false;
  if (sit.active) standUpSit({ quiet: true });
  bellCd = 0.9;
  Sfx.wake(); vibrate(12);
  player.rot = Math.atan2(SEA.turtle.x - player.x, SEA.turtle.z - player.z);
  if (monk) monk.group.rotation.y = player.rot;
  const d = seaToday();
  const first = !(d.turtle > 0);
  const ok = monk.playHapjang(() => {
    if (world && world.sea) world.sea.pulseTurtle();
    Sfx.chime(0.14); Sfx.bell(0.16); vibrate([12, 24, 12]);
    const gain = first ? 25 : 12;
    d.turtle = (d.turtle || 0) + 1;
    addMerit(gain); save(); updateHud();
    showFloater(t('🐢 황금 거북이 덕담 +{n} 공덕', { n: gain }), { small: true, dy: 1.9 });
    toast(first ? t('🐢 황금 거북이(용두귀)께 덕담을 받았습니다 — 장수와 재복이 함께하길 (오늘의 첫 덕담 공덕 +{n})', { n: gain })
      : t('🐢 황금 거북이(용두귀)께 덕담을 받았습니다 — 장수와 재복이 함께하길 (공덕 +{n})', { n: gain }), 3600);
  });
  if (ok) resetInput();
  return ok;
}
/** 여의주를 든 용 — 소원을 비는 자리 */
function praySeaDragon() {
  if (bellCd > 0 || !monk || sceneShow.active || cine.active) return false;
  if (monk.busy) return false;
  if (sit.active) standUpSit({ quiet: true });
  bellCd = 0.9;
  Sfx.wake(); vibrate(12);
  player.rot = Math.atan2(SEA.dragon.x - player.x, SEA.dragon.z - player.z);
  if (monk) monk.group.rotation.y = player.rot;
  const d = seaToday();
  const first = !(d.dragon > 0);
  const ok = monk.playHapjang(() => {
    if (world && world.sea) world.sea.pulseDragon();
    Sfx.chime(0.15); Sfx.bowl(0.12, 587.33, true); vibrate([12, 26, 12]);
    const gain = first ? 25 : 12;
    d.dragon = (d.dragon || 0) + 1;
    addMerit(gain); save(); updateHud();
    showFloater(t('🐉 용의 여의주 소원 +{n} 공덕', { n: gain }), { small: true, dy: 1.9 });
    toast(first ? t('🐉 여의주를 든 용께 소원을 빌었습니다 — 바다의 용이 하늘에 알립니다 (오늘의 첫 소원 공덕 +{n})', { n: gain })
      : t('🐉 여의주를 든 용께 소원을 빌었습니다 — 바다의 용이 하늘에 알립니다 (공덕 +{n})', { n: gain }), 3600);
  });
  if (ok) resetInput();
  return ok;
}
/** 하얀 돌등대 — 등대 이야기 */
function praySeaLighthouse() {
  if (bellCd > 0 || sceneShow.active || cine.active) return false;
  bellCd = 0.8;
  Sfx.wake();
  const d = seaToday();
  const first = !(d.lighthouse > 0);
  const gain = first ? 20 : 8;
  d.lighthouse = (d.lighthouse || 0) + 1;
  addMerit(gain); save(); updateHud();
  if (world && world.sea) world.sea.pulseDragon();
  Sfx.chime(0.12); Sfx.bell(0.14); vibrate(12);
  showFloater(t('🗼 등대 이야기 +{n} 공덕', { n: gain }), { small: true, dy: 1.9 });
  toast(first ? t('🗼 하얀 돌등대에 올랐습니다 — 밤바다를 밝히는 빛줄기가 은은히 돕니다 (오늘의 첫 이야기 공덕 +{n})', { n: gain })
    : t('🗼 하얀 돌등대에 올랐습니다 — 밤바다를 밝히는 빛줄기가 은은히 돕니다 (공덕 +{n})', { n: gain }), 3600);
  return true;
}
/** 소원 목패 난간 — 소원 목패 남기기 (하루 한 번 · 무료 공덕 · 공동 발원 시트 재사용) */
function openSeaPlaqueModal() {
  if (isModalOpen()) return;
  hideWishPop();
  paintSeaPlaqueModal();
  openModal('vowModal');
  Sfx.uiClick();
}
function paintSeaPlaqueModal() {
  const d = seaToday();
  const bodyEl = $('#vowBody');
  if (bodyEl) bodyEl.innerHTML = `
    <p class="zodiac-lead">${t('바다를 마주한 <b>소원 목패 난간</b>입니다. 목패 한 장에 소원을 담아 남겨 보세요 — 바다 바람이 소원을 실어 갑니다.')}</p>
    <p class="zodiac-progress">${t('오늘의 소원 목패 <b>{n}</b> · 하루 첫 목패에 공덕 +{m}', { n: d.plaque ? t('1장 ✓') : t('0장'), m: 20 })}</p>
    <button type="button" class="btn btn-gold btn-block" id="btnSeaPlaque">${d.plaque ? t('🧧 목패 다시 보기') : t('🧧 소원 목패 남기기 · 공덕 +{n}', { n: 20 })}</button>
    <button type="button" class="btn btn-ghost btn-block" data-close="vowModal">${t('닫기')}</button>`;
  const title = $('#vowTitle'); if (title) title.textContent = t('🧧 소원 목패 난간');
  const eyebrow = document.querySelector('#vowModal .eyebrow'); if (eyebrow) eyebrow.textContent = t('해상 광장 · 소원 목패 난간');
  const b = $('#btnSeaPlaque'); if (b) b.addEventListener('click', seaPlaqueGift);
}
function seaPlaqueGift() {
  const d = seaToday();
  if (!d.plaque) {
    d.plaque = true; d.plaqueDay = d.day;
    addMerit(20); save(); updateHud();
    Sfx.chime(0.14); Sfx.bell(0.16); vibrate([12, 24, 12]);
    showFloater(t('🧧 소원 목패 +{n} 공덕', { n: 20 }), { small: true, dy: 1.9 });
    toast(t('🧧 소원 목패를 남겼습니다 — 바다 바람이 소원을 실어 갑니다 (공덕 +{n})', { n: 20 }), 3600);
  } else {
    Sfx.chime(0.08);
    toast(t('🧧 목패가 바람에 살랑입니다 — 마음의 소원을 다시 한번 담아 보세요'), 2600);
  }
  paintSeaPlaqueModal();
}

/** 소원 리본 소나무 — 터치하면 안내 시트 · 소원 매달기 공덕 */
function openRibbonModal(i) {
  if (isModalOpen()) return;
  ribbonViewId = i | 0;
  paintRibbonModal(ribbonViewId); openModal('ribbonModal'); Sfx.uiClick();
}
function ribbonDoneToday(i) { const d = daboToday(); return !!(d.ribbonMask & (1 << i)); }
function paintRibbonModal(i) {
  const body = $('#ribbonBody'); if (!body) return;
  const d = daboToday();
  const lines = isEn() ? RIBBON_LINES_EN : RIBBON_LINES;
  const line = lines[(i + (d.maae || 0)) % lines.length];
  const done = ribbonDoneToday(i);
  $('#ribbonTitle').textContent = t('🎋 소원 리본 소나무');
  body.innerHTML = `
    <p class="zodiac-lead">${t('다보산 오솔길과 광장 곁에 선 <b>소나무</b>마다 <b>오색 소원 리본</b>과 나무 목패가 바람에 살랑입니다. 리본 하나에 소원을 담아 보세요.')}</p>
    <div class="zodiac-today"><small>${t('오늘의 소원 한마디')}</small><p>${esc(line)}</p></div>
    <p class="zodiac-progress">${t('오늘 이 소나무에 매단 리본 <b>{n}</b> · 하루 첫 리본에 공덕 +{m}', { n: done ? t('1개 ✓') : t('0개'), m: RIBBON_MERIT })}</p>
    <button type="button" class="btn btn-gold btn-block" id="btnRibbonWish">🎋 ${done ? t('리본 다시 보기') : t('소원 리본 매달기 · 공덕 +{n}', { n: RIBBON_MERIT })}</button>
    <button type="button" class="btn btn-ghost btn-block" data-close="ribbonModal">${t('닫기')}</button>`;
  const btn = $('#btnRibbonWish');
  if (btn) btn.addEventListener('click', () => ribbonGift(i));
}
function ribbonGift(i) {
  const d = daboToday();
  const bit = 1 << i;
  const first = !(d.ribbonMask & bit);
  if (first) {
    d.ribbonMask |= bit; d.ribbonDay = d.day;
    addMerit(RIBBON_MERIT); save(); updateHud();
    Sfx.chime(0.14); Sfx.bell(0.18); vibrate([12, 24, 12]);
    showFloater(t('🎋 소원 리본 +{n} 공덕', { n: RIBBON_MERIT }), { small: true, dy: 1.9 });
    toast(t('🎋 소원 리본을 매달았습니다 — 바람이 소원을 다보산 너머로 전합니다 (공덕 +{n})', { n: RIBBON_MERIT }), 3400);
  } else {
    Sfx.chime(0.08);
    toast(t('🎋 리본이 바람에 살랑입니다 — 마음의 소원을 다시 한번 담아 보세요'), 2600);
  }
  paintRibbonModal(i);
}
/** 천왕문 · 사천왕 안내도 · 치유의 공원 안내 모달 */
const GUARDIAN_EN = {
  jiguk: { dir: 'East', name: 'Dhrtarastra', item: 'Lute', desc: 'Guardian of the East, who guides beings with the melody of his lute' },
  jeungjang: { dir: 'South', name: 'Virudhaka', item: 'Sword', desc: 'Guardian of the South, who cuts through afflictions with the sword of wisdom' },
  gwangmok: { dir: 'West', name: 'Virupaksa', item: 'Dragon · Jewel', desc: 'Guardian of the West, who protects fortune with the dragon and wish-fulfilling jewel' },
  damun: { dir: 'North', name: 'Vaisravana', item: 'Stupa', desc: 'Guardian of the North, who upholds the teachings while holding a stupa' }
};
function openParkGuide(force) {
  if (isModalOpen() && !force) return;
  const h = healToday();
  const f = healingWordToday();
  const body = $('#parkBody');
  if (!body) return;
  $('#parkEyebrow').textContent = t('치유의 공원 · 천왕문');
  $('#parkTitle').textContent = t('🛕 천왕문 · 사천왕과 치유의 공원');
  const rows = CHEONWANG_GUARDIANS.map((g) => {
    const ge = isEn() ? (GUARDIAN_EN[g.key] || null) : null;
    const head = ge ? `${ge.dir} ${g.hanja} · ${ge.name}` : `${g.dir} ${g.hanja} · ${g.name}`;
    const sub = ge
      ? `Guardian of the ${ge.dir} · Symbol: ${ge.item} — ${ge.desc}`
      : t('{dir}을 지키는 수호신 · 지물: {item} — {desc}', { dir: g.dirKo, item: g.item, desc: g.desc });
    return `
    <div class="park-guardian">
      <span class="park-guardian-emoji">${g.emoji}</span>
      <div><b>${esc(head)}</b><small>${esc(sub)}</small></div>
    </div>`;
  }).join('');
  body.innerHTML = `
    <p class="zodiac-lead">${t('제1대웅전 옆 네 번째 다리를 건너면 <b>천왕문</b>입니다. 좌우에 사천왕 네 분이 두 기씩 마주 보고 서서 치유의 공원을 지킵니다. 그 사이 <b>넓은 통로(4.1m)</b>로 걸어 들어가세요.')}</p>
    <div class="park-guardians">${rows}</div>
    <div class="zodiac-today"><small>${t('🌿 치유의 공원 — 만남의 공간')}</small><p>${t('정중앙 연꽃 연못의 <b>대불</b>께 참배하고, 연못에 <b>소원 연꽃</b>을 띄우고, <b>인연의 쉼터</b>에서 오늘의 치유 한마디를 뽑아 보세요. 서쪽 <b>치유의 정자</b>에서는 <b>관불의식</b>으로 아기 부처님께 감로수를 부어 드릴 수 있습니다. 연못 둘레 산책로에서는 실시간 참배객과 마주칠 수 있습니다.')}</p></div>
    <p class="zodiac-progress">${t('오늘의 대불 참배 <b>{worship}</b> · 치유 한마디 <b>{word}</b> · 띄운 소원 연꽃 <b>{lotus}</b> · 관불의식 <b>{ablution}</b>', { worship: h.worship ? t('완료 ✓') : t('전 — 공덕 +30'), word: f.drawn ? t('뽑음 ✓') : t('전 — 공덕 +20'), lotus: `${num(h.lotus || 0)}${isEn() ? '' : '송이'}`, ablution: `${num(h.ablution || 0)}${isEn() ? '' : '번'}` })}</p>
    <button type="button" class="btn btn-gold btn-block" data-close="parkModal">${t('닫기')}</button>
    <p class="pay-note">${t('사천왕은 동방 지국천왕 · 남방 증장천왕 · 서방 광목천왕 · 북방 다문천왕입니다')}</p>`;
  openModal('parkModal');
  Sfx.uiClick();
}

/* ───────────── v3.9.0 야외 공양단 · 사찰 공양간 · 광장 공동 발원 · 공동 이벤트 ───────────── */
const ALTAR_ITEMS = ['incense', 'flower', 'tea'];
const REST_ITEMS = ['tea', 'bowl', 'rest'];
const ALTAR_MERIT = 10, ALTAR_DAILY_BONUS = 15;
const REST_MERIT = { tea: 10, bowl: 15, rest: 10 }, REST_DAILY_BONUS = 15;
const VOW_MERIT = 20, VOW_DAILY_BONUS = 10;
const WISH_LANTERN_MERIT = 15;
const JOINT_BONUS = { bell: 25, wish: 20, vow: 25 };
const JOINT_COOLDOWN_MS = 15000;
const JOINT_WINDOW_MS = 20000;
const jointLastAward = { bell: 0, wish: 0, vow: 0 };
const jointStats = { bell: 0, wish: 0, vow: 0 };   // 이번 실행에서 확인한 공동 이벤트 수 (검증용)
let lastOfferAt = 0;                              // 공양단·공양간·발원 연타 방지 (프레임 속도와 무관한 시각 기준 300ms)

function altarToday() {
  const today = dayKey();
  if (!state.altar || typeof state.altar !== 'object') state.altar = { day: today, incense: 0, flower: 0, tea: 0, incenseDay: '', flowerDay: '', teaDay: '' };
  if (state.altar.day !== today) { state.altar.day = today; save(); }
  return state.altar;
}
function restToday() {
  const today = dayKey();
  if (!state.rest || typeof state.rest !== 'object') state.rest = { day: today, tea: 0, bowl: 0, rest: 0, teaDay: '', bowlDay: '', restDay: '' };
  if (state.rest.day !== today) { state.rest.day = today; save(); }
  return state.rest;
}
function vowToday() {
  const today = dayKey();
  if (!state.vow || typeof state.vow !== 'object') state.vow = { day: today, count: 0 };
  if (state.vow.day !== today) { state.vow.day = today; state.vow.count = 0; save(); }
  return state.vow;
}
function jointToday() {
  const today = dayKey();
  if (!state.joint || typeof state.joint !== 'object') state.joint = { day: today, bell: 0, wish: 0, vow: 0, wishDay: '', wishLotus: 0 };
  if (state.joint.day !== today) { state.joint.day = today; save(); }
  return state.joint;
}
function todayCount(obj, key) { return obj[key + 'Day'] === obj.day ? (obj[key] || 0) : 0; }

/* 오늘 올린 공양단 3D 상태 복원 */
function restoreAltar3D() {
  if (!world || !world.altar) return;
  const a = altarToday();
  ALTAR_ITEMS.forEach((k) => world.altar.setOffering(k, todayCount(a, k)));
}

/* ── 야외 공양단 ── */
function openAltarModal() {
  if (isModalOpen() || sceneShow.active) return;
  hideWishPop();
  paintAltarModal();
  openModal('altarModal');
  Sfx.uiClick();
}
function paintAltarModal() {
  const body = $('#altarBody');
  if (!body) return;
  const a = altarToday();
  const Tx = tr().altar;
  const cards = ALTAR_ITEMS.map((k) => {
    const it = Tx.items[k];
    const n = todayCount(a, k);
    const first = n === 0;
    const bonus = ALTAR_MERIT + (first ? ALTAR_DAILY_BONUS : 0);
    return `
      <article class="altar-item" data-altar-item="${k}">
        <span class="altar-ico" aria-hidden="true">${it.ico}</span>
        <div class="altar-item-body">
          <b>${esc(it.label)}</b>
          <small>${esc(it.desc)}</small>
          <em class="altar-count">${esc(t('오늘 {n}번', { n }))}</em>
        </div>
        <button type="button" class="btn btn-gold btn-sm altar-offer" data-altar-offer="${k}">${esc(tfmt(first ? Tx.offerBtnFirst : Tx.offerBtn, { n: bonus }))}</button>
      </article>`;
  }).join('');
  body.innerHTML = `
    <p class="altar-lead">${esc(Tx.lead)}</p>
    <div class="altar-today"><small>${esc(Tx.todayTitle)}</small><b>${esc(tfmt(Tx.todayLine, { incense: todayCount(a, 'incense'), flower: todayCount(a, 'flower'), tea: todayCount(a, 'tea') }))}</b></div>
    <div class="altar-list">${cards}</div>
    <p class="pay-note">${esc(Tx.note)}</p>
    <button type="button" class="btn btn-ghost btn-block" data-close="altarModal">${esc(tr().common.close)}</button>`;
  body.querySelectorAll('[data-altar-offer]').forEach((b) => b.addEventListener('click', () => offerAltar(b.dataset.altarOffer)));
}
function offerAltar(kind) {
  if (ALTAR_ITEMS.indexOf(kind) < 0) return null;
  const nowMs = Date.now();
  if (nowMs - lastOfferAt < 300) return null;
  lastOfferAt = nowMs;
  Sfx.unlock();
  const a = altarToday();
  const first = todayCount(a, kind) === 0;
  if (first) a[kind] = 0;
  a[kind] += 1;
  a[kind + 'Day'] = a.day;
  const gain = ALTAR_MERIT + (first ? ALTAR_DAILY_BONUS : 0);
  addMerit(gain); save(); updateHud();
  vibrate(14);
  const it = tr().altar.items[kind];
  const finish = () => {
    if (world && world.altar) world.altar.setOffering(kind, a[kind]);
    try {
      if (kind === 'tea') Sfx.bowl(0.1, 587.33, true);
      else if (kind === 'flower') Sfx.chime(0.14);
      else Sfx.woodblock(0.16);
    } catch (e) { /* 무시 */ }
    showFloater(t('{ico} {label} +{n} 공덕', { ico: it.ico, label: it.label, n: gain }), { small: true, dy: 1.7 });
    toast(t('{ico} {done} (공덕 +{n})', { ico: it.ico, done: it.done, n: gain }), 2800);
  };
  // v3.10.1: 모달을 닫고 내 아바타가 야외 공양단 앞으로 걸어가 향·꽃·차를 올리는 3D 연출
  // (제단 3D 공양 반영·효과음·토스트는 아바타가 올려놓는 'place' 단계에 맞춰 실행)
  const started = startSceneShow('altar', kind, { finish });
  if (!started) { finish(); paintAltarModal(); }
  return { kind, count: a[kind], gain, first, show: !!started };
}

/* ── 사찰 공양간(쉼터) ── */
function openRestModal() {
  if (isModalOpen() || sceneShow.active) return;
  hideWishPop();
  paintRestModal();
  openModal('restModal');
  Sfx.uiClick();
}
function paintRestModal() {
  const body = $('#restBody');
  if (!body) return;
  const r = restToday();
  const Tx = tr().rest;
  const cards = REST_ITEMS.map((k) => {
    const it = Tx.items[k];
    const n = todayCount(r, k);
    const first = n === 0;
    const bonus = REST_MERIT[k] + (first ? REST_DAILY_BONUS : 0);
    return `
      <article class="altar-item" data-rest-item="${k}">
        <span class="altar-ico" aria-hidden="true">${it.ico}</span>
        <div class="altar-item-body">
          <b>${esc(it.label)}</b>
          <small>${esc(it.desc)}</small>
          <em class="altar-count">${esc(t('오늘 {n}번', { n }))}</em>
        </div>
        <button type="button" class="btn btn-gold btn-sm altar-offer" data-rest-act="${k}">${esc(tfmt(first ? Tx.actBtnFirst : Tx.actBtn, { n: bonus }))}</button>
      </article>`;
  }).join('');
  body.innerHTML = `
    <p class="altar-lead">${esc(Tx.lead)}</p>
    <div class="altar-today"><small>${esc(Tx.todayTitle)}</small><b>${esc(tfmt(Tx.todayLine, { tea: todayCount(r, 'tea'), bowl: todayCount(r, 'bowl'), rest: todayCount(r, 'rest') }))}</b></div>
    <div class="altar-list">${cards}</div>
    <p class="pay-note">${esc(Tx.note)}</p>
    <button type="button" class="btn btn-ghost btn-block" data-close="restModal">${esc(tr().common.close)}</button>`;
  body.querySelectorAll('[data-rest-act]').forEach((b) => b.addEventListener('click', () => restAction(b.dataset.restAct)));
}
function restAction(kind) {
  if (REST_ITEMS.indexOf(kind) < 0) return null;
  const nowMs = Date.now();
  if (nowMs - lastOfferAt < 300) return null;
  lastOfferAt = nowMs;
  Sfx.unlock();
  const r = restToday();
  const first = todayCount(r, kind) === 0;
  if (first) r[kind] = 0;
  r[kind] += 1;
  r[kind + 'Day'] = r.day;
  const gain = (REST_MERIT[kind] || 10) + (first ? REST_DAILY_BONUS : 0);
  addMerit(gain); save(); updateHud();
  const Tx = tr().rest;
  vibrate(14);
  const finish = () => {
    try {
      if (kind === 'tea') Sfx.bowl(0.1, 587.33, true);
      else if (kind === 'bowl') Sfx.woodblock(0.18);
      else Sfx.chime(0.12);
    } catch (e) { /* 무시 */ }
    if (kind === 'rest') {
      const peace = pick(Tx.peace);
      showFloater(t('🌿 {peace} +{n} 공덕', { peace, n: gain }), { small: true, dy: 1.8 });
      toast(t('🌿 {peace} (공덕 +{n})', { peace, n: gain }), 3600);
    } else {
      showFloater(t('{ico} {label} +{n} 공덕', { ico: Tx.items[kind].ico, label: Tx.items[kind].label, n: gain }), { small: true, dy: 1.7 });
      toast(t('{ico} {done} (공덕 +{n})', { ico: Tx.items[kind].ico, done: Tx.items[kind].done, n: gain }), 3200);
    }
  };
  // v3.10.1: 모달을 닫고 내 아바타가 다과상 앞 방석/툇마루 자리로 걸어가 앉아 실제로 행동하는 3D 연출
  const started = startSceneShow('rest', kind, { finish });
  if (!started) { finish(); paintRestModal(); }
  return { kind, count: r[kind], gain, first, show: !!started };
}

/* ───────────── v3.10.1 — 사찰 공양간 · 야외 공양단 3D 연출 ─────────────
   버튼을 누르면 모달이 닫히고, 내 아바타가 공양간 방석/툇마루(또는 야외 공양단 정면)로 걸어가
   앉아서/서서 실제로 행동한 뒤 돌아온다. 이동 키·조이스틱을 움직이면 즉시 중단되고 정상 보행으로 복귀. */
/* v3.12.0 — 전수 3D 모션 연출 설정: 소원 연꽃 · 인연의 쉼터 · 촛불 · 연등 · 범종(마당·산언덕) · 동전 · 돌탑 · 12지신 · 대불 · 소원등
   각 연출의 서는 자리(seat) · 바라보는 점(look) · 클로즈업 카메라(cam) */
const SEEK_SCENES = {
  lotus: {
    seat: { x: WISH_LOTUS_SPOT.x, z: WISH_LOTUS_SPOT.z - 1.75, facing: Math.PI },
    look: { x: WISH_LOTUS_SPOT.x, y: 0.45, z: HEAL_POND.z + 10.45 },
    cam: { yaw: 2.45, pitch: 0.56, dist: 4.35 }
  },
  shelter: {
    seat: { x: HEAL_SHELTER.x, z: HEAL_SHELTER.z + 2.28, y: 0.30, facing: Math.PI },
    look: null,
    cam: { yaw: 0.58, pitch: 0.20, dist: 3.70 }
  },
  bell3: {
    seat: { x: BELL3.x - 3.62, z: BELL3.z, y: HILL.H, facing: Math.PI / 2 },
    look: { x: BELL3.x - 1.2, y: HILL.H + 1.65, z: BELL3.z },
    cam: { yaw: Math.PI / 2 + Math.PI - 0.52, pitch: 0.10, dist: 4.30 }
  },
  bell1: {
    seat: { x: MAP.bellPos.x, z: MAP.bellPos.z + 2.15, y: 0, facing: Math.PI },
    look: { x: MAP.bellPos.x, y: 1.75, z: MAP.bellPos.z + 0.2 },
    cam: { yaw: 0.52, pitch: 0.10, dist: 4.20 }
  },
  coin: {
    seat: { x: COIN_POND.x, z: COIN_POND.z + 1.85, facing: Math.PI },
    look: { x: COIN_POND.x, y: 0.75, z: COIN_POND.z },
    cam: { yaw: 0.46, pitch: 0.24, dist: 3.60 }
  },
  tower: {
    seat: { x: STONE_TOWER.x, z: STONE_TOWER.z + 1.58, facing: Math.PI },
    look: { x: STONE_TOWER.x, y: HILL.H + 1.05, z: STONE_TOWER.z },
    cam: { yaw: 0.50, pitch: 0.16, dist: 3.70 }
  },
  healworship: {
    seat: { x: HEAL_PRAY.x, z: HEAL_PRAY.z, facing: -Math.PI / 2 },
    look: { x: HEAL_PRAY.x - 3.9, y: 2.6, z: HEAL_PRAY.z },
    cam: { yaw: -Math.PI / 2 + Math.PI + 0.34, pitch: 0.07, dist: 4.90 }
  },
  // v3.14.1 — 치유의 정자 관불의식: 욕불단 앞에 서서 국자로 아기 부처님께 감로수를 붓는다
  //   (카메라는 남동쪽 — 수반과 흰 코끼리 위 아기 부처님 입체 패널, 국자를 든 아바타가 한 화면에 들어온다)
  ablution: {
    seat: { x: HEAL_PAVILION.x + 1.78, z: HEAL_PAVILION.z, facing: -Math.PI / 2 },
    look: { x: HEAL_PAVILION.x + 0.55, y: 1.34, z: HEAL_PAVILION.z - 0.02 },
    cam: { yaw: Math.PI / 2 - 0.62, pitch: 0.15, dist: 4.95 }
  },
  wish: {
    seat: { x: MAP.pond.x - 3.4, z: MAP.pond.z, facing: Math.PI / 2 },
    look: { x: MAP.pond.x, y: 1.50, z: MAP.pond.z },
    cam: { yaw: Math.PI / 2 + Math.PI + 0.42, pitch: 0.14, dist: 4.20 }
  }
};
const CANDLE_SCENES = {
  1: { seat: { x: 0, z: -17.08, facing: Math.PI }, look: { x: -0.25, y: 2.00, z: -18.40 }, cam: { yaw: 0.76, pitch: 0.28, dist: 4.40 } },
  2: { seat: { x: 39, z: -10.45, facing: Math.PI }, look: { x: 39, y: 1.42, z: -11.65 }, cam: { yaw: 0.72, pitch: 0.26, dist: 4.00 } },
  3: { seat: { x: 97.35, z: -2.5, facing: Math.PI / 2 }, look: { x: 98.6, y: HILL.H + 1.30, z: -2.5 }, cam: { yaw: Math.PI / 2 + Math.PI + 0.65, pitch: 0.14, dist: 4.20 } }
};
const LANTERN_SCENES = {
  1: { seat: { x: 0, z: -10.2, facing: Math.PI }, look: { x: 0, y: 5.30, z: -11.6 }, cam: { yaw: 0.30, pitch: 0.04, dist: 6.90 } },
  2: { seat: { x: 39, z: -8.2, facing: Math.PI }, look: { x: 39, y: 4.70, z: -9.6 }, cam: { yaw: 0.30, pitch: 0.05, dist: 6.90 } },
  3: { seat: { x: 97.6, z: -2.5, facing: Math.PI / 2 }, look: { x: 100.4, y: HILL.H + 5.0, z: -2.5 }, cam: { yaw: Math.PI / 2 + Math.PI + 0.30, pitch: 0.04, dist: 6.60 } }
};
function zodiacSeekScene(key) {
  const st = ZODIAC_STATUES.find((s) => s.key === key) || ZODIAC_STATUES[0];
  const dx = st.x - ZODIAC.cx, dz = st.z - ZODIAC.cz;
  const len = Math.hypot(dx, dz) || 1;
  const r = 8.4;
  const x = ZODIAC.cx + dx / len * r, z = ZODIAC.cz + dz / len * r;
  const facing = Math.atan2(st.x - x, st.z - z);
  return {
    seat: { x, z, y: ZODIAC.y, facing },
    look: { x: st.x, y: ZODIAC.y + 1.75, z: st.z },
    cam: { yaw: facing + Math.PI + 0.34, pitch: 0.14, dist: 4.30 }
  };
}
function seekSceneConfig(venue, kind) {
  if (venue === 'candle') return CANDLE_SCENES[normHall(Number(kind))] || CANDLE_SCENES[1];
  if (venue === 'lantern') return LANTERN_SCENES[normHall(Number(kind))] || LANTERN_SCENES[1];
  if (venue === 'zodiac') return zodiacSeekScene(kind);
  return SEEK_SCENES[venue] || null;
}

const sceneShow = {
  active: false, venue: null, kind: null, phase: 'idle', t: 0, dur: 0,
  from: null, seat: null, cam0: null, camTo: null, camMix: 0, look: null,
  walkDur: 0.7, backDur: 0.6, bubbleOn: false,
  pending: null, returning: null, canceled: 0, done: 0, events: [], afterDone: null
};
const sClamp01 = (x) => Math.max(0, Math.min(1, x));
const sLerp = (a, b, k) => a + (b - a) * k;
const sSmooth = (a, b, x) => { const k = sClamp01((x - a) / Math.max(0.0001, b - a)); return k * k * (3 - 2 * k); };
const sEase = (x) => { const k = sClamp01(x); return k * k * (3 - 2 * k); };
const sAngDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const sLerpAng = (a, b, k) => a + sAngDiff(a, b) * k;
function sSfx(fn) { try { fn(); } catch (e) { /* 무시 */ } }

/* 야외 공양단 연출 설정 — 향·꽃·차 3종 (서는 자리 · 카메라 · 바라보는 점) */
const ALTAR_SCENES = {
  incense: { seat: { x: ALTAR_SHOW_SPOTS.stand.x, z: ALTAR_SHOW_SPOTS.stand.z, facing: -Math.PI / 2 },
             look: { x: -4.46, y: 1.22, z: 9.58 }, cam: { yaw: Math.PI / 2, pitch: 0.31, dist: 3.80 } },
  flower:  { seat: { x: ALTAR_SHOW_SPOTS.stand.x, z: ALTAR_SHOW_SPOTS.stand.z, facing: -Math.PI / 2 },
             look: { x: -4.46, y: 1.24, z: 9.52 }, cam: { yaw: Math.PI / 2, pitch: 0.30, dist: 4.35 } },
  tea:     { seat: { x: ALTAR_SHOW_SPOTS.stand.x, z: ALTAR_SHOW_SPOTS.stand.z - 0.16, facing: -Math.PI / 2 },
             look: { x: -4.82, y: 1.04, z: 8.74 }, cam: { yaw: Math.PI / 2 + 0.42, pitch: 0.28, dist: 3.25 } }
};

/* v3.11.1 — 불전 올리기 연출 설정: 불전함별 서는 자리 · 시선 · 클로즈업 카메라
   d: 불전함 중심에서 정면(+z 로컬)으로 떨어진 거리 · off: 아바타 뒤에서 살짝 비키는 각도
   pitch/dist: 클로즈업 카메라 · lookY: 시선 높이(발밑 기준) */
const DONATE_CAM = {
  hall1:  { d: 1.02, off: -1.05, pitch: 0.22, dist: 3.85, lookY: 1.32, lookBack: 0.32 },
  statue: { d: 0.98, off: -0.58, pitch: 0.24, dist: 3.50, lookY: 1.02, lookBack: 0.40 },
  hall2:  { d: 1.04, off: -0.62, pitch: 0.20, dist: 3.85, lookY: 1.24, lookBack: 0.40 },
  hall3:  { d: 1.04, off: -0.62, pitch: 0.20, dist: 3.55, lookY: 1.28, lookBack: 0.40 },
  // v3.18.0 — 해상 광장 바다 복전함 (광장 안쪽에서 정면으로 마주 본다)
  sea:     { d: 1.02, off: -0.62, pitch: 0.20, dist: 3.75, lookY: 1.16, lookBack: 0.38 }
};
function nearestDonateBox() {
  let best = null, bd = Infinity;
  for (const b of DONATION_BOXES) {
    const d = Math.hypot(player.x - b.x, player.z - b.z);
    if (d < bd) { bd = d; best = b; }
  }
  return best || DONATION_BOXES[0];
}
function donateSceneConfig(boxId) {
  const def = DONATION_BOXES.find((b) => b.id === boxId) || DONATION_BOXES[0];
  const c = DONATE_CAM[def.id] || DONATE_CAM.hall1;
  const rot = def.rot || 0;
  const fx = Math.sin(rot), fz = Math.cos(rot);          // 불전함 정면(+z 로컬) 방향
  const sx = def.x + fx * c.d, sz = def.z + fz * c.d;
  const gy = groundHeightAt(sx, sz);
  const facing = Math.atan2(-fx, -fz);                    // 아바타는 불전함을 바라본다
  return {
    seat: { x: sx, z: sz, y: gy, facing },
    look: { x: def.x + fx * (c.d - (c.lookBack != null ? c.lookBack : 0.45)), y: gy + c.lookY, z: def.z + fz * (c.d - (c.lookBack != null ? c.lookBack : 0.45)) },
    cam: { yaw: facing + Math.PI + c.off, pitch: c.pitch, dist: c.dist },
    dur: DONATE_ACTION_DUR
  };
}

/* v3.15.0 — 마애여래불께 기원 삼배 연출: 제단 앞에 서서(+x 동쪽을 바라보며) 세 번 절한다 */
const MAAE_SCENE = {
  seat: { x: DABO.maae.stand.x, z: DABO.maae.stand.z, y: DABO.maae.y + DABO.maae.rise, facing: Math.PI / 2 },
  look: { x: -35.2, y: 14.8, z: -48.3 },
  cam: { yaw: -1.14, pitch: -0.05, dist: 11.0 },
  dur: 9.3
};
function sceneConfig(venue, kind) {
  // v3.11.1 — 불전 올리기: 가장 가까운 불전함 정면에 서서 금빛 시주 봉투를 올리는 연출
  if (venue === 'donate') return donateSceneConfig(kind);
  // v3.15.0 — 마애여래불께 기원 삼배 (제단 앞에 서서 세 번 절한다 · 광배 점등)
  if (venue === 'maae') return MAAE_SCENE;
  if (venue === 'rest') {
    if (!world || !world.rest || !world.rest.seats) return null;
    const seat = world.rest.seats[kind];
    if (!seat || !REST_ACTION_DUR[kind]) return null;
    const cam = kind === 'rest'
      ? { yaw: -1.79, pitch: 0.26, dist: 3.05 }
      : { yaw: 0.95, pitch: 0.46, dist: 3.15 };
    return { seat: { x: seat.x, z: seat.z, y: seat.y, facing: seat.facing }, look: null, cam, dur: REST_ACTION_DUR[kind] };
  }
  if (venue === 'altar') {
    const cfg = ALTAR_SCENES[kind];
    if (!cfg) return null;
    return { seat: { ...cfg.seat }, look: { ...cfg.look }, cam: { ...cfg.cam }, dur: OFFER_ACTION_DUR };
  }
  // v3.11.0 — 광장 공동 발원: 연꽃 발원석 정면에 서서 두 손 모아 합장 발원
  if (venue === 'vow') {
    return {
      seat: { x: VOW_SPOT.x, z: VOW_SPOT.z + 1.72, facing: Math.PI },
      look: { x: VOW_SPOT.x, y: 1.5, z: VOW_SPOT.z + 0.1 },
      cam: { yaw: 0.06, pitch: 0.24, dist: 4.9 },
      dur: VOW_ACTION_DUR
    };
  }
  // v3.12.0 — 전수 3D 모션 (소원 연꽃 · 인연의 쉼터 · 촛불 · 연등 · 범종 · 동전 · 돌탑 · 12지신 · 대불 · 소원등)
  if (SEEK_ACTION_DUR[venue]) {
    const sk = seekSceneConfig(venue, kind);
    if (!sk) return null;
    return { seat: { ...sk.seat }, look: sk.look ? { ...sk.look } : null, cam: { ...sk.cam }, dur: SEEK_ACTION_DUR[venue] };
  }
  return null;
}

function sceneSpeechText(venue, kind) {
  const T = tr();
  if (venue === 'maae') return sceneShow.speech || t('🙏 마애여래불께 삼배를 올립니다');
  if (venue === 'donate') return (T.donate && T.donate.speech) || '';
  if (venue === 'vow') return sceneShow.speech || (T.vow && T.vow.speech) || '';
  if (venue === 'altar') return (T.altar && T.altar.speech && T.altar.speech[kind]) || '';
  if (T.seek && T.seek.speech && T.seek.speech[venue]) return sceneShow.speech || T.seek.speech[venue];
  return (T.rest && T.rest.speech && T.rest.speech[kind]) || '';
}

function applySceneCam(m) {
  const c0 = sceneShow.cam0, c1 = sceneShow.camTo;
  if (!c0 || !c1) return;
  const k = sClamp01(m);
  sceneShow.camMix = k;
  cam.yaw = c0.yaw + sAngDiff(c0.yaw, c1.yaw) * k;
  cam.pitch = c0.pitch + (c1.pitch - c0.pitch) * k;
  cam.dist = c0.dist + (c1.dist - c0.dist) * k;
}

function hideRestSpeech() {
  const rs = document.querySelector('#restSpeech');
  if (!rs) return;
  rs.classList.remove('is-on');
  rs.hidden = true;
}

function applyScenePending() {
  const p = sceneShow.pending;
  if (!p || p.applied) return;
  p.applied = true;
  sSfx(() => p.finish());
}

function startSceneShow(venue, kind, opts = {}) {
  if (!introDone || !world || !monk) return false;
  const cfg = sceneConfig(venue, kind);
  if (!cfg) return false;
  if (sceneShow.active) abortSceneShow();
  if (sceneShow.returning) { sceneShow.returning = null; }
  if (monk.busy) { try { monk.cancel(); } catch (e) { /* 무시 */ } }
  if (sit.active) standUpSit({ quiet: true });
  if (venue === 'rest') closeModal('restModal');
  else if (venue === 'altar') closeModal('altarModal');
  else if (venue === 'vow') closeModal('vowModal');
  else if (venue === 'donate') { closeModal('donateModal'); closeModal('payModal'); }
  else if (venue === 'candle') { closeModal('candleModal'); closeModal('payModal'); }
  else if (venue === 'lantern') { closeModal('lanternModal'); closeModal('payModal'); }
  else if (venue === 'zodiac') closeModal('zodiacModal');
  resetInput();
  hideWishPop();
  const from = { x: player.x, z: player.z, y: player.y, rot: player.rot };
  const seat = { x: cfg.seat.x, z: cfg.seat.z, y: cfg.seat.y != null ? cfg.seat.y : groundHeightAt(cfg.seat.x, cfg.seat.z), facing: cfg.seat.facing };
  sceneShow.from = from; sceneShow.seat = seat;
  sceneShow.venue = venue; sceneShow.kind = kind; sceneShow.dur = cfg.dur;
  sceneShow.look = cfg.look ? { ...cfg.look } : null;
  sceneShow.cam0 = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist };
  sceneShow.camTo = { yaw: cfg.cam.yaw, pitch: cfg.cam.pitch, dist: cfg.cam.dist };
  sceneShow.camMix = 0; sceneShow.bubbleOn = false;
  sceneShow.speech = opts.speech || '';
  sceneShow.phase = 'move'; sceneShow.t = 0; sceneShow.active = true;
  const dist = Math.hypot(seat.x - from.x, seat.z - from.z);
  sceneShow.walkDur = sClamp01(dist / 5.2); sceneShow.walkDur = Math.max(0.45, Math.min(1.05, sceneShow.walkDur));
  sceneShow.backDur = Math.max(0.40, Math.min(0.85, dist / 5.6));
  sceneShow.pending = opts.finish ? { finish: opts.finish, applied: false } : null;
  sceneShow.events = [];
  sceneShow.returning = null;
  hideRestSpeech();
  try { document.body.classList.add('is-scene'); } catch (e) { /* 무시 */ }
  applySceneCam(0);
  if (venue === 'rest' && world.rest) world.rest.hideAction();
  return true;
}

function beginScenePerform() {
  const s = sceneShow;
  s.phase = 'perform'; s.t = 0;
  player.x = s.seat.x; player.z = s.seat.z; player.y = s.seat.y; player.rot = s.seat.facing; player.speed = 0;
  if (monk) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
  let ok = false;
  if (s.venue === 'rest') {
    ok = monk.playRest(s.kind, { onStage: onSceneStage, onDone: onSceneActionDone });
    if (ok && world && world.rest) world.rest.showAction(s.kind);
    applyScenePending();
  } else if (s.venue === 'vow') {
    ok = monk.playVow({ onStage: onSceneStage, onDone: onSceneActionDone });
  } else if (s.venue === 'donate') {
    ok = monk.playDonate({ onStage: onSceneStage, onDone: onSceneActionDone });
  } else if (s.venue === 'maae') {
    // v3.15.0 — 마애여래불께 삼배(오체투지 3배 9.3초) · 한 배마다 광배가 더 밝게 물결친다
    ok = monk.playBow((k) => onMaaeBow(k), onSceneActionDone);
  } else if (SEEK_ACTION_DUR[s.venue]) {
    ok = monk.playSeek(s.venue, { onStage: onSceneStage, onDone: onSceneActionDone });
  } else {
    ok = monk.playOffer(s.kind, { onStage: onSceneStage, onDone: onSceneActionDone });
  }
  if (!ok) {
    // 애니메이션이 막혔으면 안전하게 마무리
    applyScenePending();
    finishSceneShow(false);
  }
}

function onSceneStage(ev) {
  const s = sceneShow;
  if (!s.active) return;
  s.events.push(ev);
  if (s.venue === 'rest') {
    if (ev === 'pickup') {
      if (s.kind === 'tea' && world && world.rest) world.rest.setHandCup(false);
      else if (s.kind === 'bowl' && world && world.rest) world.rest.setHandSpoon(false);
      if (s.kind === 'bowl') sSfx(() => Sfx.woodblock(0.1));
    } else if (ev === 'sip') {
      sSfx(() => Sfx.bowl(0.07, 587.33, true));
    } else if (ev === 'eat') {
      sSfx(() => Sfx.bowl(0.07, 523.25, true));
    } else if (ev === 'greet') {
      sSfx(() => Sfx.hapjang());
    } else if (ev === 'putdown') {
      if (s.kind === 'tea' && world && world.rest) world.rest.setHandCup(true);
      else if (s.kind === 'bowl' && world && world.rest) world.rest.setHandSpoon(true);
    } else if (ev === 'breathe') {
      if (world && world.rest) world.rest.pulsePeace();
      sSfx(() => Sfx.chime(0.05));
    }
  } else if (s.venue === 'altar') {
    if (ev === 'item') {
      sSfx(() => Sfx.chime(0.06));
    } else if (ev === 'place') {
      applyScenePending();
    } else if (ev === 'hapjang') {
      sSfx(() => Sfx.hapjang());
      vibrate(12);
    }
  } else if (s.venue === 'vow') {
    if (ev === 'item') {
      sSfx(() => Sfx.chime(0.08));
    } else if (ev === 'place') {
      sSfx(() => Sfx.bowl(0.08, 523.25, true));
      applyScenePending();
    } else if (ev === 'hapjang') {
      sSfx(() => Sfx.hapjang());
      vibrate(12);
    }
  } else if (s.venue === 'donate') {
    if (ev === 'item') {
      sSfx(() => Sfx.chime(0.07));
    } else if (ev === 'place') {
      sSfx(() => Sfx.bowl(0.10, 523.25, true));
      applyScenePending();
    } else if (ev === 'hapjang') {
      sSfx(() => Sfx.hapjang());
      vibrate(12);
    }
  } else if (SEEK_ACTION_DUR[s.venue]) {
    onSeekStage(s, ev);
  }
}

/* v3.12.0 — 전수 3D 모션 단계별 효과음 · 3D 이펙트 · 보상 반영(applyScenePending) */
function onSeekStage(s, ev) {
  const v = s.venue;
  if (v === 'ablution' && ev === 'grab') {
    // 수반 테두리의 국자를 집어 든다 — 테두리 국자를 감추고 아바타 손에 국자가 보인다
    if (world && world.park && world.park.setRimLadle) world.park.setRimLadle(false);
    sSfx(() => Sfx.chime(0.07));
    vibrate(8);
  } else if (ev === 'item' || ev === 'grab' || ev === 'pickup') {
    sSfx(() => Sfx.chime(v === 'coin' ? 0.09 : 0.06));
    vibrate(8);
  } else if (v === 'lotus' && ev === 'place') {
    sSfx(() => Sfx.chime(0.16));
    vibrate([12, 24, 12]);
    applyScenePending();
  } else if (v === 'shelter' && ev === 'sit') {
    sSfx(() => Sfx.woodblock(0.12));
    applyScenePending();
  } else if (v === 'shelter' && ev === 'breathe') {
    if (world && world.park && world.park.shelterPetals) world.park.shelterPetals();
    sSfx(() => Sfx.chime(0.05));
    vibrate(6);
  } else if (v === 'candle' && ev === 'place') {
    sSfx(() => Sfx.bowl(0.10, 523.25, true));
    vibrate([15, 30, 15]);
    applyScenePending();
  } else if (v === 'lantern' && ev === 'hang') {
    sSfx(() => Sfx.chime(0.12));
    vibrate([15, 30, 15]);
    applyScenePending();
  } else if ((v === 'bell3' || v === 'bell1') && ev === 'push') {
    applyScenePending();
  } else if ((v === 'bell3' || v === 'bell1') && ev === 'hapjang') {
    sSfx(() => Sfx.hapjang());
    vibrate(12);
  } else if (v === 'coin' && ev === 'throw') {
    sSfx(() => Sfx.coinPlop(0.42, 0.78));
    vibrate(15);
    applyScenePending();
  } else if (v === 'tower' && ev === 'place') {
    vibrate(18);
    applyScenePending();
  } else if ((v === 'zodiac' || v === 'healworship') && ev === 'hapjang') {
    sSfx(() => Sfx.hapjang());
    vibrate([15, 30, 15]);
    applyScenePending();
  } else if (v === 'ablution' && ev === 'pour') {
    // 국자를 기울여 아기 부처님께 감로수를 붓는다 — 물줄기·물방울·연꽃 빛 파티클·수반 물결
    let tip = null;
    try { tip = monk && monk.ladleTip ? monk.ladleTip() : null; } catch (e) { tip = null; }
    if (world && world.park && world.park.ablution) world.park.ablution(tip);
    sSfx(() => Sfx.bowl(0.10, 659.25, true));
    sSfx(() => Sfx.chime(0.12));
    vibrate([12, 24, 12]);
  } else if (v === 'ablution' && ev === 'endpour') {
    sSfx(() => Sfx.chime(0.06));
  } else if (v === 'ablution' && ev === 'hapjang') {
    sSfx(() => Sfx.hapjang());
    vibrate([15, 30, 15]);
    applyScenePending();
  } else if ((v === 'zodiac' || v === 'healworship') && ev === 'bow') {
    sSfx(() => Sfx.bowl(0.12, 523.25, true));
    if (v === 'healworship' && world && world.park && world.park.healPulse) world.park.healPulse();
  } else if (v === 'wish' && ev === 'release') {
    sSfx(() => Sfx.chime(0.15));
    vibrate([12, 24, 12]);
    applyScenePending();
  } else if (v === 'wish' && ev === 'watch') {
    sSfx(() => Sfx.chime(0.07));
  } else if ((v === 'candle' || v === 'lantern') && ev === 'hapjang') {
    sSfx(() => Sfx.hapjang());
    vibrate(12);
  } else if (v === 'tower' && ev === 'hapjang') {
    sSfx(() => Sfx.hapjang());
  }
}

function onSceneActionDone() {
  const s = sceneShow;
  if (!s.active) return;
  applyScenePending();
  if (world && world.rest) world.rest.hideAction();
  hideRestSpeech();
  s.bubbleOn = false;
  s.phase = 'back'; s.t = 0;
  s.done += 1;
}

function restoreSceneFrom() {
  const s = sceneShow;
  if (s.from) {
    player.x = s.from.x; player.z = s.from.z; player.y = s.from.y; player.rot = s.from.rot;
  }
  player.speed = 0;
  if (monk) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
}

/* 연출 완료(정상 복귀) 또는 강제 종료 */
function finishSceneShow(instant) {
  const s = sceneShow;
  applyScenePending();
  if (monk && monk.busy) { try { monk.cancel(); } catch (e) { /* 무시 */ } }
  if (world && world.rest) world.rest.hideAction();
  if (world && world.park && world.park.setRimLadle) world.park.setRimLadle(true);   // v3.14.0: 관불의식이 끝나면 국자를 수반 테두리로 되돌린다
  hideRestSpeech();
  restoreSceneFrom();
  if (s.cam0) { cam.yaw = s.cam0.yaw; cam.pitch = s.cam0.pitch; cam.dist = s.cam0.dist; }
  s.active = false; s.phase = 'idle'; s.t = 0; s.camMix = 0; s.bubbleOn = false;
  s.look = null; s.returning = null; s.pending = null; s.speech = '';
  try { document.body.classList.remove('is-scene'); } catch (e) { /* 무시 */ }
  if (!instant) s.done = (s.done || 0);
  const ad = s.afterDone; s.afterDone = null;
  if (ad) { try { ad(); } catch (e) { /* 무시 */ } }
}

/* 사용자가 이동 키/조이스틱을 움직이면 즉시 일어나 정상 보행으로 복귀 */
function cancelSceneShow() {
  const s = sceneShow;
  if (!s.active) return false;
  applyScenePending();
  if (monk && monk.busy) { try { monk.cancel(); } catch (e) { /* 무시 */ } }
  if (world && world.rest) world.rest.hideAction();
  if (world && world.park && world.park.setRimLadle) world.park.setRimLadle(true);   // v3.14.0: 관불의식 중 이동하면 국자를 테두리로 되돌린다
  hideRestSpeech();
  restoreSceneFrom();
  s.returning = { t: 0, dur: 0.38, fromMix: s.camMix };
  s.active = false; s.phase = 'idle'; s.t = 0; s.bubbleOn = false; s.look = null; s.pending = null; s.speech = '';
  s.canceled += 1;
  try { document.body.classList.remove('is-scene'); } catch (e) { /* 무시 */ }
  const ad = s.afterDone; s.afterDone = null;
  if (ad) { try { setTimeout(ad, 800); } catch (e) { /* 무시 */ } }
  return true;
}

/* 이동 등으로 연출이 끼어들면 즉시 정리 (페이드 이동 전에 호출) */
function abortSceneShow() {
  if (sceneShow.active) finishSceneShow(true);
  if (sceneShow.returning) {
    sceneShow.returning = null;
    if (sceneShow.cam0) { cam.yaw = sceneShow.cam0.yaw; cam.pitch = sceneShow.cam0.pitch; cam.dist = sceneShow.cam0.dist; }
    sceneShow.camMix = 0;
  }
}

/* v3.12.0 — 전수 3D 모션 시작 도우미: 연출 자리가 7m 넘게 멀면 페어드로 앞까지 옮겨 간 뒤 연출을 시작한다 */
function startSeekScene(venue, kind, opts = {}) {
  const sk = seekSceneConfig(venue, kind);
  if (!sk) return false;
  if (sit.active) standUpSit({ quiet: true });
  const sy = sk.seat.y != null ? sk.seat.y : groundHeightAt(sk.seat.x, sk.seat.z);
  const dist = Math.hypot(sk.seat.x - player.x, sk.seat.z - player.z);
  const tryStart = () => {
    const st = startSceneShow(venue, kind, opts);
    if (!st) { if (opts.finish) opts.finish(); }
    return st;
  };
  if (dist > 7.5) {
    abortSceneShow();
    if (monk && monk.busy) { try { monk.cancel(); } catch (e) { /* 무시 */ } }
    const fade = $('#fade');
    if (fade) fade.classList.add('is-on');
    setTimeout(() => {
      player.x = sk.seat.x; player.z = sk.seat.z; player.y = sy; player.rot = sk.seat.facing; player.speed = 0;
      cam.yaw = sk.cam.yaw; cam.pitch = sk.cam.pitch; cam.dist = sk.cam.dist; cam.curDist = sk.cam.dist;
      if (sk.look) cam.target.set(sk.look.x, sk.look.y, sk.look.z);
      if (monk) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
      updateCamera(0.016, true);
      tryStart();
      setTimeout(() => { if (fade) fade.classList.remove('is-on'); }, 90);
    }, 190);
    return 'fade';
  }
  return tryStart();
}

function updateSceneCamReturn(dt) {
  const r = sceneShow.returning;
  if (!r) return;
  r.t += dt;
  const k = sClamp01(r.t / r.dur);
  applySceneCam(r.fromMix * (1 - sEase(k)));
  if (k >= 1) {
    sceneShow.returning = null;
    sceneShow.camMix = 0;
    if (sceneShow.cam0) { cam.yaw = sceneShow.cam0.yaw; cam.pitch = sceneShow.cam0.pitch; cam.dist = sceneShow.cam0.dist; }
  }
}

function updateSceneShow(dt) {
  const s = sceneShow;
  s.t += dt;
  const seat = s.seat, from = s.from;
  if (s.phase === 'move') {
    const u = sClamp01(s.t / s.walkDur);
    const e = u * 0.68 + sEase(u) * 0.32;
    player.x = from.x + (seat.x - from.x) * e;
    player.z = from.z + (seat.z - from.z) * e;
    const destY = s.venue === 'rest' ? seat.y - 0.06 : seat.y;
    player.y = from.y + (destY - from.y) * sSmooth(0.08, 0.72, e);
    const dir = Math.atan2(seat.x - from.x, seat.z - from.z);
    player.rot = sLerpAng(dir, seat.facing, sSmooth(0.55, 1.0, u));
    player.speed = 4.5 * (u < 0.86 ? 1 : Math.max(0.25, 1 - (u - 0.86) / 0.14 * 0.75));
    applySceneCam(sEase(sClamp01(s.t / 0.85)));
    if (u >= 1) beginScenePerform();
  } else if (s.phase === 'perform') {
    player.x = seat.x; player.z = seat.z; player.y = seat.y; player.rot = seat.facing; player.speed = 0;
    applySceneCam(1);
    s.bubbleOn = s.t > 0.45 && s.t < s.dur - 0.35;
  } else if (s.phase === 'back') {
    const u = sClamp01(s.t / s.backDur);
    const e = sEase(u);
    player.x = seat.x + (from.x - seat.x) * e;
    player.z = seat.z + (from.z - seat.z) * e;
    const startY = s.venue === 'rest' ? seat.y - 0.08 : seat.y;
    player.y = startY + (from.y - startY) * sSmooth(0.0, 0.6, e);
    const dir = Math.atan2(from.x - seat.x, from.z - seat.z);
    player.rot = sLerpAng(seat.facing, dir, sSmooth(0.0, 0.45, u));
    player.speed = 4.6 * (u > 0.12 ? 1 : 0.55);
    applySceneCam(1 - sEase(u));
    s.bubbleOn = false;
    if (u >= 1) finishSceneShow(false);
  }
}

/* ── 광장 공동 발원 ── */
function openVowModal() {
  if (isModalOpen() || sceneShow.active) return;
  hideWishPop();
  paintVowModal();
  openModal('vowModal');
  Sfx.uiClick();
}
function jointNames(kind, windowMs = JOINT_WINDOW_MS) {
  const evs = live && live.recentEvents ? live.recentEvents(kind, windowMs) : [];
  const names = [];
  evs.forEach((e) => { if (e.nick && names.indexOf(e.nick) < 0) names.push(e.nick); });
  return names;
}
function paintVowModal() {
  const body = $('#vowBody');
  if (!body) return;
  const Tx = tr().vow;
  const v = vowToday();
  const first = (v.count || 0) === 0;
  const gain = VOW_MERIT + (first ? VOW_DAILY_BONUS : 0);
  const names = jointNames('vow');
  const presets = Tx.presets.map((p) => `<button type="button" class="vow-preset" data-vow-preset="${esc(p)}">${esc(p)}</button>`).join('');
  const plist = names.length
    ? `<div class="vow-participants"><small>${esc(Tx.participantsTitle)}</small><div class="vow-chips">${names.map((n) => `<span class="vow-chip">🙏 ${esc(n)}</span>`).join('')}</div><b>${esc(tfmt(Tx.participantsLine, { n: names.length }))}</b></div>`
    : `<div class="vow-participants vow-participants--empty"><small>${esc(Tx.participantsTitle)}</small><p>${esc(Tx.participantsEmpty)}</p></div>`;
  body.innerHTML = `
    <p class="altar-lead">${esc(Tx.lead)}</p>
    ${plist}
    <p class="field-label">${esc(Tx.inputLabel)}</p>
    <div class="vow-presets">${presets}</div>
    <input id="vowText" class="text-input" type="text" maxlength="40" placeholder="${esc(Tx.inputPlaceholder)}" autocomplete="off" enterkeyhint="done">
    <button type="button" id="vowSubmit" class="btn btn-gold btn-block">${esc(tfmt(first ? Tx.submitFirst : Tx.submit, { n: gain }))}</button>
    <p class="pay-note">${esc(Tx.note)}</p>
    <button type="button" class="btn btn-ghost btn-block" data-close="vowModal">${esc(tr().common.close)}</button>`;
  body.querySelectorAll('[data-vow-preset]').forEach((b) => b.addEventListener('click', () => {
    const inp = $('#vowText');
    if (inp) inp.value = b.dataset.vowPreset;
    Sfx.uiClick();
  }));
  const sub = $('#vowSubmit');
  if (sub) sub.addEventListener('click', () => {
    const inp = $('#vowText');
    submitVow(inp ? inp.value : '');
  });
}
function submitVow(rawText) {
  const nowMs = Date.now();
  if (nowMs - lastOfferAt < 400) return null;
  const text = String(rawText == null ? '' : rawText).replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!text) { toast(t('발원 문구를 한 줄 적어 주세요')); const inp = $('#vowText'); if (inp) inp.focus(); return null; }
  lastOfferAt = nowMs;
  Sfx.unlock();
  vibrate([12, 24, 12]);
  const v = vowToday();
  const first = (v.count || 0) === 0;
  v.count = (v.count || 0) + 1;
  const gain = VOW_MERIT + (first ? VOW_DAILY_BONUS : 0);
  addMerit(gain); save(); updateHud();
  const nick = (state.profile.nickname || t('참배객')).slice(0, 10);
  const finish = () => {
    if (world && world.fx) world.fx.vowBurst(t(nick), text);
    if (live && live.emitEvent) live.emitEvent('vow', { text, x: VOW_SPOT.x, z: VOW_SPOT.z });
    showFloater(t('🪷 발원 올리기 +{n} 공덕', { n: gain }), { small: true, dy: 1.8 });
    toast(t('🪷 “{text}” — 발원이 광장에 울려 퍼집니다 (공덕 +{n})', { text, n: gain }), 3200);
  };
  // v3.11.0: 모달을 닫고 내 아바타가 연꽃 발원석 앞으로 걸어가 두 손 모아 합장 발원하는 3D 연출
  // (발원석 금빛 고리·문구·금빛 연꽃잎·빛기둥·토스트는 아바타가 발원을 올리는 'place' 단계에 맞춰 실행)
  const speech = tfmt((tr().vow && tr().vow.speech) || '{text}', { text });
  const started = startSceneShow('vow', 'vow', { finish, speech });
  if (!started) { finish(); paintVowModal(); }
  return { text, gain, first, show: !!started };
}

/* ── 소원등 함께 띄우기 (앞마당 연못) ── */
function wishLanternByUser() {
  const nowMs = Date.now();
  if (nowMs - lastOfferAt < 500) return null;
  lastOfferAt = nowMs;
  Sfx.unlock();
  vibrate([12, 24, 12]);
  const nick = (state.profile.nickname || t('참배객')).slice(0, 10);
  const finish = () => {
    Sfx.chime(0.15);
    if (world && world.fx) world.fx.wishLantern(t(nick), { x: MAP.pond.x, z: MAP.pond.z });
    const jt = jointToday();
    jt.wish = (jt.wishDay === jt.day ? (jt.wish || 0) : 0) + 1;
    jt.wishDay = jt.day;
    addMerit(WISH_LANTERN_MERIT); save(); updateHud();
    if (live && live.emitEvent) live.emitEvent('wish', { x: MAP.pond.x, z: MAP.pond.z });
    showFloater(t('🏮 소원등 +{n} 공덕', { n: WISH_LANTERN_MERIT }), { small: true, dy: 1.7 });
    toast(`${tr().joint.wishOwn} (${isEn() ? 'Merit' : '공덕'} +${WISH_LANTERN_MERIT})`, 3000);
  };
  // v3.12.0: 연못가로 걸어가 두 손으로 소원등을 받들어 올려 하늘로 띄우는 3D 모션
  const st = startSeekScene('wish', 'wish', { finish });
  if (!st) finish();
  return true;
}

/* ── 실시간 공동 이벤트 수신 (live.js onEvent) ── */
function onLiveEvent(e, me) {
  if (!e || !e.kind) return;
  const mine = !!(me && e.from && e.from === me.id);
  const Tx = tr().joint;
  if (!mine) {
    if (e.kind === 'bell') {
      if (world) {
        world.ringBigBell();
        world.fx.bellWave(BELL3.x, BELL3.z, { scale: 1.15 });
      }
      try { Sfx.bigBell(0.2); } catch (err) { /* 무시 */ }
      toast(tfmt(Tx.bellToast, { nick: e.nick }), 2600);
    } else if (e.kind === 'wish') {
      if (world) world.fx.wishLantern(e.nick, { x: MAP.pond.x, z: MAP.pond.z });
      try { Sfx.chime(0.1); } catch (err) { /* 무시 */ }
      toast(tfmt(Tx.wishToast, { nick: e.nick }), 2200);
    } else if (e.kind === 'vow') {
      if (world) world.fx.vowBurst(e.nick, e.text);
      toast(tfmt(Tx.vowToast, { nick: e.nick }), 2400);
    }
  }
  if ((e.count || 1) >= 2) maybeJointBonus(e.kind, e.count || 2);
  if (!$('#vowModal') || !$('#vowModal').hidden) paintVowModal();
}
function maybeJointBonus(kind, count) {
  const now = Date.now();
  if (now - (jointLastAward[kind] || 0) < JOINT_COOLDOWN_MS) return false;
  jointLastAward[kind] = now;
  jointStats[kind] = (jointStats[kind] || 0) + 1;
  const gain = JOINT_BONUS[kind] || 20;
  addMerit(gain);
  const jt = jointToday();
  jt[kind] = (jt[kind] || 0) + 1;
  save(); updateHud();
  if (world) {
    if (kind === 'bell') world.fx.bellWave(BELL3.x, BELL3.z, { scale: 1.6, rings: 4, dur: 2.4 });
    else if (kind === 'wish') world.fx.wishLantern(t('함께'), { x: MAP.pond.x, z: MAP.pond.z, scale: 1.2 });
    else if (kind === 'vow') world.fx.vowBurst(t('함께'), t('공동 발원 — 마음이 모였습니다'));
  }
  try { Sfx.chime(0.16); } catch (e) { /* 무시 */ }
  const Tx = tr().joint;
  const key = kind === 'bell' ? 'bellJoint' : kind === 'wish' ? 'wishJoint' : 'vowJoint';
  toast(tfmt(Tx[key], { n: count, m: gain }), 3400);
  showFloater(t('✨ 공동 공덕 +{n}', { n: gain }), { dy: 2.2 });
  return true;
}

/* ───────────── 연등 작성 시트 ───────────── */
let currentType = 'pink';
let pendingKind = null;

function renderTypePicker() {
  const wrap = $('#typePicker');
  if (!wrap) return;
  wrap.innerHTML = TYPE_ORDER.map((key) => {
    const tObj = LANTERN_TYPES[key];
    const lbl = lanternLabel(tObj, getLocale()), sh = lanternShort(tObj, getLocale()), hn = lanternHint(tObj, getLocale());
    return `<button type="button" class="type-opt${key === currentType ? ' is-on' : ''}" data-type="${key}" role="radio" aria-checked="${key === currentType}" aria-label="${esc(lbl)}">
      <i class="mini-lamp" style="--c1:${tObj.css};--c2:${tObj.css2}"></i>
      <span class="type-opt-name">${esc(sh)}</span>
      <span class="type-opt-hint">${esc(hn)}</span>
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
  $('#lanternPreviewName').textContent = name || t('이름을 적어 주세요');
  $('#lanternPreviewWish').textContent = wish || t('소원이 이 축원표에 적힙니다');
  $('#wishCount').textContent = wishEl.value.length;
}
function updateCandlePreview() {
  const nameEl = $('#candleName'), wishEl = $('#candleWish');
  if (!nameEl || !wishEl) return;
  $('#candlePreviewName').textContent = nameEl.value.trim() || t('수험생 이름을 적어 주세요');
  $('#candlePreviewWish').textContent = wishEl.value.trim() || t('기원 문구가 금빛 명패에 적힙니다');
  $('#candleCount').textContent = wishEl.value.length;
}

function renderLanternList() {
  const wrap = $('#lanternList');
  if (!wrap) return;
  const items = state.lanterns.slice().reverse();
  $('#lanternTotal').textContent = items.length;
  if (!items.length) {
    wrap.innerHTML = `<p class="empty-note">${t('아직 달아 둔 연등이 없습니다.')}<br>${t('이름과 소원을 적어 첫 연등을 달아 보세요.')}</p>`;
    return;
  }
  wrap.innerHTML = items.map((l) => {
    const tObj = LANTERN_TYPES[l.color] || LANTERN_TYPES.pink;
    const sh = lanternShort(tObj, getLocale()), lb = lanternLabel(tObj, getLocale());
    return `<div class="offering-item" data-lid="${esc(l.id)}" role="button" tabindex="0" aria-label="${esc(t('{name} 님의 {label} 상세 보기', { name: l.name, label: lb }))}">
      <span class="offering-thumb"><i class="mini-lamp" style="${lampStyle(l.color)}"></i></span>
      <span class="offering-body">
        <span class="offering-top"><span class="offering-type">${esc(isEn() ? `${sh} Lotus Wish Lantern` : `${sh} 소원등`)}</span><span class="offering-date">${fmtDate(l.ts)}</span></span>
        <span class="offering-name">${esc(l.name)}</span>
        <span class="offering-wish">${esc(l.wish)}</span>
      </span>
      <button type="button" class="offering-del" data-del-lid="${esc(l.id)}" aria-label="${t('연등 내리기')}">✕</button>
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
    wrap.innerHTML = `<p class="empty-note">${t('제단이 아직 비어 있습니다.')}<br>${t('수험생 이름과 기원을 적어 촛불을 올려 보세요.')}</p>`;
    return;
  }
  wrap.innerHTML = items.map((c) => `
    <div class="offering-item" data-cid="${esc(c.id)}" role="button" tabindex="0" aria-label="${esc(t('{name} 님의 기원 촛불 상세 보기', { name: c.name }))}">
      <span class="offering-thumb"><i class="mini-candle"><b></b></i></span>
      <span class="offering-body">
        <span class="offering-top"><span class="offering-type">${t('수능 촛불')}</span><span class="offering-date">${fmtDate(c.ts)}</span></span>
        <span class="offering-name">${esc(c.name)}</span>
        <span class="offering-wish">${esc(c.wish)}</span>
      </span>
      <button type="button" class="offering-del" data-del-cid="${esc(c.id)}" aria-label="${t('촛불 끄기')}">✕</button>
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
  if (!window.confirm(`${t('"{name}" 님의 소원 연등을 내릴까요?', { name: item.name })}\n${t('내리면 법당에서 사라집니다.')}`)) return;
  state.lanterns = state.lanterns.filter((l) => l.id !== id);
  if (world) { world.lanterns.remove(id); world.lanterns.reflow(state.lanterns); }
  save();
  renderLanternList();
  updateHud();
  toast(t('연등을 내렸습니다'));
}

function removeCandle(id) {
  const item = state.candles.find((c) => c.id === id);
  if (!item) return;
  if (!window.confirm(`${t('"{name}" 님의 기원 촛불을 끌까요?', { name: item.name })}\n${t('끄면 제단에서 사라집니다.')}`)) return;
  state.candles = state.candles.filter((c) => c.id !== id);
  if (world) { world.candles.remove(id); world.candles.reflow(state.candles); }
  save();
  renderCandleList();
  updateHud();
  toast(t('촛불을 끄고 제단을 정리했습니다'));
}

/* ───────────── v3.8.0 — 올릴 법당 선택 · 공양품점 ───────────── */
let shopHall = 1;      // 공양품점에서 고른 '올릴 법당'
let lanternHall = 1;   // 소원 연등 시트에서 고른 법당
let candleHall = 1;    // 수능기원 촛불 시트에서 고른 법당
let shopArmed = true;  // 상점 문 앞에 가면 한 번만 자동으로 상점 시트를 연다

const normHall = (h) => (h === 2 ? 2 : (h === 3 ? 3 : 1));
const hallSpotLabel = (h) => t(h === 3 ? '제3대웅전 불단' : h === 2 ? '제2대웅전 불단' : '제1대웅전 불상 앞 제단');

function paintHallPicker(id, current) {
  const wrap = document.getElementById(id);
  if (!wrap) return;
  wrap.querySelectorAll('.hall-opt').forEach((b) => {
    const on = Number(b.dataset.hall) === current;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });
}

function paintLanternHall() {
  paintHallPicker('lanternHallPicker', lanternHall);
  const lbl = $('#lanternPreviewLabel');
  if (lbl) lbl.textContent = t('{hall} 천장에 달릴 연등 미리보기', { hall: hallName(lanternHall) });
  const note = $('#lanternHallNote');
  if (note) note.textContent = t('{hall} 천장', { hall: hallName(lanternHall) });
}

function paintCandleHall() {
  paintHallPicker('candleHallPicker', candleHall);
  const lbl = $('#candlePreviewLabel');
  if (lbl) lbl.textContent = t('{hall}에 켜질 촛불 미리보기', { hall: hallSpotName(candleHall) });
  const note = $('#candleHallNote');
  if (note) note.textContent = hallSpotLabel(candleHall);
}

function paintShopModal() {
  paintHallPicker('shopHallPicker', shopHall);
  const note = $('#shopHallNote');
  if (note) note.textContent = t('{hall} 부처님 앞에 올라갑니다', { hall: hallName(shopHall) });
  const cntL = { 1: 0, 2: 0, 3: 0 }, cntC = { 1: 0, 2: 0, 3: 0 };
  state.lanterns.forEach((l) => { cntL[normHall(l.hall)] += 1; });
  state.candles.forEach((c) => { cntC[normHall(c.hall)] += 1; });
  const sum = $('#shopMyOffer');
  if (sum) {
    sum.innerHTML = [1, 2, 3].map((h) => `<div class="shop-hall-count${h === shopHall ? ' is-on' : ''}" data-hall="${h}"><b>${hallName(h)}</b><i>${t('🏮 연등 {n}', { n: cntL[h] })}</i><i>${t('🕯️ 촛불 {n}', { n: cntC[h] })}</i></div>`).join('');
  }
  const tot = $('#shopOfferTotal');
  if (tot) tot.textContent = state.lanterns.length + state.candles.length;
}

function openShopModal() {
  if (isModalOpen()) return;
  hideWishPop();
  paintShopModal();
  openModal('shopModal');
  Sfx.uiClick();
}

/* 문 앞에 바짝 다가가면 상점 시트를 한 번 열어 준다 (문턱을 벗어나면 다시 열 준비) */
function updateShopProximity() {
  if (!introDone || !world || !world.shop) return;
  const S = world.shop;
  const d = Math.hypot(player.x - S.door.x, player.z - S.door.z);
  if (d > S.openR * 2.0) shopArmed = true;
  if (isModalOpen() || MENU_OPEN || cine.active || (monk && monk.busy)) return;
  if (shopArmed && d < S.openR) {
    shopArmed = false;
    openShopModal();
  }
}

function openLanternModal(hallHint) {
  if (isModalOpen()) return;
  hideWishPop();
  const hh = Number(hallHint);
  lanternHall = (hh === 1 || hh === 2 || hh === 3) ? hh : normHall(hallAt(player.x, player.z) || shopHall);
  renderTypePicker();
  paintLanternHall();
  updateLanternPreview();
  renderLanternList();
  openModal('lanternModal');
  Sfx.uiClick();
}
function openCandleModal(hallHint) {
  if (isModalOpen()) return;
  hideWishPop();
  const hh = Number(hallHint);
  candleHall = (hh === 1 || hh === 2 || hh === 3) ? hh : normHall(hallAt(player.x, player.z) || shopHall);
  paintCandleHall();
  updateCandlePreview();
  renderCandleList();
  openModal('candleModal');
  Sfx.uiClick();
}

/* ───────────── Google Play 인앱결제 (Digital Goods API · v3.6.0) ─────────────
   · TWA(플레이스토어 앱) 환경(?source=twa&channel=play)에서만 동작합니다.
     일반 웹 브라우저에서는 window.getDigitalGoodsService 가 없어 기존 테스트 모달로 동작합니다.
   · Play Console > 수익 창출 > 수익 창출 설정 > 상품 > 인앱 상품 에 아래 SKU ID 를 그대로 등록합니다.
   · 연등·촛불·불전은 한 번 사면 바로 쓰는 '소모성 상품'이라 결제 후 consume(purchaseToken) 으로 소모합니다. */
const PLAY = /[?&]source=twa\b/.test(location.search) || /[?&]channel=play\b/.test(location.search);
const PLAY_BILLING = 'https://play.google.com/billing';
const PLAY_SKUS = {
  temple_lantern_3000: { kind: 'lantern', name: '소원 연등 1등', amount: 3000 },
  temple_candle_3000: { kind: 'candle', name: '수능기원 촛불 1개', amount: 3000 },
  temple_donate_1000: { kind: 'donate', name: '불전 1,000원', amount: 1000 },
  temple_donate_2000: { kind: 'donate', name: '불전 2,000원', amount: 2000 },
  temple_donate_3000: { kind: 'donate', name: '불전 3,000원', amount: 3000 },
  temple_donate_5000: { kind: 'donate', name: '불전 5,000원', amount: 5000 },
  temple_donate_10000: { kind: 'donate', name: '불전 10,000원', amount: 10000 },
  temple_donate_30000: { kind: 'donate', name: '불전 30,000원', amount: 30000 },
  temple_donate_50000: { kind: 'donate', name: '불전 50,000원', amount: 50000 },
  temple_donate_100000: { kind: 'donate', name: '불전 100,000원', amount: 100000 },
  temple_donate_500000: { kind: 'donate', name: '불전 500,000원', amount: 500000 },
  temple_donate_1000000: { kind: 'donate', name: '불전 700,000원', amount: 700000 }
};
/* v3.8.0 — Google Play 1회성 인앱 상품 한도(KRW 700,000)에 맞춰 최고 금액을 700,000원으로 낮췄다.
   SKU ID(temple_donate_1000000)는 Play Console에 이미 등록된 ID라 그대로 두고 표시 금액·라벨만 700,000원으로 쓴다. */
const PLAY_DONATE_SKUS = {};
Object.keys(PLAY_SKUS).forEach((id) => { if (PLAY_SKUS[id].kind === 'donate') PLAY_DONATE_SKUS[PLAY_SKUS[id].amount] = id; });

const PlayBilling = {
  /* 이 환경이 Play 인앱결제를 쓸 수 있는지 (TWA 앱 + Digital Goods API + Payment Request) */
  supported: function () {
    return !!(PLAY && window.getDigitalGoodsService && window.PaymentRequest);
  },
  _svc: null, _svcP: null, _svcErr: '',
  service: function () {
    if (PlayBilling._svc) return Promise.resolve(PlayBilling._svc);
    if (PlayBilling._svcP) return PlayBilling._svcP;
    PlayBilling._svcP = window.getDigitalGoodsService(PLAY_BILLING).then((svc) => {
      PlayBilling._svc = svc;
      PlayBilling._svcErr = '';
      return svc;
    }, (e) => {
      PlayBilling._svcErr = ((e && e.name) ? e.name + ': ' : '') + ((e && e.message) || String(e || 'err'));
      PlayBilling._svcP = null;
      throw e;
    });
    return PlayBilling._svcP;
  },
  /* 상품 정보(제목·현지 가격) — 실패해도 화면 기본 가격으로 계속 진행 */
  details: function () {
    if (!PlayBilling.supported()) return Promise.resolve({});
    return PlayBilling.service().then((svc) => {
      const ids = Object.keys(PLAY_SKUS);
      return svc.getDetails(ids).catch(() => svc.getDetails(ids, { type: 'inapp' })).catch(() => []);
    }).then((list) => {
      const map = {};
      (list || []).forEach((d) => { if (d && d.itemId) map[d.itemId] = d; });
      return map;
    }).catch(() => ({}));
  },
  /* 결제창(PaymentRequest)을 열고, 성공하면 소모성 상품을 consume 합니다. → { sku, purchaseToken, at } */
  purchase: function (sku) {
    const meta = PLAY_SKUS[sku];
    if (!meta) return Promise.reject(new Error('unknown-sku'));
    if (!PlayBilling.supported()) return Promise.reject(new Error('unsupported'));
    return PlayBilling.details().then((map) => {
      const d = map[sku] || {};
      const price = d.price || null;
      const amount = (price && price.currency && price.value != null)
        ? { currency: price.currency, value: String(price.value) }
        : { currency: 'KRW', value: String(meta.amount) };
      const request = new window.PaymentRequest(
        [{ supportedMethods: PLAY_BILLING, data: { sku: sku } }],
        { total: { label: (d && d.title) || meta.name, amount: amount } }
      );
      return request.show().then((response) => {
        const det = response.details || {};
        const token = det.purchaseToken || det.token || '';
        const done = token
          ? PlayBilling.service().then((svc) => svc.consume(token)).catch((e) => {
            if (window.console && console.warn) { console.warn('[play] consume failed:', e && e.name, e && e.message); }
          })
          : Promise.resolve();
        return done.then(() => (response.complete ? response.complete('success').catch(() => {}) : Promise.resolve()))
          .then(() => ({ sku: sku, purchaseToken: token, at: new Date().toISOString() }));
      });
    });
  }
};

/* 결제 직전에 입력값(이름·소원·금액)을 잠시 보관해 두었다가 — 앱이 도중에 꺼져도
   다음 실행 때 listPurchases 로 남은 결제를 확인해 공양을 마저 올릴 수 있게 합니다. */
const PLAY_PENDING_KEY = 'temple.play.pending.v1';
function savePlayPending(sku, payload) {
  try { localStorage.setItem(PLAY_PENDING_KEY, JSON.stringify({ sku: sku, payload: payload, at: Date.now() })); } catch (e) { /* 무시 */ }
}
function takePlayPending(sku) {
  try {
    const p = JSON.parse(localStorage.getItem(PLAY_PENDING_KEY) || 'null');
    if (p && p.sku === sku && p.payload) return p.payload;
  } catch (e) { /* 무시 */ }
  return null;
}
function clearPlayPending() {
  try { localStorage.removeItem(PLAY_PENDING_KEY); } catch (e) { /* 무시 */ }
}

function playErrText(err) {
  const name = err && err.name;
  if (name === 'AbortError' || name === 'NotAllowedError') return t('결제를 취소했습니다');
  if (err && err.message === 'unsupported') return t('지금 환경에서는 스토어 결제를 열 수 없습니다. 플레이스토어에서 설치한 앱에서 이용해 주세요');
  if (err && err.message === 'unknown-sku') return t('등록되지 않은 상품입니다');
  return t('결제를 마치지 못했습니다. 잠시 후 다시 시도해 주세요');
}

/* Google Play 결제 → 성공하면 공양 올리기. 실패·취소하면 아무 것도 올라가지 않습니다. */
function playPurchase(kind, sku, pending) {
  if (!PlayBilling.supported()) { openPay(kind); return; }
  savePlayPending(sku, pending);
  toast(t('Google Play 결제창을 여는 중…'), 1800);
  PlayBilling.purchase(sku).then(() => {
    clearPlayPending();
    if (kind === 'lantern') placeLantern(pending);
    else if (kind === 'candle') placeCandle(pending);
    else placeDonation(pending);
  }).catch((err) => {
    clearPlayPending();
    const name = err && err.name;
    if (name === 'AbortError' || name === 'NotAllowedError') { toast(t('결제를 취소했습니다')); return; }
    if (window.console && console.warn) { console.warn('[play] purchase failed:', name, err && err.message, PlayBilling._svcErr); }
    toast(playErrText(err));
  });
}

/* 앱이 도중에 꺼져 남아 있던 소모성 결제(listPurchases)를 다음 실행 때 확인·소모하고,
   보관해 둔 입력값이 있으면 공양을 마저 올립니다. */
let playRecovered = false;
function recoverPlayPurchases() {
  if (playRecovered || !PlayBilling.supported()) return;
  playRecovered = true;
  PlayBilling.service().then((svc) => svc.listPurchases().then((list) => ({ svc: svc, list: list }))).then((r) => {
    const svc = r.svc;
    const mine = (r.list || []).filter((p) => p && PLAY_SKUS[p.itemId] && (p.purchaseToken || p.token));
    if (!mine.length) return;
    let chain = Promise.resolve();
    mine.forEach((p) => {
      const sku = p.itemId;
      const token = p.purchaseToken || p.token;
      chain = chain.then(() => svc.consume(token)).catch((e) => {
        if (window.console && console.warn) { console.warn('[play] recover consume failed:', e && e.name, e && e.message); }
      }).then(() => {
        const pending = takePlayPending(sku);
        if (pending) { clearPlayPending(); grantRecoveredPurchase(sku, pending); }
      });
    });
    return chain;
  }).catch((e) => {
    if (window.console && console.warn) { console.warn('[play] recover failed:', e && e.name, e && e.message); }
  });
}

function grantRecoveredPurchase(sku, payload) {
  const meta = PLAY_SKUS[sku];
  if (!meta) return;
  const d = payload || {};
  const nowHall = hallAt(player.x, player.z) || 1;
  if (meta.kind === 'lantern') {
    const name = d.name || state.profile.nickname;
    const item = addLanternItem({ name: name, wish: d.wish || '', color: d.color || currentType, hall: d.hall || nowHall });
    toast(t('{name} 님의 소원 연등을 확인했습니다 🏮', { name }), 2800);
    showFloater(t('🏮 +100 공덕'), { small: true, dy: 1.4 });
    setTimeout(() => showLanternDetail(item.id), 1000);
  } else if (meta.kind === 'candle') {
    const name = d.name || state.profile.nickname;
    const item = addCandleItem({ name: name, wish: d.wish || '', hall: d.hall || nowHall });
    toast(t('{name} 님의 기원 촛불을 확인했습니다 🕯️', { name }), 2800);
    showFloater(t('🕯️ +100 공덕'), { small: true, dy: 1.4 });
    setTimeout(() => showCandleDetail(item.id), 1000);
  } else if (meta.kind === 'donate') {
    const amount = d.amount || meta.amount;
    const name = d.name || state.profile.nickname;
    addDonationItem({ amount: amount, name: name, wish: d.wish || '' });
    Sfx.bowl(0.16, 523.25);
    Sfx.chime(0.13);
    Sfx.woodblock(0.24);
    vibrate([15, 30, 15, 30, 20]);
    toast(t('{name} 님의 불전 {amount}원을 부처님께 올렸습니다 💰', { name, amount: num(amount) }), 3000);
    showFloater(t('💰 +{n} 공덕', { n: num(donationMerit(amount)) }), { small: true, dy: 1.5 });
  }
}

/* TWA(Play 앱)에서는 안내 문구·불전 금액 입력을 인앱결제에 맞게 바꿉니다. */
function paintPlayMode() {
  if (!PlayBilling.supported()) return;
  document.documentElement.classList.add('is-play');
  document.querySelectorAll('.pay-note').forEach((el) => {
    el.textContent = t('Google Play 인앱결제로 결제됩니다 · 결제가 확인되면 바로 공양이 올라갑니다');
  });
  const hint = $('#donatePlayHint'); if (hint) hint.hidden = false;
  const inp = $('#donateAmount');
  if (inp) { inp.disabled = true; inp.placeholder = t('금액 버튼에서 선택'); inp.value = ''; }
  const merit = $('#donateMerit');
  if (merit && merit.textContent) merit.textContent = merit.textContent.replace(t('테스트 버전에서는 실제 결제가 없습니다'), t('Google Play 인앱결제로 올립니다'));
}

/* ───────────── 결제 확인 · 공양 올리기 ───────────── */
function openPay(kind) {
  pendingKind = kind;
  const resetPrice = () => {
    const price = document.querySelector('.pay-price');
    if (price) price.textContent = t('3,000원');
    const sum = document.querySelector('.pay-sum b');
    if (sum) sum.textContent = t('3,000원');
  };
  if (kind === 'lantern') {
    resetPrice();
    const nt0 = document.querySelector('.pay-notice');
    if (nt0) nt0.innerHTML = t('지금은 <b>웹 테스트 버전</b>이라 실제 결제가 이루어지지 않습니다. Google Play 앱에서는 <b>인앱결제</b>로 1건 3,000원에 이용할 수 있어요.');
    const tObj = LANTERN_TYPES[currentType];
    $('#payTitle').textContent = t('소원 연등 달기');
    $('#payTypeLabel').textContent = lanternLabel(tObj, getLocale());
    const payHall = lanternHall || hallAt(player.x, player.z) || 1;
    $('#payTypeSub').textContent = t('1등 · 이름과 소원 축원표 포함 · {hall} 천장 점등', { hall: hallName(payHall) });
    $('#payThumb').innerHTML = `<i class="mini-lamp" style="${lampStyle(currentType)}"></i>`;
    $('#payTest').textContent = t('테스트로 달기');
  } else if (kind === 'donate') {
    $('#payTitle').textContent = loc('불전 올리기', 'Make an Offering');
    $('#payTypeLabel').textContent = t('불전 · 시주');
    $('#payTypeSub').textContent = t('{n}원 · 불전함에 올림', { n: num(donateValue) });
    $('#payThumb').textContent = '💰';
    $('#payTest').textContent = t('테스트로 올리기');
    const price = document.querySelector('.pay-price');
    if (price) price.textContent = isEn() ? '₩' + num(donateValue) : num(donateValue) + '원';
    const sum = document.querySelector('.pay-sum b');
    if (sum) sum.textContent = isEn() ? '₩' + num(donateValue) : num(donateValue) + '원';
    const nt = document.querySelector('.pay-notice');
    if (nt) nt.innerHTML = t('지금은 <b>웹 테스트 버전</b>이라 실제 결제가 이루어지지 않습니다. Google Play 앱에서는 <b>인앱결제</b>로 불전함에 올리실 수 있어요.');
  } else {
    resetPrice();
    const nt1 = document.querySelector('.pay-notice');
    if (nt1) nt1.innerHTML = t('지금은 <b>웹 테스트 버전</b>이라 실제 결제가 이루어지지 않습니다. Google Play 앱에서는 <b>인앱결제</b>로 1건 3,000원에 이용할 수 있어요.');
    $('#payTitle').textContent = t('수능기원 촛불 올리기');
    $('#payTypeLabel').textContent = t('수능 · 합격 기원 촛불');
    const payHallC = candleHall || hallAt(player.x, player.z) || 1;
    $('#payTypeSub').textContent = t('1개 · 이름과 기원 명패 포함 · {hall} 점화', { hall: hallSpotLabel(payHallC) });
    $('#payThumb').innerHTML = `<i class="mini-candle"><b></b></i>`;
    $('#payTest').textContent = t('테스트로 점화');
  }
  openModal('payModal');
  Sfx.uiClick();
}

function addLanternItem({ name, wish, color, hall }, fxFrom = null) {
  const item = {
    id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name, wish, color: color || currentType, ts: Date.now(), hall: hall || 1
  };
  state.lanterns.push(item);
  addMerit(100);
  award('lantern');
  save();
  if (world) {
    const rec = world.lanterns.add(item);
    // v3.16.1: 소원 연등 달기 이벤트 모션 — 선택한 색의 소원등이 아바타 앞에서 피어올라 천장 자리로 상승한다
    if (rec && world.lanterns.celebrate) world.lanterns.celebrate(item.id, fxFrom ? { from: fxFrom } : null);
  }
  boost = 1;
  renderLanternList();
  updateHud();
  return item;
}

function placeLantern(fallback) {
  const nameEl = $('#lanternName'), wishEl = $('#lanternWish');
  const name = ((nameEl && nameEl.value) || '').trim() || (fallback && fallback.name) || state.profile.nickname;
  const wish = ((wishEl && wishEl.value) || '').trim() || (fallback && fallback.wish) || '';
  // v3.8.0: 시트에서 고른 법당(없으면 지금 서 있는 법당)의 천장에 매단다
  const fh = fallback && fallback.hall;
  const hall = normHall((fh === 1 || fh === 2 || fh === 3) ? fh : (lanternHall || hallAt(player.x, player.z) || 1));
  let item = null;
  const finish = () => {
    if (item) return;
    // v3.16.1: 소원등이 아바타 앞(가슴 높이)에서 피어올라 천장 자리로 상승하는 이벤트 모션의 시작점
    const rot = player.rot || 0;
    const from = { x: player.x + Math.sin(rot) * 0.72, y: player.y + 1.70, z: player.z + Math.cos(rot) * 0.72 };
    item = addLanternItem({ name, wish, color: (fallback && fallback.color) || currentType, hall }, from);
    if (wishEl) wishEl.value = '';
    updateLanternPreview();
    Sfx.lanternPlaced();
    vibrate([15, 30, 15]);
    toast(t('{name} 님의 소원 연등이 {hall} 천장에 걸렸습니다 🏮', { name, hall: hallName(hall) }), 2800);
    showFloater(t('🏮 +100 공덕'), { small: true, dy: 1.4 });
    sceneShow.afterDone = () => { if (item) showLanternDetail(item.id); };
  };
  closeModal('lanternModal'); closeModal('payModal');
  // v3.12.0: 아바타가 법당 천장 아래로 걸어가 두 손으로 소원 연등을 높이 들어 달아 주는 3D 모션
  const st = startSeekScene('lantern', hall, { finish });
  if (!st) { finish(); if (item) showLanternDetail(item.id); }
  return item;
}

function addCandleItem({ name, wish, hall }) {
  const item = {
    id: 'C' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name, wish, ts: Date.now(), hall: hall || 1
  };
  state.candles.push(item);
  addMerit(100);
  award('candle');
  save();
  if (world) world.candles.add(item);
  boost = 1;
  renderCandleList();
  updateHud();
  return item;
}

function placeCandle(fallback) {
  const nameEl = $('#candleName'), wishEl = $('#candleWish');
  const name = ((nameEl && nameEl.value) || '').trim() || (fallback && fallback.name) || state.profile.nickname;
  const wish = ((wishEl && wishEl.value) || '').trim() || (fallback && fallback.wish) || '';
  // v3.8.0: 시트에서 고른 법당(없으면 지금 서 있는 법당)의 불단에 올린다
  const fh = fallback && fallback.hall;
  const hall = normHall((fh === 1 || fh === 2 || fh === 3) ? fh : (candleHall || hallAt(player.x, player.z) || 1));
  let item = null;
  const finish = () => {
    if (item) return;
    item = addCandleItem({ name, wish, hall });
    if (wishEl) wishEl.value = '';
    updateCandlePreview();
    Sfx.candlePlaced();
    vibrate([15, 30, 15]);
    toast(t('{name} 님의 기원 촛불이 {hall}에 켜졌습니다 🕯️', { name, hall: hallSpotName(hall) }), 2800);
    showFloater(t('🕯️ +100 공덕'), { small: true, dy: 1.4 });
    sceneShow.afterDone = () => { if (item) showCandleDetail(item.id); };
  };
  closeModal('candleModal'); closeModal('payModal');
  // v3.12.0: 아바타가 불단 앞으로 걸어가 두 손으로 촛불을 받들어 올리는 3D 모션
  const st = startSeekScene('candle', hall, { finish });
  if (!st) { finish(); if (item) showCandleDetail(item.id); }
  return item;
}

/* ───────────── 설정 시트 ───────────── */
function openSettings() {
  if (isModalOpen()) return;
  paintProfile();
  paintChant();
  const dv = $('#devoteeCount');
  if (dv && devotees) dv.textContent = devotees.list.length;
  openModal('settingsModal');
  Sfx.uiClick();
}

/* ───────────── v3.7.0 아바타 꾸미기 (법복 색 · 가사 색 · 머리/모자 · 염주/소품) ───────────── */
let decoSlot = 'robe';

function openDecoModal(slot) {
  if (isModalOpen()) return;
  if (slot && DECO_ITEMS[slot]) decoSlot = slot;
  paintDecoModal();
  openModal('decoModal');
  Sfx.uiClick();
}

function paintDecoModal() {
  const av = normalizeAvatar(state.avatar);
  const meritEl = $('#decoMerit'); if (meritEl) meritEl.textContent = num(state.merit || 0);
  const tabs = $('#decoTabs');
  if (tabs) {
    tabs.innerHTML = DECO_SLOTS.map((s) => `<button type="button" class="deco-tab${s.key === decoSlot ? ' is-on' : ''}" role="tab" aria-selected="${s.key === decoSlot ? 'true' : 'false'}" data-deco-tab="${s.key}"><span aria-hidden="true">${s.icon}</span>${esc(t(s.label))}</button>`).join('');
    tabs.querySelectorAll('[data-deco-tab]').forEach((b) => b.addEventListener('click', () => { decoSlot = b.dataset.decoTab; paintDecoModal(); Sfx.uiClick(); }));
  }
  const grid = $('#decoGrid');
  if (grid) {
    grid.innerHTML = (DECO_ITEMS[decoSlot] || []).map((it) => {
      const owned = isDecoOwned(av, decoSlot, it.id);
      const on = av[decoSlot] === it.id;
      const sw = (it.swatch || []).map((c) => `<i style="background:${c}"></i>`).join('');
      const tag = on ? `<em class="deco-tag is-on">${t('착용 중')}</em>` : owned ? `<em class="deco-tag">${t('보유')}</em>` : `<em class="deco-tag is-lock">${esc(t('🔒 공덕 {n}', { n: num(it.cost) }))}</em>`;
      return `<button type="button" class="deco-item${on ? ' is-on' : ''}${owned ? '' : ' is-locked'}" data-deco-item="${it.id}" aria-pressed="${on ? 'true' : 'false'}">
        <span class="deco-swatch${it.swatch && it.swatch.length > 1 ? ' is-duo' : ''}">${sw}</span>
        <b>${esc(t(it.name))}</b>
        <small>${esc(t(it.desc || ''))}</small>
        ${tag}
      </button>`;
    }).join('');
    grid.querySelectorAll('[data-deco-item]').forEach((b) => b.addEventListener('click', () => chooseDeco(decoSlot, b.dataset.decoItem)));
  }
}

/** 꾸미기 항목 선택 — 무료/보유 항목은 바로 착용, 잠긴 항목은 공덕을 내고 해금 */
function chooseDeco(slot, id) {
  const av = normalizeAvatar(state.avatar);
  const it = findDecoItem(slot, id);
  if (!it) return false;
  if (!isDecoOwned(av, slot, id)) {
    const merit = state.merit || 0;
    if (merit < it.cost) {
      toast(t('공덕이 {n} 부족해요 — 참배·절·108염주로 공덕을 모아 보세요', { n: num(it.cost - merit) }));
      Sfx.uiClick();
      return false;
    }
    addMerit(-it.cost);
    av.owned.push(slot + ':' + id);
    av[slot] = id;
    state.avatar = av;
    save(); updateHud();
    Sfx.unlock(); Sfx.chime(0.14); Sfx.woodblock(0.16); vibrate([12, 24, 12]);
    showFloater(t('🎨 {name} 해금', { name: t(it.name) }), { small: true, dy: 1.6 });
    toast(t('🎨 {name} 공덕 {cost}으로 열었어요!', { name: t(it.name), cost: num(it.cost) }), 2200);
  } else if (av[slot] === id) {
    Sfx.uiClick();
    return true;
  } else {
    av[slot] = id;
    state.avatar = av;
    save();
    Sfx.uiClick(); Sfx.chime(0.06);
    toast(t('🎨 {name} 착용', { name: t(it.name) }), 1500);
  }
  rebuildMonk();
  paintDecoModal();
  if (live && live.refreshAvatar) live.refreshAvatar();
  pushAvatarToServer();
  return true;
}

/** 꾸미기 상태를 서버(users.avatar)에도 저장해 다른 기기 로그인에서도 유지 */
function pushAvatarToServer() {
  if (!authUser) return;
  const sess = loadSession();
  if (!sess || !sess.token) return;
  authSetAvatar(sess.token, normalizeAvatar(state.avatar)).then((r) => {
    if (r && r.ok && r.user) {
      authUser = r.user;
      saveSession(sess.token, r.user);
    }
  }).catch(() => { /* 네트워크 실패는 조용히 — 로컬에는 이미 저장됨 */ });
}

/* ───────────── 불전함 (시주) ───────────── */
const DONATION_PRESETS = [1000, 2000, 3000, 5000, 10000, 30000, 50000, 100000, 500000, 700000];
const DONATION_MIN = 1000;
const DONATION_MAX = 700000;   // v3.8.0: Google Play 1회성 인앱 상품 한도(KRW 700,000)에 맞춤
let donateValue = 1000;

function donationMerit(amount) {
  return Math.max(1, Math.round(amount / 100));
}

function renderAmountGrid() {
  const wrap = $('#amountGrid');
  if (!wrap) return;
  wrap.innerHTML = DONATION_PRESETS.map((a) => `<button type="button" class="amount-opt${a === donateValue ? ' is-on' : ''}" data-amount="${a}">${isEn() ? '₩' : ''}${num(a)}${isEn() ? '' : '원'}</button>`).join('');
  wrap.querySelectorAll('.amount-opt').forEach((b) => {
    b.addEventListener('click', () => {
      donateValue = Number(b.dataset.amount);
      const inp = $('#donateAmount'); if (inp) inp.value = '';
      paintDonate();
      Sfx.uiClick();
    });
  });
}

function paintDonate() {
  const bad = !Number.isFinite(donateValue) || donateValue < DONATION_MIN || donateValue > DONATION_MAX;
  const won = (v) => (isEn() ? '₩' + num(v) : num(v) + '원');
  const total = $('#donateTotal');
  if (total) {
    total.textContent = bad ? t('금액 확인') : won(donateValue);
    total.classList.toggle('bad', bad);
  }
  const btn = $('#btnPayDonate');
  if (btn) {
    btn.textContent = bad ? t('금액을 확인해 주세요') : t('불전 올리기 · {n}원', { n: num(donateValue) });
    btn.disabled = bad;
  }
  const merit = $('#donateMerit');
  if (merit) {
    merit.textContent = bad
      ? t('{a}원부터 {b}원까지 올리실 수 있습니다', { a: num(DONATION_MIN), b: num(DONATION_MAX) })
      : (PlayBilling.supported()
        ? t('공덕 +{n} · Google Play 인앱결제로 올립니다', { n: num(donationMerit(donateValue)) })
        : t('공덕 +{n} · 테스트 버전에서는 실제 결제가 없습니다', { n: num(donationMerit(donateValue)) }));
  }
  document.querySelectorAll('.amount-opt').forEach((b) => {
    b.classList.toggle('is-on', Number(b.dataset.amount) === donateValue);
  });
  const c = $('#donateCount');
  const w = $('#donateWish');
  if (c) c.textContent = w ? w.value.length : 0;
}

function renderDonateList() {
  const wrap = $('#donateList');
  if (!wrap) return;
  const items = state.donations.slice().reverse().slice(0, 12);
  const cnt = $('#donateCountBadge');
  if (cnt) cnt.textContent = state.donations.length;
  if (!items.length) {
    wrap.innerHTML = `<p class="empty-note">${t('아직 올린 불전이 없습니다.')}<br>${t('정성을 담아 첫 불전을 올려 보세요.')}</p>`;
    return;
  }
  wrap.innerHTML = items.map((d) => `
    <div class="offering-item">
      <span class="offering-thumb">💰</span>
      <span class="offering-body">
        <span class="offering-top"><span class="offering-type">${t('불전')}</span><span class="offering-date">${fmtDate(d.ts)}</span></span>
        <span class="offering-name">${esc(d.name)} · ${isEn() ? '₩' + num(d.amount) : num(d.amount) + '원'}</span>
        <span class="offering-wish">${esc(d.wish || t('정성을 올렸습니다'))}</span>
      </span>
    </div>`).join('');
}

function openDonateModal() {
  if (isModalOpen()) return;
  hideWishPop();
  donateValue = 1000;
  const nameEl = $('#donateName');
  if (nameEl) nameEl.value = state.profile.nickname;
  const amt = $('#donateAmount'); if (amt) amt.value = '';
  const wish = $('#donateWish'); if (wish) wish.value = '';
  renderAmountGrid();
  renderDonateList();
  paintDonate();
  openModal('donateModal');
  Sfx.uiClick();
}

function requestDonate() {
  const inp = $('#donateAmount');
  const raw = inp ? inp.value.replace(/[^0-9]/g, '') : '';
  if (raw) donateValue = Number(raw);
  if (!Number.isFinite(donateValue) || donateValue < DONATION_MIN) {
    toast(t('불전은 {n}원 이상 올리실 수 있어요', { n: num(DONATION_MIN) }));
    return;
  }
  if (donateValue > DONATION_MAX) {
    toast(t('한 번에 {n}원까지 올리실 수 있어요', { n: num(DONATION_MAX) }));
    return;
  }
  if (PlayBilling.supported()) {
    const sku = PLAY_DONATE_SKUS[donateValue];
    if (!sku) { toast(t('Google Play 앱에서는 아래 금액 버튼 중에서 선택해 주세요')); return; }
    const nameEl = $('#donateName'), wishEl = $('#donateWish');
    const name = ((nameEl && nameEl.value) || '').trim() || state.profile.nickname;
    const wish = ((wishEl && wishEl.value) || '').trim();
    playPurchase('donate', sku, { amount: donateValue, name: name, wish: wish });
    return;
  }
  openPay('donate');
}

function addDonationItem({ amount, name, wish, fx = true }) {
  const item = {
    id: 'D' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    amount, name, wish, ts: Date.now()
  };
  state.donations.push(item);
  addMerit(donationMerit(amount));
  award('donate');
  save();
  if (fx && world && world.donation) world.donation.burst(player.x, player.z);
  boost = 1;
  renderDonateList();
  updateHud();
  paintDonate();
  return item;
}

function placeDonation(fallback) {
  if (sit.active) standUpSit({ quiet: true });
  const nameEl = $('#donateName'), wishEl = $('#donateWish');
  const amount = (fallback && fallback.amount) || donateValue;
  const name = ((nameEl && nameEl.value) || '').trim() || (fallback && fallback.name) || state.profile.nickname;
  const wish = ((wishEl && wishEl.value) || '').trim() || (fallback && fallback.wish) || '';
  const box = nearestDonateBox();
  const boxId = box ? box.id : 'hall1';
  const cfg = donateSceneConfig(boxId);
  const finish = () => {
    addDonationItem({ amount, name, wish, fx: false });
    if (wishEl) wishEl.value = '';
    Sfx.bowl(0.16, 523.25);
    Sfx.chime(0.13);
    Sfx.woodblock(0.24);
    vibrate([15, 30, 15, 30, 20]);
    toast(t('{name} 님의 불전 {amount}원을 부처님께 올렸습니다 💰', { name, amount: num(amount) }), 3000);
    showFloater(t('💰 +{n} 공덕', { n: num(donationMerit(amount)) }), { small: true, dy: 1.5 });
    // v3.11.1: 금빛 시주 봉투가 손에서 불전함 투입구로 날아가고, 금빛 빛줄기·금화·연꽃잎이 피어오른다
    if (world && world.donation && world.donation.celebrate) {
      const fx = Math.sin(player.rot), fz = Math.cos(player.rot);
      world.donation.celebrate(boxId, { from: { x: player.x + fx * 0.30, y: player.y + 1.20, z: player.z + fz * 0.30 } });
    }
  };
  // v3.11.1: 모달이 닫히고 아바타가 가장 가까운 불전함 정면으로 이동해 3D 연출
  // (공덕·토스트·3D 이펙트는 아바타가 봉투를 투입구에 올리는 'place' 단계에 맞춰 실행)
  const dist = Math.hypot(cfg.seat.x - player.x, cfg.seat.z - player.z);
  if (dist > 5.0) {
    // 멀리서(설정 · 공양품점 등) 올린 경우 — 부드러운 페어드로 불전함 앞까지 옮겨 간 뒤 연출을 시작한다
    closeModal('donateModal'); closeModal('payModal');
    if (sceneShow.active || sceneShow.returning) abortSceneShow();
    if (monk && monk.busy) { try { monk.cancel(); } catch (e) { /* 무시 */ } }
    const fade = $('#fade');
    if (fade) fade.classList.add('is-on');
    setTimeout(() => {
      player.x = cfg.seat.x; player.z = cfg.seat.z; player.y = cfg.seat.y; player.rot = cfg.seat.facing; player.speed = 0;
      cam.yaw = cfg.cam.yaw; cam.pitch = cfg.cam.pitch; cam.dist = cfg.cam.dist; cam.curDist = cfg.cam.dist;
      cam.target.set(cfg.look.x, cfg.look.y, cfg.look.z);
      if (monk) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
      updateCamera(0.016, true);
      const started = startSceneShow('donate', boxId, { finish });
      if (!started) finish();
      setTimeout(() => { if (fade) fade.classList.remove('is-on'); }, 90);
    }, 190);
    return { amount, name, box: boxId, show: true, fade: true };
  }
  const started = startSceneShow('donate', boxId, { finish });
  if (!started) finish();
  return { amount, name, box: boxId, show: !!started };
}

/* ───────────── 이름표 (나 · 도반) ───────────── */
let labelEls = [];
function buildNameLabels() {
  const wrap = $('#nameLabels');
  if (!wrap || !devotees) return;
  wrap.innerHTML = '';
  labelEls = devotees.list.map((p) => {
    const el = document.createElement('div');
    el.className = 'name-other';
    el.textContent = t(p.name);
    wrap.appendChild(el);
    return el;
  });
}

let labelTick = 0;
let pbX = -999, pbY = -999;
function updateNameLabels() {
  if (!camera) return;
  labelTick++;
  const pb = $('#playerBubble');
  if (pb) {
    const show = introDone && !isModalOpen() && !sceneShow.active;
    if (pb.hidden === show) pb.hidden = !show;
    if (show) {
      projV.set(player.x, player.y + 1.62, player.z).project(camera);
      if (projV.z < 1) {
        // v3.14.10 — left/top(레이아웃) 대신 transform(합성 전용) + 위치가 바뀔 때만 DOM 쓰기
        const x = Math.round((projV.x * 0.5 + 0.5) * window.innerWidth);
        const y = Math.round((-projV.y * 0.5 + 0.5) * window.innerHeight);
        if (x !== pbX || y !== pbY) { pbX = x; pbY = y; pb.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`; }
      }
    }
  }
  // v3.10.1: 공양간 · 야외 공양단 3D 연출 — 아바타 머리 위 말풍선
  const rs = $('#restSpeech');
  if (rs) {
    if (sceneShow.active && sceneShow.bubbleOn) {
      const txt = sceneSpeechText(sceneShow.venue, sceneShow.kind);
      if (txt && rs.textContent !== txt) rs.textContent = txt;
      if (rs.hidden) rs.hidden = false;
      const by = player.y + (sceneShow.venue === 'altar' || sceneShow.venue === 'vow' || sceneShow.venue === 'donate' || sceneShow.venue === 'lantern' || sceneShow.venue === 'wish' || sceneShow.venue === 'bell3' ? 1.66 : 1.46);
      projV.set(player.x, by, player.z).project(camera);
      if (projV.z < 1) {
        const bw = window.innerWidth, bh = window.innerHeight;
        // v3.12.0: 말풍선 실제 너비만큼 좌우 여백을 확보해 긴 한마디도 화면 밖으로 잘리지 않게
        const halfW = Math.min((rs.offsetWidth || 200) / 2 + 6, bw / 2 - 4);
        let bx = (projV.x * 0.5 + 0.5) * bw, byPx = (-projV.y * 0.5 + 0.5) * bh;
        bx = clamp(bx, halfW + 4, bw - halfW - 4);
        byPx = clamp(byPx, 108, bh - 230);
        rs.style.left = bx + 'px';
        rs.style.top = byPx + 'px';
      }
      rs.classList.add('is-on');
    } else if (!rs.hidden || rs.classList.contains('is-on')) {
      rs.classList.remove('is-on');
      rs.hidden = true;
    }
  }
  if (labelTick % 2 || !devotees) return;
  const closeMenu = isModalOpen();
  devotees.list.forEach((p, i) => {
    const el = labelEls[i];
    if (!el) return;
    let on = false;
    if (!closeMenu && p.group.visible && !p.lodHidden) {
      const gp = p.group.position;
      const d = Math.hypot(gp.x - player.x, gp.z - player.z);
      if (d < 13) {
        projV.set(gp.x, gp.y + 1.45, gp.z).project(camera);
        if (projV.z <= 1) {
          on = true;
          const x = Math.round((projV.x * 0.5 + 0.5) * window.innerWidth);
          const y = Math.round((-projV.y * 0.5 + 0.5) * window.innerHeight);
          if (x !== el._lx || y !== el._ly) { el._lx = x; el._ly = y; el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`; }
        }
      }
    }
    if (el._on !== on) { el._on = on; el.classList.toggle('is-on', on); }
  });
}
/* 모달이 화면을 덮는 순간 이름표·안내 프롬프트를 숨긴다(배경 렌더를 멈추므로 DOM 에서도 가린다) */
function hideLabelsForModal() {
  const pb = $('#playerBubble');
  if (pb && !pb.hidden) pb.hidden = true;
  for (const el of labelEls) { if (el && el._on) { el._on = false; el.classList.remove('is-on'); } }
  const pr = $('#prompt'); if (pr && !pr.hidden) pr.hidden = true;
  const rs = $('#restSpeech'); if (rs && (!rs.hidden || rs.classList.contains('is-on'))) { rs.classList.remove('is-on'); rs.hidden = true; }
}

/* ───────────── 108 염주 ───────────── */
const BEADS = MALA_BEADS;
let malaView = null;
let malaPopTimer = 0;

const ROUND_ORD = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
function roundLabel(n) {
  if (isEn()) return `Round ${n}`;
  return n <= 10 ? `${ROUND_ORD[n - 1]} 번째 바퀴` : `${n}번째 바퀴`;
}

function malaStyleKey() {
  const key = state.mala && state.mala.style;
  return MALA_STYLES.some((s) => s.key === key) ? key : DEFAULT_STYLE;
}
function malaMatKind() {
  const kind = styleByKey(malaStyleKey()).kind;
  return (kind === 'jade' || kind === 'amber' || kind === 'amethyst') ? 'stone' : 'wood';
}

function ensureMalaView() {
  if (malaView) return malaView;
  const cv = $('#malaCanvas');
  if (!cv) return null;
  malaView = createMalaView(cv, {
    onCount: (next, prev) => malaCounted(next, prev),
    onComplete: () => completeMala(),
    onGesture: () => { Sfx.unlock(); },
    dprCap: () => (qual.tier >= 2 ? 1.5 : 2)
  });
  malaView.setStyle(malaStyleKey());
  malaView.setValue(state.mala.progress, false);
  return malaView;
}

function renderMaterials() {
  const wrap = $('#malaMaterials');
  if (!wrap || !malaView) return;
  const cur = malaView.styleKey;
  wrap.innerHTML = '';
  MALA_STYLES.forEach((st) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mala-mat' + (st.key === cur ? ' is-on' : '');
    b.dataset.style = st.key;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', st.key === cur ? 'true' : 'false');
    b.setAttribute('aria-label', t('{name} 염주', { name: t(st.name) }));
    b.title = t(st.note);
    b.appendChild(malaView.thumb(st.key));
    const sp = document.createElement('span');
    sp.textContent = t(st.name);
    b.appendChild(sp);
    b.addEventListener('click', () => pickMalaStyle(st.key));
    wrap.appendChild(b);
  });
}

function pickMalaStyle(key) {
  if (!malaView || malaView.styleKey === key) return;
  state.mala.style = key;
  save();
  malaView.setStyle(key);
  $$('.mala-mat').forEach((el) => {
    const on = el.dataset.style === key;
    el.classList.toggle('is-on', on);
    el.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  Sfx.uiClick();
}

function paintVibe() {
  const btn = $('#malaVibe');
  if (!btn) return;
  const on = state.mala.vibe !== false;
  btn.classList.toggle('is-on', on);
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  const lbl = $('#malaVibeLabel');
  if (lbl) lbl.textContent = on ? t('진동 켜짐') : t('진동 꺼짐');
}

/* 염주알 소리 토글 (배경 염불·산새 소리와 따로 켜고 끈다 · v3.3.3) */
function paintMalaSound() {
  const on = state.mala.sound !== false;
  Sfx.setMalaSound(on);
  const btn = $('#malaSound');
  if (!btn) return;
  btn.classList.toggle('is-on', on);
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  const ico = $('#malaSoundIco');
  if (ico) ico.textContent = on ? '🔊' : '🔇';
  const lbl = $('#malaSoundLabel');
  if (lbl) lbl.textContent = on ? t('소리 켜짐') : t('소리 꺼짐');
}

function renderMala() {
  const mc = $('#malaCount'); if (mc) mc.textContent = state.mala.progress;
  const mr = $('#malaRounds'); if (mr) mr.textContent = state.mala.rounds;
  const mb = $('#malaBest'); if (mb) mb.textContent = state.mala.best;
  const md = $('#malaBadges'); if (md) md.textContent = state.mala.badges;
  const rl = $('#malaRoundLabel'); if (rl) rl.textContent = roundLabel(state.mala.rounds + 1);
  paintVibe();
  paintMalaSound();
}

function showMalaPop(text) {
  const el = $('#malaPop');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(malaPopTimer);
  malaPopTimer = setTimeout(() => el.classList.remove('show'), 1300);
}

function popMalaCount() {
  const el = $('.mala-total');
  if (!el) return;
  el.classList.remove('is-pop');
  void el.offsetWidth;
  el.classList.add('is-pop');
}

/* 염주알이 한 알씩 넘어갈 때 (굴리는 중 매번) */
function malaCounted(next, prev) {
  if (!state) return;
  const n = clamp(next, 0, BEADS);
  const before = state.mala.progress;
  if (n === before) return;
  state.mala.progress = n;
  if (n > before) {
    addMerit(n - before);
    // 염주 재질별 소리(원목·흑단·백단향 = 나무 탁/똑 · 비취·호박·자수정 = 옥/보석 칭)와 진동을 한 알마다 함께
    Sfx.malaRoll(n, malaStyleKey());
    if (state.mala.vibe !== false) vibrate(18);
    popMalaCount();
    if (n === 1) showMalaPop(t('첫 알을 돌렸습니다'));
    else if (n % 27 === 0 && n < BEADS) {
      Sfx.malaChime(0.1);
      showMalaPop(t('{n}알 — 마음이 한결 고요해집니다', { n }));
    }
  }
  renderMala();
  updateHud();
  save();
}

function openMala() {
  // 모달을 여는 순간(사용자 제스처 안) 오디오를 깨워 둔다
  Sfx.unlock();
  Sfx.setMalaSound(state.mala.sound !== false);
  openModal('malaModal');
  const v = ensureMalaView();
  if (v) {
    v.setStyle(malaStyleKey());
    v.setValue(state.mala.progress, false);
    v.start();
  }
  renderMaterials();
  renderMala();
  const done = $('#malaDone');
  if (done) {
    if (state.mala.progress >= BEADS) {
      $('#malaHeart').textContent = pickLoc(MALA_HEARTS, MALA_HEARTS_EN);
      done.hidden = false;
    } else {
      done.hidden = true;
    }
  }
  Sfx.uiClick();
}

function closeMala() {
  if (malaView) malaView.stop();
  closeModal('malaModal');
}

/* 키보드 · 보조 조작 */
function malaNudge(n) {
  if (!malaView) return;
  Sfx.unlock();
  malaView.nudge(n);
}

function completeMala() {
  if (state.mala.progress < BEADS) state.mala.progress = BEADS;
  state.mala.rounds += 1;
  state.mala.badges += 1;
  state.mala.best = Math.max(state.mala.best, state.mala.rounds);
  addMerit(972); // 염주알 108 + 완주 보너스 972 = 한 바퀴 공덕 1080
  award('mala108');
  save();
  renderMala();
  updateHud();
  Sfx.malaComplete();
  if (state.mala.vibe !== false) vibrate([35, 60, 50]);
  const heart = $('#malaHeart');
  if (heart) heart.textContent = pickLoc(MALA_HEARTS, MALA_HEARTS_EN);
  const done = $('#malaDone');
  if (done) done.hidden = false;
  showFloater(t('📿 108염주 완주!'), { small: true, dy: 2.0 });
}

function resetMala(silent) {
  state.mala.progress = 0;
  save();
  const done = $('#malaDone');
  if (done) done.hidden = true;
  if (malaView) malaView.setValue(0, false);
  renderMala();
  updateHud();
  if (!silent) toast(t('염주를 처음 자리로 되돌렸습니다'));
}

/* ───────────── 오늘의 법문 ───────────── */
function renderQuote(idx, animate) {
  const qList = isEn() ? QUOTES_EN : QUOTES;
  const q = qList[((idx % qList.length) + qList.length) % qList.length];
  $('#quoteText').textContent = q.t;
  $('#quoteSource').textContent = q.s;
  $('#quoteDate').textContent = dateLoc();
  $('#quoteTotal').textContent = qList.length;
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
  const err = $('#splashError');
  if (err) { err.textContent = t(msg); err.hidden = false; }
  const dot = document.querySelector('.splash-dot'); if (dot) dot.style.display = 'none';
  setIntro(100, '');
}

function baseFov() {
  const a = window.innerWidth / Math.max(1, window.innerHeight);
  return a < 0.72 ? 64 : 52;
}

function resize() {
  if (!renderer || !camera) return;
  const w = window.innerWidth, h = window.innerHeight;
  try { const want = effPixelRatio(qual.tier); if (Math.abs(renderer.getPixelRatio() - want) > 0.001) renderer.setPixelRatio(want); } catch (e) { /* 무시 */ }
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = baseFov();
  camera.updateProjectionMatrix();
}

function finishIntro(skipped) {
  if (introDone) return;
  introDone = true;
  const splash = $('#splash'); if (splash) splash.classList.add('is-gone');
  const gate = $('#authGate');
  if (gate) {
    gate.classList.add('is-gone');
    setTimeout(() => { if (introDone) gate.hidden = true; }, 520);
  }
  const hud = $('#hud'); if (hud) hud.classList.add('is-on');
  setIntro(100, t('법당의 문이 열렸습니다'));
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
  else if (v === 'donate') setTimeout(openDonateModal, 450);
  else if (v === 'shop') setTimeout(openShopModal, 450);
  if (skipped) Sfx.wake();
  paintProfile();
  paintChant();
  paintPlayMode();
  startLive();
  recoverPlayPurchases();
}

let skipRequested = false;

function enterTemple(opts = {}) {
  Sfx.wake();
  setEnabledSound();
  if (opts.gender) state.profile.gender = opts.gender === 'female' ? 'female' : 'male';
  if (typeof opts.nickname === 'string') {
    const n = opts.nickname.trim().slice(0, 10);
    state.profile.nickname = n || '느긋한 구름';
  }
  state.profile.chosen = true;
  save();
  paintProfile();
  if (world) rebuildMonk();

  // 사용자 제스처 안에서 염블 시작 (브라우저 자동재생 정책 대응)
  Sfx.setChantVolume(state.chant.volume);
  Sfx.setChantTrack(state.chant.track, { restart: false });
  Sfx.startChant();

  if (!world) {
    skipRequested = true;
    setIntro(92, t('바로 입장합니다...'));
  } else {
    finishIntro(true);
  }
}

/* ───────────── v3.5.3 — 첫 화면(스플래시) → 로그인 · 회원가입 게이트 ───────────── */
function setAuthError(msg) {
  const el = $('#authError');
  if (!el) return;
  if (msg) { el.textContent = msg; el.hidden = false; } else { el.textContent = ''; el.hidden = true; }
}

function switchAuthTab(mode) {
  authMode = mode === 'register' ? 'register' : 'login';
  const form = $('#authForm');
  if (form) {
    form.dataset.mode = authMode;
    form.setAttribute('aria-label', t(authMode === 'register' ? '회원가입' : '로그인'));
  }
  document.querySelectorAll('.auth-tab').forEach((b) => {
    const on = b.dataset.authTab === authMode;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  const pass = $('#authPass');
  if (pass) pass.setAttribute('autocomplete', authMode === 'register' ? 'new-password' : 'current-password');
  const btn = $('#authSubmit');
  if (btn && !authBusy) btn.textContent = t(authMode === 'register' ? '가입하고 입장하기' : '입장하기');
  const note = $('#authNote');
  if (note) {
    note.innerHTML = t(authMode === 'register'
      ? '법명과 캐릭터는 언제든 <b>내 정보 · 설정</b>에서 바꿀 수 있어요'
      : '처음 오셨다면 <b>회원가입</b> 탭에서 법명을 정하고 입장하세요');
  }
  setAuthError('');
}

function showAuthGate() {
  const gate = $('#authGate');
  if (!gate) return;
  gate.hidden = false;
  switchAuthTab(authMode);
}

let authFlowStarted = false;
async function afterSplash() {
  if (authFlowStarted) return;
  authFlowStarted = true;
  const splash = $('#splash');
  if (splash) splash.classList.add('is-gone');
  // 저장된 로그인 세션이 아직 유효하면 바로 입장한다 (재방문자)
  const sess = loadSession();
  if (sess) {
    const me = await authMe(sess.token);
    if (me && me.ok && me.user) {
      saveSession(sess.token, me.user);
      applyAuthUser(me.user);
      enterTemple({ nickname: me.user.nickname, gender: me.user.gender });
      return;
    }
    clearSession();
  }
  showAuthGate();
}

function applyAuthUser(user) {
  authUser = user || null;
  if (!user) { paintAccount(); return; }
  state.profile.gender = user.gender === 'female' ? 'female' : 'male';
  const n = String(user.nickname || '').trim().slice(0, 10);
  if (n) state.profile.nickname = n;
  state.profile.chosen = true;
  // v3.7.0 — 서버에 저장된 아바타가 있으면 그 착용 상태를 쓰고, 해금 목록은 이 기기의 것과 합칩니다
  if (user.avatar) {
    const srv = normalizeAvatar(user.avatar);
    const local = normalizeAvatar(state.avatar);
    srv.owned = Array.from(new Set([...srv.owned, ...local.owned]));
    state.avatar = normalizeAvatar(srv);
  }
  save();
  paintProfile();
  if (world) rebuildMonk();
  // 서버에 아바타 기록이 없으면(처음 가입 · 이전에 안 보낸 계정) 이 기기 상태를 올려 둔다
  if (!user.avatar) { try { pushAvatarToServer(); } catch (e) { /* 무시 */ } }
}

async function submitAuth() {
  const form = $('#authForm');
  if (!form || authBusy) return;
  const mode = form.dataset.mode === 'register' ? 'register' : 'login';
  const uEl = $('#authUser'), pEl = $('#authPass'), nEl = $('#authNick');
  const username = (uEl && uEl.value ? uEl.value : '').trim();
  const password = pEl ? pEl.value : '';
  const nickname = (nEl && nEl.value ? nEl.value : '').trim();
  const gEl = document.querySelector('#authGender .gender-opt.is-on');
  const gender = gEl && gEl.dataset.gender === 'female' ? 'female' : 'male';

  if (username.length < 2 || username.length > 32) return setAuthError(t('아이디는 한글·영문·숫자로 2~32자 적어 주세요.'));
  if (/\s/.test(username)) return setAuthError(t('아이디에는 공백을 넣을 수 없습니다.'));
  if (password.length < 4) return setAuthError(t('비밀번호는 4자 이상으로 적어 주세요.'));
  if (mode === 'register' && !nickname) return setAuthError(t('법명(닉네임)을 적어 주세요. 예) 느긋한 구름'));

  authBusy = true;
  const btn = $('#authSubmit');
  if (btn) { btn.disabled = true; btn.textContent = t(mode === 'register' ? '가입하고 입장하는 중…' : '입장하는 중…'); }
  setAuthError('');
  let r = null;
  try {
    r = mode === 'register'
      ? await authRegister({ username, password, nickname, gender })
      : await authLogin({ username, password });
  } catch (e) {
    r = { ok: false, error: 'unknown' };
  }
  authBusy = false;
  if (btn) { btn.disabled = false; btn.textContent = t(mode === 'register' ? '가입하고 입장하기' : '입장하기'); }
  if (!r || !r.ok || !r.token || !r.user) {
    setAuthError(t(authErrorText(r)));
    return;
  }
  saveSession(r.token, r.user);
  applyAuthUser(r.user);
  enterTemple({ nickname: r.user.nickname, gender: r.user.gender });
}

async function logoutTemple() {
  if (authBusy) return;
  authBusy = true;
  const sess = loadSession();
  try {
    if (sess && sess.token) await Promise.race([authLogout(sess.token), new Promise((res) => setTimeout(res, 1500))]);
  } catch (e) { /* 무시 */ }
  clearSession();
  authUser = null;
  try { if (live && live.stop) live.stop(); } catch (e) { /* 무시 */ }
  try { toast(t('로그아웃했습니다')); } catch (e) { /* 무시 */ }
  location.reload();
}

/* v3.6.0 — 회원 탈퇴 (Google Play 계정 삭제 정책)
   설정 시트의 [회원 탈퇴] → 확인 모달 → 확인을 누르면 서버에서 이 회원의 sessions·users 가
   즉시 삭제되고, 기기에 저장된 로그인 세션과 게임 기록(localStorage)도 함께 지워집니다. */
function openDeleteAccount() {
  if (authBusy) return;
  const nm = $('#deleteAccountName');
  if (nm) nm.textContent = authUser ? authUser.username : '—';
  closeModal('settingsModal');
  openModal('deleteModal');
  Sfx.uiClick();
}

async function deleteAccount() {
  if (authBusy) return;
  const sess = loadSession();
  if (!sess || !sess.token) { toast(t('로그인 정보가 없습니다. 다시 로그인해 주세요')); closeModal('deleteModal'); return; }
  authBusy = true;
  const btn = $('#deleteConfirm');
  if (btn) { btn.disabled = true; btn.textContent = t('탈퇴 처리 중…'); }
  let r = null;
  try { r = await authDelete(sess.token); } catch (e) { r = { ok: false, error: 'unknown' }; }
  authBusy = false;
  if (btn) { btn.disabled = false; btn.textContent = t('회원 탈퇴'); }
  if (!r || !r.ok) {
    toast(r && r.error === 'network' ? t(authErrorText(r)) : t('회원 탈퇴를 마치지 못했습니다. 잠시 후 다시 시도해 주세요'));
    if (r && r.status === 401) { clearSession(); authUser = null; closeModal('deleteModal'); setTimeout(() => location.reload(), 900); }
    return;
  }
  clearSession();
  authUser = null;
  try { localStorage.removeItem(STORE_KEY); } catch (e) { /* 무시 */ }
  try { if (live && live.stop) live.stop(); } catch (e) { /* 무시 */ }
  closeModal('deleteModal');
  try { toast(t('회원 탈퇴가 완료되었습니다')); } catch (e) { /* 무시 */ }
  setTimeout(() => location.reload(), 800);
}

function bindAuthGate() {
  document.querySelectorAll('.auth-tab').forEach((b) => b.addEventListener('click', () => {
    Sfx.wake();
    switchAuthTab(b.dataset.authTab);
  }));
  document.querySelectorAll('#authGender .gender-opt').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('#authGender .gender-opt').forEach((x) => {
      const on = x === b;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }));
  const dice = $('#authNickDice');
  if (dice) dice.addEventListener('click', () => {
    const n = $('#authNick');
    const presets = isEn() ? NICKNAME_PRESETS_EN : NICKNAME_PRESETS;
    let v = pick(presets);
    if (n && v === n.value) v = pick(presets);
    if (n) n.value = v;
  });
  const form = $('#authForm');
  if (form) form.addEventListener('submit', (e) => { e.preventDefault(); submitAuth(); });
  const out = $('#btnLogout');
  if (out) out.addEventListener('click', () => { Sfx.wake(); logoutTemple(); });
  const inick = $('#authNick');
  if (inick) inick.placeholder = pick(isEn() ? NICKNAME_PRESETS_EN : NICKNAME_PRESETS);
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const go = () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}

/* ───────────── v3.12.0 — 한국어(KO) ↔ English(EN) 전환 ───────────── */
/* ───────────── v3.12.0 — 실시간 낮 · 노을 · 밤 (자동 / 낮 / 밤) ───────────── */
const TIME_MODE_KEY = 'onlineTemple.timeMode';
let timeMode = 'auto';
function loadTimeMode() {
  try {
    const v = localStorage.getItem(TIME_MODE_KEY);
    if (v === 'day' || v === 'night' || v === 'auto') timeMode = v;
  } catch (e) { /* 무시 */ }
  return timeMode;
}
function paintTimeButtons() {
  const en = isEn();
  $$('.time-opt').forEach((b) => {
    const m = b.getAttribute('data-time-mode');
    const on = m === timeMode;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = m === 'auto' ? (en ? 'Auto' : '자동') : m === 'day' ? (en ? '☀ Day' : '☀ 낮') : (en ? '🌙 Night' : '🌙 밤');
  });
  const box = $('#timeToggle');
  if (box) box.setAttribute('aria-label', en ? 'Time of day: Auto · Day · Night' : '시간대: 자동 · 낮 · 밤');
}
function setTimeMode(mode, opts = {}) {
  const m = (mode === 'day' || mode === 'night' || mode === 'auto') ? mode : 'auto';
  timeMode = m;
  try { localStorage.setItem(TIME_MODE_KEY, m); } catch (e) { /* 무시 */ }
  if (world && world.time) world.time.setMode(m, { instant: !!opts.instant });
  paintTimeButtons();
  if (opts.toast) {
    const en = isEn();
    const cur = (world && world.time) ? world.time.state.key : (m === 'night' ? 'night' : 'day');
    const label = cur === 'night' ? (en ? '🌙 Night' : '🌙 밤') : cur === 'sunset' ? (en ? '🌇 Sunset' : '🌇 노을') : (en ? '☀️ Day' : '☀️ 낮');
    toast(m === 'auto' ? (en ? `Auto time — ${label}` : `자동 시간대 — ${label}`) : (en ? `Time set — ${label}` : `시간대 — ${label}`), 1600);
  }
  return m;
}
function bindTimeToggles() {
  $$('.time-opt').forEach((b) => b.addEventListener('click', () => {
    try { Sfx.wake(); Sfx.uiClick(); } catch (e) { /* 무시 */ }
    setTimeMode(b.getAttribute('data-time-mode'), { toast: true });
  }));
}

/* ───────────── v3.16.0 — 기후(날씨): 자동 / 맑음 / 비 / 눈 / 안개 ───────────── */
const WEATHER_MODE_KEY = 'onlineTemple.weatherMode';
const WEATHER_MODES = ['auto', 'clear', 'rain', 'snow', 'fog'];
let weatherMode = 'auto';
let lastWeatherCur = '';
let lastRainSound = 0;
let lastLanternArrivals = 0;   // v3.16.1 — 소원 연등이 천장에 닿은 횟수(도착 풍경 소리용)
let fxHold = false;           // v3.16.1 검증용 — 소원 연등 이벤트 장면을 원하는 순간에 멈춰 캡처한다
const WEATHER_META = {
  auto: { ko: '자동', en: 'Auto' },
  clear: { ko: '☀ 맑음', en: '☀ Clear', ico: '☀', nameKo: '맑음', nameEn: 'Clear' },
  rain: { ko: '🌧 비', en: '🌧 Rain', ico: '🌧', nameKo: '비', nameEn: 'Rain' },
  snow: { ko: '❄ 눈', en: '❄ Snow', ico: '❄', nameKo: '눈', nameEn: 'Snow' },
  fog: { ko: '🌫 안개', en: '🌫 Fog', ico: '🌫', nameKo: '안개', nameEn: 'Fog' }
};
function loadWeatherMode() {
  try {
    const v = localStorage.getItem(WEATHER_MODE_KEY);
    if (WEATHER_MODES.includes(v)) weatherMode = v;
  } catch (e) { /* 무시 */ }
  return weatherMode;
}
function paintWeatherBadge() {
  const en = isEn();
  const cur = (world && world.weather) ? world.weather.state.cur : 'clear';
  lastWeatherCur = cur;
  const m = WEATHER_META[cur] || WEATHER_META.clear;
  const ico = $('#weatherBadgeIco'), txt = $('#weatherBadgeTxt'), badge = $('#weatherBadge');
  if (ico) ico.textContent = m.ico;
  if (txt) txt.textContent = en ? m.nameEn : m.nameKo;
  if (badge) {
    const label = (en ? 'Current weather: ' : '지금 기후: ') + (en ? m.nameEn : m.nameKo);
    badge.setAttribute('data-weather', cur);
    badge.setAttribute('aria-label', label);
    badge.title = label;
  }
  return cur;
}
function paintWeatherButtons() {
  const en = isEn();
  $$('.weather-opt').forEach((b) => {
    const m = b.getAttribute('data-weather-mode');
    const on = m === weatherMode;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = en ? WEATHER_META[m].en : WEATHER_META[m].ko;
  });
  const box = $('#weatherToggle');
  if (box) box.setAttribute('aria-label', en ? 'Weather: Auto · Clear · Rain · Snow · Fog' : '기후: 자동 · 맑음 · 비 · 눈 · 안개');
  paintWeatherBadge();
}
function setWeatherMode(mode, opts = {}) {
  const m = WEATHER_MODES.includes(mode) ? mode : 'auto';
  weatherMode = m;
  try { localStorage.setItem(WEATHER_MODE_KEY, m); } catch (e) { /* 무시 */ }
  if (world && world.weather) world.weather.setMode(m, { instant: !!opts.instant });
  paintWeatherButtons();
  if (opts.toast) {
    const en = isEn();
    const cur = (world && world.weather) ? world.weather.state.target : (m === 'auto' ? 'clear' : m);
    const mt = WEATHER_META[cur] || WEATHER_META.clear;
    toast(m === 'auto'
      ? (en ? `Auto weather — ${mt.ico} ${mt.nameEn}` : `자동 기후 — ${mt.ico} ${mt.nameKo}`)
      : (en ? `Weather — ${mt.ico} ${mt.nameEn}` : `기후 — ${mt.ico} ${mt.nameKo}`), 1600);
  }
  return m;
}
function bindWeatherToggles() {
  $$('.weather-opt').forEach((b) => b.addEventListener('click', () => {
    try { Sfx.wake(); Sfx.uiClick(); } catch (e) { /* 무시 */ }
    setWeatherMode(b.getAttribute('data-weather-mode'), { toast: true });
  }));
}

function paintLangButtons() {
  const en = isEn();
  $$('[data-lang-toggle]').forEach((b) => {
    const mode = b.getAttribute('data-lang-toggle');
    if (mode === 'switch') {
      b.setAttribute('aria-label', en ? 'Switch language to Korean' : '한국어로 전환');
      b.innerHTML = `<span class="lang-opt${en ? '' : ' is-on'}">KO</span><i>/</i><span class="lang-opt${en ? ' is-on' : ''}">EN</span>`;
    } else if (mode === 'ko') {
      b.classList.toggle('is-on', !en);
      b.setAttribute('aria-pressed', en ? 'false' : 'true');
    } else if (mode === 'en') {
      b.classList.toggle('is-on', en);
      b.setAttribute('aria-pressed', en ? 'true' : 'false');
    }
  });
  document.documentElement.lang = getLocale();
}
function bindLangToggles() {
  $$('[data-lang-toggle]').forEach((b) => b.addEventListener('click', () => {
    try { Sfx.wake(); Sfx.uiClick(); } catch (e) { /* 무시 */ }
    const mode = b.getAttribute('data-lang-toggle');
    applyLocale(mode === 'switch' ? (isEn() ? 'ko' : 'en') : mode, { toast: true });
  }));
}
/** 언어를 바꾸고 지금 화면에 떠 있는 동적 문구를 모두 다시 그린다 */
function applyLocale(next, opts = {}) {
  const target = (next === 'en' || next === 'ko') ? next : (getLocale() === 'en' ? 'ko' : 'en');
  const out = setLocale(target);
  paintLangButtons();
  refreshLocaleUI();
  if (opts.toast) toast(out === 'en' ? 'Language: English' : '언어: 한국어', 1300);
  return out;
}
function refreshLocaleUI() {
  try {
    updateHud(); paintSoundBtn(); paintProfile(); paintChant(); paintTimeButtons(); paintWeatherButtons();
    setSitButton(sit.active);
    if (!world && !devotees) return;
    renderTypePicker(); paintLanternHall(); paintCandleHall(); updateLanternPreview(); updateCandlePreview();
    renderLanternList(); renderCandleList(); paintShopModal();
    renderAmountGrid(); renderDonateList(); paintDonate();
    paintDecoModal(); renderMaterials(); renderMala();
    renderQuote(dailyQuoteIndex(), false);
    // v3.17.0 — 일일 수행 · 7일 소원등 문구와 부적 카드(한/영) 다시 그리기
    if (ritual) {
      ritual.repaint();
      const tm = document.getElementById('talismanModal');
      if (tm && !tm.hidden) { ritual.paintTalismanChrome(); ritual.renderTalismanCanvas(); }
    }
    buildNameLabels();
    const vis = (id) => { const el = document.getElementById(id); return el && !el.hidden; };
    if (vis('zodiacModal')) renderZodiacModal();
    if (vis('altarModal')) paintAltarModal();
    if (vis('restModal')) paintRestModal();
    if (vis('vowModal')) paintVowModal();
    if (vis('parkModal')) openParkGuide(true);
    if (vis('settingsModal')) { const dv = $('#devoteeCount'); if (dv && devotees) dv.textContent = devotees.list.length; }
    updatePrompt();
  } catch (e) { /* 화면이 아직 준비되지 않은 경우는 조용히 넘어간다 */ }
}

/* ───────────── v3.14.10 — 일반 스마트폰 성능 최적화 · 적응형 화질 ─────────────
   · 기기(터치 여부·화면 배율·코어/메모리)에 맞는 pixelRatio 상한을 먼저 고르고,
     프레임이 계속 느리면 0→1→2→3 단계로 자동으로 낮춘다(해상도·그림자·야간 보조등·도반 표시).
   · 모달(108염주·불전함·공양품점·설정 등)이 화면을 덮으면 배경 3D 렌더와 월드 애니메이션을 멈춘다. */
const IS_TOUCH = (() => {
  try {
    return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  } catch (e) { return false; }
})();
const DEVICE_DPR = Math.max(1, window.devicePixelRatio || 1);
const Q_CAPS_TOUCH = [1.25, 1.0, 0.85, 0.7];     // 단계별 pixelRatio 상한 (터치 기기 · v3.17.0: 태블릿 GPU 메모리 보호를 위해 1.5 → 1.25)
const Q_CAPS_DESK = [2.0, 1.5, 1.25, 1.0];
const Q_TIERS = 4;
/* v3.17.0 — 캔버스 픽셀 예산: 태블릿처럼 화면이 큰 기기에서 pixelRatio 가 높으면 캔버스 픽셀 수가 수백만을 넘어
   GPU 메모리 압박 → webglcontextlost(하늘색 빈 화면)가 잦았다. 화면 크기와 무관하게 총 픽셀 수를 제한한다. */
const PIXEL_BUDGET_TOUCH = 2.4e6, PIXEL_BUDGET_DESK = 4.2e6;
function pixelBudgetCap() {
  try {
    const px = Math.max(1, window.innerWidth * window.innerHeight);
    return Math.sqrt((IS_TOUCH ? PIXEL_BUDGET_TOUCH : PIXEL_BUDGET_DESK) / px);
  } catch (e) { return 2; }
}
function effPixelRatio(tier) {
  const cap = Math.min(qualityCap(tier), Math.max(0.6, pixelBudgetCap()));
  return Math.max(0.5, Math.min(DEVICE_DPR, cap));
}
const LOW_POWER_HINT = (() => {
  const c = navigator.hardwareConcurrency || 8;
  const m = navigator.deviceMemory || 8;
  return c <= 4 || m <= 3;
})();
const QUAL_START = (IS_TOUCH && LOW_POWER_HINT) ? 1 : 0;
const qual = { tier: QUAL_START, floor: QUAL_START, auto: true, fps: 0, drops: 0, holds: 0, lastDrop: 0, paused: false, devLod: 0, devLodAt: 0, transitions: 0 };
const trackedLights = [];

function qualityCap(tier) {
  const caps = IS_TOUCH ? Q_CAPS_TOUCH : Q_CAPS_DESK;
  return caps[Math.max(0, Math.min(caps.length - 1, tier))];
}
function qualityInfo() {
  return {
    tier: qual.tier, floor: qual.floor, cap: qualityCap(qual.tier), pixelRatio: renderer ? renderer.getPixelRatio() : 0,
    shadows: !!(renderer && renderer.shadowMap.enabled), antialias: !!(renderer && renderer.getContextAttributes && (renderer.getContextAttributes() || {}).antialias),
    touch: IS_TOUCH, deviceDpr: DEVICE_DPR, lowPowerHint: LOW_POWER_HINT, auto: qual.auto, fps: qual.fps, drops: qual.drops,
    paused: qual.paused, devoteeLod: qual.devLod, transitions: qual.transitions
  };
}
/* 켜져 있는(강도 > 0) 라이트만 셰이더가 계산한다 — 꺼진 야간등·보조등은 visible=false 로 빼서 라이트 수를 크게 줄인다.
   (낮: 39개 중 16개만 / 밤에도 꺼진 것은 제외)
   v3.14.11 — userData.alwaysOn 은 강도 0이어도 항상 표시(공용 연출 조명 fxLight — 라이트 수가 바뀌면
   씬 전체 셰이더가 재컴파일되어 멈추므로 켜고 끄지 않는다). userData.forcedOff 는 터치 기기의 상시 제외 라이트. */
function syncLightVisibility() {
  for (let i = 0; i < trackedLights.length; i++) {
    const l = trackedLights[i];
    const ud = l.userData;
    if (ud && ud.alwaysOn) { if (!l.visible) l.visible = true; continue; }
    const on = !(ud && (ud.perfOff || ud.forcedOff)) && (l.intensity || 0) > 0.002;
    if (l.visible !== on) l.visible = on;
  }
}
/* v3.14.11 — 모바일(터치) 라이트 다이어트: PBR 셰이더는 보이는 라이트 수만큼 프래그먼트 비용이 커진다.
   · 낮: 후광 뒤 은은한 역광(backGlowLight)만 빼고 유지 — 입상·공원·공양간 강조등은 빼면 그 구역이 어둡게 찍혀(비교 촬영으로 확인) 그대로 둔다.
   · 밤: 아주 작은 경관 보조등(기본 강도 16 미만: 범종각·12지신·계단등)은 티어와 무관하게 처음부터 끈다(티어2 규칙과 같은 기준).
   · 공용 연출 조명 fxLight(alwaysOn)가 +1 되므로 낮 보이는 라이트 수는 v3.14.10 과 같은 16개다. */
function applyMobileLightDiet() {
  if (!IS_TOUCH || !world || !world.lights) return;
  const Ls = world.lights;
  if (Ls.backGlowLight && Ls.backGlowLight.userData) Ls.backGlowLight.userData.forcedOff = true;
  const nh = Ls.nightLights || [], nb = Ls.nightLightBases || [];
  for (let i = 0; i < nh.length; i++) { if (nh[i] && nh[i].userData && (nb[i] || 0) < 16) nh[i].userData.forcedOff = true; }
  syncLightVisibility();
}
function applyDevoteeLod(force) {
  if (!devotees || !devotees.list) return;
  const now = performance.now();
  if (!force && now - qual.devLodAt < 1200) return;
  qual.devLodAt = now;
  const t = qual.devLod;
  devotees.list.forEach((p, i) => {
    if (!p.group) return;
    let show = true;
    if (t >= 2) {
      const d = Math.hypot(p.group.position.x - player.x, p.group.position.z - player.z);
      if (d > 24) show = false;
    }
    if (t >= 3 && (i % 2 === 1)) show = false;
    p.lodHidden = !show;
    if (p.group.visible !== show) p.group.visible = show;
  });
}
function applyQuality(tier, reason) {
  if (!renderer) return;
  const t = Math.max(0, Math.min(Q_TIERS - 1, tier));
  const changed = qual.tier !== t || !qual.transitions;
  qual.tier = t;
  renderer.setPixelRatio(effPixelRatio(t));
  resize();
  const wantShadow = (t === 0) || (!IS_TOUCH && t === 1);
  if (renderer.shadowMap.enabled !== wantShadow) {
    renderer.shadowMap.enabled = wantShadow;
    if (scene) scene.traverse((o) => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => { m.needsUpdate = true; });
      }
    });
    renderer.shadowMap.needsUpdate = true;   // v3.14.11: 화질 단계 변경 직후 한 번 다시 그린다
    shadowInit = false;
  }
  // 2단계 이상(많이 느린 기기): 밤 경관용 작은 보조 포인트라이트(기본 세기 16 미만)는 잠시 끈다
  if (world && world.lights && world.lights.nightLights) {
    const Ls = world.lights.nightLights, Bs = world.lights.nightLightBases || [];
    for (let i = 0; i < Ls.length; i++) {
      const l = Ls[i];
      if (l && l.userData) l.userData.perfOff = (t >= 2) && ((Bs[i] || 0) < 16);
    }
  }
  qual.devLod = t;
  applyDevoteeLod(true);
  __temple.lowQuality = t >= 1;
  __temple.qualityTier = t;
  if (!qual.transitions || changed) qual.transitions += 1;
  if (reason) __temple.lastQualityReason = reason;
}

/* ─────────────────────────────────────────────────────────────
   v3.17.0 — WebGL 컨텍스트 손실 복구 안전망
   · 원인: 실기기(태블릿)에서 GPU 메모리 압박 등으로 webglcontextlost 가 나면 캔버스가 비어
     뒤의 .app 배경(하늘색)만 보이고 화면이 멈춘 것처럼 보인다.
   · 순서: 손실 → preventDefault() + 즉시 #glVeil 안내 막 → 1.5초 뒤 스스로 재연결 시도
     → 6초 뒤에도 안 되면 자동 새로고침(세션당 최대 3회 · 15초 간격) → 14초 뒤 버튼 안내.
   · 복구(webglcontextrestored) → three.js 가 내부 상태를 다시 만든 뒤 그림자를 다시 찍고,
     실제로 한 프레임이 그려졌는지 픽셀로 확인해야 막을 걷는다. 확인되면 재연결 토스트.
   · 반복 손실 시 화질 단계를 한 단계 내려 해상도(픽셀 수)를 줄인다. */
const glGuard = { lost: false, lostCount: 0, reloads: 0, lastRecoverOk: null, verifyArmed: false, verifyLeft: 0, verifyFails: 0, checkTimer: 0, t1: 0, t2: 0, t3: 0, veilMode: '', sanitized: 0 };
function paintGlVeil(mode) {
  const g = (tr() && tr().gl) || {};
  const title = $('#glVeilTitle'), desc = $('#glVeilDesc'), retry = $('#glVeilRetry'), reload = $('#glVeilReload');
  const stuck = mode === 'stuck';
  if (title) title.textContent = stuck ? g.stuckTitle : g.reconnectTitle;
  if (desc) desc.textContent = stuck ? g.stuckDesc : g.reconnectDesc;
  if (retry) retry.textContent = g.retryBtn;
  if (reload) reload.textContent = g.reloadBtn;
  glGuard.veilMode = mode;
}
function setGlVeil(mode) {
  const v = $('#glVeil'); if (!v) return;
  if (!mode) { if (!v.hidden) v.hidden = true; v.classList.remove('is-stuck'); return; }
  paintGlVeil(mode);
  v.classList.toggle('is-stuck', mode === 'stuck');
  if (v.hidden) v.hidden = false;
}
function armGlVerify(frames) {
  glGuard.verifyArmed = true; glGuard.verifyLeft = Math.max(1, frames | 0);
}
function glScheduleCheck(ms) {
  clearTimeout(glGuard.checkTimer);
  glGuard.checkTimer = setTimeout(() => {
    if (glGuard.lastRecoverOk === true) return;
    if (glGuard.verifyArmed) { glScheduleCheck(8000); return; }   // 느린 기기: 아직 프레임이 확인 중이면 조금 더 기다린다
    tryAutoReloadGl();
  }, ms || 8000);
}
function onGlLost() {
  glGuard.lost = true; glGuard.lostCount += 1; glGuard.lastRecoverOk = null; glGuard.verifyArmed = false; glGuard.verifyLeft = 0; glGuard.verifyFails = 0;
  clearTimeout(glGuard.t1); clearTimeout(glGuard.t2); clearTimeout(glGuard.t3); clearTimeout(glGuard.checkTimer);
  try { __temple.ctxLost = glGuard.lostCount; } catch (e) { /* 무시 */ }
  setGlVeil('lost');
  // 손실이 반복되면 화질을 한 단계 내려 다음엔 덜 무겁게
  if (glGuard.lostCount >= 2 && qual.tier < Q_TIERS - 1) { try { applyQuality(qual.tier + 1, 'context lost'); } catch (e) { /* 무시 */ } }
  // 브라우저가 스스로 복구(webglcontextrestored)해 주지 않으면 8초 뒤 자동 새로고침, 15초 뒤 버튼 안내
  glGuard.t2 = setTimeout(() => { if (glGuard.lost) tryAutoReloadGl(); }, 8000);
  glGuard.t3 = setTimeout(() => { if (glGuard.lost) setGlVeil('stuck'); }, 15000);
}
function onGlRestored() {
  clearTimeout(glGuard.t2); clearTimeout(glGuard.t3);
  try { shadowInit = false; if (renderer && renderer.shadowMap) renderer.shadowMap.needsUpdate = true; } catch (e) { /* 무시 */ }
  try { renderer.setPixelRatio(effPixelRatio(qual.tier)); resize(); } catch (e) { /* 무시 */ }
  glGuard.lost = false;
  armGlVerify(2);
  glScheduleCheck(8000);
}
function retryGl(auto) {
  if (!renderer) { tryFinishGlReload(); return; }
  let isLost = false;
  try { isLost = !!(renderer.getContext() && renderer.getContext().isContextLost && renderer.getContext().isContextLost()); } catch (e) { isLost = true; }
  if (isLost) {
    try {
      if (glLoseExt) glLoseExt.restoreContext();   // 브라우저가 스스로 복구해 주지 않을 때 직접 요청
      else if (typeof renderer.forceContextRestore === 'function') renderer.forceContextRestore();
    } catch (e) { /* 이미 복구 중이면 무시 */ }
    glScheduleCheck(8000);
    return;
  }
  armGlVerify(2);
  glScheduleCheck(8000);
}
function tryFinishGlReload() {
  try {
    const last = Number(sessionStorage.getItem('temple.ctxreloadAt') || 0);
    const n = Number(sessionStorage.getItem('temple.ctxreloadN') || 0);
    if (Date.now() - last > 15000 && n < 3) {
      sessionStorage.setItem('temple.ctxreloadAt', String(Date.now()));
      sessionStorage.setItem('temple.ctxreloadN', String(n + 1));
      glGuard.reloads += 1;
      location.reload();
      return true;
    }
  } catch (e) { /* 무시 */ }
  return false;
}
function tryAutoReloadGl() {
  if (tryFinishGlReload()) return;
  setGlVeil('stuck');
}
let glLoseExt = null;   // 컨텍스트가 끊긴 뒤에는 getExtension 이 null 을 돌려주므로 미리 잡아 둔다
function setupGlRecovery(canvas) {
  try { glLoseExt = renderer.getContext().getExtension('WEBGL_lose_context'); } catch (e) { /* 무시 */ }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onGlLost(); });
  canvas.addEventListener('webglcontextrestored', () => { setTimeout(onGlRestored, 30); });
  const retry = $('#glVeilRetry'), reload = $('#glVeilReload');
  if (retry) retry.addEventListener('click', () => { try { retryGl(false); } catch (e) { /* 무시 */ } });
  if (reload) reload.addEventListener('click', () => { try { sessionStorage.removeItem('temple.ctxreloadN'); } catch (e) { /* 무시 */ } location.reload(); });
  window.addEventListener('temple:locale', () => { const v = $('#glVeil'); if (v && !v.hidden) paintGlVeil(glGuard.veilMode || 'lost'); });
  __temple.gl = {
    get state() {
      return { lost: glGuard.lost, lostCount: glGuard.lostCount, lastRecoverOk: glGuard.lastRecoverOk, reloads: glGuard.reloads, verifying: glGuard.verifyArmed,
        veil: !!(document.getElementById('glVeil') && !document.getElementById('glVeil').hidden), veilMode: glGuard.veilMode, sanitized: glGuard.sanitized,
        pixelRatio: renderer ? renderer.getPixelRatio() : 0, budgetCap: +pixelBudgetCap().toFixed(2) };
    },
    lose: () => { try { const ext = glLoseExt || renderer.getContext().getExtension('WEBGL_lose_context'); if (ext) { ext.loseContext(); return true; } } catch (e) { /* 무시 */ } return false; },
    restore: () => { try { if (glLoseExt) { glLoseExt.restoreContext(); return true; } } catch (e) { /* 무시 */ } return false; },
    retry: () => retryGl(false)
  };
}

async function boot() {
  registerSW();
  ensureToday();
  bindAuthGate();
  bindLangToggles();
  paintLangButtons();
  bindTimeToggles();
  loadTimeMode();
  paintTimeButtons();
  bindWeatherToggles();
  loadWeatherMode();
  paintWeatherButtons();
  startDomLocalizer();
  setIntro(12, t('산사의 아침 공기를 준비하는 중'));
  introStarted = performance.now();

  // 웹폰트(명조) 준비 — 이름표 텍스처에 사용
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]); } catch (e) { /* 무시 */ }

  const canvas = $('#scene');
  // v3.17.0 — WebGL 컨텍스트 손실 복구 안전망 (아래 setupGlRecovery 주석 참고)
  // v3.14.10 — 고해상도 휴대폰은 MSAA(antialias) 대신 픽셀 밀도로 선명도를 유지해 GPU 부담을 크게 줄인다
  const useAA = !IS_TOUCH || DEVICE_DPR < 1.75;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: useAA, powerPreference: 'high-performance', alpha: false });
  } catch (e) {
    showFatal('이 브라우저에서는 3D 그래픽(WebGL)을 열 수 없습니다. 삼성 인터넷 또는 크롬 최신 버전에서 다시 열어 주세요.');
    return;
  }
  if (!renderer.getContext()) {
    showFatal('이 브라우저에서는 3D 그래픽(WebGL)을 열 수 없습니다.');
    return;
  }
  setupGlRecovery(canvas);   // three.js 의 컨텍스트 복구 핸들보다 나중에 등록되어 복구 뒤에 실행된다
  renderer.setPixelRatio(effPixelRatio(qual.tier));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = !window.__noShadow && ((qual.tier === 0) || (!IS_TOUCH && qual.tier === 1));
  renderer.shadowMap.type = IS_TOUCH ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  // v3.14.11 — 휴대폰: 첫 셰이더 컴파일 때 링크 결과 기다림(getProgramParameter)으로 생기는 멈춤을 없앤다
  if (IS_TOUCH) { try { renderer.debug.checkShaderErrors = false; } catch (e) { /* 무시 */ } }

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfeaf2, 46, 135);

  setIntro(34, t('푸른 산과 기와지붕을 짓는 중'));
  await nextFrame();
  world = createWorld(THREE, renderer, { shadowSize: IS_TOUCH ? 512 : 1024 });
  scene.add(world.root);
  scene.environment = world.envMap;
  scene.environmentIntensity = 0.42;
  // v3.12.0: 저장된 시간대(자동/낮/밤) 적용
  if (world && world.time) { world.time.setMode(timeMode, { instant: true }); paintTimeButtons(); }
  // v3.16.0: 저장된 기후(자동/맑음/비/눈/안개) 적용
  if (world && world.weather) { world.weather.setMode(weatherMode, { instant: true }); paintWeatherButtons(); }

  setIntro(64, t('법당의 연등과 금동불상을 모시는 중'));
  await nextFrame();

  // 저장된 연등 · 촛불 복원
  state.lanterns.forEach((item) => {
    const rec = world.lanterns.add(item);
    rec.popActive = false;
    rec.spot = 0;
    rec.group.scale.setScalar(rec.baseScale || 1);
  });
  state.candles.forEach((item) => {
    const rec = world.candles.add(item);
    rec.popActive = false;
    rec.spot = 0;
    rec.group.scale.setScalar(rec.scaleTo || 1);
  });
  // 소원 돌탑 복원 (v3.4.0)
  if (world && world.eventSpots && state.stoneTower) world.eventSpots.setStoneTower(state.stoneTower);
  // v3.9.0 야외 공양단 오늘 올린 공양 복원
  restoreAltar3D();

  setIntro(84, t('캐릭터와 도반을 법당에 모시는 중'));
  await nextFrame();

  monk = createMonk(THREE, { gender: state.profile.gender, avatar: state.avatar });
  scene.add(monk.group);
  monk.group.position.set(player.x, 0, player.z);
  monk.group.rotation.y = player.rot;

  // 함께 수행하는 도반 (AI 참배객) 16명
  devotees = createDevotees(THREE, world, { names: DEVOTEE_NAMES, count: 16 });
  scene.add(devotees.root);
  buildNameLabels();
  const dvCount = $('#devoteeCount');
  if (dvCount) dvCount.textContent = devotees.list.length;

  camera = new THREE.PerspectiveCamera(baseFov(), window.innerWidth / window.innerHeight, 0.1, 420);

  // v3.14.10 — 라이트 목록을 모아 두고, 꺼진 라이트(강도 0)는 렌더에서 뺀다
  trackedLights.length = 0;
  scene.traverse((o) => { if (o.isLight) trackedLights.push(o); });
  syncLightVisibility();
  if (IS_TOUCH || qual.tier > 0) { try { document.body.classList.add('is-mobile'); } catch (e) { /* 무시 */ } }
  __temple.lowQuality = qual.tier >= 1;
  __temple.qualityTier = qual.tier;

  ensureMalaView();
  renderTypePicker();
  updateLanternPreview();
  updateCandlePreview();
  renderLanternList();
  renderCandleList();
  renderQuote(dailyQuoteIndex(), false);
  renderMala();
  updateHud();
  bindUI();
  // v3.17.0 — 일일 수행(범종 3타 · 오늘의 법구 · 연속 접속) + 7일 소원등 키우기 (리텐션)
  ritual = initRitual({
    state, save, addMerit, updateHud, toast, vibrate, Sfx, openModal, closeModal,
    playAscension: (opts) => playWishAscension(opts)
  });
  ritual.applyHealSound();
  bindControls();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 180));
  resize();
  updateCamera(0.016, true);

  /* v3.14.11 — 렌더 프리웜 + 정적 그림자
     · 불전함 연출(금빛 빛줄기·금화·연꽃잎·시주 봉투)·관불의식·대불 참배처럼 숨겨 두었다가 나중에 켜는 이펙트까지
       포함해 씬의 모든 재질 셰이더를 지금 한 번에 컴파일해 둔다 → 연출 첫 프레임의 "잠시 멈춤" 제거.
     · 그림자 맵은 autoUpdate=false 로 두고 필요할 때만(이동 중 0.15초 간격 · 시간대 변경 · 연출) 갱신한다. */
  applyMobileLightDiet();
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  try { renderer.compile(scene, camera); } catch (e) { __temple.prewarmErr = String(e && e.stack || e); }
  // 스플래시 뒤에서, 숨겨 둔 이펙트(불전함 금빛 빛줄기·금화·연꽃잎·시주 봉투, 관불의식·대불 참배 파티클 등)까지
  // 한 번 그려 텍스처·지오메트리 업로드와 셰이더 컴파일을 지금 끝내 둔다 → 연출 첫 순간의 "잠시 멈춤" 제거.
  // (라이트는 꺼 둔 상태 그대로 그린다 — 라이트 수가 달라지는 셰이더 변형을 헛되게 컴파일하지 않도록)
  try {
    const hidden = [];
    scene.traverse((o) => { if (o.visible === false && !o.isLight) hidden.push(o); });
    hidden.forEach((o) => { o.visible = true; });
    renderer.compile(scene, camera);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    hidden.forEach((o) => { o.visible = false; });
    // 각 전각 안쪽처럼 화면 밖에 있어아 첫 방문 때 올라가던 텍스처도 지금 미리 GPU에 올려 둔다
    const seenTex = new Set();
    const initTex = (t) => { if (t && !seenTex.has(t)) { seenTex.add(t); try { renderer.initTexture(t); } catch (e2) { /* 무시 */ } } };
    scene.traverse((o) => {
      const m = o.material; if (!m) return;
      (Array.isArray(m) ? m : [m]).forEach((mat) => {
        initTex(mat.map); initTex(mat.normalMap); initTex(mat.emissiveMap); initTex(mat.alphaMap); initTex(mat.roughnessMap); initTex(mat.metalnessMap); initTex(mat.aoMap); initTex(mat.bumpMap);
      });
    });
  } catch (e) { __temple.prewarmErr3 = String(e && e.stack || e); }
  if (IS_TOUCH && world && world.time) {
    // 밤 조명(라이트 수가 달라지는 밤 상태) 셰이더도 미리 컴파일해 낮↔밤 전환에 멈춤이 없게
    try {
      world.time.setMode('night', { instant: true });
      syncLightVisibility();
      renderer.compile(scene, camera);
      world.time.setMode(timeMode, { instant: true });
      paintTimeButtons();
      syncLightVisibility();
      renderer.compile(scene, camera);
    } catch (e) { __temple.prewarmErr2 = String(e && e.stack || e); }
  }
  renderer.shadowMap.needsUpdate = true;

  setIntro(100, t('법당을 여는 중'));
  requestAnimationFrame(frame);
  __temple.loaded = true;

  // v3.5.3 — 한지 스플래시를 최소 1.2초 보여 준 뒤, 저장된 로그인 세션으로 바로 입장하거나 회원가입·로그인 게이트를 띄운다
  const waitLeft = Math.max(0, SPLASH_MIN_MS - (performance.now() - splashShownAt));
  setTimeout(() => { afterSplash(); }, waitLeft);
}

function nextFrame() {
  return new Promise((r) => requestAnimationFrame(() => r()));
}

/* ───────────── 카메라 · 이동 ───────────── */
const _tmpTarget = new THREE.Vector3();
/* 해돋이 전망 포토존의 시네마틱 카메라 (v3.4.0) */
const cine = { active: false, t: 0, dur: 6.4, moveIn: 1.4, moveOut: 1.2, fromPos: new THREE.Vector3(), fromQuat: new THREE.Quaternion(), fov0: 64 };
const _cinePos = new THREE.Vector3(86.4, 15.0, -0.8);
const _cineLook = new THREE.Vector3(47.0, 6.2, 1.5);
const _cineObj = new THREE.PerspectiveCamera();   // 카메라 시선(-z) 기준으로 목표 구도를 계산한다
function startCine() {
  if (cine.active || !camera) return false;
  cine.active = true; cine.t = 0;
  cine.fromPos.copy(camera.position); cine.fromQuat.copy(camera.quaternion); cine.fov0 = camera.fov;
  document.body.classList.add('is-cine');
  const cap = $('#cineCaption'); if (cap) cap.classList.add('is-on');
  Sfx.chime(0.08);
  return true;
}
function stopCine() {
  if (!cine.active) return;
  cine.active = false;
  if (camera) { camera.fov = baseFov(); camera.updateProjectionMatrix(); }
  document.body.classList.remove('is-cine');
  const cap = $('#cineCaption'); if (cap) cap.classList.remove('is-on');
}
function updateCamera(dt, snap) {
  if (!camera) return;
  // v3.17.0 — 카메라 각도·거리·시선 좌표가 NaN 이면 기본값으로 되돌린다
  if (!Number.isFinite(cam.yaw + cam.pitch + cam.dist + cam.curDist + cam.target.x + cam.target.y + cam.target.z)) {
    if (!Number.isFinite(cam.yaw)) cam.yaw = 0.28;
    if (!Number.isFinite(cam.pitch)) cam.pitch = 0.3;
    if (!Number.isFinite(cam.dist)) cam.dist = 10.4;
    if (!Number.isFinite(cam.curDist)) cam.curDist = cam.dist;
    if (!Number.isFinite(cam.target.x + cam.target.y + cam.target.z)) cam.target.set(player.x, player.y + 1.45, player.z);
    glGuard.sanitized += 1;
  }
  if (cine.active) {
    cine.t += Math.max(0.001, Math.min(dt, 0.1));
    const t = cine.t;
    const kIn = Math.min(1, t / cine.moveIn), eIn = kIn * kIn * (3 - 2 * kIn);
    const kOut = Math.min(1, Math.max(0, (t - (cine.dur - cine.moveOut)) / cine.moveOut)), eOut = kOut * kOut * (3 - 2 * kOut);
    const w = eIn * (1 - eOut);
    camera.position.lerpVectors(cine.fromPos, _cinePos, w);
    _cineObj.position.copy(camera.position); _cineObj.lookAt(_cineLook);
    camera.quaternion.slerpQuaternions(cine.fromQuat, _cineObj.quaternion, w);
    const fovWant = Math.min(78, baseFov() + 6);
    const fov = cine.fov0 + (fovWant - cine.fov0) * w;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (t >= cine.dur) stopCine();
    return;
  }
  // v3.5.0: 서쪽 치유의 공원(z<−4.55)도 있어 본섬 제1대웅전 범위로 한정
  const inside1 = player.x > -11.5 && player.x < 20 && player.z < -4.55;
  const hInside = hallAt(player.x, player.z);
  const inside2 = hInside === 2;
  const inside3 = hInside === 3;
  const inside = inside1 || inside2 || inside3;
  const sceneCam = sceneShow.active || !!sceneShow.returning;
  // v3.11.0: 2층 중층 전각으로 커진 제3대웅전 앞마당(산언덕 꼭대기 광장)에서는 카메라를 좀 더 뒤로 물릴 수 있게 한다
  const hillPlaza = !inside && player.x > 74 && player.x < 118 && player.z > -21 && player.z < 16;
  const maxDist = inside ? 13.2 : (hillPlaza ? 16.0 : 12.0);
  const hardCap = hillPlaza ? 16.0 : 13.2;
  // v3.10.1: 공양간 · 야외 공양단 연출 동안에는 카메라를 가까이 붙여 아바타와 공양상을 비춘다
  const minDist = sceneCam ? 1.85 : (inside ? 3.0 : 3.4);
  if (cam.dist < minDist) cam.dist = minDist;
  if (cam.dist > hardCap) cam.dist = hardCap;
  const targetDist = Math.min(cam.dist, maxDist);
  cam.curDist += (targetDist - cam.curDist) * (snap ? 1 : (1 - Math.exp(-dt * (sceneCam ? 9 : 5))));

  // 큰절 중에는 시선을 방석 쪽으로 낮춰 자세가 잘 보이게 (서서 하는 야외 공양단 연출은 가슴 높이)
  // v3.14.8: 앉아있기 중에도 시선을 낮춰(큰절과 같은 0.62) 앉은 자세가 화면 가운데에 오게 한다
  const eyeY = monk && monk.busy
    ? ((sceneShow.active && sceneShow.venue === 'altar') ? 1.18 : 0.62)
    : (sit.active ? 0.62 : (inside ? 1.62 : 1.45));
  _tmpTarget.set(player.x, player.y + eyeY, player.z);
  // v3.11.0: 제3대웅전 안에서 카메라를 아래로 기울이면(음수 pitch) 시선을 위로 올려 거대한 약사여래 좌상을 올려다볼 수 있게
  if (inside3 && cam.pitch < 0 && !sceneShow.active) _tmpTarget.y += Math.min(4.2, -cam.pitch * 7.2);
  // 야외 공양단 연출 — 제단과 아바타 사이 지점을 바라보게 해 제단 위 공양물이 한눈에 들어오게
  if (sceneShow.active && sceneShow.look) _tmpTarget.set(sceneShow.look.x, sceneShow.look.y, sceneShow.look.z);
  // v3.16.1 — 소원 연등 달기 이벤트: 상승하는 소원등을 카메라 시선이 부드럽게 따라간다(아바타가 화면 아래에 남도록 22:78)
  if (sceneShow.active && sceneShow.venue === 'lantern' && world && world.lanterns && world.lanterns.event) {
    const le = world.lanterns.event();
    if (le.active) {
      const lx = le.lantern.x, ly = le.lantern.y - 0.8 * le.lantern.scale, lz = le.lantern.z;
      _tmpTarget.set(player.x * 0.30 + lx * 0.70, (player.y + 1.9) * 0.30 + ly * 0.70, player.z * 0.30 + lz * 0.70);
    } else if (le.arrived === 1 && le.target && le.target.visible) {
      // 도착 — 천장에 앉은 내 연등 주변(파문 · 꽃잎 · 탄성 팝)을 비춘다
      _tmpTarget.set(player.x * 0.15 + le.to.x * 0.85, (player.y + 1.9) * 0.15 + (le.to.y - 1.5) * 0.85, player.z * 0.15 + le.to.z * 0.85);
    }
  }
  // v3.17.0 — 7일 소원등 완성 승천: 하늘로 오르는 만월 소원등을 카메라 시선이 부드럽게 따라 올려다본다
  if (world && world.lanterns && world.lanterns.sky) {
    const sk = world.lanterns.sky();
    if (sk && sk.active && sk.lantern && sk.lantern.visible) {
      const lx = sk.lantern.x, ly = sk.lantern.y - 0.6 * sk.lantern.scale, lz = sk.lantern.z;
      _tmpTarget.set(player.x * 0.30 + lx * 0.70, (player.y + 1.9) * 0.30 + ly * 0.70, player.z * 0.30 + lz * 0.70);
    }
  }
  cam.target.lerp(_tmpTarget, snap ? 1 : (1 - Math.exp(-dt * (sceneShow.active ? 5.5 : 9))));

  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  let cx = cam.target.x + Math.sin(cam.yaw) * cp * cam.curDist;
  let cy = cam.target.y + sp * cam.curDist;
  let cz = cam.target.z + Math.cos(cam.yaw) * cp * cam.curDist;

  if (inside1) {
    cx = clamp(cx, -10.3, 10.3);
    cz = clamp(cz, -20.2, 40);
    cy = clamp(cy, 2.3, 10.9);
  } else if (inside2) {
    cx = clamp(cx, 31.2, 46.8);
    cz = clamp(cz, -14.3, 60);
    cy = clamp(cy, 2.3, 9.4);
  } else if (inside3) {
    // 제3대웅전 안 — 넓어진 중층 법당(20×15m · 천장 12.2m)의 회전된 경계에 맞춰 카메라를 가둔다
    // v3.11.1: 불전 올리기 연출 때는 서쪽 열린 기둥 사이로 카메라가 조금 물러나 아바타와 불전함을 비춘다
    const donateH3 = sceneShow.active && sceneShow.venue === 'donate' && sceneShow.kind === 'hall3';
    cx = clamp(cx, donateH3 ? 90.4 : 93.2, 106.8);
    cz = clamp(cz, -11.7, donateH3 ? 7.5 : 6.7);
    cy = clamp(cy, HALL3.floorY + 1.35, HALL3.floorY + 9.9);
  } else {
    const g = groundHeightAt(cx, cz);
    if (cy < g + 0.55) cy = g + 0.55;
    if (cz < -4.55 && Math.abs(cx) < 11.8) cy = Math.min(cy, 10.9);
    if (cx > 28.6 && cx < 49.4 && cz > -16.2 && cz < -0.8) cy = Math.min(cy, 9.4);
    // 제3대웅전 1층 처마·지붕 아래로는 카메라가 지붕을 뚫지 않도록
    if (cx > 88.8 && cx < 109.6 && cz > -13.6 && cz < 8.6) cy = Math.min(cy, HILL.H + 12.6);
  }
  camera.position.set(cx, cy, cz);
  camera.lookAt(cam.target);
}

function updatePlayer(dt) {
  updateSceneCamReturn(dt);
  let ix = 0, iz = 0;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) iz += 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) iz -= 1;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ix -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ix += 1;
  ix += input.joy.x;
  iz += input.joy.y;
  let mag = Math.hypot(ix, iz);
  if (mag > 1) { ix /= mag; iz /= mag; mag = 1; }

  // v3.14.8: 앉아있기 — 조이스틱·방향키로 이동하려 하면 먼저 자연스럽게 일어서서 걷는다
  if (sit.active && (ix !== 0 || iz !== 0) && Math.hypot(ix, iz) > 0.18 && !MENU_OPEN && !isModalOpen() && !cine.active) {
    standUpSit({ quiet: true });
  }

  // v3.10.1: 공양간 · 야외 공양단 3D 연출 중 — 이동 입력이 들어오면 즉시 일어나 정상 보행으로 복귀
  if (sceneShow.active) {
    const moveInput = mag > 0.18 || input.keys.size > 0;
    if (moveInput) cancelSceneShow();
    else {
      updateSceneShow(dt);
      if (monk) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
      return;
    }
  }

  // v3.15.0 — 탑돌이: 합장한 채 다보탑 둘레를 시계 방향으로 원형 보행 (이동 입력이 들어오면 멈춘다)
  if (tapdol.active) {
    const moveIn = mag > 0.3 || input.keys.size > 0;
    if (moveIn || MENU_OPEN || isModalOpen() || cine.active) {
      stopTapdol(false);
    } else {
      const dAng = tapdol.speed * dt;
      tapdol.ang += dAng; tapdol.walked += dAng; tapdol.t += dt;
      if (tapdol.walked >= Math.PI * 2) { tapdol.walked -= Math.PI * 2; tapdol.laps += 1; onTapdolLap(tapdol.laps); }
      const R = DABO.tapdolR, a = tapdol.ang;
      player.x = DABO.x + Math.cos(a) * R; player.z = DABO.z + Math.sin(a) * R;
      player.y = groundHeightAt(player.x, player.z);
      player.rot = Math.atan2(-Math.sin(a), Math.cos(a));
      player.speed = 1.95;
      // 아바타 뒤에서 탑을 곁눈질로 담는 완만한 추적 카메라
      const wantYaw = player.rot + Math.PI + 0.42;
      cam.yaw += sAngDiff(cam.yaw, wantYaw) * Math.min(1, dt * 1.4);
      cam.pitch += (0.46 - cam.pitch) * Math.min(1, dt * 1.1);
      cam.dist += (5.6 - cam.dist) * Math.min(1, dt * 1.1);
      if (monk) { monk.group.position.set(player.x, player.y, player.z); monk.group.rotation.y = player.rot; }
      if (tapdol.laps >= TAPDOL_LAPS_MAX) stopTapdol(true);
      return;
    }
  }

  const actionLock = !!(monk && monk.busy);
  if (!introDone || MENU_OPEN || isModalOpen() || actionLock || cine.active) { ix = 0; iz = 0; mag = 0; }
  // v3.14.8: 앉아있는 동안에는 그 자리를 지킨다 (이동 입력이 들어오면 위에서 이미 일어섰다)
  if (sit.active) { ix = 0; iz = 0; mag = 0; }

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

  const gy = sit.active && sit.spot ? sit.spot.y : groundHeightAt(player.x, player.z);
  player.y += (gy - player.y) * (1 - Math.exp(-dt * 16));
  if (monk) {
    monk.group.position.set(player.x, player.y, player.z);
    monk.group.rotation.y = player.rot;
  }
}

/* ───────────── 프롬프트 ───────────── */
let promptAction = null;
/* v3.4.3: 법당에 들어서면 뜨는 자동 안내 배너는 10초가 지나면 내려가고,
   법당을 벗어났다가 다시 들어오면(또는 안내 내용이 바뀌면) 다시 10초간 보인다.
   불전함·석상·타종·이벤트 스폿처럼 다가가서 누르는 상호작용 버튼은 기존처럼 계속 표시. */
const PROMPT_AUTO_HIDE_MS = 10000;
let promptAuto = { key: '', shownAt: 0, expired: false };
function updatePrompt() {
  const el = $('#prompt');
  if (!el) return;
  if (!introDone || isModalOpen() || MENU_OPEN || cine.active || sceneShow.active) { el.hidden = true; promptAction = null; return; }
  let text = null, autoKey = null;
  const hNow = hallAt(player.x, player.z);
  if (hNow === 1) {
    const dp = world && world.donation ? world.donation.nearest(player.x, player.z, 2.5) : null;
    if (dp) {
      text = t('💰 불전함 · 불전 올리기 (1,000원 ~ 700,000원)');
      promptAction = openDonateModal;
    } else if (player.z < -8.0) {
      text = t('🕯️ 부처님 앞 제단 · 수능기원 촛불 올리기 (3,000원)');
      promptAction = openCandleModal;
      autoKey = 'hall1-candle';
    } else {
      text = t('🏮 법당 천장 · 소원 연등 달기 (3,000원)');
      promptAction = openLanternModal;
      autoKey = 'hall1-lantern';
    }
  } else if (hNow === 3) {
    // 제3대웅전 (산언덕) — 불전함 · 촛불 · 연등
    const dp3 = world && world.donation ? world.donation.nearest(player.x, player.z, 2.5) : null;
    const l3 = hall3Local(player.x, player.z);
    if (dp3) {
      text = t('💰 불전함 · 불전 올리기 (1,000원 ~ 700,000원)');
      promptAction = openDonateModal;
    } else if (l3.lz < 1.8) {
      text = t('🕯️ 제3대웅전 불단 · 수능기원 촛불 올리기 (3,000원)');
      promptAction = openCandleModal;
      autoKey = 'hall3-candle';
    } else {
      text = t('🏮 제3대웅전 천장 · 소원 연등 달기 (3,000원)');
      promptAction = openLanternModal;
      autoKey = 'hall3-lantern';
    }
  } else {
    const dnOut = world && world.donation ? world.donation.nearest(player.x, player.z, 2.6) : null;
    const nearPray = hNow === 0 && world && world.cushions ? world.cushions.list.find((c) => c.kind === 'pray' && Math.hypot(c.x - player.x, c.z - player.z) < 1.35) : null;
    const nearZodiac = hNow === 0 ? nearestZodiacStatue(2.7) : null;
    const nearShop = hNow === 0 && world && world.shop ? Math.hypot(player.x - world.shop.door.x, player.z - world.shop.door.z) < world.shop.promptR : false;
    // v3.9.0 — 야외 공양단 · 사찰 공양간 · 광장 공동 발원 · 연못 소원등
    const nearRest = hNow === 0 && Math.hypot(player.x - REST.door.x, player.z - REST.door.z) < REST.promptR;
    const nearAltar = hNow === 0 && Math.hypot(player.x - ALTAR.x, player.z - ALTAR.z) < ALTAR.promptR;
    const nearVow = hNow === 0 && Math.hypot(player.x - VOW_SPOT.x, player.z - VOW_SPOT.z) < VOW_SPOT.promptR;
    const pondD = ((player.x - MAP.pond.x) / (MAP.pond.rx + 1.15)) ** 2 + ((player.z - MAP.pond.z) / (MAP.pond.rz + 1.15)) ** 2;
    const nearPondWish = hNow === 0 && player.z < MAP.court.maxZ && pondD <= 1;
    // v3.15.0 — 뒷산 다보탑 광장 · 마애여래불 · 소원 리본 소나무 프롬프트
    // v3.18.0 — 해상 광장 (해수관음대불 · 황금 거북이 · 여의주 용 · 등대 · 목패 난간 · 복전함 · 데크)
    if (hNow === 0 && player.z > 25.3) {
      const seaPrompt = seaPromptInfo();
      if (seaPrompt) {
        text = seaPrompt.text;
        promptAction = seaPrompt.action;
      }
    }
    const daboP = daboPromptInfo(hNow);
    if (daboP && daboP.type === 'tapdol-stop') {
      text = t('🕉️ 탑돌이 멈추기 · {n}바퀴', { n: tapdol.laps });
      promptAction = () => stopTapdol(false);
    } else if (daboP && daboP.type === 'maae') {
      text = t('🙏 마애여래불께 기원 삼배 (공덕 +{n})', { n: MAAE_BOW_MERIT });
      promptAction = openMaaeModal;
    } else if (daboP && daboP.type === 'pagoda') {
      text = t('🙏 다보탑 앞 기원 합장 (공덕 +{n})', { n: PAGODA_PRAY_MERIT });
      promptAction = dabotapPrayByUser;
    } else if (daboP && daboP.type === 'tapdol') {
      text = t('🕉️ 다보탑 탑돌이 · 합장하며 탑 돌기 (1·3·7바퀴 금빛 고리)');
      promptAction = startTapdol;
    } else if (daboP && daboP.type === 'ribbon') {
      text = t('🎋 소원 리본 소나무 · 소원 보기 (공덕 +{n})', { n: RIBBON_MERIT });
      promptAction = () => openRibbonModal(daboP.id);
    } else if (nearRest) {
      text = tr().rest.prompt;
      promptAction = openRestModal;
    } else if (nearAltar) {
      text = tr().altar.prompt;
      promptAction = openAltarModal;
    } else if (nearVow) {
      text = tr().vow.prompt;
      promptAction = openVowModal;
    } else if (nearPondWish) {
      text = t('🏮 소원등 띄우기 · 연못 위로 소원을 띄워요 (공덕 +15)');
      promptAction = wishLanternByUser;
    } else if (nearShop) {
      text = t('🏮 공양품점 · 소원 연등 · 수능 촛불 · 불전 올리기');
      promptAction = openShopModal;
    } else if (dnOut) {
      text = t('💰 불전함 · 불전 올리기 (1,000원 ~ 700,000원)');
      promptAction = openDonateModal;
    } else if (nearPray) {
      text = t('🙏 기도의 자리 · 큰절 올리기 (절하기)');
      promptAction = doBow;
    } else if (Math.hypot(player.x - HEAL_PRAY.x, player.z - HEAL_PRAY.z) < 2.5) {
      text = t('🙏 대불 참배 · 치유 기도 (공덕 +30)');
      promptAction = healWorshipByUser;
    } else if (Math.hypot(player.x - WISH_LOTUS_SPOT.x, player.z - WISH_LOTUS_SPOT.z) < 2.9) {
      text = t('🪷 소원 연꽃 띄우기 (공덕 +15)');
      promptAction = wishLotusByUser;
    } else if (Math.hypot(player.x - HEAL_SHELTER.x, player.z - HEAL_SHELTER.z) < 3.35) {
      text = t('🍃 인연의 쉼터 · 오늘의 치유 한마디 뽑기 (공덕 +20)');
      promptAction = drawHealingWord;
    } else if (Math.hypot(player.x - HEAL_PAVILION.x, player.z - HEAL_PAVILION.z) < 3.25) {
      // v3.14.0 — 치유의 정자 관불의식(욕불)
      text = t('💧 관불의식 · 아기 부처님 씻겨드리기 (공덕 +15)');
      promptAction = ablutionByUser;
    } else if (Math.hypot(player.x - PARK_GUIDE.x, player.z - PARK_GUIDE.z) < 2.7) {
      text = t('🛕 천왕문 · 사천왕 안내도 보기');
      promptAction = openParkGuide;
    } else if (hNow === 2) {
      text = t('🏮 제2대웅전 천장 · 소원 연등 달기 (3,000원)');
      promptAction = openLanternModal;
      autoKey = 'hall2-lantern';
    } else if (nearZodiac) {
      text = t('{hanja} {label} 수호신 · 오늘의 덕담 보기', { hanja: nearZodiac.hanja, label: t(nearZodiac.label) }).replace(/^/, '🐲 ');
      promptAction = () => openZodiacModal(nearZodiac.key);
    } else if (nearZodiacAltar(3.9)) {
      text = t('🔯 12지신 제단 · 순례 현황 · 오늘의 점괴');
      promptAction = openZodiacAltar;
    } else if (Math.hypot(player.x - PHOTO_SPOT.x, player.z - PHOTO_SPOT.z) < 2.0) {
      text = t('🌅 용궁 해돋이 전망 포토존 · 전경 감상');
      promptAction = enjoyPhotoSpot;
    } else if (Math.hypot(player.x - STONE_TOWER.x, player.z - STONE_TOWER.z) < 2.3) {
      const nT = (state.stoneTower || 0);
      text = nT >= STONE_TOWER.max ? t('🪨 완성된 소원 돌탑 · 새 탑 쌓기') : t('🪨 소원 돌탑 · 돌 하나 올리기 ({n}/{max}층)', { n: Math.min(nT + 1, STONE_TOWER.max), max: STONE_TOWER.max });
      promptAction = stackStoneByUser;
    } else if (Math.hypot(player.x - BELL3.x, player.z - BELL3.z) < 4.4) {
      text = t('🔔 산언덕 큰 범종 울리기 (타종)');
      promptAction = ringBigBellByUser;
    } else if (Math.hypot(player.x - COIN_POND.x, player.z - COIN_POND.z) < 4.4) {
      text = t('🪙 행운의 소원 연못 · 동전 던지기 (공덕 +20)');
      promptAction = throwCoinByUser;
    } else if (hNow !== 2 && Math.hypot(player.x - MAP.bellPos.x, player.z - MAP.bellPos.z) < 4.0) {
      text = t('🔔 범종 울리기');
      promptAction = ringBellByUser;
    }
  }
  // 자동 안내 배너(법당 연등·촛불 안내) — 표시 후 10초 뒤 자동 숨김
  const nowMs = performance.now();
  if (autoKey) {
    if (promptAuto.key !== autoKey) promptAuto = { key: autoKey, shownAt: nowMs, expired: false };
    if (!promptAuto.expired && nowMs - promptAuto.shownAt >= PROMPT_AUTO_HIDE_MS) promptAuto.expired = true;
    if (promptAuto.expired) text = null;
  } else if (!text) {
    promptAuto = { key: '', shownAt: 0, expired: false };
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
      if (pinchPrev > 0 && d > 0 && !sceneShow.active) cam.dist = clamp(cam.dist * (pinchPrev / d), 3.2, 11.5);
      pinchPrev = d;
      return;
    }
    if (dragId === e.pointerId && isModalOpen() === false && !sceneShow.active) {
      cam.yaw -= dx * 0.0056;
      cam.pitch = clamp(cam.pitch - dy * 0.0042, -0.3, 1.12);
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
    if (sceneShow.active) return;
    cam.dist = clamp(cam.dist * Math.exp(e.deltaY * 0.0012), 3.2, 11.5);
  }, { passive: false });

  // 더블탭 확대 방지
  stage.addEventListener('dblclick', (e) => e.preventDefault());
}

function onTap(clientX, clientY) {
  if (!renderer || !camera || !world) return;
  if (sceneShow.active) return;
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
  else if (ud.kind === 'bell3') ringBigBellByUser();
  else if (ud.kind === 'coinpond') throwCoinByUser();
  else if (ud.kind === 'stonetower') stackStoneByUser();
  else if (ud.kind === 'photospot') enjoyPhotoSpot();
  else if (ud.kind === 'donation') openDonateModal();
  else if (ud.kind === 'zodiac') openZodiacModal(ud.id);
  else if (ud.kind === 'zodiacaltar') openZodiacAltar();
  else if (ud.kind === 'parkguide') openParkGuide();
  else if (ud.kind === 'shop') openShopModal();
  else if (ud.kind === 'bigbuddha') { Sfx.wake(); Sfx.chime(0.14); toast('\u{1F64F} 연꽃 연못 위 대불님이 굽어보십니다 — 참배석에서 치유 기도를 올려 보세요', 2800); }
  // v3.9.0 — 야외 공양단 · 사찰 공양간 · 광장 공동 발원
  else if (ud.kind === 'altar') openAltarModal();
  else if (ud.kind === 'rest') openRestModal();
  else if (ud.kind === 'vow') openVowModal();
  // v3.15.0 — 뒷산 다보탑 · 마애여래불 · 소원 리본 소나무
  else if (ud.kind === 'dabotap') dabotapPrayByUser();
  else if (ud.kind === 'maae') openMaaeModal();
  else if (ud.kind === 'ribbonpine') openRibbonModal(Number(String(ud.id || 'ribbon0').replace('ribbon', '')) || 0);
  // v3.18.0 — 해상 광장 상징물 · 소원 목패 난간 · 복채 점사각
  else if (ud.kind === 'seabuddha') praySeaBuddha();
  else if (ud.kind === 'seaturtle') praySeaTurtle();
  else if (ud.kind === 'seadragon') praySeaDragon();
  else if (ud.kind === 'sealighthouse') praySeaLighthouse();
  else if (ud.kind === 'wishplaque') openSeaPlaqueModal();
  else if (ud.kind === 'bokchae') toast(t('🔮 복채 점사각 · 아직 준비 중입니다') + ' — ' + t('복채로또 정식 출시 후 열립니다 — 조금만 기다려 주세요 🙏'), 3400);
}

function bindKeyboard() {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      const order = ['wishPop', 'deleteModal', 'payModal', 'shopModal', 'decoModal', 'donateModal', 'settingsModal', 'lanternModal', 'candleModal', 'quoteModal', 'zodiacModal', 'parkModal', 'altarModal', 'restModal', 'vowModal'];
      let closed = false;
      for (const id of order) {
        const el = document.getElementById(id);
        if (el && !el.hidden) { el.hidden = true; closed = true; break; }
      }
      if (!closed) {
        const mala = $('#malaModal');
        if (mala && !mala.hidden) {
          const done = $('#malaDone');
          if (done && !done.hidden) done.hidden = true; else closeMala();
        }
      }
      return;
    }
    // 염주 화면에서는 위/아래 키로 한 알씩
    const mm = $('#malaModal');
    if (mm && !mm.hidden) {
      const doneEl = $('#malaDone');
      if (doneEl && !doneEl.hidden) return;
      if (e.code === 'ArrowUp' || e.code === 'Space') { e.preventDefault(); malaNudge(1); return; }
      if (e.code === 'ArrowDown') { e.preventDefault(); malaNudge(-1); return; }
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
  on('#btnSit', doSitToggle);
  on('#btnTravel', () => {
    const menu = $('#travelMenu');
    const tg = $('#btnTravel');
    if (!menu) return;
    menu.hidden = !menu.hidden;
    if (tg) tg.setAttribute('aria-expanded', menu.hidden ? 'false' : 'true');
    Sfx.uiClick();
  });
  $$('#travelMenu [data-tp]').forEach((b) => {
    b.addEventListener('click', () => travelTo(b.dataset.tp));
  });
  on('#btnMala', () => { Sfx.wake(); openMala(); });
  on('#btnLantern', () => { Sfx.wake(); openLanternModal(); });
  on('#btnCandle', () => { Sfx.wake(); openCandleModal(); });
  on('#prompt', () => { if (promptAction) promptAction(); });
  on('#wishPopClose', hideWishPop);
  on('#wishPopGo', () => {
    if (!wishPopGo) return;
    const g = wishPopGo;
    hideWishPop();
    goViewOffering(g.hall, g.kind, g.id);
  });

  // v3.8.0 — 공양품점 · 올릴 법당 선택
  $$('#shopHallPicker .hall-opt').forEach((b) => b.addEventListener('click', () => {
    shopHall = normHall(Number(b.dataset.hall));
    paintShopModal();
    Sfx.uiClick();
  }));
  $$('#lanternHallPicker .hall-opt').forEach((b) => b.addEventListener('click', () => {
    lanternHall = normHall(Number(b.dataset.hall));
    paintLanternHall();
    Sfx.uiClick();
  }));
  $$('#candleHallPicker .hall-opt').forEach((b) => b.addEventListener('click', () => {
    candleHall = normHall(Number(b.dataset.hall));
    paintCandleHall();
    Sfx.uiClick();
  }));
  on('#shopBuyLantern', () => { closeModal('shopModal'); openLanternModal(shopHall); });
  on('#shopBuyCandle', () => { closeModal('shopModal'); openCandleModal(shopHall); });
  on('#shopDonate', () => { closeModal('shopModal'); openDonateModal(); });
  on('#shopDeco', () => { closeModal('shopModal'); openDecoModal(); });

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
    toast(state.sound ? t('소리를 켰습니다 · 바람 · 물소리 · 염불 화음') : t('소리를 껐습니다'));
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
    if (!name) { toast(t('연등에 적을 이름을 먼저 적어 주세요')); ln.focus(); return; }
    if (!wish) { toast(t('소원을 한 줄 적어 주세요')); lw.focus(); return; }
    if (PlayBilling.supported()) {
      playPurchase('lantern', 'temple_lantern_3000', { name: name, wish: wish, color: currentType, hall: lanternHall });
      return;
    }
    openPay('lantern');
  });

  // 촛불 폼
  const cn = $('#candleName'), cw = $('#candleWish');
  if (cn) cn.addEventListener('input', updateCandlePreview);
  if (cw) cw.addEventListener('input', updateCandlePreview);
  on('#btnPayCandle', () => {
    const name = cn.value.trim(), wish = cw.value.trim();
    if (!name) { toast(t('수험생(기도 대상) 이름을 적어 주세요')); cn.focus(); return; }
    if (!wish) { toast(t('합격 기원 문구를 적어 주세요')); cw.focus(); return; }
    if (PlayBilling.supported()) {
      playPurchase('candle', 'temple_candle_3000', { name: name, wish: wish, hall: candleHall });
      return;
    }
    openPay('candle');
  });

  // 결제 확인
  on('#payCancel', () => { pendingKind = null; closeModal('payModal'); });
  on('#payTest', () => {
    // Play 앱 환경에서는 테스트 지급 경로를 타지 않습니다 (항상 인앱결제)
    if (PlayBilling.supported()) { closeModal('payModal'); return; }
    const kind = pendingKind;
    pendingKind = null;
    closeModal('payModal');
    if (kind === 'lantern') placeLantern();
    else if (kind === 'candle') placeCandle();
    else if (kind === 'donate') placeDonation();
  });

  // 회원 탈퇴 (v3.6.0)
  on('#btnDeleteAccount', () => { Sfx.wake(); openDeleteAccount(); });
  on('#deleteCancel', () => { closeModal('deleteModal'); openSettings(); });
  on('#deleteConfirm', () => { deleteAccount(); });

  // 프로필 · 설정 · 염블 · 불전함
  on('#btnProfile', () => { Sfx.wake(); openSettings(); });
  on('#btnDeco', () => { Sfx.wake(); openDecoModal(); });
  on('#btnOpenDeco', () => { closeModal('settingsModal'); openDecoModal(); });
  on('#btnOpenDonate', () => { setTimeout(openDonateModal, 220); });
  on('#btnDonate', () => { Sfx.wake(); openDonateModal(); });
  on('#btnChant', () => {
    const i = CHANT_ORDER.indexOf(state.chant.track);
    const next = CHANT_ORDER[(i + 1) % CHANT_ORDER.length];
    Sfx.wake();
    setChant(next, { restart: true });
    toast(next === 'off' ? t('염불을 끄고 산새·바람·계곡물소리만 들려드립니다') : t('염불 트랙 · {label}', { label: isEn() ? (CHANT_TRACKS[next].labelEn || CHANT_TRACKS[next].label) : CHANT_TRACKS[next].label }), 2000);
  });

  // 불전함 시트
  const amtInput = $('#donateAmount');
  if (amtInput) {
    amtInput.addEventListener('input', () => {
      const raw = amtInput.value.replace(/[^0-9]/g, '');
      if (raw !== amtInput.value) amtInput.value = raw;
      if (raw) donateValue = Number(raw);
      paintDonate();
    });
  }
  const dw = $('#donateWish');
  if (dw) dw.addEventListener('input', paintDonate);
  on('#btnPayDonate', requestDonate);

  // 설정 — 성별 · 닉네임 · 염블 음량
  document.querySelectorAll('#setGender .gender-opt').forEach((b) => {
    b.addEventListener('click', () => {
      setProfile({ gender: b.dataset.gender });
      Sfx.uiClick();
      toast(t('캐릭터를 {gender}로 바꾸었습니다', { gender: isEn() ? (GENDER_LABEL_EN[b.dataset.gender] || '') : (GENDER_LABEL[b.dataset.gender] || '') }));
    });
  });
  // (v3.5.3) 첫 화면의 캐릭터·법명 선택은 회원가입 게이트(#authGate · bindAuthGate)로 옮겼다
  on('#setNickDice', () => {
    const presets = isEn() ? NICKNAME_PRESETS_EN : NICKNAME_PRESETS;
    let n = pick(presets);
    if (n === state.profile.nickname) n = pick(presets);
    const tEl = $('#setNick');
    if (tEl) tEl.value = n;
    setProfile({ nickname: n });
    Sfx.woodblock(0.14);
  });
  const snick = $('#setNick');
  if (snick) {
    const commit = () => setProfile({ nickname: snick.value });
    snick.addEventListener('change', commit);
    snick.addEventListener('blur', commit);
  }
  document.querySelectorAll('#chantPicker .chant-opt').forEach((b) => {
    b.addEventListener('click', () => {
      Sfx.wake();
      setChant(b.dataset.track, { restart: true });
      Sfx.uiClick();
    });
  });
  const vol = $('#chantVolume');
  if (vol) {
    vol.addEventListener('input', () => {
      const v = Number(vol.value) / 100;
      state.chant.volume = v;
      Sfx.setChantVolume(v);
      const lbl = $('#chantVolumeLabel');
      if (lbl) lbl.textContent = vol.value;
    });
    vol.addEventListener('change', () => save());
  }

  // 108 염주 (캔버스가 직접 스와이프·탭을 받습니다)
  on('#malaClose', () => closeMala());
  on('#malaReset', () => resetMala(false));
  on('#malaDoneClose', () => { closeMala(); });
  on('#malaDoneAgain', () => resetMala(true));
  on('#malaVibe', () => {
    state.mala.vibe = state.mala.vibe === false;
    save();
    paintVibe();
    if (state.mala.vibe !== false) vibrate(18);
  });
  on('#malaSound', () => {
    state.mala.sound = state.mala.sound === false;
    save();
    Sfx.unlock();
    paintMalaSound();
    // 켤 때는 바로 한 알 소리로 확인시켜 준다
    if (state.mala.sound !== false) Sfx.malaRoll(1, malaStyleKey());
  });
  // 염주 모달 안의 모든 입력(탭 · 스와이프 · 휠)에서 오디오 잠금 해제를 보강
  const mm = $('#malaModal');
  if (mm) {
    const wakeMala = () => { Sfx.unlock(); };
    mm.addEventListener('pointerdown', wakeMala, { passive: true, capture: true });
    mm.addEventListener('pointermove', wakeMala, { passive: true, capture: true });
    mm.addEventListener('touchstart', wakeMala, { passive: true, capture: true });
    mm.addEventListener('click', wakeMala, { passive: true, capture: true });
  }

  /* v3.8.1 — 오디오 깨우기: 스플래시·로그인 화면 터치부터 입장 뒤 첫 터치·이동·버튼까지,
     사용자 제스처가 있을 때마다 컨텍스트를 깨우고 염불·배경음 재생을 이어 준다.
     (저장 세션 자동 입장 · 로그인 요청 뒤 입장 때 브라우저 자동재생 정책으로 멈춘 경우까지 막는다) */
  armAudioGesture();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && introDone) { try { Sfx.wake(); } catch (e) { /* 무시 */ } }
  });
  window.addEventListener('pageshow', () => { if (introDone) { try { Sfx.wake(); } catch (e) { /* 무시 */ } } });
}

let audioGestureArmed = false;
function armAudioGesture() {
  if (audioGestureArmed) return;
  audioGestureArmed = true;
  const EVENTS = ['pointerdown', 'touchstart', 'mousedown', 'click', 'keydown'];
  const audioAllPlaying = () => {
    if (!state.sound) return true;
    const a = Sfx.audioStatus();
    const c = Sfx.chantStatus();
    const m = Sfx.ambienceStatus();
    const chantOk = (state.chant.track === 'off') || c.playing;
    return a.ctxState === 'running' && chantOk && m.playing;
  };
  const onGesture = () => {
    if (!state.sound) return;
    try {
      if (!introDone) { Sfx.unlock(); return; }   // 스플래시·로그인 화면에서 먼저 컨텍스트를 깨 둔다
      Sfx.unlock();
      Sfx.wake();
      if (!state.sound) Sfx.setEnabled(false);
      if (audioAllPlaying()) EVENTS.forEach((ev) => window.removeEventListener(ev, onGesture, true));
    } catch (e) { /* 무시 */ }
  };
  EVENTS.forEach((ev) => window.addEventListener(ev, onGesture, { capture: true, passive: true }));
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
let lastNow = 0, fpsFrames = 0, fpsAcc = 0;
/* v3.14.11 — 정적 그림자 스케줄러: 그림자 맵을 매 프레임 다시 그리지 않는다(그림자 캐스터 900여 개 재렌더 → 큰 GPU 비용).
   이동 중에는 0.15초 간격으로, 멈춰 있으면 0회, 시간대·화질·연출이 바뀔 때만 갱신한다. */
let shadowKey = '', shadowAt = 0, shadowPX = 0, shadowPZ = 0, shadowPR = 0, shadowInit = false;
function updateShadowSchedule(now) {
  if (!renderer || !renderer.shadowMap || !renderer.shadowMap.enabled) { shadowInit = false; return; }
  let dirty = false;
  const key = world && world.time ? world.time.state.key : '';
  const inBox = player.x > -32 && player.x < 32 && player.z > -40 && player.z < 26;   // 태양 그림자 카메라(±30m) 범위
  if (!shadowInit || key !== shadowKey) {
    dirty = true; shadowInit = true; shadowKey = key;
    shadowPX = player.x; shadowPZ = player.z; shadowPR = player.rot; shadowAt = now;
  } else if (boost > 0) {
    dirty = true; shadowPX = player.x; shadowPZ = player.z; shadowPR = player.rot; shadowAt = now;
  } else if (inBox) {
    const moved = Math.abs(player.x - shadowPX) + Math.abs(player.z - shadowPZ) > 0.03
      || Math.abs(player.rot - shadowPR) > 0.04 || (monk && monk.busy) || sceneShow.active || !!sceneShow.returning;
    if (moved && now - shadowAt >= 150) { dirty = true; shadowAt = now; shadowPX = player.x; shadowPZ = player.z; shadowPR = player.rot; }
  }
  if (dirty) renderer.shadowMap.needsUpdate = true;
}
function frame(nowMs) {
  requestAnimationFrame(frame);
  const now = nowMs / 1000;
  if (!lastNow) lastNow = now;
  let dt = now - lastNow;
  lastNow = now;
  const rawDt = Math.min(1, dt);
  if (dt > 0.1) dt = 0.1;
  if (dt <= 0) dt = 0.0001;
  if (fxHold) dt = 0.0001;   // v3.16.1 검증용 — 지정한 순간에 장면(아바타 · 이벤트 · 카메라)을 멈춘다
  __temple.frame += 1;

  // v3.14.10 — 모달(108염주 · 불전함 · 공양품점 · 설정 · 법문 · 12지신 등)이 화면을 덮으면
  //   배경 3D 씬 렌더와 월드 애니메이션을 멈춘다(CPU/GPU·발열·배터리 절약 → 모달·염주가 훨씬 부드러움).
  //   닫히는 순간 다음 프레임부터 그대로 이어서 그린다(elapsed 를 멈춰 두어 애니메이션이 건너뛰지 않음).
  const modalOpen = introDone && isModalOpen();
  MENU_OPEN = modalOpen;
  if (modalOpen) {
    if (!qual.paused) { qual.paused = true; hideLabelsForModal(); }
    if (live) live.update(dt, elapsed);
    return;
  }
  if (qual.paused) qual.paused = false;

  elapsed += dt;

  if (bellCd > 0) bellCd -= dt;

  updatePlayer(dt);
  // v3.17.0 — 좌표 안전망: 어떤 이유로든 플레이어 좌표가 NaN/무한대가 되면 제자리(첫 마당)로 되돌린다
  if (!Number.isFinite(player.x + player.y + player.z + player.rot)) {
    player.x = 0; player.z = 4.2; player.rot = 0; player.y = groundHeightAt(0, 4.2); glGuard.sanitized += 1;
  } else if (!Number.isFinite(player.y)) { player.y = groundHeightAt(player.x, player.z); glGuard.sanitized += 1; }
  if (monk) monk.update(dt, elapsed, player.speed);
  if (devotees) devotees.update(elapsed, dt);
  if (live) live.update(dt, elapsed);
  if (monk && !monk.busy) {
    const bb = $('#btnBow');
    if (bb && bb.classList.contains('is-stop')) { setBowButton(false); releaseBowSeat(); }
  }
  if (world) {
    world.update(elapsed, dt, camera);
    // v3.12.0: 하늘·안개·노출을 시간대(낮·노을·밤)에 맞춰 (v3.16.0 — 기후 보정값 포함)
    if (scene.fog && world.time) {
      const ts = world.time.state;
      scene.fog.color.set(ts.fog.color); scene.fog.near = ts.fog.near; scene.fog.far = ts.fog.far;
      scene.environmentIntensity = 0.42 * (ts.env != null ? ts.env : 1);
    }
    // v3.16.0: 기후 배지·빗소리 동기화 (자동 순환으로 기후가 바뀌면 배지도 따라 바뀐다)
    if (world.weather) {
      const ws = world.weather.state;
      if (ws.cur !== lastWeatherCur) paintWeatherBadge();
      if (Math.abs(ws.weights.rain - lastRainSound) > 0.02) {
        lastRainSound = ws.weights.rain;
        try { Sfx.setRain(lastRainSound); } catch (e) { /* 무시 */ }
      }
    }
    // v3.16.1: 소원 연등이 천장 자리에 닿는 순간의 풍경 소리 (은은한 차임 + 맑은 종)
    if (world.lanterns && world.lanterns.event) {
      const le = world.lanterns.event();
      if (le.arrivals !== lastLanternArrivals) {
        lastLanternArrivals = le.arrivals;
        sSfx(() => { Sfx.chime(0.16); Sfx.bowl(0.07, 659.25, true); });
        vibrate([12, 24, 12]);
      }
    }
    // v3.17.0: 7일 소원등 완성 승천 연출이 끝나면 약속된 다음 화면(소원 성취 부적 카드)을 연다
    if (wishAscend && wishAscend.active) {
      const sk = world.lanterns && world.lanterns.sky ? world.lanterns.sky() : null;
      if (!sk || !sk.active) { const done = wishAscend.resolve; wishAscend = null; if (done) done({ ok: true }); }
    }
    // 스포트라이트 부스트 (새 연등/촛불·불전 강조)
    if (boost > 0) {
      boost = Math.max(0, boost - dt * 0.42);
      const b = Math.sin(Math.min(1, boost) * Math.PI * 0.5);
      world.lights.lanternLight.intensity = 10 + b * 26;
      world.lights.hallLight.intensity = 26 + b * 16;
    }
  }
  updateCamera(dt);
  // v3.17.0 — 카메라 좌표 안전망 (NaN 이면 화면이 통째로 사라진다)
  if (!Number.isFinite(camera.position.x + camera.position.y + camera.position.z) || !Number.isFinite(cam.target.x + cam.target.y + cam.target.z)) {
    cam.target.set(player.x, player.y + 1.45, player.z);
    camera.position.set(player.x + 4.5, player.y + 3.2, player.z + 4.5);
    camera.lookAt(cam.target); glGuard.sanitized += 1;
  }
  updateNameLabels();
  if (qual.devLod >= 2) applyDevoteeLod(false);

  // 도반의 합장 인사 토스트
  if (introDone && devotees) {
    devoteeToastAt -= dt;
    if (devoteeToastAt <= 0) {
      devoteeToastAt = 20 + Math.random() * 16;
      const nm = devotees.pickGreeter();
      if (nm) toast(t(pickLoc(DEVOTEE_GREETINGS, DEVOTEE_GREETINGS_EN), { name: t(nm) }), 3000);
    }
  }

  promptTimer += dt;
  if (promptTimer > 0.12) { promptTimer = 0; updatePrompt(); updateShopProximity(); }

  // v3.14.10 — 꺼진 라이트(야간등·보조등)는 셰이더에서 제외
  syncLightVisibility();
  updateShadowSchedule(performance.now());
  renderer.render(scene, camera);
  // v3.17.0 — 컨텍스트 복구 뒤 실제로 그려졌는지 같은 틱에서 픽셀을 읽어 확인한다
  //   (preserveDrawingBuffer=false 라서 render 직후에만 읽힌다)
  if (glGuard.verifyArmed) {
    glGuard.verifyLeft -= 1;
    if (glGuard.verifyLeft <= 0) {
      glGuard.verifyArmed = false;
      let ok = false;
      try {
        const gl = renderer.getContext();
        if (gl && !gl.isContextLost()) {
          const px = new Uint8Array(4);
          const bw = gl.drawingBufferWidth, bh = gl.drawingBufferHeight;
          gl.readPixels(Math.max(0, (bw >> 1) - 8), Math.max(0, (bh >> 1) - 8), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          ok = (px[0] + px[1] + px[2] + px[3]) > 0;
        }
      } catch (e) { ok = false; }
      glGuard.lastRecoverOk = ok;
      if (ok) {
        glGuard.verifyFails = 0;
        clearTimeout(glGuard.checkTimer); clearTimeout(glGuard.t1); clearTimeout(glGuard.t2); clearTimeout(glGuard.t3);
        glGuard.lost = false;
        setGlVeil(null);
        try { toast((tr() && tr().gl && tr().gl.reconnected) || '화면이 다시 연결되었습니다', 2200); } catch (e) { /* 무시 */ }
      } else {
        glGuard.verifyFails += 1;
        if (glGuard.verifyFails <= 4) armGlVerify(3);
        else tryAutoReloadGl();
      }
    }
  }

  // v3.14.10 — 적응형 화질: 30프레임 평균 fps 가 26 미만이면 화질 단계를 한 단계 내린다(최대 3단계까지)
  if (qual.auto && !window.__holdQuality && introDone) {
    fpsFrames++; fpsAcc += rawDt;
    if (fpsFrames >= 30) {
      const fps = fpsFrames / Math.max(0.001, fpsAcc);
      __temple.measuredFps = Math.round(fps);
      qual.fps = Math.round(fps);
      fpsFrames = 0; fpsAcc = 0;
      const nowP = performance.now();
      if (fps < 26 && qual.tier < Q_TIERS - 1 && nowP - qual.lastDrop > 2500) {
        qual.drops += 1; qual.lastDrop = nowP; qual.holds = 0;
        applyQuality(qual.tier + 1, 'slow ' + Math.round(fps) + 'fps');
      } else if (fps > 52 && qual.tier > qual.floor && nowP - qual.lastDrop > 20000) {
        qual.holds += 1;
        if (qual.holds >= 4) { qual.holds = 0; qual.lastDrop = nowP - 8000; applyQuality(qual.tier - 1, 'fast ' + Math.round(fps) + 'fps'); }
      } else {
        qual.holds = 0;
      }
    }
  }
}

/* ───────────── 시작 ───────────── */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

// 메뉴(모달) 열림 상태는 openModal/closeModal 과 메인 루프(frame)가 즉시 갱신한다
