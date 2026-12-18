/* ============================================================
   용궁사 — 108염주 입체 뷰 (v3.2.2)
   Canvas 2D 로 그리는 3D 원근 염주 고리
   · 나무/옥/보석 재질별 구슬 스프라이트 캐시(나뭇결·광택·하이라이트·그림자)
   · 스와이프(관성) + 탭(한 알) 물리 조작
   · 6가지 염주 재질 · 앞쪽 알은 크고 선명, 위로 갈수록 작아지는 원근
   ============================================================ */

const TAU = Math.PI * 2;

export const MALA_BEADS = 108;

/* ─────────── 염주 재질 ─────────── */
export const MALA_STYLES = [
  {
    key: 'wood', name: '원목', kind: 'wood', note: '삼나무 · 대추나무',
    hi: '#f3cf9b', light: '#d79a56', mid: '#b0722f', dark: '#7d4a17', deep: '#4b2a09',
    ao: 'rgba(46, 24, 4, 0.55)', spec: 0.66, spec2: 0.55,
    rim: 'rgba(58, 31, 6, 0.6)', grain: 'rgba(92, 50, 12, 0.30)', grain2: 'rgba(255, 219, 160, 0.30)',
    glow: 'rgba(255, 196, 110, 0.55)', gold: false
  },
  {
    key: 'ebony', name: '흑단', kind: 'dark', note: '검은 나무 + 금빛 매듭',
    hi: '#7d6759', light: '#4f4038', mid: '#31251f', dark: '#191210', deep: '#0a0705',
    ao: 'rgba(0, 0, 0, 0.72)', spec: 0.55, spec2: 0.46,
    rim: 'rgba(0, 0, 0, 0.85)', grain: 'rgba(255, 226, 180, 0.13)', grain2: 'rgba(255, 214, 150, 0.20)',
    glow: 'rgba(255, 214, 130, 0.5)', gold: true
  },
  {
    key: 'jade', name: '비취', kind: 'jade', note: '청옥 · 맑은 에메랄드',
    hi: '#c9ffe9', light: '#68dbb0', mid: '#2aa87f', dark: '#10654c', deep: '#063a2c',
    ao: 'rgba(2, 40, 30, 0.55)', spec: 0.82, spec2: 0.7,
    rim: 'rgba(3, 52, 38, 0.62)', grain: 'rgba(255, 255, 255, 0.16)', grain2: 'rgba(160, 255, 224, 0.30)',
    glow: 'rgba(120, 255, 200, 0.55)', gold: false
  },
  {
    key: 'amber', name: '호박', kind: 'amber', note: '금빛 보석 · 반투명',
    hi: '#fff3c4', light: '#ffcf68', mid: '#dd9b1c', dark: '#91580a', deep: '#4d2c04',
    ao: 'rgba(52, 28, 2, 0.55)', spec: 0.80, spec2: 0.66,
    rim: 'rgba(70, 40, 4, 0.55)', grain: 'rgba(255, 255, 255, 0.14)', grain2: 'rgba(255, 226, 150, 0.34)',
    glow: 'rgba(255, 198, 96, 0.6)', gold: false
  },
  {
    key: 'sandal', name: '백단향', kind: 'pale', note: '상아빛 · 은은한 결',
    hi: '#fffaf0', light: '#f2e2c4', mid: '#d8c19a', dark: '#a68b62', deep: '#6b5535',
    ao: 'rgba(70, 54, 26, 0.45)', spec: 0.6, spec2: 0.5,
    rim: 'rgba(96, 74, 40, 0.5)', grain: 'rgba(146, 116, 68, 0.26)', grain2: 'rgba(255, 255, 255, 0.4)',
    glow: 'rgba(255, 238, 200, 0.5)', gold: false
  },
  {
    key: 'amethyst', name: '자수정', kind: 'amethyst', note: '보랏빛 보석',
    hi: '#f3dcff', light: '#c79cf0', mid: '#8f5cc6', dark: '#562e86', deep: '#2c1250',
    ao: 'rgba(24, 6, 44, 0.6)', spec: 0.78, spec2: 0.64,
    rim: 'rgba(30, 8, 56, 0.62)', grain: 'rgba(255, 255, 255, 0.14)', grain2: 'rgba(226, 196, 255, 0.32)',
    glow: 'rgba(196, 150, 255, 0.55)', gold: false
  }
];

