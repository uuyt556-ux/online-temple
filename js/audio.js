/* ============================================================
   온라인 사찰 — 사운드 (Web Audio API 합성 · 외부 MP3 없음)
   바람 · 계곡 물소리 · 은은한 염불 화음 · 풍경 · 목탁 · 범종
   ============================================================ */

export const Sfx = (() => {
  let ctx = null, master = null;
  let amb = null;
  let enabled = true;
  let chimeTimer = null;
  let bellTimer = null;
  let noiseCache = {};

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
    if (noiseCache['brown' + sec]) return noiseCache['brown' + sec];
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    }
    noiseCache['brown' + sec] = buf;
    return buf;
  }

  function whiteNoise(sec) {
    if (noiseCache['white' + sec]) return noiseCache['white' + sec];
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noiseCache['white' + sec] = buf;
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

  /* 맑은 종소리 (합장·공양) */
  function bowl(vol = 0.12, base = 523) {
    if (!ctx || !enabled) return;
    resume();
    const t = ctx.currentTime + 0.01;
    [1, 2.0, 2.76, 4.1].forEach((p, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * p;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol / (i * 1.4 + 1), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8 + i);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 4.2);
    });
  }

  /* 은은한 상승 아르페지오 (연등·촛불 공양 직후) */
  function sparkle(vol = 0.1) {
    if (!ctx || !enabled) return;
    resume();
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
    notes.forEach((f, i) => {
      const t = ctx.currentTime + 0.06 + i * 0.085;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol / (i * 0.35 + 1), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 1.6);
    });
  }

  /* 범종 — 깊고 긴 울림 */
  function bell(vol = 0.32) {
    if (!ctx || !enabled) return;
    resume();
    const t = ctx.currentTime + 0.01;
    const base = 98;
    const partials = [1, 1.5, 2.02, 2.67, 3.33, 4.2];
    partials.forEach((p, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * p * (1 + (Math.random() - 0.5) * 0.004);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol / (i * 1.25 + 1), t + 0.03 + i * 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 6.0 - i * 0.5);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 6.4);
    });
    const src = ctx.createBufferSource();
    src.buffer = whiteNoise(0.08);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 700;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    src.connect(lp); lp.connect(ng); ng.connect(master);
    src.start(t);
  }

  /* 큰절 내려앉는 소리 (목탁 + 낮은 울림) */
  function bowStep(n = 1) {
    if (!ctx || !enabled) return;
    woodblock(0.46);
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.25);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.45);
    if (n >= 3) bowl(0.08, 392);
  }

  /* 염주알 "톡" */
  function malaTick(progress = 1) {
    if (!ctx || !enabled) return;
    resume();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    const base = 1000 + Math.min(1, progress / 108) * 380;
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.45, t + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.12);
  }

  function flame(vol = 0.07) {
    if (!ctx || !enabled) return;
    resume();
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = whiteNoise(0.5);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.exponentialRampToValueAtTime(1600, t + 0.35);
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t); src.stop(t + 0.55);
  }

  function hapjang() {
    chime(0.13);
    bowl(0.09, 440);
  }
  function lanternPlaced() {
    sparkle(0.11);
    chime(0.1);
  }
  function candlePlaced() {
    flame(0.08);
    bowl(0.09, 587.33);
  }
  function malaComplete() {
    sparkle(0.12);
    bowl(0.14, 523.25);
    chime(0.12);
  }
  function uiClick() {
    woodblock(0.1);
  }

  /* ── 배경음 : 바람 · 물소리 · 은은한 염불 화음 ── */
  function startAmbient() {
    if (!ctx || amb || !enabled) return;
    const t = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.connect(master);
    bus.gain.linearRampToValueAtTime(1, t + 3.5);

    // 바람
    const wind = ctx.createBufferSource();
    wind.buffer = brownNoise(5); wind.loop = true;
    const wlp = ctx.createBiquadFilter();
    wlp.type = 'lowpass'; wlp.frequency.value = 420; wlp.Q.value = 0.6;
    const wg = ctx.createGain();
    wg.gain.value = 0.11;
    wind.connect(wlp); wlp.connect(wg); wg.connect(bus);
    wind.start();
    const wlfo = ctx.createOscillator(); wlfo.frequency.value = 0.07;
    const wlg = ctx.createGain(); wlg.gain.value = 0.045;
    wlfo.connect(wlg); wlg.connect(wg.gain); wlfo.start();

    // 계곡 물소리
    const water = ctx.createBufferSource();
    water.buffer = whiteNoise(4); water.loop = true;
    const wbp = ctx.createBiquadFilter();
    wbp.type = 'bandpass'; wbp.frequency.value = 780; wbp.Q.value = 0.55;
    const waterG = ctx.createGain();
    waterG.gain.value = 0.016;
    water.connect(wbp); wbp.connect(waterG); waterG.connect(bus);
    water.start();
    const waLfo = ctx.createOscillator(); waLfo.frequency.value = 0.13;
    const waLg = ctx.createGain(); waLg.gain.value = 0.007;
    waLfo.connect(waLg); waLg.connect(waterG.gain); waLfo.start();

    // 은은한 염불 화음 (낮은 패드)
    const padNotes = [146.83, 220.0, 293.66, 349.23];
    const padGains = [0.026, 0.017, 0.012, 0.007];
    const padNodes = [];
    const padBus = ctx.createGain();
    padBus.gain.value = 0.6;
    const padLp = ctx.createBiquadFilter();
    padLp.type = 'lowpass'; padLp.frequency.value = 640;
    padBus.connect(padLp); padLp.connect(bus);
    padNotes.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = padGains[i];
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.1 + i * 0.035;
      const lg = ctx.createGain();
      lg.gain.value = padGains[i] * 0.55;
      lfo.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(padBus);
      o.start(); lfo.start();
      padNodes.push(o, lfo);
    });

    amb = { bus, srcs: [wind, wlfo, water, waLfo, ...padNodes] };
    scheduleChime();
    scheduleBell();
  }

  function stopAmbient() {
    if (!amb) return;
    try {
      amb.bus.gain.cancelScheduledValues(ctx.currentTime);
      amb.bus.gain.setValueAtTime(amb.bus.gain.value, ctx.currentTime);
      amb.bus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      const a = amb;
      setTimeout(() => { a.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* 무시 */ } }); }, 700);
    } catch (e) { /* 무시 */ }
    amb = null;
    clearTimeout(chimeTimer);
    clearTimeout(bellTimer);
  }

  function scheduleChime() {
    clearTimeout(chimeTimer);
    chimeTimer = setTimeout(() => {
      if (enabled && amb) { chime(0.085); scheduleChime(); }
    }, 9000 + Math.random() * 11000);
  }
  function scheduleBell() {
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => {
      if (enabled && amb) { bell(0.05); scheduleBell(); }
    }, 42000 + Math.random() * 35000);
  }

  function setEnabled(on) {
    enabled = !!on;
    if (ctx) {
      resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(enabled ? 1 : 0, ctx.currentTime + 0.25);
      if (enabled) startAmbient(); else stopAmbient();
    }
    chantApplyVolume();
  }

  function wake() {
    if (!init()) return;
    resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(enabled ? 1 : 0, ctx.currentTime + 0.4);
    if (enabled) startAmbient();
    chantApplyVolume();
  }

  /* ── 실제 스님 염불 (MP3 · 반야심경 / 천수경) ── */
  const chant = { track: 'banya', volume: 0.55, on: true, playing: false, ready: false };
  let chantEl = null;
  let chantFade = null;
  const CHANT_SRC = {
    banya: './assets/audio/banya.mp3',
    cheonsu: './assets/audio/cheonsu.mp3'
  };

  function chantElement() {
    if (chantEl) return chantEl;
    try {
      chantEl = new Audio();
      chantEl.loop = true;
      chantEl.preload = 'auto';
      chantEl.playsInline = true;
      chantEl.volume = 0;
      chantEl.addEventListener('error', () => { chant.ready = false; });
      chantEl.addEventListener('canplaythrough', () => { chant.ready = true; });
    } catch (e) { chantEl = null; }
    return chantEl;
  }

  function chantTarget() {
    if (!enabled || !chant.on || chant.track === 'off') return 0;
    return Math.max(0, Math.min(1, chant.volume)) * 0.85;
  }

  function chantApplyVolume(fade = true) {
    const el = chantElement();
    if (!el) return;
    const target = chantTarget();
    clearInterval(chantFade);
    if (!fade) { el.volume = target; return; }
    chantFade = setInterval(() => {
      const v = el.volume;
      const d = target - v;
      if (Math.abs(d) < 0.012) {
        el.volume = target;
        clearInterval(chantFade);
        if (target === 0 && !el.paused) el.pause();
        return;
      }
      el.volume = Math.max(0, Math.min(1, v + d * 0.22));
    }, 70);
  }

  // 상대경로 → 절대경로 (Service Worker · 하위 경로 배포에도 안전하게)
  function absUrl(src) {
    try { return new URL(src, location.href).href; } catch (e) { return src; }
  }

  function chantPlay() {
    const el = chantElement();
    if (!el || chantTrack() === 'off' || chantTarget() <= 0.001) return;
    const p = el.play();
    if (p && p.catch) p.catch(() => { /* 사용자 제스처 전에는 조용히 대기 */ });
  }

  function chantTrack() { return chant.track; }

  function chantLoad(restart = false) {
    const el = chantElement();
    if (!el) return;
    const src = CHANT_SRC[chant.track];
    if (!src) return;
    const want = absUrl(src);
    if (el.src !== want) {
      el.src = want;
      el.load();
    } else if (restart) {
      try { el.currentTime = 0; } catch (e) { /* 무시 */ }
    }
    chantPlay();
    chantApplyVolume();
  }

  function setChantTrack(key, opts = {}) {
    chant.track = key === 'cheonsu' ? 'cheonsu' : (key === 'off' ? 'off' : 'banya');
    chant.on = chant.track !== 'off';
    const el = chantElement();
    if (!el) return;
    if (chant.track === 'off') { chantApplyVolume(); return; }
    chantLoad(!!opts.restart);
  }

  function setChantVolume(v) {
    chant.volume = Math.max(0, Math.min(1, Number(v) || 0));
    chantApplyVolume();
  }

  function startChant() {
    chant.on = chant.track !== 'off';
    if (chant.track === 'off') { chantApplyVolume(); return; }
    chantLoad(false);
  }

  function stopChant() {
    const el = chantElement();
    if (!el) return;
    clearInterval(chantFade);
    el.pause();
    el.volume = 0;
  }

  function chantStatus() {
    const el = chantElement();
    return {
      track: chant.track,
      volume: chant.volume,
      playing: !!(el && !el.paused),
      currentTime: el ? Number(el.currentTime.toFixed(1)) : 0,
      duration: el && isFinite(el.duration) ? Number(el.duration.toFixed(1)) : 0,
      readyState: el ? el.readyState : 0,
      src: el ? el.currentSrc || el.src : ''
    };
  }

  return {
    woodblock, chime, bowl, bell, sparkle, bowStep, malaTick, flame,
    hapjang, lanternPlaced, candlePlaced, malaComplete, uiClick,
    setEnabled, wake,
    setChantTrack, setChantVolume, startChant, stopChant, chantStatus,
    chant,
    get ready() { return !!ctx; }
  };
})();
