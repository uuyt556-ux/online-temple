/* ============================================================
   온라인 사찰 — 사운드 (Web Audio API 합성 · 외부 MP3 없음)
   바람 · 계곡 물소리 · 은은한 염불 화음 · 풍경 · 목탁 · 범종
   ============================================================ */

export const Sfx = (() => {
  let ctx = null, master = null;
  let fx = null;                 // 염주 효과음 전용 버스 (배경 염불·산새 소리와 독립 · v3.3.3)
  let fxLimited = false;         // fx 버스 뒤에 리미터가 붙었는지
  let fxAnalyser = null;         // 실제로 소리가 나오는지 레벨 확인용 (검증)
  let fxPeak = 0, fxPeakAt = 0;
  let unlocked = false;          // 모바일 오디오 잠금 해제용 무음 버퍼를 한 번 재생했는지
  let ambWanted = false;         // v3.8.1: 배경 앰비언스 MP3 가 재생 중이어야 하는지 (자동재생 차단 후 재시도용)
  let chantWanted = false;       // v3.8.1: 염불 MP3 가 재생 중이어야 하는지 (자동재생 차단 후 재시도용)
  let malaOn = true;             // 염주 소리 켜짐/꺼짐 (배경음과 별개 토글)
  let malaRolls = 0;             // 실제로 재생한 염주 소리 횟수 (검증용)
  let malaLastAt = -1;
  let amb = null;
  let enabled = true;
  let chimeTimer = null;
  let bellTimer = null;
  let birdTimer = null;
  let birdCount = 0;
  let ambFade = null;
  let noiseCache = {};
  /* v3.16.0 — 기후 빗소리: 비 기후 가중치(0~1)에 따라 은은하게 깔리는 Web Audio 노이즈 합성 */
  let rain = null;             // { g, srcs }
  let rainLevel = 0;           // 목표 세기(0~1) — 사용자 제스처 전에는 여기에만 기억해 둔다
  const RAIN_VOL = 0.20;       // 빗소리 출력 배율 (배경음 bus 안 → BGM_SCALE 0.45 가 함께 걸린다)

  /* ── v3.4.2: 배경음(BGM) 출력 배율 ──
     배경 앰비언스 MP3 · 합성 바람/물소리/화음 패드 · 산새 · 풍경 소리가 염불소리를 덮지 않고
     은은한 배경으로만 깔리도록 출력 단에서 45% 로 낮춘다.
     localStorage에는 염불 음량(chant.volume)만 저장되므로, 저장된 기본값이 있는 기존 이용자에게도
     이 배율이 그대로 적용된다. */
  const BGM_SCALE = 0.45;

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      /* 염주 소리 전용 버스: master(배경음·일반 효과음)와 따로 나가므로
         사용자가 배경음을 꺼 두어도 염주 소리는 그대로 들린다. */
      fx = ctx.createGain();
      fx.gain.value = 1.0;
      try {
        const lim = ctx.createDynamicsCompressor();
        lim.threshold.value = -4;
        lim.knee.value = 3;
        lim.ratio.value = 16;
        lim.attack.value = 0.001;
        lim.release.value = 0.1;
        fx.connect(lim);
        try {
          fxAnalyser = ctx.createAnalyser();
          fxAnalyser.fftSize = 1024;
          lim.connect(fxAnalyser);
          fxAnalyser.connect(ctx.destination);
        } catch (e2) { lim.connect(ctx.destination); }
        fxLimited = true;
      } catch (e) {
        fx.connect(ctx.destination);
        fxLimited = false;
      }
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
    if (!ctx) return;
    if (ctx.state !== 'running') {
      try { ctx.resume(); } catch (e) { /* 무시 */ }
    }
  }

  /* 모바일 브라우저(삼성 인터넷 · Android Chrome · iOS)는 '사용자 제스처' 안에서
     AudioContext 가 running 이어야 소리가 난다. pointerdown · touchstart · click 핸들러에서
     곧바로 이 함수를 불러 컨텍스트를 깨우고(무음 버퍼 1틱 재생) 잠금을 풀어 준다. */
  function unlock() {
    if (!init()) return false;
    resume();
    if (!unlocked) {
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        unlocked = true;
      } catch (e) { /* 무시 */ }
    }
    /* v3.8.1 — 자동 로그인(저장 세션)이나 로그인 요청이 끝난 뒤에 입장하면
       브라우저 자동재생 정책 때문에 염불·배경음 MP3 의 play() 가 거부되어 멈춰 있을 수 있다.
       사용자 제스처 안에서 불리는 이 함수가 그때마다 멈춰 있는 미디어를 다시 이어 재생한다. */
    mediaKick();
    return ctx.state === 'running';
  }

  /* 차단되어 멈춰 있는 염불 · 배경 앰비언스 MP3 를 이어 재생 (이미 재생 중이면 아무 일도 않는다) */
  function mediaKick() {
    if (!ctx) return;
    if (!enabled) return;
    try {
      if (ambWanted) {
        const a = ambienceElement();
        if (a && a.paused) startAmbienceTrack();
      }
    } catch (e) { /* 무시 */ }
    try {
      if (chantWanted && chant.on && chantTrack() !== 'off' && chantTarget() > 0.001) {
        const c = chantElement();
        if (c && c.paused) chantLoad(false);
      }
    } catch (e) { /* 무시 */ }
  }

  /* 일반 효과음은 enabled(전체 소리) · forceFx(염주 소리)는 malaOn(염주 소리)으로 문을 연다 */
  function busFor(forceFx) {
    if (!ctx) return null;
    if (forceFx) return malaOn ? (fx || master) : null;
    return enabled ? master : null;
  }

  /* 목탁 "똑" */
  function woodblock(vol = 0.5, forceFx = false) {
    const out = busFor(forceFx);
    if (!out) return;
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
    o.connect(bp); bp.connect(g); g.connect(out);
    o.start(t); o.stop(t + 0.22);

    const src = ctx.createBufferSource();
    src.buffer = whiteNoise(0.05);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 1400;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.35, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    src.connect(hp); hp.connect(ng); ng.connect(out);
    src.start(t);
  }

  /* 풍경 (바람 종) */
  function chime(vol = 0.14, forceFx = false) {
    const out = busFor(forceFx);
    if (!out) return;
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
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + 3.4);
    });
  }

  /* 맑은 종소리 (합장·공양) */
  function bowl(vol = 0.12, base = 523, forceFx = false) {
    const out = busFor(forceFx);
    if (!out) return;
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
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + 4.2);
    });
  }

  /* 은은한 상승 아르페지오 (연등·촛불 공양 직후) */
  function sparkle(vol = 0.1, forceFx = false) {
    const out = busFor(forceFx);
    if (!out) return;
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
      o.connect(g); g.connect(out);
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

  /* ── 산언덕 큰 범종 (v3.4.0) — 깊고 은은한 장중한 울림 · 전용 fx 버스로 출력 ──
     배경음(enabled)과 염주 소리(malaOn) 토글과 무관하게, 사용자가 종을 칠 때는 반드시 울린다.
     낮은 기본음의 배음끼리 살짝 어긋나게(맥놀이) 길게 울려 은은한 여운을 낸다. */
  let bigBellCount = 0, bigBellLastAt = 0, bigBellPeak = 0;
  function bigBell(vol = 0.5) {
    if (!init()) return;
    resume();
    bigBellCount += 1; bigBellLastAt = Date.now();
    if (ctx.state === 'closed') return;
    const out = fx || master;
    const t = ctx.currentTime + 0.16;          // 당목이 종에 닿는 순간에 맞춘다
    const base = 72.5;                          // 큰 범종의 낮은 기본음
    const partials = [
      [1.0, 0.5, 11.0], [1.0026, 0.34, 10.2], [2.02, 0.2, 7.6], [2.68, 0.16, 5.8],
      [3.42, 0.1, 4.4], [4.31, 0.07, 3.4], [5.65, 0.045, 2.6], [7.9, 0.025, 1.8]
    ];
    partials.forEach(([p, g0, dur], i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * p * (1 + (Math.random() - 0.5) * 0.002);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * g0, t + 0.02 + i * 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur + 0.1);
    });
    // 타격음 — 당목이 청동을 때리는 낮은 '둥'
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(118, t);
    thump.frequency.exponentialRampToValueAtTime(52, t + 0.22);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.linearRampToValueAtTime(vol * 0.55, t + 0.008);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    thump.connect(tg); tg.connect(out); thump.start(t); thump.stop(t + 0.65);
    // 나무 당목 부딪힘 소음
    const src = ctx.createBufferSource(); src.buffer = whiteNoise(0.12);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    src.connect(lp); lp.connect(ng); ng.connect(out); src.start(t);
    setTimeout(sampleFxLevel, 320);
    setTimeout(() => { if (fxAnalyser) { try { sampleFxLevel(); if (bigBellPeak < fxPeak) bigBellPeak = fxPeak; } catch (e) { /* 무시 */ } } }, 900);
  }

  /* ── 행운의 소원 연못 — 동전 '풍덩' + 작은 반짝임 (v3.4.0 · fx 버스) ── */
  function coinPlop(vol = 0.4, delay = 0) {
    if (!init()) return;
    resume();
    if (ctx.state === 'closed') return;
    const out = fx || master;
    const t = ctx.currentTime + Math.max(0, delay);
    // 풍덩 — 뚝 떨어지는 낮은 물소리
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(620, t);
    o.frequency.exponentialRampToValueAtTime(170, t + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 0.75, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    // 물보라 — 대역 제한 노이즈
    const src = ctx.createBufferSource(); src.buffer = whiteNoise(0.3);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(1500, t); bp.frequency.exponentialRampToValueAtTime(700, t + 0.25); bp.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(vol * 0.55, t + 0.02);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    src.connect(bp); bp.connect(ng); ng.connect(out); src.start(t); src.stop(t + 0.34);
    // 반짝 — 금빛 동전의 작은 풍경
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 1568;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t + 0.05);
    g2.gain.linearRampToValueAtTime(vol * 0.12, t + 0.07);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o2.connect(g2); g2.connect(out); o2.start(t + 0.05); o2.stop(t + 0.95);
    setTimeout(sampleFxLevel, Math.round((delay + 0.1) * 1000));
  }

  /* ── 소원 돌탑 — 돌이 딱 맞물리는 '톡' (v3.4.0 · fx 버스) ── */
  function stoneClack(vol = 0.3) {
    if (!init()) return;
    resume();
    if (ctx.state === 'closed') return;
    const out = fx || master;
    const t = ctx.currentTime + 0.01;
    [880, 1340, 2090].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.04);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol / (i * 1.1 + 1), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09 - i * 0.015);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.12);
    });
    setTimeout(sampleFxLevel, 30);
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

  /* ── 108염주 알 소리 (v3.3.3 보강) ──
     모바일 스피커(삼성 인터넷 · Android Chrome)에서도 또렷하게 들리도록
     에너지를 700Hz~5kHz 대역에 싣고, 어택은 2~3ms 로 짧게 · 몸통 공명은 30~240ms 로 울린다.
     배경 염불/산새 소리(master)와 별개의 fx 버스로 나가므로 배경음을 꺼 두어도 소리는 난다. */
  const MALA_VOICE = {
    /* 원목 — 따뜻하고 단단한 나무 부딪힘 "탁" */
    wood: {
      kind: 'wood', base: [520, 640],
      body: [[1, 0.36, 0.13], [1.74, 0.20, 0.085], [2.68, 0.14, 0.058], [3.9, 0.08, 0.036]],
      knock: [165, 235, 0.24, 0.10],
      strike: [2250, 3550, 0.34, 0.050], strikeQ: 1.2, hp: 700,
      knock2: [0.26, 1400, 2300], second: 0.62
    },
    /* 흑단 — 더 단단하고 밀도 높은 검은 나무 "똑" */
    ebony: {
      kind: 'wood', base: [610, 730],
      body: [[1, 0.36, 0.10], [1.86, 0.22, 0.062], [2.92, 0.15, 0.044], [4.2, 0.08, 0.030]],
      knock: [185, 260, 0.26, 0.078],
      strike: [2700, 4200, 0.36, 0.040], strikeQ: 1.35, hp: 800,
      knock2: [0.25, 1700, 2800], second: 0.6
    },
    /* 백단향 — 상아빛의 가볍고 맑은 나무 "톡" */
    sandal: {
      kind: 'wood', base: [720, 880],
      body: [[1, 0.32, 0.11], [1.62, 0.18, 0.066], [2.5, 0.12, 0.046], [3.6, 0.07, 0.030]],
      knock: [215, 300, 0.17, 0.080],
      strike: [2100, 3300, 0.28, 0.052], strikeQ: 1.15, hp: 760,
      knock2: [0.22, 1500, 2500], second: 0.62
    },
    /* 비취 — 맑고 영롱한 옥구슬 "칭" */
    jade: {
      kind: 'stone', base: [1980, 2320],
      body: [[1, 0.32, 0.24], [1.48, 0.18, 0.17], [2.36, 0.13, 0.115], [3.71, 0.08, 0.078], [5.2, 0.045, 0.050]],
      knock: null,
      strike: [3200, 5200, 0.30, 0.030], strikeQ: 1.5, hp: 1500,
      knock2: [0.17, 2800, 4200], second: 0.7
    },
    /* 호박 — 따뜻한 금빛 보석의 둥근 "또롱" */
    amber: {
      kind: 'stone', base: [1420, 1680],
      body: [[1, 0.34, 0.20], [1.52, 0.18, 0.14], [2.42, 0.12, 0.095], [3.9, 0.06, 0.060]],
      knock: [240, 320, 0.12, 0.070],
      strike: [2400, 4000, 0.26, 0.036], strikeQ: 1.4, hp: 1000,
      knock2: [0.17, 2100, 3300], second: 0.66
    },
    /* 자수정 — 보랏빛 수정의 맑은 "칭" */
    amethyst: {
      kind: 'stone', base: [1720, 2040],
      body: [[1, 0.32, 0.22], [1.62, 0.18, 0.15], [2.71, 0.13, 0.10], [4.3, 0.075, 0.065], [5.9, 0.04, 0.040]],
      knock: null,
      strike: [2900, 4800, 0.30, 0.030], strikeQ: 1.5, hp: 1400,
      knock2: [0.17, 2500, 4000], second: 0.68
    }
  };

  /* 염주알 "톡" — 나무 / 옥·보석 */
  function malaTick(progress = 1, material = 'wood') {
    malaRoll(progress, material);
  }

  /* 실제 염주알이 부딪히며 넘어가는 소리 (v3.3.3)
     ① 짧고 단단한 어택(노이즈 버스트) ② 알 몸통의 공명(오실레이터 파셜)
     ③ 나무의 낮은 울림 ④ 살짝 뒤따르는 두 번째 접촉음(또르르) */
  function malaRoll(progress = 1, material = 'wood') {
    if (!ctx || !malaOn || ctx.state === 'closed') return;
    resume();
    const now = ctx.currentTime;
    // 빠르게 쓸어 넘길 때 한 프레임에 여러 알이 몰려 소리가 뭉치지 않도록 아주 짧은 간격만 솎아 낸다
    if (ctx.state === 'running' && now - malaLastAt < 0.016) return;
    malaLastAt = now;
    const out = fx || master;
    const t = now + 0.004;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const v = MALA_VOICE[material]
      || (material === 'stone' || material === 'gem' ? MALA_VOICE.jade : MALA_VOICE.wood);
    const stone = v.kind === 'stone';

    /* 1) 어택 — 구슬이 맞부딪히는 짧고 선명한 "탁/칭" */
    const src = ctx.createBufferSource();
    src.buffer = whiteNoise(0.12);
    src.playbackRate.value = rnd(0.92, 1.12);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(rnd(v.strike[0], v.strike[1]), t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(600, v.strike[0] * 0.62), t + v.strike[3]);
    bp.Q.value = v.strikeQ;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = v.hp;
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.linearRampToValueAtTime(v.strike[2], t + 0.0025);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + v.strike[3]);
    src.connect(bp); bp.connect(hp); hp.connect(g1); g1.connect(out);
    src.start(t); src.stop(t + 0.14);

    /* 2) 알 몸통의 공명 — 나무는 둥근 삼각파, 옥·보석은 맑은 사인파 */
    const base = rnd(v.base[0], v.base[1]);
    v.body.forEach(([p, amp, dur]) => {
      const o = ctx.createOscillator();
      o.type = stone ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(base * p, t);
      o.frequency.exponentialRampToValueAtTime(base * p * 0.965, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.0025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur + 0.02);
    });

    /* 3) 목재 특유의 무게감 (짧은 저음) */
    if (v.knock) {
      const [k0, k1, kamp, kdur] = v.knock;
      const lo = ctx.createOscillator();
      lo.type = 'sine';
      lo.frequency.setValueAtTime(rnd(k0, k1), t);
      lo.frequency.exponentialRampToValueAtTime(k0 * 0.62, t + kdur);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0.0001, t);
      lg.gain.linearRampToValueAtTime(kamp, t + 0.003);
      lg.gain.exponentialRampToValueAtTime(0.0001, t + kdur);
      lo.connect(lg); lg.connect(out);
      lo.start(t); lo.stop(t + kdur + 0.02);
    }

    /* 4) 살짝 뒤따르는 두 번째 접촉음 (진짜 염주 "또르르" 느낌) */
    if (Math.random() < v.second) {
      const d = t + rnd(0.020, 0.040);
      const s2 = ctx.createBufferSource();
      s2.buffer = whiteNoise(0.05);
      s2.playbackRate.value = rnd(0.95, 1.1);
      const b2 = ctx.createBiquadFilter();
      b2.type = 'bandpass';
      b2.frequency.value = rnd(v.knock2[1], v.knock2[2]);
      b2.Q.value = 1.2;
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, d);
      g2.gain.linearRampToValueAtTime(v.knock2[0], d + 0.002);
      g2.gain.exponentialRampToValueAtTime(0.0001, d + 0.032);
      s2.connect(b2); b2.connect(g2); g2.connect(out);
      s2.start(d); s2.stop(d + 0.06);

      const o2 = ctx.createOscillator();
      o2.type = stone ? 'sine' : 'triangle';
      o2.frequency.setValueAtTime(base * 1.03, d);
      const g3 = ctx.createGain();
      g3.gain.setValueAtTime(0.0001, d);
      g3.gain.linearRampToValueAtTime(stone ? 0.10 : 0.12, d + 0.002);
      g3.gain.exponentialRampToValueAtTime(0.0001, d + (stone ? 0.07 : 0.05));
      o2.connect(g3); g3.connect(out);
      o2.start(d); o2.stop(d + 0.09);
    }
    malaRolls += 1;
    setTimeout(sampleFxLevel, 15);
    setTimeout(sampleFxLevel, 45);
    setTimeout(sampleFxLevel, 90);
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
  /* 염주 소리와 함께 울리는 27·54·81알 고요한 풍경 (v3.3.3 — 배경음과 무관하게 염주 소리 토글로 동작) */
  function malaChime(vol = 0.1) {
    chime(vol, true);
    setTimeout(sampleFxLevel, 80);
  }

  /* 108알 완주 — 맑은 싱잉볼과 은방울 종소리 (염주 소리 토글로 동작 · 배경음과 독립) */
  function malaComplete() {
    if (!ctx || !malaOn) return;
    resume();
    bowl(0.46, 523.25, true);      // 맑은 종소리 (도)
    chime(0.20, true);             // 은은한 풍경
    sparkle(0.22, true);           // 밝게 올라가는 아르페지오
    woodblock(0.28, true);         // 마무리 목탁 "똑"
    setTimeout(() => { try { bowl(0.34, 783.99, true); } catch (e) { /* 무시 */ } }, 220);
    setTimeout(sampleFxLevel, 60);
    setTimeout(sampleFxLevel, 320);
  }

  /* 염주 소리 토글 (배경 염불·산새 소리와 따로 켜고 끈다) */
  function setMalaSound(on) {
    malaOn = !!on;
  }

  function audioStatus() {
    let fxNow = 0;
    if (fxAnalyser) {
      try {
        const buf = new Float32Array(fxAnalyser.fftSize);
        fxAnalyser.getFloatTimeDomainData(buf);
        for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > fxNow) fxNow = v; }
        if (fxNow > fxPeak) { fxPeak = fxNow; fxPeakAt = Date.now(); }
      } catch (e) { /* 무시 */ }
    }
    return {
      ctxState: ctx ? ctx.state : 'none',
      sampleRate: ctx ? ctx.sampleRate : 0,
      unlocked,
      enabled,
      malaOn,
      malaRolls,
      fxLimited,
      fxNow: +fxNow.toFixed(4),
      fxPeak: +fxPeak.toFixed(4),
      fxPeakAgeMs: fxPeakAt ? Date.now() - fxPeakAt : -1,
      bigBellCount,
      bigBellAgeMs: bigBellLastAt ? Date.now() - bigBellLastAt : -1,
      bigBellPeak: +bigBellPeak.toFixed(4),
      rain: { level: +rainLevel.toFixed(3), active: !!rain, gain: rain ? +rain.g.gain.value.toFixed(4) : 0 },
      heal: healingStatus()
    };
  }

  /* 재생 직후 fx 버스 출력 레벨을 재서 실제로 소리가 나는지 기록 (검증용) */
  function sampleFxLevel() {
    if (!fxAnalyser || !ctx || ctx.state !== 'running') return;
    try {
      const buf = new Float32Array(fxAnalyser.fftSize);
      fxAnalyser.getFloatTimeDomainData(buf);
      let m = 0;
      for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i]); if (v > m) m = v; }
      if (m > fxPeak) { fxPeak = m; fxPeakAt = Date.now(); }
    } catch (e) { /* 무시 */ }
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
        birdCall(kind, (0.05 + Math.random() * 0.05) * BGM_SCALE, (Math.random() - 0.5) * 1.6, far);
        // 가끔 두세 마리가 잇따라
        if (Math.random() < 0.45) {
          setTimeout(() => {
            if (enabled && amb) {
              birdCall(BIRD_KINDS[Math.floor(Math.random() * BIRD_KINDS.length)],
                (0.035 + Math.random() * 0.04) * BGM_SCALE, (Math.random() - 0.5) * 1.7, Math.random() < 0.5);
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
    bus.gain.linearRampToValueAtTime(BGM_SCALE, t + 3.5);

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
    // v3.16.0 — 기후가 비면 빗소리를 배경 bus 에 이어 붙인다
    if (rainLevel > 0.001) {
      rain = null;
      const r = ensureRain();
      if (r) r.g.gain.value = Math.max(0.0001, rainLevel * RAIN_VOL);
    }
  }

  function stopAmbient() {
    if (!amb) { rain = null; stopAmbienceTrack(); return; }
    try {
      amb.bus.gain.cancelScheduledValues(ctx.currentTime);
      amb.bus.gain.setValueAtTime(amb.bus.gain.value, ctx.currentTime);
      amb.bus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      const a = amb;
      setTimeout(() => { a.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* 무시 */ } }); }, 700);
    } catch (e) { /* 무시 */ }
    amb = null;
    rain = null;
    clearTimeout(chimeTimer);
    clearTimeout(bellTimer);
    clearTimeout(birdTimer);
    stopAmbienceTrack();
  }

  /* ── v3.16.0 — 가벼운 빗소리 (Web Audio 노이즈 필터링) ──
     배경음 bus 에 붙어 있어 음소거(enabled)·setEnabled 와 함께 꺼지고, 사용자 제스처 전(ctx 없음)에는
     목표 세기만 기억해 두었다가 wake() → startAmbient() 때 조용히 시작한다. */
  function ensureRain() {
    if (rain) return rain;
    if (!ctx || !amb || !enabled) return null;
    try {
      const g = ctx.createGain();
      g.gain.value = 0.0001;
      g.connect(amb.bus);
      // 가는 빗줄기 — 흰 노이즈를 하이패스·로우패스로 거른 '스륵—' 소리
      const s1 = ctx.createBufferSource(); s1.buffer = whiteNoise(5); s1.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1100; hp.Q.value = 0.45;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4600; lp.Q.value = 0.5;
      const g1 = ctx.createGain(); g1.gain.value = 0.5;
      s1.connect(hp); hp.connect(lp); lp.connect(g1); g1.connect(g);
      // 굵은 빗방울 후두둑 — 갈색 노이즈 저역
      const s2 = ctx.createBufferSource(); s2.buffer = brownNoise(5); s2.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.6;
      const g2 = ctx.createGain(); g2.gain.value = 0.75;
      s2.connect(bp); bp.connect(g2); g2.connect(g);
      // 아주 느린 숨결 — 기계적인 '쉬—' 소리가 아니게 진폭을 흔든다
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
      const lg = ctx.createGain(); lg.gain.value = 0.10;
      lfo.connect(lg); lg.connect(g1.gain);
      s1.start(); s2.start(); lfo.start();
      rain = { g, srcs: [s1, s2, lfo] };
      amb.srcs.push(s1, s2, lfo);
      return rain;
    } catch (e) { rain = null; return null; }
  }
  function setRain(level) {
    rainLevel = Math.max(0, Math.min(1, Number(level) || 0));
    if (!ctx || !amb || !enabled) return rainLevel;
    if (!ensureRain() || !rain) return rainLevel;
    try {
      const t = ctx.currentTime;
      const target = Math.max(0.0001, rainLevel * RAIN_VOL);
      // 전환 중 프레임마다 목표만 갱신하므로, 짧은 선형 램프 대신 지수 추적으로 부드럽게 따라간다
      rain.g.gain.cancelScheduledValues(t);
      rain.g.gain.setTargetAtTime(target, t, 0.8);
    } catch (e) { /* 무시 */ }
    return rainLevel;
  }

  /* ── 산사 앰비언스 음원 (산새 · 산바람 · 계곡물 · 풍경) ── */
  let ambEl = null;
  const AMBIENCE_SRC = './assets/audio/temple-ambience.mp3?v=3.1.0';
  const AMBIENCE_VOL = 0.42 * BGM_SCALE;   // v3.4.2: 0.42 → 0.189 (배경음 45% — 염불소리가 중심에 서도록)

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
    ambWanted = true;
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
    ambWanted = false;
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
      bgmScale: BGM_SCALE,
      readyState: el ? el.readyState : 0,
      birds: birdCount,
      src: el ? (el.currentSrc || el.src) : ''
    };
  }

  function scheduleChime() {
    clearTimeout(chimeTimer);
    chimeTimer = setTimeout(() => {
      if (enabled && amb) { chime(0.085 * BGM_SCALE); scheduleChime(); }
    }, 9000 + Math.random() * 11000);
  }
  function scheduleBell() {
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => {
      if (enabled && amb) { bell(0.05 * BGM_SCALE); scheduleBell(); }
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
      // v3.8.1: 소리를 꺼 두었다가 다시 켰을 때 멈춰 있던 염불도 바로 이어 재생
      if (enabled && chantWanted && chant.on && chantTrack() !== 'off') chantLoad(false);
      // v3.17.0: 힐링 사운드 '파도 + 풍경소리' — 음소거와 함께 꺼지고 켜면 다시 잔잔히
      if (healOn) { if (enabled) startHeal(); else stopHeal(); }
    }
    chantApplyVolume();
  }

  function wake() {
    if (!init()) return;
    unlock();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(enabled ? 1 : 0, ctx.currentTime + 0.4);
    if (enabled) { startAmbient(); startAmbienceTrack(); }
    if (healOn && enabled) startHeal();
    chantApplyVolume();
    mediaKick();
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
    // v3.4.2: 배경음(BGM_SCALE 0.45)에 묻히지 않고 중심에 또렷이 서도록 출력 배율을 0.85 → 0.95 로 올림
    return Math.max(0, Math.min(1, chant.volume)) * 0.95;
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
    chantWanted = true;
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
    chantWanted = chant.track !== 'off';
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
    chantWanted = chant.track !== 'off';
    if (chant.track === 'off') { chantApplyVolume(); return; }
    chantLoad(false);
  }

  function stopChant() {
    chantWanted = false;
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
      output: Number(chantTarget().toFixed(3)),
      playing: !!(el && !el.paused),
      currentTime: el ? Number(el.currentTime.toFixed(1)) : 0,
      duration: el && isFinite(el.duration) ? Number(el.duration.toFixed(1)) : 0,
      readyState: el ? el.readyState : 0,
      src: el ? el.currentSrc || el.src : ''
    };
  }

  /* ── v3.17.0 — 3일 연속 보상 힐링 사운드 '파도 + 풍경소리' (Web Audio 합성) ──
     master 버스에 붙어 있어 음소거(enabled)와 함께 꺼지고, 해금 후 사용자가 켜면
     은은한 파도 소리(노이즈 + 느린 숨결 LFO) 위에 풍경 소리(chime · bowl)가 잔잔히 얹힌다.
     새 오디오 파일 없음 · 기존 chime()/bowl() 합성 재사용 */
  let healOn = false;           // 사용자가 힐링 사운드를 켜 두었는지
  let heal = null;              // { g, srcs }
  let healChimes = 0, healChimeTimer = null;
  const HEAL_VOL = 0.16;
  function ensureHeal() {
    if (heal) return heal;
    if (!ctx || !enabled) return null;
    try {
      const g = ctx.createGain();
      g.gain.value = 0.0001;
      g.connect(master);
      // 파도 — 낮게 부풀었다 잦아드는 갈색 노이즈
      const wave = ctx.createBufferSource(); wave.buffer = brownNoise(6); wave.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 0.4;
      const wg = ctx.createGain(); wg.gain.value = 0.34;
      wave.connect(lp); lp.connect(wg); wg.connect(g);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.085;
      const lg = ctx.createGain(); lg.gain.value = 0.22;
      lfo.connect(lg); lg.connect(wg.gain);
      // 잔물결 — 밝은 노이즈를 대역 필터로 거른 '스르륵'
      const foam = ctx.createBufferSource(); foam.buffer = whiteNoise(5); foam.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.55;
      const fg = ctx.createGain(); fg.gain.value = 0.05;
      foam.connect(bp); bp.connect(fg); fg.connect(g);
      const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.085;
      const lg2 = ctx.createGain(); lg2.gain.value = 0.04;
      lfo2.connect(lg2); lg2.connect(fg.gain);
      wave.start(); foam.start(); lfo.start(); lfo2.start();
      heal = { g, srcs: [wave, foam, lfo, lfo2] };
      return heal;
    } catch (e) { heal = null; return null; }
  }
  function scheduleHealChime() {
    clearTimeout(healChimeTimer);
    const delay = 3600 + Math.random() * 4200;
    healChimeTimer = setTimeout(() => {
      if (!healOn || !enabled || !ctx) return;
      if (ctx.state === 'running') {
        if (Math.random() < 0.72) chime(0.085 + Math.random() * 0.04);
        else bowl(0.09, [523.25, 587.33, 659.25][Math.floor(Math.random() * 3)]);
        healChimes += 1;
      }
      scheduleHealChime();
    }, delay);
  }
  function startHeal() {
    if (!ctx || !enabled) return;
    const h = ensureHeal(); if (!h) return;
    const t = ctx.currentTime;
    h.g.gain.cancelScheduledValues(t);
    h.g.gain.setValueAtTime(Math.max(0.0001, h.g.gain.value), t);
    h.g.gain.linearRampToValueAtTime(HEAL_VOL, t + 1.6);
    scheduleHealChime();
  }
  function stopHeal() {
    clearTimeout(healChimeTimer);
    if (!heal || !ctx) return;
    try {
      const t = ctx.currentTime;
      heal.g.gain.cancelScheduledValues(t);
      heal.g.gain.setValueAtTime(heal.g.gain.value, t);
      heal.g.gain.linearRampToValueAtTime(0.0001, t + 0.5);
    } catch (e) { /* 무시 */ }
  }
  function setHealingSound(on) {
    healOn = !!on;
    if (!init()) return healOn;
    if (healOn) { resume(); startHeal(); } else stopHeal();
    return healOn;
  }
  function healingStatus() {
    return { on: healOn, created: !!heal, chimes: healChimes, gain: heal && ctx ? +heal.g.gain.value.toFixed(4) : 0, vol: HEAL_VOL };
  }

  return {
    woodblock, chime, bowl, bell, bigBell, coinPlop, stoneClack, sparkle, bowStep, malaTick, malaRoll, malaChime, flame,
    hapjang, lanternPlaced, candlePlaced, malaComplete, uiClick,
    setEnabled, wake, unlock, setMalaSound, audioStatus, setRain, setHealingSound, healingStatus,
    setChantTrack, setChantVolume, startChant, stopChant, chantStatus, ambienceStatus,
    chant,
    get ready() { return !!ctx; }
  };
})();