export const DEFAULT_STYLE = 'wood';

export function styleByKey(key) {
  return MALA_STYLES.find((s) => s.key === key) || MALA_STYLES[0];
}

/* ─────────── 구슬 스프라이트 (한 번만 그려 캐시) ─────────── */
const THUMB = 30;            // 재질 고르기 버튼의 작은 미리보기(px)
const SPRITE_R = 80;          // 스프라이트 안 구슬 반지름(px)
const SPRITE_SCALE = 1.75;    // 스프라이트 해상도 배율(작은 화면에서도 선명)

function paintGrain(g, cx, cy, R, style) {
  const lines = style.kind === 'wood' || style.kind === 'pale' ? 13 : 7;
  for (let i = 0; i < lines; i++) {
    const t = (i + 0.5) / lines;
    const yy = cy - R * 0.9 + t * R * 1.8;
    const bow = Math.cos((t - 0.5) * Math.PI) * R * 0.12;
    const w = R * (0.008 + Math.abs(0.5 - t) * 0.022) * (0.7 + Math.random() * 1.1);
    g.beginPath();
    g.moveTo(cx - R * 1.0, yy);
    g.quadraticCurveTo(cx, yy + bow, cx + R * 1.0, yy);
    g.lineWidth = w;
    g.strokeStyle = Math.random() < 0.7 ? style.grain : style.grain2;
    g.globalAlpha = 0.4 + Math.random() * 0.55;
    g.stroke();
  }
  // 살짝 굵은 결 두 줄
  for (let i = 0; i < 2; i++) {
    const yy = cy - R * 0.5 + i * R * 0.62 + (Math.random() - 0.5) * R * 0.1;
    const bow = R * (0.05 + Math.random() * 0.06);
    g.beginPath();
    g.moveTo(cx - R, yy);
    g.quadraticCurveTo(cx, yy + bow, cx + R, yy - bow * 0.4);
    g.lineWidth = R * 0.035;
    g.strokeStyle = style.grain;
    g.globalAlpha = 0.28;
    g.stroke();
  }
  g.globalAlpha = 1;
}

function paintMarbling(g, cx, cy, R, style) {
  // 옥·보석의 속빛 결
  for (let i = 0; i < 5; i++) {
    const a0 = Math.random() * TAU;
    const r0 = R * (0.1 + Math.random() * 0.55);
    const x0 = cx + Math.cos(a0) * r0;
    const y0 = cy + Math.sin(a0) * r0;
    const a1 = a0 + (Math.random() - 0.5) * 1.5;
    const r1 = r0 + R * (0.25 + Math.random() * 0.5);
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(
      cx + Math.cos(a1) * (r1 * 0.8), cy + Math.sin(a1) * (r1 * 0.8),
      cx + Math.cos(a1 + 0.4) * r1, cy + Math.sin(a1 + 0.4) * r1
    );
    g.lineWidth = R * (0.03 + Math.random() * 0.07);
    g.strokeStyle = Math.random() < 0.6 ? style.grain2 : style.grain;
    g.globalAlpha = 0.22 + Math.random() * 0.3;
    g.lineCap = 'round';
    g.stroke();
  }
  g.globalAlpha = 1;
}

