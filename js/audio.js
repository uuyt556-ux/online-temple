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
  let birdTimer = null;
  let birdCount = 0;
  let ambFade = null;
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

  /* 염주알 "톡" — 나무 / 옥·보석 */
  function malaTick(progress = 1) {
    malaRoll(progress, 'wood');
  }

  /* 실제 염주알이 부딪히며 넘어가는 소리
     마찰 "사락"(노이즈 버스트) + 나무 몸통 공명(오실레이터) + 미세 피치 랜덤화 */
  function malaRoll(progress = 1, material = 'wood') {
    if (!ctx || !enabled) return;
    resume();
    const t = ctx.currentTime;
    const stone = material === 'stone' || material === 'gem';
    const rnd = (a, b) => a + Math.random() * (b - a);

    /* 1) 구슬끼리 스치는 마찰음 */
    const src = ctx.createBufferSource();
    src.buffer = whiteNoise(0.12);
    src.playbackRate.value = rnd(0.9, 1.15);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(stone ? rnd(3200, 4200) : rnd(1900, 2600), t);
    bp.frequency.exponentialRampToValueAtTime(stone ? 2500 : 1250, t + 0.055);
    bp.Q.value = stone ? 1.5 : 1.0;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = stone ? 900 : 480;
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.linearRampToValueAtTime(stone ? 0.075 : 0.062, t + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + (stone ? 0.085 : 0.06));
    src.connect(bp); bp.connect(hp); hp.connect(g1); g1.connect(master);
    src.start(t); src.stop(t + 0.14);

    /* 2) 알 몸통의 맑은 울림 */
    const base = stone ? rnd(1150, 1320) : rnd(540, 640);
    const partials = stone
      ? [[1, 0.12, 0.20], [1.71, 0.075, 0.16], [2.63, 0.05, 0.13], [3.92, 0.032, 0.10]]
      : [[1, 0.15, 0.115], [1.63, 0.07, 0.075], [2.41, 0.042, 0.055]];
    partials.forEach(([p, amp, dur]) => {
      const o = ctx.createOscillator();
      o.type = stone ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(base * p, t);
      o.frequency.exponentialRampToValueAtTime(base * p * 0.94, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    });

    /* 3) 목재 특유의 무게감 (짧은 저음) */
    if (!stone) {
      const lo = ctx.createOscillator();
      lo.type = 'sine';
      lo.frequency.setValueAtTime(rnd(190, 235), t);
      lo.frequency.exponentialRampToValueAtTime(120, t + 0.07);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0.0001, t);
      lg.gain.linearRampToValueAtTime(0.075, t + 0.004);
      lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      lo.connect(lg); lg.connect(master);
      lo.start(t); lo.stop(t + 0.11);
    }

    /* 4) 살짝 뒤따르는 두 번째 접촉음 (진짜 염주 느낌) */
    if (Math.random() < 0.5) {
      const d = t + rnd(0.012, 0.03);
      const s2 = ctx.createBufferSource();
      s2.buffer = whiteNoise(0.05);
      const b2 = ctx.createBiquadFilter();
      b2.type = 'bandpass';
      b2.frequency.value = stone ? rnd(2600, 3400) : rnd(1400, 2000);
      b2.Q.value = 1.2;
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, d);
      g2.gain.linearRampToValueAtTime(0.028, d + 0.003);
      g2.gain.exponentialRampToValueAtTime(0.0001, d + 0.035);
      s2.connect(b2); b2.connect(g2); g2.connect(master);
      s2.start(d); s2.stop(d + 0.06);
    }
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
    // 맑은 싱잉볼 + 목탁 한 번
    bowl(0.16, 392);
    chime(0.13);
    sparkle(0.11);
    woodblock(0.2);
    setTimeout(() => { try { bowl(0.09, 523.25); } catch (e) { /* 무시 */ } }, 180);
  }
  function uiClick() {
    woodblock(0.1);
  }

  /* ── 산새 지저귐 (Web Audio 합성) ── */
  function chirpNote(t0, f0, f1, dur, vol, pan, lp) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(120, f1), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = lp || 7200;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = pan; o.connect(g); g.connect(filt); filt.connect(p); p.connect(master); }
    else { o.connect(g); g.connect(filt); filt.connect(master); }
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  /* 한 마리 새의 한 소절 — 종류별로 음형이 다르다 */
  function birdCall(kind, vol, pan, far) {
    birdCount++;
    const t = ctx.currentTime + 0.02;
    const lp = far ? 3600 + Math.random() * 900 : 8200;
    const v = vol * (far ? 0.75 : 1);
    if (kind === 'tit') {
      // 박새 — 또렷한 두 음
      chirpNote(t, 4100, 3600, 0.10, v, pan, lp);
      chirpNote(t + 0.15, 4300, 3750, 0.12, v * 0.9, pan, lp);
    } else if (kind === 'bulbul') {
      // 직박구리 — 빠른 지저귐
      const n = 4 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        chirpNote(t + i * 0.085, 2600 + Math.random() * 900, 2200 + Math.random() * 600, 0.07, v * 0.8, pan, lp);
      }
    } else if (kind === 'cuckoo') {
      // 뻐꾸기 — 멀리서 두 음
      chirpNote(t, 780, 760, 0.28, v * 0.55, pan, 2400);
      chirpNote(t + 0.42, 620, 600, 0.32, v * 0.5, pan, 2200);
    } else if (kind === 'sparrow') {
      // 참새 — 짧은 여러 마디
      const n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        chirpNote(t + i * 0.13, 5200 + Math.random() * 700, 4400 + Math.random() * 600, 0.06, v * 0.7, pan, lp);
      }
    } else {
      // 지빠귀 — 길게 흘리는 소리
      chirpNote(t, 3000, 3900, 0.16, v * 0.85, pan, lp);
      chirpNote(t + 0.24, 3900, 3100, 0.2, v * 0.8, pan, lp);
      chirpNote(t + 0.5, 3300, 4200, 0.14, v * 0.7, pan, lp);
    }
  }

  const BIRD_KINDS = ['tit', 'bulbul', 'sparrow', 'thrush', 'cuckoo'];
  function scheduleBirds() {
    clearTimeout(birdTimer);
    const wait = 1700 + Math.random() * 3600;
    birdTimer = setTimeout(() => {
      if (enabled && amb && ctx) {
        const kind = BIRD_KINDS[Math.floor(Math.random() * BIRD_KINDS.length)];
        const far = Math.random() < 0.35;
        birdCall(kind, 0.05 + Math.random() * 0.05, (Math.random() - 0.5) * 1.6, far);
        // 가끔 두세 마리가 잇따라
        if (Math.random() < 0.45) {
          setTimeout(() => {
            if (enabled && amb) {
              birdCall(BIRD_KINDS[Math.floor(Math.random() * BIRD_KINDS.length)],
                0.035 + Math.random() * 0.04, (Math.random() - 0.5) * 1.7, Math.random() < 0.5);
            }
          }, 420 + Math.random() * 900);
        }
      }
      if (amb) scheduleBirds();
    }, wait);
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
    wg.gain.value = 0.055;
    wind.connect(wlp); wlp.connect(wg); wg.connect(bus);
    wind.start();
    const wlfo = ctx.createOscillator(); wlfo.frequency.value = 0.07;
    const wlg = ctx.createGain(); wlg.gain.value = 0.028;
    wlfo.connect(wlg); wlg.connect(wg.gain); wlfo.start();

    // 계곡 물소리
    const water = ctx.createBufferSource();
    water.buffer = whiteNoise(4); water.loop = true;
    const wbp = ctx.createBiquadFilter();
    wbp.type = 'bandpass'; wbp.frequency.value = 780; wbp.Q.value = 0.55;
    const waterG = ctx.createGain();
    waterG.gain.value = 0.008;
    water.connect(wbp); wbp.connect(waterG); waterG.connect(bus);
    water.start();
    const waLfo = ctx.createOscillator(); waLfo.frequency.value = 0.13;
    const waLg = ctx.createGain(); waLg.gain.value = 0.004;
    waLfo.connect(waLg); waLg.connect(waterG.gain); waLfo.start();

    // 은은한 염불 화음 (낮은 패드)
    const padNotes = [146.83, 220.0, 293.66, 349.23];
    const padGains = [0.014, 0.009, 0.006, 0.004];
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
    startAmbienceTrack();
    scheduleChime();
    scheduleBell();
    scheduleBirds();
  }

  function stopAmbient() {
    if (!amb) { stopAmbienceTrack(); return; }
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
    clearTimeout(birdTimer);
    stopAmbienceTrack();
  }

  /* ── 산사 앰비언스 음원 (산새 · 산바람 · 계곡물 · 풍경) ── */
  let ambEl = null;
  const AMBIENCE_SRC = './assets/audio/temple-ambience.mp3?v=3.1.0';
  const AMBIENCE_VOL = 0.42;

  function ambienceElement() {
    if (ambEl) return ambEl;
    try {
      ambEl = new Audio();
      ambEl.loop = true;
      ambEl.preload = 'auto';
      ambEl.playsInline = true;
      ambEl.volume = 0;
      ambEl.src = absUrl(AMBIENCE_SRC);
    } catch (e) { ambEl = null; }
    return ambEl;
  }

  function startAmbienceTrack() {
    const el = ambienceElement();
    if (!el || !enabled) return;
    const p = el.play();
    if (p && p.catch) p.catch(() => { /* 사용자 제스처 전에는 조용히 대기 */ });
    let v = el.volume;
    clearInterval(ambFade);
    ambFade = setInterval(() => {
      v += (AMBIENCE_VOL - v) * 0.18;
      el.volume = Math.max(0, Math.min(1, v));
      if (Math.abs(AMBIENCE_VOL - v) < 0.01) { el.volume = AMBIENCE_VOL; clearInterval(ambFade); }
    }, 120);
  }

  function stopAmbienceTrack() {
    const el = ambienceElement();
    if (!el) return;
    clearInterval(ambFade);
    let v = el.volume;
    ambFade = setInterval(() => {
      v -= 0.06;
      if (v <= 0 || !enabled) {
        el.volume = 0;
        el.pause();
        clearInterval(ambFade);
        return;
      }
      el.volume = Math.max(0, Math.min(1, v));
    }, 70);
  }

  function ambienceStatus() {
    const el = ambienceElement();
    return {
      playing: !!(el && !el.paused),
      volume: el ? Number(el.volume.toFixed(2)) : 0,
      readyState: el ? el.readyState : 0,
      birds: birdCount,
      src: el ? (el.currentSrc || el.src) : ''
    };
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
      if (enabled) startAmbienceTrack();
    }
    chantApplyVolume();
  }

  function wake() {
    if (!init()) return;
    resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(enabled ? 1 : 0, ctx.currentTime + 0.4);
    if (enabled) { startAmbient(); startAmbienceTrack(); }
    chantApplyVolume();
  }

  /* ── 실제 스님 염불 (MP3 · 반야심경 / 산사 염불) ──
     출처: 「염불소리1」 김용배 CC BY 4.0 · 「산_내변산 실상사_염불과 목탁, 새와 매미」
     (재)전주정보문화산업진흥원 공공누리 제1유형 · 한국저작권위원회 공유마당 (assets/audio/CREDITS.md) */
  const chant = { track: 'banya', volume: 0.5, on: true, playing: false, ready: false };
  let chantEl = null;
  let chantFade = null;
  const CHANT_SRC = {
    banya: './assets/audio/banya.mp3?v=3.2.0',
    cheonsu: './assets/audio/cheonsu.mp3?v=3.2.0'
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
    woodblock, chime, bowl, bell, sparkle, bowStep, malaTick, malaRoll, flame,
    hapjang, lanternPlaced, candlePlaced, malaComplete, uiClick,
    setEnabled, wake,
    setChantTrack, setChantVolume, startChant, stopChant, chantStatus, ambienceStatus,
    chant,
    get ready() { return !!ctx; }
  };
})();