function paintGoldBand(g, cx, cy, R) {
  const grd = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  grd.addColorStop(0, '#f7e3ab');
  grd.addColorStop(0.28, '#e0b96a');
  grd.addColorStop(0.55, '#b1842f');
  grd.addColorStop(0.78, '#f0d793');
  grd.addColorStop(1, '#8c611d');
  g.beginPath();
  g.arc(cx, cy, R * 0.88, 0, TAU);
  g.lineWidth = R * 0.095;
  g.strokeStyle = grd;
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, R * 0.88, 0, TAU);
  g.lineWidth = R * 0.012;
  g.strokeStyle = 'rgba(70, 44, 6, 0.5)';
  g.stroke();
  // 매듭 점
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    g.beginPath();
    g.arc(cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88, R * 0.019, 0, TAU);
    g.fillStyle = 'rgba(255, 244, 208, 0.8)';
    g.fill();
  }
}

function makeBeadSprite(style, marker) {
  const R = SPRITE_R * (marker ? 1.08 : 1);
  const pad = Math.round(R * 0.09);
  const size = Math.ceil((R + pad) * 2);
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.round(size * SPRITE_SCALE);
  const g = cv.getContext('2d');
  if (!g) return { canvas: cv, radius: R, size };
  g.scale(SPRITE_SCALE, SPRITE_SCALE);

  const cx = size / 2, cy = size / 2;
  const lx = cx - R * 0.36, ly = cy - R * 0.40;   // 광원(좌상단)

  g.save();
  g.beginPath();
  g.arc(cx, cy, R, 0, TAU);
  g.clip();

  /* 몸통 그라데이션 */
  const base = g.createRadialGradient(lx, ly, R * 0.04, lx, ly, R * 1.62);
  base.addColorStop(0, style.hi);
  base.addColorStop(0.26, style.light);
  base.addColorStop(0.55, style.mid);
  base.addColorStop(0.82, style.dark);
  base.addColorStop(1, style.deep);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);

  /* 투명감(옥·호박·자수정) 속빛 */
  if (style.kind === 'jade' || style.kind === 'amber' || style.kind === 'amethyst') {
    const core = g.createRadialGradient(cx + R * 0.05, cy + R * 0.12, R * 0.02, cx, cy, R * 0.92);
    core.addColorStop(0, style.grain2.replace(/[\d.]+\)$/, '0.55)'));
    core.addColorStop(0.45, 'rgba(255,255,255,0.06)');
    core.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = core;
    g.fillRect(0, 0, size, size);
    // 아래쪽으로 빠져나오는 빛
    const thru = g.createRadialGradient(cx + R * 0.1, cy + R * 0.62, 0, cx + R * 0.1, cy + R * 0.62, R * 0.7);
    thru.addColorStop(0, style.grain2);
    thru.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalAlpha = 0.5;
    g.fillStyle = thru;
    g.fillRect(0, 0, size, size);
    g.globalAlpha = 1;
  }

  /* 결 */
  if (style.kind === 'wood' || style.kind === 'pale') paintGrain(g, cx, cy, R, style);
  else if (style.kind === 'dark') paintGrain(g, cx, cy, R, style);
  else paintMarbling(g, cx, cy, R, style);

  /* 어두운 테두리(구슬이 배경에서 떠 보이게) */
  const ao = g.createRadialGradient(cx - R * 0.08, cy - R * 0.10, R * 0.42, cx, cy, R * 1.03);
  ao.addColorStop(0, 'rgba(0,0,0,0)');
  ao.addColorStop(0.72, 'rgba(0,0,0,0)');
  ao.addColorStop(1, style.ao);
  g.fillStyle = ao;
  g.fillRect(0, 0, size, size);

  /* 반사광(우하단) */
  const refl = g.createRadialGradient(cx + R * 0.34, cy + R * 0.40, 0, cx + R * 0.34, cy + R * 0.40, R * 0.62);
  refl.addColorStop(0, style.grain2.replace(/[\d.]+\)$/, '0.20)'));
  refl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = refl;
  g.fillRect(0, 0, size, size);

  /* 넓은 하이라이트 */
  const sp = g.createRadialGradient(lx, ly, 0, lx, ly, R * 0.60);
  sp.addColorStop(0, `rgba(255,255,255,${style.spec})`);
  sp.addColorStop(0.34, `rgba(255,255,255,${style.spec * 0.36})`);
  sp.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sp;
  g.beginPath();
  g.arc(lx, ly, R * 0.60, 0, TAU);
  g.fill();

  /* 또렷한 작은 하이라이트(광택) */
  g.save();
  g.translate(lx - R * 0.02, ly - R * 0.03);
  g.rotate(-0.42);
  const hs = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.20);
  hs.addColorStop(0, `rgba(255,255,255,${style.spec2})`);
  hs.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hs;
  g.beginPath();
  g.ellipse(0, 0, R * 0.26, R * 0.15, 0, 0, TAU);
  g.fill();
  g.restore();

  g.restore();

  /* 테두리 선 */
  g.beginPath();
  g.arc(cx, cy, R - R * 0.02, 0, TAU);
  g.lineWidth = R * 0.035;
  g.strokeStyle = style.rim;
  g.stroke();

  /* 모주(큰 알) 금장 */
  if (marker) paintGoldBand(g, cx, cy, R);

  // 캐시된 캔버스는 메모리 압박 시 브라우저가 내용을 비울 수 있어,
  // 같은 그림을 data URL 이미지로도 만들어 두고 그쪽을 우선 사용한다.
  const out = { radius: R, size, canvas: cv, img: null, dataUrl: '' };
  try {
    out.dataUrl = cv.toDataURL('image/png');
    const img = new Image();
    img.decoding = 'sync';
    img.onload = () => { out.img = img; };
    img.src = out.dataUrl;
  } catch (e) { /* data URL 실패 시 캘버스 그대로 사용 */ }
  return out;
}

/* ─────────── 염주 고리 기하 ─────────── */
/* 구슬 반지름 = 1, 알 중심 간격 = 1.94 (살짝 맞닿는 정도) */
const BEAD_R = 1;
const SPACING = 1.94;
const LOOP_A = 6.1;                                  // 고리 반폭 (구슬 지름 기준 6.1개)
const LOOP_LEN = MALA_BEADS * SPACING;               // 전체 실 길이
const LOOP_C = (LOOP_LEN - TAU * LOOP_A) / 4;        // 곧은 구간 절반
const CAM_DIST = 96;                                 // 원근 카메라 거리
const TILT_YAW = 0.30;                               // 좌우 원근
const TILT_PITCH = 0.15;                             // 위쪽이 살짝 앞으로

/* 고리 위 한 점 (호길이 s, 2D) — s=0 은 꼭대기, 시계방향 */
function loopPoint2D(s) {
  const q = (Math.PI * LOOP_A) / 2;      // 반원 하나의 길이
  const straight = LOOP_C * 2;           // 곧은 줄 하나의 길이
  let t;
  if (s < q) {                            // ① 위 오른쪽 반원
    t = s / LOOP_A;
    return { x: LOOP_A * Math.sin(t), y: LOOP_C + LOOP_A * Math.cos(t) };
  }
  s -= q;
  if (s < straight) {                     // ② 오른쪽 곧은 줄 (아래로)
    return { x: LOOP_A, y: LOOP_C - s };
  }
  s -= straight;
  if (s < q) {                            // ③ 아래 오른쪽 반원
    t = s / LOOP_A;
    return { x: LOOP_A * Math.cos(t), y: -LOOP_C - LOOP_A * Math.sin(t) };
  }
  s -= q;
  if (s < q) {                            // ④ 아래 왼쪽 반원
    t = s / LOOP_A;
    return { x: -LOOP_A * Math.sin(t), y: -LOOP_C - LOOP_A * Math.cos(t) };
  }
  s -= q;
  if (s < straight) {                     // ⑤ 왼쪽 곧은 줄 (위로)
    return { x: -LOOP_A, y: -LOOP_C + s };
  }
  s -= straight;                          // ⑥ 위 왼쪽 반원
  t = s / LOOP_A;
  return { x: -LOOP_A * Math.cos(t), y: LOOP_C + LOOP_A * Math.sin(t) };
}

function project3D(p) {
  // pitch (x축) : 꼭대기가 살짝 앞으로
  const y1 = p.y * Math.cos(TILT_PITCH);
  const z1 = p.y * Math.sin(TILT_PITCH);
  // yaw (y축) : 왼쪽 줄이 조금 앞으로
  const x2 = p.x * Math.cos(TILT_YAW) + z1 * Math.sin(TILT_YAW);
  const z2 = -p.x * Math.sin(TILT_YAW) + z1 * Math.cos(TILT_YAW);
  const k = CAM_DIST / Math.max(1, CAM_DIST - z2);
  return { x: x2 * k, y: y1 * k, z: z2, k };
}

/* ─────────── 뷰 ─────────── */
export function createMalaView(canvas, hooks = {}) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const onCount = typeof hooks.onCount === 'function' ? hooks.onCount : () => {};
  const onComplete = typeof hooks.onComplete === 'function' ? hooks.onComplete : () => {};
  // 모든 입력(탭 · 스와이프 · 키보드) 순간에 호출 — 모바일 AudioContext 잠금 해제용 (v3.3.3)
  const onGesture = typeof hooks.onGesture === 'function' ? hooks.onGesture : () => {};

  let dpr = 1, W = 0, H = 0;
  let style = styleByKey(DEFAULT_STYLE);
  let sprites = new Map();
  let pathPts = [];          // 화면좌표(px) · k(원근 배율)
  let S = 18;                // 구슬 반지름 1당 화면 px
  let apexX = 0, apexY = 0;
  let pitchPx = 36;

  let offset = 0;            // 현재 위치(알 단위, 0~108)
  let target = 0;            // 목표 위치
  let vel = 0;               // 알/초
  let counted = 0;
  let dragging = false;
  let dragStartY = 0, dragStartOffset = 0;
  let lastY = 0, lastT = 0, dragVel = 0;   // dragVel: 알/ms
  let moved = 0;
  let raf = 0;
  let lastFrame = 0;
  let running = false;
  let completed = false;
  let opening = 0;

  /* ── 스프라이트 ── */
  function spriteFor(st, marker) {
    const key = st.key + (marker ? ':m' : '');
    let sp = sprites.get(key);
    if (!sp) {
      sp = makeBeadSprite(st, marker);
      sprites.set(key, sp);
    }
    return sp;
  }
  MALA_STYLES.forEach((st) => { spriteFor(st, false); });
  spriteFor(style, true);

  /* ── 크기·기하 ── */
  function layout() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const dw = Math.round(W * dpr), dh = Math.round(H * dpr);
    if (canvas.width !== dw || canvas.height !== dh) {
      canvas.width = dw;
      canvas.height = dh;
    }

    // 화면 대비 구슬 크기: 폭의 약 5.8%, 높이의 4.5% 를 넘지 않게
    S = Math.max(9, Math.min(W * 0.058, H * 0.045, 26));
    pitchPx = S * SPACING;

    // 기준 투영 (S=1)
    const N = MALA_BEADS * 6;
    const raw = new Array(N);
    for (let i = 0; i < N; i++) {
      raw[i] = project3D(loopPoint2D((i / N) * LOOP_LEN));
    }
    const apex3 = project3D(loopPoint2D(0));
    const cxWorld = apex3.x;            // 꼭대기 알을 화면 가운데에
    const apexPad = Math.max(18, Math.min(H * 0.1, S * 1.6));
    apexX = W / 2;
    apexY = apexPad + apex3.k * S + S * 0.5;

    pathPts = raw.map((p3) => ({
      x: W / 2 + (p3.x - cxWorld) * S,
      y: apexY + (apex3.y - p3.y) * S,
      k: p3.k
    }));

    bgCanvas = buildBackground();
    threadPath = new Path2D();
    pathPts.forEach((pt, i) => {
      if (i === 0) threadPath.moveTo(pt.x, pt.y);
      else threadPath.lineTo(pt.x, pt.y);
    });
    threadPath.closePath();

    opening = 0;
    drawStatic();
  }

  function sampleAt(u) {
    const N = pathPts.length;
    let f = ((u % 1) + 1) % 1 * N;
    const i0 = Math.floor(f) % N;
    const i1 = (i0 + 1) % N;
    const t = f - Math.floor(f);
    const a = pathPts[i0], b = pathPts[i1];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      k: a.k + (b.k - a.k) * t
    };
  }

  /* ── 배경 (크기가 바뀔 때만 한 번 그림) ── */
  let bgCanvas = null;
  let threadPath = null;

  function buildBackground() {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(H * dpr));
    const g = cv.getContext('2d');
    if (!g) return cv;
    g.scale(dpr, dpr);

    const g1 = g.createRadialGradient(apexX, apexY + S * 2, 0, apexX, apexY + S * 2, Math.max(W, H) * 1.35);
    g1.addColorStop(0, 'rgba(255, 208, 128, 0.15)');
    g1.addColorStop(0.32, 'rgba(78, 168, 132, 0.06)');
    g1.addColorStop(0.66, 'rgba(20, 70, 55, 0.02)');
    g1.addColorStop(1, 'rgba(4, 26, 20, 0)');
    g.fillStyle = g1;
    g.fillRect(0, 0, W, H);

    const g2 = g.createLinearGradient(0, H * 0.45, 0, H);
    g2.addColorStop(0, 'rgba(4, 22, 17, 0)');
    g2.addColorStop(0.62, 'rgba(4, 22, 17, 0.22)');
    g2.addColorStop(1, 'rgba(3, 18, 14, 0.62)');
    g.fillStyle = g2;
    g.fillRect(0, 0, W, H);

    // 캔버스 가장자리로 부드럽게 사라지게 (배경 사각형이 보이지 않도록)
    g.globalCompositeOperation = 'destination-in';
    const edge = g.createRadialGradient(W / 2, H * 0.44, Math.min(W, H) * 0.12, W / 2, H * 0.44, Math.max(W, H) * 0.62);
    edge.addColorStop(0, 'rgba(0,0,0,1)');
    edge.addColorStop(0.5, 'rgba(0,0,0,0.92)');
    edge.addColorStop(0.82, 'rgba(0,0,0,0.28)');
    edge.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = edge;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    return cv;
  }

  function drawGlow() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawThread() {
    if (!threadPath) return;
    ctx.lineWidth = Math.max(1, S * 0.13);
    ctx.strokeStyle = 'rgba(255, 226, 168, 0.22)';
    ctx.stroke(threadPath);
    ctx.lineWidth = Math.max(0.6, S * 0.05);
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.35)';
    ctx.stroke(threadPath);
  }

  function drawStatic() {
    if (!W) return;
    drawGlow();
  }

  /* ── 매 프레임 ── */
  function draw(now) {
    drawGlow();
    if (opening < 1) ctx.globalAlpha = opening;

    const activePos = sampleAt(0);          // 꼭대기 = 지금 세는 알 자리
    const pulse = 0.5 + 0.5 * Math.sin(now / 620);

    // 활성 알 뒤 광휘
    const haloR = S * 3.6;
    const hg = ctx.createRadialGradient(activePos.x, activePos.y, 0, activePos.x, activePos.y, haloR);
    hg.addColorStop(0, `rgba(255, 226, 150, ${0.30 + pulse * 0.12})`);
    hg.addColorStop(0.4, 'rgba(255, 206, 110, 0.10)');
    hg.addColorStop(1, 'rgba(255, 206, 110, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(activePos.x, activePos.y, haloR, 0, TAU);
    ctx.fill();

    // 흰 테두리 하이라이트가 살짝 번지는 효과
    const hg2 = ctx.createRadialGradient(apexX, apexY, 0, apexX, apexY, S * 7);
    hg2.addColorStop(0, 'rgba(255, 244, 210, 0.10)');
    hg2.addColorStop(1, 'rgba(255, 244, 210, 0)');
    ctx.fillStyle = hg2;
    ctx.beginPath();
    ctx.arc(apexX, apexY, S * 7, 0, TAU);
    ctx.fill();

    drawThread();

    /* 알 위치 수집 */
    const items = [];
    for (let i = 0; i < MALA_BEADS; i++) {
      let p = (i + offset) % MALA_BEADS;
      if (p < 0) p += MALA_BEADS;
      const pos = sampleAt(p / MALA_BEADS);
      const r = S * pos.k;
      if (pos.x + r * 1.4 < 0 || pos.x - r * 1.4 > W) continue;
      if (pos.y - r * 1.4 > H || pos.y + r * 1.4 < 0) continue;
      items.push({ i, x: pos.x, y: pos.y, r, z: pos.k, marker: i % 27 === 0, p });
    }
    items.sort((a, b) => a.z - b.z);

    const spBead = spriteFor(style, false);
    const spMark = spriteFor(style, true);
    let activeItem = null;
    for (const it of items) {
      const sp = it.marker ? spMark : spBead;
      const k = it.r / sp.radius;
      const w = sp.size * k;
      ctx.drawImage(sp.img || sp.canvas, it.x - w / 2, it.y - w / 2, w, w);
      if (it.p < 0.5 || it.p > MALA_BEADS - 0.5) activeItem = it;
    }

    // 지금 세는 알은 한 번 더 크고 밝게
    if (activeItem) {
      const sp = activeItem.marker ? spMark : spBead;
      const r = activeItem.r * 1.07;
      const k = r / sp.radius;
      const w = sp.size * k;
      ctx.drawImage(sp.img || sp.canvas, activeItem.x - w / 2, activeItem.y - w / 2, w, w);
      const rim = ctx.createRadialGradient(activeItem.x, activeItem.y, r * 0.72, activeItem.x, activeItem.y, r * 1.05);
      rim.addColorStop(0, 'rgba(255, 226, 150, 0)');
      rim.addColorStop(1, `rgba(255, 226, 150, ${0.24 + pulse * 0.2})`);
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(activeItem.x, activeItem.y, r * 1.05, 0, TAU);
      ctx.fill();
    }

    // 활성 알 링
    const ringR = S * 1.42;
    ctx.beginPath();
    ctx.arc(activePos.x, activePos.y, ringR, 0, TAU);
    ctx.lineWidth = Math.max(1, S * 0.055);
    ctx.strokeStyle = `rgba(255, 230, 158, ${0.3 + pulse * 0.35})`;
    ctx.stroke();

    ctx.globalAlpha = 1;
  }

  /* ── 물리 ── */
  const SPRING_K = 190;
  const SPRING_C = 21;

  function integrate(dt, now) {
    if (!dragging) {
      const a = (target - offset) * SPRING_K - vel * SPRING_C;
      vel += a * dt;
      offset += vel * dt;
      if (Math.abs(target - offset) < 0.002 && Math.abs(vel) < 0.05) {
        offset = target;
        vel = 0;
      }
    }
    if (offset < 0) { offset = 0; vel = 0; target = 0; }
    if (offset > MALA_BEADS) { offset = MALA_BEADS; vel = 0; target = MALA_BEADS; }

    const n = Math.floor(offset + 1e-6);
    if (n !== counted) {
      const prev = counted;
      counted = n;
      onCount(n, prev);
    }
  }

  function step(dt) {
    // 프레임이 밀려도 시간이 크게 줄지 않도록 작은 간격으로 나누어 적분
    let left = Math.max(0, Math.min(dt, 0.25));
    while (left > 1e-5) {
      const h = Math.min(left, 1 / 120);
      integrate(h);
      left -= h;
    }
    if (!completed && offset >= MALA_BEADS - 0.002) {
      completed = true;
      offset = MALA_BEADS;
      target = MALA_BEADS;
      vel = 0;
      onComplete();
    }
    if (completed && offset < MALA_BEADS - 0.5) completed = false;
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = lastFrame ? (now - lastFrame) / 1000 : 1 / 60;
    lastFrame = now;
    if (opening < 1) opening = Math.min(1, opening + dt * 3.2);
    step(dt);
    draw(now);
  }

  function start() {
    if (running) return;
    running = true;
    lastFrame = 0;
    layout();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  /* ── 조작 ── */
  function nudge(n) {
    onGesture();
    if (!running) return;
    if (n > 0) {
      const base = Math.max(target, offset);
      target = Math.min(MALA_BEADS, Math.floor(base + 1e-6) + 1);
    } else {
      const base = Math.min(target, offset);
      target = Math.max(0, Math.ceil(base - 1e-6) - 1);
    }
  }

  function onDown(e) {
    onGesture(e);
    if (!running) return;
    dragging = true;
    dragStartY = e.clientY;
    dragStartOffset = offset;
    moved = 0;
    lastY = e.clientY;
    lastT = performance.now();
    dragVel = 0;
    vel = 0;
    target = offset;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    canvas.classList.add('is-grabbing');
  }

  function onMove(e) {
    if (!dragging) return;
    onGesture(e);
    const dy = dragStartY - e.clientY;
    moved = Math.max(moved, Math.abs(dy));
    offset = Math.max(0, Math.min(MALA_BEADS, dragStartOffset + dy / pitchPx));
    target = offset;
    const t = performance.now();
    const dt = t - lastT;
    if (dt > 4) {
      const v = (lastY - e.clientY) / pitchPx / dt;   // 알/ms
      dragVel = dragVel * 0.6 + v * 0.4;
      lastY = e.clientY;
      lastT = t;
    }
  }

  function onUp(e) {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('is-grabbing');
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* 무시 */ }

    if (moved < 7) {
      // 탭 → 한 알
      const base = Math.max(target, offset);
      target = Math.min(MALA_BEADS, Math.floor(base + 1e-6) + 1);
      vel = 0;
      return;
    }
    // 플릭 관성 (알/ms → 알)
    const glide = Math.max(-26, Math.min(26, dragVel * 150));
    const landed = Math.max(0, Math.min(MALA_BEADS, offset + glide));
    target = Math.round(landed);
    vel = dragVel * 240;                 // 남은 관성
  }

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  // 포인터 이벤트보다 먼저 도착할 수 있는 터치 시작에서도 오디오를 깨운다
  canvas.addEventListener('touchstart', () => { onGesture(); }, { passive: true });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  let ro = null;
  if (window.ResizeObserver) {
    ro = new ResizeObserver(() => {
      if (!running) return;
      const r = canvas.getBoundingClientRect();
      if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) layout();
    });
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', () => { if (running) layout(); });
  }

  return {
    start,
    stop,
    layout,
    nudge,
    get running() { return running; },
    get progress() { return offset; },
    setValue(p, animate) {
      const v = Math.max(0, Math.min(MALA_BEADS, Number(p) || 0));
      if (animate && running) {
        target = v;
        if (v < offset) vel = 0;
      } else {
        offset = v;
        target = v;
        vel = 0;
      }
      counted = Math.floor(offset + 1e-6);
      completed = offset >= MALA_BEADS - 0.002;
      if (running) draw(performance.now());
    },
    setStyle(key) {
      style = styleByKey(key);
      spriteFor(style, true);
      if (running) draw(performance.now());
    },
    get styleKey() { return style.key; },
    thumb(key) {
      const st = styleByKey(key);
      const sp = spriteFor(st, false);
      if (sp.dataUrl) {
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'sync';
        img.src = sp.dataUrl;
        img.style.width = THUMB + 'px';
        img.style.height = THUMB + 'px';
        return img;
      }
      const c = document.createElement('canvas');
      const size = THUMB;
      c.width = c.height = Math.round(size * 2);
      const g = c.getContext('2d');
      if (!g) return c;
      g.scale(2, 2);
      const k = (size * 0.44) / sp.radius;
      const w = sp.size * k;
      g.drawImage(sp.img || sp.canvas, size / 2 - w / 2, size / 2 - w / 2, w, w);
      c.style.width = size + 'px';
      c.style.height = size + 'px';
      return c;
    }
  };
}

export { BEAD_R, SPACING };
